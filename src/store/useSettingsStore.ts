import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useMediaQuery } from '../hooks/useMediaQuery';

export type RendererPreference = 'auto' | 'webgpu' | 'webgl';
export type QualityMode = 'auto' | 'high' | 'medium' | 'low';
export type Appearance = 'dotted' | 'dark' | 'white';
export type MotionPreference = 'system' | 'reduce' | 'full';

export interface Settings {
  appearance: Appearance;
  rendererPreference: RendererPreference;
  quality: QualityMode;
  motion: MotionPreference;
  showGrid: boolean;
  showAxes: boolean;
  showTickLabels: boolean;
  autoOrthographic: boolean;
  diagnostics: boolean;
  showGizmo: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  appearance: 'dotted',
  rendererPreference: 'auto',
  quality: 'auto',
  motion: 'system',
  showGrid: true,
  showAxes: true,
  showTickLabels: true,
  autoOrthographic: true,
  diagnostics: false,
  showGizmo: true,
};

interface SettingsState extends Settings {
  set: (patch: Partial<Settings>) => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'vi-settings-v1',
      partialize: (s) => {
        const { set: _s, reset: _r, ...rest } = s;
        void _s;
        void _r;
        return rest;
      },
    },
  ),
);

const systemReduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function prefersReducedMotion(): boolean {
  const m = useSettingsStore.getState().motion;
  return m === 'reduce' || (m === 'system' && systemReduced());
}

export function useReducedMotion(): boolean {
  const m = useSettingsStore((s) => s.motion);
  const systemPrefersReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  return m === 'reduce' || (m === 'system' && systemPrefersReduced);
}

export function qualityProfile(q: QualityMode) {
  switch (q) {
    case 'low':
      return { dpr: [1, 1] as [number, number], sampleScale: 0.45, antialias: false };
    case 'medium':
      return { dpr: [1, 1.5] as [number, number], sampleScale: 0.7, antialias: true };
    default:
      return { dpr: [1, 2] as [number, number], sampleScale: 1, antialias: true };
  }
}
