// Captures the docs playground (docs-site/) into screenshots/. Run after `npm run build:docs`.
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright-core";

const root = resolve("docs-site");
const out = resolve("screenshots");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};
const server = createServer(async (req, res) => {
  const p = join(
    root,
    decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/\/$/, "/index.html"),
  );
  try {
    const body = await readFile(p);
    res.writeHead(200, { "content-type": types[extname(p)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(5189, "127.0.0.1", r));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
});
const errors = [];
const page = await browser.newPage({
  viewport: { width: 1280, height: 900 },
  deviceScaleFactor: 1,
});
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto("http://127.0.0.1:5189/", { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);
await page.screenshot({ path: join(out, "ds-full.png"), fullPage: true });
await page.addStyleTag({ content: ".doc-nav{position:static!important}" });
for (const id of [
  "tokens",
  "primitives",
  "states",
  "map",
  "photo",
  "film",
  "keepsake",
  "illustrations",
]) {
  const el = page.locator(`#${id}`);
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(id === "map" || id === "keepsake" || id === "film" ? 3200 : 900);
  await el.screenshot({ path: join(out, `ds-${id}.png`) });
}
// Mid-draw frame of the route, to prove it draws (not static) and draws once.
await page.locator("#map .doc-replay").first().click();
await page.waitForTimeout(700);
await page
  .locator("#map .doc-demo")
  .first()
  .screenshot({ path: join(out, "ds-route-mid-draw.png") });
await page.locator("#film .doc-replay").first().click();
await page.waitForTimeout(1200);
await page
  .locator("#film .doc-demo")
  .first()
  .screenshot({ path: join(out, "ds-film-title.png") });
const infinite = await page.evaluate(() =>
  document
    .getAnimations()
    .filter((a) => a.effect?.getTiming?.().iterations === Infinity)
    .map((a) => a.effect.target?.className?.baseVal ?? a.effect.target?.className),
);
// Mobile RTL
const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await m.goto("http://127.0.0.1:5189/#primitives", { waitUntil: "networkidle" });
await m.waitForTimeout(1200);
await m.screenshot({ path: join(out, "ds-mobile-primitives.png") });
await browser.close();
server.close();
console.log(JSON.stringify({ errors, infiniteAnimations: infinite }, null, 2));
