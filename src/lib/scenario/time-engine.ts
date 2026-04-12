/**
 * Time engine — computes a unit's effective state at any timestamp.
 *
 * Pure functions with no framework dependencies. Ported from orbat-mapper's
 * scenariostore/time.ts.
 */
import turfLength from "@turf/length";
import turfAlong from "@turf/along";
import { lineString } from "@turf/helpers";
import { klona } from "klona";
import type { CurrentState } from "@/types/scenario-models";
import type { NUnit } from "@/types/internal-models";
import { invalidateUnitStyle } from "@/lib/geo/unit-styles";

// ---------------------------------------------------------------------------
// Initial state
// ---------------------------------------------------------------------------

/**
 * Build the "time = −∞" baseline state from a unit's root properties.
 * Returns null if the unit has no location or resource data at all.
 */
export function createInitialState(unit: NUnit): CurrentState | null {
  if (
    unit.location ||
    unit.reinforcedStatus !== undefined ||
    unit.equipment?.length ||
    unit.personnel?.length ||
    unit.supplies?.length
  ) {
    return {
      t: Number.MIN_SAFE_INTEGER,
      location: unit.location,
      type: "initial",
      sidc: unit.sidc,
      symbolRotation: 0,
      reinforcedStatus: unit.reinforcedStatus,
      equipment: klona(unit.equipment),
      personnel: klona(unit.personnel),
      supplies: klona(unit.supplies),
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Core: compute state at a given timestamp
// ---------------------------------------------------------------------------

export interface UpdateUnitStateOptions {
  /** Callback to mark map styles as needing a refresh. */
  markMapStylesDirty?: () => void;
}

/**
 * Walk the unit's `state[]` array and compute the effective state at `timestamp`.
 *
 * Handles:
 * - Equipment / personnel / supply **update** (full replace) and **diff** (delta)
 * - Property merging (sidc, location, status, textAmplifiers, etc.)
 * - **Location interpolation** via Turf.js when between two state entries
 * - Style cache invalidation when visual properties change
 *
 * Mutates `unit._state` and `unit._ikey` in place.
 */
export function updateCurrentUnitState(
  unit: NUnit,
  timestamp: number,
  options: UpdateUnitStateOptions = {},
) {
  if (!unit.state || !unit.state.length) {
    if (!unit._state) {
      unit._state = createInitialState(unit);
    }
    return;
  }

  let currentState = createInitialState(unit);

  for (const s of unit.state) {
    if (s.t <= timestamp) {
      const { diff, update, ...rest } = s;

      // ---------- update (replace) ----------
      if (update?.equipment && currentState?.equipment) {
        for (const e of update.equipment) {
          const idx = currentState.equipment.findIndex((ee) => ee.id === e.id);
          if (idx !== -1) {
            currentState.equipment[idx] = { ...currentState.equipment[idx], ...e };
          }
        }
      }
      if (update?.personnel && currentState?.personnel) {
        for (const p of update.personnel) {
          const idx = currentState.personnel.findIndex((pp) => pp.id === p.id);
          if (idx !== -1) {
            currentState.personnel[idx] = { ...currentState.personnel[idx], ...p };
          }
        }
      }
      if (update?.supplies && currentState?.supplies) {
        for (const p of update.supplies) {
          const idx = currentState.supplies.findIndex((pp) => pp.id === p.id);
          if (idx !== -1) {
            currentState.supplies[idx] = { ...currentState.supplies[idx], ...p };
          }
        }
      }

      // ---------- diff (delta) ----------
      if (diff?.equipment && currentState?.equipment) {
        for (const e of diff.equipment) {
          const idx = currentState.equipment.findIndex((ee) => ee.id === e.id);
          if (idx !== -1) {
            const eq = currentState.equipment[idx];
            const onHand = (eq?.onHand ?? eq.count) + (e.onHand ?? 0);
            currentState.equipment[idx] = { ...currentState.equipment[idx], onHand };
          }
        }
      }
      if (diff?.personnel && currentState?.personnel) {
        for (const p of diff.personnel) {
          const idx = currentState.personnel.findIndex((pp) => pp.id === p.id);
          if (idx !== -1) {
            const pe = currentState.personnel[idx];
            const onHand = (pe?.onHand ?? pe.count) + (p.onHand ?? 0);
            currentState.personnel[idx] = { ...currentState.personnel[idx], onHand };
          }
        }
      }
      if (diff?.supplies && currentState?.supplies) {
        for (const p of diff.supplies) {
          const idx = currentState.supplies.findIndex((pp) => pp.id === p.id);
          if (idx !== -1) {
            const pe = currentState.supplies[idx];
            const onHand = (pe?.onHand ?? pe.count) + (p.onHand ?? 0);
            currentState.supplies[idx] = { ...currentState.supplies[idx], onHand };
          }
        }
      }

      currentState = { ...currentState, ...rest };
    } else {
      // Future state — interpolate location if applicable
      if (
        currentState?.location &&
        s.location &&
        !(s.interpolate === false) &&
        (s.viaStartTime ?? -Infinity) <= timestamp
      ) {
        const n = lineString(
          s.via
            ? [currentState.location, ...s.via, s.location]
            : [currentState.location, s.location],
        );
        const timeDiff = s.t - (s.viaStartTime ?? currentState.t);
        const pathLength = turfLength(n);
        const averageSpeed = pathLength / timeDiff;
        const p = turfAlong(
          n,
          averageSpeed * (timestamp - (s.viaStartTime ?? currentState.t)),
        );
        currentState = {
          ...currentState,
          t: timestamp,
          location: p.geometry.coordinates,
          type: "interpolated",
        };
      }
      break;
    }
  }

  // Invalidate style cache if visual properties changed
  if (
    currentState?.sidc !== unit._state?.sidc ||
    currentState?.symbolRotation !== unit._state?.symbolRotation ||
    currentState?.reinforcedStatus !== unit._state?.reinforcedStatus
  ) {
    if (unit._ikey) {
      invalidateUnitStyle(unit._ikey);
    }
    unit._ikey = undefined;
    invalidateUnitStyle(unit.id);
    options.markMapStylesDirty?.();
  }

  unit._state = currentState;
}

// ---------------------------------------------------------------------------
// Event navigation helpers
// ---------------------------------------------------------------------------

/**
 * Find the smallest timestamp > `currentTime` across all unit state entries.
 */
export function findNextEventTime(
  unitMap: Record<string, NUnit>,
  currentTime: number,
): number | null {
  let newTime = Number.MAX_SAFE_INTEGER;
  for (const unit of Object.values(unitMap)) {
    if (!unit?.state?.length) continue;
    for (const s of unit.state) {
      if (s.t > currentTime) {
        if (s.t < newTime) newTime = s.t;
        break;
      }
    }
  }
  return newTime < Number.MAX_SAFE_INTEGER ? newTime : null;
}

/**
 * Find the largest timestamp < `currentTime` across all unit state entries.
 */
export function findPrevEventTime(
  unitMap: Record<string, NUnit>,
  currentTime: number,
): number | null {
  let newTime = Number.MIN_SAFE_INTEGER;
  for (const unit of Object.values(unitMap)) {
    if (!unit?.state?.length) continue;
    for (let i = unit.state.length - 1; i >= 0; i--) {
      if (unit.state[i].t < currentTime) {
        if (unit.state[i].t > newTime) newTime = unit.state[i].t;
        break;
      }
    }
  }
  return newTime > Number.MIN_SAFE_INTEGER ? newTime : null;
}

// ---------------------------------------------------------------------------
// Histogram
// ---------------------------------------------------------------------------

export interface TimeHistogramEntry {
  t: number;
  count: number;
}

/**
 * Build a histogram of unit + feature state entries rounded to the nearest hour.
 */
export function computeTimeHistogram(
  unitMap: Record<string, NUnit>,
  featureMap?: Record<string, { state?: { t: number }[] }>,
): { histogram: TimeHistogramEntry[]; max: number } {
  const bins: Record<number, number> = {};
  let max = 1;

  for (const unit of Object.values(unitMap)) {
    for (const s of unit?.state || []) {
      const t = Math.round(s.t / 3600000) * 3600000;
      bins[t] = (bins[t] || 0) + 1;
      max = Math.max(max, bins[t]);
    }
  }

  if (featureMap) {
    for (const feature of Object.values(featureMap)) {
      for (const s of feature?.state || []) {
        const t = Math.round(s.t / 3600000) * 3600000;
        bins[t] = (bins[t] || 0) + 1;
        max = Math.max(max, bins[t]);
      }
    }
  }

  return {
    histogram: Object.entries(bins).map(([k, v]) => ({ t: +k, count: v })),
    max,
  };
}
