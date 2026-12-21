import { chromium } from "playwright";
const BASE = "http://localhost:31113";
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto(BASE + "/score", { waitUntil: "networkidle" });
await page.fill("textarea", "Most people think meetings are the problem at work. Wrong — the problem is that nobody writes anything down. Three lines per decision, in writing, beats one hour of talking. Try it for two weeks and tell me what changed.");

const boxes = await page.$$("input[type=checkbox]");
await boxes[0].check();
await page.click("text=Score it");
await page.waitForSelector("text=Predicted engagement contributions", { timeout: 15000 });
await page.waitForTimeout(1300);
await page.screenshot({ path: "/tmp/shots/scorer-new.png", fullPage: true });
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.screenshot({ path: "/tmp/shots/landing-new.png" });
// mobile view
const m = await browser.newPage({ viewport: { width: 390, height: 844 } });
await m.goto(BASE + "/", { waitUntil: "networkidle" });
await m.screenshot({ path: "/tmp/shots/landing-mobile.png" });
await browser.close();
console.log("shots done");
