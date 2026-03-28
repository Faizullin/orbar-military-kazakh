import { Circle } from "lucide-react";
import { CircleCanvasElement } from "./canvas-element";
import { CirclePropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const circleDefinition: ElementDefinition<any> = {
  label: "Circle",
  icon: Circle,
  canvasElement: CircleCanvasElement,
  propertiesFields: CirclePropertiesFields,
  createDefault: () => ({
    type: "shape",
    transform: { x: 300, y: 300, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "shape",
      shapeType: "circle",
      radius: 50,
      fill: "#ef4444",
      stroke: "#000000",
      strokeWidth: 2,
      opacity: 1,
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
