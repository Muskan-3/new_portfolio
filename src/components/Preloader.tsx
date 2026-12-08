import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { lockScroll } from '../lib/lenis';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** Shortest time the loader stays up, in seconds. */
const MIN_DISPLAY = 1.2;

/** Resolves when the page and fonts have loaded, or after MIN_DISPLAY at most. */
const loaded = () =>
  Promise.race([
    new Promise((resolve) => window.setTimeout(resolve, MIN_DISPLAY * 1000)),
    Promise.all([
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) =>
            window.addEventListener('load', resolve, { once: true }),
          ),
      document.fonts?.ready ?? Promise.resolve(),
    ]),
  ]);

/** Coral band with a rotated LOADING word over two dark panels that split. */
export default function Preloader({ onReveal }: { onReveal: () => void }) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const unlock = lockScroll();
    const q = gsap.utils.selector(root);
    const ctx = gsap.context(() => undefined, root);
    let cancelled = false;

    const finish = () => {
      if (cancelled) return;
      unlock();
      revealRef.current();
    };

    if (reducedMotion) {
      if (numberRef.current) numberRef.current.textContent = '100';
      ctx.add(() => {
        gsap.to(root, {
          opacity: 0,
          duration: 0.3,
          delay: 0.3,
          ease: 'none',
          onStart: finish,
          onComplete: () => setVisible(false),
        });
      });
      return () => {
        cancelled = true;
        ctx.revert();
        unlock();
      };
    }

    const counter = { value: 0 };
    const render = () => {
      if (numberRef.current)
        numberRef.current.textContent = String(Math.round(counter.value));
    };

    ctx.add(() => {
      gsap.from(q('.pl-band'), {
        xPercent: -100,
        duration: 0.55,
        ease: 'power3.out',
      });
      gsap.from(q('.pl-meta'), {
        opacity: 0,
        y: 16,
        duration: 0.4,
        delay: 0.2,
      });
    });

    const run = async () => {
      // Climb to 90% over the minimum display time, then finish once loaded.
      const climb = gsap.to(counter, {
        value: 90,
        duration: MIN_DISPLAY - 0.15,
        ease: 'power1.out',
        onUpdate: render,
      });
      await Promise.all([loaded(), climb.then()]);
      if (cancelled) return;
      await gsap
        .to(counter, { value: 100, duration: 0.15, onUpdate: render })
        .then();
      if (cancelled) return;
      ctx.add(() => {
        gsap
          .timeline({
            onComplete: () => {
              finish();
              setVisible(false);
            },
          })
          .to(q('.pl-meta'), { opacity: 0, duration: 0.25 }, 0)
          .to(
            q('.pl-band'),
            { xPercent: 105, duration: 0.4, ease: 'power3.in' },
            0,
          )
          .to(
            q('.pl-top'),
            { yPercent: -100, duration: 0.9, ease: 'power4.inOut' },
            0.3,
          )
          .to(
            q('.pl-bottom'),
            { yPercent: 100, duration: 0.9, ease: 'power4.inOut' },
            0.3,
          );
      });
    };
    run();

    return () => {
      cancelled = true;
      ctx.revert();
      unlock();
    };
  }, [reducedMotion]);

  if (!visible) return null;

  return (
    <div
      className="preloader"
      ref={rootRef}
      role="status"
      aria-label="Loading portfolio"
    >
      <div className="pl-top" />
      <div className="pl-bottom" />
      <div className="pl-band-wrap" aria-hidden="true">
        <div className="pl-band">
          <span className="pl-word">Loading</span>
        </div>
      </div>
      <p className="pl-meta" aria-hidden="true">
        <span ref={numberRef}>0</span>%
      </p>
    </div>
  );
}
