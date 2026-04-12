"use client";

import { Button } from "@/components/ui/button";
import { Square, Circle, Type, MousePointer2 } from "lucide-react";
import { useNativeEditor } from "./native-editor-context";

export function NativeEditorToolbar() {
  const { addShape, stage } = useNativeEditor();
  const isReady = !!stage;

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => {}} // Select tool (future)
        title="Select Tool"
      >
        <MousePointer2 className="w-4 h-4" />
      </Button>
      <div className="w-px h-4 bg-border mx-1" />
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-primary"
        disabled={!isReady}
        onClick={() => addShape("rect")}
        title="Add Rectangle"
      >
        <Square className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-red-500"
        disabled={!isReady}
        onClick={() => addShape("circle")}
        title="Add Circle"
      >
        <Circle className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        disabled={!isReady}
        onClick={() => addShape("text")}
        title="Add Text"
      >
        <Type className="w-4 h-4" />
      </Button>
    </div>
  );
}
