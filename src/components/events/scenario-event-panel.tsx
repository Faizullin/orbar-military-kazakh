"use client";

import React, { useState } from "react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CalendarPlus,
  Trash2,
  MapPin,
  ChevronRight,
} from "lucide-react";
import type { NScenarioEvent } from "@/types/internal-models";
import { nanoid } from "nanoid";

function formatEventTime(t: number): string {
  try {
    return new Date(t).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return new Date(t).toISOString();
  }
}

interface ScenarioEventPanelProps {
  onEventSelect?: (eventId: string) => void;
}

/**
 * Events panel: lists scenario events, supports add/delete/navigate.
 */
export function ScenarioEventPanel({ onEventSelect }: ScenarioEventPanelProps = {}) {
  const {
    events,
    eventMap,
    currentTime,
    activeEventId,
    addScenarioEvent,
    deleteScenarioEvent,
    goToScenarioEvent,
    setActiveEvent,
  } = useScenarioStore();

  const [newTitle, setNewTitle] = useState("");

  const handleAddEvent = () => {
    if (!newTitle.trim()) return;
    const id = addScenarioEvent({
      id: nanoid(),
      title: newTitle.trim(),
      startTime: currentTime,
      _type: "scenario",
    } as NScenarioEvent);
    setNewTitle("");
    setActiveEvent(id);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddEvent();
    }
  };

  // Group events by day
  const groupedEvents = events.reduce<Record<string, typeof events>>(
    (acc, id) => {
      const event = eventMap[id];
      if (!event) return acc;
      const dayKey = new Date(event.startTime).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      if (!acc[dayKey]) acc[dayKey] = [];
      acc[dayKey].push(id);
      return acc;
    },
    {},
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b flex items-center justify-between bg-muted/30">
        <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">
          Events
        </span>
        <span className="text-[10px] text-muted-foreground">
          {events.length} events
        </span>
      </div>

      {/* Add event input */}
      <div className="p-2 border-b flex gap-1">
        <Input
          placeholder="New event title..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          className="h-7 text-xs"
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={handleAddEvent}
          disabled={!newTitle.trim()}
        >
          <CalendarPlus className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Event list */}
      <div className="flex-1 overflow-y-auto">
        {events.length === 0 && (
          <div className="p-4 text-center text-xs text-muted-foreground">
            No events yet. Add one above or right-click the timeline.
          </div>
        )}

        {Object.entries(groupedEvents).map(([dayKey, eventIds]) => (
          <div key={dayKey}>
            <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground bg-muted/20 border-b">
              {dayKey}
            </div>
            {eventIds.map((id) => {
              const event = eventMap[id];
              if (!event) return null;
              const isActive = activeEventId === id;

              return (
                <div
                  key={id}
                  className={`group flex items-center gap-2 px-3 py-1.5 border-b cursor-pointer hover:bg-muted/40 transition-colors ${
                    isActive ? "bg-primary/10 border-l-2 border-l-primary" : ""
                  }`}
                  onClick={() => { goToScenarioEvent(id); onEventSelect?.(id); }}
                >
                  <MapPin className="h-3 w-3 text-amber-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">
                      {event.title}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {formatEventTime(event.startTime)}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteScenarioEvent(id);
                    }}
                  >
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                  <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
