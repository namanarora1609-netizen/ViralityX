import { NextResponse } from "next/server";
import { aiEnabled, generate, buildAnalysisPrompt, AiDisabledError, GEMINI_MODEL } from "@/lib/gemini";
import { scoreText } from "@/lib/scorer";
import { getSetting } from "@/lib/db";
import { runAiEngine, stripJson, EngineError, parseConfig, type AiAnalysisLike, type EngineId } from "@/lib/engine-helpers";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const b = body as { text?: string; hasImage?: boolean; hasVideo?: boolean; isThread?: boolean; hoursAgo?: number; engine?: string };
  const text = (b.text ?? "").trim();
  if (text.length < 10) {
    return NextResponse.json({ error: "Post text must be at least 10 characters" }, { status: 400 });
  }
  const config = parseConfig(getSetting("engines_config"));
  const result = scoreText({
    text,
    hasImage: Boolean(b.hasImage),
    hasVideo: Boolean(b.hasVideo),
    isThread: Boolean(b.isThread),
    hoursAgo: Number.isFinite(b.hoursAgo) ? Math.max(0, Number(b.hoursAgo)) : 0,
  });
  const prompt = buildAnalysisPrompt(text, {
    virality: result.virality,
    combo: result.combo,
    strengths: result.strengths.map((s) => `${s.feature}: ${s.detail}`),
    weaknesses: result.weaknesses.map((s) => `${s.feature}: ${s.detail}`),
  });
  const viaApi = async () => {
    if (!aiEnabled()) throw new AiDisabledError();
    return generate(prompt);
  };
  try {
    const { raw, engine } = await runAiEngine(prompt, b.engine as EngineId | undefined, config, viaApi);
    const analysis = JSON.parse(stripJson(raw)) as AiAnalysisLike;
    if (!analysis.verdict || !Array.isArray(analysis.drivers) || !Array.isArray(analysis.risks)) {
      throw new Error(`Engine ${engine} returned an unexpected JSON shape`);
    }
    return NextResponse.json({
      analysis,
      engineUsed: engine,
      model: engine === "gemini-api" ? GEMINI_MODEL : engine,
      engineResult: { virality: result.virality, combo: result.combo },
    });
  } catch (err) {
    if (err instanceof AiDisabledError) {
      return NextResponse.json({ error: err.message, disabled: true }, { status: 503 });
    }
    if (err instanceof EngineError) {
      return NextResponse.json({ error: err.message, engine: true }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI analysis failed" },
      { status: 502 },
    );
  }
}
