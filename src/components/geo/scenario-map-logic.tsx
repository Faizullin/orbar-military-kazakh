"use client";

import { useEffect, useRef, useCallback, useMemo } from "react";
import OLMap from "ol/Map";
import type MapBrowserEvent from "ol/MapBrowserEvent";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import { fromLonLat, toLonLat } from "ol/proj";
import { Style, Icon, Fill, Stroke, Text } from "ol/style";
import Translate from "ol/interaction/Translate";
import Collection from "ol/Collection";
import { useScenarioStore } from "@/store/use-scenario-store";
import {
  createUnitStyle,
  createUnitLabelData,
  unitStyleCache,
  labelStyleCache,
  type UnitStyleOptions,
} from "@/lib/geo/unit-styles";
import type { NUnit } from "@/types/internal-models";
import type { EntityId } from "@/types/base";

interface Props {
  olMap: OLMap;
  /** Callback when user clicks empty map with a unit selected — places the unit */
  onPlaceUnit?: (unitId: EntityId, lonLat: [number, number]) => void;
  /** Callback when user finishes dragging a unit to a new position */
  onMoveUnit?: (unitId: EntityId, lonLat: [number, number]) => void;
  /** Callback for right-click on map */
  onMapContextMenu?: (lonLat: [number, number], pixel: [number, number]) => void;
}

const UNIT_LAYER_ID = "scenario-units";
const SELECTED_OUTLINE_COLOR = "#FFCC00";

