import {
  FiArrowUpRight,
  FiDownload,
  FiGithub,
  FiLinkedin,
} from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import { publicAssetPath } from '../../lib/assets';
import Container from '../Container';
import SectionHeader from '../SectionHeader';

export default function About() {
  return (
    <section className="section glow-teal" id="about">
      <Container>
        <SectionHeader
          eyebrow="A little about me"
          title="About"
          accent="Muskan"
        />
        <div className="grid-12 about-layout">
          <div className="about-main" data-reveal>
            <div className="about-copy">
              {portfolio.about.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="button-row">
              {portfolio.contact.socials.map((social) => (
                <a
                  className="btn btn-outline"
                  href={social.href}
                  key={social.label}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {social.label === 'GitHub' ? (
                    <FiGithub aria-hidden="true" />
                  ) : (
                    <FiLinkedin aria-hidden="true" />
                  )}
                  {social.label}
                  <FiArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
          <aside className="card about-education" data-reveal>
            <p className="eyebrow">Education</p>
            <h3>{portfolio.education}</h3>
            <p className="muted">{portfolio.contact.availability}</p>
            <a
              className="btn btn-primary card-action"
              href={publicAssetPath(
                portfolio.contact.resumeFile,
                import.meta.env.BASE_URL,
              )}
              download={portfolio.contact.resumeFile}
            >
              Download Resume <FiDownload aria-hidden="true" />
            </a>
          </aside>
        </div>
      </Container>
    </section>
  );
}
