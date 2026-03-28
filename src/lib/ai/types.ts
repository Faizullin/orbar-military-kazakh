import { type UIMessage, type InferUITools } from "ai";
import type { SymbolGenerationTools } from "./tools";

export type SymbolCanvasUITools = InferUITools<SymbolGenerationTools>;

/**
 * Strongly-typed UIMessage for the symbol generation chat.
 *
 * - METADATA  → unknown  (no per-message metadata needed)
 * - DATA_PARTS → never   (no custom data stream parts)
 * - TOOLS      → inferred from symbolGenerationTools
 *
 * With this type, part.output inside a 'tool-generateSymbol' part is
 * automatically typed as SymbolOutput instead of requiring a cast.
 */
export type SymbolCanvasUIMessage = UIMessage<
  unknown,
  never,
  SymbolCanvasUITools
>;
