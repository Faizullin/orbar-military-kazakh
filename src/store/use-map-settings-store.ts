import { DEFAULT_BASEMAP_ID } from "@/config/constants";
import { type CoordinateFormatType } from "@/hooks/use-show-location-control";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface MapSettingsState {
  // --- State ---
  showLocation: boolean;
  coordinateFormat: CoordinateFormatType;
  showScaleLine: boolean;
  showFeatureTooltip: boolean;
  baseLayerName: string;
  showDayNightTerminator: boolean;
  mapIconSize: number;
  mapCustomIconScale: number;
  mapUnitLabelBelow: boolean;
  mapWrapUnitLabels: boolean;
  mapWrapLabelWidth: number;
  mapLabelSize: number;

  // --- Actions ---
  // Generic setter to match the "uiStore" pattern
  set: (partial: Partial<MapSettingsState> | ((state: MapSettingsState) => Partial<MapSettingsState>)) => void;
}

export const useMapSettingsStore = create<MapSettingsState>()(
  persist(
    (set) => ({
      // Initial Values
      showLocation: true,
      coordinateFormat: "DecimalDegrees",
      showScaleLine: true,
      showFeatureTooltip: true,
      baseLayerName: DEFAULT_BASEMAP_ID,
      showDayNightTerminator: false,
      mapIconSize: 30,
      mapCustomIconScale: 1.7,
      mapUnitLabelBelow: false,
      mapWrapUnitLabels: false,
      mapWrapLabelWidth: 15,
      mapLabelSize: 12,

      // Actions
      set: (partial) => set(partial),
    }),
    {
      name: "map-settings-storage", // Key in localStorage
      // Partialize allows us to exclude 'showDayNightTerminator' from persistence
      // just like your Vue store did (it didn't use useLocalStorage for that one).
      partialize: (state) => ({
        showLocation: state.showLocation,
        coordinateFormat: state.coordinateFormat,
        showScaleLine: state.showScaleLine,
        showFeatureTooltip: state.showFeatureTooltip,
        mapIconSize: state.mapIconSize,
        mapCustomIconScale: state.mapCustomIconScale,
        mapUnitLabelBelow: state.mapUnitLabelBelow,
        mapWrapUnitLabels: state.mapWrapUnitLabels,
        mapWrapLabelWidth: state.mapWrapLabelWidth,
        mapLabelSize: state.mapLabelSize,
        // baseLayerName is excluded if you want it to reset every session
      }),
    }
  )
);