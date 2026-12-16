import { gsap, ScrollTrigger, SplitText } from './gsap';
import { isLite, onLite } from './lite';

/** Clamped so triggers near the end of the page still fire. */
const START = 'clamp(top 85%)';
const fine = () =>
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const offsets = {
  up: { y: 40 },
  left: { x: -40 },
  right: { x: 40 },
} as const;

/**
 * Scroll-driven reveals for everything inside `root`. Content is visible in
 * the markup; it is only hidden here, by JS, just before it animates in.
 */
export function initScrollMotion(root: HTMLElement) {
  let stopLite = () => {};
  const ctx = gsap.context(() => {
    // Titles: masked line-by-line word rise.
    gsap.utils.toArray<HTMLElement>('[data-split]', root).forEach((title) => {
      SplitText.create(title, {
        type: 'lines,words',
        mask: 'lines',
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.words, {
            yPercent: 100,
            opacity: 0,
            duration: 1,
            stagger: 0.045,
            scrollTrigger: { trigger: title, start: START, once: true },
          }),
      });
    });

    // Blocks, paragraphs and cards: fade and slide 40px in batches.
    (Object.keys(offsets) as (keyof typeof offsets)[]).forEach((kind) => {
      const items = gsap.utils.toArray<HTMLElement>(
        `[data-anim="${kind}"]`,
        root,
      );
      if (!items.length) return;
      gsap.set(items, { opacity: 0, ...offsets[kind] });
      ScrollTrigger.batch(items, {
        start: START,
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            x: 0,
            y: 0,
            duration: 0.9,
            stagger: 0.08,
            overwrite: true,
          }),
      });
    });

    // Images move slower than the page inside their overflow-hidden frame.
    const parallax = isLite()
      ? []
      : gsap.utils.toArray<HTMLElement>('[data-parallax]', root).map((el) =>
          gsap.fromTo(
            el,
            { yPercent: -6 },
            {
              yPercent: 6,
              ease: 'none',
              scrollTrigger: {
                trigger: el.parentElement,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            },
          ),
        );
    stopLite = onLite(() =>
      parallax.forEach((tween) => {
        tween.scrollTrigger?.kill();
        tween.kill();
      }),
    );
  }, root);

  // One refresh, once fonts and images have settled the layout.
  let alive = true;
  Promise.all([
    document.fonts?.ready ?? Promise.resolve(),
    document.readyState === 'complete'
      ? Promise.resolve()
      : new Promise((resolve) =>
          window.addEventListener('load', resolve, { once: true }),
        ),
  ]).then(() => {
    if (alive) ScrollTrigger.refresh();
  });
  return () => {
    alive = false;
    stopLite();
    ctx.revert();
  };
}

/**
 * Lets the browser skip rendering sections that are off-screen. Each section's
 * real height is measured on every ScrollTrigger refresh and used as its
 * placeholder size, so triggers, anchors and the scrollbar stay exact.
 */
export function skipOffscreenSections(root: HTMLElement) {
  const sections = Array.from(root.querySelectorAll<HTMLElement>('.section'));
  const show = () =>
    sections.forEach((el) => (el.style.contentVisibility = 'visible'));
  const skip = () => {
    // The placeholder size is for the content box, so leave the padding out.
    const heights = sections.map((el) => {
      const { paddingTop, paddingBottom } = getComputedStyle(el);
      const padding = parseFloat(paddingTop) + parseFloat(paddingBottom);
      return el.getBoundingClientRect().height - padding;
    });
    sections.forEach((el, i) => {
      el.style.containIntrinsicSize = `auto ${heights[i]}px`;
      el.style.contentVisibility = 'auto';
    });
  };
  ScrollTrigger.addEventListener('refreshInit', show);
  ScrollTrigger.addEventListener('refresh', skip);
  return () => {
    ScrollTrigger.removeEventListener('refreshInit', show);
    ScrollTrigger.removeEventListener('refresh', skip);
    show();
  };
}

/** Magnetic pull for [data-magnetic] and 3D tilt for [data-tilt]. */
export function initPointerEffects() {
  if (!fine()) return () => undefined;
  const cleanups: (() => void)[] = [];

  const bind = (
    el: HTMLElement,
    move: (event: PointerEvent, box: DOMRect) => void,
    leave: () => void,
  ) => {
    // Measured once per hover (again after a scroll), not on every move.
    let box: DOMRect | null = null;
    const forget = () => {
      box = null;
    };
    const onMove = (event: PointerEvent) => {
      if (isLite()) return;
      box ??= el.getBoundingClientRect();
      move(event, box);
    };
    const onEnter = () => {
      forget();
      window.addEventListener('scroll', forget, { passive: true });
    };
    const onLeave = () => {
      window.removeEventListener('scroll', forget);
      leave();
    };
    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      onLeave();
    });
  };

  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const strength = Number(el.dataset.magnetic) || 0.3;
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
    bind(
      el,
      (event, box) => {
        x((event.clientX - box.left - box.width / 2) * strength);
        y((event.clientY - box.top - box.height / 2) * strength);
      },
      () => {
        x(0);
        y(0);
      },
    );
  });

  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const max = Number(el.dataset.tilt) || 8;
    gsap.set(el, { transformPerspective: 1000 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.45 });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.45 });
    bind(
      el,
      (event, box) => {
        const px = (event.clientX - box.left) / box.width;
        const py = (event.clientY - box.top) / box.height;
        rx((0.5 - py) * max * 2);
        ry((px - 0.5) * max * 2);
        el.style.setProperty('--gx', `${px * 100}%`);
        el.style.setProperty('--gy', `${py * 100}%`);
      },
      () => {
        rx(0);
        ry(0);
      },
    );
  });

  return () => cleanups.forEach((cleanup) => cleanup());
}
