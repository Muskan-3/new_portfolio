// Browser checks for the Skills block: one active card, tab and orbit category
// in every frame, autoplay, keyboard, touch, sticky panel, reduced motion, CLS.
// Usage: npm run build && npx vite preview, then
//   node scripts/skills-check.mjs [--url=http://localhost:4173] [--out=dir]
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const arg = (name, fallback) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ??
  fallback;
const url = arg('url', 'http://localhost:4173');
const out = arg('out', '');
const log = (...parts) => console.log(...parts);

const browser = await chromium.launch();

/** Opens the page and starts the per-frame and layout-shift recorders. */
async function open(width, height, options = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    ...options,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.waitForSelector('.sk-layout');
  await page.waitForTimeout(4000); // preloader
  await page.evaluate(() => {
    window.__frames = 0;
    window.__bad = [];
    window.__cls = 0;
    window.__ticks = [];
    const all = (s) => document.querySelectorAll(s);
    let last = -1;
    const sample = () => {
      const cards = all('.sk-card[data-active="true"]');
      const tabs = all('.orbit-tab[data-active="true"][aria-selected="true"]');
      const panels = all('[data-active-category]');
      const sets = all('[data-orbit-category]');
      const ids = [
        +cards[0]?.dataset.card,
        +tabs[0]?.id.slice(-1),
        +panels[0]?.dataset.activeCategory,
        +document.querySelector('.orbit-num').textContent - 1,
      ];
      const counts = [cards, tabs, panels, sets].map((l) => l.length);
      window.__frames++;
      if (counts.some((n) => n !== 1) || ids.some((id) => id !== ids[0]))
        window.__bad.push(`${counts} / ${ids}`);
      if (ids[0] !== last) {
        last = ids[0];
        window.__ticks.push([last, performance.now()]);
      }
      requestAnimationFrame(sample);
    };
    sample();
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__cls += e.value;
    }).observe({ type: 'layout-shift' });
  });
  return { page, errors };
}

const active = (page) =>
  page.evaluate(
    () => +document.querySelector('.sk-card[data-active="true"]').dataset.card,
  );
const autoplay = (page) =>
  page.evaluate(() => document.querySelector('.sk-layout').dataset.autoplay);
const waitAutoplay = (page, value, timeout) =>
  page.waitForSelector(`.sk-layout[data-autoplay="${value}"]`, {
    timeout,
    state: 'attached',
  });

async function scrollToBlock(page) {
  const top = await page.evaluate(
    () =>
      document.querySelector('.sk-layout').getBoundingClientRect().top +
      scrollY -
      170,
  );
  for (let i = 0; i <= 12; i++) {
    await page.evaluate((y) => scrollTo(0, y), (top * i) / 12);
    await page.waitForTimeout(100);
  }
}

/** After the swap: everything agrees, all badges and the core icon show. */
async function expectActive(page, index, how) {
  assert.equal(await active(page), index, how);
  await page.waitForTimeout(950);
  const state = await page.evaluate(() => ({
    card: +document.querySelector('.sk-card[data-active="true"]').dataset.card,
    orbit: +document.querySelector('[data-orbit-category]').dataset
      .orbitCategory,
    hidden: [...document.querySelectorAll('.obadge')].filter(
      (e) => +getComputedStyle(e).opacity < 0.99,
    ).length,
    icon:
      document.querySelector('.orbit-core-icon svg').getBoundingClientRect()
        .width > 12,
  }));
  assert.deepEqual(
    state,
    { card: index, orbit: index, hidden: 0, icon: true },
    how,
  );
}

