// Renders the landing page and probes motion timing. Usage: node scripts/audit-landing.mjs <outdir> [tag]
import { chromium } from "playwright-core";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const root = "/workspace/misham-kan";
const out = process.argv[2] || "/workspace/misham-kan/audit";
const tag = process.argv[3] || "before";
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".json": "application/json",
};
const server = http
  .createServer((req, res) => {
    const p = path.join(root, decodeURIComponent(req.url.split("?")[0]));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, { "content-type": types[path.extname(p)] || "application/octet-stream" });
    fs.createReadStream(p).pipe(res);
  })
  .listen(0);
const port = server.address().port;
const browser = await chromium.launch({
  executablePath: "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
});
const report = {};
for (const [name, vp, reduce] of [
  ["desktop", { width: 1440, height: 900 }, false],
  ["mobile", { width: 390, height: 844 }, false],
  ["desktop-reduced", { width: 1440, height: 900 }, true],
]) {
  const ctx = await browser.newContext({
    viewport: vp,
    deviceScaleFactor: 1,
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("requestfailed", (r) => errors.push("failed " + r.url()));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  await page.goto(`http://127.0.0.1:${port}/landing/index.html`, { waitUntil: "networkidle" });
  const probe = await page.evaluate(() => {
    const q = (s) => Array.from(document.querySelectorAll(s));
    const cs = (el) => getComputedStyle(el);
    const infinite = [];
    for (const el of document.querySelectorAll("*")) {
      const s = getComputedStyle(el);
      if (s.animationName !== "none" && s.animationIterationCount.includes("infinite"))
        infinite.push((el.className.baseVal ?? el.className) + " " + s.animationName);
    }
    return {
      draws: q(".mk-draw").map((el) => ({
        dur: cs(el).transitionDuration,
        ease: cs(el).transitionTimingFunction,
        delay: cs(el).transitionDelay,
        anim: cs(el).animationName,
      })),
      pins: q(".mk-pin").map((el) => ({
        dur: cs(el).transitionDuration,
        delay: cs(el).transitionDelay,
      })),
      reveals: q(".mk-reveal").length,
      revealDur: q(".mk-reveal")
        .slice(0, 1)
        .map((el) => cs(el).transitionDuration),
      kitSvgs: q("img[src*='illustrations'], svg[data-mk-illustration], use").length,
      aiPills: q(".ai-pill, [data-ai-pill]").length,
      lids: q(".mk-box-lid, [data-lid]").map((el) => ({
        dur: cs(el).transitionDuration,
        prop: cs(el).transitionProperty,
        opacity: cs(el).opacity,
      })),
      infinite,
      heroAlt: document.querySelector(".hero-map img")?.alt,
    };
  });
  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(out, `landing-${tag}-${name}-hero.png`) });
  // Scroll through to trigger reveals, then full page.
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += vp.height * 0.6) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(2500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: path.join(out, `landing-${tag}-${name}-full.png`),
    fullPage: true,
  });
  report[name] = { probe, errors };
  await ctx.close();
}
await browser.close();
server.close();
fs.writeFileSync(path.join(out, `landing-${tag}-probe.json`), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
