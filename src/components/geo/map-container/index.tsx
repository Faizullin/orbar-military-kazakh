"use client";

import { createBaseLayerInstances } from "@/lib/geo/base-layers";
import { useBaseLayersStore } from "@/store/use-base-layers-store";
import type { LayerConfigFile } from "@/types/layer-config";
import OLMap from "ol/Map";
import MapEvent from "ol/MapEvent";
import View from "ol/View";
import TileLayer from "ol/layer/Tile";
import OSM from "ol/source/OSM";
import { defaults as defaultControls } from "ol/control/defaults";
import { type Coordinate } from "ol/coordinate";
import { fromLonLat } from "ol/proj";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

import "./map-container.css";

interface Props {
  center?: Coordinate;
  zoom?: number;
  baseLayerName?: string;
  className?: ReturnType<typeof cn>;
  onReady?: (map: OLMap) => void;
  onMoveEnd?: (event: { view: View }) => void;
}

export default function MapContainer({
  center = [30, 60],
  zoom = 5,
  baseLayerName = "osm",
  className = "h-full w-full bg-gray-100", 
  onReady,
  onMoveEnd,
}: Props) {
  const mapRoot = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<OLMap | null>(null);
  const layersRef = useRef<any[]>([]); 

  const baseLayersStore = useBaseLayersStore();

  // 1. Initialize Map
  useEffect(() => {
    if (!mapRoot.current) return;

    // Create a default initial layer to always show SOMETHING immediately
    const initialLayer = new TileLayer({
      source: new OSM(),
      properties: { name: "osm-fallback" },
    });

    const view = new View({
      zoom,
      center: fromLonLat(center),
      showFullExtent: true,
    });

    const olMap = new OLMap({
      target: mapRoot.current,
      maxTilesLoading: 200,
      layers: [initialLayer], 
      view,
      controls: defaultControls({
        attributionOptions: {
          collapsible: true, // Collapsed by default to avoid clutter
        },
      }),
    });

    mapInstance.current = olMap;

    const setupMap = async () => {
      try {
        await baseLayersStore.initialize();
  
        // If config loaded, clear fallback and load real layers
        if (baseLayersStore.layers.length > 0) {
          
          const layers = createBaseLayerInstances(
            baseLayersStore.layers as unknown as LayerConfigFile,
            view
          );
          layersRef.current = layers;

          // Clear existing layers (remove fallback)
          olMap.setLayers([]); 

          // Set initial active layer from props if provided and valid
           if (
            baseLayerName &&
            baseLayersStore.layers.some((l: any) => l.name === baseLayerName)
          ) {
            baseLayersStore.selectLayer(baseLayerName);
          }
  
           layers.forEach((layer: any) => {
            olMap.addLayer(layer);
            const storeLayer = baseLayersStore.layers.find(
              (l: any) => l.name === layer.get("name")
            );
            if (storeLayer) {
              layer.setOpacity(storeLayer.opacity);
            }
            // Explicitly set visibility based on active layer
            layer.setVisible(layer.get("name") === baseLayersStore.activeLayerName);
          });
        }
      } catch (err) {
        console.error("Failed to load map configuration, using fallback OSM", err);
      }

      // Moveend handler
      const handleMoveEnd = (evt: MapEvent) => {
        if (onMoveEnd) onMoveEnd({ view: evt.map.getView() });
      };

      olMap.on("moveend", handleMoveEnd);

      if (onReady) onReady(olMap);
    };

    setupMap();

    // Cleanup 
    return () => {
      olMap.setTarget(undefined);
    };
  }, []);

  // 2. Sync visibility with store
  useEffect(() => {
    if (!layersRef.current.length) return;

    layersRef.current.forEach((l) => {
      l.setVisible(l.get("name") === baseLayersStore.activeLayerName);
    });
  }, [baseLayersStore.activeLayerName]);

  // 3. Sync opacity with store (Equivalent to watch layers)
  useEffect(() => {
    if (!layersRef.current.length) return;

    baseLayersStore.layers.forEach((l: any) => {
      const layer = layersRef.current.find(
        (olLayer) => olLayer.get("name") === l.name
      );
      if (layer) {
        layer.setOpacity(l.opacity);
      }
    });
  }, [baseLayersStore.layers]);
  
  // --- Render ---
  return <div ref={mapRoot} className={className} />;
}