// Visual QA: screenshots plus a layout report.
// Usage: node scripts/shots.mjs [--widths=1440,390] [--themes=dark] [--url=http://localhost:5173]
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const arg = (name, fallback) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ??
  fallback;

const URL_ = arg('url', 'http://localhost:5173');
const OUT = 'screenshots';
const VIEWPORTS = {
  1440: 900,
  1280: 720,
  1024: 768,
  768: 1024,
  390: 844,
  360: 740,
};
const widths = arg('widths', '1440,1280,1024,768,390,360')
  .split(',')
  .map(Number);
const themes = arg('themes', 'dark,light').split(',');

// Headless Chromium renders WebGL in software and logs driver notices for it.
const DRIVER_NOISE = /GPU stall|swiftshader|Automatic fallback to software/i;

/** Runs in the page. Returns layout problems. */
function audit(isNarrow) {
  const vw = document.documentElement.clientWidth;
  const issues = [];
  const label = (el) => {
    const cls =
      typeof el.className === 'string' && el.className
        ? `.${el.className.trim().split(/\s+/).join('.')}`
        : '';
    const text = (el.textContent || '')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 36);
    return `${el.tagName.toLowerCase()}${cls}${text ? ` "${text}"` : ''}`;
  };
  const ignored = (el) =>
    el.closest(
      '[aria-hidden="true"], .sr-only, .skip-link, [data-allow-overflow], .preloader, option',
    );
  const visible = (el) => {
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const isFixed = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const p = getComputedStyle(n).position;
      if (p === 'fixed' || p === 'sticky') return true;
    }
    return false;
  };

  // 1. Horizontal overflow
  const scrollWidth = document.documentElement.scrollWidth;
  if (scrollWidth > vw)
    issues.push(`OVERFLOW document is ${scrollWidth}px wide in a ${vw}px view`);

  const all = [...document.body.querySelectorAll('*')].filter(
    (el) => !(el instanceof SVGElement && el.tagName !== 'svg'),
  );
  const content = [];
  for (const el of all) {
    if (ignored(el) || !visible(el)) continue;
    const r = el.getBoundingClientRect();
    const ownText = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim(),
    );
    const isControl = el.matches('a[href], button, input, select, textarea');
    const isMedia = el.matches('img, svg');

    // Measure the visible box: ancestors with overflow hidden/clip cut it.
    let vis = { left: r.left, right: r.right };
    for (
      let n = el.parentElement;
      n && n !== document.body;
      n = n.parentElement
    ) {
      if (/hidden|clip/.test(getComputedStyle(n).overflowX)) {
        const c = n.getBoundingClientRect();
        vis = {
          left: Math.max(vis.left, c.left),
          right: Math.min(vis.right, c.right),
        };
      }
    }
    if (
      (ownText || isControl || isMedia) &&
      (vis.right > vw + 1 || vis.left < -1)
    )
      issues.push(
        `OVERFLOW ${label(el)} spans ${Math.round(vis.left)}..${Math.round(vis.right)}`,
      );

    // 2. Text clipped by itself or by a parent
    if (ownText) {
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = [...range.getClientRects()];
      for (let n = el; n && n !== document.body; n = n.parentElement) {
        const style = getComputedStyle(n);
        const clipsX = /hidden|clip/.test(style.overflowX);
        const clipsY = /hidden|clip/.test(style.overflowY);
        const clamped =
          style.webkitLineClamp && style.webkitLineClamp !== 'none';
        if ((!clipsX && !clipsY) || clamped) continue;
        const box = n.getBoundingClientRect();
        const cut = rects.some(
          (t) =>
            (clipsX &&
              (t.right > box.right + 1.5 || t.left < box.left - 1.5)) ||
            (clipsY && (t.bottom > box.bottom + 3 || t.top < box.top - 3)),
        );
        if (cut) {
          issues.push(`CLIPPED ${label(el)} by ${label(n).slice(0, 60)}`);
          break;
        }
      }
      // Inputs and selects scroll their own value; everything else should fit.
      if (
        !el.matches('input, textarea, select') &&
        getComputedStyle(el).display !== 'inline' &&
        el.scrollWidth > el.clientWidth + 1 &&
        el.clientWidth > 0
      )
        issues.push(`CLIPPED ${label(el)} is wider than its box`);
    }

    if (
      (ownText || isControl || el.matches('img')) &&
      !isFixed(el) &&
      !el.closest('[data-overlay]')
    ) {
      content.push(el);
    }

    // 4. Touch targets on narrow screens (inline links in running text are exempt)
    if (isNarrow && isControl && !el.closest('p')) {
      if (r.width < 43.5 || r.height < 43.5)
        issues.push(
          `TARGET ${label(el)} is ${Math.round(r.width)}x${Math.round(r.height)}`,
        );
    }
  }

  // 3. Overlapping content (text, controls, images)
  // Keep only the painted part of a text box: font boxes carry empty space
  // above and below the glyphs, and clipped lines are not visible at all.
  const painted = (el, rects) => {
    const clips = [];
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const style = getComputedStyle(n);
      if (/hidden|clip/.test(`${style.overflowX} ${style.overflowY}`))
        clips.push(n.getBoundingClientRect());
    }
    return rects
      .map((r) => {
        const pad = r.height * 0.12;
        const box = {
          left: r.left,
          right: r.right,
          top: r.top + pad,
          bottom: r.bottom - pad,
        };
        for (const c of clips) {
          box.left = Math.max(box.left, c.left);
          box.right = Math.min(box.right, c.right);
          box.top = Math.max(box.top, c.top);
          box.bottom = Math.min(box.bottom, c.bottom);
        }
        return box;
      })
      .filter((r) => r.right > r.left && r.bottom > r.top);
  };
  const boxes = content.map((el) => {
    let rects = [el.getBoundingClientRect()];
    if (el.matches('a[href], button, input, select, textarea, img')) {
      rects = painted(el, rects).map((r) => {
        const pad = ((r.bottom - r.top) / 0.76) * 0.12;
        return { ...r, top: r.top - pad, bottom: r.bottom + pad };
      });
    } else {
      rects = [...el.childNodes]
        .filter((n) => n.nodeType === 3 && n.textContent.trim())
        .flatMap((n) => {
          const range = document.createRange();
          range.selectNodeContents(n);
          return [...range.getClientRects()];
        });
      rects = painted(el, rects);
    }
    return { el, rects };
  });
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const hit = a.rects.some((p) =>
        b.rects.some(
          (q) =>
            Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 &&
            Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 3,
        ),
      );
      if (hit) issues.push(`OVERLAP ${label(a.el)} <> ${label(b.el)}`);
    }
  }

  // 5. Floating widgets covering content on the first screen
  for (const widget of document.querySelectorAll('.settings-tab')) {
    if (isNarrow) break;
    const w = widget.getBoundingClientRect();
    for (const el of document.querySelectorAll('.stat, .hero a, .hero p')) {
      const r = el.getBoundingClientRect();
      if (
        Math.min(w.right, r.right) - Math.max(w.left, r.left) > 0 &&
        Math.min(w.bottom, r.bottom) - Math.max(w.top, r.top) > 0
      )
        issues.push(`OVERLAP settings tab <> ${label(el)}`);
    }
  }

  // 6. AA contrast for visible text over solid backgrounds
  const rgba = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = 1] = m[1]
      .split(/[ ,/]+/)
      .filter(Boolean)
      .map(Number);
    return [r, g, b, a];
  };
  const lum = ([r, g, b]) => {
    const f = (v) =>
      (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  for (const el of content) {
    if (el.matches('img, input, select, textarea')) continue;
    if (
      ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    )
      continue;
    if (el.closest('[data-no-contrast]')) continue;
    const style = getComputedStyle(el);
    if (
      style.webkitTextStrokeWidth &&
      parseFloat(style.webkitTextStrokeWidth) > 0
    )
      continue;
    const fg = rgba(style.color);
    if (!fg || fg[3] < 0.1) continue;
    let bg = null;
    let faded = false;
    for (let n = el; n; n = n.parentElement) {
      const s2 = getComputedStyle(n);
      if (parseFloat(s2.opacity) < 0.99) faded = true;
      if (s2.backgroundImage !== 'none' && !/url\(/.test(s2.backgroundImage)) {
        const c = rgba(s2.backgroundColor);
        if (!c || c[3] < 0.5) {
          bg = 'skip';
          break;
        }
      }
      const c = rgba(s2.backgroundColor);
      if (c && c[3] > 0.5) {
        bg = c;
        break;
      }
    }
    if (faded || bg === 'skip') continue;
    bg = bg || rgba(getComputedStyle(document.documentElement).backgroundColor);
    const mixed = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
    const [l1, l2] = [lum(mixed), lum(bg)].sort((a, b) => b - a);
    const ratio = (l1 + 0.05) / (l2 + 0.05);
    const size = parseFloat(style.fontSize);
    const large =
      size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700);
    if (ratio < (large ? 3 : 4.5))
      issues.push(`CONTRAST ${ratio.toFixed(2)} ${label(el)}`);
  }

  // 7. Layout-triggering properties in CSS transitions/animations or JS tweens
  const LAYOUT =
    /^(width|height|top|left|right|bottom|margin.*|padding.*|max-width|max-height|min-width|min-height)$/;
  for (const anim of document.getAnimations()) {
    const props =
      anim.effect?.getKeyframes?.().flatMap((k) => Object.keys(k)) ?? [];
    const prop = anim.transitionProperty || props.find((p) => LAYOUT.test(p));
    if (prop && LAYOUT.test(prop))
      issues.push(`LAYOUT-ANIM ${prop} on ${label(anim.effect.target)}`);
  }
  for (const [el, prop] of window.__layoutMutations ?? [])
    issues.push(`LAYOUT-ANIM inline ${prop} on ${label(el)}`);

  return [...new Set(issues)];
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    // Avoids tiling artefacts on pages taller than 8192px.
    '--disable-gpu-compositing',
  ],
});
const report = [];

