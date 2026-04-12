"use client";

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from "react";
import Konva from "konva";
import { api } from "@/trpc/react";
import { toast } from "sonner";

const UI_TRANSFORMER_NAME = "__ui_transformer__";

function removeUiNodesFromSerializedStage(node: any): any {
  if (!node || typeof node !== "object") return node;

  const next = { ...node };
  if (Array.isArray(next.children)) {
    next.children = next.children
      .filter((child: any) => {
        const className = child?.className;
        const name = child?.attrs?.name;
        return className !== "Transformer" && name !== UI_TRANSFORMER_NAME;
      })
      .map((child: any) => removeUiNodesFromSerializedStage(child));
  }

  return next;
}

interface NativeEditorContextType {
  stage: Konva.Stage | null;
  setStage: (stage: Konva.Stage | null) => void;
  selectedNodes: Konva.Node[];
  setSelectedNodes: React.Dispatch<React.SetStateAction<Konva.Node[]>>;
  save: () => void;
  isSaving: boolean;
  isLoading: boolean;
  symbolId: string;
  addShape: (type: "rect" | "circle" | "text") => void;
  importStageJson: (json: string) => void;
}

const NativeEditorContext = createContext<NativeEditorContextType | undefined>(undefined);

export function NativeEditorProvider({
  children,
  symbolId,
  initialData,
}: {
  children: React.ReactNode;
  symbolId: string;
  initialData?: string;
}) {
  const [stage, setStage] = useState<Konva.Stage | null>(null);
  const [selectedNodes, setSelectedNodes] = useState<Konva.Node[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const utils = api.useUtils();

  const updateMutation = api.topographicSymbol.update.useMutation({
    onSuccess: () => {
      toast.success("Symbol saved (Native format)");
      void utils.topographicSymbol.getById.invalidate({ id: symbolId });
    },
    onError: (err) => {
      toast.error("Failed to save symbol: " + err.message);
    },
  });

  useEffect(() => {
    // initialData loading is handled by the Canvas component itself 
    // when it initializes the stage using fromJSON or Node.create
    setIsLoading(false);
  }, [initialData]);

  const save = useCallback(() => {
    if (!stage) return;
    const serializable = removeUiNodesFromSerializedStage(stage.toObject());
    const json = JSON.stringify(serializable);
    updateMutation.mutate({ id: symbolId, code: json });
  }, [symbolId, stage, updateMutation]);

  const addShape = useCallback((type: "rect" | "circle" | "text") => {
    if (!stage) return;
    const layer = stage.getLayers()[0] || new Konva.Layer();
    if (!stage.getLayers().length) stage.add(layer);

    const center = { x: stage.width() / 2, y: stage.height() / 2 };

    let node: Konva.Node;
    if (type === "rect") {
      node = new Konva.Rect({
        x: center.x - 50,
        y: center.y - 50,
        width: 100,
        height: 100,
        fill: "#3b82f6",
        draggable: true,
      });
    } else if (type === "circle") {
      node = new Konva.Circle({
        x: center.x,
        y: center.y,
        radius: 50,
        fill: "#ef4444",
        draggable: true,
      });
    } else {
      node = new Konva.Text({
        x: center.x - 50,
        y: center.y - 10,
        text: "New Text",
        fontSize: 20,
        fill: "#000000",
        draggable: true,
      });
    }

    layer.add(node as any);
    layer.draw();
  }, [stage]);

  const importStageJson = useCallback((json: string) => {
    if (!stage) return;
    const layer = stage.getLayers()[0] || new Konva.Layer();
    if (!stage.getLayers().length) stage.add(layer);

    try {
      const parsed = JSON.parse(json) as {
        className?: string;
        children?: Array<{ className?: string; children?: unknown[] }>;
      };

      let addedCount = 0;

      if (parsed.className === "Stage") {
        const stageChildren = Array.isArray(parsed.children) ? parsed.children : [];

        stageChildren
          .filter((child) => child?.className === "Layer" || child?.className === "FastLayer")
          .forEach((layerNode) => {
            const layerChildren = Array.isArray(layerNode.children) ? layerNode.children : [];
            layerChildren.forEach((childNode) => {
              if (
                (childNode as any)?.className === "Transformer" ||
                (childNode as any)?.attrs?.name === UI_TRANSFORMER_NAME
              ) {
                return;
              }
              const node = Konva.Node.create(childNode as any);
              node.draggable(true);
              layer.add(node as any);
              addedCount += 1;
            });
          });
      } else {
        // Allow importing a single node/layer JSON payload as fallback.
        const node = Konva.Node.create(parsed as any);
        if (node instanceof Konva.Layer) {
          node.getChildren().forEach((child) => {
            if (child.getClassName() === "Transformer" || child.name() === UI_TRANSFORMER_NAME) {
              return;
            }
            child.draggable(true);
            layer.add(child.clone() as any);
            addedCount += 1;
          });
        } else {
          if (node.getClassName() === "Transformer" || node.name() === UI_TRANSFORMER_NAME) {
            layer.batchDraw();
            toast.error("No drawable nodes found in AI result.");
            return;
          }
          node.draggable(true);
          layer.add(node as any);
          addedCount += 1;
        }
      }

      layer.batchDraw();

      if (addedCount > 0) {
        toast.success(`AI generated symbol added (${addedCount} node${addedCount > 1 ? "s" : ""}).`);
      } else {
        toast.error("No drawable nodes found in AI result.");
      }
    } catch (e) {
      console.error("Failed to import stage JSON:", e);
      toast.error("Failed to add AI result to stage.");
    }
  }, [stage]);

  const value = useMemo(() => ({
    stage,
    setStage,
    selectedNodes,
    setSelectedNodes,
    save,
    isSaving: updateMutation.isPending,
    isLoading,
    symbolId,
    addShape,
    importStageJson
  }), [stage, selectedNodes, save, updateMutation.isPending, isLoading, symbolId, addShape, importStageJson]);

  return <NativeEditorContext.Provider value={value}>{children}</NativeEditorContext.Provider>;
}

export function useNativeEditor() {
  const context = useContext(NativeEditorContext);
  if (context === undefined) {
    throw new Error("useNativeEditor must be used within a NativeEditorProvider");
  }
  return context;
}
