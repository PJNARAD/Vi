/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, it, expect, beforeEach } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Mesh, Raycaster, Vector3 } from 'three';
import { structures, structureById, searchStructures, layers } from '../data/brain/structures';
import { networks } from '../data/brain/networks';
import { sourceById } from '../data/brain/sources';
import { validateDisorder } from '../data/brain/disorders';
import { brainViewer, useBrainStore, structureAppearance } from '../services/brain/brainSelectionService';
import { slicePlane, intersectsSlice, validateMeshIds, boundsFor } from '../services/brain/brainModelLoader';
import type { BrainDisorder } from '../types/brain';

beforeEach(() => brainViewer.resetBrainView());
describe('anatomical registry', () => {
  it('contains 68 unique actual cortical parcel mappings, paired across hemispheres', () => {
    expect(structures).toHaveLength(68);
    expect(new Set(structures.map(s => s.id)).size).toBe(68);
    for (const s of structures) {
      expect(s.meshIds).toEqual([s.id]);
      expect(structureById[s.homologId].homologId).toBe(s.id);
      expect(structureById[s.homologId].side).not.toBe(s.side);
      expect(layers.some(l => l.id === s.layerId)).toBe(true);
      expect(s.sourceIds.every(id => !!sourceById[id])).toBe(true);
      expect(s.neighborIds.every(id => structureById[id].neighborIds.includes(s.id))).toBe(true);
      expect(s.bounds[0][0] + s.bounds[1][0]).toSatisfy((x: number) => s.side === 'left' ? x < 0 : x > 0);
    }
  });
  it('searches names, aliases, categories, sides and educational functions', () => {
    expect(searchStructures('fusiform')).toHaveLength(2);
    expect(searchStructures('left fusiform')[0].id).toBe('ctx-lh-fusiform');
    expect(searchStructures('Heschl')).toHaveLength(2);
    expect(searchStructures('recognition').length).toBeGreaterThan(2);
    expect(searchStructures('cortical parcel')).toHaveLength(68);
    expect(searchStructures('hippocampus')).toHaveLength(0);
    expect(searchStructures('left hemisphere')).toHaveLength(34);
    expect(searchStructures('frontal lobe').length).toBeGreaterThan(10);
  });
  it('rejects missing, extra and duplicate geometry mappings', () => {
    const ids = structures.map(s => s.id);
    expect(() => validateMeshIds(ids)).not.toThrow();
    expect(() => validateMeshIds(ids.slice(1))).toThrow(/Unsupported/);
    expect(() => validateMeshIds([...ids, ids[0]])).toThrow(/Unsupported/);
  });
  it('resolves every network and disorder reference, including nested subtypes', () => {
    for (const n of networks) {
      expect(n.structureIds.every(id => !!structureById[id])).toBe(true);
      expect(n.sourceIds.every(id => !!sourceById[id])).toBe(true);
    }
    const record: BrainDisorder = { id: 'example-only', name: 'Schema test', category: 'test', overview: '', symptoms: [],
      affectedStructureIds: ['ctx-lh-fusiform'], affectedNetworkIds: ['visual-recognition'], references: [sourceById.haxby], limitations: ['Not clinical content'] };
    expect(validateDisorder(record)).toEqual([]);
    expect(validateDisorder({ ...record, subtypes: [{ ...record, affectedStructureIds: ['invented-nucleus'] }] })).toEqual(['Unknown structure: invented-nucleus']);
    expect(validateDisorder({ ...record, affectedNetworkIds: ['missing'] })).toContain('Unknown network: missing');
  });
});

