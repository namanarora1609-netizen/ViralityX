import { NextResponse } from "next/server";
import { aiEnabled, GEMINI_MODEL } from "@/lib/gemini";

export async function GET() {
  return NextResponse.json({
    enabled: aiEnabled(),
    model: GEMINI_MODEL,
    provider: "gemini-api",
  });
}
