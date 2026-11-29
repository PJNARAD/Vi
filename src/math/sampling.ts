/** Grid sampling of z = f(x, y), finite-difference derivatives and marching-squares contours. */

export interface Grid {
  nx: number;
  ny: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  /** row-major values[j * nx + i] at (x_i, y_j); NaN marks undefined samples */
  values: Float64Array;
  min: number;
  max: number;
  invalidCount: number;
}

export function gridX(g: Grid, i: number): number {
  return g.xMin + ((g.xMax - g.xMin) * i) / (g.nx - 1);
}
export function gridY(g: Grid, j: number): number {
  return g.yMin + ((g.yMax - g.yMin) * j) / (g.ny - 1);
}

/** Sample f on an nx × ny grid. Non-finite results are stored as NaN and counted. */
export function sampleGrid(f: (x: number, y: number) => number, xMin: number, xMax: number, yMin: number, yMax: number, nx: number, ny: number): Grid {
  const values = new Float64Array(nx * ny);
  let min = Infinity;
  let max = -Infinity;
  let invalid = 0;
  for (let j = 0; j < ny; j++) {
    const y = yMin + ((yMax - yMin) * j) / (ny - 1);
    for (let i = 0; i < nx; i++) {
      const x = xMin + ((xMax - xMin) * i) / (nx - 1);
      const v = f(x, y);
      if (Number.isFinite(v)) {
        values[j * nx + i] = v;
        if (v < min) min = v;
        if (v > max) max = v;
      } else {
        values[j * nx + i] = NaN;
        invalid++;
      }
    }
  }
  if (min === Infinity) {
    min = 0;
    max = 0;
  }
  return { nx, ny, xMin, xMax, yMin, yMax, values, min, max, invalidCount: invalid };
}

/** Central-difference gradient (∂f/∂x, ∂f/∂y); NaN when undefined nearby. */
export function gradient(f: (x: number, y: number) => number, x: number, y: number, h = 1e-4): [number, number] {
  const fx = (f(x + h, y) - f(x - h, y)) / (2 * h);
  const fy = (f(x, y + h) - f(x, y - h)) / (2 * h);
  return [fx, fy];
}

/** Uniformly spaced "nice" contour levels strictly inside (min, max). */
export function contourLevels(min: number, max: number, count: number): number[] {
  if (!(max > min) || count <= 0) return [];
  const out: number[] = [];
  for (let k = 1; k <= count; k++) out.push(min + ((max - min) * k) / (count + 1));
  return out;
}

/**
 * Marching squares. Returns line segments as a flat array [x0, y0, x1, y1, ...] in domain coordinates.
 * Cells touching an undefined (NaN) sample are skipped rather than guessed.
 */
export function marchingSquares(g: Grid, level: number): number[] {
  const segs: number[] = [];
  const { nx, ny, values } = g;
  const dx = (g.xMax - g.xMin) / (nx - 1);
  const dy = (g.yMax - g.yMin) / (ny - 1);
  const interp = (a: number, b: number) => (level - a) / (b - a);
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const v0 = values[j * nx + i]; // (i, j)
      const v1 = values[j * nx + i + 1]; // (i+1, j)
      const v2 = values[(j + 1) * nx + i + 1]; // (i+1, j+1)
      const v3 = values[(j + 1) * nx + i]; // (i, j+1)
      if (Number.isNaN(v0) || Number.isNaN(v1) || Number.isNaN(v2) || Number.isNaN(v3)) continue;
      let idx = 0;
      if (v0 > level) idx |= 1;
      if (v1 > level) idx |= 2;
      if (v2 > level) idx |= 4;
      if (v3 > level) idx |= 8;
      if (idx === 0 || idx === 15) continue;
      const x0 = g.xMin + i * dx;
      const y0 = g.yMin + j * dy;
      // edge points: bottom (0-1), right (1-2), top (3-2), left (0-3)
      const pB = (): [number, number] => [x0 + interp(v0, v1) * dx, y0];
      const pR = (): [number, number] => [x0 + dx, y0 + interp(v1, v2) * dy];
      const pT = (): [number, number] => [x0 + interp(v3, v2) * dx, y0 + dy];
      const pL = (): [number, number] => [x0, y0 + interp(v0, v3) * dy];
      const push = (a: [number, number], b: [number, number]) => segs.push(a[0], a[1], b[0], b[1]);
      switch (idx) {
        case 1: case 14: push(pL(), pB()); break;
        case 2: case 13: push(pB(), pR()); break;
        case 3: case 12: push(pL(), pR()); break;
        case 4: case 11: push(pR(), pT()); break;
        case 6: case 9: push(pB(), pT()); break;
        case 7: case 8: push(pL(), pT()); break;
        case 5: {
          const center = (v0 + v1 + v2 + v3) / 4;
          if (center > level) { push(pL(), pT()); push(pB(), pR()); } else { push(pL(), pB()); push(pR(), pT()); }
          break;
        }
        case 10: {
          const center = (v0 + v1 + v2 + v3) / 4;
          if (center > level) { push(pL(), pB()); push(pR(), pT()); } else { push(pL(), pT()); push(pB(), pR()); }
          break;
        }
      }
    }
  }
  return segs;
}
