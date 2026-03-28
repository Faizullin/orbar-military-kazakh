// import { useEffect, useRef, useState, useCallback } from "react";
// import Map from "ol/Map";
// import VectorLayer from "ol/layer/Vector";
// import VectorSource from "ol/source/Vector";
// import { Feature } from "ol";
// import Draw from "ol/interaction/Draw";
// import Modify from "ol/interaction/Modify";
// import Snap from "ol/interaction/Snap";
// import Select from "ol/interaction/Select";
// import Translate from "ol/interaction/Translate";
// import { click, primaryAction, platformModifierKeyOnly } from "ol/events/condition";

// export type DrawType = "Point" | "LineString" | "Polygon" | "Circle";

// interface UseMapEditInteractionProps {
//   map: Map | null;
//   layer: VectorLayer<VectorSource> | null;
//   addMultiple?: boolean;
//   onAdd?: (feature: Feature, layer: VectorLayer<VectorSource>) => void;
//   onModify?: (features: Feature[]) => void;
//   snap?: boolean;
//   translate?: boolean;
// }

// export function useMapEditInteraction({
//   map,
//   layer,
//   addMultiple = false,
//   onAdd,
//   onModify,
//   snap = true,
//   translate = false,
// }: UseMapEditInteractionProps) {
//   const [activeTool, setActiveTool] = useState<DrawType | null>(null);
//   const [isModifying, setIsModifying] = useState(false);

//   const startDrawing = useCallback((tool: DrawType) => {
//     setIsModifying(false);
//     setActiveTool(tool);
//   }, []);

//   const stopDrawing = useCallback(() => {
//     setActiveTool(null);
//   }, []);

//   const startModify = useCallback(() => {
//     setActiveTool(null);
//     setIsModifying(true);
//   }, []);

//   const stopModify = useCallback(() => {
//     setIsModifying(false);
//   }, []);


//   // Refs to keep track of interactions so we can remove them
//   const interactionsRef = useRef<{
//     point?: Draw;
//     line?: Draw;
//     polygon?: Draw;
//     circle?: Draw;
//     modify?: Modify;
//     snap?: Snap;
//     select?: Select;
//     translate?: Translate;
//   }>({});

//   const sourceRef = useRef<VectorSource | null>(null);

//   // Update source ref when layer changes
//   useEffect(() => {
//     if (layer) {
//       sourceRef.current = layer.getSource();
//     } else {
//       sourceRef.current = null;
//     }
//   }, [layer]);

//   // Initialize Select, Modify, Translate interactions (always present but inactive)
//   useEffect(() => {
//     if (!map || !layer) return;

//     const select = new Select({
//       layers: [layer],
//       hitTolerance: 5,
//       condition: click,
//     });

//     // Default to active for selection when not drawing/modifying
//     select.setActive(true);
//     map.addInteraction(select);
//     interactionsRef.current.select = select;

//     const modify = new Modify({
//       features: select.getFeatures(),
//       pixelTolerance: 10,
//     });
//     modify.setActive(false);

//     modify.on("modifyend", (e) => {
//       if (onModify) onModify(e.features.getArray());
//     });

//     map.addInteraction(modify);
//     interactionsRef.current.modify = modify;

//     const translateInteraction = new Translate({
//       features: select.getFeatures(),
//       condition: (event) => {
//         // Translate with just drag if translate prop is true, otherwise requires modifier
//         return translate || (primaryAction(event) && platformModifierKeyOnly(event));
//       },
//     });
//      translateInteraction.on("translateend", (e) => {
//       if (onModify) onModify(e.features.getArray());
//     });
//     translateInteraction.setActive(true); // Always active for selected features usually
//     map.addInteraction(translateInteraction);
//     interactionsRef.current.translate = translateInteraction;

//     // Sanp interaction
//     let snapInteraction: Snap | undefined;
//     if (snap && sourceRef.current) {
//         snapInteraction = new Snap({ source: sourceRef.current });
//         map.addInteraction(snapInteraction);
//         interactionsRef.current.snap = snapInteraction;
//     }

