import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, GizmoHelper } from '@react-three/drei';
import { BrainOrientation } from '../../components/brain/BrainOrientation';
import { Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import { boundsFor } from '../../services/brain/brainModelLoader';
import { prefersReducedMotion } from '../../store/useSettingsStore';
import type { BrainView } from '../../types/brain';
export const viewLabels: Record<BrainView, string> = {
  free: 'Free 3D orbit', superior: 'Superior', inferior: 'Inferior', anterior: 'Anterior', posterior: 'Posterior',
  left: 'Left lateral', right: 'Right lateral', medial: 'Medial sagittal (R)', coronal: 'Coronal cut', axial: 'Axial cut',
};
const directions: Record<BrainView, [number, number, number]> = {
  free: [-1, 0.65, -1.2], superior: [0, 1, 0.001], inferior: [0, -1, 0.001],
  anterior: [0, 0, -1], posterior: [0, 0, 1], left: [-1, 0, 0], right: [1, 0, 0],
  medial: [-1, 0, 0], coronal: [0, 0, -1], axial: [0, 1, 0.001],
};
export function BrainCamera() {
  const camera = useThree(s => s.camera);
  const size = useThree(s => s.size);
  const controls = useRef<OrbitControlsImpl>(null);
  const request = useBrainStore(s => s.camera);
  const motion = useRef<{ position: Vector3; target: Vector3 } | null>(null);
  useEffect(() => {
    const box = boundsFor(request.ids);
    const target = box.getCenter(new Vector3());
    const extent = box.getSize(new Vector3());
    const radius = Math.max(extent.x, extent.y, extent.z) * 0.6;
    const aspect = size.width / Math.max(1, size.height);
    const distance = Math.max(2.1, radius / Math.sin(Math.atan(Math.tan(35 * Math.PI / 360) * Math.min(aspect, 1))) * 1.12);
    const direction = new Vector3(...directions[request.view]).normalize();
    const up = ['superior', 'axial'].includes(request.view) ? new Vector3(0, 0, -1) : request.view === 'inferior' ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
    camera.up.copy(up);
    motion.current = { target, position: target.clone().addScaledVector(direction, distance) };
  }, [request, camera, size.width, size.height]);
  useFrame((_, delta) => {
    if (!motion.current || !controls.current) return;
    if (prefersReducedMotion()) {
      camera.position.copy(motion.current.position);
      controls.current.target.copy(motion.current.target);
      controls.current.enableDamping = false;
      controls.current.update();
      motion.current = null;
      return;
    }
    controls.current.enableDamping = true;
    const t = 1 - Math.exp(-delta * 7);
    camera.position.lerp(motion.current.position, t);
    controls.current.target.lerp(motion.current.target, t);
    controls.current.update();
    if (camera.position.distanceTo(motion.current.position) < 0.004) motion.current = null;
  });
  return <>
    <OrbitControls ref={controls} makeDefault enableDamping={!prefersReducedMotion()} dampingFactor={0.1} minDistance={0.4} maxDistance={35}
      onStart={() => { motion.current = null; }} />
    <GizmoHelper alignment="bottom-right" margin={[58, 58]} onUpdate={() => { motion.current = null; }}>
      <BrainOrientation />
    </GizmoHelper>
  </>;
}
