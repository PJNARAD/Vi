import {
  BookOpen,
  Info,
  SlidersHorizontal,
  ChartNoAxesCombined,
  Maximize2,
  Minimize2,
} from "lucide-react";
import {
  ExplorerShell,
  useExplorerPanel,
} from "../../components/layout/ExplorerShell";
import { ExplorerPlayback } from "../../components/layout/ExplorerPlayback";
import { useImmersiveMode } from "../../hooks/useImmersiveMode";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useStore } from "zustand";
import {
  ArrowRight,
  Brain,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
  Zap,
} from "lucide-react";
import { Slider } from "../../components/controls/Controls";
import {
  LearningPanel,
  peekPendingExperiment,
  type LearningContent,
} from "../../components/hud/LearningPanel";
import { RelatedConcepts } from "../../components/discovery/RelatedConcepts";
import { useRoute } from "../../app/routes";
import {
  NEURON,
  neuronSampleAt,
  simulateNeuron,
  type NeuronRun,
} from "../../math/neuron";
import { useClockDriver, useClockValue } from "../../store/clock";
import { useModuleActions } from "../../store/useModuleActions";
import { neuronClock, neuronParams } from "./params";
import "./neuron.css";

type Part = "dendrites" | "soma" | "axon" | "synapse";
const PARTS: {
  id: Part;
  number: string;
  name: string;
  short: string;
  description: string;
}[] = [
  {
    id: "dendrites",
    number: "01",
    name: "Dendrites",
    short: "RECEIVE",
    description:
      "Dendrites receive signals from other cells. Here, excitatory and inhibitory inputs are simplified into a single net injected current.",
  },
  {
    id: "soma",
    number: "02",
    name: "Cell body",
    short: "INTEGRATE",
    description:
      "The model combines the inputs at one membrane compartment. Its voltage leaks toward rest; a threshold crossing triggers a spike event and reset.",
  },
  {
    id: "axon",
    number: "03",
    name: "Axon",
    short: "PROPAGATE",
    description:
      "An action potential travels along an axon. The moving marker represents a spike event with a fixed illustrative delay, not a simulated traveling voltage wave.",
  },
  {
    id: "synapse",
    number: "04",
    name: "Synapse",
    short: "TRANSMIT",
    description:
      "At a chemical synapse, an arriving signal can cause neurotransmitter release. The receiving cell here is an illustrative excitatory response, not a molecular synapse simulation.",
  },
];

