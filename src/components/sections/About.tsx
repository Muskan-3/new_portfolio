import { FiDownload, FiGithub, FiLinkedin } from 'react-icons/fi';
import { portfolio } from '../../data/portfolio';
import { avifSrcSet, publicAssetPath } from '../../lib/assets';
import { ButtonLink } from '../Button';
import Container from '../Container';
import SectionHeader from '../SectionHeader';
import Glow from '../Glow';

const base = import.meta.env.BASE_URL;
const portrait = publicAssetPath(portfolio.portrait, base);

export default function About() {
  return (
    <section className="section" id="about" aria-labelledby="about-title">
      <Glow tone="teal" at="top-left" />
      <Glow tone="blue" at="bottom-right" />
      <Container>
        <SectionHeader
          id="about-title"
          number="01"
          eyebrow="About"
          title="About"
          accent="Muskan"
        />
        <div className="grid-12 about-layout">
          <figure className="about-media" data-anim="left">
            <div className="media-frame">
              <picture className="parallax-inner" data-parallax>
                <source
                  srcSet={avifSrcSet(
                    portfolio.portrait,
                    [480, 800, 1200],
                    base,
                  )}
                  sizes="(max-width: 575px) 110vw, 512px"
                  type="image/avif"
                />
                <img
                  src={portrait}
                  alt={`${portfolio.name} at work`}
                  width="1200"
                  height="1500"
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </div>
            <figcaption className="about-badge" data-overlay>
              <strong>{portfolio.role}</strong>
              <span>{portfolio.status.join(' · ')}</span>
            </figcaption>
          </figure>

          <div className="about-main">
            <div className="about-copy">
              {portfolio.about.map((paragraph) => (
                <p key={paragraph} data-anim="up">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="card about-education" data-anim="up">
              <p className="eyebrow">Education</p>
              <h3>{portfolio.education}</h3>
              <p className="muted">{portfolio.contact.availability}</p>
            </div>

            <div className="button-row" data-anim="up">
              <ButtonLink
                href={publicAssetPath(portfolio.contact.resumeFile, base)}
                download={portfolio.contact.resumeFile}
                label="Download Resume"
                icon={<FiDownload aria-hidden="true" />}
              />
              {portfolio.contact.socials.map((social) => (
                <ButtonLink
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  variant="outline"
                  label={social.label}
                  aria-label={`${social.label} (opens in a new tab)`}
                  icon={
                    social.label === 'GitHub' ? (
                      <FiGithub aria-hidden="true" />
                    ) : (
                      <FiLinkedin aria-hidden="true" />
                    )
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
