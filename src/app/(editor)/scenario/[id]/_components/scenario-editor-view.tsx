"use client";

import React, { useState, useMemo, useCallback, useEffect } from "react";
import OLMap from "ol/Map";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import { fromLonLat, transformExtent } from "ol/proj";
import MapContainer from "@/components/geo/map-container";
import { DrawSubToolbar } from "@/components/geo/draw-sub-toolbar";
import { MeasureSubToolbar } from "@/components/geo/measure-sub-toolbar";
import { TrackSubToolbar } from "@/components/geo/track-sub-toolbar";
import { UnitPlaceToolbar } from "@/components/geo/unit-place-toolbar";
import { CustomSymbolPlacer } from "@/components/geo/custom-symbol-placer";
import { ScenarioMapLogic } from "@/components/geo/scenario-map-logic";
import { ScenarioFeatureSync } from "@/components/geo/scenario-feature-sync";
import { UnitTrackLayer } from "@/components/geo/unit-track-layer";
import { convertOlFeatureToScenarioFeature } from "@/lib/geo/feature-conversion";
import { useMainToolbarStore } from "@/store/use-main-toolbar-store";
import { ScenarioTimeline } from "@/components/timeline/scenario-timeline";
import { ScenarioEventPanel } from "@/components/events/scenario-event-panel";
import { OrbatTree, type OrbatSideAction, type OrbatGroupAction } from "@/components/unit/orbat-tree";
import { OrbatFooterToolbar } from "@/components/unit/orbat-footer-toolbar";
import { UnitDetailsPanel } from "@/components/unit/unit-details-panel";
import { SymbolPickerModal } from "@/components/unit/symbol-picker-modal";
import { ScenarioInfoPanel } from "@/components/unit/scenario-info-panel";
import { MapContextMenu } from "@/components/geo/map-context-menu";
import { CommandPalette } from "@/components/command-palette";
import { EventDetailsPanel } from "@/components/events/event-details-panel";
import { ScenarioLayersPanel } from "@/components/layers/scenario-layers-panel";
import { FeatureDetailsPanel } from "@/components/layers/feature-details-panel";
import { ScenarioSettingsPanel } from "@/components/settings/scenario-settings-panel";
import { useScenarioStore } from "@/store/use-scenario-store";
import { createUnitActions } from "@/lib/scenario/unit-actions";
import { createUnitStateActions } from "@/lib/scenario/unit-state-actions";
import { downloadAsJson, downloadAsGeoJson } from "@/lib/scenario/export";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { useMapDropTarget } from "@/hooks/use-map-drop-target";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  ChevronsLeft,
  ChevronsRight,
  PanelLeft,
  Save,
  CalendarDays,
  Minus,
  Plus,
  Repeat,
  Download,
  Undo2,
  Redo2,
  TreePine,
  Layers,
  MousePointer2,
  Move,
  RotateCw,
  Pencil,
  Ruler,
  Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { toast } from "sonner";
import type { EntityId } from "@/types/base";

// Speed presets
const SPEED_PRESETS = [
  { label: "1m/s", value: 60_000 },
  { label: "5m/s", value: 300_000 },
  { label: "15m/s", value: 900_000 },
  { label: "30m/s", value: 1_800_000 },
  { label: "1h/s", value: 3_600_000 },
  { label: "2h/s", value: 7_200_000 },
  { label: "6h/s", value: 21_600_000 },
];

function formatScenarioTime(t: number): string {
  try {
    return new Date(t).toLocaleString(undefined, {
      month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    });
  } catch { return "—"; }
}

function getSpeedLabel(speed: number): string {
  const p = SPEED_PRESETS.find((p) => p.value === speed);
  if (p) return p.label;
  return speed >= 3_600_000
    ? `${(speed / 3_600_000).toFixed(0)}h/s`
    : `${(speed / 60_000).toFixed(0)}m/s`;
}

interface Props { scenarioId: string; }

