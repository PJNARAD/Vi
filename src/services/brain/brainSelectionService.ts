import { create } from 'zustand';
import type { BrainLayerId, BrainViewerAPI, BrainView, SliceAxis } from '../../types/brain';
import { structureById, structures } from '../../data/brain/structures';
import { networkById } from '../../data/brain/networks';

export function requireIds(ids: string[]) {
  const unique = [...new Set(ids)];
  for (const id of unique) if (!structureById[id]) throw new Error(`Unknown anatomical ID: ${id}`);
  return unique;
}
const clamp = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 1;
const defaults = () => ({
  selected: [] as string[], highlighted: [] as string[], networkId: null as string | null,
  isolated: null as string[] | null, hidden: {} as Record<string, boolean>,
  opacity: {} as Record<string, number>, layerHidden: {} as Partial<Record<BrainLayerId, boolean>>,
  layerOpacity: {} as Partial<Record<BrainLayerId, number>>, dimSurroundings: false,
  slice: { axis: 'none' as SliceAxis, position: 0, flipped: false }, multi: false,
});
interface BrainState extends BrainViewerAPI {
  selected: string[]; highlighted: string[]; networkId: string | null; isolated: string[] | null;
  hidden: Record<string, boolean>; opacity: Record<string, number>;
  layerHidden: Partial<Record<BrainLayerId, boolean>>; layerOpacity: Partial<Record<BrainLayerId, number>>;
  dimSurroundings: boolean; multi: boolean;
  slice: { axis: SliceAxis; position: number; flipped: boolean };
  camera: { revision: number; view: BrainView; ids: string[] };
  setVisible(id: string, visible: boolean): void;
  setLayer(id: BrainLayerId, patch: { visible?: boolean; opacity?: number }): void;
  setSlice(patch: Partial<BrainState['slice']>): void;
  setView(view: BrainView): void;
  compare(id: string): void;
  resetSelection(): void; resetVisibility(): void; resetMaterials(): void; resetCamera(): void;
}
function revealZeroOpacity(ids: string[], state: BrainState) {
  return {
    opacity: { ...state.opacity, ...Object.fromEntries(ids.filter(id => state.opacity[id] === 0).map(id => [id, 1])) },
    layerOpacity: { ...state.layerOpacity, ...Object.fromEntries(ids.map(id => structureById[id].layerId).filter(id => state.layerOpacity[id] === 0).map(id => [id, 1])) },
  };
}
export const useBrainStore = create<BrainState>((set, get) => ({
  ...defaults(), camera: { revision: 0, view: 'free', ids: [] },
  selectStructure: (id, additive = false) => {
    requireIds([id]);
    const s = get();
    const selected = additive ? (s.selected.includes(id) ? s.selected.filter(i => i !== id) : [...s.selected, id]) : [id];
    set({ selected, ...revealZeroOpacity([id], s), hidden: { ...s.hidden, [id]: false }, layerHidden: { ...s.layerHidden, [structureById[id].layerId]: false },
      isolated: s.isolated && !s.isolated.includes(id) ? null : s.isolated });
  },
  highlightStructures: ids => {
    const valid = requireIds(ids);
    set(s => ({ highlighted: valid, networkId: null, ...revealZeroOpacity(valid, s),
      hidden: { ...s.hidden, ...Object.fromEntries(valid.map(id => [id, false])) },
      layerHidden: { ...s.layerHidden, ...Object.fromEntries(valid.map(id => [structureById[id].layerId, false])) },
      isolated: valid.length && s.isolated && valid.some(id => !s.isolated!.includes(id)) ? null : s.isolated }));
  },
  isolateStructures: ids => {
    const valid = requireIds(ids);
    const s = get();
    set({ isolated: valid.length ? valid : null, ...revealZeroOpacity(valid, s),
      hidden: { ...s.hidden, ...Object.fromEntries(valid.map(id => [id, false])) },
      layerHidden: { ...s.layerHidden, ...Object.fromEntries(valid.map(id => [structureById[id].layerId, false])) } });
  },
  setStructureOpacity: (id, opacity) => { requireIds([id]); set(s => ({ opacity: { ...s.opacity, [id]: clamp(opacity) } })); },
  focusStructure: id => {
    requireIds([id]);
    const s = get();
    set({ ...revealZeroOpacity([id], s), camera: { revision: s.camera.revision + 1, view: 'free', ids: [id] }, slice: { ...s.slice, axis: 'none' },
      hidden: { ...s.hidden, [id]: false }, layerHidden: { ...s.layerHidden, [structureById[id].layerId]: false },
      isolated: s.isolated && !s.isolated.includes(id) ? null : s.isolated });
  },
  highlightNetwork: id => {
    const network = networkById[id];
    if (!network) throw new Error(`Unknown network: ${id}`);
    const ids = requireIds(network.structureIds);
    set(s => ({ highlighted: ids, networkId: id, isolated: null, hidden: {}, layerHidden: {}, ...revealZeroOpacity(ids, s),
      camera: { revision: s.camera.revision + 1, view: 'free', ids }, slice: { ...s.slice, axis: 'none' } }));
  },
  setVisible: (id, visible) => { requireIds([id]); set(s => ({ hidden: { ...s.hidden, [id]: !visible }, ...(visible ? revealZeroOpacity([id], s) : {}) })); },
  setLayer: (id, patch) => set(s => ({
    layerHidden: patch.visible === undefined ? s.layerHidden : { ...s.layerHidden, [id]: !patch.visible },
    layerOpacity: patch.opacity === undefined ? s.layerOpacity : { ...s.layerOpacity, [id]: clamp(patch.opacity) },
  })),
  setSlice: patch => set(s => ({ slice: { ...s.slice, ...patch, ...(patch.position !== undefined ? { position: Math.max(-2, Math.min(2, Number.isFinite(patch.position) ? patch.position : 0)) } : {}) } })),
  setView: view => {
    const s = get();
    const axis: SliceAxis = view === 'coronal' || view === 'axial' ? view : 'none';
    set({ camera: { revision: s.camera.revision + 1, view, ids: [] }, slice: { axis, position: 0, flipped: false },
      ...(view === 'medial' ? { isolated: structures.filter(s => s.side === 'right').map(s => s.id), hidden: {}, layerHidden: {} } : {}) });
  },
  compare: id => {
    requireIds([id]);
    const ids = [id, structureById[id].homologId];
    set(s => ({ selected: ids, hidden: {}, layerHidden: {}, isolated: ids, ...revealZeroOpacity(ids, s),
      slice: { ...s.slice, axis: 'none' }, camera: { revision: s.camera.revision + 1, view: 'free', ids } }));
  },
  resetSelection: () => set({ selected: [], highlighted: [], networkId: null }),
  resetVisibility: () => set({ hidden: {}, layerHidden: {}, isolated: null }),
  resetMaterials: () => set({ opacity: {}, layerOpacity: {}, dimSurroundings: false }),
  resetCamera: () => set(s => ({ camera: { revision: s.camera.revision + 1, view: 'free', ids: [] } })),
  resetBrainView: () => set(s => ({ ...defaults(), camera: { revision: s.camera.revision + 1, view: 'free', ids: [] } })),
}));
/** Framework-independent facade. Import this from future disorder/learning modules. */
export const brainViewer: BrainViewerAPI = {
  selectStructure: (...args) => useBrainStore.getState().selectStructure(...args),
  highlightStructures: ids => useBrainStore.getState().highlightStructures(ids),
  isolateStructures: ids => useBrainStore.getState().isolateStructures(ids),
  setStructureOpacity: (id, opacity) => useBrainStore.getState().setStructureOpacity(id, opacity),
  focusStructure: id => useBrainStore.getState().focusStructure(id),
  highlightNetwork: id => useBrainStore.getState().highlightNetwork(id),
  resetBrainView: () => useBrainStore.getState().resetBrainView(),
};
export function structureAppearance(id: string, state: BrainState) {
  const s = structureById[id];
  if (!s) throw new Error(`Unknown anatomical ID: ${id}`);
  const opacity = (state.opacity[id] ?? 1) * (state.layerOpacity[s.layerId] ?? 1)
    * (state.dimSurroundings && (state.selected.length || state.highlighted.length) && !state.selected.includes(id) && !state.highlighted.includes(id) ? 0.12 : 1);
  return { visible: !state.hidden[id] && !state.layerHidden[s.layerId] && (!state.isolated || state.isolated.includes(id)) && opacity > 0,
    opacity, selected: state.selected.includes(id), highlighted: state.highlighted.includes(id) };
}
