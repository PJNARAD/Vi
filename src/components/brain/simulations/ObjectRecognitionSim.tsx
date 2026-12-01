import { useMemo, useState } from 'react';
import { Eye, Hand, Pencil, RotateCcw, Sparkles } from 'lucide-react';
import { OBJECTS, ObjectArt, type ObjectArtId } from './art';
import { ChoiceList, Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

const ORIENTATIONS = [
  { id: 'h', label: 'horizontal —' },
  { id: 'v', label: 'vertical |' },
  { id: 'du', label: 'diagonal ↗' },
  { id: 'dd', label: 'diagonal ↘' },
];

function optionsForObject(id: ObjectArtId) {
  const right = OBJECTS.find(o => o.id === id)!;
  const distractors = OBJECTS.filter(o => o.id !== id).slice(0, 2);
  return {
    options: [...distractors, right].map(o => ({ id: o.id, label: o.name })),
    correctId: id,
  };
}

/**
 * Visual agnosia demonstration with distinct apperceptive and associative modes.
 * - Apperceptive: local segments stay sharp while global grouping is reduced by a
 *   slider that stands in for shape assembly (never blur — the local edges remain
 *   perfectly readable, which is exactly the point).
 * - Associative: the object is fully visible and copyable, but meaning access is
 *   blocked until another modality (touch/sound) supplies it.
 */
export function ObjectRecognitionSim({ sim, modeId, setMode }: SimProps) {
  const [grouping, setGrouping] = useState(modeId === 'apperceptive' ? 0.18 : 1);
  const [matchPicked, setMatchPicked] = useState<string | null>(null);
  const [probePicked, setProbePicked] = useState<string | null>(null);
  const [meaningPicked, setMeaningPicked] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [touched, setTouched] = useState(false);

  const target: ObjectArtId = 'keys';
  const candidates: { id: ObjectArtId; key: string }[] = useMemo(
    () => [
      { id: 'keys', key: 'same' },
      { id: 'scissors', key: 'other' },
    ],
    [],
  );
  const normalQuiz = useMemo(() => optionsForObject('padlock'), []);
  const assocQuiz = useMemo(() => optionsForObject('whistle'), []);

  const changeMode = (id: string) => {
    setMode(id);
    setGrouping(id === 'apperceptive' ? 0.18 : 1);
    setMatchPicked(null);
    setProbePicked(null);
    setMeaningPicked(null);
    setCopied(false);
    setTouched(false);
  };

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={changeMode} ariaLabel="Visual agnosia mode" />
      <ModeDescription modes={sim.modes} value={modeId} />

      {modeId === 'normal' && (
        <>
          <div className="sim-objrow">
            <figure className="sim-objcard is-target" style={{ margin: 0 }}>
              <ObjectArt id="padlock" size={140} />
              <figcaption>Seen object</figcaption>
            </figure>
          </div>
          <ChoiceList
            options={normalQuiz.options}
            selectedId={meaningPicked}
            correctId={normalQuiz.correctId}
            reveal={meaningPicked !== null}
            disabled={meaningPicked !== null}
            onSelect={setMeaningPicked}
          />
          {meaningPicked && (
            <Feedback tone={meaningPicked === normalQuiz.correctId ? 'ok' : 'warn'}>
              {meaningPicked === normalQuiz.correctId
                ? 'Contours bound into a shape and the shape reached its meaning in one smooth step — ordinary object recognition.'
                : 'Missed — but notice how easy the picture was to see. Recognition is a separate step from sight.'}
            </Feedback>
          )}
        </>
      )}

      {modeId === 'apperceptive' && (
        <>
          <label className="sim-slider">
            Perceptual grouping (shape assembly)
            <input
              aria-label="Perceptual grouping strength"
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={grouping}
              onChange={e => {
                setGrouping(+e.target.value);
                setMatchPicked(null);
              }}
            />
            <output>{Math.round(grouping * 100)}%</output>
          </label>
          <SimNote>
            This slider stands in for the brain’s contour-grouping stage — not eyesight. At every setting the local line segments stay
            perfectly sharp and the brightness probe below stays answerable; only the global form changes.
          </SimNote>

          <div className="sim-objrow">
            <figure className="sim-objcard is-target" style={{ margin: 0 }}>
              <ObjectArt id={target} size={130} grouping={Math.max(grouping, 0.35)} />
              <figcaption>Target</figcaption>
            </figure>
            {candidates.map(c => (
              <figure
                key={c.key}
                className={`sim-objcard ${matchPicked === c.key ? 'is-picked' : ''} ${
                  matchPicked && c.key === 'same' ? 'is-correct' : ''
                }`}
                style={{ margin: 0, cursor: matchPicked ? 'default' : 'pointer' }}
                onClick={() => {
                  if (matchPicked === null) setMatchPicked(c.key);
                }}
                data-testid={`sim-candidate-${c.key}`}
              >
                <ObjectArt id={c.id} size={130} grouping={grouping} />
                <figcaption>Candidate {c.key === 'same' ? 'A' : 'B'} — click to match</figcaption>
              </figure>
            ))}
          </div>
          {matchPicked === null && (
            <SimNote>Click candidate A or B if you think it shows the same object as the target.</SimNote>
          )}
          {matchPicked && (
            <>
              <Feedback tone={grouping > 0.55 ? 'ok' : 'warn'}>
                {grouping > 0.55
                  ? 'With grouping restored the outlines bind and matching is easy — this is what apperceptive shape assembly adds.'
                  : 'Local edges are all visible, yet the two candidates are hard to tell apart: without global binding, matching even identical shapes across views fails. That is the apperceptive pattern — a perceptual-organization problem, not a blurry eye.'}
              </Feedback>
              <button type="button" className="btn btn--small btn--ghost" onClick={() => setMatchPicked(null)}>
                <RotateCcw size={12} /> Try again
              </button>
            </>
          )}

          <section aria-label="Local feature probe">
            <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
              Local probe — basic vision stays intact
            </h4>
            <div className="sim-objrow" style={{ justifyContent: 'flex-start' }}>
              <svg viewBox="0 0 90 60" width={90} height={60} aria-label="A single line segment" role="img">
                <rect x="0" y="0" width="90" height="60" fill="#0d1119" stroke="rgba(255,255,255,.1)" />
                <line x1="18" y1="46" x2="72" y2="16" stroke="#cfd8e6" strokeWidth={5} strokeLinecap="round" />
              </svg>
              <ChoiceList
                options={ORIENTATIONS}
                selectedId={probePicked}
                correctId="du"
                reveal={probePicked !== null}
                disabled={probePicked !== null}
                onSelect={setProbePicked}
                columns={2}
              />
            </div>
            {probePicked && (
              <Feedback tone="ok">
                Orientation, contrast and line ends are detected normally — elementary vision is preserved while global shape assembly is
                the stage that may fail.
              </Feedback>
            )}
          </section>
        </>
      )}

      {modeId === 'associative' && (
        <>
          <div className="sim-objrow">
            <figure className="sim-objcard is-target" style={{ margin: 0 }}>
              <ObjectArt id="whistle" size={150} />
              <figcaption>Fully visible object — perception intact</figcaption>
            </figure>
          </div>
          <div className="brain-actions">
            <button type="button" className="btn btn--small" onClick={() => setCopied(true)} disabled={copied} data-testid="sim-copy-shape">
              <Pencil size={13} /> Copy the shape (trace it)
            </button>
            {copied && (
              <span className="sim-note" style={{ alignSelf: 'center' }}>
                Copy completed accurately — perception is demonstrably intact.
              </span>
            )}
          </div>

          {copied && (
            <>
              <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
                Now — what is it?
              </h4>
              <ChoiceList
                options={assocQuiz.options}
                selectedId={meaningPicked}
                correctId={assocQuiz.correctId}
                reveal={meaningPicked !== null && touched}
                disabled={meaningPicked !== null}
                onSelect={setMeaningPicked}
              />
              {meaningPicked && !touched && (
                <Feedback tone="warn">
                  The drawing is complete and correct — “a normal percept stripped of its meaning.” Knowing the name requires another route:
                  put it in the hand or let it make its sound.
                </Feedback>
              )}
              {meaningPicked && touched && (
                <Feedback tone="ok">
                  <strong>Whistle.</strong> Identification was immediate through touch (or sound) — the same stored knowledge that vision
                  could not reach. Seeing an object and knowing what it is are different achievements.
                </Feedback>
              )}
            </>
          )}

          {meaningPicked && !touched && (
            <div className="brain-actions">
              <button type="button" className="btn btn--small" onClick={() => setTouched(true)} data-testid="sim-touch-cue">
                <Hand size={13} /> Place it in the hand instead
              </button>
              <span className="sim-note" style={{ alignSelf: 'center' }}>
                cross-modal identification restores access immediately
              </span>
            </div>
          )}
        </>
      )}

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>
          <Eye size={12} style={{ verticalAlign: -2 }} /> Seeing vs. recognizing
        </strong>
        Apperceptive difficulty breaks the percept itself (shape never assembled); associative difficulty leaves the percept and even copying
        intact while meaning stays out of reach. Both are forms of visual agnosia, and neither implies poor eyesight.
      </div>
      <SimNote>
        <Sparkles size={11} style={{ verticalAlign: -1 }} /> Illustrative demonstration — one possible presentation. Real cases vary in
        severity, lesion pattern and recovery; this simulation simplifies a complex neurological condition.
      </SimNote>
    </SimStage>
  );
}
