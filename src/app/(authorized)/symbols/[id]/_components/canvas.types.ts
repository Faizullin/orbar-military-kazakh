import { z } from "zod";

// ============================================================
// canvas.types.ts
// Ported from Django canvas serializers → Prisma/Next.js
// All "string field" references match Prisma's Json scalar
// ============================================================

// ─── Zod Schemas for Validation ──────────────────────────────

export const CanvasObjectTransformSchema = z.object({
  x: z.number(),
  y: z.number(),
  rotation: z.number().optional().default(0),
  scaleX: z.number().optional().default(1),
  scaleY: z.number().optional().default(1),
  width: z.number().nullable().optional(),
  height: z.number().nullable().optional(),
});

export const CanvasObjectStyleSchema = z.object({
  backgroundColor: z.string().nullable().optional(),
  borderColor: z.string().nullable().optional(),
  borderWidth: z.number().optional().default(0),
  borderRadius: z.number().optional().default(0),
  opacity: z.number().optional().default(1),
  shadow: z.record(z.string(), z.unknown()).optional(),
});

export const CanvasObjectPropertiesSchema = z.object({
  zIndex: z.number().optional().default(0),
  locked: z.boolean().optional().default(false),
  visible: z.boolean().optional().default(true),
  name: z.string().optional(),
});

export const ShapeBaseSchema = z.object({
  fill: z.string().optional().default("#3b82f6"),
  stroke: z.string().nullable().optional(),
  strokeWidth: z.number().optional().default(1),
  opacity: z.number().optional().default(1),
});

export const RectShapeFieldsSchema = ShapeBaseSchema.extend({
  shapeType: z.literal("rect"),
  cornerRadius: z.number().optional().default(0),
});

export const CircleShapeFieldsSchema = ShapeBaseSchema.extend({
  shapeType: z.literal("circle"),
  radius: z.number(),
});

export const LineShapeFieldsSchema = ShapeBaseSchema.extend({
  shapeType: z.literal("line"),
  x1: z.number(),
  y1: z.number(),
  x2: z.number(),
  y2: z.number(),
  lineCap: z.enum(["butt", "round", "square"]).optional().default("butt"),
  dashArray: z.array(z.number()).optional(),
});

export const ArrowShapeFieldsSchema = ShapeBaseSchema.extend({
  shapeType: z.literal("arrow"),
  x1: z.number(),
  y1: z.number(),
  x2: z.number(),
  y2: z.number(),
  arrowHead: z.enum(["end", "start", "both", "none"]).optional().default("end"),
  arrowSize: z.number().optional().default(10),
  lineCap: z.enum(["butt", "round", "square"]).optional().default("butt"),
  dashArray: z.array(z.number()).optional(),
});

export const ArcShapeFieldsSchema = ShapeBaseSchema.extend({
  shapeType: z.literal("arc"),
  radius: z.number().min(1),
  startAngle: z.number(),
  endAngle: z.number(),
  closed: z.boolean().optional().default(false),
});

export const PolygonShapeFieldsSchema = ShapeBaseSchema.extend({
  shapeType: z.literal("polygon"),
  points: z.array(z.object({ x: z.number(), y: z.number() })).min(2),
  closed: z.boolean().optional().default(true),
});

export const MilSymbolFieldsSchema = z.object({
  sidc: z.string(),
  size: z.number().optional().default(40),
  opacity: z.number().optional().default(1),
});

export const TextFieldsSchema = z.object({
  text: z.string(),
  fontFamily: z.string().optional().default("Arial"),
  fontSize: z.number().optional().default(16),
  fontWeight: z.string().optional().default("normal"),
  fontStyle: z.string().optional().default("normal"),
  textAlign: z.string().optional().default("left"),
  textDecoration: z.string().optional().default("none"),
  color: z.string().optional().default("#000000"),
  lineHeight: z.number().optional().default(1.2),
  letterSpacing: z.number().optional().default(0),
});

