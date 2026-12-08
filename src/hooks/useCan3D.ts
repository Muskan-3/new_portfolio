import { useState } from 'react';
import { useMediaQuery } from './useMediaQuery';
import { useReducedMotion } from './useReducedMotion';

function hasCapableHardware() {
  const cores = navigator.hardwareConcurrency;
  if (cores > 0 && cores <= 4) return false;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return false;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return true;
}

/** WebGL only on wide, mouse-driven, capable devices without reduced motion. */
export function useCan3D() {
  const desktop = useMediaQuery('(min-width: 992px) and (pointer: fine)');
  const reducedMotion = useReducedMotion();
  const [capable] = useState(hasCapableHardware);
  return desktop && capable && !reducedMotion;
}
