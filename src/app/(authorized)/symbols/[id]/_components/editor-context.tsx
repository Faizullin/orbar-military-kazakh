"use client";

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from "react";
import { api } from "@/trpc/react";
import { toast } from "sonner";
import { CanvasContent, CanvasObject, BoardObject, CanvasContentSchema, CanvasFields } from "./canvas.types";

interface EditorContextType {
  content: CanvasContent;
  selectedIds: string[];
  setSelectedIds: (ids: string[]) => void;
  addObject: (object: Omit<CanvasObject, "id">) => void;
  updateObject: (id: string, updates: Partial<CanvasObject>, pushToHistory?: boolean) => void;
  deleteObject: (id: string) => void;
  copyObject: (id: string) => void;
  pasteObject: () => void;
  duplicateObject: (id: string) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  save: () => void;
  pushCurrentToHistory: () => void;
  isSaving: boolean;
  isLoading: boolean;
  symbolId: string;
}

const DEFAULT_BOARD: BoardObject = {
  id: "board",
  type: "board",
  transform: { x: 0, y: 0, width: 800, height: 600 },
  fields: { backgroundColor: "#ffffff" }
};

const DEFAULT_CONTENT: CanvasContent = {
  version: "1.0",
  board: DEFAULT_BOARD,
  objects: []
};

const EditorContext = createContext<EditorContextType | undefined>(undefined);