//     return () => {
//       if (select) map.removeInteraction(select);
//       if (modify) map.removeInteraction(modify);
//       if (translateInteraction) map.removeInteraction(translateInteraction);
//       if (snapInteraction) map.removeInteraction(snapInteraction);
//     };
//   }, [map, layer, snap, translate, onModify]);

//   // Draw interactions management
//   useEffect(() => {
//     if (!map || !sourceRef.current) return;

//     const source = sourceRef.current;

//     const drawInteractions = {
//       Point: new Draw({ source, type: "Point" }),
//       LineString: new Draw({ source, type: "LineString" }),
//       Polygon: new Draw({ source, type: "Polygon" }),
//       Circle: new Draw({ source, type: "Circle" }),
//     };

//     interactionsRef.current.point = drawInteractions.Point;
//     interactionsRef.current.line = drawInteractions.LineString;
//     interactionsRef.current.polygon = drawInteractions.Polygon;
//     interactionsRef.current.circle = drawInteractions.Circle;

//     // Add all but keep inactive
//     Object.values(drawInteractions).forEach((interaction) => {
//       interaction.setActive(false);
//       interaction.on("drawend", (e) => {
//         if (onAdd && layer) onAdd(e.feature as Feature, layer);
//         if (!addMultiple) {
//           stopDrawing();
//         }
//       });
//       map.addInteraction(interaction);
//     });

//     return () => {
//       Object.values(drawInteractions).forEach((interaction) => {
//         map.removeInteraction(interaction);
//       });
//     };
//   }, [map, layer, addMultiple, onAdd]);

//   // Handle Active Tool Changes
//   useEffect(() => {
//     const { point, line, polygon, circle, select, modify } = interactionsRef.current;

//     // Deactivate all draw interactions
//     if (point) point.setActive(false);
//     if (line) line.setActive(false);
//     if (polygon) polygon.setActive(false);
//     if (circle) circle.setActive(false);

//     // If drawing, deactivate select to avoid selecting while drawing
//     if (activeTool) {
//       if (select) select.setActive(false);
//       if (modify) modify.setActive(false);

//       if (activeTool === "Point" && point) point.setActive(true);
//       if (activeTool === "LineString" && line) line.setActive(true);
//       if (activeTool === "Polygon" && polygon) polygon.setActive(true);
//       if (activeTool === "Circle" && circle) circle.setActive(true);
//     } else {
//         // Not drawing
//         if (select) select.setActive(true);
//     }

//   }, [activeTool]);

//   // Handle Modify Mode
//   useEffect(() => {
//      const { modify, select } = interactionsRef.current;
//      if (!modify || !select) return;

//      if (isModifying) {
//          modify.setActive(true);
//          select.setActive(true); // Need select to pick what to modify
//          setActiveTool(null); // Ensure not drawing
//      } else {
//          modify.setActive(false);
//      }
//   }, [isModifying]);


//   const clearSelection = useCallback(() => {
//     interactionsRef.current.select?.getFeatures().clear();
//   }, []);

//   const deleteSelection = useCallback(() => {
//     if (!sourceRef.current || !interactionsRef.current.select) return;
//     const selectedFeatures = interactionsRef.current.select.getFeatures();
//     selectedFeatures.forEach((feature) => {
//       sourceRef.current?.removeFeature(feature);
//     });
//     selectedFeatures.clear();
//   }, []);

//   return {
//     activeTool,
//     isModifying,
//     startDrawing,
//     stopDrawing,
//     startModify,
//     stopModify,
//     clearSelection,
//     deleteSelection,
//   };
// }

// export type DrawToolType = DrawType;


import { getSnappableFeatures } from "@/lib/geo/openlayers-helpers";
import Collection from "ol/Collection";
import type Feature from "ol/Feature";
import OLMap from "ol/Map";
import {
  click as clickCondition,
  platformModifierKeyOnly,
  primaryAction,
} from "ol/events/condition";
import Geometry from "ol/geom/Geometry";
import Draw, { DrawEvent } from "ol/interaction/Draw";
import Modify from "ol/interaction/Modify";
import Select from "ol/interaction/Select";
import Snap from "ol/interaction/Snap";
import Translate from "ol/interaction/Translate";
import Layer from "ol/layer/Layer";
import type VectorLayer from "ol/layer/Vector";
import { useCallback, useEffect, useRef, useState } from "react";

