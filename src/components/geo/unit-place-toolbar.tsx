"use client";

import { useState, useCallback, useMemo } from "react";
import OLMap from "ol/Map";
import MilSymbol from "@/components/geo/ui/milsymbol";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Plus, ChevronDown } from "lucide-react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { createUnitActions } from "@/lib/scenario/unit-actions";
import { createUnitStateActions } from "@/lib/scenario/unit-state-actions";
import { useGetMapLocation } from "@/store/use-get-map-location";
import { Sidc, SID_INDEX } from "@/symbology/sidc";
import { echelonValues } from "@/symbology/values";
import type { EntityId } from "@/types/base";
import type { NUnit, NSideGroup, NSide } from "@/types/internal-models";
import { toast } from "sonner";

/** Resolve Standard Identity from a parent entity (unit, group, or side). Never falls back silently. */
function resolveSid(
  parentId: EntityId,
  unitMap: Record<EntityId, NUnit>,
  sideGroupMap: Record<EntityId, NSideGroup>,
  sideMap: Record<EntityId, NSide>,
): string {
  const unit = unitMap[parentId];
  if (unit) {
    if (!unit.sidc || unit.sidc.length <= SID_INDEX) {
      throw new Error(`Unit ${parentId} has invalid SIDC: "${unit.sidc}"`);
    }
    return unit.sidc[SID_INDEX];
  }
  const group = sideGroupMap[parentId];
  if (group) {
    const side = sideMap[group._pid];
    if (!side) throw new Error(`Group ${parentId} references missing side ${group._pid}`);
    return side.standardIdentity;
  }
  const side = sideMap[parentId];
  if (side) return side.standardIdentity;
  throw new Error(`Cannot resolve SID: entity ${parentId} not found in unitMap, sideGroupMap, or sideMap`);
}

/** Common infantry presets for quick access */
const QUICK_SYMBOLS = [
  { label: "Infantry", sidc: "10031000141211000000" },
  { label: "Armor", sidc: "10031000141205000000" },
  { label: "Artillery", sidc: "10031000141303000000" },
  { label: "Reconnaissance", sidc: "10031000141207000000" },
  { label: "Engineer", sidc: "10031000141601000000" },
  { label: "Signal", sidc: "10031000141106000000" },
  { label: "Medical", sidc: "10031000141607000000" },
  { label: "Supply", sidc: "10031000141603000000" },
];

interface Props {
  olMap: OLMap;
}

/**
 * Compact toolbar section for placing units on the map.
 * Shows: [Echelon picker] [Active symbol + click] [Symbol dropdown]
 *
 * Flow: pick echelon + symbol → cursor turns crosshair → click map → unit created
 * under the currently selected parent (or first side group).
 */
export function UnitPlaceToolbar({ olMap }: Props) {
  const {
    selectedUnitIds,
    unitMap,
    sideMap,
    sideGroupMap,
    sides,
    currentTime,
    update,
    groupUpdate,
    setSelectedUnits,
  } = useScenarioStore();

  const [activeSidc, setActiveSidc] = useState("10031000141211000000"); // default: infantry
  const [currentEchelon, setCurrentEchelon] = useState("15"); // company

  const unitActions = useMemo(
    () => createUnitActions(update, groupUpdate, () => useScenarioStore.getState()),
    [update, groupUpdate],
  );
  const unitStateActions = useMemo(
    () => createUnitStateActions(update, () => useScenarioStore.getState()),
    [update],
  );

  // Determine the parent for new units
  const activeParentId = useMemo((): EntityId | null => {
    if (selectedUnitIds.size === 1) {
      const id = Array.from(selectedUnitIds)[0];
      if (unitMap[id]) return id;
    }
    // Fallback: first side's first group
    const firstSideId = sides[0];
    if (!firstSideId) return null;
    const side = sideMap[firstSideId];
    if (side?.groups?.[0]) return side.groups[0];
    return firstSideId;
  }, [selectedUnitIds, unitMap, sides, sideMap]);

  // Compute display SIDC with current SID from parent
  const displaySidc = useMemo(() => {
    const sidc = new Sidc(activeSidc);
    sidc.emt = currentEchelon;
    if (activeParentId) {
      try {
        sidc.standardIdentity = resolveSid(activeParentId, unitMap, sideGroupMap, sideMap);
      } catch {
        // Parent not found yet (e.g. during initial render) — keep default
      }
    }
    return sidc.toString();
  }, [activeSidc, currentEchelon, activeParentId, unitMap, sideGroupMap, sideMap]);

  // Place mode via useGetMapLocation
  const { start, isActive, cancel } = useGetMapLocation(olMap, {
    onGetLocation: (location) => {
      if (!activeParentId) {
        toast.error("Create a side first");
        return;
      }
      const sidc = new Sidc(activeSidc);
      sidc.emt = currentEchelon;
      try {
        sidc.standardIdentity = resolveSid(activeParentId, unitMap, sideGroupMap, sideMap);
      } catch (err) {
        toast.error(`Invalid parent: ${(err as Error).message}`);
        return;
      }

      const parentUnit = unitMap[activeParentId];
      const count = parentUnit ? parentUnit.subUnits.length + 1 : 1;
      const newId = unitActions.addUnit(activeParentId, {
        name: `${count}`,
        sidc: sidc.toString(),
      });
      unitStateActions.addUnitStateEntry(newId, {
        t: currentTime,
        location: location as [number, number],
      });
      setSelectedUnits([newId]);
    },
  });

  const handleAddUnit = useCallback(
    (sidc?: string) => {
      if (sidc) setActiveSidc(sidc);
      if (!activeParentId) {
        toast.error("Create a side first");
        return;
      }
      start();
    },
    [activeParentId, start],
  );

  // Current echelon label
  const echelonLabel = echelonValues.find((e) => e.code === currentEchelon)?.text || "—";

  return (
    <div className="flex items-center gap-1">
      {/* Echelon picker */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-[10px] gap-0.5 px-1.5 font-mono"
            title="Select echelon"
          >
            {echelonLabel.split("/")[0]}
            <ChevronDown className="h-2.5 w-2.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-64 overflow-y-auto text-xs">
          {echelonValues.map((e) => (
            <DropdownMenuItem
              key={e.code}
              onClick={() => setCurrentEchelon(e.code)}
              className={e.code === currentEchelon ? "bg-primary/10" : ""}
            >
              {e.text}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Active symbol button — click to enter place mode */}
      <button
        className={`relative flex items-center justify-center h-8 w-8 rounded border transition-colors ${
          isActive
            ? "border-primary bg-primary/10 ring-2 ring-primary/30"
            : "border-border hover:bg-muted"
        }`}
        title={isActive ? "Click map to place unit (Esc to cancel)" : "Click to place unit on map"}
        onClick={() => (isActive ? cancel() : handleAddUnit())}
        disabled={!activeParentId}
      >
        <MilSymbol sidc={displaySidc} size={18} />
        {!isActive && (
          <Plus className="absolute -right-1 -bottom-1 h-3 w-3 bg-background rounded-full text-muted-foreground" />
        )}
      </button>

      {/* Quick symbol picker dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-7 w-7" title="Pick unit type">
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="text-xs w-44">
          {QUICK_SYMBOLS.map((s) => (
            <DropdownMenuItem
              key={s.sidc}
              onClick={() => handleAddUnit(s.sidc)}
              className="gap-2"
            >
              <MilSymbol sidc={s.sidc} size={16} />
              {s.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Place mode indicator */}
      {isActive && (
        <span className="text-[9px] text-primary font-medium animate-pulse">
          Click map...
        </span>
      )}
    </div>
  );
}
