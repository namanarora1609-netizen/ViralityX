/**
 * Viral tracker source: Hacker News front page via the public Algolia API.
 * Free, no API key, real data. https://hn.algolia.com/api
 */

export interface TrackedPost {
  sourceId: string;
  title: string;
  url: string;
  author: string;
  points: number;
  comments: number;
  ageHours: number;
  virality: number;
  decomposition: string[];
}

interface AlgoliaHit {
  objectID: string;
  title?: string | null;
  story_title?: string | null;
  url?: string | null;
  story_url?: string | null;
  author: string;
  points?: number | null;
  num_comments?: number | null;
  created_at_i: number;
}

const BASE = process.env.HN_ALGOLIA_BASE_URL || "https://hn.algolia.com/api/v1";

/** ViralityX tracker heuristic (not the heavy ranker): log-scaled points,
 * weighted by discussion share (comments vs points), times age decay. */
export function scoreHit(points: number, comments: number, ageHours: number): number {
  const replyShare = comments / Math.max(1, points + comments);
  const decay = Math.max(0.6, Math.pow(0.5, ageHours / 6));
  const raw = (100 * Math.log(1 + points)) / Math.log(1 + 500);
  return Math.round(Math.min(100, Math.max(0, raw * (0.6 + 0.4 * replyShare) * decay)));
}

export function decomposeHit(hit: {
  points: number;
  comments: number;
  ageHours: number;
}): string[] {
  const out: string[] = [];
  const velocity = hit.points / Math.max(0.25, hit.ageHours);
  const replyShare = hit.comments / Math.max(1, hit.points + hit.comments);
  const decay = Math.max(0.6, Math.pow(0.5, hit.ageHours / 6));

  out.push(
    `${hit.points} points in ${hit.ageHours.toFixed(1)}h (≈${velocity.toFixed(1)} points/hour) — raw engagement mass mapped through the log-scaled like weight.`,
  );
  if (replyShare > 0.55) {
    out.push(
      `Comment-heavy (${Math.round(replyShare * 100)}% of engagement is comments) — reply-style engagement carries weight 13.5 vs 0.5 for likes in the heavy ranker, so discussion is what makes this hot.`,
    );
  } else if (replyShare < 0.25) {
    out.push(
      `Like-heavy (${Math.round(replyShare * 100)}% comments) — broad agreement pattern: mass favorites (weight 0.5) and reposts (weight 1.0) rather than debate.`,
    );
  } else {
    out.push(
      `Balanced mix (${Math.round(replyShare * 100)}% comments) — both likes (0.5) and replies (13.5) contribute, typical of a story people read and argue about.`,
    );
  }
  out.push(
    `Age decay: ×${decay.toFixed(2)} — Earlybird's published half-life is 360 minutes with a 0.6 floor (ranking.thrift), so ${hit.ageHours < 6 ? "it is still inside its high-visibility window" : "it persists past the half-life because raw engagement keeps it up"}.`,
  );
  return out;
}

export async function fetchFrontPage(limit = 30): Promise<TrackedPost[]> {
  const res = await fetch(`${BASE}/search?tags=front_page&hitsPerPage=${limit}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HN Algolia returned ${res.status}`);
  const data = (await res.json()) as { hits: AlgoliaHit[] };
  const now = Math.floor(Date.now() / 1000);
  return data.hits
    .filter((h) => (h.title ?? h.story_title ?? "").length > 0)
    .map((h) => {
      const title = (h.title ?? h.story_title) as string;
      const url = h.url ?? h.story_url ?? `https://news.ycombinator.com/item?id=${h.objectID}`;
      const points = h.points ?? 0;
      const comments = h.num_comments ?? 0;
      const ageHours = Math.max(0, (now - h.created_at_i) / 3600);
      return {
        sourceId: `hn:${h.objectID}`,
        title,
        url,
        author: h.author,
        points,
        comments,
        ageHours,
        virality: scoreHit(points, comments, ageHours),
        decomposition: decomposeHit({ points, comments, ageHours }),
      };
    })
    .sort((a, b) => b.virality - a.virality);
}
