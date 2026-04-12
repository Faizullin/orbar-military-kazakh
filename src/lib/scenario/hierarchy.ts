/**
 * Timed hierarchy projection system.
 *
 * Allows units to change parent at specific timestamps (e.g., a brigade
 * reassigned to a different division mid-operation). Uses bucket caching
 * to avoid redundant recomputation.
 *
 * Ported from orbat-mapper's scenariostore/hierarchy.ts.
 */
import type { DropTarget, EntityId } from "@/types/base";
import type { NSide, NSideGroup, NUnit } from "@/types/internal-models";
import { invalidateUnitStyle } from "@/lib/geo/unit-styles";
import { setSid } from "@/symbology/helpers";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The state shape this module operates on (subset of ScenarioDataState). */
export interface HierarchyState {
  unitMap: Record<EntityId, NUnit>;
  sideMap: Record<EntityId, NSide>;
  sideGroupMap: Record<EntityId, NSideGroup>;
  sides: EntityId[];
  hierarchyChangeTimestamps: number[];
  hierarchyStateVersion: number;
  hierarchyProjectionVersion: number;
  hierarchyProjectionBucket: number;
  isMapStylesDirty?: boolean;
}

type HierarchyParent = NSide | NSideGroup | NUnit;

type TimedHierarchyEntry = {
  unitId: EntityId;
  stateIndex: number;
  t: number;
  hierarchy: {
    targetId: EntityId;
    placement: DropTarget;
    parentId?: EntityId;
  };
};

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function getEntityById(id: EntityId, state: HierarchyState): HierarchyParent | undefined {
  if (id in state.unitMap) return state.unitMap[id];
  if (id in state.sideGroupMap) return state.sideGroupMap[id];
  if (id in state.sideMap) return state.sideMap[id];
  return undefined;
}

function getEffectiveParent(
  unit: NUnit,
  state: HierarchyState,
): HierarchyParent | undefined {
  return getEntityById(unit._pid, state);
}

function getContextFromParent(
  parent: HierarchyParent,
  state: HierarchyState,
): { side: NSide; sideGroup?: NSideGroup } | null {
  // parent is a Side
  if ("groups" in parent && !("sidc" in parent)) {
    return { side: parent as NSide };
  }
  // parent is a SideGroup
  if (!("sidc" in parent) && "_pid" in parent) {
    const group = parent as NSideGroup;
    const side = state.sideMap[group._pid];
    return side ? { side, sideGroup: group } : null;
  }
  // parent is a Unit
  const unit = parent as NUnit;
  const side = state.sideMap[unit._sid];
  if (!side) return null;
  const sideGroup = unit._gid ? state.sideGroupMap[unit._gid] : undefined;
  return { side, sideGroup };
}

function syncProjectedUnitSidc(unit: NUnit, side: NSide): boolean {
  const previousSidc = unit._state?.sidc ?? unit.sidc;
  const projectedSidc = setSid(previousSidc, side.standardIdentity);
  if (projectedSidc === previousSidc) return false;

  unit._state = {
    t: unit._state?.t ?? Number.MIN_SAFE_INTEGER,
    ...(unit._state ?? {}),
    sidc: projectedSidc,
    symbolRotation: unit._state?.symbolRotation ?? 0,
    type: unit._state?.type ?? "initial",
  };

  if (unit._ikey) {
    invalidateUnitStyle(unit._ikey);
    unit._ikey = undefined;
  }
  invalidateUnitStyle(unit.id);
  return true;
}

function setSubtreeContext(
  unitId: EntityId,
  parentId: EntityId,
  side: NSide,
  sideGroup: NSideGroup | undefined,
  state: HierarchyState,
) {
  const unit = state.unitMap[unitId];
  if (!unit) return;
  const previousSideId = unit._sid;
  const previousGroupId = unit._gid;
  unit._pid = parentId;
  unit._sid = side.id;
  unit._gid = sideGroup?.id;
  if (previousSideId !== side.id || previousGroupId !== sideGroup?.id) {
    if (unit._ikey) {
      invalidateUnitStyle(unit._ikey);
      unit._ikey = undefined;
    }
    invalidateUnitStyle(unit.id);
    state.isMapStylesDirty = true;
  }
  if (syncProjectedUnitSidc(unit, side)) {
    state.isMapStylesDirty = true;
  }
  unit.subUnits.forEach((childId) =>
    setSubtreeContext(childId, unit.id, side, sideGroup, state),
  );
}

function isDescendant(
  possibleDescendantId: EntityId,
  ancestorId: EntityId,
  state: HierarchyState,
): boolean {
  const stack = [...(state.unitMap[ancestorId]?.subUnits ?? [])];
  while (stack.length) {
    const currentId = stack.pop()!;
    if (currentId === possibleDescendantId) return true;
    const current = state.unitMap[currentId];
    if (current) stack.push(...current.subUnits);
  }
  return false;
}

function removeFromParent(unit: NUnit, state: HierarchyState) {
  const parent = getEffectiveParent(unit, state);
  if (!parent) return;
  const idx = parent.subUnits.indexOf(unit.id);
  if (idx >= 0) parent.subUnits.splice(idx, 1);
}

function resolveTimedMoveDestination(
  targetId: EntityId,
  placement: DropTarget,
  state: HierarchyState,
  parentId?: EntityId,
): { parent: HierarchyParent; index: number } | null {
  const target = getEntityById(targetId, state);

  if (!target) {
    if (!parentId) return null;
    const fallbackParent = getEntityById(parentId, state);
    if (!fallbackParent) return null;
    return { parent: fallbackParent, index: fallbackParent.subUnits.length };
  }

  if (placement === "on") {
    return { parent: target, index: target.subUnits.length };
  }

  if (!("sidc" in target)) return null;
  const parent = getEntityById(parentId ?? (target as NUnit)._pid, state);
  if (!parent) return null;
  const index = parent.subUnits.indexOf(target.id);
  if (index < 0) return { parent, index: parent.subUnits.length };
  return { parent, index: placement === "below" ? index + 1 : index };
}

