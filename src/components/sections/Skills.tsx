import { lazy, Suspense, useRef, useState } from 'react';
import { FiArrowUpRight, FiCode, FiLayers, FiPenTool } from 'react-icons/fi';
import type { IconType } from 'react-icons';
import { portfolio } from '../../data/portfolio';
import { useCan3D } from '../../hooks/useCan3D';
import { useInView } from '../../hooks/useInView';
import Container from '../Container';
import SectionHeader from '../SectionHeader';

const SkillsOrbit = lazy(() => import('../../three/SkillsOrbit'));

const serviceIcons: Record<
  (typeof portfolio.serviceCards)[number]['number'],
  IconType
> = {
  '01': FiCode,
  '02': FiLayers,
  '03': FiPenTool,
};

function OrbitPanel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, '200px');
  const [seen, setSeen] = useState(false);
  if (inView && !seen) setSeen(true);

  return (
    <div
      className="card skills-orbit"
      role="group"
      aria-label="Interactive skill orbit"
    >
      <div className="orbit-stage" ref={stageRef} aria-hidden="true">
        {seen && (
          <Suspense fallback={null}>
            <SkillsOrbit
              count={portfolio.skills.length}
              activeIndex={activeIndex}
              active={inView}
            />
          </Suspense>
        )}
      </div>
      <p className="orbit-caption" aria-live="polite">
        {portfolio.skills[activeIndex].category}
      </p>
      <div className="orbit-buttons">
        {portfolio.skills.map((group, index) => (
          <button
            type="button"
            key={group.category}
            aria-label={`${group.skills[0]}, ${group.category}`}
            aria-pressed={activeIndex === index}
            onPointerEnter={() => setActiveIndex(index)}
            onFocus={() => setActiveIndex(index)}
            onClick={() => setActiveIndex(index)}
          >
            {group.skills[0]}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Skills() {
  const can3D = useCan3D();

  return (
    <section className="section glow-red" id="skills">
      <Container>
        <SectionHeader
          eyebrow="Services & skills"
          title="What I can"
          accent="do"
        />
        <div className="service-grid">
          {portfolio.serviceCards.map((service) => {
            const Icon = serviceIcons[service.number];
            return (
              <article
                className="service-item"
                key={service.number}
                data-reveal
              >
                <div className="card service-card">
                  <div className="service-top">
                    <Icon className="service-icon" aria-hidden="true" />
                    <span className="service-number">{service.number}</span>
                  </div>
                  <h3>{service.title}</h3>
                  <p className="muted">{service.description}</p>
                  <a className="text-link card-action" href="#skills-grid">
                    View Details
                    <span className="btn-circle" aria-hidden="true">
                      <FiArrowUpRight />
                    </span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <div className="skills-content" id="skills-grid">
          <div className="sub-header">
            <p className="eyebrow">Tools of the trade</p>
            <h3>Skills And Technology</h3>
          </div>
          <div className={`skills-layout${can3D ? ' with-orbit' : ''}`}>
            <div className="skills-groups">
              {portfolio.skills.map((group) => (
                <article
                  className="card skill-group"
                  key={group.category}
                  data-reveal
                >
                  <h4>{group.category}</h4>
                  <ul className="chips">
                    {group.skills.map((skill) => (
                      <li key={skill}>{skill}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            {can3D && <OrbitPanel />}
          </div>
        </div>
      </Container>
    </section>
  );
}
