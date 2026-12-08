/**
 * Plain state shared between the DOM motion code and the lazy 3D scene, so
 * the scene can follow GSAP without the main bundle importing three.js.
 */

/** 1 = camera pushed in (before reveal), 0 = at rest. */
export const heroCamera = { zoom: 1 };

/** Section tones, in page order, that the scene's lights blend between. */
export const sceneTones = [
  'hero',
  'about',
  'skills',
  'experience',
  'projects',
  'contact',
] as const;
export type SceneTone = (typeof sceneTones)[number];

/** Fractional index into sceneTones, scrubbed by scroll; the scene eases to it. */
export const sceneTint = { index: 0 };
