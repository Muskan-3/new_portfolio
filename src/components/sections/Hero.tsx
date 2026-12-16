import { useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react';
import { FiArrowUpRight, FiDownload } from 'react-icons/fi';
import VanillaTilt from 'vanilla-tilt';
import { portfolio } from '../../data/portfolio';
import { gsap, SplitText } from '../../lib/gsap';
import { avifSrcSet, publicAssetPath } from '../../lib/assets';
import { onLite } from '../../lib/lite';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import Accent from '../Accent';
import { ButtonLink } from '../Button';
import Container from '../Container';
import Counter from '../Counter';

/** vanilla-tilt stores its instance on the element it is attached to. */
type TiltElement = HTMLElement & { vanillaTilt?: { destroy(): void } };

const base = import.meta.env.BASE_URL;
const image = (name: string) => publicAssetPath(`images/${name}`, base);
const intro =
  'I build fast, user-friendly websites and cloud-ready backends for small businesses and startups.';

/** "HELLO! I'M MUSKAN" is split around the waving hand. */
const [greeting, ...nameWords] = portfolio.heroEyebrow.split(' ');

/**
 * Hero. The entrance and the scroll scrub are built once per mount inside a
 * gsap.context, so StrictMode's second mount reverts the first cleanly and the
 * section is rendered (and animated) exactly once.
 */
export default function Hero({ ready }: { ready: boolean }) {
  const rootRef = useRef<HTMLElement>(null);
  const circleRef = useRef<HTMLAnchorElement>(null);
  const entrance = useRef<gsap.core.Timeline | null>(null);
  const headline = useRef<gsap.core.Timeline | null>(null);
  const readyRef = useRef(ready);
  readyRef.current = ready;
  const reducedMotion = useReducedMotion();

  // Entrance: built (and so hidden) before first paint, played on `ready`.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const q = gsap.utils.selector(root);
    let cancelled = false;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true });
      const fades = [
        ...q('.hero-left'),
        ...q('.hero-stats .stat'),
        ...q('.hero-cta'),
      ];
      const art = [...q('.hero-stage'), ...q('.hero-shape')];
      if (reducedMotion) {
        tl.from(
          [...q('.hero-eyebrow'), ...q('.hero-title'), ...fades, ...art],
          { opacity: 0, duration: 0.5, stagger: 0.08, ease: 'none' },
        );
      } else {
        // The headline stays hidden until it is split, which waits for the
        // fonts so the letters are measured in their final face.
        gsap.set(q('.hero-title'), { opacity: 0 });
        document.fonts.ready.then(() => {
          if (cancelled) return;
          ctx.add(() => {
            const split = SplitText.create(q('.hero-title'), {
              type: 'words,chars',
            });
            gsap.set(q('.hero-title'), { opacity: 1 });
            const letters = gsap.timeline({ paused: true }).from(split.chars, {
              opacity: 0,
              x: () => gsap.utils.random(20, 40),
              duration: 0.8,
              ease: 'back.out',
              stagger: 0.05,
            });
            headline.current = letters;
            if (readyRef.current) letters.play();
          });
        });
        tl.from(q('.hero-eyebrow'), { y: 30, opacity: 0, duration: 0.6 }, 0.2)
          .from(art, { opacity: 0, duration: 1 }, 0.4)
          .from(
            fades,
            { y: 30, opacity: 0, duration: 0.6, stagger: 0.15 },
            0.9,
          );
      }
      entrance.current = tl;
    }, root);
    return () => {
      cancelled = true;
      ctx.revert();
      entrance.current = null;
      headline.current = null;
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (!ready) return;
    entrance.current?.play();
    headline.current?.play();
  }, [ready, reducedMotion]);

  // One scrubbed timeline, no pinning, from tablet width up.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mm = gsap.matchMedia();
    mm.add(
      '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
      () => {
        const q = gsap.utils.selector(root);
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: root,
            start: 'center center',
            end: '+=100%',
            scrub: true,
          },
        });
        // Lite mode: the art stays where the entrance left it.
        const stopLite = onLite(() => {
          tl.scrollTrigger?.kill();
          tl.kill();
        });
        tl.fromTo(
          q('.hero-teal'),
          { scale: 1, rotation: -39.28 },
          { scale: 1.2, rotation: -30, duration: 4 },
        )
          .to(q('.hero-thumb'), { y: 120, duration: 4 }, '<')
          .to(q('.hero-shape-one'), { y: 240, duration: 4 }, '<')
          .to(q('.hero-shape-two'), { y: 500, duration: 4 }, '<');
        return stopLite;
      },
    );
    return () => mm.revert();
  }, []);

  // "View My Works" tilts with vanilla-tilt on mouse devices.
  useEffect(() => {
    const circle = circleRef.current;
    const fine = window.matchMedia(
      '(hover: hover) and (pointer: fine)',
    ).matches;
    if (!circle || !fine || reducedMotion) return;
    VanillaTilt.init(circle, { max: 25, speed: 3000, perspective: 200 });
    return () => (circle as TiltElement).vanillaTilt?.destroy();
  }, [reducedMotion]);

  // The red fill spreads from where the pointer enters and leaves.
  const ripple = (event: PointerEvent<HTMLAnchorElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      '--rx',
      `${event.clientX - box.left}px`,
    );
    event.currentTarget.style.setProperty(
      '--ry',
      `${event.clientY - box.top}px`,
    );
  };

  return (
    <section
      className="hero"
      id="home"
      aria-labelledby="hero-title"
      ref={rootRef}
    >
      <Container className="hero-inner">
        <div className="hero-intro">
          <p className="eyebrow hero-eyebrow">
            {greeting}
            <span className="wave" aria-hidden="true">
              👋
            </span>
            {nameWords.join(' ')}
          </p>
          <h1 className="hero-title" id="hero-title">
            <span>
              Crafting <Accent>Beautiful</Accent>
            </span>{' '}
            <span>Web Experiences</span>
          </h1>
        </div>

        <div className="hero-stage">
          <div className="hero-teal" aria-hidden="true" />
          <div className="hero-thumb">
            <picture>
              {/* sizes and widths mirror the preload in index.html */}
              <source
                srcSet={avifSrcSet('portrait-cutout', [480, 720, 1008], base)}
                sizes="(max-width: 1024px) min(80vw, 420px), min(35vw, 580px)"
                type="image/avif"
              />
              <img
                src={image('portrait-cutout.webp')}
                alt={`Portrait of ${portfolio.name}`}
                width="1008"
                height="1016"
                {...({ fetchpriority: 'high' } as Record<string, string>)}
              />
            </picture>
          </div>
        </div>

        <div className="hero-row">
          <div className="hero-left">
            <p className="hero-label">{portfolio.hireHeading}</p>
            <p className="hero-text">{intro}</p>
            <a
              className="work-circle"
              href="#projects"
              ref={circleRef}
              onPointerEnter={ripple}
              onPointerLeave={ripple}
            >
              <FiArrowUpRight aria-hidden="true" />
              <span>View My Works</span>
            </a>
          </div>

          <div className="hero-right">
            <div
              className="hero-stats"
              role="group"
              aria-label="Portfolio statistics"
            >
              {portfolio.stats.map((stat, index) => (
                <Counter
                  key={stat.label}
                  {...stat}
                  run={ready}
                  delay={0.9 + index * 0.15}
                />
              ))}
            </div>
            <div className="hero-cta">
              <ButtonLink href="#contact" label="HIRE ME!" chars />
              <ButtonLink
                href={publicAssetPath(portfolio.contact.resumeFile, base)}
                download={portfolio.contact.resumeFile}
                variant="teal"
                label="DOWNLOAD CV"
                chars
                icon={<FiDownload aria-hidden="true" />}
              />
            </div>
          </div>
        </div>
      </Container>

      <div className="hero-shape hero-shape-one" aria-hidden="true">
        <picture>
          <source
            srcSet={avifSrcSet('torus-cutout', [130, 260], base)}
            sizes="130px"
            type="image/avif"
          />
          <img
            src={image('torus-cutout.webp')}
            alt=""
            width="394"
            height="394"
            decoding="async"
          />
        </picture>
      </div>
      <div className="hero-shape hero-shape-two" aria-hidden="true">
        <picture>
          <source
            srcSet={avifSrcSet('blob-cutout', [130, 260], base)}
            sizes="112px"
            type="image/avif"
          />
          <img
            src={image('blob-cutout.webp')}
            alt=""
            width="382"
            height="394"
            decoding="async"
          />
        </picture>
      </div>
    </section>
  );
}
