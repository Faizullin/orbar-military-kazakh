import { useRef, useEffect, useState } from "react";
import { Stage, Layer, Transformer } from "react-konva";
import type Konva from "konva";
import type { CanvasObject } from "./canvas.types";
import { elementRegistry, getElementKey } from "./element-registry";
import { useEditor } from "./editor-context";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";
import { Copy, ArrowUpToLine, ArrowDownToLine, Trash2 } from "lucide-react";

const CanvasElement = ({
  element,
  isSelected,
  onSelect,
  onChange,
  onRef,
}: {
  element: CanvasObject;
  isSelected: boolean;
  onSelect: (e: any) => void;
  onChange: (updates: Partial<CanvasObject>) => void;
  onRef: (node: Konva.Node | null) => void;
}) => {
  const def = elementRegistry[getElementKey(element.fields)];
  if (!def) return null;

  const Component = def.canvasElement as any;
  return (
    <Component
      element={element}
      fields={element.fields as any}
      isSelected={isSelected}
      onSelect={onSelect}
      onChange={onChange}
      ref={onRef}
    />
  );
};

export const EditorCanvas = () => {
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const shapeRefs = useRef<Map<string, Konva.Node>>(new Map());
  const { 
    content, 
    selectedIds, 
    setSelectedIds, 
    updateObject, 
    pushCurrentToHistory,
    duplicateObject,
    bringToFront,
    sendToBack,
    deleteObject,
  } = useEditor();

  useEffect(() => {
    if (trRef.current) {
      const nodes = selectedIds
        .map((id) => shapeRefs.current.get(id))
        .filter((node): node is Konva.Node => !!node);
      trRef.current.nodes(nodes);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [selectedIds, content.objects]);

  const handleSelect = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const clickedOnEmpty = e.target === e.target.getStage();
    if (clickedOnEmpty) {
      setSelectedIds([]);
      return;
    }

    const clickedOnTransformer = e.target.getParent()?.className === "Transformer";
    if (clickedOnTransformer) return;

    const id = e.target.id();
    if (!id) return;

    const isShift = e.evt.shiftKey;
    if (isShift) {
      if (selectedIds.includes(id)) {
        setSelectedIds(selectedIds.filter((sid) => sid !== id));
      } else {
        setSelectedIds([...selectedIds, id]);
      }
    } else {
      if (!selectedIds.includes(id)) {
        setSelectedIds([id]);
      }
    }
  };

  const handleContextMenu = (e: Konva.KonvaEventObject<PointerEvent>) => {
    // If we right click an item that is NOT selected, select it first
    const id = e.target.id();
    if (id && !selectedIds.includes(id)) {
      setSelectedIds([id]);
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-900 shadow-inner overflow-hidden">
      <ContextMenu>
        <ContextMenuTrigger>
          <Stage
            width={content.board.transform.width}
            height={content.board.transform.height}
            onMouseDown={handleSelect}
            onContextMenu={handleContextMenu}
            ref={stageRef}
          >
            <Layer>
              {content.objects.map((el) => (
                <CanvasElement
                  key={el.id}
                  element={el}
                  isSelected={selectedIds.includes(el.id)}
                  onSelect={handleSelect}
                  onChange={(updates) => updateObject(el.id, updates)}
                  onRef={(node) => {
                    if (node) {
                      node.id(el.id);
                      shapeRefs.current.set(el.id, node);
                    } else {
                      shapeRefs.current.delete(el.id);
                    }
                  }}
                />
              ))}
              {selectedIds.length > 0 && (
                <Transformer
                  ref={trRef}
                  boundBoxFunc={(oldBox, newBox) => {
                    if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
                      return oldBox;
                    }
                    return newBox;
                  }}
                  onTransformEnd={() => {
                    pushCurrentToHistory();
                  }}
                />
              )}
            </Layer>
          </Stage>
        </ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          {selectedIds.length > 0 ? (
            <>
              <ContextMenuItem 
                disabled={selectedIds.length !== 1}
                onClick={() => selectedIds[0] && duplicateObject(selectedIds[0])}
              >
                <Copy className="mr-2 h-4 w-4" />
                <span>Duplicate</span>
                <ContextMenuShortcut>Ctrl+D</ContextMenuShortcut>
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem onClick={() => selectedIds.forEach(id => bringToFront(id))}>
                <ArrowUpToLine className="mr-2 h-4 w-4" />
                <span>Bring to Front</span>
              </ContextMenuItem>
              <ContextMenuItem onClick={() => selectedIds.forEach(id => sendToBack(id))}>
                <ArrowDownToLine className="mr-2 h-4 w-4" />
                <span>Send to Back</span>
              </ContextMenuItem>
              <ContextMenuSeparator />
              <ContextMenuItem 
                className="text-destructive focus:text-destructive"
                onClick={() => selectedIds.forEach(id => deleteObject(id))}
              >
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
};
