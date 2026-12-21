import { chromium } from "playwright";
const BASE = process.env.VIRALITYX_URL || "http://localhost:31113";
const out = process.argv[2] || "/tmp/shots";
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await ctx.newPage();
await page.goto(BASE + "/settings", { waitUntil: "networkidle" });
await page.waitForTimeout(600);
await page.screenshot({ path: `${out}/settings-engines.png` });
console.log("settings done");
// desktop electron window via CDP
const cdp = process.env.CDP_URL;
if (cdp) {
  const b2 = await chromium.connectOverCDP(cdp);
  const p2 = b2.contexts()[0]?.pages()[0];
  if (p2) { await p2.waitForTimeout(1500); await p2.screenshot({ path: `${out}/desktop-window.png` }); console.log("desktop done"); }
}
await browser.close();
