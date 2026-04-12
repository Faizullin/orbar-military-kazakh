"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import Konva from "konva";
import { Wand2, Upload, X, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
// eslint-disable-next-line @typescript-eslint/no-deprecated
import { experimental_useObject as useObject } from "@ai-sdk/react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CodeBlock,
  CodeBlockHeader,
  CodeBlockTitle,
  CodeBlockFilename,
  CodeBlockActions,
  CodeBlockCopyButton,
} from "@/components/ai-elements/code-block";
import type { DialogControl } from "@/hooks/use-dialog-control";
import { SymbolOutputSchema } from "./ai-generate-schema";
import { Param } from "@prisma/client/runtime/client";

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

type RawPart = { type: string; image?: string; mimeType?: string; text?: string };
type SubmitBody = { messages: { role: "user"; parts: RawPart[] }[] };

// ── KonvaPreview ──────────────────────────────────────────────────────────────

const KonvaPreview = memo(({ code }: { code: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const containerDiv = containerRef.current;
    if (!containerDiv || !code) return;
    setError(null);
    try {
      stageRef.current?.destroy();
      const stage = new Konva.Stage({ container: containerDiv, width: 800, height: 600 });
      const layer = new Konva.Layer();
      stage.add(layer);
      new Function("container", "stage", "Konva", code)(layer, stage, Konva);
      stageRef.current = stage;
      const scale = (containerDiv.clientWidth || 400) / 800;
      stage.scale({ x: scale, y: scale });
      stage.height(Math.round(600 * scale));
      stage.batchDraw();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Rendering error");
    }
    return () => { stageRef.current?.destroy(); stageRef.current = null; };
  }, [code]);

  return (
    <div className="border rounded-md overflow-hidden bg-white dark:bg-black mt-2">
      <div className="px-2 py-1 border-b bg-muted/30 text-[10px] uppercase font-bold text-muted-foreground flex items-center gap-1">
        <Wand2 className="w-3 h-3" /> Konva Preview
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

// ── component ─────────────────────────────────────────────────────────────────

export function AiGenerateDemoModal({ control }: { control: DialogControl }) {
  const [image, setImage] = useState<{ dataUrl: string; mimeType: string } | null>(null);
  const [inputValue, setInputValue] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { submit, object, isLoading, error } = useObject<typeof SymbolOutputSchema, ReturnType<typeof SymbolOutputSchema.parse>>({
    api: "/api/symbols/ai/generate-demo",
    schema: SymbolOutputSchema,
    onError: (err) => toast.error("AI error: " + err.message),
  });

  // Reset on close
  useEffect(() => {
    if (!control.isOpen) {
      setImage(null);
      setInputValue("");
    }
  }, [control.isOpen]);

  // Image ingestion
  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please use an image file"); return; }
    setImage(await fileToDataUrl(file));
  }, []);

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
    const file = e.dataTransfer.files[0];
    if (file) void processFile(file);
  };

  const handleSend = () => {
    const prompt = inputValue.trim() || "Analyze this image and generate Konva.js code.";
    type InputPart = Parameters<typeof submit>[0]["messages"][number]["parts"][number];
    const parts: InputPart[] = [];
    if (image) {
      parts.push({ type: "image", image: image.dataUrl, mimeType: image.mimeType });
    }
    parts.push({ type: "text", text: prompt });

    submit({ messages: [{ role: "user", parts }] });
    setInputValue("");
  };

  const canSend = !isLoading && (!!image || !!inputValue.trim());
  const code = object?.code;

  return (
    <Dialog open={control.isOpen} onOpenChange={(open) => !open && control.close()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="w-4 h-4" />
            Generate Symbol (Demo)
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
                <kbd className="px-1 py-0.5 rounded bg-muted text-xs">Ctrl+V</kbd>
                {" "}to paste, or click to browse
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) void processFile(f); }}
              />
            </div>
          ) : (
            <div className="relative group">
              <Image src={image.dataUrl} alt="input" width={400} height={160}
                className="w-full max-h-40 object-contain rounded border bg-muted/20"
                unoptimized
              />
              <Button size="icon" variant="ghost"
                className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={() => setImage(null)}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          )}

          {/* Input + send */}
          <div className="flex gap-2">
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Describe what to generate, or just click send…"
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              disabled={isLoading}
            />
            <Button onClick={handleSend} disabled={!canSend} size="icon">
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>

          {/* Streaming result */}
          {(object || isLoading) && (
            <div className="space-y-2">
              {object?.description && (
                <p className="text-xs text-muted-foreground italic">{object.description}</p>
              )}
              {code && (
                <>
                  <KonvaPreview code={code} />
                  <CodeBlock code={code} language="javascript">
                    <CodeBlockHeader>
                      <CodeBlockTitle>
                        <CodeBlockFilename>symbol.js</CodeBlockFilename>
                      </CodeBlockTitle>
                      <CodeBlockActions>
                        <CodeBlockCopyButton />
                      </CodeBlockActions>
                    </CodeBlockHeader>
                  </CodeBlock>
                </>
              )}
              {isLoading && !code && (
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" /> Generating…
                </div>
              )}
            </div>
          )}

          {error && (
            <p className="text-xs text-destructive">{error.message}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
