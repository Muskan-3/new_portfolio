import { useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Group } from 'three';
import { useTheme, type Theme } from '../hooks/useTheme';
import { palette } from './palette';

type OrbitProps = { count: number; activeIndex: number };

function Orbit({ count, activeIndex, theme }: OrbitProps & { theme: Theme }) {
  const group = useRef<Group>(null);
  const viewport = useThree((state) => state.viewport);
  const colors = palette[theme];

  useFrame(({ clock }) => {
    if (!group.current) return;
    group.current.rotation.z = clock.elapsedTime * 0.12;
    group.current.rotation.x = Math.sin(clock.elapsedTime * 0.2) * 0.35;
  });

  return (
    <group scale={Math.min(viewport.width, viewport.height) / 3.3}>
      <group ref={group}>
        <mesh>
          <icosahedronGeometry args={[0.72, 1]} />
          <meshBasicMaterial
            color={colors.teal}
            wireframe
            transparent
            opacity={0.55}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[1.3, 0.008, 8, 128]} />
          <meshBasicMaterial color={colors.violet} transparent opacity={0.7} />
        </mesh>
        {Array.from({ length: count }, (_, index) => {
          const angle = (index / count) * Math.PI * 2;
          const isActive = index === activeIndex;
          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * 1.3, Math.sin(angle) * 1.3, 0]}
              scale={isActive ? 1.35 : 1}
            >
              <sphereGeometry args={[0.16, 32, 32]} />
              <meshStandardMaterial
                color={isActive ? colors.red : colors.node}
                emissive={isActive ? colors.red : '#000000'}
                emissiveIntensity={0.4}
                roughness={0.3}
                metalness={0.3}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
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
      <ambientLight intensity={1.2} />
      <directionalLight position={[3, 4, 5]} intensity={2.4} />
      <Orbit {...props} theme={theme} />
    </Canvas>
  );
}
