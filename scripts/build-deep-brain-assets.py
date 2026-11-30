"""Reproduce the multi-atlas subcortical, brainstem, cerebellar, ventricular, white-matter tract GLB
and registered fsaverage MNI305 T1 + aseg reference volume.

Preserves public/brain/cortex-dk.glb (68 Desikan-Killiany cortical parcels) untouched.

Run:
  .venv/bin/python scripts/build-deep-brain-assets.py

Requires authenticated gh (public GitHub contents API only).
Source downloads are cached in .cache/brain/ outside version control.
See public/brain/README.md and public/brain/provenance.json for full licenses and provenance.
"""
from pathlib import Path
import subprocess, json, struct, hashlib
import numpy as np
import nibabel as nib
from scipy.ndimage import gaussian_filter, label as cc_label
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache/brain'
OUT = ROOT / 'public/brain'
DATA_DIR = ROOT / 'src/data/brain'
CACHE.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
DATA_DIR.mkdir(parents=True, exist_ok=True)

# Pinned upstream repository commits for strict reproducibility
NILEARN_COMMIT = 'e2abc9993bd5d74ce61a0d62493ff6f51868358f'
MNE_COMMIT = '20cc221d737a37a6ee3a9c007e91bd69541fefe9'
FREESURFER_COMMIT = '0221ae04d00fb1a5cc0caa460e4cd2a320bcf59b'
CIT168_COMMIT = '25811af4c48969bc97ed51461c0330bc287daa5c'
CIT168_LR_COMMIT = '7612a3a6a8398ad45ca15aa2d5e283d6c6f8ff35'
SUIT_COMMIT = '6857dfa732de6dd60c94da2f84d0b15ccf316618'
XTRACT_COMMIT = 'eb6cf1f5be4b4728d912b35ffaa7eec18bd572f8'


def download(repo: str, ref: str, path: str, target: Path) -> Path:
    if not target.exists():
        print(f'Downloading {repo}/{path}...')
        data = subprocess.check_output([
            'gh', 'api', '-H', 'Accept: application/vnd.github.raw+json',
            f'repos/{repo}/contents/{path}?ref={ref}'
        ])
        target.write_bytes(data)
    return target


# Official FreeSurfer MNI152 RAS -> MNI305 (fsaverage) RAS affine
# Source: freesurfer/distribution/average/RB_all_2008-03-26.mni152.2mm.lta (type=1 LINEAR_RAS_TO_RAS)
MNI152_TO_MNI305 = np.array([
    [ 9.993192553520203e-01,  5.906362785026431e-04, -7.660741684958339e-04,  1.181693077087402e+00],
    [ 1.291288412176073e-03,  9.956517815589905e-01, -5.619224160909653e-03, -1.132090687751770e+00],
    [-1.260990393348038e-03,  1.223260629922152e-02,  1.040544629096985e+00, -1.477892160415649e+00],
    [ 0.0,                    0.0,                    0.0,                    1.0                  ],
], dtype=np.float64)


def write_licenses():
    cit_mit = download('jmtyszka/CIT168-SubCorticalAtlas', CIT168_COMMIT, 'LICENSE.md', CACHE / 'CIT168-MIT.txt').read_text()
    (OUT / 'CIT168-LICENSE.txt').write_text(
        "CIT168 High-Resolution Probabilistic Subcortical Brain Nuclei Atlas\n"
        "Source: Pauli, W. M., Nili, A. N., & Tyszka, J. M. (2018). A high-resolution probabilistic in vivo atlas\n"
        "of human subcortical brain nuclei. Scientific Data, 5, 180063. https://doi.org/10.1038/sdata.2018.63\n"
        "Lateralized remap: gdevenyi/CIT168_left_right (derived from https://osf.io/jkzwp/ & https://osf.io/r2hvk/)\n"
        "Dataset License: Creative Commons Attribution 4.0 International (CC BY 4.0)\n"
        "https://creativecommons.org/licenses/by/4.0/\n\n"
        "Repository Software/Metadata License (jmtyszka/CIT168-SubCorticalAtlas):\n" + cit_mit
    )
    (OUT / 'DIEDRICHSEN-SUIT-LICENSE.txt').write_text(
        "Probabilistic Atlas of the Human Cerebellum (SUIT / DiedrichsenLab Cerebellar Atlases v1.2)\n"
        "Source: DiedrichsenLab/cerebellar_atlases (DOI: 10.5281/zenodo.15203355)\n"
        "References:\n"
        "- Diedrichsen, J., Balsters, J. H., Flavell, J., Cussans, E., & Ramnani, N. (2009).\n"
        "  A probabilistic MR atlas of the human cerebellum. NeuroImage, 46(1), 39-46.\n"
        "- Diedrichsen, J., Maderwald, S., Kuper, M., Thurling, M., Rabe, K., Gizewski, E. R., Ladd, M. E.,\n"
        "  & Timmann, D. (2011). Imaging the deep cerebellar nuclei: A probabilistic atlas and normalization\n"
        "  procedure. NeuroImage, 54(3), 1786-1794.\n"
        "License: Creative Commons Attribution 4.0 International (CC BY 4.0)\n"
        "https://creativecommons.org/licenses/by/4.0/\n"
    )
    (OUT / 'XTRACT-HCP-LICENSE.txt').write_text(
        "XTRACT Standardised White-Matter Tract Atlases (Human Connectome Project Cohort)\n"
        "Source: SPMIC-UoN/XTRACT_atlases (HCP_tracts_5)\n"
        "Reference:\n"
        "- Warrington, S., Bryant, K. L., Khrapitchev, A. A., Sallet, J., Charquero-Ballester, M., Douaud, G.,\n"
        "  Jbabdi, S., Mars, R. B., & Sotiropoulos, S. N. (2020). XTRACT - Standardised protocols for automated\n"
        "  tractography in the human and macaque brain. NeuroImage, 217, 116923. (PMCID: PMC7260058)\n"
        "License: Creative Commons Attribution 4.0 International (CC BY 4.0)\n"
        "https://creativecommons.org/licenses/by/4.0/\n"
        "Data Acknowledgment: Tract probability maps were derived from Human Connectome Project (HCP) WU-Minn\n"
        "Consortium diffusion MRI data.\n"
    )


