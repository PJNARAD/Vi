import type { CallEvent, CallState, FailureId } from "./types";
export const ROWS = [697, 770, 852, 941] as const;
export const COLS = [1209, 1336, 1477, 1633] as const;
export const KEYS = [
  ["1", "2", "3", "A"],
  ["4", "5", "6", "B"],
  ["7", "8", "9", "C"],
  ["*", "0", "#", "D"],
] as const;
export const initialCall = (): CallState => ({
  phase: "on-hook",
  digits: "",
  key: "5",
  offHook: false,
  notice: "Lift the handset to close the subscriber loop.",
  muted: false,
});
export const loopBroken = (failure: FailureId) =>
  ["cable", "hook", "open"].includes(failure);
export function callTransition(
  state: CallState,
  event: CallEvent,
  failure: FailureId,
): CallState {
  if (event.type === "hangup") return initialCall();
  if (event.type === "incoming")
    return {
      ...initialCall(),
      phase: "incoming",
      notice:
        "Exchange applies a ringing signal. Lift to answer; DC answer supervision stops ringing.",
    };
  if (event.type === "mute") return { ...state, muted: !state.muted };
  if (event.type === "lift") {
    if (loopBroken(failure))
      return {
        ...state,
        offHook: true,
        notice:
          "The handset moved, but the loop is open: no off-hook supervision or dial tone.",
      };
    return {
      ...state,
      offHook: true,
      phase: state.phase === "incoming" ? "connected" : "dial-tone",
      digits: "",
      notice:
        state.phase === "incoming"
          ? "Answer detected: ringing stops and the speech path is connected."
          : "Loop current detected. The exchange returns dial tone.",
    };
  }
  if (event.type === "digit") {
    const keyed = { ...state, key: event.digit };
    if (failure === "keypad")
      return {
        ...keyed,
        notice: "Keypad fault: no row/column closure reaches the dialler.",
      };
    if (!state.offHook || loopBroken(failure))
      return {
        ...keyed,
        notice:
          "Tone preview only. Lift a healthy handset loop before dialling a call.",
      };
    if (!["dial-tone", "dialling"].includes(state.phase)) return keyed;
    return {
      ...keyed,
      phase: "dialling",
      digits: (state.digits + event.digit).slice(0, 16),
      notice:
        "The exchange detects one low-group and one high-group frequency for each digit.",
    };
  }
  if (event.type === "clear")
    return {
      ...state,
      digits: "",
      phase: state.offHook ? "dial-tone" : "on-hook",
    };
  if (loopBroken(failure))
    return {
      ...state,
      notice: "An open local loop prevents the next signalling operation.",
    };
  if (event.type === "route" && state.phase === "dialling") {
    if (state.digits !== "204")
      return {
        ...state,
        notice:
          "Demo directory: dial 204. Other numbers have no destination in this miniature exchange.",
      };
    return {
      ...state,
      phase: "routing",
      notice:
        "Digit analysis selects destination 204. A route is reserved, not a physical rewiring of the phone.",
    };
  }
  if (event.type === "ring" && state.phase === "routing")
    return {
      ...state,
      phase: "ringing",
      notice:
        "Destination exchange sends ringing to the far loop and ringback to the caller. These are different signals.",
    };
  if (event.type === "answer" && state.phase === "ringing")
    return {
      ...state,
      phase: "connected",
      notice:
        "Far-end pickup is detected. Ringing stops; a bidirectional speech path is established.",
    };
  return state;
}
export function dtmfPair(key: string): [number, number] {
  for (let r = 0; r < 4; r++) {
    const c = (KEYS[r] as readonly string[]).indexOf(key);
    if (c >= 0) return [ROWS[r], COLS[c]];
  }
  throw new Error("Unknown DTMF key");
}
export function dtmfSamples(
  key: string,
  amplitude = 0.5,
  low = true,
  high = true,
  count = 800,
  fs = 8000,
): number[] {
  const [a, b] = dtmfPair(key);
  return Array.from(
    { length: count },
    (_, i) =>
      amplitude *
      ((low ? Math.sin((2 * Math.PI * a * i) / fs) : 0) +
        (high ? Math.sin((2 * Math.PI * b * i) / fs) : 0)),
  );
}
/** Correlation at an arbitrary frequency: an educational narrow-band detector, not a Q.24 compliance receiver. */
export function spectralAmplitude(
  samples: number[],
  frequency: number,
  fs = 8000,
): number {
  let re = 0,
    im = 0;
  samples.forEach((x, i) => {
    const a = (2 * Math.PI * frequency * i) / fs;
    re += x * Math.cos(a);
    im -= x * Math.sin(a);
  });
  return (2 * Math.hypot(re, im)) / Math.max(1, samples.length);
}
export function decodeDtmf(
  samples: number[],
  fs = 8000,
): { key: string | null; amplitudes: number[] } {
  const amplitudes = [...ROWS, ...COLS].map((f) =>
    spectralAmplitude(samples, f, fs),
  );
  const low = amplitudes.slice(0, 4),
    high = amplitudes.slice(4);
  const r = low.indexOf(Math.max(...low)),
    c = high.indexOf(Math.max(...high));
  const dominant = (arr: number[], i: number) =>
    arr[i] > 0.04 && arr.every((a, j) => j === i || arr[i] > a * 2.5);
  const ratio = low[r] / Math.max(high[c], 1e-9);
  return {
    key:
      dominant(low, r) && dominant(high, c) && ratio > 0.4 && ratio < 2.5
        ? KEYS[r][c]
        : null,
    amplitudes,
  };
}
export function rcResponse(
  frequency: number,
  resistance: number,
  capacitance: number,
) {
  const w = 2 * Math.PI * frequency,
    wc = w * resistance * capacitance;
  return {
    cutoff: 1 / (2 * Math.PI * resistance * capacitance),
    gain: 1 / Math.sqrt(1 + wc * wc),
    phase: -Math.atan(wc),
    capacitiveReactance: 1 / (w * capacitance),
  };
}
export function circuitReadings(
  call: CallState,
  failure: FailureId,
  loopResistance = 1200,
  supply = 48,
  setResistance = 300,
) {
  const intact = !loopBroken(failure),
    seized = call.offHook && intact;
  const current = seized
    ? Math.max(0, supply - 1.4) / (400 + loopResistance + setResistance)
    : 0;
  const connected = call.phase === "connected" && seized;
  return {
    current,
    setVoltage: current * setResistance,
    lineDrop: current * loopResistance,
    feedDrop: current * 400,
    tx: connected && failure !== "microphone" && !call.muted,
    rx: connected && failure !== "receiver",
    ringing:
      call.phase === "incoming" &&
      !seized &&
      !["cable", "open"].includes(failure),
    audibleRing:
      call.phase === "incoming" &&
      !seized &&
      !["cable", "open", "ringer"].includes(failure),
    blocked: call.offHook && !intact,
  };
}
