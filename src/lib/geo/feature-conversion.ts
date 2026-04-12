/**
 * Convert an OpenLayers Feature drawn on the map into a NScenarioFeature
 * that can be stored in the scenario store's featureMap.
 */
import { nanoid } from "nanoid";
import Feature from "ol/Feature";
import Circle from "ol/geom/Circle";
import LineString from "ol/geom/LineString";
import GeoJSON from "ol/format/GeoJSON";
import { getLength } from "ol/sphere";
import { toLonLat } from "ol/proj";
import { add as addCoordinate } from "ol/coordinate";
import { point as turfPoint } from "@turf/helpers";
import type { NScenarioFeature } from "@/types/internal-models";
import type { ScenarioFeatureMeta, ScenarioFeatureType } from "@/types/scenario-geo-models";

function isCircle(feature: Feature): boolean {
  return feature.getGeometry()?.getType() === "Circle";
}

export function convertOlFeatureToScenarioFeature(olFeature: Feature): NScenarioFeature {
  const featureId = String(olFeature.getId() || nanoid());

  if (isCircle(olFeature)) {
    const circle = olFeature.getGeometry() as Circle;
    const center = circle.getCenter();
    const r = addCoordinate([...center], [0, circle.getRadius()]);
    const meta: ScenarioFeatureMeta = {
      type: "Circle",
      radius: getLength(new LineString([center, r])),
    };

    return {
      type: "Feature",
      id: featureId,
      geometry: turfPoint(toLonLat(circle.getCenter())).geometry,
      properties: {},
      meta,
      style: {},
      _pid: "",
    };
  }

  const gj = new GeoJSON({ featureProjection: "EPSG:3857" }).writeFeatureObject(olFeature);

  return {
    type: gj.type,
    id: featureId,
    geometry: gj.geometry!,
    properties: gj.properties ?? {},
    style: {},
    meta: { type: gj.geometry!.type as ScenarioFeatureType },
    _pid: "",
  };
}
