import { gsap, ScrollTrigger, SplitText } from './gsap';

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
            ease: 'power4.out',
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
            scrub: true,
          },
        },
      );
    });
  }, root);

  const refresh = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refresh);
  window.addEventListener('load', refresh);
  return () => {
    window.removeEventListener('load', refresh);
    ctx.revert();
  };
}

/** Header, headline and hero blocks enter as the preloader leaves. */
export function playIntro() {
  const tl = gsap.timeline({ delay: 0.35, defaults: { ease: 'power3.out' } });
  const q = (selector: string) => gsap.utils.toArray<HTMLElement>(selector);

  tl.from(q('[data-intro="nav"]'), {
    y: -24,
    opacity: 0,
    duration: 0.8,
    stagger: 0.06,
  });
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
        duration: 1.1,
        stagger: 0.03,
        ease: 'power4.out',
        onComplete: () => split.revert(),
      },
      0.1,
    );
  }
  tl.from(q('[data-intro="eyebrow"]'), { y: 20, opacity: 0, duration: 0.8 }, 0)
    .from(
      q('[data-intro="stage"]'),
      { y: 80, opacity: 0, scale: 0.94, duration: 1.3 },
      0.25,
    )
    .from(
      q('[data-intro="art"]'),
      { scale: 0.6, opacity: 0, duration: 1.2, stagger: 0.12 },
      0.35,
    )
    .from(
      q('[data-intro="left"] > *'),
      { x: -40, opacity: 0, stagger: 0.08 },
      0.55,
    )
    .from(
      q('[data-intro="right"] > *'),
      { x: 40, opacity: 0, stagger: 0.08 },
      0.6,
    );
  return () => {
    tl.kill();
  };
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
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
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
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.5 });
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.5 });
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
