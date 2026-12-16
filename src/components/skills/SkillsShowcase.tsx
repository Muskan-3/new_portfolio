import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { gsap, ScrollTrigger } from '../../lib/gsap';
import { isLite } from '../../lib/lite';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import {
  accents,
  categories,
  categoryIcons,
  type Category,
} from './skillIcons';
import { Scene } from './Scenes';
import { useAutoplay } from './useAutoplay';
import '../../styles/skills.css';

const pad = (n: number) => String(n + 1).padStart(2, '0');
const accentStyle = (i: number) =>
  ({ '--accent': accents[i] }) as CSSProperties;
/** A finger landing on a card to scroll is not a hover; taps use click. */
const isHover = (event: PointerEvent) => event.pointerType !== 'touch';

/* ------------------------------------------------------------------ */
/* Cards                                                               */
/* ------------------------------------------------------------------ */

/** Static part of a card: never re-renders when the active card changes. */
const CardBody = memo(function CardBody({ category }: { category: Category }) {
  const Icon = categoryIcons[category.index];
  return (
    <>
      <span className="sk-ring" aria-hidden="true" />
      <header className="sk-head">
        <span className="sk-badge">
          <Icon aria-hidden="true" />
        </span>
        <h4>{category.name}</h4>
        <span className="sk-count">{pad(category.skills.length - 1)}</span>
      </header>
      <div className="sk-scene" aria-hidden="true">
        <Scene index={category.index} items={category.names} />
      </div>
      <ul className="sk-chips">
        {category.skills.map(({ name, icon: { Icon: Tech, color } }) => (
          <li key={name}>
            <span className="sk-chip-ic" style={{ color }}>
              <Tech aria-hidden="true" />
            </span>
            {name}
          </li>
        ))}
      </ul>
    </>
  );
});

const SkillCard = memo(function SkillCard({
  category,
  active,
  onActivate,
}: {
  category: Category;
  active: boolean;
  onActivate: (index: number) => void;
}) {
  const activate = () => onActivate(category.index);
  return (
    <article
      className="sk-card"
      data-card={category.index}
      data-active={active}
      tabIndex={0}
      style={accentStyle(category.index)}
      aria-label={category.name}
      onPointerEnter={(event) => isHover(event) && activate()}
      onFocus={activate}
      onClick={activate}
    >
      <CardBody category={category} />
    </article>
  );
});

/* ------------------------------------------------------------------ */
/* Orbit                                                               */
/* ------------------------------------------------------------------ */

const MAX_BADGES = 6;
const INNER = 3;

const OrbitTab = memo(function OrbitTab({
  category: { index, name },
  active,
  onSelect,
}: {
  category: Category;
  active: boolean;
  onSelect: (index: number) => void;
}) {
  const Icon = categoryIcons[index];
  return (
    <button
      type="button"
      role="tab"
      id={`orbit-tab-${index}`}
      className="orbit-tab"
      data-active={active}
      data-label={name}
      aria-label={name}
      aria-selected={active}
      aria-controls="orbit-panel"
      tabIndex={active ? 0 : -1}
      onClick={() => onSelect(index)}
      onPointerEnter={(event) => isHover(event) && onSelect(index)}
    >
      <Icon aria-hidden="true" />
    </button>
  );
});