for (const theme of themes) {
  for (const width of widths) {
    const height = VIEWPORTS[width] ?? 800;
    const mobile = width < 992;
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: width < 768,
      deviceScaleFactor: 1,
    });
    await context.addInitScript((value) => {
      window.localStorage.setItem('muskan-portfolio-theme', value);
      Object.defineProperty(navigator, 'hardwareConcurrency', { value: 8 });
    }, theme);
    await context.addInitScript(() => {
      // Records inline style writes to layout properties (JS-driven tweens).
      const seen = new Map();
      window.__layoutMutations = [];
      const watch =
        /(?:^|;)\s*(width|height|top|left|margin[a-z-]*|padding[a-z-]*)\s*:/g;
      new MutationObserver((list) => {
        for (const m of list) {
          const el = m.target;
          const now = el.getAttribute('style') || '';
          if (now === (m.oldValue || '')) continue;
          for (const [, prop] of now.matchAll(watch)) {
            const was = (m.oldValue || '').match(
              new RegExp(`(?:^|;)\s*${prop}\s*:\s*([^;]+)`),
            );
            const is = now.match(new RegExp(`(?:^|;)\s*${prop}\s*:\s*([^;]+)`));
            if (was && is && was[1] !== is[1]) {
              const key = `${prop}`;
              const n = (seen.get(el)?.[key] ?? 0) + 1;
              seen.set(el, { ...(seen.get(el) || {}), [key]: n });
              if (n === 3) window.__layoutMutations.push([el, prop]);
            }
          }
        }
      }).observe(document, {
        attributes: true,
        attributeFilter: ['style'],
        attributeOldValue: true,
        subtree: true,
      });
    });
    const page = await context.newPage();
    const logs = new Set();
    page.on('console', (m) => {
      if (
        ['error', 'warning'].includes(m.type()) &&
        !DRIVER_NOISE.test(m.text())
      )
        logs.add(`CONSOLE ${m.type()}: ${m.text().slice(0, 180)}`);
    });
    page.on('pageerror', (e) => logs.add(`CONSOLE pageerror: ${e.message}`));

    await page.goto(URL_, { waitUntil: 'load' });
    await page
      .locator('.preloader')
      .waitFor({ state: 'detached', timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1600);
    const tag = `${theme}-${width}`;
    await page.screenshot({ path: `${OUT}/${tag}-00-fold.png` });

    // Scroll the whole page so reveals, counters and lazy images fire.
    const total = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    for (let y = 0; y <= total; y += Math.round(height * 0.6)) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(140);
    }
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `${OUT}/${tag}-01-bottom.png` });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(900);

    const issues = await page.evaluate(audit, mobile);
    await page.screenshot({ path: `${OUT}/${tag}-full.png`, fullPage: true });

    // Per-section shots, without floating UI covering them.
    const style = await page.addStyleTag({
      content:
        '.site-header,.settings-widget,.back-to-top,.custom-cursor,.skip-link{visibility:hidden!important}',
    });
    const sections = page.locator('main > section, footer');
    for (let i = 0; i < (await sections.count()); i += 1) {
      const section = sections.nth(i);
      const name = await section.evaluate(
        (el) => el.id || el.classList[0] || el.tagName.toLowerCase(),
      );
      await section.scrollIntoViewIfNeeded();
      await page.waitForTimeout(350);
      await section.screenshot({
        path: `${OUT}/${tag}-s${String(i).padStart(2, '0')}-${name}.png`,
      });
    }
    await style.evaluate((el) => el.remove());

    const found = [...issues, ...logs];
    report.push(`\n[${tag}] ${found.length} issue(s)`, ...found);
    console.log(`[${tag}] ${found.length} issue(s)`);
    found.slice(0, 30).forEach((line) => console.log(`  ${line}`));
    if (found.length > 30) console.log(`  ... ${found.length - 30} more`);
    await context.close();
  }
}

await browser.close();
await writeFile(`${OUT}/report.txt`, `${report.join('\n')}\n`);
