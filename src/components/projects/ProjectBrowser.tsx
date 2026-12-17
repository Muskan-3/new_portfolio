import { useEffect, useRef, type CSSProperties } from 'react';
import { FiLock } from 'react-icons/fi';
import { items, SHOT_SIZES, type ProjectItem } from './projectItems';
import { createShotScroll, type ShotScroll } from './useShotScroll';
import { useLeaving } from './useLeaving';

type Props = {
  activeIndex: number;
  mobile: boolean;
  reducedMotion: boolean;
  onFirstHover: () => void;
};

function Shot({
  item,
  eager,
  role,
  scrollerRef,
}: {
  item: ProjectItem;
  eager: boolean;
  role: 'in' | 'out' | 'still';
  scrollerRef?: (el: HTMLDivElement | null) => void;
}) {
  const { shot } = item;
  return (
    <div className={`pj-layer is-${role}`} aria-hidden={role === 'out' || undefined}>
      <div className="pj-scroller" ref={scrollerRef}>
        {shot ? (
          <img
            className="pj-img"
            src={shot.src}
            srcSet={shot.srcSet}
            sizes={SHOT_SIZES}
            width={shot.width}
            height={shot.height}
            alt={`Full-page screenshot of the ${item.title} website (${item.domain})`}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
          />
        ) : (
          <div
            className="pj-fallback"
            style={{ '--accent': item.accent } as CSSProperties}
            role="img"
            aria-label={`${item.title} (preview unavailable)`}
          >
            <span>{item.title}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ProjectBrowser({
  activeIndex,
  mobile,
  reducedMotion,
  onFirstHover,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const ctlRef = useRef<ShotScroll | null>(null);
  const firstHover = useRef(onFirstHover);
  firstHover.current = onFirstHover;

  const { now: current, leaving } = useLeaving(activeIndex, 420);
  const item = items[current];
  const out = leaving === null ? null : items[leaving];
  const switched = leaving !== null;

  // Hover / focus / wheel on desktop, in-view auto-scroll and tap on phones.
  useEffect(() => {
    const frame = frameRef.current;
    const viewport = viewportRef.current;
    if (!frame || !viewport || reducedMotion) return;
    const ctl = createShotScroll(viewport, () => scrollerRef.current, {
      hover: !mobile,
    });
    ctlRef.current = ctl;
    const cleanups: (() => void)[] = [() => ctl.destroy()];
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (event: HTMLElementEventMap[K]) => void,
      opts?: AddEventListenerOptions,
    ) => {
      frame.addEventListener(type, fn as EventListener, opts);
      cleanups.push(() =>
        frame.removeEventListener(type, fn as EventListener, opts),
      );
    };

    if (mobile) {
      const observer = new IntersectionObserver(
        ([entry]) =>
          entry.isIntersecting ? ctl.startAuto() : ctl.stopAuto(),
        { threshold: 0.5 },
      );
      observer.observe(frame);
      cleanups.push(() => observer.disconnect());
      on('click', () => ctl.toggleAuto());
    } else {
      on('pointerenter', (event) => {
        if (event.pointerType !== 'mouse') return;
        firstHover.current();
        ctl.hoverIn();
      });
      on('pointerleave', (event) => {
        if (event.pointerType === 'mouse') ctl.hoverOut();
      });
      on('focus', () => {
        if (frame.matches(':focus-visible')) {
          firstHover.current();
          ctl.hoverIn();
        }
      });
      on('blur', () => ctl.hoverOut());
      on('wheel', ctl.wheel, { passive: false });
    }
    return () => {
      cleanups.forEach((fn) => fn());
      ctlRef.current = null;
    };
  }, [mobile, reducedMotion]);

  // Every switch starts the new screenshot at the top.
  useEffect(() => {
    ctlRef.current?.reset();
  }, [activeIndex]);

  return (
    <div
      className="pj-browser"
      ref={frameRef}
      tabIndex={0}
      role="group"
      aria-label={`${item.title} website preview${reducedMotion ? '' : '. Focus to scroll through the page'}`}
      data-cursor-label={mobile || reducedMotion ? undefined : 'Scroll'}
    >
      <div className="pj-glows" aria-hidden="true">
        {out && (
          <span
            key={`o${leaving}`}
            className="pj-glow is-out"
            style={{ '--accent': out.accent } as CSSProperties}
          />
        )}
        <span
          key={`g${current}`}
          className={`pj-glow${switched ? ' is-in' : ''}`}
          style={{ '--accent': item.accent } as CSSProperties}
        />
      </div>
      <div className="pj-bar">
        <span className="pj-dots" aria-hidden="true">
          <i style={{ background: '#e8484e' }} />
          <i style={{ background: '#f2c14e' }} />
          <i style={{ background: '#3ddbb0' }} />
        </span>
        <span className="pj-url">
          <FiLock aria-hidden="true" />
          {out && (
            <span key={`o${leaving}`} className="pj-url-text is-out" aria-hidden="true">
              {out.domain}
            </span>
          )}
          <span
            key={`u${current}`}
            className={`pj-url-text${switched ? ' is-in' : ''}`}
          >
            {item.domain}
          </span>
        </span>
      </div>
      <div
        className="pj-viewport"
        ref={viewportRef}
        data-lenis-prevent-wheel
      >
        {/* same key as when it was current, so the element (and its scroll) stays */}
        {out && <Shot key={`s${leaving}`} item={out} eager={false} role="out" />}
        <Shot
          key={`s${current}`}
          item={item}
          eager={current === 0}
          role={switched ? 'in' : 'still'}
          scrollerRef={(el) => {
            scrollerRef.current = el;
          }}
        />
      </div>
    </div>
  );
}
