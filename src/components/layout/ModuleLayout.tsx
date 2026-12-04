import { RelatedConcepts } from '../discovery/RelatedConcepts';
import { isModuleId } from '../../app/routes';
import { type ReactNode, useEffect, useState } from 'react';
import { BookOpen, Copy, Gauge, PanelRightClose, PanelRightOpen, SlidersHorizontal } from 'lucide-react';
import { Tex } from '../equations/Tex';
import { CameraToolbar, applyPreset } from '../hud/CameraToolbar';
import { PlaybackBar, type PlaybackBarProps } from '../hud/PlaybackBar';
import { Chips } from '../hud/Readout';
import { useCameraStore } from '../../store/useCameraStore';
import { useModuleActions } from '../../store/useModuleActions';
import type { CameraPreset } from '../../scenes/shared/mapping';
import type { CsvData } from '../../utils/clipboard';
import { copyText } from '../../utils/clipboard';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { peekPendingExperiment } from '../hud/LearningPanel';

export interface ModuleLayoutProps {
  id: string;
  title: string;
  subtitle: string;
  equation: { tex: string; plain: string };
  assumptions?: ReactNode[];
  controls: ReactNode;
  stage: ReactNode;
  presets: CameraPreset[];
  playback?: PlaybackBarProps;
  measurements: ReactNode;
  learn: ReactNode;
  onReset: () => void;
  exportCsv?: () => CsvData;
  stageExtras?: ReactNode;
}

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

