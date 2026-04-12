import { create } from "zustand";
import {
  type Scenario,
  type Unit,
  type ScenarioEvent,
} from "@/types/scenario-models";
import {
  type NUnit,
  type NSide,
  type NSideGroup,
  type NScenarioEvent,
  type NScenarioLayer,
  type NScenarioFeature,
  type ScenarioEventUpdate,
} from "@/types/internal-models";
import { type EntityId } from "@/types/base";
import {
  createPatchUpdater,
  type MetaEntry,
  type PatchHistory,
} from "@/lib/immer-store";
import {
  updateCurrentUnitState,
  findNextEventTime,
  findPrevEventTime,
  computeTimeHistogram,
  type TimeHistogramEntry,
} from "@/lib/scenario/time-engine";
import {
  syncTimedHierarchyProjection,
  type HierarchyState,
} from "@/lib/scenario/hierarchy";
import { nanoid } from "nanoid";
import { klona } from "klona";

// ---------------------------------------------------------------------------
// Action labels for undo/redo UI display
// ---------------------------------------------------------------------------
export type ActionLabel =
  | "updateUnit"
  | "updateSide"
  | "addUnit"
  | "deleteUnit"
  | "moveUnit"
  | "addSide"
  | "deleteSide"
  | "addSideGroup"
  | "deleteSideGroup"
  | "addUnitState"
  | "updateUnitState"
  | "deleteUnitState"
  | "addEvent"
  | "updateEvent"
  | "deleteEvent"
  | "addFeature"
  | "updateFeature"
  | "deleteFeature"
  | "addLayer"
  | "deleteLayer"
  | "generic";

// ---------------------------------------------------------------------------
// Scenario data state (what Immer tracks — no Sets, no functions)
// ---------------------------------------------------------------------------
export interface ScenarioDataState extends HierarchyState {
  // Normalized maps
  unitMap: Record<EntityId, NUnit>;
  sideMap: Record<EntityId, NSide>;
  sideGroupMap: Record<EntityId, NSideGroup>;
  eventMap: Record<EntityId, NScenarioEvent>;
  layerMap: Record<EntityId, NScenarioLayer>;
  featureMap: Record<EntityId, NScenarioFeature>;

  // Ordered ID collections
  sides: EntityId[];
  layers: EntityId[];
  events: EntityId[];

  // Scenario metadata
  info: Partial<Scenario>;

  // Temporal state
  currentTime: number;
  playbackSpeed: number;
  isPlaying: boolean;

  // Hierarchy projection (from HierarchyState)
  hierarchyChangeTimestamps: number[];
  hierarchyStateVersion: number;
  hierarchyProjectionVersion: number;
  hierarchyProjectionBucket: number;
  isMapStylesDirty: boolean;

  // Reactivity counters
  unitStateCounter: number;
  featureStateCounter: number;
}

// ---------------------------------------------------------------------------
// Playback configuration
// ---------------------------------------------------------------------------
export interface PlaybackConfig {
  /** Milliseconds of scenario time per second of real time (default: 1_800_000 = 30min/s) */
  playbackSpeed: number;
  isPlaying: boolean;
  /** Loop playback when reaching endMarker */
  playbackLooping: boolean;
  /** Start of playback range (null = scenario start) */
  startMarker: number | null;
  /** End of playback range (null = last event) */
  endMarker: number | null;
}

// ---------------------------------------------------------------------------
// Full store state
// ---------------------------------------------------------------------------
interface ScenarioStore extends ScenarioDataState {
  _history: PatchHistory<ActionLabel>;

  // UI / selection state (not part of undo)
  selectedUnitIds: Set<EntityId>;
  selectedFeatureIds: Set<EntityId>;
  activeEventId: EntityId | null;

  // Playback config
  playbackLooping: boolean;
  startMarker: number | null;
  endMarker: number | null;

  // ---- Core actions ----
  setScenario: (scenario: Scenario) => void;

  /**
   * Full time orchestrator: updates all unit states, syncs hierarchy,
   * updates feature visibility, and marks styles dirty.
   */
  setCurrentTime: (time: number) => void;

  setPlaybackSpeed: (speed: number) => void;
  togglePlayback: () => void;
  setSelectedUnits: (ids: EntityId[]) => void;
  setSelectedFeatures: (ids: EntityId[]) => void;
  setActiveEvent: (id: EntityId | null) => void;
  setPlaybackLooping: (loop: boolean) => void;
  setStartMarker: (time: number | null) => void;
  setEndMarker: (time: number | null) => void;

