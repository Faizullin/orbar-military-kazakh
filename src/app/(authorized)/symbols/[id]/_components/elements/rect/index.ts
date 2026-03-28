import { Square } from "lucide-react";
import { RectCanvasElement } from "./canvas-element";
import { RectPropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const rectDefinition: ElementDefinition<any> = {
  label: "Rectangle",
  icon: Square,
  canvasElement: RectCanvasElement,
  propertiesFields: RectPropertiesFields,
  createDefault: () => ({
    type: "shape",
    transform: { x: 250, y: 250, width: 100, height: 100, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "shape",
      shapeType: "rect",
      fill: "#3b82f6",
      stroke: "#000000",
      strokeWidth: 2,
      cornerRadius: 0,
      opacity: 1,
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
