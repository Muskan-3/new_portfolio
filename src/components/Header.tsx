import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  FiArrowUpRight,
  FiGithub,
  FiLinkedin,
  FiMenu,
  FiX,
} from 'react-icons/fi';
import { portfolio } from '../data/portfolio';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { lockScroll } from '../lib/lenis';
import { navItems } from '../lib/nav';
import { ArrowCircle, RollText } from './Button';
import Container from './Container';

export default function Header({
  sectionsMounted,
}: {
  /** The sections load lazily; their triggers are made once they exist. */
  sectionsMounted: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  // off: absolute over the hero. on: fixed and solid. leaving: sliding out.
  const [bar, setBar] = useState<'off' | 'on' | 'leaving'>('off');
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const past = window.scrollY > 150;
      setBar((now) => (past ? 'on' : now === 'on' ? 'leaving' : now));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  // Active section: the last one whose top has passed 40% of the viewport.
  useEffect(() => {
    const triggers: [string, ScrollTrigger][] = [];
    const sync = () => {
      let current = 'home';
      for (const [id, trigger] of triggers)
        if (window.scrollY >= trigger.start - 1) current = id;
      setActiveSection(current);
    };
    for (const [, href] of navItems) {
      const section = document.querySelector(href);
      if (!section) continue;
      triggers.push([
        href.slice(1),
        ScrollTrigger.create({
          trigger: section,
          start: 'top 40%',
          onEnter: sync,
          onLeaveBack: sync,
        }),
      ]);
    }
    ScrollTrigger.addEventListener('refresh', sync);
    sync();
    return () => {
      ScrollTrigger.removeEventListener('refresh', sync);
      triggers.forEach(([, trigger]) => trigger.kill());
    };
  }, [sectionsMounted]);

  // The underline slides between nav items (transform only).
  useLayoutEffect(() => {
    const place = () => {
      const nav = navRef.current;
      const indicator = indicatorRef.current;
      const link = nav?.querySelector<HTMLElement>('a[aria-current]');
      if (!indicator || !link) return;
      indicator.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth})`;
      indicator.style.opacity = '1';
    };
    place();
    document.fonts?.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [activeSection]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    closeButtonRef.current?.focus();
    const links = menuRef.current?.querySelectorAll('.full-menu-nav a');
    const tween =
      links &&
      gsap.from(links, {
        yPercent: 60,
        opacity: 0,
        stagger: 0.25,
        duration: 0.7,
      });

    const desktop = window.matchMedia('(min-width: 992px)');
    const closeOnDesktop = () => desktop.matches && setMenuOpen(false);
    desktop.addEventListener('change', closeOnDesktop);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable =
        menuRef.current?.querySelectorAll<HTMLElement>('button, a[href]');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      tween?.kill();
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
      <header
        className={`site-header${bar === 'on' ? ' is-sticky' : bar === 'leaving' ? ' is-leaving' : ''}`}
        onAnimationEnd={(event) => {
          if (event.animationName === 'stickyOut') setBar('off');
        }}
      >
        <Container className="header-inner">
          <a
            className="wordmark"
            href="#home"
            aria-label={`${portfolio.name}, home`}
          >
            MS<span>.</span>
          </a>
          <nav
            className="desktop-nav"
            aria-label="Main navigation"
            ref={navRef}
          >
            {navItems.map(([label, href]) => (
              <a href={href} key={href} aria-current={current(href)}>
                <RollText letters>{label}</RollText>
              </a>
            ))}
            <span
              className="nav-indicator"
              ref={indicatorRef}
              aria-hidden="true"
            />
          </nav>
          <div className="header-actions">
            <a className="btn-pair" href="#contact" data-magnetic="0.15">
              <span className="btn btn-primary">
                <RollText>CONTACT ME</RollText>
              </span>
              <ArrowCircle />
            </a>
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
          ref={menuRef}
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
