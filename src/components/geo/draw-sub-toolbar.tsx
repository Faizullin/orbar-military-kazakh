"use client";

import { useState, useEffect } from "react";
import OLMap from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import { Icon } from "@iconify/react";
import ToolbarButton from "./ui/toolbar-button";
import { BaseToolbar } from "./ui/base-toolbar";
import { useEditingInteraction } from "@/hooks/use-editing-interaction";
import { useMainToolbarStore } from "@/store/use-main-toolbar-store";
import { useUiStore } from "@/store/use-ui-store";

interface Props {
  olMap: OLMap;
  layer: VectorLayer<any> | null;
  onAdd?: (feature: any, layer: any) => void;
  onModify?: (features: any[]) => void;
  onDelete?: () => void;
  deleteEnabled?: boolean;
}

/**
 * Draw sub-toolbar — shown as a floating panel above the main bottom bar
 * when "Draw" is toggled in the main toolbar.
 */
export function DrawSubToolbar({ olMap, layer, onAdd, onModify, onDelete, deleteEnabled = false }: Props) {
  const [addMultiple, setAddMultiple] = useState(false);
  const [snap, setSnap] = useState(true);
  const [freehand, setFreehand] = useState(false);
  const clearToolbar = useMainToolbarStore((s) => s.clearToolbar);
  const setEditToolbarActive = useUiStore((s) => s.setEditToolbarActive);

  const {
    startDrawing,
    currentDrawType,
    startModify,
    isModifying,
    cancel,
    isDrawing,
  } = useEditingInteraction(olMap, layer ?? new VectorLayer(), {
    onAdd,
    onModify,
    addMultiple,
  });

  useEffect(() => {
    setEditToolbarActive(isDrawing || isModifying);
  }, [isDrawing, isModifying, setEditToolbarActive]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") { cancel(); clearToolbar(); }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [cancel, clearToolbar]);

  return (
    <BaseToolbar className="shadow-md pointer-events-auto">
      <span className="text-muted-foreground text-xs font-medium px-2 hidden sm:block">Draw</span>
      <div className="w-px bg-border self-stretch mx-1" />

      <ToolbarButton title="Select" onClick={cancel} active={!currentDrawType && !isModifying}>
        <Icon icon="mdi:cursor-default-outline" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Draw point" onClick={() => startDrawing("Point")} active={currentDrawType === "Point"}>
        <Icon icon="mdi:map-marker" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Draw line" onClick={() => startDrawing("LineString")} active={currentDrawType === "LineString"}>
        <Icon icon="mdi:vector-line" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Draw polygon" onClick={() => startDrawing("Polygon")} active={currentDrawType === "Polygon"}>
        <Icon icon="mdi:vector-triangle" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Draw circle" onClick={() => startDrawing("Circle")} active={currentDrawType === "Circle"}>
        <Icon icon="mdi:vector-circle-variant" className="h-5 w-5" />
      </ToolbarButton>

      <div className="w-px bg-border self-stretch mx-1" />

      <ToolbarButton title="Snap to features" onClick={() => setSnap(!snap)} active={snap}>
        <Icon icon="mdi:magnet" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Freehand drawing" onClick={() => setFreehand(!freehand)} active={freehand}>
        <Icon icon="mdi:gesture" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Modify features" onClick={startModify} active={isModifying}>
        <Icon icon="mdi:square-edit-outline" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton
        title="Keep tool active after drawing"
        onClick={() => setAddMultiple(!addMultiple)}
        active={addMultiple}
      >
        <Icon icon={addMultiple ? "mdi:lock-outline" : "mdi:lock-open-variant-outline"} className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Delete selected" disabled={!deleteEnabled} onClick={onDelete}>
        <Icon icon="mdi:trash-can-outline" className="h-5 w-5" />
      </ToolbarButton>

      <div className="w-px bg-border self-stretch mx-1" />
      <ToolbarButton title="Close toolbar" onClick={clearToolbar}>
        <Icon icon="mdi:close" className="h-5 w-5" />
      </ToolbarButton>
    </BaseToolbar>
  );
}
