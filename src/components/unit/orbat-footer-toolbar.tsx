"use client";

import React from "react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { Button } from "@/components/ui/button";
import { ChevronsDownUp, ChevronsUpDown, Plus, X } from "lucide-react";
import type { EntityId } from "@/types/base";

interface Props {
  onAddSubordinate?: () => void;
}

/**
 * Footer toolbar at the bottom of the ORBAT sidebar.
 * Shows selection count and quick actions.
 */
export function OrbatFooterToolbar({ onAddSubordinate }: Props) {
  const { selectedUnitIds, setSelectedUnits, unitMap, sideMap, sideGroupMap, update } =
    useScenarioStore();

  const selCount = selectedUnitIds.size;

  const expandAll = () => {
    update((s) => {
      for (const id of Object.keys(s.unitMap)) {
        if (s.unitMap[id].subUnits.length > 0) s.unitMap[id]._isOpen = true;
      }
      for (const id of Object.keys(s.sideMap)) s.sideMap[id]._isOpen = true;
      for (const id of Object.keys(s.sideGroupMap)) s.sideGroupMap[id]._isOpen = true;
    });
  };

  const collapseAll = () => {
    update((s) => {
      for (const id of Object.keys(s.unitMap)) s.unitMap[id]._isOpen = false;
      for (const id of Object.keys(s.sideMap)) s.sideMap[id]._isOpen = false;
      for (const id of Object.keys(s.sideGroupMap)) s.sideGroupMap[id]._isOpen = false;
    });
  };

  return (
    <footer className="flex items-center justify-between gap-1 px-2 py-1.5 border-t bg-muted/40 shrink-0">
      {/* Left: selection info */}
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        {selCount > 0 ? (
          <>
            <span className="font-medium tabular-nums">{selCount} selected</span>
            <button
              className="hover:text-foreground transition-colors"
              title="Clear selection"
              onClick={() => setSelectedUnits([])}
            >
              <X className="h-3 w-3" />
            </button>
          </>
        ) : (
          <span>No selection</span>
        )}
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-0.5">
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Add subordinate"
          disabled={selCount !== 1}
          onClick={onAddSubordinate}
        >
          <Plus className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Expand all"
          onClick={expandAll}
        >
          <ChevronsUpDown className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          title="Collapse all"
          onClick={collapseAll}
        >
          <ChevronsDownUp className="h-3 w-3" />
        </Button>
      </div>
    </footer>
  );
}
