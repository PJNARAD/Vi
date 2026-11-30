import { useEffect, useState } from 'react';
import { Brain, PanelLeftClose, PanelRightClose, RotateCcw } from 'lucide-react';
import { BrainCanvas } from './BrainCanvas';
import { BrainSidebar, type BrowserTab } from '../../components/brain/BrainSidebar';
import { BrainInfoPanel } from '../../components/brain/BrainInfoPanel';
import { BrainToolbar } from '../../components/brain/BrainToolbar';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import { runCapabilityCheck } from '../shared/renderer';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import './brain.css';
export default function BrainExplorer() {
  const [tab, setTab] = useState<BrowserTab>('anatomy');
  const [mobilePanel, setMobilePanel] = useState<BrowserTab | 'details'>('anatomy');
  const [left, setLeft] = useState(true);
  const [right, setRight] = useState(true);
  const [intersections, setIntersections] = useState<string[]>([]);
  const mobile = useMediaQuery('(max-width: 899px)');
  const selected = useBrainStore(s => s.selected);
  const highlighted = useBrainStore(s => s.highlighted);
  useEffect(() => { void runCapabilityCheck(); }, []);
  const last = selected.at(-1);
  useEffect(() => { if (last && mobile) setMobilePanel('details'); }, [last, mobile]);
  return <div className={`brain-explorer ${!left ? 'brain-explorer--no-left' : ''} ${!right ? 'brain-explorer--no-right' : ''}`}>
    <header className="brain-header">
      <div><div className="eyebrow"><Brain size={13} /> Neuroscience / cortical atlas</div><h1>Human Brain Explorer</h1></div>
      <div className="brain-header-actions">
        <button className="icon-btn brain-desktop" aria-label={left ? 'Collapse anatomy browser' : 'Open anatomy browser'} onClick={() => setLeft(!left)}><PanelLeftClose size={17} /></button>
        <button className="icon-btn brain-desktop" aria-label={right ? 'Collapse information panel' : 'Open information panel'} onClick={() => setRight(!right)}><PanelRightClose size={17} /></button>
        <button className="btn btn--small btn--ghost" onClick={() => useBrainStore.getState().resetBrainView()} aria-label="Reset entire brain model"><RotateCcw size={14} /><span className="hide-sm">Reset brain</span></button>
      </div>
    </header>
    <div className="brain-workspace">
      <aside className={`brain-browser ${mobile && mobilePanel === 'details' ? 'brain-mobile-hidden' : ''}`} aria-label="Anatomy browser">
        <BrainSidebar tab={mobile && mobilePanel !== 'details' ? mobilePanel : tab} setTab={t => { setTab(t); setMobilePanel(t); }} />
      </aside>
      <section className="brain-stage" aria-label="Interactive brain viewport">
        <div className="brain-stage-meta"><span><i /> fsaverage5 · DK atlas</span><span>{selected.length} selected · {highlighted.length} associated</span></div>
        <div className="brain-canvas"><BrainCanvas onIntersections={setIntersections} /></div>
        <div className="brain-stage-caption"><span>R / L · right / left<br />A / P · anterior / posterior<br />S / I · superior / inferior</span><span><b className="brain-gold">●</b> Selection &nbsp; <b className="brain-cyan">●</b> Association<br />Surface anatomy only · not for diagnosis</span></div>
        <BrainToolbar intersections={intersections} />
      </section>
      <div className="brain-mobile-tabs" aria-label="Brain explorer panels">{(['anatomy', 'details', 'layers', 'networks'] as const).map(t => <button key={t} aria-pressed={mobilePanel === t} className={mobilePanel === t ? 'is-active' : ''} onClick={() => setMobilePanel(t)}>{t}</button>)}</div>
      <aside className={`brain-info ${mobile && mobilePanel !== 'details' ? 'brain-mobile-hidden' : ''}`} aria-label="Selected structure information"><BrainInfoPanel /></aside>
    </div>
  </div>;
}
