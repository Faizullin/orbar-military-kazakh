import { useRef, forwardRef } from "react";
import { Line } from "react-konva";
import type Konva from "konva";
import type { PolygonShapeFields } from "../../canvas.types";
import type { CanvasElementProps } from "../_shared/element.types";
import { useEditor } from "../../editor-context";

type PolyFields = { _type: "shape" } & PolygonShapeFields;

/** Converts the [{x,y}] array to a flat [x0,y0,x1,y1,...] Konva points array. */
function toFlatPoints(pts: PolygonShapeFields["points"]): number[] {
  return pts.flatMap((p) => [p.x, p.y]);
}

export const PolygonCanvasElement = forwardRef<Konva.Line, CanvasElementProps<PolyFields>>(
  ({ element, fields, isSelected, onSelect, onChange }, ref) => {
    const { transform, properties } = element;
    const { bringToFront, pushCurrentToHistory } = useEditor();

    return (
      <Line
        ref={ref}
        x={transform.x}
        y={transform.y}
        points={toFlatPoints(fields.points)}
        closed={fields.closed ?? true}
        fill={fields.closed !== false ? (fields.fill ?? "#3b82f6") : undefined}
        stroke={fields.stroke ?? "#000000"}
        strokeWidth={fields.strokeWidth ?? 2}
        opacity={fields.opacity ?? 1}
        draggable={!properties?.locked}
        hitStrokeWidth={12}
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
            pushCurrentToHistory();
        }}
      />
    );
  }
);

PolygonCanvasElement.displayName = "PolygonCanvasElement";
