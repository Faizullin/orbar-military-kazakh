import { create } from "zustand";
import { persist } from "zustand/middleware";
import OLMap from "ol/Map";
import { fromLonLat, transformExtent } from "ol/proj";
import { type AllGeoJSON, featureCollection, point as turfPoint } from "@turf/helpers";
import GeoJSON from "ol/format/GeoJSON";
import turfEnvelope from "@turf/envelope";
import Feature from "ol/Feature";
import SimpleGeometry from "ol/geom/SimpleGeometry";
import type { Position } from "geojson";
import type { MeasurementTypes, MeasurementUnit } from "@/lib/geo/measurement-logic";
import { Unit } from "@/types/scenario-models";
import { NUnit } from "@/types/internal-models";

export interface ZoomOptions {
  maxZoom?: number;
  duration?: number;
  padding?: number[];
}

// ==========================================
// 1. GEO UTILITIES (Not in global state)
// ==========================================
// Usage in component: mapUtils.zoomToUnit(map, unit);
export const mapUtils = {
  zoomToUnit: (olMap: OLMap | null, unit?: Unit | NUnit | null, duration = 900) => {
    if (!olMap) return;
    const location = unit?._state?.location;
    if (!location) return;
    const view = olMap.getView();
    view.animate({
      zoom: 15,
      center: fromLonLat(location, view.getProjection()),
      duration,
    });
  },

  zoomToUnits: (olMap: OLMap | null, units: NUnit[], options: ZoomOptions = {}) => {
    const { duration = 900, maxZoom = 15 } = options;
    const points = units
      .map((u) => u._state?.location)
      .filter((loc): loc is Position => !!loc)
      .map((loc) => turfPoint(loc));

    if (!points.length) return;
    const c = featureCollection(points);
    mapUtils.zoomToGeometry(olMap, c, { duration, maxZoom });
  },

  zoomToGeometry: (olMap: OLMap | null, geometry: AllGeoJSON, options: ZoomOptions = {}) => {
    if (!olMap) return;
    const { duration = 900, maxZoom = 15, padding } = options;
    const bb = new GeoJSON().readFeature(turfEnvelope(geometry), {
      featureProjection: "EPSG:3857",
      dataProjection: "EPSG:4326",
    }) as Feature;
    if (!bb) return;
    const geom = bb.getGeometry();
    if (geom instanceof SimpleGeometry) {
      olMap.getView().fit(geom, { maxZoom, duration, padding });
    }
  },

  zoomToLocation: (olMap: OLMap | null, location?: Position, duration = 900) => {
    if (!olMap || !location) return;
    const view = olMap.getView();
    view.animate({
      zoom: 10,
      center: fromLonLat(location, view.getProjection()),
      duration,
    });
  },

  panToUnit: (olMap: OLMap | null, unit?: Unit | NUnit | null, duration = 900) => {
    if (!olMap) return;
    const location = unit?._state?.location;
    if (!location) return;
    const view = olMap.getView();
    view.animate({
      center: fromLonLat(location, view.getProjection()),
      duration,
    });
  },

  panToLocation: (olMap: OLMap | null, location?: Position, duration = 900) => {
    if (!olMap || !location) return;
    const view = olMap.getView();
    view.animate({
      center: fromLonLat(location, view.getProjection()),
      duration,
    });
  },

  updateMapSize: (olMap: OLMap | null) => {
    olMap?.updateSize();
  },

  getMapViewBbox: (olMap: OLMap | null): [number, number, number, number] | undefined => {
    if (!olMap) return;
    const view = olMap.getView();
    const extent = view.calculateExtent(olMap.getSize());
    if (!extent) return;
    // Convert from EPSG:3857 to EPSG:4326 (lon/lat)
    const bbox = transformExtent(extent, "EPSG:3857", "EPSG:4326");
    return bbox as [number, number, number, number];
  },

  zoomToBbox: (olMap: OLMap | null, bbox: [number, number, number, number], options: ZoomOptions = {}) => {
    if (!olMap) return;
    const { duration = 900, maxZoom = 15, padding } = options;
    const extent = transformExtent(bbox, "EPSG:4326", "EPSG:3857");
    olMap.getView().fit(extent, { maxZoom, duration, padding });
  },
};

// ==========================================
// 2. MEASUREMENTS STORE
// ==========================================

interface MeasurementsState {
  measurementType: MeasurementTypes;
  clearPrevious: boolean;
  showSegments: boolean;
  measurementUnit: MeasurementUnit;
  snap: boolean;
  showCircle: boolean;

  // React requires explicit setter actions
  setMeasurementType: (type: MeasurementTypes) => void;
  setClearPrevious: (clear: boolean) => void;
  setShowSegments: (show: boolean) => void;
  setMeasurementUnit: (unit: MeasurementUnit) => void;
  setSnap: (snap: boolean) => void;
  setShowCircle: (show: boolean) => void;
}

export const useMeasurementsStore = create<MeasurementsState>()(
  persist(
    (set) => ({
      // State
      measurementType: "LineString",
      clearPrevious: true,
      showSegments: true,
      measurementUnit: "metric",
      snap: true,
      
      // Persisted State Default
      showCircle: true,

      // Actions
      setMeasurementType: (type) => set({ measurementType: type }),
      setClearPrevious: (clear) => set({ clearPrevious: clear }),
      setShowSegments: (show) => set({ showSegments: show }),
      setMeasurementUnit: (unit) => set({ measurementUnit: unit }),
      setSnap: (snap) => set({ snap: snap }),
      setShowCircle: (show) => set({ showCircle: show }),
    }),
    {
      name: "measurements-storage",
      // Equivalent to useLocalStorage("showMeasurementCircle", true)
      partialize: (state) => ({ showCircle: state.showCircle }),
    }
  )
);

// ==========================================
// 3. UNIT SETTINGS STORE
// ==========================================

interface UnitSettingsState {
  showHistory: boolean;
  editHistory: boolean;
  moveUnitEnabled: boolean;
  rotateUnitEnabled: boolean;
  showWaypointTimestamps: boolean;

  // Setters
  setShowHistory: (show: boolean) => void;
  setEditHistory: (edit: boolean) => void;
  setMoveUnitEnabled: (enabled: boolean) => void;
  setRotateUnitEnabled: (enabled: boolean) => void;
  setShowWaypointTimestamps: (show: boolean) => void;
}

export const useUnitSettingsStore = create<UnitSettingsState>()(
  persist(
    (set) => ({
      // State
      showHistory: true,
      editHistory: false,
      moveUnitEnabled: false,
      rotateUnitEnabled: false,
      showWaypointTimestamps: false,

      // Actions
      setShowHistory: (show) => set({ showHistory: show }),
      setEditHistory: (edit) => set({ editHistory: edit }),
      setMoveUnitEnabled: (enabled) => set({ moveUnitEnabled: enabled }),
      setRotateUnitEnabled: (enabled) => set({ rotateUnitEnabled: enabled }),
      setShowWaypointTimestamps: (show) => set({ showWaypointTimestamps: show }),
    }),
    {
      name: "unit-settings-storage",
      // Equivalent to useLocalStorage for these two specific fields
      partialize: (state) => ({
        showHistory: state.showHistory,
        showWaypointTimestamps: state.showWaypointTimestamps,
      }),
    }
  )
);