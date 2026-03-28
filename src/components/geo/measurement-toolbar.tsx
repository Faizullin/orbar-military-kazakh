"use client";

import { useState, useEffect, useCallback } from "react";
import OLMap from "ol/Map";
import { Icon } from "@iconify/react";
import ToolbarButton from "./ui/toolbar-button";
import { useMeasurementsStore } from "@/store/use-measurements-store";
import { useMeasurementInteraction } from "@/hooks/use-measurement-interaction";
import { useUiStore } from "@/store/use-ui-store";
import { BaseToolbar } from "./ui/base-toolbar";
import { TrashIcon } from "lucide-react";

interface Props {
  olMap: OLMap | null;
  className?: string;
}
export function MeasurementToolbar({ olMap, className = "" }: Props) {
  // --- Zustand Store State & Setters ---
  // Replaces Pinia's storeToRefs
  const measurementType = useMeasurementsStore((state) => state.measurementType);
  const setMeasurementType = useMeasurementsStore((state) => state.setMeasurementType);

  const showSegments = useMeasurementsStore((state) => state.showSegments);
  const setShowSegments = useMeasurementsStore((state) => state.setShowSegments);

  const clearPrevious = useMeasurementsStore((state) => state.clearPrevious);
  const setClearPrevious = useMeasurementsStore((state) => state.setClearPrevious);

  const measurementUnit = useMeasurementsStore((state) => state.measurementUnit);

  // Using the generic set method we made for the UI store
  const setUiState = useUiStore((state) => state.set);

  // --- Local State ---
  // Replaces VueUse useToggle
  const [enableMeasurements, setEnableMeasurements] = useState(false);
  const toggleMeasurements = () => setEnableMeasurements((prev) => !prev);

  // --- Hook Integration ---
  const { clear } = useMeasurementInteraction({
    map: olMap,
    measurementType,
    showSegments,
    clearPrevious,
    enable: enableMeasurements,
    measurementUnit,
  });

  // --- Side Effects (Replaces Vue 'watch') ---
  useEffect(() => {
    // Sync with UI Store
    if (setUiState) {
      setUiState({ measurementActive: enableMeasurements });
    }

    // Keydown listener for Escape
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setEnableMeasurements(false);
      }
    };

    if (enableMeasurements) {
      document.addEventListener("keydown", handleKeyDown);
    } else {
      // Clear the active measurement drawing if toggled off
      if (clear) clear();
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [enableMeasurements, setUiState, clear]);

  // --- Render ---
  return (
    <div className={className}>
      <BaseToolbar className="shadow-sm">
        {/* Toggle Measurements Button */}
        <ToolbarButton
          start
          end={!enableMeasurements}
          title="Toggle measurements"
          onClick={toggleMeasurements}
        >
          <Icon
            icon="mdi:ruler"
            className={`h-5 w-5 ${enableMeasurements ? "text-foreground" : ""}`}
          />
        </ToolbarButton>

        {/* Expanded Toolbar Buttons */}
        {enableMeasurements && (
          <>
            <ToolbarButton
              onClick={() => setMeasurementType("LineString")}
              active={measurementType === "LineString"}
            >
              <Icon icon="mdi:vector-polyline" className="h-5 w-5" />
            </ToolbarButton>

            <ToolbarButton
              onClick={() => setMeasurementType("Polygon")}
              active={measurementType === "Polygon"}
            >
              <Icon icon="mdi:vector-polygon" className="h-5 w-5" />
            </ToolbarButton>

            <ToolbarButton
              title="Clear previous measurements"
              onClick={() => setClearPrevious(!clearPrevious)}
              active={!clearPrevious}
            >
              <Icon icon="mdi:selection-multiple" className="h-5 w-5" />
            </ToolbarButton>

            <ToolbarButton
              title="Show segment lengths"
              onClick={() => setShowSegments(!showSegments)}
              active={showSegments}
            >
              <Icon icon="mdi:map-marker-path" className="h-5 w-5" />
            </ToolbarButton>

            <ToolbarButton end onClick={() => clear && clear()}>
              <TrashIcon className="h-5 w-5" />
            </ToolbarButton>
          </>
        )}
      </BaseToolbar>
    </div>
  );
}