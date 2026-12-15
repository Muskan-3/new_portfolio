import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { publicAssetPath } from '../lib/assets';
import { lockScroll } from '../lib/lenis';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** Counter floor (the hero is never waited on longer than MAX) and ceiling. */
const MIN_S = 1.8;
const MAX_S = 4;
const SEEN_KEY = 'ms-preloader-seen';
const PHRASES = [
  'LOADING',
  'MUSKAN SHRIVASTAVA',
  'FULL STACK DEVELOPER',
  'WEB EXPERIENCES',
];
const DOTS = Array.from({ length: 12 }, (_, i) => i);

type Mode = 'full' | 'short' | 'reduced';

/** Set once the loader has left, so it never shows again (HMR, remounts). */
let exited = false;

const seenThisSession = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    sessionStorage.setItem(SEEN_KEY, '1');
  } catch {
    /* private mode: the full loader simply shows again */
  }
};

const base = import.meta.env.BASE_URL;
const HERO_IMAGES = ['portrait-cutout', 'torus-cutout', 'blob-cutout'].map(
  (name) => publicAssetPath(`images/${name}.webp`, base),
);

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

function Train({ n }: { n: 1 | 2 }) {
  const group = (key: string) => (
    <div className="pl-group" key={key}>
      {PHRASES.map((phrase, i) => (
        <span className={`pl-item${i % 2 ? ' is-outline' : ''}`} key={phrase}>
          {phrase}
          <i className="pl-sep" />
        </span>
      ))}
    </div>
  );
  return (
    <div className={`pl-train pl-train-${n}`}>
      <div className="pl-track">
        {group('a')}
        {group('b')}
      </div>
    </div>
  );
}

function Digit({ place }: { place: 0 | 1 | 2 }) {
  const items = place === 2 ? [0, 1] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  return (
    <span className="pl-digit">
      <span className="pl-stack" data-place={place} data-n={items.length}>
        {items.map((d, i) => (
          <b key={i}>{d}</b>
        ))}
      </span>
    </span>
  );
}

function Scene({ mode }: { mode: Mode }) {
  return (
    <div className="pl-scene">
      {mode === 'full' && (
        <>
          <div className="pl-spot" />
          <div className="pl-glow" />
          <div className="pl-floor">
            <div className="pl-plane">
              {(['l', 'r'] as const).map((side) => (
                <div className={`pl-row pl-row-${side}`} key={side}>
                  {DOTS.map((i) => (
                    <i className="pl-dot" data-i={i} key={i} />
                  ))}
                </div>
              ))}
              <div className="pl-lane">
                <i className="pl-dashes" />
              </div>
            </div>
          </div>
          <Train n={1} />
          <Train n={2} />
        </>
      )}
      <div className="pl-center">
        <p className="pl-mono">
          <span className="pl-ms">
            MS<b>.</b>
          </span>
          <span className="pl-welcome">WELCOME</span>
        </p>
        <div className="pl-count">
          <Digit place={2} />
          <Digit place={1} />
          <Digit place={0} />
          <span className="pl-pct">%</span>
        </div>
        <div className="pl-bar">
          <i className="pl-fill" />
        </div>
        <p className="pl-label">Preparing the stage</p>
      </div>
    </div>
  );
}

/**
 * Cinematic runway loader. The hero is always mounted underneath (never
 * conditionally rendered); `onReveal` starts its intro 60% into the curtain
 * exit. First visit per session gets the full stage, later loads a 0.5s fade,
 * and reduced motion a plain counter.
 */
