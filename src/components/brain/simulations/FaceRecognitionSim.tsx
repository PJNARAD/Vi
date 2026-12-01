import { useMemo, useState } from 'react';
import { Ear, ScanEye, Sparkles, UserCheck } from 'lucide-react';
import { FACES, FaceSvg, faceById } from './art';
import { playVoiceCue } from './audio';
import { ChoiceList, Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

const STUDIED = ['ava', 'ben', 'carla'];

interface FeatureOption {
  id: string;
  label: string;
}

function featureOptionsFor(faceId: string): { options: FeatureOption[]; correct: string } {
  const f = faceById(faceId);
  const key = (glasses: boolean, beard: boolean, hair: string) => `${glasses ? 'glasses' : 'no glasses'} · ${beard ? 'facial hair' : 'clean-shaven'} · ${hair}`;
  const correct = key(f.glasses, f.beard, hairLabel(f.hairStyle));
  const all = new Set<string>();
  for (const other of FACES) all.add(key(other.glasses, other.beard, hairLabel(other.hairStyle)));
  all.add(correct);
  const distractors = [...all].filter(x => x !== correct).slice(0, 2);
  const options = [correct, ...distractors].map((label, i) => ({ id: `f${i}`, label }));
  // deterministic shuffle so the correct answer is not always first
  options.sort((a, b) => (a.id === 'f0' ? -1 : b.id === 'f0' ? 1 : a.label < b.label ? -1 : 1));
  return { options, correct: options.find(o => o.label === correct)!.id };
}

function hairLabel(style: string): string {
  return style === 'bald' ? 'very little hair' : style === 'long' ? 'long hair' : style === 'curly' ? 'curly hair' : style === 'afro' ? 'voluminous hair' : style === 'ponytail' ? 'tied-back hair' : 'short hair';
}

/**
 * Prosopagnosia demonstration.
 * Faces are NEVER blurred or distorted: the perceptual (feature) stage stays fully
 * answerable in every mode, while the identity stage is what changes. Voice and
 * context cues remain available as compensating information.
 */
export function FaceRecognitionSim({ sim, modeId, setMode }: SimProps) {
  const affected = modeId === 'affected';
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [featurePicked, setFeaturePicked] = useState<string | null>(null);
  const [cue, setCue] = useState<'none' | 'voice' | 'context'>('none');
  const [voicePlaying, setVoicePlaying] = useState(false);

  const targetId = STUDIED[round % STUDIED.length];
  const target = faceById(targetId);
  const { options: featureOptions, correct: featureCorrect } = useMemo(() => featureOptionsFor(targetId), [targetId]);
  const identityLocked = picked !== null;

  const nextRound = () => {
    setRound(r => r + 1);
    setPicked(null);
    setFeaturePicked(null);
    setCue('none');
  };

  const playVoice = () => {
    setVoicePlaying(true);
    playVoiceCue(target.voicePitch);
    window.setTimeout(() => setVoicePlaying(false), 900);
    setCue('voice');
  };

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={setMode} ariaLabel="Face recognition mode" />
      <ModeDescription modes={sim.modes} value={modeId} />

      <div className="sim-fact">
        <span>Familiar people (study first)</span>
        <div className="sim-facegrid">
          {STUDIED.map(id => {
            const f = faceById(id);
            return (
              <div className="sim-facecard" key={id}>
                <FaceSvg face={f} size={104} />
                <strong>{f.name}</strong>
                <span>{f.context}</span>
                <button
                  type="button"
                  className="btn btn--small btn--ghost"
                  onClick={() => {
                    setVoicePlaying(true);
                    playVoiceCue(f.voicePitch);
                    window.setTimeout(() => setVoicePlaying(false), 900);
                  }}
                  aria-label={`Play ${f.name}'s voice profile`}
                >
                  <Ear size={12} /> Voice
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="sim-quizfaces">
        <div className="sim-quizface">
          <FaceSvg face={target} size={150} title="A clearly drawn, undistorted face" />
          <SimNote>Face shown clearly — no blur, no distortion.</SimNote>
        </div>
      </div>

      <section aria-label="Face perception test">
        <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
          Stage A · Face perception — which details can you see?
        </h4>
        <ChoiceList
          options={featureOptions}
          selectedId={featurePicked}
          correctId={featureCorrect}
          reveal={featurePicked !== null}
          disabled={featurePicked !== null}
          onSelect={setFeaturePicked}
        />
        {featurePicked && (
          <Feedback tone="ok">
            Feature detection is intact in {affected ? 'this profile' : 'both profiles'}: eyes, glasses, facial hair and hairstyle are all
            clearly visible. Seeing the parts of a face is not the same as knowing whose face it is.
          </Feedback>
        )}
      </section>

      <section aria-label="Face recognition test">
        <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
          Stage B · Face recognition — who is it?
        </h4>
        <ChoiceList
          options={FACES.map(f => ({ id: f.id, label: f.name }))}
          selectedId={picked}
          correctId={targetId}
          reveal={picked !== null && !affected}
          disabled={identityLocked && (!affected || cue !== 'none')}
          onSelect={setPicked}
          columns={3}
        />
        {!identityLocked && (
          <SimNote>Pick the identity you feel the face belongs to — familiarity should be instant when recognition works.</SimNote>
        )}
        {identityLocked && !affected && (
          <Feedback tone={picked === targetId ? 'ok' : 'warn'}>
            {picked === targetId
              ? 'The face resolved automatically to a known identity — this is face recognition: perception plus instant access to person-identity memory.'
              : 'The face looked clear but did not resolve to the right identity — familiarity, not eyesight, was the missing step. Try another round.'}
          </Feedback>
        )}
        {identityLocked && affected && cue === 'none' && (
          <>
            <Feedback tone="warn">
              Facial information was available in full — sharp eyes, nose, mouth — yet identity did not attach.{' '}
              {picked === targetId
                ? 'A lucky guess can happen; what is missing is the automatic feeling of familiarity.'
                : 'The name simply does not arrive from the face alone.'}{' '}
              Compensating cues usually still work:
            </Feedback>
            <div className="brain-actions">
              <button type="button" className="btn btn--small" onClick={playVoice} data-testid="sim-voice-cue">
                <Ear size={13} /> Listen to the voice
              </button>
              <button
                type="button"
                className="btn btn--small btn--ghost"
                onClick={() => setCue('context')}
                data-testid="sim-context-cue"
              >
                Use a context clue
              </button>
            </div>
          </>
        )}
        {identityLocked && affected && cue !== 'none' && (
          <Feedback tone="ok">
            {cue === 'voice' ? (
              <>
                The voice profile <strong>{voicePlaying ? 'playing…' : 'matched'}</strong> — identity established through voice, one of the
                most common real-world compensations for face-recognition difficulty.
              </>
            ) : (
              <>
                Context did the work: “{target.context}” — hairstyle, voice, gait and situation replace facial identity all the time.
              </>
            )}{' '}
            The person is <strong>{target.name}</strong>. Note that the face itself never changed — only the route to identity.
          </Feedback>
        )}
      </section>

      <div className="brain-actions">
        <button type="button" className="btn btn--small" onClick={nextRound} data-testid="sim-face-next">
          <Sparkles size={13} /> Next face
        </button>
        <button
          type="button"
          className="btn btn--small btn--ghost"
          onClick={() => {
            setRound(0);
            setPicked(null);
            setFeaturePicked(null);
            setCue('none');
          }}
        >
          <ScanEye size={13} /> Restart
        </button>
      </div>

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>
          <UserCheck size={12} style={{ verticalAlign: -2 }} /> Perception vs. recognition
        </strong>
        Stage A (details) stays answerable in both modes; only Stage B (identity) changes. That split — clear vision, failed recognition — is
        the heart of prosopagnosia, and it is why faces here are never drawn blurry.
      </div>
      <SimNote>
        Illustrative demonstration. Experiences vary between individuals; developmental and acquired prosopagnosia differ substantially.
        This simulation simplifies a complex neurological condition.
      </SimNote>
    </SimStage>
  );
}
