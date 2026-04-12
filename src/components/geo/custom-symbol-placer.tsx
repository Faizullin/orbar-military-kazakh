"use client";

import Image from "next/image";
import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import OLMap from "ol/Map";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Star, Search, Loader2 } from "lucide-react";
import { useScenarioStore } from "@/store/use-scenario-store";
import { createUnitActions } from "@/lib/scenario/unit-actions";
import { createUnitStateActions } from "@/lib/scenario/unit-state-actions";
import { useGetMapLocation } from "@/store/use-get-map-location";
import { useDebounce } from "@/hooks/use-debounce";
import { api } from "@/trpc/react";
import { Sidc, SID_INDEX } from "@/symbology/sidc";
import { CUSTOM_SYMBOL_PREFIX } from "@/config/constants";
import type { EntityId } from "@/types/base";
import type { NUnit, NSide, NSideGroup } from "@/types/internal-models";
import type { CustomSymbol } from "@/types/scenario-models";
import { toast } from "sonner";

/** Resolve SID from parent entity. Throws on invalid state. */
function resolveSid(
  parentId: EntityId,
  unitMap: Record<EntityId, NUnit>,
  sideGroupMap: Record<EntityId, NSideGroup>,
  sideMap: Record<EntityId, NSide>,
): string {
  const unit = unitMap[parentId];
  if (unit) {
    if (!unit.sidc || unit.sidc.length <= SID_INDEX) {
      throw new Error(`Unit ${parentId} has invalid SIDC`);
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
  throw new Error(`Entity ${parentId} not found`);
}

interface Props {
  olMap: OLMap;
}

/**
 * Custom symbol placer — button on the bottom toolbar that opens a popover
 * with debounced tRPC search of the user's TopographicSymbol library.
 * Click a symbol → enter place mode → click map to create a unit with custom SIDC.
 */
export function CustomSymbolPlacer({ olMap }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const {
    selectedUnitIds,
    unitMap,
    sideMap,
    sideGroupMap,
    sides,
    currentTime,
    info,
    update,
    groupUpdate,
    setSelectedUnits,
  } = useScenarioStore();

  const unitActions = useMemo(
    () => createUnitActions(update, groupUpdate, () => useScenarioStore.getState()),
    [update, groupUpdate],
  );
  const unitStateActions = useMemo(
    () => createUnitStateActions(update, () => useScenarioStore.getState()),
    [update],
  );

  // tRPC query for user's symbol library
  const { data: symbolsData, isLoading } = api.topographicSymbol.list.useQuery(
    {
      search: debouncedSearch ? { q: debouncedSearch } : undefined,
      pagination: { skip: 0, take: 20 },
    },
    { enabled: open },
  );

  const symbols = symbolsData?.items ?? [];

  // Determine active parent for new units
  const activeParentId = useMemo((): EntityId | null => {
    if (selectedUnitIds.size === 1) {
      const id = Array.from(selectedUnitIds)[0];
      if (unitMap[id]) return id;
    }
    const firstSideId = sides[0];
    if (!firstSideId) return null;
    const side = sideMap[firstSideId];
    if (side?.groups?.[0]) return side.groups[0];
    return firstSideId;
  }, [selectedUnitIds, unitMap, sides, sideMap]);

  // Get SID from parent — throws if parent entity is invalid
  const parentSid = useMemo((): string => {
    if (!activeParentId) return "3"; // No parent selected yet — default Friend
    try {
      return resolveSid(activeParentId, unitMap, sideGroupMap, sideMap);
    } catch {
      return "3"; // Fallback during initial render before store is populated
    }
  }, [activeParentId, unitMap, sideGroupMap, sideMap]);

  // Track which symbol was selected for placement
  const selectedSymbolRef = useRef<{
    id: string;
    name: string;
    src: string;
    anchor?: [number, number];
  } | null>(null);

  // Place mode
  const { start, isActive, cancel } = useGetMapLocation(olMap, {
    onGetLocation: (location) => {
      const sym = selectedSymbolRef.current;
      if (!sym || !activeParentId) return;

      // Build custom SIDC: custom1:BASE_SIDC:symbolId
      const baseSidc = new Sidc("10031000000000000000");
      baseSidc.standardIdentity = parentSid;
      const customSidc = `${CUSTOM_SYMBOL_PREFIX}${baseSidc.toString()}:${sym.id}`;

      // Ensure symbol is in scenario settings.customSymbols
      const state = useScenarioStore.getState();
      const settings = (state.info as Record<string, any>)?.settings ?? {};
      const customs: CustomSymbol[] = Array.isArray(settings.customSymbols)
        ? settings.customSymbols
        : [];
      if (!customs.find((c: CustomSymbol) => c.id === sym.id)) {
        update((s) => {
          const sc = s.info as any;
          if (!sc.settings) sc.settings = {};
          if (!sc.settings.customSymbols) sc.settings.customSymbols = [];
          sc.settings.customSymbols.push({
            id: sym.id,
            name: sym.name,
            src: sym.src,
            anchor: sym.anchor || [0.5, 0.5],
            sidc: customSidc,
          });
        });
      }

      // Create unit
      const parentUnit = unitMap[activeParentId];
      const count = parentUnit ? parentUnit.subUnits.length + 1 : 1;
      const newId = unitActions.addUnit(activeParentId, {
        name: sym.name || `Custom ${count}`,
        sidc: customSidc,
      });
      unitStateActions.addUnitStateEntry(newId, {
        t: currentTime,
        location: location as [number, number],
      });
      setSelectedUnits([newId]);
    },
  });

  const handleSelectSymbol = useCallback(
    (symbol: typeof symbols[number]) => {
      if (!activeParentId) {
        toast.error("Create a side first");
        return;
      }

      // Get the image URL from attachment
      const src = symbol.attachment?.url || symbol.thumbnail?.url || "";
      if (!src) {
        toast.error("Symbol has no image");
        return;
      }

      selectedSymbolRef.current = {
        id: symbol.id,
        name: symbol.name,
        src,
      };

      setOpen(false);
      start();
    },
    [activeParentId, start],
  );

  return (
    <div className="flex items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            className={`relative flex items-center justify-center h-8 px-2 gap-1 rounded border text-[10px] font-semibold transition-colors ${
              isActive
                ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30 text-amber-700"
                : "border-border hover:bg-muted text-muted-foreground hover:text-foreground"
            }`}
            title={isActive ? "Click map to place (Esc to cancel)" : "Place custom symbol"}
          >
            <Star className="h-3.5 w-3.5" />
            Custom
          </button>
        </PopoverTrigger>

        <PopoverContent
          className="w-72 p-0"
          side="top"
          align="start"
          sideOffset={8}
        >
          {/* Search header */}
          <div className="flex items-center gap-1.5 p-2 border-b">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <Input
              className="h-7 text-xs border-0 shadow-none focus-visible:ring-0 p-0"
              placeholder="Search your symbol library..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
          </div>

          {/* Results */}
          <div className="max-h-64 overflow-y-auto p-1">
            {isLoading ? (
              <div className="flex items-center justify-center py-6 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                <span className="text-xs">Searching...</span>
              </div>
            ) : symbols.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                {debouncedSearch
                  ? "No symbols found"
                  : "Your symbol library is empty"}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1">
                {symbols.map((sym) => {
                  const thumbUrl = sym.thumbnail?.url || sym.attachment?.url;
                  return (
                    <button
                      key={sym.id}
                      className="flex flex-col items-center gap-1 p-2 rounded hover:bg-muted transition-colors border border-transparent hover:border-border"
                      onClick={() => handleSelectSymbol(sym)}
                      title={sym.name}
                    >
                      {thumbUrl ? (
                        <div className="w-10 h-10 relative">
                          <Image
                            src={thumbUrl}
                            alt={sym.name}
                            width={40}
                            height={40}
                            className="w-full h-full object-contain"
                            unoptimized
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                          <Star className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <span className="text-[9px] text-center leading-tight truncate w-full">
                        {sym.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t px-2 py-1.5 text-[9px] text-muted-foreground">
            {symbols.length > 0
              ? `${symbolsData?.total ?? symbols.length} symbols in library`
              : "Add symbols at /symbols page"}
          </div>
        </PopoverContent>
      </Popover>

      {isActive && (
        <span className="text-[9px] text-amber-600 font-medium animate-pulse">
          Click map...
        </span>
      )}
    </div>
  );
}