  // Immer-based mutation
  update: (
    updater: (draft: ScenarioDataState) => void,
    meta?: MetaEntry<ActionLabel>,
    force?: boolean,
  ) => void;
  groupUpdate: (
    updates: () => void,
    meta?: MetaEntry<ActionLabel>,
  ) => void;

  // Convenience unit/side mutators
  updateUnit: (id: EntityId, data: Partial<NUnit>) => void;
  updateSide: (id: EntityId, data: Partial<NSide>) => void;

  // History
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  clearHistory: () => void;

  // ---- Event CRUD ----
  addScenarioEvent: (event: NScenarioEvent | ScenarioEvent) => EntityId;
  updateScenarioEvent: (id: EntityId, data: ScenarioEventUpdate) => void;
  deleteScenarioEvent: (id: EntityId) => void;

  // ---- Event navigation ----
  jumpToNextEvent: () => void;
  jumpToPrevEvent: () => void;
  goToScenarioEvent: (eventOrId: EntityId | NScenarioEvent) => void;
  goToNextScenarioEvent: () => void;
  goToPrevScenarioEvent: () => void;

  // ---- Timeline helpers ----
  computeTimeHistogram: () => { histogram: TimeHistogramEntry[]; max: number };

  // ---- Playback ----
  tick: (delta: number) => void;

  // ---- Layer CRUD ----
  addLayer: (name?: string) => EntityId;
  updateLayer: (id: EntityId, data: Partial<NScenarioLayer>) => void;
  deleteLayer: (id: EntityId) => void;

  // ---- Feature CRUD ----
  addFeature: (feature: NScenarioFeature, layerId: EntityId) => EntityId;
  updateFeature: (id: EntityId, data: Partial<NScenarioFeature>) => void;
  deleteFeature: (id: EntityId) => void;
}

