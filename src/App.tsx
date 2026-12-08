import { useCallback, useEffect, useRef, useState } from 'react';
import BackToTop from './components/BackToTop';
import Cursor from './components/Cursor';
import Footer from './components/Footer';
import Header from './components/Header';
import Preloader from './components/Preloader';
import ScrollProgress from './components/ScrollProgress';
import ScrollProvider from './components/ScrollProvider';
import SettingsTab from './components/SettingsTab';
import About from './components/sections/About';
import Contact from './components/sections/Contact';
import CtaBand from './components/sections/CtaBand';
import Experience from './components/sections/Experience';
import Hero from './components/sections/Hero';
import Projects from './components/sections/Projects';
import Skills from './components/sections/Skills';
import Ticker from './components/sections/Ticker';
import { useReducedMotion } from './hooks/useReducedMotion';
import { initPointerEffects, initScrollMotion } from './lib/motion';

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const reveal = useCallback(() => setReady(true), []);

  // Scroll reveals, magnetic buttons and tilt (all off for reduced motion).
  // The hero intro is part of the preloader's exit timeline.
  useEffect(() => {
    const root = mainRef.current;
    if (!root || reducedMotion) return;
    const stopScroll = initScrollMotion(root);
    const stopPointer = initPointerEffects();
    return () => {
      stopScroll();
      stopPointer();
    };
  }, [reducedMotion]);

  return (
    <>
      <ScrollProvider />
      <Preloader onReveal={reveal} />
      <ScrollProgress />
      <Cursor />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header />
      <SettingsTab />
      <main id="main-content" ref={mainRef} tabIndex={-1}>
        <Hero ready={ready} />
        <Ticker />
        <About />
        <Skills />
        <Experience />
        <Projects />
        <Contact />
        <CtaBand />
      </main>
      <Footer />
      <BackToTop />
    </>
  );
}