export function ScenarioMapLogic({ olMap, onPlaceUnit, onMoveUnit, onMapContextMenu }: Props) {
  const {
    unitMap,
    sideMap,
    sideGroupMap,
    currentTime,
    selectedUnitIds,
    setSelectedUnits,
    unitStateCounter,
    info,
  } = useScenarioStore();

  const unitLayerRef = useRef<VectorLayer<VectorSource> | null>(null);
  const featureMapRef = useRef<Map<EntityId, Feature>>(new Map());
  const translateRef = useRef<Translate | null>(null);
  const translateCollectionRef = useRef<Collection<Feature>>(new Collection());

  // Build custom symbol lookup from scenario settings
  const customSymbolMap = useMemo(() => {
    const settings = (info as any)?.settings;
    const customs = settings?.customSymbols;
    if (!customs || !Array.isArray(customs)) return undefined;
    const map: Record<string, import("@/types/scenario-models").CustomSymbol> = {};
    for (const cs of customs) {
      if (cs.id) map[cs.id] = cs;
    }
    return Object.keys(map).length > 0 ? map : undefined;
  }, [info]);

  const styleOptions: UnitStyleOptions = {
    mapIconSize: 30,
    mapCustomIconScale: 1.7,
    mapUnitLabelBelow: true,
    customSymbolMap,
  };

  // ---- Mount: add unit layer ----
  useEffect(() => {
    const layer = new VectorLayer({
      source: new VectorSource(),
      properties: { name: UNIT_LAYER_ID },
      updateWhileInteracting: true,
      updateWhileAnimating: true,
    });
    unitLayerRef.current = layer;
    olMap.addLayer(layer);

    // Translate interaction for dragging units
    const collection = translateCollectionRef.current;
    collection.clear();
    const translate = new Translate({ features: collection });
    translateRef.current = translate;
    olMap.addInteraction(translate);

    translate.on("translateend", (e) => {
      e.features.forEach((feature) => {
        const unitId = feature.get("unitId") as EntityId;
        if (!unitId) return;
        const geom = feature.getGeometry() as Point;
        const coords = toLonLat(geom.getCoordinates());
        onMoveUnit?.(unitId, coords as [number, number]);
      });
    });

    return () => {
      olMap.removeInteraction(translate);
      olMap.removeLayer(layer);
      unitLayerRef.current = null;
      translateRef.current = null;
      featureMapRef.current.clear();
    };
  }, [olMap, onMoveUnit]);

  // ---- Map click handler: select unit or place unit ----
  useEffect(() => {
    const handleClick = (e: MapBrowserEvent<any>) => {
      const source = unitLayerRef.current?.getSource();
      if (!source) return;

      // Check if clicked on an existing unit feature
      const features = olMap.getFeaturesAtPixel(e.pixel, {
        layerFilter: (l) => l === unitLayerRef.current,
      });

      if (features && features.length > 0) {
        // Clicked on a unit → select it
        const unitId = (features[0] as Feature).get("unitId") as EntityId;
        if (unitId) {
          setSelectedUnits([unitId]);
        }
      } else {
        // Clicked empty map
        if (selectedUnitIds.size === 1 && onPlaceUnit) {
          // Place the selected unit at click location
          const coord = toLonLat(e.coordinate);
          const unitId = Array.from(selectedUnitIds)[0];
          onPlaceUnit(unitId, coord as [number, number]);
        } else {
          // Deselect
          setSelectedUnits([]);
        }
      }
    };

    olMap.on("singleclick", handleClick);
    return () => olMap.un("singleclick", handleClick);
  }, [olMap, selectedUnitIds, setSelectedUnits, onPlaceUnit]);

  // ---- Right-click handler ----
  useEffect(() => {
    const el = olMap.getTargetElement();
    if (!el) return;

    const handleContextMenu = (e: MouseEvent) => {
      if (!onMapContextMenu) return;
      e.preventDefault();
      const pixel: [number, number] = [e.offsetX, e.offsetY];
      const coord = toLonLat(olMap.getCoordinateFromPixel(pixel));
      onMapContextMenu(coord as [number, number], pixel);
    };

    el.addEventListener("contextmenu", handleContextMenu);
    return () => el.removeEventListener("contextmenu", handleContextMenu);
  }, [olMap, onMapContextMenu]);

  // ---- Update translate interaction features when selection changes ----
  useEffect(() => {
    if (!translateRef.current) return;
    const collection = translateCollectionRef.current;
    collection.clear();
    for (const id of selectedUnitIds) {
      const feature = featureMapRef.current.get(id);
      if (feature) collection.push(feature);
    }
  }, [selectedUnitIds]);

  // ---- Build style for a unit ----
  const getUnitStyle = useCallback(
    (unit: NUnit, selected: boolean): Style[] => {
      const cacheKey = unit._ikey || unit.id;

      let mainStyle = unitStyleCache.get(cacheKey);
      if (!mainStyle) {
        const result = createUnitStyle(unit, unit.symbolOptions, styleOptions);
        mainStyle = result.style;
        unitStyleCache.set(cacheKey, mainStyle);
        unit._ikey = result.cacheKey;
      }

      const styles: Style[] = [];

      if (selected) {
        const mainImage = mainStyle.getImage();
        const canvas = mainImage?.getImage(1) as HTMLCanvasElement | undefined;
        const dataUrl = canvas?.toDataURL?.();
        if (dataUrl) {
          styles.push(
            new Style({
              image: new Icon({
                src: dataUrl,
                scale: (mainImage?.getScale() as number) || 1,
                anchor: mainImage?.getAnchor() || [0.5, 0.5],
                anchorXUnits: "pixels",
                anchorYUnits: "pixels",
                color: SELECTED_OUTLINE_COLOR,
                opacity: 0.4,
              }),
            }),
          );
        }
      }

      styles.push(mainStyle);

      if (styleOptions.mapUnitLabelBelow) {
        let labelData = labelStyleCache.get(cacheKey);
        if (!labelData) {
          labelData = createUnitLabelData(unit, mainStyle);
          labelStyleCache.set(cacheKey, labelData);
        }
        if (labelData.text) {
          styles.push(
            new Style({
              text: new Text({
                text: labelData.text,
                font: "12px sans-serif",
                offsetY: labelData.yOffset,
                fill: new Fill({ color: "#1e293b" }),
                stroke: new Stroke({ color: "#ffffff", width: 3 }),
                textAlign: "center",
              }),
            }),
          );
        }
      }

      return styles;
    },
    [styleOptions],
  );

  // ---- Sync units to map features ----
  useEffect(() => {
    const source = unitLayerRef.current?.getSource();
    if (!source) return;

    const existingFeatures = featureMapRef.current;
    const seenIds = new Set<EntityId>();

    for (const unit of Object.values(unitMap)) {
      const location = unit._state?.location;
      if (!location) continue;

      const side = sideMap[unit._sid];
      if (side?.isHidden) continue;
      if (unit._gid) {
        const group = sideGroupMap[unit._gid];
        if (group?.isHidden) continue;
      }

      seenIds.add(unit.id);
      const isSelected = selectedUnitIds.has(unit.id);
      const coord = fromLonLat(location as [number, number]);

      let feature = existingFeatures.get(unit.id);
      if (feature) {
        const geom = feature.getGeometry() as Point;
        const current = geom.getCoordinates();
        if (current[0] !== coord[0] || current[1] !== coord[1]) {
          geom.setCoordinates(coord);
        }
      } else {
        feature = new Feature({
          geometry: new Point(coord),
          unitId: unit.id,
        });
        feature.setId(unit.id);
        existingFeatures.set(unit.id, feature);
        source.addFeature(feature);
      }

      feature.setStyle(getUnitStyle(unit, isSelected));
    }

    for (const [id, feature] of existingFeatures) {
      if (!seenIds.has(id)) {
        source.removeFeature(feature);
        existingFeatures.delete(id);
      }
    }
  }, [unitMap, sideMap, sideGroupMap, currentTime, selectedUnitIds, unitStateCounter, getUnitStyle]);

  return null;
}
