import { useEffect, useRef, useState } from 'react';
import { FiArrowUpRight, FiChevronUp } from 'react-icons/fi';
import Container from './components/Container';
import Cursor from './components/Cursor';
import Footer from './components/Footer';
import Header from './components/Header';
import Preloader from './components/Preloader';
import ScrollProvider from './components/ScrollProvider';
import SettingsTab from './components/SettingsTab';
import About from './components/sections/About';
import Contact from './components/sections/Contact';
import Experience from './components/sections/Experience';
import Hero from './components/sections/Hero';
import Projects from './components/sections/Projects';
import Skills from './components/sections/Skills';
import Ticker from './components/sections/Ticker';
import { portfolio } from './data/portfolio';
import { publicAssetPath } from './lib/assets';
import { scrollToTop } from './lib/lenis';
import { useReveal } from './hooks/useReveal';

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  useReveal(mainRef);

  useEffect(() => {
    const updateBackToTop = () => setShowBackToTop(window.scrollY > 420);
    updateBackToTop();
    window.addEventListener('scroll', updateBackToTop, { passive: true });

    // Social crawlers need absolute URLs; resolve them for the live origin.
    const pageUrl = window.location.href.split(/[?#]/)[0];
    const canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (canonical) canonical.href = pageUrl;
    const ogUrl = document.querySelector<HTMLMetaElement>(
      'meta[property="og:url"]',
    );
    if (ogUrl) ogUrl.content = pageUrl;
    document
      .querySelectorAll<HTMLMetaElement>(
        'meta[property="og:image"], meta[name="twitter:image"]',
      )
      .forEach((image) => {
        image.content = new URL(
          publicAssetPath(
            portfolio.projects[0].image,
            import.meta.env.BASE_URL,
          ),
          window.location.origin,
        ).href;
      });
    return () => window.removeEventListener('scroll', updateBackToTop);
  }, []);

  return (
    <>
      <Preloader />
      <Cursor />
      <ScrollProvider />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header />
      <SettingsTab />
      <main id="main-content" ref={mainRef} tabIndex={-1}>
        <Hero />
        <Ticker />
        <About />
        <Skills />
        <Projects />
        <Experience />
        <Contact />
        <section className="cta-band" aria-label="Project inquiry">
          <Container className="cta-inner">
            <p>{portfolio.cta.title}</p>
            <a className="btn btn-invert" href="#contact">
              {portfolio.cta.action} <FiArrowUpRight aria-hidden="true" />
            </a>
          </Container>
        </section>
      </main>
      <Footer />
      {showBackToTop && (
        <button
          type="button"
          className="back-to-top"
          onClick={scrollToTop}
          aria-label="Back to top"
        >
          <FiChevronUp aria-hidden="true" />
        </button>
      )}
    </>
  );
}
