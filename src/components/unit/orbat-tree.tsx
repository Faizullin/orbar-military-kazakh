"use client";

import React, { useCallback, useState, useRef } from "react";
import { useScenarioStore } from "@/store/use-scenario-store";
import MilSymbol from "@/components/geo/ui/milsymbol";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  UnitContextMenuWrapper,
  type UnitMenuAction,
} from "@/components/unit/unit-context-menu";
import {
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  Plus,
  Shield,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
  FolderPlus,
} from "lucide-react";
import { DraggableTreeRow, type DropPlacement } from "@/components/unit/tree-dnd";
import { cn } from "@/lib/utils";
import type { EntityId } from "@/types/base";
import type { NUnit } from "@/types/internal-models";
import type { SidValue } from "@/symbology/values";

// ---------------------------------------------------------------------------
// Side identity → colour accent
// ---------------------------------------------------------------------------
function getSideAccent(standardIdentity: SidValue | undefined) {
  switch (standardIdentity) {
    case "3": // Friend
    case "2": // Assumed Friend
      return {
        border: "border-l-blue-500",
        bg: "bg-blue-50 dark:bg-blue-950/30",
        text: "text-blue-900 dark:text-blue-100",
      };
    case "6": // Hostile
    case "5": // Suspect/Joker
      return {
        border: "border-l-red-500",
        bg: "bg-red-50 dark:bg-red-950/30",
        text: "text-red-900 dark:text-red-100",
      };
    case "4": // Neutral
      return {
        border: "border-l-green-500",
        bg: "bg-green-50 dark:bg-green-950/30",
        text: "text-green-900 dark:text-green-100",
      };
    case "1": // Unknown
      return {
        border: "border-l-amber-500",
        bg: "bg-amber-50 dark:bg-amber-950/30",
        text: "text-amber-900 dark:text-amber-100",
      };
    default:
      return {
        border: "border-l-muted-foreground/40",
        bg: "bg-muted/30",
        text: "text-foreground",
      };
  }
}

// ---------------------------------------------------------------------------
// Count all units under a list of unit IDs (including nested)
// ---------------------------------------------------------------------------
function countUnits(unitIds: EntityId[], unitMap: Record<EntityId, NUnit>): number {
  let count = 0;
  const stack = [...unitIds];
  while (stack.length) {
    const id = stack.pop()!;
    const unit = unitMap[id];
    if (unit) {
      count++;
      stack.push(...unit.subUnits);
    }
  }
  return count;
}

// ---------------------------------------------------------------------------
// Inline rename input
// ---------------------------------------------------------------------------
function InlineRename({
  initialValue,
  onSave,
  onCancel,
}: {
  initialValue: string;
  onSave: (v: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <input
      ref={inputRef}
      autoFocus
      className="flex-1 min-w-0 bg-background border border-primary rounded px-1 text-xs focus:outline-none"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onSave(value.trim() || initialValue);
        if (e.key === "Escape") onCancel();
        e.stopPropagation();
      }}
      onBlur={() => onSave(value.trim() || initialValue)}
      onClick={(e) => e.stopPropagation()}
    />
  );
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------
export interface OrbatSideAction {
  type: "renameSide" | "toggleSideVisibility" | "deleteSide" | "addSideGroup" | "addUnitToSide";
  sideId: EntityId;
  name?: string;
}

export interface OrbatGroupAction {
  type: "renameGroup" | "toggleGroupVisibility" | "deleteGroup" | "addUnitToGroup";
  groupId: EntityId;
  name?: string;
}

interface OrbatTreeProps {
  onUnitSelect?: (unitId: EntityId) => void;
  onAction?: (action: UnitMenuAction) => void;
  onSideAction?: (action: OrbatSideAction) => void;
  onGroupAction?: (action: OrbatGroupAction) => void;
  onAddSide?: () => void;
  onUnitDrop?: (draggedId: EntityId, targetId: EntityId, placement: DropPlacement, modifiers?: { ctrlKey: boolean; altKey: boolean }) => void;
}

/**
 * Hierarchical ORBAT tree: Side → SideGroup → Unit → SubUnit.
 * - Side headers are color-coded by standardIdentity
 * - Right-click on units opens a context menu with actions
 * - Each side and group has an actions dropdown
 */
