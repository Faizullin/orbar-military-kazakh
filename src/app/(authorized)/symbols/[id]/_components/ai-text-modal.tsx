"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import Konva from "konva";
import { Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DialogControl } from "@/hooks/use-dialog-control";

// ── KonvaPreview ──────────────────────────────────────────────────────────────

const KonvaPreview = memo(({ code }: { code: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const renderPreview = useCallback(() => {
    const div = containerRef.current;
    if (!div || !code) return;
    try {
      stageRef.current?.destroy();
      const stage = new Konva.Stage({ container: div, width: 800, height: 600 });
      const layer = new Konva.Layer();
      stage.add(layer);
      new Function("container", "stage", "Konva", code)(layer, stage, Konva);
      stageRef.current = stage;
      const scale = (div.clientWidth || 400) / 800;
      stage.scale({ x: scale, y: scale });
      stage.height(Math.round(600 * scale));
      stage.batchDraw();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rendering error");
    }
  }, [code]);

  useEffect(() => {
    renderPreview();
    return () => {
      stageRef.current?.destroy();
      stageRef.current = null;
    };
  }, [renderPreview]);

  return (
    <div className="border rounded-md overflow-hidden bg-white dark:bg-black">
      <div ref={containerRef} className="w-full min-h-[160px]" />
      {error && (
        <p className="p-2 text-destructive text-[10px] border-t border-destructive/20 font-mono">
          {error}
        </p>
      )}
    </div>
  );
});
KonvaPreview.displayName = "KonvaPreview";

// ── component ─────────────────────────────────────────────────────────────────

export function AiTextModal({ control }: { control: DialogControl }) {
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState("");

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setCode("");
      setPreview("");
      control.close();
    }
  };

  return (
    <Dialog open={control.isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Code2 className="w-4 h-4" />
            Code Preview
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <Textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste Konva.js code here…"
            rows={8}
            className="font-mono text-xs"
          />
          <Button
            className="w-full"
            onClick={() => setPreview(code)}
            disabled={!code.trim()}
          >
            Run Preview
          </Button>
          {preview && <KonvaPreview code={preview} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
