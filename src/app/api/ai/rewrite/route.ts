import { NextResponse } from "next/server";
import { aiEnabled, generate, buildRewritePrompt, firstLine, AiDisabledError, GEMINI_MODEL } from "@/lib/gemini";
import { getSetting } from "@/lib/db";
import { runAiEngine, stripJson, EngineError, parseConfig, type HookRewriteLike, type EngineId } from "@/lib/engine-helpers";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const b = body as { text?: string; engine?: string };
  const text = (b.text ?? "").trim();
  if (text.length < 10) {
    return NextResponse.json({ error: "Post text must be at least 10 characters" }, { status: 400 });
  }
  const config = parseConfig(getSetting("engines_config"));
  const viaApi = async () => {
    if (!aiEnabled()) throw new AiDisabledError();
    return generate(buildRewritePrompt(text));
  };
  try {
    const { raw, engine } = await runAiEngine(buildRewritePrompt(text), b.engine as EngineId | undefined, config, viaApi);
    const rewrite = JSON.parse(stripJson(raw)) as HookRewriteLike;
    if (!rewrite.after || typeof rewrite.why !== "string") {
      throw new Error(`Engine ${engine} returned an unexpected JSON shape`);
    }
    return NextResponse.json({
      before: firstLine(text),
      after: rewrite.after,
      why: rewrite.why,
      engineUsed: engine,
      model: engine === "gemini-api" ? GEMINI_MODEL : engine,
    });
  } catch (err) {
    if (err instanceof AiDisabledError) {
      return NextResponse.json({ error: err.message, disabled: true }, { status: 503 });
    }
    if (err instanceof EngineError) {
      return NextResponse.json({ error: err.message, engine: true }, { status: 409 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Hook rewrite failed" },
      { status: 502 },
    );
  }
}
