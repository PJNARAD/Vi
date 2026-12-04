import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { Activity, BookOpen, Brain, Compass, Mountain, Orbit, Phone, ScrollText, Settings, Shapes, Share2, Sigma, Waves, Wind } from 'lucide-react';
import type { ModuleId } from './routes';
import type { ParamStore, Schema } from '../store/params';
import { waveParams } from '../scenes/waveform/params';
import { polyParams } from '../scenes/polynomial/params';
import { orbitParams } from '../scenes/planetary/params';
import { seriesParams } from '../scenes/series/params';
import { surfParams } from '../scenes/surfaces/params';
import { vecParams } from '../scenes/vectors/params';
import { paraParams } from '../scenes/parametric/params';
import { telecomParams } from '../scenes/telecom/params';
import { neuronParams } from '../scenes/neuron/params';

export interface ModuleEntry {
  id: ModuleId;
  title: string;
  nav: string;
  short: string;
  description: string;
  icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
  group: 'start' | 'core' | 'more' | 'app';
  component: LazyExoticComponent<ComponentType>;
  params?: ParamStore<Schema>;
  presetIds?: string[];
}

const asStore = <S extends Schema>(s: ParamStore<S>) => s as unknown as ParamStore<Schema>;

export const MODULES: Record<ModuleId, ModuleEntry> = {
  telecom: {
    id: 'telecom', title: 'Telecommunication Lab', nav: 'Inside the Phone', short: 'Copper, current & conversation',
    description: 'Disassemble a representative landline telephone and follow signals from two people through circuits and a miniature exchange.',
    icon: Phone, group: 'more', component: lazy(() => import('../scenes/telecom/TelecomModule')), params: asStore(telecomParams),
  },
  overview: {
    id: 'overview',
    title: 'Overview',
    nav: 'Explore',
    short: 'Start here',
    description: 'What this instrument does and how to use it.',
    icon: Compass,
    group: 'start',
    component: lazy(() => import('../pages/Overview')),
  },
  waveform: {
    id: 'waveform',
    title: 'Waveforms & Complex Numbers',
    nav: 'Waveforms & ℂ',
    short: "Euler's formula as a helix",
    description: 'See sine and cosine as projections of uniform circular motion lifted into a helix, and link both to e^{iθ}.',
    icon: Waves,
    group: 'core',
    component: lazy(() => import('../scenes/waveform/WaveformModule')),
    params: asStore(waveParams),
  },
  polynomial: {
    id: 'polynomial',
    title: 'Polynomial Roots',
    nav: 'Polynomial Roots',
    short: "Roots, coefficients & Vieta's formulas",
    description: 'Drag roots in the complex plane, watch coefficients and Vieta sums update, and see roots as zeros of |P(z)|.',
    icon: Sigma,
    group: 'core',
    component: lazy(() => import('../scenes/polynomial/PolynomialModule')),
    params: asStore(polyParams),
  },
  planetary: {
    id: 'planetary',
    title: 'Planetary Motion',
    nav: 'Planetary Motion',
    short: 'Reference frames',
    description: 'Compare a Sun-locked orbit with the same motion described in a translated frame.',
    icon: Orbit,
    group: 'core',
    component: lazy(() => import('../scenes/planetary/PlanetaryModule')),
    params: asStore(orbitParams),
    presetIds: ['iso', 'side', 'front', 'top'],
  },
  series: {
    id: 'series',
    title: 'Series & Fourier',
    nav: 'Series & Fourier',
    short: 'Taylor polynomials & harmonics',
    description: 'Build functions term by term: Taylor partial sums with convergence intervals and Fourier synthesis with Gibbs overshoot.',
    icon: Activity,
    group: 'core',
    component: lazy(() => import('../scenes/series/SeriesModule')),
    params: asStore(seriesParams),
    presetIds: ['iso', 'xy', 'side', 'top'],
  },
  surfaces: {
    id: 'surfaces',
    title: '3D Surfaces',
    nav: 'Surfaces z = f(x, y)',
    short: 'Multivariable functions',
    description: 'Explore z = f(x, y) with contours, cross-sections, gradients and safe handling of undefined regions.',
    icon: Mountain,
    group: 'more',
    component: lazy(() => import('../scenes/surfaces/SurfacesModule')),
    params: asStore(surfParams),
  },
  vectors: {
    id: 'vectors',
    title: 'Vector Fields & Motion',
    nav: 'Vector Fields',
    short: 'Fields, streamlines, trajectories',
    description: 'Arrows, streamlines and particles in 2D/3D fields — including a time-dependent field where streamlines ≠ trajectories.',
    icon: Wind,
    group: 'more',
    component: lazy(() => import('../scenes/vectors/VectorsModule')),
    params: asStore(vecParams),
  },
  parametric: {
    id: 'parametric',
    title: 'Parametric Geometry',
    nav: 'Parametric Geometry',
    short: 'Curves r(t) & surfaces r(u, v)',
    description: 'Circles, helices, knots, tori, spheres and the Möbius strip with tangents and normals.',
    icon: Shapes,
    group: 'more',
    component: lazy(() => import('../scenes/parametric/ParametricModule')),
    params: asStore(paraParams),
  },
  neuron: {
    id: 'neuron',
    title: 'Neuron & Synapse Explorer',
    nav: 'Neuron & Synapse',
    short: 'From inputs to a synaptic response',
    description: 'Explore a simplified neuron: balance inputs, observe threshold events and follow their delayed effect at a synapse.',
    icon: Share2,
    group: 'more',
    component: lazy(() => import('../scenes/neuron/NeuronModule')),
    params: asStore(neuronParams),
  },
  brain: {
    id: 'brain',
    title: 'Human Brain Explorer',
    nav: 'Brain Anatomy',
    short: 'Whole-brain atlas & circuit lab',
    description: 'Explore 149 real cortical, subcortical, brainstem, cerebellar, ventricular and white-matter pathway structures with registered MRI cross-sections, neural circuits and non-diagnostic syndrome guides.',
    icon: Brain,
    group: 'more',
    component: lazy(() => import('../scenes/brain/BrainExplorer')),
  },
  learn: {
    id: 'learn',
    title: 'Guided Experiments',
    nav: 'Learning',
    short: 'Guided experiments',
    description: 'Short, hands-on experiments that set up each scene and explain the result.',
    icon: BookOpen,
    group: 'app',
    component: lazy(() => import('../pages/Learn')),
  },
  worklog: {
    id: 'worklog',
    title: 'Work Log',
    nav: 'Work Log',
    short: 'Agent session journal',
    description: 'A running journal of the agent’s thoughts, code changes, commands run and logs found while it works.',
    icon: ScrollText,
    group: 'app',
    component: lazy(() => import('../pages/WorkLog')),
  },
  settings: {
    id: 'settings',
    title: 'Settings & Rendering',
    nav: 'Settings',
    short: 'Renderer, quality, accessibility',
    description: 'Renderer status, quality, motion and display preferences, diagnostics.',
    icon: Settings,
    group: 'app',
    component: lazy(() => import('../pages/Settings')),
  },
};

export const NAV_ORDER: ModuleId[] = ['overview', 'waveform', 'polynomial', 'planetary', 'series', 'surfaces', 'vectors', 'parametric', 'neuron', 'brain', 'telecom', 'learn', 'worklog', 'settings'];
