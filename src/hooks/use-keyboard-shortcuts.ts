"use client";

import { useEffect } from "react";
import { useScenarioStore } from "@/store/use-scenario-store";

/**
 * Global keyboard shortcuts for the scenario editor.
 */
export function useKeyboardShortcuts(opts: {
  onAddUnit?: () => void;
  onDeleteUnit?: () => void;
  onChangeSymbol?: () => void;
}) {
  const {
    undo,
    redo,
    canUndo,
    canRedo,
    togglePlayback,
    jumpToNextEvent,
    jumpToPrevEvent,
    setSelectedUnits,
    selectedUnitIds,
  } = useScenarioStore();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't capture when typing in inputs
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return;
      }

      const ctrl = e.ctrlKey || e.metaKey;

      // Undo: Ctrl+Z
      if (ctrl && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        if (canUndo()) undo();
        return;
      }

      // Redo: Ctrl+Shift+Z or Ctrl+Y
      if ((ctrl && e.key === "z" && e.shiftKey) || (ctrl && e.key === "y")) {
        e.preventDefault();
        if (canRedo()) redo();
        return;
      }

      // Playback toggle: K or Space
      if (e.key === "k" || (e.key === " " && !ctrl)) {
        e.preventDefault();
        togglePlayback();
        return;
      }

      // Next/prev event: > and <
      if (e.key === "." && e.shiftKey) {
        jumpToNextEvent();
        return;
      }
      if (e.key === "," && e.shiftKey) {
        jumpToPrevEvent();
        return;
      }

      // Delete: Delete or Backspace
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedUnitIds.size > 0) {
          e.preventDefault();
          opts.onDeleteUnit?.();
        }
        return;
      }

      // Escape: clear selection
      if (e.key === "Escape") {
        setSelectedUnits([]);
        return;
      }

      // C: add subordinate unit
      if (e.key === "c" && !ctrl) {
        if (selectedUnitIds.size === 1) {
          opts.onAddUnit?.();
        }
        return;
      }

      // S: change symbol
      if (e.key === "s" && !ctrl) {
        if (selectedUnitIds.size === 1) {
          opts.onChangeSymbol?.();
        }
        return;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [
    undo,
    redo,
    canUndo,
    canRedo,
    togglePlayback,
    jumpToNextEvent,
    jumpToPrevEvent,
    setSelectedUnits,
    selectedUnitIds,
    opts,
  ]);
}
