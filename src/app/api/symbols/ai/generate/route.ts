import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { convertToModelMessages, streamText } from "ai";
import { NextRequest } from "next/server";
import { symbolGenerationTools } from "@/lib/ai/tools";
import { env } from "@/env.mjs";
import { SymbolCanvasUIMessage } from "@/lib/ai/types";

const google = createGoogleGenerativeAI({
  apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY!,
});

const SYSTEM_PROMPT = `
You are an expert Frontend Developer and Russian Military Symbology Specialist. 
Your task: Analyze the provided image, extract text (e.g., "3 мсп", "КЛЕЩЕЕВКА"), and generate Konva.js code to recreate it.

EXECUTION CONTEXT (CRITICAL):
- The environment ALREADY has "container" (a Konva.Layer or Group), "stage" (the Stage), and "Konva" defined.
- DO NOT initialize "new Konva.Stage" or "new Konva.Layer".
- DO NOT use imports or require statements.
- Start by calculating center: "const cx = stage.width() / 2; const cy = stage.height() / 2;"
- Wrap everything in ONE "new Konva.Group({ x: cx, y: cy })".
- Add all shapes to that group, then "container.add(group);".

SYMBOL RULES (RUSSIAN TACTICAL):
1. Color: Use Red (#FF0000) for all hostile unit frames and text.
2. Frame: Use a Konva.Rect for the main unit boundary.
3. Icons: Use Konva.Ellipse for tanks, Konva.Line for infantry 'X', or Konva.Circle for specific HQ dots.
4. Text: Use Konva.Text for labels like "3 мсп". Ensure Cyrillic support by not escaping characters.

OUTPUT:
- Provide ONLY valid, runnable JavaScript code in the "code" field.
- No markdown backticks (e.g., no \`\`\`javascript).
- Provide a summary of what you saw in the "description" field.
`.trim();

export async function POST(req: NextRequest) {
  const { messages = [] } = await req.json();

  console.log("[generate-demo] Received messages:", messages);
  const messagesConverted = await convertToModelMessages<SymbolCanvasUIMessage>(messages);
  console.log("[generate-demo] Converted messages:", messagesConverted);


  const result = streamText({
    model: google("gemini-3-flash-preview"),
    system: SYSTEM_PROMPT,
    messages: messagesConverted,
    tools: symbolGenerationTools,
    toolChoice: "required",
  });

  return result.toUIMessageStreamResponse();
}