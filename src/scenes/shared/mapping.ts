/**
 * Mapping between MATH coordinates (what the explorer's formulas use) and three.js WORLD
 * coordinates (always Y-up).
 *  - 'y-up': identity. Front = XY plane, Top = XZ plane, Side = YZ plane.
 *  - 'z-up': math (x, y, z) → world (x, z, −y). Used for z = f(x, y) style scenes so that the
 *            function value is the vertical axis. It is a proper rotation (handedness preserved).
 */
import * as THREE from 'three';

export type AxisMapping = 'y-up' | 'z-up';
export type V3 = [number, number, number];

export function mathToWorld(m: AxisMapping, v: V3): V3 {
  return m === 'y-up' ? [v[0], v[1], v[2]] : [v[0], v[2], -v[1]];
}

export function worldToMath(m: AxisMapping, v: V3): V3 {
  return m === 'y-up' ? [v[0], v[1], v[2]] : [v[0], -v[2], v[1]];
}

/** Euler rotation for a <group> so that children can be authored in math coordinates. */
export function mappingRotation(m: AxisMapping): [number, number, number] {
  return m === 'y-up' ? [0, 0, 0] : [-Math.PI / 2, 0, 0];
}

export interface Bounds {
  min: V3;
  max: V3;
}

export function boundsCenter(b: Bounds): V3 {
  return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
}

export function boundsRadius(b: Bounds): number {
  return Math.max(0.5, 0.5 * Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]));
}

export interface CameraPreset {
  id: string;
  label: string;
  /** short label for compact toolbars */
  short: string;
  /** direction from target to camera, in MATH coordinates */
  dir: V3;
  /** desired screen-up direction, in MATH coordinates (must be ⟂ dir) */
  up: V3;
  projection?: 'perspective' | 'orthographic';
  description: string;
  /** keyboard shortcut digit */
  key?: string;
}

/**
 * Generic presets. For y-up scenes: Front = XY (from +Z), Top = XZ (from +Y, +Z points down-screen),
 * Side = YZ (from −X so that +Z points right). For z-up scenes the planes follow the math axes.
 */
export function defaultPresets(m: AxisMapping): CameraPreset[] {
  if (m === 'y-up') {
    return [
      { id: 'iso', label: '3D Isometric', short: 'Iso', dir: [1, 1, 1], up: [0, 1, 0], projection: 'perspective', description: 'Equal-angle 3D view', key: '1' },
      { id: 'xy', label: 'Front · XY', short: 'XY', dir: [0, 0, 1], up: [0, 1, 0], projection: 'orthographic', description: 'Looking down −Z: X → right, Y → up', key: '2' },
      { id: 'xz', label: 'Top · XZ', short: 'XZ', dir: [0, 1, 0], up: [0, 0, -1], projection: 'orthographic', description: 'Looking down −Y: X → right, Z → down', key: '3' },
      { id: 'yz', label: 'Side · YZ', short: 'YZ', dir: [-1, 0, 0], up: [0, 1, 0], projection: 'orthographic', description: 'Looking along +X: Z → right, Y → up', key: '4' },
    ];
  }
  return [
    { id: 'iso', label: '3D Isometric', short: 'Iso', dir: [1, 1, 1], up: [0, 0, 1], projection: 'perspective', description: 'Equal-angle 3D view', key: '1' },
    { id: 'xy', label: 'Top · XY', short: 'XY', dir: [0, 0, 1], up: [0, 1, 0], projection: 'orthographic', description: 'Looking down −z: x → right, y → up', key: '2' },
    { id: 'xz', label: 'Front · XZ', short: 'XZ', dir: [0, -1, 0], up: [0, 0, 1], projection: 'orthographic', description: 'Looking along +y: x → right, z → up', key: '3' },
    { id: 'yz', label: 'Side · YZ', short: 'YZ', dir: [1, 0, 0], up: [0, 0, 1], projection: 'orthographic', description: 'Looking along −x: y → right, z → up', key: '4' },
  ];
}

/**
 * Camera pose (world space) realising a preset with OrbitControls' fixed world-up (+Y).
 * When the view direction is (anti)parallel to +Y the desired screen-up is obtained by nudging
 * the camera a tiny amount (polar angle ε) — this keeps OrbitControls well-defined.
 */
export function presetPose(m: AxisMapping, preset: CameraPreset): { dir: THREE.Vector3 } {
  const dir = new THREE.Vector3(...mathToWorld(m, preset.dir)).normalize();
  const up = new THREE.Vector3(...mathToWorld(m, preset.up)).normalize();
  const vertical = dir.y;
  if (Math.abs(vertical) > 0.9999) {
    const eps = 2e-3;
    // top view (dir·Y > 0): offset opposite to desired up; bottom view: along desired up
    dir.addScaledVector(up, vertical > 0 ? -eps : eps).normalize();
  }
  return { dir };
}
