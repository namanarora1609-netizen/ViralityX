"use client";

import { useEffect, useState } from "react";
import type { ScoreResult, Insight } from "@/lib/scorer";
import AiPanel from "@/components/AiPanel";

const KEY_LABELS: Record<string, string> = {
  fav: "Favorite",
  retweet: "Repost",
  reply: "Reply",
  goodProfileClick: "Profile click",
  videoPlayback50: "Video 50%+",
  replyEngagedByAuthor: "Author-engaged reply",
  goodClick: "Thread click",
  goodClickV2: "Thread dwell 2min+",
  negativeFeedbackV2: "Negative feedback",
  report: "Report",
};

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

function ScoreRing({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setShown(value), 60);
    return () => clearTimeout(t);
  }, [value]);
  return (
    <div className="relative w-[128px] h-[128px] shrink-0">
      <svg width="128" height="128" viewBox="0 0 128 128" className="-rotate-90">
        <circle cx="64" cy="64" r={RING_R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="8" />
        <circle
          cx="64" cy="64" r={RING_R} fill="none"
          stroke="var(--accent)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={RING_C}
          strokeDashoffset={RING_C * (1 - shown / 100)}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold tracking-tighter">{value}</span>
        <span className="text-[10px] uppercase tracking-widest text-[var(--faint)]">viral score</span>
      </div>
    </div>
  );
}

function InsightList({ title, items, tone }: { title: string; items: Insight[]; tone: "good" | "bad" }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className={`text-xs font-semibold uppercase tracking-widest mb-3 ${tone === "good" ? "text-[var(--good)]" : "text-[var(--bad)]"}`}>
        {title}
      </h3>
      <ul className="space-y-3">
        {items.map((i, idx) => (
          <li key={idx} className="text-sm text-[#c9c9d1] leading-relaxed">
            <span className="font-medium text-[var(--text)]">{i.feature}</span> — {i.detail}
            <span className="src block mt-1">↳ {i.source}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ScoreBox() {
  const [text, setText] = useState("");
  const [hasImage, setHasImage] = useState(false);
  const [hasVideo, setHasVideo] = useState(false);
  const [isThread, setIsThread] = useState(false);
  const [hoursAgo, setHoursAgo] = useState(0);
  const [result, setResult] = useState<(ScoreResult & { id?: number }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, hasImage, hasVideo, isThread, hoursAgo }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Scoring failed");
        setResult(null);
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  }

  const contributions = result
    ? Object.entries(result.contributions).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6)
    : [];
  const maxAbs = Math.max(...contributions.map(([, v]) => Math.abs(v)), 0.0001);

  return (
    <div className="space-y-5">
      <div className="card p-5 md:p-6 space-y-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your post here…"
          rows={5}
          className="input-area w-full p-4 text-[15px] leading-relaxed resize-y placeholder:text-[var(--faint)]"
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-[var(--muted)]">
          {[
            { label: "Has image", v: hasImage, set: setHasImage },
            { label: "Has video", v: hasVideo, set: setHasVideo },
            { label: "Part of a thread", v: isThread, set: setIsThread },
          ].map((t) => (
            <label key={t.label} className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={t.v}
                onChange={(e) => t.set(e.target.checked)}
                className="w-4 h-4 rounded accent-[var(--accent)]"
              />
              {t.label}
            </label>
          ))}
          <label className="flex items-center gap-3 flex-1 min-w-[180px]">
            <input
              type="range" min={0} max={24} value={hoursAgo}
              onChange={(e) => setHoursAgo(Number(e.target.value))}
              className="flex-1 accent-[var(--accent)]"
            />
            <span className="text-xs tabular-nums w-10">{hoursAgo}h ago</span>
          </label>
          <button onClick={submit} disabled={busy || text.trim().length < 10} className="btn btn-primary ml-auto">
            {busy ? "Scoring…" : "Score it"}
          </button>
        </div>
        {error && <p className="text-sm text-[var(--bad)]">{error}</p>}
      </div>

      {result && (
        <div className="card p-5 md:p-7 space-y-7 rise">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <ScoreRing value={result.virality} />
            <div className="text-sm text-[var(--muted)] space-y-1.5">
              <p>
                Combined ranker-style score <span className="text-[var(--text)] font-medium tabular-nums">{result.combo}</span>
                {" · "}age decay <span className="text-[var(--text)] font-medium tabular-nums">×{result.ageDecay}</span>
              </p>
              <p className="text-xs leading-relaxed">
                Earlybird half-life 360 min, floor 0.6. Probabilities are ViralityX estimates;
                weights are the published Heavy Ranker weights.
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)] mb-4">
              Predicted engagement contributions
            </h3>
            <div className="space-y-2.5">
              {contributions.map(([k, v]) => {
                const neg = v < 0;
                return (
                  <div key={k} className="flex items-center gap-3 text-sm">
                    <span className="w-40 md:w-44 shrink-0 text-[var(--muted)] text-[13px]">{KEY_LABELS[k] ?? k}</span>
                    <div className="bar-track flex-1 h-1.5">
                      <div
                        className={`bar-fill ${neg ? "bg-[var(--bad)]" : "bg-[var(--accent)]"}`}
                        style={{ width: `${(Math.abs(v) / maxAbs) * 100}%` }}
                      />
                    </div>
                    <span className={`w-16 text-right tabular-nums text-[13px] ${neg ? "text-[var(--bad)]" : "text-[var(--text)]"}`}>
                      {v >= 0 ? "+" : ""}{v.toFixed(3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <InsightList title="Strengths" items={result.strengths} tone="good" />
            <InsightList title="Weaknesses" items={result.weaknesses} tone="bad" />
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)] mb-3">
              Recommendations — tied to published features
            </h3>
            <ul className="space-y-3">
              {result.recommendations.map((r, idx) => (
                <li key={idx} className="text-sm text-[#c9c9d1] leading-relaxed">
                  <span className="font-medium text-[var(--text)]">{r.title}</span> — {r.why}
                  <span className="src block mt-1">↳ {r.source}</span>
                </li>
              ))}
            </ul>
          </div>

          <AiPanel text={text} />
        </div>
      )}
    </div>
  );
}