def ras_to_world(ras: np.ndarray) -> np.ndarray:
    """Convert FreeSurfer MNI305 RAS mm [R, A, S] -> Three.js world [R, S, -A] / 60."""
    return np.column_stack([ras[:, 0], ras[:, 2], -ras[:, 1]]).astype(np.float64) / 60.0


def taubin_smooth(verts: np.ndarray, faces: np.ndarray, iterations: int = 6, lam: float = 0.45, mu: float = -0.473) -> np.ndarray:
    """Volume-preserving two-step Laplacian (Taubin) mesh smoothing."""
    n = len(verts)
    if n == 0 or len(faces) == 0:
        return verts
    # Build adjacency sum via vectorized scatter
    edges = np.vstack([
        faces[:, [0, 1]], faces[:, [1, 0]],
        faces[:, [1, 2]], faces[:, [2, 1]],
        faces[:, [2, 0]], faces[:, [0, 2]],
    ])
    # Deduplicate directed edges
    edge_keys = edges[:, 0].astype(np.int64) * n + edges[:, 1].astype(np.int64)
    _, unique_idx = np.unique(edge_keys, return_index=True)
    edges = edges[unique_idx]
    src, dst = edges[:, 0], edges[:, 1]
    deg = np.bincount(src, minlength=n).astype(np.float64)[:, None]
    deg = np.maximum(deg, 1.0)

    v = verts.copy().astype(np.float64)
    for _ in range(iterations):
        for factor in (lam, mu):
            nb_sum = np.zeros_like(v)
            np.add.at(nb_sum, src, v[dst])
            lap = nb_sum / deg - v
            v = v + factor * lap
    return v


def simplify_vertex_cluster(verts: np.ndarray, faces: np.ndarray, target_tris: int) -> tuple[np.ndarray, np.ndarray]:
    """Fast, topology-clean adaptive grid vertex clustering when triangle count exceeds target_tris."""
    if len(faces) <= target_tris:
        return verts, faces
    bbox_min = verts.min(axis=0)
    bbox_size = np.maximum(verts.max(axis=0) - bbox_min, 1e-6)
    # Binary search grid resolution for target triangle count
    lo, hi = 12, 96
    best_v, best_f = verts, faces
    for _ in range(8):
        mid = (lo + hi) // 2
        cell = bbox_size.max() / mid
        q = np.floor((verts - bbox_min) / cell).astype(np.int64)
        keys = q[:, 0] * 1_000_000 + q[:, 1] * 1_000 + q[:, 2]
        _, inv, counts = np.unique(keys, return_inverse=True, return_counts=True)
        new_v = np.zeros((len(counts), 3), dtype=np.float64)
        np.add.at(new_v, inv, verts)
        new_v /= counts[:, None]
        nf = inv[faces]
        # Keep non-degenerate triangles
        valid = (nf[:, 0] != nf[:, 1]) & (nf[:, 1] != nf[:, 2]) & (nf[:, 2] != nf[:, 0])
        nf = nf[valid]
        # Remove duplicate triangles ignoring orientation/cyclic shift
        if len(nf) > 0:
            s_nf = np.sort(nf, axis=1)
            _, uidx = np.unique(s_nf, axis=0, return_index=True)
            nf = nf[np.sort(uidx)]
        best_v, best_f = new_v, nf
        if len(nf) > target_tris:
            hi = mid - 1
        else:
            lo = mid + 1
    # Compact unused vertices
    used, remap = np.unique(best_f, return_inverse=True)
    return best_v[used], remap.reshape(-1, 3)


def compute_normals_and_orient(verts: np.ndarray, faces: np.ndarray, field: np.ndarray, vox_verts_fn) -> tuple[np.ndarray, np.ndarray]:
    """Ensure outward-pointing face winding against scalar field gradient and compute smooth vertex normals."""
    f = faces.copy()
    a, b, c = verts[f[:, 0]], verts[f[:, 1]], verts[f[:, 2]]
    tri_normals = np.cross(b - a, c - a)
    # Test orientation: outward normal should point from high scalar value (inside) to low scalar value (outside)
    centers = (a + b + c) / 3.0
    n_len = np.maximum(np.linalg.norm(tri_normals, axis=1, keepdims=True), 1e-12)
    unit_n = tri_normals / n_len
    eps = 0.008  # ~0.5 mm in world units
    inside_pts = vox_verts_fn(centers - unit_n * eps)
    outside_pts = vox_verts_fn(centers + unit_n * eps)

    def sample(ijk):
        idx = np.clip(np.round(ijk).astype(int), [0, 0, 0], np.array(field.shape) - 1)
        return field[idx[:, 0], idx[:, 1], idx[:, 2]]

    val_in = sample(inside_pts)
    val_out = sample(outside_pts)
    if np.mean(val_in - val_out) < 0:
        f = f[:, [0, 2, 1]]
        a, b, c = verts[f[:, 0]], verts[f[:, 1]], verts[f[:, 2]]
        tri_normals = np.cross(b - a, c - a)

    v_normals = np.zeros_like(verts)
    for i in range(3):
        np.add.at(v_normals, f[:, i], tri_normals)
    v_normals /= np.maximum(np.linalg.norm(v_normals, axis=1, keepdims=True), 1e-10)
    return f.astype(np.uint32), v_normals.astype(np.float32)


