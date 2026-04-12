"use client";

import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useScenarioStore } from "@/store/use-scenario-store";
import {
  ChevronDown,
  ChevronRight,
  MapPin,
  Palette,
  Plus,
  Settings,
  Shield,
  Star,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import React, { useCallback, useState } from "react";

/** Collapsible section used throughout the settings panel */
function SettingsSection({
  title,
  icon: Icon,
  defaultOpen = false,
  children,
  count,
}: {
  title: string;
  icon: React.ElementType;
  defaultOpen?: boolean;
  children: React.ReactNode;
  count?: number;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex items-center gap-2 w-full px-3 py-2 text-xs font-semibold hover:bg-muted/40 transition-colors border-b">
        {open ? (
          <ChevronDown className="h-3 w-3 shrink-0" />
        ) : (
          <ChevronRight className="h-3 w-3 shrink-0" />
        )}
        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="flex-1 text-left">{title}</span>
        {count !== undefined && (
          <span className="text-[9px] tabular-nums bg-muted rounded px-1 text-muted-foreground">
            {count}
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="px-3 py-2 space-y-2 border-b">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** Editable list of { id, name } items */
function EditableList({
  items,
  onAdd,
  onRemove,
  onRename,
  placeholder = "New item",
}: {
  items: { id: string; name: string }[];
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
  onRename: (id: string, name: string) => void;
  placeholder?: string;
}) {
  const [newName, setNewName] = useState("");

  return (
    <div className="space-y-1">
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-1 group">
          <Input
            className="h-6 text-[11px] flex-1"
            value={item.name}
            onChange={(e) => onRename(item.id, e.target.value)}
          />
          <button
            className="h-5 w-5 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10"
            onClick={() => onRemove(item.id)}
          >
            <Trash2 className="h-3 w-3 text-destructive" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-1 pt-1">
        <Input
          className="h-6 text-[11px] flex-1"
          placeholder={placeholder}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && newName.trim()) {
              onAdd(newName.trim());
              setNewName("");
            }
          }}
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          disabled={!newName.trim()}
          onClick={() => {
            if (newName.trim()) {
              onAdd(newName.trim());
              setNewName("");
            }
          }}
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

/**
 * Scenario settings panel — shown in the left sidebar "Settings" tab.
 * Accordion sections for equipment categories, personnel categories,
 * unit statuses, and map settings.
 */
export function ScenarioSettingsPanel() {
  const { info, update } = useScenarioStore();
  const scenario = info as any;

  // Category data from scenario
  const equipment: { id: string; name: string }[] = Array.isArray(scenario?.equipment) ? scenario.equipment : [];
  const personnel: { id: string; name: string }[] = Array.isArray(scenario?.personnel) ? scenario.personnel : [];
  const supplyCategories: { id: string; name: string }[] = Array.isArray(scenario?.supplyCategories) ? scenario.supplyCategories : [];
  const unitStatuses: { id: string; name: string }[] = Array.isArray(scenario?.settings?.statuses) ? scenario.settings.statuses : [];
  const customSymbols: any[] = Array.isArray(scenario?.settings?.customSymbols) ? scenario.settings.customSymbols : [];

  const addEquipment = useCallback(
    (name: string) => {
      update((s) => {
        const sc = s.info as any;
        if (!sc.equipment) sc.equipment = [];
        sc.equipment.push({ id: crypto.randomUUID?.() || String(Date.now()), name });
      });
    },
    [update],
  );

  const removeEquipment = useCallback(
    (id: string) => {
      update((s) => {
        const sc = s.info as any;
        if (sc.equipment) sc.equipment = sc.equipment.filter((e: any) => e.id !== id);
      });
    },
    [update],
  );

  const renameEquipment = useCallback(
    (id: string, name: string) => {
      update((s) => {
        const sc = s.info as any;
        const item = sc.equipment?.find((e: any) => e.id === id);
        if (item) item.name = name;
      });
    },
    [update],
  );

  const addPersonnel = useCallback(
    (name: string) => {
      update((s) => {
        const sc = s.info as any;
        if (!sc.personnel) sc.personnel = [];
        sc.personnel.push({ id: crypto.randomUUID?.() || String(Date.now()), name });
      });
    },
    [update],
  );

  const removePersonnel = useCallback(
    (id: string) => {
      update((s) => {
        const sc = s.info as any;
        if (sc.personnel) sc.personnel = sc.personnel.filter((e: any) => e.id !== id);
      });
    },
    [update],
  );

  const renamePersonnel = useCallback(
    (id: string, name: string) => {
      update((s) => {
        const sc = s.info as any;
        const item = sc.personnel?.find((e: any) => e.id === id);
        if (item) item.name = name;
      });
    },
    [update],
  );

  // Scenario metadata
  const startTime = scenario?.startTime;
  const timeZone = scenario?.timeZone;
  const symbologyStandard = scenario?.symbologyStandard || "app6d";

  return (
    <div className="flex flex-col h-full text-xs select-none">
      <div className="flex items-center gap-2 px-3 py-2 border-b bg-muted/20 shrink-0">
        <Settings className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-semibold text-muted-foreground uppercase tracking-widest text-[10px]">
          Scenario Settings
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* Scenario metadata */}
        <SettingsSection title="General" icon={Shield} defaultOpen>
          <div className="space-y-2">
            <div className="space-y-1">
              <Label className="text-[10px] text-muted-foreground">Symbology Standard</Label>
              <select
                className="w-full h-6 text-[11px] bg-background border rounded px-1"
                value={symbologyStandard}
                onChange={(e) =>
                  update((s) => {
                    (s.info as any).symbologyStandard = e.target.value;
                  })
                }
              >
                <option value="app6d">APP-6D</option>
                <option value="milstd2525d">MIL-STD 2525D</option>
              </select>
            </div>
            {startTime && (
              <div className="text-[10px] text-muted-foreground">
                Start: {new Date(startTime).toLocaleString()}
              </div>
            )}
            {timeZone && (
              <div className="text-[10px] text-muted-foreground">
                Timezone: {timeZone}
              </div>
            )}
          </div>
        </SettingsSection>

        <SettingsSection title="Equipment categories" icon={Wrench} count={equipment.length}>
          <EditableList
            items={equipment}
            onAdd={addEquipment}
            onRemove={removeEquipment}
            onRename={renameEquipment}
            placeholder="New equipment type"
          />
        </SettingsSection>

        <SettingsSection title="Personnel categories" icon={Users} count={personnel.length}>
          <EditableList
            items={personnel}
            onAdd={addPersonnel}
            onRemove={removePersonnel}
            onRename={renamePersonnel}
            placeholder="New personnel type"
          />
        </SettingsSection>

        <SettingsSection title="Supply categories" icon={Wrench} count={supplyCategories.length}>
          <EditableList
            items={supplyCategories}
            onAdd={(name) => {
              update((s) => {
                const sc = s.info as any;
                if (!sc.supplyCategories) sc.supplyCategories = [];
                sc.supplyCategories.push({ id: crypto.randomUUID?.() || String(Date.now()), name });
              });
            }}
            onRemove={(id) => {
              update((s) => {
                const sc = s.info as any;
                if (sc.supplyCategories) sc.supplyCategories = sc.supplyCategories.filter((e: any) => e.id !== id);
              });
            }}
            onRename={(id, name) => {
              update((s) => {
                const sc = s.info as any;
                const item = sc.supplyCategories?.find((e: any) => e.id === id);
                if (item) item.name = name;
              });
            }}
            placeholder="New supply category"
          />
        </SettingsSection>

        <SettingsSection title="Unit statuses" icon={Shield} count={unitStatuses.length}>
          <EditableList
            items={unitStatuses}
            onAdd={(name) => {
              update((s) => {
                const sc = s.info as any;
                if (!sc.settings) sc.settings = {};
                if (!sc.settings.statuses) sc.settings.statuses = [];
                sc.settings.statuses.push({ id: crypto.randomUUID?.() || String(Date.now()), name });
              });
            }}
            onRemove={(id) => {
              update((s) => {
                const sc = s.info as any;
                if (sc.settings?.statuses) sc.settings.statuses = sc.settings.statuses.filter((e: any) => e.id !== id);
              });
            }}
            onRename={(id, name) => {
              update((s) => {
                const sc = s.info as any;
                const item = sc.settings?.statuses?.find((e: any) => e.id === id);
                if (item) item.name = name;
              });
            }}
            placeholder="New status (e.g. Attacking, Defending)"
          />
        </SettingsSection>

        <SettingsSection title="Custom symbols" icon={Star} count={customSymbols.length}>
          {customSymbols.length === 0 ? (
            <div className="text-[10px] text-muted-foreground leading-relaxed">
              No custom symbols in this scenario. Use the Custom button on the bottom toolbar to add symbols from your library.
            </div>
          ) : (
            <div className="space-y-1">
              {customSymbols.map((sym: any) => (
                <div key={sym.id} className="flex items-center gap-2 group">
                  {sym.src && (
                    <Image src={sym.src} alt={sym.name} width={24} height={24} className="w-6 h-6 object-contain shrink-0" unoptimized />
                  )}
                  <span className="text-[11px] flex-1 truncate">{sym.name}</span>
                  <button
                    className="h-5 w-5 flex items-center justify-center rounded opacity-0 group-hover:opacity-100 hover:bg-destructive/10"
                    onClick={() => {
                      update((s) => {
                        const sc = s.info as any;
                        if (sc.settings?.customSymbols) {
                          sc.settings.customSymbols = sc.settings.customSymbols.filter((c: any) => c.id !== sym.id);
                        }
                      });
                    }}
                  >
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SettingsSection>

        <SettingsSection title="Bounding box" icon={MapPin}>
          <BoundingBoxEditor />
        </SettingsSection>

        <SettingsSection title="Symbol colors" icon={Palette}>
          <div className="text-[10px] text-muted-foreground leading-relaxed">
            Custom symbol fill colors per side identity will be available in a future update.
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Bounding box editor
// ---------------------------------------------------------------------------
function BoundingBoxEditor() {
  const { info, update } = useScenarioStore();
  const settings = (info as any)?.settings ?? {};
  const bbox = settings.boundingBox ?? [0, 0, 0, 0];

  const updateBbox = (index: number, value: string) => {
    const num = parseFloat(value);
    if (isNaN(num)) return;
    update((s) => {
      const sc = s.info as any;
      if (!sc.settings) sc.settings = {};
      const current = sc.settings.boundingBox ?? [0, 0, 0, 0];
      current[index] = num;
      sc.settings.boundingBox = current;
    });
  };

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-0.5">
          <Label className="text-[9px] text-muted-foreground">Min Lon</Label>
          <Input className="h-6 text-[10px] font-mono" value={bbox[0]} onChange={(e) => updateBbox(0, e.target.value)} />
        </div>
        <div className="space-y-0.5">
          <Label className="text-[9px] text-muted-foreground">Min Lat</Label>
          <Input className="h-6 text-[10px] font-mono" value={bbox[1]} onChange={(e) => updateBbox(1, e.target.value)} />
        </div>
        <div className="space-y-0.5">
          <Label className="text-[9px] text-muted-foreground">Max Lon</Label>
          <Input className="h-6 text-[10px] font-mono" value={bbox[2]} onChange={(e) => updateBbox(2, e.target.value)} />
        </div>
        <div className="space-y-0.5">
          <Label className="text-[9px] text-muted-foreground">Max Lat</Label>
          <Input className="h-6 text-[10px] font-mono" value={bbox[3]} onChange={(e) => updateBbox(3, e.target.value)} />
        </div>
      </div>
      <div className="text-[9px] text-muted-foreground">
        Define the geographic bounds of this scenario (EPSG:4326).
      </div>
    </div>
  );
}
