"use client";

import React, { useState, useMemo, useCallback } from "react";
import OLMap from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import { useGetMapLocation } from "@/store/use-get-map-location";
import { formatPosition } from "@/lib/geo/utils";
import MapContainer from "@/components/geo/map-container";
import MapEditToolbar from "@/components/geo/map-edit-toolbar";
import { MeasurementToolbar } from "@/components/geo/measurement-toolbar";
import BaseButton from "@/components/geo/ui/base-button";


export default function GetTestMapPageView() {
  const [mapRef, setMapRef] = useState<OLMap | null>(null);
  const [loc, setLoc] = useState("");

  // Equivalent to defining `vectorLayer` outside/top-level
  const vectorLayer = useMemo(() => {
    return new VectorLayer({
      source: new VectorSource(),
      properties: {
        title: "Test layer",
      },
    });
  }, []);

  // Equivalent to `nn.value = useGetMapLocation(olMap)`
  // Hook is called unconditionally, but stays idle until mapRef populates
  const { start, isActive } = useGetMapLocation(mapRef, {
    onGetLocation: (location) => {
      setLoc(formatPosition(location));
    },
  });

  const onMapReady = useCallback((olMap: OLMap) => {
    setMapRef(olMap);
    olMap.addLayer(vectorLayer);
  }, [vectorLayer]);

  function onModify(features: Feature[]) {
    console.log("Modified feature(s)", features);
  }

  function onAdd(feature: Feature, layer: VectorLayer<any>) {
    console.log("Added feature", feature.getProperties(), layer.getProperties());
  }

  return (
    <div className="relative h-dvh w-full">
      <MapContainer onReady={onMapReady} className="h-full w-full" />

      {/* Equivalent to v-if="mapRef" */}
      {mapRef && (
        <MapEditToolbar
          olMap={mapRef}
          className="absolute top-[150px] left-3"
          layer={vectorLayer}
          onModify={onModify}
          onAdd={onAdd}
        />
      )}

      {/* Equivalent to v-if="mapRef" */}
      {mapRef && (
        <MeasurementToolbar
          olMap={mapRef}
          className="absolute bottom-4 left-3"
        />
      )}

      {/* Equivalent to v-if="nn". In Vue, 'nn' was created after the map was ready. 
          In React, we just check if mapRef is ready to ensure the hook is active. */}
      {mapRef && (
        <>
          <BaseButton
            className={`fixed top-20 left-2 ${isActive ? 'bg-red-100' : ''}`}
            onClick={() => start && start()}
          >
            Get location
          </BaseButton>

          <p className="bg-opacity-70 bg-background fixed bottom-5 left-20 rounded border p-1 px-2">
            {loc}
          </p>
        </>
      )}
    </div>
  );
}