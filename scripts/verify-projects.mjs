// Verifies the Projects showcase. Needs the dev server: npm run dev
// Usage: node scripts/verify-projects.mjs [--url=http://localhost:5173]
import { chromium } from '@playwright/test';

const URL_ =
  process.argv.find((a) => a.startsWith('--url='))?.split('=')[1] ??
  'http://localhost:5173';
const out = 'screenshots';
const problems = [];
const check = (ok, msg) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`);
  if (!ok) problems.push(msg);
};
const offset = (page) =>
  page.evaluate(() => {
    const el = document.querySelector('.pj-layer:not(.is-out) .pj-scroller');
    return -new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;
  });

const browser = await chromium.launch();

async function open(opts) {
  const context = await browser.newContext(opts);
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries())
        if (!e.hadRecentInput && e.sources?.some((s) => s.node?.parentElement?.closest?.('#projects')))
          window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(URL_, { waitUntil: 'load' });
  await page.waitForSelector('.preloader', { state: 'detached', timeout: 30000 }).catch(() => {});
  await page.locator('#projects .pj-stage').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1800);
  return { context, page, errors };
}

// ---------- Desktop ----------
{
  const { context, page, errors } = await open({ viewport: { width: 1440, height: 900 } });
  const stage = page.locator('.pj-stage');
  await page.evaluate(() => document.querySelector('#projects').scrollIntoView());
  await page.waitForTimeout(1200);
  await stage.screenshot({ path: `${out}/projects-1440-default.png` });

  await page.locator('.pj-pick').nth(2).click(); // 01 is a thumbnail (site down): nothing to scroll
  await page.waitForTimeout(1000);
  await stage.screenshot({ path: `${out}/projects-1440-project03.png` });
  const frame = page.locator('.pj-browser');
  const box = await frame.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(2500);
  const mid = await offset(page);
  const max = await page.evaluate(() => {
    const v = document.querySelector('.pj-viewport');
    return v.querySelector('.pj-scroller').offsetHeight - v.clientHeight;
  });
  await stage.screenshot({ path: `${out}/projects-1440-hover.png` });
  check(mid > 20, `hover scrolls the screenshot (offset ${Math.round(mid)} of ${Math.round(max)}px)`);

  await page.mouse.move(5, 5);
  await page.waitForTimeout(1800);
  check((await offset(page)) < 2, 'leaving returns the screenshot to the top');

  // wheel inside the frame scrolls the shot, not the page
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(500);
  check((await page.evaluate(() => scrollY)) === y0, 'wheel over the frame does not scroll the page');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(1500);

  await page.locator('.pj-pick').nth(1).click();
  await page.locator('.pj-pick').nth(2).click();
  await page.waitForTimeout(1200);
  check(
    (await page.locator('.pj-pick[aria-pressed="true"]').count()) === 1 &&
      (await page.locator('.pj-pick').nth(2).getAttribute('aria-pressed')) === 'true',
    'exactly one project active (03)',
  );
  check((await page.locator('.pj-title').innerText()).includes('Savitri'), 'title switched');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(800);
  check((await page.locator('.pj-pick[aria-pressed="true"]').innerText()) === '04', 'ArrowRight goes to 04');

  // every project: image loads, no empty frame
  for (let i = 0; i < 8; i++) {
    await page.locator('.pj-pick').nth(i).click();
    await page.waitForTimeout(900);
    const r = await page.evaluate(() => {
      const img = document.querySelector('.pj-layer:not(.is-out) .pj-img');
      return img
        ? { ok: img.complete && img.naturalWidth > 0, w: img.naturalWidth, h: img.naturalHeight }
        : { ok: !!document.querySelector('.pj-layer:not(.is-out) .pj-fallback') };
    });
    check(r.ok, `project ${i + 1} frame filled ${r.w ? `(${r.w}x${r.h})` : '(fallback)'}`);
  }
  check(
    (await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)),
    'no horizontal overflow (1440)',
  );
  const cls = await page.evaluate(() => window.__cls);
  check(cls < 0.02, `layout shift ${cls.toFixed(4)}`);
  const h = await page.evaluate(() => document.querySelector('#projects').getBoundingClientRect().height);
  console.log(`Section height @1440: ${Math.round(h)}px`);
  check(errors.length === 0, `no console errors ${errors.join(' | ')}`);
  await context.close();
}

// ---------- Mobile ----------
{
  const { context, page, errors } = await open({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  await page.locator('.pj-pick').nth(2).click();
  await page.evaluate(() => document.querySelector('.pj-browser').scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(3000);
  const a = await offset(page);
  await page.waitForTimeout(1500);
  const b = await offset(page);
  check(b > a, `mobile auto-scroll runs (${Math.round(a)} -> ${Math.round(b)})`);
  await page.locator('.pj-browser').tap();
  await page.waitForTimeout(200);
  const c = await offset(page);
  await page.waitForTimeout(1200);
  check(Math.abs((await offset(page)) - c) < 1, 'tap pauses auto-scroll');
  await page.locator('#projects .pj-stage').screenshot({ path: `${out}/projects-390.png` });
  check(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
    'no horizontal overflow (390)',
  );
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('.pj-pick, .pj-actions .btn')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).length,
  );
  check(small === 0, 'touch targets >= 44px');
  const h = await page.evaluate(() => document.querySelector('#projects').getBoundingClientRect().height);
  console.log(`Section height @390: ${Math.round(h)}px`);
  check(errors.length === 0, `no console errors ${errors.join(' | ')}`);
  await context.close();
}
await browser.close();
console.log(problems.length ? `\n${problems.length} problem(s)` : '\nAll checks passed');
process.exit(problems.length ? 1 : 0);