function Orbit({
  activeIndex,
  onSelect,
  onTick,
}: {
  activeIndex: number;
  onSelect: (index: number) => void;
  onTick: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const coreIcon = useRef<HTMLSpanElement>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  /** Badges lag behind activeIndex so the old set can animate out first. */
  const [shown, setShown] = useState(activeIndex);
  const leaving = useRef(false);
  const CoreIcon = categoryIcons[activeIndex];

  // Old badges out, then swap the set.
  useEffect(() => {
    const root = rootRef.current;
    const old = root?.querySelectorAll('.obadge');
    if (shown === activeIndex) {
      // Back to the shown category mid-exit: bring its badges back.
      if (leaving.current && old?.length)
        gsap.to(old, { scale: 1, opacity: 1, duration: 0.25, overwrite: true });
      leaving.current = false;
      return;
    }
    if (!root || !old?.length || reduced) {
      setShown(activeIndex);
      return;
    }
    leaving.current = true;
    const tween = gsap.to(old, {
      scale: 0,
      opacity: 0,
      duration: 0.25,
      ease: 'back.in(1.7)',
      overwrite: true,
      onComplete: () => {
        leaving.current = false;
        setShown(activeIndex);
      },
    });
    return () => {
      tween.kill();
    };
  }, [activeIndex, shown, reduced]);

  // New badges in.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const badges = root.querySelectorAll('.obadge');
    if (reduced) {
      gsap.fromTo(
        badges,
        { scale: 1, opacity: 0 },
        { opacity: 1, duration: 0.2, overwrite: true },
      );
      return;
    }
    const tween = gsap.fromTo(
      badges,
      { scale: 0, opacity: 0 },
      {
        scale: 1,
        opacity: 1,
        duration: 0.45,
        stagger: 0.06,
        ease: 'back.out(1.6)',
        overwrite: true,
      },
    );
    return () => {
      tween.kill();
    };
  }, [shown, reduced]);

  // Core icon flip.
  useLayoutEffect(() => {
    const icon = coreIcon.current;
    if (!icon) return;
    if (reduced) {
      gsap.fromTo(icon, { opacity: 0 }, { opacity: 1, duration: 0.2 });
      return;
    }
    const tween = gsap.fromTo(
      icon,
      { rotateY: 90, opacity: 0 },
      { rotateY: 0, opacity: 1, duration: 0.4, ease: 'power2.out' },
    );
    return () => {
      tween.kill();
    };
  }, [activeIndex, reduced]);

  // Narrow screens scroll the tabs sideways: keep the active one in view.
  useEffect(() => {
    const list = tabList.current;
    const tab = list?.querySelectorAll<HTMLElement>('.orbit-tab')[activeIndex];
    if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
    list.scrollTo({
      left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [activeIndex, reduced]);

  // Pause the orbit while the panel is off-screen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(([entry]) =>
      root.toggleAttribute('data-offscreen', !entry.isIntersecting),
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const onKeyDown = useCallback(
    (event: KeyboardEvent) => {
      const last = categories.length - 1;
      let next = -1;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
        next = activeIndex === last ? 0 : activeIndex + 1;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
        next = activeIndex === 0 ? last : activeIndex - 1;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = last;
      if (next < 0) return;
      event.preventDefault();
      onSelect(next);
      const tabs = tabList.current?.querySelectorAll<HTMLElement>('.orbit-tab');
      tabs?.[next].focus({ preventScroll: true });
    },
    [activeIndex, onSelect],
  );

  const items = categories[shown].skills.slice(0, MAX_BADGES);
  const innerCount = Math.min(items.length, INNER);
  const outerCount = items.length - innerCount;

  return (
    <aside
      className="sk-orbit"
      ref={rootRef}
      data-active-category={activeIndex}
      style={accentStyle(activeIndex)}
    >
      <div
        className="orbit-stage"
        id="orbit-panel"
        role="tabpanel"
        aria-labelledby={`orbit-tab-${activeIndex}`}
      >
        <div className="orbit-grid" aria-hidden="true" />
        <div className="orbit-dots" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="orbit-ring orbit-ring-in" aria-hidden="true" />
        <div className="orbit-ring orbit-ring-out" aria-hidden="true" />
        <div className="orbit-glow" aria-hidden="true" />

        <div className="orbit-core" aria-hidden="true">
          <svg viewBox="-50 -50 100 100">
            <polygon points="0,-44 38,-22 38,22 0,44 -38,22 -38,-22" />
            <polygon points="0,-24 21,12 -21,12" />
            <polygon points="0,24 21,-12 -21,-12" />
            <path d="M0 -44V-24M38 -22L21 -12M38 22L21 12M0 44V24M-38 22L-21 12M-38 -22L-21 -12" />
          </svg>
          <span className="orbit-core-icon" ref={coreIcon}>
            <CoreIcon />
          </span>
        </div>

        <div
          className="orbit-spin orbit-spin-in"
          key={`in-${shown}`}
          data-orbit-category={shown}
        >
          {items.slice(0, innerCount).map((s, i) => (
            <OrbitBadge
              key={s.name}
              name={s.name}
              icon={s.icon}
              angle={(360 / innerCount) * i}
            />
          ))}
        </div>
        <div className="orbit-spin orbit-spin-out" key={`out-${shown}`}>
          {items.slice(innerCount).map((s, i) => (
            <OrbitBadge
              key={s.name}
              name={s.name}
              icon={s.icon}
              angle={(360 / outerCount) * i + 60}
            />
          ))}
        </div>
      </div>

      <p className="orbit-caption" aria-live="polite" aria-atomic="true">
        <span className="orbit-num">{pad(activeIndex)}</span>
        <span className="orbit-name" key={activeIndex}>
          {categories[activeIndex].name}
        </span>
        {/* This line is the autoplay clock: when it has filled, advance. */}
        <span
          className="orbit-progress"
          key={`progress-${activeIndex}`}
          aria-hidden="true"
          onAnimationEnd={onTick}
        />
      </p>

      <div
        className="orbit-tabs"
        ref={tabList}
        role="tablist"
        aria-label="Skill categories"
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
      >
        <span
          className="orbit-pill"
          aria-hidden="true"
          style={{ '--i': activeIndex } as CSSProperties}
        />
        {categories.map((c) => (
          <OrbitTab
            key={c.name}
            category={c}
            active={c.index === activeIndex}
            onSelect={onSelect}
          />
        ))}
      </div>
    </aside>
  );
}

function OrbitBadge({
  name,
  icon: { Icon, color },
  angle,
}: {
  name: string;
  icon: Category['skills'][number]['icon'];
  angle: number;
}) {
  return (
    <span
      className="orbit-slot"
      style={{ '--a': `${angle}deg` } as CSSProperties}
    >
      <span className="orbit-pivot">
        <span className="obadge" tabIndex={-1} style={{ color }}>
          <Icon aria-hidden="true" />
          <em>{name}</em>
        </span>
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Block                                                               */
/* ------------------------------------------------------------------ */

export default function SkillsShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const layoutRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const autoplay = useAutoplay(layoutRef, !reduced);

  const select = useCallback(
    (index: number) => {
      autoplay.interact();
      setActiveIndex(index);
    },
    [autoplay],
  );
  const tick = useCallback(() => {
    if (autoplay.playing())
      setActiveIndex((index) => (index + 1) % categories.length);
  }, [autoplay]);

  // Spotlight: one rAF with a stable callback, writing to one card only. The
  // card is measured once per hover or scroll, not on every move.
  const spot = useRef({
    raf: 0,
    x: 0,
    y: 0,
    el: null as HTMLElement | null,
    box: null as DOMRect | null,
  });
  const paintSpot = useCallback(() => {
    const s = spot.current;
    s.raf = 0;
    if (!s.el) return;
    s.box ??= s.el.getBoundingClientRect();
    s.el.style.setProperty('--mx', `${s.x - s.box.left}px`);
    s.el.style.setProperty('--my', `${s.y - s.box.top}px`);
  }, []);
  const onPointerMove = useCallback(
    (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || isLite()) return;
      const s = spot.current;
      const el = (event.target as HTMLElement).closest<HTMLElement>('.sk-card');
      if (el !== s.el) s.box = null;
      s.el = el;
      s.x = event.clientX;
      s.y = event.clientY;
      if (s.el && !s.raf) s.raf = requestAnimationFrame(paintSpot);
    },
    [paintSpot],
  );
  useEffect(() => {
    const s = spot.current;
    const layout = layoutRef.current;
    if (!layout) return;
    let timer = 0;
    let scrolling = false;
    const onScroll = () => {
      s.box = null;
      // The scenes and orbit hold still mid-scroll, which frees the main
      // thread for the scroll itself (40 to 58fps on a slow laptop).
      if (!scrolling) {
        scrolling = true;
        layout.toggleAttribute('data-scrolling', true);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        scrolling = false;
        layout.toggleAttribute('data-scrolling', false);
      }, 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  useEffect(() => () => cancelAnimationFrame(spot.current.raf), []);

  // Pause scenes of cards that are off-screen.
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries)
        e.target.toggleAttribute('data-offscreen', !e.isIntersecting);
    });
    grid.querySelectorAll('.sk-card').forEach((c) => observer.observe(c));
    return () => observer.disconnect();
  }, []);

  // Entrance: cards rise and fade in, then each card's chips.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || reduced) return;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray<HTMLElement>('.sk-card', grid);
      const chips = (card: HTMLElement) =>
        card.querySelectorAll('.sk-chips li');
      gsap.set(cards, { opacity: 0, y: 24 });
      gsap.set(grid.querySelectorAll('.sk-chips li'), { opacity: 0, y: 8 });
      ScrollTrigger.create({
        trigger: grid,
        start: 'clamp(top 85%)',
        once: true,
        onEnter: () => {
          const tl = gsap.timeline({
            onComplete: () => {
              gsap.set([cards, grid.querySelectorAll('.sk-chips li')], {
                clearProps: 'opacity,transform',
              });
              autoplay.start();
            },
          });
          cards.forEach((card, i) => {
            tl.to(
              card,
              { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' },
              i * 0.08,
            ).to(
              chips(card),
              {
                opacity: 1,
                y: 0,
                duration: 0.4,
                stagger: 0.04,
                ease: 'power3.out',
              },
              i * 0.08 + 0.25,
            );
          });
        },
      });
    }, grid);
    return () => ctx.revert();
  }, [reduced, autoplay]);

  return (
    <div className="sk-layout" ref={layoutRef}>
      <div
        className="sk-grid"
        ref={gridRef}
        data-active-index={activeIndex}
        onPointerMove={onPointerMove}
      >
        {categories.map((c) => (
          <SkillCard
            key={c.name}
            category={c}
            active={c.index === activeIndex}
            onActivate={select}
          />
        ))}
      </div>
      <Orbit activeIndex={activeIndex} onSelect={select} onTick={tick} />
    </div>
  );
}