describe('interaction API', () => {
  it.each(structures)('$id selects, focuses, isolates, hides and changes opacity independently', s => {
    brainViewer.selectStructure(s.id);
    brainViewer.focusStructure(s.id);
    brainViewer.isolateStructures([s.id]);
    brainViewer.setStructureOpacity(s.id, 0.35);
    const state = useBrainStore.getState();
    expect(state.selected).toEqual([s.id]);
    expect(state.camera.ids).toEqual([s.id]);
    expect(structureAppearance(s.id, state)).toMatchObject({ visible: true, selected: true, opacity: 0.35 });
    expect(structureAppearance(s.homologId, state).visible).toBe(false);
    state.setVisible(s.id, false);
    expect(structureAppearance(s.id, useBrainStore.getState()).visible).toBe(false);
    state.resetVisibility(); state.resetMaterials(); state.resetSelection();
    expect(structureAppearance(s.id, useBrainStore.getState())).toMatchObject({ visible: true, selected: false, opacity: 1 });
  });
  it('supports multi-selection, homolog comparison, layer controls and dimming', () => {
    const a = structures[0], b = structures[1];
    brainViewer.selectStructure(a.id); brainViewer.selectStructure(b.id, true);
    expect(useBrainStore.getState().selected).toEqual([a.id, b.id]);
    brainViewer.selectStructure(a.id, true);
    expect(useBrainStore.getState().selected).toEqual([b.id]);
    useBrainStore.getState().compare(a.id);
    expect(useBrainStore.getState().selected).toEqual([a.id, a.homologId]);
    useBrainStore.getState().resetVisibility();
    useBrainStore.setState({ dimSurroundings: true });
    expect(structureAppearance(b.id, useBrainStore.getState()).opacity).toBe(0.12);
    useBrainStore.getState().setLayer(a.layerId, { visible: false, opacity: 0.4 });
    expect(structureAppearance(a.id, useBrainStore.getState()).visible).toBe(false);
    brainViewer.resetBrainView();
    expect(structures.every(s => structureAppearance(s.id, useBrainStore.getState()).opacity === 1)).toBe(true);
  });
  it('reveals zero-opacity and hidden targets when selecting or isolating', () => {
    const s = structures[0];
    const state = useBrainStore.getState();
    state.setLayer(s.layerId, { visible: false, opacity: 0 });
    state.setStructureOpacity(s.id, 0); state.setVisible(s.id, false);
    state.selectStructure(s.id);
    expect(structureAppearance(s.id, useBrainStore.getState())).toMatchObject({ visible: true, opacity: 1 });
    state.setStructureOpacity(s.id, 0); state.isolateStructures([s.id]);
    expect(structureAppearance(s.id, useBrainStore.getState())).toMatchObject({ visible: true, opacity: 1 });
  });
  it('validates IDs and clamps material/slice values', () => {
    expect(() => brainViewer.selectStructure('fake')).toThrow();
    expect(() => brainViewer.highlightStructures(['fake'])).toThrow();
    expect(() => brainViewer.highlightNetwork('fake')).toThrow();
    brainViewer.setStructureOpacity(structures[0].id, 20);
    expect(useBrainStore.getState().opacity[structures[0].id]).toBe(1);
    useBrainStore.getState().setSlice({ position: 99 });
    expect(useBrainStore.getState().slice.position).toBe(2);
  });
  it('network overlays are independent of selected anatomy and fully resettable', () => {
    brainViewer.selectStructure(structures[0].id);
    brainViewer.highlightNetwork('visual-recognition');
    expect(useBrainStore.getState().highlighted).toEqual(networks[0].structureIds);
    expect(useBrainStore.getState().selected).toEqual([structures[0].id]);
    brainViewer.resetBrainView();
    expect(useBrainStore.getState().highlighted).toEqual([]);
    expect(useBrainStore.getState().slice.axis).toBe('none');
  });
});

describe('real GLB geometry', () => {
  it('loads and raycasts every actual parcel and intersects surface cuts', async () => {
    const buffer = readFileSync('public/brain/cortex-dk.glb');
    const data = new ArrayBuffer(buffer.byteLength);
    new Uint8Array(data).set(buffer);
    const gltf = await new GLTFLoader().parseAsync(data, '');
    const meshes: Mesh[] = [];
    gltf.scene.traverse(obj => { if (obj instanceof Mesh) meshes.push(obj); });
    gltf.scene.updateMatrixWorld(true);
    validateMeshIds(meshes.map(m => m.name));
    let triangles = 0;
    for (const mesh of meshes) {
      const geometry = mesh.geometry;
      const position = geometry.getAttribute('position');
      const index = geometry.index!;
      expect(index.count).toBeGreaterThan(3);
      triangles += index.count / 3;
      // Fire a ray directly at an actual triangle from its outward normal.
      const a = new Vector3().fromBufferAttribute(position, index.getX(0));
      const b = new Vector3().fromBufferAttribute(position, index.getX(1));
      const c = new Vector3().fromBufferAttribute(position, index.getX(2));
      const center = a.clone().add(b).add(c).divideScalar(3);
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const ray = new Raycaster(center.clone().addScaledVector(normal, 0.01), normal.clone().negate());
      expect(ray.intersectObject(mesh).length, mesh.name).toBeGreaterThan(0);
      const box = new Box3().setFromObject(mesh);
      const expected = boundsFor([mesh.name]);
      expect(box.min.distanceTo(expected.min)).toBeLessThan(1e-5);
      expect(box.max.distanceTo(expected.max)).toBeLessThan(1e-5);
    }
    expect(triangles).toBe(37467);
    for (const axis of ['sagittal', 'coronal', 'axial'] as const) {
      const plane = slicePlane(axis, axis === 'sagittal' ? 0.5 : 0, false);
      expect(meshes.some(m => intersectsSlice(m.geometry, plane))).toBe(true);
      expect(meshes.some(m => intersectsSlice(m.geometry, slicePlane(axis, 10, false)))).toBe(false);
    }
    for (const m of meshes) { m.geometry.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach(mat => mat.dispose()); }
  });
});
