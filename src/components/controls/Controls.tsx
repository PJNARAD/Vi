import { type ReactNode, useEffect, useId, useState } from 'react';
import { ChevronDown, Info, RotateCcw } from 'lucide-react';

export function InfoTip({ text }: { text: string }) {
  return (
    <span className="infotip" tabIndex={0} role="note" aria-label={text} data-tip={text}>
      <Info size={13} aria-hidden />
    </span>
  );
}

export interface SliderProps {
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  unit?: string;
  tip?: string;
  format?: (v: number) => string;
  disabled?: boolean;
  /** show the numeric input field for direct entry */
  input?: boolean;
  defaultValue?: number;
  testId?: string;
}

/** Labelled range slider with direct numeric entry, keyboard support and reset-to-default. */
export function Slider({ label, value, min, max, step = 0.01, onChange, unit, tip, format, disabled, input = true, defaultValue, testId }: SliderProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const numeric = String(Number(value.toFixed(6)));
  const shown = format ? format(value) : numeric;
  const commit = (raw: string) => {
    setDraft(null);
    const v = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
  };
  const pct = ((value - min) / (max - min || 1)) * 100;
  return (
    <div className={`control slider ${disabled ? 'is-disabled' : ''}`}>
      <div className="control__row">
        <label htmlFor={id} className="control__label">
          {label}
          {tip && <InfoTip text={tip} />}
        </label>
        <div className="slider__value">
          {input ? (
            <input
              className="num-input"
              aria-label={`${typeof label === 'string' ? label : 'value'} (number)`}
              type="number"
              inputMode="decimal"
              min={min}
              max={max}
              step={step}
              value={draft ?? numeric}
              disabled={disabled}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={(e) => { if (draft !== null) commit(e.target.value); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commit((e.target as HTMLInputElement).value);
                if (e.key === 'Escape') { e.stopPropagation(); setDraft(null); }
              }}
            />
          ) : (
            <output htmlFor={id}>{shown}</output>
          )}
          {input && format && shown !== numeric && <output className="slider__formatted" htmlFor={id}>{shown}</output>}
          {unit && <span className="unit">{unit}</span>}
          {defaultValue !== undefined && Math.abs(value - defaultValue) > 1e-12 && (
            <button className="icon-btn icon-btn--xs" onClick={() => onChange(defaultValue)} aria-label="Reset to default" title="Reset to default">
              <RotateCcw size={11} aria-hidden />
            </button>
          )}
        </div>
      </div>
      <input
        id={id}
        data-testid={testId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ ['--pct' as string]: `${pct}%` }}
        onChange={(e) => { setDraft(null); onChange(Number(e.target.value)); }}
      />
    </div>
  );
}

export function Toggle({ label, checked, onChange, tip, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; tip?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <div className={`control toggle ${disabled ? 'is-disabled' : ''}`}>
      <label htmlFor={id} className="control__label">
        {label}
        {tip && <InfoTip text={tip} />}
      </label>
      <button id={id} role="switch" aria-checked={checked} className={`switch ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)} disabled={disabled}>
        <span className="switch__thumb" />
        <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  );
}

export interface Option<T extends string> {
  value: T;
  label: string;
  title?: string;
}

export function Segmented<T extends string>({ label, value, options, onChange, tip }: { label?: ReactNode; value: T; options: Option<T>[]; onChange: (v: T) => void; tip?: string }) {
  return (
    <div className="control">
      {label && (
        <div className="control__label">
          {label}
          {tip && <InfoTip text={tip} />}
        </div>
      )}
      <div className="segmented" role="radiogroup" aria-label={typeof label === 'string' ? label : undefined}>
        {options.map((o) => (
          <button key={o.value} role="radio" aria-checked={value === o.value} className={value === o.value ? 'is-active' : ''} onClick={() => onChange(o.value)} title={o.title}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Select<T extends string>({ label, value, options, onChange, tip }: { label: ReactNode; value: T; options: Option<T>[]; onChange: (v: T) => void; tip?: string }) {
  const id = useId();
  return (
    <div className="control">
      <label htmlFor={id} className="control__label">
        {label}
        {tip && <InfoTip text={tip} />}
      </label>
      <div className="select">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown size={14} aria-hidden />
      </div>
    </div>
  );
}

export function NumberField({ label, value, onChange, step = 0.1, min, max, width, ariaLabel }: { label?: ReactNode; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; width?: number; ariaLabel?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const id = useId();
  const commit = (raw: string) => {
    setDraft(null);
    const v = Number(raw);
    if (raw.trim() === '' || !Number.isFinite(v)) return;
    let x = v;
    if (min !== undefined) x = Math.max(min, x);
    if (max !== undefined) x = Math.min(max, x);
    onChange(x);
  };
  return (
    <span className="numfield">
      {label && <label htmlFor={id}>{label}</label>}
      <input
        id={id}
        className="num-input"
        type="number"
        inputMode="decimal"
        aria-label={ariaLabel}
        step={step}
        min={min}
        max={max}
        style={width ? { width } : undefined}
        value={draft ?? String(Number(value.toFixed(6)))}
        onChange={(e) => {
          setDraft(e.target.value);
          const v = Number(e.target.value);
          if (e.target.value.trim() !== '' && Number.isFinite(v) && (min === undefined || v >= min) && (max === undefined || v <= max)) onChange(v);
        }}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit((e.target as HTMLInputElement).value);
          if (e.key === 'Escape') { e.stopPropagation(); setDraft(null); }
        }}
      />
    </span>
  );
}

export function Section({ title, children, defaultOpen = true, actions }: { title: string; children: ReactNode; defaultOpen?: boolean; actions?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={`section ${open ? 'is-open' : ''}`}>
      <div className="section__head">
        <button className="section__toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <ChevronDown size={14} aria-hidden className="section__chev" />
          <span>{title}</span>
        </button>
        {actions}
      </div>
      <div id={id} className="section__body" hidden={!open}>
        {children}
      </div>
    </section>
  );
}

export interface ExpressionInputProps {
  label: ReactNode;
  value: string;
  onCommit: (v: string) => void;
  error?: string | null;
  variables: string[];
  examples?: string[];
  placeholder?: string;
  testId?: string;
}

/** Text input for expressions; commits on Enter/blur and shows validation errors inline. */
export function ExpressionInput({ label, value, onCommit, error, variables, examples, placeholder, testId }: ExpressionInputProps) {
  const [draft, setDraft] = useState(value);
  const id = useId();
  const errId = useId();
  useEffect(() => setDraft(value), [value]);
  return (
    <div className="control expr">
      <label htmlFor={id} className="control__label">
        {label}
      </label>
      <input
        id={id}
        data-testid={testId}
        className={`expr__input ${error ? 'is-invalid' : ''}`}
        value={draft}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={error ? errId : undefined}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft !== value && onCommit(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onCommit(draft);
          if (e.key === 'Escape') { e.stopPropagation(); setDraft(value); }
        }}
      />
      {error ? (
        <div id={errId} className="expr__error" role="alert">
          {error}
        </div>
      ) : (
        <div className="expr__hint">
          Variables: {variables.map((v) => <code key={v}>{v}</code>)} · press Enter to apply
        </div>
      )}
      {examples && examples.length > 0 && (
        <div className="expr__examples" aria-label="Example expressions">
          {examples.map((ex) => (
            <button
              key={ex}
              className="chip"
              onClick={() => {
                setDraft(ex);
                onCommit(ex);
              }}
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ButtonRow({ children }: { children: ReactNode }) {
  return <div className="btn-row">{children}</div>;
}
