import { useCallback, useEffect, useRef, useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import Container from '../Container';
import Glow from '../Glow';
import SectionHeader from '../SectionHeader';
import ProjectBrowser from '../projects/ProjectBrowser';
import ProjectInfo from '../projects/ProjectInfo';
import ProjectSelector from '../projects/ProjectSelector';
import { items, SHOT_SIZES } from '../projects/projectItems';

const total = items.length;
const AUTOPLAY_MS = 9000;
const pad = (n: number) => String(n).padStart(2, '0');

export default function Projects() {
  const mobile = useMediaQuery('(max-width: 767.98px)');
  const reducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false); // pointer or focus inside the stage
  const [manual, setManual] = useState(false); // autoplay ends for good
  const [seenHover, setSeenHover] = useState(false);
  const [switched, setSwitched] = useState(false);
  const preloaded = useRef<HTMLImageElement[]>([]);

  const select = useCallback((index: number, byUser: boolean) => {
    if (byUser) setManual(true);
    setSwitched(true);
    setActive(((index % total) + total) % total);
  }, []);
  const step = useCallback((by: number) => {
    setManual(true);
    setSwitched(true);
    setActive((current) => (current + by + total) % total);
  }, []);
  const onFirstHover = useCallback(() => setSeenHover(true), []);

  // Which part of the page the stage is in.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: mobile ? 0.15 : 0.35 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [mobile]);

  // Left / right arrows, while the stage is on screen.
  useEffect(() => {
    if (!inView) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]'))
        return;
      step(event.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inView, step]);

  // Swipe to switch (phones). Taps and vertical drags are left alone.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !mobile) return;
    let x = 0;
    let y = 0;
    let tracking = false;
    const start = (event: TouchEvent) => {
      tracking = !(event.target as HTMLElement).closest('.pj-selector');
      x = event.touches[0].clientX;
      y = event.touches[0].clientY;
    };
    const end = (event: TouchEvent) => {
      if (!tracking) return;
      tracking = false;
      const dx = event.changedTouches[0].clientX - x;
      const dy = event.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5)
        step(dx < 0 ? 1 : -1);
    };
    stage.addEventListener('touchstart', start, { passive: true });
    stage.addEventListener('touchend', end, { passive: true });
    return () => {
      stage.removeEventListener('touchstart', start);
      stage.removeEventListener('touchend', end);
    };
  }, [mobile, step]);

  // Autoplay: every 9s while on screen; paused by hover or focus; ended by
  // the first manual choice. Off for reduced motion.
  useEffect(() => {
    if (reducedMotion || manual || held || !inView) return;
    const id = window.setTimeout(() => {
      setSwitched(true);
      setActive((current) => (current + 1) % total);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [active, reducedMotion, manual, held, inView]);

  // Warm the cache for the next and previous screenshots.
  useEffect(() => {
    preloaded.current = [1, total - 1].flatMap((by) => {
      const shot = items[(active + by) % total].shot;
      if (!shot) return [];
      const img = new Image();
      img.sizes = SHOT_SIZES;
      img.decoding = 'async';
      img.srcset = shot.srcSet;
      img.src = shot.src;
      return [img];
    });
  }, [active]);

  const current = items[active];

  return (
    <section
      className="section section-alt"
      id="projects"
      aria-labelledby="projects-title"
    >
      <Glow tone="teal" at="top-right" />
      <Glow tone="red" at="bottom-left" />
      <Container>
        <SectionHeader
          id="projects-title"
          number="04"
          eyebrow={`Projects / ${pad(total)}`}
          title="Made with"
          accent="intention"
          intro="Websites and experiences built across different ideas, industries, and teams."
        />
        <div
          className="pj-stage"
          ref={stageRef}
          data-anim="up"
          data-switched={switched || undefined}
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setHeld(false);
          }}
        >
          <div className="pj-left">
            <ProjectBrowser
              activeIndex={active}
              mobile={mobile}
              reducedMotion={reducedMotion}
              onFirstHover={onFirstHover}
            />
            <p
              className="pj-hint pj-hint-frame"
              data-hidden={(!mobile && seenHover) || undefined}
            >
              {reducedMotion
                ? 'Static preview'
                : mobile
                  ? 'Tap the preview to pause'
                  : 'Hover to scroll the page'}
            </p>
          </div>
          <div className="pj-right">
            <ProjectInfo activeIndex={active} reducedMotion={reducedMotion} />
            <ProjectSelector
              activeIndex={active}
              onSelect={(index) => select(index, true)}
            />
            <p className="pj-hint">
              {mobile
                ? 'Swipe or tap a number to switch projects'
                : 'Click a number or use the ← → keys'}
            </p>
          </div>
          <p className="sr-only" aria-live="polite">
            {`Project ${active + 1} of ${total}: ${current.title}`}
          </p>
        </div>
      </Container>
    </section>
  );
}
