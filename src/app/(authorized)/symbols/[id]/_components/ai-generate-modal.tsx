"use client";

import Image from "next/image";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockFilename,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ai-elements/code-block";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { DialogControl } from "@/hooks/use-dialog-control";
import type { SymbolCanvasUIMessage, SymbolCanvasUITools } from "@/lib/ai/types";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, DynamicToolUIPart, FileUIPart, isReasoningUIPart, isToolUIPart, ToolUIPart } from "ai";
import Konva from "konva";
import { Wand2 as KonvaIcon, Loader2, PlusCircle, Send, Sparkles, Upload, X } from "lucide-react";
import { nanoid } from "nanoid";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { AICanvasObject } from "./ai-generate-schema";
import { useEditor } from "./editor-context";

// ── helpers ───────────────────────────────────────────────────────────────────

function fileToDataUrl(file: File): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const mimeType = dataUrl.match(/data:(.*);base64/)?.[1] ?? "image/png";
      resolve({ dataUrl, mimeType });
    };
    reader.readAsDataURL(file);
  });
}

// ── component ─────────────────────────────────────────────────────────────────

interface Props {
  control: DialogControl;
}

interface SymbolOutput {
  code: string;
  description?: string;
  canvasObjects?: AICanvasObject[];
}

// ── KonvaPreview component ──────────────────────────────────────────────────

const KonvaPreview = memo(({ part }: { part: DynamicToolUIPart | ToolUIPart<SymbolCanvasUITools> }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { code } = part.output as SymbolOutput;

  useEffect(() => {
    const containerDiv = containerRef.current;
    if (!containerDiv || !code) return;

    setError(null);
    try {
      if (stageRef.current) {
        stageRef.current.destroy();
      }

      const stage = new Konva.Stage({
        container: containerDiv,
        width: 800,
        height: 600,
      });
      const layer = new Konva.Layer();
      stage.add(layer);

      new Function("container", "stage", "Konva", code)(layer, stage, Konva);

      stageRef.current = stage;

      const scale = (containerDiv.clientWidth || 400) / 800;
      stage.scale({ x: scale, y: scale });
      stage.height(Math.round(600 * scale));
      stage.batchDraw();
    } catch (err: unknown) {
      console.error("[KonvaPreview] error:", err);
      setError(err instanceof Error ? err.message : "Rendering error");
    }

    return () => {
      stageRef.current?.destroy();
      stageRef.current = null;
    };
  }, [code]);

  return (
    <div className="border rounded-md overflow-hidden bg-white dark:bg-black mt-2">
      <div className="flex items-center justify-between px-2 py-1 border-b bg-muted/30">
        <span className="text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
          <KonvaIcon className="w-3 h-3" />
          Konva Preview
        </span>
        <Badge variant="outline" className="text-[9px] h-4">
          {part.state === 'output-available' ? 'Final' : 'Generating...'}
        </Badge>
      </div>
      <div ref={containerRef} className="w-full min-h-[100px]" />
      {error && (
        <div className="p-2 bg-destructive/10 text-destructive text-[10px] border-t border-destructive/20 font-mono">
          Error: {error}
        </div>
      )}
    </div>
  );
});

KonvaPreview.displayName = "KonvaPreview";

