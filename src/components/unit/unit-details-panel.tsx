"use client";

import MilSymbol from "@/components/geo/ui/milsymbol";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UnitBreadcrumbs } from "@/components/unit/unit-breadcrumbs";
import { useScenarioStore } from "@/store/use-scenario-store";
import type { EntityId } from "@/types/base";
import type { NUnit } from "@/types/internal-models";
import { mapReinforcedStatus2Field } from "@/types/scenario-models";
import {
  Clock,
  Eye,
  MapPin,
  Pencil,
  RotateCw,
  Shield,
  X
} from "lucide-react";
import React, { useState } from "react";

function formatLocation(loc?: number[] | null): string {
  if (!loc || loc.length < 2) return "No location";
  return `${loc[1].toFixed(5)}, ${loc[0].toFixed(5)}`;
}

function formatTime(t: number): string {
  return new Date(t).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

interface Props {
  unitId: EntityId;
  onClose: () => void;
  onChangeSymbol?: (unitId: EntityId) => void;
}

/**
 * Unit details panel — shown when a unit is selected.
 * Tabs: Details, States, Equipment.
 */
export function UnitDetailsPanel({ unitId, onClose, onChangeSymbol }: Props) {
  const { unitMap, sideMap, sideGroupMap, updateUnit } =
    useScenarioStore();
  const unit = unitMap[unitId];

  if (!unit) {
    return (
      <div className="p-4 text-sm text-muted-foreground">Unit not found.</div>
    );
  }

  const side = sideMap[unit._sid];
  const group = unit._gid ? sideGroupMap[unit._gid] : null;
  const parentUnit = unitMap[unit._pid];
  const stateCount = unit.state?.length ?? 0;
  const equipmentCount = unit.equipment?.length ?? 0;
  const personnelCount = unit.personnel?.length ?? 0;

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Breadcrumbs */}
      <UnitBreadcrumbs
        unitId={unitId}
        onNavigate={(id) => {
          useScenarioStore.getState().setSelectedUnits([id]);
        }}
      />
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-muted/30">
        <div className="shrink-0">
          <MilSymbol sidc={unit._state?.sidc || unit.sidc} size={28} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{unit.name}</div>
          <div className="text-[10px] text-muted-foreground truncate">
            {side?.name}
            {group ? ` / ${group.name}` : ""}
            {parentUnit && parentUnit.id !== unit._pid
              ? ""
              : parentUnit
                ? ` / ${parentUnit.name}`
                : ""}
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onClose}>
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="details" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="w-full rounded-none border-b" variant="line">
          <TabsTrigger value="details" className="text-xs">Details</TabsTrigger>
          <TabsTrigger value="symbol" className="text-xs">Symbol</TabsTrigger>
          <TabsTrigger value="states" className="text-xs">States ({stateCount})</TabsTrigger>
          <TabsTrigger value="toe" className="text-xs">TO&amp;E</TabsTrigger>
          <TabsTrigger value="display" className="text-xs">Display</TabsTrigger>
          <TabsTrigger value="props" className="text-xs">Props</TabsTrigger>
        </TabsList>

        {/* ---- Details Tab ---- */}
        <TabsContent value="details" className="overflow-y-auto p-3 space-y-3">
          <EditableField
            label="Name"
            value={unit.name}
            onSave={(v) => updateUnit(unitId, { name: v })}
          />
          <EditableField
            label="Short Name"
            value={unit.shortName || ""}
            onSave={(v) => updateUnit(unitId, { shortName: v || undefined })}
          />
          <EditableField
            label="Description"
            value={unit.description || ""}
            onSave={(v) => updateUnit(unitId, { description: v || undefined })}
            multiline
          />

          <Separator />

          {/* Symbol */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Symbol
            </Label>
            <div className="flex items-center gap-2">
              <MilSymbol sidc={unit._state?.sidc || unit.sidc} size={40} />
              <div className="flex-1">
                <div className="text-xs font-mono text-muted-foreground">
                  {unit.sidc}
                </div>
                {unit.reinforcedStatus && unit.reinforcedStatus !== "None" && (
                  <div className="text-xs text-muted-foreground">
                    {mapReinforcedStatus2Field(unit.reinforcedStatus)}
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => onChangeSymbol?.(unitId)}
              >
                <Pencil className="h-3 w-3 mr-1" />
                Change
              </Button>
            </div>
          </div>

          <Separator />

          {/* Current State */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Current State
            </Label>
            <div className="text-xs space-y-1 text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3 w-3" />
                {formatLocation(unit._state?.location)}
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3 w-3" />
                {unit._state?.type === "interpolated"
                  ? "Interpolated"
                  : "At state"}
              </div>
              {unit.status && (
                <div className="flex items-center gap-1.5">
                  <Shield className="h-3 w-3" />
                  {unit.status}
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Hierarchy info */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Hierarchy
            </Label>
            <div className="text-xs text-muted-foreground">
              <div>Side: {side?.name || "Unknown"}</div>
              {group && <div>Group: {group.name}</div>}
              {parentUnit && <div>Parent: {parentUnit.name}</div>}
              <div>Sub-units: {unit.subUnits.length}</div>
            </div>
          </div>
        </TabsContent>

        {/* ---- States Tab ---- */}
        <TabsContent value="states" className="overflow-y-auto">
          {stateCount === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground">
              No state entries. Add unit positions on the timeline.
            </div>
          ) : (
            <div className="divide-y">
              {unit.state!.map((s, i) => (
                <div
                  key={s.id}
                  className="px-3 py-2 hover:bg-muted/40 cursor-pointer text-xs"
                  onClick={() => useScenarioStore.getState().setCurrentTime(s.t)}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{formatTime(s.t)}</span>
                    <div className="flex gap-1">
                      {s.location && (
                        <MapPin className="h-3 w-3 text-blue-500" />
                      )}
                      {s.hierarchy && (
                        <Shield className="h-3 w-3 text-amber-500" />
                      )}
                    </div>
                  </div>
                  {s.location && (
                    <div className="text-muted-foreground mt-0.5">
                      {formatLocation(s.location)}
                    </div>
                  )}
                  {s.title && (
                    <div className="text-muted-foreground mt-0.5 truncate">
                      {s.title}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ---- TO&E Tab ---- */}
        <TabsContent value="toe" className="overflow-y-auto p-3 space-y-3">
          {/* Equipment */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Equipment ({equipmentCount})
            </Label>
            {equipmentCount === 0 ? (
              <div className="text-xs text-muted-foreground">No equipment</div>
            ) : (
              <div className="space-y-1">
                {unit.equipment!.map((e) => (
                  <div
                    key={e.id}
                    className="flex justify-between text-xs bg-muted/30 px-2 py-1 rounded"
                  >
                    <span>{e.id}</span>
                    <span className="font-mono">
                      {e.onHand ?? e.count}/{e.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          {/* Personnel */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Personnel ({personnelCount})
            </Label>
            {personnelCount === 0 ? (
              <div className="text-xs text-muted-foreground">No personnel</div>
            ) : (
              <div className="space-y-1">
                {unit.personnel!.map((p) => (
                  <div
                    key={p.id}
                    className="flex justify-between text-xs bg-muted/30 px-2 py-1 rounded"
                  >
                    <span>{p.id}</span>
                    <span className="font-mono">
                      {p.onHand ?? p.count}/{p.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ---- Symbol Tab ---- */}
        <TabsContent value="symbol" className="overflow-y-auto p-3 space-y-3">
          {/* Live preview */}
          <div className="flex items-center justify-center p-4 bg-muted/30 rounded-lg border">
            <MilSymbol sidc={unit._state?.sidc || unit.sidc} size={80} />
          </div>

          {/* SIDC */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">SIDC</Label>
            <div className="text-xs font-mono bg-muted/30 rounded px-2 py-1 border break-all">
              {unit.sidc}
            </div>
          </div>

          {/* Fill Color */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Fill Color Override</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={unit.symbolOptions?.fillColor || "#3b82f6"}
                onChange={(e) =>
                  updateUnit(unitId, {
                    symbolOptions: { ...unit.symbolOptions, fillColor: e.target.value },
                  } as any)
                }
                className="h-7 w-7 rounded border cursor-pointer"
              />
              <Input
                className="h-7 text-[10px] font-mono flex-1"
                value={unit.symbolOptions?.fillColor || ""}
                placeholder="Default (from SID)"
                onChange={(e) =>
                  updateUnit(unitId, {
                    symbolOptions: { ...unit.symbolOptions, fillColor: e.target.value || undefined },
                  } as any)
                }
              />
              {unit.symbolOptions?.fillColor && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() =>
                    updateUnit(unitId, {
                      symbolOptions: { ...unit.symbolOptions, fillColor: undefined },
                    } as any)
                  }
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>

          {/* Reinforced Status */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Reinforced Status</Label>
            <select
              className="w-full h-7 text-xs bg-background border rounded px-2"
              value={unit.reinforcedStatus || "None"}
              onChange={(e) =>
                updateUnit(unitId, { reinforcedStatus: e.target.value === "None" ? undefined : e.target.value } as any)
              }
            >
              <option value="None">None</option>
              <option value="Reinforced">Reinforced (+)</option>
              <option value="Reduced">Reduced (-)</option>
              <option value="ReinforcedReduced">Reinforced and Reduced (±)</option>
            </select>
          </div>

          {/* Symbol Rotation */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Symbol Rotation (degrees)
            </Label>
            <div className="flex items-center gap-2">
              <RotateCw className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <Input
                type="number"
                className="h-7 text-xs flex-1"
                value={unit._state?.symbolRotation ?? 0}
                readOnly
              />
            </div>
            <p className="text-[9px] text-muted-foreground">
              Set via state entries (rotation is per time-step).
            </p>
          </div>

          <Separator />
          <Button
            variant="outline"
            size="sm"
            className="w-full h-7 text-xs"
            onClick={() => onChangeSymbol?.(unitId)}
          >
            <Pencil className="h-3 w-3 mr-1" /> Change Symbol (SIDC)
          </Button>
        </TabsContent>

        {/* ---- Map Display Tab ---- */}
        <TabsContent value="display" className="overflow-y-auto p-3 space-y-3">
          {/* Icon size override */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Map Icon Size Override
            </Label>
            <div className="flex items-center gap-2">
              <Eye className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <Input
                type="number"
                className="h-7 text-xs flex-1"
                placeholder="Default (30)"
                min={10}
                max={120}
                value={unit.style?.mapSymbolSize ?? ""}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : undefined;
                  updateUnit(unitId, { style: { ...unit.style, mapSymbolSize: val } } as any);
                }}
              />
            </div>
            <p className="text-[9px] text-muted-foreground">
              Leave empty to use the default map icon size.
            </p>
          </div>

          <Separator />

          {/* Status */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Unit Status</Label>
            <Input
              className="h-7 text-xs"
              placeholder="e.g. Attacking, Defending, Moving"
              value={unit.status || ""}
              onChange={(e) => updateUnit(unitId, { status: e.target.value || undefined } as any)}
            />
          </div>

          {/* External URL */}
          <div className="space-y-1">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">External URL</Label>
            <Input
              className="h-7 text-xs"
              placeholder="https://..."
              value={unit.externalUrl || ""}
              onChange={(e) => updateUnit(unitId, { externalUrl: e.target.value || undefined } as any)}
            />
          </div>

          {/* Locked */}
          <div className="flex items-center justify-between">
            <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">Locked</Label>
            <input
              type="checkbox"
              checked={!!unit.locked}
              onChange={(e) => updateUnit(unitId, { locked: e.target.checked } as any)}
              className="h-4 w-4"
            />
          </div>
        </TabsContent>

        {/* ---- Properties Tab ---- */}
        <TabsContent value="props" className="overflow-y-auto p-3 space-y-3">
          <UnitPropertiesEditor unitId={unitId} unit={unit} updateUnit={updateUnit} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Unit properties editor — key-value pairs + speed fields
// ---------------------------------------------------------------------------
function UnitPropertiesEditor({
  unitId,
  unit,
  updateUnit,
}: {
  unitId: EntityId;
  unit: NUnit;
  updateUnit: (id: EntityId, data: Partial<NUnit>) => void;
}) {
  const [newKey, setNewKey] = React.useState("");
  const [newValue, setNewValue] = React.useState("");

  const properties = unit.properties ?? {};
  const textAmplifiers = unit.textAmplifiers ?? {};

  return (
    <>
      {/* Speed properties */}
      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Average Speed
        </Label>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            className="h-7 text-xs flex-1"
            placeholder="—"
            value={properties.averageSpeed?.value ?? ""}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : undefined;
              updateUnit(unitId, {
                properties: {
                  ...properties,
                  averageSpeed: val !== undefined
                    ? { value: val, uom: properties.averageSpeed?.uom ?? "km/h" }
                    : undefined,
                },
              } as any);
            }}
          />
          <select
            className="h-7 text-[10px] bg-background border rounded px-1"
            value={properties.averageSpeed?.uom ?? "km/h"}
            onChange={(e) =>
              updateUnit(unitId, {
                properties: {
                  ...properties,
                  averageSpeed: { ...properties.averageSpeed, uom: e.target.value, value: properties.averageSpeed?.value ?? 0 },
                },
              } as any)
            }
          >
            <option value="km/h">km/h</option>
            <option value="mph">mph</option>
            <option value="knots">knots</option>
            <option value="m/s">m/s</option>
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Max Speed
        </Label>
        <div className="flex items-center gap-1">
          <Input
            type="number"
            className="h-7 text-xs flex-1"
            placeholder="—"
            value={properties.maxSpeed?.value ?? ""}
            onChange={(e) => {
              const val = e.target.value ? Number(e.target.value) : undefined;
              updateUnit(unitId, {
                properties: {
                  ...properties,
                  maxSpeed: val !== undefined
                    ? { value: val, uom: properties.maxSpeed?.uom ?? "km/h" }
                    : undefined,
                },
              } as any);
            }}
          />
          <select
            className="h-7 text-[10px] bg-background border rounded px-1"
            value={properties.maxSpeed?.uom ?? "km/h"}
            onChange={(e) =>
              updateUnit(unitId, {
                properties: {
                  ...properties,
                  maxSpeed: { ...properties.maxSpeed, uom: e.target.value, value: properties.maxSpeed?.value ?? 0 },
                },
              } as any)
            }
          >
            <option value="km/h">km/h</option>
            <option value="mph">mph</option>
            <option value="knots">knots</option>
            <option value="m/s">m/s</option>
          </select>
        </div>
      </div>

      <Separator />

      {/* Text Amplifiers */}
      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Text Amplifiers
        </Label>
        <div className="space-y-1">
          {(["uniqueDesignation", "higherFormation", "type", "speed", "country"] as const).map(
            (key) => (
              <div key={key} className="flex items-center gap-1">
                <span className="text-[9px] text-muted-foreground w-20 shrink-0 truncate capitalize">
                  {key.replace(/([A-Z])/g, " $1").trim()}
                </span>
                <Input
                  className="h-6 text-[10px] flex-1"
                  value={(textAmplifiers as any)[key] ?? ""}
                  placeholder="—"
                  onChange={(e) =>
                    updateUnit(unitId, {
                      textAmplifiers: { ...textAmplifiers, [key]: e.target.value || undefined },
                    } as any)
                  }
                />
              </div>
            ),
          )}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Inline editable field
// ---------------------------------------------------------------------------
function EditableField({
  label,
  value,
  onSave,
  multiline = false,
}: {
  label: string;
  value: string;
  onSave: (v: string) => void;
  multiline?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const commit = () => {
    if (draft !== value) onSave(draft);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="space-y-1">
        <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
          {label}
        </Label>
        {multiline ? (
          <textarea
            className="w-full text-xs border rounded p-1.5 bg-background resize-none"
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                commit();
              }
              if (e.key === "Escape") setEditing(false);
            }}
            autoFocus
          />
        ) : (
          <Input
            className="h-7 text-xs"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setEditing(false);
            }}
            autoFocus
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="space-y-0.5 cursor-pointer group"
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
    >
      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label}
      </Label>
      <div className="text-xs min-h-[1.5em] group-hover:bg-muted/40 rounded px-1 py-0.5 -mx-1 transition-colors">
        {value || <span className="text-muted-foreground italic">Empty</span>}
      </div>
    </div>
  );
}
