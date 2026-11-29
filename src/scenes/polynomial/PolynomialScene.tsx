import { useEffect, useMemo, useRef } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { type Complex, abs, mul, conj, isReal } from '../../math/complex';
import { combinations, transformHeight, sampleMagnitude, type HeightTransform } from '../../math/polynomial';
import { colormap } from '../../math/colormap';
import { Arrow, Marker, OnTop, Polyline } from '../shared/primitives';
import { SurfaceMesh } from '../shared/SurfaceMesh';
import { TextSprite } from '../shared/TextSprite';
import { eventToMath } from '../shared/Viewport';
import { useRuntimeStore } from '../../store/useRuntimeStore';

export const POLY_COLORS = {
  real: '#00D5E8',
  complex: '#E879F9',
  conj: '#E879F9',
  sum: '#FFD166',
  expected: '#55D6A5',
  centroid: '#FFD166',
  vector: '#A8B2C1',
};

const SUB = '₀₁₂₃₄₅₆₇₈₉';
export const sub = (n: number) => String(n).split('').map((d) => SUB[+d]).join('');

export interface SurfaceData {
  positions: Float32Array;
  colors: Float32Array;
  res: number;
  /** display height = scale × T(|P|) */
  scale: number;
  tMax: number;
  rawMax: number;
}

export function buildMagnitudeSurface(coeffs: Complex[], D: number, res: number, mode: HeightTransform, clipMax: number, flat: boolean): SurfaceData {
  const g = sampleMagnitude(coeffs, -D, D, -D, D, res);
  const n = res * res;
  const T = new Float64Array(n);
  let tMax = 0;
  for (let k = 0; k < n; k++) {
    const t = transformHeight(g.values[k], mode, clipMax);
    T[k] = t;
    if (Number.isFinite(t) && t > tMax) tMax = t;
  }
  // Linear heights can be enormous → normalise so the tallest point is 1.2·D (stated in the legend).
  const target = D * 1.2;
  const scale = tMax > 0 ? (mode === 'log' ? Math.min(1, target / tMax) : target / tMax) : 1;
  const positions = new Float32Array(n * 3);
  const colors = new Float32Array(n * 3);
  const rgb: [number, number, number] = [0, 0, 0];
  for (let j = 0; j < res; j++)
    for (let i = 0; i < res; i++) {
      const k = j * res + i;
      positions[k * 3] = g.xs[i];
      positions[k * 3 + 1] = g.ys[j];
      positions[k * 3 + 2] = flat ? -0.002 : Number.isFinite(T[k]) ? T[k] * scale : NaN;
      colormap(tMax > 0 ? Math.min(1, T[k] / tMax) : 0, 'viridis', rgb);
      colors[k * 3] = rgb[0];
      colors[k * 3 + 1] = rgb[1];
      colors[k * 3 + 2] = rgb[2];
    }
  return { positions, colors, res, scale, tMax, rawMax: g.max };
}

export interface PolySceneProps {
  roots: Complex[];
  coeffs: Complex[];
  D: number;
  surface: SurfaceData | null;
  surfaceMode: 'surface' | 'heatmap' | 'off';
  wire: boolean;
  show: { vectors: boolean; labels: boolean; conjugates: boolean; vietaSum: boolean; centroid: boolean };
  pairs: Array<[number, number]>;
  vietaK: number;
  expected: Complex;
  draggable: boolean;
  selected: number | null;
  onSelect: (i: number | null) => void;
  onDrag: (i: number, z: Complex) => void;
  onHover: (z: Complex | null, screen?: { x: number; y: number }) => void;
}

