"use client";

import { useEffect, useState } from "react";

interface TrackedRow {
  id: number;
  title: string;
  url: string;
  author: string;
  points: number;
  comments: number;
  virality: number;
  source: string;
  tracked_at: string;
  decomposition: string[];
}

export default function TrackedPage() {
  const [rows, setRows] = useState<TrackedRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/track")
      .then((r) => r.json())
      .then((d) => setRows((d.tracked ?? []) as TrackedRow[]))
      .finally(() => setLoaded(true));
  }, []);

  async function remove(id: number) {
    await fetch(`/api/track?id=${id}`, { method: "DELETE" });
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">Tracked posts</h1>
        <p className="text-[var(--muted)] mt-2 text-sm">
          Posts you saved from the viral tracker, persisted in SQLite with their latest scores and
          decompositions.
        </p>
      </div>
      {!loaded && <p className="text-sm text-[var(--muted)]">Loading…</p>}
      {loaded && rows.length === 0 && (
        <p className="text-sm text-[var(--muted)]">
          Nothing tracked yet — go to <a className="text-[var(--accent)] underline" href="/trending">Viral now</a> and hit Track.
        </p>
      )}
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} className="card p-4">
            <div className="flex items-start gap-4">
              <p className="text-2xl font-bold shrink-0">{r.virality}</p>
              <div className="flex-1 min-w-0">
                <a href={r.url} target="_blank" rel="noreferrer" className="font-medium hover:text-[var(--accent)]">
                  {r.title}
                </a>
                <p className="text-xs text-[var(--muted)] mt-1">
                  {r.source} · @{r.author} · {r.points} points · {r.comments} comments · saved {r.tracked_at}
                </p>
                <ul className="mt-2 space-y-1">
                  {r.decomposition.map((d, i) => (
                    <li key={i} className="text-sm text-[#c9c9d1]">• {d}</li>
                  ))}
                </ul>
              </div>
              <button
                onClick={() => remove(r.id)}
                className="text-xs text-red-400 hover:text-red-300 shrink-0 px-3 py-1.5"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
