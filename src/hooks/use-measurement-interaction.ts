import {
  measurementInteractionWrapper,
  MeasurementTypes,
  MeasurementUnit
} from "@/lib/geo/measurement-logic";
import { getSnappableFeatures } from "@/lib/geo/openlayers-helpers";
import Collection from "ol/Collection";
import Feature from "ol/Feature";
import OLMap from "ol/Map";
import Geometry from "ol/geom/Geometry";
import Snap from "ol/interaction/Snap";
import { useCallback, useEffect, useRef } from "react";

export interface MeasurementInteractionOptions {
  map: OLMap | null;
  measurementType: MeasurementTypes;
  showSegments?: boolean;
  clearPrevious?: boolean;
  enable?: boolean;
  measurementUnit?: MeasurementUnit;
  snap?: boolean;
  showCircle?: boolean;
}

export function useMeasurementInteraction({
  map,
  measurementType,
  showSegments = true,
  clearPrevious = true,
  enable = true,
  measurementUnit = "metric",
  snap = true,
  showCircle = true,
}: MeasurementInteractionOptions) {

  // Store the instance of our OL wrapper so we can call methods on it
  const wrapperRef = useRef<ReturnType<typeof measurementInteractionWrapper> | null>(null);

  // Store snap interactions
  const snapRef = useRef<Snap | null>(null);
  const featureCollectionRef = useRef(new Collection<Feature<Geometry>>());

  // --- 1. Map Initialization Effect ---
  useEffect(() => {
    if (!map) return;

    wrapperRef.current = measurementInteractionWrapper(map, measurementType, {
      clearPrevious,
      showSegments,
      measurementUnit,
      showCircle,
    });

    return () => {
      if (wrapperRef.current) {
        wrapperRef.current.cleanup();
        wrapperRef.current = null;
      }
    };
    // ONLY run on map initialization to prevent tearing down the vector layer constantly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // --- 2. State Synchronization Effects ---
  useEffect(() => {
    wrapperRef.current?.changeMeasurementType(measurementType);
  }, [measurementType]);

  useEffect(() => {
    wrapperRef.current?.setShowSegments(showSegments);
  }, [showSegments]);

  useEffect(() => {
    wrapperRef.current?.setClearPrevious(clearPrevious);
  }, [clearPrevious]);

  useEffect(() => {
    wrapperRef.current?.setUnit(measurementUnit);
  }, [measurementUnit]);

  useEffect(() => {
    wrapperRef.current?.setShowCircle(showCircle);
  }, [showCircle]);

  useEffect(() => {
    wrapperRef.current?.setActive(enable);

    // Manage snapping features based on enable state
    if (map && enable) {
      const features = getSnappableFeatures(map);
      featureCollectionRef.current.clear();
      featureCollectionRef.current.extend(features);
    } else {
      featureCollectionRef.current.clear();
    }
  }, [enable, map]);

  // --- 3. Snap Interaction Management ---
  useEffect(() => {
    if (!map) return;

    if (snap) {
      const snapInteraction = new Snap({
        features: featureCollectionRef.current,
      });
      snapRef.current = snapInteraction;
      map.addInteraction(snapInteraction);
    }

    return () => {
      if (snapRef.current) {
        map.removeInteraction(snapRef.current);
        snapRef.current = null;
      }
    };
  }, [map, snap]);

  // Expose the clear function back to your React Component
  const clear = useCallback(() => {
    wrapperRef.current?.clear();
  }, []);

  return { clear };
}