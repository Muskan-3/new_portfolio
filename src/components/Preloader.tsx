import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import { saveData } from '../lib/lite';
import { lockScroll } from '../lib/lenis';
import { useReducedMotion } from '../hooks/useReducedMotion';

// Timeline (seconds). Full: fade-in 0-0.5, swarm 0.5-3.2, hold >= 1.4,
// release 1.1 + 0.5 stagger, background fades from release + 0.3.
const SWARM_AT = 0.5;
const FORMED_MIN = 3.2;
const GIVE_UP = 4.5; // never wait for readiness longer than this
const HOLD = 1.4;
const SEEN_KEY = 'ms-preloader-seen';
const TAU = Math.PI * 2;

type Mode = 'full' | 'short' | 'reduced';

/** Set once the loader has left, so it never shows again (HMR, remounts). */
let exited = false;

const seen = () => {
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

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

/** Samples "MS." drawn with the real heading font into dots; the "." is red. */
function sample(w: number, h: number, mobile: boolean, font: string) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('no 2d context');
  g.font = `700 200px ${font}`;
  const size = (200 * w * (mobile ? 0.7 : 0.45)) / g.measureText('MS.').width;
  g.font = `700 ${size}px ${font}`;
  const wMS = g.measureText('MS').width;
  const x0 = (w - g.measureText('MS.').width) / 2;
  const baseline = h * 0.46 + g.measureText('M').actualBoundingBoxAscent / 2;
  g.fillStyle = '#fff';
  g.fillText('MS', x0, baseline);
  g.fillStyle = '#f00';
  g.fillText('.', x0 + wMS, baseline);
  const data = g.getImageData(0, 0, w, h).data;
  const max = mobile ? 800 : 1500;
  let pts: number[] = [];
  // the smallest grid step that keeps the count inside the budget
  for (let step = mobile ? 4 : 3; step < 30; step += 0.5) {
    pts = [];
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        const i = ((y | 0) * w + (x | 0)) * 4;
        if (data[i + 3] > 128) pts.push(x, y, data[i + 1] < 128 ? 1 : 0);
      }
    }
    if (pts.length / 3 <= max) break;
  }
  return pts;
}

