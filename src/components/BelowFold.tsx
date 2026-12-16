import { useEffect, useLayoutEffect } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  initPointerEffects,
  initScrollMotion,
  skipOffscreenSections,
} from '../lib/motion';
import About from './sections/About';
import Contact from './sections/Contact';
import CtaBand from './sections/CtaBand';
import Experience from './sections/Experience';
import Projects from './sections/Projects';
import Skills from './sections/Skills';

/**
 * The sections under the hero, as one lazy chunk. It loads while the preloader
 * is up, so the page has its full height before it can be scrolled.
 */
export default function BelowFold({ onMount }: { onMount: () => void }) {
  const reducedMotion = useReducedMotion();

  useLayoutEffect(onMount, [onMount]);

  // Scroll reveals, magnetic buttons and tilt (all off for reduced motion).
  // The hero intro is part of the preloader's exit timeline.
  useEffect(() => {
    const root = document.getElementById('main-content');
    if (!root || reducedMotion) return;
    const stopScroll = initScrollMotion(root);
    const stopPointer = initPointerEffects();
    const stopSkipping = skipOffscreenSections(root);
    return () => {
      stopSkipping();
      stopScroll();
      stopPointer();
    };
  }, [reducedMotion]);

  return (
    <>
      <About />
      <Skills />
      <Experience />
      <Projects />
      <Contact />
      <CtaBand />
    </>
  );
}
