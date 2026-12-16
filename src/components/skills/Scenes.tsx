import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Tiny looping scenes. Pure CSS/SVG; the card pauses them off-screen. */

function Frontend() {
  return (
    <div className="sc sc-fe">
      <i style={{ background: 'var(--red)' }} />
      <i style={{ background: 'var(--fg)' }} />
      <i style={{ background: 'var(--teal)' }} />
      <b />
    </div>
  );
}

function Backend() {
  return (
    <svg className="sc sc-be" viewBox="0 0 200 60">
      <line x1="30" y1="30" x2="170" y2="30" />
      <circle className="ring ring-l" cx="30" cy="30" r="9" />
      <circle className="ring ring-r" cx="170" cy="30" r="9" />
      <circle className="node" cx="30" cy="30" r="9" />
      <circle className="node" cx="170" cy="30" r="9" />
      <circle className="pkt pkt-a" cx="30" cy="30" r="4" />
      <circle className="pkt pkt-b" cx="30" cy="30" r="4" />
    </svg>
  );
}

function Database() {
  return (
    <div className="sc sc-db">
      <i />
      <i />
      <i />
    </div>
  );
}

function Cloud() {
  return (
    <svg className="sc sc-cl" viewBox="0 0 200 70">
      <path d="M62 56a16 16 0 0 1-2-31.9A24 24 0 0 1 106 18a20 20 0 0 1 32 16 14 14 0 0 1-2 22Z" />
      <circle cx="84" cy="56" r="2.5" />
      <circle cx="102" cy="56" r="2.5" />
      <circle cx="120" cy="56" r="2.5" />
    </svg>
  );
}

function Marketing() {
  return (
    <svg className="sc sc-mk" viewBox="0 0 200 70">
      <polyline
        pathLength={200}
        points="10,58 45,44 75,50 110,28 145,34 188,10"
      />
      <circle cx="188" cy="10" r="4" />
    </svg>
  );
}

/** Swaps through the languages from the data every 1.4s. */
function Languages({ items }: { items: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  // Widest token sets the box width, so swapping never shifts layout.
  const longest = Math.max(...items.map((item) => item.length));

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || items.length < 2) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (entry.isIntersecting)
        timer = window.setInterval(
          () => setIndex((i) => (i + 1) % items.length),
          1400,
        );
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [reduced, items.length]);

  return (
    <div
      className="sc sc-lg"
      ref={ref}
      style={{ '--len': longest } as CSSProperties}
    >
      <span key={index}>{items[index]}</span>
    </div>
  );
}

function SceneBase({ index, items }: { index: number; items: string[] }) {
  switch (index) {
    case 0:
      return <Frontend />;
    case 1:
      return <Backend />;
    case 2:
      return <Database />;
    case 3:
      return <Cloud />;
    case 4:
      return <Marketing />;
    default:
      return <Languages items={items} />;
  }
}

export const Scene = memo(SceneBase);