export function AiGenerateModal({ control }: Props) {
  const { addObject } = useEditor();
  const [image, setImage] = useState<FileUIPart & {
    id: string;
  } | null>(null);
  const [inputValue, setInputValue] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, status } = useChat<SymbolCanvasUIMessage>({
    transport: new DefaultChatTransport({
      api: "/api/symbols/ai/generate",
    }),
    onError: (err: Error) => toast.error("AI error: " + err.message),
    // onFinish: (message) => {
    //   console.log("[onFinish] Message:", message);
    // }
  });

  const isLoading = status === "streaming" || status === "submitted";

  // ── Reset when dialog closes ───────────────────────────────────────────────
  useEffect(() => {
    if (!control.isOpen) {
      setImage(null);
      setInputValue("");
    }
  }, [control.isOpen]);

  // ── Image ingestion ────────────────────────────────────────────────────────
  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please use an image file"); return; }

    setImage({
      id: nanoid(),
      type: "file",
      url: URL.createObjectURL(file),
      mediaType: file.type,
      filename: file.name,
    });
  }, []);

  useEffect(() => {
    if (!control.isOpen) return;
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) =>
        i.type.startsWith("image/"),
      );
      if (item) void processFile(item.getAsFile()!);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [control.isOpen, processFile]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) void processFile(file);
  };

  const convertBlobUrlToDataUrl = async (
    url: string
  ): Promise<string | null> => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch {
      return null;
    }
  };




  // ── Send ──────────────────────────────────────────────────────────────────
  const handleSend = () => {
    const prompt = inputValue.trim() || "Analyze this image and generate Konva.js code.";
    const contentParts: SymbolCanvasUIMessage["parts"] = [
      { type: "text", text: prompt },
    ];
    Promise.all(
      (image ? [image] : []).map(async ({ id, ...item }) => {
        if (item.url && item.url.startsWith("blob:")) {
          const dataUrl = await convertBlobUrlToDataUrl(item.url);
          // If conversion failed, keep the original blob URL
           return {
            ...item,
            url: dataUrl ?? item.url,
          };
        }
        return item;
      })
    )
      .then((convertedFiles: FileUIPart[]) => {
        contentParts.push(...convertedFiles);
        sendMessage({
          role: "user",
          parts: contentParts,
        });
        setInputValue("");
      })
      .catch(() => {
        // Don't clear on error - user may want to retry
      });
  };

  const canSend = !isLoading && (!!image || !!inputValue.trim() || messages.length > 0);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Dialog open={control.isOpen} onOpenChange={(open) => !open && control.close()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Generate with AI Chat
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Drop zone / image preview */}
          {!image ? (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/20 transition-colors"
            >
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                Drop image here,{" "}
                <kbd className="px-1 py-0.5 rounded bg-muted text-xs">Ctrl+V</kbd>{" "}
                to paste, or click to browse
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void processFile(f);
                }}
              />
            </div>
          ) : (
            <div className="relative group">
              <Image
                src={image.url}
                alt="screenshot"
                width={400}
                height={160}
                className="w-full max-h-40 object-contain rounded border bg-muted/20"
                unoptimized
              />
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => setImage(null)}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}

          {/* Conversation history */}
          {messages.length > 0 && (
            <div className="max-h-48 overflow-y-auto space-y-2 text-xs border rounded-md p-2 bg-muted/10">
              {messages.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <span className="font-bold mb-1 text-[10px] uppercase opacity-50">
                    {m.role === 'user' ? 'You' : 'AI'}
                  </span>
                  <div className={`p-2 rounded-lg max-w-[95%] w-full ${m.role === 'user' ? 'bg-primary text-primary-foreground ml-auto w-auto' : 'bg-muted'}`}>
                    {m.parts?.map((part, partIdx) => {
                      if (part.type === 'text') {
                        const content = part.text.replace(/```[\s\S]*?```/g, '').trim();
                        if (!content) return null;
                        return (
                          <div key={partIdx} className="whitespace-pre-wrap mb-2 last:mb-0">
                            {content}
                          </div>
                        );
                      }

                      if (isReasoningUIPart(part)) {
                        return (
                          <Reasoning key={partIdx} isStreaming={status === 'streaming' && i === messages.length - 1}>
                            <ReasoningTrigger />
                            <ReasoningContent>{part.text}</ReasoningContent>
                          </Reasoning>
                        );
                      }

                      if (isToolUIPart(part)) {
                        ``

                        if (part.type === 'tool-generateSymbol') {
                          if (part.state === 'output-available') {
                            const args = part.output as SymbolOutput;
                            const hasObjects = args.canvasObjects && args.canvasObjects.length > 0;
                            return (
                              <div key={partIdx} className="space-y-2 mt-2">
                                {args.description && (
                                  <p className="text-xs text-muted-foreground italic">
                                    {args.description}
                                  </p>
                                )}
                                <KonvaPreview part={part} />
                                {hasObjects && (
                                  <Button
                                    size="sm"
                                    className="w-full gap-1.5"
                                    onClick={() => {
                                      args.canvasObjects!.forEach((obj) => addObject(obj));
                                      control.close();
                                    }}
                                  >
                                    <PlusCircle className="w-3.5 h-3.5" />
                                    Add to Canvas ({args.canvasObjects!.length} object{args.canvasObjects!.length !== 1 ? "s" : ""})
                                  </Button>
                                )}
                                {args.code && (
                                  <CodeBlock code={args.code} language="javascript">
                                    <CodeBlockHeader>
                                      <CodeBlockTitle>
                                        <CodeBlockFilename>symbol.js</CodeBlockFilename>
                                      </CodeBlockTitle>
                                      <CodeBlockActions>
                                        <CodeBlockCopyButton />
                                      </CodeBlockActions>
                                    </CodeBlockHeader>
                                  </CodeBlock>
                                )}
                              </div>
                            );
                          } else {
                            return (
                              <div key={partIdx} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Loader2 className="w-3 h-3 animate-spin" />
                                Generating symbol...
                              </div>
                            );
                          }
                        }

                        return (
                          <Tool key={partIdx}>
                            <ToolHeader
                              type={part.type}
                              state={part.state}
                              toolName={part.toolName}
                            />
                            <ToolContent>
                              <ToolInput input={part.input} />
                              {(part.state === 'output-available' || part.state === 'output-error') && (
                                <ToolOutput output={part.output} errorText={part.errorText} />
                              )}
                            </ToolContent>
                          </Tool>
                        );
                      }

                      return null;
                    })}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>AI is thinking…</span>
                </div>
              )}
            </div>
          )}

          {/* Input + send */}
          <div className="flex gap-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                messages.length === 0
                  ? "Describe what to generate, or just click send…"
                  : "Ask to fix or refine…"
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              disabled={isLoading}
            />
            <Button onClick={handleSend} disabled={!canSend} size="icon">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
