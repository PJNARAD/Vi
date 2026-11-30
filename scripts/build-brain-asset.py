"""Reproduce the modified fsaverage5 / Desikan–Killiany educational GLB.
Run: python -m venv .venv; .venv/bin/pip install nibabel scipy
     .venv/bin/python scripts/build-brain-asset.py
Requires authenticated gh (public GitHub contents API only).
Source downloads are cached outside version control. See public/brain/README.md.
"""
from pathlib import Path
import subprocess, json, struct, hashlib
import numpy as np
import nibabel as nib
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache/brain'
OUT = ROOT / 'public/brain'
CACHE.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
NILEARN = 'e2abc9993bd5d74ce61a0d62493ff6f51868358f'
MNE = '20cc221d737a37a6ee3a9c007e91bd69541fefe9'

def download(repo, ref, path, target):
    if not target.exists():
        data = subprocess.check_output(['gh', 'api', '-H', 'Accept: application/vnd.github.raw+json', f'repos/{repo}/contents/{path}?ref={ref}'])
        target.write_bytes(data)
    return target

licenses = [('nilearn/nilearn', NILEARN, 'LICENSE', 'NILEARN-LICENSE.txt'),
            ('freesurfer/freesurfer', '0221ae04d00fb1a5cc0caa460e4cd2a320bcf59b', 'LICENSE.txt', 'FREESURFER-LICENSE.txt')]
for repo, ref, path, name in licenses:
    download(repo, ref, path, OUT / name)

blob = bytearray()
gltf = {'asset': {'version': '2.0', 'generator': 'Vi modified fsaverage5 DK atlas converter'}, 'scene': 0,
        'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'buffers': [], 'bufferViews': [], 'accessors': []}
manifest = []

def accessor(arr, component, typ, bounds=False):
    while len(blob) % 4: blob.append(0)
    start = len(blob)
    blob.extend(arr.tobytes())
    view = len(gltf['bufferViews'])
    gltf['bufferViews'].append({'buffer': 0, 'byteOffset': start, 'byteLength': arr.nbytes})
    a = {'bufferView': view, 'componentType': component, 'count': len(arr), 'type': typ}
    if bounds:
        a.update(min=arr.min(axis=0).tolist(), max=arr.max(axis=0).tolist())
    gltf['accessors'].append(a)
    return len(gltf['accessors']) - 1

for side, hemi in [('left', 'lh'), ('right', 'rh')]:
    for kind in ['pial', 'sphere']:
        download('nilearn/nilearn', NILEARN, f'nilearn/datasets/data/fsaverage5/{kind}_{side}.gii.gz', CACHE / f'{kind}_{side}.gii.gz')
    download('mne-tools/mne-testing-data', MNE, f'subjects/fsaverage/surf/{hemi}.sphere', CACHE / f'{hemi}.sphere')
    download('mne-tools/mne-testing-data', MNE, f'subjects/fsaverage/label/{hemi}.aparc.annot', CACHE / f'{hemi}.aparc.annot')
    xyz, faces = nib.load(CACHE / f'pial_{side}.gii.gz').agg_data()
    sphere, _ = nib.load(CACHE / f'sphere_{side}.gii.gz').agg_data()
    full_sphere, _ = nib.freesurfer.read_geometry(CACHE / f'{hemi}.sphere')
    labels, colors, names = nib.freesurfer.read_annot(CACHE / f'{hemi}.aparc.annot')
    distance, nearest = cKDTree(full_sphere).query(sphere)
    print(side, 'sphere correspondence maximum distance', distance.max())
    assert distance.max() < 0.02, 'Non-corresponding sphere coordinates!'
    vertex_labels = labels[nearest]
    # Majority vote at boundaries; if all three differ, use the first vertex label.
    fl = vertex_labels[faces]
    tri_labels = np.where(fl[:, 1] == fl[:, 2], fl[:, 1], fl[:, 0])
    # Right-handed RAS -> Three: x=R, y=S, z=-A. Scale mm / 60, keep anatomical origin.
    world = np.column_stack([xyz[:, 0], xyz[:, 2], -xyz[:, 1]]).astype('<f4') / 60
    for label, raw_name in enumerate(names):
        name = raw_name.decode()
        if name in ['unknown', 'corpuscallosum']: continue
        selected = faces[tri_labels == label]
        if not len(selected): continue
        vertices, inverse = np.unique(selected, return_inverse=True)
        positions = world[vertices].astype('<f4')
        indices = inverse.reshape(-1).astype('<u2')
        # Compute normals on full hemisphere first to keep parcel boundaries smooth.
        normals = np.zeros_like(world)
        a, b, c = world[faces[:, 0]], world[faces[:, 1]], world[faces[:, 2]]
        cross = np.cross(b-a, c-a)
        for i in range(3): np.add.at(normals, faces[:, i], cross)
        normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-10)
        sid = f'ctx-{hemi}-{name}'
        pa = accessor(positions, 5126, 'VEC3', True)
        na = accessor(normals[vertices].astype('<f4'), 5126, 'VEC3')
        ia = accessor(indices, 5123, 'SCALAR')
        index = len(gltf['meshes'])
        gltf['meshes'].append({'name': sid, 'primitives': [{'attributes': {'POSITION': pa, 'NORMAL': na}, 'indices': ia}]})
        gltf['nodes'].append({'name': sid, 'mesh': index, 'extras': {'structureId': sid}})
        gltf['scenes'][0]['nodes'].append(index)
        manifest.append({'id': sid, 'atlasLabel': name, 'side': side, 'meshId': sid, 'triangles': len(selected),
                         'bounds': [positions.min(axis=0).tolist(), positions.max(axis=0).tolist()]})

# Actual shared-boundary adjacency, using coincident original surface vertices.
vertex_sets = []
for mesh in gltf['meshes']:
    a = gltf['accessors'][mesh['primitives'][0]['attributes']['POSITION']]
    view = gltf['bufferViews'][a['bufferView']]
    points = np.frombuffer(blob, dtype='<f4', count=a['count']*3, offset=view['byteOffset']).reshape(-1, 3)
    vertex_sets.append(set(map(tuple, points.tolist())))
for i, item in enumerate(manifest):
    item['neighborIds'] = [other['id'] for j, other in enumerate(manifest)
                           if i != j and item['side'] == other['side'] and vertex_sets[i] & vertex_sets[j]]

gltf['buffers'] = [{'byteLength': len(blob)}]
js = json.dumps(gltf, separators=(',', ':')).encode()
js += b' ' * (-len(js) % 4)
blob += b'\0' * (-len(blob) % 4)
glb = struct.pack('<III', 0x46546c67, 2, 12+8+len(js)+8+len(blob)) + struct.pack('<II', len(js), 0x4e4f534a) + js + struct.pack('<II', len(blob), 0x004e4942) + blob
(OUT / 'cortex-dk.glb').write_bytes(glb)
(ROOT / 'src/data/brain/manifest.json').parent.mkdir(parents=True, exist_ok=True)
(ROOT / 'src/data/brain/manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
(OUT / 'provenance.json').write_text(json.dumps({'nilearnCommit': NILEARN, 'mneTestingDataCommit': MNE,
    'sha256': hashlib.sha256(glb).hexdigest(), 'meshCount': len(manifest),
    'triangles': sum(m['triangles'] for m in manifest), 'transform': 'RAS mm -> (R,S,-A)/60'}, indent=2) + '\n')
print('Wrote', len(manifest), 'meshes;', len(glb), 'bytes')
