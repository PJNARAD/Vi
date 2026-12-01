import type { ReactNode } from 'react';
import type { DisorderSimulation, SimulationGuide, SimulationMode, SimulationStep } from '../../../data/brain/simulations';
import './simulations.css';

/** Props every registered simulation component receives. */
export interface SimProps {
  sim: DisorderSimulation;
  modeId: string;
  setMode(id: string): void;
}

/** Outer frame for every simulation: title strip + stage + honesty badge. */
export function SimStage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sim-stage" aria-label={title}>
      <header className="sim-stage__head">
        <strong>{title}</strong>
        <span className="pill pill--sim">Illustrative demonstration</span>
      </header>
      <div className="sim-stage__body">{children}</div>
    </section>
  );
}

/** Segmented control comparing intact vs affected processing (or subtypes). */
export function ModeSegmented({
  modes,
  value,
  onChange,
  ariaLabel = 'Processing mode',
}: {
  modes: SimulationMode[];
  value: string;
  onChange(id: string): void;
  ariaLabel?: string;
}) {
  return (
    <div className="sim-modes" role="radiogroup" aria-label={ariaLabel}>
      {modes.map(m => (
        <button
          key={m.id}
          type="button"
          role="radio"
          aria-checked={value === m.id}
          className={value === m.id ? 'is-active' : ''}
          onClick={() => onChange(m.id)}
          title={m.description}
          data-testid={`sim-mode-${m.id}`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}

export function ModeDescription({ modes, value }: { modes: SimulationMode[]; value: string }) {
  const m = modes.find(x => x.id === value);
  return m ? <p className="sim-mode-desc">{m.description}</p> : null;
}

/** Step-by-step processing diagram with the disrupted stage marked. */
export function ProcessingPipeline({
  steps,
  affected,
  mode,
}: {
  steps: SimulationStep[];
  affected: boolean;
  /** Simulation mode id (e.g. 'apperceptive', 'fluent') used with `affectedModes`. */
  mode?: string;
}) {
  return (
    <ol className="sim-pipeline" aria-label="Processing pipeline">
      {steps.map((step, i) => {
        const disrupted = step.affectedModes
          ? affected && mode !== undefined && step.affectedModes.includes(mode)
          : affected && Boolean(step.affected);
        const state = disrupted ? 'affected' : 'intact';
        return (
          <li key={step.label} className={`sim-pipeline__step is-${state}`} data-state={state}>
            <span className="sim-pipeline__index">{i + 1}</span>
            <span>{step.label}</span>
            {i < steps.length - 1 && (
              <span className="sim-pipeline__arrow" aria-hidden>
                →
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The seven-point scientific guide required for every simulation. */
export function GuideGrid({ guide }: { guide: SimulationGuide }) {
  const entries: [string, string][] = [
    ['1 · Ability demonstrated', guide.ability],
    ['2 · Information entering the senses', guide.sensoryInput],
    ['3 · Processing that may be affected', guide.affectedProcessing],
    ['4 · What may remain preserved', guide.preserved],
    ['5 · Everyday experience', guide.everyday],
    ['6 · Relevant brain structures & networks', guide.anatomyRelation],
    ['7 · What this simulation cannot reproduce', guide.cannotReproduce],
  ];
  return (
    <dl className="sim-guide">
      {entries.map(([label, text]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Feedback({ tone = 'info', children }: { tone?: 'info' | 'ok' | 'warn' | 'bad'; children: ReactNode }) {
  return (
    <p className={`sim-feedback sim-feedback--${tone}`} role="status">
      {children}
    </p>
  );
}

/** Generic answer row used by the recognition / naming quizzes. */
export function ChoiceList({
  options,
  onSelect,
  disabled = false,
  selectedId = null,
  correctId = null,
  reveal = false,
  columns = 2,
}: {
  options: { id: string; label: ReactNode }[];
  onSelect(id: string): void;
  disabled?: boolean;
  selectedId?: string | null;
  correctId?: string | null;
  reveal?: boolean;
  columns?: 2 | 3;
}) {
  return (
    <div className={`sim-choices sim-choices--${columns}`} role="list">
      {options.map(opt => {
        const selected = selectedId === opt.id;
        const isCorrect = correctId === opt.id;
        const cls = [
          'sim-choice',
          selected ? 'is-selected' : '',
          reveal && isCorrect ? 'is-correct' : '',
          reveal && selected && !isCorrect ? 'is-wrong' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={opt.id}
            type="button"
            role="listitem"
            className={cls}
            disabled={disabled}
            onClick={() => onSelect(opt.id)}
            data-testid={`sim-choice-${opt.id}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SimNote({ children }: { children: ReactNode }) {
  return <p className="sim-note">{children}</p>;
}

/** Small labelled fact row used across the experience panels. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="sim-fact">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}
