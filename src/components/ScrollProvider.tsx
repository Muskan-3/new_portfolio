import { useEffect } from 'react';
import { createSmoothScroll } from '../lib/lenis';
import { useReducedMotion } from '../hooks/useReducedMotion';

export default function ScrollProvider() {
  const reducedMotion = useReducedMotion();

  useEffect(() => createSmoothScroll(reducedMotion), [reducedMotion]);

  return null;
}
