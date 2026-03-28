"use client";

import { useState, useMemo, Fragment } from "react";
import { ChevronDown, ChevronRight, MoreHorizontal, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ColumnProperties } from "@/types/grid";
import { cn } from "@/lib/utils";
import MilSymbol from "../geo/ui/milsymbol";

interface OrbatGridProps<T = any> {
  columns: ColumnProperties<T>[];
  data: T[];
  selected?: T[];
  // If user provides onSelectChange, selection mode is enabled
  onSelectChange?: (selected: T[]) => void;
  // If user provides select=true without controlled prop, we can manage it internally (but better controlled)
  select?: boolean;
  onAction?: (action: string, context: { data: T; index: number }) => void;
}

export function OrbatGrid({
  columns,
  data,
  selected = [],
  onSelectChange,
  select = false,
  onAction,
}: OrbatGridProps) {
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  // 1. Grouping
  const groupCol = columns.find((c) => c.rowGroup);

  // 2. Sorting
  const sortedData = useMemo(() => {
    let d = [...data];
    if (sortField) {
      d.sort((a: any, b: any) => {
        const valA = a[sortField];
        const valB = b[sortField];
        if (valA < valB) return sortDir === "asc" ? -1 : 1;
        if (valA > valB) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
    }
    return d;
  }, [data, sortField, sortDir]);

  // 3. Group Data
  const groupedData = useMemo(() => {
    if (!groupCol) return null;
    const groups: Record<string, any[]> = {};
    sortedData.forEach((item: any) => {
      // Access nested prop for grouping? Usually flat "sideName"
      const key = item[groupCol.field] || "Unassigned";
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });
    return groups;
  }, [sortedData, groupCol]);

  // Handlers
  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const isSelected = (item: any) => selected.some((s: any) => s.id === item.id);

  const toggleSelect = (item: any) => {
    if (!onSelectChange) return;
    if (isSelected(item)) {
      onSelectChange(selected.filter((s: any) => s.id !== item.id));
    } else {
      onSelectChange([...selected, item]);
    }
  };

  const toggleSelectAll = (checked: boolean) => {
    if (!onSelectChange) return;
    if (checked) {
      onSelectChange(data);
    } else {
      onSelectChange([]);
    }
  };

  // Helper to get nested value
  const getValue = (item: any, field: string) => {
    if (field.includes(".")) {
      return field.split(".").reduce((obj, key) => obj?.[key], item);
    }
    return item[field];
  };

  const renderCell = (item: any, col: ColumnProperties) => {
    const val = getValue(item, col.field as string);
    if (col.type === "sidc") {
       return <MilSymbol sidc={val} size={24} />;
    }
    if (Array.isArray(val)) {
        // e.g. location [x, y]
        return `[${val.map(v => typeof v === 'number' ? v.toFixed(4) : v).join(", ")}]`;
    }
    if (typeof val === "object" && val !== null) return JSON.stringify(val);
    return val;
  };

  const visibleColumns = columns.filter(c => !c.hide);

  const renderRows = (items: any[]) => {
    return items.map((item, idx) => (
      <tr 
        key={item.id || idx} 
        className={cn(
            "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
            isSelected(item) && "bg-muted"
        )}
      >
        {(select || onSelectChange) && (
            <td className="p-2 w-[50px]">
                <input 
                    type="checkbox" 
                    className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    checked={isSelected(item)}
                    onChange={() => toggleSelect(item)}
                />
            </td>
        )}
        {visibleColumns.map((col) => (
          <td key={col.id || col.field.toString()} className="p-2 align-middle [&:has([role=checkbox])]:pr-0">
             {renderCell(item, col)}
          </td>
        ))}
         {/* Action Menu Column placeholder if needed */}
         {columns.some(c => c.type === 'dots') && <td className="p-2">...</td>}
      </tr>
    ));
  };

  return (
    <div className="rounded-md border w-full overflow-auto">
      <table className="w-full caption-bottom text-sm">
        <thead className="[&_tr]:border-b">
          <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
            {(select || onSelectChange) && (
                 <th className="h-12 px-2 text-left align-middle font-medium text-muted-foreground w-[50px]">
                    <input 
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                        checked={data.length > 0 && selected.length === data.length}
                        onChange={(e) => toggleSelectAll(e.target.checked)}
                    />
                 </th>
            )}
            {visibleColumns.map((col) => (
              <th
                key={col.id || col.field.toString()}
                style={{ width: col.width }}
                className={cn(
                    "h-12 px-2 text-left align-middle font-medium text-muted-foreground",
                    col.sortable && "cursor-pointer hover:text-foreground select-none"
                )}
                onClick={() => col.sortable && handleSort(col.field as string)}
              >
                <div className="flex items-center gap-1">
                    {col.label}
                    {sortField === col.field && (
                        <ArrowUpDown className={cn("h-3 w-3", sortDir === "desc" && "rotate-180")} />
                    )}
                </div>
              </th>
            ))}
             {columns.some(c => c.type === 'dots') && <th className="ws-[50px]"></th>}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0">
          {groupCol ? (
            Object.entries(groupedData!).map(([groupKey, items]) => (
              <Fragment key={groupKey}>
                <tr
                  className="bg-muted/30 cursor-pointer font-medium hover:bg-muted/50"
                  onClick={() => toggleGroup(groupKey)}
                >
                  <td colSpan={visibleColumns.length + (select || onSelectChange ? 1 : 0) + (columns.some(c => c.type === 'dots') ? 1 : 0)} className="p-2">
                    <div className="flex items-center gap-2">
                        {expandedGroups[groupKey] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        {groupCol.label}: {groupKey} ({items.length})
                    </div>
                  </td>
                </tr>
                {expandedGroups[groupKey] && renderRows(items)}
              </Fragment>
            ))
          ) : (
             renderRows(sortedData)
          )}
        </tbody>
      </table>
    </div>
  );
}
