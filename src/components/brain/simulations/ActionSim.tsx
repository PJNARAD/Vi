import { useState } from 'react';
import { RotateCcw, Wrench } from 'lucide-react';
import { Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

interface ToolTask {
  id: string;
  tool: string;
  goal: string;
  /** Correctly ordered steps of the learned action program. */
  steps: string[];
  /** Plausible-looking distractors carrying classic apraxic errors. */
  errors: string[];
}

const TOOLS: ToolTask[] = [
  {
    id: 'toothbrush',
    tool: 'a toothbrush',
    goal: 'pantomime brushing your teeth',
    steps: ['Hold the handle with a precision grip', 'Bring the bristles to your teeth', 'Move it back and forth'],
    errors: ['Use your index finger as if it were the bristles (body-part-as-object)', 'Chop vertically with a stiff open palm', 'Rotate the wrist in the wrong plane'],
  },
  {
    id: 'scissors',
    tool: 'a pair of scissors',
    goal: 'pantomime cutting paper',
    steps: ['Insert thumb and fingers into the loops', 'Open and close the blades', 'Guide the paper through the blades'],
    errors: ['Grip the imaginary scissors with a closed fist', 'Cut in a vertical chopping motion', 'Point the index finger along the blade'],
  },
  {
    id: 'hammer',
    tool: 'a hammer',
    goal: 'pantomime driving a nail',
    steps: ['Grasp the handle near its end', 'Raise the hammer and aim at the nail', 'Strike with a controlled wrist swing'],
    errors: ['Grip the handle at the head', 'Swing from the elbow with a rigid shoulder', 'Use a slapping flat-hand motion'],
  },
];

function shuffledWithSeed<T>(arr: readonly T[], seed: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.abs(Math.sin(seed * 97 + i * 31)) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Limb apraxia demonstration: build the learned action program in order, while
 * in the affected profile classic errors (body-part-as-object, spatial/postural
 * mistakes) are mixed into the options — strength and sensation stay intact.
 */
export function ActionSim({ sim, modeId, setMode }: SimProps) {
  const affected = modeId === 'affected';
  const [taskIndex, setTaskIndex] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);

  const task = TOOLS[taskIndex];
  const options = shuffledWithSeed(
    [...task.steps.map((s, i) => ({ text: s, correct: true, key: `s${i}` })), ...task.errors.map((e, i) => ({ text: e, correct: false, key: `e${i}` }))],
    taskIndex + (affected ? 13 : 7),
  );

  const reset = (nextIndex = taskIndex) => {
    setTaskIndex(nextIndex);
    setPicked([]);
    setChecked(false);
  };

  const sequence = picked.map(i => options[i]);
  const allCorrect = sequence.length === task.steps.length && sequence.every(o => o.correct);
  const usedError = sequence.some(o => !o.correct);

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={setMode} ariaLabel="Praxis mode" />
      <ModeDescription modes={sim.modes} value={modeId} />

      <div className="sim-taskbar">
        {TOOLS.map((t, i) => (
          <button key={t.id} type="button" className={taskIndex === i ? 'is-active' : ''} onClick={() => reset(i)}>
            {t.tool}
          </button>
        ))}
      </div>

      <SimNote>
        Build the pantomime for {task.goal} with {task.tool}: click the steps in the correct order. In the affected profile, classic apraxic
        errors are mixed in — strength and sensation are untouched, only the stored program is disrupted.
      </SimNote>

      <div className="sim-seq" data-testid="sim-seq">
        {options.map((o, i) => (
          <button
            key={o.key}
            type="button"
            className={`sim-seq__item ${picked.includes(i) ? 'is-picked' : ''} ${checked && !o.correct && picked.includes(i) ? 'is-error' : ''}`}
            onClick={() => {
              if (checked || picked.includes(i)) return;
              setPicked(p => [...p, i]);
            }}
          >
            <span className="sim-seq__n">{picked.includes(i) ? picked.indexOf(i) + 1 : '·'}</span>
            {o.text}
          </button>
        ))}
      </div>

      <div className="brain-actions">
        <button
          type="button"
          className="btn btn--small"
          disabled={picked.length === 0 || checked}
          onClick={() => setChecked(true)}
          data-testid="sim-seq-check"
        >
          <Wrench size={13} /> Check the sequence
        </button>
        <button type="button" className="btn btn--small btn--ghost" onClick={() => reset()}>
          <RotateCcw size={12} /> Shuffle again
        </button>
      </div>

      {checked && (
        <Feedback tone={allCorrect ? 'ok' : 'warn'}>
          {allCorrect
            ? affected
              ? 'The stored action program assembled correctly this time. In apraxia, such sequences come out with spatial, postural or ordering errors even though strength and coordination are normal.'
              : 'Correct sequence — stored tool-use knowledge selected and ordered the movement automatically.'
            : usedError
              ? 'That step contains a classic apraxic error — using the body as the object itself, or a spatial/postural mistake — even though the hand is perfectly strong.'
              : 'The order is wrong: skilled actions are stored as specific step sequences, and disrupting that representation scrambles them.'}
        </Feedback>
      )}

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>Not weakness, not clumsiness</strong>
        Limb apraxia is a higher-order representation disorder of the left frontoparietal praxis system (supramarginal/inferior parietal,
        premotor/IFG, SLF and callosal fibres). Real people with apraxia can often use an actual tool placed in the hand while failing to
        pantomime it.
      </div>
      <SimNote>
        Illustrative demonstration — a step-ordering game cannot reproduce the postural and spatial errors clinicians observe. Experiences
        vary between individuals.
      </SimNote>
    </SimStage>
  );
}
