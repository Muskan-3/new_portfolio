import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';

let instance: Lenis | null = null;

/** sine.inOut, shared by anchor and back-to-top scrolls. */
const sineInOut = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
let locks = 0;

export function createSmoothScroll(enabled: boolean) {
  if (!enabled) return () => undefined;

  // Anchor clicks take 1s and stop 120px short, clear of the fixed header.
  const anchors = { duration: 1, easing: sineInOut, offset: -120 };
  const lenis = new Lenis({
    autoRaf: false,
    lerp: 0.085,
    wheelMultiplier: 1,
    smoothWheel: true,
    syncTouch: false, // touch keeps native scrolling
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
  if (instance) instance.scrollTo(0, { duration: 1.5, easing: sineInOut });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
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
