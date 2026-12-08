import { useEffect, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export default function Preloader() {
  const reducedMotion = useReducedMotion();
  const [progress, setProgress] = useState(reducedMotion ? 100 : 0);
  const [visible, setVisible] = useState(!reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setProgress(100);
      setVisible(false);
      return;
    }

    const started = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - started;
      const next = Math.min(100, Math.round((elapsed / 1150) * 100));
      setProgress(next);
      if (next === 100) {
        window.clearInterval(timer);
        window.setTimeout(() => setVisible(false), 350);
      }
    }, 24);

    return () => window.clearInterval(timer);
  }, [reducedMotion]);

  if (!visible) return null;

  return (
    <div
      className="preloader"
      role="status"
      aria-label="Loading portfolio"
      aria-live="polite"
    >
      <div className="preloader-content">
        <span className="preloader-mark">L O A D I N G</span>
        <div className="preloader-meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress / 100})` }} />
        </div>
        <span className="preloader-number">
          {progress}
          <small>%</small>
        </span>
      </div>
    </div>
  );
}
