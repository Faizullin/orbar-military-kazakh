"use client";

import { useEffect, useRef } from "react";
import { useEditor } from "./editor-context";

/**
 * Attaches global keydown shortcuts for the canvas editor.
 * Guards against firing when the user is typing in an input or textarea.
 *
 * Shortcuts:
 *   Delete / Backspace   — delete selected object
 *   Ctrl+C               — copy selected object
 *   Ctrl+V               — paste clipboard (with +10px offset)
 *   Ctrl+D               — duplicate selected object
 *   Ctrl+Z               — undo
 *   Ctrl+Y / Ctrl+Shift+Z — redo
 *   Ctrl+S               — save
 *   Escape               — deselect
 *   Arrow keys           — nudge selected object 1px (10px with Shift)
 */
export function useKeyboardShortcuts() {
  const {
    selectedIds,
    setSelectedIds,
    content,
    deleteObject,
    copyObject,
    pasteObject,
    duplicateObject,
    updateObject,
    undo,
    redo,
    save,
    pushCurrentToHistory,
  } = useEditor();

  // Keep refs so the event listener always sees the latest values
  const selectedIdsRef = useRef(selectedIds);
  const contentRef = useRef(content);
  useEffect(() => {
    selectedIdsRef.current = selectedIds;
    contentRef.current = content;
  });

  useEffect(() => {
    let arrowNudgeInProgress = false;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't fire when typing in an input / textarea / contenteditable
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      const isCtrl = e.ctrlKey || e.metaKey;
      const ids = selectedIdsRef.current;

      // ── Delete / Backspace ────────────────────────────────────
      if ((e.key === "Delete" || e.key === "Backspace") && ids.length > 0) {
        e.preventDefault();
        ids.forEach(id => deleteObject(id));
        return;
      }

      // ── Copy ──────────────────────────────────────────────────
      if (isCtrl && e.key === "c" && ids.length === 1) {
        copyObject(ids[0]);
        return;
      }

      // ── Paste ─────────────────────────────────────────────────
      if (isCtrl && e.key === "v") {
        pasteObject();
        return;
      }

      // ── Duplicate ─────────────────────────────────────────────
      if (isCtrl && e.key === "d" && ids.length === 1) {
        e.preventDefault();
        duplicateObject(ids[0]);
        return;
      }

      // ── Undo ──────────────────────────────────────────────────
      if (isCtrl && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }

      // ── Redo ──────────────────────────────────────────────────
      if ((isCtrl && e.key === "y") || (isCtrl && e.shiftKey && e.key === "z")) {
        e.preventDefault();
        redo();
        return;
      }

      // ── Save ──────────────────────────────────────────────────
      if (isCtrl && e.key === "s") {
        e.preventDefault();
        save();
        return;
      }

      // ── Escape: deselect ──────────────────────────────────────
      if (e.key === "Escape") {
        setSelectedIds([]);
        return;
      }

      // ── Arrow nudge ───────────────────────────────────────────
      if (ids.length > 0 && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        arrowNudgeInProgress = true;
        const step = e.shiftKey ? 10 : 1;
        
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;

        ids.forEach(id => {
            const obj = contentRef.current.objects.find((o) => o.id === id);
            if (!obj) return;
            updateObject(id, {
                transform: { ...obj.transform, x: obj.transform.x + dx, y: obj.transform.y + dy },
            }, false); // Don't push history yet
        });
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (arrowNudgeInProgress && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
            arrowNudgeInProgress = false;
            pushCurrentToHistory();
        }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
        window.removeEventListener("keydown", handleKeyDown);
        window.removeEventListener("keyup", handleKeyUp);
    };
  }, [deleteObject, copyObject, pasteObject, duplicateObject, updateObject, undo, redo, save, setSelectedIds, pushCurrentToHistory]);
}
