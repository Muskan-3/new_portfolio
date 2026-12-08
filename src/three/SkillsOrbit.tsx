import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Color, Group, Mesh, MeshStandardMaterial, Vector2 } from 'three';
import { useTheme, type Theme } from '../hooks/useTheme';
import { palette } from './palette';

type OrbitProps = { count: number; activeIndex: number };

const RADIUS = 1.35;

function Node({
  angle,
  active,
  theme,
}: {
  angle: number;
  active: boolean;
  theme: Theme;
}) {
  const mesh = useRef<Mesh>(null);
  const colors = palette[theme];
  const targetColor = useMemo(() => new Color(), []);

  useFrame((_, delta) => {
    const node = mesh.current;
    if (!node) return;
    const k = Math.min(delta * 6, 1);
    const scale = active ? 1.6 : 1;
    node.scale.setScalar(node.scale.x + (scale - node.scale.x) * k);
    const material = node.material as MeshStandardMaterial;
    targetColor.set(active ? colors.red : colors.node);
    material.color.lerp(targetColor, k);
    material.emissive.lerp(targetColor, k);
    material.emissiveIntensity +=
      ((active ? 0.55 : 0.18) - material.emissiveIntensity) * k;
  });

  return (
    <mesh
      ref={mesh}
      position={[Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, 0]}
    >
      <sphereGeometry args={[0.12, 32, 32]} />
      <meshStandardMaterial roughness={0.35} metalness={0.1} />
    </mesh>
  );
}

function Orbit({ count, activeIndex, theme }: OrbitProps & { theme: Theme }) {
  const tilt = useRef<Group>(null);
  const spin = useRef<Group>(null);
  const viewport = useThree((state) => state.viewport);
  const pointer = useRef(new Vector2());
  const target = useRef(new Vector2());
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

  useFrame(({ clock }, delta) => {
    pointer.current.lerp(target.current, Math.min(delta * 2, 1));
    if (tilt.current) {
      tilt.current.rotation.x = -0.5 + pointer.current.y * 0.15;
      tilt.current.rotation.y = pointer.current.x * 0.2;
    }
    if (spin.current) spin.current.rotation.z = clock.elapsedTime * 0.1;
  });

  return (
    <group scale={Math.min(viewport.width, viewport.height) / 3.4}>
      <group ref={tilt}>
        <mesh>
          <icosahedronGeometry args={[0.62, 1]} />
          <meshBasicMaterial
            color={colors.teal}
            wireframe
            transparent
            opacity={0.45}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.36, 48, 48]} />
          <meshStandardMaterial
            color={colors.teal}
            emissive={colors.teal}
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[RADIUS, 0.006, 8, 200]} />
          <meshBasicMaterial color={colors.ring} />
        </mesh>
        <mesh rotation={[0, 0, 0.4]} scale={[1.22, 1.22, 1]}>
          <torusGeometry args={[RADIUS, 0.004, 8, 200]} />
          <meshBasicMaterial color={colors.teal} transparent opacity={0.25} />
        </mesh>
        <group ref={spin}>
          {Array.from({ length: count }, (_, index) => (
            <Node
              key={index}
              angle={(index / count) * Math.PI * 2 + Math.PI / 2}
              active={index === activeIndex}
              theme={theme}
            />
          ))}
        </group>
      </group>
    </group>
  );
}

/**
 * Compiles the shaders as soon as the scene mounts (during the preloader),
 * so the first visible frame does not stall the scroll.
 */
function Warmup() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    gl.compile(scene, camera);
  }, [gl, scene, camera]);
  return null;
}

export default function SkillsOrbit({
  active,
  ...props
}: OrbitProps & { active: boolean }) {
  const { theme } = useTheme();
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 35 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
    >
      <ambientLight intensity={theme === 'dark' ? 0.9 : 1.3} />
      <directionalLight position={[3, 4, 5]} intensity={1.8} />
      <Orbit {...props} theme={theme} />
      <Warmup />
    </Canvas>
  );
}
