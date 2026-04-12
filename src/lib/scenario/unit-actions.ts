/**
 * Unit CRUD actions — add, delete, move, clone units in the ORBAT.
 *
 * Operates on the Zustand store via its `update()` / `groupUpdate()` methods.
 */
import { nanoid } from "nanoid";
import { klona } from "klona";
import type { EntityId } from "@/types/base";
import type { NUnit, NSide, NSideGroup } from "@/types/internal-models";
import type { ScenarioDataState, ActionLabel } from "@/store/use-scenario-store";
import type { MetaEntry } from "@/lib/immer-store";
import type { SidValue } from "@/symbology/values";

type UpdateFn = (
  updater: (draft: ScenarioDataState) => void,
  meta?: MetaEntry<ActionLabel>,
) => void;

type GroupUpdateFn = (
  updates: () => void,
  meta?: MetaEntry<ActionLabel>,
) => void;

type GetStateFn = () => ScenarioDataState;

export function createUnitActions(
  update: UpdateFn,
  _groupUpdate: GroupUpdateFn,
  getState: GetStateFn,
) {
  // ---- Side CRUD ----

  function addSide(data: { name: string; standardIdentity: SidValue }): EntityId {
    const id = nanoid();
    const groupId = nanoid();
    update(
      (s) => {
        s.sideMap[id] = {
          id,
          name: data.name,
          standardIdentity: data.standardIdentity,
          groups: [groupId],
          subUnits: [],
        } as NSide;
        s.sideGroupMap[groupId] = {
          id: groupId,
          name: "Units",
          subUnits: [],
          _pid: id,
        } as NSideGroup;
        s.sides.push(id);
      },
      { label: "addSide", value: id },
    );
    return id;
  }

  function deleteSide(sideId: EntityId) {
    update(
      (s) => {
        const side = s.sideMap[sideId];
        if (!side) return;
        // Delete all groups and their units
        for (const gid of side.groups) {
          const group = s.sideGroupMap[gid];
          if (group) {
            deleteSubtree(group.subUnits, s);
            delete s.sideGroupMap[gid];
          }
        }
        // Delete direct sub-units
        deleteSubtree(side.subUnits, s);
        delete s.sideMap[sideId];
        s.sides = s.sides.filter((id) => id !== sideId);
      },
      { label: "deleteSide", value: sideId },
    );
  }

  // ---- Side Group CRUD ----

  function addSideGroup(sideId: EntityId, name = "New Group"): EntityId {
    const id = nanoid();
    update(
      (s) => {
        const side = s.sideMap[sideId];
        if (!side) return;
        s.sideGroupMap[id] = {
          id,
          name,
          subUnits: [],
          _pid: sideId,
        } as NSideGroup;
        side.groups.push(id);
      },
      { label: "addSideGroup", value: id },
    );
    return id;
  }

  // ---- Unit CRUD ----

  function addUnit(
    parentId: EntityId,
    data: Partial<NUnit> & { name: string; sidc: string },
  ): EntityId {
    const id = nanoid();
    const state = getState();

    // Resolve side and group from parent
    let sid: EntityId;
    let gid: EntityId | undefined;
    if (parentId in state.sideMap) {
      sid = parentId;
    } else if (parentId in state.sideGroupMap) {
      sid = state.sideGroupMap[parentId]._pid;
      gid = parentId;
    } else if (parentId in state.unitMap) {
      sid = state.unitMap[parentId]._sid;
      gid = state.unitMap[parentId]._gid;
    } else {
      return id; // Invalid parent
    }

    update(
      (s) => {
        s.unitMap[id] = {
          ...data,
          id,
          subUnits: [],
          _pid: parentId,
          _sid: sid,
          _gid: gid,
        } as NUnit;

        // Add to parent's subUnits
        const parent =
          s.unitMap[parentId] ??
          s.sideGroupMap[parentId] ??
          s.sideMap[parentId];
        if (parent) {
          parent.subUnits.push(id);
        }
      },
      { label: "addUnit", value: id },
    );
    return id;
  }

  function deleteUnit(unitId: EntityId) {
    update(
      (s) => {
        const unit = s.unitMap[unitId];
        if (!unit) return;

        // Remove from parent
        const parent =
          s.unitMap[unit._pid] ??
          s.sideGroupMap[unit._pid] ??
          s.sideMap[unit._pid];
        if (parent) {
          const idx = parent.subUnits.indexOf(unitId);
          if (idx >= 0) parent.subUnits.splice(idx, 1);
        }

        // Delete subtree
        deleteSubtree([unitId], s);
      },
      { label: "deleteUnit", value: unitId },
    );
  }

  function cloneUnit(
    unitId: EntityId,
    options: { includeSubordinates?: boolean; includeState?: boolean } = {},
  ): EntityId | null {
    const state = getState();
    const unit = state.unitMap[unitId];
    if (!unit) return null;

    const newId = nanoid();
    update(
      (s) => {
        const cloned: NUnit = {
          ...klona(unit),
          id: newId,
          name: `${unit.name} (copy)`,
          subUnits: [],
          _isOpen: undefined,
        };

        if (!options.includeState) {
          cloned.state = [];
          cloned._state = null;
        } else if (cloned.state) {
          cloned.state = cloned.state.map((st) => ({ ...st, id: nanoid() }));
        }

        s.unitMap[newId] = cloned;

        // Add after original in parent
        const parent =
          s.unitMap[unit._pid] ??
          s.sideGroupMap[unit._pid] ??
          s.sideMap[unit._pid];
        if (parent) {
          const idx = parent.subUnits.indexOf(unitId);
          parent.subUnits.splice(idx + 1, 0, newId);
        }

        // Recursively clone subordinates
        if (options.includeSubordinates) {
          cloneChildren(unitId, newId, s, options.includeState ?? false);
        }
      },
      { label: "addUnit", value: newId },
    );
    return newId;
  }

  function moveUnit(
    unitId: EntityId,
    targetId: EntityId,
    placement: "on" | "above" | "below",
  ) {
    update(
      (s) => {
        const unit = s.unitMap[unitId];
        if (!unit) return;
        if (unitId === targetId) return;

        // Remove from current parent
        const currentParent =
          s.unitMap[unit._pid] ??
          s.sideGroupMap[unit._pid] ??
          s.sideMap[unit._pid];
        if (currentParent) {
          const idx = currentParent.subUnits.indexOf(unitId);
          if (idx >= 0) currentParent.subUnits.splice(idx, 1);
        }

        if (placement === "on") {
          // Move as child of target
          const target =
            s.unitMap[targetId] ??
            s.sideGroupMap[targetId] ??
            s.sideMap[targetId];
          if (target) {
            target.subUnits.push(unitId);
            unit._pid = targetId;
            // Update side/group context
            if (s.unitMap[targetId]) {
              unit._sid = s.unitMap[targetId]._sid;
              unit._gid = s.unitMap[targetId]._gid;
            } else if (s.sideGroupMap[targetId]) {
              unit._sid = s.sideGroupMap[targetId]._pid;
              unit._gid = targetId;
            } else if (s.sideMap[targetId]) {
              unit._sid = targetId;
              unit._gid = undefined;
            }
          }
        } else {
          // Move above/below target unit
          const targetUnit = s.unitMap[targetId];
          if (!targetUnit) return;
          const targetParent =
            s.unitMap[targetUnit._pid] ??
            s.sideGroupMap[targetUnit._pid] ??
            s.sideMap[targetUnit._pid];
          if (!targetParent) return;
          const idx = targetParent.subUnits.indexOf(targetId);
          const insertIdx = placement === "below" ? idx + 1 : idx;
          targetParent.subUnits.splice(insertIdx, 0, unitId);
          unit._pid = targetUnit._pid;
          unit._sid = targetUnit._sid;
          unit._gid = targetUnit._gid;
        }
      },
      { label: "moveUnit", value: unitId },
    );
  }

  function moveUnitUp(unitId: EntityId) {
    update((s) => {
      const unit = s.unitMap[unitId];
      if (!unit) return;
      const parent =
        s.unitMap[unit._pid] ??
        s.sideGroupMap[unit._pid] ??
        s.sideMap[unit._pid];
      if (!parent) return;
      const idx = parent.subUnits.indexOf(unitId);
      if (idx > 0) {
        parent.subUnits.splice(idx, 1);
        parent.subUnits.splice(idx - 1, 0, unitId);
      }
    });
  }

  function moveUnitDown(unitId: EntityId) {
    update((s) => {
      const unit = s.unitMap[unitId];
      if (!unit) return;
      const parent =
        s.unitMap[unit._pid] ??
        s.sideGroupMap[unit._pid] ??
        s.sideMap[unit._pid];
      if (!parent) return;
      const idx = parent.subUnits.indexOf(unitId);
      if (idx < parent.subUnits.length - 1) {
        parent.subUnits.splice(idx, 1);
        parent.subUnits.splice(idx + 1, 0, unitId);
      }
    });
  }

  function renameSide(sideId: EntityId, name: string) {
    update(
      (s) => {
        if (s.sideMap[sideId]) s.sideMap[sideId].name = name;
      },
      { label: "updateSide", value: sideId },
    );
  }

  function toggleSideVisibility(sideId: EntityId) {
    update(
      (s) => {
        if (s.sideMap[sideId])
          s.sideMap[sideId].isHidden = !s.sideMap[sideId].isHidden;
      },
      { label: "updateSide", value: sideId },
    );
  }

  function deleteSideGroup(groupId: EntityId) {
    update(
      (s) => {
        const group = s.sideGroupMap[groupId];
        if (!group) return;
        const side = s.sideMap[group._pid];
        if (side) side.groups = side.groups.filter((id) => id !== groupId);
        deleteSubtree(group.subUnits, s);
        delete s.sideGroupMap[groupId];
      },
      { label: "deleteSideGroup", value: groupId },
    );
  }

  function renameSideGroup(groupId: EntityId, name: string) {
    update((s) => {
      if (s.sideGroupMap[groupId]) s.sideGroupMap[groupId].name = name;
    });
  }

  function toggleGroupVisibility(groupId: EntityId) {
    update((s) => {
      if (s.sideGroupMap[groupId])
        s.sideGroupMap[groupId].isHidden = !s.sideGroupMap[groupId].isHidden;
    });
  }

  return {
    addSide,
    deleteSide,
    renameSide,
    toggleSideVisibility,
    addSideGroup,
    deleteSideGroup,
    renameSideGroup,
    toggleGroupVisibility,
    addUnit,
    deleteUnit,
    cloneUnit,
    moveUnit,
    moveUnitUp,
    moveUnitDown,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function deleteSubtree(
  unitIds: EntityId[],
  s: ScenarioDataState,
) {
  const stack = [...unitIds];
  while (stack.length) {
    const id = stack.pop()!;
    const unit = s.unitMap[id];
    if (unit) {
      stack.push(...unit.subUnits);
      delete s.unitMap[id];
    }
  }
}

function cloneChildren(
  sourceParentId: EntityId,
  newParentId: EntityId,
  s: ScenarioDataState,
  includeState: boolean,
) {
  const sourceParent = s.unitMap[sourceParentId];
  if (!sourceParent) return;
  const newParent = s.unitMap[newParentId];
  if (!newParent) return;

  for (const childId of sourceParent.subUnits) {
    const child = s.unitMap[childId];
    if (!child) continue;
    const newChildId = nanoid();
    const cloned: NUnit = {
      ...klona(child),
      id: newChildId,
      _pid: newParentId,
      _sid: newParent._sid,
      _gid: newParent._gid,
      subUnits: [],
    };
    if (!includeState) {
      cloned.state = [];
      cloned._state = null;
    } else if (cloned.state) {
      cloned.state = cloned.state.map((st) => ({ ...st, id: nanoid() }));
    }
    s.unitMap[newChildId] = cloned;
    newParent.subUnits.push(newChildId);
    cloneChildren(childId, newChildId, s, includeState);
  }
}
