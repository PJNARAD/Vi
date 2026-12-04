import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import "./explorer.css";

export interface ExplorerPanel {
  id: string;
  title: string;
  icon: LucideIcon;
  content: ReactNode;
}
export interface ExplorerAction {
  id: string;
  label: string;
  icon: LucideIcon;
  onClick(): void;
  active?: boolean;
  testId?: string;
}

/** One source of truth for optional UI, shared by every explorer. */
export function useExplorerPanel(initial: string | null = null) {
  const [panel, setPanel] = useState<string | null>(initial);
  return {
    panel,
    setPanel,
    togglePanel: (id: string) =>
      setPanel((current) => (current === id ? null : id)),
  };
}

/** Model-first, non-modal workspace. A panel reserves space instead of covering
 * the model. Visited panels stay mounted (but hidden) to preserve local state. */
export function ExplorerShell({
  title,
  eyebrow = "VI / INTERACTIVE STUDY",
  children,
  panels = [],
  panel,
  onPanelChange,
  actions = [],
  className = "",
  headerActions,
  footer,
  label,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  panels?: ExplorerPanel[];
  panel: string | null;
  onPanelChange(id: string | null): void;
  actions?: ExplorerAction[];
  className?: string;
  headerActions?: ReactNode;
  footer?: ReactNode;
  label?: string;
}) {
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const previous = useRef<string | null>(null);
  const [visited, setVisited] = useState<Set<string>>(
    () => new Set(panel ? [panel] : []),
  );
  const current = panels.find((p) => p.id === panel);
  const change = (id: string | null) => {
    if (id) opener.current = document.activeElement as HTMLElement;
    onPanelChange(id);
  };
  useEffect(() => {
    if (panel) {
      previous.current = panel;
      setVisited((v) => (v.has(panel) ? v : new Set([...v, panel])));
      root.current
        ?.querySelector<HTMLElement>(
          ".explorer-panel:not([hidden]) [data-panel-close]",
        )
        ?.focus({ preventScroll: true });
    } else if (previous.current) {
      const target =
        opener.current?.isConnected && !opener.current.closest("[hidden]")
          ? opener.current
          : root.current?.querySelector<HTMLElement>(
              `[aria-controls="${uid}-${previous.current}"]`,
            );
      target?.focus({ preventScroll: true });
      opener.current = null;
      previous.current = null;
    }
  }, [panel, uid]);
  return (
    <div
      ref={root}
      className={`explorer-shell ${className}`}
      data-panel-open={!!current}
      aria-label={label ?? `${title} workspace`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && current) {
          e.preventDefault();
          e.stopPropagation();
          change(null);
        }
      }}
    >
      <section className="explorer-scene" aria-label="Visualization">
        <header className="explorer-heading">
          <div>
            <span className="explorer-eyebrow">{eyebrow}</span>
            <h1>{title}</h1>
          </div>
          <div className="explorer-heading-actions">{headerActions}</div>
        </header>
        <div className="explorer-visual">{children}</div>
        {footer && <div className="explorer-context">{footer}</div>}
        <nav className="explorer-dock" aria-label={`${title} tools`}>
          {panels.map((p) => (
            <button
              key={p.id}
              type="button"
              className="explorer-tool"
              title={p.title}
              aria-label={p.title}
              aria-expanded={panel === p.id}
              aria-controls={`${uid}-${p.id}`}
              onClick={() => change(panel === p.id ? null : p.id)}
            >
              <p.icon size={18} aria-hidden />
              <span>{p.title}</span>
            </button>
          ))}
          {panels.length > 0 && actions.length > 0 && (
            <span className="explorer-dock-divider" aria-hidden />
          )}
          {actions.map((a) => (
            <button
              key={a.id}
              type="button"
              className="explorer-tool explorer-action"
              title={a.label}
              aria-label={a.label}
              aria-pressed={a.active}
              data-testid={a.testId}
              onClick={a.onClick}
            >
              <a.icon size={18} aria-hidden />
              <span>{a.label}</span>
            </button>
          ))}
        </nav>
      </section>
      {panels.map(
        (p) =>
          (panel === p.id || visited.has(p.id)) && (
            <aside
              key={p.id}
              id={`${uid}-${p.id}`}
              hidden={panel !== p.id}
              className="explorer-panel"
              aria-label={p.title}
            >
              <header className="explorer-panel-heading">
                <div>
                  <p.icon size={16} aria-hidden />
                  <h2>{p.title}</h2>
                </div>
                <button
                  type="button"
                  className="explorer-close"
                  data-panel-close
                  aria-label={`Close ${p.title}`}
                  title="Close panel (Esc)"
                  onClick={() => change(null)}
                >
                  <X size={18} aria-hidden />
                </button>
              </header>
              <div className="explorer-panel-body">{p.content}</div>
            </aside>
          ),
      )}
    </div>
  );
}
