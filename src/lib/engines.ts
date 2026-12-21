/**
 * CLI engine support — run the AI features through a user-chosen CLI engine
 * (gemini-cli, opencode, claude-code) instead of the Gemini API, inspired by
 * NeoMaus's cli-driver pattern. Each engine's auth stays in its own CLI
 * config; ViralityX only spawns it headlessly and parses the output.
 *
 * Detection order per engine: user-set binary (settings) →
 * VIRALITYX_CLI_<ID>_BIN env → PATH lookup. "auto" picks the first detected
 * CLI, falling back to the Gemini API when no CLI is installed.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const CLI_ENGINE_IDS = ["gemini-cli", "opencode", "claude-code"] as const;
export type CliEngineId = (typeof CLI_ENGINE_IDS)[number];
export type EngineId = CliEngineId | "gemini-api" | "auto";
export const ENGINE_IDS: EngineId[] = ["auto", "gemini-api", ...CLI_ENGINE_IDS];

export interface EngineMeta {
  id: EngineId;
  label: string;
  installHint?: string;
  bin?: string;
  detected?: boolean;
}

export interface EngineConfigEntry {
  bin?: string;
  extra_flags?: string;
  env?: Record<string, string>;
}

export interface EnginesConfig {
  active: EngineId;
  cli: Partial<Record<CliEngineId, EngineConfigEntry>>;
}

export const DEFAULT_CONFIG: EnginesConfig = { active: "auto", cli: {} };

export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EngineError";
  }
}

export function parseConfig(raw: string | null): EnginesConfig {
  if (!raw) return { ...DEFAULT_CONFIG };
  try {
    const parsed = JSON.parse(raw) as Partial<EnginesConfig>;
    return {
      active: ENGINE_IDS.includes(parsed.active as EngineId) ? (parsed.active as EngineId) : "auto",
      cli: parsed.cli && typeof parsed.cli === "object" ? parsed.cli : {},
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function whichBin(name: string): string | null {
  if (!/^[A-Za-z0-9._-]+$/.test(name)) return null; // never exec arbitrary paths from config blindly
  for (const dir of (process.env.PATH || "").split(path.delimiter).filter(Boolean)) {
    const p = path.join(dir, name);
    try {
      fs.accessSync(p, fs.constants.X_OK);
      if (fs.statSync(p).isFile()) return p;
    } catch {
      /* keep looking */
    }
  }
  return null;
}

interface EngineApp {
  id: CliEngineId;
  label: string;
  bin: string;
  installHint: string;
  buildArgs: (prompt: string, entry: EngineConfigEntry) => string[];
}

export const CLI_APPS: EngineApp[] = [
  {
    id: "gemini-cli",
    label: "Gemini CLI (google-gemini/gemini-cli)",
    bin: "gemini",
    installHint: "npm install -g @google/gemini-cli — then run `gemini` once to sign in",
    buildArgs: (prompt, entry) => ["-p", prompt, ...(entry.extra_flags ?? "").split(/\s+/).filter(Boolean)],
  },
  {
    id: "opencode",
    label: "OpenCode CLI (sst/opencode)",
    bin: "opencode",
    installHint: "npm install -g opencode-ai@latest — then configure a provider with `opencode auth login`",
    buildArgs: (prompt, entry) => ["run", ...(entry.extra_flags ?? "").split(/\s+/).filter(Boolean), prompt],
  },
  {
    id: "claude-code",
    label: "Claude Code CLI (anthropics/claude-code)",
    bin: "claude",
    installHint: "npm install -g @anthropic-ai/claude-code — then run `claude` once to sign in",
    buildArgs: (prompt, entry) => ["-p", prompt, "--output-format", "text", ...(entry.extra_flags ?? "").split(/\s+/).filter(Boolean)],
  },
];

export function listEngines(config: EnginesConfig): EngineMeta[] {
  const metas: EngineMeta[] = [
    { id: "auto", label: "Auto — use an installed CLI engine, fall back to the Gemini API" },
    { id: "gemini-api", label: "Gemini API (built-in, free Google AI Studio key)" },
  ];
  for (const app of CLI_APPS) {
    const entry = config.cli[app.id] ?? {};
    const bin =
      entry.bin ||
      process.env[`VIRALITYX_CLI_${app.id.toUpperCase().replace(/-/g, "_")}_BIN`] ||
      whichBin(app.bin);
    metas.push({ id: app.id, label: app.label, installHint: app.installHint, bin: bin ?? app.bin, detected: Boolean(bin) });
  }
  return metas;
}

/** Spawn a CLI engine headlessly and return its stdout. 90s timeout, no shell. */
function runCli(bin: string, args: string[], env: Record<string, string>): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, ...env },
    });
    let out = "";
    let err = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, 90_000);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(new EngineError(`${path.basename(bin)} could not be launched: ${e.message}`));
    });
    child.stderr.on("data", (d) => {
      err += String(d);
    });
    child.stdout.on("data", (d) => {
      out += String(d);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0 && out.trim()) resolve(out.trim());
      else
        reject(
          new EngineError(
            timedOut
              ? `${path.basename(bin)} produced no result within 90s and was stopped — is the CLI signed in? (run it once yourself: ${bin} …)`
              : `${path.basename(bin)} exited with code ${code}${err.trim() ? ` — ${err.trim().slice(-300)}` : out.trim() ? "" : " (no output — is the CLI signed in?)"}`,
          ),
        );
    });
  });
}

/**
 * Run a JSON-returning AI prompt through the chosen engine.
 * "auto" = first detected CLI, else Gemini API; a missing CLI is an honest error, never a silent fake.
 */
export async function runAiEngine(
  prompt: string,
  requested: EngineId | undefined,
  config: EnginesConfig,
  viaApi: () => Promise<string>,
): Promise<{ raw: string; engine: EngineId }> {
  let engine = requested && ENGINE_IDS.includes(requested) ? requested : config.active;
  if (engine === "auto") {
    const firstCli = CLI_APPS.find((a) => {
      const entry = config.cli[a.id] ?? {};
      return Boolean(entry.bin || process.env[`VIRALITYX_CLI_${a.id.toUpperCase().replace(/-/g, "_")}_BIN`] || whichBin(a.bin));
    });
    engine = firstCli ? firstCli.id : "gemini-api";
  }
  if (engine === "gemini-api") {
    return { raw: await viaApi(), engine };
  }
  const app = CLI_APPS.find((a) => a.id === engine);
  if (!app) throw new EngineError(`Unknown engine: ${engine}`);
  const entry = config.cli[app.id] ?? {};
  const bin =
    entry.bin ||
    process.env[`VIRALITYX_CLI_${app.id.toUpperCase().replace(/-/g, "_")}_BIN`] ||
    whichBin(app.bin);
  if (!bin) {
    throw new EngineError(
      `${app.bin} CLI is not installed on this machine — install it with: ${app.installHint}, or set its binary path in Settings. Engine "${app.id}" was not used.`,
    );
  }
  return { raw: await runCli(bin, app.buildArgs(prompt, entry), entry.env ?? {}), engine };
}

export function stripJson(raw: string): string {
  const t = raw.trim();
  const fence = t.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const body = fence ? fence[1] : t;
  const start = Math.min(
    ...["{", "["].map((c) => (body.indexOf(c) === -1 ? Infinity : body.indexOf(c))),
  );
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  return start === Infinity || end === -1 ? body : body.slice(start, end + 1);
}
