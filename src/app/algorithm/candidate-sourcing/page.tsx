import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Candidate sourcing — ViralityX",
};

function Cite({ children }: { children: React.ReactNode }) {
  return <span className="src block mt-1">↳ {children}</span>;
}

export default function CandidateSourcing() {
  return (
    <article className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">1. Where posts come from (candidate sourcing)</h1>
        <p className="text-[var(--muted)] mt-2">
          Roughly 500 million posts are created per day. Candidate sourcing narrows that firehose to
          about 1,500 candidates per user, split roughly 50% in-network (people you follow) and 50%
          out-of-network (people you don&apos;t follow).
        </p>
        <Cite>twitter/the-algorithm README (architecture table); X engineering blog, March 2023; analysis: blog.reachsumit.com</Cite>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">In-network: RealGraph</h2>
        <p>
          Posts from accounts you follow are selected with RealGraph: a directed weighted user graph
          where edges carry features (days since last interaction, engagement statistics, common
          connections) and nodes carry features (retweets in the last week, follower count, PageRank
          on the follow graph). A logistic regression predicts your probability of engaging with each
          followed account in the near future; high-probability accounts&apos; recent posts become
          candidates. The graph is rebuilt daily in batch.
        </p>
        <Cite>
          <a className="underline" href="https://github.com/twitter/the-algorithm/blob/main/src/scala/com/twitter/recos/user_tweet_graph/README.md">src/scala/com/twitter/recos/user_tweet_graph</a> · Kamath et al., &quot;RealGraph: User Interaction Prediction at Twitter&quot; (2014)
        </Cite>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Out-of-network: four discovery engines</h2>
        <ul className="space-y-3 text-[#c9c9d1]">
          <li>
            <strong>GraphJet / UTEG (≈15% of feed posts).</strong> An in-memory, rolling-window
            user–tweet interaction graph. SALSA random walks from your recent engagements surface
            posts your connections engaged with; a &quot;circle of trust&quot; seed set handles cold users.
          </li>
          <li>
            <strong>SimClusters (the biggest source).</strong> Sparse binary matrix factorization over
            the user-user follow graph produces ~145,000 communities (K-pop, machine learning, your
            city…), refreshed every 3 weeks. Users and posts live in the same space; posts similar to
            communities you engage with become candidates.
          </li>
          <li>
            <strong>TwHIN embeddings.</strong> Contrastively-trained embeddings for users, posts and
            ads learned from the whole heterogeneous graph (follows, engagements, clicks). Used for
            candidate generation and as ranking features.
          </li>
          <li>
            <strong>Follow Recommendation Service (FRS).</strong> Recommends accounts to follow and
            their recent posts, a secondary OON source.
          </li>
        </ul>
        <Cite>
          <a className="underline" href="https://github.com/twitter/the-algorithm/blob/main/src/scala/com/twitter/recos/user_tweet_entity_graph/README.md">recos/user_tweet_entity_graph (UTEG)</a> · <a className="underline" href="https://github.com/twitter/the-algorithm/tree/main/simclusters-ann">simclusters-ann</a> · <a className="underline" href="https://github.com/twitter/the-algorithm-ml/tree/main/projects/twhin">the-algorithm-ml/projects/twhin</a> · <a className="underline" href="https://github.com/twitter/the-algorithm/blob/main/follow-recommendations-service/README.md">follow-recommendations-service</a>
        </Cite>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Light ranking before the heavy ranker</h2>
        <p>
          A cheap logistic-regression &quot;light ranker&quot; inside the Earlybird search index trims the
          ~1,500 candidates before the expensive neural Heavy Ranker runs. Earlybird maintains
          real-time inverted indexes and applies log-scaled engagement features with time decay.
        </p>
        <Cite>
          <a className="underline" href="https://github.com/twitter/the-algorithm/blob/main/src/python/twitter/deepbird/projects/timelines/scripts/models/earlybird/README.md">deepbird/projects/timelines/scripts/models/earlybird</a> · Busch et al., &quot;Earlybird: Real-Time Search at Twitter&quot; (2012)
        </Cite>
      </section>
    </article>
  );
}
