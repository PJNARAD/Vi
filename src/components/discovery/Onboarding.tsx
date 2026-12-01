import { useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import { useRoute } from '../../app/routes';
import { requestExperiment } from '../hud/LearningPanel';

const STEPS = [
  { title: 'Choose a starting point', text: 'Begin with a guided experiment, or jump straight into an explorer. Each experiment sets up a scene and gives you a question to investigate.' },
  { title: 'Change one thing', text: 'Use the controls to change a parameter. On mobile, open the Controls tab below the visualization. Watch the geometry and measurements update together.' },
  { title: 'Move and investigate', text: 'Drag to orbit, scroll or pinch to zoom, and use the camera buttons for a standard view. Open Learn for explanations, experiments, and model limitations.' },
];
export function Onboarding() {
  const [step, setStep] = useState<number | null>(null);
  const [path, setPath] = useState<'beginner' | 'advanced'>('beginner');
  const go = useRoute(s => s.go);
  const start = () => {
    requestExperiment(path === 'beginner' ? 'wave-phase' : 'vec-unsteady');
    go(path === 'beginner' ? 'waveform' : 'vectors');
  };
  return <section className="discovery-onboarding" aria-labelledby="onboarding-title">
    <div className="discovery-onboarding__head"><div><span className="eyebrow">NEW TO VI?</span><h2 id="onboarding-title">Find your way around</h2><p>Take a quick tour, then start an experiment at your level.</p></div><button className="btn" onClick={() => setStep(step === null ? 0 : null)} aria-expanded={step !== null}><Compass size={15} aria-hidden /> {step === null ? 'Start exploring' : 'Close tour'}</button></div>
    {step !== null && <div className="discovery-onboarding__content"><div className="discovery-onboarding__progress">STEP {step + 1} / {STEPS.length}</div><h3>{STEPS[step].title}</h3><p>{STEPS[step].text}</p><div className="discovery-onboarding__actions"><button className="btn btn--small" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>{step < STEPS.length - 1 ? <button className="btn btn--small btn--primary" onClick={() => setStep(step + 1)}>Next <ArrowRight size={14} aria-hidden /></button> : <><label htmlFor="onboarding-level">Your path</label><select id="onboarding-level" value={path} onChange={e => setPath(e.target.value as 'beginner' | 'advanced')}><option value="beginner">Beginner · phase and waveforms</option><option value="advanced">Advanced · time-dependent vector fields</option></select><button className="btn btn--small btn--primary" onClick={start}>Start experiment <ArrowRight size={14} aria-hidden /></button></>}</div></div>}
  </section>;
}