export function ScenarioEditorView({ scenarioId }: Props) {
  const [mapRef, setMapRef] = useState<OLMap | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<"orbat" | "events" | "layers" | "settings">("orbat");
  const { currentToolbar, toggleToolbar } = useMainToolbarStore();
  const [detailUnitId, setDetailUnitId] = useState<EntityId | null>(null);
  const [symbolPickerOpen, setSymbolPickerOpen] = useState(false);
  const [symbolPickerTarget, setSymbolPickerTarget] = useState<EntityId | null>(null);
  const [detailFeatureId, setDetailFeatureId] = useState<EntityId | null>(null);
  const [detailEventId, setDetailEventId] = useState<EntityId | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; lonLat: [number, number] } | null>(null);

  const store = useScenarioStore();
  const {
    info, unitMap, sideMap, currentTime, isPlaying, playbackSpeed,
    playbackLooping, togglePlayback, setPlaybackSpeed, setPlaybackLooping,
    tick, selectedUnitIds, setSelectedUnits, update, groupUpdate,
    jumpToNextEvent, jumpToPrevEvent, goToNextScenarioEvent, goToPrevScenarioEvent,
    undo, redo, canUndo, canRedo, updateUnit, addFeature, updateFeature,
  } = store;
  const activeLayerId = useMainToolbarStore((s) => s.activeLayerId);

  // ---- CRUD action factories ----
  const unitActions = useMemo(
    () => createUnitActions(update, groupUpdate, () => useScenarioStore.getState()),
    [update, groupUpdate],
  );
  const unitStateActions = useMemo(
    () => createUnitStateActions(update, () => useScenarioStore.getState()),
    [update],
  );

  // ---- Keyboard shortcuts ----
  const activeUnitId = useMemo(() => {
    if (selectedUnitIds.size === 1) return Array.from(selectedUnitIds)[0];
    return null;
  }, [selectedUnitIds]);

  useKeyboardShortcuts({
    onDeleteUnit: () => {
      if (activeUnitId) {
        unitActions.deleteUnit(activeUnitId);
        setSelectedUnits([]);
        setDetailUnitId(null);
      }
    },
    onAddUnit: () => {
      if (activeUnitId) {
        const newId = unitActions.addUnit(activeUnitId, {
          name: "New Unit",
          sidc: "10031000000000000000",
        });
        setSelectedUnits([newId]);
        setDetailUnitId(newId);
      }
    },
    onChangeSymbol: () => {
      if (activeUnitId) {
        setSymbolPickerTarget(activeUnitId);
        setSymbolPickerOpen(true);
      }
    },
  });

  // ---- Tree-to-map drop: drag unit from ORBAT tree onto map to place it ----
  useMapDropTarget({
    olMap: mapRef,
    onDrop: useCallback((unitId: string, lonLat: [number, number]) => {
      unitStateActions.addUnitStateEntry(unitId, {
        t: currentTime,
        location: lonLat,
      });
      setSelectedUnits([unitId]);
      setDetailUnitId(unitId);
      toast.success("Unit placed on map");
    }, [unitStateActions, currentTime, setSelectedUnits]),
  });

  // ---- Show details when selecting a unit ----
  useEffect(() => {
    if (selectedUnitIds.size === 1) {
      setDetailUnitId(Array.from(selectedUnitIds)[0]);
      setDetailFeatureId(null);
      setDetailEventId(null);
    }
  }, [selectedUnitIds]);

  // ---- Context menu handler ----
  const handleUnitAction = useCallback(
    (action: import("@/components/unit/unit-context-menu").UnitMenuAction) => {
      switch (action.type) {
        case "addSubordinate": {
          const newId = unitActions.addUnit(action.unitId, {
            name: "New Unit",
            sidc: "10031000000000000000",
          });
          setSelectedUnits([newId]);
          setDetailUnitId(newId);
          break;
        }
        case "delete":
          unitActions.deleteUnit(action.unitId);
          if (detailUnitId === action.unitId) setDetailUnitId(null);
          setSelectedUnits([]);
          break;
        case "clone":
          unitActions.cloneUnit(action.unitId);
          break;
        case "cloneWithState":
          unitActions.cloneUnit(action.unitId, { includeState: true });
          break;
        case "moveUp":
          unitActions.moveUnitUp(action.unitId);
          break;
        case "moveDown":
          unitActions.moveUnitDown(action.unitId);
          break;
        case "changeSymbol":
          setSymbolPickerTarget(action.unitId);
          setSymbolPickerOpen(true);
          break;
        case "addPosition": {
          const unit = unitMap[action.unitId];
          if (unit) {
            unitStateActions.addUnitStateEntry(action.unitId, {
              t: currentTime,
              location: unit._state?.location || unit.location || undefined,
            });
          }
          break;
        }
        case "clearState":
          unitStateActions.clearUnitState(action.unitId);
          break;
        case "lock":
          updateUnit(action.unitId, { locked: true });
          break;
        case "unlock":
          updateUnit(action.unitId, { locked: false });
          break;
        case "zoomTo":
          // TODO: implement map flyTo
          break;
      }
    },
    [unitActions, unitStateActions, unitMap, currentTime, detailUnitId, updateUnit, setSelectedUnits],
  );

  // ---- Side/group action handler ----
  const handleSideAction = useCallback(
    (action: OrbatSideAction) => {
      switch (action.type) {
        case "renameSide":
          if (action.name) unitActions.renameSide(action.sideId, action.name);
          break;
        case "toggleSideVisibility":
          unitActions.toggleSideVisibility(action.sideId);
          break;
        case "deleteSide":
          unitActions.deleteSide(action.sideId);
          break;
        case "addSideGroup":
          unitActions.addSideGroup(action.sideId);
          break;
        case "addUnitToSide": {
          const newId = unitActions.addUnit(action.sideId, {
            name: "New Unit",
            sidc: "10031000000000000000",
          });
          setSelectedUnits([newId]);
          setDetailUnitId(newId);
          break;
        }
      }
    },
    [unitActions, setSelectedUnits],
  );

  const handleGroupAction = useCallback(
    (action: OrbatGroupAction) => {
      switch (action.type) {
        case "renameGroup":
          if (action.name) unitActions.renameSideGroup(action.groupId, action.name);
          break;
        case "toggleGroupVisibility":
          unitActions.toggleGroupVisibility(action.groupId);
          break;
        case "deleteGroup":
          unitActions.deleteSideGroup(action.groupId);
          break;
        case "addUnitToGroup": {
          const newId = unitActions.addUnit(action.groupId, {
            name: "New Unit",
            sidc: "10031000000000000000",
          });
          setSelectedUnits([newId]);
          setDetailUnitId(newId);
          break;
        }
      }
    },
    [unitActions, setSelectedUnits],
  );

  // ---- Save ----
  const saveMutation = api.scenario.save.useMutation({
    onSuccess: () => toast.success("Scenario saved"),
    onError: (err: any) => toast.error(`Save failed: ${err.message}`),
  });
  const onSave = () => {
    saveMutation.mutate({
      id: scenarioId,
      name: info?.name || "Untitled",
      description: info?.description,
      data: { ...info, unitMap, sideMap },
    });
  };

  // ---- Speed ----
  const cycleSpeedUp = () => {
    const idx = SPEED_PRESETS.findIndex((p) => p.value >= playbackSpeed);
    setPlaybackSpeed(SPEED_PRESETS[Math.min(idx + 1, SPEED_PRESETS.length - 1)].value);
  };
  const cycleSpeedDown = () => {
    const idx = SPEED_PRESETS.findIndex((p) => p.value >= playbackSpeed);
    setPlaybackSpeed(SPEED_PRESETS[Math.max(idx - 1, 0)].value);
  };

  // ---- Map ----
  const scenarioLayer = useMemo(() => new VectorLayer({ source: new VectorSource() }), []);
  const onMapReady = useCallback((olMap: OLMap) => {
    setMapRef(olMap);
    olMap.addLayer(scenarioLayer);
  }, [scenarioLayer]);

  // ---- Playback loop ----
  useEffect(() => {
    let lastTime = 0;
    let animId: number;
    const loop = (time: number) => {
      if (lastTime && isPlaying) tick((time - lastTime) / 1000);
      lastTime = time;
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, tick]);

  // ---- Export state getter ----
  const getExportState = () => useScenarioStore.getState();

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      {/* ======== HEADER ======== */}
      <header className="flex h-11 items-center justify-between border-b px-3 bg-card z-30 shadow-sm gap-2">
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <PanelLeft className="h-4 w-4" />
          </Button>
          <div className="h-4 w-px bg-border" />
          <h1 className="text-xs font-bold truncate max-w-[140px]">{info?.name || "..."}</h1>
          <div className="h-4 w-px bg-border" />

          {/* Mode tabs */}
          <div className="flex items-center bg-muted/50 rounded-md border p-0.5 gap-0.5 mr-1">
            <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-background text-foreground shadow-sm">
              Map
            </span>
            <a
              href={`/scenario/${scenarioId}/grid`}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              Grid
            </a>
            <a
              href={`/scenario/${scenarioId}/chart`}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              Chart
            </a>
          </div>
          <div className="h-4 w-px bg-border" />

          {/* Undo/Redo */}
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={undo} disabled={!canUndo()} title="Undo (Ctrl+Z)">
            <Undo2 className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={redo} disabled={!canRedo()} title="Redo (Ctrl+Shift+Z)">
            <Redo2 className="h-3.5 w-3.5" />
          </Button>
          <div className="h-4 w-px bg-border" />

          {/* Playback */}
          <div className="flex items-center gap-0.5 bg-muted/50 p-0.5 rounded-md border">
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={jumpToPrevEvent} title="Prev state (<)">
              <ChevronsLeft className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={goToPrevScenarioEvent} title="Prev event">
              <SkipBack className="h-3 w-3" />
            </Button>
            <Button variant={isPlaying ? "default" : "ghost"} size="icon" className="h-6 w-6" onClick={togglePlayback} title="Play/Pause (K)">
              {isPlaying ? <Pause className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={goToNextScenarioEvent} title="Next event">
              <SkipForward className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={jumpToNextEvent} title="Next state (>)">
              <ChevronsRight className="h-3 w-3" />
            </Button>
          </div>

          {/* Speed */}
          <div className="flex items-center gap-0.5 bg-muted/50 p-0.5 rounded-md border">
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={cycleSpeedDown}><Minus className="h-2.5 w-2.5" /></Button>
            <span className="text-[9px] font-mono tabular-nums w-9 text-center">{getSpeedLabel(playbackSpeed)}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={cycleSpeedUp}><Plus className="h-2.5 w-2.5" /></Button>
            <Button variant={playbackLooping ? "default" : "ghost"} size="icon" className="h-6 w-6" onClick={() => setPlaybackLooping(!playbackLooping)} title="Loop">
              <Repeat className="h-2.5 w-2.5" />
            </Button>
          </div>

          {/* Time */}
          <div className="text-[10px] font-mono tabular-nums bg-muted px-1.5 py-0.5 rounded border border-border/50">
            {formatScenarioTime(currentTime)}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Export dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                <Download className="h-3 w-3" /> Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => downloadAsJson(getExportState())}>
                ORBAT Mapper JSON
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => downloadAsGeoJson(getExportState())}>
                GeoJSON (all)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => downloadAsGeoJson(getExportState(), { includeUnits: true, includeFeatures: false })}>
                GeoJSON (units only)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={onSave} disabled={saveMutation.isPending}>
            <Save className="h-3 w-3" />
            {saveMutation.isPending ? "..." : "Save"}
          </Button>
        </div>
      </header>

      {/* ======== MAIN ======== */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Left sidebar */}
        <aside className={cn(
          "border-r bg-card flex flex-col z-20 transition-all duration-200",
          sidebarOpen ? "w-[320px]" : "w-0 overflow-hidden border-none",
        )}>
          {/* Sidebar tabs */}
          <div className="flex border-b shrink-0">
            {(["orbat", "events", "layers", "settings"] as const).map((tab) => (
              <button
                key={tab}
                className={cn(
                  "flex-1 text-[10px] font-bold uppercase tracking-widest py-1.5 flex items-center justify-center gap-1 transition-colors",
                  sidebarTab === tab
                    ? "bg-card text-foreground border-b-2 border-primary"
                    : "bg-muted/30 text-muted-foreground hover:text-foreground",
                )}
                onClick={() => setSidebarTab(tab)}
              >
                {tab === "orbat" && <><TreePine className="h-3 w-3" /> ORBAT</>}
                {tab === "events" && <><CalendarDays className="h-3 w-3" /> Events</>}
                {tab === "layers" && <><Layers className="h-3 w-3" /> Layers</>}
                {tab === "settings" && <><Settings2 className="h-3 w-3" /></>}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {sidebarTab === "orbat" && (
              <OrbatTree
                onUnitSelect={(id) => { setSelectedUnits([id]); setDetailUnitId(id); }}
                onAction={handleUnitAction}
                onSideAction={handleSideAction}
                onGroupAction={handleGroupAction}
                onAddSide={() => {
                  unitActions.addSide({ name: "New Side", standardIdentity: "3" });
                  toast.success("Side created");
                }}
                onUnitDrop={(draggedId, targetId, placement, modifiers) => {
                  if (modifiers?.ctrlKey) {
                    // Ctrl+drag = duplicate
                    const newId = unitActions.cloneUnit(draggedId, {
                      includeState: !!modifiers.altKey,
                    });
                    if (newId) {
                      unitActions.moveUnit(newId, targetId, placement);
                      setSelectedUnits([newId]);
                      toast.success(modifiers.altKey ? "Duplicated with state" : "Duplicated");
                    }
                  } else {
                    unitActions.moveUnit(draggedId, targetId, placement);
                  }
                }}
              />
            )}
            {sidebarTab === "events" && (
              <ScenarioEventPanel
                onEventSelect={(id) => {
                  setDetailUnitId(null);
                  setDetailFeatureId(null);
                  setDetailEventId(id);
                }}
              />
            )}
            {sidebarTab === "layers" && <ScenarioLayersPanel />}
            {sidebarTab === "settings" && <ScenarioSettingsPanel />}
          </div>

          {/* ORBAT footer toolbar */}
          {sidebarTab === "orbat" && (
            <OrbatFooterToolbar
              onAddSubordinate={() => {
                const activeId = selectedUnitIds.size === 1 ? Array.from(selectedUnitIds)[0] : null;
                if (activeId) {
                  const newId = unitActions.addUnit(activeId, {
                    name: "New Unit",
                    sidc: "10031000000000000000",
                  });
                  setSelectedUnits([newId]);
                  setDetailUnitId(newId);
                }
              }}
            />
          )}
        </aside>

        {/* Map area */}
        <main className="flex-1 relative bg-muted/10 overflow-hidden flex flex-col">
          <MapContainer onReady={onMapReady} className="flex-1 w-full" />
          {mapRef && (
            <>
              <ScenarioMapLogic
                olMap={mapRef}
                onPlaceUnit={(unitId, lonLat) => {
                  unitStateActions.addUnitStateEntry(unitId, {
                    t: currentTime,
                    location: lonLat,
                  });
                  toast.success("Position added");
                }}
                onMoveUnit={(unitId, lonLat) => {
                  unitStateActions.addUnitStateEntry(unitId, {
                    t: currentTime,
                    location: lonLat,
                  }, true);
                }}
                onMapContextMenu={(lonLat, pixel) => {
                  const el = mapRef?.getTargetElement();
                  const rect = el?.getBoundingClientRect();
                  setCtxMenu({
                    x: (rect?.left || 0) + pixel[0],
                    y: (rect?.top || 0) + pixel[1],
                    lonLat,
                  });
                }}
              />
              <UnitTrackLayer olMap={mapRef} />
              <ScenarioFeatureSync
                olMap={mapRef}
                onFeatureSelect={(fid) => {
                  setDetailUnitId(null);
                  setDetailFeatureId(fid);
                }}
              />
              {/* Sub-toolbar floating panel — shown above the main bar */}
              {currentToolbar && (
                <div className="absolute bottom-[52px] left-1/2 -translate-x-1/2 z-30 pointer-events-none flex justify-center">
                  <div className="pointer-events-auto">
                    {currentToolbar === "draw" && (
                      <DrawSubToolbar
                        olMap={mapRef}
                        layer={scenarioLayer}
                        onAdd={(olFeature) => {
                          if (!activeLayerId) {
                            toast.error("Select a layer first (Layers tab)");
                            return;
                          }
                          const scenarioFeature = convertOlFeatureToScenarioFeature(olFeature);
                          scenarioFeature.meta.name = `${scenarioFeature.meta.type} ${Date.now() % 10000}`;
                          addFeature(scenarioFeature, activeLayerId);
                          const source = scenarioLayer.getSource();
                          if (source) {
                            try { source.removeFeature(olFeature); } catch { /* may already be gone */ }
                          }
                        }}
                        onModify={(olFeatures) => {
                          for (const olFeature of olFeatures) {
                            const fid = olFeature.get("featureId") as string;
                            if (!fid) continue;
                            const updated = convertOlFeatureToScenarioFeature(olFeature);
                            updateFeature(fid, { geometry: updated.geometry, meta: { ...updated.meta } });
                          }
                        }}
                      />
                    )}
                    {currentToolbar === "measure" && (
                      <MeasureSubToolbar olMap={mapRef} />
                    )}
                    {currentToolbar === "track" && (
                      <TrackSubToolbar />
                    )}
                  </div>
                </div>
              )}

              {/* Main bottom toolbar — always visible */}
              <div className="flex items-center justify-center gap-1 px-3 py-1.5 border-t bg-background/95 backdrop-blur-sm z-20 shrink-0">
                {/* Select / Move / Rotate modes */}
                <div className="flex items-center gap-0.5 bg-muted/50 p-0.5 rounded-md border">
                  <Button variant="ghost" size="icon" className="h-7 w-7" title="Select">
                    <MousePointer2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" title="Move unit">
                    <Move className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" title="Rotate unit">
                    <RotateCw className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="h-5 w-px bg-border" />

                {/* Sub-toolbar toggles */}
                <div className="flex items-center gap-0.5 bg-muted/50 p-0.5 rounded-md border">
                  <Button
                    variant={currentToolbar === "draw" ? "default" : "ghost"}
                    size="icon"
                    className="h-7 w-7"
                    title="Draw features"
                    onClick={() => toggleToolbar("draw")}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant={currentToolbar === "measure" ? "default" : "ghost"}
                    size="icon"
                    className="h-7 w-7"
                    title="Measurements"
                    onClick={() => toggleToolbar("measure")}
                  >
                    <Ruler className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant={currentToolbar === "track" ? "default" : "ghost"}
                    size="icon"
                    className="h-7 w-7"
                    title="Unit track"
                    onClick={() => toggleToolbar("track")}
                  >
                    <Move className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="h-5 w-px bg-border" />

                {/* Unit placer: echelon + symbol + place */}
                <UnitPlaceToolbar olMap={mapRef} />

                <div className="h-5 w-px bg-border" />

                {/* Custom symbol placer */}
                <CustomSymbolPlacer olMap={mapRef} />
              </div>
            </>
          )}
        </main>

        {/* Right details panel */}
        <aside className="w-[300px] border-l bg-card z-20 overflow-y-auto">
          {detailUnitId ? (
            <UnitDetailsPanel
              unitId={detailUnitId}
              onClose={() => { setDetailUnitId(null); setSelectedUnits([]); }}
              onChangeSymbol={(id) => { setSymbolPickerTarget(id); setSymbolPickerOpen(true); }}
            />
          ) : detailFeatureId ? (
            <FeatureDetailsPanel
              featureId={detailFeatureId}
              onClose={() => setDetailFeatureId(null)}
            />
          ) : detailEventId ? (
            <EventDetailsPanel
              eventId={detailEventId}
              onClose={() => setDetailEventId(null)}
            />
          ) : (
            <ScenarioInfoPanel />
          )}
        </aside>
      </div>

      {/* ======== TIMELINE ======== */}
      <footer className="h-28 border-t bg-card z-30 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <ScenarioTimeline />
      </footer>

      {/* ======== MAP CONTEXT MENU ======== */}
      {ctxMenu && (
        <MapContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          lonLat={ctxMenu.lonLat}
          onClose={() => setCtxMenu(null)}
          onAddUnitHere={(lonLat) => {
            const state = useScenarioStore.getState();
            const firstSideId = state.sides[0];
            if (!firstSideId) { toast.error("Create a side first"); return; }
            const side = state.sideMap[firstSideId];
            if (!side) { toast.error("Side data is missing"); return; }
            if (!Array.isArray(side.groups) || side.groups.length === 0) {
              toast.error("Side has no groups — add a group first");
              return;
            }
            const parentId = side.groups[0];
            const newId = unitActions.addUnit(parentId, { name: "New Unit", sidc: "10031000000000000000" });
            unitStateActions.addUnitStateEntry(newId, { t: currentTime, location: lonLat });
            setSelectedUnits([newId]);
            setDetailUnitId(newId);
            toast.success("Unit placed on map");
          }}
          onAddEventHere={(lonLat) => {
            store.addScenarioEvent({
              title: "New Event",
              startTime: currentTime,
              where: { type: "geometry", geometry: { type: "Point", coordinates: lonLat } },
            } as Partial<import("@/types/internal-models").NScenarioEvent> as any);
            toast.success("Event created");
          }}
          onCopyCoordinates={(lonLat) => {
            navigator.clipboard.writeText(`${lonLat[1].toFixed(5)}, ${lonLat[0].toFixed(5)}`);
            toast.success("Coordinates copied");
          }}
        />
      )}

      {/* ======== MODALS ======== */}
      <SymbolPickerModal
        open={symbolPickerOpen}
        onOpenChange={setSymbolPickerOpen}
        initialSidc={symbolPickerTarget ? (unitMap[symbolPickerTarget]?.sidc || "10031000000000000000") : "10031000000000000000"}
        onSelect={(sidc) => {
          if (symbolPickerTarget) {
            updateUnit(symbolPickerTarget, { sidc });
          }
        }}
      />

      {/* Command palette (Ctrl+K) */}
      <CommandPalette
        onSelectUnit={(id) => {
          setSelectedUnits([id]);
          setDetailUnitId(id);
          setDetailFeatureId(null);
        }}
        onSelectEvent={(id) => {
          store.goToScenarioEvent(id);
          setDetailUnitId(null);
          setDetailFeatureId(null);
          setDetailEventId(id);
        }}
        onSelectPlace={(coords, extent) => {
          if (!mapRef) return;
          const view = mapRef.getView();
          if (extent) {
            const mapExtent = transformExtent(
              [extent[0], extent[1], extent[2], extent[3]],
              "EPSG:4326",
              "EPSG:3857",
            );
            view.fit(mapExtent, { maxZoom: 15, duration: 900 });
          } else {
            view.animate({ center: fromLonLat(coords), zoom: 15, duration: 900 });
          }
        }}
        onSave={onSave}
        onExportJson={() => downloadAsJson(getExportState())}
      />
    </div>
  );
}