export function OrbatTree({
  onUnitSelect,
  onAction,
  onSideAction,
  onGroupAction,
  onAddSide,
  onUnitDrop,
}: OrbatTreeProps) {
  const {
    sides,
    sideMap,
    sideGroupMap,
    unitMap,
    selectedUnitIds,
    setSelectedUnits,
    update,
  } = useScenarioStore();

  // Track which entity is being renamed inline
  const [renamingId, setRenamingId] = useState<EntityId | null>(null);

  const handleUnitClick = useCallback(
    (unitId: EntityId, e: React.MouseEvent) => {
      if (e.shiftKey) {
        const current = Array.from(selectedUnitIds);
        if (current.includes(unitId)) {
          setSelectedUnits(current.filter((id) => id !== unitId));
        } else {
          setSelectedUnits([...current, unitId]);
        }
      } else {
        setSelectedUnits([unitId]);
        onUnitSelect?.(unitId);
      }
    },
    [selectedUnitIds, setSelectedUnits, onUnitSelect],
  );

  const toggleOpen = useCallback(
    (entityId: EntityId, entityType: "unit" | "side" | "sideGroup") => {
      update((s) => {
        if (entityType === "unit" && s.unitMap[entityId]) {
          s.unitMap[entityId]._isOpen = !s.unitMap[entityId]._isOpen;
        } else if (entityType === "side" && s.sideMap[entityId]) {
          s.sideMap[entityId]._isOpen = !s.sideMap[entityId]._isOpen;
        } else if (entityType === "sideGroup" && s.sideGroupMap[entityId]) {
          s.sideGroupMap[entityId]._isOpen = !s.sideGroupMap[entityId]._isOpen;
        }
      });
    },
    [update],
  );

  return (
    <div className="text-xs select-none">
      {sides.map((sideId) => {
        const side = sideMap[sideId];
        if (!side) return null;
        const isOpen = side._isOpen !== false;
        const accent = getSideAccent(side.standardIdentity as SidValue);

        // Count all units in this side
        const allUnitIds = [
          ...side.subUnits,
          ...side.groups.flatMap((gid) => sideGroupMap[gid]?.subUnits ?? []),
        ];
        const totalUnits = countUnits(allUnitIds, unitMap);

        return (
          <div key={sideId} className="mb-0.5">
            {/* ---- Side header ---- */}
            <div
              className={cn(
                "flex items-center gap-1 px-2 py-1.5 border-b border-l-[3px] font-semibold cursor-pointer transition-colors",
                accent.border,
                accent.bg,
                accent.text,
                "hover:brightness-95 dark:hover:brightness-110",
              )}
              onClick={() => toggleOpen(sideId, "side")}
            >
              {isOpen ? (
                <ChevronDown className="h-3 w-3 shrink-0" />
              ) : (
                <ChevronRight className="h-3 w-3 shrink-0" />
              )}

              {renamingId === sideId ? (
                <InlineRename
                  initialValue={side.name}
                  onSave={(name) => {
                    onSideAction?.({ type: "renameSide", sideId, name });
                    setRenamingId(null);
                  }}
                  onCancel={() => setRenamingId(null)}
                />
              ) : (
                <span className="truncate flex-1">{side.name}</span>
              )}

              <span className="text-[9px] opacity-60 tabular-nums shrink-0 mr-1">
                {totalUnits}
              </span>

              {side.isHidden && <EyeOff className="h-3 w-3 opacity-50 shrink-0" />}

              {/* Side dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="h-4 w-4 shrink-0 flex items-center justify-center rounded hover:bg-black/10 dark:hover:bg-white/10"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreHorizontal className="h-3 w-3" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="text-xs w-44">
                  <DropdownMenuItem
                    onClick={() => setRenamingId(sideId)}
                    className="gap-2 text-xs"
                  >
                    <Pencil className="h-3 w-3" /> Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onSideAction?.({ type: "toggleSideVisibility", sideId })}
                    className="gap-2 text-xs"
                  >
                    {side.isHidden ? (
                      <><Eye className="h-3 w-3" /> Show</>
                    ) : (
                      <><EyeOff className="h-3 w-3" /> Hide</>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onSideAction?.({ type: "addSideGroup", sideId })}
                    className="gap-2 text-xs"
                  >
                    <FolderPlus className="h-3 w-3" /> Add group
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onSideAction?.({ type: "addUnitToSide", sideId })}
                    className="gap-2 text-xs"
                  >
                    <Plus className="h-3 w-3" /> Add unit
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => onSideAction?.({ type: "deleteSide", sideId })}
                    className="gap-2 text-xs text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-3 w-3" /> Delete side
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {isOpen && (
              <div>
                {side.groups.map((groupId) => {
                  const group = sideGroupMap[groupId];
                  if (!group) return null;
                  const groupOpen = group._isOpen !== false;
                  const groupUnitCount = countUnits(group.subUnits, unitMap);

                  return (
                    <div key={groupId}>
                      {/* ---- Group header ---- */}
                      <div
                        className={cn(
                          "flex items-center gap-1 px-3 py-1 border-b cursor-pointer transition-colors",
                          group.isHidden
                            ? "text-muted-foreground/50"
                            : "text-muted-foreground hover:bg-muted/40",
                          "bg-muted/20",
                        )}
                        onClick={() => toggleOpen(groupId, "sideGroup")}
                      >
                        {groupOpen ? (
                          <ChevronDown className="h-3 w-3 shrink-0" />
                        ) : (
                          <ChevronRight className="h-3 w-3 shrink-0" />
                        )}

                        {renamingId === groupId ? (
                          <InlineRename
                            initialValue={group.name}
                            onSave={(name) => {
                              onGroupAction?.({ type: "renameGroup", groupId, name });
                              setRenamingId(null);
                            }}
                            onCancel={() => setRenamingId(null)}
                          />
                        ) : (
                          <span className="truncate flex-1 font-medium">{group.name}</span>
                        )}

                        {/* Unit count badge */}
                        <span className="ml-auto text-[9px] bg-muted rounded px-1 tabular-nums shrink-0 mr-1">
                          {groupUnitCount}
                        </span>

                        {group.isHidden && <EyeOff className="h-3 w-3 opacity-40 shrink-0" />}

                        {/* Group dropdown */}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button
                              className="h-4 w-4 shrink-0 flex items-center justify-center rounded hover:bg-muted"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreHorizontal className="h-3 w-3" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="text-xs w-40">
                            <DropdownMenuItem
                              onClick={() => setRenamingId(groupId)}
                              className="gap-2 text-xs"
                            >
                              <Pencil className="h-3 w-3" /> Rename
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onGroupAction?.({ type: "toggleGroupVisibility", groupId })}
                              className="gap-2 text-xs"
                            >
                              {group.isHidden ? (
                                <><Eye className="h-3 w-3" /> Show</>
                              ) : (
                                <><EyeOff className="h-3 w-3" /> Hide</>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => onGroupAction?.({ type: "addUnitToGroup", groupId })}
                              className="gap-2 text-xs"
                            >
                              <Plus className="h-3 w-3" /> Add unit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onGroupAction?.({ type: "deleteGroup", groupId })}
                              className="gap-2 text-xs text-destructive focus:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" /> Delete group
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* ---- Group units ---- */}
                      {groupOpen && (
                        <>
                          {group.subUnits.length === 0 ? (
                            <div className="py-2 px-6 text-[10px] text-muted-foreground/50 italic">
                              No units
                            </div>
                          ) : (
                            group.subUnits.map((unitId) => (
                              <UnitTreeNode
                                key={unitId}
                                unitId={unitId}
                                depth={0}
                                unitMap={unitMap}
                                selectedUnitIds={selectedUnitIds}
                                onUnitClick={handleUnitClick}
                                onAction={onAction}
                                toggleOpen={toggleOpen}
                                onUnitDrop={onUnitDrop}
                              />
                            ))
                          )}
                        </>
                      )}
                    </div>
                  );
                })}

                {/* Direct subUnits on the side (no group) */}
                {side.subUnits.map((unitId) => (
                  <UnitTreeNode
                    key={unitId}
                    unitId={unitId}
                    depth={0}
                    unitMap={unitMap}
                    selectedUnitIds={selectedUnitIds}
                    onUnitClick={handleUnitClick}
                    onAction={onAction}
                    toggleOpen={toggleOpen}
                    onUnitDrop={onUnitDrop}
                  />
                ))}

                {/* Empty side hint */}
                {side.subUnits.length === 0 &&
                  side.groups.every((gid) => (sideGroupMap[gid]?.subUnits.length ?? 0) === 0) && (
                    <div className="px-4 py-2 text-[10px] text-muted-foreground/50 italic flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      Right-click the map to add a unit
                    </div>
                  )}
              </div>
            )}
          </div>
        );
      })}

      {/* ---- Add Side button ---- */}
      <div className="p-2 border-t">
        <Button
          variant="ghost"
          size="sm"
          className="w-full h-8 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={onAddSide}
        >
          <Plus className="h-3 w-3" />
          <Shield className="h-3 w-3" />
          Add Side
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Recursive unit tree node
// ---------------------------------------------------------------------------

