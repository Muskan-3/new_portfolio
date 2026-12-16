// Regenerates the AVIF variants in public/images/opt from the source images.
// Needs sharp (not a dependency): npm i --no-save sharp && node scripts/images.mjs
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'public/images/opt';
mkdirSync(OUT, { recursive: true });
const jobs = [
  [
    'public/images/portrait-cutout.png',
    'portrait-cutout',
    [480, 720, 1008],
    62,
  ],
  ['public/images/torus-cutout.png', 'torus-cutout', [130, 260], 60],
  ['public/images/blob-cutout.png', 'blob-cutout', [130, 260], 60],
  ['public/profile.jpg', 'profile', [480, 800, 1200], 55],
  ...readdirSync('public/images')
    .filter((f) => /^project-\d+\.webp$/.test(f))
    .map((f) => [`public/images/${f}`, f.slice(0, -5), [640, 1200], 58]),
];
for (const [src, name, widths, quality] of jobs)
  for (const w of widths) {
    const file = `${OUT}/${name}-${w}.avif`;
    await sharp(src).resize(w).avif({ quality, effort: 6 }).toFile(file);
    console.log(file, (statSync(file).size / 1024).toFixed(1), 'KB');
  }
