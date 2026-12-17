import { useEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * Lime ring that trails the pointer (0.43s) and a smaller dot that is nearly
 * instant (0.26s). Over links and buttons the ring shrinks to a dot; over
 * headings it grows into a large white disc (difference blend, see chrome.css).
 */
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
    const to = { duration: 0.26, ease: 'power2.out' };
    const dotX = gsap.quickTo(dot, 'x', to);
    const dotY = gsap.quickTo(dot, 'y', to);
    const trail = { duration: 0.43, ease: 'power2.out' };
    const ringX = gsap.quickTo(ring, 'x', trail);
    const ringY = gsap.quickTo(ring, 'y', trail);

    const label = ring.querySelector<HTMLElement>('.cursor-label');
    let state = '';
    let labelText = '';
    let shown = false;
    const move = (event: PointerEvent) => {
      if (!shown) {
        // Appear at the pointer rather than gliding in from the corner.
        shown = true;
        gsap.set([dot, ring], { x: event.clientX, y: event.clientY });
        root.classList.add('cursor-visible');
      }
      dotX(event.clientX);
      dotY(event.clientY);
      ringX(event.clientX);
      ringY(event.clientY);
      const target = event.target instanceof Element ? event.target : null;
      const labelled = target?.closest<HTMLElement>('[data-cursor-label]');
      const next = target?.closest('input, textarea, select')
        ? 'text'
        : labelled
          ? 'label'
          : target?.closest('a, button, label, [role="button"]')
            ? 'link'
            : target?.closest('h1, h2, h3, h4, h5, h6')
              ? 'heading'
              : '';
      const text = labelled?.dataset.cursorLabel ?? '';
      if (label && text !== labelText) {
        label.textContent = text;
        labelText = text;
      }
      if (next !== state) {
        ring.dataset.state = next;
        dot.dataset.state = next;
        state = next;
      }
    };
    const hide = () => {
      shown = false;
      root.classList.remove('cursor-visible');
    };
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
        <i />
        <b className="cursor-label" />
      </div>
      <div className="cursor-dot" ref={dotRef} aria-hidden="true">
        <i />
      </div>
    </>
  );
}
