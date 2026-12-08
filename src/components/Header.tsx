import { useEffect, useRef, useState } from 'react';
import {
  FiArrowUpRight,
  FiGithub,
  FiLinkedin,
  FiMenu,
  FiX,
} from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { lockScroll } from '../lib/lenis';
import { navItems } from '../lib/nav';
import Container from './Container';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [isScrolled, setIsScrolled] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const update = () => {
      setIsScrolled(window.scrollY > 24);
      const marker = window.innerHeight * 0.4;
      let current = 'home';
      for (const [, href] of navItems) {
        const section = document.querySelector(href);
        if (section && section.getBoundingClientRect().top <= marker)
          current = href.slice(1);
      }
      const atEnd =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      setActiveSection(atEnd ? 'contact' : current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    closeButtonRef.current?.focus();

    const desktop = window.matchMedia('(min-width: 992px)');
    const closeOnDesktop = () => desktop.matches && setMenuOpen(false);
    desktop.addEventListener('change', closeOnDesktop);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = document.querySelectorAll<HTMLElement>(
        '#site-menu button, #site-menu a[href]',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      unlock();
      desktop.removeEventListener('change', closeOnDesktop);
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  const current = (href: string) =>
    activeSection === href.slice(1) ? ('location' as const) : undefined;

  return (
    <>
      <header className={`site-header${isScrolled ? ' is-scrolled' : ''}`}>
        <Container className="header-inner">
          <a
            className="wordmark"
            href="#home"
            aria-label={`${portfolio.name}, home`}
          >
            MS<span>.</span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            {navItems.map(([label, href]) => (
              <a href={href} key={href} aria-current={current(href)}>
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <div className="header-contact">
              <a className="btn btn-primary" href="#contact">
                CONTACT ME
              </a>
              <a
                className="btn-circle btn-circle-primary"
                href="#contact"
                aria-label="Go to contact section"
              >
                <FiArrowUpRight aria-hidden="true" />
              </a>
            </div>
            <button
              type="button"
              className="menu-toggle btn-circle"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
            >
              <FiMenu aria-hidden="true" />
            </button>
          </div>
        </Container>
      </header>

      {menuOpen && (
        <div
          className="full-menu"
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          data-lenis-prevent
        >
          <Container className="full-menu-inner">
            <div className="full-menu-top">
              <span className="wordmark" aria-hidden="true">
                MS<span>.</span>
              </span>
              <button
                type="button"
                className="btn-circle"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation"
                ref={closeButtonRef}
              >
                <FiX aria-hidden="true" />
              </button>
            </div>
            <nav className="full-menu-nav" aria-label="Main navigation">
              {navItems.map(([label, href], index) => (
                <a
                  href={href}
                  key={href}
                  aria-current={current(href)}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {label}
                  <FiArrowUpRight aria-hidden="true" />
                </a>
              ))}
            </nav>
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
                </a>
              ))}
            </div>
          </Container>
        </div>
      )}
    </>
  );
}
