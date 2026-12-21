import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Heavy Ranker — ViralityX",
};

const outputs = [
  ["P(favorite)", "0.5", "You like the post"],
  ["P(retweet)", "1.0", "You repost it"],
  ["P(reply)", "13.5", "You reply to it"],
  ["P(good_profile_click)", "12.0", "You open the author's profile and engage"],
  ["P(video_playback50)", "0.005", "You watch half of the video"],
  ["P(reply_engaged_by_author)", "75.0", "You reply AND the author engages with your reply"],
  ["P(good_click)", "11.0", "You open the thread and reply/like inside it"],
  ["P(good_click_v2)", "10.0", "You open the thread and stay 2+ minutes"],
  ["P(negative_feedback_v2)", "−74.0", "You pick 'show less', block or mute the author"],
  ["P(report)", "−369.0", "You hit Report"],
];

export default function HeavyRanker() {
  return (
    <article className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">2. The Heavy Ranker: how engagement is scored</h1>
        <p className="text-[var(--muted)] mt-2">
          Every candidate passes through a parallel <a className="underline" href="https://arxiv.org/abs/2102.07619">MaskNet</a>{" "}
          neural network (~48M parameters) that outputs 10 probabilities between 0 and 1 — the chance
          that <em>you</em> engage with this post in each specific way. The final score is a weighted
          sum of those probabilities. The weights below are published in the ML repo (April 5, 2023)
          and read by the serving stack at runtime.
        </p>
        <span className="src block mt-1">
          ↳ twitter/the-algorithm-ml, projects/home/recap/README.md (weights list) · serving:
          the-algorithm home-mixer ScoredTweetsParam.scala#L84
        </span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[var(--muted)] border-b border-[var(--border)]">
              <th className="px-4 py-3">Model output</th>
              <th className="px-4 py-3">Weight</th>
              <th className="px-4 py-3">Means</th>
            </tr>
          </thead>
          <tbody>
            {outputs.map(([k, w, m]) => (
              <tr key={k} className="border-b border-[#1c1c21] last:border-0">
                <td className="px-4 py-2.5 font-mono text-[13px]">{k}</td>
                <td className={`px-4 py-2.5 tabular-nums font-semibold ${w.startsWith("-") ? "text-red-400" : "text-emerald-400"}`}>{w}</td>
                <td className="px-4 py-2.5 text-[#c9c9d1]">{m}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">The formula</h2>
        <p className="font-mono text-sm bg-[var(--panel2)] border border-[var(--border)] rounded-lg p-4">
          score = Σ (weight_i × P(engagement_i))
        </p>
        <p>
          Why the shape matters: a reply is worth 27× a like, but the heaviest single positive signal
          is a reply the author engages with (75.0) — the algorithm is optimizing for conversations,
          not applause. Negative signals dwarf positive ones: one &quot;show less often&quot; (−74) wipes out
          ~148 likes, and a report (−369) is nearly a 740-like swing. X&apos;s own note on the weights:
          they were tuned so each engagement contributes near-equal average mass, then adjusted by
          A/B tests over time.
        </p>
        <span className="src block mt-1">↳ the-algorithm-ml projects/home/recap README (disclaimers and rationale)</span>
      </section>
    </article>
  );
}
