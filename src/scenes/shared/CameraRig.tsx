/**
 * Camera system: perspective + orthographic cameras sharing one OrbitControls instance,
 * smooth (slerped) transitions between presets, framing that preserves scale when switching
 * projection, optional target following, and recovery (fit / reset).
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useCameraStore } from '../../store/useCameraStore';
import { useRuntimeStore } from '../../store/useRuntimeStore';
import { prefersReducedMotion } from '../../store/useSettingsStore';
import { type AxisMapping, type Bounds, type CameraPreset, type V3, boundsCenter, boundsRadius, mathToWorld, presetPose } from './mapping';

const FOV = 42;
const TRANSITION_MS = 650;

interface Transition {
  start: number;
  duration: number;
  fromDir: THREE.Vector3;
  toDir: THREE.Vector3;
  fromDist: number;
  toDist: number;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
  fromZoom: number;
  toZoom: number;
}

export interface CameraRigProps {
  mapping: AxisMapping;
  bounds: Bounds;
  presets: CameraPreset[];
  /** returns a MATH-space point the camera target should follow (e.g. a moving Sun) */
  follow?: (() => V3 | null) | null;
  onFrame?: (camera: THREE.Camera) => void;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Project the bounds box onto the view basis to get the framed width/height/depth. */
function frameExtents(bounds: Bounds, mapping: AxisMapping, dir: THREE.Vector3) {
  const cam = new THREE.Object3D();
  cam.position.copy(dir);
  cam.up.set(0, 1, 0);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const fwd = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 2);
  const c = new THREE.Vector3(...mathToWorld(mapping, boundsCenter(bounds)));
  let w = 0;
  let h = 0;
  let d = 0;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(...mathToWorld(mapping, [i & 1 ? bounds.max[0] : bounds.min[0], i & 2 ? bounds.max[1] : bounds.min[1], i & 4 ? bounds.max[2] : bounds.min[2]])).sub(c);
    w = Math.max(w, Math.abs(p.dot(right)));
    h = Math.max(h, Math.abs(p.dot(up)));
    d = Math.max(d, Math.abs(p.dot(fwd)));
  }
  return { w: Math.max(w, 0.25), h: Math.max(h, 0.25), d };
}

