import { FiArrowUpRight } from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { navItems } from '../lib/nav';
import Container from './Container';

export default function Footer() {
  return (
    <footer className="site-footer">
      <Container>
        <div className="grid-12 footer-grid">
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
                href={social.href}
                key={social.label}
                target="_blank"
                rel="noopener noreferrer"
              >
                {social.label} <FiArrowUpRight aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
        <p className="copyright">
          © {new Date().getFullYear()} {portfolio.name}
        </p>
      </Container>
    </footer>
  );
}
