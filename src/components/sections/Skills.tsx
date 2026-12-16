import type { IconType } from 'react-icons';
import { FiCode, FiLayers, FiPenTool } from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import Accent from '../Accent';
import { ArrowCircle } from '../Button';
import Container from '../Container';
import SectionHeader from '../SectionHeader';
import Glow from '../Glow';
import SkillsShowcase from '../skills/SkillsShowcase';

const serviceIcons: IconType[] = [FiCode, FiLayers, FiPenTool];

export default function Skills() {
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
          <SkillsShowcase />
        </div>
      </Container>
    </section>
  );
}
