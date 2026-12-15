import { useEffect, useRef, useState } from 'react';
import { FiArrowUp } from 'react-icons/fi';
import { scrollToTop } from '../lib/lenis';

const R = 22;
const C = 2 * Math.PI * R;

/** Yellow button with a scroll-progress ring; appears after 200px. */
export default function BackToTop() {
  const [shown, setShown] = useState(false);
  const ringRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
      setShown(window.scrollY > 200);
      ringRef.current?.setAttribute(
        'stroke-dashoffset',
        String(C * (1 - progress)),
      );
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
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
