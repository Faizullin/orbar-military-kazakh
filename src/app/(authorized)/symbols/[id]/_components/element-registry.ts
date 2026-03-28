import type { CanvasFields } from "./canvas.types";
import type { ElementDefinition } from "./elements/_shared/element.types";
import { rectDefinition } from "./elements/rect";
import { circleDefinition } from "./elements/circle";
import { lineDefinition } from "./elements/line";
import { arrowDefinition } from "./elements/arrow";
import { arcDefinition } from "./elements/arc";
import { polygonDefinition } from "./elements/polygon";
import { textDefinition } from "./elements/text";
import { milsymbolDefinition } from "./elements/milsymbol";

// Maps a type key to its element definition.
// Shape sub-types use the "shape:<shapeType>" pattern.
export const elementRegistry: Record<string, ElementDefinition<any>> = {
  "shape:rect": rectDefinition,
  "shape:circle": circleDefinition,
  "shape:line": lineDefinition,
  "shape:arrow": arrowDefinition,
  "shape:arc": arcDefinition,
  "shape:polygon": polygonDefinition,
  text: textDefinition,
  milsymbol: milsymbolDefinition,
};

// Ordered list used by the toolbar to render add-element buttons.
export const TOOLBAR_ELEMENT_KEYS = [
  "shape:rect",
  "shape:circle",
  "shape:line",
  "shape:arrow",
  "shape:arc",
  "shape:polygon",
  "text",
  "milsymbol",
] as const;

export function getElementKey(fields: CanvasFields): string {
  return fields._type === "shape" ? `shape:${fields.shapeType}` : fields._type;
}
