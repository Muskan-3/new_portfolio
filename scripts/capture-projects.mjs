// Captures a tall full-page screenshot of every live project site for the
// Projects showcase, and writes src/data/projectShots.json.
//
// Needs sharp (not a dependency): npm i --no-save sharp
// Usage: node scripts/capture-projects.mjs [--only=slug,slug] [--keep-existing]
//
// Per project: 1440x900, wait for networkidle + 2s, scroll through once to wake
// lazy content, full-page capture capped at ~5000px. Output (1280w and 640w
// webp) goes to public/projects/<slug>.webp and <slug>-640.webp. If a site
// blocks or fails, the existing thumbnail is used; if there is none, a
// gradient placeholder with the title. A frame is never left empty.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import ts from 'typescript';

const arg = (name) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const only = arg('only')?.split(',');

const load = async (file) => {
  const code = ts.transpileModule(await readFile(file, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
};
const { portfolio } = await load('src/data/portfolio.ts');
const { slugify, projectVisuals, defaultAccent } = await load(
  'src/data/projectVisuals.ts',
);

const OUT = 'public/projects';
const MANIFEST = 'src/data/projectShots.json';
const MAX_HEIGHT = 5000;
await mkdir(OUT, { recursive: true });

const manifest = existsSync(MANIFEST)
  ? JSON.parse(await readFile(MANIFEST, 'utf8'))
  : {};

/** Scrolls the page top to bottom once so lazy images and reveals fire. */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = 500;
    for (let y = 0; y < Math.min(document.body.scrollHeight, 9000); y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 180));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
}

async function capture(browser, url) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  try {
    const response = await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: 45000,
    });
    if (!response || response.status() >= 400)
      throw new Error(`HTTP ${response?.status() ?? 'none'}`);
    await page
      .waitForLoadState('networkidle', { timeout: 20000 })
      .catch(() => console.log('   (networkidle timed out, continuing)'));
    await page.waitForTimeout(2000);
    await scrollThrough(page);
    const height = await page.evaluate(() =>
      Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
    );
    if (height < 700) throw new Error(`page only ${height}px tall (blocked?)`);
    // Lapsed domains serve a registrar page that is not the project.
    const text = await page.evaluate(() => document.body.innerText.slice(0, 3000));
    if (/registered at|manage domain|domain (is|may be) for sale|parked|buy this domain|this domain is available/i.test(text))
      throw new Error('parked / lapsed domain page');
    return await page.screenshot({
      type: 'png',
      fullPage: true,
      clip: { x: 0, y: 0, width: 1440, height: Math.min(height, MAX_HEIGHT) },
    });
  } finally {
    await context.close();
  }
}

const escapeXml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function placeholder(title, accent) {
  const lines = title.match(/.{1,22}(\s|$)/g)?.map((l) => l.trim()) ?? [title];
  const text = lines
    .slice(0, 4)
    .map(
      (l, i) =>
        `<text x="640" y="${340 + i * 84}" text-anchor="middle" font-family="Arial, sans-serif" font-size="72" font-weight="700" fill="#f3f2ee">${escapeXml(l)}</text>`,
    )
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="960"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14141a"/><stop offset="1" stop-color="${accent}" stop-opacity=".55"/></linearGradient></defs><rect width="1280" height="960" fill="url(#g)"/>${text}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function write(slug, input) {
  const big = await sharp(input)
    .resize({ width: 1280 })
    .webp({ quality: 82 })
    .toFile(`${OUT}/${slug}.webp`);
  await sharp(input)
    .resize({ width: 640 })
    .webp({ quality: 82 })
    .toFile(`${OUT}/${slug}-640.webp`);
  return big;
}

const results = [];
const browser = await chromium.launch();
for (const project of portfolio.projects) {
  const slug = slugify(project.title);
  if (only && !only.includes(slug)) continue;
  console.log(`\n${slug}  ${project.liveUrl}`);
  let kind = 'captured';
  let reason = '';
  let input;
  if (project.liveUrl) {
    try {
      input = await capture(browser, project.liveUrl);
    } catch (error) {
      reason = String(error.message ?? error).split('\n')[0];
      console.log(`   capture failed: ${reason}`);
    }
  } else reason = 'no live URL';

  if (!input) {
    const thumb = `public/${project.image ?? ''}`;
    if (project.image && existsSync(thumb)) {
      input = await readFile(thumb);
      kind = 'thumbnail';
    } else {
      input = await placeholder(
        project.title,
        projectVisuals[project.title]?.accent ?? defaultAccent,
      );
      kind = 'placeholder';
    }
  }
  const info = await write(slug, input);
  manifest[slug] = {
    src: `projects/${slug}.webp`,
    src640: `projects/${slug}-640.webp`,
    width: info.width,
    height: info.height,
    kind,
  };
  results.push({ slug, kind, reason, size: `${info.width}x${info.height}` });
  console.log(`   ${kind}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
}
await browser.close();

await writeFile(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
console.log('\n--- Report ---');
for (const r of results)
  console.log(
    `${r.kind.padEnd(11)} ${r.slug}  ${r.size}${r.reason ? `  (${r.reason})` : ''}`,
  );
console.log(
  `\nCaptured: ${results.filter((r) => r.kind === 'captured').length}/${results.length}`,
);
