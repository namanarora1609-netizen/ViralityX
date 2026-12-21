import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Filters and safety — ViralityX",
};

const filters = [
  ["Visibility filtering (visibilitylib)", "Hard-filters spam, legality, and quality violations; removes posts from blocked/muted accounts."],
  ["OutOfNetworkCompetitorURLFilter", "Removes out-of-network posts linking to competitor platforms."],
  ["OONTweetScalingScorer", "Scales down out-of-network posts without a second-degree connection."],
  ["DiversityDiscountProvider", "Penalizes too many consecutive posts from the same author."],
  ["FeedbackFatigueScorer", "Lowers rank when you've given negative feedback to the author or their audience before."],
  ["Author diversity / seen-posts", "Previously seen and served posts are filtered; conversation branches are deduplicated."],
  ["Blue verified boost", "Verified (premium) authors boosted ×4.0 in-network, ×2.0 out-of-network (April 2023 params)."],
];

export default function FiltersSafety() {
  return (
    <article className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">5. Filters and safety</h1>
        <p className="text-[var(--muted)] mt-2">
          After the Heavy Ranker scores every candidate, a stack of filters and heuristic scorers
          shapes the final feed. These matter for virality just as much as the neural score — several
          can zero out a post that ranked highly.
        </p>
      </div>

      <div className="card divide-y divide-[#1c1c21]">
        {filters.map(([name, desc]) => (
          <div key={name} className="px-5 py-4">
            <p className="font-medium text-sm">{name}</p>
            <p className="text-sm text-[#c9c9d1] mt-1">{desc}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Sources</h2>
        <span className="src block">
          the-algorithm: visibilitylib/README.md, VisibilityPolicy.scala · home-mixer:
          OutOfNetworkCompetitorURLFilter.scala, DiversityDiscountProvider.scala,
          FeedbackFatigueScorer.scala, OONTweetScalingScorer.scala, HomeGlobalParams.scala#L89
        </span>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">What this means for creators</h2>
        <ul className="space-y-2 text-[#c9c9d1]">
          <li>• External links on out-of-network posts risk demotion — put the link in a reply.</li>
          <li>• Spam-shaped posts (hashtag walls, link dumps) raise predicted report rate, weighted −369 in the ranker.</li>
          <li>• Generating negative feedback (blocks, mutes, &quot;show less&quot;) suppresses your future reach through feedback fatigue, not just the current post.</li>
        </ul>
      </section>
    </article>
  );
}
