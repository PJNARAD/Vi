import { type ReactNode, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, FlaskConical } from 'lucide-react';

export interface Experiment {
  id: string;
  title: string;
  steps: ReactNode[];
  /** applies the experiment set-up to the live scene */
  setup?: () => void;
  observe: ReactNode;
  explain: ReactNode;
}

export interface LearningContent {
  concept: ReactNode;
  definition: ReactNode;
  geometry: ReactNode;
  controls: ReactNode;
  observe: ReactNode;
  experiments: Experiment[];
  explanation: ReactNode;
  limitations: ReactNode;
}

const KEY = 'vi-experiments-done-v1';

/** Experiment requested from the Learning page; consumed by the module's LearningPanel once it mounts. */
let pendingExperiment: string | null = null;
export const requestExperiment = (id: string) => {
  pendingExperiment = id;
};
export const peekPendingExperiment = () => pendingExperiment;

export function readCompleted(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function setCompleted(id: string, done: boolean) {
  const all = readCompleted();
  all[id] = done;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable: progress simply isn't persisted */
  }
  window.dispatchEvent(new Event('vi-experiments'));
}

export function useCompleted() {
  const [done, setDone] = useState(readCompleted);
  useEffect(() => {
    const h = () => setDone(readCompleted());
    window.addEventListener('vi-experiments', h);
    return () => window.removeEventListener('vi-experiments', h);
  }, []);
  return done;
}

export function ExperimentCard({ exp, highlight = false }: { exp: Experiment; highlight?: boolean }) {
  const done = useCompleted();
  const [revealed, setRevealed] = useState(false);
  const isDone = !!done[exp.id];
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (highlight) ref.current?.scrollIntoView({ block: 'center', behavior: 'auto' });
  }, [highlight]);
  return (
    <article ref={ref} id={`exp-${exp.id}`} className={`experiment ${isDone ? 'is-done' : ''} ${highlight ? 'is-highlight' : ''}`}>
      <header>
        <FlaskConical size={15} aria-hidden />
        <h4>{exp.title}</h4>
      </header>
      <ol>
        {exp.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
      <div className="experiment__actions">
        {exp.setup && (
          <button className="btn btn--small" onClick={exp.setup}>
            Set up scene
          </button>
        )}
        <button className="btn btn--small btn--ghost" onClick={() => setRevealed(!revealed)} aria-expanded={revealed}>
          {revealed ? 'Hide explanation' : 'What should I see?'}
        </button>
        <button className="btn btn--small btn--ghost" onClick={() => setCompleted(exp.id, !isDone)} aria-pressed={isDone}>
          {isDone ? <CheckCircle2 size={14} aria-hidden /> : <Circle size={14} aria-hidden />} {isDone ? 'Done' : 'Mark done'}
        </button>
      </div>
      {revealed && (
        <div className="experiment__reveal">
          <p>
            <strong>Observe: </strong>
            {exp.observe}
          </p>
          <p>
            <strong>Why: </strong>
            {exp.explain}
          </p>
        </div>
      )}
    </article>
  );
}

export function LearningPanel({ content }: { content: LearningContent }) {
  const [active, setActive] = useState<string | null>(null);
  const exps = useRef(content.experiments);
  exps.current = content.experiments;
  useEffect(() => {
    const id = pendingExperiment;
    const exp = id ? exps.current.find((e) => e.id === id) : undefined;
    if (!exp) return;
    setActive(exp.id);
    // let the scene mount before applying the set-up; consumed inside the timer so a StrictMode
    // double-invoked effect still runs it exactly once
    const timer = setTimeout(() => {
      pendingExperiment = null;
      exp.setup?.();
    }, 120);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="learn">
      <LearnBlock n={1} title="Concept">{content.concept}</LearnBlock>
      <LearnBlock n={2} title="Mathematical definition">{content.definition}</LearnBlock>
      <LearnBlock n={3} title="Geometric interpretation">{content.geometry}</LearnBlock>
      <LearnBlock n={4} title="Controls">{content.controls}</LearnBlock>
      <LearnBlock n={5} title="What to notice">{content.observe}</LearnBlock>
      <div className="learn__block">
        <h4>
          <span className="learn__n">6</span>Guided experiments
        </h4>
        {content.experiments.map((e) => (
          <ExperimentCard key={e.id} exp={e} highlight={e.id === active} />
        ))}
      </div>
      <LearnBlock n={7} title="Why it happens">{content.explanation}</LearnBlock>
      <LearnBlock n={8} title="Assumptions & limitations">{content.limitations}</LearnBlock>
    </div>
  );
}

function LearnBlock({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="learn__block">
      <h4>
        <span className="learn__n">{n}</span>
        {title}
      </h4>
      <div className="learn__body">{children}</div>
    </div>
  );
}
