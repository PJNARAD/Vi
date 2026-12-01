/**
 * Catalogue of guided experiments shown on the Learning page. Ids match the experiments defined
 * inside each explorer (their set-up functions live there and are run when the explorer opens).
 */
import type { ModuleId } from '../app/routes';

export interface GuidedEntry {
  id: string;
  module: ModuleId;
  title: string;
  question: string;
  level: 'intro' | 'core' | 'deeper';
}

export const GUIDED: GuidedEntry[] = [
  { id: 'wave-phase', module: 'waveform', title: 'Shift the phase by π/2', question: 'What happens to the sine projection when φ = π/2?', level: 'intro' },
  { id: 'wave-circle', module: 'waveform', title: 'The unit circle in the complex plane', question: 'Why does e^{iθ} always stay on the unit circle?', level: 'intro' },
  { id: 'wave-frequency', module: 'waveform', title: 'Double the frequency', question: 'How does ω change the pitch of the helix?', level: 'intro' },
  { id: 'poly-split', module: 'polynomial', title: 'Real roots versus a conjugate pair', question: 'What happens when two real roots collide and leave the real axis?', level: 'core' },
  { id: 'poly-cube', module: 'polynomial', title: 'Roots of unity balance out', question: 'Why is the sum of the roots of z³ − 1 zero?', level: 'core' },
  { id: 'poly-lead', module: 'polynomial', title: 'Non-monic polynomials', question: 'How does a leading coefficient change Vieta’s formulas?', level: 'deeper' },
  { id: 'orbit-v0', module: 'planetary', title: 'Switch the translation off', question: 'Does the translated description reduce to the orbit when v = 0?', level: 'intro' },
  { id: 'orbit-w0', module: 'planetary', title: 'Freeze the orbits', question: 'What is left when the angular speed is zero?', level: 'intro' },
  { id: 'orbit-reverse', module: 'planetary', title: 'Reverse the orbital direction', question: 'Which way does the helix twist when the orbit runs backwards?', level: 'core' },
  { id: 'taylor-geometric', module: 'series', title: 'Watch the geometric series diverge', question: 'Where can 1/(1 − x) be represented by its Taylor series?', level: 'core' },
  { id: 'taylor-ln', module: 'series', title: 'Endpoints matter: ln(1 + x)', question: 'Does the series still converge at x = 1? How fast?', level: 'deeper' },
  { id: 'fourier-gibbs', module: 'series', title: 'The Gibbs overshoot does not go away', question: 'Does adding harmonics remove the overshoot at a jump?', level: 'core' },
  { id: 'fourier-triangle', module: 'series', title: 'Smoothness = fast convergence', question: 'Why does a triangle wave need far fewer harmonics?', level: 'deeper' },
  { id: 'surf-saddle', module: 'surfaces', title: 'Find the saddle', question: 'Can a point be a minimum along one direction and a maximum along another?', level: 'intro' },
  { id: 'surf-gradient', module: 'surfaces', title: 'Gradient ⟂ contours', question: 'Why is the gradient perpendicular to the level curves?', level: 'core' },
  { id: 'surf-undefined', module: 'surfaces', title: 'Undefined regions', question: 'What should a plot do where the function is undefined?', level: 'core' },
  { id: 'vec-unsteady', module: 'vectors', title: 'Streamline ≠ trajectory', question: 'When does a particle not follow the streamline it starts on?', level: 'deeper' },
  { id: 'vec-vortex', module: 'vectors', title: 'Rigid rotation vs vortex', question: 'Both swirl — why does only one have curl?', level: 'core' },
  { id: 'vec-helix', module: 'vectors', title: 'Helices in 3D', question: 'What path do particles take in rotation plus drift?', level: 'intro' },
  { id: 'para-mobius', module: 'parametric', title: 'One side only', question: 'What happens to the normal after one trip around a Möbius strip?', level: 'core' },
  { id: 'para-speed', module: 'parametric', title: 'Same curve, different speed', question: 'Is uniform time the same as uniform distance along a curve?', level: 'intro' },
  { id: 'neuron-threshold', module: 'neuron', title: 'Cross the firing threshold', question: 'What happens when net input rises above the threshold for sustained firing?', level: 'intro' },
  { id: 'neuron-inhibition', module: 'neuron', title: 'Balance excitation and inhibition', question: 'Can inhibitory input prevent a threshold event?', level: 'core' },
  { id: 'neuron-synapse', module: 'neuron', title: 'Change the synaptic response', question: 'Does synaptic response strength change presynaptic spike timing?', level: 'core' },
  { id: 'tour-visual-agnosia', module: 'brain', title: 'Seeing without recognizing: visual stream & agnosia', question: 'How can primary visual acuity remain intact while visual object or face recognition fails?', level: 'intro' },
  { id: 'tour-memory-papez', module: 'brain', title: 'Inside the glass cortex: hippocampus & Papez circuit', question: 'Which deep arch links the hippocampus, mammillary bodies, thalamus and cingulate cortex?', level: 'core' },
  { id: 'tour-motor-control', module: 'brain', title: 'Voluntary movement: cortex, basal ganglia & cerebellum', question: 'How do corticospinal projection tracts, striatal-pallidal loops and cerebellar nuclei divide motor labor?', level: 'core' },
  { id: 'tour-ventricles-slices', module: 'brain', title: 'Ventricular cast & registered MRI cross-sections', question: 'How do 3D ventricular cavities align with coronal T1 MRI and volumetric segmentation slices?', level: 'deeper' },
];
