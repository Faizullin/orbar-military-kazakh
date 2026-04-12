"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useScenarioStore } from "@/store/use-scenario-store";
import { Check, Clock, Globe, Info, MapPin, Pencil, Shield, Users } from "lucide-react";
import { useState } from "react";

/**
 * Panel to view/edit scenario-level info: name, description, start time, timezone.
 */
export function ScenarioInfoPanel() {
  const { info, unitMap, sideMap, sides, events, update } = useScenarioStore();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(info?.name || "");
  const [description, setDescription] = useState(info?.description || "");

  const unitCount = Object.keys(unitMap).length;
  const sideCount = sides.length;
  const eventCount = events.length;

  const startEdit = () => {
    setName(info?.name || "");
    setDescription(info?.description || "");
    setEditing(true);
  };

  const save = () => {
    update((s) => {
      if (s.info) {
        (s.info as any).name = name;
        (s.info as any).description = description;
      }
    });
    setEditing(false);
  };

  const startTime = (info as any)?.startTime;
  const timeZone = (info as any)?.timeZone;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Info className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold">Scenario Info</h3>
        {!editing && (
          <Button variant="ghost" size="icon" className="h-6 w-6 ml-auto" onClick={startEdit}>
            <Pencil className="h-3 w-3" />
          </Button>
        )}
      </div>

      {editing ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs">Name</Label>
            <Input
              className="h-8 text-xs"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Description</Label>
            <textarea
              className="w-full text-xs border rounded p-2 bg-background resize-none"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="h-7 text-xs gap-1" onClick={save}>
              <Check className="h-3 w-3" /> Save
            </Button>
            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div>
            <div className="text-sm font-semibold">{info?.name || "Untitled Scenario"}</div>
            <div className="text-xs text-muted-foreground mt-1">
              {info?.description || "No description."}
            </div>
          </div>
        </div>
      )}

      <Separator />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center">
          <div className="text-lg font-bold">{sideCount}</div>
          <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
            <Shield className="h-3 w-3" /> Sides
          </div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold">{unitCount}</div>
          <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
            <Users className="h-3 w-3" /> Units
          </div>
        </div>
        <div className="text-center">
          <div className="text-lg font-bold">{eventCount}</div>
          <div className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
            <MapPin className="h-3 w-3" /> Events
          </div>
        </div>
      </div>

      <Separator />

      {/* Time info */}
      <div className="space-y-2 text-xs text-muted-foreground">
        {startTime && (
          <div className="flex items-center gap-2">
            <Clock className="h-3 w-3" />
            <span>Start: {new Date(startTime).toLocaleString()}</span>
          </div>
        )}
        {timeZone && (
          <div className="flex items-center gap-2">
            <Globe className="h-3 w-3" />
            <span>Timezone: {timeZone}</span>
          </div>
        )}
      </div>

      {/* Tip */}
      <div className="text-[10px] text-muted-foreground bg-muted/30 rounded p-2 leading-relaxed">
        <strong>Tip:</strong> Select a unit in the ORBAT tree or click one on the map to see its details. Click the map to place the selected unit.
      </div>
    </div>
  );
}
