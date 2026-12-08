import { useEffect, useRef, useState } from 'react';
import { FiArrowUp } from 'react-icons/fi';
import { scrollToTop } from '../lib/lenis';

const R = 22;
const C = 2 * Math.PI * R;

/** Amber button with a scroll-progress ring; appears after scrolling. */
export default function BackToTop() {
  const [shown, setShown] = useState(false);
  const ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      setShown(window.scrollY > 600);
      ringRef.current?.setAttribute(
        'stroke-dashoffset',
        String(C * (1 - progress)),
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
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
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle
          ref={ringRef}
          cx="24"
          cy="24"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C}
        />
      </svg>
      <FiArrowUp aria-hidden="true" />
    </button>
  );
}
