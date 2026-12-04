import { useMemo, useState } from 'react';
import { FlaskConical, PencilLine, ScrollText, Terminal, GitCommitHorizontal, type LucideIcon } from 'lucide-react';
import { KIND_LABEL, LOG_KINDS, WORKLOG, type LogKind } from '../data/worklog';

const KIND_ICON: Record<LogKind, LucideIcon> = {
  thought: PencilLine,
  change: GitCommitHorizontal,
  command: Terminal,
  log: FlaskConical,
  milestone: ScrollText,
};

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function WorkLog() {
  const [filter, setFilter] = useState<LogKind | 'all'>('all');

  const entries = useMemo(
    () => (filter === 'all' ? WORKLOG : WORKLOG.filter((e) => e.kind === filter)),
    [filter],
  );
  const counts = useMemo(() => {
    const c = new Map<LogKind, number>();
    for (const e of WORKLOG) c.set(e.kind, (c.get(e.kind) ?? 0) + 1);
    return c;
  }, []);

  return (
    <div className="page">
      <div className="page__inner">
        <div className="eyebrow">Private session journal</div>
        <h1>Work Log</h1>
        <p className="lead">
          What the agent is thinking, changing and running — recorded as it works. Refresh this page for the latest
          entries. This journal lives in <code>src/data/worklog.ts</code>; nothing here leaves your preview.
        </p>

        <div className="worklog__filters" role="group" aria-label="Filter log by kind">
          <button className={`chip ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')}>
            All ({WORKLOG.length})
          </button>
          {LOG_KINDS.map((k) => (
            <button key={k} className={`chip ${filter === k ? 'is-active' : ''}`} onClick={() => setFilter(k)}>
              {KIND_LABEL[k]} ({counts.get(k) ?? 0})
            </button>
          ))}
        </div>

        <ol className="worklog" data-testid="worklog">
          {entries.map((e) => {
            const Icon = KIND_ICON[e.kind];
            return (
              <li key={e.id} className={`worklog__item worklog__item--${e.kind}`}>
                <div className="worklog__rail" aria-hidden>
                  <span className="worklog__dot">
                    <Icon size={13} />
                  </span>
                </div>
                <article className="worklog__card">
                  <header className="worklog__head">
                    <span className={`worklog__kind worklog__kind--${e.kind}`}>{KIND_LABEL[e.kind]}</span>
                    <time dateTime={e.at}>{fmtTime(e.at)}</time>
                  </header>
                  <h2>{e.title}</h2>
                  {e.body.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                  {e.code?.map((block, i) => (
                    <pre key={i} className="worklog__code">
                      {block.lang && <span className="worklog__code-lang">{block.lang}</span>}
                      <code>{block.text}</code>
                    </pre>
                  ))}
                </article>
              </li>
            );
          })}
          {entries.length === 0 && (
            <li className="worklog__empty">
              No entries of this kind yet — I only write them when they happen.
            </li>
          )}
        </ol>
      </div>
    </div>
  );
}
