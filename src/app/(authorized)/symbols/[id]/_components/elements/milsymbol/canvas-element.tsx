"use client";

import { useRef, useEffect, useState } from "react";
import { Image as KonvaImage, Transformer } from "react-konva";
import ms from "milsymbol";
import useImage from "use-image";
import type Konva from "konva";
import type { MilSymbolFields, CanvasFields } from "../../canvas.types";
import type { CanvasElementProps } from "../_shared/element.types";

type MilFields = { _type: "milsymbol" } & MilSymbolFields;

export function MilSymbolCanvasElement({
  element,
  fields,
  isSelected,
  onSelect,
  onChange,
}: CanvasElementProps<MilFields>) {
  const shapeRef = useRef<Konva.Image>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [url, setUrl] = useState<string>("");
  const { transform, properties } = element;

  useEffect(() => {
    const symbol = new ms.Symbol(fields.sidc || "SFG-UCI----", {
      size: fields.size || 40,
    });
    setUrl(symbol.toDataURL());
  }, [fields.sidc, fields.size]);

  const [image] = useImage(url);

  useEffect(() => {
    if (isSelected && trRef.current && shapeRef.current) {
      trRef.current.nodes([shapeRef.current]);
      trRef.current.getLayer()?.batchDraw();
    }
  }, [isSelected, image]);

  if (!image) return null;

  return (
    <>
      <KonvaImage
        ref={shapeRef}
        image={image}
        x={transform.x}
        y={transform.y}
        rotation={transform.rotation}
        opacity={fields.opacity ?? 1}
        draggable={!properties?.locked}
        onClick={onSelect}
        onTap={onSelect}
        onDragEnd={(e) =>
          onChange({ transform: { ...transform, x: e.target.x(), y: e.target.y() } })
        }
        onTransformEnd={() => {
          const node = shapeRef.current;
          if (!node) return;
          const scaleX = node.scaleX();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            transform: { ...transform, x: node.x(), y: node.y(), rotation: node.rotation() },
            fields: {
              ...fields,
              size: Math.max(10, (fields.size || 40) * scaleX),
            } as CanvasFields,
          });
        }}
      />
      {isSelected && (
        <Transformer
          ref={trRef}
          enabledAnchors={["top-left", "top-right", "bottom-left", "bottom-right"]}
          boundBoxFunc={(oldBox, newBox) =>
            newBox.width < 10 || newBox.height < 10 ? oldBox : newBox
          }
        />
      )}
    </>
  );
}
