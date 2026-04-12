"use client";

import { useEffect, useRef } from "react";
import OLMap from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import LineString from "ol/geom/LineString";
import Polygon from "ol/geom/Polygon";
import Circle from "ol/geom/Circle";
import GeoJSON from "ol/format/GeoJSON";
import { fromLonLat } from "ol/proj";
import { Style, Stroke, Fill, Circle as CircleStyle } from "ol/style";
import { useScenarioStore } from "@/store/use-scenario-store";
import type { EntityId } from "@/types/base";
import type { NScenarioFeature, NScenarioLayer } from "@/types/internal-models";

const FEATURE_LAYER_ID = "scenario-features";

/** Build an OL Style from a scenario feature's simplestyle-like `style` object */
function buildOlStyle(style: Record<string, any> | undefined): Style {
  const strokeColor = style?.stroke || "#3b82f6";
  const strokeWidth = style?.["stroke-width"] ?? 2;
  const fillColor = style?.fill || "rgba(59,130,246,0.15)";

  return new Style({
    stroke: new Stroke({ color: strokeColor, width: strokeWidth }),
    fill: new Fill({ color: fillColor }),
    image: new CircleStyle({
      radius: 6,
      fill: new Fill({ color: strokeColor }),
      stroke: new Stroke({ color: "#ffffff", width: 2 }),
    }),
  });
}

const defaultStyle = buildOlStyle(undefined);

interface Props {
  olMap: OLMap;
  onFeatureSelect?: (featureId: string) => void;
}

/**
 * Headless component that syncs scenario features (from featureMap)
 * to an OpenLayers VectorLayer on the map.
 */
export function ScenarioFeatureSync({ olMap, onFeatureSelect }: Props) {
  const { featureMap, layerMap, layers, featureStateCounter } = useScenarioStore();
  const vectorLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const olFeatureMapRef = useRef<Map<string, Feature>>(new Map());
  const geoJsonFormat = useRef(new GeoJSON({ featureProjection: "EPSG:3857" }));

  // Mount: add the OL vector layer for features
  useEffect(() => {
    const layer = new VectorLayer({
      source: new VectorSource(),
      style: defaultStyle,
      properties: { name: FEATURE_LAYER_ID },
      updateWhileInteracting: true,
    });
    vectorLayerRef.current = layer;
    olMap.addLayer(layer);

    return () => {
      olMap.removeLayer(layer);
      vectorLayerRef.current = null;
      olFeatureMapRef.current.clear();
    };
  }, [olMap]);

  // Click handler: detect clicks on features
  useEffect(() => {
    if (!onFeatureSelect) return;
    const handleClick = (e: any) => {
      const features = olMap.getFeaturesAtPixel(e.pixel, {
        layerFilter: (l) => l === vectorLayerRef.current,
      });
      if (features && features.length > 0) {
        const fid = (features[0] as Feature).get("featureId") as string;
        if (fid) onFeatureSelect(fid);
      }
    };
    olMap.on("singleclick", handleClick);
    return () => olMap.un("singleclick", handleClick);
  }, [olMap, onFeatureSelect]);

  // Sync features whenever featureMap or layers change
  useEffect(() => {
    const source = vectorLayerRef.current?.getSource();
    if (!source) return;

    const existingOlFeatures = olFeatureMapRef.current;
    const seenIds = new Set<string>();

    // Build set of visible feature IDs from non-hidden layers
    for (const layerId of layers) {
      const layer = layerMap[layerId];
      if (!layer || layer.isHidden) continue;

      for (const fid of layer.features) {
        const scenarioFeature = featureMap[fid];
        if (!scenarioFeature || scenarioFeature._hidden) continue;

        const id = String(fid);
        seenIds.add(id);

        const featureStyle = buildOlStyle(scenarioFeature.style as Record<string, any>);

        if (existingOlFeatures.has(id)) {
          // Feature already on map — update style in case it changed
          existingOlFeatures.get(id)!.setStyle(featureStyle);
          continue;
        }

        // Create new OL feature from GeoJSON geometry
        try {
          const olFeature = createOlFeature(scenarioFeature, geoJsonFormat.current);
          if (olFeature) {
            olFeature.setId(id);
            olFeature.set("featureId", id);
            olFeature.setStyle(featureStyle);
            existingOlFeatures.set(id, olFeature);
            source.addFeature(olFeature);
          }
        } catch {
          // Skip features with invalid geometry
        }
      }
    }

    // Remove OL features that are no longer in the store
    for (const [id, olFeature] of existingOlFeatures) {
      if (!seenIds.has(id)) {
        source.removeFeature(olFeature);
        existingOlFeatures.delete(id);
      }
    }
  }, [featureMap, layerMap, layers, featureStateCounter]);

  return null;
}

function createOlFeature(
  scenarioFeature: NScenarioFeature,
  geoJsonFormat: GeoJSON,
): Feature | null {
  if (!scenarioFeature.geometry) return null;

  // Circle is special — stored as Point + radius
  if (scenarioFeature.meta?.type === "Circle" && scenarioFeature.meta.radius) {
    const geom = scenarioFeature.geometry as unknown as { coordinates: [number, number] };
    const coords = geom.coordinates;
    const center = fromLonLat(coords);
    // Approximate radius in meters → map units (EPSG:3857 at equator ≈ meters)
    const feature = new Feature(new Circle(center, scenarioFeature.meta.radius));
    return feature;
  }

  // Use GeoJSON format to read standard geometry types
  const gjFeature = {
    type: "Feature" as const,
    geometry: scenarioFeature.geometry,
    properties: scenarioFeature.properties ?? {},
  };

  const olFeature = geoJsonFormat.readFeature(gjFeature);
  return olFeature as Feature;
}
