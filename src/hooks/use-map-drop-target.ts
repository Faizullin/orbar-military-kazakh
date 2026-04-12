/**
 * Hook that makes an OpenLayers map a drop target for units dragged
 * from the ORBAT tree. When a unit is dropped on the map, it calls
 * onDrop(unitId, lonLat) with the map coordinates at the drop point.
 */
import { useEffect } from "react";
import OLMap from "ol/Map";
import { toLonLat } from "ol/proj";
import {
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import type { EntityId } from "@/types/base";

interface UseMapDropTargetOptions {
  olMap: OLMap | null;
  onDrop: (unitId: EntityId, lonLat: [number, number]) => void;
}

export function useMapDropTarget({ olMap, onDrop }: UseMapDropTargetOptions) {
  useEffect(() => {
    if (!olMap) return;
    const el = olMap.getTargetElement();
    if (!el) return;

    const cleanup = dropTargetForElements({
      element: el,
      canDrop: ({ source }) => {
        const data = source.data as Record<string, unknown>;
        return data.type === "orbat-unit" && !!data.unitId;
      },
      onDrop: ({ source, location }) => {
        const data = source.data as Record<string, unknown>;
        const unitId = data.unitId as EntityId;
        if (!unitId) return;

        // Get the pixel from the last native pointer position
        const clientX = location.current.input.clientX;
        const clientY = location.current.input.clientY;
        const rect = el.getBoundingClientRect();
        const pixel: [number, number] = [clientX - rect.left, clientY - rect.top];

        // Convert pixel → map coordinate → lon/lat
        const coordinate = olMap.getCoordinateFromPixel(pixel);
        if (!coordinate) return;
        const lonLat = toLonLat(coordinate) as [number, number];

        onDrop(unitId, lonLat);
      },
    });

    return cleanup;
  }, [olMap, onDrop]);
}
