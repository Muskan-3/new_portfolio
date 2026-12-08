import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  MeshDistortMaterial,
} from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import {
  CatmullRomCurve3,
  Group,
  PerspectiveCamera,
  Vector2,
  Vector3,
} from 'three';
import { gsap } from '../lib/gsap';
import { useTheme, type Theme } from '../hooks/useTheme';
import { palette } from './palette';
import Particles from './Particles';

type Anchors = [RefObject<HTMLDivElement>, RefObject<HTMLDivElement>];

/** The camera glides along this path as the hero scrolls away. */
const path = new CatmullRomCurve3([
  new Vector3(0, 0, 10),
  new Vector3(0.5, -0.35, 9.4),
  new Vector3(0.2, -1.1, 8.4),
  new Vector3(-0.4, -2, 7.6),
]);
const look = new Vector3();

/** Places each shape over its DOM anchor, so layout is owned by CSS. */
function Shapes({
  anchors,
  theme,
  progress,
}: {
  anchors: Anchors;
  theme: Theme;
  progress: { value: number };
}) {
  const left = useRef<Group>(null);
  const right = useRef<Group>(null);
  const target = useRef(new Vector2());
  const pointer = useRef(new Vector2());
  const gl = useThree((state) => state.gl);
  const colors = palette[theme];

  useEffect(() => {
    const move = (event: PointerEvent) =>
      target.current.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1,
      );
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  useFrame(({ camera, size, clock }, delta) => {
    const view = camera as PerspectiveCamera;
    const p = progress.value;
    path.getPointAt(p, view.position);
    look.set(0, -p * 0.8, 0);
    view.lookAt(look);

    const canvas = gl.domElement.getBoundingClientRect();
    const worldPerPixel =
      (2 * 10 * Math.tan((view.fov * Math.PI) / 360)) / size.height;
    pointer.current.lerp(target.current, Math.min(delta * 2.5, 1));
    const time = clock.elapsedTime;

    [left, right].forEach((ref, index) => {
      const group = ref.current;
      const element = anchors[index].current;
      if (!group || !element) return;
      const box = element.getBoundingClientRect();
      // Anchors sit inside the hero, so use their layout position plus scroll.
      const x = box.left + box.width / 2 - canvas.left - size.width / 2;
      const y = size.height / 2 - (box.top + box.height / 2 - canvas.top);
      const direction = index === 0 ? 1 : -1;
      group.position.set(
        x * worldPerPixel + pointer.current.x * 0.18 * direction,
        (y + Math.sin(time * 0.8 + index * 2) * 6) * worldPerPixel -
          pointer.current.y * 0.12,
        p * 1.5,
      );
      group.scale.setScalar(
        (box.width / 2) * worldPerPixel * 0.92 * (1 - p * 0.25),
      );
      group.rotation.set(
        0.4 * direction + pointer.current.y * 0.35,
        Math.sin(time * 0.35) * 0.4 * direction + pointer.current.x * 0.45,
        (time * 0.12 + p * 2) * direction,
      );
    });
  });

  return (
    <>
      <group ref={left}>
        <mesh>
          <torusGeometry args={[0.66, 0.3, 64, 160]} />
          <meshPhysicalMaterial
            color={colors.teal}
            roughness={0.12}
            metalness={0.25}
            clearcoat={1}
            clearcoatRoughness={0.06}
            iridescence={0.35}
            envMapIntensity={1.1}
          />
        </mesh>
      </group>
      <group ref={right}>
        <mesh>
          <icosahedronGeometry args={[0.78, 24]} />
          <MeshDistortMaterial
            color={colors.red}
            distort={0.42}
            speed={1.4}
            roughness={0.14}
            metalness={0.2}
            clearcoat={1}
            clearcoatRoughness={0.08}
            envMapIntensity={1.1}
          />
        </mesh>
      </group>
    </>
  );
}

export default function HeroScene({
  anchors,
  active,
  heroRef,
}: {
  anchors: Anchors;
  active: boolean;
  heroRef: RefObject<HTMLElement>;
}) {
  const { theme } = useTheme();
  const colors = palette[theme];
  const progress = useMemo(() => ({ value: 0 }), []);

  // Scroll progress through the hero, smoothed (scrub: 1).
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    const tween = gsap.to(progress, {
      value: 1,
      ease: 'power2.inOut',
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 1,
      },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [heroRef, progress]);

  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 35 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      frameloop={active ? 'always' : 'never'}
    >
      <ambientLight intensity={theme === 'dark' ? 0.35 : 0.9} />
      <directionalLight
        position={[3, 4, 5]}
        intensity={1.6}
        color={colors.key}
      />
      <pointLight position={[-5, 1, 3]} intensity={18} color={colors.teal} />
      <pointLight position={[5, -1, 3]} intensity={18} color={colors.red} />
      <Environment resolution={64}>
        <Lightformer
          intensity={2.6}
          position={[0, 4, 3]}
          scale={[8, 2, 1]}
          color={colors.key}
        />
        <Lightformer
          intensity={1.6}
          position={[-5, 0, 2]}
          scale={[3, 6, 1]}
          color={colors.teal}
        />
        <Lightformer
          intensity={1.4}
          position={[5, -1, 2]}
          scale={[3, 6, 1]}
          color={colors.red}
        />
      </Environment>
      <Shapes anchors={anchors} theme={theme} progress={progress} />
      <Particles count={40} color={colors.teal} />
      {theme === 'dark' && (
        <EffectComposer multisampling={4}>
          <Bloom luminanceThreshold={0.85} intensity={0.28} mipmapBlur />
        </EffectComposer>
      )}
    </Canvas>
  );
}
