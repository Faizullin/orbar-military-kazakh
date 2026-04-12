"use client";

import React, { useEffect } from "react";
import { useParams } from "next/navigation";
import { ChartEditorView } from "../_components/chart-editor-view";
import { useScenarioStore } from "@/store/use-scenario-store";
import { api } from "@/trpc/react";

export default function ChartEditPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { setScenario } = useScenarioStore();

  const { data, isLoading, error } = api.scenario.getById.useQuery(
    { id },
    { enabled: !!id },
  );

  useEffect(() => {
    if (data?.data) {
      setScenario(data.data as any);
    }
  }, [data, setScenario]);

  if (!id) return <div className="p-10 text-center">Invalid scenario ID</div>;
  if (isLoading)
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        Loading scenario...
      </div>
    );
  if (error)
    return (
      <div className="flex items-center justify-center h-screen bg-background text-destructive text-sm">
        Error: {error.message}
      </div>
    );

  return <ChartEditorView scenarioId={id} />;
}
