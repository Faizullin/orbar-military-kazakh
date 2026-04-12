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
import { useNativeEditor } from "./native-editor-context";
import { LocalKonvaPreview } from "./local-konva-preview";
import type { SymbolOutput } from "./ai-generate-schema";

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

function convertKonvaCodeToStageJson(code: string, width: number, height: number): string {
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

    return stage.toJSON();
  } finally {
    stage?.destroy();
    if (mountEl && mountEl.parentNode) {
      mountEl.parentNode.removeChild(mountEl);
    }
  }
}

export function AiNativeGenerateModal({ control }: Props) {
  const { importStageJson } = useNativeEditor();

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
        const json = convertKonvaCodeToStageJson(outputArgs.code, 800, 600);
        importStageJson(json);
        control.close();
      } catch {
        toast.error("Failed to apply AI result to native editor.");
      } finally {
        setIsApplying(false);
      }
    },
    [control, importStageJson, isApplying],
  );

  const canSend = !isLoading && !!originalImage;

  return (
    <Dialog open={control.isOpen} onOpenChange={(open) => !open && control.close()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            AI Native Symbol Generator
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
                  <Label htmlFor="auto-iterate-native" className="text-sm">Auto-Refine</Label>
                  <Switch id="auto-iterate-native" checked={autoIterate} onCheckedChange={setAutoIterate} />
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
             </div>
          </div>

          {/* Iteration History */}
          <div className="space-y-4 pt-2">
            {aiMessages.map((msg, index) => {
              const toolCall = msg.parts?.find(isToolUIPart);
              const outputArgs =
                toolCall?.type === "tool-generateSymbol" && toolCall.state === "output-available"
                  ? (toolCall.output as SymbolOutput)
                  : null;

              if (!outputArgs) return null;

              const itemId = msg.id;
              const isOpen = openItemIds.has(itemId);

              return (
                <div key={itemId} className="border rounded-xl overflow-hidden shadow-sm bg-card transition-all hover:shadow-md">
                   <Collapsible open={isOpen} onOpenChange={() => toggleAccordion(itemId)}>
                      <CollapsibleTrigger asChild>
                         <button className="w-full flex items-center justify-between p-4 bg-muted/50 hover:bg-muted/80 transition-colors">
                            <div className="flex items-center gap-3">
                               <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs ring-1 ring-primary/20">
                                  {index + 1}
                               </div>
                               <div className="text-left">
                                  <h4 className="text-sm font-semibold tracking-tight">Iteration {index + 1}</h4>
                                  <p className="text-[10px] text-muted-foreground truncate max-w-[300px]">
                                     {outputArgs.changesSummary || "Initial generation"}
                                  </p>
                               </div>
                            </div>
                            {isOpen ? <ChevronDown className="w-4 h-4 text-muted-foreground" /> : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                         </button>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6 bg-background border-t">
                           <div className="space-y-2">
                              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider px-1">Visual Preview</p>
                              <div className="rounded-lg overflow-hidden border bg-slate-50 shadow-inner">
                                  <LocalKonvaPreview 
                                     code={outputArgs.code} 
                                     isStreaming={status === "streaming"}
                                     onCapture={(dataUrl) => {
                                      setCapturedByMessageId((prev) => ({ ...prev, [msg.id]: dataUrl }));
                                      handleCapture(dataUrl, msg.id);
                                     }}
                                  />
                               </div>
                           </div>
                           <div className="space-y-3 text-sm flex flex-col h-full">
                              <div>
                                 <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">AI Reasoning</p>
                                 <div className="p-3 rounded-lg bg-muted/30 border text-xs leading-relaxed text-foreground/90 font-medium italic">
                                    "{outputArgs.description}"
                                 </div>
                              </div>
                              
                              <div className="flex-1" />

                              <div className="grid grid-cols-1 gap-2 border-t pt-4 mt-2">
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
                                      <RefreshCw className={`w-3.5 h-3.5 mr-2 ${isRefineInFlight ? "animate-spin" : ""}`} />
                                      Refine Manually
                                    </Button>

                                    <Button
                                      size="sm"
                                      className="w-full shadow-sm"
                                      disabled={isApplying}
                                      onClick={() => handleApplyToEditor(outputArgs)}
                                    >
                                      {isApplying ? (
                                        <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
                                      ) : (
                                        <PlusCircle className="w-3.5 h-3.5 mr-2" />
                                      )}
                                      {isApplying ? "Applying..." : "Add to Native Canvas"}
                                    </Button>
                                  </div>
                               </div>
                            </div>
                      </CollapsibleContent>
                   </Collapsible>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer: Input Bar */}
        <div className="pt-4 border-t mt-auto flex flex-col gap-2">
          <div className="flex gap-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={hasConversationStarted ? "Suggest improvements (e.g., 'make the text larger', 'use a thicker stroke')..." : "Enter prompt or drop image to start..."}
              className="flex-1 shadow-sm h-10"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && canSend) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={isLoading || !originalImage}
            />
            <Button onClick={() => handleSend()} disabled={!canSend} size="icon" className="h-10 w-10">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
            {isLoading && (
               <Button variant="outline" size="icon" onClick={() => stop()} className="h-10 w-10 border-destructive text-destructive hover:bg-destructive/10">
                  <StopCircle className="w-4 h-4" />
               </Button>
            )}
          </div>
          {!hasConversationStarted && (
             <p className="text-[10px] text-muted-foreground text-center italic">
                Tip: Iterative refinement compares your rendering with the reference image automatically.
             </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
