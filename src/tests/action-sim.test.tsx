import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ActionSim } from '../components/brain/simulations/ActionSim';
import { simulationForDisorderId } from '../data/brain/simulations';

afterEach(cleanup);

const tasks = [
  {
    tool: 'a toothbrush',
    steps: ['Hold the handle with a precision grip', 'Bring the bristles to your teeth', 'Move it back and forth'],
    errors: ['Use your index finger as if it were the bristles (body-part-as-object)', 'Chop vertically with a stiff open palm', 'Rotate the wrist in the wrong plane'],
  },
  {
    tool: 'a pair of scissors',
    steps: ['Insert thumb and fingers into the loops', 'Open and close the blades', 'Guide the paper through the blades'],
    errors: ['Grip the imaginary scissors with a closed fist', 'Cut in a vertical chopping motion', 'Point the index finger along the blade'],
  },
  {
    tool: 'a hammer',
    steps: ['Grasp the handle near its end', 'Raise the hammer and aim at the nail', 'Strike with a controlled wrist swing'],
    errors: ['Grip the handle at the head', 'Swing from the elbow with a rigid shoulder', 'Use a slapping flat-hand motion'],
  },
];

describe('action-planning simulation', () => {
  it.each(['normal', 'affected'])('renders every option and allows a sequence in %s mode', modeId => {
    const sim = simulationForDisorderId('apraxia')!;
    render(<ActionSim sim={sim} modeId={modeId} setMode={vi.fn()} />);

    for (const task of tasks) {
      fireEvent.click(screen.getByRole('button', { name: task.tool }));
      const sequence = within(screen.getByTestId('sim-seq'));
      expect(sequence.getAllByRole('button')).toHaveLength(6);
      for (const text of [...task.steps, ...task.errors]) {
        expect(sequence.getByRole('button', { name: name => name.includes(text) })).toBeTruthy();
      }
      for (const step of task.steps) fireEvent.click(sequence.getByRole('button', { name: name => name.includes(step) }));
      fireEvent.click(screen.getByTestId('sim-seq-check'));
      expect(screen.getByText(/stored action program assembled correctly|Correct sequence/)).toBeTruthy();
    }
  });
});
