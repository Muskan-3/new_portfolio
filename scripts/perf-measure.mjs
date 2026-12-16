// Measures a production build: vitals, bytes, requests, long tasks, and frame
// pacing (scrolling the whole page, hero with the mouse moving).
// Usage: node scripts/perf-measure.mjs [--url=http://localhost:4173] [--out=x.json]
// Runs on the real GPU. It first times a blank page: on battery saver Chromium
// caps itself at 30fps, which would make every number here meaningless.
import { gzipSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const arg = (n, d) =>
  process.argv
    .find((a) => a.startsWith(`--${n}=`))
    ?.split('=')
    .slice(1)
    .join('=') ?? d;
const url = arg('url', 'http://localhost:4173');
const out = arg('out', '');
const browser = await chromium.launch({
  channel: 'chromium',
  args: [
    '--use-angle=d3d11',
    '--enable-gpu-rasterization',
    '--ignore-gpu-blocklist',
  ],
});
const record = (page) =>
  page.evaluate(() => {
    window.__f = [];
    let last = performance.now();
    const loop = (t) => {
      window.__f.push(t - last);
      last = t;
      window.__raf = requestAnimationFrame(loop);
    };
    window.__raf = requestAnimationFrame(loop);
  });
const stop = async (page) => {
  const f = await page.evaluate(() => {
    cancelAnimationFrame(window.__raf);
    return window.__f.slice(1);
  });
  const total = f.reduce((a, b) => a + b, 0);
  const s = [...f].sort((a, b) => a - b);
  return {
    fps: +((1000 * f.length) / total).toFixed(1),
    frames: f.length,
    // frames missed against 60Hz, so one 100ms stall counts as 5
    dropped: f.reduce((a, d) => a + Math.max(0, Math.round(d / 16.67) - 1), 0),
    p95: +s[Math.floor(s.length * 0.95)].toFixed(1),
    max: +s.at(-1).toFixed(1),
  };
};

async function checkRefresh() {
  const page = await browser.newPage();
  await page.goto('data:text/html,x');
  await page.waitForTimeout(500);
  await record(page);
  await page.waitForTimeout(1500);
  const { fps } = await stop(page);
  await page.close();
  if (fps < 55)
    throw new Error(`Blank page runs at ${fps}fps: plug the laptop in first.`);
}

const result = {};
for (const [name, width, height, mobile, cpu] of [
  ['desktop', 1440, 900, false, 1],
  ['desktop-4x-slower-cpu', 1440, 900, false, 4],
  ['mobile-4x-slower-cpu', 390, 844, true, 4],
]) {
  await checkRefresh();
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const files = [];
  page.on('response', async (r) => {
    try {
      const body = await r.body();
      const type = r.request().resourceType();
      const text = ['script', 'stylesheet', 'document'].includes(type);
      files.push({
        url: new URL(r.url()).pathname,
        type,
        size: text ? gzipSync(body).length : body.length,
      });
    } catch {
      /* redirects, aborted */
    }
  });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, long: [] };
    const on = (type, fn) =>
      new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({
        type,
        buffered: true,
      });
    on('largest-contentful-paint', (e) => (window.__m.lcp = e.startTime));
    on('layout-shift', (e) => {
      if (!e.hadRecentInput) window.__m.cls += e.value;
    });
    on('longtask', (e) => window.__m.long.push(e.duration));
  });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(8000); // preloader and hero intro
  const load = await page.evaluate(() => window.__m);

  let hero = null;
  if (!mobile) {
    await record(page);
    for (let i = 0; i < 80; i++) {
      await page.mouse.move(
        300 + 600 * Math.abs(Math.sin(i / 8)),
        200 + 400 * Math.abs(Math.cos(i / 11)),
      );
      await page.waitForTimeout(25);
    }
    hero = await stop(page);
  }

  // About 1400px/s to the bottom.
  await record(page);
  for (let i = 0; i < 400; i++) {
    if (mobile) await page.evaluate(() => window.scrollBy(0, 60));
    else await page.mouse.wheel(0, 100);
    await page.waitForTimeout(mobile ? 40 : 66);
    const end = await page.evaluate(
      () => scrollY + innerHeight >= document.documentElement.scrollHeight - 2,
    );
    if (end) break;
  }
  const scroll = await stop(page);
  const m = await page.evaluate(() => window.__m);
  await page.waitForTimeout(300);

  const kb = (type) =>
    +(
      files
        .filter((f) => !type || f.type === type)
        .reduce((a, f) => a + f.size, 0) / 1024
    ).toFixed(1);
  const long = (list) => ({
    count: list.length,
    blockingMs: Math.round(list.reduce((a, d) => a + d - 50, 0)),
  });
  result[name] = {
    lcpMs: Math.round(load.lcp),
    cls: +m.cls.toFixed(4),
    longTasksLoad: long(load.long),
    longTasksScroll: long(m.long.slice(load.long.length)),
    requests: files.length,
    jsGzKB: kb('script'),
    cssGzKB: kb('stylesheet'),
    fontKB: kb('font'),
    imageKB: kb('image'),
    totalKB: kb(),
    hero,
    scroll,
    biggest: files
      .sort((a, b) => b.size - a.size)
      .slice(0, 6)
      .map((f) => `${f.url} ${(f.size / 1024).toFixed(0)}KB`),
  };
  await context.close();
}
await browser.close();
console.log(
  JSON.stringify(result, null, 1).replace(/\{[^{}]*\}/g, (block) =>
    block.length < 200 ? block.replace(/\s+/g, ' ') : block,
  ),
);
if (out) writeFileSync(out, JSON.stringify(result, null, 1));
