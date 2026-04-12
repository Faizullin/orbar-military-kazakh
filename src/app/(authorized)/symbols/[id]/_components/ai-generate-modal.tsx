"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { DialogControl } from "@/hooks/use-dialog-control";
import type { SymbolCanvasUIMessage } from "@/lib/ai/types";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, FileUIPart, isToolUIPart } from "ai";
import Konva from "konva";
import { Loader2, PlusCircle, Send, Sparkles, Upload, X, ChevronDown, ChevronRight, StopCircle, RefreshCw, Copy } from "lucide-react";
import { nanoid } from "nanoid";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useEditor } from "./editor-context";
import { LocalKonvaPreview } from "./local-konva-preview";
import type { SymbolOutput } from "./ai-generate-schema";
import { CanvasObjectSchema, type CanvasObject } from "./canvas.types";

interface Props {
  control: DialogControl;
}

interface ReferenceImageState {
  id: string;
  previewUrl: string;
  dataUrl: string;
  mediaType: string;
  filename: string;
}

const AUTO_REFINE_PROMPT =
  "Attachment order is strict: file #1 is the ORIGINAL reference image and file #2 is the LATEST rendered output screenshot. Compare file #2 against file #1 and update code to reduce visual differences. Preserve symbol orientation exactly (no mirroring, flips, or direction changes).";

const MANUAL_REFINE_PROMPT =
  "Manual refine. Attachment order is strict: file #1 is the ORIGINAL reference image and file #2 is the LATEST rendered output screenshot. Compare them and improve accuracy (shape, proportions, line weights, text, and placement) while preserving orientation exactly.";

type KonvaJsonNode = {
  className?: string;
  attrs?: Record<string, unknown>;
  children?: KonvaJsonNode[];
};

