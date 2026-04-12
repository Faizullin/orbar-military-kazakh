/**
 * Unit state manipulation actions — add, update, delete timestamped state entries.
 *
 * These operate on the Zustand store via its `update()` method.
 * Ported from orbat-mapper's scenariostore/unitStateManipulations.ts.
 */
import type { EntityId, HistoryAction } from "@/types/base";
import type { NState } from "@/types/internal-models";
import type { State, StateAdd } from "@/types/scenario-models";
import type { Position } from "geojson";
import { nanoid } from "nanoid";
import { klona } from "klona";
import type { ScenarioDataState } from "@/store/use-scenario-store";
import type { MetaEntry } from "@/lib/immer-store";
import type { ActionLabel } from "@/store/use-scenario-store";
import { createInitialState, updateCurrentUnitState } from "./time-engine";
import { refreshHierarchyTimelineMetadata, syncTimedHierarchyProjection } from "./hierarchy";

type UpdateFn = (
  updater: (draft: ScenarioDataState) => void,
  meta?: MetaEntry<ActionLabel>,
) => void;

type GetStateFn = () => ScenarioDataState;

/**
 * Create unit state manipulation actions bound to a store's update/get.
 */
export function createUnitStateActions(update: UpdateFn, getState: GetStateFn) {
  /** Re-derive _state for a unit at the current time and sync hierarchy. */
  function refreshUnitState(unitId: EntityId) {
    const state = getState();
    const unit = state.unitMap[unitId];
    if (!unit) return;
    updateCurrentUnitState(unit, state.currentTime);
    syncTimedHierarchyProjection(state, state.currentTime);
  }

  /** Clear all state entries for a unit, resetting to initial state. */
  function clearUnitState(unitId: EntityId) {
    update(
      (s) => {
        const unit = s.unitMap[unitId];
        if (!unit) return;
        unit.state = [];
        unit._state = createInitialState(unit);
        refreshHierarchyTimelineMetadata(s);
      },
      { label: "deleteUnitState", value: unitId },
    );
    refreshUnitState(unitId);
  }

  /** Add a new timestamped state entry for a unit. Sorted by time. */
  function addUnitStateEntry(unitId: EntityId, newState: StateAdd, merge = false) {
    update(
      (s) => {
        const u = s.unitMap[unitId];
        if (!u) return;

        const entry = klona(newState) as NState;
        entry.id = entry.id || nanoid();
        if (!u.state) u.state = [];

        const t = newState.t;
        for (let i = 0, len = u.state.length; i < len; i++) {
          if (t <= u.state[i].t) {
            if (merge && u.state[i].t === t) {
              // Merge into existing entry at same timestamp
              const { id: _id, t: _t, update: upd, diff, ...rest } = entry;
              Object.assign(u.state[i], rest);
              if (upd) {
                const src = u.state[i]?.update || {};
                u.state[i].update = {
                  equipment: mergeArrayById(src.equipment, upd.equipment),
                  personnel: mergeArrayById(src.personnel, upd.personnel),
                  supplies: mergeArrayById(src.supplies, upd.supplies),
                };
              }
              if (diff) {
                const src = u.state[i]?.diff || {};
                u.state[i].diff = {
                  equipment: mergeArrayById(src.equipment, diff.equipment),
                  personnel: mergeArrayById(src.personnel, diff.personnel),
                  supplies: mergeArrayById(src.supplies, diff.supplies),
                };
              }
            } else {
              u.state.splice(i, 0, entry);
            }
            refreshHierarchyTimelineMetadata(s);
            return;
          }
        }
        u.state.push(entry);
        refreshHierarchyTimelineMetadata(s);
      },
      { label: "addUnitState", value: unitId },
    );
    refreshUnitState(unitId);
  }

  /** Update an existing state entry by index. Re-sorts by time. */
  function updateUnitStateEntry(unitId: EntityId, index: number, data: Partial<State>) {
    update(
      (s) => {
        const unit = s.unitMap[unitId];
        if (!unit?.state?.[index]) return;
        Object.assign(unit.state[index], data);
        unit.state.sort((a, b) => a.t - b.t);
        refreshHierarchyTimelineMetadata(s);
      },
      { label: "updateUnitState", value: unitId },
    );
    refreshUnitState(unitId);
  }

  /** Delete a state entry by index. */
  function deleteUnitStateEntry(unitId: EntityId, index: number) {
    update(
      (s) => {
        const unit = s.unitMap[unitId];
        if (!unit?.state) return;
        unit.state.splice(index, 1);
        refreshHierarchyTimelineMetadata(s);
      },
      { label: "deleteUnitState", value: unitId },
    );
    refreshUnitState(unitId);
  }

  /** Delete a state entry by its unique state ID. */
  function deleteUnitStateEntryByStateId(unitId: EntityId, stateId: EntityId) {
    update((s) => {
      const unit = s.unitMap[unitId];
      if (!unit?.state) return;
      const index = unit.state.findIndex((st) => st.id === stateId);
      if (index >= 0) unit.state.splice(index, 1);
      refreshHierarchyTimelineMetadata(s);
    });
    refreshUnitState(unitId);
  }

  /** Replace all state entries for a unit. */
  function setUnitState(unitId: EntityId, state: NState[]) {
    update((s) => {
      const unit = s.unitMap[unitId];
      if (!unit) return;
      unit.state = state;
      refreshHierarchyTimelineMetadata(s);
    });
    refreshUnitState(unitId);
  }

  /** Add, modify, or remove a waypoint in a state entry's `via` array. */
  function updateUnitStateVia(
    unitId: EntityId,
    action: HistoryAction,
    stateIndex: number,
    elementIndex: number,
    data: Position,
  ) {
    update(
      (s) => {
        const unit = s.unitMap[unitId];
        if (!unit?.state) return;
        const stateElement = unit.state[stateIndex];
        if (!stateElement) return;
        if (!stateElement.via) stateElement.via = [];
        if (action === "add") {
          stateElement.via.splice(elementIndex, 0, data);
        } else if (action === "modify") {
          stateElement.via[elementIndex] = data;
        } else if (action === "remove") {
          stateElement.via.splice(elementIndex, 1);
        }
      },
      { label: "updateUnitState", value: unitId },
    );
  }

  return {
    clearUnitState,
    addUnitStateEntry,
    updateUnitStateEntry,
    deleteUnitStateEntry,
    deleteUnitStateEntryByStateId,
    setUnitState,
    updateUnitStateVia,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Merge two arrays by `id`, with `incoming` overwriting `base` entries. */
function mergeArrayById<T extends { id: string }>(
  base?: T[],
  incoming?: T[],
): T[] | undefined {
  if (!base && !incoming) return undefined;
  if (!base) return incoming;
  if (!incoming) return base;
  const map = new Map<string, T>();
  for (const item of base) map.set(item.id, item);
  for (const item of incoming) map.set(item.id, { ...map.get(item.id)!, ...item });
  return [...map.values()];
}