export default function Preloader({ onReveal }: { onReveal: () => void }) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => !exited);
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<() => void>(() => undefined);
  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;
  const mode: Mode = reducedMotion
    ? 'reduced'
    : seen() || saveData
      ? 'short'
      : 'full';

  useLayoutEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas || exited) {
      revealRef.current();
      return;
    }
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    const unlock = lockScroll();
    let alive = true;
    let revealed = false;
    let tickFn: ((time: number, deltaMs: number) => void) | null = null;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      revealRef.current();
    };
    const finish = () => {
      if (!alive) return;
      exited = true;
      markSeen();
      unlock();
      setVisible(false);
    };
    const bg = root.querySelector<HTMLElement>('.pl-bg');
    const ui = root.querySelectorAll('.pl-name, .pl-bar, .pl-skip');
    const fill = root.querySelector<HTMLElement>('.pl-fill');
    const setFill = fill ? gsap.quickSetter(fill, 'scaleX') : () => undefined;

    const ctx = gsap.context(() => {
      // Plain fade: used if canvas or the font fails, so the site never hangs.
      const fallback = () => {
        reveal();
        gsap.to(root, { opacity: 0, duration: 0.4, onComplete: finish });
      };
      const g0 = canvas.getContext('2d');
      if (!g0) return fallback();
      const g: CanvasRenderingContext2D = g0;
      const cs = getComputedStyle(root);
      const css = (v: string) => cs.getPropertyValue(v).trim() || '#fff';
      const colors = [css('--fg'), css('--teal'), css('--red')];
      const font = css('--font-head') || 'sans-serif';
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const touch = window.matchMedia('(hover: none)').matches;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const quick = mode === 'short';

      // ---- particle state: typed arrays, allocated once per sampling --------
      const F = () => new Float32Array(0);
      let P = 0;
      let X = F(),
        Y = F(),
        TX = F(),
        TY = F(),
        SX = F(),
        SY = F();
      let CX = F(),
        CY = F(),
        DL = F(),
        DU = F(),
        PH = F(),
        SZ = F();
      let OX = F(),
        OY = F(),
        RK = F(),
        RDX = F(),
        RDY = F(),
        RDL = F();
      let EZ = new Uint8Array(0);
      let DOT = EZ,
        AL = EZ;
      const G = [0, 0, 0, 0]; // group start indices: fg, teal, red
      let W = 0;
      let H = 0;
      const build = (keep: boolean) => {
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const pts = sample(W, H, mobile || W < 768, font);
        const n = pts.length / 3;
        const grp: number[][] = [[], [], []];
        for (let i = 0; i < n; i++) {
          const r = Math.random();
          grp[pts[i * 3 + 2] === 1 ? 2 : r < 0.75 ? 0 : 1].push(i);
        }
        const order = [...grp[0], ...grp[1], ...grp[2]];
        G[0] = 0;
        G[1] = grp[0].length;
        G[2] = G[1] + grp[1].length;
        G[3] = n;
        const fresh = !keep || n !== P;
        if (fresh) {
          const mk = () => new Float32Array(n);
          [X, Y, TX, TY, SX, SY, CX, CY, DL, DU, PH, SZ] = [
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
            mk(),
          ];
          [OX, OY, RK, RDX, RDY, RDL] = [mk(), mk(), mk(), mk(), mk(), mk()];
          EZ = new Uint8Array(n);
          DOT = new Uint8Array(n);
          AL = new Uint8Array(n);
          P = n;
        }
        order.forEach((src, i) => {
          TX[i] = pts[src * 3];
          TY[i] = pts[src * 3 + 1];
          if (!fresh) return;
          // start on a screen edge; a curved path via a perpendicular control point
          const side = (Math.random() * 4) | 0;
          const t = Math.random();
          const sx =
            side < 2
              ? t * W
              : side === 2
                ? -30 * Math.random()
                : W + 30 * Math.random();
          const sy =
            side === 0
              ? -30 * Math.random()
              : side === 1
                ? H + 30 * Math.random()
                : t * H;
          const dx = TX[i] - sx;
          const dy = TY[i] - sy;
          const len = Math.hypot(dx, dy) || 1;
          const off = (Math.random() - 0.5) * 2 * len * 0.35;
          SX[i] = sx;
          SY[i] = sy;
          CX[i] = (sx + TX[i]) / 2 - (dy / len) * off;
          CY[i] = (sy + TY[i]) / 2 + (dx / len) * off;
          DL[i] = Math.random() * 1.1;
          DU[i] = 1.4 + Math.random() * 0.8;
          EZ[i] = Math.random() < 0.5 ? 1 : 0;
          RK[i] = Math.random();
          PH[i] = Math.random() * TAU;
          SZ[i] = (1.5 + Math.random()) * 0.9;
          DOT[i] = i >= G[2] && pts[order[i] * 3 + 2] === 1 ? 1 : 0;
          X[i] = sx;
          Y[i] = sy;
        });
      };

      let mx = -1e4;
      let my = -1e4;
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== 'touch') {
          mx = e.clientX;
          my = e.clientY;
        }
      };
      let skipNow = false;
      skipRef.current = () => {
        skipNow = true;
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') skipNow = true;
      };
      let paused = false;
      const onVis = () => {
        paused = document.hidden;
      };
      let resizeRaf = 0;
      const onResize = () => {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => {
          try {
            build(true);
          } catch {
            /* keep the current frame */
          }
        });
      };
      if (!touch && mode === 'full')
        window.addEventListener('pointermove', onMove);
      if (mode === 'full') window.addEventListener('keydown', onKey);
      document.addEventListener('visibilitychange', onVis);
      window.addEventListener('resize', onResize);

      // ---- readiness (real, not a timer) ------------------------------------
      let fontsReady = false;
      let imageDone = false;
      const loadFonts = () =>
        Promise.race([
          document.fonts
            .load(`700 200px ${font}`)
            .then(() => document.fonts.ready),
          new Promise((r) => window.setTimeout(r, 1400)),
        ]);

      const start = () => {
        if (!alive) return;
        try {
          build(false);
        } catch {
          return fallback();
        }
        fontsReady = true;
        // The only image worth waiting for; everything else loads behind.
        const portrait =
          document.querySelector<HTMLImageElement>('.hero-thumb img');
        Promise.resolve(portrait?.decode())
          .catch(() => undefined)
          .finally(() => {
            imageDone = true;
          });
        const instant = quick || mode === 'reduced';

        const rel = quick
          ? {
              life: 0.9,
              stag: 0.3,
              bgOff: 0.2,
              bgDur: 1,
              reveal: 0.4,
              hold: 0.6,
            }
          : {
              life: 1.1,
              stag: 0.5,
              bgOff: 0.3,
              bgDur: 1.3,
              reveal: 0.6,
              hold: HOLD,
            };
        const endAfter = rel.life + rel.stag;

        // formed positions for the static versions
        if (instant) {
          for (let i = 0; i < P; i++) {
            X[i] = TX[i];
            Y[i] = TY[i];
          }
        }

        const paint = (multi: boolean) => {
          g.clearRect(0, 0, W, H);
          for (let c = 0; c < 3; c++) {
            g.fillStyle = colors[c];
            for (let lvl = 7; lvl >= (multi ? 1 : 7); lvl--) {
              g.globalAlpha = lvl / 7;
              g.beginPath();
              for (let i = G[c]; i < G[c + 1]; i++) {
                if (AL[i] !== lvl) continue;
                const r = SZ[i] * (DOT[i] ? pulseScale : 1);
                g.moveTo(X[i] + r, Y[i]);
                g.arc(X[i], Y[i], r, 0, TAU);
              }
              g.fill();
            }
          }
        };
        let pulseScale = 1;

        if (mode === 'reduced') {
          AL.fill(7);
          paint(false);
          const p = { v: 0 };
          gsap
            .timeline()
            .to(p, {
              v: 1,
              duration: 1.2,
              ease: 'none',
              onUpdate: () => setFill(p.v),
            })
            .call(reveal)
            .to(root, {
              opacity: 0,
              duration: 0.6,
              ease: 'none',
              onComplete: finish,
            });
          return;
        }

        gsap.fromTo(
          // the name is already showing: index.html paints it first
          [canvas, ...root.querySelectorAll('.pl-bar, .pl-skip')],
          { opacity: 0 },
          { opacity: 1, duration: quick ? 0.4 : 0.5, ease: 'power1.out' },
        );

        let T = 0; // our own clock: advances by the clamped dt only
        let pd = 0;
        let formedAt = quick ? 0.4 : -1;
        let releaseAt = -1;
        let keep = 1;
        let slow = 0;
        let uiFaded = false;
        let bgFaded = false;
        const cx = W / 2;
        const cy = H / 2;

        const startRelease = () => {
          releaseAt = T;
          let maxD = 1;
          for (let i = 0; i < P; i++) {
            SX[i] = X[i];
            SY[i] = Y[i];
            const d = Math.hypot(X[i] - cx, Y[i] - cy);
            if (d > maxD) maxD = d;
          }
          for (let i = 0; i < P; i++) {
            const dx = SX[i] - cx;
            const dy = SY[i] - cy;
            const d = Math.hypot(dx, dy) || 1;
            const dist = 150 + Math.random() * 230;
            RDX[i] = (dx / d) * dist;
            RDY[i] = (dy / d) * dist - 40; // dust rising
            RDL[i] = (d / maxD) * rel.stag; // centre first, edges last
          }
        };

        const frame = (_time: number, deltaMs: number) => {
          if (!alive || paused) return;
          const dtRaw = deltaMs / 1000;
          const dt = Math.min(dtRaw, 1 / 30);
          T += dt;
          // under 45fps for 20 frames in a row: drop 30% of the particles
          slow = dtRaw > 1 / 45 ? slow + 1 : 0;
          if (slow >= 20) keep = 0.7;

          // readiness: fonts 30%, portrait decoded 50%, minimum time 20%
          const ready = fontsReady && imageDone;
          const done = quick || (ready && T >= FORMED_MIN) || T >= GIVE_UP;
          const target = done
            ? 1
            : Math.min(
                0.99,
                0.3 * Number(fontsReady) +
                  0.5 * Number(imageDone) +
                  0.2 * clamp((T - SWARM_AT) / (FORMED_MIN - SWARM_AT)),
              );
          pd += (target - pd) * (1 - Math.exp(-5 * dt));
          setFill(pd);
          if (releaseAt < 0) {
            if (formedAt < 0 && done) formedAt = T;
            if (skipNow || (formedAt >= 0 && T - formedAt >= rel.hold)) {
              startRelease();
            }
          }

          if (releaseAt < 0) {
            // swarm + hold: stateless, so it can never drift or double up
            const hold = formedAt < 0 ? 0 : clamp((T - formedAt) / rel.hold);
            const s = 1 + 0.02 * smooth(hold);
            pulseScale =
              1 +
              0.7 *
                Math.sin(Math.PI * clamp((T - formedAt - 0.35) / 0.8)) *
                Number(formedAt >= 0);
            const settle = 1 - Math.exp(-6 * dt);
            for (let i = 0; i < P; i++) {
              if (RK[i] > keep) {
                AL[i] = 0;
                continue;
              }
              const x = instant ? 1 : clamp((T - SWARM_AT - DL[i]) / DU[i]);
              const u = EZ[i]
                ? x >= 1
                  ? 1
                  : 1 - Math.pow(2, -10 * x)
                : 1 - Math.pow(1 - x, 3);
              const a = (1 - u) * (1 - u);
              const b = 2 * (1 - u) * u;
              const c = u * u;
              let px = a * SX[i] + b * CX[i] + c * TX[i];
              let py = a * SY[i] + b * CY[i] + c * TY[i];
              // slow breathing (max 0.8px), faded in as the particle lands
              px += Math.sin(T * 1.3 + PH[i]) * 0.8 * u;
              py += Math.cos(T * 1.1 + PH[i]) * 0.8 * u;
              // mouse repel, easing back smoothly
              let tox = 0;
              let toy = 0;
              if (x >= 1) {
                const rx = px - mx;
                const ry = py - my;
                const d2 = rx * rx + ry * ry;
                if (d2 < 4900 && d2 > 0.01) {
                  const d = Math.sqrt(d2);
                  const f = (70 - d) / 70;
                  tox = (rx / d) * f * 26;
                  toy = (ry / d) * f * 26;
                }
              }
              OX[i] += (tox - OX[i]) * settle;
              OY[i] += (toy - OY[i]) * settle;
              X[i] = cx + (px + OX[i] - cx) * s;
              Y[i] = cy + (py + OY[i] - cy) * s;
              AL[i] = 7;
            }
            paint(false);
            return;
          }

          // soft release: drift outward along the radius, fade in the last 60%
          const tr = T - releaseAt;
          if (!uiFaded) {
            uiFaded = true;
            gsap.to(ui, { opacity: 0, duration: 0.4, ease: 'power1.in' });
          }
          if (!bgFaded && tr >= rel.bgOff) {
            bgFaded = true;
            if (bg)
              gsap.to(bg, {
                opacity: 0,
                duration: rel.bgDur,
                ease: 'power2.inOut',
              });
          }
          if (tr >= rel.reveal) reveal();
          for (let i = 0; i < P; i++) {
            if (RK[i] > keep) {
              AL[i] = 0;
              continue;
            }
            const x = clamp((tr - RDL[i]) / rel.life);
            const e = 1 - (1 - x) * (1 - x);
            X[i] = SX[i] + RDX[i] * e;
            Y[i] = SY[i] + RDY[i] * e;
            AL[i] = Math.round(7 * (1 - clamp((x - 0.4) / 0.6)));
          }
          pulseScale = 1;
          paint(true);
          if (tr >= endAfter) {
            g.clearRect(0, 0, W, H);
            gsap.ticker.remove(frame);
            tickFn = null;
            finish();
          }
        };
        if (instant) setFill(1);
        tickFn = frame;
        gsap.ticker.add(frame);
      };

      let started = false;
      loadFonts()
        .catch(() => undefined)
        .then(() => {
          if (started || !alive) return;
          started = true;
          ctx.add(start);
        });
      gsap.delayedCall(2, () => {
        if (!started && !revealed) {
          started = true;
          fallback();
        }
      });

      return () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
        cancelAnimationFrame(resizeRaf);
      };
    }, root);

    return () => {
      alive = false;
      if (tickFn) gsap.ticker.remove(tickFn);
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
      aria-live="polite"
    >
      <span className="sr-only">Loading</span>
      <div className="pl-bg" aria-hidden="true" />
      <canvas ref={canvasRef} aria-hidden="true" />
      <p className="pl-name" aria-hidden="true">
        MUSKAN SHRIVASTAVA
      </p>
      <div className="pl-bar" aria-hidden="true">
        <i className="pl-fill" />
      </div>
      {mode === 'full' && (
        <button
          type="button"
          className="pl-skip"
          onClick={() => skipRef.current()}
        >
          Skip
        </button>
      )}
    </div>
  );
}