export function CameraRig({ mapping, bounds, presets, follow, onFrame }: CameraRigProps) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const set = useThree((s) => s.set);
  const projection = useCameraStore((s) => s.projection);
  const request = useCameraStore((s) => s.request);
  const locked = useRuntimeStore((s) => s.interactionLock > 0);

  const cams = useMemo(() => {
    const persp = new THREE.PerspectiveCamera(FOV, 1, 0.01, 2000);
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 5000);
    return { persp, ortho };
  }, []);

  const controls = useMemo(() => {
    const c = new OrbitControls(cams.persp, gl.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.screenSpacePanning = true;
    c.rotateSpeed = 0.8;
    c.zoomToCursor = false;
    return c;
  }, [gl, cams]);

  const transition = useRef<Transition | null>(null);
  const lastFollow = useRef<THREE.Vector3 | null>(null);
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const boundsRef = useRef(bounds);
  boundsRef.current = bounds;

  const radius = boundsRadius(bounds);
  const center = useMemo(() => new THREE.Vector3(...mathToWorld(mapping, boundsCenter(bounds))), [mapping, bounds]);

  const active = () => (useCameraStore.getState().projection === 'orthographic' ? cams.ortho : cams.persp);

  const updateFrustum = (cam: THREE.Camera) => {
    const { width, height } = sizeRef.current;
    if (cam instanceof THREE.PerspectiveCamera) {
      cam.aspect = width / Math.max(1, height);
    } else if (cam instanceof THREE.OrthographicCamera) {
      cam.left = -width / 2;
      cam.right = width / 2;
      cam.top = height / 2;
      cam.bottom = -height / 2;
    }
    (cam as THREE.PerspectiveCamera).updateProjectionMatrix();
  };

  /** distance (perspective) and zoom (orthographic) that frame the bounds from `dir` */
  const framing = (dir: THREE.Vector3) => {
    const { width, height } = sizeRef.current;
    const ext = frameExtents(boundsRef.current, mapping, dir);
    const margin = 1.06;
    const vfov = (FOV * Math.PI) / 180;
    const aspect = width / Math.max(1, height);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const dist = Math.max((ext.h * margin) / Math.tan(vfov / 2), (ext.w * margin) / Math.tan(hfov / 2)) + ext.d * 0.4;
    const zoom = Math.min(width / (2 * ext.w * margin), height / (2 * ext.h * margin));
    return { dist, zoom };
  };

  const orthoDistance = () => Math.max(radius * 6, 20);

  const startTransition = (toDir: THREE.Vector3, toTarget: THREE.Vector3, instant: boolean) => {
    const cam = active();
    const target = controls.target.clone();
    const offset = cam.position.clone().sub(target);
    const fromDist = offset.length() || 1;
    const fromDir = offset.normalize();
    const { dist, zoom } = framing(toDir);
    const isOrtho = cam === cams.ortho;
    const t: Transition = {
      start: performance.now(),
      duration: instant || prefersReducedMotion() ? 0 : TRANSITION_MS,
      fromDir,
      toDir: toDir.clone().normalize(),
      fromDist,
      toDist: isOrtho ? orthoDistance() : dist,
      fromTarget: target,
      toTarget: toTarget.clone(),
      fromZoom: cams.ortho.zoom,
      toZoom: isOrtho ? zoom : cams.ortho.zoom,
    };
    transition.current = t;
  };

  const presetById = (id: string) => presets.find((p) => p.id === id) ?? presets[0];

  // Register the active camera and controls with R3F.
  useLayoutEffect(() => {
    const cam = active();
    updateFrustum(cams.persp);
    updateFrustum(cams.ortho);
    controls.object = cam as THREE.PerspectiveCamera;
    set({ camera: cam as THREE.PerspectiveCamera });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initial pose.
  useLayoutEffect(() => {
    const p = presetById(useCameraStore.getState().activePreset ?? 'iso');
    const { dir } = presetPose(mapping, p);
    const { dist, zoom } = framing(dir);
    controls.target.copy(center);
    cams.persp.position.copy(center).addScaledVector(dir, dist);
    cams.ortho.position.copy(center).addScaledVector(dir, orthoDistance());
    cams.ortho.zoom = zoom;
    updateFrustum(cams.ortho);
    controls.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the frustum in sync with the canvas size.
  useEffect(() => {
    updateFrustum(cams.persp);
    updateFrustum(cams.ortho);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height]);

  // Zoom / distance limits relative to the scene size.
  useEffect(() => {
    controls.minDistance = radius * 0.08;
    controls.maxDistance = radius * 14;
    const { zoom } = framing(new THREE.Vector3(1, 1, 1).normalize());
    controls.minZoom = zoom / 15;
    controls.maxZoom = zoom * 60;
    cams.persp.near = Math.max(0.005, radius / 400);
    cams.persp.far = radius * 60;
    cams.persp.updateProjectionMatrix();
    cams.ortho.far = orthoDistance() * 4;
    cams.ortho.updateProjectionMatrix();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radius]);

  // Switch projection while preserving the visible framing.
  const firstProjection = useRef(true);
  useLayoutEffect(() => {
    if (firstProjection.current) {
      firstProjection.current = false;
      return;
    }
    const to = projection === 'orthographic' ? cams.ortho : cams.persp;
    const from = to === cams.ortho ? cams.persp : cams.ortho;
    const target = controls.target;
    const dir = from.position.clone().sub(target).normalize();
    const tanHalf = Math.tan(((FOV * Math.PI) / 180) / 2);
    const h = Math.max(1, sizeRef.current.height);
    if (to === cams.ortho) {
      const dist = from.position.distanceTo(target);
      const visibleH = 2 * dist * tanHalf;
      cams.ortho.zoom = h / visibleH;
      cams.ortho.position.copy(target).addScaledVector(dir, orthoDistance());
    } else {
      const visibleH = h / cams.ortho.zoom;
      const dist = THREE.MathUtils.clamp(visibleH / (2 * tanHalf), controls.minDistance, controls.maxDistance);
      cams.persp.position.copy(target).addScaledVector(dir, dist);
    }
    if (transition.current) {
      const tr = transition.current;
      if (to === cams.ortho) {
        tr.toDist = orthoDistance();
        tr.fromDist = orthoDistance();
        tr.fromZoom = cams.ortho.zoom;
        tr.toZoom = framing(tr.toDir).zoom;
      } else {
        tr.fromDist = cams.persp.position.distanceTo(target);
        tr.toDist = framing(tr.toDir).dist;
      }
    }
    updateFrustum(to);
    controls.object = to as THREE.PerspectiveCamera;
    set({ camera: to as THREE.PerspectiveCamera });
    controls.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projection]);

  // Respond to toolbar requests.
  const lastNonce = useRef<number>(request?.nonce ?? 0);
  useEffect(() => {
    if (!request || request.nonce === lastNonce.current) return;
    lastNonce.current = request.nonce;
    if (request.kind === 'preset') {
      const { dir } = presetPose(mapping, presetById(request.id));
      startTransition(dir, center, !!request.instant);
    } else if (request.kind === 'fit') {
      const dir = active().position.clone().sub(controls.target).normalize();
      startTransition(dir, center, false);
    } else if (request.kind === 'reset') {
      const { dir } = presetPose(mapping, presetById('iso'));
      startTransition(dir, center, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  // User interaction → the view no longer matches a named preset.
  useEffect(() => {
    const onStart = () => {
      transition.current = null;
      useCameraStore.getState().markCustom();
    };
    controls.addEventListener('start', onStart);
    return () => controls.removeEventListener('start', onStart);
  }, [controls]);

  useEffect(() => {
    controls.enabled = !locked;
  }, [locked, controls]);

  useEffect(() => () => controls.dispose(), [controls]);

  const tmpQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpV = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const cam = active();
    // follow a moving target (translate camera + target together)
    if (follow) {
      const p = follow();
      if (p) {
        const w = tmpV.set(...mathToWorld(mapping, p));
        if (lastFollow.current) {
          const delta = w.clone().sub(lastFollow.current);
          if (delta.lengthSq() > 0) {
            cam.position.add(delta);
            controls.target.add(delta);
            if (transition.current) {
              transition.current.fromTarget.add(delta);
              transition.current.toTarget.add(delta);
            }
          }
          lastFollow.current.copy(w);
        } else lastFollow.current = w.clone();
      }
    } else lastFollow.current = null;

    const tr = transition.current;
    if (tr) {
      const k = tr.duration === 0 ? 1 : Math.min(1, (performance.now() - tr.start) / tr.duration);
      const e = ease(k);
      tmpQ.setFromUnitVectors(tr.fromDir, tr.toDir);
      const q = new THREE.Quaternion().slerp(tmpQ, e);
      const dir = tr.fromDir.clone().applyQuaternion(q);
      const dist = THREE.MathUtils.lerp(tr.fromDist, tr.toDist, e);
      controls.target.lerpVectors(tr.fromTarget, tr.toTarget, e);
      cam.position.copy(controls.target).addScaledVector(dir, dist);
      if (cam === cams.ortho) {
        cams.ortho.zoom = THREE.MathUtils.lerp(tr.fromZoom, tr.toZoom, e);
        cams.ortho.updateProjectionMatrix();
      }
      if (k >= 1) transition.current = null;
    }
    controls.update();
    onFrame?.(cam);
  }, -1);

  return null;
}
