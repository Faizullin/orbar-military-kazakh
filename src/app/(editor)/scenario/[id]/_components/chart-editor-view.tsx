"use client";

import MilSymbol from "@/components/geo/ui/milsymbol";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useScenarioStore } from "@/store/use-scenario-store";
import type { EntityId } from "@/types/base";
import type { NUnit } from "@/types/internal-models";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import React, { useCallback, useRef, useState } from "react";
import { EditorModeHeader } from "./editor-mode-header";

interface Props {
  scenarioId: string;
}

/**
 * ORBAT Chart view — visual org-chart of the scenario hierarchy.
 * Uses CSS flexbox tree layout with SVG connector lines.
 * Pan via drag, zoom via buttons/wheel.
 */
export function ChartEditorView({ scenarioId }: Props) {
  const {
    sides,
    sideMap,
    sideGroupMap,
    unitMap,
    selectedUnitIds,
    setSelectedUnits,
  } = useScenarioStore();

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const zoomIn = () => setZoom((z) => Math.min(z * 1.2, 3));
  const zoomOut = () => setZoom((z) => Math.max(z / 1.2, 0.2));
  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => {
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      return Math.max(0.2, Math.min(3, z * delta));
    });
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0) return;
    setDragging(true);
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
    },
    [dragging],
  );

  const handlePointerUp = useCallback(() => {
    setDragging(false);
  }, []);

  return (
    <div className="flex flex-col h-screen bg-background">
      <EditorModeHeader scenarioId={scenarioId} activeMode="chart" />

      {/* Zoom controls */}
      <div className="absolute top-14 right-4 z-20 flex flex-col gap-1">
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={zoomIn} title="Zoom in">
          <ZoomIn className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={zoomOut} title="Zoom out">
          <ZoomOut className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" className="h-8 w-8" onClick={resetView} title="Reset view">
          <Maximize2 className="h-4 w-4" />
        </Button>
        <span className="text-[9px] text-center text-muted-foreground tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
      </div>

      {/* Chart canvas */}
      <div
        ref={containerRef}
        className={cn(
          "flex-1 overflow-hidden select-none",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <div
          className="inline-flex flex-col items-center pt-8 pb-20 px-8 min-w-full min-h-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "top center",
          }}
        >
          {sides.map((sideId) => {
            const side = sideMap[sideId];
            if (!side) return null;

            return (
              <div key={sideId} className="mb-10">
                {/* Side header */}
                <div className="flex justify-center mb-4">
                  <div className="bg-muted border rounded-lg px-4 py-2 text-center">
                    <div className="text-xs font-bold">{side.name}</div>
                    <div className="text-[9px] text-muted-foreground mt-0.5">
                      {side.standardIdentity === "3"
                        ? "Friend"
                        : side.standardIdentity === "6"
                          ? "Hostile"
                          : side.standardIdentity === "4"
                            ? "Neutral"
                            : ""}
                    </div>
                  </div>
                </div>

                {/* Groups */}
                <div className="flex gap-12 justify-center">
                  {side.groups.map((groupId) => {
                    const group = sideGroupMap[groupId];
                    if (!group) return null;

                    return (
                      <div key={groupId} className="flex flex-col items-center">
                        {/* Group label */}
                        <div className="text-[9px] text-muted-foreground font-semibold mb-3 bg-muted/50 rounded px-2 py-0.5 border">
                          {group.name}
                        </div>

                        {/* Top-level units in this group */}
                        <div className="flex gap-6 items-start">
                          {group.subUnits.map((unitId) => (
                            <ChartUnitNode
                              key={unitId}
                              unitId={unitId}
                              unitMap={unitMap}
                              selectedUnitIds={selectedUnitIds}
                              onSelect={(id) => setSelectedUnits([id])}
                            />
                          ))}
                        </div>
                        {group.subUnits.length === 0 && (
                          <div className="text-[9px] text-muted-foreground/40 italic py-4">
                            No units
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {sides.length === 0 && (
            <div className="text-sm text-muted-foreground/50 py-20">
              No sides defined. Add a side in the ORBAT tab.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Recursive chart unit node with connector lines
// ---------------------------------------------------------------------------

interface ChartUnitNodeProps {
  unitId: EntityId;
  unitMap: Record<EntityId, NUnit>;
  selectedUnitIds: Set<EntityId>;
  onSelect: (id: EntityId) => void;
}

function ChartUnitNode({ unitId, unitMap, selectedUnitIds, onSelect }: ChartUnitNodeProps) {
  const unit = unitMap[unitId];
  if (!unit) return null;

  const hasChildren = unit.subUnits.length > 0;
  const isSelected = selectedUnitIds.has(unitId);

  return (
    <div className="flex flex-col items-center">
      {/* Unit card */}
      <button
        className={cn(
          "flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg border transition-all hover:shadow-md",
          isSelected
            ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-md"
            : "border-border bg-card hover:border-muted-foreground/40",
        )}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(unitId);
        }}
      >
        <div className="w-8 h-8 flex items-center justify-center">
          <MilSymbol sidc={unit._state?.sidc || unit.sidc} size={28} />
        </div>
        <span className="text-[10px] font-medium leading-tight text-center max-w-[80px] truncate">
          {unit.name}
        </span>
        {unit.shortName && (
          <span className="text-[8px] text-muted-foreground leading-tight truncate max-w-[80px]">
            {unit.shortName}
          </span>
        )}
      </button>

      {/* Connector line down to children */}
      {hasChildren && (
        <>
          <div className="w-px h-4 bg-border" />

          {/* Horizontal connector bar */}
          {unit.subUnits.length > 1 && (
            <div className="relative w-full flex justify-center">
              <div
                className="h-px bg-border absolute top-0"
                style={{
                  left: `${100 / (unit.subUnits.length * 2)}%`,
                  right: `${100 / (unit.subUnits.length * 2)}%`,
                }}
              />
            </div>
          )}

          {/* Children */}
          <div className="flex gap-4 items-start pt-0">
            {unit.subUnits.map((childId) => (
              <div key={childId} className="flex flex-col items-center">
                <div className="w-px h-4 bg-border" />
                <ChartUnitNode
                  unitId={childId}
                  unitMap={unitMap}
                  selectedUnitIds={selectedUnitIds}
                  onSelect={onSelect}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
