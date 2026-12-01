import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Timer } from 'lucide-react';
import { GlyphSvg, type GlyphId } from './art';
import { Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

const STUDIED: GlyphId[] = ['apple', 'book', 'cup', 'key'];
const NOVEL: GlyphId[] = ['sun', 'fish'];
const DIGITS = ['4', '9', '2', '7', '1', '6', '3'];

function shuffled<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Amnesia demonstration.
 * Encoding trial (study → distraction → recognition or free recall) with an
 * explicit "simulate 20 minutes later" control, a working-memory digit span that
 * stays intact, and a temporally-graded recent-vs-remote sorting task.
 * The demo never claims to erase the user's own memory — it shows the modelled
 * trace decaying and explains what a person with amnesia would experience.
 */
export function MemorySim({ sim, modeId, setMode }: SimProps) {
  const affected = modeId === 'affected';
  const [sub, setSub] = useState<'encode' | 'working' | 'timeline'>('encode');

  // encode sub-task
  const [phase, setPhase] = useState<'study' | 'distract' | 'test'>('study');
  const [testType, setTestType] = useState<'recognition' | 'recall'>('recognition');
  const [order] = useState(() => shuffled([1, 2, 3, 4, 5, 6]));
  const [nextNum, setNextNum] = useState(1);
  const [toggles, setToggles] = useState<Record<string, boolean>>({});
  const [typed, setTyped] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [delayed, setDelayed] = useState(false);

  // working sub-task
  const [spanPhase, setSpanPhase] = useState<'idle' | 'show' | 'input' | 'done'>('idle');
  const [spanInput, setSpanInput] = useState('');
  const [spanCorrect, setSpanCorrect] = useState<boolean | null>(null);
  const timer = useRef<number | null>(null);

  // timeline sub-task
  const [placement, setPlacement] = useState<Record<string, 'recalled' | 'forgotten' | null>>({ recent: null, remote: null });

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const testPool = useMemo(() => [...STUDIED, ...NOVEL], []);
  const typedItems = typed
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);

  const switchMode = (id: string) => {
    setMode(id);
    resetEncode();
    setSpanPhase('idle');
    setSpanCorrect(null);
    setPlacement({ recent: null, remote: null });
  };

  const resetEncode = () => {
    setPhase('study');
    setNextNum(1);
    setToggles({});
    setTyped('');
    setSubmitted(false);
    setDelayed(false);
  };

  const startSpan = () => {
    setSpanPhase('show');
    setSpanInput('');
    setSpanCorrect(null);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSpanPhase('input'), 3500);
  };

  const timelineDone = placement.recent !== null && placement.remote !== null;
  const timelineOk =
    placement.recent === (affected ? 'forgotten' : 'recalled') && placement.remote === 'recalled';

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={switchMode} ariaLabel="Memory profile" />
      <ModeDescription modes={sim.modes} value={modeId} />

      <div className="sim-taskbar" role="tablist" aria-label="Memory tasks">
        <button type="button" role="tab" aria-selected={sub === 'encode'} className={sub === 'encode' ? 'is-active' : ''} onClick={() => setSub('encode')}>
          Forming new memories
        </button>
        <button type="button" role="tab" aria-selected={sub === 'working'} className={sub === 'working' ? 'is-active' : ''} onClick={() => setSub('working')}>
          Short-term (working) memory
        </button>
        <button type="button" role="tab" aria-selected={sub === 'timeline'} className={sub === 'timeline' ? 'is-active' : ''} onClick={() => setSub('timeline')}>
          Recent vs. remote memory
        </button>
      </div>

      {sub === 'encode' && (
        <>
          <div className="sim-shelf">
            <div className="sim-shelf__box">
              <strong>Working store (seconds)</strong>
              Intact — you can hold and manipulate right now.
            </div>
            <div className={`sim-shelf__box ${affected && !delayed ? '' : affected ? 'is-broken' : ''}`}>
              <strong>Consolidation → long-term store</strong>
              {affected ? (delayed ? 'Broken — new traces fade within minutes.' : 'Under strain — traces are unstable.') : 'Working normally.'}
            </div>
          </div>

          {phase === 'study' && (
            <>
              <SimNote>Study these four items — you will be distracted briefly, then tested.</SimNote>
              <div className="sim-studygrid">
                {STUDIED.map(id => (
                  <div className="sim-studycard" key={id}>
                    <GlyphSvg id={id} size={52} />
                    {id}
                  </div>
                ))}
              </div>
              <div className="brain-actions">
                <button type="button" className="btn btn--small" onClick={() => setPhase('distract')} data-testid="sim-studied">
                  I’ve studied them
                </button>
              </div>
            </>
          )}

          {phase === 'distract' && (
            <>
              <SimNote>Quick distraction task — click the numbers in order (this occupies working memory while consolidation should happen).</SimNote>
              <div className="sim-studygrid">
                {order.map(n => (
                  <button
                    key={n}
                    type="button"
                    className="btn btn--small"
                    disabled={n !== nextNum}
                    onClick={() => setNextNum(n + 1)}
                    data-testid={`sim-distraction-${n}`}
                    style={{ minWidth: 44 }}
                  >
                    {n}
                  </button>
                ))}
              </div>
              {nextNum > 6 && (
                <Feedback tone="info">Distraction done — consolidation time has passed. Now test what survived.</Feedback>
              )}
              {nextNum > 6 && (
                <div className="sim-taskbar">
                  <button type="button" className="btn btn--small" onClick={() => setPhase('test')} data-testid="sim-start-test">
                    Start the memory test
                  </button>
                </div>
              )}
            </>
          )}

          {phase === 'test' && (
            <>
              <div className="sim-taskbar">
                <button type="button" className={testType === 'recognition' ? 'is-active' : ''} onClick={() => { setTestType('recognition'); setSubmitted(false); setToggles({}); setTyped(''); }}>
                  Recognition test (pick from options)
                </button>
                <button type="button" className={testType === 'recall' ? 'is-active' : ''} onClick={() => { setTestType('recall'); setSubmitted(false); setToggles({}); setTyped(''); }}>
                  Free recall test (type them)
                </button>
              </div>

              {testType === 'recognition' ? (
                <div className="sim-studygrid">
                  {testPool.map(id => (
                    <button
                      key={id}
                      type="button"
                      className={`sim-studycard ${toggles[id] ? 'is-recognized' : ''} ${delayed && affected ? 'is-faded' : ''}`}
                      onClick={() => setToggles(t => ({ ...t, [id]: !t[id] }))}
                      aria-pressed={Boolean(toggles[id])}
                      data-testid={`sim-recall-${id}`}
                    >
                      <GlyphSvg id={id} size={48} />
                      {id}
                    </button>
                  ))}
                </div>
              ) : (
                <label className="brain-range">
                  Type every item you remember:
                  <input
                    aria-label="Free recall answer"
                    className="expr__input"
                    style={{ width: '100%' }}
                    value={typed}
                    onChange={e => setTyped(e.target.value)}
                    placeholder="e.g. apple book cup key"
                    data-testid="sim-free-recall"
                  />
                </label>
              )}

              <div className="brain-actions">
                <button type="button" className="btn btn--small" onClick={() => setSubmitted(true)} data-testid="sim-submit-recall">
                  Submit answer
                </button>
                {!delayed && (
                  <button type="button" className="btn btn--small btn--ghost" onClick={() => setDelayed(true)} data-testid="sim-delay">
                    <Timer size={12} /> Simulate 20 minutes later
                  </button>
                )}
                <button type="button" className="btn btn--small btn--ghost" onClick={resetEncode}>
                  <RotateCcw size={12} /> New trial
                </button>
              </div>

              {submitted && testType === 'recognition' && (
                (() => {
                  const chosen = Object.keys(toggles).filter(k => toggles[k]);
                  const hits = chosen.filter(id => STUDIED.includes(id as GlyphId)).length;
                  const misses = chosen.filter(id => NOVEL.includes(id as GlyphId)).length;
                  const perfect = hits === 4 && misses === 0;
                  if (delayed && affected)
                    return (
                      <Feedback tone="warn">
                        In the modelled amnestic profile the traces have faded — with no stored trace to match against, recognition of new
                        material falls to chance no matter how carefully you look. Your own intact memory may still hold the list: that
                        difference is exactly what the demonstration is showing.
                      </Feedback>
                    );
                  return (
                    <Feedback tone={perfect ? 'ok' : 'warn'}>
                      {perfect
                        ? 'All four studied items recognised and no false alarms — normal recognition memory for new material.'
                        : `Hits ${hits}/4 · false alarms ${misses}. Recognition of new material is what amnesia disrupts first.`}
                    </Feedback>
                  );
                })()
              )}
              {submitted && testType === 'recall' && (
                (() => {
                  const found = STUDIED.filter(id => typedItems.includes(id));
                  if (delayed && affected)
                    return (
                      <Feedback tone="warn">
                        Free recall is the hardest test even for healthy memory; in the amnestic profile nothing durable was stored, so the
                        list comes back empty after a delay. Recognition is usually somewhat easier than recall — but both are impaired for
                        brand-new material.
                      </Feedback>
                    );
                  return (
                    <Feedback tone={found.length === 4 ? 'ok' : 'warn'}>
                      Recalled {found.length}/4{found.length < 4 ? ` — missing: ${STUDIED.filter(id => !found.includes(id)).join(', ')}` : ''}. Free
                      recall requires rebuilding the whole context from scratch, while recognition only requires a match.
                    </Feedback>
                  );
                })()
              )}
              {delayed && affected && !submitted && (
                <SimNote>20 minutes later in the modelled profile: the trace is gone. Submit to see what the test shows now.</SimNote>
              )}
            </>
          )}
        </>
      )}

      {sub === 'working' && (
        <>
          <SimNote>
            Working (short-term) memory holds information for seconds without new storage — it is typically preserved in amnesia.
          </SimNote>
          <div className="sim-studycard" style={{ width: 'auto', padding: 12 }}>
            {spanPhase === 'show' && (
              <div className="sim-digits" data-testid="sim-digits">
                {DIGITS.map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>
            )}
            {spanPhase === 'input' && (
              <label className="brain-range" style={{ width: '100%' }}>
                Type the sequence back:
                <input
                  aria-label="Digit span answer"
                  className="expr__input"
                  style={{ width: '100%' }}
                  value={spanInput}
                  onChange={e => setSpanInput(e.target.value)}
                  data-testid="sim-span-input"
                />
              </label>
            )}
            {spanPhase === 'idle' && <span className="sim-note">Press show, then repeat the digits.</span>}
            {spanPhase === 'done' && spanCorrect !== null && (
              <span className="sim-note">{spanCorrect ? 'Exact sequence reproduced.' : 'Sequence mismatch — try again.'}</span>
            )}
          </div>
          <div className="brain-actions">
            {spanPhase !== 'show' && (
              <button type="button" className="btn btn--small" onClick={startSpan} data-testid="sim-show-digits">
                {spanPhase === 'idle' ? 'Show digits' : 'Show digits again'}
              </button>
            )}
            {spanPhase === 'input' && (
              <button
                type="button"
                className="btn btn--small"
                onClick={() => {
                  setSpanCorrect(spanInput.replace(/\s/g, '') === DIGITS.join(''));
                  setSpanPhase('done');
                }}
              >
                Check
              </button>
            )}
          </div>
          {spanPhase === 'done' && (
            <Feedback tone={spanCorrect ? 'ok' : 'info'}>
              {spanCorrect
                ? `Working memory works ${affected ? 'exactly as in anyone else — this is preserved in amnesia' : 'normally'}. Holding seven digits needs no hippocampus; converting them into durable memories does.`
                : 'No problem — working memory is effortful for everyone. What matters is that the mechanism itself is available.'}
            </Feedback>
          )}
        </>
      )}

      {sub === 'timeline' && (
        <>
          <SimNote>
            Assign each event as <strong>recalled</strong> or <strong>forgotten</strong> in this profile — then reveal the typical pattern.
          </SimNote>
          <div className="sim-shelf">
            {[
              { id: 'recent', text: 'What happened in a conversation earlier this week' },
              { id: 'remote', text: 'Autobiographical facts from childhood (your first school)' },
            ].map(ev => (
              <div className="sim-shelf__box" key={ev.id}>
                <strong>{ev.id === 'recent' ? 'Recent event (days old)' : 'Remote event (decades old)'}</strong>
                {ev.text}
                <div className="brain-actions" style={{ marginTop: 6 }}>
                  <button
                    type="button"
                    className={`btn btn--small ${placement[ev.id] === 'recalled' ? 'is-active' : 'btn--ghost'}`}
                    onClick={() => setPlacement(p => ({ ...p, [ev.id]: 'recalled' }))}
                  >
                    Recalled
                  </button>
                  <button
                    type="button"
                    className={`btn btn--small ${placement[ev.id] === 'forgotten' ? 'is-active' : 'btn--ghost'}`}
                    onClick={() => setPlacement(p => ({ ...p, [ev.id]: 'forgotten' }))}
                  >
                    Forgotten
                  </button>
                </div>
              </div>
            ))}
          </div>
          {timelineDone && (
            <>
              <div className="sim-timeline">
                <div className="sim-timeline__row">
                  <span>New events (last week)</span>
                  <div className="sim-timeline__bar">
                    <div className={`sim-timeline__fill ${affected ? 'is-low' : ''}`} style={{ width: affected ? '12%' : '92%' }} />
                  </div>
                </div>
                <div className="sim-timeline__row">
                  <span>Remote events (childhood)</span>
                  <div className="sim-timeline__bar">
                    <div className="sim-timeline__fill" style={{ width: affected ? '84%' : '94%' }} />
                  </div>
                </div>
                <div className="sim-timeline__row">
                  <span>Working memory (now)</span>
                  <div className="sim-timeline__bar">
                    <div className="sim-timeline__fill" style={{ width: '95%' }} />
                  </div>
                </div>
              </div>
              <Feedback tone={timelineOk ? 'ok' : 'warn'}>
                {timelineOk
                  ? affected
                    ? 'Correct: recent experiences fail to consolidate while distant memories — stored across the cortex long ago — remain reachable. This temporally graded pattern is a hallmark of hippocampal–diencephalic amnesia.'
                    : 'Correct: both recent and remote memories are accessible with an intact memory system.'
                  : affected
                    ? 'Not quite — in the amnestic profile recent experiences are the ones that fail to stick, while childhood knowledge stays available.'
                    : 'With intact memory both kinds of event remain available — try again.'}
              </Feedback>
            </>
          )}
        </>
      )}

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>Many memory disorders, many profiles</strong>
        Anterograde hippocampal amnesia, diencephalic Korsakoff syndrome, transient amnesia and neurodegenerative patterns differ in cause
        and course. This demonstration shows one simplified anterograde pattern.
      </div>
      <SimNote>
        Illustrative demonstration. Experiences vary between individuals; this simulation simplifies a complex neurological condition and is
        never a diagnostic tool.
      </SimNote>
    </SimStage>
  );
}
