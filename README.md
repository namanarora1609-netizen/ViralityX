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


## AI layer (optional, free)

The scorer's numbers always come from the published weights engine. On top of that, an optional
AI layer gives a qualitative read (drivers, risks, verdict) and rewrites your opening line.

- **Gemini API (default fallback):** create a free key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey), put `GEMINI_API_KEY=…` in `.env`, restart. No key? The app says so honestly — nothing is faked.
- **CLI engines:** run the same AI features through `gemini-cli`, `opencode`, or `claude-code` if you have them installed. ViralityX detects the binary on PATH, spawns it headlessly, and reads the JSON it prints — each CLI keeps its own login. Pick an engine and set per-engine config (binary path, extra flags, env) in **Settings → AI engines**. With **Auto**, an installed CLI wins; with none installed it falls back to the Gemini API.

## Desktop app

```bash
npm run desktop        # build + launch the Electron window
npm run desktop:dist   # package installers: Windows NSIS, macOS DMG, Linux AppImage
```

Electron boots the Next standalone server on `localhost:32123` and opens it in a native window
(`better-sqlite3` is rebuilt for the Electron ABI by `npm run rebuild:electron` — run once after
installing if you use the desktop app). The Linux AppImage was built and smoke-tested
(window + server + API healthy); NSIS/DMG configs are ready but were not built on Linux.
