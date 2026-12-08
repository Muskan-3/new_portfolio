import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { InstancedMesh, Object3D } from 'three';

export default function Particles({
  count,
  color,
}: {
  count: number;
  color: string;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const viewport = useThree((state) => state.viewport);
  const helper = useMemo(() => new Object3D(), []);
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, index) => {
        const seed = index * 12.9898;
        return {
          x: Math.sin(seed) * 0.5,
          y: Math.cos(seed * 1.7) * 0.5,
          z: -1 - ((index * 17) % 30) / 10,
          scale: 0.012 + ((index * 7) % 10) / 1200,
          phase: index * 0.13,
        };
      }),
    [count],
  );

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    particles.forEach((particle, index) => {
      helper.position.set(
        particle.x * viewport.width * 1.2,
        particle.y * viewport.height * 1.2 +
          Math.sin(clock.elapsedTime * 0.32 + particle.phase) * 0.13,
        particle.z,
      );
      helper.scale.setScalar(particle.scale);
      helper.updateMatrix();
      mesh.current?.setMatrixAt(index, helper.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshBasicMaterial color={color} transparent opacity={0.4} />
    </instancedMesh>
  );
}
