/**
 * Immer-based patch history system for Zustand stores.
 *
 * Ported from the Vue ORBAT Mapper's immerStore.ts to work with Zustand.
 * Uses Immer's `produceWithPatches` to capture RFC 6902 patches for
 * memory-efficient undo/redo instead of deep-cloning entire state.
 */
import { type Patch, enablePatches, produceWithPatches, setAutoFreeze } from "immer";
import { applyPatch, type Operation } from "rfc6902";

enablePatches();
setAutoFreeze(false);

/** Convert Immer patch format to RFC 6902 JSON Patch and apply to target. */
function applyImmerPatches<T>(state: T, patches: Patch[]): void {
  const converted: Operation[] = patches.map(({ value, path, op }) => ({
    value,
    op,
    path: `/${path.join("/")}`,
  }));
  applyPatch(state, converted);
}

export interface MetaEntry<T = string> {
  label: T;
  value?: string | number;
}

export interface UndoEntry<M = string> {
  patches: Patch[];
  inversePatches: Patch[];
  meta?: MetaEntry<M>;
}

export interface PatchHistory<M = string> {
  past: UndoEntry<M>[];
  future: UndoEntry<M>[];
}

/**
 * Create an update function that produces patches from an Immer updater.
 *
 * @param getCurrentState - getter for the current plain state object
 * @param applyToStore - callback to write mutated state + history back to Zustand
 */
export function createPatchUpdater<TState extends object, M = string>(
  getCurrentState: () => TState & { _history: PatchHistory<M> },
  applyToStore: (
    partial: Partial<TState & { _history: PatchHistory<M> }>,
  ) => void,
) {
  /** Whether we are inside a groupUpdate batch. */
  let grouping = false;
  let groupPatches: Patch[] = [];
  let groupInversePatches: Patch[] = [];

  /**
   * Apply an Immer-style updater and record patches for undo.
   * If `force` is true, record even when no patches are produced.
   */
  const update = (
    updater: (draft: TState) => void,
    meta?: MetaEntry<M>,
    force = false,
  ) => {
    const current = getCurrentState();
    // Extract history so Immer doesn't track it
    const { _history, ...rest } = current;
    const stateOnly = rest as unknown as TState;

    const [nextState, patches, inversePatches] = produceWithPatches(
      stateOnly,
      updater,
    );

    if (patches.length === 0 && !force) return;

    if (grouping) {
      // Accumulate patches during groupUpdate
      groupPatches.push(...patches);
      groupInversePatches.push(...inversePatches);
    }

    const newPast = grouping
      ? _history.past
      : [..._history.past, { patches, inversePatches, meta }];

    applyToStore({
      ...(nextState as Partial<TState & { _history: PatchHistory<M> }>),
      _history: {
        past: newPast,
        future: grouping ? _history.future : [],
      },
    });
  };

  /**
   * Batch multiple `update()` calls into a single undo entry.
   */
  const groupUpdate = (updates: () => void, meta?: MetaEntry<M>) => {
    grouping = true;
    groupPatches = [];
    groupInversePatches = [];

    updates();

    grouping = false;

    if (groupPatches.length === 0) return;

    const current = getCurrentState();
    applyToStore({
      _history: {
        past: [
          ...current._history.past,
          {
            patches: groupPatches,
            inversePatches: groupInversePatches,
            meta,
          },
        ],
        future: [],
      },
    } as Partial<TState & { _history: PatchHistory<M> }>);
  };

  /** Undo the last action by applying inverse patches. */
  const undo = (): boolean => {
    const { _history, ...rest } = getCurrentState();
    if (_history.past.length === 0) return false;

    const entry = _history.past[_history.past.length - 1];
    const stateObj = rest as Record<string, unknown>;

    // Apply inverse patches in-place to a mutable copy
    const mutable = { ...stateObj };
    // Deep-spread top-level maps so patches can target nested paths
    for (const key of Object.keys(mutable)) {
      const val = mutable[key];
      if (val && typeof val === "object" && !Array.isArray(val) && !(val instanceof Set) && !(val instanceof Map)) {
        mutable[key] = { ...val as Record<string, unknown> };
      }
    }
    applyImmerPatches(mutable, entry.inversePatches);

    applyToStore({
      ...mutable,
      _history: {
        past: _history.past.slice(0, -1),
        future: [entry, ..._history.future],
      },
    } as Partial<TState & { _history: PatchHistory<M> }>);

    return true;
  };

  /** Redo the last undone action by applying forward patches. */
  const redo = (): boolean => {
    const { _history, ...rest } = getCurrentState();
    if (_history.future.length === 0) return false;

    const entry = _history.future[0];
    const stateObj = rest as Record<string, unknown>;

    const mutable = { ...stateObj };
    for (const key of Object.keys(mutable)) {
      const val = mutable[key];
      if (val && typeof val === "object" && !Array.isArray(val) && !(val instanceof Set) && !(val instanceof Map)) {
        mutable[key] = { ...val as Record<string, unknown> };
      }
    }
    applyImmerPatches(mutable, entry.patches);

    applyToStore({
      ...mutable,
      _history: {
        past: [..._history.past, entry],
        future: _history.future.slice(1),
      },
    } as Partial<TState & { _history: PatchHistory<M> }>);

    return true;
  };

  const canUndo = () => getCurrentState()._history.past.length > 0;
  const canRedo = () => getCurrentState()._history.future.length > 0;

  const clearHistory = () => {
    applyToStore({
      _history: { past: [], future: [] },
    } as Partial<TState & { _history: PatchHistory<M> }>);
  };

  return { update, groupUpdate, undo, redo, canUndo, canRedo, clearHistory };
}
