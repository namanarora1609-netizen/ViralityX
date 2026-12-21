import Link from "next/link";
import ScoreBox from "@/components/ScoreBox";

export default function Landing() {
  return (
    <div className="space-y-12">
      <section className="hero-glow text-center pt-10 md:pt-16 space-y-5 relative">
        <p className="chip relative">open algorithm research, applied</p>
        <h1 className="relative text-4xl md:text-6xl font-bold tracking-tighter leading-[1.05]">
          What&apos;s going viral,
          <br />
          <span className="text-[var(--accent)]">and exactly why.</span>
        </h1>
        <p className="relative text-[var(--muted)] max-w-xl mx-auto text-[15px] leading-relaxed">
          Paste a post and get a virality score built on the exact engagement weights X
          published with its open-source recommendation algorithm — plus a live tracker of
          what&apos;s going viral right now.
        </p>
      </section>

      <section className="relative max-w-2xl mx-auto">
        <ScoreBox />
      </section>

      <section className="grid md:grid-cols-3 gap-3">
        {[
          { href: "/score", n: "01", t: "Score your post", d: "Predicted engagement, strengths and weaknesses — every insight mapped to a published feature weight." },
          { href: "/trending", n: "02", t: "See what's viral now", d: "Real trending posts from Hacker News' public API, with a decomposition of why each one is hot." },
          { href: "/algorithm", n: "03", t: "Learn the machine", d: "Five cited explainers: candidate sourcing, the Heavy Ranker, the interactive ranking formula, reach and filters." },
        ].map((c) => (
          <Link key={c.href} href={c.href} className="card p-5 group">
            <p className="text-[var(--faint)] text-xs font-semibold tracking-widest">{c.n}</p>
            <h2 className="font-semibold mt-2 mb-1.5 group-hover:text-[var(--accent)] transition-colors">{c.t}</h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">{c.d}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
