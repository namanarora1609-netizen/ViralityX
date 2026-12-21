import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Out-of-network reach — ViralityX",
};

function Cite({ children }: { children: React.ReactNode }) {
  return <span className="src block mt-1">↳ {children}</span>;
}

export default function OutOfNetwork() {
  return (
    <article className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">4. Out-of-network reach (how strangers see you)</h1>
        <p className="text-[var(--muted)] mt-2">
          Half of your feed comes from people you don&apos;t follow. This is the discovery machinery —
          and it&apos;s built on communities, not follower counts.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">SimClusters: 145,000 communities</h2>
        <p>
          Sparse binary factorization over the follow graph produces overlapping communities that
          capture both topics (machine learning, K-pop) and social groups. Users belong to many
          communities with different weights; a post&apos;s embedding is the time-decayed average of the
          community memberships of everyone who engaged with it. Out-of-network candidates are the
          posts whose embeddings score highest against the communities you participate in.
        </p>
        <Cite>
          <a className="underline" href="https://github.com/twitter/the-algorithm/blob/main/src/scala/com/twitter/simclusters_v2/README.md">src/scala/com/twitter/simclusters_v2</a> · <a className="underline" href="https://github.com/twitter/the-algorithm/tree/main/simclusters-ann">simclusters-ann (approximate cosine similarity ANN)</a> · Satuluri et al., KDD 2020 · X engineering blog (145k communities, refreshed every 3 weeks)
        </Cite>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">The second-degree rule</h2>
        <p>
          A published scorer scales down out-of-network posts without a second-degree connection —
          someone you follow (or someone who engages in your circles) must be connected to the
          author&apos;s post for it to reach you at full rank. Pure cold outreach into strangers&apos; feeds
          is structurally hard.
        </p>
        <Cite>
          <a className="underline" href="https://github.com/twitter/the-algorithm/blob/main/home-mixer/server/src/main/scala/com/twitter/home_mixer/functional_component/scorer/OONTweetScalingScorer.scala">home-mixer OONTweetScalingScorer.scala</a>
        </Cite>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">What this means for creators</h2>
        <ul className="space-y-2 text-[#c9c9d1]">
          <li>• <strong>Pick a lane.</strong> Consistent topics sharpen your SimClusters embedding; scattered topics dilute community signal.</li>
          <li>• <strong>Seed engagement inside your niche.</strong> Early engagers from the right communities attach your post to those communities&apos; embeddings.</li>
          <li>• <strong>Borrow second-degree paths.</strong> Replies and reposts from accounts already inside your target audience&apos;s graph are how strangers meet you.</li>
        </ul>
      </section>
    </article>
  );
}
