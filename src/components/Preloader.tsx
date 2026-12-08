import { useEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { lockScroll } from '../lib/lenis';
import { addHeroIntro } from '../lib/motion';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** Shortest time the loader stays up, in seconds. */
const MIN_DISPLAY = 1.2;
/** Copies of the word in the train; odd, so one sits dead centre. */
const COPIES = 5;

/** Set once the loader has left, so it never shows again (HMR, remounts). */
let exited = false;

/** Resolves when the page and fonts have loaded, or after `cap` seconds. */
const loaded = (cap: number) =>
  Promise.race([
    new Promise((resolve) => window.setTimeout(resolve, cap * 1000)),
    Promise.all([
      document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((resolve) =>
            window.addEventListener('load', resolve, { once: true }),
          ),
      document.fonts?.ready ?? Promise.resolve(),
    ]),
  ]);

/**
 * Coral band with a LOADING train over two dark panels. On exit one master
 * timeline speeds the train up, slides the band off, splits the panels and
 * plays the hero intro, so the handoff has no dead time and no second pop.
 */
export default function Preloader({ onReveal }: { onReveal: () => void }) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !exited);
  const rootRef = useRef<HTMLDivElement>(null);
  const numberRef = useRef<HTMLSpanElement>(null);
  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || exited) {
      revealRef.current();
      return;
    }
    // Always start at the top, so the hero is what the panels open onto.
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    const unlock = lockScroll();
    const $ = <T extends Element>(selector: string) =>
      root.querySelector(selector) as T;
    const band = $<HTMLElement>('.pl-band');
    // The band, word and 0% are already on screen from index.html.
    const track = $<HTMLElement>('.pl-track');
    const meta = $<HTMLElement>('.pl-meta');
    const panels = [$<HTMLElement>('.pl-top'), $<HTMLElement>('.pl-bottom')];

    const counter = { value: 0 };
    const render = () => {
      if (numberRef.current)
        numberRef.current.textContent = String(Math.round(counter.value));
    };
    let cancelled = false;
    const ctx = gsap.context(() => undefined);

    const finish = () => {
      exited = true;
      unlock();
      setVisible(false);
    };

    if (reducedMotion) {
      // A plain fade: no train, no split, no hero choreography.
      counter.value = 100;
      render();
      loaded(0.6).then(() => {
        if (cancelled) return;
        revealRef.current();
        ctx.add(() => {
          gsap.to(root, {
            opacity: 0,
            duration: 0.4,
            ease: 'power1.out',
            onComplete: finish,
          });
        });
      });
      return () => {
        cancelled = true;
        ctx.revert();
        unlock();
      };
    }

    // Seamless loop: the track moves left by exactly one copy, then wraps.
    // A Web Animation runs on the compositor, so the train keeps moving while
    // the main thread is busy warming up the 3D scene.
    const unit = (track.firstElementChild as HTMLElement).offsetWidth;
    const train = track.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(${-unit}px)` }],
      { duration: 3200, iterations: Infinity },
    );
    const speed = { rate: 1 };

    const run = async () => {
      const climb = gsap.to(counter, {
        value: 90,
        duration: MIN_DISPLAY,
        ease: 'power1.out',
        onUpdate: render,
      });
      await Promise.all([loaded(MIN_DISPLAY), climb.then()]);
      if (cancelled) return;

      ctx.add(() => {
        const tl = gsap.timeline({ onComplete: finish });
        tl.to(
          speed,
          {
            rate: 4,
            duration: 0.7,
            ease: 'power2.in',
            onUpdate: () => train.updatePlaybackRate(speed.rate),
          },
          0,
        )
          .to(
            counter,
            {
              value: 100,
              duration: 0.45,
              ease: 'power2.out',
              onUpdate: render,
            },
            0,
          )
          .to(
            meta,
            { opacity: 0, y: -12, duration: 0.3, ease: 'power2.in' },
            0.35,
          )
          .to(band, { xPercent: 110, duration: 0.7, ease: 'power3.in' }, 0.3)
          .addLabel('split', 0.45)
          .set(root, { pointerEvents: 'none' }, 'split')
          .call(() => revealRef.current(), undefined, 'split')
          .to(
            panels[0],
            { yPercent: -100, duration: 0.9, ease: 'power4.inOut' },
            'split',
          )
          .to(
            panels[1],
            { yPercent: 100, duration: 0.9, ease: 'power4.inOut' },
            'split',
          )
          .set(root, { visibility: 'hidden' }, 'split+=0.9');
        addHeroIntro(tl, 'split');
      });
    };
    run();

    return () => {
      cancelled = true;
      train.cancel();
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
          <div className="pl-track">
            {Array.from({ length: COPIES }, (_, index) => (
              <span className="pl-word" key={index}>
                Loading
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="pl-meta" aria-hidden="true">
        <span ref={numberRef}>0</span>%
      </p>
    </div>
  );
}
