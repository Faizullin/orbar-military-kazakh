"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Save,
  Loader2,
  Home,
  Sparkles,
  Download,
  FileImage,
  FileText,
  RefreshCw,
} from "lucide-react";
import { NativeEditorCanvas } from "./native-editor-canvas";
import { NativeEditorToolbar } from "./native-editor-toolbar";
import { NativeEditorProvider, useNativeEditor } from "./native-editor-context";
import Link from "next/link";
import { useDialogControl } from "@/hooks/use-dialog-control";
import { AiNativeGenerateModal } from "./ai-native-generate-modal";
import { NativePropertiesPanel } from "./native-properties-panel";
import { toast } from "sonner";
import { useState } from "react";
import { api } from "@/trpc/react";
import Konva from "konva";

function getPngDataUrl(stage: Konva.Stage, pixelRatio = 2): string {
  return stage.toDataURL({
    mimeType: "image/png",
    pixelRatio,
  });
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return await res.blob();
}

function stageToSvgDocument(stage: Konva.Stage, pngDataUrl: string): string {
  const width = Math.max(1, Math.round(stage.width()));
  const height = Math.max(1, Math.round(stage.height()));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<image href="${pngDataUrl}" x="0" y="0" width="${width}" height="${height}" />`,
    "</svg>",
  ].join("\n");
}

async function uploadSymbolAsset(params: {
  symbolId: string;
  file: File;
  action: "attachment" | "thumbnail";
}) {
  const form = new FormData();
  form.append("file", params.file);
  form.append("action", params.action);

  const res = await fetch(`/api/symbols/${params.symbolId}/upload`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const payload = await res.json().catch(() => null);
    throw new Error(payload?.message || payload?.error || `Upload failed with status ${res.status}`);
  }

  return res.json();
}

function NativeEditorContent({ initialData }: { initialData?: string }) {
  const { save, isSaving, isLoading, symbolId, stage } = useNativeEditor();
  const aiGenerateControl = useDialogControl();
  const utils = api.useUtils();
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isConverting, setIsConverting] = useState(false);

  const exportPng = () => {
    if (!stage) {
      toast.error("Canvas is not ready yet.");
      return;
    }

    try {
      const png = getPngDataUrl(stage, 2);
      downloadDataUrl(png, `${symbolId}-native.png`);
      toast.success("PNG exported.");
    } catch (e) {
      console.error("PNG export failed:", e);
      toast.error("Failed to export PNG.");
    }
  };

  const exportPdf = async () => {
    if (!stage || isExportingPdf) return;

    setIsExportingPdf(true);
    try {
      const { jsPDF } = await import("jspdf");
      const png = getPngDataUrl(stage, 2);
      const width = Math.max(1, Math.round(stage.width()));
      const height = Math.max(1, Math.round(stage.height()));
      const orientation = width >= height ? "landscape" : "portrait";

      const pdf = new jsPDF({
        orientation,
        unit: "px",
        format: [width, height],
      });
      pdf.addImage(png, "PNG", 0, 0, width, height, undefined, "FAST");
      pdf.save(`${symbolId}-native.pdf`);
      toast.success("PDF exported.");
    } catch (e) {
      console.error("PDF export failed:", e);
      toast.error("Failed to export PDF.");
    } finally {
      setIsExportingPdf(false);
    }
  };

  const convertToBackendImage = async () => {
    if (!stage || isConverting) return;

    setIsConverting(true);
    try {
      const pngDataUrl = getPngDataUrl(stage, 2);
      const svgDocument = stageToSvgDocument(stage, pngDataUrl);

      const svgFile = new File([svgDocument], `${symbolId}-native.svg`, {
        type: "image/svg+xml",
      });

      const pngBlob = await dataUrlToBlob(pngDataUrl);
      const pngFile = new File([pngBlob], `${symbolId}-thumbnail.png`, {
        type: "image/png",
      });

      await uploadSymbolAsset({ symbolId, file: svgFile, action: "attachment" });
      await uploadSymbolAsset({ symbolId, file: pngFile, action: "thumbnail" });

      await Promise.all([
        utils.topographicSymbol.getById.invalidate({ id: symbolId }),
        utils.topographicSymbol.list.invalidate(),
      ]);

      toast.success("Backend image updated. Attachment and thumbnail were refreshed.");
    } catch (e) {
      console.error("Backend image conversion failed:", e);
      const message = e instanceof Error ? e.message : "Failed to convert and upload backend image.";
      toast.error(message);
    } finally {
      setIsConverting(false);
    }
  };

  const isStageReady = !!stage;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-muted/10">
      {/* Header/Actions */}
      <div className="flex items-center justify-between p-4 border-b bg-background/50 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <Link href={`/symbols/${symbolId}`}>
            <Button variant="outline" size="sm">
              <Home className="w-4 h-4 mr-2" />
              Standard Editor
            </Button>
          </Link>
          <div className="w-px h-6 bg-border" />
          <NativeEditorToolbar />
          <div className="w-px h-6 bg-border" />
          <Button 
            variant="outline" 
            size="sm" 
            className="text-primary hover:text-primary hover:bg-primary/5 border-primary/20 shadow-sm"
            onClick={() => aiGenerateControl.open()}
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Generate with AI
          </Button>
        </div>
        <div className="flex items-center gap-2">
           <div className="text-xs text-muted-foreground mr-4 font-mono">
              Mode: Native stage.toJSON()
           </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={!isStageReady || isExportingPdf || isConverting}>
                {isExportingPdf || isConverting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled={!isStageReady} onClick={exportPng}>
                <FileImage className="mr-2 h-4 w-4" />
                Export PNG
              </DropdownMenuItem>
              <DropdownMenuItem disabled={!isStageReady || isExportingPdf} onClick={() => void exportPdf()}>
                <FileText className="mr-2 h-4 w-4" />
                Export PDF
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={!isStageReady || isConverting} onClick={() => void convertToBackendImage()}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Convert to Backend Image
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            onClick={save}
            disabled={isSaving}
            variant="outline"
            size="icon"
            className="shadow-highlight"
            title="Save JSON to backend"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Canvas Area */}
        <div className="flex-1 relative bg-slate-100 dark:bg-slate-900 overflow-hidden">
          <div className="absolute inset-0 overflow-auto flex items-center justify-center p-8">
             <NativeEditorCanvas initialData={initialData} />
          </div>
        </div>

        {/* Properties Panel */}
        <div className="w-80 border-l bg-background/50 backdrop-blur-sm overflow-y-auto">
          <NativePropertiesPanel />
        </div>
      </div>
      <AiNativeGenerateModal control={aiGenerateControl} />
    </div>
  );
}

interface SymbolNativeEditorProps {
  symbolId: string;
  initialData?: string;
}

export function SymbolNativeEditor({ symbolId, initialData }: SymbolNativeEditorProps) {
  return (
    <NativeEditorProvider symbolId={symbolId} initialData={initialData}>
      <NativeEditorContent initialData={initialData} />
    </NativeEditorProvider>
  );
}
