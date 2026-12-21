"use client";

import { useCallback, useEffect, useState } from "react";

interface EngineMeta {
  id: string;
  label: string;
  installHint?: string;
  bin?: string;
  detected?: boolean;
}

interface CliEntry {
  bin?: string;
  extra_flags?: string;
  env?: Record<string, string>;
}

interface EnginesState {
  engines: EngineMeta[];
  active: string;
  cliConfig: Record<string, CliEntry>;
  aiApiEnabled: boolean;
  model: string;
}

const CLI_IDS = ["gemini-cli", "opencode", "claude-code"];

export default function SettingsPage() {
  const [state, setState] = useState<EnginesState | null>(null);
  const [entries, setEntries] = useState<Record<string, CliEntry>>({});
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/engines");
    const d = (await res.json()) as EnginesState;
    setState(d);
    setEntries(d.cliConfig ?? {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function save(active?: string) {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/engines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: active ?? state?.active, cli: entries }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Save failed");
        return;
      }
      await load();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setBusy(false);
    }
  }

  if (!state) {
    return <p className="text-sm text-[var(--muted)] py-10 text-center">Loading engine settings…</p>;
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-2">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tighter">AI engines</h1>
        <p className="text-[var(--muted)] text-sm leading-relaxed">
          Choose how the AI layer runs: the built-in Gemini API, or a local CLI engine you have
          installed. Each CLI keeps its own login — ViralityX only spawns it headlessly and reads
          the result.
        </p>
      </header>

      <section className="card p-5 md:p-6 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">Active engine</h2>
        <div className="space-y-2.5">
          {state.engines.map((e) => {
            const active = state.active === e.id;
            const status =
              e.id === "auto"
                ? null
                : e.id === "gemini-api"
                  ? state.aiApiEnabled
                    ? "key set"
                    : "no GEMINI_API_KEY in .env"
                  : e.detected
                    ? `detected · ${e.bin}`
                    : "not installed";
            return (
              <label
                key={e.id}
                className={`flex items-start gap-3 rounded-2xl border p-4 cursor-pointer transition-colors ${active ? "border-[var(--accent)] bg-[var(--accent-dim)]" : "border-[var(--border)] hover:border-[var(--border-hi)]"}`}
              >
                <input
                  type="radio"
                  name="engine"
                  checked={active}
                  onChange={() => void save(e.id)}
                  disabled={busy}
                  className="mt-1 accent-[var(--accent)]"
                />
                <span className="flex-1">
                  <span className="text-sm font-medium block">{e.label}</span>
                  {status && (
                    <span className={`text-xs block mt-1 ${status.startsWith("not") || status.startsWith("no ") ? "text-[var(--bad)]" : "text-[var(--muted)]"}`}>
                      {status}
                    </span>
                  )}
                  {e.installHint && (
                    <span className="src block mt-1">↳ {e.installHint}</span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        {saved && <p className="text-xs text-[var(--good)]">Saved. New scores will use this engine.</p>}
        {error && <p className="text-xs text-[var(--bad)]">{error}</p>}
      </section>

      <section className="card p-5 md:p-6 space-y-5">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-widest text-[var(--muted)]">Per-engine config</h2>
          <p className="text-xs text-[var(--faint)] mt-1.5">
            Optional. Binary path override, extra CLI flags, and environment variables (one
            KEY=value per line). Auth stays in each CLI&apos;s own login/config — not stored here.
          </p>
        </div>
        {CLI_IDS.map((id) => (
          <div key={id} className="space-y-2">
            <p className="text-sm font-medium">{id}</p>
            <div className="grid md:grid-cols-2 gap-2">
              <input
                placeholder="binary path (blank = auto-detect)"
                value={entries[id]?.bin ?? ""}
                onChange={(e2) => setEntries((prev) => ({ ...prev, [id]: { ...prev[id], bin: e2.target.value } }))}
                className="input-area px-3 py-2 text-sm"
              />
              <input
                placeholder="extra flags (e.g. -m gemini-2.5-pro)"
                value={entries[id]?.extra_flags ?? ""}
                onChange={(e2) => setEntries((prev) => ({ ...prev, [id]: { ...prev[id], extra_flags: e2.target.value } }))}
                className="input-area px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder={"env, one per line (e.g. GOOGLE_CLOUD_PROJECT=my-project)"}
              value={Object.entries(entries[id]?.env ?? {}).map(([k, v]) => `${k}=${v}`).join("\n")}
              onChange={(e2) =>
                setEntries((prev) => ({
                  ...prev,
                  [id]: {
                    ...prev[id],
                    env: Object.fromEntries(
                      e2.target.value.split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1)]),
                    ),
                  },
                }))
              }
              className="input-area px-3 py-2 text-sm w-full font-mono text-xs resize-y"
            />
          </div>
        ))}
        <button className="btn btn-primary" onClick={() => void save()} disabled={busy}>
          {busy ? "Saving…" : "Save config"}
        </button>
      </section>

      <p className="text-xs text-[var(--faint)] leading-relaxed">
        With the <strong className="text-[var(--muted)]">Auto</strong> engine, ViralityX picks the
        first installed CLI; if none is installed it uses the Gemini API, and if that key is also
        missing the AI panel says so honestly instead of pretending.
      </p>
    </div>
  );
}
