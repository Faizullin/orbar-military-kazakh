"use client";

import React, { useState } from "react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { useMainToolbarStore } from "@/store/use-main-toolbar-store";
import { Button } from "@/components/ui/button";
import {
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Layers,
  ChevronDown,
  ChevronRight,
  Pencil,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { EntityId } from "@/types/base";

/**
 * Layers sidebar panel.
 * Lists all scenario feature layers. Each layer can be shown/hidden,
 * renamed, deleted, or set as the active draw target.
 */
export function ScenarioLayersPanel() {
  const { layers, layerMap, featureMap, addLayer, updateLayer, deleteLayer } =
    useScenarioStore();
  const { activeLayerId, setActiveLayerId } = useMainToolbarStore();
  const [renamingId, setRenamingId] = useState<EntityId | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const startRename = (id: EntityId, current: string) => {
    setRenamingId(id);
    setRenameValue(current);
  };

  const commitRename = (id: EntityId) => {
    const name = renameValue.trim();
    if (name) updateLayer(id, { name });
    setRenamingId(null);
  };

  const handleAddLayer = () => {
    const id = addLayer("New Layer");
    setActiveLayerId(id);
    startRename(id, "New Layer");
  };

  return (
    <div className="flex flex-col h-full text-xs select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/20">
        <span className="font-semibold text-muted-foreground uppercase tracking-widest text-[10px]">
          Feature Layers
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Add layer"
          onClick={handleAddLayer}
        >
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Layer list */}
      <div className="flex-1 overflow-y-auto">
        {layers.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 px-4 text-center text-muted-foreground/60">
            <Layers className="h-8 w-8 opacity-30" />
            <p className="text-[11px] leading-relaxed">
              No layers yet.
              <br />
              Add a layer, then use the Draw toolbar to place features.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs mt-1 gap-1"
              onClick={handleAddLayer}
            >
              <Plus className="h-3 w-3" /> Add layer
            </Button>
          </div>
        ) : (
          layers.map((layerId) => {
            const layer = layerMap[layerId];
            if (!layer) return null;
            const isActive = activeLayerId === layerId;
            const featureCount = layer.features.length;

            return (
              <div
                key={layerId}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 border-b border-border/30 cursor-pointer transition-colors group",
                  isActive
                    ? "bg-primary/10 border-l-2 border-l-primary"
                    : "hover:bg-muted/40",
                )}
                onClick={() => setActiveLayerId(isActive ? null : layerId)}
              >
                {/* Expand/collapse chevron (future: show features list) */}
                <span className="h-4 w-4 flex items-center justify-center text-muted-foreground/50 shrink-0">
                  {featureCount > 0 ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronRight className="h-3 w-3" />
                  )}
                </span>

                {/* Layer name / inline rename */}
                {renamingId === layerId ? (
                  <input
                    autoFocus
                    className="flex-1 min-w-0 bg-background border border-primary rounded px-1 text-xs focus:outline-none"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitRename(layerId);
                      if (e.key === "Escape") setRenamingId(null);
                      e.stopPropagation();
                    }}
                    onBlur={() => commitRename(layerId)}
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span className="flex-1 truncate font-medium">{layer.name}</span>
                )}

                {/* Feature count badge */}
                <span className="text-[9px] tabular-nums text-muted-foreground/60 shrink-0 bg-muted rounded px-1">
                  {featureCount}
                </span>

                {/* Row actions (visible on hover) */}
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <button
                    className="h-5 w-5 flex items-center justify-center rounded hover:bg-muted"
                    title="Rename"
                    onClick={(e) => {
                      e.stopPropagation();
                      startRename(layerId, layer.name);
                    }}
                  >
                    <Pencil className="h-3 w-3 text-muted-foreground" />
                  </button>
                  <button
                    className="h-5 w-5 flex items-center justify-center rounded hover:bg-muted"
                    title={layer.isHidden ? "Show layer" : "Hide layer"}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateLayer(layerId, { isHidden: !layer.isHidden });
                    }}
                  >
                    {layer.isHidden ? (
                      <EyeOff className="h-3 w-3 text-muted-foreground/50" />
                    ) : (
                      <Eye className="h-3 w-3 text-muted-foreground" />
                    )}
                  </button>
                  <button
                    className="h-5 w-5 flex items-center justify-center rounded hover:bg-destructive/10"
                    title="Delete layer"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (activeLayerId === layerId) setActiveLayerId(null);
                      deleteLayer(layerId);
                    }}
                  >
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </button>
                </div>

                {/* Active indicator */}
                {isActive && (
                  <Check className="h-3 w-3 text-primary shrink-0" />
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer hint */}
      {layers.length > 0 && (
        <div className="px-3 py-2 border-t text-[10px] text-muted-foreground/50 leading-relaxed bg-muted/10">
          Click a layer to select it as the active draw target. Use the{" "}
          <strong>Draw</strong> toolbar below to add features.
        </div>
      )}
    </div>
  );
}
