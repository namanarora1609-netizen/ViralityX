import { NextResponse } from "next/server";
import { getSetting } from "@/lib/db";
import { listEngines, parseConfig } from "@/lib/engines";
import { aiEnabled, GEMINI_MODEL } from "@/lib/gemini";

/**
 * AI availability = a Gemini API key OR a usable CLI engine (the configured
 * active engine when it is a CLI, or the first detected CLI under "auto").
 * Without either, the AI layer stays honestly off — never fake output.
 */
export async function GET() {
  const config = parseConfig(getSetting("engines_config"));
  const detected = listEngines(config).filter((e) => e.detected);
  const activeCli =
    config.active !== "auto" && config.active !== "gemini-api"
      ? detected.find((e) => e.id === config.active)
      : undefined;
  const autoCli = config.active === "auto" ? detected[0] : undefined;
  const cliEngine = activeCli ?? autoCli;
  return NextResponse.json({
    enabled: aiEnabled() || Boolean(cliEngine),
    model: GEMINI_MODEL,
    provider: "gemini-api",
    engine: cliEngine?.id,
    apiEnabled: aiEnabled(),
  });
}
