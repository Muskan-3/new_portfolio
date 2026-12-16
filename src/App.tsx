import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import BackToTop from './components/BackToTop';
import Cursor from './components/Cursor';
import Header from './components/Header';
import Preloader from './components/Preloader';
import ScrollProgress from './components/ScrollProgress';
import ScrollProvider from './components/ScrollProvider';
import SettingsTab from './components/SettingsTab';
import Hero from './components/sections/Hero';
import Ticker from './components/sections/Ticker';
import { watchFrameRate } from './lib/lite';

const Footer = lazy(() => import('./components/Footer'));
const BelowFold = lazy(() => import('./components/BelowFold'));

export default function App() {
  const [ready, setReady] = useState(false);
  const [belowMounted, setBelowMounted] = useState(false);
  const reveal = useCallback(() => setReady(true), []);
  const onBelowMount = useCallback(() => setBelowMounted(true), []);

  // Judged once the preloader hands over, when the page is really animating.
  useEffect(() => (ready ? watchFrameRate() : undefined), [ready]);

  // Ambient loops stop while the block they belong to is off-screen.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries)
        e.target.toggleAttribute('data-offscreen', !e.isIntersecting);
    });
    document
      .querySelectorAll('.hero, .ticker')
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <ScrollProvider />
      <Preloader onReveal={reveal} />
      <ScrollProgress />
      <Cursor />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Header sectionsMounted={belowMounted} />
      <SettingsTab />
      <main id="main-content" tabIndex={-1}>
        <Hero ready={ready} />
        <Ticker />
        <Suspense fallback={null}>
          <BelowFold onMount={onBelowMount} />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
      <BackToTop />
    </>
  );
}
