"use client";

import React from "react";
import Link from "next/link";
import { useScenarioStore } from "@/store/use-scenario-store";
import { Button } from "@/components/ui/button";
import {
  Map,
  Grid3x3,
  GitFork,
  Undo2,
  Redo2,
  Save,
  Download,
  ArrowLeft,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadAsJson, downloadAsGeoJson } from "@/lib/scenario/export";
import { api } from "@/trpc/react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type EditorMode = "map" | "grid" | "chart";

interface Props {
  scenarioId: string;
  activeMode: EditorMode;
}

const modes: { id: EditorMode; label: string; icon: React.ElementType; href: (id: string) => string }[] = [
  { id: "map", label: "Map", icon: Map, href: (id) => `/scenario/${id}` },
  { id: "grid", label: "Grid", icon: Grid3x3, href: (id) => `/scenario/${id}/grid` },
  { id: "chart", label: "Chart", icon: GitFork, href: (id) => `/scenario/${id}/chart` },
];

/**
 * Shared header for all editor modes (Map, Grid, Chart).
 * Shows scenario name, mode switcher tabs, undo/redo, save, export.
 */
export function EditorModeHeader({ scenarioId, activeMode }: Props) {
  const { info, undo, redo, canUndo, canRedo } = useScenarioStore();

  const saveMutation = api.scenario.save.useMutation({
    onSuccess: () => toast.success("Saved"),
    onError: (err: any) => toast.error(`Save failed: ${err.message}`),
  });

  const onSave = () => {
    const state = useScenarioStore.getState();
    saveMutation.mutate({
      id: scenarioId,
      name: info?.name || "Untitled",
      description: info?.description,
      data: { ...info, unitMap: state.unitMap, sideMap: state.sideMap },
    });
  };

  const getExportState = () => useScenarioStore.getState();

  return (
    <header className="flex h-10 items-center justify-between border-b px-3 bg-card z-30 gap-2 shrink-0">
      {/* Left: back + name + mode tabs */}
      <div className="flex items-center gap-2">
        <Link href="/scenario" className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="h-4 w-px bg-border" />
        <h1 className="text-xs font-bold truncate max-w-[120px]">
          {info?.name || "..."}
        </h1>
        <div className="h-4 w-px bg-border" />

        {/* Mode tabs */}
        <div className="flex items-center bg-muted/50 rounded-md border p-0.5 gap-0.5">
          {modes.map((m) => (
            <Link
              key={m.id}
              href={m.href(scenarioId)}
              className={cn(
                "flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold transition-colors",
                activeMode === m.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <m.icon className="h-3 w-3" />
              {m.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Right: undo/redo + save + export */}
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={undo} disabled={!canUndo()} title="Undo">
          <Undo2 className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={redo} disabled={!canRedo()} title="Redo">
          <Redo2 className="h-3.5 w-3.5" />
        </Button>
        <div className="h-4 w-px bg-border" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
              <Download className="h-3 w-3" /> Export
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => downloadAsJson(getExportState())}>JSON</DropdownMenuItem>
            <DropdownMenuItem onClick={() => downloadAsGeoJson(getExportState())}>GeoJSON</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={onSave} disabled={saveMutation.isPending}>
          <Save className="h-3 w-3" />
          {saveMutation.isPending ? "..." : "Save"}
        </Button>
      </div>
    </header>
  );
}
