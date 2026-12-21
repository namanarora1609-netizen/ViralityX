"use client";

import { useCallback, useEffect, useState } from "react";
import type { TrackedPost } from "@/lib/hn";

export default function TrendingPage() {
  const [posts, setPosts] = useState<TrackedPost[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [trackedIds, setTrackedIds] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/trending");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load");
      setPosts(data.posts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    fetch("/api/track")
      .then((r) => r.json())
      .then((d) => {
        const rows = (d.tracked ?? []) as { source_id: string }[];
        setTrackedIds(new Set(rows.map((r) => r.source_id)));
      })
      .catch(() => undefined);
    return () => clearTimeout(t);
  }, [load]);

  async function track(p: TrackedPost) {
    await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    });
    setTrackedIds((prev) => new Set(prev).add(p.sourceId));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">Going viral right now</h1>
          <p className="text-[var(--muted)] mt-2 text-sm max-w-2xl">
            Live front page of Hacker News via the public Algolia API (free, no key). Each post
            gets ViralityX&apos;s tracker score and a decomposition of why it&apos;s hot. Track any post to
            keep it in SQLite.
          </p>
        </div>
        <button onClick={() => { setBusy(true); void load(); }} disabled={busy} className="bg-[var(--accent)] disabled:opacity-40 text-black text-sm px-4 py-2 rounded-lg font-semibold">
          {busy ? "Loading…" : "Refresh"}
        </button>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="space-y-3">
        {posts.map((p) => (
          <div key={p.sourceId} className="card p-4">
            <div className="flex items-start gap-4">
              <div className="text-center shrink-0">
                <p className="text-2xl font-bold">{p.virality}</p>
                <p className="text-[10px] text-[var(--muted)]">viral score</p>
              </div>
              <div className="flex-1 min-w-0">
                <a href={p.url} target="_blank" rel="noreferrer" className="font-medium hover:text-[var(--accent)]">
                  {p.title}
                </a>
                <p className="text-xs text-[var(--muted)] mt-1">
                  @{p.author} · {p.points} points · {p.comments} comments · {p.ageHours.toFixed(1)}h old
                </p>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <button
                  onClick={() => track(p)}
                  disabled={trackedIds.has(p.sourceId)}
                  className="text-xs bg-[#1d1d22] border border-[var(--border)] hover:border-[var(--accent)] disabled:opacity-40 px-3 py-1.5 rounded-lg"
                >
                  {trackedIds.has(p.sourceId) ? "Tracked ✓" : "Track"}
                </button>
                <button
                  onClick={() => setOpenId(openId === p.sourceId ? null : p.sourceId)}
                  className="text-xs text-[var(--muted)] hover:text-[var(--text)] px-3 py-1.5"
                >
                  {openId === p.sourceId ? "Hide why" : "Why is it hot?"}
                </button>
              </div>
            </div>
            {openId === p.sourceId && (
              <ul className="mt-3 pt-3 border-t border-[var(--border)] space-y-2">
                {p.decomposition.map((d, i) => (
                  <li key={i} className="text-sm text-[#c9c9d1]">
                    • {d}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {!busy && posts.length === 0 && !error && <p className="text-sm text-[var(--muted)]">No posts loaded yet.</p>}
      </div>
    </div>
  );
}
