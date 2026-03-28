"use client";

import React, { useState, useCallback } from "react";
import OLMap from "ol/Map";
import { fromLonLat } from "ol/proj";
import { chapter, StoryStateChange } from "@/lib/test-story";
import MapContainer from "@/components/geo/map-container";
import { MeasurementToolbar } from "@/components/geo/measurement-toolbar";
import StoryModeContent from "./story-mode-content";
import { Menu, X } from "lucide-react";

export default function StoryModeView() {
  const [mapRef, setMapRef] = useState<OLMap | null>(null);
  const [sidebarIsOpen, setSidebarIsOpen] = useState(false);

  const onMapReady = useCallback((olMap: OLMap) => {
    setMapRef(olMap);

    // Initial view set up
    const view = olMap.getView();
    const { center, ...rest } = chapter.view;
    
    view.animate({
      ...rest,
      center: fromLonLat(center as [number, number]),
      duration: 0, // start instantly
    });
  }, []);

  const handleUpdateState = useCallback((state: StoryStateChange) => {
    if (!mapRef) return;
    
    if (state.view) {
      const view = mapRef.getView();
      const { center, zoom, duration, ...rest } = state.view;

      if (center) {
        // Animate (fly to) new location
        view.animate({
          zoom,
          center: fromLonLat(center as [number, number]),
          duration: duration ?? 2000,
          ...rest,
        });
      }
    }
  }, [mapRef]);

  return (
    <div className="pt-4 md:flex md:h-screen md:flex-col">
      <p className="absolute inset-x-0 top-0 h-4 border-b bg-amber-200 text-center text-xs text-amber-700 z-50">
        Story Mode Test
      </p>
      
      <header className="bg-muted relative w-full p-4 md:shrink-0 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Invasion of South Georgia</h1>
        <button
          type="button"
          onClick={() => setSidebarIsOpen(!sidebarIsOpen)}
          className="bg-background hover:bg-muted text-muted-foreground fixed top-2 right-4 z-[60] inline-flex items-center justify-center rounded-md p-2 focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
        >
          <span className="sr-only">Open main menu</span>
          {sidebarIsOpen ? (
            <X className="block h-6 w-6" aria-hidden="true" />
          ) : (
            <Menu className="block h-6 w-6" aria-hidden="true" />
          )}
        </button>
      </header>

      <div className="flex flex-col md:flex-row md:min-h-0 md:flex-auto h-[calc(100vh-60px)] relative">
        <section className="bg-background relative sticky top-0 z-10 h-[45vh] w-full shadow-md md:static md:h-full md:shadow-none">
          <MapContainer onReady={onMapReady} className="h-full w-full" />
          
          {mapRef && (
            <MeasurementToolbar
              olMap={mapRef}
              className="absolute bottom-2 left-2"
            />
          )}
        </section>
        
        <section className="bg-muted/10 w-full overflow-auto border-t md:border-t-0 md:border-l md:max-w-sm lg:max-w-lg z-0 relative">
          <StoryModeContent onUpdateState={handleUpdateState} />
        </section>
      </div>

      {sidebarIsOpen && (
        <div className="fixed inset-y-0 right-0 z-[55] w-64 bg-background shadow-xl border-l p-4 pt-16 transition-transform">
          <h2 className="text-lg font-medium mb-4">Settings</h2>
          <p className="text-sm text-muted-foreground">Settings configuration would go here.</p>
        </div>
      )}
    </div>
  );
}