interface UnitTreeNodeProps {
  unitId: EntityId;
  depth: number;
  unitMap: Record<EntityId, NUnit>;
  selectedUnitIds: Set<EntityId>;
  onUnitClick: (unitId: EntityId, e: React.MouseEvent) => void;
  onAction?: (action: UnitMenuAction) => void;
  toggleOpen: (id: EntityId, type: "unit" | "side" | "sideGroup") => void;
  onUnitDrop?: (draggedId: EntityId, targetId: EntityId, placement: DropPlacement, modifiers?: { ctrlKey: boolean; altKey: boolean }) => void;
}

function UnitTreeNode({
  unitId,
  depth,
  unitMap,
  selectedUnitIds,
  onUnitClick,
  onAction,
  toggleOpen,
  onUnitDrop,
}: UnitTreeNodeProps) {
  const unit = unitMap[unitId];
  if (!unit) return null;

  const hasChildren = unit.subUnits.length > 0;
  const isOpen = unit._isOpen ?? false;
  const isSelected = selectedUnitIds.has(unitId);
  const hasLocation = !!unit._state?.location;

  const row = (
    <div
      className={cn(
        "flex items-center gap-1 py-0.5 border-b border-border/30 cursor-pointer transition-colors",
        isSelected ? "bg-primary/10 text-foreground" : "hover:bg-muted/40",
      )}
      style={{ paddingLeft: `${12 + depth * 16}px`, paddingRight: 8 }}
      onClick={(e) => onUnitClick(unitId, e)}
    >
      <button
        className="h-4 w-4 shrink-0 flex items-center justify-center"
        onClick={(e) => {
          e.stopPropagation();
          if (hasChildren) toggleOpen(unitId, "unit");
        }}
      >
        {hasChildren ? (
          isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />
        ) : (
          <span className="w-3" />
        )}
      </button>
      {/* Slightly larger symbol: 24px */}
      <div className="shrink-0 w-7 h-7 flex items-center justify-center">
        <MilSymbol sidc={unit._state?.sidc || unit.sidc} size={24} />
      </div>
      <span className="truncate flex-1">{unit.name}</span>
      {!hasLocation && (
        <span className="text-[9px] text-muted-foreground/40 shrink-0">no pos</span>
      )}
    </div>
  );

  const wrappedRow = (
    <DraggableTreeRow
      unitId={unitId}
      depth={depth}
      hasChildren={hasChildren}
      isOpen={isOpen}
      onDrop={onUnitDrop}
    >
      {onAction ? (
        <UnitContextMenuWrapper
          unitId={unitId}
          unitName={unit.name}
          isLocked={unit.locked}
          hasState={!!unit.state?.length}
          onAction={onAction}
        >
          {row}
        </UnitContextMenuWrapper>
      ) : (
        row
      )}
    </DraggableTreeRow>
  );

  return (
    <>
      {wrappedRow}

      {hasChildren &&
        isOpen &&
        unit.subUnits.map((childId) => (
          <UnitTreeNode
            key={childId}
            unitId={childId}
            depth={depth + 1}
            unitMap={unitMap}
            selectedUnitIds={selectedUnitIds}
            onUnitClick={onUnitClick}
            onAction={onAction}
            toggleOpen={toggleOpen}
            onUnitDrop={onUnitDrop}
          />
        ))}
    </>
  );
}
