import { lazy, Suspense, useRef } from 'react';
import { FiArrowUpRight, FiDownload } from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import { useCan3D } from '../../hooks/useCan3D';
import { useInView } from '../../hooks/useInView';
import { usePageVisible } from '../../hooks/usePageVisible';
import { publicAssetPath } from '../../lib/assets';
import { ButtonLink } from '../Button';
import Container from '../Container';
import Counter from '../Counter';

const HeroScene = lazy(() => import('../../three/HeroScene'));

const base = import.meta.env.BASE_URL;
const portrait = publicAssetPath(portfolio.portrait, base);
const portraitWebp = portrait.replace(/\.(png|jpe?g)$/i, '.webp');
// React 18 only knows the lowercase attribute.
const highPriority = { fetchpriority: 'high' } as Record<string, string>;
const roleLine = [portfolio.role, ...portfolio.status].join(' · ');

export default function Hero({ ready }: { ready: boolean }) {
  const heroRef = useRef<HTMLElement>(null);
  const leftArt = useRef<HTMLDivElement>(null);
  const rightArt = useRef<HTMLDivElement>(null);
  const can3D = useCan3D();
  const inView = useInView(heroRef);
  const pageVisible = usePageVisible();

  return (
    <section
      className={`hero${can3D ? ' has-3d' : ''}`}
      id="home"
      aria-labelledby="hero-title"
      ref={heroRef}
    >
      {can3D && (
        <div className="hero-canvas" aria-hidden="true">
          <Suspense fallback={null}>
            <HeroScene
              anchors={[leftArt, rightArt]}
              active={inView && pageVisible}
              heroRef={heroRef}
            />
          </Suspense>
        </div>
      )}
      <Container className="hero-inner">
        <div className="hero-head">
          <div className="hero-art hero-art-left" aria-hidden="true">
            <div ref={leftArt} data-intro="art">
              <span className="art-torus" />
            </div>
          </div>
          <div className="hero-title">
            <p className="eyebrow hero-eyebrow" data-intro="eyebrow">
              {portfolio.heroEyebrow}
              <span className="wave" aria-hidden="true">
                👋
              </span>
            </p>
            <h1 id="hero-title" data-intro="title">
              <span>
                Crafting <em>Beautiful</em>
              </span>{' '}
              <span>Web Experiences</span>
            </h1>
          </div>
          <div className="hero-art hero-art-right" aria-hidden="true">
            <div ref={rightArt} data-intro="art">
              <span className="art-blob" />
            </div>
          </div>
        </div>

        <div className="hero-body">
          <div className="hero-hire" data-intro="left">
            <h2>{portfolio.hireHeading}</h2>
            <p>
              I build fast, user-friendly websites and cloud-ready backends for
              small businesses and startups.
            </p>
            <p className="hero-role">{roleLine}</p>
            <a className="work-circle" href="#projects" data-magnetic="0.35">
              <FiArrowUpRight aria-hidden="true" />
              <span>
                View My
                <br />
                Works
              </span>
            </a>
          </div>

          <div className="hero-stage" data-intro="stage">
            <div className="portrait-disc">
              <svg
                className="portrait-shape"
                viewBox="0 0 500 500"
                aria-hidden="true"
                focusable="false"
              >
                <defs>
                  <linearGradient
                    id="band-fade"
                    gradientUnits="userSpaceOnUse"
                    x1="0"
                    y1="250"
                    x2="0"
                    y2="760"
                  >
                    <stop offset="0" stopColor="var(--teal-shape)" />
                    <stop offset="0.55" stopColor="var(--teal-shape)" />
                    <stop
                      offset="1"
                      stopColor="var(--teal-shape)"
                      stopOpacity="0"
                    />
                  </linearGradient>
                </defs>
                {/* Circle whose right side runs on as a diagonal band. */}
                <path
                  fill="url(#band-fade)"
                  d="M250 0A250 250 0 0 1 492.6 189.5L590 740H350L250 500A250 250 0 0 1 250 0Z"
                />
              </svg>
              {/* TODO: with a transparent PNG cutout of the portrait, drop the
                  circular mask (.portrait-photo border-radius) in hero.css. */}
              <picture className="portrait-photo">
                <source srcSet={portraitWebp} type="image/webp" />
                <img
                  src={portrait}
                  alt={`Portrait of ${portfolio.name}`}
                  width="1200"
                  height="1500"
                  {...highPriority}
                />
              </picture>
            </div>
          </div>

          <div className="hero-aside" data-intro="right">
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
                  delay={1.7 + index * 0.15}
                />
              ))}
            </div>
            <div className="hero-cta">
              <ButtonLink href="#contact" label="HIRE ME" data-magnetic="0.2" />
              <ButtonLink
                href={publicAssetPath(portfolio.contact.resumeFile, base)}
                download={portfolio.contact.resumeFile}
                variant="teal"
                label="DOWNLOAD CV"
                icon={<FiDownload aria-hidden="true" />}
              />
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