export const CanvasFieldsSchema = z.discriminatedUnion("_type", [
  z.object({ _type: z.literal("text") }).merge(TextFieldsSchema),
  z.object({ _type: z.literal("image") }).extend({ image_id: z.number() }),
  z.object({ _type: z.literal("shape"), shapeType: z.literal("rect") }).merge(RectShapeFieldsSchema),
  z.object({ _type: z.literal("shape"), shapeType: z.literal("circle") }).merge(CircleShapeFieldsSchema),
  LineShapeFieldsSchema.extend({ _type: z.literal("shape") }),
  ArrowShapeFieldsSchema.extend({ _type: z.literal("shape") }),
  ArcShapeFieldsSchema.extend({ _type: z.literal("shape") }),
  PolygonShapeFieldsSchema.extend({ _type: z.literal("shape") }),
  z.object({ _type: z.literal("milsymbol") }).merge(MilSymbolFieldsSchema),
]);

export const CanvasObjectSchema = z.object({
  id: z.string(),
  type: z.enum(["text", "image", "shape", "milsymbol"]),
  transform: CanvasObjectTransformSchema,
  style: CanvasObjectStyleSchema.optional(),
  properties: CanvasObjectPropertiesSchema.optional(),
  fields: CanvasFieldsSchema,
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const BoardTransformSchema = z.object({
  x: z.number().optional().default(0),
  y: z.number().optional().default(0),
  width: z.number().min(1),
  height: z.number().min(1),
});

export const BoardFieldsSchema = z.object({
  backgroundColor: z.string().optional().default("#ffffff"),
});

export const BoardObjectSchema = z.object({
  id: z.literal("board"),
  type: z.literal("board"),
  transform: BoardTransformSchema,
  fields: BoardFieldsSchema,
});

export const CanvasContentSchema = z.object({
  version: z.string().optional().default("1.0"),
  board: BoardObjectSchema,
  objects: z.array(CanvasObjectSchema),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

// ─── Shared primitives ───────────────────────────────────────

export type CanvasObjectType = "text" | "image" | "shape" | "milsymbol";

// ─── Transform ───────────────────────────────────────────────

export interface CanvasObjectTransform {
  x: number;
  y: number;
  rotation?: number;   // default 0
  scaleX?: number;     // default 1, min 0.01
  scaleY?: number;     // default 1, min 0.01
  width?: number | null;
  height?: number | null;
}

// ─── Style ───────────────────────────────────────────────────

export interface CanvasObjectStyle {
  backgroundColor?: string | null;
  borderColor?: string | null;
  borderWidth?: number;    // default 0, min 0
  borderRadius?: number;   // default 0, min 0
  opacity?: number;        // default 1, range 0–1
  shadow?: Record<string, unknown>;
}

// ─── Properties ──────────────────────────────────────────────

export interface CanvasObjectProperties {
  zIndex?: number;   // default 0
  locked?: boolean;  // default false
  visible?: boolean; // default true
  name?: string;
}

// ─── Type-specific fields ─────────────────────────────────────

export interface TextFields {
  text: string;
  fontFamily?: string;       // default "Arial"
  fontSize?: number;         // default 16, range 8–200
  fontWeight?: string;       // default "normal"
  fontStyle?: string;        // default "normal"
  textAlign?: string;        // default "left"
  textDecoration?: string;   // default "none"
  color?: string;            // default "#000000"
  lineHeight?: number;       // default 1.2, min 0.5
  letterSpacing?: number;    // default 0
}

export interface ImageFields {
  image_id: number;
}

/** Military Symbol (SID-C) */
export interface MilSymbolFields {
  sidc: string;
  size?: number; // base size
  opacity?: number; // range 0-1
}

// ─── Shape sub-types ─────────────────────────────────────────
// Each shapeType has its own interface with only the fields it needs.
// All share a common base for fill/stroke styling.

export interface ShapeBase {
  fill?: string;         // default "#3b82f6"
  stroke?: string | null;
  strokeWidth?: number;  // default 1, min 0
  opacity?: number;      // default 1, range 0–1 (overrides style-level for convenience)
}

/** Axis-aligned rectangle. Position/size live in transform; cornerRadius is shape-specific. */
export interface RectShapeFields extends ShapeBase {
  shapeType: "rect";
  cornerRadius?: number; // default 0, min 0 — rounded corners
}

/** Full circle defined by its radius. Centre is derived from transform x/y. */
export interface CircleShapeFields extends ShapeBase {
  shapeType: "circle";
  radius: number;        // required, min 1
}

/** Straight line between two absolute canvas points. */
export interface LineShapeFields extends ShapeBase {
  shapeType: "line";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  lineCap?: "butt" | "round" | "square"; // default "butt"
  dashArray?: number[];  // e.g. [5, 5] for dashed lines
}

/** Directed arrow — same geometry as line plus arrowhead control. */
export interface ArrowShapeFields extends ShapeBase {
  shapeType: "arrow";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  arrowHead?: "end" | "start" | "both" | "none"; // default "end"
  arrowSize?: number;   // default 10 — head length in px
  lineCap?: "butt" | "round" | "square";
  dashArray?: number[];
}

/** Circular arc / pie-slice. Angles in degrees, 0 = 3 o'clock. */
export interface ArcShapeFields extends ShapeBase {
  shapeType: "arc";
  radius: number;        // required, min 1
  startAngle: number;    // degrees
  endAngle: number;      // degrees
  /** When true the arc is closed into a pie-slice with fill. Default false (open arc). */
  closed?: boolean;
}

/** Freeform polygon / polyline defined by an explicit point list. */
export interface PolygonShapeFields extends ShapeBase {
  shapeType: "polygon";
  points: Array<{ x: number; y: number }>; // required, min 2
  closed?: boolean; // default true — polygon vs polyline
}

/** Discriminated union — narrow with `fields.shapeType` after checking `type === "shape"`. */
export type ShapeFields =
  | RectShapeFields
  | CircleShapeFields
  | LineShapeFields
  | ArrowShapeFields
  | ArcShapeFields
  | PolygonShapeFields;

export type ShapeType = ShapeFields["shapeType"];

// Discriminated union for type-safe field access across ALL object types.
// For shape objects, narrow further with `fields.shapeType`.
export type CanvasFields =
  | ({ _type: "text" } & TextFields)
  | ({ _type: "image" } & ImageFields)
  | ({ _type: "shape" } & ShapeFields)
  | ({ _type: "milsymbol" } & MilSymbolFields);

// ─── Canvas Object ────────────────────────────────────────────

export interface CanvasObject {
  id: string;
  type: CanvasObjectType;
  transform: CanvasObjectTransform;
  style?: CanvasObjectStyle;
  properties?: CanvasObjectProperties;
  /** Raw JSON stored in the Prisma Json column */
  fields: CanvasFields;
  metadata?: Record<string, unknown>;
}

// ─── Board ───────────────────────────────────────────────────

export interface BoardTransform {
  x?: number;    // default 0
  y?: number;    // default 0
  width: number; // min 1
  height: number;// min 1
}

export interface BoardFields {
  backgroundColor?: string; // default "#ffffff"
}

export interface BoardObject {
  id: "board";
  type: "board";
  transform: BoardTransform;
  fields: BoardFields;
}

// ─── Full Canvas Content (stored as Prisma Json string field) ─

export interface CanvasContent {
  version?: string; // default "1.0"
  board: BoardObject;
  objects: CanvasObject[];
  metadata?: Record<string, unknown>;
}

// ─── Image info (replaces ImageInfoSerializer) ────────────────

export interface ImageInfo {
  id: number;
  label: string;
  image_url: string;
  description?: string;
}
