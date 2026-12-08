import { useEffect, useRef } from 'react';
import { FiBookOpen, FiBriefcase } from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import { gsap } from '../../lib/gsap';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import Container from '../Container';
import SectionHeader from '../SectionHeader';
import Glow from '../Glow';

export default function Experience() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();

  // The line fills with scroll; each node lights up as the fill reaches it.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (reducedMotion) {
      section.classList.add('timelines-static');
      return () => section.classList.remove('timelines-static');
    }
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.timeline', section).forEach((line) => {
        gsap.fromTo(
          line.querySelector('.timeline-fill'),
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: line,
              start: 'top 60%',
              end: 'bottom 60%',
              scrub: 1,
            },
          },
        );
        line.querySelectorAll<HTMLElement>('.timeline-item').forEach((item) => {
          gsap.to(item, {
            scrollTrigger: {
              trigger: item,
              start: 'top+=28 60%',
              toggleClass: 'is-active',
            },
          });
        });
      });
    }, section);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      className="section"
      id="experience"
      ref={sectionRef}
      aria-labelledby="experience-title"
    >
      <Glow tone="red" at="top-left" />
      <Glow tone="blue" at="bottom-right" />
      <Container>
        <SectionHeader
          id="experience-title"
          number="03"
          eyebrow="Experience & Education"
          title="Work that moves"
          accent="forward"
          intro="The roles and study that shaped how I design, build and ship."
        />
        <div className="grid-12 timeline-layout">
          <div className="timeline-column">
            <h3 className="timeline-heading">
              <span className="icon-badge icon-badge-sm">
                <FiBriefcase aria-hidden="true" />
              </span>
              Experience
            </h3>
            <div className="timeline">
              <span className="timeline-fill" aria-hidden="true" />
              <ol className="timeline-list">
                {portfolio.experience.map((item) => (
                  <li
                    className="timeline-item"
                    key={`${item.company}-${item.role}`}
                  >
                    <span className="timeline-node" aria-hidden="true" />
                    <div className="card" data-anim="up">
                      <p className="timeline-period">{item.period}</p>
                      <h4>{item.role}</h4>
                      <p className="timeline-company">{item.company}</p>
                      <p className="muted">{item.details}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
          <div className="timeline-column">
            <h3 className="timeline-heading">
              <span className="icon-badge icon-badge-sm">
                <FiBookOpen aria-hidden="true" />
              </span>
              Education
            </h3>
            <div className="timeline">
              <span className="timeline-fill" aria-hidden="true" />
              <ol className="timeline-list">
                <li className="timeline-item">
                  <span className="timeline-node" aria-hidden="true" />
                  <div className="card" data-anim="up">
                    <p className="timeline-period">B.Tech · In progress</p>
                    <h4>{portfolio.education}</h4>
                    <p className="muted">{portfolio.contact.availability}</p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
