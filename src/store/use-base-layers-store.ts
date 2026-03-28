import { create } from "zustand";
import type { LayerConfig, LayerConfigFile } from "@/types/layer-config";

export type StoredLayerConfig = LayerConfig & { opacity: number };

// Define the interface for the store's state and actions
interface BaseLayersState {
  layers: StoredLayerConfig[];
  activeLayerName: string;
  isInitialized: boolean;
  initialize: () => Promise<void>;
  selectLayer: (name: string) => void;
  setLayerOpacity: (name: string, opacity: number) => void;
}

export const useBaseLayersStore = create<BaseLayersState>((set, get) => ({
  // State
  layers: [],
  activeLayerName: "osm",
  isInitialized: false,

  // Actions
  initialize: async () => {
    // get() lets you access the current state within an action
    if (get().isInitialized) return;

    // Helper function scoped inside initialize, or it could be extracted out
    const createFallbackLayers = () => {
      set({
        layers: [
          {
            title: "OSM",
            name: "osm",
            layerSourceType: "osm", // Adjust type if your LayerConfig expects specific enums
            sourceOptions: { crossOrigin: "anonymous" },
            layerType: "baselayer",
            opacity: 1,
          } as unknown as StoredLayerConfig, 
        ],
      });
    };

    try {
      const res = await fetch("/config/mapConfig.json");
      if (!res.ok) {
        throw new Error(`mapConfig fetch failed: ${res.status} ${res.statusText}`);
      }
      const config = (await res.json()) as LayerConfigFile;
      
      if (config && config.length > 0) {
        // set() updates the state
        set({
          layers: config.map((l) => ({ ...l, opacity: 1 })),
        });
      } else {
        createFallbackLayers();
      }
    } catch (e) {
      console.error("Failed to fetch mapConfig.json", e);
      createFallbackLayers();
    } finally {
      set({ isInitialized: true });
    }
  },

  selectLayer: (name: string) => {
    set({ activeLayerName: name });
  },

  setLayerOpacity: (name: string, opacity: number) => {
    set((state) => ({
      // In React/Zustand, state is immutable. We return a new array 
      // with the updated layer rather than mutating the object directly.
      layers: state.layers.map((layer) =>
        layer.name === name ? { ...layer, opacity } : layer
      ),
    }));
  },
}));