import OLMap from "ol/Map";
import CircleStyle from "ol/style/Circle";
import Fill from "ol/style/Fill";
import RegularShape from "ol/style/RegularShape";
import Stroke from "ol/style/Stroke";
import Style from "ol/style/Style";
import Text from "ol/style/Text";
import Draw, { DrawEvent } from "ol/interaction/Draw";
import Modify from "ol/interaction/Modify";
import LineString from "ol/geom/LineString";
import Point from "ol/geom/Point";
import Polygon, { circular } from "ol/geom/Polygon";
import SimpleGeometry from "ol/geom/SimpleGeometry";
import VectorSource from "ol/source/Vector";
import VectorLayer from "ol/layer/Vector";
import { getArea, getLength } from "ol/sphere";
import Feature from "ol/Feature";
import { primaryAction } from "ol/events/condition";
import type { EventsKey } from "ol/events";
import { unByKey } from "ol/Observable";

// Make sure you bring over your format utilities!
import { formatArea, formatLength } from "@/lib/geo/utils";

export type MeasurementTypes = "LineString" | "Polygon";
export type MeasurementUnit = "metric" | "imperial" | "nautical";

// --- STYLES ---
export const style = new Style({ fill: new Fill({ color: "rgba(255, 255, 255, 0.2)" }), stroke: new Stroke({ color: "rgb(0, 0, 0)", lineDash: [10, 10], width: 2 }), image: new CircleStyle({ radius: 5, stroke: new Stroke({ color: "rgba(0, 0, 0, 0.7)" }), fill: new Fill({ color: "rgba(255, 255, 255, 0.2)" }) }) });
export const circleStyle = new Style({ stroke: new Stroke({ color: "rgb(0, 0, 0)", lineDash: [10, 10], width: 2 }) });
export const lineBackgroundStyle = new Style({ stroke: new Stroke({ color: "rgba(255, 255, 255, 0.7)", width: 5 }) });
export const labelStyle = new Style({ text: new Text({ font: '14px "Inter Variable", sans-serif', fill: new Fill({ color: "rgba(255, 255, 255, 1)" }), backgroundFill: new Fill({ color: "rgba(0, 0, 0, 0.7)" }), padding: [3, 3, 3, 3], textBaseline: "bottom", offsetY: -15 }), image: new RegularShape({ radius: 8, points: 3, angle: Math.PI, displacement: [0, 10], fill: new Fill({ color: "rgba(0, 0, 0, 0.7)" }) }) });
export const tipStyle = new Style({ text: new Text({ font: "12px Inter Variable, sans-serif", fill: new Fill({ color: "rgba(255, 255, 255, 1)" }), backgroundFill: new Fill({ color: "rgba(0, 0, 0, 0.4)" }), padding: [2, 2, 2, 2], textAlign: "left", offsetX: 15 }) });
export const modifyStyle = new Style({ image: new CircleStyle({ radius: 5, stroke: new Stroke({ color: "rgba(0, 0, 0, 0.7)" }), fill: new Fill({ color: "rgba(0, 0, 0, 0.4)" }) }), text: new Text({ text: "Drag to modify", font: '12px "Inter Variable", sans-serif', fill: new Fill({ color: "rgba(255, 255, 255, 1)" }), backgroundFill: new Fill({ color: "rgba(0, 0, 0, 0.7)" }), padding: [2, 2, 2, 2], textAlign: "left", offsetX: 15 }) });
export const segmentStyle = new Style({ text: new Text({ font: '12px "Inter Variable", sans-serif', fill: new Fill({ color: "rgba(255, 255, 255, 1)" }), backgroundFill: new Fill({ color: "rgba(0, 0, 0, 0.4)" }), padding: [2, 2, 2, 2], textBaseline: "bottom", offsetY: -12 }), image: new RegularShape({ radius: 6, points: 3, angle: Math.PI, displacement: [0, 8], fill: new Fill({ color: "rgba(0, 0, 0, 0.4)" }) }) });