function NeuronDiagram({
  time,
  run,
  selected,
  onSelect,
}: {
  time: number;
  run: NeuronRun;
  selected: Part;
  onSelect: (part: Part) => void;
}) {
  const traveling = run.spikes.filter(
    (t) => time >= t && time < t + NEURON.conductionDelay,
  );
  const arrivals = run.arrivals.filter((t) => time >= t && time < t + 2);
  const sample = neuronSampleAt(run, time);
  const stimulation = sample.current !== 0;
  const activate = (part: Part) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `Explore ${PARTS.find((p) => p.id === part)!.name}`,
    "aria-pressed": selected === part,
    onClick: () => onSelect(part),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect(part);
      }
    },
  });
  return (
    <svg
      className="neuron-diagram"
      viewBox="0 0 920 360"
      aria-label="Simplified neuron and synapse, with selectable structures"
    >
      <defs>
        <radialGradient id="neuron-soma-glow">
          <stop stopColor="#66e6d5" stopOpacity=".24" />
          <stop offset="1" stopColor="#66e6d5" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="neuron-axon-gradient">
          <stop stopColor="#70e5d5" />
          <stop offset="1" stopColor="#74aef7" />
        </linearGradient>
        <linearGradient id="neuron-myelin-gradient">
          <stop stopColor="#83d8d9" stopOpacity=".25" />
          <stop offset=".5" stopColor="#a7f2ee" stopOpacity=".45" />
          <stop offset="1" stopColor="#75b1df" stopOpacity=".2" />
        </linearGradient>
      </defs>
      <circle cx="286" cy="174" r="140" fill="url(#neuron-soma-glow)" />
      <path d="M40 300H880" className="neuron-guide-line" />
      <g
        {...activate("dendrites")}
        className={`neuron-part ${selected === "dendrites" ? "is-selected" : ""}`}
      >
        <path
          className={`neuron-branch ${stimulation ? "is-stimulated" : ""}`}
          d="M235 153 C198 141 190 113 161 96 M202 125 C178 129 150 119 133 106 M162 96 L139 70 M161 96 L146 85 M133 106 L112 91 M132 107 L106 112 M236 181 C202 185 192 207 160 222 M195 202 C176 202 155 192 135 190 M160 222 L140 242 M160 222 L133 222 M136 190 L115 175 M134 190 L108 194 M247 127 C230 102 231 83 213 63 M213 63 L196 45 M213 63 L219 39 M249 221 C230 245 226 266 211 283 M211 283 L193 302 M211 283 L217 307"
        />
        <path
          className="neuron-hit"
          d="M235 153 C198 141 190 113 161 96 M236 181 C202 185 192 207 160 222 M247 127 C230 102 231 83 213 63 M249 221 C230 245 226 266 211 283"
        />
        {[
          [108, 112],
          [139, 70],
          [115, 175],
          [140, 242],
          [219, 39],
          [217, 307],
        ].map(([x, y]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r="3"
            className="neuron-tip"
          />
        ))}
      </g>
      <g
        {...activate("soma")}
        className={`neuron-part ${selected === "soma" ? "is-selected" : ""}`}
      >
        <path
          className="neuron-cell"
          d="M250 119 C270 102 304 105 321 119 C341 135 346 150 361 157 L387 167 L387 181 L361 189 C346 199 341 216 321 227 C303 239 273 237 252 221 C233 205 225 185 228 166 C229 145 237 132 250 119Z"
        />
        <circle cx="288" cy="172" r="26" className="neuron-nucleus" />
        <circle cx="288" cy="172" r="10" className="neuron-nucleolus" />
        <circle
          cx="289"
          cy="172"
          r="48"
          fill="none"
          stroke="#a4fff1"
          strokeOpacity={
            run.spikes.some((t) => time >= t && time < t + 1.5) ? 0.9 : 0.08
          }
          strokeWidth="2"
        />
      </g>
      <g
        {...activate("axon")}
        className={`neuron-part ${selected === "axon" ? "is-selected" : ""}`}
      >
        <path className="neuron-axon-halo" d="M380 174 H743" />
        <path className="neuron-axon" d="M380 174 H743" />
        {[405, 465, 525, 585, 645, 705].map((x) => (
          <rect
            key={x}
            x={x}
            y="161"
            width="43"
            height="26"
            rx="13"
            fill="url(#neuron-myelin-gradient)"
            stroke="#83cbd3"
            strokeOpacity=".45"
          />
        ))}
        <path className="neuron-hit" d="M380 174 H743" />
        {traveling.map((t) => (
          <g key={t}>
            <circle
              cx={380 + (363 * (time - t)) / NEURON.conductionDelay}
              cy="174"
              r="12"
              fill="#f6ce78"
              opacity=".16"
            />
            <circle
              cx={380 + (363 * (time - t)) / NEURON.conductionDelay}
              cy="174"
              r="5"
              fill="#ffe2a4"
            />
          </g>
        ))}
      </g>
      <g
        {...activate("synapse")}
        className={`neuron-part ${selected === "synapse" ? "is-selected" : ""}`}
      >
        <path
          className="neuron-terminal"
          d="M738 174 C754 174 752 145 770 145 C783 145 788 154 788 164 C788 176 780 180 770 180 C782 183 786 190 783 198 C779 208 766 209 758 202 C750 195 752 180 738 180 Z"
        />
        {[
          [770, 158],
          [778, 169],
          [765, 190],
          [775, 197],
        ].map(([x, y]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r="3"
            fill="#b5e9e1"
            opacity=".7"
          />
        ))}
        <path d="M813 128 C798 143 798 202 813 219" className="neuron-post" />
        <path
          d="M823 131 C809 150 809 199 823 218"
          className="neuron-post neuron-post--outer"
        />
        {[151, 166, 181, 196].map((y) => (
          <path
            key={y}
            d={`M808 ${y} l-5 -3 m5 3 l-5 3`}
            stroke="#95bdf2"
            strokeWidth="2"
            fill="none"
          />
        ))}
        {arrivals.length > 0 &&
          [155, 171, 187, 201].map((y, i) => (
            <circle
              key={y}
              cx={793 + (i % 2) * 5}
              cy={y}
              r="3"
              fill="#f7cd83"
            />
          ))}
        <rect
          x="744"
          y="124"
          width="93"
          height="105"
          className="neuron-hit-area"
        />
      </g>
      <text x="113" y="328">
        INPUT
      </text>
      <text x="261" y="328">
        CELL BODY
      </text>
      <text x="530" y="328">
        AXON
      </text>
      <text x="764" y="328">
        SYNAPSE
      </text>
    </svg>
  );
}

