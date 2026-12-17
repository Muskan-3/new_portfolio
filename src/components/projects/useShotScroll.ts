/**
 * Scrolls a tall screenshot inside its browser frame using a CSS transform
 * transition (transform only, will-change only while it moves). The element
 * being moved is whatever `getScroller()` returns now, so the controller
 * survives project switches.
 *
 * - hover: play to the bottom (about 1s per 400px, 4-9s), rewind in 1.2s
 * - wheel: scrolls the shot until its end, then the page takes over
 * - auto: (phones) down, hold, up, repeat; pausable
 */
const EASE = 'cubic-bezier(.65,0,.35,1)';
const WHEEL_EASE = 'cubic-bezier(.22,1,.36,1)';

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

export type ShotScroll = {
  hoverIn(): void;
  hoverOut(): void;
  wheel(event: WheelEvent): void;
  startAuto(): void;
  stopAuto(): void;
  toggleAuto(): boolean;
  /** A new project is on screen: forget the old one's progress. */
  reset(): void;
  destroy(): void;
};

export function createShotScroll(
  viewport: HTMLElement,
  getScroller: () => HTMLElement | null,
  options: { hover: boolean },
): ShotScroll {
  let timer = 0;
  let hovering = false;
  let autoOn = false;
  let userPaused = false;
  let phase: 'down' | 'up' = 'down';

  const max = () => {
    const el = getScroller();
    return el ? Math.max(0, el.offsetHeight - viewport.clientHeight) : 0;
  };
  /** Current offset, read from the running transition. */
  const pos = (el: HTMLElement) =>
    -new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;

  const go = (to: number, seconds: number, ease = EASE) => {
    const el = getScroller();
    if (!el) return;
    el.style.willChange = 'transform';
    el.style.transition = seconds > 0 ? `transform ${seconds}s ${ease}` : 'none';
    el.style.transform = `translate3d(0, ${-to}px, 0)`;
  };
  const settle = () => {
    const el = getScroller();
    if (el) el.style.willChange = '';
  };
  const freeze = () => {
    const el = getScroller();
    if (!el) return;
    go(pos(el), 0);
    settle();
  };

  const playDown = () => {
    const el = getScroller();
    const total = max();
    if (!el || total <= 0) return;
    const full = clamp(total / 400, 4, 9);
    go(total, (full * (total - pos(el))) / total);
  };
  const rewind = () => {
    const el = getScroller();
    if (!el) return;
    if (pos(el) < 1) return settle();
    go(0, 1.2);
  };

  const runAuto = () => {
    window.clearTimeout(timer);
    const el = getScroller();
    const total = max();
    if (!autoOn || userPaused || !el || total <= 0) return;
    const p = pos(el);
    if (phase === 'down' && p >= total - 1) {
      phase = 'up';
      timer = window.setTimeout(runAuto, 900);
    } else if (phase === 'up' && p < 1) {
      phase = 'down';
      timer = window.setTimeout(runAuto, 500);
    } else if (phase === 'down') playDown();
    else rewind();
  };

  const onEnd = (event: TransitionEvent) => {
    if (event.target !== getScroller() || event.propertyName !== 'transform')
      return;
    settle();
    if (autoOn && !userPaused) {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => {
          phase = phase === 'down' ? 'up' : 'down';
          runAuto();
        },
        phase === 'down' ? 900 : 500,
      );
    }
  };
  viewport.addEventListener('transitionend', onEnd);

  return {
    hoverIn() {
      hovering = true;
      if (!options.hover) return;
      window.clearTimeout(timer);
      playDown();
    },
    hoverOut() {
      hovering = false;
      if (!options.hover) return;
      window.clearTimeout(timer);
      rewind();
    },
    wheel(event) {
      const el = getScroller();
      const total = max();
      if (!options.hover || !el || total <= 0 || event.ctrlKey) return;
      const dy = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const p = pos(el);
      // At either end the wheel belongs to the page again.
      if ((dy > 0 && p >= total - 1) || (dy < 0 && p <= 1)) return;
      event.preventDefault();
      window.clearTimeout(timer);
      go(clamp(p + dy, 0, total), 0.25, WHEEL_EASE);
    },
    startAuto() {
      autoOn = true;
      runAuto();
    },
    stopAuto() {
      autoOn = false;
      window.clearTimeout(timer);
      freeze();
    },
    toggleAuto() {
      userPaused = !userPaused;
      if (userPaused) {
        window.clearTimeout(timer);
        freeze();
      } else runAuto();
      return userPaused;
    },
    reset() {
      window.clearTimeout(timer);
      phase = 'down';
      if (autoOn && !userPaused) timer = window.setTimeout(runAuto, 700);
      else if (hovering && options.hover) timer = window.setTimeout(playDown, 700);
    },
    destroy() {
      window.clearTimeout(timer);
      viewport.removeEventListener('transitionend', onEnd);
      settle();
    },
  };
}
