import { useEffect, useRef } from 'react';
import { portfolio } from '../../data/portfolio';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import Container from '../Container';
import SectionHeader from '../SectionHeader';

export default function Experience() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const timelines = Array.from(
      section.querySelectorAll<HTMLElement>('.timeline'),
    );
    const items = section.querySelectorAll<HTMLElement>('.timeline-item');

    if (reducedMotion) {
      timelines.forEach((timeline) =>
        timeline.style.setProperty('--line-progress', '100%'),
      );
      items.forEach((item) => item.classList.add('is-active'));
      return;
    }

    const animations = timelines.map((timeline) =>
      gsap.to(timeline, {
        '--line-progress': '100%',
        ease: 'none',
        scrollTrigger: {
          trigger: timeline,
          start: 'top 72%',
          end: 'bottom 60%',
          scrub: true,
        },
      }),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-active');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.35 },
    );
    items.forEach((item) => observer.observe(item));

    return () => {
      observer.disconnect();
      animations.forEach((animation) => {
        animation.scrollTrigger?.kill();
        animation.kill();
      });
    };
  }, [reducedMotion]);

  return (
    <section className="section glow-red" id="experience" ref={sectionRef}>
      <Container>
        <SectionHeader
          eyebrow="Experience & education"
          title="Work that moves"
          accent="forward"
        />
        <div className="grid-12 timeline-layout">
          <div className="timeline-column">
            <h3>Experience</h3>
            <ol className="timeline">
              {portfolio.experience.map((item) => (
                <li
                  className="timeline-item"
                  key={`${item.company}-${item.role}`}
                  data-reveal
                >
                  <span className="timeline-node" aria-hidden="true" />
                  <div className="card">
                    <p className="timeline-period">{item.period}</p>
                    <h4>{item.role}</h4>
                    <p className="timeline-company">{item.company}</p>
                    <p className="muted">{item.details}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="timeline-column">
            <h3>Education</h3>
            <ol className="timeline">
              <li className="timeline-item" data-reveal>
                <span className="timeline-node" aria-hidden="true" />
                <div className="card">
                  <p className="timeline-period">Education</p>
                  <h4>{portfolio.education}</h4>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
}
