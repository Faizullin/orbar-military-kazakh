import { Type } from "lucide-react";
import { TextCanvasElement } from "./canvas-element";
import { TextPropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const textDefinition: ElementDefinition<any> = {
  label: "Text",
  icon: Type,
  canvasElement: TextCanvasElement,
  propertiesFields: TextPropertiesFields,
  createDefault: () => ({
    type: "text",
    transform: { x: 250, y: 250, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "text",
      text: "New Text",
      fontSize: 24,
      fontFamily: "Arial",
      color: "#000000",
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