async function finish(page, errors, tag) {
  const r = await page.evaluate(() => ({
    frames: window.__frames,
    bad: window.__bad,
    cls: window.__cls,
    overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  assert.deepEqual(r.bad, [], `${tag}: more or less than one active`);
  assert.ok(r.cls < 0.02, `${tag}: CLS ${r.cls}`);
  assert.ok(r.overflow <= 0, `${tag}: horizontal overflow ${r.overflow}`);
  assert.deepEqual(errors, [], `${tag}: console errors`);
  log(
    `${tag}: pass. ${r.frames} frames sampled, 0 out of sync, CLS ${r.cls.toFixed(4)}`,
  );
  await page.context().close();
}

/** Anchor link: the heading must land below the fixed header. */
async function expectHeadingClear(page, tag) {
  await page.evaluate(() =>
    document.querySelector('a[href="#skills-grid"]').click(),
  );
  await page.waitForTimeout(1800);
  const [heading, header] = await page.evaluate(() => [
    document.querySelector('#skills-grid h3').getBoundingClientRect().top,
    document.querySelector('.site-header').getBoundingClientRect().bottom,
  ]);
  assert.ok(heading >= header, `${tag}: heading ${heading} under ${header}`);
  assert.ok(heading < 400, `${tag}: heading too low, ${heading}`);
}

/* ---------- Desktop ---------- */
{
  const tag = '1440';
  const { page, errors } = await open(1440, 900);
  const card = (i) => page.locator('.sk-card').nth(i);
  const tab = (i) => page.locator('.orbit-tab').nth(i);
  await page.mouse.move(2, 500);
  assert.equal(await autoplay(page), 'off', 'no autoplay before the block');
  await scrollToBlock(page);
  await waitAutoplay(page, 'on', 5000);
  if (out) await page.screenshot({ path: `${out}/after-${tag}.png` });

  // Three autoplay ticks, and what each one touches in the cards.
  await page.evaluate(() => {
    window.__ticks.length = 0;
    window.__touched = new Set();
    new MutationObserver((list) => {
      for (const m of list)
        if (!(m.target instanceof Element && m.target.closest('.sc-lg')))
          window.__touched.add(m.attributeName ?? m.type);
    }).observe(document.querySelector('.sk-grid'), {
      subtree: true,
      attributes: true,
      childList: true,
      characterData: true,
    });
  });
  await page.waitForFunction(() => window.__ticks.length >= 4, null, {
    timeout: 21000,
  });
  const ticks = await page.evaluate(() => window.__ticks);
  const gaps = ticks.slice(1).map((t, i) => Math.round(t[1] - ticks[i][1]));
  assert.deepEqual(
    ticks.map((t) => t[0]),
    [0, 1, 2, 3].map((i) => (ticks[0][0] + i) % 6),
  );
  for (const gap of gaps) assert.ok(Math.abs(gap - 4500) < 300, `${gaps}`);
  const touched = await page.evaluate(() => [...window.__touched]);
  assert.ok(
    touched.every((t) => ['data-active', 'data-active-index'].includes(t)),
    `a tick changed ${touched}`,
  );
  log(`${tag}: 3 ticks, gaps ${gaps} ms, cards only changed: ${touched}`);

  // Hover holds it; it resumes about 6s after the pointer leaves.
  await card(0).hover();
  assert.equal(await autoplay(page), 'off', 'hover pauses');
  await page.waitForTimeout(6500);
  await expectActive(page, 0, 'hover keeps the card');
  await page.mouse.move(2, 500);
  const left = Date.now();
  await waitAutoplay(page, 'on', 8000);
  const resumed = Date.now() - left;
  assert.ok(Math.abs(resumed - 6000) < 500, `resumed after ${resumed}`);
  // A clicked tab keeps DOM focus; that alone must not hold autoplay.
  await tab(4).click();
  await page.mouse.move(2, 500);
  await waitAutoplay(page, 'on', 8000);
  log(`${tag}: hover pauses, resumes ${resumed} ms after leaving`);

  // Mouse.
  for (let i = 0; i < 6; i++) {
    await tab(i).hover();
    await expectActive(page, i, `hover tab ${i}`);
    await tab(i).click();
    await expectActive(page, i, `click tab ${i}`);
  }
  for (let i = 0; i < 6; i++) {
    await card(i).hover();
    await expectActive(page, i, `hover card ${i}`);
    await card(i).click();
    await expectActive(page, i, `click card ${i}`);
  }

  // Keyboard: tabs, then cards with Tab.
  await page.mouse.move(2, 500);
  await tab(0).focus();
  await page.keyboard.press('Home');
  await expectActive(page, 0, 'Home');
  for (let i = 1; i < 7; i++) {
    await page.keyboard.press('ArrowRight');
    await expectActive(page, i % 6, `ArrowRight ${i}`);
  }
  await page.keyboard.press('End');
  await expectActive(page, 5, 'End');
  // A -> B -> A inside the 0.25s exit must not leave the badges hidden.
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(80);
  await page.keyboard.press('ArrowRight');
  await expectActive(page, 5, 'quick return');
  await page.waitForTimeout(6500);
  assert.equal(await autoplay(page), 'off', 'keyboard focus holds');
  await card(0).focus();
  for (let i = 1; i < 6; i++) {
    await page.keyboard.press('Tab');
    await expectActive(page, i, `Tab to card ${i}`);
  }
  await page.evaluate(() => document.activeElement.blur());

  // Sticky: the panel stays put while the cards scroll past.
  await scrollToBlock(page);
  const tops = [];
  for (const dy of [0, 60, 60, 60]) {
    await page.evaluate((y) => scrollBy(0, y), dy);
    await page.waitForTimeout(500);
    tops.push(
      await page.evaluate(() =>
        Math.round(
          document.querySelector('.sk-orbit').getBoundingClientRect().top,
        ),
      ),
    );
  }
  assert.deepEqual(new Set(tops.slice(1)), new Set([160]), `sticky ${tops}`);

  // Off-screen: autoplay, orbit and scenes all stop.
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(800);
  assert.equal(await autoplay(page), 'off', 'off-screen pauses autoplay');
  const running = await page.evaluate(
    () =>
      document
        .querySelector('.sk-layout')
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === 'running').length,
  );
  assert.equal(running, 0, 'nothing runs off-screen');
  await expectHeadingClear(page, tag);
  await finish(page, errors, tag);
}

/* ---------- Phone, with touch ---------- */
{
  const tag = '390';
  const { page, errors } = await open(390, 844, {
    hasTouch: true,
    isMobile: true,
  });
  await scrollToBlock(page);
  await waitAutoplay(page, 'on', 5000);
  if (out) await page.screenshot({ path: `${out}/after-${tag}.png` });
  await page.evaluate(() => (window.__ticks.length = 0));
  await page.waitForFunction(() => window.__ticks.length >= 4, null, {
    timeout: 21000,
  });
  for (let i = 0; i < 6; i++) {
    await page.locator('.orbit-tab').nth(i).tap();
    await expectActive(page, i, `${tag} tap tab ${i}`);
  }
  for (let i = 0; i < 6; i++) {
    await page.locator('.sk-card').nth(i).tap();
    await expectActive(page, i, `${tag} tap card ${i}`);
  }
  await waitAutoplay(page, 'on', 8000);
  await expectHeadingClear(page, tag);
  await finish(page, errors, tag);
}

/* ---------- Narrowest phone: the tabs scroll, active one stays visible ---- */
{
  const { page, errors } = await open(340, 740, {
    hasTouch: true,
    isMobile: true,
  });
  await scrollToBlock(page);
  for (const i of [5, 0]) {
    await page.locator('.sk-card').nth(i).tap();
    await page.waitForTimeout(900);
    const ok = await page.evaluate((index) => {
      const list = document.querySelector('.orbit-tabs');
      const box = list.getBoundingClientRect();
      const t = list
        .querySelectorAll('.orbit-tab')
        [index].getBoundingClientRect();
      return (
        list.scrollWidth > list.clientWidth &&
        t.left >= box.left - 1 &&
        t.right <= box.right + 1
      );
    }, i);
    assert.ok(ok, `340: tab ${i} scrolled into view`);
  }
  await finish(page, errors, '340');
}

/* ---------- Tablet and short laptop layouts ---------- */
for (const [width, height] of [
  [900, 1100],
  [1366, 680],
]) {
  const { page, errors } = await open(width, height);
  await page.mouse.move(2, 300);
  await scrollToBlock(page);
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const p = document.querySelector('.sk-orbit').getBoundingClientRect();
    const c = [...document.querySelectorAll('.sk-card')].map((e) =>
      e.getBoundingClientRect(),
    );
    return {
      onTop: p.bottom <= c[0].top,
      cols: new Set(c.map((b) => Math.round(b.left))).size,
      panel: Math.round(p.height),
    };
  });
  assert.equal(r.cols, 2);
  assert.equal(r.onTop, width < 1100);
  if (width >= 1100)
    assert.ok(160 + r.panel <= height, `panel ${r.panel} fits ${height}`);
  if (out) await page.screenshot({ path: `${out}/after-${width}.png` });
  await finish(page, errors, String(width));
}

/* ---------- Reduced motion ---------- */
{
  const tag = '1440-reduced';
  const { page, errors } = await open(1440, 900, { reducedMotion: 'reduce' });
  await page.mouse.move(2, 500);
  await scrollToBlock(page);
  await page.waitForTimeout(6000);
  assert.equal(await active(page), 0, 'no autoplay');
  assert.notEqual(await autoplay(page), 'on');
  const running = await page.evaluate(
    () =>
      document
        .querySelector('.sk-layout')
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === 'running').length,
  );
  assert.equal(running, 0, 'no loops');
  if (out) await page.screenshot({ path: `${out}/after-${tag}.png` });
  for (let i = 0; i < 6; i++) {
    await page.locator('.orbit-tab').nth(i).click();
    await expectActive(page, i, `${tag} tab ${i}`);
  }
  await finish(page, errors, tag);
}

await browser.close();
