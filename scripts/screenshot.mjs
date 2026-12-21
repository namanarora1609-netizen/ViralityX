import { chromium } from "playwright";

const BASE = process.env.VIRALITYX_URL || "http://localhost:31113";
const out = "docs/screenshots";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// 1. Landing
await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.screenshot({ path: `${out}/landing.png` });

// 2. Scorer result
await page.goto(BASE + "/score", { waitUntil: "networkidle" });
await page.fill("textarea", "Unpopular opinion: most startups die from too many meetings, not too little funding. We cut ours from 12/week to 2 and shipped 3x faster. What would your team lose if meetings vanished tomorrow?");
await page.getByText("Has image").click();
await page.click('button:has-text("Score it")');
await page.waitForSelector("text=Predicted engagement contributions", { timeout: 15000 });
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/scorer-result.png`, fullPage: true });

// 3. Interactive formula
await page.goto(BASE + "/algorithm/ranking-formula", { waitUntil: "networkidle" });
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/ranking-formula.png` });

// 4. Tracker
await page.goto(BASE + "/trending", { waitUntil: "networkidle" });
await page.waitForSelector("text=points ·", { timeout: 20000 });
await page.getByRole("button", { name: "Why is it hot?" }).first().click();
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/trending.png` });

// 5. Heavy ranker explainer
await page.goto(BASE + "/algorithm/heavy-ranker", { waitUntil: "networkidle" });
await page.screenshot({ path: `${out}/heavy-ranker.png` });

await browser.close();
console.log("screenshots done");
