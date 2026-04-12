"use client";

import { useState, useEffect, useCallback } from "react";
import OLMap from "ol/Map";
import { Icon } from "@iconify/react";
import { TrashIcon } from "lucide-react";
import ToolbarButton from "./ui/toolbar-button";
import { BaseToolbar } from "./ui/base-toolbar";
import { useMeasurementsStore } from "@/store/use-measurements-store";
import { useMeasurementInteraction } from "@/hooks/use-measurement-interaction";
import { useMainToolbarStore } from "@/store/use-main-toolbar-store";

interface Props {
  olMap: OLMap;
}

/**
 * Measurement sub-toolbar — shown as a floating panel above the main bottom bar
 * when "Measure" is toggled in the main toolbar.
 */
export function MeasureSubToolbar({ olMap }: Props) {
  const measurementType = useMeasurementsStore((s) => s.measurementType);
  const setMeasurementType = useMeasurementsStore((s) => s.setMeasurementType);
  const showSegments = useMeasurementsStore((s) => s.showSegments);
  const setShowSegments = useMeasurementsStore((s) => s.setShowSegments);
  const clearPrevious = useMeasurementsStore((s) => s.clearPrevious);
  const setClearPrevious = useMeasurementsStore((s) => s.setClearPrevious);
  const snap = useMeasurementsStore((s) => s.snap);
  const setSnap = useMeasurementsStore((s) => s.setSnap);
  const showCircle = useMeasurementsStore((s) => s.showCircle);
  const setShowCircle = useMeasurementsStore((s) => s.setShowCircle);
  const measurementUnit = useMeasurementsStore((s) => s.measurementUnit);
  const clearToolbar = useMainToolbarStore((s) => s.clearToolbar);

  const { clear } = useMeasurementInteraction({
    map: olMap,
    measurementType,
    showSegments,
    clearPrevious,
    enable: true,
    measurementUnit,
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (clear) clear(); clearToolbar(); }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [clear, clearToolbar]);

  // clean up measurements when toolbar closes
  useEffect(() => {
    return () => { if (clear) clear(); };
  }, []);

  return (
    <BaseToolbar className="shadow-md pointer-events-auto">
      <span className="text-muted-foreground text-xs font-medium px-2 hidden sm:block">Measure</span>
      <div className="w-px bg-border self-stretch mx-1" />

      <ToolbarButton
        title="Measure length"
        onClick={() => setMeasurementType("LineString")}
        active={measurementType === "LineString"}
      >
        <Icon icon="mdi:vector-polyline" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton
        title="Measure area"
        onClick={() => setMeasurementType("Polygon")}
        active={measurementType === "Polygon"}
      >
        <Icon icon="mdi:vector-polygon" className="h-5 w-5" />
      </ToolbarButton>

      <div className="w-px bg-border self-stretch mx-1" />

      <ToolbarButton
        title="Show segment lengths"
        onClick={() => setShowSegments(!showSegments)}
        active={showSegments}
      >
        <Icon icon="mdi:map-marker-path" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton
        title="Keep multiple measurements"
        onClick={() => setClearPrevious(!clearPrevious)}
        active={!clearPrevious}
      >
        <Icon icon="mdi:selection-multiple" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton
        title="Show range circle"
        onClick={() => setShowCircle(!showCircle)}
        active={showCircle}
      >
        <Icon icon="mdi:selection-ellipse" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton
        title="Snap to features"
        onClick={() => setSnap(!snap)}
        active={snap}
      >
        <Icon icon="mdi:magnet" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton title="Clear measurements" onClick={() => clear && clear()}>
        <TrashIcon className="h-5 w-5" />
      </ToolbarButton>

      <div className="w-px bg-border self-stretch mx-1" />
      <ToolbarButton title="Close toolbar" onClick={clearToolbar}>
        <Icon icon="mdi:close" className="h-5 w-5" />
      </ToolbarButton>
    </BaseToolbar>
  );
}
