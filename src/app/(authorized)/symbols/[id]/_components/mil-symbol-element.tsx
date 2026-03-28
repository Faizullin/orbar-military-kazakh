import { useRef, useEffect, useState, forwardRef } from "react";
import { Image as KonvaImage } from "react-konva";
import ms from "milsymbol";
import useImage from "use-image";
import type Konva from "konva";
import type { CanvasObject, MilSymbolFields, CanvasFields } from "./canvas.types";
import type { CanvasElementProps } from "./elements/_shared/element.types";
import { useEditor } from "./editor-context";

export const MilSymbolElement = forwardRef<Konva.Image, CanvasElementProps<MilSymbolFields>>(
  ({ element, isSelected, onSelect, onChange }, ref) => {
    const { transform, properties } = element;
    const { bringToFront, pushCurrentToHistory } = useEditor();
    const [url, setUrl] = useState<string>("");

    const milFields = element.fields as MilSymbolFields;

    useEffect(() => {
      const symbol = new ms.Symbol(milFields.sidc || "SFG-UCI----", {
        size: milFields.size || 40,
      });
      setUrl(symbol.toDataURL());
    }, [milFields?.sidc, milFields?.size]);

    const [image] = useImage(url);

    if (!image) return null;

    return (
      <KonvaImage
        ref={ref}
        image={image}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation}
        draggable={!properties?.locked}
        onClick={onSelect}
        onTap={onSelect}
        onDragStart={() => {
          bringToFront(element.id);
        }}
        onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
          onChange({
            transform: {
              ...transform,
              x: e.target.x(),
              y: e.target.y(),
            },
          });
          pushCurrentToHistory();
        }}
        onTransformEnd={(e) => {
          // This will be handled by the centralized transformer's onTransformEnd,
          // but we still need to update individual properties here if we want 
          // to reset scale (which is a good practice for symbols)
          const node = e.target;
          const scaleX = node.scaleX();
          node.scaleX(1);
          node.scaleY(1);

          onChange({
            transform: {
              ...transform,
              x: node.x(),
              y: node.y(),
              rotation: node.rotation(),
            },
            fields: {
              ...milFields,
              size: Math.max(10, (milFields.size || 40) * scaleX),
            } as CanvasFields,
          });
        }}
      />
    );
  }
);

MilSymbolElement.displayName = "MilSymbolElement";
