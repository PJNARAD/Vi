/** Non-persisted runtime state: renderer status, diagnostics, adaptive quality, toasts, interaction locks. */
import { create } from 'zustand';

export type BackendName = 'WebGPU' | 'WebGL2' | 'WebGL2 (WebGPURenderer fallback backend)' | 'none';

export interface RendererStatus {
  checked: boolean;
  webgpuAvailable: boolean;
  webgpuReason: string;
  webgl2Available: boolean;
  active: BackendName;
  lastError: string | null;
  forceWebGL: boolean;
}

export interface Diagnostics {
  fps: number;
  frameMs: number;
  triangles: number;
  points: number;
  lines: number;
  calls: number;
  geometries: number;
  textures: number;
  dpr: number;
  vertices: number;
  width: number;
  height: number;
  scene: string;
  at: number;
}

export interface Toast {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

interface RuntimeState {
  renderer: RendererStatus;
  diagnostics: Diagnostics;
  adaptiveScale: number;
  adaptiveDpr: number | null;
  interactionLock: number;
  toasts: Toast[];
  renderErrors: string[];
  setRenderer: (patch: Partial<RendererStatus>) => void;
  setDiagnostics: (d: Diagnostics) => void;
  setAdaptive: (patch: { adaptiveScale?: number; adaptiveDpr?: number | null }) => void;
  lockInteraction: () => void;
  unlockInteraction: () => void;
  toast: (message: string, tone?: Toast['tone']) => void;
  dismissToast: (id: number) => void;
  logRenderError: (msg: string) => void;
}

let toastId = 0;

export const useRuntimeStore = create<RuntimeState>()((set, get) => ({
  renderer: {
    checked: false,
    webgpuAvailable: false,
    webgpuReason: 'not checked yet',
    webgl2Available: true,
    active: 'none',
    lastError: null,
    forceWebGL: false,
  },
  diagnostics: { fps: 0, frameMs: 0, triangles: 0, points: 0, lines: 0, calls: 0, geometries: 0, textures: 0, dpr: 1, vertices: 0, width: 0, height: 0, scene: '', at: 0 },
  adaptiveScale: 1,
  adaptiveDpr: null,
  interactionLock: 0,
  toasts: [],
  renderErrors: [],
  setRenderer: (patch) => set({ renderer: { ...get().renderer, ...patch } }),
  setDiagnostics: (diagnostics) => set({ diagnostics }),
  setAdaptive: (patch) => set(patch),
  lockInteraction: () => set({ interactionLock: get().interactionLock + 1 }),
  unlockInteraction: () => set({ interactionLock: Math.max(0, get().interactionLock - 1) }),
  toast: (message, tone = 'info') => {
    const id = ++toastId;
    set({ toasts: [...get().toasts.slice(-3), { id, message, tone }] });
    setTimeout(() => get().dismissToast(id), 3200);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
  logRenderError: (msg) => set({ renderErrors: [...get().renderErrors.slice(-9), `${new Date().toLocaleTimeString()} — ${msg}`] }),
}));

export const toast = (message: string, tone: Toast['tone'] = 'info') => useRuntimeStore.getState().toast(message, tone);
