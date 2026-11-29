import { create } from 'zustand';

export type Projection = 'perspective' | 'orthographic';

export type CameraRequest =
  | { kind: 'preset'; id: string; nonce: number; instant?: boolean }
  | { kind: 'fit'; nonce: number }
  | { kind: 'reset'; nonce: number };

interface CameraState {
  projection: Projection;
  activePreset: string | null;
  request: CameraRequest | null;
  setProjection: (p: Projection) => void;
  toggleProjection: () => void;
  requestPreset: (id: string, projectionHint?: Projection, instant?: boolean) => void;
  requestFit: () => void;
  requestReset: () => void;
  markCustom: () => void;
}

let nonce = 0;

export const useCameraStore = create<CameraState>()((set, get) => ({
  projection: 'perspective',
  activePreset: 'iso',
  request: null,
  setProjection: (projection) => set({ projection }),
  toggleProjection: () => set({ projection: get().projection === 'perspective' ? 'orthographic' : 'perspective' }),
  requestPreset: (id, projectionHint, instant) =>
    set({
      activePreset: id,
      request: { kind: 'preset', id, nonce: ++nonce, instant },
      ...(projectionHint ? { projection: projectionHint } : {}),
    }),
  requestFit: () => set({ request: { kind: 'fit', nonce: ++nonce } }),
  requestReset: () => set({ request: { kind: 'reset', nonce: ++nonce }, activePreset: 'iso', projection: 'perspective' }),
  markCustom: () => {
    if (get().activePreset !== null) set({ activePreset: null });
  },
}));
