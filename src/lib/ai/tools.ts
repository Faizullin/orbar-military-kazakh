import { tool } from "ai";
import { SymbolOutputSchema } from "@/app/(authorized)/symbols/[id]/_components/ai-generate-schema";

/**
 * All tools used in the symbol generation AI chat.
 * Shared between the route (execute) and the client (types via InferUITools).
 */
export const symbolGenerationTools = {
  generateSymbol: tool({
    description:
      "Main tool to generate output.",
    inputSchema: SymbolOutputSchema,
    execute: async (args) => {
      const ouput = {
        ...args,
//         code: `
// const cx = stage.width() / 2;
// const cy = stage.height() / 2;
// const group = new Konva.Group({ x: cx, y: cy }); 
// const arrowFrame = new Konva.Line({
//   points: [-60, 0, -20, -30, 60, -30, 60, 30, -20, 30], 
//   closed: true, 
//   stroke: \"#FF0000\", 
//   strokeWidth: 4,
//   lineJoin: \"miter\"
// }); 
// const innerLine = new Konva.Line({ points: [45, -30, 45, 30], stroke: \"#FF0000\", strokeWidth: 4 }); 
// group.add(arrowFrame); 
// group.add(innerLine); 
// container.add(group);`
      }
      return ouput
    },
  }),
} as const;

export type SymbolGenerationTools = typeof symbolGenerationTools;