// --- CORE LOGIC WRAPPER ---
export function measurementInteractionWrapper(
  olMap: OLMap,
  initialDrawType: MeasurementTypes,
  options: { clearPrevious: boolean; showSegments: boolean; measurementUnit: MeasurementUnit; showCircle: boolean; }
) {
  let drawType = initialDrawType;
  let { showSegments, clearPrevious, measurementUnit, showCircle } = options;
  let tipPoint: Point;
  let drawInteraction: Draw;
  const eventKeys: EventsKey[] = [];
  const segmentStyles = [segmentStyle];
  let measurementCircleFeature: Feature<Polygon> | null = null;
  let circleEventKey: EventsKey | null = null;
  
  const source = new VectorSource();
  const vector = new VectorLayer({
    source: source,
    style: function (feature) {
      return styleFunction(feature as Feature<SimpleGeometry>, showSegments);
    },
  });
  const modifyInteraction = new Modify({ source, style: modifyStyle, pixelTolerance: 20 });

  function styleFunction(feature: Feature<SimpleGeometry>, segments: boolean, currentDrawType?: "Polygon" | "LineString", tip?: string) {
    const styles = [lineBackgroundStyle, style];
    const geometry = feature.getGeometry();
    if (!geometry) return styles;
    const type = geometry.getType();
    let point: Point | undefined;
    let label = "";
    let line: LineString | undefined;
    
    if (!currentDrawType || currentDrawType === type) {
      if (type === "Polygon") {
        point = (geometry as Polygon).getInteriorPoint();
        label = formatArea(getArea(geometry), measurementUnit);
        line = new LineString((geometry as Polygon).getCoordinates()![0]);
      } else if (type === "LineString") {
        point = new Point((geometry as LineString).getLastCoordinate());
        label = formatLength(getLength(geometry), measurementUnit);
        line = geometry as LineString;
      }
    }
    
    if (segments && line && line.getCoordinates().length > 2) {
      let count = 0;
      line.forEachSegment(function (a, b) {
        const segment = new LineString([a, b]);
        const segmentLabel = formatLength(getLength(segment), measurementUnit);
        if (segmentStyles.length - 1 < count) {
          segmentStyles.push(segmentStyle.clone());
        }
        const segmentPoint = new Point(segment.getCoordinateAt(0.5));
        segmentStyles[count].setGeometry(segmentPoint);
        segmentStyles[count].getText()?.setText(segmentLabel);
        styles.push(segmentStyles[count]);
        count++;
      });
    }

    if (label && point) {
      labelStyle.setGeometry(point);
      labelStyle.getText()?.setText(label);
      styles.push(labelStyle);
    }
    
    if (tip && type === "Point" && !modifyInteraction.getOverlay().getSource()?.getFeatures().length) {
      tipPoint = geometry as Point;
      tipStyle.getText()?.setText(tip);
      styles.push(tipStyle);
    }
    return styles;
  }

  function removeMeasurementCircle() {
    if (measurementCircleFeature) {
      source.removeFeature(measurementCircleFeature);
      measurementCircleFeature.dispose();
      measurementCircleFeature = null;
    }
    if (circleEventKey) {
      unByKey(circleEventKey);
      circleEventKey = null;
    }
  }

  function addDrawInteraction(type: MeasurementTypes) {
    const activeTip = "";
    const idleTip = "Click to start measuring";
    let tip = idleTip;
    
    drawInteraction = new Draw({
      source: source,
      type: type,
      condition: primaryAction,
      style: function (feature) {
        return styleFunction(feature as Feature<SimpleGeometry>, showSegments, type, tip);
      },
    });
    
    const key = drawInteraction.on("drawstart", function (event: DrawEvent) {
      if (clearPrevious) source.clear();
      removeMeasurementCircle();
      
      if (showCircle && type === "LineString") {
        measurementCircleFeature = new Feature({ geometry: circular([0, 0], 100000) });
        measurementCircleFeature.setStyle([lineBackgroundStyle, circleStyle]);
        source.addFeature(measurementCircleFeature);
        
        circleEventKey = event.feature.on("change", function () {
          const lineStringGeometry = event.feature.getGeometry() as LineString;
          const lastSegment = new LineString(lineStringGeometry.getCoordinates().slice(-2));
          const radius = getLength(lastSegment, { projection: "EPSG:4326" });
          lastSegment.transform("EPSG:3857", "EPSG:4326");
          if (radius === 0) return;
          const circle = circular(
            lastSegment.getFirstCoordinate(),
            getLength(lastSegment, { projection: "EPSG:4326" }),
            128
          );
          circle.transform("EPSG:4326", "EPSG:3857");
          if (measurementCircleFeature) measurementCircleFeature.setGeometry(circle);
        });
      }
      modifyInteraction.setActive(false);
      tip = activeTip;
    });
    eventKeys.push(key);
    
    const key2 = drawInteraction.on("drawend", function () {
      removeMeasurementCircle();
      modifyStyle.setGeometry(tipPoint);
      modifyInteraction.setActive(true);
      olMap.once("pointermove", function () {
        // @ts-expect-error - calling setGeometry without args to clear
        modifyStyle.setGeometry();
      });
      tip = idleTip;
    });
    eventKeys.push(key2);
    
    modifyInteraction.setActive(true);
    olMap.addInteraction(drawInteraction);
  }

  // Init
  olMap.addLayer(vector);
  addDrawInteraction(drawType);
  olMap.addInteraction(modifyInteraction);

  // Return public methods for the React Hook to call
  return {
    changeMeasurementType: (type: MeasurementTypes) => {
      drawType = type;
      olMap.removeInteraction(drawInteraction);
      addDrawInteraction(type);
    },
    setShowSegments: (v: boolean) => {
      showSegments = v;
      vector.changed();
      drawInteraction.getOverlay().changed();
    },
    setShowCircle: (v: boolean) => {
      showCircle = v;
      if (!showCircle) removeMeasurementCircle();
      olMap.removeInteraction(drawInteraction);
      addDrawInteraction(drawType);
    },
    setClearPrevious: (v: boolean) => { clearPrevious = v; },
    setActive: (enabled: boolean) => {
      modifyInteraction.setActive(enabled);
      drawInteraction.setActive(enabled);
    },
    setUnit: (newUnit: MeasurementUnit) => {
      measurementUnit = newUnit;
      vector.changed();
      drawInteraction.getOverlay().changed();
    },
    clear: () => { vector.getSource()?.clear(); },
    cleanup: () => {
      unByKey(eventKeys);
      eventKeys.length = 0;
      removeMeasurementCircle();
      vector.getSource()?.clear();
      olMap.removeLayer(vector);
      olMap.removeInteraction(modifyInteraction);
      olMap.removeInteraction(drawInteraction);
    }
  };
}