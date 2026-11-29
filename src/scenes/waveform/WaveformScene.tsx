import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { helixPoint, helixTangent, sampleHelix, type WaveParams } from '../../math/waveform';
import { Tube, Polyline, Arrow, type ArrowHandle, Marker, DynamicLine, type DynamicLineHandle, PlaneRect } from '../shared/primitives';
import { TextSprite } from '../shared/TextSprite';
import type { Clock } from '../../store/clock';
import { useRuntimeStore } from '../../store/useRuntimeStore';

export const WAVE_COLORS = {
  helix: '#00D5E8',
  sine: '#E879F9',
  cosine: '#FFD166',
  circle: '#A78BFA',
  point: '#F3F6FA',
  tangent: '#F5B84B',
};

export interface WaveSceneProps {
  p: WaveParams;
  tMin: number;
  tMax: number;
  show: { sine: boolean; cosine: boolean; circle: boolean; radius: boolean; tangent: boolean; lines: boolean; planes: boolean };
  clock: Clock;
  onHover: (info: { t: number; x: number; y: number } | null) => void;
  onPick: (t: number) => void;
}

/** Offset of the projection walls from the helix axis. */
export const wallOffset = (A: number) => A + 0.7;
/** x position of the complex-plane (YZ) wall. */
export const circleX = (tMin: number) => tMin - 1.2;

