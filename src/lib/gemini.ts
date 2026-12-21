/**
 * Gemini integration via the free Google AI Studio REST API
 * (https://generativelanguage.googleapis.com/v1beta). Key comes from the
 * GEMINI_API_KEY env var — never committed. When absent, every AI route
 * returns an honest disabled state and the UI says so.
 */

const BASE = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

export function aiEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export class AiDisabledError extends Error {
  constructor() {
    super("AI is disabled — set GEMINI_API_KEY (free at aistudio.google.com/apikey) in .env and restart");
    this.name = "AiDisabledError";
  }
}

export interface AiAnalysis {
  verdict: string;
  drivers: { name: string; why: string }[];
  risks: { name: string; why: string }[];
}

export interface HookRewrite {
  after: string;
  why: string;
}

export async function generate(prompt: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiDisabledError();
  const res = await fetch(`${BASE}/models/${GEMINI_MODEL}:generateContent?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 1200,
        responseMimeType: "application/json",
      },
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini API ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

function parseJson<T>(raw: string): T {
  const cleaned = raw.trim().replace(/^```(json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error("Could not parse Gemini's JSON response");
  }
}

const ALGO_CONTEXT = `You are the AI analyst for ViralityX, a tool built on X's open-source recommendation
algorithm (twitter/the-algorithm). Key published facts you may reference:
- Heavy Ranker weights: reply 13.5, good_profile_click 12.0, good_click 11.0, good_click_v2 10.0,
  retweet 1.0, fav 0.5, video_playback50 0.005, reply_engaged_by_author 75.0,
  negative_feedback_v2 -74.0, report -369.0.
- Age decay: half-life 360 minutes, floor 0.6 (Earlybird ranking.thrift).
- Out-of-network reach: SimClusters communities, second-degree connection requirement.
- External links and spam signals trigger filters (OutOfNetworkCompetitorURLFilter, report weight -369).
Be concrete and specific to THIS post. Never invent engagement numbers.`;

export function buildAnalysisPrompt(
  text: string,
  engineResult: { virality: number; combo: number; strengths: string[]; weaknesses: string[] },
): string {
  const prompt = `${ALGO_CONTEXT}

Post to analyze:
"""
${text}
"""

ViralityX's weights-engine already computed: virality score ${engineResult.virality}/100,
combined score ${engineResult.combo}. Engine-flagged strengths: ${engineResult.strengths.join("; ") || "none"}.
Engine-flagged weaknesses: ${engineResult.weaknesses.join("; ") || "none"}.

Return ONLY JSON with this exact shape:
{"verdict": "<one punchy sentence, max 30 words, your qualitative take>",
 "drivers": [{"name": "<short label>", "why": "<why it helps virality, referencing algorithm mechanics where true>"}],
 "risks": [{"name": "<short label>", "why": "<why it hurts, referencing algorithm mechanics where true>"}]}
2-4 drivers, 2-4 risks. Go beyond what the weights engine already said; add angle, tone,
timing, audience and framing insights.`;
  return prompt;
}

export async function analyzePost(
  text: string,
  engineResult: { virality: number; combo: number; strengths: string[]; weaknesses: string[] },
): Promise<AiAnalysis> {
  return parseJson<AiAnalysis>(await generate(buildAnalysisPrompt(text, engineResult)));
}

export function buildRewritePrompt(text: string): string {
  const prompt = `${ALGO_CONTEXT}

Post:
"""
${text}
"""

Task: rewrite ONLY the opening line (the hook) so it maximizes predicted conversation clicks
(good_click 11.0), profile clicks (good_profile_click 12.0) and replies (reply 13.5) without
changing the post's meaning, facts or voice. Keep it human, no hashtags, no emojis unless the
original uses them, under 200 characters.

Return ONLY JSON:
{"after": "<the rewritten opening line only>",
 "why": "<one sentence explaining which algorithm mechanics this targets>"}`;
  return prompt;
}

export async function rewriteHook(text: string): Promise<HookRewrite> {
  return parseJson<HookRewrite>(await generate(buildRewritePrompt(text)));
}

/** First line of the post — what the hook rewriter treats as "before". */
export function firstLine(text: string): string {
  const line = text.trim().split(/\n|\.\s/)[0] ?? "";
  return line.length > 280 ? line.slice(0, 280) + "…" : line;
}
