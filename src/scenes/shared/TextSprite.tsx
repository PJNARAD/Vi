import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface Entry {
  texture: THREE.CanvasTexture;
  aspect: number;
}

/**
 * One texture cache per renderer instance: a texture that has been through one backend (e.g. a
 * WebGPU renderer that was later lost) must not be handed to a replacement renderer, which would
 * otherwise draw nothing for every cached label.
 */
const caches = new WeakMap<object, Map<string, Entry>>();
const MAX_ENTRIES = 600;

function makeEntry(text: string, color: string, weight: number, background?: string): Entry {
  const fontPx = 64;
  const pad = 14;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `${weight} ${fontPx}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  let width = 64;
  if (ctx) {
    ctx.font = font;
    width = Math.ceil(ctx.measureText(text).width);
  }
  canvas.width = width + pad * 2;
  canvas.height = fontPx + pad * 2;
  if (ctx) {
    ctx.font = font;
    if (background) {
      ctx.fillStyle = background;
      const r = 18;
      ctx.beginPath();
      ctx.roundRect?.(2, 2, canvas.width - 4, canvas.height - 4, r);
      ctx.fill();
    }
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(9,10,15,0.85)';
    if (!background) ctx.strokeText(text, canvas.width / 2, canvas.height / 2 + 2);
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return { texture, aspect: canvas.width / canvas.height };
}

export function getTextEntry(owner: object, text: string, color: string, weight = 500, background?: string): Entry {
  let cache = caches.get(owner);
  if (!cache) {
    cache = new Map();
    caches.set(owner, cache);
  }
  const key = `${text}\u0000${color}\u0000${weight}\u0000${background ?? ''}`;
  let e = cache.get(key);
  if (e) {
    // refresh LRU position
    cache.delete(key);
    cache.set(key, e);
    return e;
  }
  e = makeEntry(text, color, weight, background);
  cache.set(key, e);
  if (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value as string;
    cache.get(oldest)?.texture.dispose();
    cache.delete(oldest);
  }
  return e;
}

export interface TextSpriteProps {
  text: string;
  position: [number, number, number];
  color?: string;
  /** label height in world units */
  size?: number;
  weight?: number;
  background?: string;
  /** keep text readable through geometry */
  depthTest?: boolean;
  visible?: boolean;
  center?: [number, number];
  /** on-screen height limits in CSS pixels (labels never become unreadably small or huge) */
  minPx?: number;
  maxPx?: number;
}

const _v = new THREE.Vector3();

/** Camera-facing text label rendered from a cached canvas texture (works with WebGL2 and WebGPU). */
export function TextSprite({ text, position, color = '#A8B2C1', size = 0.32, weight = 500, background, depthTest = false, visible = true, center = [0.5, 0.5], minPx = 9, maxPx = 20 }: TextSpriteProps) {
  const gl = useThree((st) => st.gl);
  const entry = useMemo(() => getTextEntry(gl, text, color, weight, background), [gl, text, color, weight, background]);
  const ref = useRef<THREE.Sprite>(null);
  const centerVec = useMemo(() => new THREE.Vector2(center[0], center[1]), [center[0], center[1]]);
  useFrame(({ camera, size: viewport }) => {
    const s = ref.current;
    if (!s) return;
    // world units per CSS pixel at the sprite's position
    let upp: number;
    if ((camera as THREE.OrthographicCamera).isOrthographicCamera) upp = 1 / (camera as THREE.OrthographicCamera).zoom;
    else {
      s.getWorldPosition(_v);
      const d = _v.distanceTo(camera.position);
      upp = (2 * d * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) / Math.max(1, viewport.height);
    }
    const h = Math.min(Math.max(size, minPx * upp), maxPx * upp);
    s.scale.set(h * entry.aspect, h, 1);
  });
  return (
    <sprite ref={ref} position={position} scale={[size * entry.aspect, size, 1]} renderOrder={20} visible={visible} center={centerVec}>
      <spriteMaterial map={entry.texture} transparent depthTest={depthTest} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
