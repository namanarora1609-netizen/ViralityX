# ViralityX

Find out what's going viral **and why** — an open, honest reconstruction of X's published
recommendation algorithm, applied to scoring your posts and tracking what's trending right now.

**Not affiliated with X Corp.** All algorithm facts are cited to the open-source repos
([twitter/the-algorithm](https://github.com/twitter/the-algorithm),
[twitter/the-algorithm-ml](https://github.com/twitter/the-algorithm-ml)) and X's March 2023
engineering blog. Original code and branding throughout.

## What it does

| Page | Feature |
|---|---|
| `/` | Landing with a paste-a-post box |
| `/score` | **Virality scorer** — estimates engagement probabilities from your text, applies the exact published Heavy Ranker weights (fav 0.5, reply 13.5, reply_engaged_by_author 75.0, negative_feedback −74, report −369 …) plus Earlybird age decay (half-life 360 min). Returns predicted engagement breakdown, strengths, weaknesses, a 0–100 virality score, and recommendations tied to named algorithm features. Scores persist to SQLite. |
| `/trending` | **Viral tracker** — live Hacker News front page via the public Algolia API (free, no key). Every post gets a tracker score and a "why is it hot" decomposition. Track any post to SQLite. |
| `/tracked` | Your tracked posts with latest scores (SQLite-persisted) |
| `/algorithm/*` | Five cited explainers: candidate sourcing (RealGraph, GraphJet/UTEG, SimClusters, TwHIN, FRS), the Heavy Ranker, an **interactive ranking formula** (sliders for likes/replies/time → live score), out-of-network reach, and filters/safety. |

## Honesty policy (what's real vs reconstructed)

- **Real, cited:** engagement weights, the score formula shape, age-decay parameters,
  filter names and behaviors, candidate-generation architecture — all from the repos/blog.
- **Reconstructed, labeled:** we don't have X's private training data, so engagement
  *probabilities* are estimated from text heuristics calibrated to typical platform rates,
  and the 0–100 score is ViralityX's own log normalization (constants in
  `src/lib/scorer.ts`). The interactive formula page is a teaching reconstruction.

## Stack

Next.js 15 (App Router) · TypeScript strict · Tailwind v4 · better-sqlite3 · zero API keys.

## Run

```bash
npm install
npm run dev      # http://localhost:3000
# production
npm run build && npm start
```

Copy `.env.example` to `.env` (optional — everything has defaults). DB lands in `data/viralityx.db`.

## API

| Route | Method | Purpose |
|---|---|---|
| `/api/score` | POST | Score a post `{text, hasImage, hasVideo, isThread, hoursAgo}`; persists + returns full breakdown |
| `/api/score` | GET | Recent scores |
| `/api/trending` | GET | Live HN front page with scores + decompositions |
| `/api/track` | POST/GET/DELETE | Track / list / remove tracked posts |

## Docs

- [`docs/research/algorithm-research.md`](docs/research/algorithm-research.md) — the research
  summary of how the algorithm ranks posts, with every citation.

## License

MIT
