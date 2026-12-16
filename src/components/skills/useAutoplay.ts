import { useEffect, useMemo, useRef, type RefObject } from 'react';

const RESUME_MS = 6000;

/**
 * Decides when the Skills block may advance on its own. The state lives in a
 * `data-autoplay` attribute on the block, not in React, so pausing and
 * resuming render nothing. CSS runs the progress line while it is "on", and
 * the end of that line is the tick.
 *
 * Plays only after `start()`, while the block is on screen and the tab is
 * visible. Hover, keyboard focus or a selection hold it; it resumes 6s after
 * the pointer (and any keyboard focus) has left.
 */
export function useAutoplay(ref: RefObject<HTMLElement>, enabled: boolean) {
  const state = useRef({
    started: false,
    inView: false,
    held: false,
    inside: false,
    timer: 0,
  });

  const controls = useMemo(() => {
    const s = state.current;
    const sync = () => {
      const el = ref.current;
      if (!el) return;
      const on = s.started && s.inView && !s.held && !document.hidden;
      el.dataset.autoplay = on ? 'on' : 'off';
    };
    const hold = () => {
      window.clearTimeout(s.timer);
      s.held = true;
      sync();
    };
    const release = () => {
      window.clearTimeout(s.timer);
      s.timer = window.setTimeout(() => {
        // :focus-visible, so a tab that was clicked with a mouse and kept
        // focus does not hold autoplay forever.
        if (s.inside || ref.current?.querySelector(':focus-visible')) return;
        s.held = false;
        sync();
      }, RESUME_MS);
    };
    return {
      sync,
      hold,
      release,
      start: () => {
        s.started = true;
        sync();
      },
      /** A manual selection. Taps have no pointer left inside to wait for. */
      interact: () => {
        hold();
        if (!s.inside) release();
      },
      playing: () => ref.current?.dataset.autoplay === 'on',
    };
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const s = state.current;
    const { sync, hold, release } = controls;

    const enter = () => {
      s.inside = true;
      hold();
    };
    const leave = () => {
      s.inside = false;
      release();
    };
    const focusIn = (event: FocusEvent) => {
      if ((event.target as HTMLElement).matches(':focus-visible')) hold();
    };
    const focusOut = () => {
      if (s.held && !s.inside) release();
    };
    const observer = new IntersectionObserver(([entry]) => {
      s.inView = entry.isIntersecting;
      sync();
    });

    observer.observe(el);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('focusin', focusIn);
    el.addEventListener('focusout', focusOut);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearTimeout(s.timer);
      observer.disconnect();
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('focusin', focusIn);
      el.removeEventListener('focusout', focusOut);
      document.removeEventListener('visibilitychange', sync);
      s.inView = false;
      s.held = false;
      s.inside = false;
      el.dataset.autoplay = 'off';
    };
  }, [ref, enabled, controls]);

  return controls;
}
