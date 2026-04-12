"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import Konva from "konva";
import { useNativeEditor } from "./native-editor-context";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Copy, ArrowUpToLine, ArrowDownToLine, Trash2 } from "lucide-react";

interface NativeEditorCanvasProps {
  initialData?: string;
}

const UI_TRANSFORMER_NAME = "__ui_transformer__";

function isTransformerUiNode(stage: Konva.Stage, node: Konva.Node | null): boolean {
  if (!node || node === stage) return false;

  let current: Konva.Node | null = node;
  while (current && current !== stage) {
    if (current.getClassName() === "Transformer" || current.name() === UI_TRANSFORMER_NAME) {
      return true;
    }
    current = current.getParent();
  }

  return false;
}

function getTopLevelSelectableNode(stage: Konva.Stage, node: Konva.Node | null): Konva.Node | null {
  if (!node || node === stage) return null;

  let current: Konva.Node | null = node;
  while (current) {
    const className = current.getClassName();
    if (className === "Transformer" || current.name() === UI_TRANSFORMER_NAME) {
      return null;
    }

    const parent = current.getParent();
    if (!parent || parent === stage) return null;
    if (parent instanceof Konva.Layer) {
      if (current instanceof Konva.Layer) return null;
      return current;
    }

    current = parent;
  }

  return null;
}

function disableGroupChildrenDragging(group: Konva.Group) {
  const children = group.getChildren().slice() as Konva.Node[];
  children.forEach((child) => {
    child.draggable(false);
    if (child instanceof Konva.Group) {
      disableGroupChildrenDragging(child);
    }
  });
}

function moveNodePreservingAbsoluteTransform(
  node: Konva.Node,
  newParent: Konva.Container,
) {
  const absolute = node.getAbsoluteTransform().copy();

  node.moveTo(newParent);

  const parentAbsoluteInverse = newParent.getAbsoluteTransform().copy();
  parentAbsoluteInverse.invert();

  const local = parentAbsoluteInverse.multiply(absolute);
  const attrs = local.decompose();

  node.setAttrs({
    x: attrs.x,
    y: attrs.y,
    rotation: attrs.rotation,
    scaleX: attrs.scaleX,
    scaleY: attrs.scaleY,
    skewX: attrs.skewX,
    skewY: attrs.skewY,
  });
}

