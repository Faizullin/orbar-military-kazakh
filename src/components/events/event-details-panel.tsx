"use client";

import React, { useState } from "react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { X, CalendarDays, Clock, MapPin, Trash2, Navigation } from "lucide-react";
import type { EntityId } from "@/types/base";

function formatEventTime(t: number): string {
  return new Date(t).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

interface Props {
  eventId: EntityId;
  onClose: () => void;
}

/**
 * Event details panel — shown in the right sidebar when an event is selected.
 */
export function EventDetailsPanel({ eventId, onClose }: Props) {
  const { eventMap, updateScenarioEvent, deleteScenarioEvent, goToScenarioEvent } =
    useScenarioStore();

  const event = eventMap[eventId];

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description || "");

  if (!event) {
    return (
      <div className="p-4 text-sm text-muted-foreground">Event not found.</div>
    );
  }

  const saveTitle = () => {
    if (title.trim() && title !== event.title) {
      updateScenarioEvent(eventId, { title: title.trim() });
    }
  };

  const saveDescription = () => {
    if (description !== (event.description || "")) {
      updateScenarioEvent(eventId, { description });
    }
  };

  const handleDelete = () => {
    deleteScenarioEvent(eventId);
    onClose();
  };

  const handleGoTo = () => {
    goToScenarioEvent(eventId);
  };

  // Check if event has a location
  const where = event.where;
  const hasLocation =
    where?.type === "geometry" && (where as any).geometry?.coordinates;

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-muted/30">
        <CalendarDays className="h-4 w-4 text-amber-500 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{event.title}</div>
          <div className="text-[10px] text-muted-foreground">
            {formatEventTime(event.startTime)}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={handleGoTo}
          title="Go to event time"
        >
          <Navigation className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-destructive hover:text-destructive"
          onClick={handleDelete}
          title="Delete event"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Title */}
        <div className="space-y-1">
          <Label className="text-[10px]">Title</Label>
          <Input
            className="h-7 text-xs"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveTitle();
            }}
          />
        </div>

        {/* Time */}
        <div className="space-y-1">
          <Label className="text-[10px]">Time</Label>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/50 rounded px-2 py-1.5 border">
            <Clock className="h-3 w-3" />
            {formatEventTime(event.startTime)}
          </div>
        </div>

        {/* Description */}
        <div className="space-y-1">
          <Label className="text-[10px]">Description</Label>
          <textarea
            className="w-full text-xs border rounded p-2 bg-background resize-none"
            rows={5}
            placeholder="Event description..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={saveDescription}
          />
        </div>

        <Separator />

        {/* Location */}
        {hasLocation && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3 w-3" />
            <span>Has location</span>
          </div>
        )}

        {/* Subtitle */}
        {event.subTitle && (
          <div className="text-[10px] text-muted-foreground">
            Subtitle: {event.subTitle}
          </div>
        )}

        {/* Metadata */}
        <div className="text-[10px] text-muted-foreground space-y-0.5">
          <div>
            ID: <span className="font-mono">{String(eventId).slice(0, 12)}</span>
          </div>
          <div>
            Type: <span className="font-medium">{event._type || "scenario"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
