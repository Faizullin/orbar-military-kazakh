import { create } from "zustand";

interface MapSelectState {
  unitSelectEnabled: boolean;
  featureSelectEnabled: boolean;
  hoverEnabled: boolean;
  
  // Actions
  setHoverEnabled: (enabled: boolean) => void;
  setUnitSelectEnabled: (enabled: boolean) => void;
  setFeatureSelectEnabled: (enabled: boolean) => void;
}

export const useMapSelectStore = create<MapSelectState>((set) => ({
  unitSelectEnabled: true,
  featureSelectEnabled: true,
  hoverEnabled: true,

  setHoverEnabled: (enabled) => set({ hoverEnabled: enabled }),
  setUnitSelectEnabled: (enabled) => set({ unitSelectEnabled: enabled }),
  setFeatureSelectEnabled: (enabled) => set({ featureSelectEnabled: enabled }),
}));