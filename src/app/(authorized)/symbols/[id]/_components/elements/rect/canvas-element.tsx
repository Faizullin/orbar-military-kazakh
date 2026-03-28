import { useRef, useEffect, forwardRef } from "react";
import { Rect } from "react-konva";
import type Konva from "konva";
import type { RectShapeFields, CanvasObject } from "../../canvas.types";
import type { CanvasElementProps } from "../_shared/element.types";
import { useEditor } from "../../editor-context";

type RectFields = { _type: "shape" } & RectShapeFields;

export const RectCanvasElement = forwardRef<Konva.Rect, CanvasElementProps<RectFields>>(
  ({ element, fields, isSelected, onSelect, onChange }, ref) => {
    const { transform, properties } = element;
    const { bringToFront, pushCurrentToHistory } = useEditor();

    return (
      <Rect
        ref={ref}
        draggable={!properties?.locked}
        x={transform.x}
        y={transform.y}
        width={transform.width ?? 100}
        height={transform.height ?? 100}
        fill={fields.fill}
        stroke={fields.stroke ?? undefined}
        strokeWidth={fields.strokeWidth}
        cornerRadius={fields.cornerRadius}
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
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            transform: {
              ...transform,
              x: node.x(),
              y: node.y(),
              rotation: node.rotation(),
              width: Math.max(5, (transform.width ?? 100) * scaleX),
              height: Math.max(5, (transform.height ?? 100) * scaleY),
            },
          });
          pushCurrentToHistory();
        }}
      />
    );
  }
);

RectCanvasElement.displayName = "RectCanvasElement";