def extract_surface(
    scalar_vol: np.ndarray,
    vox2mni305: np.ndarray,
    level: float = 0.5,
    sigma: float = 0.85,
    target_tris: int = 900,
    keep_top_components: int = 2,
    min_component_vox: int = 12,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Extract smooth, outward-oriented Three.js mesh from a voxel mask or continuous probability map."""
    vol = scalar_vol.astype(np.float32)
    # Remove tiny disconnected noise specks before smoothing
    binary = vol >= level
    labeled, n_cc = cc_label(binary)
    if n_cc > 1:
        sizes = np.bincount(labeled.ravel())
        sizes[0] = 0
        order = np.argsort(sizes)[::-1]
        keep = [c for c in order[:keep_top_components] if sizes[c] >= min_component_vox]
        if not keep:
            keep = [int(order[0])]
        clean_mask = np.isin(labeled, keep)
        vol = np.where(clean_mask | (vol < level), vol, 0.0)

    # Pad by 2 voxels so boundary voxels close cleanly
    padded = np.pad(vol, 2, mode='constant', constant_values=0.0)
    smoothed = gaussian_filter(padded, sigma=sigma) if sigma > 0 else padded
    eff_level = level
    if smoothed.max() <= eff_level:
        eff_level = float(smoothed.max() * 0.45)

    v_vox, faces, _, _ = marching_cubes(smoothed, level=eff_level)
    v_vox = v_vox - 2.0  # remove padding offset

    # Voxel -> MNI305 RAS -> Three.js world
    ras = nib.affines.apply_affine(vox2mni305, v_vox)
    world = ras_to_world(ras)

    world = taubin_smooth(world, faces, iterations=6)
    world, faces = simplify_vertex_cluster(world, faces, target_tris=target_tris)
    world = taubin_smooth(world, faces, iterations=3)

    inv_aff = np.linalg.inv(vox2mni305)

    def world_to_padded_vox(w: np.ndarray) -> np.ndarray:
        # Inverse of ras_to_world: R = x*60, A = -z*60, S = y*60
        r_mm = np.column_stack([w[:, 0] * 60.0, -w[:, 2] * 60.0, w[:, 1] * 60.0])
        return nib.affines.apply_affine(inv_aff, r_mm) + 2.0

    faces_u32, normals_f32 = compute_normals_and_orient(world, faces, smoothed, world_to_padded_vox)
    return world.astype(np.float32), normals_f32, faces_u32


def extract_centerline(prob_vol: np.ndarray, vox2mni305: np.ndarray, thresh: float = 0.15, n_pts: int = 24) -> list[list[float]]:
    """Extract a smooth 3D anatomical trajectory centerline along the principal axis of a tract."""
    ijk = np.argwhere(prob_vol >= thresh)
    if len(ijk) < 10:
        ijk = np.argwhere(prob_vol > prob_vol.max() * 0.2)
    weights = prob_vol[ijk[:, 0], ijk[:, 1], ijk[:, 2]].astype(np.float64)
    ras = nib.affines.apply_affine(vox2mni305, ijk)
    world = ras_to_world(ras)

    # Weighted PCA for principal progression axis; for arched tracts (fornix, arcuate, callosum),
    # sort by angle in the top-2 PCA plane when arch curvature is strong!
    mean = np.average(world, axis=0, weights=weights)
    centered = world - mean
    cov = (centered * weights[:, None]).T @ centered / weights.sum()
    eigvals, eigvecs = np.linalg.eigh(cov)
    order_eig = np.argsort(eigvals)[::-1]
    eigvals = eigvals[order_eig]
    eigvecs = eigvecs[:, order_eig]

    proj1 = centered @ eigvecs[:, 0]
    proj2 = centered @ eigvecs[:, 1]
    # Check if arched (significant 2nd eigenvalue)
    if eigvals[1] > 0.28 * eigvals[0]:
        # Polar parameter around offset center on negative 2nd axis
        c2 = proj2.min() - 0.12
        param = np.arctan2(proj1, proj2 - c2)
    else:
        param = proj1

    p_min, p_max = np.percentile(param, 2), np.percentile(param, 98)
    bins = np.linspace(p_min, p_max, n_pts + 1)
    pts = []
    for b0, b1 in zip(bins[:-1], bins[1:]):
        m = (param >= b0) & (param <= b1)
        if m.sum() >= 3:
            pts.append(np.average(world[m], axis=0, weights=weights[m]))
    pts_arr = np.array(pts, dtype=np.float64)
    # Gentle 1D moving-average smoothing keeping endpoints anchored
    if len(pts_arr) >= 5:
        sm = pts_arr.copy()
        for _ in range(2):
            sm[1:-1] = 0.25 * sm[:-2] + 0.5 * sm[1:-1] + 0.25 * sm[2:]
        pts_arr = sm
    return [[round(float(c), 4) for c in p] for p in pts_arr]


def main():
    write_licenses()

    # 1. Load FreeSurfer fsaverage aseg.mgz & brain.mgz (already in MNI305 RAS)
    aseg_path = download('mne-tools/mne-testing-data', MNE_COMMIT, 'subjects/fsaverage/mri/aseg.mgz', CACHE / 'aseg.mgz')
    brain_path = download('mne-tools/mne-testing-data', MNE_COMMIT, 'subjects/fsaverage/mri/brain.mgz', CACHE / 'brain.mgz')
    aseg_img = nib.load(aseg_path)
    aseg_arr = np.asarray(aseg_img.dataobj)
    aseg_aff = aseg_img.header.get_vox2ras_tkr()

    brain_img = nib.load(brain_path)
    brain_arr = np.asarray(brain_img.dataobj)

    # 2. Load CIT168 Lateralized Subcortical Atlas (MNI152 -> MNI305)
    cit_path = download('gdevenyi/CIT168_left_right', CIT168_LR_COMMIT, 'CIT168_labels.nii.gz', CACHE / 'CIT168_labels.nii.gz')
    cit_img = nib.load(cit_path)
    cit_arr = np.asarray(cit_img.dataobj)
    cit_aff = MNI152_TO_MNI305 @ cit_img.affine

    # 3. Load Diedrichsen 2009 / 2011 SUIT Cerebellar Lobules & Deep Nuclei Atlas (MNISym -> MNI305)
    suit_path = download('DiedrichsenLab/cerebellar_atlases', SUIT_COMMIT, 'Diedrichsen_2009/atl-Anatom_space-MNISym_dseg.nii', CACHE / 'atl-Anatom_space-MNISym_dseg.nii')
    suit_img = nib.load(suit_path)
    suit_arr = np.asarray(suit_img.dataobj)
    suit_aff = MNI152_TO_MNI305 @ suit_img.affine

    # Precompute fsaverage RAS S-coordinate for Brain-Stem (label 16) subdivision
    bs_mask = (aseg_arr == 16)
    bs_ijk = np.argwhere(bs_mask)
    bs_ras = nib.affines.apply_affine(aseg_aff, bs_ijk)
    bs_midbrain = np.zeros_like(aseg_arr, dtype=np.float32)
    bs_pons = np.zeros_like(aseg_arr, dtype=np.float32)
    bs_medulla = np.zeros_like(aseg_arr, dtype=np.float32)
    for (i, j, k), (_, a_mm, s_mm) in zip(bs_ijk, bs_ras):
        # Pontomesencephalic plane: S >= -18.5 mm; Pontomedullary plane: S < -48.5 mm
        if s_mm >= -18.5:
            bs_midbrain[i, j, k] = 1.0
        elif s_mm >= -48.5:
            bs_pons[i, j, k] = 1.0
        else:
            bs_medulla[i, j, k] = 1.0

    # Spec list: (id, source_tag, mask_or_loader, vox2mni305, level, sigma, target_tris, keep_cc, is_tract)
    specs = [
        # --- SUBCORTICAL NUCLEI (28) ---
        ('sub-lh-thalamus', 'aseg:10', (aseg_arr == 10), aseg_aff, 0.5, 0.9, 950, 1, False),
        ('sub-rh-thalamus', 'aseg:49', (aseg_arr == 49), aseg_aff, 0.5, 0.9, 950, 1, False),
        ('sub-lh-caudate', 'aseg:11', (aseg_arr == 11), aseg_aff, 0.5, 0.8, 900, 1, False),
        ('sub-rh-caudate', 'aseg:50', (aseg_arr == 50), aseg_aff, 0.5, 0.8, 900, 1, False),
        ('sub-lh-putamen', 'aseg:12', (aseg_arr == 12), aseg_aff, 0.5, 0.85, 900, 1, False),
        ('sub-rh-putamen', 'aseg:51', (aseg_arr == 51), aseg_aff, 0.5, 0.85, 900, 1, False),
        ('sub-lh-pallidum-external', 'cit168:5', (cit_arr == 5), cit_aff, 0.5, 0.75, 550, 1, False),
        ('sub-rh-pallidum-external', 'cit168:132', (cit_arr == 132), cit_aff, 0.5, 0.75, 550, 1, False),
        ('sub-lh-pallidum-internal', 'cit168:6', (cit_arr == 6), cit_aff, 0.5, 0.7, 450, 1, False),
        ('sub-rh-pallidum-internal', 'cit168:133', (cit_arr == 133), cit_aff, 0.5, 0.7, 450, 1, False),
        ('sub-lh-accumbens', 'aseg:26', (aseg_arr == 26), aseg_aff, 0.5, 0.75, 450, 1, False),
        ('sub-rh-accumbens', 'aseg:58', (aseg_arr == 58), aseg_aff, 0.5, 0.75, 450, 1, False),
        ('sub-lh-hippocampus', 'aseg:17', (aseg_arr == 17), aseg_aff, 0.5, 0.8, 950, 1, False),
        ('sub-rh-hippocampus', 'aseg:53', (aseg_arr == 53), aseg_aff, 0.5, 0.8, 950, 1, False),
        ('sub-lh-amygdala', 'aseg:18', (aseg_arr == 18), aseg_aff, 0.5, 0.8, 600, 1, False),
        ('sub-rh-amygdala', 'aseg:54', (aseg_arr == 54), aseg_aff, 0.5, 0.8, 600, 1, False),
        ('sub-lh-hypothalamus', 'cit168:14', (cit_arr == 14), cit_aff, 0.5, 0.75, 550, 1, False),
        ('sub-rh-hypothalamus', 'cit168:141', (cit_arr == 141), cit_aff, 0.5, 0.75, 550, 1, False),
        ('sub-mammillary', 'cit168:15', (cit_arr == 15), cit_aff, 0.45, 0.65, 380, 2, False),
        ('sub-lh-subthalamic', 'cit168:16', (cit_arr == 16), cit_aff, 0.45, 0.65, 380, 1, False),
        ('sub-rh-subthalamic', 'cit168:143', (cit_arr == 143), cit_aff, 0.45, 0.65, 380, 1, False),
        ('sub-lh-substantia-nigra', 'cit168:7+9', np.isin(cit_arr, [7, 9]), cit_aff, 0.45, 0.7, 500, 1, False),
        ('sub-rh-substantia-nigra', 'cit168:134+136', np.isin(cit_arr, [134, 136]), cit_aff, 0.45, 0.7, 500, 1, False),
        ('sub-lh-red-nucleus', 'cit168:8', (cit_arr == 8), cit_aff, 0.45, 0.7, 420, 1, False),
        ('sub-rh-red-nucleus', 'cit168:135', (cit_arr == 135), cit_aff, 0.45, 0.7, 420, 1, False),
        ('sub-lh-habenula', 'cit168:13', (cit_arr == 13), cit_aff, 0.4, 0.55, 280, 1, False),
        ('sub-rh-habenula', 'cit168:140', (cit_arr == 140), cit_aff, 0.4, 0.55, 280, 1, False),
        ('sub-optic-chiasm', 'aseg:85', (aseg_arr == 85), aseg_aff, 0.4, 0.6, 320, 2, False),

        # --- BRAINSTEM (3) ---
        ('bs-midbrain', 'aseg:16-midbrain', bs_midbrain, aseg_aff, 0.5, 0.85, 850, 1, False),
        ('bs-pons', 'aseg:16-pons', bs_pons, aseg_aff, 0.5, 0.9, 1050, 1, False),
        ('bs-medulla', 'aseg:16-medulla', bs_medulla, aseg_aff, 0.5, 0.85, 750, 1, False),

        # --- CEREBELLUM (13) ---
        ('cb-lh-anterior-lobe', 'suit:1+3', np.isin(suit_arr, [1, 3]), suit_aff, 0.5, 0.85, 900, 1, False),
        ('cb-rh-anterior-lobe', 'suit:2+4', np.isin(suit_arr, [2, 4]), suit_aff, 0.5, 0.85, 900, 1, False),
        ('cb-lh-posterior-superior', 'suit:5+8+11', np.isin(suit_arr, [5, 8, 11]), suit_aff, 0.5, 0.9, 1300, 1, False),
        ('cb-rh-posterior-superior', 'suit:7+10+13', np.isin(suit_arr, [7, 10, 13]), suit_aff, 0.5, 0.9, 1300, 1, False),
        ('cb-lh-posterior-inferior', 'suit:14+17+20+23', np.isin(suit_arr, [14, 17, 20, 23]), suit_aff, 0.5, 0.9, 1100, 2, False),
        ('cb-rh-posterior-inferior', 'suit:16+19+22+25', np.isin(suit_arr, [16, 19, 22, 25]), suit_aff, 0.5, 0.9, 1100, 2, False),
        ('cb-lh-flocculonodular', 'suit:26', (suit_arr == 26), suit_aff, 0.45, 0.65, 380, 2, False),
        ('cb-rh-flocculonodular', 'suit:28', (suit_arr == 28), suit_aff, 0.45, 0.65, 380, 2, False),
        ('cb-vermis', 'suit:vermis-VI-X', np.isin(suit_arr, [6, 9, 12, 15, 18, 21, 24, 27]), suit_aff, 0.5, 0.8, 900, 2, False),
        ('cb-lh-deep-nuclei', 'suit:29+31+33', np.isin(suit_arr, [29, 31, 33]), suit_aff, 0.45, 0.7, 550, 3, False),
        ('cb-rh-deep-nuclei', 'suit:30+32+34', np.isin(suit_arr, [30, 32, 34]), suit_aff, 0.45, 0.7, 550, 3, False),
        ('cb-lh-white-matter', 'aseg:7', (aseg_arr == 7), aseg_aff, 0.5, 0.85, 850, 1, False),
        ('cb-rh-white-matter', 'aseg:46', (aseg_arr == 46), aseg_aff, 0.5, 0.85, 850, 1, False),

        # --- VENTRICULAR SYSTEM (6) ---
        ('vent-lh-lateral', 'aseg:4+5', np.isin(aseg_arr, [4, 5]), aseg_aff, 0.5, 0.75, 1200, 2, False),
        ('vent-rh-lateral', 'aseg:43+44', np.isin(aseg_arr, [43, 44]), aseg_aff, 0.5, 0.75, 1200, 2, False),
        ('vent-third', 'aseg:14', (aseg_arr == 14), aseg_aff, 0.45, 0.7, 550, 2, False),
        ('vent-fourth', 'aseg:15', (aseg_arr == 15), aseg_aff, 0.45, 0.75, 550, 1, False),
        ('vent-lh-choroid-plexus', 'aseg:31', (aseg_arr == 31), aseg_aff, 0.45, 0.7, 420, 2, False),
        ('vent-rh-choroid-plexus', 'aseg:63', (aseg_arr == 63), aseg_aff, 0.45, 0.7, 420, 2, False),

        # --- CORPUS CALLOSUM SUBDIVISIONS (5, from aseg) ---
        ('wm-cc-anterior', 'aseg:255', (aseg_arr == 255).astype(np.float32), aseg_aff, 0.45, 0.75, 500, 1, True),
        ('wm-cc-mid-anterior', 'aseg:254', (aseg_arr == 254).astype(np.float32), aseg_aff, 0.45, 0.75, 420, 1, True),
        ('wm-cc-central', 'aseg:253', (aseg_arr == 253).astype(np.float32), aseg_aff, 0.45, 0.75, 420, 1, True),
        ('wm-cc-mid-posterior', 'aseg:252', (aseg_arr == 252).astype(np.float32), aseg_aff, 0.45, 0.75, 420, 1, True),
        ('wm-cc-posterior', 'aseg:251', (aseg_arr == 251).astype(np.float32), aseg_aff, 0.45, 0.75, 550, 1, True),
    ]

    # Add 26 XTRACT HCP white-matter pathways
    xtract_defs = [
        ('wm-forceps-minor', ['fmi.nii.gz'], 0.22, 950),
        ('wm-forceps-major', ['fma.nii.gz'], 0.22, 950),
        ('wm-anterior-commissure', ['ac.nii.gz'], 0.18, 500),
        ('wm-lh-arcuate', ['af_l.nii.gz'], 0.24, 900),
        ('wm-rh-arcuate', ['af_r.nii.gz'], 0.24, 900),
        ('wm-lh-slf2', ['slf2_l.nii.gz', 'slf3_l.nii.gz'], 0.25, 950),
        ('wm-rh-slf2', ['slf2_r.nii.gz', 'slf3_r.nii.gz'], 0.25, 950),
        ('wm-lh-ifof', ['ifo_l.nii.gz'], 0.24, 950),
        ('wm-rh-ifof', ['ifo_r.nii.gz'], 0.24, 950),
        ('wm-lh-ilf', ['ilf_l.nii.gz'], 0.24, 850),
        ('wm-rh-ilf', ['ilf_r.nii.gz'], 0.24, 850),
        ('wm-lh-uncinate', ['uf_l.nii.gz'], 0.22, 700),
        ('wm-rh-uncinate', ['uf_r.nii.gz'], 0.22, 700),
        ('wm-lh-cingulum', ['cbd_l.nii.gz', 'cbt_l.nii.gz'], 0.22, 900),
        ('wm-rh-cingulum', ['cbd_r.nii.gz', 'cbt_r.nii.gz'], 0.22, 900),
        ('wm-lh-corticospinal', ['cst_l.nii.gz'], 0.24, 900),
        ('wm-rh-corticospinal', ['cst_r.nii.gz'], 0.24, 900),
        ('wm-lh-optic-radiation', ['or_l.nii.gz'], 0.22, 800),
        ('wm-rh-optic-radiation', ['or_r.nii.gz'], 0.22, 800),
        ('wm-lh-acoustic-radiation', ['ar_l.nii.gz'], 0.18, 600),
        ('wm-rh-acoustic-radiation', ['ar_r.nii.gz'], 0.18, 600),
        ('wm-lh-thalamic-radiation', ['atr_l.nii.gz', 'str_l.nii.gz'], 0.25, 950),
        ('wm-rh-thalamic-radiation', ['atr_r.nii.gz', 'str_r.nii.gz'], 0.25, 950),
        ('wm-lh-fornix', ['fx_l.nii.gz'], 0.18, 650),
        ('wm-rh-fornix', ['fx_r.nii.gz'], 0.18, 650),
        ('wm-mcp', ['mcp.nii.gz'], 0.24, 900),
    ]

    for sid, files, thresh, target_tris in xtract_defs:
        combined = None
        x_aff = None
        for fname in files:
            p = download('SPMIC-UoN/XTRACT_atlases', XTRACT_COMMIT, f'HCP_tracts_5/{fname}', CACHE / fname)
            img = nib.load(p)
            arr = np.asarray(img.dataobj, dtype=np.float32)
            combined = arr if combined is None else np.maximum(combined, arr)
            x_aff = MNI152_TO_MNI305 @ img.affine
        specs.append((sid, 'xtract:' + '+'.join(files), combined, x_aff, thresh, 0.75, target_tris, 2, True))

    # Build GLB binary & deep manifest
    blob = bytearray()
    gltf = {
        'asset': {'version': '2.0', 'generator': 'Vi multi-atlas subcortical/cerebellar/ventricular/tract GLB converter'},
        'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [],
        'buffers': [], 'bufferViews': [], 'accessors': []
    }

    def accessor(arr: np.ndarray, component: int, typ: str, bounds: bool = False) -> int:
        while len(blob) % 4:
            blob.append(0)
        start = len(blob)
        blob.extend(arr.tobytes())
        view = len(gltf['bufferViews'])
        gltf['bufferViews'].append({'buffer': 0, 'byteOffset': start, 'byteLength': arr.nbytes})
        a = {'bufferView': view, 'componentType': component, 'count': len(arr), 'type': typ}
        if bounds:
            a.update(min=arr.min(axis=0).tolist(), max=arr.max(axis=0).tolist())
        gltf['accessors'].append(a)
        return len(gltf['accessors']) - 1

    deep_manifest = []
    mesh_point_clouds: dict[str, np.ndarray] = {}

    for sid, src_tag, vol, aff, level, sigma, target_tris, keep_cc, is_tract in specs:
        verts, norms, faces = extract_surface(vol, aff, level=level, sigma=sigma, target_tris=target_tris, keep_top_components=keep_cc)
        assert len(verts) < 65535, f'{sid} exceeded uint16 vertex index!'
        indices = faces.reshape(-1).astype('<u2')
        pa = accessor(verts.astype('<f4'), 5126, 'VEC3', True)
        na = accessor(norms.astype('<f4'), 5126, 'VEC3', False)
        ia = accessor(indices, 5123, 'SCALAR', False)
        idx = len(gltf['meshes'])
        gltf['meshes'].append({'name': sid, 'primitives': [{'attributes': {'POSITION': pa, 'NORMAL': na}, 'indices': ia}]})
        gltf['nodes'].append({'name': sid, 'mesh': idx, 'extras': {'structureId': sid, 'atlasSource': src_tag}})
        gltf['scenes'][0]['nodes'].append(idx)

        entry = {
            'id': sid,
            'atlasSource': src_tag,
            'meshId': sid,
            'triangles': int(len(faces)),
            'bounds': [
                [round(float(x), 6) for x in verts.min(axis=0)],
                [round(float(x), 6) for x in verts.max(axis=0)],
            ],
        }
        if is_tract:
            entry['centerline'] = extract_centerline(vol.astype(np.float32), aff, thresh=min(level, 0.2))
        deep_manifest.append(entry)
        mesh_point_clouds[sid] = verts
        print(f'  Built {sid:30s} | tris={len(faces):4d} | src={src_tag}')

    # Compute spatial proximity neighbors (< 3.6 mm = 0.06 world units) across cortical + deep structures
    cortical_manifest = json.loads((DATA_DIR / 'manifest.json').read_text())
    cortex_glb = (OUT / 'cortex-dk.glb').read_bytes()
    c_json_len = struct.unpack('<I', cortex_glb[12:16])[0]
    c_gltf = json.loads(cortex_glb[20:20 + c_json_len])
    c_bin_offset = 20 + c_json_len + 8
    c_bin = cortex_glb[c_bin_offset:]
    for m in c_gltf['meshes']:
        acc = c_gltf['accessors'][m['primitives'][0]['attributes']['POSITION']]
        bv = c_gltf['bufferViews'][acc['bufferView']]
        pts = np.frombuffer(c_bin, dtype='<f4', count=acc['count'] * 3, offset=bv['byteOffset']).reshape(-1, 3)
        mesh_point_clouds[m['name']] = pts

    all_ids = [m['id'] for m in cortical_manifest] + [m['id'] for m in deep_manifest]
    trees = {k: cKDTree(v[::max(1, len(v) // 400)]) for k, v in mesh_point_clouds.items()}
    bboxes = {k: (v.min(axis=0), v.max(axis=0)) for k, v in mesh_point_clouds.items()}
    thresh_world = 3.6 / 60.0  # 3.6 mm anatomical proximity

    for item in deep_manifest:
        sid = item['id']
        bmin, bmax = bboxes[sid]
        nbs = []
        for oid in all_ids:
            if oid == sid:
                continue
            omin, omax = bboxes[oid]
            if np.any(bmin - thresh_world > omax) or np.any(omin - thresh_world > bmax):
                continue
            dists, _ = trees[oid].query(trees[sid].data, k=1, distance_upper_bound=thresh_world)
            if np.any(np.isfinite(dists)):
                nbs.append(oid)
        item['neighborIds'] = nbs[:14]

    gltf['buffers'] = [{'byteLength': len(blob)}]
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    blob += b'\0' * (-len(blob) % 4)
    sub_glb = (
        struct.pack('<III', 0x46546c67, 2, 12 + 8 + len(js) + 8 + len(blob))
        + struct.pack('<II', len(js), 0x4e4f534a) + js
        + struct.pack('<II', len(blob), 0x004e4942) + blob
    )
    (OUT / 'subcortex-tracts.glb').write_bytes(sub_glb)
    (DATA_DIR / 'deepManifest.json').write_text(json.dumps(deep_manifest, indent=2) + '\n')

    # 4. Build compact registered fsaverage MNI305 T1 + aseg reference volume (2.5 mm isotropic)
    # Grid in MNI305 RAS mm: R in [-80, 80] step 2.5 (65), A in [-115, 80] step 2.5 (79), S in [-82.5, 90] step 2.5 (70)
    r_vals = np.arange(-80.0, 80.1, 2.5, dtype=np.float32)    # 65
    a_vals = np.arange(-115.0, 80.1, 2.5, dtype=np.float32)   # 79
    s_vals = np.arange(-82.5, 90.1, 2.5, dtype=np.float32)    # 70
    rr, aa, ss = np.meshgrid(r_vals, a_vals, s_vals, indexing='ij')
    ras_grid = np.column_stack([rr.ravel(), aa.ravel(), ss.ravel()])
    inv_aseg = np.linalg.inv(aseg_aff)
    ijk_grid = np.round(nib.affines.apply_affine(inv_aseg, ras_grid)).astype(int)
    valid = (
        (ijk_grid[:, 0] >= 0) & (ijk_grid[:, 0] < 256) &
        (ijk_grid[:, 1] >= 0) & (ijk_grid[:, 1] < 256) &
        (ijk_grid[:, 2] >= 0) & (ijk_grid[:, 2] < 256)
    )
    ijk_clamped = np.clip(ijk_grid, 0, 255)
    t1_raw = np.where(valid, brain_arr[ijk_clamped[:, 0], ijk_clamped[:, 1], ijk_clamped[:, 2]], 0).astype(np.float32)
    # Normalize T1 intensity 0..118 -> 0..255 with gentle contrast curve
    t1_u8 = np.clip(t1_raw / max(float(t1_raw.max()), 1.0) * 255.0, 0, 255).astype(np.uint8)

    aseg_raw = np.where(valid, aseg_arr[ijk_clamped[:, 0], ijk_clamped[:, 1], ijk_clamped[:, 2]], 0).astype(int)
    # Map FreeSurfer aseg label -> compact tissue class ID 0..16
    ASEG_CLASS_MAP = {
        0: 0,
        2: 1, 41: 1, 77: 1,                     # Cerebral white matter
        3: 2, 42: 2,                            # Cerebral cortex
        4: 3, 5: 3, 43: 3, 44: 3, 14: 3, 15: 3, 24: 3,  # Ventricles & CSF
        31: 4, 63: 4,                           # Choroid plexus
        10: 5, 49: 5,                           # Thalamus
        11: 6, 50: 6,                           # Caudate
        12: 7, 51: 7,                           # Putamen
        13: 8, 52: 8,                           # Globus pallidus
        17: 9, 53: 9,                           # Hippocampus
        18: 10, 54: 10,                         # Amygdala
        26: 11, 58: 11,                         # Nucleus accumbens
        28: 12, 60: 12, 85: 12,                 # Ventral diencephalon & optic chiasm
        16: 13,                                 # Brainstem
        8: 14, 47: 14,                          # Cerebellar cortex
        7: 15, 46: 15,                          # Cerebellar white matter (arbor vitae)
        251: 16, 252: 16, 253: 16, 254: 16, 255: 16,  # Corpus callosum
    }
    lut = np.zeros(260, dtype=np.uint8)
    for k_lbl, cls_id in ASEG_CLASS_MAP.items():
        lut[k_lbl] = cls_id
    cls_u8 = lut[np.clip(aseg_raw, 0, 259)]

    # Header: 4s magic "FSV1", 3x uint16 (nx, ny, nz), 4x float32 (r0, a0, s0, step_mm) = 26 bytes -> pad to 32 bytes
    header = struct.pack('<4sHHHffff6x', b'FSV1', len(r_vals), len(a_vals), len(s_vals), -80.0, -115.0, -82.5, 2.5)
    assert len(header) == 32
    interleaved = np.column_stack([t1_u8, cls_u8]).tobytes()
    vol_bytes = header + interleaved
    (OUT / 'fsaverage-volume.bin').write_bytes(vol_bytes)

    # 5. Update provenance.json preserving existing cortex-dk fields
    prov = json.loads((OUT / 'provenance.json').read_text())
    prov['subcortexTracts'] = {
        'file': 'subcortex-tracts.glb',
        'sha256': hashlib.sha256(sub_glb).hexdigest(),
        'meshCount': len(deep_manifest),
        'triangles': int(sum(m['triangles'] for m in deep_manifest)),
        'transform': 'MNI152 -> MNI305 (RB_all_2008-03-26.mni152.2mm.lta) where applicable, then RAS mm -> (R,S,-A)/60',
        'sources': {
            'freesurferAseg': {'repo': 'mne-tools/mne-testing-data', 'commit': MNE_COMMIT, 'license': 'FreeSurfer Software License Agreement'},
            'freesurferMni152Lta': {'repo': 'freesurfer/freesurfer', 'commit': FREESURFER_COMMIT, 'license': 'FreeSurfer Software License Agreement'},
            'cit168Subcortex': {'repo': 'jmtyszka/CIT168-SubCorticalAtlas + gdevenyi/CIT168_left_right', 'commits': [CIT168_COMMIT, CIT168_LR_COMMIT], 'doi': '10.1038/sdata.2018.63', 'license': 'CC BY 4.0 / MIT'},
            'diedrichsenSuitCerebellum': {'repo': 'DiedrichsenLab/cerebellar_atlases', 'commit': SUIT_COMMIT, 'doi': '10.5281/zenodo.15203355', 'license': 'CC BY 4.0'},
            'xtractHcpTracts': {'repo': 'SPMIC-UoN/XTRACT_atlases', 'commit': XTRACT_COMMIT, 'doi': '10.1016/j.neuroimage.2020.116923', 'license': 'CC BY 4.0 (HCP data acknowledged)'},
        }
    }
    prov['referenceVolume'] = {
        'file': 'fsaverage-volume.bin',
        'sha256': hashlib.sha256(vol_bytes).hexdigest(),
        'dimensions': [len(r_vals), len(a_vals), len(s_vals)],
        'voxelSizeMm': 2.5,
        'originRasMm': [-80.0, -115.0, -82.5],
        'source': 'mne-tools/mne-testing-data subjects/fsaverage/mri/brain.mgz + aseg.mgz',
        'commit': MNE_COMMIT,
    }
    (OUT / 'provenance.json').write_text(json.dumps(prov, indent=2) + '\n')

    print(f'\nSUCCESS: Wrote {len(deep_manifest)} meshes ({sum(m["triangles"] for m in deep_manifest)} tris, {len(sub_glb)/1024:.1f} KB) to subcortex-tracts.glb')
    print(f'SUCCESS: Wrote fsaverage-volume.bin ({len(vol_bytes)/1024:.1f} KB)')


if __name__ == '__main__':
    main()
