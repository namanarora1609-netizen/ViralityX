import Link from "next/link";
import ScoreBox from "@/components/ScoreBox";

export default function Landing() {
  return (
    <div className="space-y-10">
      <section className="text-center pt-8 space-y-4">
        <p className="chip">Open-source algorithm research, applied</p>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
          Find out what&apos;s going viral <span className="text-[#4f8cff]">and why</span>
        </h1>
        <p className="text-[#9a9aa3] max-w-2xl mx-auto">
          Paste a post and get a virality score built on the exact engagement weights X
          published with its open-source recommendation algorithm — plus a live tracker of
          what&apos;s going viral right now, and explainers for every stage of the pipeline.
        </p>
      </section>

      <ScoreBox />

      <section className="grid md:grid-cols-3 gap-4">
        <Link href="/score" className="card p-5 hover:border-[#4f8cff] transition-colors">
          <h2 className="font-semibold mb-1">1. Score your post</h2>
          <p className="text-sm text-[#9a9aa3]">
            Predicted engagement breakdown, strengths and weaknesses, and which published
            feature weight each insight maps to.
          </p>
        </Link>
        <Link href="/trending" className="card p-5 hover:border-[#4f8cff] transition-colors">
          <h2 className="font-semibold mb-1">2. See what&apos;s viral now</h2>
          <p className="text-sm text-[#9a9aa3]">
            Real trending posts from Hacker News&apos; public API, with a score decomposition of
            why each one is hot.
          </p>
        </Link>
        <Link href="/algorithm" className="card p-5 hover:border-[#4f8cff] transition-colors">
          <h2 className="font-semibold mb-1">3. Learn the machine</h2>
          <p className="text-sm text-[#9a9aa3]">
            Five explainers covering candidate sourcing, the Heavy Ranker, the ranking
            formula (interactive), out-of-network reach, and safety filters.
          </p>
        </Link>
      </section>
    </div>
  );
}
