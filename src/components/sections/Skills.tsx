import { lazy, Suspense, useRef, useState } from 'react';
import type { IconType } from 'react-icons';
import {
  FiCloud,
  FiCode,
  FiDatabase,
  FiLayers,
  FiMonitor,
  FiPenTool,
  FiServer,
  FiTerminal,
  FiTrendingUp,
} from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import { useCan3D } from '../../hooks/useCan3D';
import { useInView } from '../../hooks/useInView';
import { usePageVisible } from '../../hooks/usePageVisible';
import Accent from '../Accent';
import { ArrowCircle } from '../Button';
import Container from '../Container';
import SectionHeader from '../SectionHeader';
import Glow from '../Glow';

const SkillsOrbit = lazy(() => import('../../three/SkillsOrbit'));

const serviceIcons: IconType[] = [FiCode, FiLayers, FiPenTool];
const groupIcons: IconType[] = [
  FiMonitor,
  FiServer,
  FiDatabase,
  FiCloud,
  FiTrendingUp,
  FiTerminal,
];

function OrbitPanel({
  activeIndex,
  onSelect,
}: {
  activeIndex: number;
  onSelect: (index: number) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, '200px');
  const visible = usePageVisible();
  const [seen, setSeen] = useState(false);
  if (inView && !seen) setSeen(true);
  const group = portfolio.skills[activeIndex];

  return (
    <div className="card skills-orbit" data-anim="right">
      <div className="orbit-stage" ref={stageRef} aria-hidden="true">
        {seen && (
          <Suspense fallback={null}>
            <SkillsOrbit
              count={portfolio.skills.length}
              activeIndex={activeIndex}
              active={inView && visible}
            />
          </Suspense>
        )}
      </div>
      <p className="orbit-caption" aria-live="polite">
        <span className="eyebrow">
          {String(activeIndex + 1).padStart(2, '0')}
        </span>
        {group.category}
      </p>
      <div className="orbit-badges" role="group" aria-label="Skill categories">
        {portfolio.skills.map((item, index) => {
          const Icon = groupIcons[index];
          return (
            <button
              type="button"
              key={item.category}
              className="badge"
              aria-label={item.category}
              aria-pressed={activeIndex === index}
              onPointerEnter={() => onSelect(index)}
              onFocus={() => onSelect(index)}
              onClick={() => onSelect(index)}
            >
              <Icon aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Skills() {
  const can3D = useCan3D();
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section
      className="section section-alt"
      id="skills"
      aria-labelledby="skills-title"
    >
      <Glow tone="red" at="top-right" />
      <Glow tone="teal" at="bottom-left" />
      <Container>
        <SectionHeader
          id="skills-title"
          number="02"
          eyebrow="Services & Skills"
          title="What I can"
          accent="do"
          intro="Services I offer, and the tools I use to deliver them."
        />
        <div className="service-grid">
          {portfolio.serviceCards.map((service, index) => {
            const Icon = serviceIcons[index];
            return (
              <article
                className="service-item"
                key={service.number}
                data-anim="up"
              >
                <div className="card service-card" data-tilt="8">
                  <div className="service-top">
                    <span className="icon-badge">
                      <Icon aria-hidden="true" />
                    </span>
                    <span className="service-number">{service.number}</span>
                  </div>
                  <h3>{service.title}</h3>
                  <p className="muted">{service.description}</p>
                  <a className="text-link card-action" href="#skills-grid">
                    View Details
                    <ArrowCircle />
                  </a>
                  <span className="tilt-glare" aria-hidden="true" />
                </div>
              </article>
            );
          })}
        </div>

        <div className="skills-content" id="skills-grid">
          <div className="sub-header">
            <h3 data-split>
              Skills <Accent>&amp;</Accent> Technology
            </h3>
          </div>
          <div className={`skills-layout${can3D ? ' with-orbit' : ''}`}>
            <div className="skills-groups">
              {portfolio.skills.map((group, index) => {
                const Icon = groupIcons[index];
                return (
                  <article
                    className={`card skill-group${can3D && activeIndex === index ? ' is-active' : ''}`}
                    key={group.category}
                    data-anim="up"
                    onPointerEnter={() => setActiveIndex(index)}
                  >
                    <div className="skill-head">
                      <span className="icon-badge icon-badge-sm">
                        <Icon aria-hidden="true" />
                      </span>
                      <h4>{group.category}</h4>
                    </div>
                    <ul className="chips">
                      {group.skills.map((skill) => (
                        <li key={skill}>{skill}</li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
            {can3D && (
              <OrbitPanel activeIndex={activeIndex} onSelect={setActiveIndex} />
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
