"use client";

import React, { useRef, useState, useMemo, useEffect, useCallback } from "react";
import { utcDay, utcHour } from "d3-time";
import { utcFormat } from "d3-time-format";
import { interpolateOranges } from "d3-scale-chromatic";
import { scaleSequential } from "d3-scale";
import { getMsPerPixel } from "@/lib/geo/scenario-timeline-math";
import { MS_PER_DAY, MS_PER_HOUR } from "@/lib/time/utils";
import { useScenarioStore } from "@/store/use-scenario-store";
import { cn } from "@/lib/utils";

const HOURS_PER_DAY = 24;
const MAJOR_WIDTH_DEFAULT = 120;
const MAJOR_WIDTH_MIN = 5;
const ZOOM_STEP = 40;

export function ScenarioTimeline() {
  const elRef = useRef<HTMLDivElement>(null);
  const {
    currentTime,
    setCurrentTime,
    eventMap,
    events,
    computeTimeHistogram,
    goToScenarioEvent,
  } = useScenarioStore();

  const [width, setWidth] = useState(0);
  const [majorWidth, setMajorWidth] = useState(MAJOR_WIDTH_DEFAULT);
  const [isDragging, setIsDragging] = useState(false);
  const [draggedDiff, setDraggedDiff] = useState(0);
  const [hoveredX, setHoveredX] = useState(0);
  const [showHoverMarker, setShowHoverMarker] = useState(false);
  const [animate, setAnimate] = useState(false);

  // Resize Observer
  useEffect(() => {
    if (!elRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) setWidth(entry.contentRect.width);
    });
    observer.observe(elRef.current);
    return () => observer.disconnect();
  }, []);

  const minorStep = useMemo(() => {
    if (majorWidth < 100) return 12;
    if (majorWidth < 180) return 6;
    if (majorWidth < 300) return 4;
    if (majorWidth < 500) return 2;
    return 1;
  }, [majorWidth]);

  const countColor = useMemo(
    () => scaleSequential(interpolateOranges).domain([1, 10]),
    [],
  );

  const histogramData = useMemo(() => computeTimeHistogram(), [computeTimeHistogram]);

  const pixelsPerMs = majorWidth / MS_PER_DAY;
  const msPerPixel = MS_PER_DAY / majorWidth;

  const timeToX = useCallback(
    (t: number) => (t - currentTime) * pixelsPerMs + width / 2,
    [currentTime, pixelsPerMs, width],
  );
  const xToTime = useCallback(
    (x: number) => currentTime + (x - width / 2) * msPerPixel,
    [currentTime, msPerPixel, width],
  );

  // Format current time for display
  const currentTimeLabel = useMemo(() => {
    try {
      const d = new Date(currentTime);
      return d.toLocaleString(undefined, {
        month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
      });
    } catch {
      return "";
    }
  }, [currentTime]);

  // Ticks
  const getMajorTicks = useCallback((centerTime: Date) => {
    const dayPadding = Math.ceil((width * 2) / majorWidth);
    const start = utcDay.offset(utcDay.floor(centerTime), -dayPadding);
    const end = utcDay.offset(utcDay.floor(centerTime), dayPadding);
    const fmt = majorWidth < 100 ? utcFormat("%d %b") : utcFormat("%a %d %b");
    return utcDay.range(start, end).map((d) => ({
      label: fmt(d), timestamp: +d, width: majorWidth,
    }));
  }, [width, majorWidth]);

  const getMinorTicks = useCallback((centerTime: Date) => {
    const dayPadding = Math.ceil((width * 2) / majorWidth);
    const start = utcDay.offset(utcDay.floor(centerTime), -dayPadding);
    const end = utcDay.offset(utcDay.floor(centerTime), dayPadding);
    const hourWidth = majorWidth / (HOURS_PER_DAY / minorStep);
    const fmt = utcFormat("%H");
    return utcHour.range(start, end, minorStep).map((d) => ({
      label: majorWidth < 50 ? "" : fmt(d), timestamp: +d, width: hourWidth,
    }));
  }, [width, majorWidth, minorStep]);

  const ticksData = useMemo(() => {
    const tt = new Date(currentTime);
    return { majorTicks: getMajorTicks(tt), minorTicks: getMinorTicks(tt) };
  }, [currentTime, getMajorTicks, getMinorTicks]);

  const timelineWidth = ticksData.majorTicks.reduce((t, tick) => t + tick.width, 0);

  const xOffset = useMemo(() => {
    const tt = new Date(currentTime);
    const msSinceDay = tt.getUTCHours() * MS_PER_HOUR + tt.getUTCMinutes() * 60000 + tt.getUTCSeconds() * 1000;
    return msSinceDay * pixelsPerMs * -1 + width / 2;
  }, [currentTime, pixelsPerMs, width]);

  const totalXOffset = xOffset + draggedDiff;

  // Event markers
  const eventMarkers = useMemo(() => {
    return events.map((id) => {
      const event = eventMap[id];
      if (!event) return null;
      const x = timeToX(event.startTime);
      if (x < -20 || x > width + 20) return null;
      return { id, x, title: event.title };
    }).filter(Boolean) as { id: string; x: number; title: string }[];
  }, [events, eventMap, timeToX, width]);

  // Histogram bins
  const histogramBins = useMemo(() => {
    const binWidth = Math.max(majorWidth / 24, 3);
    return histogramData.histogram.map((bin) => {
      const x = timeToX(bin.t);
      if (x < -binWidth || x > width + binWidth) return null;
      return {
        t: bin.t, count: bin.count, x, width: binWidth,
        color: countColor(bin.count),
        height: Math.max(3, (bin.count / histogramData.max) * 28),
      };
    }).filter(Boolean) as { t: number; count: number; x: number; width: number; color: string; height: number }[];
  }, [histogramData, timeToX, width, majorWidth, countColor]);

  // Hovered time label
  const hoveredTimeLabel = useMemo(() => {
    if (!showHoverMarker || isDragging) return "";
    const t = xToTime(hoveredX);
    try {
      return new Date(t).toLocaleString(undefined, {
        month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
      });
    } catch { return ""; }
  }, [showHoverMarker, isDragging, hoveredX, xToTime]);

  // Pointer events
  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    setAnimate(false);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const rect = elRef.current?.getBoundingClientRect();
    if (rect) setHoveredX(e.clientX - rect.left);
    if (!isDragging) return;
    setDraggedDiff((d) => d + e.movementX);
    setCurrentTime(currentTime - e.movementX * getMsPerPixel(majorWidth));
  };
  const onPointerUp = () => { setIsDragging(false); setDraggedDiff(0); setAnimate(true); };
  const onWheel = (e: React.WheelEvent) => {
    e.deltaY > 0
      ? setMajorWidth((w) => Math.max(w - ZOOM_STEP, MAJOR_WIDTH_MIN))
      : setMajorWidth((w) => w + ZOOM_STEP);
  };
  const onClick = (e: React.MouseEvent) => {
    if (isDragging) return;
    const rect = elRef.current?.getBoundingClientRect();
    if (rect) setCurrentTime(xToTime(e.clientX - rect.left));
  };

  return (
    <div
      ref={elRef}
      className="relative w-full h-full flex flex-col overflow-hidden select-none bg-card"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onWheel={onWheel}
      onClick={onClick}
      onMouseEnter={() => setShowHoverMarker(true)}
      onMouseLeave={() => setShowHoverMarker(false)}
    >
      {/* ---- Current time label (top center) ---- */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
        <div className="bg-red-800 text-white text-[10px] font-mono px-2 py-0.5 rounded-b-md shadow-md">
          {currentTimeLabel}
        </div>
      </div>

      {/* ---- Center line ---- */}
      <div className="absolute top-0 bottom-0 w-px bg-red-700 z-20 pointer-events-none" style={{ left: width / 2 }} />

      {/* ---- Event markers row ---- */}
      <div className="h-4 relative mt-5 shrink-0">
        {eventMarkers.map((m) => (
          <button
            key={m.id}
            className="absolute top-0 h-3.5 w-3.5 -ml-[7px] rounded-full bg-amber-500 border border-amber-700 hover:bg-amber-400 hover:scale-125 cursor-pointer z-20 transition-all shadow-sm"
            style={{ left: m.x }}
            title={m.title}
            onClick={(e) => { e.stopPropagation(); goToScenarioEvent(m.id); }}
          />
        ))}
      </div>

      {/* ---- Histogram ---- */}
      <div className="h-7 relative shrink-0">
        {histogramBins.map((bin) => (
          <div
            key={bin.t}
            className="absolute bottom-0 rounded-t-sm pointer-events-none"
            style={{
              left: bin.x - bin.width / 2,
              width: bin.width,
              height: bin.height,
              backgroundColor: bin.color,
              opacity: 0.85,
            }}
          />
        ))}
      </div>

      {/* ---- Tick marks (scrollable area) ---- */}
      <div
        className={cn("touch-none flex flex-col flex-1 min-h-0", animate ? "transition-transform duration-100" : "")}
        style={{ transform: `translateX(${totalXOffset}px)` }}
      >
        {/* Major ticks (days) */}
        <div className="flex shrink-0 border-t border-border/50">
          {ticksData.majorTicks.map((tick) => (
            <div
              key={tick.timestamp}
              className="border-r border-muted-foreground/40 h-6 flex items-center px-1.5 text-[10px] font-semibold text-muted-foreground shrink-0 bg-muted/20"
              style={{ width: tick.width }}
            >
              {tick.label}
            </div>
          ))}
        </div>
        {/* Minor ticks (hours) */}
        <div className="flex flex-1">
          {ticksData.minorTicks.map((tick) => (
            <div
              key={tick.timestamp}
              className="border-r border-muted-foreground/20 flex items-start pt-0.5 px-0.5 text-[9px] text-muted-foreground/60 shrink-0"
              style={{ width: tick.width }}
            >
              {tick.label}
            </div>
          ))}
        </div>
      </div>

      {/* ---- Hover marker + label ---- */}
      {showHoverMarker && !isDragging && (
        <>
          <div
            className="absolute top-0 bottom-0 w-px bg-red-400/40 pointer-events-none z-20"
            style={{ left: hoveredX }}
          />
          {hoveredTimeLabel && (
            <div
              className="absolute bottom-1 z-30 pointer-events-none"
              style={{ left: hoveredX + 4 }}
            >
              <span className="bg-muted/90 text-[9px] font-mono text-muted-foreground px-1 py-0.5 rounded shadow-sm">
                {hoveredTimeLabel}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