export function ModuleLayout(props: ModuleLayoutProps) {
  const { id, title, subtitle, equation, assumptions, controls, stage, presets, playback, measurements, learn, onReset, exportCsv, stageExtras } = props;
  const isMobile = useMediaQuery('(max-width: 899px)');
  const isTablet = useMediaQuery('(min-width: 900px) and (max-width: 1279px)');
  const [mobileTab, setMobileTab] = useState<'controls' | 'data' | 'learn'>(() => (peekPendingExperiment() ? 'learn' : 'controls'));
  const [rightTab, setRightTab] = useState<'data' | 'learn'>(() => (peekPendingExperiment() ? 'learn' : 'data'));
  const [rightOpen, setRightOpen] = useState(false);

  // Expose actions to the global header.
  useEffect(() => {
    useModuleActions.setState({ moduleId: id, reset: onReset, exportCsv: exportCsv ?? null, equation });
  });
  useEffect(() => () => useModuleActions.setState({ moduleId: null, reset: null, exportCsv: null, equation: null }), []);

  // Fresh camera for every explorer (no stale view from the previous module).
  useEffect(() => {
    useCameraStore.setState({ projection: 'perspective', activePreset: 'iso' });
  }, [id]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || document.querySelector('[aria-modal="true"]')) return;
      const cam = useCameraStore.getState();
      const preset = presets.find((p) => p.key === e.key);
      if (preset) {
        applyPreset(preset);
        e.preventDefault();
        return;
      }
      switch (e.key.toLowerCase()) {
        case 'o':
          cam.toggleProjection();
          break;
        case 'f':
          cam.requestFit();
          break;
        case 'r':
          cam.requestReset();
          break;
        case ' ':
          if (playback && !(e.target as HTMLElement)?.closest?.('button')) {
            playback.clock.getState().toggle();
            e.preventDefault();
          }
          break;
        case ',':
          playback?.clock.getState().step(-playback.stepSize);
          break;
        case '.':
          playback?.clock.getState().step(playback.stepSize);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presets, playback]);

  const header = (
    <header className="module__head">
      <h1>{title}</h1>
      <p>{subtitle}</p>
      <div className="equation-card">
        <Tex tex={equation.tex} block label={equation.plain} />
        <div className="equation-card__actions">
          <button className="icon-btn icon-btn--xs" onClick={() => copyText(equation.tex, 'LaTeX copied')} title="Copy LaTeX" aria-label="Copy equation as LaTeX">
            <Copy size={12} aria-hidden /> <span>TeX</span>
          </button>
          <button className="icon-btn icon-btn--xs" onClick={() => copyText(equation.plain, 'Equation copied')} title="Copy plain text" aria-label="Copy equation as plain text">
            <Copy size={12} aria-hidden /> <span>Text</span>
          </button>
        </div>
      </div>
      {assumptions && assumptions.length > 0 && <Chips items={assumptions} />}
    </header>
  );

  const rightPanel = (
    <>
      <div className="tabs" role="tablist" aria-label="Details">
        <button role="tab" aria-selected={rightTab === 'data'} className={rightTab === 'data' ? 'is-active' : ''} onClick={() => setRightTab('data')}>
          <Gauge size={14} aria-hidden /> Measurements
        </button>
        <button role="tab" aria-selected={rightTab === 'learn'} className={rightTab === 'learn' ? 'is-active' : ''} onClick={() => setRightTab('learn')}>
          <BookOpen size={14} aria-hidden /> Learn
        </button>
      </div>
      <div className="panel__scroll" role="tabpanel">
        {rightTab === 'data' ? measurements : <>{learn}{isModuleId(id) && <RelatedConcepts module={id} />}</>}
      </div>
    </>
  );

  const toolbar = (
    <div className="toolbar">
      <CameraToolbar presets={presets} />
      {playback && <PlaybackBar {...playback} />}
      {isTablet && (
        <button className="tool-btn toolbar__panel-toggle" onClick={() => setRightOpen(!rightOpen)} aria-label={rightOpen ? 'Hide details panel' : 'Show details panel'} aria-expanded={rightOpen}>
          {rightOpen ? <PanelRightClose size={15} aria-hidden /> : <PanelRightOpen size={15} aria-hidden />}
        </button>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <div className="module module--mobile" data-module={id}>
        <div className="module__stage">
          <div className="stage__viewports">{stage}</div>
          {stageExtras}
          {toolbar}
        </div>
        <div className="tabs tabs--mobile" role="tablist" aria-label="Panels">
          <button role="tab" aria-selected={mobileTab === 'controls'} className={mobileTab === 'controls' ? 'is-active' : ''} onClick={() => setMobileTab('controls')}>
            <SlidersHorizontal size={14} aria-hidden /> Controls
          </button>
          <button role="tab" aria-selected={mobileTab === 'data'} className={mobileTab === 'data' ? 'is-active' : ''} onClick={() => setMobileTab('data')}>
            <Gauge size={14} aria-hidden /> Data
          </button>
          <button role="tab" aria-selected={mobileTab === 'learn'} className={mobileTab === 'learn' ? 'is-active' : ''} onClick={() => setMobileTab('learn')}>
            <BookOpen size={14} aria-hidden /> Learn
          </button>
        </div>
        <div className="module__sheet" role="tabpanel">
          {mobileTab === 'controls' && (
            <>
              {header}
              <div className="controls">{controls}</div>
            </>
          )}
          {mobileTab === 'data' && measurements}
          {mobileTab === 'learn' && <>{learn}{isModuleId(id) && <RelatedConcepts module={id} />}</>}
        </div>
      </div>
    );
  }

  return (
    <div className={`module ${isTablet && !rightOpen ? 'module--right-closed' : ''} ${isTablet ? 'module--tablet' : ''}`} data-module={id}>
      <aside hidden={isTablet && rightOpen} className="panel panel--left" aria-label={`${title} controls`}>
        <div className="panel__scroll">
          {header}
          <div className="controls">{controls}</div>
        </div>
      </aside>
      <section className="module__stage" aria-label="Visualization">
        <div className="stage__viewports">{stage}</div>
        {stageExtras}
        {toolbar}
      </section>
      {(!isTablet || rightOpen) && (
        <aside className={`panel panel--right ${isTablet ? 'panel--docked' : ''}`} aria-label="Measurements and explanations">
          {rightPanel}
        </aside>
      )}
    </div>
  );
}
