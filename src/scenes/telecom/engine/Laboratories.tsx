import { useMemo, useState } from "react";
import { Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { Slider } from "../../../components/controls/Controls";
import { LinePlot, BarChart } from "../../../components/charts/LinePlot";
import { Tex } from "../../../components/equations/Tex";
import { useRoute } from "../../../app/routes";
import {
  COLS,
  ROWS,
  circuitReadings,
  decodeDtmf,
  dtmfPair,
  dtmfSamples,
  rcResponse,
  spectralAmplitude,
} from "./electronics";
import type { DeviceDefinition, FailureId, Scenario } from "./types";
import type { Simulation } from "./useSimulation";

export interface ToneControls {
  enabled: boolean;
  toggle(): void;
  low: boolean;
  high: boolean;
  setLow(value: boolean): void;
  setHigh(value: boolean): void;
  volume: number;
  setVolume(value: number): void;
  message: string;
}
export interface ElectricalSettings {
  supply: number;
  loopResistance: number;
  setResistance: number;
  setSupply(v: number): void;
  setLoopResistance(v: number): void;
  setSetResistance(v: number): void;
}
const colors = {
  low: "var(--tl-blue)",
  high: "var(--tl-lilac)",
  sum: "var(--tl-mint)",
  gold: "var(--tl-gold)",
};
function DtmfLab({
  keyValue,
  press,
  tone,
}: {
  keyValue: string;
  press(key: string): void;
  tone: ToneControls;
}) {
  const [amplitude, setAmplitude] = useState(0.5);
  const [a, b] = dtmfPair(keyValue);
  const samples = useMemo(
    () => dtmfSamples(keyValue, amplitude, tone.low, tone.high),
    [keyValue, amplitude, tone.low, tone.high],
  );
  const decoded = useMemo(() => decodeDtmf(samples), [samples]);
  const spectrum = useMemo(
    () =>
      Array.from(
        { length: 201 },
        (_, i) =>
          [i * 10, spectralAmplitude(samples, i * 10)] as [number, number],
      ),
    [samples],
  );
  const wave = (frequency: number, on: boolean) =>
    Array.from(
      { length: 97 },
      (_, i) =>
        [
          i / 8,
          on ? amplitude * Math.sin((2 * Math.PI * frequency * i) / 8000) : 0,
        ] as [number, number],
    );
  return (
    <section className="tl-dtmf" aria-label="DTMF laboratory">
      <div className="tl-section-heading">
        <h3>One key. Two frequencies.</h3>
        <span>Q.23 NOMINAL PAIRS</span>
      </div>
      <div className="tl-keypad" aria-label="Telephone keypad">
        {[
          ["1", "2", "3"],
          ["4", "5", "6"],
          ["7", "8", "9"],
          ["*", "0", "#"],
        ]
          .flat()
          .map((key) => (
            <button
              key={key}
              className={key === keyValue ? "is-active" : ""}
              onClick={() => press(key)}
              aria-label={`Dial ${key}`}
            >
              <strong>{key}</strong>
              <small>
                {(
                  {
                    "2": "ABC",
                    "3": "DEF",
                    "4": "GHI",
                    "5": "JKL",
                    "6": "MNO",
                    "7": "PQRS",
                    "8": "TUV",
                    "9": "WXYZ",
                  } as Record<string, string>
                )[key] ?? "·"}
              </small>
            </button>
          ))}
      </div>
      <div className="tl-frequency-pair">
        <div>
          <strong>{a}</strong>
          <span>Hz / row</span>
        </div>
        <b>+</b>
        <div>
          <strong>{b}</strong>
          <span>Hz / column</span>
        </div>
      </div>
      <button
        className="tl-audio"
        onClick={tone.toggle}
        aria-pressed={tone.enabled}
      >
        {tone.enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}{" "}
        {tone.enabled ? "Sound enabled — mute" : "Enable quiet tone previews"}
      </button>
      <p className="tl-small">
        Audio plays only on a direct key press. Start with low device volume. No
        microphone access or real telephone connection.
      </p>
      <label className="tl-check">
        <input
          type="checkbox"
          checked={tone.low}
          onChange={(e) => tone.setLow(e.target.checked)}
        />{" "}
        Low-group tone
      </label>
      <label className="tl-check">
        <input
          type="checkbox"
          checked={tone.high}
          onChange={(e) => tone.setHigh(e.target.checked)}
        />{" "}
        High-group tone
      </label>
      {tone.enabled && (
        <Slider
          label="Preview volume"
          value={tone.volume}
          min={0}
          max={0.08}
          step={0.005}
          onChange={tone.setVolume}
        />
      )}
      <p className="tl-small" role="status">
        {tone.message}
      </p>
      <Slider
        label="Analytical tone amplitude"
        value={amplitude}
        min={0}
        max={1}
        step={0.05}
        onChange={setAmplitude}
        unit="normalised"
      />
      <div className="tl-equation">
        <Tex tex={String.raw`s(t)=A\sin(2\pi\,${a}t)+A\sin(2\pi\,${b}t)`} />
      </div>
      <LinePlot
        title="DTMF individual and summed waveforms"
        xRange={[0, 12]}
        yRange={[-2, 2]}
        height={160}
        xLabel="time / ms"
        yLabel="normalised"
        series={[
          { label: `${a} Hz`, points: wave(a, tone.low), color: colors.low },
          { label: `${b} Hz`, points: wave(b, tone.high), color: colors.high },
          {
            label: "combined",
            points: samples.slice(0, 97).map((v, i) => [i / 8, v]),
            color: colors.sum,
            width: 2,
          },
        ]}
      />
      <LinePlot
        title="DTMF amplitude spectrum"
        xRange={[0, 2000]}
        yRange={[0, 1.1]}
        height={135}
        xLabel="frequency / Hz"
        series={[
          {
            label: "100 ms rectangular window · 10 Hz grid",
            points: spectrum,
            color: colors.gold,
          },
        ]}
      />
      <BarChart
        title="Receiving detector bands"
        values={decoded.amplitudes}
        labels={[...ROWS, ...COLS].map(String)}
        color={colors.sum}
        height={125}
      />
      <div className="tl-result" data-testid="dtmf-decoded">
        <strong>Receiver identifies: {decoded.key ?? "no valid pair"}</strong>
        <p>
          Independent correlations at four low and four high frequencies choose
          a dominant pair. Both groups must pass an illustrative
          amplitude/dominance check. Removing a tone should reject the digit.
        </p>
      </div>
      <p className="tl-small">
        An ideal finite-window spectrum has leakage; peak positions use a 10 Hz
        grid. The toy detector does not implement Q.24 guard timing, talk-off
        rejection, all twist/tolerance tests, or all impairments. The 1633 Hz
        column belongs to A–D, not this 12-key telephone.
      </p>
    </section>
  );
}
function ElectronicsLab({
  electrical,
  sim,
  failure,
}: {
  electrical: ElectricalSettings;
  sim: Simulation;
  failure: FailureId;
}) {
  const [topic, setTopic] = useState("dc");
  const [frequency, setFrequency] = useState(800),
    [amplitude, setAmplitude] = useState(0.7),
    [loss, setLoss] = useState(6),
    [resistance, setResistance] = useState(1000),
    [capacitance, setCapacitance] = useState(100),
    [harmonics, setHarmonics] = useState(3);
  const readings = circuitReadings(
    sim.call,
    failure,
    electrical.loopResistance,
    electrical.supply,
    electrical.setResistance,
  );
  const r = rcResponse(frequency, resistance, capacitance * 1e-9),
    attenuation = 10 ** (-loss / 20);
  const points = (which: "in" | "line" | "out") =>
    Array.from({ length: 193 }, (_, i) => {
      const t = i / 16000;
      let y = 0;
      for (let n = 1; n <= harmonics; n++) {
        const f = frequency * (n === 1 ? 1 : n === 2 ? 2 : 3),
          resp = rcResponse(f, resistance, capacitance * 1e-9);
        y +=
          (amplitude / n) *
          Math.sin(2 * Math.PI * f * t + (which === "out" ? resp.phase : 0)) *
          (which === "in" ? 1 : attenuation) *
          (which === "out" ? resp.gain : 1);
      }
      return [t * 1000, y] as [number, number];
    });
  return (
    <section className="tl-physics">
      <h3>Electronics &amp; mathematics</h3>
      <div className="tl-topic-tabs" aria-label="Electronics topic">
        {[
          ["dc", "Loop & laws"],
          ["ac", "AC, impedance & filtering"],
          ["transducers", "Conversion"],
        ].map(([id, title]) => (
          <button
            key={id}
            aria-pressed={topic === id}
            onClick={() => setTopic(id)}
          >
            {title}
          </button>
        ))}
      </div>
      {topic === "dc" ? (
        <>
          <p>
            Adjust an elementary resistive surrogate of the off-hook loop. It
            shares its readings with the circuit and simulation. It is not U1’s
            nonlinear I–V characteristic.
          </p>
          <Slider
            label="Exchange supply magnitude"
            value={electrical.supply}
            min={36}
            max={60}
            step={1}
            unit="V"
            onChange={electrical.setSupply}
          />
          <Slider
            label="Local-loop resistance"
            value={electrical.loopResistance}
            min={200}
            max={2400}
            step={50}
            unit="Ω"
            onChange={electrical.setLoopResistance}
          />
          <Slider
            label="Set surrogate resistance"
            value={electrical.setResistance}
            min={200}
            max={800}
            step={25}
            unit="Ω"
            onChange={electrical.setSetResistance}
          />
          <div className="tl-equation">
            <Tex
              block
              tex={String.raw`I=\frac{V_s-1.4}{400+R_{loop}+R_{set}}\quad\text{(closed loop)}`}
            />
          </div>
          <dl className="tl-measurements">
            <div>
              <dt>Loop current</dt>
              <dd>{(readings.current * 1000).toFixed(2)} mA</dd>
            </div>
            <div>
              <dt>Set voltage (IR)</dt>
              <dd>{readings.setVoltage.toFixed(2)} V</dd>
            </div>
            <div>
              <dt>Set dissipation (I²R)</dt>
              <dd>
                {(
                  readings.current ** 2 *
                  electrical.setResistance *
                  1000
                ).toFixed(1)}{" "}
                mW
              </dd>
            </div>
          </dl>
          <h4>Kirchhoff’s voltage law</h4>
          <p>Sum the drops around the closed path:</p>
          <div className="tl-result">
            {electrical.supply.toFixed(1)} V = {readings.feedDrop.toFixed(2)} V
            feed + {readings.lineDrop.toFixed(2)} V cable +{" "}
            {readings.setVoltage.toFixed(2)} V set +{" "}
            {readings.current ? 1.4 : 0} V bridge
            {!readings.current &&
              ` + ${electrical.supply} V across the open branch`}
          </div>
          <h4>Kirchhoff’s current law</h4>
          <p>
            An independent teaching node: 3 V across R and 2R in parallel. This
            is not the telephone’s solved bias network.
          </p>
          <div className="tl-equation">
            <Tex tex={String.raw`I_{in}=I_1+I_2=\frac3R+\frac3{2R}`} />
          </div>
          <p>
            At R = {electrical.setResistance} Ω:{" "}
            {(4500 / electrical.setResistance).toFixed(2)} mA in ={" "}
            {(3000 / electrical.setResistance).toFixed(2)} +{" "}
            {(1500 / electrical.setResistance).toFixed(2)} mA out.
          </p>
        </>
      ) : topic === "ac" ? (
        <>
          <p>
            AC speech variations are superimposed on a DC operating point. The
            following normalised signal is independent of the actual call state,
            so the mathematics can be studied on-hook.
          </p>
          <Slider
            label="Fundamental frequency"
            value={frequency}
            min={100}
            max={1100}
            step={10}
            unit="Hz"
            onChange={setFrequency}
          />
          <Slider
            label="Signal amplitude"
            value={amplitude}
            min={0}
            max={1}
            step={0.05}
            onChange={setAmplitude}
          />
          <Slider
            label="Superposed sine terms"
            value={harmonics}
            min={1}
            max={3}
            step={1}
            onChange={(v) => setHarmonics(Math.round(v))}
          />
          <Slider
            label="Cable attenuation"
            value={loss}
            min={0}
            max={30}
            step={1}
            unit="dB"
            onChange={setLoss}
          />
          <Slider
            label="Filter resistance"
            value={resistance}
            min={100}
            max={10000}
            step={100}
            unit="Ω"
            onChange={setResistance}
          />
          <Slider
            label="Filter capacitance"
            value={capacitance}
            min={10}
            max={1000}
            step={10}
            unit="nF"
            onChange={setCapacitance}
          />
          <LinePlot
            title="Analog signal, attenuation and RC filtering"
            xRange={[0, 12]}
            yRange={[-2, 2]}
            height={180}
            xLabel="time / ms"
            series={[
              { label: "input", points: points("in"), color: colors.low },
              {
                label: "after cable",
                points: points("line"),
                color: colors.high,
              },
              {
                label: "RC low-pass",
                points: points("out"),
                color: colors.sum,
              },
            ]}
          />
          <div className="tl-equation">
            <Tex
              block
              tex={String.raw`H(j\omega)=\frac1{1+j\omega RC},\quad f_c=\frac1{2\pi RC}`}
            />
            <Tex
              block
              tex={String.raw`Z_C=\frac1{j\omega C},\quad A_{out}=A_{in}10^{-L/20}`}
            />
          </div>
          <dl className="tl-measurements">
            <div>
              <dt>Cutoff</dt>
              <dd>{r.cutoff.toFixed(1)} Hz</dd>
            </div>
            <div>
              <dt>Fundamental gain</dt>
              <dd>{r.gain.toFixed(3)}</dd>
            </div>
            <div>
              <dt>Phase</dt>
              <dd>{((r.phase * 180) / Math.PI).toFixed(1)}°</dd>
            </div>
            <div>
              <dt>Capacitor reactance |Xc|</dt>
              <dd>{r.capacitiveReactance.toFixed(1)} Ω</dd>
            </div>
          </dl>
          <LinePlot
            title="RC frequency response"
            xRange={[0, 4000]}
            yRange={[0, 1]}
            height={130}
            xLabel="frequency / Hz"
            series={[
              {
                label: "|H|",
                color: colors.gold,
                points: Array.from({ length: 101 }, (_, i) => [
                  i * 40,
                  rcResponse(i * 40, resistance, capacitance * 1e-9).gain,
                ]),
              },
            ]}
          />
          <p className="tl-small">
            This single-pole low-pass is a teaching circuit, not the phone’s
            full speech-band filter. The voice waveform is a finite Fourier sum;
            each term is attenuated and phase-shifted independently by linear
            superposition. Sampling is 16 kHz here.
          </p>
          <button onClick={() => useRoute.getState().go("series")}>
            Open Vi’s Fourier explorer ↗
          </button>
        </>
      ) : (
        <>
          <p>
            The microphone is an acoustic-to-electrical transducer; the earpiece
            is the reverse. Their transfer functions are not identical or
            perfectly flat.
          </p>
          <div className="tl-equation">
            <Tex
              block
              tex={String.raw`v_{mic}(t)\approx S p(t),\quad F=B\ell i,\quad v=L\frac{di}{dt}+Ri+e_{back}`}
            />
          </div>
          <Slider
            label="Normalised acoustic pressure"
            value={amplitude}
            min={0}
            max={1}
            step={0.05}
            onChange={setAmplitude}
          />
          <LinePlot
            title="Idealised conversion chain"
            xRange={[0, 12]}
            yRange={[-2, 2]}
            height={165}
            series={[
              {
                label: "pressure / normalised",
                color: colors.low,
                points: Array.from({ length: 193 }, (_, i) => [
                  i / 16,
                  amplitude * Math.sin((2 * Math.PI * 500 * i) / 16000),
                ]),
              },
              {
                label: "electrical / arbitrary gain",
                color: colors.sum,
                points: Array.from({ length: 193 }, (_, i) => [
                  i / 16,
                  amplitude * 0.65 * Math.sin((2 * Math.PI * 500 * i) / 16000),
                ]),
              },
            ]}
          />
          <p>
            These traces illustrate proportional conversion, not calibrated
            pascals-to-volts or an electromechanical resonance solution.
            Microphone bias and receiver impedance must be chosen for actual
            hardware.
          </p>
          <button onClick={() => useRoute.getState().go("waveform")}>
            Explore sine waves in 3D ↗
          </button>
        </>
      )}
    </section>
  );
}
export function Laboratories({
  definition,
  scenario,
  sim,
  failure,
  setFailure,
  select,
  press,
  tone,
  electrical,
}: {
  definition: DeviceDefinition;
  scenario: Scenario;
  sim: Simulation;
  failure: FailureId;
  setFailure(v: FailureId): void;
  select(id: string): void;
  press(key: string): void;
  tone: ToneControls;
  electrical: ElectricalSettings;
}) {
  const [tab, setTab] = useState<
    "process" | "dtmf" | "physics" | "failures" | "sources"
  >("process");
  const actualTab =
    scenario.id === "dtmf" && tab === "process"
      ? "dtmf"
      : scenario.id === "failure" && tab === "process"
        ? "failures"
        : tab;
  const signals = circuitReadings(
    sim.call,
    failure,
    electrical.loopResistance,
    electrical.supply,
    electrical.setResistance,
  );
  return (
    <div className="tl-laboratories">
      <div className="tl-lab-tabs" aria-label="Lab panels">
        {(["process", "dtmf", "physics", "failures", "sources"] as const).map(
          (t) => (
            <button
              key={t}
              aria-pressed={actualTab === t}
              onClick={() => setTab(t)}
            >
              {
                {
                  process: "Process",
                  dtmf: "DTMF",
                  physics: "Electronics",
                  failures: "Failures",
                  sources: "Sources",
                }[t]
              }
            </button>
          ),
        )}
      </div>
      {actualTab === "process" ? (
        <>
          <span className="tl-eyebrow">HOW IT WORKS / {scenario.id}</span>
          <h2>{scenario.title}</h2>
          <p>{scenario.summary}</p>
          <div className="tl-manual-controls">
            <button
              onClick={() =>
                sim.dispatch({ type: sim.call.offHook ? "hangup" : "lift" })
              }
            >
              {sim.call.offHook ? "Replace handset" : "Lift handset"}
            </button>
            <button onClick={() => sim.dispatch({ type: "incoming" })}>
              Incoming call
            </button>
            <button
              disabled={sim.call.phase !== "dialling"}
              onClick={() => sim.dispatch({ type: "route" })}
            >
              Route 204
            </button>
            <button
              disabled={sim.call.phase !== "routing"}
              onClick={() => sim.dispatch({ type: "ring" })}
            >
              Ring destination
            </button>
            <button
              disabled={sim.call.phase !== "ringing"}
              onClick={() => sim.dispatch({ type: "answer" })}
            >
              Remote answer
            </button>
            <button onClick={() => sim.dispatch({ type: "hangup" })}>
              Hang up
            </button>
          </div>
          <div className="tl-dialled" aria-live="polite">
            {sim.call.digits || "— — —"}
            <small>DEMO DIRECTORY / 204</small>
          </div>
          <p className="tl-call-notice" role="status">
            {sim.call.notice}
          </p>
          <button className="tl-primary" onClick={sim.restart}>
            <Play size={15} /> Run guided sequence
          </button>
          <ol className="tl-process-steps">
            {scenario.steps.map((step, i) => (
              <li key={step.title}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                <div>
                  {step.components.map((id) => (
                    <button key={id} onClick={() => select(id)}>
                      {definition.components.find((c) => c.id === id)?.name}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <p className="tl-small">
            For manual dialling, open DTMF, lift the handset and press 2, 0, 4.
            Return to Process to route, ring and answer, or run the guided
            sequence.
          </p>
        </>
      ) : actualTab === "dtmf" ? (
        <DtmfLab keyValue={sim.call.key} press={press} tone={tone} />
      ) : actualTab === "physics" ? (
        <ElectronicsLab sim={sim} failure={failure} electrical={electrical} />
      ) : actualTab === "failures" ? (
        <>
          <span className="tl-eyebrow">SAFE / VIRTUAL FAULT INJECTION</span>
          <h2>Break a link. Trace the effect.</h2>
          <p>
            All faults are reversible software states. No real circuits or
            measurements are involved.
          </p>
          <button className="tl-primary" onClick={sim.restart}>
            <Play size={15} /> Establish a baseline call
          </button>
          <label className="tl-field">
            Injected fault
            <select
              aria-label="Injected component failure"
              value={failure}
              onChange={(e) => {
                const f = e.target.value as FailureId;
                setFailure(f);
                const id = definition.failures.find(
                  (v) => v.id === f,
                )?.component;
                if (id) select(id);
              }}
            >
              {definition.failures.map((f) => (
                <option value={f.id} key={f.id}>
                  {f.title}
                </option>
              ))}
            </select>
          </label>
          <div className="tl-result">
            <strong>
              {definition.failures.find((f) => f.id === failure)?.title}
            </strong>
            <p>
              {definition.failures.find((f) => f.id === failure)?.explanation}
            </p>
          </div>
          <dl className="tl-measurements" data-testid="failure-readings">
            <div>
              <dt>Loop current</dt>
              <dd>{(signals.current * 1000).toFixed(2)} mA</dd>
            </div>
            <div>
              <dt>Local → far speech</dt>
              <dd>{signals.tx ? "available" : "absent"}</dd>
            </div>
            <div>
              <dt>Far → local speech</dt>
              <dd>{signals.rx ? "available" : "absent"}</dd>
            </div>
            <div>
              <dt>Incoming ring voltage</dt>
              <dd>{signals.ringing ? "present" : "not applied"}</dd>
            </div>
            <div>
              <dt>Local audible alert</dt>
              <dd>{signals.audibleRing ? "active" : "silent"}</dd>
            </div>
          </dl>
          <button onClick={() => sim.dispatch({ type: "incoming" })}>
            Test incoming ringing
          </button>
          <button onClick={() => sim.dispatch({ type: "lift" })}>
            Test pickup
          </button>
          <button onClick={() => setFailure("none")}>
            <RotateCcw size={15} /> Clear fault
          </button>
        </>
      ) : (
        <>
          <span className="tl-eyebrow">PROVENANCE / SCIENTIFIC SCOPE</span>
          <h2>A model with boundaries.</h2>
          {definition.limitations.map((v, i) => (
            <p
              key={i}
              className={
                i === definition.limitations.length - 1 ? "tl-safety" : ""
              }
            >
              {v}
            </p>
          ))}
          <h3>Model &amp; diagram provenance</h3>
          <p>{definition.modelLicense}</p>
          <h3>Engineering references</h3>
          {definition.references.map((r) => (
            <a
              key={r.id}
              className="tl-source"
              href={r.url}
              target="_blank"
              rel="noreferrer"
            >
              <strong>{r.title} ↗</strong>
              <span>{r.scope}</span>
            </a>
          ))}
        </>
      )}
    </div>
  );
}