export default function Preloader({ onReveal }: { onReveal: () => void }) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !exited);
  const rootRef = useRef<HTMLDivElement>(null);
  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;
  const mode: Mode = reducedMotion
    ? 'reduced'
    : seenThisSession()
      ? 'short'
      : 'full';

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || exited) {
      revealRef.current();
      return;
    }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    const unlock = lockScroll();
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      revealRef.current();
    };
    const finish = () => {
      exited = true;
      markSeen();
      unlock();
      setVisible(false);
    };
    const all = <T extends Element>(sel: string) =>
      gsap.utils.toArray<T>(sel, root);

    const ctx = gsap.context(() => {
      const scenes = all('.pl-scene');
      root.classList.add('is-live');

      // ---- short: returning visitor, a 0.5s fade ---------------------------
      if (mode === 'short') {
        let alive = true;
        Promise.race([
          new Promise((r) => window.setTimeout(r, 1200)),
          document.fonts?.ready ?? Promise.resolve(),
        ]).then(() => {
          if (!alive) return;
          reveal();
          gsap.to(root, {
            opacity: 0,
            duration: 0.5,
            ease: 'none',
            onComplete: finish,
          });
        });
        return () => {
          alive = false;
        };
      }

      // ---- the counter, shared by full and reduced -----------------------
      const stacks = [0, 1, 2].map((p) =>
        all<HTMLElement>(`.pl-stack[data-place="${p}"]`),
      );
      const fills = all<HTMLElement>('.pl-fill');
      let v = 0;
      const render = () => {
        const ones = v - 10 * Math.floor(v / 10);
        const tens =
          (Math.floor(v / 10) % 10) + smooth((v / 10 - Math.floor(v / 10) - 0.7) / 0.3);
        const hundreds = smooth(v - 99);
        [ones, tens, hundreds].forEach((pos, p) => {
          stacks[p].forEach((el) =>
            gsap.set(el, {
              yPercent: (-pos * 100) / Number(el.dataset.n),
            }),
          );
        });
        fills.forEach((el) => gsap.set(el, { scaleX: v / 100 }));
      };
      render();

      if (mode === 'reduced') {
        const state = { v: 0 };
        gsap
          .timeline()
          .to(state, {
            v: 100,
            duration: 1,
            ease: 'none',
            onUpdate: () => {
              v = state.v;
              render();
            },
          })
          .call(reveal)
          .to(root, {
            opacity: 0,
            duration: 0.4,
            ease: 'none',
            onComplete: finish,
          });
        return;
      }

      // ---- full stage ------------------------------------------------------
      gsap.set(scenes, { opacity: 0 });
      gsap.to(scenes, { opacity: 1, duration: 0.6, ease: 'power2.out' });

      const halves = all('.pl-half');
      const dots = all<HTMLElement>('.pl-dot');
      const trains = [
        ...all('.pl-train-1 .pl-track').map((el) =>
          gsap.fromTo(
            el,
            { xPercent: 0 },
            { xPercent: -50, duration: 14, ease: 'none', repeat: -1 },
          ),
        ),
        ...all('.pl-train-2 .pl-track').map((el) =>
          gsap.fromTo(
            el,
            { xPercent: -50 },
            { xPercent: 0, duration: 18, ease: 'none', repeat: -1 },
          ),
        ),
      ];
      // runway lights ripple from the far end toward the viewer
      const ripple = gsap.fromTo(
        dots,
        { opacity: 0.2 },
        {
          opacity: 1,
          duration: 0.45,
          ease: 'sine.inOut',
          repeat: -1,
          yoyo: true,
          stagger: (_, el: HTMLElement) => Number(el.dataset.i) * 0.05,
        },
      );
      const dashes = gsap.fromTo(
        all('.pl-dashes'),
        { y: 0 },
        { y: 80, duration: 0.9, ease: 'none', repeat: -1 },
      );
      gsap.fromTo(
        all('.pl-spot'),
        { rotation: -6 },
        { rotation: 6, duration: 2.4, ease: 'sine.inOut' },
      );

      // real readiness: fonts, hero images decoded, and a minimum time
      const t0 = performance.now();
      let fontsReady = false;
      let imagesDone = 0;
      (document.fonts?.ready ?? Promise.resolve()).then(() => {
        fontsReady = true;
      });
      HERO_IMAGES.forEach((src) => {
        const img = new Image();
        img.src = src;
        img
          .decode()
          .catch(() => undefined)
          .finally(() => {
            imagesDone += 1;
          });
      });

      let leaving = false;
      const leave = () => {
        leaving = true;
        gsap.ticker.remove(tick);
        v = 100;
        render();
        const exitAt = 0.5;
        const exitDur = 0.9;
        gsap
          .timeline({ onComplete: finish })
          // speed up, then fade the counter and the trains
          .to(trains, { timeScale: 3, duration: 0.3, ease: 'none' }, 0)
          .to(dashes, { timeScale: 3, duration: 0.3, ease: 'none' }, 0)
          .to(
            [...all('.pl-count'), ...all('.pl-train'), ...all('.pl-label')],
            { opacity: 0, duration: 0.3, ease: 'power1.in' },
            0.3,
          )
          // MS. turns into WELCOME (clip wipe from the left)
          .to(all('.pl-ms'), { opacity: 0, duration: 0.2 }, 0.3)
          .fromTo(
            all('.pl-welcome'),
            { clipPath: 'inset(0 100% 0 0)' },
            { clipPath: 'inset(0 0% 0 0)', duration: 0.5, ease: 'power2.inOut' },
            0.1,
          )
          // curtains
          .add(() => {
            ripple.kill();
            gsap.to(dots, {
              opacity: 0,
              duration: 0.25,
              ease: 'none',
              stagger: (_, el: HTMLElement) => (11 - Number(el.dataset.i)) * 0.03,
            });
          }, exitAt)
          .to(all('.pl-spot'), { opacity: 0, duration: 0.6 }, exitAt)
          .to(
            halves[0],
            { yPercent: -100, duration: exitDur, ease: 'power4.inOut' },
            exitAt,
          )
          .to(
            halves[1],
            { yPercent: 100, duration: exitDur, ease: 'power4.inOut' },
            exitAt,
          )
          .call(reveal, undefined, exitAt + exitDur * 0.6);
      };

      function tick(_time: number, deltaMs: number) {
        if (leaving) return;
        const elapsed = (performance.now() - t0) / 1000;
        const ready = fontsReady && imagesDone >= HERO_IMAGES.length;
        const released = (ready && elapsed >= MIN_S) || elapsed >= MAX_S;
        if (elapsed < 0.4) return;
        const ramp = clamp((elapsed - 0.4) / (MIN_S - 0.4));
        let target =
          100 *
          (0.3 * Number(fontsReady) +
            (0.4 * Math.min(imagesDone, HERO_IMAGES.length)) /
              HERO_IMAGES.length +
            0.3 * ramp);
        target = released ? 100 : Math.min(target, 99);
        v += (target - v) * (1 - Math.exp(-(deltaMs / 1000) * 5));
        if (released && v > 99.5) {
          leave();
          return;
        }
        render();
      }
      gsap.ticker.add(tick);

      return () => {
        gsap.ticker.remove(tick);
        trains.forEach((t) => t.kill());
      };
    }, root);

    return () => {
      ctx.revert();
      unlock();
    };
  }, [mode]);

  if (!visible) return null;

  return (
    <div
      className={`preloader is-${mode}`}
      ref={rootRef}
      role="status"
      aria-label="Loading portfolio"
    >
      {mode === 'full' ? (
        <>
          <div className="pl-half pl-half-top" aria-hidden="true">
            <Scene mode={mode} />
          </div>
          <div className="pl-half pl-half-bottom" aria-hidden="true">
            <Scene mode={mode} />
          </div>
        </>
      ) : (
        <div className="pl-half pl-half-solo" aria-hidden="true">
          <Scene mode={mode} />
        </div>
      )}
    </div>
  );
}
