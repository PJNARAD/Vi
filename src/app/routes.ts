import { create } from 'zustand';
import { useCameraStore } from '../store/useCameraStore';

export const MODULE_IDS = ['overview', 'waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric', 'neuron', 'brain', 'telecom', 'learn', 'worklog', 'settings'] as const;
export type ModuleId = (typeof MODULE_IDS)[number];

export function isModuleId(v: string | null): v is ModuleId {
  return !!v && (MODULE_IDS as readonly string[]).includes(v);
}

interface RouteState {
  module: ModuleId;
  /** bumps on every navigation so listeners can react */
  nav: number;
  go: (m: ModuleId, opts?: { replace?: boolean; params?: Record<string, string> }) => void;
}

/** Fresh camera for each explorer so a view from one module never leaks into another. */
export function resetCameraForModule() {
  useCameraStore.setState({ projection: 'perspective', activePreset: 'iso', request: null });
}

export const useRoute = create<RouteState>()((set, get) => ({
  module: 'overview',
  nav: 0,
  go: (m, opts) => {
    if (m !== get().module) resetCameraForModule();
    set({ module: m, nav: get().nav + 1 });
    const qs = new URLSearchParams({ m, ...(opts?.params ?? {}) });
    const url = `${window.location.pathname}?${qs.toString()}`;
    if (opts?.replace) window.history.replaceState({ m }, '', url);
    else window.history.pushState({ m }, '', url);
    window.scrollTo?.(0, 0);
  },
}));