export function NativeEditorCanvas({ initialData }: NativeEditorCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const { setStage, stage, selectedNodes, setSelectedNodes } = useNativeEditor();

  const createEmptyStage = (container: HTMLDivElement, width = 800, height = 600) => {
    const s = new Konva.Stage({
      container,
      width,
      height,
    });
    s.add(new Konva.Layer());
    return s;
  };

  useEffect(() => {
    if (!containerRef.current) return;

    let newStage: Konva.Stage;

    if (initialData && initialData.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(initialData) as {
          className?: string;
          attrs?: { width?: number; height?: number };
          board?: { transform?: { width?: number; height?: number } };
        };

        if (parsed?.className === "Stage") {
          // Konva.Node.create handles full Stage JSON only.
          newStage = Konva.Node.create(parsed, containerRef.current) as Konva.Stage;
        } else {
          // Non-native JSON (e.g. schema-based editor JSON) should not go through Konva.Node.create.
          const fallbackWidth = parsed?.board?.transform?.width ?? parsed?.attrs?.width ?? 800;
          const fallbackHeight = parsed?.board?.transform?.height ?? parsed?.attrs?.height ?? 600;
          newStage = createEmptyStage(containerRef.current, fallbackWidth, fallbackHeight);
        }
      } catch (e) {
        console.error("Failed to hydrate stage from JSON:", e);
        newStage = createEmptyStage(containerRef.current);
      }
    } else {
      newStage = createEmptyStage(containerRef.current);
    }

    setStage(newStage);

    return () => {
      setSelectedNodes([]);
      transformerRef.current?.destroy();
      transformerRef.current = null;
      newStage.destroy();
      setStage(null);
    };
  }, [initialData, setStage]);

  const clearTransformerNodes = useCallback(() => {
    const tr = transformerRef.current;
    if (tr) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
    }
  }, []);

  const selectNode = useCallback((node: Konva.Node | null, additive = false) => {
    if (!stage) return;
    const next = getTopLevelSelectableNode(stage, node);
    setSelectedNodes((prev) => {
      const current = prev.filter((n) => !!n.getStage());

      if (!next) return [];
      if (!additive) return [next];

      const exists = current.some((n) => n === next);
      if (exists) return current.filter((n) => n !== next);
      return [...current, next];
    });
  }, [stage]);

  const ensureTransformerFor = useCallback((nodes: Konva.Node[]) => {
    if (nodes.length === 0) return;

    const layer = nodes[0]?.getLayer();
    if (!layer) return;

    const nodesOnSameLayer = nodes.filter((node) => node.getLayer() === layer && !!node.getStage());
    if (nodesOnSameLayer.length === 0) return;

    nodesOnSameLayer.forEach((node) => {
      if (node instanceof Konva.Group) {
        disableGroupChildrenDragging(node);
      }
    });

    let tr = transformerRef.current;
    if (!tr || !tr.getStage() || tr.getLayer() !== layer) {
      if (tr && tr.getStage()) {
        tr.destroy();
      }

      tr = new Konva.Transformer({
        name: UI_TRANSFORMER_NAME,
        rotateEnabled: true,
        boundBoxFunc: (oldBox, newBox) => {
          if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
            return oldBox;
          }
          return newBox;
        },
      });

      layer.add(tr);
      transformerRef.current = tr;
    }

    tr.nodes(nodesOnSameLayer);
    tr.moveToTop();
    layer.batchDraw();
  }, []);

  const duplicateSelected = useCallback(() => {
    const current = selectedNodes.filter((node) => !!node.getStage());
    if (current.length === 0) return;

    const clones: Konva.Node[] = [];
    for (const node of current) {
      const parent = node.getParent();
      if (!(parent instanceof Konva.Layer || parent instanceof Konva.Group)) continue;

      const clone = node.clone();
      if (typeof (clone as any).x === "function" && typeof (node as any).x === "function") {
        (clone as any).x((node as any).x() + 10);
      }
      if (typeof (clone as any).y === "function" && typeof (node as any).y === "function") {
        (clone as any).y((node as any).y() + 10);
      }
      clone.draggable(true);

      parent.add(clone);
      clones.push(clone);
    }

    if (clones.length > 0) {
      clones[0].getLayer()?.batchDraw();
      setSelectedNodes(clones);
    }
  }, [selectedNodes]);

  const bringSelectedToFront = useCallback(() => {
    const current = selectedNodes.filter((node) => !!node.getStage());
    if (current.length === 0) return;

    current.forEach((node) => node.moveToTop());
    current[0].getLayer()?.batchDraw();
  }, [selectedNodes]);

  const sendSelectedToBack = useCallback(() => {
    const current = selectedNodes.filter((node) => !!node.getStage());
    if (current.length === 0) return;

    [...current].reverse().forEach((node) => node.moveToBottom());
    current[0].getLayer()?.batchDraw();
  }, [selectedNodes]);

  const deleteSelected = useCallback(() => {
    const current = selectedNodes.filter((node) => !!node.getStage());
    if (current.length === 0) return;

    const layer = current[0].getLayer();
    setSelectedNodes([]);
    current.forEach((node) => node.destroy());
    layer?.batchDraw();
  }, [selectedNodes]);

  const groupSelected = useCallback(() => {
    const current = selectedNodes.filter((node) => !!node.getStage());
    if (current.length < 2) return;

    const parent = current[0].getParent();
    if (!(parent instanceof Konva.Layer || parent instanceof Konva.Group)) return;

    const nodesWithSameParent = current.filter((node) => node.getParent() === parent);
    if (nodesWithSameParent.length < 2) return;

    const group = new Konva.Group({ draggable: true });
    parent.add(group);

    nodesWithSameParent.forEach((node) => {
      // Children should not drag independently once grouped.
      node.draggable(false);
      moveNodePreservingAbsoluteTransform(node, group);
    });

    parent.getLayer()?.batchDraw();
    setSelectedNodes([group]);
  }, [selectedNodes]);

  const ungroupSelected = useCallback(() => {
    const groups = selectedNodes.filter((node): node is Konva.Group => !!node.getStage() && node instanceof Konva.Group);
    if (groups.length === 0) return;

    const nextSelection: Konva.Node[] = [];

    for (const group of groups) {
      const parent = group.getParent();
      if (!(parent instanceof Konva.Layer || parent instanceof Konva.Group)) continue;

      const children = group.getChildren().slice() as Konva.Node[];
      children.forEach((child: Konva.Node) => {
        moveNodePreservingAbsoluteTransform(child, parent);
        child.draggable(true);
        nextSelection.push(child);
      });

      group.destroy();
      parent.getLayer()?.batchDraw();
    }

    setSelectedNodes(nextSelection);
  }, [selectedNodes]);

  // Stage-level selection handling
  useEffect(() => {
    if (!stage) return;

    const handleStagePointerDown = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
      const rawEvent = e.evt;

      // Keep selection unchanged on right-click so context-menu actions remain available.
      if (rawEvent instanceof MouseEvent && rawEvent.button === 2) {
        return;
      }

      // Keep current selection while user drags transformer anchors/rotator handles.
      if (isTransformerUiNode(stage, e.target)) {
        return;
      }
      const additive =
        rawEvent instanceof MouseEvent
          ? !!(rawEvent.shiftKey || rawEvent.ctrlKey || rawEvent.metaKey)
          : false;
      selectNode(e.target, additive);
    };

    stage.on("mousedown touchstart", handleStagePointerDown);
    return () => {
      stage.off("mousedown touchstart", handleStagePointerDown);
    };
  }, [stage, selectNode]);

  // Keep transformer synced to selection.
  useEffect(() => {
    if (!stage) return;
    const validSelection = selectedNodes.filter((node) => !!node.getStage());
    if (validSelection.length === 0) {
      clearTransformerNodes();
      return;
    }
    ensureTransformerFor(validSelection);
  }, [stage, selectedNodes, clearTransformerNodes, ensureTransformerFor]);

  const selectedCount = useMemo(
    () => selectedNodes.filter((node) => !!node.getStage()).length,
    [selectedNodes],
  );

  const selectedNodeLabel = useMemo(() => {
    const validSelection = selectedNodes.filter((node) => !!node.getStage());
    if (validSelection.length === 0) return "";
    if (validSelection.length === 1) return validSelection[0].getClassName();
    return `${validSelection.length} items`;
  }, [selectedNodes]);

  const canUngroup = useMemo(
    () => selectedNodes.some((node) => !!node.getStage() && node instanceof Konva.Group),
    [selectedNodes],
  );

  return (
    <div className="bg-slate-50 dark:bg-slate-900 shadow-inner overflow-hidden border border-border/50">
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div
            ref={containerRef}
            className="bg-white dark:bg-black overflow-hidden"
            style={{ width: "800px", height: "600px" }}
            onContextMenu={(evt) => {
              if (!stage) return;
              const container = stage.container();
              const rect = container.getBoundingClientRect();
              const point = {
                x: evt.clientX - rect.left,
                y: evt.clientY - rect.top,
              };
              const target = stage.getIntersection(point);

              // Keep current selection when right-click lands on transformer UI.
              if (isTransformerUiNode(stage, target)) {
                return;
              }

              const hit = getTopLevelSelectableNode(stage, target);
              if (!hit) {
                return;
              }

              setSelectedNodes((prev) => {
                const current = prev.filter((node) => !!node.getStage());
                const exists = current.some((node) => node === hit);
                return exists ? current : [hit];
              });
            }}
          />
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          {selectedCount > 0 ? (
            <>
              <ContextMenuItem onClick={duplicateSelected}>
                <Copy className="mr-2 h-4 w-4" />
                <span>Duplicate {selectedNodeLabel}</span>
                <ContextMenuShortcut>Ctrl+D</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem disabled={selectedCount < 2} onClick={groupSelected}>
                <span>Group Selection</span>
              </ContextMenuItem>
              <ContextMenuItem disabled={!canUngroup} onClick={ungroupSelected}>
                <span>Ungroup</span>
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem onClick={bringSelectedToFront}>
                <ArrowUpToLine className="mr-2 h-4 w-4" />
                <span>Bring to Front</span>
              </ContextMenuItem>
              <ContextMenuItem onClick={sendSelectedToBack}>
                <ArrowDownToLine className="mr-2 h-4 w-4" />
                <span>Send to Back</span>
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem className="text-destructive focus:text-destructive" onClick={deleteSelected}>
                <Trash2 className="mr-2 h-4 w-4" />
                <span>Delete</span>
                <ContextMenuShortcut>⌫</ContextMenuShortcut>
              </ContextMenuItem>
            </>
          ) : (
            <ContextMenuItem disabled>
              <span>No element selected</span>
            </ContextMenuItem>
          )}
        </ContextMenuContent>
      </ContextMenu>
    </div>
  );
}
