"use client";

import MilSymbol from "@/components/geo/ui/milsymbol";
import { Input } from "@/components/ui/input";
import { createUnitActions } from "@/lib/scenario/unit-actions";
import { cn } from "@/lib/utils";
import { useScenarioStore } from "@/store/use-scenario-store";
import type { EntityId } from "@/types/base";
import type { NSide, NSideGroup, NUnit } from "@/types/internal-models";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ChevronDown,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { EditorModeHeader } from "./editor-mode-header";

const ROW_HEIGHT = 44;

// ---------------------------------------------------------------------------
// Flat row types
// ---------------------------------------------------------------------------
type RowType =
  | { kind: "side"; id: EntityId; side: NSide }
  | { kind: "group"; id: EntityId; group: NSideGroup; sideId: EntityId }
  | { kind: "unit"; id: EntityId; unit: NUnit; level: number };

interface Props {
  scenarioId: string;
}

export function GridEditorView({ scenarioId }: Props) {
  const {
    sides,
    sideMap,
    sideGroupMap,
    unitMap,
    selectedUnitIds,
    setSelectedUnits,
    update,
    groupUpdate,
    updateUnit,
    info,
  } = useScenarioStore();

  const [globalFilter, setGlobalFilter] = useState("");
  const parentRef = useRef<HTMLDivElement>(null);

  const unitActions = useMemo(
    () => createUnitActions(update, groupUpdate, () => useScenarioStore.getState()),
    [update, groupUpdate],
  );

  // ---------------------------------------------------------------------------
  // Flatten ORBAT into table rows
  // ---------------------------------------------------------------------------
  const rows = useMemo(() => {
    const result: RowType[] = [];
    const filter = globalFilter.toLowerCase();

    for (const sideId of sides) {
      const side = sideMap[sideId];
      if (!side) continue;

      result.push({ kind: "side", id: sideId, side });

      if (side._isOpen === false) continue;

      for (const groupId of side.groups) {
        const group = sideGroupMap[groupId];
        if (!group) continue;

        result.push({ kind: "group", id: groupId, group, sideId });

        if (group._isOpen === false) continue;

        const walkUnits = (unitIds: EntityId[], level: number) => {
          for (const uid of unitIds) {
            const unit = unitMap[uid];
            if (!unit) continue;

            // Filter: if searching, skip non-matching units
            if (filter && !unit.name.toLowerCase().includes(filter)) {
              // But still walk children in case they match
              walkUnits(unit.subUnits, level + 1);
              continue;
            }

            result.push({ kind: "unit", id: uid, unit, level });

            if (unit._isOpen !== false && unit.subUnits.length > 0) {
              walkUnits(unit.subUnits, level + 1);
            }
          }
        };

        walkUnits(group.subUnits, 0);
      }

      // Direct side subUnits (no group)
      const walkDirectUnits = (unitIds: EntityId[], level: number) => {
        for (const uid of unitIds) {
          const unit = unitMap[uid];
          if (!unit) continue;
          if (filter && !unit.name.toLowerCase().includes(filter)) {
            walkDirectUnits(unit.subUnits, level + 1);
            continue;
          }
          result.push({ kind: "unit", id: uid, unit, level });
          if (unit._isOpen !== false && unit.subUnits.length > 0) {
            walkDirectUnits(unit.subUnits, level + 1);
          }
        }
      };
      walkDirectUnits(side.subUnits, 0);
    }

    return result;
  }, [sides, sideMap, sideGroupMap, unitMap, globalFilter]);

  // ---------------------------------------------------------------------------
  // Inline editing helpers
  // ---------------------------------------------------------------------------
  const updateUnitField = useCallback(
    (unitId: EntityId, field: string, value: string) => {
      updateUnit(unitId, { [field]: value } as any);
    },
    [updateUnit],
  );

  // ---------------------------------------------------------------------------
  // Column definitions
  // ---------------------------------------------------------------------------
  const columns = useMemo<ColumnDef<RowType, any>[]>(
    () => [
      // Indicator + expand/collapse
      {
        id: "indicator",
        header: "",
        size: 30,
        cell: ({ row }) => {
          const r = row.original;
          if (r.kind === "side" || r.kind === "group") {
            const isOpen =
              r.kind === "side"
                ? r.side._isOpen !== false
                : r.group._isOpen !== false;
            return (
              <button
                className="h-full w-full flex items-center justify-center text-muted-foreground hover:text-foreground"
                onClick={() => {
                  update((s) => {
                    if (r.kind === "side" && s.sideMap[r.id]) {
                      s.sideMap[r.id]._isOpen = !isOpen;
                    } else if (r.kind === "group" && s.sideGroupMap[r.id]) {
                      s.sideGroupMap[r.id]._isOpen = !isOpen;
                    }
                  });
                }}
              >
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            );
          }
          if (r.kind === "unit" && r.unit.subUnits.length > 0) {
            const isOpen = r.unit._isOpen !== false;
            return (
              <button
                className="h-full w-full flex items-center justify-center text-muted-foreground hover:text-foreground"
                onClick={() => {
                  update((s) => {
                    if (s.unitMap[r.id]) s.unitMap[r.id]._isOpen = !isOpen;
                  });
                }}
              >
                {isOpen ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
              </button>
            );
          }
          return null;
        },
      },
      // Unit column (symbol + name with indentation)
      {
        id: "unit",
        header: "Unit",
        size: 280,
        cell: ({ row }) => {
          const r = row.original;
          if (r.kind === "side") {
            return (
              <div className="font-bold text-xs px-2 truncate">
                {r.side.name}
              </div>
            );
          }
          if (r.kind === "group") {
            return (
              <div className="font-semibold text-xs text-muted-foreground px-4 truncate">
                {r.group.name}
              </div>
            );
          }
          const indent = 16 + r.level * 20;
          return (
            <div
              className="flex items-center gap-1.5 h-full"
              style={{ paddingLeft: indent }}
            >
              <div className="shrink-0 w-6 h-6 flex items-center justify-center">
                <MilSymbol
                  sidc={r.unit._state?.sidc || r.unit.sidc}
                  size={22}
                />
              </div>
              <span className="truncate text-xs">{r.unit.name}</span>
            </div>
          );
        },
      },
      // Editable: Name
      {
        id: "name",
        header: "Name",
        size: 200,
        cell: ({ row }) => {
          const r = row.original;
          if (r.kind !== "unit") return null;
          return (
            <EditableCell
              value={r.unit.name}
              onChange={(v) => updateUnitField(r.id, "name", v)}
            />
          );
        },
      },
      // Editable: Short name
      {
        id: "shortName",
        header: "Short Name",
        size: 140,
        cell: ({ row }) => {
          const r = row.original;
          if (r.kind !== "unit") return null;
          return (
            <EditableCell
              value={r.unit.shortName || ""}
              onChange={(v) => updateUnitField(r.id, "shortName", v)}
            />
          );
        },
      },
      // SIDC code (read-only display)
      {
        id: "sidc",
        header: "SIDC",
        size: 200,
        cell: ({ row }) => {
          const r = row.original;
          if (r.kind !== "unit") return null;
          return (
            <span className="font-mono text-[10px] text-muted-foreground px-2 truncate block">
              {r.unit.sidc}
            </span>
          );
        },
      },
      // Editable: Description
      {
        id: "description",
        header: "Description",
        size: 240,
        cell: ({ row }) => {
          const r = row.original;
          if (r.kind !== "unit") return null;
          return (
            <EditableCell
              value={r.unit.description || ""}
              onChange={(v) => updateUnitField(r.id, "description", v)}
            />
          );
        },
      },
    ],
    [update, updateUnitField],
  );

  // ---------------------------------------------------------------------------
  // Table instance
  // ---------------------------------------------------------------------------
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table API is designed this way
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row) => row.id,
  });

  // ---------------------------------------------------------------------------
  // Virtualizer
  // ---------------------------------------------------------------------------
  const tableRows = table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 20,
  });

  return (
    <div className="flex flex-col h-screen bg-background">
      <EditorModeHeader scenarioId={scenarioId} activeMode="grid" />

      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b bg-card">
        <div className="flex items-center gap-1 flex-1">
          <Search className="h-3.5 w-3.5 text-muted-foreground" />
          <Input
            className="h-7 text-xs w-48"
            placeholder="Filter units..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
          />
          {globalFilter && (
            <button onClick={() => setGlobalFilter("")}>
              <X className="h-3 w-3 text-muted-foreground" />
            </button>
          )}
        </div>
        <span className="text-[10px] text-muted-foreground tabular-nums">
          {rows.filter((r) => r.kind === "unit").length} units
        </span>
      </div>

      {/* Table */}
      <div ref={parentRef} className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-card border-b">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="text-left px-1 py-2 font-semibold text-muted-foreground border-r border-border/30 last:border-r-0"
                    style={{ width: header.getSize() }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody
            style={{ height: `${virtualizer.getTotalSize()}px`, position: "relative" }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const row = tableRows[virtualRow.index];
              const r = row.original;
              const isSelected =
                r.kind === "unit" && selectedUnitIds.has(r.id);

              return (
                <tr
                  key={row.id}
                  data-index={virtualRow.index}
                  ref={virtualizer.measureElement}
                  className={cn(
                    "border-b border-border/20 transition-colors cursor-pointer",
                    r.kind === "side" && "bg-muted/40 font-bold",
                    r.kind === "group" && "bg-muted/20",
                    isSelected && "bg-primary/10",
                    r.kind === "unit" && !isSelected && "hover:bg-muted/30",
                  )}
                  style={{
                    height: ROW_HEIGHT,
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  onClick={() => {
                    if (r.kind === "unit") setSelectedUnits([r.id]);
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-1 border-r border-border/20 last:border-r-0 overflow-hidden"
                      style={{ width: cell.column.getSize() }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editable cell — click to edit, blur/Enter to save
// ---------------------------------------------------------------------------
function EditableCell({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setDraft(value);
  }, [value]);

  if (!editing) {
    return (
      <div
        className="px-2 h-full flex items-center cursor-text text-xs truncate min-h-[28px]"
        onClick={(e) => {
          e.stopPropagation();
          setEditing(true);
          setTimeout(() => inputRef.current?.focus(), 0);
        }}
      >
        {value || <span className="text-muted-foreground/30 italic">—</span>}
      </div>
    );
  }

  return (
    <input
      ref={inputRef}
      className="w-full h-full px-2 text-xs bg-background border-0 outline-none focus:ring-1 focus:ring-primary rounded"
      value={draft}
      autoFocus
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setEditing(false);
        if (draft !== value) onChange(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          setEditing(false);
          if (draft !== value) onChange(draft);
        }
        if (e.key === "Escape") {
          setEditing(false);
          setDraft(value);
        }
        e.stopPropagation();
      }}
      onClick={(e) => e.stopPropagation()}
    />
  );
}
