import { Pentagon } from "lucide-react";
import { PolygonCanvasElement } from "./canvas-element";
import { PolygonPropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const polygonDefinition: ElementDefinition<any> = {
  label: "Polygon",
  icon: Pentagon,
  canvasElement: PolygonCanvasElement,
  propertiesFields: PolygonPropertiesFields,
  createDefault: () => ({
    type: "shape",
    transform: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "shape",
      shapeType: "polygon",
      points: [
        { x: 300, y: 200 },
        { x: 400, y: 250 },
        { x: 370, y: 350 },
        { x: 230, y: 350 },
        { x: 200, y: 250 },
      ],
      closed: true,
      fill: "#3b82f6",
      stroke: "#000000",
      strokeWidth: 2,
      opacity: 1,
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