export function WaveformScene({ p, tMin, tMax, show, clock, onHover, onPick }: WaveSceneProps) {
  const scale = useRuntimeStore((s) => s.adaptiveScale);
  const W = wallOffset(p.A);
  const XC = circleX(tMin);
  const n = Math.max(120, Math.round(((tMax - tMin) * 60 * Math.max(1, p.omega)) * scale));

  const helix = useMemo(() => sampleHelix(tMin, tMax, Math.min(n, 2400), p), [tMin, tMax, n, p]);
  const sine = useMemo(() => {
    const out = new Float32Array(helix.length);
    for (let i = 0; i < helix.length; i += 3) {
      out[i] = helix[i];
      out[i + 1] = helix[i + 1];
      out[i + 2] = -W;
    }
    return out;
  }, [helix, W]);
  const cosine = useMemo(() => {
    const out = new Float32Array(helix.length);
    for (let i = 0; i < helix.length; i += 3) {
      out[i] = helix[i];
      out[i + 1] = -W;
      out[i + 2] = helix[i + 2];
    }
    return out;
  }, [helix, W]);
  const circle = useMemo(() => {
    const m = 181;
    const out = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) {
      const th = (2 * Math.PI * i) / (m - 1);
      out[i * 3] = XC;
      out[i * 3 + 1] = p.A * Math.sin(th);
      out[i * 3 + 2] = p.A * Math.cos(th);
    }
    return out;
  }, [p.A, XC]);
  const circleAxes = useMemo(() => new Float32Array([XC, -p.A - 0.3, 0, XC, p.A + 0.3, 0, XC, 0, -p.A - 0.3, XC, 0, p.A + 0.3]), [XC, p.A]);

  const point = useRef<THREE.Mesh>(null);
  const pSine = useRef<THREE.Mesh>(null);
  const pCos = useRef<THREE.Mesh>(null);
  const pCircle = useRef<THREE.Mesh>(null);
  const radiusArrow = useRef<ArrowHandle>(null);
  const tangentArrow = useRef<ArrowHandle>(null);
  const projLines = useRef<DynamicLineHandle>(null);
  const radialLine = useRef<DynamicLineHandle>(null);
  const compLines = useRef<DynamicLineHandle>(null);
  const buf = useMemo(() => new Float32Array(18), []);
  const buf2 = useMemo(() => new Float32Array(6), []);
  const buf3 = useMemo(() => new Float32Array(12), []);

  useFrame(() => {
    const t = clock.getState().time;
    const P = helixPoint(t, p);
    point.current?.position.set(P.x, P.y, P.z);
    pSine.current?.position.set(P.x, P.y, -W);
    pCos.current?.position.set(P.x, -W, P.z);
    pCircle.current?.position.set(XC, P.y, P.z);
    // projection lines: P → sine wall, P → cosine floor, P → complex plane
    buf.set([P.x, P.y, P.z, P.x, P.y, -W, P.x, P.y, P.z, P.x, -W, P.z, P.x, P.y, P.z, XC, P.y, P.z]);
    projLines.current?.setPoints(buf, 6);
    radiusArrow.current?.set([XC, 0, 0], [XC, P.y, P.z]);
    buf2.set([P.x, 0, 0, P.x, P.y, P.z]);
    radialLine.current?.setPoints(buf2, 2);
    // real / imaginary components on the complex plane
    buf3.set([XC, 0, P.z, XC, P.y, P.z, XC, P.y, 0, XC, P.y, P.z]);
    compLines.current?.setPoints(buf3, 4);
    const T = helixTangent(t, p);
    const len = Math.hypot(T.x, T.y, T.z) || 1;
    const k = 1.1 / len;
    tangentArrow.current?.set([P.x, P.y, P.z], [P.x + T.x * k, P.y + T.y * k, P.z + T.z * k]);
  });

  const hover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    // In this scene math = world (y-up mapping) and X is exactly the parameter t.
    onHover({ t: Math.min(tMax, Math.max(tMin, e.point.x)), x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY });
  };

  return (
    <group>
      {show.planes && (
        <>
          {show.sine && <PlaneRect plane="xy" at={-W} u={[tMin, tMax]} v={[-p.A - 0.3, p.A + 0.3]} color={WAVE_COLORS.sine} opacity={0.05} />}
          {show.cosine && <PlaneRect plane="xz" at={-W} u={[tMin, tMax]} v={[-p.A - 0.3, p.A + 0.3]} color={WAVE_COLORS.cosine} opacity={0.05} />}
          {show.circle && <PlaneRect plane="yz" at={XC} u={[-p.A - 0.4, p.A + 0.4]} v={[-p.A - 0.4, p.A + 0.4]} color={WAVE_COLORS.circle} opacity={0.06} />}
        </>
      )}
      <Tube
        points={helix}
        radius={0.035 + 0.01 * p.A}
        color={WAVE_COLORS.helix}
        onPointerMove={hover}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          onPick(Math.min(tMax, Math.max(tMin, e.point.x)));
        }}
      />
      {show.sine && <Tube points={sine} radius={0.02} color={WAVE_COLORS.sine} emissive={0.4} />}
      {show.cosine && <Tube points={cosine} radius={0.02} color={WAVE_COLORS.cosine} emissive={0.4} />}
      {show.circle && (
        <>
          <Tube points={circle} radius={0.02} color={WAVE_COLORS.circle} emissive={0.4} />
          <Polyline points={circleAxes} color="#8FA3BF" opacity={0.45} segments />
          <TextSprite text="Re" position={[XC, 0, p.A + 0.6]} color={WAVE_COLORS.cosine} size={0.24} weight={700} />
          <TextSprite text="Im" position={[XC, p.A + 0.55, 0]} color={WAVE_COLORS.sine} size={0.24} weight={700} />
          <Marker ref={pCircle} color={WAVE_COLORS.circle} radius={0.06} />
          <DynamicLine ref={compLines} maxPoints={4} color="#F3F6FA" opacity={0.55} segments />
        </>
      )}
      {show.circle && show.radius && <Arrow ref={radiusArrow} color={WAVE_COLORS.circle} shaft={0.018} head={0.16} />}
      {show.radius && <DynamicLine ref={radialLine} maxPoints={2} color={WAVE_COLORS.point} opacity={0.6} />}
      {show.sine && <Marker ref={pSine} color={WAVE_COLORS.sine} radius={0.055} />}
      {show.cosine && <Marker ref={pCos} color={WAVE_COLORS.cosine} radius={0.055} />}
      {show.lines && <DynamicLine ref={projLines} maxPoints={6} color="#F3F6FA" opacity={0.35} segments />}
      {show.tangent && <Arrow ref={tangentArrow} color={WAVE_COLORS.tangent} shaft={0.016} head={0.14} />}
      <Marker ref={point} color={WAVE_COLORS.point} radius={0.09} emissive={0.9} />
    </group>
  );
}
