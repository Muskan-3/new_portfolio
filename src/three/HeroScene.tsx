import { useEffect, useRef, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Group, PerspectiveCamera, Vector2 } from 'three';
import { useTheme, type Theme } from '../hooks/useTheme';
import { palette } from './palette';
import Particles from './Particles';

type Anchors = [RefObject<HTMLDivElement>, RefObject<HTMLDivElement>];

/** Places each shape over its DOM anchor, so layout is owned by CSS. */
function Shapes({ anchors, theme }: { anchors: Anchors; theme: Theme }) {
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
    const canvas = gl.domElement.getBoundingClientRect();
    const view = camera as PerspectiveCamera;
    const worldPerPixel =
      (2 * view.position.z * Math.tan((view.fov * Math.PI) / 360)) /
      size.height;
    pointer.current.lerp(target.current, Math.min(delta * 2, 1));
    const time = clock.elapsedTime;
    const scrolled = window.scrollY * 0.002;

    [left, right].forEach((ref, index) => {
      const group = ref.current;
      const element = anchors[index].current;
      if (!group || !element) return;
      const box = element.getBoundingClientRect();
      const x = box.left + box.width / 2 - canvas.left - size.width / 2;
      const y = size.height / 2 - (box.top + box.height / 2 - canvas.top);
      group.position.set(
        x * worldPerPixel,
        (y + Math.sin(time * 0.8 + index * 2) * 6) * worldPerPixel,
        0,
      );
      // Both geometries have a radius of about 1, so this fits the anchor.
      group.scale.setScalar((box.width / 2) * worldPerPixel * 0.9);
      const direction = index === 0 ? 1 : -1;
      group.rotation.set(
        0.35 * direction + pointer.current.y * 0.3,
        Math.sin(time * 0.35) * 0.45 * direction + pointer.current.x * 0.35,
        (time * 0.1 + scrolled) * direction,
      );
    });
  });

  return (
    <>
      <group ref={left}>
        <mesh>
          <torusGeometry args={[0.68, 0.3, 48, 128]} />
          <meshPhysicalMaterial
            color={colors.violet}
            roughness={0.14}
            metalness={0.45}
            clearcoat={1}
            clearcoatRoughness={0.08}
            iridescence={0.6}
          />
        </mesh>
      </group>
      <group ref={right}>
        <mesh>
          <torusKnotGeometry args={[0.54, 0.21, 200, 32, 2, 3]} />
          <meshPhysicalMaterial
            color={colors.red}
            roughness={0.16}
            metalness={0.4}
            clearcoat={1}
            clearcoatRoughness={0.08}
          />
        </mesh>
      </group>
    </>
  );
}

export default function HeroScene({
  anchors,
  active,
}: {
  anchors: Anchors;
  active: boolean;
}) {
  const { theme } = useTheme();
  const colors = palette[theme];

  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 35 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
    >
      <ambientLight intensity={theme === 'dark' ? 0.5 : 1.1} />
      <directionalLight position={[3, 4, 5]} intensity={1.8} />
      <pointLight position={[-5, 1, 3]} intensity={30} color={colors.teal} />
      <pointLight position={[5, -1, 3]} intensity={30} color={colors.violet} />
      <Environment resolution={64}>
        <Lightformer
          intensity={3}
          position={[0, 4, 3]}
          scale={[8, 2, 1]}
          color="#ffffff"
        />
        <Lightformer
          intensity={2}
          position={[-5, 0, 2]}
          scale={[3, 6, 1]}
          color={colors.teal}
        />
        <Lightformer
          intensity={2}
          position={[5, -1, 2]}
          scale={[3, 6, 1]}
          color={colors.violet}
        />
      </Environment>
      <Shapes anchors={anchors} theme={theme} />
      <Particles count={56} color={colors.teal} />
      {theme === 'dark' && (
        <EffectComposer multisampling={4}>
          <Bloom luminanceThreshold={0.75} intensity={0.35} mipmapBlur />
        </EffectComposer>
      )}
    </Canvas>
  );
}