export function PolynomialScene({ roots, D, surface, surfaceMode, wire, show, pairs, vietaK, expected, draggable, selected, onSelect, onDrag, onHover }: PolySceneProps) {
  const dragging = useRef<number | null>(null);
  const n = roots.length;
  const markerR = Math.max(0.06, D * 0.032);

  useEffect(() => {
    const up = () => {
      if (dragging.current !== null) {
        dragging.current = null;
        useRuntimeStore.getState().unlockInteraction();
        document.body.style.cursor = '';
      }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      up();
    };
  }, []);

  // Vieta chain: products of k roots, added head-to-tail.
  const chain = useMemo(() => {
    if (vietaK < 1 || vietaK > n) return [] as Array<[Complex, Complex]>;
    const combos = combinations(n, vietaK);
    let acc: Complex = { re: 0, im: 0 };
    const out: Array<[Complex, Complex]> = [];
    for (const cmb of combos) {
      let prod: Complex = { re: 1, im: 0 };
      for (const i of cmb) prod = mul(prod, roots[i]);
      const next = { re: acc.re + prod.re, im: acc.im + prod.im };
      out.push([acc, next]);
      acc = next;
    }
    return out;
  }, [roots, vietaK, n]);
  const eK = chain.length ? chain[chain.length - 1][1] : { re: 0, im: 0 };
  const centroid = useMemo(() => ({ re: roots.reduce((s, r) => s + r.re, 0) / n, im: roots.reduce((s, r) => s + r.im, 0) / n }), [roots, n]);

  const gridPts = useMemo(() => {
    const out: number[] = [];
    const step = D > 3 ? 1 : 0.5;
    for (let v = -Math.floor(D / step) * step; v <= D + 1e-9; v += step) out.push(v, -D, 0, v, D, 0, -D, v, 0, D, v, 0);
    return new Float32Array(out);
  }, [D]);
  const circlePts = useMemo(() => {
    const o: number[] = [];
    for (let i = 0; i <= 96; i++) o.push(Math.cos((i / 96) * 2 * Math.PI), Math.sin((i / 96) * 2 * Math.PI), 0.003);
    return new Float32Array(o);
  }, []);

  const catchPlane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  useEffect(() => () => catchPlane.dispose(), [catchPlane]);

  const toComplex = (e: ThreeEvent<PointerEvent>): Complex => {
    const m = eventToMath('z-up', e.point);
    return { re: m[0], im: m[1] };
  };

  const ringPts = useMemo(() => {
    const out: number[] = [];
    const r = markerR * 2.1;
    for (let i = 0; i <= 48; i++) out.push(expected.re + r * Math.cos((i / 48) * 2 * Math.PI), expected.im + r * Math.sin((i / 48) * 2 * Math.PI), 0.004);
    return new Float32Array(out);
  }, [expected.re, expected.im, markerR]);

  return (
    <group>
      {/* invisible plane receiving drag/hover events on Im z ↔ y, Re z ↔ x at height 0 */}
      <mesh
        geometry={catchPlane}
        scale={[D * 8, D * 8, 1]}
        visible={false}
        onPointerMove={(e) => {
          const z = toComplex(e);
          if (dragging.current !== null) {
            e.stopPropagation();
            onDrag(dragging.current, z);
            return;
          }
          if (Math.abs(z.re) <= D && Math.abs(z.im) <= D) onHover(z, { x: e.nativeEvent.offsetX, y: e.nativeEvent.offsetY });
          else onHover(null);
        }}
        onPointerOut={() => onHover(null)}
      />
      {surface && surfaceMode !== 'off' && <SurfaceMesh nx={surface.res} ny={surface.res} positions={surface.positions} colors={surface.colors} opacity={surfaceMode === 'surface' ? 0.92 : 1} wire={wire && surfaceMode === 'surface'} wireEvery={Math.max(2, Math.round(surface.res / 24))} />}
      {surfaceMode !== 'heatmap' && (
        <Polyline
          segments
          color="#8FA3BF"
          opacity={0.18}
          points={gridPts}
        />
      )}
      {/* unit circle reference */}
      <Polyline
        color="#A8B2C1"
        opacity={0.35}
        dashed
        dashSize={0.06}
        gapSize={0.05}
        points={circlePts}
      />

      <OnTop>
      {roots.map((r, i) => {
        const real = isReal(r, 1e-6);
        const color = real ? POLY_COLORS.real : POLY_COLORS.complex;
        const isSel = selected === i;
        return (
          <group key={i}>
            {show.vectors && <Arrow from={[0, 0, 0.01]} to={[r.re, r.im, 0.01]} color={color} shaft={markerR * 0.18} head={markerR * 2.2} opacity={0.75} />}
            <mesh
              position={[r.re, r.im, 0.02]}
              scale={isSel ? markerR * 1.45 : markerR * (real ? 1.15 : 1.15)}
              onPointerDown={(e) => {
                e.stopPropagation();
                onSelect(i);
                if (!draggable) return;
                dragging.current = i;
                useRuntimeStore.getState().lockInteraction();
                document.body.style.cursor = 'grabbing';
              }}
              onPointerOver={() => {
                if (draggable && dragging.current === null) document.body.style.cursor = 'grab';
              }}
              onPointerOut={() => {
                if (dragging.current === null) document.body.style.cursor = '';
              }}
            >
              {real ? <sphereGeometry args={[1, 24, 16]} /> : <octahedronGeometry args={[1.25, 0]} />}
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={isSel ? 0.9 : 0.5} roughness={0.35} />
            </mesh>
            {isSel && (
              <mesh position={[r.re, r.im, 0.005]}>
                <ringGeometry args={[markerR * 1.9, markerR * 2.3, 40]} />
                <meshBasicMaterial color="#F3F6FA" transparent opacity={0.8} side={THREE.DoubleSide} toneMapped={false} />
              </mesh>
            )}
            {show.labels && <TextSprite text={`r${sub(i + 1)}`} position={[r.re + markerR * 2.4, r.im + markerR * 2.4, 0.05]} color={color} size={markerR * 3.4} weight={700} minPx={12} maxPx={18} />}
          </group>
        );
      })}

      {show.conjugates &&
        pairs.map(([i, j]) => (
          <group key={`c${i}-${j}`}>
            <Polyline points={[roots[i].re, roots[i].im, 0.01, roots[j].re, roots[j].im, 0.01]} color={POLY_COLORS.conj} dashed dashSize={0.08} gapSize={0.06} opacity={0.8} />
            <Marker position={[roots[i].re, 0, 0.01]} color={POLY_COLORS.conj} radius={markerR * 0.4} />
          </group>
        ))}

      {show.vietaSum && chain.length > 0 && (
        <group>
          {chain.map(([a, b], k) => (
            <Arrow key={k} from={[a.re, a.im, 0.03]} to={[b.re, b.im, 0.03]} color={POLY_COLORS.sum} shaft={markerR * 0.16} head={markerR * 1.8} opacity={0.9} />
          ))}
          <Marker position={[eK.re, eK.im, 0.03]} color={POLY_COLORS.sum} radius={markerR * 0.85} />
          <Polyline points={ringPts} color={POLY_COLORS.expected} />
          {show.labels && <TextSprite text={`e${sub(vietaK)}`} position={[eK.re - markerR * 2.6, eK.im - markerR * 2.4, 0.05]} color={POLY_COLORS.sum} size={markerR * 3} weight={700} minPx={12} maxPx={17} />}
        </group>
      )}
      {show.centroid && (
        <group>
          <mesh position={[centroid.re, centroid.im, 0.02]} rotation={[0, 0, Math.PI / 4]}>
            <planeGeometry args={[markerR * 1.4, markerR * 1.4]} />
            <meshBasicMaterial color={POLY_COLORS.centroid} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
          {show.labels && <TextSprite text="centroid" position={[centroid.re, centroid.im - markerR * 3, 0.05]} color={POLY_COLORS.centroid} size={markerR * 2.4} minPx={10} maxPx={14} />}
        </group>
      )}
      </OnTop>
    </group>
  );
}

export { abs, conj };
