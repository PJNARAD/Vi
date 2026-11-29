import { useStore } from 'zustand';
import { ChevronsLeft, ChevronsRight, Pause, Play, Repeat, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { type Clock, useClockValue } from '../../store/clock';

export interface PlaybackBarProps {
  clock: Clock;
  /** step size for the step buttons (in clock units) */
  stepSize: number;
  unit?: string;
  format?: (t: number) => string;
  speeds?: number[];
  label?: string;
}

export function PlaybackBar({ clock, stepSize, unit = '', format, speeds = [0.25, 0.5, 1, 2, 4], label = 'Time' }: PlaybackBarProps) {
  const playing = useStore(clock, (s) => s.playing);
  const speed = useStore(clock, (s) => s.speed);
  const direction = useStore(clock, (s) => s.direction);
  const min = useStore(clock, (s) => s.min);
  const max = useStore(clock, (s) => s.max);
  const loop = useStore(clock, (s) => s.loop);
  const time = useClockValue(clock, (s) => s.time, 60);
  const s = clock.getState();
  const fmtT = format ?? ((t: number) => t.toFixed(2));
  return (
    <div className="playback" role="group" aria-label="Playback">
      <div className="toolbar__group">
        <button className="tool-btn" onClick={() => s.step(-stepSize)} aria-label="Step backward" title="Step backward (,)">
          <StepBack size={14} aria-hidden />
        </button>
        <button className={`tool-btn tool-btn--primary ${playing ? 'is-active' : ''}`} onClick={() => s.toggle()} aria-label={playing ? 'Pause' : 'Play'} title="Play / pause (Space)" data-testid="play-toggle">
          {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
        </button>
        <button className="tool-btn" onClick={() => s.step(stepSize)} aria-label="Step forward" title="Step forward (.)">
          <StepForward size={14} aria-hidden />
        </button>
        <button
          className={`tool-btn ${direction === -1 ? 'is-active' : ''}`}
          onClick={() => s.setDirection(direction === 1 ? -1 : 1)}
          aria-pressed={direction === -1}
          aria-label={direction === 1 ? 'Reverse playback direction' : 'Play forwards'}
          title="Reverse time"
        >
          {direction === 1 ? <ChevronsRight size={14} aria-hidden /> : <ChevronsLeft size={14} aria-hidden />}
        </button>
        <button className={`tool-btn ${loop ? 'is-active' : ''}`} onClick={() => clock.setState({ loop: !loop })} aria-pressed={loop} aria-label="Loop playback" title="Loop">
          <Repeat size={13} aria-hidden />
        </button>
        <button className="tool-btn" onClick={() => s.reset()} aria-label="Reset time" title="Reset time">
          <RotateCcw size={13} aria-hidden />
        </button>
      </div>
      <label className="playback__scrub">
        <span className="sr-only">{label}</span>
        <input
          type="range"
          min={min}
          max={max}
          step={(max - min) / 1000}
          value={time}
          onChange={(e) => s.setTime(Number(e.target.value))}
          aria-valuetext={`${fmtT(time)} ${unit}`}
          style={{ ['--pct' as string]: `${((time - min) / (max - min || 1)) * 100}%` }}
          data-testid="time-scrubber"
        />
      </label>
      <output className="playback__time" aria-live="off">
        {label} {fmtT(time)}
        {unit && <span className="unit"> {unit}</span>}
      </output>
      <div className="select select--compact">
        <select value={speed} onChange={(e) => s.setSpeed(Number(e.target.value))} aria-label="Playback speed">
          {speeds.map((v) => (
            <option key={v} value={v}>
              ×{v}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