export const useScenarioStore = create<ScenarioStore>((set, get) => {
  // ---- Immer patch updater ----
  const patcher = createPatchUpdater<ScenarioDataState, ActionLabel>(
    () => {
      const s = get();
      return {
        unitMap: s.unitMap,
        sideMap: s.sideMap,
        sideGroupMap: s.sideGroupMap,
        eventMap: s.eventMap,
        layerMap: s.layerMap,
        featureMap: s.featureMap,
        sides: s.sides,
        layers: s.layers,
        events: s.events,
        info: s.info,
        currentTime: s.currentTime,
        playbackSpeed: s.playbackSpeed,
        isPlaying: s.isPlaying,
        hierarchyChangeTimestamps: s.hierarchyChangeTimestamps,
        hierarchyStateVersion: s.hierarchyStateVersion,
        hierarchyProjectionVersion: s.hierarchyProjectionVersion,
        hierarchyProjectionBucket: s.hierarchyProjectionBucket,
        isMapStylesDirty: s.isMapStylesDirty,
        unitStateCounter: s.unitStateCounter,
        featureStateCounter: s.featureStateCounter,
        _history: s._history,
      };
    },
    (partial) => set(partial as Partial<ScenarioStore>),
  );

  // ---- Internal: full time orchestrator logic ----
  function applyTimeUpdate(timestamp: number) {
    const state = get();

    // 1. Update all unit states at the new timestamp
    for (const unit of Object.values(state.unitMap)) {
      updateCurrentUnitState(unit, timestamp, {
        markMapStylesDirty: () => {
          state.isMapStylesDirty = true;
        },
      });
    }

    // 2. Sync timed hierarchy projection
    syncTimedHierarchyProjection(state, timestamp);

    // 3. Update feature visibility based on time windows
    for (const feature of Object.values(state.featureMap)) {
      const meta = feature.meta;
      if (!meta) continue;
      const visibleFromT = meta.visibleFromT ?? Number.MIN_SAFE_INTEGER;
      const visibleUntilT = meta.visibleUntilT ?? Number.MAX_SAFE_INTEGER;
      const wasHidden = (feature as any)._hidden;
      const isHidden =
        timestamp <= visibleFromT ||
        timestamp >= visibleUntilT ||
        !!meta.isHidden;
      if (wasHidden !== isHidden) {
        (feature as any)._hidden = isHidden;
      }
    }

    // 4. Set the new time
    set({ currentTime: timestamp, unitStateCounter: state.unitStateCounter + 1 });
  }

  return {
    // ---- Initial data state ----
    unitMap: {},
    sideMap: {},
    sideGroupMap: {},
    eventMap: {},
    layerMap: {},
    featureMap: {},
    sides: [],
    layers: [],
    events: [],
    info: {},
    currentTime: 0,
    playbackSpeed: 1_800_000, // 30 minutes of scenario time per second
    isPlaying: false,
    hierarchyChangeTimestamps: [],
    hierarchyStateVersion: 0,
    hierarchyProjectionVersion: -1,
    hierarchyProjectionBucket: -1,
    isMapStylesDirty: false,
    unitStateCounter: 0,
    featureStateCounter: 0,

    // ---- History ----
    _history: { past: [], future: [] },

    // ---- UI / selection ----
    selectedUnitIds: new Set<EntityId>(),
    selectedFeatureIds: new Set<EntityId>(),
    activeEventId: null,

    // ---- Playback config ----
    playbackLooping: false,
    startMarker: null,
    endMarker: null,

    // ---- Scenario loading ----
    setScenario: (scenario: Scenario) => {
      // ---- Validate top-level structure ----
      if (!scenario || typeof scenario !== "object") {
        throw new Error("setScenario: scenario must be a non-null object");
      }
      if (!Array.isArray(scenario.sides)) {
        throw new Error("setScenario: scenario.sides must be an array");
      }

      const unitMap: Record<EntityId, NUnit> = {};
      const sideMap: Record<EntityId, NSide> = {};
      const sideGroupMap: Record<EntityId, NSideGroup> = {};
      const eventMap: Record<EntityId, NScenarioEvent> = {};

      const walk = (u: Unit, pid: EntityId, sid: EntityId, gid?: EntityId) => {
        if (!u.id) throw new Error(`setScenario: unit missing id under parent ${pid}`);
        const id = u.id;
        const children = Array.isArray(u.subUnits) ? u.subUnits : [];
        const nUnit: NUnit = {
          ...u,
          subUnits: children.map((su: Unit) => {
            if (!su.id) throw new Error(`setScenario: subUnit missing id in unit ${id}`);
            return su.id;
          }),
          _pid: pid,
          _sid: sid,
          _gid: gid,
        } as NUnit;
        unitMap[id] = nUnit;
        for (const su of children) {
          walk(su, id, sid, gid);
        }
      };

      const sideIds = scenario.sides.map((side) => {
        if (!side.id) throw new Error("setScenario: side missing id");
        const sid = side.id;

        if (!Array.isArray(side.groups)) {
          throw new Error(`setScenario: side "${side.name}" (${sid}) has no groups array`);
        }

        const directUnits = Array.isArray(side.subUnits) ? side.subUnits : [];

        sideMap[sid] = {
          ...side,
          groups: side.groups.map((g) => {
            if (!g.id) throw new Error(`setScenario: group missing id in side ${sid}`);
            return g.id;
          }),
          subUnits: directUnits.map((u) => u.id),
        } as NSide;

        for (const group of side.groups) {
          const gid = group.id;
          const groupUnits = Array.isArray(group.subUnits) ? group.subUnits : [];
          sideGroupMap[gid] = {
            ...group,
            _pid: sid,
            subUnits: groupUnits.map((u: Unit) => {
              if (!u.id) throw new Error(`setScenario: unit missing id in group ${gid}`);
              return u.id;
            }),
          } as NSideGroup;
          for (const u of groupUnits) {
            walk(u as Unit, gid, sid, gid);
          }
        }

        for (const u of directUnits) {
          walk(u, sid, sid);
        }
        return sid;
      });

      // Events are optional (a scenario can have zero events)
      const eventIds = Array.isArray(scenario.events)
        ? scenario.events.map((e) => {
            const id = e.id ?? nanoid();
            eventMap[id] = {
              ...e,
              id,
              _type: "scenario",
            } as NScenarioEvent;
            return id;
          })
        : [];

      // Normalize feature layers (support both "layers" and "layerStack" keys)
      const layerMap: Record<EntityId, NScenarioLayer> = {};
      const featureMap: Record<EntityId, NScenarioFeature> = {};
      const layerIds: EntityId[] = [];

      const rawLayers =
        (scenario as any).layers ?? (scenario as any).layerStack ?? [];
      if (Array.isArray(rawLayers)) {
        for (const layer of rawLayers) {
          if (!layer || !layer.id) {
            console.warn("setScenario: skipping layer with missing id");
            continue;
          }
          const lid = layer.id as EntityId;
          const featureIds: EntityId[] = [];

          // Features can be in "features" or "items" depending on format version
          const rawFeatures: any[] = [
            ...(Array.isArray(layer.features) ? layer.features : []),
            ...(Array.isArray(layer.items) ? layer.items : []),
          ];

          for (const feature of rawFeatures) {
            if (!feature || !feature.id) {
              console.warn(`setScenario: skipping feature with missing id in layer ${lid}`);
              continue;
            }
            const fid = feature.id as EntityId;
            featureMap[fid] = { ...feature, _pid: lid } as NScenarioFeature;
            featureIds.push(fid);
          }

          layerMap[lid] = {
            ...layer,
            features: featureIds,
            _isOpen: false,
          } as NScenarioLayer;
          layerIds.push(lid);
        }
      }

      const startTime = scenario.startTime ?? 0;

      set({
        sideMap,
        sideGroupMap,
        unitMap,
        eventMap,
        layerMap,
        featureMap,
        sides: sideIds,
        layers: layerIds,
        events: eventIds,
        info: scenario,
        currentTime: startTime,
        hierarchyChangeTimestamps: [],
        hierarchyStateVersion: 0,
        hierarchyProjectionVersion: -1,
        hierarchyProjectionBucket: -1,
        isMapStylesDirty: false,
        unitStateCounter: 0,
        featureStateCounter: 0,
        _history: { past: [], future: [] },
      });

      // Compute initial unit states at start time
      applyTimeUpdate(startTime);
    },

    // ---- Time orchestrator ----
    setCurrentTime: (time: number) => {
      applyTimeUpdate(time);
    },

    // ---- Simple setters ----
    setPlaybackSpeed: (speed: number) => set({ playbackSpeed: speed }),
    togglePlayback: () =>
      set((state) => ({ isPlaying: !state.isPlaying })),
    setSelectedUnits: (ids: EntityId[]) =>
      set({ selectedUnitIds: new Set(ids) }),
    setSelectedFeatures: (ids: EntityId[]) =>
      set({ selectedFeatureIds: new Set(ids) }),
    setActiveEvent: (id: EntityId | null) => set({ activeEventId: id }),
    setPlaybackLooping: (loop: boolean) => set({ playbackLooping: loop }),
    setStartMarker: (time: number | null) => set({ startMarker: time }),
    setEndMarker: (time: number | null) => set({ endMarker: time }),

    // ---- Immer update ----
    update: patcher.update,
    groupUpdate: patcher.groupUpdate,

    // ---- Convenience mutators ----
    updateUnit: (id: EntityId, data: Partial<NUnit>) => {
      patcher.update(
        (draft) => {
          if (draft.unitMap[id]) {
            Object.assign(draft.unitMap[id], data);
          }
        },
        { label: "updateUnit", value: id },
      );
    },

    updateSide: (id: EntityId, data: Partial<NSide>) => {
      patcher.update(
        (draft) => {
          if (draft.sideMap[id]) {
            Object.assign(draft.sideMap[id], data);
          }
        },
        { label: "updateSide", value: id },
      );
    },

    // ---- History ----
    undo: () => {
      patcher.undo();
    },
    redo: () => {
      patcher.redo();
    },
    canUndo: patcher.canUndo,
    canRedo: patcher.canRedo,
    clearHistory: patcher.clearHistory,

    // ---- Event CRUD ----
    addScenarioEvent: (event: NScenarioEvent | ScenarioEvent): EntityId => {
      const newEvent = klona(event) as NScenarioEvent;
      if (!newEvent.id) newEvent.id = nanoid();
      if (!newEvent._type) newEvent._type = "scenario";
      patcher.update(
        (s) => {
          s.events.push(newEvent.id);
          s.eventMap[newEvent.id] = newEvent;
          s.events.sort(
            (a, b) => s.eventMap[a].startTime - s.eventMap[b].startTime,
          );
        },
        { label: "addEvent", value: newEvent.id },
      );
      return newEvent.id;
    },

    updateScenarioEvent: (id: EntityId, data: ScenarioEventUpdate) => {
      patcher.update(
        (s) => {
          const e = s.eventMap[id];
          if (!e) return;
          Object.assign(e, data);
          if ("startTime" in data) {
            s.events.sort(
              (a, b) => s.eventMap[a].startTime - s.eventMap[b].startTime,
            );
          }
        },
        { label: "updateEvent", value: id },
      );
    },

    deleteScenarioEvent: (id: EntityId) => {
      patcher.update(
        (s) => {
          s.events = s.events.filter((e) => e !== id);
          delete s.eventMap[id];
        },
        { label: "deleteEvent", value: id },
      );
    },

    // ---- Event navigation ----
    jumpToNextEvent: () => {
      const { unitMap, currentTime } = get();
      const next = findNextEventTime(unitMap, currentTime);
      if (next !== null) applyTimeUpdate(next);
    },

    jumpToPrevEvent: () => {
      const { unitMap, currentTime } = get();
      const prev = findPrevEventTime(unitMap, currentTime);
      if (prev !== null) applyTimeUpdate(prev);
    },

    goToScenarioEvent: (eventOrId: EntityId | NScenarioEvent) => {
      const state = get();
      const event =
        typeof eventOrId === "string"
          ? state.eventMap[eventOrId]
          : eventOrId;
      if (event) {
        applyTimeUpdate(event.startTime);
        set({ activeEventId: event.id });
      }
    },

    goToNextScenarioEvent: () => {
      const state = get();
      const nextId = state.events.find(
        (id) => state.eventMap[id].startTime > state.currentTime,
      );
      if (nextId) {
        applyTimeUpdate(state.eventMap[nextId].startTime);
        set({ activeEventId: nextId });
      }
    },

    goToPrevScenarioEvent: () => {
      const state = get();
      const prevId = [...state.events]
        .reverse()
        .find((id) => state.eventMap[id].startTime < state.currentTime);
      if (prevId) {
        applyTimeUpdate(state.eventMap[prevId].startTime);
        set({ activeEventId: prevId });
      }
    },

    // ---- Timeline helpers ----
    computeTimeHistogram: () => {
      const { unitMap, featureMap } = get();
      return computeTimeHistogram(unitMap, featureMap);
    },

    // ---- Layer CRUD ----
    addLayer: (name = "New Layer") => {
      const id = nanoid();
      patcher.update(
        (s: ScenarioDataState) => {
          s.layerMap[id] = { id, name, features: [], _isOpen: true };
          s.layers.push(id);
        },
        { label: "addLayer", value: id },
      );
      return id;
    },

    updateLayer: (id, data) => {
      patcher.update((s: ScenarioDataState) => {
        if (s.layerMap[id]) Object.assign(s.layerMap[id], data);
      });
    },

    deleteLayer: (id) => {
      patcher.update(
        (s: ScenarioDataState) => {
          const layer = s.layerMap[id];
          if (!layer) return;
          for (const fid of layer.features) delete s.featureMap[fid];
          delete s.layerMap[id];
          s.layers = s.layers.filter((lid: EntityId) => lid !== id);
        },
        { label: "deleteLayer", value: id },
      );
    },

    // ---- Feature CRUD ----
    addFeature: (feature: NScenarioFeature, layerId: EntityId) => {
      const id = feature.id ? String(feature.id) : nanoid();
      patcher.update(
        (s: ScenarioDataState) => {
          const f = { ...feature, id, _pid: layerId };
          s.featureMap[id] = f;
          const layer = s.layerMap[layerId];
          if (layer) layer.features.push(id);
          s.featureStateCounter++;
        },
        { label: "addFeature", value: id },
      );
      return id;
    },

    updateFeature: (id, data) => {
      patcher.update(
        (s: ScenarioDataState) => {
          if (s.featureMap[id]) Object.assign(s.featureMap[id], data);
          s.featureStateCounter++;
        },
        { label: "updateFeature", value: id },
      );
    },

    deleteFeature: (id) => {
      patcher.update(
        (s: ScenarioDataState) => {
          const feature = s.featureMap[id];
          if (!feature) return;
          const layer = s.layerMap[feature._pid];
          if (layer) {
            layer.features = layer.features.filter((fid) => fid !== id);
          }
          delete s.featureMap[id];
          s.featureStateCounter++;
        },
        { label: "deleteFeature", value: id },
      );
    },

    // ---- Playback ----
    tick: (delta: number) => {
      const {
        isPlaying,
        currentTime,
        playbackSpeed,
        playbackLooping,
        startMarker,
        endMarker,
      } = get();
      if (!isPlaying) return;

      let newTime = currentTime + delta * playbackSpeed;

      // Clamp to end marker
      if (endMarker !== null && newTime >= endMarker) {
        if (playbackLooping && startMarker !== null) {
          newTime = startMarker;
        } else {
          newTime = endMarker;
          set({ isPlaying: false });
        }
      }

      applyTimeUpdate(newTime);
    },
  };
});
