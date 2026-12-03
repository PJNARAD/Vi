import { Component, type ReactNode, Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera, Download, Keyboard, Link2, Loader2, Menu, RotateCcw, Search, X } from 'lucide-react';
import { MODULES, NAV_ORDER } from './modules';
import { useRoute } from './routes';
import { applyUrl, buildShareUrl, useUrlSync } from './urlState';
import { useModuleActions } from '../store/useModuleActions';
import { useRuntimeStore, toast } from '../store/useRuntimeStore';
import { captureScreenshot } from '../scenes/shared/capture';
import { copyText, downloadBlob, downloadCsv } from '../utils/clipboard';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useDialogFocus } from '../hooks/useDialogFocus';
import { useReducedMotion, useSettingsStore, type Appearance } from '../store/useSettingsStore';
import { runCapabilityCheck } from '../scenes/shared/renderer';

import { ShortcutGuide } from '../components/discovery/ShortcutGuide';

const GlobalSearch = lazy(() => import('../components/discovery/GlobalSearch'));

class PageBoundary extends Component<{ children: ReactNode; name: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    useRuntimeStore.getState().logRenderError(`${this.props.name}: ${error.message}`);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page page--error" role="alert">
        <AlertTriangle size={28} aria-hidden />
        <h2>Something went wrong in “{this.props.name}”.</h2>
        <code className="error-detail">{this.state.error.message}</code>
        <button className="btn" onClick={() => this.setState({ error: null })}>
          <RotateCcw size={14} aria-hidden /> Try again
        </button>
      </div>
    );
  }
}

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const current = useRoute((s) => s.module);
  const go = useRoute((s) => s.go);
  const groups: Array<{ id: string; label: string }> = [
    { id: 'start', label: '' },
    { id: 'core', label: 'Core explorers' },
    { id: 'more', label: 'More explorers' },
    { id: 'app', label: 'Learn & configure' },
  ];
  return (
    <nav className="nav" aria-label="Modules">
      {groups.map((g) => (
        <div key={g.id} className="nav__group">
          {g.label && <div className="nav__label">{g.label}</div>}
          <ul>
            {NAV_ORDER.filter((id) => MODULES[id].group === g.id).map((id) => {
              const m = MODULES[id];
              const Icon = m.icon;
              return (
                <li key={id}>
                  <a
                    href={`?m=${id}`}
                    className={`nav__item ${current === id ? 'is-active' : ''}`}
                    aria-current={current === id ? 'page' : undefined}
                    data-testid={`nav-${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      go(id);
                      onNavigate?.();
                    }}
                    title={m.title}
                  >
                    <Icon size={17} aria-hidden />
                    <span className="nav__text">
                      <span className="nav__title">{m.nav}</span>
                      <span className="nav__sub">{m.short}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <a
      className="brand"
      href="?m=overview"
      onClick={(e) => {
        e.preventDefault();
        useRoute.getState().go('overview');
      }}
    >
      <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden>
        <rect width="64" height="64" rx="14" fill="#11151D" stroke="rgba(255,255,255,0.12)" />
        <path d="M8 32 C 14 8, 22 8, 28 32 S 42 56, 48 32 S 56 14, 58 22" fill="none" stroke="#00D5E8" strokeWidth="5" strokeLinecap="round" />
        <circle cx="28" cy="32" r="5" fill="#FFD166" />
      </svg>
      <span className="brand__text">
        <strong>Vi</strong>
        <span>Visualization Engine</span>
      </span>
    </a>
  );
}

function TopBar({ onMenu, onSearch, onShortcuts }: { onMenu: () => void; onSearch: () => void; onShortcuts: () => void }) {
  const module = useRoute((s) => s.module);
  const actions = useModuleActions();
  const entry = MODULES[module];
  const isExplorer = !!entry.params;
  const [busy, setBusy] = useState(false);
  const appearance = useSettingsStore(s => s.appearance);
  return (
    <header className="topbar">
      <button className="icon-btn topbar__menu" onClick={onMenu} aria-label="Open navigation">
        <Menu size={18} aria-hidden />
      </button>
      <div className="topbar__title">
        <span className="topbar__module">{entry.title}</span>
      </div>
      <div className="topbar__actions">
        <select className="appearance-select" aria-label="Background appearance" value={appearance}
          onChange={e => useSettingsStore.getState().set({ appearance: e.target.value as Appearance })}>
          <option value="dotted">Dotted</option>
          <option value="dark">Plain dark</option>
          <option value="white">Pure white</option>
        </select>
        <button className="btn btn--ghost btn--small" onClick={onShortcuts} aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">
          <Keyboard size={16} aria-hidden /><span className="hide-sm">Shortcuts</span>
        </button>
        <button className="btn btn--ghost btn--small" onClick={onSearch} aria-label="Search Vi" title="Search Vi"><Search size={15} aria-hidden /> <span className="hide-sm">Search</span></button>
        <button className="btn btn--ghost btn--small" onClick={() => copyText(buildShareUrl(), 'Shareable link copied')} aria-label="Share scene" title="Copy a link to this exact scene" data-testid="share">
          <Link2 size={14} aria-hidden /> <span className="hide-sm">Share</span>
        </button>
        {isExplorer && (
          <>
            {module !== 'neuron' && <button
              className="btn btn--ghost btn--small"
              disabled={busy}
              data-testid="screenshot"
              onClick={async () => {
                setBusy(true);
                try {
                  const blob = await captureScreenshot();
                  downloadBlob(blob, `vi-${module}-${Date.now()}.png`);
                  toast('Screenshot saved', 'success');
                } catch (e) {
                  toast(`Screenshot failed: ${(e as Error).message}`, 'error');
                } finally {
                  setBusy(false);
                }
              }}
              aria-label="Save screenshot"
              title="Save a PNG of the 3D viewport"
            >
              <Camera size={14} aria-hidden /> <span className="hide-sm">Screenshot</span>
            </button>}
            {actions.exportCsv && (
              <button className="btn btn--ghost btn--small" onClick={() => actions.exportCsv && downloadCsv(actions.exportCsv())} aria-label="Download CSV" title="Download the sampled data as CSV" data-testid="export-csv">
                <Download size={14} aria-hidden /> <span className="hide-sm">CSV</span>
              </button>
            )}
            {actions.reset && (
              <button
                className="btn btn--ghost btn--small"
                data-testid="reset-module"
                onClick={() => {
                  actions.reset?.();
                  toast('Scene reset to its documented defaults', 'info');
                }}
                aria-label="Reset explorer"
                title="Reset this explorer to its defaults"
              >
                <RotateCcw size={14} aria-hidden /> <span className="hide-sm">Reset</span>
              </button>
            )}
          </>
        )}
      </div>
    </header>
  );
}

function Toasts() {
  const toasts = useRuntimeStore((s) => s.toasts);
  const dismiss = useRuntimeStore((s) => s.dismissToast);
  return (
    <div className="toasts" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.tone}`}>
          <span>{t.message}</span>
          <button className="icon-btn icon-btn--xs" onClick={() => dismiss(t.id)} aria-label="Dismiss">
            <X size={12} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}

export function App() {
  const module = useRoute((s) => s.module);
  const nav = useRoute((s) => s.nav);
  const [drawer, setDrawer] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const closeShortcuts = useCallback(() => setShortcutsOpen(false), []);
  const appearance = useSettingsStore(s => s.appearance);
  useLayoutEffect(() => {
    document.documentElement.dataset.appearance = appearance;
  }, [appearance]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey ||
        (e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable="true"]') ||
        document.querySelector('[aria-modal="true"]')) return;
      e.preventDefault();
      setShortcutsOpen(true);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  useDialogFocus(drawerRef, closeDrawer, drawer);
  const reducedMotion = useReducedMotion();
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const isMobile = useMediaQuery('(max-width: 899px)');
  const collapsed = useMediaQuery('(max-width: 1279px)');
  useUrlSync();
  useEffect(() => {
    applyUrl(window.location.search);
    void runCapabilityCheck();
  }, []);
  useEffect(() => {
    document.title = `${MODULES[module].title} · Vi`;
  }, [module]);
  useEffect(() => {
    if (!isMobile) setDrawer(false);
  }, [isMobile]);
  const Page = MODULES[module].component;
  const telecomImmersive = module === 'telecom';
  return (
    <div className={`app ${telecomImmersive ? 'app--telecom' : ''} ${collapsed && !isMobile ? 'app--collapsed' : ''} ${reducedMotion ? 'app--reduced-motion' : ''}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {!isMobile && !telecomImmersive && (
        <aside className="sidebar">
          <Brand />
          <Nav />
        </aside>
      )}
      {isMobile && drawer && !telecomImmersive && (
        <div className="drawer">
          <div className="drawer__backdrop" onClick={() => setDrawer(false)} />
          <div className="drawer__panel" ref={drawerRef} role="dialog" aria-modal="true" aria-label="Navigation">
            <div className="drawer__head">
              <Brand />
              <button data-initial-focus className="icon-btn" onClick={closeDrawer} aria-label="Close navigation">
                <X size={18} aria-hidden />
              </button>
            </div>
            <Nav onNavigate={() => setDrawer(false)} />
          </div>
        </div>
      )}
      <div className="app__main">
        {!telecomImmersive && <TopBar onMenu={() => setDrawer(true)} onSearch={() => setSearchOpen(true)} onShortcuts={() => setShortcutsOpen(true)} />}
        <main id="main" className="app__content" tabIndex={-1}>
          <PageBoundary key={`${module}-${nav}`} name={MODULES[module].title}>
            <Suspense
              fallback={
                <div className="page page--loading" role="status">
                  <Loader2 className="spin" size={22} aria-hidden /> Loading {MODULES[module].title}…
                </div>
              }
            >
              <Page />
            </Suspense>
          </PageBoundary>
        </main>
      </div>
      {searchOpen && <Suspense fallback={<div className="global-search" role="status">Loading search…</div>}><GlobalSearch close={closeSearch} /></Suspense>}
      {shortcutsOpen && <ShortcutGuide close={closeShortcuts} module={module} />}
      <Toasts />
    </div>
  );
}
