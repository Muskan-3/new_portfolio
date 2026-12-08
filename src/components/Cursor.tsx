import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** Dot that follows the pointer exactly and a ring that lags behind it. */
export default function Cursor() {
  const fine = useMediaQuery('(hover: hover) and (pointer: fine)');
  const reducedMotion = useReducedMotion();
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const enabled = fine && !reducedMotion;

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!enabled || !dot || !ring) return;
    const root = document.documentElement;
    root.classList.add('has-cursor');

    gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
    const dotX = gsap.quickTo(dot, 'x', { duration: 0.08, ease: 'none' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.08, ease: 'none' });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.35 });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.35 });

    let state = '';
    const move = (event: PointerEvent) => {
      root.classList.add('cursor-visible');
      dotX(event.clientX);
      dotY(event.clientY);
      ringX(event.clientX);
      ringY(event.clientY);
      const target = event.target instanceof Element ? event.target : null;
      const next = target?.closest('[data-cursor="view"]')
        ? 'view'
        : target?.closest('input, textarea, select')
          ? 'text'
          : target?.closest('a, button, label, [role="button"]')
            ? 'link'
            : '';
      if (next !== state) {
        ring.dataset.state = next;
        dot.dataset.state = next;
        state = next;
      }
    };
    const hide = () => root.classList.remove('cursor-visible');
    window.addEventListener('pointermove', move, { passive: true });
    root.addEventListener('pointerleave', hide);
    return () => {
      window.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', hide);
      root.classList.remove('has-cursor', 'cursor-visible');
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <div className="cursor-ring" ref={ringRef} aria-hidden="true">
        <span>View</span>
      </div>
      <div className="cursor-dot" ref={dotRef} aria-hidden="true" />
    </>
  );
}
