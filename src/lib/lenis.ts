import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';

let instance: Lenis | null = null;

/** easeOutExpo-like curve shared by anchor and back-to-top scrolls. */
const easeOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
let locks = 0;

export function createSmoothScroll(reducedMotion: boolean) {
  if (reducedMotion) return () => undefined;

  // Lenis scrolls anchors itself, so repeat the CSS scroll-margin as an offset.
  const anchors = {
    duration: 1.2,
    easing: easeOut,
    get offset() {
      const section = document.querySelector('.section');
      return section
        ? -parseFloat(getComputedStyle(section).scrollMarginTop) || 0
        : 0;
    },
  };
  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.08,
    wheelMultiplier: 1,
    smoothWheel: true,
    anchors,
  });
  instance = lenis;
  if (locks > 0) lenis.stop();

  const update = () => ScrollTrigger.update();
  const tick = (time: number) => lenis.raf(time * 1000);
  lenis.on('scroll', update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  return () => {
    lenis.off('scroll', update);
    gsap.ticker.remove(tick);
    lenis.destroy();
    instance = null;
  };
}

export function scrollToTop() {
  if (instance) instance.scrollTo(0, { duration: 1.2, easing: easeOut });
  else window.scrollTo({ top: 0, behavior: 'auto' });
}

/** Freezes page scrolling (dialogs, preloader). Returns the undo function. */
export function lockScroll() {
  locks += 1;
  const root = document.documentElement;
  root.classList.add('scroll-locked');
  instance?.stop();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks > 0) return;
    root.classList.remove('scroll-locked');
    instance?.start();
  };
}
