import { describe, expect, it, vi } from "vitest";
import {
  callTransition,
  circuitReadings,
  COLS,
  decodeDtmf,
  dtmfPair,
  dtmfSamples,
  initialCall,
  KEYS,
  rcResponse,
  ROWS,
  spectralAmplitude,
} from "../scenes/telecom/engine/electronics";
import { landline } from "../scenes/telecom/devices/landline/definition";
import { replayScenario } from "../scenes/telecom/engine/useSimulation";
import { DEVICES } from "../scenes/telecom/engine/registry";
import { telecomParams } from "../scenes/telecom/params";
import { TelecomAudio } from "../scenes/telecom/engine/audio";
import { componentPosition } from "../scenes/telecom/devices/landline/TelephoneScene";
import type { CallEvent, FailureId } from "../scenes/telecom/engine/types";
const run = (events: CallEvent[], failure: FailureId = "none") =>
  events.reduce((s, e) => callTransition(s, e, failure), initialCall());
const outgoing: CallEvent[] = [
  { type: "lift" },
  ...["2", "0", "4"].map((digit) => ({ type: "digit" as const, digit })),
  { type: "route" },
  { type: "ring" },
  { type: "answer" },
];
const connected = () => run(outgoing);
describe("landline content integrity", () => {
  it("loads one available device and mobile roadmaps only", () => {
    expect(DEVICES.filter((d) => d.load).map((d) => d.id)).toEqual([
      "landline",
    ]);
    expect(
      DEVICES.slice(1).every(
        (d) => d.status === "planned" && d.roadmap.length > 0,
      ),
    ).toBe(true);
  });
  it("has independent meshes and twelve physical keys", () => {
    expect(landline.components.length).toBeGreaterThan(60);
    expect(new Set(landline.components.map((c) => c.id)).size).toBe(
      landline.components.length,
    );
    expect(landline.components.filter((c) => c.digit)).toHaveLength(12);
  });
  it.each(landline.components.map((c) => [c.id, c] as const))(
    "%s has complete learning content and a valid host / parent",
    (_, c) => {
      for (const value of Object.values(c.lesson))
        expect(typeof value === "string" ? value.length > 8 : !!value).toBe(
          true,
        );
      expect(Object.keys(c.lesson.levels)).toEqual([
        "beginner",
        "intermediate",
        "advanced",
      ]);
      expect(
        c.lesson.references.every((id) =>
          landline.references.some((r) => r.id === id),
        ),
      ).toBe(true);
      if (c.parent)
        expect(landline.components.some((p) => p.id === c.parent)).toBe(true);
      if (!c.physical)
        expect(
          landline.components.some((p) => p.id === c.host && p.physical),
        ).toBe(true);
      expect(c.size.every((n) => n > 0 && Number.isFinite(n))).toBe(true);
      expect(componentPosition(c, 0)).toEqual(c.position);
      expect(componentPosition(c, 1)).not.toEqual(c.position);
    },
  );
  it("validates every connection, pathway, scenario and failure target", () => {
    const ids = new Set(landline.components.map((c) => c.id));
    for (const e of landline.connections) {
      expect(ids.has(e.from)).toBe(true);
      expect(ids.has(e.to)).toBe(true);
    }
    expect(new Set(landline.connections.map((c) => c.id)).size).toBe(
      landline.connections.length,
    );
    for (const p of landline.paths)
      expect(p.components.every((id) => ids.has(id))).toBe(true);
    expect(landline.scenarios).toHaveLength(6);
    for (const s of landline.scenarios) {
      expect(s.timeline.every((e) => e.at <= s.duration)).toBe(true);
      expect(
        s.steps.every((step) => step.components.every((id) => ids.has(id))),
      ).toBe(true);
    }
    for (const f of landline.failures)
      expect(!f.component || ids.has(f.component)).toBe(true);
  });
  it("round-trips telecom URL state, clamps numbers and rejects unknown devices", () => {
    telecomParams.hydrate(
      new URLSearchParams("device=5g&separation=20&perspective=wrong"),
    );
    expect(telecomParams.get().device).toBe("catalog");
    expect(telecomParams.get().separation).toBe(1);
    expect(telecomParams.get().perspective).toBe("device");
    telecomParams.reset();
  });
});
describe("call supervision and timeline replay", () => {
  it("completes the outgoing demo only for directory 204", () => {
    expect(connected().phase).toBe("connected");
    expect(
      run([{ type: "lift" }, { type: "digit", digit: "1" }, { type: "route" }])
        .phase,
    ).toBe("dialling");
    expect(run([{ type: "digit", digit: "2" }]).digits).toBe("");
  });
  it("picks up incoming ringing and releases on hangup", () => {
    const s = run([{ type: "incoming" }]);
    expect(circuitReadings(s, "none").audibleRing).toBe(true);
    const picked = callTransition(s, { type: "lift" }, "none");
    expect(picked.phase).toBe("connected");
    expect(circuitReadings(picked, "none").ringing).toBe(false);
    expect(callTransition(picked, { type: "hangup" }, "none")).toEqual(
      initialCall(),
    );
  });
  it.each(["cable", "open", "hook"] as const)(
    "%s prevents supervision",
    (f) => {
      expect(run(outgoing, f).phase).not.toBe("connected");
      expect(circuitReadings(connected(), f).current).toBe(0);
    },
  );
  it("distinguishes microphone, receiver, keypad and ringer failure", () => {
    expect(circuitReadings(connected(), "microphone")).toMatchObject({
      tx: false,
      rx: true,
    });
    expect(circuitReadings(connected(), "receiver")).toMatchObject({
      tx: true,
      rx: false,
    });
    expect(run(outgoing, "keypad").phase).not.toBe("connected");
    expect(
      circuitReadings(run([{ type: "incoming" }]), "ringer"),
    ).toMatchObject({ ringing: true, audibleRing: false });
    expect(
      circuitReadings(
        run([{ type: "incoming" }, { type: "lift" }], "hook"),
        "hook",
      ),
    ).toMatchObject({ ringing: true, audibleRing: true, current: 0 });
  });
  it("mute affects transmit, not receive or loop power", () => {
    expect(
      circuitReadings(
        callTransition(connected(), { type: "mute" }, "none"),
        "none",
      ),
    ).toMatchObject({ tx: false, rx: true });
  });
  it.each(landline.scenarios.map((s) => [s.id, s] as const))(
    "replays and scrubs %s deterministically",
    (_, s) => {
      expect(replayScenario(s, 0, "none")).toEqual(initialCall());
      const end = replayScenario(s, s.duration, "none");
      expect(replayScenario(s, s.duration, "none")).toEqual(end);
      if (["making", "voice", "exchange", "failure"].includes(s.id))
        expect(end.phase).toBe("connected");
    },
  );
});
describe("DTMF analysis", () => {
  it.each(KEYS.flat())("generates and decodes %s", (key) => {
    const pair = dtmfPair(key);
    expect(ROWS).toContain(pair[0]);
    expect(COLS).toContain(pair[1]);
    expect(decodeDtmf(dtmfSamples(key)).key).toBe(key);
  });
  it("rejects missing tones and silence", () => {
    expect(decodeDtmf(dtmfSamples("5", 0.5, true, false)).key).toBeNull();
    expect(decodeDtmf(dtmfSamples("5", 0.5, false, true)).key).toBeNull();
    expect(decodeDtmf(dtmfSamples("5", 0)).key).toBeNull();
    expect(decodeDtmf([]).key).toBeNull();
  });
  it("implements superposition and nominal spectral peaks", () => {
    const all = dtmfSamples("5"),
      a = dtmfSamples("5", 0.5, true, false),
      b = dtmfSamples("5", 0.5, false, true);
    all.forEach((v, i) => expect(v).toBeCloseTo(a[i] + b[i], 12));
    expect(spectralAmplitude(all, 770)).toBeCloseTo(0.5, 1);
    expect(spectralAmplitude(all, 1336)).toBeCloseTo(0.5, 1);
    expect(() => dtmfPair("bad")).toThrow();
  });
});
describe("linear electronics surrogate", () => {
  it("obeys KVL, Ohm law and attenuation from loop resistance", () => {
    const r = circuitReadings(connected(), "none");
    expect(r.current).toBeCloseTo(46.6 / 1900);
    expect(r.feedDrop + r.lineDrop + r.setVoltage + 1.4).toBeCloseTo(48);
    expect(circuitReadings(connected(), "none", 2400).current).toBeLessThan(
      r.current,
    );
    expect(circuitReadings(initialCall(), "none").current).toBe(0);
  });
  it("gives correct RC corner gain and phase", () => {
    const fc = 1 / (2 * Math.PI * 1000 * 100e-9),
      r = rcResponse(fc, 1000, 100e-9);
    expect(r.gain).toBeCloseTo(1 / Math.sqrt(2));
    expect(r.phase).toBeCloseTo(-Math.PI / 4);
    expect(rcResponse(0, 1000, 1e-7).gain).toBe(1);
    expect(rcResponse(1e6, 1000, 1e-7).gain).toBeLessThan(0.01);
  });
});
describe("guarded DTMF audio", () => {
  it("gracefully reports an unavailable browser audio API", async () => {
    const player = new TelecomAudio();
    expect(await player.play("5")).toBe(false);
    player.dispose();
  });
  it("uses two oscillators, caps gain and cleans up the context", async () => {
    const frequencies: number[] = [],
      gains: number[] = [];
    const stop = vi.fn(),
      close = vi.fn().mockResolvedValue(undefined);
    class FakeContext {
      state = "running";
      currentTime = 1;
      destination = {};
      createGain() {
        return {
          gain: {
            setValueAtTime: (v: number) => gains.push(v),
            linearRampToValueAtTime: (v: number) => gains.push(v),
          },
          connect: vi.fn(),
          disconnect: vi.fn(),
        };
      }
      createOscillator() {
        const node = {
          frequency: {
            set value(f: number) {
              frequencies.push(f);
            },
          },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop,
          onended: null,
        };
        return node;
      }
      close = close;
    }
    vi.stubGlobal("AudioContext", FakeContext);
    const player = new TelecomAudio();
    expect(await player.play("5", 1)).toBe(true);
    expect(frequencies).toEqual([770, 1336]);
    expect(Math.max(...gains)).toBeLessThanOrEqual(0.04);
    player.dispose();
    expect(stop).toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("audio cancellation", () => {
  it("does not start a preview if disposed during asynchronous AudioContext resume", async () => {
    let resolveResume!: () => void;
    const createGain = vi.fn();
    class SuspendedContext {
      state = "suspended";
      resume = () =>
        new Promise<void>((resolve) => {
          resolveResume = resolve;
        });
      close = vi.fn().mockResolvedValue(undefined);
      createGain = createGain;
    }
    vi.stubGlobal("AudioContext", SuspendedContext);
    const audio = new TelecomAudio();
    const pending = audio.play("5");
    audio.dispose();
    resolveResume();
    expect(await pending).toBe(false);
    expect(createGain).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("PCB inspection inventory", () => {
  it("contains the populated board and IC regions but not enclosure, handset or keypad sheet", async () => {
    const { pcbComponents } =
      await import("../scenes/telecom/devices/landline/PCBModal");
    const parts = pcbComponents(landline);
    expect(parts.length).toBeGreaterThan(25);
    for (const id of [
      "pcb",
      "u1",
      "u2",
      "u3",
      "hybrid",
      "dtmf",
      "d1",
      "d4",
      "c1",
      "c4",
      "r1",
      "r4",
      "f1",
      "rv1",
      "return",
      "power",
    ])
      expect(parts.some((c) => c.id === id)).toBe(true);
    for (const id of ["base", "cover", "handset", "matrix", "key-1"])
      expect(parts.some((c) => c.id === id)).toBe(false);
    expect(
      parts
        .filter((c) => !c.physical)
        .every((c) => parts.some((host) => host.id === c.host)),
    ).toBe(true);
  });
});
