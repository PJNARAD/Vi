/**
 * Shareable URL state. Format: ?m=<module>&cam=<preset>&proj=<p|o>&<module params…>
 * Module parameters are validated by each explorer's schema; malformed values are ignored
 * (with a notice), never trusted.
 */
import { useEffect } from 'react';
import { useCameraStore } from '../store/useCameraStore';
import { toast } from '../store/useRuntimeStore';
import { MODULES } from './modules';
import { type ModuleId, isModuleId, useRoute } from './routes';

const RESERVED = new Set(['m', 'cam', 'proj']);

export function buildShareUrl(): string {
  const m = useRoute.getState().module;
  const qs = new URLSearchParams({ m });
  const cam = useCameraStore.getState();
  const entry = MODULES[m];
  if (entry.params) {
    if (cam.activePreset) qs.set('cam', cam.activePreset);
    qs.set('proj', cam.projection === 'orthographic' ? 'o' : 'p');
    for (const [k, v] of Object.entries(entry.params.serialize())) qs.set(k, v);
  }
  return `${window.location.origin}${window.location.pathname}?${qs.toString()}`;
}

export function applyUrl(search: string, notify = true): ModuleId {
  const qs = new URLSearchParams(search);
  const raw = qs.get('m');
  const m: ModuleId = isModuleId(raw) ? raw : 'overview';
  if (raw && !isModuleId(raw) && notify) toast(`Unknown module “${raw.slice(0, 40)}” in the link — showing the overview.`, 'error');
  const entry = MODULES[m];
  if (entry.params) {
    const rejected = entry.params.hydrate(qs);
    const unknown = [...qs.keys()].filter((k) => !RESERVED.has(k) && !(k in entry.params!.schema));
    if (notify && (rejected.length || unknown.length)) toast(`Ignored invalid link parameters: ${[...rejected, ...unknown].join(', ').slice(0, 120)}`, 'error');
  }
  const cam = qs.get('cam');
  const proj = qs.get('proj');
  const presetIds: string[] = entry.presetIds ?? ['iso', 'xy', 'xz', 'yz'];
  useCameraStore.setState({
    activePreset: cam && presetIds.includes(cam) ? cam : 'iso',
    projection: proj === 'o' ? 'orthographic' : 'perspective',
    request: null,
  });
  useRoute.setState({ module: m, nav: useRoute.getState().nav + 1 });
  return m;
}

/** Keeps the address bar in sync with the active explorer's parameters (debounced replaceState). */
export function useUrlSync() {
  const module = useRoute((s) => s.module);
  useEffect(() => {
    const onPop = () => applyUrl(window.location.search, false);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  useEffect(() => {
    const entry = MODULES[module];
    let timer: ReturnType<typeof setTimeout> | null = null;
    const write = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          const url = buildShareUrl().replace(window.location.origin, '');
          window.history.replaceState({ m: module }, '', url);
        } catch {
          /* history API unavailable (sandboxed iframe) — sharing still works via the Share button */
        }
      }, 300);
    };
    const unsubs = [useCameraStore.subscribe(write)];
    if (entry.params) unsubs.push(entry.params.subscribe(write));
    return () => {
      unsubs.forEach((u) => u());
      if (timer) clearTimeout(timer);
    };
  }, [module]);
}
