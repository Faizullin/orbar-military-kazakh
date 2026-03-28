import { PieChart } from "lucide-react";
import { ArcCanvasElement } from "./canvas-element";
import { ArcPropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const arcDefinition: ElementDefinition<any> = {
  label: "Arc",
  icon: PieChart,
  canvasElement: ArcCanvasElement,
  propertiesFields: ArcPropertiesFields,
  createDefault: () => ({
    type: "shape",
    transform: { x: 300, y: 300, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "shape",
      shapeType: "arc",
      radius: 80,
      startAngle: 0,
      endAngle: 270,
      closed: false,
      fill: "#3b82f6",
      stroke: "#000000",
      strokeWidth: 2,
      opacity: 1,
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
