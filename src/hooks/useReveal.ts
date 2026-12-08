import { useEffect } from 'react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { useReducedMotion } from './useReducedMotion';

export function useReveal(scope: React.RefObject<HTMLElement | null>) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const root = scope.current;
    if (!root || reducedMotion) return;

    const elements = root.querySelectorAll<HTMLElement>('[data-reveal]');
    const animations = Array.from(elements, (element) =>
      gsap.fromTo(
        element,
        { y: 22, opacity: 0.72 },
        {
          y: 0,
          opacity: 1,
          duration: 0.72,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: element,
            start: 'top 88%',
            once: true,
          },
        },
      ),
    );

    return () => {
      animations.forEach((animation) => animation.kill());
      ScrollTrigger.refresh();
    };
  }, [reducedMotion, scope]);
}
