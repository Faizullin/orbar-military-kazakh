"use client";

import { useEffect, useState } from "react";
import Konva from "konva";
import { Code2, Copy, Loader2, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DialogControl } from "@/hooks/use-dialog-control";
import { CanvasObjectSchema, type CanvasObject } from "./canvas.types";
import { useEditor } from "./editor-context";
import { toast } from "sonner";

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
      id: `serialized-${objects.length + 1}`,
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

// ── component ─────────────────────────────────────────────────────────────────

export function AiTextModal({ control }: { control: DialogControl }) {
  const { addObject } = useEditor();

  const [code, setCode] = useState("");
  const [jsonOutput, setJsonOutput] = useState("");
  const [contentObjectsOutput, setContentObjectsOutput] = useState("");
  const [serializedObjects, setSerializedObjects] = useState<Array<Omit<CanvasObject, "id">>>([]);
  const [error, setError] = useState<string | null>(null);
  const [serializationError, setSerializationError] = useState<string | null>(null);
  const [serializationWarnings, setSerializationWarnings] = useState<string[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [isSerializing, setIsSerializing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    if (!control.isOpen) {
      setCode("");
      setJsonOutput("");
      setContentObjectsOutput("");
      setSerializedObjects([]);
      setError(null);
      setSerializationError(null);
      setSerializationWarnings([]);
      setIsConverting(false);
      setIsSerializing(false);
      setIsApplying(false);
    }
  }, [control.isOpen]);

  const handleConvert = () => {
    if (!code.trim()) return;

    setIsConverting(true);
    setError(null);
    setSerializationError(null);
    setSerializationWarnings([]);
    setContentObjectsOutput("");
    setSerializedObjects([]);

    let stage: Konva.Stage | null = null;
    let mountEl: HTMLDivElement | null = null;

    try {
      mountEl = document.createElement("div");
      mountEl.style.position = "fixed";
      mountEl.style.left = "-99999px";
      mountEl.style.top = "-99999px";
      mountEl.style.width = "800px";
      mountEl.style.height = "600px";
      document.body.appendChild(mountEl);

      stage = new Konva.Stage({
        container: mountEl,
        width: 800,
        height: 600,
      });

      const layer = new Konva.Layer();
      stage.add(layer);

      new Function("container", "stage", "Konva", code)(layer, stage, Konva);
      stage.batchDraw();

      const stageJson = JSON.parse(stage.toJSON()) as KonvaJsonNode;
      setJsonOutput(JSON.stringify(stageJson, null, 2));

      setIsSerializing(true);
      try {
        const serialized = serializeStageToCanvasObjects(stageJson);
        setContentObjectsOutput(JSON.stringify(serialized.objects, null, 2));
        setSerializedObjects(serialized.objects);
        setSerializationWarnings(serialized.warnings);
      } catch (err) {
        setContentObjectsOutput("");
        setSerializedObjects([]);
        setSerializationError(err instanceof Error ? err.message : "Failed to serialize stage JSON to content objects");
      } finally {
        setIsSerializing(false);
      }
    } catch (err) {
      setJsonOutput("");
      setContentObjectsOutput("");
      setSerializedObjects([]);
      setError(err instanceof Error ? err.message : "Failed to convert code to stage JSON");
    } finally {
      stage?.destroy();
      if (mountEl && mountEl.parentNode) {
        mountEl.parentNode.removeChild(mountEl);
      }
      setIsConverting(false);
    }
  };

  const handleCopy = async (value: string) => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
  };

  const handleApply = () => {
    if (isApplying) return;

    if (error || serializationError) {
      toast.error("Fix conversion errors before applying.");
      return;
    }

    setIsApplying(true);
    try {
      if (!contentObjectsOutput.trim()) {
        toast.error("No content objects output to apply.");
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(contentObjectsOutput);
      } catch {
        toast.error("Content objects output is not valid JSON.");
        return;
      }

      if (!Array.isArray(parsed)) {
        toast.error("Content objects output must be a JSON array.");
        return;
      }

      const validObjects: Array<Omit<CanvasObject, "id">> = [];
      for (let i = 0; i < parsed.length; i += 1) {
        const candidate = parsed[i];
        const validation = CanvasObjectSchema.safeParse({
          id: `apply-${i + 1}`,
          ...(candidate as object),
        });

        if (!validation.success) {
          toast.error(`Object ${i + 1} failed validation. Fix conversion errors first.`);
          return;
        }

        const { id: _id, ...objectWithoutId } = validation.data;
        validObjects.push(objectWithoutId);
      }

      if (validObjects.length === 0) {
        toast.error("No valid content objects to apply.");
        return;
      }

      validObjects.forEach((obj) => addObject(obj));

      if (serializationWarnings.length > 0) {
        toast.warning(`Applied with ${serializationWarnings.length} warning(s).`);
      }

      toast.success(`Added ${validObjects.length} object(s) to editor.`);
      control.close();
    } catch {
      toast.error("Failed to apply content objects to editor.");
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <Dialog
      open={control.isOpen}
      onOpenChange={(open) => !open && control.close()}
    >
      <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Code2 className="w-4 h-4" />
            Konva Code to Stage JSON
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2 space-y-4">
          <Textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste Konva.js code here…"
            className="font-mono text-xs min-h-[220px]"
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Stage JSON Output
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleCopy(jsonOutput)}
                disabled={!jsonOutput}
              >
                <Copy className="w-3.5 h-3.5 mr-2" />
                Copy JSON
              </Button>
            </div>
            <Textarea
              value={jsonOutput}
              readOnly
              placeholder="Converted stage JSON will appear here..."
              className="font-mono text-xs min-h-[220px]"
            />
            {error ? (
              <p className="text-xs text-destructive">{error}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                Content Objects Output
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleCopy(contentObjectsOutput)}
                disabled={!contentObjectsOutput}
              >
                <Copy className="w-3.5 h-3.5 mr-2" />
                Copy Objects
              </Button>
            </div>
            <Textarea
              value={contentObjectsOutput}
              readOnly
              placeholder="Serialized content objects will appear here..."
              className="font-mono text-xs min-h-[220px]"
            />
            {serializationError ? (
              <p className="text-xs text-destructive">{serializationError}</p>
            ) : null}
            {serializationWarnings.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                Converted with {serializationWarnings.length} warning(s). Unsupported nodes were skipped.
              </p>
            ) : null}
          </div>
        </div>

        <div className="pt-2 border-t mt-auto flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={handleApply}
            disabled={
              isApplying ||
              isConverting ||
              isSerializing ||
              !!error ||
              !!serializationError ||
              serializedObjects.length === 0
            }
          >
            {isApplying ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <PlusCircle className="w-4 h-4 mr-2" />
            )}
            {isApplying ? "Applying..." : "Apply to Editor"}
          </Button>

          <Button
            className="flex-1"
            onClick={handleConvert}
            disabled={!code.trim() || isConverting || isSerializing || isApplying}
          >
            {isConverting ? "Converting..." : isSerializing ? "Serializing..." : "Convert to Stage JSON"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
