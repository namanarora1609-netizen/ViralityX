import { NextResponse } from "next/server";
import { getSetting, setSetting } from "@/lib/db";
import { listEngines, parseConfig, CLI_ENGINE_IDS, type EngineId, type EnginesConfig, type EngineConfigEntry, ENGINE_IDS } from "@/lib/engines";
import { aiEnabled, GEMINI_MODEL } from "@/lib/gemini";

export async function GET() {
  const config = parseConfig(getSetting("engines_config"));
  return NextResponse.json({
    engines: listEngines(config),
    active: config.active,
    cliConfig: config.cli,
    aiApiEnabled: aiEnabled(),
    model: GEMINI_MODEL,
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const b = body as { active?: string; cli?: Record<string, EngineConfigEntry> };
  const config: EnginesConfig = {
    active: ENGINE_IDS.includes(b.active as EngineId) ? (b.active as EngineId) : "auto",
    cli: {},
  };
  if (b.cli && typeof b.cli === "object") {
    for (const id of CLI_ENGINE_IDS) {
      const e = b.cli[id];
      if (!e || typeof e !== "object") continue;
      config.cli[id] = {
        bin: typeof e.bin === "string" && e.bin.trim() ? e.bin.trim() : undefined,
        extra_flags: typeof e.extra_flags === "string" ? e.extra_flags : undefined,
        env:
          e.env && typeof e.env === "object" && !Array.isArray(e.env)
            ? Object.fromEntries(
                Object.entries(e.env)
                  .filter(([k, v]) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && typeof v === "string")
                  .map(([k, v]) => [k, String(v)]),
              )
            : undefined,
      };
    }
  }
  setSetting("engines_config", JSON.stringify(config));
  return NextResponse.json({ ok: true, config });
}
