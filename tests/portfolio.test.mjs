import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import ts from 'typescript';

const sourcePath = new URL('../src/data/portfolio.ts', import.meta.url);
const source = readFileSync(sourcePath, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const { portfolio } = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);

test('portfolio content includes all requested work and skill groups', () => {
  assert.equal(portfolio.projects.length, 8);
  assert.equal(portfolio.skills.length, 6);
  assert.equal(portfolio.experience.length, 3);
  assert.equal(portfolio.education.includes('Alliance University'), true);
  assert.deepEqual(
    portfolio.stats.map(({ value }) => value),
    [2, 20, 3],
  );
});

test('published project links and optimized images are available', () => {
  for (const project of portfolio.projects) {
    assert.match(project.liveUrl, /^https:\/\//);
    assert.match(project.githubUrl, /^https:\/\//);

    const imagePath = fileURLToPath(
      new URL(`../public/${project.image}`, import.meta.url),
    );
    assert.equal(existsSync(imagePath), true, `${project.title} image exists`);
    assert.ok(
      statSync(imagePath).size <= 150 * 1024,
      `${project.title} image is optimized`,
    );
  }
});

test('contact details, social links, and local resume are configured', () => {
  assert.equal(portfolio.contact.email, 'shrivastavamuskan05@gmail.com');
  assert.equal(portfolio.contact.phone, '+91 90655 62136');
  assert.equal(portfolio.contact.socials.length, 2);
  assert.equal(portfolio.contact.resumeFile, 'resume.pdf');

  const resumePath = fileURLToPath(
    new URL(`../public/${portfolio.contact.resumeFile}`, import.meta.url),
  );
  const portraitPath = fileURLToPath(
    new URL(`../public/${portfolio.portrait}`, import.meta.url),
  );
  assert.equal(existsSync(resumePath), true);
  assert.match(readFileSync(resumePath, 'utf8'), /^%PDF-/);
  assert.equal(existsSync(portraitPath), true);
});

test('hero cutouts ship as webp and png, within their size budgets', () => {
  const budgets = { portrait: 250, torus: 80, blob: 80 }; // KB, webp
  for (const [name, kb] of Object.entries(budgets)) {
    const file = (ext) =>
      fileURLToPath(
        new URL(`../public/images/${name}-cutout.${ext}`, import.meta.url),
      );
    assert.equal(existsSync(file('png')), true, `${name} png exists`);
    const webp = readFileSync(file('webp'));
    assert.equal(webp.subarray(0, 4).toString(), 'RIFF');
    assert.equal(webp.subarray(8, 12).toString(), 'WEBP');
    assert.ok(webp.length <= kb * 1024, `${name} webp is under ${kb}KB`);
  }
});
