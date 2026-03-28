import { useState, useEffect, useRef, useCallback } from "react";
import OLMap from "ol/Map";
import { unByKey } from "ol/Observable";
import MapBrowserEvent from "ol/MapBrowserEvent";
import { toLonLat } from "ol/proj";
import type { EventsKey } from "ol/events";
import type { Position } from "geojson";
import { useMapSelectStore } from "./use-map-select-store";

interface UseGetMapLocationOptions {
  cancelOnClickOutside?: boolean;
  stopPropagationOnClickOutside?: boolean;
  
  // In React, we pass callbacks IN rather than returning event hooks
  onStart?: () => void;
  onGetLocation?: (position: Position) => void;
  onCancel?: () => void;
}

export function useGetMapLocation(
  olMap: OLMap | null, 
  options: UseGetMapLocationOptions = {}
) {
  // Store options in a ref to prevent stale closures inside event listeners
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  const [isActive, setIsActive] = useState(false);
  
  // Store zustand actions directly
  const setHoverEnabled = useMapSelectStore((state) => state.setHoverEnabled);
  const hoverEnabled = useMapSelectStore((state) => state.hoverEnabled);

  // Mutable refs for tracking state outside the render cycle
  const prevHoverValueRef = useRef<boolean>(true);
  const clickEventKeyRef = useRef<EventsKey | null>(null);
  const prevCursorRef = useRef<string>("");

  const cleanUp = useCallback(() => {
    if (!olMap) return;

    const el = olMap.getTargetElement();
    if (el) {
      el.style.cursor = prevCursorRef.current;
    }
    
    setIsActive(false);
    
    if (clickEventKeyRef.current) {
      unByKey(clickEventKeyRef.current);
      clickEventKeyRef.current = null;
    }
    
    setHoverEnabled(prevHoverValueRef.current);
  }, [olMap, setHoverEnabled]);

  const cancel = useCallback(() => {
    cleanUp();
    if (optionsRef.current.onCancel) optionsRef.current.onCancel();
  }, [cleanUp]);

  // Handle outside clicks and Escape key while active
  useEffect(() => {
    if (!isActive || !olMap) return;

    const el = olMap.getTargetElement();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cancel();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (optionsRef.current.cancelOnClickOutside !== false) {
        if (!el.contains(e.target as Node)) {
          if (optionsRef.current.stopPropagationOnClickOutside !== false) {
            e.stopPropagation();
          }
          cancel();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    // Use capture phase (true) to catch the click before it bubbles elsewhere
    document.addEventListener("click", handleClickOutside, true);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("click", handleClickOutside, true);
    };
  }, [isActive, olMap, cancel]);

  const start = useCallback(() => {
    if (!olMap) return;

    setIsActive(true);
    if (optionsRef.current.onStart) optionsRef.current.onStart();

    // Save previous states
    prevHoverValueRef.current = useMapSelectStore.getState().hoverEnabled; // get fresh state directly
    setHoverEnabled(false);
    
    const el = olMap.getTargetElement();
    prevCursorRef.current = el.style.cursor;
    el.style.cursor = "crosshair";

    // Register OpenLayers click event
    clickEventKeyRef.current = olMap.once("click", (event) => {
      event.stopPropagation();
      cleanUp();
      
      const coords = toLonLat(event.coordinate, olMap.getView().getProjection());
      if (optionsRef.current.onGetLocation) {
        optionsRef.current.onGetLocation(coords as Position);
      }
    });
    
  }, [olMap, cleanUp, setHoverEnabled]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isActive) cleanUp();
    };
  }, [isActive, cleanUp]);

  return {
    isActive,
    start,
    cancel,
  };
}