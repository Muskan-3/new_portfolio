import { useEffect } from 'react';
import { createSmoothScroll } from '../lib/lenis';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** Smooth scrolling only on wide, mouse-driven screens. */
export default function ScrollProvider() {
  const reducedMotion = useReducedMotion();
  const wide = useMediaQuery(
    '(min-width: 1025px) and (hover: hover) and (pointer: fine)',
  );
  const enabled = wide && !reducedMotion;

  useEffect(() => createSmoothScroll(enabled), [enabled]);

  return null;
}
