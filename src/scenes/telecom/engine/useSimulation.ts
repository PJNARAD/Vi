import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createClock,
  useClockDriver,
  useClockValue,
} from "../../../store/clock";
import { callTransition, initialCall } from "./electronics";
import type { CallEvent, FailureId, Scenario } from "./types";

export function replayScenario(
  scenario: Scenario,
  time: number,
  failure: FailureId,
) {
  return scenario.timeline
    .filter((e) => e.at <= time)
    .reduce(
      (state, event) => callTransition(state, event.action, failure),
      initialCall(),
    );
}
export function useSimulation(scenario: Scenario, failure: FailureId) {
  const clock = useMemo(
    () => createClock({ max: scenario.duration, loop: false }),
    [],
  );
  const [call, setCall] = useState(initialCall);
  const failureRef = useRef(failure);
  failureRef.current = failure;
  const last = useRef(0);
  useClockDriver(clock);
  const time = useClockValue(clock, (s) => s.time, 90),
    playing = useClockValue(clock, (s) => s.playing, 90);
  useEffect(() => {
    clock.getState().pause();
    clock.getState().setRange(0, scenario.duration);
    last.current = 0;
    clock.getState().setTime(0);
    setCall(initialCall());
    const unsub = clock.subscribe((state) => {
      const prev = last.current;
      last.current = state.time;
      if (state.time < prev) {
        setCall(replayScenario(scenario, state.time, failureRef.current));
        return;
      }
      const events = scenario.timeline.filter(
        (e) => e.at > prev && e.at <= state.time,
      );
      if (events.length)
        setCall((current) =>
          events.reduce(
            (s, e) => callTransition(s, e.action, failureRef.current),
            current,
          ),
        );
    });
    return () => {
      unsub();
      clock.getState().pause();
    };
  }, [scenario, clock]);
  const dispatch = useCallback(
    (event: CallEvent) =>
      setCall((state) => callTransition(state, event, failureRef.current)),
    [],
  );
  const seek = (t: number) => {
    clock.getState().pause();
    last.current = t;
    clock.getState().setTime(t);
    setCall(replayScenario(scenario, t, failureRef.current));
  };
  const restart = () => {
    seek(0);
    clock.getState().play();
  };
  return { clock, call, dispatch, time, playing, seek, restart };
}
export type Simulation = ReturnType<typeof useSimulation>;
