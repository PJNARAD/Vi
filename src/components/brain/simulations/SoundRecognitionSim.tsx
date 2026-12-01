import { useMemo, useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import { SOUND_LIBRARY, playSound, soundsForDomain, type SoundId, type SoundSpec } from './audio';
import { ChoiceList, Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

type Domain = SoundSpec['domain'];
const DOMAINS: { id: Domain; label: string; note: string }[] = [
  { id: 'environmental', label: 'Environmental sounds', note: 'Often linked to right or bilateral temporal involvement.' },
  { id: 'speech', label: 'Speech (pure word deafness profile)', note: 'A dissociated profile: spoken language fails while reading and writing stay fluent.' },
  { id: 'music', label: 'Music', note: 'Melodic contour and familiarity can be affected independently of speech.' },
];

/** Deterministic decorative waveform bars for a sound id. */
function waveBars(id: string, count = 46): number[] {
  const seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return Array.from({ length: count }, (_, i) => {
    const x = Math.sin(seed * 0.7 + i * 1.7) * Math.sin(i * 0.35 + seed);
    const env = Math.sin((i / count) * Math.PI);
    return 0.18 + Math.abs(x) * 0.8 * env;
  });
}

/**
 * Auditory agnosia demonstration.
 * Two-stage design: hearing checks (loudness / pitch) stay answerable in both
 * modes because peripheral hearing is preserved; the recognition stage is what
 * changes. Domain tabs make explicit that speech, music and environmental sounds
 * are not affected equally in every case.
 */
export function SoundRecognitionSim({ sim, modeId, setMode }: SimProps) {
  const affected = modeId === 'affected';
  const [domain, setDomain] = useState<Domain>('environmental');
  const [current, setCurrent] = useState<SoundId>('ring');
  const [heard, setHeard] = useState(false);
  const [loudPicked, setLoudPicked] = useState<string | null>(null);
  const [pitchPicked, setPitchPicked] = useState<string | null>(null);
  const [sourcePicked, setSourcePicked] = useState<string | null>(null);

  const pool = useMemo(() => soundsForDomain(domain), [domain]);
  const spec = SOUND_LIBRARY.find(s => s.id === current) ?? SOUND_LIBRARY[0];
  const quizOptions = useMemo(() => {
    const others = SOUND_LIBRARY.filter(s => s.domain === domain && s.id !== current).slice(0, 3);
    const opts = [...others, spec].map(s => ({ id: s.id, label: s.label }));
    return opts.sort((a, b) => (a.id === current ? -1 : b.id === current ? 1 : a.label < b.label ? -1 : 1));
  }, [domain, current, spec]);

  const reset = (nextDomain?: Domain) => {
    const d = nextDomain ?? domain;
    setDomain(d);
    setCurrent(soundsForDomain(d)[0].id);
    setHeard(false);
    setLoudPicked(null);
    setPitchPicked(null);
    setSourcePicked(null);
  };

  const play = (id: SoundId) => {
    setCurrent(id);
    setHeard(true);
    setLoudPicked(null);
    setPitchPicked(null);
    setSourcePicked(null);
    playSound(id);
  };

  const hearingDone = loudPicked !== null && pitchPicked !== null;
  const bars = waveBars(current);

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={setMode} ariaLabel="Auditory processing mode" />
      <ModeDescription modes={sim.modes} value={modeId} />

      <div className="sim-taskbar" role="tablist" aria-label="Sound domain">
        {DOMAINS.map(d => (
          <button
            key={d.id}
            type="button"
            role="tab"
            aria-selected={domain === d.id}
            className={domain === d.id ? 'is-active' : ''}
            onClick={() => reset(d.id)}
          >
            {d.label}
          </button>
        ))}
      </div>
      <SimNote>{DOMAINS.find(d => d.id === domain)!.note}</SimNote>

      <div className="sim-soundrow">
        {pool.map(s => (
          <button key={s.id} type="button" className={current === s.id && heard ? 'is-active' : ''} onClick={() => play(s.id)} data-testid={`sim-sound-${s.id}`}>
            <Play size={11} style={{ verticalAlign: -1 }} /> {s.label}
          </button>
        ))}
      </div>

      <div className="sim-wavebox" aria-hidden>
        <svg viewBox="0 0 240 56" preserveAspectRatio="none">
          {bars.map((v, i) => (
            <rect
              key={i}
              x={i * (240 / bars.length) + 1}
              y={28 - (v * 24)}
              width={240 / bars.length - 2}
              height={v * 48}
              rx={1.5}
              fill={heard ? 'rgba(0,213,232,.75)' : 'rgba(255,255,255,.16)'}
            />
          ))}
        </svg>
      </div>
      {!heard && <SimNote>Press a sound to play it (synthesised in your browser — no audio files).</SimNote>}

      {heard && (
        <>
          <section aria-label="Stage 1 — hearing">
            <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
              Stage 1 · Hearing — what is audible?
            </h4>
            <div className="sim-fact">
              <span>How loud was it?</span>
              <ChoiceList
                options={[
                  { id: 'soft', label: 'Soft' },
                  { id: 'loud', label: 'Loud' },
                ]}
                selectedId={loudPicked}
                correctId={spec.loudness}
                reveal={loudPicked !== null}
                disabled={loudPicked !== null}
                onSelect={setLoudPicked}
                columns={2}
              />
            </div>
            <div className="sim-fact">
              <span>Was its pitch mostly…</span>
              <ChoiceList
                options={[
                  { id: 'low', label: 'Low' },
                  { id: 'high', label: 'High' },
                ]}
                selectedId={pitchPicked}
                correctId={spec.pitch}
                reveal={pitchPicked !== null}
                disabled={pitchPicked !== null}
                onSelect={setPitchPicked}
                columns={2}
              />
            </div>
            {hearingDone && (
              <Feedback tone="ok">
                Loudness and pitch judgements work in {affected ? 'this profile too' : 'both profiles'} — the sound clearly reached hearing
                cortex. Pure-tone hearing is preserved in auditory agnosia.
              </Feedback>
            )}
          </section>

          {hearingDone && (
            <section aria-label="Stage 2 — recognition">
              <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
                Stage 2 · Recognition — what made the sound?
              </h4>
              <ChoiceList
                options={quizOptions}
                selectedId={sourcePicked}
                correctId={current}
                reveal={sourcePicked !== null && !affected}
                disabled={sourcePicked !== null}
                onSelect={setSourcePicked}
              />
              {sourcePicked && !affected && (
                <Feedback tone={sourcePicked === current ? 'ok' : 'warn'}>
                  {sourcePicked === current
                    ? 'Hearing and recognition arrived together — the acoustic pattern mapped straight onto a known sound category.'
                    : 'The sound was clear, but its source was mis-mapped — recognition is a separate step from hearing.'}
                </Feedback>
              )}
              {sourcePicked && affected && (
                <Feedback tone="warn">
                  The sound was fully audible — you already judged its loudness and pitch correctly — yet its identity did not attach. In
                  this profile the acoustic pattern never reaches a known sound category.{' '}
                  {domain === 'speech'
                    ? 'Written language remains untouched: reading the same words works fluently (the classic pure-word-deafness dissociation).'
                    : domain === 'music'
                      ? 'Melodic familiarity is the step that fails; hearing the individual notes is not the problem.'
                      : 'Someone naming the sound for you is what identifies it — recognition arrives from outside, not from within.'}
                </Feedback>
              )}
            </section>
          )}
        </>
      )}

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>
          <Volume2 size={12} style={{ verticalAlign: -2 }} /> Hearing ≠ recognizing
        </strong>
        Auditory agnosia is not one uniform loss: depending on lesion location, speech, music and environmental sounds can be affected
        differently — some people lose only spoken-word understanding while environmental sounds stay recognizable, and vice versa.
      </div>
      <SimNote>
        Illustrative demonstration — synthesised tones stand in for real-world sounds. Experiences vary between individuals; this
        simulation simplifies a complex neurological condition.
      </SimNote>
    </SimStage>
  );
}
