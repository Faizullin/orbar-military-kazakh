"use client";

import { Button } from "@/components/ui/button";
import { Sparkles, Wand2, BotMessageSquare } from "lucide-react";
import { useEditor } from "./editor-context";
import { elementRegistry, TOOLBAR_ELEMENT_KEYS } from "./element-registry";
import { AiGenerateModal } from "./ai-generate-modal";
import { AiGenerateDemoModal } from "./ai-generate-demo-modal";
import { AiTextModal } from "./ai-text-modal";
import { useDialogControl } from "@/hooks/use-dialog-control";

export function EditorToolbar() {
  const { addObject } = useEditor();
  const aiControl = useDialogControl();
  const aiDemoControl = useDialogControl();
  const aiTextControl = useDialogControl();

  return (
    <div className="flex items-center gap-1">
      {TOOLBAR_ELEMENT_KEYS.map((key) => {
        const def = elementRegistry[key];
        if (!def) return null;
        const Icon = def.icon;
        return (
          <Button
            key={key}
            variant="ghost"
            size="icon"
            title={`Add ${def.label}`}
            onClick={() => addObject(def.createDefault())}
          >
            <Icon className="w-4 h-4" />
          </Button>
        );
      })}
      <div className="w-px h-5 bg-border mx-0.5" />
      <Button
        variant="ghost"
        size="icon"
        title="Generate from screenshot (AI chat)"
        onClick={() => aiControl.open(undefined)}
      >
        <Sparkles className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        title="Generate symbol (AI demo)"
        onClick={() => aiDemoControl.open(undefined)}
      >
        <Wand2 className="w-4 h-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        title="Generate from text (AI)"
        onClick={() => aiTextControl.open(undefined)}
      >
        <BotMessageSquare className="w-4 h-4" />
      </Button>
      <AiGenerateModal control={aiControl} />
      <AiGenerateDemoModal control={aiDemoControl} />
      <AiTextModal control={aiTextControl} />
    </div>
  );
}
