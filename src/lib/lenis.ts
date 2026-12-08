import Lenis from 'lenis';
import { gsap, ScrollTrigger } from './gsap';

let instance: Lenis | null = null;

export function createSmoothScroll(reducedMotion: boolean) {
  if (reducedMotion) return () => undefined;

  // Lenis scrolls anchors itself, so repeat the CSS scroll-margin as an offset.
  const anchors = {
    get offset() {
      // Every section shares one scroll-margin; #home simply clamps to zero.
      const section = document.querySelector('.section');
      return section
        ? -parseFloat(getComputedStyle(section).scrollMarginTop) || 0
        : 0;
    },
  };
  const lenis = new Lenis({ autoRaf: false, smoothWheel: true, anchors });
  instance = lenis;
  const updateScroll = () => ScrollTrigger.update();
  const tick = (time: number) => lenis.raf(time * 1000);
  lenis.on('scroll', updateScroll);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  return () => {
    lenis.off('scroll', updateScroll);
    gsap.ticker.remove(tick);
    lenis.destroy();
    instance = null;
  };
}

export function scrollToTop() {
  if (instance) instance.scrollTo(0);
  else window.scrollTo(0, 0);
}

/** Freezes page scrolling while a dialog is open. Returns the undo function. */
export function lockScroll() {
  const previous = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  instance?.stop();
  return () => {
    document.body.style.overflow = previous;
    instance?.start();
  };
}
