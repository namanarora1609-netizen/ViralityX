import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How the algorithm works — ViralityX",
  description: "Explainers for every stage of X's open-source recommendation pipeline, with citations.",
};

const pages = [
  {
    href: "/algorithm/candidate-sourcing",
    title: "1. Where posts come from (candidate sourcing)",
    desc: "500M posts/day funnel down to ~1,500 candidates: RealGraph in-network, GraphJet/UTEG, SimClusters, TwHIN embeddings, and follow recommendations.",
  },
  {
    href: "/algorithm/heavy-ranker",
    title: "2. The Heavy Ranker: how engagement is scored",
    desc: "A 48M-parameter parallel MaskNet predicts 10 engagement probabilities, combined with published weights (reply 13.5, report −369…).",
  },
  {
    href: "/algorithm/ranking-formula",
    title: "3. The ranking formula, interactive",
    desc: "Play with likes, replies and time since posting and watch the log-time score change — built on Earlybird's published decay parameters.",
  },
  {
    href: "/algorithm/out-of-network",
    title: "4. Out-of-network reach (how strangers see you)",
    desc: "SimClusters communities, embedding similarity, and the second-degree connection requirement — what actually powers discovery beyond followers.",
  },
  {
    href: "/algorithm/filters-safety",
    title: "5. Filters and safety",
    desc: "Visibility filtering, spam rules, competitor URL demotion, author diversity penalties, feedback fatigue, and the verified boost.",
  },
];

export default function AlgorithmHub() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">How the algorithm works</h1>
        <p className="text-[var(--muted)] mt-2 text-sm max-w-3xl">
          X open-sourced its recommendation pipeline in March 2023 (twitter/the-algorithm and
          twitter/the-algorithm-ml). These explainers are built only from the repos and X&apos;s
          engineering blog — every claim links the file or source it comes from.
        </p>
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        {pages.map((p) => (
          <Link key={p.href} href={p.href} className="card p-5 hover:border-[var(--accent)] transition-colors">
            <h2 className="font-semibold mb-1">{p.title}</h2>
            <p className="text-sm text-[var(--muted)]">{p.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