function applyTimedHierarchyMove(entry: TimedHierarchyEntry, state: HierarchyState) {
  const unit = state.unitMap[entry.unitId];
  if (!unit) return;

  if (entry.hierarchy.targetId === unit.id) return;
  if (isDescendant(entry.hierarchy.targetId, unit.id, state)) return;

  const destination = resolveTimedMoveDestination(
    entry.hierarchy.targetId,
    entry.hierarchy.placement,
    state,
    entry.hierarchy.parentId,
  );
  if (!destination) return;

  const context = getContextFromParent(destination.parent, state);
  if (!context) return;

  removeFromParent(unit, state);
  const boundedIndex = Math.max(
    0,
    Math.min(destination.index, destination.parent.subUnits.length),
  );
  destination.parent.subUnits.splice(boundedIndex, 0, unit.id);
  setSubtreeContext(unit.id, destination.parent.id, context.side, context.sideGroup, state);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Reset all units/sides/groups to their base hierarchy (before timed moves). */
export function resetEffectiveHierarchy(state: HierarchyState) {
  for (const side of Object.values(state.sideMap)) {
    side.subUnits = [...(side._baseSubUnits ?? side.subUnits)];
  }
  for (const group of Object.values(state.sideGroupMap)) {
    group.subUnits = [...(group._baseSubUnits ?? group.subUnits)];
  }
  for (const unit of Object.values(state.unitMap)) {
    unit._pid = unit._basePid ?? unit._pid;
    unit.subUnits = [...(unit._baseSubUnits ?? unit.subUnits)];
  }

  // Re-derive context for every unit in the base hierarchy
  for (const sideId of state.sides) {
    const side = state.sideMap[sideId];
    if (!side) continue;
    for (const groupId of side.groups) {
      const sideGroup = state.sideGroupMap[groupId];
      if (!sideGroup) continue;
      sideGroup.subUnits.forEach((unitId) =>
        setSubtreeContext(unitId, sideGroup.id, side, sideGroup, state),
      );
    }
    side.subUnits.forEach((unitId) =>
      setSubtreeContext(unitId, side.id, side, undefined, state),
    );
  }
}

/** Collect and apply all timed hierarchy moves up to `timestamp`. */
export function projectTimedHierarchy(state: HierarchyState, timestamp: number) {
  resetEffectiveHierarchy(state);

  const entries: TimedHierarchyEntry[] = [];
  for (const unit of Object.values(state.unitMap)) {
    unit.state?.forEach((stateEntry, stateIndex) => {
      if (stateEntry.hierarchy && stateEntry.t <= timestamp) {
        entries.push({
          unitId: unit.id,
          stateIndex,
          t: stateEntry.t,
          hierarchy: stateEntry.hierarchy,
        });
      }
    });
  }

  entries
    .sort((a, b) =>
      a.t !== b.t
        ? a.t - b.t
        : a.stateIndex !== b.stateIndex
          ? a.stateIndex - b.stateIndex
          : `${a.unitId}`.localeCompare(`${b.unitId}`),
    )
    .forEach((entry) => applyTimedHierarchyMove(entry, state));
}

/** Collect all timestamps where hierarchy changes occur, sorted ascending. */
export function collectHierarchyChangeTimestamps(state: HierarchyState): number[] {
  const timestamps: number[] = [];
  for (const unit of Object.values(state.unitMap)) {
    unit.state?.forEach((stateEntry) => {
      if (stateEntry.hierarchy) timestamps.push(stateEntry.t);
    });
  }
  return timestamps.sort((a, b) => a - b);
}

/** Refresh cached hierarchy metadata (timestamps + version counter). */
export function refreshHierarchyTimelineMetadata(state: HierarchyState) {
  state.hierarchyChangeTimestamps = collectHierarchyChangeTimestamps(state);
  state.hierarchyStateVersion += 1;
}

/** Binary search: which "bucket" does `timestamp` fall into? */
export function getHierarchyProjectionBucket(
  timestamps: number[],
  timestamp: number,
): number {
  let low = 0;
  let high = timestamps.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (timestamps[mid] <= timestamp) low = mid + 1;
    else high = mid;
  }
  return low;
}

/**
 * Sync the effective hierarchy to match `timestamp`, using bucket caching
 * to skip recomputation when the timestamp is in the same bucket.
 */
export function syncTimedHierarchyProjection(
  state: HierarchyState,
  timestamp: number,
  { force = false }: { force?: boolean } = {},
): boolean {
  const nextBucket = getHierarchyProjectionBucket(
    state.hierarchyChangeTimestamps,
    timestamp,
  );

  if (
    !force &&
    state.hierarchyProjectionVersion === state.hierarchyStateVersion &&
    state.hierarchyProjectionBucket === nextBucket
  ) {
    // Same bucket — just sync SIDC projections
    for (const unit of Object.values(state.unitMap)) {
      const side = state.sideMap[unit._sid];
      if (side) syncProjectedUnitSidc(unit, side);
    }
    return false;
  }

  projectTimedHierarchy(state, timestamp);
  state.hierarchyProjectionVersion = state.hierarchyStateVersion;
  state.hierarchyProjectionBucket = nextBucket;
  return true;
}
