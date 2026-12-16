import { useEffect, useRef, useState } from 'react';
import { FiArrowUp } from 'react-icons/fi';
import { ScrollTrigger } from '../lib/gsap';
import { scrollToTop } from '../lib/lenis';

const R = 22;
const C = 2 * Math.PI * R;

/** Yellow button with a scroll-progress ring; appears after 200px. */
export default function BackToTop() {
  const [shown, setShown] = useState(false);
  const ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    // Page height is read on refresh only, never while scrolling.
    let max = 0;
    let drawn = -1;
    const measure = () => {
      max = ScrollTrigger.maxScroll(window);
      update();
    };
    const update = () => {
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      setShown(window.scrollY > 200);
      // Whole pixels only: the ring repaints every ~60px, not every frame.
      const offset = Math.round(C * (1 - progress));
      if (offset === drawn) return;
      drawn = offset;
      ringRef.current?.setAttribute('stroke-dashoffset', String(offset));
    };
    measure();
    window.addEventListener('scroll', update, { passive: true });
    ScrollTrigger.addEventListener('refresh', measure);
    return () => {
      window.removeEventListener('scroll', update);
      ScrollTrigger.removeEventListener('refresh', measure);
    };
  }, []);

  return (
    <button
      type="button"
      className={`back-to-top${shown ? ' is-shown' : ''}`}
      onClick={scrollToTop}
      aria-label="Back to top"
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
    >
      <svg className="btt-ring" viewBox="0 0 48 48" aria-hidden="true">
        <circle className="btt-track" cx="24" cy="24" r={R} />
        <circle
          className="btt-progress"
          ref={ringRef}
          cx="24"
          cy="24"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C}
        />
      </svg>
      {/* Two arrows: the first slides out the top, the second in from below. */}
      <span className="btt-arrows" aria-hidden="true">
        <FiArrowUp />
        <FiArrowUp />
      </span>
    </button>
  );
}
