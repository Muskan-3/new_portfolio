import { useEffect, useRef } from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useReducedMotion } from '../hooks/useReducedMotion';

export default function Cursor() {
  const desktop = useMediaQuery('(min-width: 992px) and (pointer: fine)');
  const reducedMotion = useReducedMotion();
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!desktop || !cursor) return;
    let magnetic: HTMLElement | null = null;

    const move = (event: PointerEvent) => {
      cursor.style.opacity = '1';
      cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      const target = event.target instanceof Element ? event.target : null;
      cursor.classList.toggle(
        'is-interactive',
        Boolean(target?.closest('a, button, input, textarea, select, label')),
      );
      const next = reducedMotion
        ? null
        : (target?.closest<HTMLElement>('[data-magnetic]') ?? null);
      if (magnetic && magnetic !== next)
        magnetic.style.removeProperty('translate');
      magnetic = next;
      if (magnetic) {
        const bounds = magnetic.getBoundingClientRect();
        const x = (event.clientX - bounds.left - bounds.width / 2) * 0.1;
        const y = (event.clientY - bounds.top - bounds.height / 2) * 0.1;
        magnetic.style.translate = `${x}px ${y}px`;
      }
    };
    const hide = () => {
      cursor.style.opacity = '0';
      magnetic?.style.removeProperty('translate');
    };
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', hide);
    return () => {
      hide();
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', hide);
    };
  }, [desktop, reducedMotion]);

  if (!desktop) return null;

  return (
    <div className="custom-cursor" ref={cursorRef} aria-hidden="true">
      <span />
    </div>
  );
}
