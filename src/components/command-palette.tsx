"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Undo2,
  Redo2,
  Save,
  Download,
  Play,
  Pause,
  CalendarDays,
  Globe,
} from "lucide-react";
import MilSymbol from "@/components/geo/ui/milsymbol";
import { useScenarioStore } from "@/store/use-scenario-store";
import { searchPlaces, type PhotonResult } from "@/lib/geo/photon-search";
import type { EntityId } from "@/types/base";

interface Props {
  onSelectUnit?: (unitId: EntityId) => void;
  onSelectEvent?: (eventId: EntityId) => void;
  onSelectPlace?: (coords: [number, number], extent?: [number, number, number, number]) => void;
  onSave?: () => void;
  onExportJson?: () => void;
}

export function CommandPalette({ onSelectUnit, onSelectEvent, onSelectPlace, onSave, onExportJson }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [placeResults, setPlaceResults] = useState<PhotonResult[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced place search when query starts with @ or has 3+ chars after no unit matches
  const isGeoSearch = query.startsWith("@");
  const geoQuery = isGeoSearch ? query.slice(1).trim() : "";

  const handleOpenChange = useCallback((value: boolean) => {
    setOpen(value);
    if (!value) {
      setPlaceResults([]);
      setQuery("");
    }
  }, []);

  useEffect(() => {
    if (!open || !isGeoSearch || geoQuery.length < 2) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearchingPlaces(true);
      const results = await searchPlaces(geoQuery, { limit: 8 });
      setPlaceResults(results);
      setSearchingPlaces(false);
    }, 400);

    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [open, geoQuery, isGeoSearch]);

  const {
    unitMap,
    eventMap,
    events,
    sideMap,
    undo,
    redo,
    canUndo,
    canRedo,
    togglePlayback,
    isPlaying,
  } = useScenarioStore();

  // Ctrl+K / Cmd+K to open
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // Units list for search
  const unitItems = useMemo(() => {
    return Object.values(unitMap).map((u) => ({
      id: u.id,
      name: u.name,
      sidc: u._state?.sidc || u.sidc,
      sideName: sideMap[u._sid]?.name || "",
      hasLocation: !!u._state?.location,
    }));
  }, [unitMap, sideMap]);

  // Events list
  const eventItems = useMemo(() => {
    return events.map((id) => {
      const ev = eventMap[id];
      if (!ev) return null;
      return {
        id,
        title: ev.title,
        time: new Date(ev.startTime).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
      };
    }).filter(Boolean) as { id: string; title: string; time: string }[];
  }, [events, eventMap]);

  const runAndClose = useCallback((fn: () => void) => {
    fn();
    setOpen(false);
  }, []);

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange} showCloseButton={false}>
      <CommandInput
        placeholder="Search units, events, actions... (@ for places)"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>
          {isGeoSearch
            ? searchingPlaces
              ? "Searching places..."
              : "No places found. Try a different query."
            : "No results found. Type @ to search places."}
        </CommandEmpty>

        {/* Actions */}
        <CommandGroup heading="Actions">
          <CommandItem onSelect={() => runAndClose(undo)} disabled={!canUndo()}>
            <Undo2 className="h-4 w-4" />
            Undo
            <span className="ml-auto text-[10px] text-muted-foreground">Ctrl+Z</span>
          </CommandItem>
          <CommandItem onSelect={() => runAndClose(redo)} disabled={!canRedo()}>
            <Redo2 className="h-4 w-4" />
            Redo
            <span className="ml-auto text-[10px] text-muted-foreground">Ctrl+Shift+Z</span>
          </CommandItem>
          <CommandItem onSelect={() => runAndClose(togglePlayback)}>
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isPlaying ? "Pause playback" : "Play scenario"}
            <span className="ml-auto text-[10px] text-muted-foreground">K</span>
          </CommandItem>
          {onSave && (
            <CommandItem onSelect={() => runAndClose(onSave)}>
              <Save className="h-4 w-4" />
              Save scenario
              <span className="ml-auto text-[10px] text-muted-foreground">Ctrl+S</span>
            </CommandItem>
          )}
          {onExportJson && (
            <CommandItem onSelect={() => runAndClose(onExportJson)}>
              <Download className="h-4 w-4" />
              Export as JSON
            </CommandItem>
          )}
        </CommandGroup>

        <CommandSeparator />

        {/* Units */}
        {unitItems.length > 0 && (
          <CommandGroup heading={`Units (${unitItems.length})`}>
            {unitItems.slice(0, 50).map((u) => (
              <CommandItem
                key={u.id}
                value={`unit ${u.name} ${u.sideName}`}
                onSelect={() => {
                  onSelectUnit?.(u.id);
                  setOpen(false);
                }}
              >
                <div className="shrink-0 w-5 h-5 flex items-center justify-center">
                  <MilSymbol sidc={u.sidc} size={16} />
                </div>
                <span className="truncate">{u.name}</span>
                <span className="ml-auto text-[10px] text-muted-foreground truncate max-w-[80px]">
                  {u.sideName}
                </span>
                {!u.hasLocation && (
                  <span className="text-[9px] text-muted-foreground/40">no pos</span>
                )}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Events */}
        {eventItems.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading={`Events (${eventItems.length})`}>
              {eventItems.map((ev) => (
                <CommandItem
                  key={ev.id}
                  value={`event ${ev.title} ${ev.time}`}
                  onSelect={() => {
                    onSelectEvent?.(ev.id);
                    setOpen(false);
                  }}
                >
                  <CalendarDays className="h-4 w-4" />
                  <span className="truncate">{ev.title}</span>
                  <span className="ml-auto text-[10px] text-muted-foreground font-mono">
                    {ev.time}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        {/* Place search results */}
        {isGeoSearch && placeResults.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Places">
              {placeResults.map((place, i) => {
                const subtitle = [place.city, place.state, place.country]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <CommandItem
                    key={`place-${i}`}
                    value={`place ${place.name} ${subtitle}`}
                    onSelect={() => {
                      onSelectPlace?.(place.coordinates, place.extent);
                      setOpen(false);
                    }}
                  >
                    <Globe className="h-4 w-4" />
                    <div className="flex flex-col min-w-0">
                      <span className="truncate">{place.name}</span>
                      {subtitle && (
                        <span className="text-[10px] text-muted-foreground truncate">
                          {subtitle}
                        </span>
                      )}
                    </div>
                    <span className="ml-auto text-[9px] text-muted-foreground font-mono shrink-0">
                      {place.coordinates[1].toFixed(2)}, {place.coordinates[0].toFixed(2)}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
