import { useEffect, useRef, useState } from 'react';
import { Brain, ChevronLeft, ChevronRight, Maximize2, Minimize2, PanelLeftClose, PanelRightClose, RotateCcw, X } from 'lucide-react';
import { BrainCanvas } from './BrainCanvas';
import { BrainSidebar, type BrowserTab } from '../../components/brain/BrainSidebar';
import { BrainInfoPanel } from '../../components/brain/BrainInfoPanel';
import { BrainToolbar } from '../../components/brain/BrainToolbar';
import { BrainImmersiveBar } from '../../components/brain/BrainImmersiveBar';
import { PerceptionLab } from '../../components/brain/PerceptionLab';
import { useBrainStore } from '../../services/brain/brainSelectionService';
import { guidedTours } from '../../data/brain/tours';
import { peekPendingExperiment, requestExperiment } from '../../components/hud/LearningPanel';
import { runCapabilityCheck } from '../shared/renderer';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useImmersiveMode } from '../../hooks/useImmersiveMode';
import './brain.css';

export default function BrainExplorer() {
  const rootRef = useRef<HTMLDivElement>(null);
  const immersive = useImmersiveMode(rootRef);
  const [tab, setTab] = useState<BrowserTab>('anatomy');
  const [mobilePanel, setMobilePanel] = useState<BrowserTab | 'details'>('anatomy');
  const [left, setLeft] = useState(true);
  const [right, setRight] = useState(true);
  const [sheet, setSheet] = useState<'none' | 'atlas' | 'info'>('none');
  const [intersections, setIntersections] = useState<string[]>([]);
  const mobile = useMediaQuery('(max-width: 1199px)');
  const selected = useBrainStore(s => s.selected);
  const highlighted = useBrainStore(s => s.highlighted);
  const secondaryHighlighted = useBrainStore(s => s.secondaryHighlighted);
  const activeTour = useBrainStore(s => s.activeTour);

  useEffect(() => {
    void runCapabilityCheck();
    const pending = peekPendingExperiment();
    if (pending && guidedTours.some(t => t.id === pending)) {
      useBrainStore.getState().startTour(pending, 0);
      requestExperiment('');
    }
  }, []);

  useEffect(() => {
    if (!immersive.active) setSheet('none');
  }, [immersive.active]);

  const last = selected.at(-1);
  useEffect(() => {
    if (last && mobile) setMobilePanel('details');
  }, [last, mobile]);

  const currentTour = activeTour ? guidedTours.find(t => t.id === activeTour.tourId) : null;
  const currentStep = currentTour && activeTour ? currentTour.steps[activeTour.stepIndex] : null;

  // In immersive mode the floating bar drives the sliding panels: bottom sheets
  // on mobile, floating side cards on desktop.
  const toggleAtlas = () => {
    if (mobile && immersive.active) {
      const opening = sheet !== 'atlas';
      setSheet(opening ? 'atlas' : 'none');
      if (opening) {
        setMobilePanel('anatomy');
        setTab('anatomy'); // anatomical search is the primary immersive affordance
      }
    } else {
      const opening = !left;
      setLeft(opening);
      if (opening) setTab('anatomy');
    }
  };
  const toggleInfo = () => {
    if (mobile && immersive.active) {
      const next = sheet === 'info' ? 'none' : 'info';
      setSheet(next);
      if (next === 'info') setMobilePanel('details');
    } else {
      setRight(v => !v);
    }
  };
  const atlasActive = mobile && immersive.active ? sheet === 'atlas' : left;
  const infoActive = mobile && immersive.active ? sheet === 'info' : right;

  const classes = [
    'brain-explorer',
    !left && 'brain-explorer--no-left',
    !right && 'brain-explorer--no-right',
    immersive.active && 'brain-explorer--immersive',
    immersive.active && mobile && sheet === 'none' && 'brain-explorer--sheet-closed',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} ref={rootRef}>
      <header className="brain-header">
        <div>
          <div className="eyebrow">
            <Brain size={13} /> Neuroscience / whole-brain &amp; circuit atlas
          </div>
          <h1>Human Brain Explorer</h1>
        </div>
        <div className="brain-header-actions">
          <button
            className="icon-btn"
            aria-label={immersive.active ? 'Exit full screen' : 'Enter full screen'}
            title={immersive.active ? 'Exit full screen (Esc)' : 'Expand brain to full screen'}
            onClick={() => void immersive.toggle()}
            data-testid="brain-fullscreen"
          >
            {immersive.active ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
          <button
            className="icon-btn brain-desktop"
            aria-label={left ? 'Collapse anatomy browser' : 'Open anatomy browser'}
            onClick={() => setLeft(!left)}
          >
            <PanelLeftClose size={17} />
          </button>
          <button
            className="icon-btn brain-desktop"
            aria-label={right ? 'Collapse information panel' : 'Open information panel'}
            onClick={() => setRight(!right)}
          >
            <PanelRightClose size={17} />
          </button>
          <button
            className="btn btn--small btn--ghost"
            onClick={() => useBrainStore.getState().resetBrainView()}
            aria-label="Reset entire brain model"
          >
            <RotateCcw size={14} />
            <span className="hide-sm">Reset brain</span>
          </button>
        </div>
      </header>
      <div className="brain-workspace">
        <aside className={`brain-browser ${mobile && mobilePanel === 'details' ? 'brain-mobile-hidden' : ''}`} aria-label="Anatomy browser">
          <BrainSidebar
            tab={mobile && mobilePanel !== 'details' ? mobilePanel : tab}
            setTab={t => {
              setTab(t);
              setMobilePanel(t);
            }}
          />
        </aside>
        <section className="brain-stage" aria-label="Interactive brain viewport">
          {immersive.active && (
            <BrainImmersiveBar
              atlasActive={atlasActive}
              infoActive={infoActive}
              onToggleAtlas={toggleAtlas}
              onToggleInfo={toggleInfo}
              onExit={() => void immersive.exit()}
            />
          )}
          <div className="brain-stage-meta">
            <span>
              <i /> 149 structures · DK + CIT168 + SUIT + XTRACT
            </span>
            <span>
              {selected.length} selected · {highlighted.length} associated
              {secondaryHighlighted.length ? ` · ${secondaryHighlighted.length} compared` : ''}
            </span>
          </div>
          {currentTour && currentStep && activeTour && (
            <div className="brain-tour-bar" role="region" aria-label="Guided 3D walkthrough">
              <div className="brain-tour-bar__head">
                <span className="pill">
                  Step {activeTour.stepIndex + 1} / {currentTour.steps.length} · {currentTour.title}
                </span>
                <div className="brain-tour-bar__controls">
                  <button
                    className="btn btn--small btn--ghost"
                    disabled={activeTour.stepIndex === 0}
                    onClick={() => useBrainStore.getState().startTour(currentTour.id, activeTour.stepIndex - 1)}
                    aria-label="Previous tour step"
                  >
                    <ChevronLeft size={13} /> Prev
                  </button>
                  <button
                    className="btn btn--small"
                    disabled={activeTour.stepIndex >= currentTour.steps.length - 1}
                    onClick={() => useBrainStore.getState().startTour(currentTour.id, activeTour.stepIndex + 1)}
                    aria-label="Next tour step"
                  >
                    Next <ChevronRight size={13} />
                  </button>
                  <button className="icon-btn" aria-label="Close guided tour" onClick={() => useBrainStore.getState().stopTour()}>
                    <X size={14} />
                  </button>
                </div>
              </div>
              <strong>{currentStep.title}</strong>
              <p>{currentStep.narration}</p>
            </div>
          )}
          <p className="sr-only">Three-dimensional brain atlas. Use the anatomy browser to select structures and the toolbar to change the view.</p>
          <div className="brain-canvas">
            <BrainCanvas onIntersections={setIntersections} />
          </div>
          <div className="brain-stage-caption">
            <span>
              R / L · right / left
              <br />
              A / P · anterior / posterior
              <br />S / I · superior / inferior
            </span>
            <span>
              <b className="brain-gold">●</b> Selection &nbsp; <b className="brain-cyan">●</b> Association
              {secondaryHighlighted.length > 0 && (
                <>
                  {' '}
                  &nbsp; <b className="brain-coral">●</b> Comparison
                </>
              )}
              <br />
              Multi-atlas educational model · not for diagnosis
            </span>
          </div>
          <BrainToolbar intersections={intersections} />
        </section>
        <div className="brain-mobile-tabs" aria-label="Brain explorer panels">
          {(['anatomy', 'details', 'layers', 'networks', 'disorders'] as const).map(t => (
            <button key={t} aria-pressed={mobilePanel === t} className={mobilePanel === t ? 'is-active' : ''} onClick={() => setMobilePanel(t)}>
              {t}
            </button>
          ))}
        </div>
        <aside className={`brain-info ${mobile && mobilePanel !== 'details' ? 'brain-mobile-hidden' : ''}`} aria-label="Selected structure information">
          <BrainInfoPanel onOpenTab={t => { setTab(t); setMobilePanel(t); }} />
        </aside>
      </div>
      <PerceptionLab />
    </div>
  );
}
