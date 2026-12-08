import { gsap, ScrollTrigger, SplitText } from './gsap';
import { heroCamera, sceneTint, sceneTones } from './scene';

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
    gsap.utils.toArray<HTMLElement>('[data-parallax]', root).forEach((el) => {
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
      );
    });

    // Section glows drift a little slower than the page (they stay inside
    // their section, so the drift never pushes them past a seam).
    gsap.utils.toArray<HTMLElement>('[data-glow]', root).forEach((glow) => {
      const down = glow.dataset.glow?.startsWith('top');
      gsap.fromTo(
        glow,
        { y: down ? 0 : -72 },
        {
          y: down ? 72 : 0,
          ease: 'none',
          scrollTrigger: {
            trigger: glow.parentElement,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1.2,
          },
        },
      );
    });

    // The 3D scene's lights ease towards the tone of the section coming in.
    sceneTones.slice(1).forEach((tone, index) => {
      const section = root.querySelector<HTMLElement>(`#${tone}`);
      if (!section) return;
      ScrollTrigger.create({
        trigger: section,
        start: 'top bottom',
        end: 'top center',
        onUpdate: (self) => {
          sceneTint.index = index + self.progress;
        },
      });
    });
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
    ctx.revert();
  };
}

/**
 * Adds the hero reveal to the loader's master timeline at `at`: the page
 * under the opening panels scales in, then the canvas, the nav and the hero
 * blocks follow, each overlapping the last by about 0.4s.
 */
export function addHeroIntro(tl: gsap.core.Timeline, at: number | string) {
  const q = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);
  const ease = 'power3.out';
  const inner = q('.hero-inner');
  const canvas = q('.hero-canvas');

  tl.addLabel('hero', at)
    .fromTo(
      inner,
      { scale: 1.06, opacity: 0, willChange: 'transform, opacity' },
      {
        scale: 1,
        opacity: 1,
        duration: 1.1,
        ease,
        clearProps: 'transform,opacity,willChange',
      },
      'hero',
    )
    .fromTo(
      canvas,
      { opacity: 0 },
      { opacity: 1, duration: 1.1, ease, clearProps: 'opacity' },
      'hero+=0.15',
    )
    .fromTo(
      heroCamera,
      { zoom: 1 },
      { zoom: 0, duration: 1.8, ease: 'power3.out' },
      'hero+=0.15',
    )
    .from(
      q('[data-intro="nav"]'),
      { y: -24, opacity: 0, duration: 0.8, stagger: 0.06, ease },
      'hero+=0.3',
    );

  const title = document.querySelector<HTMLElement>('[data-intro="title"]');
  if (title) {
    const split = SplitText.create(title, {
      type: 'lines,chars',
      mask: 'lines',
    });
    tl.from(
      split.chars,
      {
        yPercent: 100,
        opacity: 0,
        duration: 1,
        stagger: 0.025,
        ease,
        onComplete: () => split.revert(),
      },
      'hero+=0.5',
    );
  }

  tl.from(
    q('[data-intro="eyebrow"]'),
    { y: 24, opacity: 0, duration: 0.8, ease },
    'hero+=0.7',
  )
    .from(
      q('[data-intro="left"] > *'),
      { x: -32, opacity: 0, duration: 0.9, stagger: 0.08, ease },
      'hero+=0.95',
    )
    .from(
      q('[data-intro="right"] > *'),
      { x: 32, opacity: 0, duration: 0.9, stagger: 0.08, ease },
      'hero+=1.3',
    );
  return tl;
}

/** Magnetic pull for [data-magnetic] and 3D tilt for [data-tilt]. */
export function initPointerEffects() {
  if (!fine()) return () => undefined;
  const cleanups: (() => void)[] = [];

  const bind = (
    el: HTMLElement,
    move: (event: PointerEvent) => void,
    leave: () => void,
  ) => {
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    cleanups.push(() => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      leave();
    });
  };

  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const strength = Number(el.dataset.magnetic) || 0.3;
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });
    bind(
      el,
      (event) => {
        const box = el.getBoundingClientRect();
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
      (event) => {
        const box = el.getBoundingClientRect();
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