type SerializedResult = {
  objects: Array<Omit<CanvasObject, "id">>;
  warnings: string[];
};

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asOptionalNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asBoolean(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function asNumberArray(value: unknown): number[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const parsed = value.filter((item): item is number => typeof item === "number" && Number.isFinite(item));
  return parsed.length > 0 ? parsed : undefined;
}

function parseFontStyle(fontStyle: string): { fontWeight: string; fontStyle: string } {
  const lower = fontStyle.toLowerCase();
  return {
    fontWeight: lower.includes("bold") ? "bold" : "normal",
    fontStyle: lower.includes("italic") ? "italic" : "normal",
  };
}

function serializeStageToCanvasObjects(stageJson: KonvaJsonNode): SerializedResult {
  const warnings: string[] = [];
  const objects: Array<Omit<CanvasObject, "id">> = [];

  const convertNode = (
    node: KonvaJsonNode,
    offsetX: number,
    offsetY: number,
    path: string,
  ): Omit<CanvasObject, "id"> | null => {
    const className = node.className;
    const attrs = node.attrs ?? {};
    if (!className) return null;

    const nodeX = offsetX + asNumber(attrs.x, 0);
    const nodeY = offsetY + asNumber(attrs.y, 0);
    const rotation = asNumber(attrs.rotation, 0);
    const scaleX = asNumber(attrs.scaleX, 1);
    const scaleY = asNumber(attrs.scaleY, 1);

    if (className === "Text") {
      const rawFontStyle = asString(attrs.fontStyle, "normal");
      const parsedStyle = parseFontStyle(rawFontStyle);
      return {
        type: "text",
        transform: {
          x: nodeX,
          y: nodeY,
          rotation,
          scaleX,
          scaleY,
          width: asOptionalNumber(attrs.width),
          height: asOptionalNumber(attrs.height),
        },
        fields: {
          _type: "text",
          text: asString(attrs.text, ""),
          fontFamily: asString(attrs.fontFamily, "Arial"),
          fontSize: asNumber(attrs.fontSize, 16),
          fontWeight: parsedStyle.fontWeight,
          fontStyle: parsedStyle.fontStyle,
          textAlign: asString(attrs.align, "left"),
          textDecoration: asString(attrs.textDecoration, "none"),
          color: asString(attrs.fill, "#000000"),
          lineHeight: asNumber(attrs.lineHeight, 1.2),
          letterSpacing: asNumber(attrs.letterSpacing, 0),
        },
        properties: {
          visible: asBoolean(attrs.visible, true),
          name: asOptionalString(attrs.name),
        },
      };
    }

    if (className === "Rect") {
      return {
        type: "shape",
        transform: {
          x: nodeX,
          y: nodeY,
          rotation,
          scaleX,
          scaleY,
          width: asNumber(attrs.width, 100),
          height: asNumber(attrs.height, 100),
        },
        fields: {
          _type: "shape",
          shapeType: "rect",
          fill: asString(attrs.fill, "#3b82f6"),
          stroke: typeof attrs.stroke === "string" ? attrs.stroke : null,
          strokeWidth: asNumber(attrs.strokeWidth, 1),
          opacity: asNumber(attrs.opacity, 1),
          cornerRadius: asNumber(attrs.cornerRadius, 0),
        },
        properties: {
          visible: asBoolean(attrs.visible, true),
        },
      };
    }

    if (className === "Circle") {
      return {
        type: "shape",
        transform: {
          x: nodeX,
          y: nodeY,
          rotation,
          scaleX,
          scaleY,
        },
        fields: {
          _type: "shape",
          shapeType: "circle",
          radius: Math.max(1, asNumber(attrs.radius, 25)),
          fill: asString(attrs.fill, "#3b82f6"),
          stroke: typeof attrs.stroke === "string" ? attrs.stroke : null,
          strokeWidth: asNumber(attrs.strokeWidth, 1),
          opacity: asNumber(attrs.opacity, 1),
        },
        properties: {
          visible: asBoolean(attrs.visible, true),
        },
      };
    }

    if (className === "Arc") {
      const startAngle = asNumber(attrs.rotation, 0);
      const sweep = asNumber(attrs.angle, 0);
      return {
        type: "shape",
        transform: {
          x: nodeX,
          y: nodeY,
          rotation,
          scaleX,
          scaleY,
        },
        fields: {
          _type: "shape",
          shapeType: "arc",
          radius: Math.max(1, asNumber(attrs.outerRadius, 25)),
          startAngle,
          endAngle: startAngle + sweep,
          closed: asBoolean(attrs.closed, false),
          fill: asString(attrs.fill, "#3b82f6"),
          stroke: asString(attrs.stroke, "#000000"),
          strokeWidth: asNumber(attrs.strokeWidth, 1),
          opacity: asNumber(attrs.opacity, 1),
        },
        properties: {
          visible: asBoolean(attrs.visible, true),
        },
      };
    }

    if (className === "Line" || className === "Arrow") {
      const points = asNumberArray(attrs.points);
      if (!points || points.length < 4) {
        warnings.push(`${path}: skipped ${className} because points are missing or invalid.`);
        return null;
      }

      if (className === "Line" && points.length > 4) {
        const polylinePoints: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < points.length - 1; i += 2) {
          polylinePoints.push({
            x: points[i]! + nodeX,
            y: points[i + 1]! + nodeY,
          });
        }

        if (polylinePoints.length < 2) {
          warnings.push(`${path}: skipped polyline because less than 2 points were found.`);
          return null;
        }

        if (asNumber(attrs.tension, 0) !== 0) {
          warnings.push(`${path}: line tension is not supported and was ignored.`);
        }

        const isClosed = asBoolean(attrs.closed, false);
        return {
          type: "shape",
          transform: {
            x: 0,
            y: 0,
            rotation,
            scaleX,
            scaleY,
          },
          fields: {
            _type: "shape",
            shapeType: "polygon",
            points: polylinePoints,
            closed: isClosed,
            fill: asString(attrs.fill, "#3b82f6"),
            stroke: asString(attrs.stroke, "#000000"),
            strokeWidth: asNumber(attrs.strokeWidth, 1),
            opacity: asNumber(attrs.opacity, 1),
          },
          properties: {
            visible: asBoolean(attrs.visible, true),
          },
        };
      }

      if (className === "Line" && asBoolean(attrs.closed, false)) {
        const polygonPoints: Array<{ x: number; y: number }> = [];
        for (let i = 0; i < points.length - 1; i += 2) {
          polygonPoints.push({
            x: points[i]! + nodeX,
            y: points[i + 1]! + nodeY,
          });
        }
        if (polygonPoints.length < 2) {
          warnings.push(`${path}: skipped polygon because less than 2 points were found.`);
          return null;
        }

        return {
          type: "shape",
          transform: {
            x: 0,
            y: 0,
            rotation,
            scaleX,
            scaleY,
          },
          fields: {
            _type: "shape",
            shapeType: "polygon",
            points: polygonPoints,
            closed: true,
            fill: asString(attrs.fill, "#3b82f6"),
            stroke: asString(attrs.stroke, "#000000"),
            strokeWidth: asNumber(attrs.strokeWidth, 1),
            opacity: asNumber(attrs.opacity, 1),
          },
          properties: {
            visible: asBoolean(attrs.visible, true),
          },
        };
      }

      const x1 = points[0]! + nodeX;
      const y1 = points[1]! + nodeY;
      const x2 = points[2]! + nodeX;
      const y2 = points[3]! + nodeY;

      if (className === "Arrow") {
        const pointerAtBeginning = asBoolean(attrs.pointerAtBeginning, false);
        const pointerAtEnd = asBoolean(attrs.pointerAtEnd, true);
        const arrowHead = pointerAtBeginning && pointerAtEnd
          ? "both"
          : pointerAtBeginning
            ? "start"
            : pointerAtEnd
              ? "end"
              : "none";

        return {
          type: "shape",
          transform: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
          fields: {
            _type: "shape",
            shapeType: "arrow",
            x1,
            y1,
            x2,
            y2,
            arrowHead,
            arrowSize: asNumber(attrs.pointerLength, 10),
            lineCap: ["butt", "round", "square"].includes(asString(attrs.lineCap))
              ? (asString(attrs.lineCap) as "butt" | "round" | "square")
              : "butt",
            dashArray: asNumberArray(attrs.dash),
            stroke: asString(attrs.stroke, "#000000"),
            strokeWidth: asNumber(attrs.strokeWidth, 1),
            opacity: asNumber(attrs.opacity, 1),
          },
          properties: {
            visible: asBoolean(attrs.visible, true),
          },
        };
      }

      return {
        type: "shape",
        transform: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
        fields: {
          _type: "shape",
          shapeType: "line",
          x1,
          y1,
          x2,
          y2,
          lineCap: ["butt", "round", "square"].includes(asString(attrs.lineCap))
            ? (asString(attrs.lineCap) as "butt" | "round" | "square")
            : "butt",
          dashArray: asNumberArray(attrs.dash),
          stroke: asString(attrs.stroke, "#000000"),
          strokeWidth: asNumber(attrs.strokeWidth, 1),
          opacity: asNumber(attrs.opacity, 1),
        },
        properties: {
          visible: asBoolean(attrs.visible, true),
        },
      };
    }

    warnings.push(`${path}: unsupported Konva node type \"${className}\" was skipped.`);
    return null;
  };

  const walk = (node: KonvaJsonNode, offsetX: number, offsetY: number, path: string): void => {
    const className = node.className;
    const attrs = node.attrs ?? {};
    const children = Array.isArray(node.children) ? node.children : [];

    if (className === "Stage" || className === "Layer" || className === "FastLayer") {
      children.forEach((child, index) => walk(child, offsetX, offsetY, `${path}/${child.className ?? "Unknown"}[${index}]`));
      return;
    }

    if (className === "Group") {
      const groupScaleX = asNumber(attrs.scaleX, 1);
      const groupScaleY = asNumber(attrs.scaleY, 1);
      const groupRotation = asNumber(attrs.rotation, 0);
      if (groupScaleX !== 1 || groupScaleY !== 1 || groupRotation !== 0) {
        warnings.push(`${path}: group transforms are only partially supported (translation only).`);
      }

      const nextOffsetX = offsetX + asNumber(attrs.x, 0);
      const nextOffsetY = offsetY + asNumber(attrs.y, 0);
      children.forEach((child, index) => walk(child, nextOffsetX, nextOffsetY, `${path}/${child.className ?? "Unknown"}[${index}]`));
      return;
    }

    const converted = convertNode(node, offsetX, offsetY, path);
    if (!converted) return;

    const validation = CanvasObjectSchema.safeParse({
      id: `generated-${objects.length + 1}`,
      ...converted,
    });

    if (!validation.success) {
      warnings.push(`${path}: mapped object failed schema validation and was skipped.`);
      return;
    }

    objects.push(converted);
  };

  walk(stageJson, 0, 0, "Stage");
  return { objects, warnings };
}

