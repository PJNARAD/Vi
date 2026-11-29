import type { ReactNode } from 'react';
import { Copy } from 'lucide-react';
import { copyText } from '../../utils/clipboard';

export interface ReadoutRow {
  label: ReactNode;
  value: ReactNode;
  /** plain-text value for copying */
  copy?: string;
  tone?: 'default' | 'ok' | 'warn' | 'error' | 'accent';
  hint?: string;
}

export function Readout({ rows, title, copyAll }: { rows: ReadoutRow[]; title?: string; copyAll?: string }) {
  return (
    <div className="readout">
      {(title || copyAll) && (
        <div className="readout__head">
          {title && <h4>{title}</h4>}
          {copyAll && (
            <button className="icon-btn icon-btn--xs" onClick={() => copyText(copyAll, 'Values copied')} aria-label={`Copy ${title ?? 'values'}`} title="Copy values">
              <Copy size={12} aria-hidden />
            </button>
          )}
        </div>
      )}
      <dl>
        {rows.map((r, i) => (
          <div key={i} className={`readout__row tone-${r.tone ?? 'default'}`} title={r.hint}>
            <dt>{r.label}</dt>
            <dd>
              <span className="mono">{r.value}</span>
              {r.copy && (
                <button className="icon-btn icon-btn--xs readout__copy" onClick={() => copyText(r.copy!, 'Value copied')} aria-label="Copy value">
                  <Copy size={11} aria-hidden />
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Callout({ tone = 'info', title, children }: { tone?: 'info' | 'warn' | 'error' | 'ok'; title?: string; children: ReactNode }) {
  return (
    <div className={`callout callout--${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </div>
  );
}

export function Chips({ items }: { items: ReactNode[] }) {
  return (
    <ul className="assumptions">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}
