import { useRef, useEffect, forwardRef } from "react";
import { Arc } from "react-konva";
import type Konva from "konva";
import type { ArcShapeFields } from "../../canvas.types";
import type { CanvasElementProps } from "../_shared/element.types";
import { useEditor } from "../../editor-context";

type ArcFields = { _type: "shape" } & ArcShapeFields;

export const ArcCanvasElement = forwardRef<Konva.Arc, CanvasElementProps<ArcFields>>(
  ({ element, fields, isSelected, onSelect, onChange }, ref) => {
    const { transform, properties } = element;
    const { bringToFront, pushCurrentToHistory } = useEditor();

    // Konva Arc: `angle` is the sweep, rotation is the start angle
    const sweep = fields.endAngle - fields.startAngle;

    return (
      <Arc
        ref={ref}
        draggable={!properties?.locked}
        x={transform.x}
        y={transform.y}
        innerRadius={0}
        outerRadius={fields.radius}
        angle={sweep}
        rotation={fields.startAngle}
        closed={fields.closed}
        fill={fields.closed ? (fields.fill ?? "#3b82f6") : undefined}
        stroke={fields.stroke ?? "#000000"}
        strokeWidth={fields.strokeWidth ?? 2}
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
            fields: { ...fields, radius: Math.max(2, fields.radius * scaleX) },
          });
          pushCurrentToHistory();
        }}
      />
    );
  }
);

ArcCanvasElement.displayName = "ArcCanvasElement";