export function EditorProvider({
  children,
  symbolId,
  initialData
}: {
  children: React.ReactNode;
  symbolId: string;
  initialData?: string;
}) {
  const [content, setContent] = useState<CanvasContent>(DEFAULT_CONTENT);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [historyIndex, setHistoryIndex] = useState(0);

  // History stored in refs so pushToHistory has no stale closure issues
  const historyRef = useRef<CanvasContent[]>([DEFAULT_CONTENT]);
  const historyIndexRef = useRef(0);
  const clipboardRef = useRef<Omit<CanvasObject, "id">[]>([]);

  const utils = api.useUtils();

  const updateMutation = api.topographicSymbol.update.useMutation({
    onSuccess: () => {
      toast.success("Symbol saved successfully");
      void utils.topographicSymbol.getById.invalidate({ id: symbolId });
    },
    onError: (err) => {
      toast.error("Failed to save symbol: " + err.message);
    },
  });

  // Load initial data
  useEffect(() => {
    if (initialData) {
      try {
        const parsedData = JSON.parse(initialData);
        const validated = CanvasContentSchema.safeParse(parsedData);

        if (validated.success) {
          historyRef.current = [validated.data];
          historyIndexRef.current = 0;
          setHistoryIndex(0);
          setContent(validated.data);
        } else {
          console.error("Canvas validation failed:", validated.error.issues);
          toast.error("Loaded data is invalid. Using default canvas.");
        }
      } catch (e) {
        console.error("Failed to parse symbol code:", e);
      }
    }
    setIsLoading(false);
  }, [initialData]);

  const pushCurrentToHistory = useCallback(() => {
    setContent(prev => {
        historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
        historyRef.current.push(prev);
        historyIndexRef.current = historyRef.current.length - 1;
        setHistoryIndex(historyIndexRef.current);
        return prev;
    });
  }, []);

  const addObject = useCallback((newObjBase: Omit<CanvasObject, "id">) => {
    const newObject: CanvasObject = {
      ...newObjBase,
      id: Math.random().toString(36).substring(2, 9),
    };
    setContent((prev) => {
      const next = { ...prev, objects: [...prev.objects, newObject] };
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push(next);
      historyIndexRef.current = historyRef.current.length - 1;
      setHistoryIndex(historyIndexRef.current);
      return next;
    });
    setSelectedIds([newObject.id]);
  }, []);

  const updateObject = useCallback((id: string, updates: Partial<CanvasObject>, pushToHistory = true) => {
    setContent((prev) => {
      const next = {
        ...prev,
        objects: prev.objects.map((obj) => {
          if (obj.id !== id) return obj;
          const nextObj = { ...obj, ...updates };
          if (updates.transform) nextObj.transform = { ...obj.transform, ...updates.transform };
          if (updates.fields) nextObj.fields = { ...obj.fields, ...updates.fields } as CanvasFields;
          if (updates.properties) nextObj.properties = { ...obj.properties, ...updates.properties };
          return nextObj;
        }),
      };
      
      if (pushToHistory) {
        historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
        historyRef.current.push(next);
        historyIndexRef.current = historyRef.current.length - 1;
        setHistoryIndex(historyIndexRef.current);
      }
      return next;
    });
  }, []);

  const deleteObject = useCallback((id: string) => {
    setContent((prev) => {
      const next = { ...prev, objects: prev.objects.filter((obj) => obj.id !== id) };
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push(next);
      historyIndexRef.current = historyRef.current.length - 1;
      setHistoryIndex(historyIndexRef.current);
      return next;
    });
    setSelectedIds((prev) => prev.filter(sid => sid !== id));
  }, []);

  const copyObject = useCallback((id: string) => {
    setContent((prev) => {
      const obj = prev.objects.find((o) => o.id === id);
      if (!obj) return prev;
      const { id: _id, ...rest } = obj;
      clipboardRef.current = [rest]; // Currently single copy
      return prev;
    });
  }, []);

  const pasteObject = useCallback(() => {
    if (clipboardRef.current.length === 0) return;
    const clipboard = clipboardRef.current[0];
    const pasted: CanvasObject = {
      ...clipboard,
      id: Math.random().toString(36).substring(2, 9),
      transform: {
        ...clipboard.transform,
        x: clipboard.transform.x + 10,
        y: clipboard.transform.y + 10,
      },
    };
    // Shift clipboard for repeated pastes
    clipboardRef.current = [{
      ...clipboard,
      transform: { ...clipboard.transform, x: clipboard.transform.x + 10, y: clipboard.transform.y + 10 },
    }];
    setContent((prev) => {
      const next = { ...prev, objects: [...prev.objects, pasted] };
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push(next);
      historyIndexRef.current = historyRef.current.length - 1;
      setHistoryIndex(historyIndexRef.current);
      return next;
    });
    setSelectedIds([pasted.id]);
  }, []);

  const duplicateObject = useCallback((id: string) => {
    setContent((prev) => {
      const obj = prev.objects.find((o) => o.id === id);
      if (!obj) return prev;
      const duplicated: CanvasObject = {
        ...obj,
        id: Math.random().toString(36).substring(2, 9),
        transform: { ...obj.transform, x: obj.transform.x + 10, y: obj.transform.y + 10 },
      };
      const next = { ...prev, objects: [...prev.objects, duplicated] };
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      historyRef.current.push(next);
      historyIndexRef.current = historyRef.current.length - 1;
      setHistoryIndex(historyIndexRef.current);
      setSelectedIds([duplicated.id]);
      return next;
    });
  }, []);

  const bringToFront = useCallback((id: string) => {
    setContent(prev => {
        const obj = prev.objects.find(o => o.id === id);
        if (!obj) return prev;
        const otherObjects = prev.objects.filter(o => o.id !== id);
        return { ...prev, objects: [...otherObjects, obj] };
    });
  }, []);

  const sendToBack = useCallback((id: string) => {
    setContent(prev => {
        const obj = prev.objects.find(o => o.id === id);
        if (!obj) return prev;
        const otherObjects = prev.objects.filter(o => o.id !== id);
        return { ...prev, objects: [obj, ...otherObjects] };
    });
  }, []);

  const undo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    setHistoryIndex(historyIndexRef.current);
    setContent(historyRef.current[historyIndexRef.current]);
    setSelectedIds([]);
  }, []);

  const redo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    setHistoryIndex(historyIndexRef.current);
    setContent(historyRef.current[historyIndexRef.current]);
    setSelectedIds([]);
  }, []);

  const save = useCallback(() => {
    setContent((prev) => {
      updateMutation.mutate({ id: symbolId, code: JSON.stringify(prev) });
      return prev;
    });
  }, [symbolId, updateMutation]);

  const value = useMemo(() => ({
    content,
    selectedIds,
    setSelectedIds,
    addObject,
    updateObject,
    deleteObject,
    copyObject,
    pasteObject,
    duplicateObject,
    bringToFront,
    sendToBack,
    undo,
    redo,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < historyRef.current.length - 1,
    save,
    pushCurrentToHistory,
    isSaving: updateMutation.isPending,
    isLoading,
    symbolId,
  }), [
    content, selectedIds, addObject, updateObject, deleteObject,
    copyObject, pasteObject, duplicateObject, bringToFront, sendToBack, undo, redo,
    historyIndex, save, pushCurrentToHistory, updateMutation.isPending, isLoading, symbolId,
  ]);

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor() {
  const context = useContext(EditorContext);
  if (context === undefined) {
    throw new Error("useEditor must be used within an EditorProvider");
  }
  return context;
}
