"use client";

import { CalendarPlus, Copy, Plus } from "lucide-react";
import { useEffect, useRef } from "react";

interface MapContextMenuProps {
  x: number;
  y: number;
  lonLat: [number, number];
  onClose: () => void;
  onAddUnitHere: (lonLat: [number, number]) => void;
  onAddEventHere: (lonLat: [number, number]) => void;
  onCopyCoordinates: (lonLat: [number, number]) => void;
}

/**
 * Positioned context menu shown on right-click on the map.
 */
export function MapContextMenu({
  x,
  y,
  lonLat,
  onClose,
  onAddUnitHere,
  onAddEventHere,
  onCopyCoordinates,
}: MapContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on click outside or Escape
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const coordStr = `${lonLat[1].toFixed(5)}, ${lonLat[0].toFixed(5)}`;

  return (
    <div
      ref={menuRef}
      className="fixed z-50 min-w-[180px] rounded-lg border bg-popover p-1 shadow-lg animate-in fade-in-0 zoom-in-95"
      style={{ left: x, top: y }}
    >
      {/* Coordinates display */}
      <div className="px-2 py-1.5 text-[10px] font-mono text-muted-foreground border-b mb-1">
        {coordStr}
      </div>

      <button
        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-accent hover:text-accent-foreground transition-colors"
        onClick={() => { onAddUnitHere(lonLat); onClose(); }}
      >
        <Plus className="h-3.5 w-3.5" />
        Add unit here
      </button>
      <button
        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-accent hover:text-accent-foreground transition-colors"
        onClick={() => { onAddEventHere(lonLat); onClose(); }}
      >
        <CalendarPlus className="h-3.5 w-3.5" />
        Add event at this time
      </button>
      <div className="h-px bg-border my-1" />
      <button
        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-xs hover:bg-accent hover:text-accent-foreground transition-colors"
        onClick={() => {
          navigator.clipboard.writeText(coordStr);
          onClose();
        }}
      >
        <Copy className="h-3.5 w-3.5" />
        Copy coordinates
      </button>
    </div>
  );
}
