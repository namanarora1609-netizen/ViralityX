"use client";

import { useState } from "react";
import type { ScoreResult, Insight } from "@/lib/scorer";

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

function InsightList({ title, items, tone }: { title: string; items: Insight[]; tone: "good" | "bad" }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className={`text-sm font-semibold mb-2 ${tone === "good" ? "text-emerald-400" : "text-amber-400"}`}>
        {title}
      </h3>
      <ul className="space-y-2">
        {items.map((i, idx) => (
          <li key={idx} className="text-sm text-[#c9c9d1]">
            <span className="font-medium">{i.feature}:</span> {i.detail}
            <span className="src block mt-0.5">↳ {i.source}</span>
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

  return (
    <div className="space-y-6">
      <div className="card p-5 space-y-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste your post here…"
          rows={5}
          className="w-full bg-[#0f0f12] border border-[#26262b] rounded-lg p-3 text-sm outline-none focus:border-[#4f8cff] resize-y"
        />
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={hasImage} onChange={(e) => setHasImage(e.target.checked)} />
            Has image
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={hasVideo} onChange={(e) => setHasVideo(e.target.checked)} />
            Has video
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={isThread} onChange={(e) => setIsThread(e.target.checked)} />
            Part of a thread
          </label>
          <label className="flex items-center gap-2">
            Posted <input type="range" min={0} max={24} value={hoursAgo} onChange={(e) => setHoursAgo(Number(e.target.value))} />{" "}
            {hoursAgo}h ago
          </label>
          <button
            onClick={submit}
            disabled={busy || text.trim().length < 10}
            className="ml-auto bg-[#4f8cff] hover:bg-[#3f78e8] disabled:opacity-40 text-white text-sm font-medium px-5 py-2 rounded-lg"
          >
            {busy ? "Scoring…" : "Score it"}
          </button>
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </div>

      {result && (
        <div className="card p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-5xl font-bold">{result.virality}</p>
              <p className="text-xs text-[#9a9aa3]">Virality score / 100</p>
            </div>
            <div className="text-sm text-[#9a9aa3] space-y-1">
              <p>
                Combined ranker-style score: <span className="text-white font-medium">{result.combo}</span>
              </p>
              <p>
                Age decay applied: <span className="text-white font-medium">×{result.ageDecay}</span> (Earlybird
                half-life 360 min, floor 0.6)
              </p>
              <p className="src">Probabilities are ViralityX estimates; weights are the published Heavy Ranker weights.</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-2">Predicted engagement contributions (weight × estimated probability)</h3>
            <div className="space-y-1.5">
              {contributions.map(([k, v]) => {
                const pct = Math.min(100, Math.abs(v) * 40);
                const neg = v < 0;
                return (
                  <div key={k} className="flex items-center gap-3 text-sm">
                    <span className="w-44 shrink-0 text-[#b9b9c2]">{KEY_LABELS[k] ?? k}</span>
                    <div className="flex-1 h-2 bg-[#1c1c21] rounded overflow-hidden">
                      <div
                        className={`h-full rounded ${neg ? "bg-red-500" : "bg-emerald-500"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className={`w-16 text-right tabular-nums ${neg ? "text-red-400" : "text-emerald-400"}`}>
                      {v >= 0 ? "+" : ""}
                      {v.toFixed(3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <InsightList title="Strengths" items={result.strengths} tone="good" />
          <InsightList title="Weaknesses" items={result.weaknesses} tone="bad" />

          <div>
            <h3 className="text-sm font-semibold mb-2 text-[#4f8cff]">Recommendations (tied to published features)</h3>
            <ul className="space-y-3">
              {result.recommendations.map((r, idx) => (
                <li key={idx} className="text-sm text-[#c9c9d1]">
                  <span className="font-medium text-white">{r.title}:</span> {r.why}
                  <span className="src block mt-0.5">↳ {r.source}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
