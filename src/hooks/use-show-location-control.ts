import { useEffect, useRef, useState } from "react";
import OLMap from "ol/Map";
import MousePosition from "ol/control/MousePosition";
import { type CoordinateFormat } from "ol/coordinate";
import { getCoordinateFormatFunction } from "@/lib/geo/geo-convert";

export type CoordinateFormatType =
  | "MGRS"
  | "DecimalDegrees"
  | "DegreeMinuteSeconds"
  | "dms"
  | "dd";

export interface GeoShowLocationOptions {
  projection?: string;
  coordinateFormat?: CoordinateFormatType;
  enable?: boolean;
}

export function useShowLocationControl(
  olMap: OLMap | null,
  options: GeoShowLocationOptions = {}
) {
  // Destructure defaults
  const {
    projection = "EPSG:4326",
    coordinateFormat = "DecimalDegrees",
    enable = true,
  } = options;

  // We use a ref for the OL control so it isn't recreated on every render
  const controlRef = useRef<MousePosition | null>(null);

  // Helper to get the actual OL format function
  const getCoordinateFormat = (format: CoordinateFormatType): CoordinateFormat => {
    return getCoordinateFormatFunction(format);
  };

  // --- 1. Initialization Effect ---
  useEffect(() => {
    if (!olMap) return;

    const mousePositionControl = new MousePosition({
      projection: projection,
      className: "location-control", // Ensure this class is in your CSS
      coordinateFormat: getCoordinateFormat(coordinateFormat),
    });

    controlRef.current = mousePositionControl;

    // Set initial map state
    if (enable) {
      mousePositionControl.setMap(olMap);
    }

    // Cleanup on unmount (replaces tryOnBeforeUnmount)
    return () => {
      if (controlRef.current) {
        olMap.removeControl(controlRef.current);
        controlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olMap]); // Only re-init if the map instance changes

  // --- 2. Sync Enable State (replaces watch enableRef) ---
  useEffect(() => {
    if (controlRef.current) {
      controlRef.current.setMap(enable ? olMap : null);
    }
  }, [enable, olMap]);

  // --- 3. Sync Coordinate Format (replaces watch coordinateFormatRef) ---
  useEffect(() => {
    const control = controlRef.current;
    if (control) {
      control.setCoordinateFormat(getCoordinateFormat(coordinateFormat));
      
      // Forces an update of the HTML display even if the mouse hasn't moved
      if (enable) {
        // @ts-ignore - reaching into OL internal to force refresh
        control.updateHTML_([0, 0]);
      }
    }
  }, [coordinateFormat, enable]);

  // --- 4. Sync Projection ---
  useEffect(() => {
    if (controlRef.current) {
      controlRef.current.setProjection(projection);
    }
  }, [projection]);

  return { control: controlRef.current };
}