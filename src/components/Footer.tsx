import { FiGithub, FiLinkedin } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { navItems } from '../lib/nav';
import Container from './Container';
import ThemeSwitch from './ThemeSwitch';

export default function Footer() {
  return (
    <footer className="site-footer">
      <Container>
        <div className="footer-top">
          <div className="footer-brand">
            <a
              className="wordmark"
              href="#home"
              aria-label={`${portfolio.name}, back to top`}
            >
              MS<span>.</span>
            </a>
            <p>{portfolio.footerLine}</p>
          </div>
          <nav className="footer-nav" aria-label="Footer navigation">
            {navItems.slice(1).map(([label, href]) => (
              <a href={href} key={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className="footer-socials">
            {portfolio.contact.socials.map((social) => (
              <a
                className="btn-circle"
                href={social.href}
                key={social.label}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${social.label} (opens in a new tab)`}
              >
                {social.label === 'GitHub' ? (
                  <FiGithub aria-hidden="true" />
                ) : (
                  <FiLinkedin aria-hidden="true" />
                )}
              </a>
            ))}
          </div>
        </div>
        <div className="footer-bottom">
          <p className="copyright">
            © {new Date().getFullYear()} {portfolio.name}. All rights reserved.
          </p>
          <ThemeSwitch />
        </div>
      </Container>
    </footer>
  );
}
