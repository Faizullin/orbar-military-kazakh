import { useRef, forwardRef } from "react";
import { Line, Circle } from "react-konva";
import type Konva from "konva";
import type { LineShapeFields } from "../../canvas.types";
import type { CanvasElementProps } from "../_shared/element.types";
import { useEditor } from "../../editor-context";

type LFields = { _type: "shape" } & LineShapeFields;

export const LineCanvasElement = forwardRef<Konva.Line, CanvasElementProps<LFields>>(
  ({ element, fields, isSelected, onSelect, onChange }, ref) => {
    const { properties } = element;
    const { bringToFront, pushCurrentToHistory, selectedIds } = useEditor();

    // Only show vertex handles if ONLY this element is selected
    const showHandles = isSelected && selectedIds.length === 1 && !properties?.locked;

    return (
      <>
        <Line
          ref={ref}
          x={0}
          y={0}
          points={[fields.x1, fields.y1, fields.x2, fields.y2]}
          stroke={fields.stroke ?? "#000000"}
          strokeWidth={fields.strokeWidth ?? 2}
          lineCap={fields.lineCap ?? "butt"}
          dash={fields.dashArray}
          opacity={fields.opacity ?? 1}
          draggable={!properties?.locked}
          hitStrokeWidth={12}
          onClick={onSelect}
          onTap={onSelect}
          onDragStart={() => {
            bringToFront(element.id);
          }}
          onDragEnd={(e) => {
            const dx = e.target.x();
            const dy = e.target.y();
            e.target.x(0);
            e.target.y(0);
            onChange({
              fields: {
                ...fields,
                x1: fields.x1 + dx,
                y1: fields.y1 + dy,
                x2: fields.x2 + dx,
                y2: fields.y2 + dy,
              },
            });
            pushCurrentToHistory();
          }}
          onTransformEnd={() => {
              pushCurrentToHistory();
          }}
        />
        {showHandles && (
          <>
            <Circle
              x={fields.x1}
              y={fields.y1}
              radius={6}
              fill="white"
              stroke="#3b82f6"
              strokeWidth={2}
              draggable
              onDragMove={(e) => {
                const stage = e.target.getStage();
                if (!stage) return;
                onChange({
                  fields: { ...fields, x1: e.target.x(), y1: e.target.y() }
                });
              }}
              onDragEnd={() => pushCurrentToHistory()}
              onMouseEnter={(e) => {
                const container = e.target.getStage()?.container();
                if (container) container.style.cursor = "move";
              }}
              onMouseLeave={(e) => {
                const container = e.target.getStage()?.container();
                if (container) container.style.cursor = "default";
              }}
            />
            <Circle
              x={fields.x2}
              y={fields.y2}
              radius={6}
              fill="white"
              stroke="#3b82f6"
              strokeWidth={2}
              draggable
              onDragMove={(e) => {
                const stage = e.target.getStage();
                if (!stage) return;
                onChange({
                  fields: { ...fields, x2: e.target.x(), y2: e.target.y() }
                });
              }}
              onDragEnd={() => pushCurrentToHistory()}
              onMouseEnter={(e) => {
                const container = e.target.getStage()?.container();
                if (container) container.style.cursor = "move";
              }}
              onMouseLeave={(e) => {
                const container = e.target.getStage()?.container();
                if (container) container.style.cursor = "default";
              }}
            />
          </>
        )}
      </>
    );
  }
);

LineCanvasElement.displayName = "LineCanvasElement";
