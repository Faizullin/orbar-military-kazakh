"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  draggable,
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";
import {
  attachInstruction,
  extractInstruction,
  type Instruction,
} from "@atlaskit/pragmatic-drag-and-drop-hitbox/tree-item";
import { cn } from "@/lib/utils";
import type { EntityId } from "@/types/base";

export type DropPlacement = "above" | "below" | "on";

export interface DragData {
  type: "orbat-unit";
  unitId: EntityId;
}

interface DraggableTreeRowProps {
  unitId: EntityId;
  depth: number;
  hasChildren: boolean;
  isOpen: boolean;
  onDrop?: (draggedId: EntityId, targetId: EntityId, placement: DropPlacement, modifiers?: { ctrlKey: boolean; altKey: boolean }) => void;
  children: React.ReactNode;
}

function mapInstructionToPlacement(instruction: Instruction): DropPlacement {
  switch (instruction.type) {
    case "reorder-above":
      return "above";
    case "reorder-below":
      return "below";
    case "make-child":
      return "on";
    case "reparent":
      return "above";
    default:
      return "on";
  }
}

/**
 * Wrapper that makes a tree row draggable and a drop target using
 * @atlaskit/pragmatic-drag-and-drop with tree-item hitbox support.
 */
export function DraggableTreeRow({
  unitId,
  depth,
  hasChildren,
  isOpen,
  onDrop,
  children,
}: DraggableTreeRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dropIndicator, setDropIndicator] = useState<DropPlacement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    return combine(
      draggable({
        element: el,
        getInitialData: () => ({ type: "orbat-unit", unitId } as Record<string, unknown>),
        onDragStart: () => setIsDragging(true),
        onDrop: () => setIsDragging(false),
      }),
      dropTargetForElements({
        element: el,
        getData: ({ input, element }) => {
          const data: Record<string, unknown> = { unitId };
          return attachInstruction(data, {
            input,
            element,
            currentLevel: depth,
            indentPerLevel: 16,
            mode: (hasChildren
              ? isOpen
                ? "expanded"
                : "collapsed"
              : "standard") as any,
            block: [],
          });
        },
        canDrop: ({ source }) => {
          const dragData = source.data as unknown as DragData;
          return dragData.type === "orbat-unit" && dragData.unitId !== unitId;
        },
        onDrag: ({ self }) => {
          const instruction = extractInstruction(self.data);
          if (instruction) {
            setDropIndicator(mapInstructionToPlacement(instruction));
          }
        },
        onDragLeave: () => setDropIndicator(null),
        onDrop: ({ source, self, location }) => {
          setDropIndicator(null);
          const dragData = source.data as unknown as DragData;
          const instruction = extractInstruction(self.data);
          if (!instruction || !onDrop) return;
          const placement = mapInstructionToPlacement(instruction);
          const input = location.current.input;
          onDrop(dragData.unitId, unitId, placement, {
            ctrlKey: input.ctrlKey || input.metaKey,
            altKey: input.altKey,
          });
        },
      }),
    );
  }, [unitId, depth, hasChildren, isOpen, onDrop]);

  return (
    <div ref={ref} className={cn("relative", isDragging && "opacity-40")}>
      {/* Drop indicator: line above */}
      {dropIndicator === "above" && (
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-primary z-10 pointer-events-none" />
      )}
      {/* Drop indicator: line below */}
      {dropIndicator === "below" && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary z-10 pointer-events-none" />
      )}
      {/* Drop indicator: make child (outline) */}
      {dropIndicator === "on" && (
        <div className="absolute inset-0 border-2 border-primary/50 rounded z-10 pointer-events-none" />
      )}
      {children}
    </div>
  );
}
