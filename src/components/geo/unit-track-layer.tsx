"use client";

import { useEffect, useRef } from "react";
import OLMap from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import LineString from "ol/geom/LineString";
import Point from "ol/geom/Point";
import { fromLonLat } from "ol/proj";
import { Style, Stroke, Fill, Circle as CircleStyle, Text } from "ol/style";
import { useScenarioStore } from "@/store/use-scenario-store";
import { useUnitSettingsStore } from "@/store/use-measurements-store";
import type { EntityId } from "@/types/base";

const TRACK_LAYER_ID = "unit-tracks";

const trackLineStyle = new Style({
  stroke: new Stroke({
    color: "rgba(239,68,68,0.6)",
    width: 2,
    lineDash: [6, 4],
  }),
});

const waypointStyle = new Style({
  image: new CircleStyle({
    radius: 4,
    fill: new Fill({ color: "rgba(239,68,68,0.8)" }),
    stroke: new Stroke({ color: "#ffffff", width: 1.5 }),
  }),
});

function waypointWithTimestamp(t: number): Style[] {
  const label = new Date(t).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return [
    waypointStyle,
    new Style({
      text: new Text({
        text: label,
        font: "10px sans-serif",
        offsetY: -12,
        fill: new Fill({ color: "#dc2626" }),
        stroke: new Stroke({ color: "#ffffff", width: 2.5 }),
        textAlign: "center",
      }),
    }),
  ];
}

interface Props {
  olMap: OLMap;
}

/**
 * Renders unit movement track polylines on the map.
 * Controlled by the Track sub-toolbar (showHistory, showWaypointTimestamps).
 * Only shows tracks for selected units (or all if none selected).
 */
export function UnitTrackLayer({ olMap }: Props) {
  const { unitMap, selectedUnitIds, unitStateCounter } = useScenarioStore();
  const showHistory = useUnitSettingsStore((s) => s.showHistory);
  const showTimestamps = useUnitSettingsStore((s) => s.showWaypointTimestamps);
  const layerRef = useRef<VectorLayer<VectorSource> | null>(null);

  // Mount layer
  useEffect(() => {
    const layer = new VectorLayer({
      source: new VectorSource(),
      properties: { name: TRACK_LAYER_ID },
      zIndex: 5,
    });
    layerRef.current = layer;
    olMap.addLayer(layer);
    return () => {
      olMap.removeLayer(layer);
      layerRef.current = null;
    };
  }, [olMap]);

  // Sync tracks
  useEffect(() => {
    const source = layerRef.current?.getSource();
    if (!source) return;
    source.clear();

    if (!showHistory) return;

    // Determine which units to show tracks for
    const unitIds: EntityId[] =
      selectedUnitIds.size > 0
        ? Array.from(selectedUnitIds)
        : Object.keys(unitMap);

    for (const uid of unitIds) {
      const unit = unitMap[uid];
      if (!unit?.state || unit.state.length < 2) continue;

      // Collect locations with timestamps
      const waypoints: { coord: number[]; t: number }[] = [];
      for (const s of unit.state) {
        if (s.location) {
          waypoints.push({
            coord: fromLonLat(s.location as [number, number]),
            t: s.t,
          });
        }
      }

      if (waypoints.length < 2) continue;

      // Track polyline
      const coords = waypoints.map((w) => w.coord);
      const line = new Feature(new LineString(coords));
      line.setStyle(trackLineStyle);
      source.addFeature(line);

      // Waypoint markers
      for (const wp of waypoints) {
        const marker = new Feature(new Point(wp.coord));
        marker.setStyle(
          showTimestamps ? waypointWithTimestamp(wp.t) : waypointStyle,
        );
        source.addFeature(marker);
      }
    }
  }, [unitMap, selectedUnitIds, showHistory, showTimestamps, unitStateCounter]);

  return null;
}