export type DrawType = "Point" | "LineString" | "Polygon" | "Circle";

export interface GeoEditingOptions {
  addMultiple?: boolean;
  select?: Select;
  snap?: boolean;
  translate?: boolean;
  freehand?: boolean;
  onAdd?: (feature: Feature, layer: VectorLayer<any>) => void;
  onModify?: (features: Feature[]) => void;
}

export function useEditingInteraction(
  olMap: OLMap | null,
  vectorLayer: VectorLayer<any> | null,
  options: GeoEditingOptions = {}
) {
  // --- Refs for Mutable OpenLayers Objects ---
  // We use refs here so they persist without triggering re-renders
  const featureCollectionRef = useRef(new Collection<Feature<Geometry>>());
  const selectRef = useRef<Select | null>(null);
  const modifyRef = useRef<Modify | null>(null);
  const translateRef = useRef<Translate | null>(null);
  const snapRef = useRef<Snap | null>(null);

  const drawInteractionsRef = useRef<{
    lineDraw: Draw;
    polygonDraw: Draw;
    pointDraw: Draw;
    circleDraw: Draw;
  } | null>(null);
  const currentDrawInteractionRef = useRef<Draw | null>(null);

  // --- Prevents Stale Closures ---
  // Store the latest options in a ref so event listeners always see the newest values
  // without needing to be re-bound on every render.
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  // --- React State for UI ---
  const [currentDrawType, setCurrentDrawType] = useState<DrawType | null>(null);
  const [isModifying, setIsModifying] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);

  // --- Shared Functions ---
  const stopModify = useCallback(() => {
    if (modifyRef.current) modifyRef.current.setActive(false);
    setIsModifying(false);
  }, []);

  const cancel = useCallback(() => {
    if (selectRef.current) selectRef.current.setActive(true);
    stopModify();

    if (currentDrawInteractionRef.current) {
      currentDrawInteractionRef.current.setActive(false);
      currentDrawInteractionRef.current = null;
    }
    setCurrentDrawType(null);
    setIsDrawing(false);
  }, [stopModify]);

  const startDrawing = useCallback((drawType: DrawType) => {
    if (!selectRef.current || !drawInteractionsRef.current) return;

    selectRef.current.setActive(false);
    selectRef.current.getFeatures().clear();
    setIsDrawing(true);
    stopModify();

    if (currentDrawInteractionRef.current) {
      currentDrawInteractionRef.current.setActive(false);
      currentDrawInteractionRef.current = null;
    }

    const { lineDraw, polygonDraw, pointDraw, circleDraw } = drawInteractionsRef.current;
    let newDrawInteraction: Draw | null = null;

    if (drawType === "LineString") newDrawInteraction = lineDraw;
    else if (drawType === "Polygon") newDrawInteraction = polygonDraw;
    else if (drawType === "Point") newDrawInteraction = pointDraw;
    else if (drawType === "Circle") newDrawInteraction = circleDraw;

    if (newDrawInteraction) {
      newDrawInteraction.setActive(true);
      currentDrawInteractionRef.current = newDrawInteraction;
    }

    setCurrentDrawType(drawType);
  }, [stopModify]);

  const startModify = useCallback(() => {
    if (isModifying) {
      stopModify();
      return;
    }

    if (currentDrawInteractionRef.current) {
      currentDrawInteractionRef.current.setActive(false);
    }
    setCurrentDrawType(null);
    setIsDrawing(false);

    if (selectRef.current) selectRef.current.setActive(true);
    if (modifyRef.current) modifyRef.current.setActive(true);
    setIsModifying(true);
  }, [isModifying, stopModify]);


  // --- Core Initialization Effect ---
  // Equivalent to addInteractions() + onUnmounted cleanup
  useEffect(() => {
    if (!olMap || !vectorLayer) return;

    const source = vectorLayer.getSource();
    if (!source) return;

    // 1. Draw Interactions
    const lineDraw = new Draw({ type: "LineString", source, freehand: optionsRef.current.freehand });
    const polygonDraw = new Draw({ type: "Polygon", source, freehand: optionsRef.current.freehand });
    const pointDraw = new Draw({ type: "Point", source });
    const circleDraw = new Draw({ type: "Circle", source });

    [lineDraw, polygonDraw, pointDraw, circleDraw].forEach(i => {
      i.setActive(false);
      olMap.addInteraction(i);
    });

    drawInteractionsRef.current = { lineDraw, polygonDraw, pointDraw, circleDraw };

    const handleDrawEnd = (e: DrawEvent) => {
      if (!optionsRef.current.addMultiple) {
        cancel();
      }
      if (optionsRef.current.onAdd) {
        optionsRef.current.onAdd(e.feature, vectorLayer);
      }
    };

    lineDraw.on("drawend", handleDrawEnd);
    polygonDraw.on("drawend", handleDrawEnd);
    pointDraw.on("drawend", handleDrawEnd);
    circleDraw.on("drawend", handleDrawEnd);

    // 2. Select & Modify
    const select = optionsRef.current.select ?? new Select({
      layers: [vectorLayer as Layer<any, any>],
      hitTolerance: 20,
      condition: clickCondition,
    });
    selectRef.current = select;

    if (!optionsRef.current.select) {
      olMap.addInteraction(select);
      select.setActive(false);
    }

    const modify = new Modify({ features: select.getFeatures(), pixelTolerance: 20 });
    modifyRef.current = modify;
    olMap.addInteraction(modify);
    modify.setActive(false);

    modify.on("modifyend", (event) => {
      if (optionsRef.current.onModify) optionsRef.current.onModify(event.features.getArray());
    });

    // 3. Translate
    const translate = new Translate({
      condition: function (event) {
        if (optionsRef.current.translate) return true;
        return primaryAction(event) && platformModifierKeyOnly(event);
      },
      features: select.getFeatures(),
    });
    translateRef.current = translate;
    olMap.addInteraction(translate);
    translate.setActive(true);

    translate.on("translateend", (event) => {
      if (optionsRef.current.onModify) optionsRef.current.onModify(event.features.getArray());
    });

    // Cleanup on unmount or when olMap/vectorLayer changes
    return () => {
      olMap.removeInteraction(lineDraw);
      olMap.removeInteraction(polygonDraw);
      olMap.removeInteraction(pointDraw);
      olMap.removeInteraction(circleDraw);

      if (!optionsRef.current.select) olMap.removeInteraction(select);
      olMap.removeInteraction(modify);
      olMap.removeInteraction(translate);
    };
  }, [olMap, vectorLayer, cancel]); // Intentionally omitting options to prevent constant re-initialization

  // --- Snap Interaction Effect ---
  // Equivalent to watch(snapRef)
  useEffect(() => {
    if (!olMap) return;

    if (options.snap !== false) { // Default true
      const snap = new Snap({ features: featureCollectionRef.current });
      snapRef.current = snap;
      olMap.addInteraction(snap);
    }

    return () => {
      if (snapRef.current) {
        olMap.removeInteraction(snapRef.current);
        snapRef.current = null;
      }
    };
  }, [olMap, options.snap]);

  // --- Update Snap Features Effect ---
  // Equivalent to watch([isDrawing, isModifying])
  useEffect(() => {
    if (!olMap) return;

    const enabled = isDrawing || isModifying;
    const snapEnabled = options.snap !== false;

    if (enabled && snapEnabled) {
      const features = getSnappableFeatures(olMap);
      featureCollectionRef.current.clear();
      featureCollectionRef.current.extend(features);
    } else {
      featureCollectionRef.current.clear();
    }
  }, [olMap, isDrawing, isModifying, options.snap]);

  return {
    startDrawing,
    currentDrawType,
    startModify,
    isModifying,
    cancel,
    isDrawing
  };
}