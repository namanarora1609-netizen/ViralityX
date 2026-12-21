# Changelog

## 0.1.0 — Phase 1 (2026-12-21)

Initial release.

- Landing page with paste-a-post box
- Virality scorer (heuristic engine on published Heavy Ranker weights + Earlybird age decay),
  SQLite persistence, strengths/weaknesses, feature-mapped recommendations
- Live viral tracker (Hacker News front page via public Algolia API) with score decompositions
- Tracked posts page (SQLite)
- Five cited algorithm explainers + interactive ranking formula page
- API routes: /api/score, /api/trending, /api/track
