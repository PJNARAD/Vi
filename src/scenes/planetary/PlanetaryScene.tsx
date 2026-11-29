import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { type FrameParams, type PlanetParams, localPosition, localVelocity, sampleTrajectory, translatedPosition, translatedVelocity } from '../../math/orbit';
import type { Clock } from '../../store/clock';
import { Arrow, type ArrowHandle, DynamicLine, type DynamicLineHandle, Polyline } from '../shared/primitives';
import { TextSprite } from '../shared/TextSprite';

export const SUN_COLOR = '#FFD166';
const TRAIL_SAMPLES = 900;

export interface PlanetarySceneProps {
  frame: 'local' | 'translated';
  planets: PlanetParams[];
  fp: FrameParams;
  clock: Clock;
  trail: number;
  /** trails start no earlier than this time (clear / persistence) */
  trailFrom: number;
  persist: boolean;
  show: { orbits: boolean; trails: boolean; sunTrail: boolean; velocity: boolean; radius: boolean; labels: boolean; grid: boolean };
  focus: number;
}

function Body({ planet, frame, fp, clock, trail, trailFrom, persist, show, focused }: Omit<PlanetarySceneProps, 'planets' | 'focus'> & { planet: PlanetParams; focused: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const label = useRef<THREE.Group>(null);
  const line = useRef<DynamicLineHandle>(null);
  const vel = useRef<ArrowHandle>(null);
  const rad = useRef<ArrowHandle>(null);
  const buf = useMemo(() => new Float32Array(TRAIL_SAMPLES * 3), []);
  const pos = frame === 'local' ? localPosition : translatedPosition;
  const velFn = frame === 'local' ? localVelocity : translatedVelocity;
  const size = 0.035 + 0.025 * Math.sqrt(planet.a);

  useFrame(() => {
    const t = clock.getState().time;
    const p = pos(planet, fp, t);
    mesh.current?.position.set(p.x, p.y, p.z);
    label.current?.position.set(p.x, p.y, p.z + size * 3);
    if (line.current) {
      const t0 = persist ? trailFrom : Math.max(trailFrom, t - trail);
      if (t > t0 && show.trails) {
        // ≥ 120 samples per orbit for smooth curves, capped by the buffer
        const nSamp = Math.min(TRAIL_SAMPLES, Math.max(2, Math.ceil(((t - t0) / planet.period) * 160 * Math.max(0.25, Math.abs(fp.rate))) + 2));
        sampleTrajectory((s) => pos(planet, fp, s), t0, t, nSamp, buf);
        line.current.setPoints(buf, nSamp);
      } else line.current.setPoints(buf, 0);
    }
    if (vel.current && show.velocity) {
      const v = velFn(planet, fp, t);
      const k = 0.06;
      vel.current.set([p.x, p.y, p.z], [p.x + v.x * k, p.y + v.y * k, p.z + v.z * k]);
    }
    if (rad.current && show.radius) {
      const sx = frame === 'local' ? 0 : fp.vSun * t;
      rad.current.set([sx, 0, 0], [p.x, p.y, p.z]);
    }
  });

  const orbit = useMemo(() => (frame === 'local' && show.orbits ? sampleTrajectory((s) => localPosition({ ...planet, phase: 0 }, { ...fp, rate: 1 }, s), 0, planet.period, 257) : null), [frame, show.orbits, planet, fp]);

  return (
    <group>
      <mesh ref={mesh} scale={focused ? size * 1.25 : size}>
        <sphereGeometry args={[1, 28, 18]} />
        <meshStandardMaterial color={planet.color} emissive={planet.color} emissiveIntensity={0.35} roughness={0.5} />
      </mesh>
      {orbit && <Polyline points={orbit} color={planet.color} opacity={focused ? 0.55 : 0.28} />}
      <DynamicLine ref={line} maxPoints={TRAIL_SAMPLES} color={planet.color} opacity={0.95} visible={show.trails} />
      {show.velocity && <Arrow ref={vel} color={planet.color} shaft={0.008} head={0.07} />}
      {show.radius && focused && <Arrow ref={rad} color="#A8B2C1" shaft={0.005} head={0.05} opacity={0.7} />}
      <group ref={label}>{show.labels && <TextSprite text={planet.name} position={[0, 0, 0]} color={planet.color} size={0.1} minPx={10} maxPx={14} />}</group>
    </group>
  );
}

function Sun({ frame, fp, clock, trail, trailFrom, persist, show }: Omit<PlanetarySceneProps, 'planets' | 'focus'>) {
  const g = useRef<THREE.Group>(null);
  const line = useRef<DynamicLineHandle>(null);
  const buf = useMemo(() => new Float32Array(6), []);
  useFrame(() => {
    const t = clock.getState().time;
    const x = frame === 'local' ? 0 : fp.vSun * t;
    g.current?.position.set(x, 0, 0);
    if (line.current) {
      const t0 = persist ? trailFrom : Math.max(trailFrom, t - trail);
      buf.set([frame === 'local' ? 0 : fp.vSun * t0, 0, 0, x, 0, 0]);
      line.current.setPoints(buf, frame === 'local' || !show.sunTrail ? 0 : 2);
    }
  });
  return (
    <>
      <group ref={g}>
        <mesh scale={0.09}>
          <sphereGeometry args={[1, 32, 20]} />
          <meshBasicMaterial color={SUN_COLOR} toneMapped={false} />
        </mesh>
        <mesh scale={0.16}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color={SUN_COLOR} transparent opacity={0.14} depthWrite={false} toneMapped={false} />
        </mesh>
        <pointLight color="#fff3d6" intensity={2.4} distance={0} decay={0} />
        {show.labels && <TextSprite text="Sun" position={[0, 0, -0.26]} color={SUN_COLOR} size={0.1} minPx={10} maxPx={14} />}
      </group>
      <DynamicLine ref={line} maxPoints={2} color={SUN_COLOR} opacity={0.7} />
    </>
  );
}

export function PlanetaryScene(props: PlanetarySceneProps) {
  const { planets, focus, show, frame, fp } = props;
  const extent = Math.max(...planets.filter((p) => p.visible).map((p) => p.a * (1 + p.e)), 1);
  const grid = useMemo(() => {
    if (!show.grid) return null;
    const pts: number[] = [];
    const R = Math.ceil(extent + 0.5);
    // reference plane through the Sun containing the translation axis: z = 0 (local) — for the translated frame a long strip
    const xs: [number, number] = frame === 'local' ? [-R, R] : [-R, R + 60 * Math.max(0.01, fp.vSun)];
    const step = 0.5;
    for (let y = -R; y <= R + 1e-9; y += step) pts.push(xs[0], y, 0, Math.min(xs[1], xs[0] + 400), y, 0);
    if (frame === 'local') for (let x = -R; x <= R + 1e-9; x += step) pts.push(x, -R, 0, x, R, 0);
    else for (let x = Math.ceil(xs[0]); x <= Math.min(xs[1], xs[0] + 400); x += 1) pts.push(x, -R, 0, x, R, 0);
    return new Float32Array(pts);
  }, [show.grid, extent, frame, fp.vSun]);
  return (
    <group>
      {grid && <Polyline points={grid} color="#8FA3BF" opacity={0.08} segments />}
      <Sun {...props} />
      {planets.map((p, i) => (p.visible ? <Body key={p.id} {...props} planet={p} focused={i === focus} /> : null))}
    </group>
  );
}