function convertKonvaCodeToCanvasObjects(code: string, width: number, height: number): SerializedResult {
  let stage: Konva.Stage | null = null;
  let mountEl: HTMLDivElement | null = null;

  try {
    mountEl = document.createElement("div");
    mountEl.style.position = "fixed";
    mountEl.style.left = "-99999px";
    mountEl.style.top = "-99999px";
    mountEl.style.width = `${width}px`;
    mountEl.style.height = `${height}px`;
    document.body.appendChild(mountEl);

    stage = new Konva.Stage({
      container: mountEl,
      width,
      height,
    });

    const layer = new Konva.Layer();
    stage.add(layer);

    new Function("container", "stage", "Konva", code)(layer, stage, Konva);
    stage.batchDraw();

    const stageJson = JSON.parse(stage.toJSON()) as KonvaJsonNode;
    return serializeStageToCanvasObjects(stageJson);
  } finally {
    stage?.destroy();
    if (mountEl && mountEl.parentNode) {
      mountEl.parentNode.removeChild(mountEl);
    }
  }
}

export function AiGenerateModal({ control }: Props) {
  const { addObject, content } = useEditor();

  // State
  const [originalImage, setOriginalImage] = useState<ReferenceImageState | null>(null);
  const [inputValue, setInputValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Iteration Settings
  const [autoIterate, setAutoIterate] = useState(true);
  const [maxIterations, setMaxIterations] = useState(3);

  // Accordion UI State
  const [openItemIds, setOpenItemIds] = useState<Set<string>>(new Set());
  const [isApplying, setIsApplying] = useState(false);
  const [isRefineInFlight, setIsRefineInFlight] = useState(false);
  const [capturedByMessageId, setCapturedByMessageId] = useState<Record<string, string>>({});

  const { messages, sendMessage, status, stop, setMessages } = useChat<SymbolCanvasUIMessage>({
    transport: new DefaultChatTransport({
      api: "/api/symbols/ai/generate",
    }),
    onError: (err: Error) => toast.error("AI error: " + err.message),
  });

  const isLoading = status === "streaming" || status === "submitted";
  const aiMessages = messages.filter((m) => m.role === "assistant");
  const completedIterations = aiMessages.length;
  const hasConversationStarted = messages.length > 0;

  // Reset when dialog closes
  useEffect(() => {
    if (!control.isOpen) {
      setOriginalImage((prev) => {
        if (prev?.previewUrl?.startsWith("blob:")) {
          URL.revokeObjectURL(prev.previewUrl);
        }
        return null;
      });
      setInputValue("");
      setMessages([]);
      setOpenItemIds(new Set());
      setIsApplying(false);
      setIsRefineInFlight(false);
      setCapturedByMessageId({});
    }
  }, [control.isOpen, setMessages]);

  useEffect(() => {
    if (!isLoading) {
      setIsRefineInFlight(false);
    }
  }, [isLoading]);

  const fileToDataUrl = useCallback((file: File): Promise<string | null> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  }, []);

  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please use an image file"); return; }
    if (hasConversationStarted) {
      toast.error("Reference image is locked after generation starts. Close and reopen to change it.");
      return;
    }

    const dataUrl = await fileToDataUrl(file);
    if (!dataUrl) {
      toast.error("Failed to load reference image.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setOriginalImage((prev) => {
      if (prev?.previewUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return {
        id: nanoid(),
        previewUrl,
        dataUrl,
        mediaType: file.type,
        filename: file.name,
      };
    });
  }, [fileToDataUrl, hasConversationStarted]);

  useEffect(() => {
    if (!control.isOpen) return;
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (item) void processFile(item.getAsFile()!);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [control.isOpen, processFile]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (hasConversationStarted) {
      toast.error("Reference image is locked after generation starts.");
      return;
    }
    const file = e.dataTransfer.files[0];
    if (file) void processFile(file);
  };

  const buildReferenceAttachment = useCallback((): FileUIPart | null => {
    if (!originalImage?.dataUrl) {
      toast.error("Reference image is missing.");
      return null;
    }

    return {
      type: "file",
      url: originalImage.dataUrl,
      mediaType: originalImage.mediaType,
      filename: originalImage.filename,
    };
  }, [originalImage]);

  const handleSend = useCallback(
    (customPrompt?: string) => {
      if (isLoading) return;

      const referenceAttachment = buildReferenceAttachment();
      if (!referenceAttachment) return;

      const promptText = customPrompt || inputValue.trim() || "Analyze this image and generate Konva.js code.";
      sendMessage({ text: promptText, files: [referenceAttachment] });

      if (!customPrompt) {
        setInputValue("");
      }
    },
    [buildReferenceAttachment, inputValue, isLoading, sendMessage],
  );

  const handleRefine = useCallback(
    (latestOutputDataUrl: string, refinePrompt: string) => {
      if (isLoading || isRefineInFlight) return;
      if (!latestOutputDataUrl) {
        toast.error("Latest output screenshot is missing.");
        return;
      }

      const referenceAttachment = buildReferenceAttachment();
      if (!referenceAttachment) return;

      setIsRefineInFlight(true);
      sendMessage({
        text: refinePrompt,
        files: [
          referenceAttachment,
          {
            type: "file",
            url: latestOutputDataUrl,
            mediaType: "image/png",
            filename: "latest-render.png",
          },
        ],
      });
    },
    [buildReferenceAttachment, isLoading, isRefineInFlight, sendMessage],
  );

  const handleCapture = useCallback((dataUrl: string, msgId: string) => {
    // Max iterations is a hard cap; AI decides whether to continue before that cap.
    if (!autoIterate || completedIterations >= maxIterations || isRefineInFlight || isLoading) {
      return;
    }

    const currentMessage = messages.find((m) => m.id === msgId && m.role === "assistant");
    const toolCall = currentMessage?.parts?.find(isToolUIPart);

    const outputArgs =
      toolCall?.type === "tool-generateSymbol" && toolCall?.state === "output-available"
        ? (toolCall.output as SymbolOutput)
        : null;

    if (!outputArgs?.shouldContinue) {
      return;
    }

    handleRefine(dataUrl, AUTO_REFINE_PROMPT);
  }, [autoIterate, completedIterations, handleRefine, isLoading, isRefineInFlight, maxIterations, messages]);

  const toggleAccordion = (id: string) => {
    setOpenItemIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Open the latest AI message automatically
  useEffect(() => {
     const lastAiMsg = [...messages].reverse().find(m => m.role === 'assistant');
     if (lastAiMsg && !openItemIds.has(lastAiMsg.id)) {
        setOpenItemIds(prev => new Set([...prev, lastAiMsg.id]));
     }
  }, [messages]);

  const handleApplyToEditor = useCallback(
    (outputArgs: SymbolOutput) => {
      if (isApplying) return;

      setIsApplying(true);
      try {
        const boardWidth = Math.max(1, Math.round(content.board.transform.width));
        const boardHeight = Math.max(1, Math.round(content.board.transform.height));
        const result = convertKonvaCodeToCanvasObjects(outputArgs.code, boardWidth, boardHeight);

        if (result.objects.length === 0) {
          toast.error("No transferable editor objects were produced.");
          return;
        }

        result.objects.forEach((obj) => addObject(obj));

        if (result.warnings?.length) {
          toast.warning(result.warnings[0] ?? "Some parts were omitted during conversion.");
        }

        toast.success(`Added ${result.objects.length} object(s) to editor.`);
        control.close();
      } catch {
        toast.error("Failed to apply AI result to editor.");
      } finally {
        setIsApplying(false);
      }
    },
    [addObject, content.board.transform.height, content.board.transform.width, control, isApplying],
  );

  const canSend = !isLoading && !!originalImage;

  return (
    <Dialog open={control.isOpen} onOpenChange={(open) => !open && control.close()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            AI Symbol Generator
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {/* Top Panel: Reference Image & Settings */}
          <div className="flex flex-col md:flex-row gap-4 mb-4">
             {/* Left: Dropzone */}
             <div className="flex-1">
                {!originalImage ? (
                  <div
                    onDrop={handleDrop}
                    onDragOver={(e) => e.preventDefault()}
                    onClick={() => {
                      if (hasConversationStarted) {
                        toast.error("Reference image is locked after generation starts.");
                        return;
                      }
                      fileInputRef.current?.click();
                    }}
                    className={`border-2 border-dashed border-border rounded-lg p-6 text-center transition-colors h-full flex flex-col justify-center items-center min-h-[160px] ${hasConversationStarted ? "cursor-not-allowed opacity-70" : "cursor-pointer hover:border-primary/50 hover:bg-muted/20"}`}
                  >
                    <Upload className="w-6 h-6 mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Drop reference image here</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (hasConversationStarted) {
                          toast.error("Reference image is locked after generation starts.");
                          return;
                        }
                        const f = e.target.files?.[0];
                        if (f) void processFile(f);
                      }}
                    />
                  </div>
                ) : (
                  <div className="relative group border rounded-lg bg-muted/20 h-full flex items-center justify-center p-2 min-h-[160px]">
                    <img src={originalImage.previewUrl} alt="Reference" className="max-h-32 object-contain" />
                    <Badge variant="secondary" className="absolute top-2 left-2 text-[10px]">Reference</Badge>
                    <Button
                      size="icon"
                      variant="destructive"
                      className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      disabled={hasConversationStarted}
                      onClick={() => {
                        if (hasConversationStarted) {
                          toast.error("Reference image is locked after generation starts.");
                          return;
                        }
                        setOriginalImage((prev) => {
                          if (prev?.previewUrl?.startsWith("blob:")) {
                            URL.revokeObjectURL(prev.previewUrl);
                          }
                          return null;
                        });
                      }}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                )}
             </div>

             {/* Right: Settings */}
             <div className="w-full md:w-64 border rounded-lg p-4 space-y-4 bg-muted/10">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auto-iterate" className="text-sm">Auto-Refine</Label>
                  <Switch id="auto-iterate" checked={autoIterate} onCheckedChange={setAutoIterate} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Max Iterations</Label>
                  <Select value={maxIterations.toString()} onValueChange={(v) => setMaxIterations(parseInt(v))} disabled={!autoIterate}>
                    <SelectTrigger className="h-8 text-xs">
                       <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                       <SelectItem value="1">1 Iteration</SelectItem>
                       <SelectItem value="2">2 Iterations</SelectItem>
                       <SelectItem value="3">3 Iterations</SelectItem>
                       <SelectItem value="5">5 Iterations</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {isLoading && (
                   <Button variant="outline" size="sm" className="w-full text-destructive" onClick={() => stop()}>
                     <StopCircle className="w-3 h-3 mr-2" /> Stop Generation
                   </Button>
                )}
             </div>
          </div>

          {/* Iteration Accordions */}
          <div className="space-y-2">
            {aiMessages.length === 0 && !isLoading && (
               <div className="text-center py-8 text-muted-foreground text-sm border rounded-lg border-dashed">
                 Upload an image and type a prompt to start generating.
               </div>
            )}
            
            {aiMessages.map((msg, index) => {
               const toolCall = msg.parts?.find(isToolUIPart);
               const isOpen = openItemIds.has(msg.id);
               const iterNumber = index + 1;
               
               let outputArgs: SymbolOutput | null = null;
               if (toolCall?.type === 'tool-generateSymbol' && toolCall?.state === 'output-available') {
                  outputArgs = toolCall.output as SymbolOutput;
               }

               const isStreamingThis = isLoading && index === aiMessages.length - 1 && toolCall?.state !== 'output-available';

               return (
                 <Collapsible
                   key={msg.id}
                   open={isOpen}
                   onOpenChange={() => toggleAccordion(msg.id)}
                   className="border rounded-lg bg-card overflow-hidden"
                 >
                   <CollapsibleTrigger className="flex items-center w-full p-3 hover:bg-muted/50 transition-colors text-left justify-between">
                      <div className="flex items-center gap-3">
                         {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                         <div className="flex items-center gap-2">
                           <span className="font-semibold text-sm">Iteration {iterNumber}</span>
                           {isStreamingThis && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
                         </div>
                      </div>
                      <div className="flex items-center gap-2">
                         {outputArgs && <Badge variant="secondary" className="text-xs px-2 py-0 h-5 font-normal">Complete</Badge>}
                      </div>
                   </CollapsibleTrigger>
                   
                   <CollapsibleContent className="border-t p-3 bg-muted/5">
                      {isStreamingThis && !outputArgs && (
                         <div className="flex items-center justify-center p-8 text-sm text-muted-foreground italic gap-2">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            AI is generating Konva code...
                         </div>
                      )}

                      {outputArgs && (
                         <div className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-[1fr,300px] gap-4">
                               <div className="space-y-2">
                                  <LocalKonvaPreview 
                                     code={outputArgs.code} 
                                     isStreaming={status === "streaming"}
                                     onCapture={(dataUrl) => {
                                      setCapturedByMessageId((prev) => ({ ...prev, [msg.id]: dataUrl }));
                                      handleCapture(dataUrl, msg.id);
                                     }}
                                  />
                               </div>
                               <div className="space-y-3 text-sm flex flex-col h-full">
                                  {outputArgs.changesSummary ? (
                                     <div className="bg-primary/5 p-3 rounded border text-xs">
                                        <div className="font-semibold mb-1 text-primary">AI Changes Summary</div>
                                        <p className="text-muted-foreground">{outputArgs.changesSummary}</p>
                                     </div>
                                  ) : outputArgs.description ? (
                                     <div className="bg-primary/5 p-3 rounded border text-xs">
                                        <div className="font-semibold mb-1 text-primary">Description</div>
                                        <p className="text-muted-foreground">{outputArgs.description}</p>
                                     </div>
                                  ) : null}

                                  <div className="flex-1" />
                                  <div className="flex flex-col gap-2 pt-4">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={async () => {
                                        try {
                                          await navigator.clipboard.writeText(outputArgs.code);
                                          toast.success("Konva code copied.");
                                        } catch {
                                          toast.error("Failed to copy Konva code.");
                                        }
                                      }}
                                    >
                                      <Copy className="w-3.5 h-3.5 mr-2" />
                                      Copy Konva Code
                                    </Button>

                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={isLoading || isRefineInFlight}
                                      onClick={() => {
                                        // Trigger manual refinement for this iteration using its captured preview image.
                                        const capturedDataUrl = capturedByMessageId[msg.id];
                                        if (capturedDataUrl) {
                                           handleRefine(capturedDataUrl, MANUAL_REFINE_PROMPT);
                                        } else {
                                           toast.error("Could not find captured preview for this iteration.");
                                        }
                                      }}
                                    >
                                      <RefreshCw className="w-3.5 h-3.5 mr-2" />
                                      Refine Further
                                    </Button>

                                    <Button
                                      size="sm"
                                      className="w-full shadow-sm"
                                      disabled={isApplying}
                                      onClick={() => void handleApplyToEditor(outputArgs)}
                                    >
                                      {isApplying ? (
                                        <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                                      ) : (
                                        <PlusCircle className="w-3.5 h-3.5 mr-2" />
                                      )}
                                      {isApplying ? "Applying..." : "Add to Editor"}
                                    </Button>
                                  </div>
                               </div>
                            </div>
                         </div>
                      )}
                      
                      {toolCall && toolCall.state === 'output-error' && (
                         <div className="p-3 bg-destructive/10 text-destructive text-sm rounded mt-2">
                            Failed to generate symbol: {toolCall.errorText}
                         </div>
                      )}
                   </CollapsibleContent>
                 </Collapsible>
               );
            })}
          </div>
        </div>

        {/* Input Footer */}
        <div className="mt-auto pt-4 border-t px-1">
          <div className="flex gap-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={aiMessages.length === 0 ? "Describe what to generate, or just click send…" : "Ask to fix or refine manually…"}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={isLoading || !originalImage}
            />
            <Button onClick={() => handleSend()} disabled={!canSend} size="icon">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
