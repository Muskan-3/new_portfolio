import { useEffect, useState } from 'react';

export function useIsTouch() {
  const [isTouch, setIsTouch] = useState(
    () =>
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(max-width: 760px)').matches ||
      navigator.maxTouchPoints > 0,
  );

  useEffect(() => {
    const pointer = window.matchMedia('(pointer: coarse)');
    const update = () =>
      setIsTouch(
        pointer.matches ||
          window.matchMedia('(max-width: 760px)').matches ||
          navigator.maxTouchPoints > 0,
      );
    pointer.addEventListener('change', update);
    window.addEventListener('resize', update);
    update();
    return () => {
      pointer.removeEventListener('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return isTouch;
}
