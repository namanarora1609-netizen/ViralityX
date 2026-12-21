"use client";

import { useMemo, useState } from "react";

/**
 * Interactive reconstruction. Published facts used:
 * - Heavy Ranker relative weights (the-algorithm-ml projects/home/recap README):
 *   fav 0.5, retweet 1.0, reply 13.5, good_profile_click 12.0, good_click 11.0
 * - Earlybird engagement features are log-scaled (earlybird feature config), with
 *   age decay from src/thrift/com/twitter/search/common/ranking/ranking.thrift:
 *   half-life 360 minutes, floor 0.6.
 * The log(count) form and normalization are ViralityX's reconstruction for
 * teaching; X's production model predicts probabilities, not counts.
 */

function slider(label: string, value: number, set: (v: number) => void, max: number) {
  return (
    <label className="block text-sm space-y-1">
      <span className="flex justify-between text-[#c9c9d1]">
        <span>{label}</span>
        <span className="tabular-nums text-white">{value.toLocaleString()}</span>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        className="w-full accent-[var(--accent)]"
      />
    </label>
  );
}

export default function RankingFormula() {
  const [likes, setLikes] = useState(120);
  const [replies, setReplies] = useState(8);
  const [profileClicks, setProfileClicks] = useState(15);
  const [threadClicks, setThreadClicks] = useState(30);
  const [hours, setHours] = useState(2);

  const terms = useMemo(
    () => [
      { key: "likes", w: 0.5, count: likes, label: "favorites" },
      { key: "reposts", w: 1.0, count: Math.round(likes * 0.2), label: "reposts (≈20% of likes)" },
      { key: "replies", w: 13.5, count: replies, label: "replies" },
      { key: "profileClicks", w: 12.0, count: profileClicks, label: "profile clicks" },
      { key: "threadClicks", w: 11.0, count: threadClicks, label: "thread clicks" },
    ],
    [likes, replies, profileClicks, threadClicks],
  );

  const engagement = terms.reduce((s, t) => s + t.w * Math.log1p(t.count), 0);
  const decay = hours <= 0 ? 1 : Math.max(0.6, Math.pow(0.5, hours / 6));
  const final = engagement * decay;
  const virality = Math.round(Math.min(100, Math.max(0, 30 * Math.log(1 + final))));
  const maxTerm = Math.max(...terms.map((t) => t.w * Math.log1p(t.count)), 0.001);

  return (
    <article className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">3. The ranking formula, interactive</h1>
        <p className="text-[var(--muted)] mt-2">
          Two published facts drive this page. First, engagement terms enter the score weighted by
          the Heavy Ranker weights — replies (13.5) dominate favorites (0.5). Second, Earlybird
          applies log-scaled engagement and an age decay with a published half-life of 360 minutes
          and a floor of 0.6 — freshness multiplies everything. Move the sliders and watch which
          term wins.
        </p>
        <span className="src block mt-1">
          ↳ the-algorithm-ml projects/home/recap README (weights) ·
          src/thrift/com/twitter/search/common/ranking/ranking.thrift (slope 0.003, halflife 360.0,
          base 0.6). Log-count form is ViralityX&apos;s teaching reconstruction; production predicts
          probabilities.
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-5 space-y-4">
          <h2 className="font-semibold">Inputs</h2>
          {slider("Likes", likes, setLikes, 2000)}
          {slider("Replies", replies, setReplies, 300)}
          {slider("Profile clicks", profileClicks, setProfileClicks, 300)}
          {slider("Thread clicks", threadClicks, setThreadClicks, 500)}
          {slider("Hours since posting", hours, setHours, 48)}
        </div>

        <div className="card p-5 space-y-4">
          <h2 className="font-semibold">Live score</h2>
          <div className="space-y-2">
            {terms.map((t) => {
              const v = t.w * Math.log1p(t.count);
              return (
                <div key={t.key} className="flex items-center gap-3 text-sm">
                  <span className="w-40 shrink-0 text-[#c9c9d1]">
                    {t.w} × log(1+{t.label})
                  </span>
                  <div className="flex-1 h-2 bg-[rgba(255,255,255,0.06)] rounded overflow-hidden">
                    <div className="h-full bg-[var(--accent)] rounded" style={{ width: `${(v / maxTerm) * 100}%` }} />
                  </div>
                  <span className="w-12 text-right tabular-nums">{v.toFixed(1)}</span>
                </div>
              );
            })}
          </div>
          <p className="text-sm text-[#c9c9d1] pt-2 border-t border-[var(--border)]">
            Engagement score: <span className="text-white font-semibold tabular-nums">{engagement.toFixed(2)}</span>
            <br />
            × age decay: <span className="text-white font-semibold tabular-nums">{decay.toFixed(3)}</span>
            {" "}(0.5^({hours}/6h), floor 0.6)
            <br />
            = final: <span className="text-white font-semibold tabular-nums">{final.toFixed(2)}</span>
          </p>
          <div className="flex items-end gap-3">
            <p className="text-5xl font-bold tabular-nums">{virality}</p>
            <p className="text-xs text-[var(--muted)] pb-1">ViralityX 0–100 normalization</p>
          </div>
          <p className="text-sm text-[#c9c9d1]">
            {replies < 20 && likes > 500
              ? "Notice: even thousands of likes can't beat a healthy reply count — replies weigh 27× more."
              : hours > 12
                ? "Notice: past ~12 hours the decay floor (0.6) is all that's left — old posts need huge engagement to stay up."
                : "Notice how the reply term dominates whenever replies grow — conversations beat applause."}
          </p>
        </div>
      </div>
    </article>
  );
}
