"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/trpc/react";
import { ScenarioCard } from "./_components/scenario-card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  LayoutGrid,
  Search,
  Map as MapIcon,
  Loader2,
  Upload,
  Globe,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export default function ScenarioListPage() {
  const [search, setSearch] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const utils = api.useUtils();

  // ---- Queries ----
  const { data: scenarios, isLoading, error } = api.scenario.list.useQuery();

  // ---- Mutations ----
  const createMutation = api.scenario.save.useMutation({
    onSuccess: (created) => {
      toast.success("Scenario created");
      utils.scenario.list.invalidate();
      router.push(`/scenario/${created.id}`);
    },
    onError: (err) => toast.error(`Failed: ${err.message}`),
  });

  const deleteMutation = api.scenario.delete.useMutation({
    onSuccess: () => {
      toast.success("Scenario deleted");
      utils.scenario.list.invalidate();
    },
    onError: (err) => toast.error(`Delete failed: ${err.message}`),
  });

  const duplicateMutation = api.scenario.duplicate.useMutation({
    onSuccess: () => {
      toast.success("Scenario duplicated");
      utils.scenario.list.invalidate();
    },
    onError: (err) => toast.error(`Duplicate failed: ${err.message}`),
  });

  const importMutation = api.scenario.save.useMutation({
    onSuccess: (created) => {
      toast.success("Scenario imported");
      utils.scenario.list.invalidate();
      router.push(`/scenario/${created.id}`);
    },
    onError: (err) => toast.error(`Import failed: ${err.message}`),
  });

  // ---- Filtering ----
  const filteredScenarios = scenarios?.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.description?.toLowerCase().includes(search.toLowerCase()),
  );

  // ---- Handlers ----
  const handleCreate = () => {
    createMutation.mutate({
      name: "New Scenario",
      description: "",
      data: {
        type: "ORBAT-mapper",
        version: "2.5.0",
        sides: [],
        events: [],
        layers: [],
        mapLayers: [],
      },
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Delete this scenario? This cannot be undone.")) return;
    deleteMutation.mutate({ id });
  };

  const handleDuplicate = (id: string) => {
    duplicateMutation.mutate({ id });
  };

  const handleExportJson = (scenario: any) => {
    const json = JSON.stringify(scenario.data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${scenario.name || "scenario"}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target?.result as string);
        const name = data.name || file.name.replace(/\.json$/, "");
        importMutation.mutate({
          name,
          description: data.description || "",
          data,
        });
      } catch {
        toast.error("Invalid JSON file");
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be re-selected
    e.target.value = "";
  };

  const handleLoadDemo = async (filename = "falkland82.json") => {
    try {
      const res = await fetch(`/scenarios/${filename}`);
      if (!res.ok) throw new Error(`Failed to fetch ${filename}: ${res.status}`);
      const data = await res.json();
      if (!data || typeof data !== "object") {
        throw new Error("Invalid scenario data: expected a JSON object");
      }
      if (!data.name || typeof data.name !== "string") {
        throw new Error("Invalid scenario: missing 'name' field");
      }
      if (!Array.isArray(data.sides)) {
        throw new Error("Invalid scenario: missing 'sides' array");
      }
      importMutation.mutate({
        name: data.name,
        description: data.description ?? "",
        data,
      });
    } catch (err: any) {
      toast.error(`Failed to load demo: ${err.message}`);
    }
  };

  if (error) {
    return (
      <div className="p-10 text-center text-destructive">
        Failed to load scenarios: {error.message}
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-background overflow-auto">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.orbatmapper"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur border-b px-8 py-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 max-w-7xl mx-auto w-full">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
              <MapIcon className="h-8 w-8 text-primary" />
              Scenarios
            </h1>
            <p className="text-muted-foreground text-sm mt-1 font-medium">
              Manage your tactical operations and order of battles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  disabled={importMutation.isPending}
                  className="gap-2 h-10"
                >
                  <Globe className="h-4 w-4" />
                  Load Demo
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => handleLoadDemo("falkland82.json")}>
                  Falklands War 1982
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleLoadDemo("narvik40.json")}>
                  Battles of Narvik 1940
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={importMutation.isPending}
              className="gap-2 h-10"
            >
              {importMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Import JSON
            </Button>
            <Button
              onClick={handleCreate}
              disabled={createMutation.isPending}
              className="shadow-lg shadow-primary/20 gap-2 h-10 px-6 font-bold"
            >
              {createMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
              New Scenario
            </Button>
          </div>
        </div>

        {/* Search bar */}
        <div className="flex items-center gap-4 mt-6 max-w-7xl mx-auto w-full">
          <div className="relative flex-1 max-w-md group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
            <Input
              placeholder="Search scenarios..."
              className="pl-10 h-10 bg-card/50"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {scenarios && (
            <span className="text-xs text-muted-foreground font-medium">
              {filteredScenarios?.length} of {scenarios.length} scenarios
            </span>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="p-8 pb-16 max-w-7xl mx-auto w-full">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-56 w-full rounded-xl" />
            ))}
          </div>
        ) : filteredScenarios?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 border-2 border-dashed rounded-2xl bg-muted/5">
            <div className="bg-primary/5 p-6 rounded-full mb-4">
              <MapIcon className="h-12 w-12 text-primary/40" />
            </div>
            <h3 className="text-xl font-bold">No scenarios found</h3>
            <p className="text-muted-foreground mt-2 max-w-xs text-center font-medium">
              {search
                ? "Try a different search term."
                : "Get started by creating a new scenario or loading the demo."}
            </p>
            <div className="flex gap-3 mt-6">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" className="font-bold h-10 px-6">
                    <Globe className="h-4 w-4 mr-2" />
                    Load Demo
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => handleLoadDemo("falkland82.json")}>
                    Falklands War 1982
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleLoadDemo("narvik40.json")}>
                    Battles of Narvik 1940
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                onClick={handleCreate}
                className="font-bold h-10 px-6"
              >
                <Plus className="h-4 w-4 mr-2" />
                New Scenario
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredScenarios?.map((scenario) => (
              <ScenarioCard
                key={scenario.id}
                scenario={scenario}
                onDelete={handleDelete}
                onDuplicate={handleDuplicate}
                onExportJson={handleExportJson}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
