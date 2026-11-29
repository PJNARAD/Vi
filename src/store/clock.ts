/**
 * Simulation clock: elapsed-time based, frame-rate independent playback.
 * High-frequency time lives in a vanilla store; the 3D scene reads it inside the render loop via
 * getState() (no React re-render), while UI readouts subscribe with throttling.
 */
import { createStore, type StoreApi } from 'zustand';
import { useEffect, useState } from 'react';

export interface ClockState {
  time: number;
  playing: boolean;
  speed: number;
  /** +1 forward, −1 reverse */
  direction: 1 | -1;
  min: number;
  max: number;
  loop: boolean;
  /** monotonically increasing counter, bumped on discontinuous jumps (scrub/reset) */
  jumps: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  setTime: (t: number) => void;
  step: (dt: number) => void;
  setSpeed: (s: number) => void;
  setDirection: (d: 1 | -1) => void;
  setRange: (min: number, max: number) => void;
  reset: () => void;
}

export type Clock = StoreApi<ClockState>;

export interface ClockOptions {
  min?: number;
  max: number;
  speed?: number;
  loop?: boolean;
  initial?: number;
}

/** Largest simulated step after e.g. tab suspension (seconds of wall time). */
export const MAX_FRAME_DELTA = 0.1;

export function createClock(opts: ClockOptions): Clock {
  const initial = opts.initial ?? opts.min ?? 0;
  return createStore<ClockState>()((set, get) => ({
    time: initial,
    playing: false,
    speed: opts.speed ?? 1,
    direction: 1,
    min: opts.min ?? 0,
    max: opts.max,
    loop: opts.loop ?? true,
    jumps: 0,
    play: () => {
      const s = get();
      // restart from the opposite end when a non-looping clock is parked at its end
      if (!s.loop && s.direction === 1 && s.time >= s.max) set({ time: s.min, jumps: s.jumps + 1 });
      if (!s.loop && s.direction === -1 && s.time <= s.min) set({ time: s.max, jumps: s.jumps + 1 });
      set({ playing: true });
    },
    pause: () => set({ playing: false }),
    toggle: () => (get().playing ? get().pause() : get().play()),
    setTime: (t) => {
      const { min, max } = get();
      set({ time: Math.min(max, Math.max(min, t)), jumps: get().jumps + 1 });
    },
    step: (dt) => {
      const s = get();
      set({ time: advance(s.time, dt, s.min, s.max, s.loop), jumps: s.jumps + 1 });
    },
    setSpeed: (speed) => set({ speed }),
    setDirection: (direction) => set({ direction }),
    setRange: (min, max) => {
      const t = get().time;
      set({ min, max, time: Math.min(max, Math.max(min, t)) });
    },
    reset: () => set({ time: initial, playing: false, speed: opts.speed ?? 1, direction: 1, jumps: get().jumps + 1 }),
  }));
}

/** Advance with wrap-around (loop) or clamping. Pure; exported for tests. */
export function advance(t: number, dt: number, min: number, max: number, loop: boolean): number {
  let next = t + dt;
  const span = max - min;
  if (span <= 0) return min;
  if (loop) {
    if (next > max || next < min) next = min + ((((next - min) % span) + span) % span);
  } else next = Math.min(max, Math.max(min, next));
  return next;
}

/**
 * Drives a clock with requestAnimationFrame while mounted. One driver per explorer, independent of
 * how many canvases render it (comparison mode stays synchronised).
 */
export function useClockDriver(clock: Clock) {
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dtWall = Math.min(MAX_FRAME_DELTA, Math.max(0, (now - last) / 1000));
      last = now;
      const s = clock.getState();
      if (s.playing && dtWall > 0) {
        const next = advance(s.time, dtWall * s.speed * s.direction, s.min, s.max, s.loop);
        const hitEnd = !s.loop && (next >= s.max || next <= s.min);
        clock.setState(hitEnd ? { time: next, playing: false } : { time: next });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [clock]);
}

/** Subscribe to clock fields for UI with throttling (default ~12 Hz). */
export function useClockValue<T>(clock: Clock, selector: (s: ClockState) => T, intervalMs = 80): T {
  const [value, setValue] = useState(() => selector(clock.getState()));
  useEffect(() => {
    let lastEmit = 0;
    let pending: ReturnType<typeof setTimeout> | null = null;
    let latest = selector(clock.getState());
    setValue(latest);
    const unsub = clock.subscribe((s) => {
      const v = selector(s);
      if (Object.is(v, latest)) return;
      latest = v;
      const now = performance.now();
      if (now - lastEmit >= intervalMs) {
        lastEmit = now;
        setValue(v);
      } else if (!pending) {
        pending = setTimeout(() => {
          pending = null;
          lastEmit = performance.now();
          setValue(latest);
        }, intervalMs - (now - lastEmit));
      }
    });
    return () => {
      unsub();
      if (pending) clearTimeout(pending);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock, intervalMs]);
  return value;
}
