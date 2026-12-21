import { NextResponse } from "next/server";
import { aiEnabled, rewriteHook, firstLine, AiDisabledError } from "@/lib/gemini";

export async function POST(request: Request) {
  if (!aiEnabled()) {
    return NextResponse.json(
      { error: "AI is disabled — set GEMINI_API_KEY (free at aistudio.google.com/apikey) in .env and restart", disabled: true },
      { status: 503 },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const text = ((body as { text?: string }).text ?? "").trim();
  if (text.length < 10) {
    return NextResponse.json({ error: "Post text must be at least 10 characters" }, { status: 400 });
  }
  try {
    const rewrite = await rewriteHook(text);
    return NextResponse.json({ before: firstLine(text), after: rewrite.after, why: rewrite.why });
  } catch (err) {
    if (err instanceof AiDisabledError) {
      return NextResponse.json({ error: err.message, disabled: true }, { status: 503 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Hook rewrite failed" },
      { status: 502 },
    );
  }
}
