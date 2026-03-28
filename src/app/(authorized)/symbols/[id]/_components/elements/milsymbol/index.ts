import { Shield } from "lucide-react";
import { MilSymbolCanvasElement } from "./canvas-element";
import { MilSymbolPropertiesFields } from "./properties-fields";
import type { ElementDefinition } from "../_shared/element.types";

export const milsymbolDefinition: ElementDefinition<any> = {
  label: "Military Symbol",
  icon: Shield,
  canvasElement: MilSymbolCanvasElement,
  propertiesFields: MilSymbolPropertiesFields,
  createDefault: () => ({
    type: "milsymbol",
    transform: { x: 250, y: 250, rotation: 0, scaleX: 1, scaleY: 1 },
    fields: {
      _type: "milsymbol",
      sidc: "SFG-UCI----",
      size: 40,
      opacity: 1,
    },
    properties: { zIndex: 0, locked: false, visible: true },
  }),
};