function VoltageChart({ run, time }: { run: NeuronRun; time: number }) {
  const x = (t: number) => 45 + (t / NEURON.duration) * 830;
  const y = (v: number) =>
    142 - ((Math.max(-95, Math.min(-45, v)) + 95) / 50) * 112;
  const paths = useMemo(() => {
    const path = (key: "voltage" | "postVoltage") =>
      run.samples
        .map(
          (s, i) =>
            `${i ? "L" : "M"}${x(s.time).toFixed(2)} ${y(s[key]).toFixed(2)}`,
        )
        .join(" ");
    return { voltage: path("voltage"), postVoltage: path("postVoltage") };
  }, [run]);
  return (
    <svg
      className="neuron-chart"
      viewBox="0 0 900 180"
      role="img"
      aria-label={`Membrane voltage versus time. ${run.spikes.length} threshold events in this run. Current time ${time.toFixed(1)} milliseconds.`}
    >
      <rect
        x={x(NEURON.stimulusStart)}
        y="22"
        width={x(NEURON.stimulusEnd) - x(NEURON.stimulusStart)}
        height="120"
        fill="#66d8cb"
        opacity=".045"
      />
      {[-90, -70, -50].map((v) => (
        <g key={v}>
          <line
            x1="45"
            x2="875"
            y1={y(v)}
            y2={y(v)}
            stroke="#a1c7ca"
            strokeOpacity=".12"
          />
          <text x="35" y={y(v) + 3} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      <line
        x1="45"
        x2="875"
        y1={y(NEURON.threshold)}
        y2={y(NEURON.threshold)}
        stroke="#e5b879"
        strokeDasharray="4 5"
        opacity=".75"
      />
      <path
        d={paths.voltage}
        fill="none"
        stroke="#79e5d7"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d={paths.postVoltage}
        fill="none"
        stroke="#91aef2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {run.spikes.map((t) => (
        <circle
          key={t}
          cx={x(t)}
          cy={y(NEURON.threshold)}
          r="3.4"
          fill="#f2c981"
        />
      ))}
      <line
        x1={x(time)}
        x2={x(time)}
        y1="22"
        y2="142"
        stroke="#e8f9f5"
        strokeOpacity=".7"
      />
      <circle
        cx={x(time)}
        cy={y(neuronSampleAt(run, time).voltage)}
        r="4"
        fill="#d5fff6"
      />
      {[0, 30, 60, 90, 120].map((t) => (
        <text key={t} x={x(t)} y="162" textAnchor="middle">
          {t}
        </text>
      ))}
      <text x="875" y="177" textAnchor="end">
        TIME / ms
      </text>
      <text x="5" y="18">
        mV
      </text>
    </svg>
  );
}

