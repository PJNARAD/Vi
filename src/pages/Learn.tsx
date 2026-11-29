import { CheckCircle2, Circle, FlaskConical, Play } from 'lucide-react';
import { GUIDED } from '../data/guided';
import { MODULES } from '../app/modules';
import { useRoute } from '../app/routes';
import { requestExperiment, setCompleted, useCompleted } from '../components/hud/LearningPanel';

const LEVEL = { intro: 'Intro', core: 'Core', deeper: 'Deeper' } as const;

export default function Learn() {
  const done = useCompleted();
  const go = useRoute((s) => s.go);
  const total = GUIDED.length;
  const n = GUIDED.filter((g) => done[g.id]).length;
  const groups = [...new Set(GUIDED.map((g) => g.module))];
  return (
    <div className="page">
      <div className="page__inner">
        <div className="eyebrow">Learning</div>
        <h1>Guided experiments</h1>
        <p className="lead">
          Each experiment opens an explorer, sets up the scene for you and asks one question. Predict the answer, watch, then reveal the explanation. Progress is stored only in this browser.
        </p>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={n} aria-label="Experiments completed">
          <div className="progress__bar" style={{ width: `${(100 * n) / total}%` }} />
          <span>
            {n} / {total} completed
          </span>
        </div>
        {groups.map((m) => {
          const mod = MODULES[m];
          const Icon = mod.icon;
          return (
            <section key={m}>
              <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon size={18} aria-hidden /> {mod.title}
              </h2>
              <div className="cards">
                {GUIDED.filter((g) => g.module === m).map((g) => {
                  const isDone = !!done[g.id];
                  return (
                    <article key={g.id} className={`card ${isDone ? 'card--done' : ''}`} data-testid={`guided-${g.id}`}>
                      <h3>
                        <FlaskConical size={15} aria-hidden style={{ color: 'var(--gold)' }} /> {g.title}
                      </h3>
                      <p>{g.question}</p>
                      <div className="card__meta">
                        <span className={`pill pill--${g.level}`}>{LEVEL[g.level]}</span>
                      </div>
                      <div className="btn-row" style={{ marginTop: 'auto' }}>
                        <button
                          className="btn btn--small btn--primary"
                          onClick={() => {
                            requestExperiment(g.id);
                            go(m);
                          }}
                        >
                          <Play size={13} aria-hidden /> Start
                        </button>
                        <button className="btn btn--small btn--ghost" aria-pressed={isDone} onClick={() => setCompleted(g.id, !isDone)}>
                          {isDone ? <CheckCircle2 size={14} aria-hidden /> : <Circle size={14} aria-hidden />} {isDone ? 'Done' : 'Mark done'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
