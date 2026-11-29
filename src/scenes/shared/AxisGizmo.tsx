import { forwardRef, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { AXIS_COLORS } from './colors';
import { type AxisMapping, mathToWorld } from './mapping';

export interface GizmoHandle {
  update: (camera: THREE.Camera, mapping: AxisMapping) => void;
}

const AXES = [
  { key: 'x', v: [1, 0, 0] as [number, number, number] },
  { key: 'y', v: [0, 1, 0] as [number, number, number] },
  { key: 'z', v: [0, 0, 1] as [number, number, number] },
] as const;

/** Orientation indicator (HTML/SVG overlay) showing where the MATH axes point on screen. */
export const AxisGizmo = forwardRef<GizmoHandle, { labels?: { x?: string; y?: string; z?: string } }>(function AxisGizmo({ labels }, ref) {
  const lines = useRef<(SVGLineElement | null)[]>([]);
  const texts = useRef<(SVGTextElement | null)[]>([]);
  const q = useRef(new THREE.Quaternion());
  const v = useRef(new THREE.Vector3());
  useImperativeHandle(ref, () => ({
    update: (camera, mapping) => {
      q.current.copy(camera.quaternion).invert();
      AXES.forEach((a, i) => {
        const w = mathToWorld(mapping, a.v);
        v.current.set(w[0], w[1], w[2]).applyQuaternion(q.current);
        const x = 32 + v.current.x * 22;
        const y = 32 - v.current.y * 22;
        const line = lines.current[i];
        const text = texts.current[i];
        if (line) {
          line.setAttribute('x2', x.toFixed(1));
          line.setAttribute('y2', y.toFixed(1));
          line.style.opacity = v.current.z < -0.2 ? '0.45' : '1';
        }
        if (text) {
          text.setAttribute('x', (32 + v.current.x * 29).toFixed(1));
          text.setAttribute('y', (32 - v.current.y * 29 + 3.5).toFixed(1));
        }
      });
    },
  }));
  return (
    <svg className="viewport__gizmo" viewBox="0 0 64 64" width="64" height="64" aria-hidden>
      <circle cx="32" cy="32" r="30" fill="rgba(17,21,29,0.7)" stroke="rgba(255,255,255,0.1)" />
      {AXES.map((a, i) => (
        <g key={a.key}>
          <line ref={(el) => void (lines.current[i] = el)} x1="32" y1="32" x2="32" y2="32" stroke={AXIS_COLORS[a.key]} strokeWidth="2.2" strokeLinecap="round" />
          <text ref={(el) => void (texts.current[i] = el)} x="32" y="32" fill={AXIS_COLORS[a.key]} fontSize="9" fontWeight="700" textAnchor="middle">
            {labels?.[a.key] ?? a.key.toUpperCase()}
          </text>
        </g>
      ))}
    </svg>
  );
});
