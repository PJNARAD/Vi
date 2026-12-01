import { useState } from 'react';
import { MessageSquare, RotateCcw } from 'lucide-react';
import { ObjectArt, type ObjectArtId } from './art';
import { ChoiceList, Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

type ProfileId = 'normal' | 'nonfluent' | 'fluent' | 'conduction';
type TaskId = 'naming' | 'comprehension' | 'repetition' | 'reading';

interface ProfileDef {
  id: ProfileId;
  name: string;
  blurb: string;
  affected: Partial<Record<TaskId, 'ok' | 'bad' | 'partial'>>;
}

const PROFILES: ProfileDef[] = [
  {
    id: 'normal',
    name: 'Intact language',
    blurb: 'Comprehension, naming, repetition and reading work together.',
    affected: { naming: 'ok', comprehension: 'ok', repetition: 'ok', reading: 'ok' },
  },
  {
    id: 'nonfluent',
    name: 'Non-fluent profile',
    blurb: 'Effortful, sparse speech; everyday comprehension relatively preserved. Dorsal / frontal-insular involvement.',
    affected: { naming: 'bad', comprehension: 'ok', repetition: 'bad', reading: 'ok' },
  },
  {
    id: 'fluent',
    name: 'Fluent profile',
    blurb: 'Effortless speech full of word substitutions; comprehension impaired. Posterior temporal involvement.',
    affected: { naming: 'bad', comprehension: 'bad', repetition: 'bad', reading: 'bad' },
  },
  {
    id: 'conduction',
    name: 'Conduction profile',
    blurb: 'Fluent speech and good comprehension; repetition fails. Arcuate fasciculus / supramarginal bottleneck.',
    affected: { naming: 'partial', comprehension: 'ok', repetition: 'bad', reading: 'ok' },
  },
];

const TASKS: { id: TaskId; label: string }[] = [
  { id: 'naming', label: 'Naming an object' },
  { id: 'comprehension', label: 'Understanding speech' },
  { id: 'repetition', label: 'Repeating a phrase' },
  { id: 'reading', label: 'Understanding written language' },
];

const PHRASE = 'the swift brown fox';

function degradationFor(profile: ProfileId, task: TaskId): { degraded: string; output: string } | null {
  if (profile === 'normal') return null;
  if (task === 'naming') {
    if (profile === 'nonfluent') return { degraded: '', output: '“pa… dlo… pad — lock.”  (effortful, fragmented output; meaning intact)' };
    if (profile === 'fluent') return { degraded: '', output: '“the… the thing on the gate — you know, the lock-thing.”  (circumlocution, fluent rhythm)' };
    return { degraded: '', output: '“pad… cad… padlock.”  (fluent with sound errors, often self-corrected)' };
  }
  if (task === 'repetition') {
    if (profile === 'nonfluent') return { degraded: '', output: '“the… swift… fox.”  (omitted function words, halting effort)' };
    if (profile === 'fluent') return { degraded: '', output: '“the swift brown boxes.”  (fluent, but word substitutions creep in)' };
    return { degraded: '', output: '“the swit brow fox.”  (phoneme-level errors while meaning is understood)' };
  }
  return null;
}

/**
 * Aphasia demonstration with three selected profiles.
 * Each task isolates one language function (naming, comprehension, repetition,
 * reading) so users see that profiles differ — no two people with aphasia
 * necessarily share the same difficulty.
 */
export function LanguageSim({ sim, modeId, setMode }: SimProps) {
  const profile = (modeId as ProfileId) ?? 'normal';
  const [task, setTask] = useState<TaskId>('naming');
  const [picked, setPicked] = useState<string | null>(null);
  const [repeated, setRepeated] = useState(false);
  const [comprehensionChecked, setComprehensionChecked] = useState<string | null>(null);

  const def = PROFILES.find(p => p.id === profile) ?? PROFILES[0];
  const switchMode = (id: string) => {
    setMode(id);
    setPicked(null);
    setRepeated(false);
    setComprehensionChecked(null);
  };
  const switchTask = (id: TaskId) => {
    setTask(id);
    setPicked(null);
    setRepeated(false);
    setComprehensionChecked(null);
  };
  const degraded = degradationFor(profile, task);
  const taskAffected = def.affected[task] === 'bad';

  const hearingLine =
    task === 'comprehension'
      ? profile === 'fluent'
        ? 'Find the watch.'
        : 'Find the scissors.'
      : task === 'reading'
        ? profile === 'fluent'
          ? 'The painter left the canvas to drizzle.'
          : 'The painter left the canvas to dry.'
        : '';

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={switchMode} ariaLabel="Aphasia profile" />
      <ModeDescription modes={sim.modes} value={modeId} />

      <div className="sim-profiles" role="radiogroup" aria-label="Language profiles">
        {PROFILES.filter(p => p.id !== 'normal').map(p => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={profile === p.id}
            className={`sim-profile ${profile === p.id ? 'is-active' : ''}`}
            onClick={() => switchMode(p.id)}
            data-testid={`sim-profile-${p.id}`}
          >
            <strong>{p.name}</strong>
            {p.blurb}
          </button>
        ))}
      </div>

      <div className="sim-taskbar" role="tablist" aria-label="Language tasks">
        {TASKS.map(t => (
          <button key={t.id} type="button" role="tab" aria-selected={task === t.id} className={task === t.id ? 'is-active' : ''} onClick={() => switchTask(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {task === 'naming' && (
        <>
          <div className="sim-objrow">
            <figure className="sim-objcard is-target" style={{ margin: 0 }}>
              <ObjectArt id="padlock" size={140} />
              <figcaption>Speak its name</figcaption>
            </figure>
          </div>
          <ChoiceList
            options={[
              { id: 'padlock', label: 'Padlock' },
              { id: 'whistle', label: 'Whistle' },
              { id: 'watch', label: 'Wristwatch' },
              { id: 'umbrella', label: 'Umbrella' },
            ]}
            selectedId={picked}
            correctId="padlock"
            reveal={picked !== null && !taskAffected}
            disabled={picked !== null}
            onSelect={setPicked}
          />
          {picked && !taskAffected && (
            <Feedback tone={picked === 'padlock' ? 'ok' : 'warn'}>
              {picked === 'padlock'
                ? 'Concept, word selection and articulation lined up — ordinary naming.'
                : 'The object was clearly seen; word selection went astray. Anomia (word-finding difficulty) is the most common language problem after stroke.'}
            </Feedback>
          )}
          {picked && taskAffected && (
            <>
              <div className="sim-output">
                {degraded?.output}
                <em>Illustrative output — the concept itself may be fully intact.</em>
              </div>
              <Feedback tone="warn">
                {profile === 'fluent'
                  ? 'Speech stays fluent and grammatical in rhythm, but the exact word does not arrive — circumlocutions stand in for it.'
                  : profile === 'nonfluent'
                    ? 'The concept is there (you chose the right meaning), but assembling the word takes visible effort and comes out fragmented.'
                    : 'Sound-level errors slip into otherwise fluent speech; people often notice and try to self-correct.'}
              </Feedback>
            </>
          )}
        </>
      )}

      {task === 'comprehension' && (
        <>
          <div className="sim-output" data-testid="sim-heard-line">
            You hear: “<strong>{hearingLine}</strong>”
            {profile === 'fluent' && <em>What reaches word-meaning access is unreliable — substitutions and fragmentations distort it.</em>}
          </div>
          <div className="sim-objrow">
            {(['scissors', 'watch', 'keys', 'umbrella'] as ObjectArtId[]).map(id => (
              <figure
                key={id}
                className={`sim-objcard ${picked === id ? 'is-picked' : ''}`}
                style={{ margin: 0, cursor: picked ? 'default' : 'pointer' }}
                onClick={() => picked === null && setPicked(id)}
                data-testid={`sim-picture-${id}`}
              >
                <ObjectArt id={id} size={104} />
                <figcaption>{id}</figcaption>
              </figure>
            ))}
          </div>
          {picked && (
            <>
              <Feedback tone={profile === 'fluent' ? 'warn' : picked === 'scissors' ? 'ok' : 'bad'}>
                {profile === 'fluent' ? (
                  <>
                    The actual spoken instruction was “Find the scissors”, but the words that reached understanding were unreliable — you
                    went with what arrived. Damage to posterior temporal comprehension systems degrades word-level meaning itself.
                  </>
                ) : picked === 'scissors' ? (
                  'Comprehension intact — the heard sentence mapped directly onto the right picture.'
                ) : (
                  'Missed — with this profile spoken comprehension is relatively preserved, so review the sentence and try again.'
                )}
              </Feedback>
              <button type="button" className="btn btn--small btn--ghost" onClick={() => setPicked(null)}>
                <RotateCcw size={12} /> Try again
              </button>
            </>
          )}
        </>
      )}

      {task === 'repetition' && (
        <>
          <div className="sim-output">
            Phrase to repeat: “<strong>{PHRASE}</strong>”
            <em>Verbatim repetition requires the dorsal arcuate pathway from temporal to frontal cortex.</em>
          </div>
          <div className="brain-actions">
            <button type="button" className="btn btn--small" onClick={() => { setRepeated(true); setPicked(null); }} data-testid="sim-repeat">
              <MessageSquare size={13} /> Repeat the phrase
            </button>
          </div>
          {repeated && (
            <>
              <div className="sim-output">
                Your repetition: {degraded ? degraded.output : `“${PHRASE}.”  (exact)`}
                <em>Illustrative rendering of this profile’s repetition attempt.</em>
              </div>
              <ChoiceList
                options={[
                  { id: 'fox', label: 'A quick, brown-coloured fox' },
                  { id: 'boxes', label: 'Brown cardboard boxes' },
                  { id: 'slow', label: 'A slow, grey wolf' },
                ]}
                selectedId={comprehensionChecked}
                correctId="fox"
                reveal={comprehensionChecked !== null && profile !== 'fluent'}
                disabled={comprehensionChecked !== null}
                onSelect={setComprehensionChecked}
              />
              {comprehensionChecked && (
                <Feedback tone={profile === 'fluent' ? 'warn' : comprehensionChecked === 'fox' ? 'ok' : 'warn'}>
                  {profile === 'fluent'
                    ? 'Meaning is not secure in this profile — both understanding and repetition break down together.'
                    : comprehensionChecked === 'fox'
                      ? profile === 'conduction'
                        ? 'Meaning survives perfectly — only the verbatim sound sequence failed, the classic conduction dissociation.'
                        : 'Comprehension intact: you knew exactly what the phrase meant even while producing it.'
                      : 'Re-check the phrase — comprehension should still be available with this profile.'}
                </Feedback>
              )}
            </>
          )}
        </>
      )}

      {task === 'reading' && (
        <>
          <div className="sim-output" data-testid="sim-read-line">
            Read: “<strong>{hearingLine}</strong>”
            {profile === 'fluent' && <em>Written word access is degraded in this profile (alexia).</em>}
          </div>
          <ChoiceList
            options={[
              { id: 'canvas', label: 'The canvas' },
              { id: 'brush', label: 'The brush' },
              { id: 'frame', label: 'The picture frame' },
            ]}
            selectedId={picked}
            correctId="canvas"
            reveal={picked !== null && !taskAffected}
            disabled={picked !== null}
            onSelect={setPicked}
          />
          {picked && (
            <Feedback tone={taskAffected ? 'warn' : picked === 'canvas' ? 'ok' : 'warn'}>
              {taskAffected
                ? 'The words on the page are as clear as ever — visual vision is fine — but written word meanings no longer map reliably onto concepts.'
                : picked === 'canvas'
                  ? 'Written comprehension intact: print reached meaning directly.'
                  : 'With this profile written comprehension is typically preserved — read the sentence once more.'}
            </Feedback>
          )}
        </>
      )}

      <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '8px 0 4px' }}>
        Profiles are not interchangeable
      </h4>
      <table className="sim-matrix">
        <thead>
          <tr>
            <th>Task</th>
            {PROFILES.filter(p => p.id !== 'normal').map(p => (
              <th key={p.id}>{p.name.replace(' profile', '')}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {TASKS.map(t => (
            <tr key={t.id}>
              <td>{t.label}</td>
              {PROFILES.filter(p => p.id !== 'normal').map(p => {
                const v = p.affected[t.id];
                return (
                  <td key={p.id} className={v === 'ok' ? 'ok' : v === 'partial' ? 'bad' : ''}>
                    {v === 'ok' ? 'preserved' : v === 'partial' ? 'variable' : 'affected'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>Not one difficulty for everyone</strong>
        Aphasia is a family of syndromes. These three profiles are textbook simplifications: real people show graded mixes, improve with
        fatigue or context, and language lateralisation varies between individuals.
      </div>
      <SimNote>
        Illustrative demonstration — written text stands in for spoken effort and emotion. Educational only; never used for self-assessment
        or diagnosis. Experiences vary between individuals.
      </SimNote>
    </SimStage>
  );
}
