"use client";

import { useEffect, useState } from "react";

interface AiAnalysis {
  verdict: string;
  drivers: { name: string; why: string }[];
  risks: { name: string; why: string }[];
}

interface AiResponse {
  analysis?: AiAnalysis;
  before?: string;
  after?: string;
  why?: string;
  engineUsed?: string;
}

interface HookRewrite {
  before: string;
  after: string;
  why: string;
}

type Mode = "analyze" | "rewrite";

export default function AiPanel({ text }: { text: string }) {
  const [status, setStatus] = useState<{ enabled: boolean; model: string; engine?: string } | null>(null);
  const [busy, setBusy] = useState<Mode | null>(null);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const [rewrite, setRewrite] = useState<HookRewrite | null>(null);
  const [engine, setEngine] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai/status")
      .then((r) => r.json())
      .then((d) => setStatus({ enabled: Boolean(d.enabled), model: String(d.model ?? ""), engine: d.engine ? String(d.engine) : undefined }))
      .catch(() => setStatus({ enabled: false, model: "" }));
  }, []);

  async function run(mode: Mode) {
    setBusy(mode);
    setError(null);
    try {
      const res = await fetch(mode === "analyze" ? "/api/ai/analyze" : "/api/ai/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }), // engine omitted → the engine chosen in Settings applies
      });
      const data = (await res.json()) as AiResponse & { error?: string };
      if (!res.ok) {
        setError(data.error ?? "AI request failed");
        return;
      }
      setEngine(data.engineUsed ?? null);
      if (mode === "analyze" && data.analysis) setAnalysis(data.analysis);
      if (mode === "rewrite" && data.after && data.why)
        setRewrite({ before: data.before ?? "", after: data.after, why: data.why });
    } catch {
      setError("Network error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="border-t border-[var(--border)] pt-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">
          AI layer <span className="normal-case tracking-normal text-[var(--faint)]">· qualitative pass on top of the weights engine{engine ? ` · ran via ${engine}` : ""}</span>
        </h3>
        {status && (
          <span className={`chip ${status.enabled ? "text-[var(--good)] border-[rgba(74,222,128,0.3)]" : ""}`}>
            {status.enabled ? `on · ${status.engine ?? status.model}` : "off — no CLI engine or GEMINI_API_KEY"}
          </span>
        )}
        <div className="flex gap-2 ml-auto">
          <button className="btn btn-ghost !py-1.5 !px-4 text-xs" onClick={() => run("analyze")} disabled={busy !== null || (status ? !status.enabled : false)}>
            {busy === "analyze" ? "Analyzing…" : "AI analysis"}
          </button>
          <button className="btn btn-ghost !py-1.5 !px-4 text-xs" onClick={() => run("rewrite")} disabled={busy !== null || (status ? !status.enabled : false)}>
            {busy === "rewrite" ? "Rewriting…" : "Rewrite my hook"}
          </button>
        </div>
      </div>

      {!status?.enabled && (
        <p className="text-xs text-[var(--faint)] leading-relaxed">
          AI features need a free Gemini API key: get one at aistudio.google.com/apikey, put it in{" "}
          <code className="text-[var(--muted)]">.env</code> as{" "}
          <code className="text-[var(--muted)]">GEMINI_API_KEY=…</code> and restart. Everything else works without it.
        </p>
      )}

      {error && <p className="text-xs text-[var(--bad)]">{error}</p>}

      {rewrite && (
        <div className="space-y-3 rise">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--border)] p-4">
              <p className="text-[10px] uppercase tracking-widest text-[var(--faint)] mb-2">Before</p>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{rewrite.before}</p>
            </div>
            <div className="rounded-2xl border border-[rgba(212,255,61,0.35)] bg-[var(--accent-dim)] p-4">
              <p className="text-[10px] uppercase tracking-widest text-[var(--accent)] mb-2">After — Gemini rewrite</p>
              <p className="text-sm leading-relaxed">{rewrite.after}</p>
            </div>
          </div>
          <p className="src">↳ {rewrite.why}</p>
        </div>
      )}

      {analysis && (
        <div className="space-y-4 rise">
          <p className="text-[15px] leading-relaxed">
            <span className="text-[var(--accent)] font-semibold">Verdict — </span>
            {analysis.verdict}
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[var(--good)] mb-2">What drives it</p>
              <ul className="space-y-2">
                {analysis.drivers.map((d, i) => (
                  <li key={i} className="text-sm text-[#c9c9d1] leading-relaxed">
                    <span className="font-medium text-[var(--text)]">{d.name}</span> — {d.why}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest text-[var(--bad)] mb-2">What risks it</p>
              <ul className="space-y-2">
                {analysis.risks.map((d, i) => (
                  <li key={i} className="text-sm text-[#c9c9d1] leading-relaxed">
                    <span className="font-medium text-[var(--text)]">{d.name}</span> — {d.why}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="src">Generated by Gemini (qualitative). Combined with the published-weights engine above — the numbers are not AI-generated.</p>
        </div>
      )}
    </div>
  );
}
