import { useRef, useEffect, forwardRef } from "react";
import { Circle } from "react-konva";
import type Konva from "konva";
import type { CircleShapeFields } from "../../canvas.types";
import type { CanvasElementProps } from "../_shared/element.types";
import { useEditor } from "../../editor-context";

type CircleFields = { _type: "shape" } & CircleShapeFields;

export const CircleCanvasElement = forwardRef<Konva.Circle, CanvasElementProps<CircleFields>>(
  ({ element, fields, isSelected, onSelect, onChange }, ref) => {
    const { transform, properties } = element;
    const { bringToFront, pushCurrentToHistory } = useEditor();

    return (
      <Circle
        ref={ref}
        draggable={!properties?.locked}
        x={transform.x}
        y={transform.y}
        radius={fields.radius}
        fill={fields.fill}
        stroke={fields.stroke ?? undefined}
        strokeWidth={fields.strokeWidth}
        rotation={transform.rotation}
        opacity={fields.opacity ?? 1}
        onClick={onSelect}
        onTap={onSelect}
        onDragStart={() => {
          bringToFront(element.id);
        }}
        onDragEnd={(e) => {
          onChange({ transform: { ...transform, x: e.target.x(), y: e.target.y() } });
          pushCurrentToHistory();
        }}
        onTransformEnd={(e) => {
          const node = e.target;
          const scaleX = node.scaleX();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            transform: { ...transform, x: node.x(), y: node.y(), rotation: node.rotation() },
            fields: { ...fields, radius: Math.max(2, (fields.radius || 25) * scaleX) },
          });
          pushCurrentToHistory();
        }}
      />
    );
  }
);

CircleCanvasElement.displayName = "CircleCanvasElement";