export default function NeuronModule() {
  const values = neuronParams.use((v) => v);
  const [selected, setSelected] = useState<Part>("dendrites");
  const root = useRef<HTMLDivElement>(null);
  const immersive = useImmersiveMode(root);
  const { panel, setPanel } = useExplorerPanel(
    peekPendingExperiment() ? "learn" : null,
  );
  const go = useRoute((s) => s.go);
  const run = useMemo(() => simulateNeuron(values), [values]);
  useClockDriver(neuronClock);
  const time = useClockValue(neuronClock, (s) => s.time, 40);
  const playing = useStore(neuronClock, (s) => s.playing);
  const sample = neuronSampleAt(run, time);
  const part = PARTS.find((p) => p.id === selected)!;
  const startedSpikes = run.spikes.filter((t) => t <= time).length;
  const state = sample.spike
    ? "Threshold event"
    : sample.refractory
      ? "Refractory reset"
      : sample.current !== 0
        ? "Integrating input"
        : "Passive membrane";
  const reset = useCallback(() => {
    neuronParams.reset();
    neuronClock.getState().reset();
    setSelected("dendrites");
  }, []);
  useEffect(() => () => neuronClock.getState().pause(), []);
  useEffect(() => {
    useModuleActions.setState({
      moduleId: "neuron",
      reset,
      equation: {
        tex: "\\tau_m\\frac{dV}{dt}=-(V-V_{rest})+RI",
        plain: "tau_m dV/dt = -(V - V_rest) + R I",
      },
      exportCsv: () => ({
        filename: "vi-neuron-trace.csv",
        header: [
          "time_ms",
          "current_nA",
          "presynaptic_voltage_mV",
          "threshold_event",
          "refractory",
          "postsynaptic_voltage_mV",
        ],
        rows: run.samples.map((s) => [
          s.time,
          s.current,
          s.voltage,
          s.spike ? 1 : 0,
          s.refractory ? 1 : 0,
          s.postVoltage,
        ]),
        notes: [
          "Simplified leaky integrate-and-fire model; spikes are threshold events, not simulated action-potential waveforms.",
          `excitation=${values.excitation} nA; inhibition=${values.inhibition} nA; postsynaptic response scale=${values.synapticStrength}`,
        ],
      }),
    });
  }, [run, values, reset]);
  useEffect(
    () => () =>
      useModuleActions.setState({
        moduleId: null,
        reset: null,
        exportCsv: null,
        equation: null,
      }),
    [],
  );
  const set = neuronParams.set;
  const learn: LearningContent = {
    concept: (
      <p>
        A neuron receives inputs, integrates them, and can generate electrical
        signals that influence other cells. This model demonstrates one possible
        abstraction of that sequence.
      </p>
    ),
    definition: (
      <p>
        Between events, τ<sub>m</sub> dV/dt = −(V − V<sub>rest</sub>) + RI. When
        V reaches threshold, an event is recorded, the membrane resets, and a
        fixed refractory interval follows. The excitatory postsynaptic response
        is a separate exponential kernel after a fixed delay.
      </p>
    ),
    geometry: (
      <p>
        The cell and synapse are schematic, not to scale. A dot on the axon
        represents an event propagating after a threshold crossing; it is not a
        simulation of ion channels along the axon.
      </p>
    ),
    controls: (
      <p>
        Excitatory and inhibitory sliders set opposing current equivalents
        during the shaded input window. Response scale changes the
        receiving-cell kernel, not the presynaptic neuron.
      </p>
    ),
    observe: (
      <p>
        Watch the threshold dots, the delay along the axon and the blue
        receiving-cell trace. Input must be strong enough for this model to
        reach threshold before the stimulus ends.
      </p>
    ),
    experiments: [
      {
        id: "neuron-threshold",
        title: "Cross the firing threshold",
        steps: [
          "Set up the subthreshold input.",
          "Raise excitation above 1.5 nA while inhibition remains zero.",
          "Compare the event count and trace.",
        ],
        setup: () => {
          set({ excitation: 1, inhibition: 0, synapticStrength: 1 });
          neuronClock.getState().reset();
        },
        observe:
          "A sufficiently strong input produces threshold events; weak input does not.",
        explain:
          "At steady state, V tends to rest + RI. A net current above 1.5 nA makes that equilibrium exceed the −50 mV threshold, though a short stimulus may still end too soon.",
      },
      {
        id: "neuron-inhibition",
        title: "Balance excitation and inhibition",
        steps: [
          "Set up the inputs.",
          "Increase inhibition while keeping excitation fixed.",
          "Watch the net input and threshold-event count.",
        ],
        setup: () => {
          set({ excitation: 2.4, inhibition: 0, synapticStrength: 1 });
          neuronClock.getState().reset();
        },
        observe:
          "Increasing the opposing current reduces net drive and can prevent events.",
        explain:
          "In this current-based approximation inhibition subtracts from excitation; biological inhibitory synapses can instead change membrane conductance.",
      },
      {
        id: "neuron-synapse",
        title: "Change the synaptic response",
        steps: [
          "Set up a firing neuron.",
          "Change response scale from 0 to 2.",
          "Compare the two traces and event markers.",
        ],
        setup: () => {
          set({ excitation: 3, inhibition: 0, synapticStrength: 1 });
          neuronClock.getState().reset();
        },
        observe:
          "The blue response changes while threshold-event times remain the same.",
        explain:
          "The response kernel is downstream of the simulated presynaptic neuron, so it does not feed back into that neuron.",
      },
    ],
    explanation: (
      <p>
        The passive membrane integrates current over time rather than responding
        instantaneously. The threshold, reset and absolute refractory period are
        simplified rules imposed by the model.
      </p>
    ),
    limitations: (
      <ul>
        <li>
          No sodium or potassium channel dynamics, full spike shape, spatial
          dendritic integration or conductance-based inhibition.
        </li>
        <li>
          Propagation delay and postsynaptic response are illustrative fixed
          rules; the drawing is not anatomically scaled.
        </li>
        <li>
          Parameters are examples, not measurements of a particular human
          neuron. This is educational, not diagnostic.
        </li>
      </ul>
    ),
  };
  return (
    <div
      ref={root}
      className={`neuron-page neuron-lens ${immersive.active ? "lens-immersive" : ""}`}
      data-testid="neuron-explorer"
    >
      <ExplorerShell
        title="Neuron & Synapse Explorer"
        eyebrow="NEUROSCIENCE / SIGNAL PATHWAY"
        panel={panel}
        onPanelChange={setPanel}
        headerActions={<ExplorerPlayback clock={neuronClock} />}
        panels={[
          {
            id: "controls",
            title: "Controls",
            icon: SlidersHorizontal,
            content: (
              <>
                <div className="neuron-sidebar__head">
                  <span>
                    CONTROL PANEL <b>/</b> 01
                  </span>
                  <h2>Shape the signal.</h2>
                  <p>Adjust the inputs and see how the model responds.</p>
                </div>
                <div className="neuron-controls">
                  <div className="neuron-control-heading">
                    <span>
                      <Zap size={14} aria-hidden /> INPUT CURRENT
                    </span>
                    <small>10–90 ms</small>
                  </div>
                  <Slider
                    label="Excitatory input"
                    value={values.excitation}
                    min={0}
                    max={4}
                    step={0.1}
                    unit="nA"
                    onChange={(v) => set({ excitation: v })}
                    testId="neuron-excitation"
                  />
                  <Slider
                    label="Inhibitory input"
                    value={values.inhibition}
                    min={0}
                    max={3}
                    step={0.1}
                    unit="nA"
                    onChange={(v) => set({ inhibition: v })}
                    testId="neuron-inhibition"
                  />
                  <div className="neuron-net">
                    NET CURRENT{" "}
                    <strong>
                      {(values.excitation - values.inhibition).toFixed(1)}{" "}
                      <small>nA</small>
                    </strong>
                  </div>
                </div>
                <div className="neuron-controls">
                  <div className="neuron-control-heading">
                    <span>POSTSYNAPTIC RESPONSE</span>
                    <small>RELATIVE</small>
                  </div>
                  <Slider
                    label="Response scale"
                    value={values.synapticStrength}
                    min={0}
                    max={2}
                    step={0.1}
                    unit="×"
                    onChange={(v) => set({ synapticStrength: v })}
                    testId="neuron-strength"
                  />
                  <p>
                    Scales the receiving-cell response; spike timing stays
                    unchanged. Changing a control recalculates the whole run.
                  </p>
                </div>
                <div className="neuron-readouts">
                  <div className="neuron-control-heading">
                    <span>LIVE READOUT</span>
                    <small>AT {time.toFixed(1)} ms</small>
                  </div>
                  <dl>
                    <div>
                      <dt>Membrane voltage</dt>
                      <dd data-testid="neuron-voltage">
                        {sample.voltage.toFixed(1)} mV
                      </dd>
                    </div>
                    <div>
                      <dt>Receiving-cell voltage</dt>
                      <dd>{sample.postVoltage.toFixed(1)} mV</dd>
                    </div>
                    <div>
                      <dt>Events so far</dt>
                      <dd>{startedSpikes}</dd>
                    </div>
                    <div>
                      <dt>Events in run</dt>
                      <dd data-testid="neuron-spikes">{run.spikes.length}</dd>
                    </div>
                  </dl>
                  <div className="neuron-readouts__note">
                    THRESHOLD −50 mV <span>·</span> REST −65 mV
                    <br />τ 20 ms <span>·</span> R 10 MΩ <span>·</span>{" "}
                    REFRACTORY 3 ms
                    <br />
                    ILLUSTRATIVE AXON DELAY 5 ms
                  </div>
                </div>
                <div className="neuron-disclaimer">
                  An educational leaky integrate-and-fire model, not a
                  biological recording or diagnostic tool. Individual neurons
                  vary.
                </div>
              </>
            ),
          },
          {
            id: "inspect",
            title: "Inspect",
            icon: Info,
            content: (
              <>
                <div
                  className="neuron-parts"
                  role="group"
                  aria-label="Neuron structures"
                >
                  {PARTS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={selected === p.id}
                      className={selected === p.id ? "is-selected" : ""}
                      onClick={() => setSelected(p.id)}
                    >
                      <span>
                        {p.number} <small>/ {p.short}</small>
                      </span>
                      <strong>{p.name}</strong>
                    </button>
                  ))}
                </div>
                <section className="neuron-detail" aria-live="polite">
                  <span>STRUCTURE / {part.number}</span>
                  <h2>{part.name}</h2>
                  <p>{part.description}</p>
                </section>
              </>
            ),
          },
          {
            id: "voltage",
            title: "Voltage & timeline",
            icon: ChartNoAxesCombined,
            content: (
              <>
                <section className="neuron-plot">
                  <div className="neuron-plot__head">
                    <div>
                      <span>02 / MEMBRANE POTENTIAL</span>
                      <h2>Voltage over time</h2>
                    </div>
                    <div className="neuron-plot__legend">
                      <span>
                        <i /> Presynaptic
                      </span>
                      <span>
                        <i /> Postsynaptic
                      </span>
                      <span>
                        <i /> Threshold
                      </span>
                    </div>
                  </div>
                  <VoltageChart run={run} time={time} />
                  <div className="neuron-chart-note">
                    Shaded area: input window · Gold dots: threshold events, not
                    full spike waveforms
                  </div>
                  <div
                    className="neuron-playback"
                    role="group"
                    aria-label="Neuron playback"
                  >
                    <button
                      type="button"
                      onClick={() => neuronClock.getState().step(-1)}
                      aria-label="Step backward 1 millisecond"
                    >
                      <StepBack size={16} />
                    </button>
                    <button
                      type="button"
                      className="neuron-play"
                      onClick={() => neuronClock.getState().toggle()}
                      aria-label={
                        playing ? "Pause simulation" : "Play simulation"
                      }
                    >
                      {playing ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => neuronClock.getState().step(1)}
                      aria-label="Step forward 1 millisecond"
                    >
                      <StepForward size={16} />
                    </button>
                    <label>
                      <span className="sr-only">
                        Simulation time in milliseconds
                      </span>
                      <input
                        type="range"
                        min="0"
                        max={NEURON.duration}
                        step="0.1"
                        value={time}
                        onChange={(e) =>
                          neuronClock.getState().setTime(Number(e.target.value))
                        }
                        aria-valuetext={`${time.toFixed(1)} milliseconds`}
                        style={{
                          ["--pct" as string]: `${(time / NEURON.duration) * 100}%`,
                        }}
                      />
                    </label>
                    <output>
                      {time.toFixed(1)} <small>ms</small>
                    </output>
                    <button
                      type="button"
                      onClick={() => neuronClock.getState().reset()}
                      aria-label="Reset simulation time"
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </section>
              </>
            ),
          },
          {
            id: "learn",
            title: "Learn",
            icon: BookOpen,
            content: (
              <>
                <LearningPanel content={learn} />
                <p>
                  Further reading:{" "}
                  <a
                    href="https://neuronaldynamics.epfl.ch/online/Ch1.S3.html"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Neuronal Dynamics: integrate-and-fire models
                  </a>{" "}
                  ·{" "}
                  <a
                    href="https://www.ncbi.nlm.nih.gov/books/NBK11117/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Neuroscience: synaptic transmission
                  </a>
                </p>
                <RelatedConcepts module="neuron" />
                <button className="btn" onClick={() => go("brain")}>
                  <Brain size={16} aria-hidden /> Explore the brain atlas{" "}
                  <ArrowRight size={15} aria-hidden />
                </button>
              </>
            ),
          },
        ]}
        actions={[
          {
            id: "immersive",
            label: immersive.active ? "Exit full screen" : "Enter full screen",
            icon: immersive.active ? Minimize2 : Maximize2,
            onClick: () => void immersive.toggle(),
          },
        ]}
        footer={
          <button className="chip" onClick={() => setPanel("inspect")}>
            Inspect {part.name} · {state}
          </button>
        }
      >
        <section
          className="neuron-stage"
          aria-label="Interactive neuron diagram"
        >
          <div className="neuron-stage__top">
            <div>
              <span>01 / SIGNAL PATHWAY</span>
              <h2>Follow the signal</h2>
            </div>
            <span className="neuron-stage__badge">
              <i /> SCHEMATIC MODEL
            </span>
          </div>
          <NeuronDiagram
            time={time}
            run={run}
            selected={selected}
            onSelect={setSelected}
          />
          <div className="neuron-stage__foot">
            <span>
              <span className="neuron-status-dot" /> {state.toUpperCase()}
            </span>
            <span>
              SELECT A STRUCTURE TO EXPLORE <span aria-hidden="true">↗</span>
            </span>
          </div>
        </section>
      </ExplorerShell>
    </div>
  );
}
