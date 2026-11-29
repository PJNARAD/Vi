import { useEffect, useMemo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import { type Grid, gradient, gridX, gridY, marchingSquares } from '../../math/sampling';
import { colormap } from '../../math/colormap';
import { Arrow, Marker, OnTop, Polyline } from '../shared/primitives';
import { SurfaceMesh } from '../shared/SurfaceMesh';
import { eventToMath } from '../shared/Viewport';

export const SURF_COLORS = { probe: '#FFD166', crossX: '#E879F9', crossY: '#55D6A5', contour: '#F3F6FA', gradient: '#F5B84B' };

export interface SurfaceSceneProps {
  grid: Grid;
  f: (x: number, y: number) => number;
  zScale: number;
  zLimit: number;
  floor: number;
  solid: boolean;
  wire: boolean;
  colorBy: 'height' | 'slope' | 'solid';
  levels: number[];
  contourOn: 'surface' | 'floor' | 'both';
  probe: { x: number; y: number } | null;
  showGradient: boolean;
  crossX: boolean;
  crossY: boolean;
  onPick: (x: number, y: number) => void;
  onHover: (p: { x: number; y: number; sx: number; sy: number } | null) => void;
}

export function SurfaceScene({ grid, f, zScale, zLimit, floor, solid, wire, colorBy, levels, contourOn, probe, showGradient, crossX, crossY, onPick, onHover }: SurfaceSceneProps) {
  const { nx, ny } = grid;
  const zOf = (v: number) => (Number.isFinite(v) && Math.abs(v) <= zLimit ? v * zScale : NaN);

  const { positions, colors } = useMemo(() => {
    const positions = new Float32Array(nx * ny * 3);
    const colors = new Float32Array(nx * ny * 3);
    const rgb: [number, number, number] = [0, 0, 0];
    const lo = Math.max(grid.min, -zLimit), hi = Math.min(grid.max, zLimit);
    const span = hi - lo || 1;
    let maxSlope = 1e-9;
    const slope = new Float64Array(nx * ny);
    if (colorBy === 'slope') {
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const k = j * nx + i;
          const i0 = Math.max(0, i - 1), i1 = Math.min(nx - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(ny - 1, j + 1);
          const dx = (grid.values[j * nx + i1] - grid.values[j * nx + i0]) / (gridX(grid, i1) - gridX(grid, i0));
          const dy = (grid.values[j1 * nx + i] - grid.values[j0 * nx + i]) / (gridY(grid, j1) - gridY(grid, j0));
          const s = Math.hypot(dx, dy);
          slope[k] = s;
          if (Number.isFinite(s) && s > maxSlope) maxSlope = s;
        }
    }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        const v = grid.values[k];
        positions[k * 3] = gridX(grid, i);
        positions[k * 3 + 1] = gridY(grid, j);
        positions[k * 3 + 2] = zOf(v);
        const t = colorBy === 'slope' ? Math.min(1, slope[k] / maxSlope) : (v - lo) / span;
        if (colorBy === 'solid') { rgb[0] = 0.0; rgb[1] = 0.62; rgb[2] = 0.7; } else colormap(Math.max(0, Math.min(1, t)), colorBy === 'slope' ? 'aurora' : 'viridis', rgb);
        colors[k * 3] = rgb[0];
        colors[k * 3 + 1] = rgb[1];
        colors[k * 3 + 2] = rgb[2];
      }
    return { positions, colors };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid, zScale, zLimit, colorBy]);

  const contourSurface = useMemo(() => {
    if (contourOn === 'floor' || !levels.length) return null;
    const out: number[] = [];
    for (const L of levels) {
      const s = marchingSquares(grid, L);
      for (let q = 0; q < s.length; q += 2) out.push(s[q], s[q + 1], L * zScale + 0.004 * zScale);
    }
    return new Float32Array(out);
  }, [grid, levels, zScale, contourOn]);
  const contourFloor = useMemo(() => {
    if (contourOn === 'surface' || !levels.length) return null;
    const out: number[] = [];
    for (const L of levels) {
      const s = marchingSquares(grid, L);
      for (let q = 0; q < s.length; q += 2) out.push(s[q], s[q + 1], floor);
    }
    return new Float32Array(out);
  }, [grid, levels, floor, contourOn]);

  const section = (alongX: boolean) => {
    if (!probe) return null;
    const out: number[] = [];
    const n = 240;
    const [a, b] = alongX ? [grid.xMin, grid.xMax] : [grid.yMin, grid.yMax];
    let prev: [number, number, number] | null = null;
    for (let i = 0; i < n; i++) {
      const s = a + ((b - a) * i) / (n - 1);
      const x = alongX ? s : probe.x;
      const y = alongX ? probe.y : s;
      const z = zOf(f(x, y));
      const p: [number, number, number] | null = Number.isFinite(z) ? [x, y, z + 0.01] : null;
      if (p && prev) out.push(...prev, ...p);
      prev = p;
    }
    return new Float32Array(out);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const secX = useMemo(() => (crossX ? section(true) : null), [crossX, probe?.x, probe?.y, f, grid, zScale, zLimit]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const secY = useMemo(() => (crossY ? section(false) : null), [crossY, probe?.x, probe?.y, f, grid, zScale, zLimit]);

  const pz = probe ? zOf(f(probe.x, probe.y)) : NaN;
  const g = probe ? gradient(f, probe.x, probe.y) : [NaN, NaN];
  const gLen = Math.hypot(g[0], g[1]);
  const span = Math.max(grid.xMax - grid.xMin, grid.yMax - grid.yMin);
  const gScale = Number.isFinite(gLen) && gLen > 1e-9 ? Math.min(1, (span * 0.18) / gLen) : 0;

  const planeGeomArgs: [number, number] = [grid.xMax - grid.xMin, grid.yMax - grid.yMin];
  useEffect(() => () => onHover(null), [onHover]);

  const toXY = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const m = eventToMath('z-up', e.point);
    return { x: m[0], y: m[1] };
  };

  return (
    <group>
      {/* floor */}
      <mesh position={[(grid.xMin + grid.xMax) / 2, (grid.yMin + grid.yMax) / 2, floor - 0.002]}>
        <planeGeometry args={planeGeomArgs} />
        <meshBasicMaterial color="#11151D" transparent opacity={0.75} depthWrite={false} toneMapped={false} />
      </mesh>
      <SurfaceMesh
        nx={nx}
        ny={ny}
        positions={positions}
        colors={colors}
        solid={solid}
        wire={wire}
        wireEvery={Math.max(1, Math.round(Math.max(nx, ny) / 28))}
        wireOpacity={solid ? 0.16 : 0.5}
        onPointerMove={(e) => {
          e.stopPropagation();
          const p = toXY(e);
          onHover({ ...p, sx: e.nativeEvent.offsetX, sy: e.nativeEvent.offsetY });
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          const p = toXY(e);
          onPick(p.x, p.y);
        }}
      />
      {!solid && (
        <mesh position={[(grid.xMin + grid.xMax) / 2, (grid.yMin + grid.yMax) / 2, floor]} onClick={(e) => { e.stopPropagation(); const p = toXY(e); onPick(p.x, p.y); }}>
          <planeGeometry args={planeGeomArgs} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
      {contourSurface && <Polyline points={contourSurface} color={SURF_COLORS.contour} opacity={0.55} segments />}
      {contourFloor && <Polyline points={contourFloor} color="#00D5E8" opacity={0.7} segments />}
      {secX && <Polyline points={secX} color={SURF_COLORS.crossX} segments />}
      {secY && <Polyline points={secY} color={SURF_COLORS.crossY} segments />}
      {probe && (
        <OnTop>
          {Number.isFinite(pz) && (
            <>
              <Marker position={[probe.x, probe.y, pz]} color={SURF_COLORS.probe} radius={span * 0.012} />
              <Polyline points={[probe.x, probe.y, pz, probe.x, probe.y, floor]} color={SURF_COLORS.probe} dashed dashSize={0.08} gapSize={0.06} opacity={0.9} />
              {showGradient && gScale > 0 && (
                <Arrow from={[probe.x, probe.y, floor + 0.01]} to={[probe.x + g[0] * gScale, probe.y + g[1] * gScale, floor + 0.01]} color={SURF_COLORS.gradient} shaft={span * 0.0035} head={span * 0.03} />
              )}
            </>
          )}
          <Marker position={[probe.x, probe.y, floor]} color={SURF_COLORS.probe} radius={span * 0.008} />
        </OnTop>
      )}
    </group>
  );
}
