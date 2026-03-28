import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { convertToModelMessages, generateText, Output } from "ai";
import { NextRequest, NextResponse } from "next/server";
import { SymbolOutputSchema } from "@/app/(authorized)/symbols/[id]/_components/ai-generate-schema";

const google = createGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY!,
});

const SYSTEM_PROMPT = `
Your main goal is to annalzye image and show deso[tiotn what do you see. 
If can not view tell no access.
If noim age provided tell no image provided.
`.trim();

export async function POST(req: NextRequest) {
  const { messages = [] } = await req.json();

  const messagesConverted = await convertToModelMessages(messages);

  console.log("[generate-demo] Received messages:", messages);
  console.log("[generate-demo] Converted messages:", messagesConverted);

  const result = await generateText({
    model: google("gemini-3-flash-preview"),
    system: SYSTEM_PROMPT,
    messages: messagesConverted,
    output: Output.object({ schema: SymbolOutputSchema }),
  });

  return NextResponse.json(result.output);
}
