import { chromium } from "playwright";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  headless: true
});
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await context.newPage();
const base = process.env.TEST_URL || "http://127.0.0.1:4173";
const duration = Number(process.env.STRESS_MS || 300000);
const samples = [];
try {
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("[data-tet-xmas-root]", { timeout: 20000 });
  const sample = () => page.evaluate(() => {
    const root = document.querySelector("[data-tet-xmas-root]");
    const animations = root?.getAnimations({ subtree: true }) || [];
    return {
      roots: document.querySelectorAll("[data-tet-xmas-root]").length,
      canvases: document.querySelectorAll(".tet-xmas-snow-canvas").length,
      bands: document.querySelectorAll(".tet-xmas-band").length,
      running: animations.filter(a => a.playState === "running").length,
      hiddenRunning: animations.filter(a => a.playState === "running" &&
        a.effect?.target?.closest?.(".tet-xmas-band--paused")).length,
      heap: performance.memory?.usedJSHeapSize ?? null
    };
  });
  const end = Date.now() + duration;
  while (Date.now() < end) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    samples.push(await sample());
  }
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const portfolio = page.locator('a[href="/portfolio"]').first();
    if (await portfolio.count()) await portfolio.evaluate(el => el.click());
    else await page.goto(base + "/portfolio", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    samples.push(await sample());
    const home = page.locator('a[href="/"]').first();
    if (await home.count()) await home.evaluate(el => el.click());
    else await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3500);
    samples.push(await sample());
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(500);
  const reduced = await sample();
  console.log(JSON.stringify({ duration, samples: samples.length,
    maxRoots: Math.max(...samples.map(s => s.roots)),
    maxCanvases: Math.max(...samples.map(s => s.canvases)),
    maxBands: Math.max(...samples.map(s => s.bands)),
    maxHiddenRunning: Math.max(...samples.map(s => s.hiddenRunning)),
    first: samples[0], last: samples.at(-1), reduced }, null, 2));
  if (samples.some(s => s.roots !== 1 || s.canvases !== 1 || s.hiddenRunning !== 0)) process.exitCode = 1;
} finally {
  await browser.close();
}
