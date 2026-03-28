import { Minus } from "lucide-react";
import { LineCanvasElement } from "./canvas-element";
import { LinePropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const lineDefinition: ElementDefinition<any> = {
  label: "Line",
  icon: Minus,
  canvasElement: LineCanvasElement,
  propertiesFields: LinePropertiesFields,
  createDefault: () => ({
    type: "shape",
    transform: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "shape",
      shapeType: "line",
      x1: 200,
      y1: 250,
      x2: 400,
      y2: 250,
      stroke: "#000000",
      strokeWidth: 2,
      lineCap: "butt",
      opacity: 1,
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
