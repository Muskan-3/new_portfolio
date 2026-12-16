/**
 * Lite mode: no parallax, spotlight or blur; layout, colours and fades stay.
 * On for Save-Data, and for devices that average under 40fps right after load.
 */
const listeners = new Set<() => void>();
let on = false;

type Connection = { saveData?: boolean };
export const saveData = Boolean(
  (navigator as Navigator & { connection?: Connection }).connection?.saveData,
);

export const isLite = () => on;

function enable() {
  if (on) return;
  on = true;
  document.documentElement.classList.add('lite');
  listeners.forEach((fn) => fn());
  listeners.clear();
}

/** Runs `fn` once if lite mode switches on later. Returns the undo function. */
export function onLite(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

/** Times 60 frames, then decides. Returns a cancel function. */
export function watchFrameRate() {
  if (saveData) {
    enable();
    return () => undefined;
  }
  let frames = 0;
  let start = 0;
  let raf = requestAnimationFrame(function tick(now) {
    // A hidden tab gets no frames: start over rather than judge the gap.
    if (!start || document.hidden) {
      start = now;
      frames = 0;
    } else if (++frames === 60) {
      if (60000 / (now - start) < 40) enable();
      return;
    }
    raf = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(raf);
}
