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
      };
      return ouput;
    },
  }),
} as const;

export type SymbolGenerationTools = typeof symbolGenerationTools;
