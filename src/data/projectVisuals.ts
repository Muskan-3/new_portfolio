/**
 * Visual extras for the Projects showcase. Kept apart from portfolio.ts so the
 * content file stays untouched. Keyed by project title.
 *
 * This file has no imports on purpose: scripts/capture-projects.mjs loads it
 * to name the screenshot files.
 */

export function slugify(title: string) {
  return title
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export type ProjectVisual = {
  /** Glow behind the browser frame and the selector highlight. */
  accent: string;
};

export const projectVisuals: Record<string, ProjectVisual> = {
  'KVS Kabaddi Academy': { accent: '#f2a03d' },
  Zorko: { accent: '#e8484e' },
  'Savitri Dental Hospital & Maxillofacial Centre': { accent: '#3ddbb0' },
  OptimizeWithArpit: { accent: '#6c8cff' },
  'Mint-Media': { accent: '#3ddbb0' },
  'Workshop for Excel course': { accent: '#4cc16f' },
  Folklane: { accent: '#c58bff' },
  'NIKS Lubrication Pump Systems': { accent: '#f2c14e' },
};

export const defaultAccent = '#e8484e';
