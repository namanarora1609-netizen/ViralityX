import { NextResponse } from "next/server";
import { aiEnabled, analyzePost, AiDisabledError } from "@/lib/gemini";
import { scoreText } from "@/lib/scorer";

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
  const b = body as { text?: string; hasImage?: boolean; hasVideo?: boolean; isThread?: boolean; hoursAgo?: number };
  const text = (b.text ?? "").trim();
  if (text.length < 10) {
    return NextResponse.json({ error: "Post text must be at least 10 characters" }, { status: 400 });
  }
  const result = scoreText({
    text,
    hasImage: Boolean(b.hasImage),
    hasVideo: Boolean(b.hasVideo),
    isThread: Boolean(b.isThread),
    hoursAgo: Number.isFinite(b.hoursAgo) ? Math.max(0, Number(b.hoursAgo)) : 0,
  });
  try {
    const analysis = await analyzePost(text, {
      virality: result.virality,
      combo: result.combo,
      strengths: result.strengths.map((s) => `${s.feature}: ${s.detail}`),
      weaknesses: result.weaknesses.map((s) => `${s.feature}: ${s.detail}`),
    });
    return NextResponse.json({
      analysis,
      engineResult: { virality: result.virality, combo: result.combo },
    });
  } catch (err) {
    if (err instanceof AiDisabledError) {
      return NextResponse.json({ error: err.message, disabled: true }, { status: 503 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI analysis failed" },
      { status: 502 },
    );
  }
}
