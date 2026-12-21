import type { Metadata } from "next";
import ScoreBox from "@/components/ScoreBox";

export const metadata: Metadata = {
  title: "Score a post — ViralityX",
  description: "Paste a post and get a virality score based on the published Heavy Ranker engagement weights.",
};

export default function ScorePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">Score a post</h1>
        <p className="text-[var(--muted)] mt-2 text-sm">
          The engine estimates engagement probabilities from your text, then applies the exact
          published Heavy Ranker weights (fav 0.5, reply 13.5, reply_engaged_by_author 75.0,
          negative_feedback −74, report −369, …) and Earlybird&apos;s age decay (half-life 360 min).
          Every insight shows the feature it maps to.
        </p>
      </div>
      <ScoreBox />
    </div>
  );
}
