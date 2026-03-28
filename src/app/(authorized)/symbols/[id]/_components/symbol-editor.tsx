"use client";

import { Button } from "@/components/ui/button";
import { Save, Undo, Redo, Loader2 } from "lucide-react";
import { EditorCanvas } from "./editor-canvas";
import { EditorToolbar } from "./editor-toolbar";
import { PropertiesPanel } from "./properties-panel";
import { EditorProvider, useEditor } from "./editor-context";
import { useKeyboardShortcuts } from "./use-keyboard-shortcuts";

function EditorContent() {
  const { content, save, isSaving, isLoading, undo, redo, canUndo, canRedo } = useEditor();
  useKeyboardShortcuts();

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
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
            <Undo className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)">
            <Redo className="w-4 h-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-2" />
          <EditorToolbar />
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={save}
            disabled={isSaving}
            className="shadow-highlight"
          >
            {isSaving ? (
              <Loader2 className="mr-2 w-4 h-4 animate-spin" />
            ) : (
              <Save className="mr-2 w-4 h-4" />
            )}
            {isSaving ? "Saving..." : "Save Symbol"}
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Canvas Area */}
        <div className="flex-1 relative bg-slate-100 dark:bg-slate-900 overflow-hidden">
          <div className="absolute inset-0 overflow-auto flex items-center justify-center p-8">
            <div
              className="bg-white dark:bg-black shadow-2xl border border-border/50"
              style={{
                width: content.board.transform.width,
                height: content.board.transform.height,
                backgroundColor: content.board.fields.backgroundColor
              }}
            >
              <EditorCanvas />
            </div>
          </div>
        </div>

        {/* Properties Panel */}
        <div className="w-80 border-l bg-background/50 backdrop-blur-sm overflow-y-auto">
          <PropertiesPanel />
        </div>
      </div>
    </div>
  );
}

interface SymbolEditorProps {
  symbolId: string;
  initialData?: string;
}

export function SymbolEditor({ symbolId, initialData }: SymbolEditorProps) {
  return (
    <EditorProvider symbolId={symbolId} initialData={initialData}>
      <EditorContent />
    </EditorProvider>
  );
}
