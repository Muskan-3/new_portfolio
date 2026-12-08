import { useEffect, useRef } from 'react';
import { portfolio } from '../../data/portfolio';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';

/** Full-width red marquee; slows right down while hovered. */
export default function Ticker() {
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const track = trackRef.current;
    if (!track || reducedMotion) return;
    const loop = gsap.to(track, {
      xPercent: -50,
      duration: 32,
      ease: 'none',
      repeat: -1,
    });
    const slow = () => gsap.to(loop, { timeScale: 0.15, duration: 0.6 });
    const resume = () => gsap.to(loop, { timeScale: 1, duration: 0.6 });
    const section = track.closest('section');
    section?.addEventListener('pointerenter', slow);
    section?.addEventListener('pointerleave', resume);
    return () => {
      section?.removeEventListener('pointerenter', slow);
      section?.removeEventListener('pointerleave', resume);
      loop.kill();
      gsap.set(track, { clearProps: 'transform' });
    };
  }, [reducedMotion]);

  // Repeat the list so one half is always wider than the widest screen.
  const words = [...portfolio.tickerServices, ...portfolio.tickerServices];

  return (
    <section className="ticker" aria-label="Services">
      <ul className="sr-only">
        {portfolio.tickerServices.map((service) => (
          <li key={service}>{service}</li>
        ))}
      </ul>
      <div className="ticker-track" ref={trackRef} aria-hidden="true">
        {[0, 1].map((copy) => (
          <div className="ticker-group" key={copy}>
            {words.map((service, index) => (
              <span
                className={`ticker-item${index % 2 ? ' is-outline' : ''}`}
                key={`${service}-${index}`}
              >
                {service}
                <i className="ticker-dash" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
