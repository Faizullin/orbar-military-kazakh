"use client";

import { Icon } from "@iconify/react";
import ToolbarButton from "./ui/toolbar-button";
import { BaseToolbar } from "./ui/base-toolbar";
import { useUnitSettingsStore } from "@/store/use-measurements-store";
import { useMainToolbarStore } from "@/store/use-main-toolbar-store";

/**
 * Track sub-toolbar — shown as a floating panel above the main bottom bar
 * when "Track" is toggled in the main toolbar. Controls unit movement path
 * display and editing.
 */
export function TrackSubToolbar() {
  const showHistory = useUnitSettingsStore((s) => s.showHistory);
  const setShowHistory = useUnitSettingsStore((s) => s.setShowHistory);
  const editHistory = useUnitSettingsStore((s) => s.editHistory);
  const setEditHistory = useUnitSettingsStore((s) => s.setEditHistory);
  const showWaypointTimestamps = useUnitSettingsStore((s) => s.showWaypointTimestamps);
  const setShowWaypointTimestamps = useUnitSettingsStore((s) => s.setShowWaypointTimestamps);
  const clearToolbar = useMainToolbarStore((s) => s.clearToolbar);

  return (
    <BaseToolbar className="shadow-md pointer-events-auto">
      <span className="text-muted-foreground text-xs font-medium px-2 hidden sm:block">Track</span>
      <div className="w-px bg-border self-stretch mx-1" />

      <ToolbarButton
        title="Show unit movement path"
        onClick={() => setShowHistory(!showHistory)}
        active={showHistory}
      >
        <Icon icon="mdi:map-marker-distance" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton
        title="Edit movement track"
        onClick={() => setEditHistory(!editHistory)}
        active={editHistory}
      >
        <Icon icon="mdi:square-edit-outline" className="h-5 w-5" />
      </ToolbarButton>
      <ToolbarButton
        title="Show waypoint timestamps"
        onClick={() => setShowWaypointTimestamps(!showWaypointTimestamps)}
        active={showWaypointTimestamps}
      >
        <Icon icon="mdi:timeline-clock-outline" className="h-5 w-5" />
      </ToolbarButton>

      <div className="w-px bg-border self-stretch mx-1" />
      <ToolbarButton title="Close toolbar" onClick={clearToolbar}>
        <Icon icon="mdi:close" className="h-5 w-5" />
      </ToolbarButton>
    </BaseToolbar>
  );
}
