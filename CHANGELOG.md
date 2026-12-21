# Changelog

## 0.2.0 — Phase 2 (2026-12-21)

- Bold Grok-style dark redesign: near-black palette + lime accent, mobile-first bottom tab bar, animated score ring and contribution bars.
- Gemini AI integration (free Google AI Studio API): qualitative AI analysis + AI hook rewriter with before/after, honest disabled state without `GEMINI_API_KEY`.
- CLI engine support: gemini-cli / opencode / claude-code detection, headless spawn with timeout, per-engine config in SQLite, `/settings` engine picker, auto-fallback to the Gemini API. Verified with a real OpenCode CLI spawn (auth-gated by the CLI itself, surfaced honestly).
- Desktop packaging via electron-builder (Windows NSIS, macOS DMG, Linux AppImage); Electron main boots the Next standalone server; Linux AppImage built and smoke-tested under xvfb.

## 0.1.0 — Phase 1 (2026-12-21)

Initial release.

- Landing page with paste-a-post box
- Virality scorer (heuristic engine on published Heavy Ranker weights + Earlybird age decay),
  SQLite persistence, strengths/weaknesses, feature-mapped recommendations
- Live viral tracker (Hacker News front page via public Algolia API) with score decompositions
- Tracked posts page (SQLite)
- Five cited algorithm explainers + interactive ranking formula page
- API routes: /api/score, /api/trending, /api/track
