import { MoveRight } from "lucide-react";
import { ArrowCanvasElement } from "./canvas-element";
import { ArrowPropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const arrowDefinition: ElementDefinition<any> = {
  label: "Arrow",
  icon: MoveRight,
  canvasElement: ArrowCanvasElement,
  propertiesFields: ArrowPropertiesFields,
  createDefault: () => ({
    type: "shape",
    transform: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "shape",
      shapeType: "arrow",
      x1: 200,
      y1: 270,
      x2: 400,
      y2: 270,
      arrowHead: "end",
      arrowSize: 10,
      stroke: "#000000",
      strokeWidth: 2,
      lineCap: "butt",
      opacity: 1,
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
