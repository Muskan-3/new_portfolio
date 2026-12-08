import { lazy, Suspense, useRef } from 'react';
import { FiArrowUpRight, FiDownload } from 'react-icons/fi';
import { MdWavingHand } from 'react-icons/md';
import { portfolio } from '../../data/portfolio';
import { useCan3D } from '../../hooks/useCan3D';
import { useInView } from '../../hooks/useInView';
import { publicAssetPath } from '../../lib/assets';
import Container from '../Container';
import Counter from '../Counter';

const HeroScene = lazy(() => import('../../three/HeroScene'));

const roleLine = [portfolio.role, ...portfolio.status].join(' · ');

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const leftArt = useRef<HTMLDivElement>(null);
  const rightArt = useRef<HTMLDivElement>(null);
  const can3D = useCan3D();
  const inView = useInView(heroRef);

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
            <HeroScene anchors={[leftArt, rightArt]} active={inView} />
          </Suspense>
        </div>
      )}
      <Container className="hero-inner">
        <div className="hero-head">
          <div className="hero-art hero-art-left" aria-hidden="true">
            <div ref={leftArt}>
              <span className="art-torus" />
            </div>
          </div>
          <div className="hero-title">
            <p className="eyebrow">
              {portfolio.heroEyebrow} <MdWavingHand aria-hidden="true" />
            </p>
            <h1 id="hero-title">
              <span>
                Crafting <em>Beautiful</em>
              </span>{' '}
              <span>Web Experiences</span>
            </h1>
          </div>
          <div className="hero-art hero-art-right" aria-hidden="true">
            <div ref={rightArt}>
              <span className="art-swirl" />
            </div>
          </div>
        </div>

        <div className="hero-grid">
          <div className="hero-hire">
            <h2>{portfolio.hireHeading}</h2>
            <p>
              I build fast, user-friendly websites and cloud-ready backends for
              small businesses and startups.
            </p>
            <p className="hero-role">{roleLine}</p>
            <a className="hero-work-link" href="#projects" data-magnetic>
              <FiArrowUpRight aria-hidden="true" />
              <span>
                View My
                <br />
                Works
              </span>
            </a>
          </div>

          <div className="hero-stage">
            <svg
              className="hero-shape"
              viewBox="0 0 500 500"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient
                  id="hero-teal"
                  gradientUnits="userSpaceOnUse"
                  x1="250"
                  y1="0"
                  x2="250"
                  y2="700"
                >
                  <stop offset="0" stopColor="#00bc91" />
                  <stop offset="0.65" stopColor="#00bc91" />
                  <stop offset="1" stopColor="#00bc91" stopOpacity="0.2" />
                </linearGradient>
              </defs>
              {/* Circle whose right side runs on as a slanted band. */}
              <path
                fill="url(#hero-teal)"
                d="M250 0A250 250 0 0 1 492.6 189.5L620 700H270L250 500A250 250 0 0 1 250 0Z"
              />
            </svg>
            <figure className="hero-portrait">
              {/* TODO: replace public/profile.png with a transparent PNG cutout
                  (at least 1000px tall), then drop the arch mask in hero.css. */}
              <img
                src={publicAssetPath(
                  portfolio.portrait,
                  import.meta.env.BASE_URL,
                )}
                alt={portfolio.name}
                width="480"
                height="480"
              />
            </figure>
          </div>

          <div className="hero-aside">
            <div
              className="hero-stats"
              role="group"
              aria-label="Portfolio statistics"
            >
              {portfolio.stats.map((stat) => (
                <Counter key={stat.label} {...stat} />
              ))}
            </div>
            <div className="hero-cta">
              <a className="btn btn-primary" href="#contact" data-magnetic>
                HIRE ME
              </a>
              <a
                className="btn btn-outline"
                href={publicAssetPath(
                  portfolio.contact.resumeFile,
                  import.meta.env.BASE_URL,
                )}
                download={portfolio.contact.resumeFile}
              >
                DOWNLOAD CV <FiDownload aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
