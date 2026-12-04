import { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  Brain,
  Eye,
  Hand,
  Lightbulb,
  MessageCircle,
  MoveUpRight,
  ScanFace,
  Shapes,
} from "lucide-react";
import type {
  DisorderSimulation,
  SimulationKind,
} from "../../../data/brain/simulations";
import { simulations } from "../../../data/brain/simulations";
import { disorderById } from "../../../data/brain/disorders";
import { usePerceptionLabStore } from "./labStore";
import { useBrainStore } from "../../../services/brain/brainSelectionService";
import { pathwayLink, type DiagramPart } from "./pathwayLinks";
import { structureById } from "../../../data/brain/structures";
import { useReducedMotion } from "../../../store/useSettingsStore";
import "./human-visualization.css";

export type View = "normal" | "affected" | "compare";
type Part = DiagramPart;
interface DiagramConfig {
  eyebrow: string;
  input: string;
  inputDetail: string;
  region: string;
  process: string;
  normal: string;
  affected: string;
  affectedDetail: string;
  output: string;
  icon: typeof Eye;
  point: "eye" | "ear" | "hand" | "head";
}

const CONFIG: Record<SimulationKind, DiagramConfig> = {
  "face-recognition": {
    eyebrow: "FACE RECOGNITION",
    input: "A familiar face",
    inputDetail: "Facial features are visible and reach the visual system.",
    region: "Fusiform & temporal network",
    process: "Face perception → identity memory",
    normal: "The face is linked to a familiar identity.",
    affected: "The face is clear, but identity may not resolve.",
    affectedDetail:
      "A disruption in the distributed face network can make linking a face to identity difficult. Other cues may help.",
    output: "Identity",
    icon: ScanFace,
    point: "eye",
  },
  "object-recognition": {
    eyebrow: "OBJECT RECOGNITION",
    input: "A familiar object",
    inputDetail: "Light and visual features reach the visual system.",
    region: "Ventral visual pathway",
    process: "Visual form → object meaning",
    normal: "The visible shape connects to its meaning.",
    affected: "An object can be visible but hard to identify.",
    affectedDetail:
      "In an associative presentation, a recognizable shape may not access its meaning. Other forms can affect shape assembly.",
    output: "Recognition",
    icon: Shapes,
    point: "eye",
  },
  "sound-recognition": {
    eyebrow: "SOUND RECOGNITION",
    input: "A sound",
    inputDetail:
      "Sound reaches the auditory system; basic hearing can be intact.",
    region: "Auditory association cortex",
    process: "Sound pattern → source meaning",
    normal: "The sound is linked to its source.",
    affected: "The sound is heard, but its source may be unclear.",
    affectedDetail:
      "Auditory association networks may struggle to connect a sound pattern with its meaning.",
    output: "Meaning",
    icon: AudioLines,
    point: "ear",
  },
  "tactile-recognition": {
    eyebrow: "TACTILE RECOGNITION",
    input: "An object in hand",
    inputDetail:
      "The hand senses texture, edges and shape through exploration.",
    region: "Parietal association network",
    process: "Touch features → object identity",
    normal: "Touch features combine to identify the object.",
    affected: "Features are felt, but the object may not be identified.",
    affectedDetail:
      "Parietal association networks may have difficulty integrating touch information or linking it to meaning.",
    output: "Recognition",
    icon: Hand,
    point: "hand",
  },
  language: {
    eyebrow: "LANGUAGE",
    input: "Spoken words",
    inputDetail: "Words are heard and enter distributed language networks.",
    region: "Temporal & frontal language networks",
    process: "Comprehension ↔ speech production",
    normal: "Words are understood and a response is formed.",
    affected: "Understanding or producing language may change.",
    affectedDetail:
      "Different aphasia profiles affect comprehension, production or repetition differently; the pathways are shown separately.",
    output: "Response",
    icon: MessageCircle,
    point: "ear",
  },
  memory: {
    eyebrow: "MEMORY",
    input: "A new experience",
    inputDetail: "An event is perceived and held in the moment.",
    region: "Hippocampal memory network",
    process: "Formation ↔ retrieval",
    normal: "A new memory can be formed and later retrieved.",
    affected: "A recent experience may be difficult to recall.",
    affectedDetail:
      "Hippocampal–diencephalic networks support new episodic memory formation and retrieval; other memory abilities may be preserved.",
    output: "Recall",
    icon: Lightbulb,
    point: "head",
  },
  "spatial-attention": {
    eyebrow: "SPATIAL ATTENTION",
    input: "A scene in space",
    inputDetail: "Visual information from both sides can reach the brain.",
    region: "Right frontoparietal network",
    process: "Visual input → spatial attention",
    normal: "Attention explores both sides of the scene.",
    affected: "Attention may favor the right side of space.",
    affectedDetail:
      "A right frontoparietal network disruption can bias spatial attention. Left-side information is not necessarily invisible.",
    output: "Exploration",
    icon: Eye,
    point: "eye",
  },
  "action-planning": {
    eyebrow: "ACTION PLANNING",
    input: "An action goal",
    inputDetail: "A person understands the goal and prepares to use a tool.",
    region: "Left frontoparietal praxis network",
    process: "Action goal → movement plan",
    normal: "A learned action is planned and carried out.",
    affected: "The intended action may be sequenced incorrectly.",
    affectedDetail:
      "Frontoparietal praxis networks help select and organize learned movements; difficulty is not simply weakness.",
    output: "Action",
    icon: MoveUpRight,
    point: "hand",
  },
};

function HumanFigure({
  config,
  kind,
  affected,
  selected,
  onSelect,
  modeId,
  affectedStage,
}: {
  config: DiagramConfig;
  kind: SimulationKind;
  affected: boolean;
  selected: Part;
  onSelect: (part: Part) => void;
  modeId: string;
  affectedStage: string;
}) {
  const points = {
    eye: [200, 82],
    ear: [226, 91],
    hand: [267, 245],
    head: [195, 54],
  };
  const [x, y] = points[config.point];
  const activate = (part: Part) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-pressed": selected === part,
    "aria-label": `Explore ${part === "brain" ? config.region : part === "input" ? config.input : config.output}`,
    onClick: () => onSelect(part),
    onKeyDown: (e: React.KeyboardEvent<SVGGElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect(part);
      }
    },
  });
  const isLanguage = kind === "language";
  const isMemory = kind === "memory";
  const outputAffected =
    affected && (isLanguage ? modeId === "nonfluent" : !isMemory);
  const secondAffected =
    affected && (isMemory || (isLanguage && modeId === "fluent"));
  let outcome = affected ? config.affected : config.normal;
  if (affected && kind === "object-recognition" && modeId === "apperceptive")
    outcome =
      "Visual features are present, but assembling the whole shape may be difficult.";
  if (affected && isLanguage)
    outcome =
      modeId === "fluent"
        ? "Comprehension may be difficult; speech can remain fluent."
        : modeId === "conduction"
          ? "Comprehension can be preserved, while repetition is difficult."
          : "Comprehension can be relatively preserved; speech may be effortful.";
  return (
    <article className={`hv-figure ${affected ? "hv-figure--affected" : ""}`}>
      <div className="hv-figure__top">
        <span className="hv-status">
          <i />
          {affected ? "AFFECTED PROCESSING" : "NORMAL PROCESSING"}
        </span>
        <span className="hv-figure__index">
          {affected ? "02" : "01"} / MODEL
        </span>
      </div>
      <div className="hv-figure__visual">
        <svg
          viewBox="0 0 400 370"
          className="hv-svg"
          aria-label={`${affected ? "Affected" : "Normal"} human pathway diagram`}
        >
          <defs>
            <radialGradient id={`body-${affected}`}>
              <stop stopColor="#193d48" stopOpacity=".75" />
              <stop offset="1" stopColor="#09151c" stopOpacity=".65" />
            </radialGradient>
            <radialGradient id={`glow-${affected}`}>
              <stop stopColor="#57e6e4" stopOpacity=".21" />
              <stop offset="1" stopColor="#57e6e4" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="200" cy="145" r="155" fill={`url(#glow-${affected})`} />
          <g
            className="hv-orbit"
            fill="none"
            stroke="#5ac6d0"
            strokeOpacity=".12"
          >
            <ellipse cx="200" cy="193" rx="137" ry="151" />
            <ellipse
              cx="200"
              cy="193"
              rx="121"
              ry="137"
              strokeDasharray="2 7"
            />
            <path d="M42 193h316M200 24v320" strokeDasharray="2 9" />
          </g>
          {kind === "spatial-attention" && (
            <g className="hv-field">
              <path
                d="M190 139 Q118 101 58 137 L58 195 Q122 168 190 160Z"
                className={affected ? "hv-field--muted" : ""}
              />
              <path d="M210 139 Q282 101 342 137 L342 195 Q278 168 210 160Z" />
              <text x="85" y="158">
                L
              </text>
              <text x="309" y="158">
                R
              </text>
            </g>
          )}
          <g {...activate("input")} className="hv-stimulus">
            <circle cx="55" cy="82" r="25" className="hv-stimulus__disc" />
            {kind === "face-recognition" && (
              <g>
                <circle cx="55" cy="80" r="12" />
                <path d="M50 78h.1M60 78h.1M50 85q5 5 10 0" />
              </g>
            )}
            {kind === "object-recognition" && (
              <g>
                <circle cx="50" cy="78" r="6" />
                <path d="M54 82l12 12m-3-3 3-3m-6 0 3-3" />
              </g>
            )}
            {kind === "sound-recognition" && (
              <g>
                <path d="M41 80h5l6-5v15l-6-5h-5zM57 77q7 5 0 10M61 73q12 9 0 18" />
              </g>
            )}
            {kind === "tactile-recognition" && (
              <g>
                <path d="M48 76l7-4 8 5v10l-8 5-7-5zM48 76l7 5 8-4M55 81v11" />
              </g>
            )}
            {kind === "language" && (
              <g>
                <path d="M43 72h24v17H53l-7 5v-5h-3zM48 78h14M48 83h9" />
              </g>
            )}
            {kind === "memory" && (
              <g>
                <rect x="44" y="72" width="22" height="20" rx="2" />
                <path d="M44 78h22M49 69v6M61 69v6M49 83h4m4 0h4m-12 4h4" />
              </g>
            )}
            {kind === "spatial-attention" && (
              <g>
                <path d="M43 89h24M46 87l6-8 5 5 4-7 5 10M49 74h.1" />
              </g>
            )}
            {kind === "action-planning" && (
              <g>
                <path d="M44 91l14-14m-3-5a7 7 0 0 0 9 9l-4-4 4-4a7 7 0 0 0-9-1zM44 91l3 3" />
              </g>
            )}
          </g>
          <path
            className="hv-stimulus-link"
            d={`M80 82 Q120 70 ${x - 10} ${y}`}
          />
          <path
            className="hv-body"
            fill={`url(#body-${affected})`}
            d="M177 105 C165 105 155 111 149 127 L133 173 L113 230 Q109 242 118 247 Q127 251 132 241 L154 194 L164 171 L160 241 L151 321 Q150 333 160 335 Q170 337 173 325 L190 252 L199 252 L210 325 Q212 337 222 335 Q232 333 230 321 L221 241 L217 171 L228 194 L250 241 Q255 251 264 247 Q273 242 269 230 L247 173 L231 127 C225 111 215 105 205 105 L205 99 Q224 90 224 69 C224 47 213 32 195 32 C177 32 166 47 166 69 Q166 90 184 99 L184 105Z"
          />
          <path
            className="hv-body-detail"
            d="M184 105 Q195 116 205 105 M163 169 Q195 184 220 169 M160 241 Q195 250 221 241 M195 115v119"
          />
          <g
            {...activate("input")}
            className={`hv-hotspot ${selected === "input" ? "is-selected" : ""}`}
          >
            <circle cx={x} cy={y} r="18" className="hv-hotspot__hit" />
            <circle cx={x} cy={y} r="7" className="hv-hotspot__ring" />
            <circle cx={x} cy={y} r="3" className="hv-hotspot__core" />
          </g>
          <path
            className="hv-path hv-path--input"
            d={`M${x} ${y} Q${x + 30} ${y - 30} 195 64`}
          />
          <path
            className={`hv-path hv-path--output ${outputAffected ? "is-disrupted" : ""}`}
            d="M195 64 C250 55 284 105 294 157 C304 206 290 254 269 279"
          />
          {(isLanguage || isMemory) && (
            <path
              className={`hv-path hv-path--second ${secondAffected ? "is-disrupted" : ""}`}
              d="M195 69 C142 56 107 109 106 157 C105 197 120 223 139 249"
            />
          )}
          {isLanguage && affected && modeId === "conduction" && (
            <path
              className="hv-path is-disrupted"
              d="M160 100 Q195 119 230 100"
            />
          )}
          {(isLanguage || isMemory) && (
            <g className="hv-dual-label">
              <text x="58" y="215">
                {isLanguage ? "COMPREHENSION" : "FORMATION"}
              </text>
              <text x="275" y="215">
                {isLanguage ? "PRODUCTION" : "RETRIEVAL"}
              </text>
            </g>
          )}
          <g
            {...activate("brain")}
            className={`hv-hotspot hv-brain ${selected === "brain" ? "is-selected" : ""}`}
          >
            <circle cx="195" cy="61" r="25" className="hv-hotspot__hit" />
            <circle cx="195" cy="61" r="17" className="hv-brain__halo" />
            <path
              d="M195 49 C190 44 182 48 182 54 C177 56 179 63 182 65 C181 71 189 74 195 70 C201 74 209 71 208 65 C211 62 212 56 207 54 C207 48 200 44 195 49 M195 49v21 M184 57q6 -3 8 2 M206 57q-6 -3 -8 2"
              className="hv-brain__lines"
            />
          </g>
          <g
            {...activate("output")}
            className={`hv-hotspot ${selected === "output" ? "is-selected" : ""}`}
          >
            <circle cx="269" cy="279" r="20" className="hv-hotspot__hit" />
            <circle cx="269" cy="279" r="8" className="hv-hotspot__ring" />
            <circle cx="269" cy="279" r="3" className="hv-hotspot__core" />
          </g>
          <circle
            r="3"
            className="hv-particle"
            style={{
              offsetPath: `path('M${x} ${y} Q${x + 30} ${y - 30} 195 64')`,
            }}
          />
          {!affected && (
            <circle
              r="3"
              className="hv-particle"
              style={{
                offsetPath:
                  "path('M195 64 C250 55 284 105 294 157 C304 206 290 254 269 279')",
                animationDuration: "4s",
              }}
            />
          )}
          <text x="36" y="330" className="hv-svg-label">
            HUMAN MODEL
          </text>
          <text x="364" y="330" textAnchor="end" className="hv-svg-label">
            NOT TO SCALE
          </text>
        </svg>
        <div className="hv-visual-label hv-visual-label--brain">
          <span>PROCESSING NETWORK</span>
          <strong>{config.region}</strong>
        </div>
        <div className="hv-visual-label hv-visual-label--input">
          <span>INPUT</span>
          <strong>{config.input}</strong>
        </div>
      </div>
      <div className="hv-outcome" aria-live="polite">
        <span>
          {affected && (kind === "language" || kind === "object-recognition")
            ? `PROFILE: ${modeId.toUpperCase()} · `
            : ""}
          OBSERVED OUTCOME <ArrowRight size={12} />
        </span>
        <p>{outcome}</p>
        {affected && <small>Stage that may be affected: {affectedStage}</small>}
      </div>
    </article>
  );
}

export function HumanVisualization({
  sim,
  modeId,
  setMode,
  preferredMode,
  view,
  setView,
  selected,
  setSelected,
  presentation = "full",
}: {
  presentation?: "full" | "model" | "context";
  sim: DisorderSimulation;
  modeId: string;
  setMode: (id: string) => void;
  preferredMode: string;
  view: View;
  setView: (view: View) => void;
  selected: Part;
  setSelected: (part: Part) => void;
}) {
  const hasSelectedAtlas = useRef(false);
  const config = CONFIG[sim.kind];
  const reducedMotion = useReducedMotion();
  const Icon = config.icon;
  const affectedMode = modeId !== sim.modes[0].id;
  useEffect(() => {
    if (modeId === sim.modes[0].id) setView("normal");
  }, [modeId, sim]);
  // The exercise's own profile controls also drive the main diagram.
  const displayedView =
    view === "compare" ? "compare" : affectedMode ? "affected" : "normal";
  const chooseView = (next: View) => {
    setView(next);
    if (next === "normal") setMode(sim.modes[0].id);
    else if (!affectedMode) setMode(preferredMode);
  };
  const profileDetail =
    sim.kind === "language" && affectedMode
      ? sim.modes.find((mode) => mode.id === modeId)?.description
      : sim.kind === "object-recognition" && modeId === "apperceptive"
        ? sim.modes.find((mode) => mode.id === modeId)?.description
        : undefined;
  const link = pathwayLink(sim.kind, selected, modeId);
  const affectedStage =
    sim.processingSteps
      .filter((step) =>
        step.affectedModes
          ? step.affectedModes.includes(modeId)
          : step.affected,
      )
      .map((step) => step.label)
      .join(" · ") || "distributed processing";
  const highlightStage = (part: Part) => {
    const target = pathwayLink(sim.kind, part, modeId);
    useBrainStore.getState().highlightNetwork(target.ids);
    if (
      target.node.structureIds.some(
        (id) => structureById[id]?.systemId !== "cortex",
      )
    )
      useBrainStore.getState().setCorticalPeel(0.28);
  };
  useEffect(() => {
    if (hasSelectedAtlas.current) highlightStage(selected);
  }, [sim.kind, selected, modeId]);
  const selectPart = (part: Part) => {
    hasSelectedAtlas.current = true;
    setSelected(part);
    highlightStage(part);
  };
  const showStageInBrain = () => {
    highlightStage(selected);
    usePerceptionLabStore.getState().minimize();
  };
  const affectedOutcome =
    sim.kind === "language" && affectedMode
      ? modeId === "fluent"
        ? "Comprehension may be difficult; speech can remain fluent."
        : modeId === "conduction"
          ? "Comprehension can be preserved, while repetition is difficult."
          : "Comprehension can be relatively preserved; speech may be effortful."
      : sim.kind === "object-recognition" && modeId === "apperceptive"
        ? "Visual features are present, but assembling the whole shape may be difficult."
        : config.affected;
  const details =
    selected === "input"
      ? { title: config.input, text: config.inputDetail }
      : selected === "brain"
        ? {
            title: config.region,
            text:
              displayedView === "normal"
                ? `${config.process}. The network links incoming information to an appropriate response.`
                : (profileDetail ?? config.affectedDetail),
          }
        : {
            title: config.output,
            text: displayedView === "normal" ? config.normal : affectedOutcome,
          };
  return (
    <div
      className={`hv hv--${presentation} ${reducedMotion ? "hv--reduced-motion" : ""}`}
      data-testid="human-visualization"
    >
      {presentation !== "model" && (
        <div className="hv-intro">
          <div>
            <div className="hv-kicker">
              <span /> THE PERCEPTION LAB <b>/</b> INTERACTIVE STUDY
            </div>
            <h1>
              Perception, <em>reimagined.</em>
            </h1>
            <p>Explore how the brain turns information into experience.</p>
          </div>
          <div className="hv-selector">
            <label htmlFor="hv-disorder">EXPLORE A CONDITION</label>
            <select
              id="hv-disorder"
              value={sim.disorderId}
              onChange={(e) => {
                usePerceptionLabStore.getState().open(e.target.value);
              }}
            >
              {simulations.map((s) => (
                <option key={s.id} value={s.disorderId}>
                  {disorderById[s.disorderId]?.name.split(" (")[0]}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {presentation === "full" && (
        <div className="hv-study-heading">
          <div>
            <span>
              NEURAL PATHWAY STUDY <b>/</b> {config.eyebrow}
            </span>
            <h2>{sim.title.replace("Experience ", "")}</h2>
            <p>{sim.tagline}</p>
          </div>
          <div className="hv-live">
            <span /> INTERACTIVE MODEL
          </div>
        </div>
      )}
      {presentation !== "context" && (
        <div className="hv-stage">
          <div className="hv-stage__meta">
            <span>
              <Icon size={15} /> {config.input.toUpperCase()}
            </span>
            <span>
              SELECT A HIGHLIGHTED POINT TO EXPLORE{" "}
              <span className="hv-meta-plus">＋</span>
            </span>
          </div>
          <div
            className={`hv-figures ${displayedView === "compare" ? "hv-figures--compare" : ""}`}
          >
            {displayedView !== "affected" && (
              <HumanFigure
                config={config}
                kind={sim.kind}
                affected={false}
                selected={selected}
                onSelect={selectPart}
                modeId={modeId}
                affectedStage={affectedStage}
              />
            )}
            {displayedView !== "normal" && (
              <HumanFigure
                config={config}
                kind={sim.kind}
                affected
                selected={selected}
                onSelect={selectPart}
                modeId={modeId}
                affectedStage={affectedStage}
              />
            )}
          </div>
          <div
            className="hv-controls"
            role="group"
            aria-label="Visualization mode"
          >
            {(["normal", "affected", "compare"] as View[]).map((v) => (
              <button
                key={v}
                type="button"
                className={displayedView === v ? "is-active" : ""}
                aria-pressed={displayedView === v}
                onClick={() => chooseView(v)}
              >
                {v === "compare" && (
                  <span aria-hidden="true" className="hv-compare-icon">
                    ◫
                  </span>
                )}
                {v[0].toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}
      {presentation === "context" && (
        <div className="hv-outcome" aria-live="polite">
          <span>
            {displayedView !== "normal"
              ? `PROFILE: ${modeId.toUpperCase()} · `
              : ""}
            OBSERVED OUTCOME
          </span>
          {displayedView !== "affected" && (
            <p>
              <strong>Normal:</strong> {config.normal}
            </p>
          )}
          {displayedView !== "normal" && (
            <>
              <p>
                <strong>Affected:</strong> {affectedOutcome}
              </p>
              <small>Stage that may be affected: {affectedStage}</small>
            </>
          )}
        </div>
      )}
      {presentation !== "model" && sim.modes.length > 2 && (
        <div className="hv-profile">
          <label htmlFor="hv-profile">AFFECTED PROFILE</label>
          <select
            id="hv-profile"
            value={affectedMode ? modeId : ""}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="" disabled>
              Select a profile
            </option>
            {sim.modes.slice(1).map((mode) => (
              <option key={mode.id} value={mode.id}>
                {mode.label}
              </option>
            ))}
          </select>
          <span>
            {affectedMode
              ? "Shown in affected view"
              : "Select a profile to view an affected presentation"}
          </span>
        </div>
      )}
      {presentation !== "model" && (
        <div className="hv-bottom">
          <div className="hv-journey">
            <span className="hv-section-label">THE PATHWAY</span>
            <div>
              <button
                className={selected === "input" ? "is-selected" : ""}
                aria-pressed={selected === "input"}
                onClick={() => selectPart("input")}
              >
                <Icon size={16} />
                <span>
                  <small>01 / INPUT</small>
                  {config.input}
                </span>
              </button>
              <ArrowRight size={15} />
              <button
                className={selected === "brain" ? "is-selected" : ""}
                aria-pressed={selected === "brain"}
                onClick={() => selectPart("brain")}
              >
                <Brain size={16} />
                <span>
                  <small>02 / PROCESSING</small>
                  {config.process}
                </span>
              </button>
              <ArrowRight size={15} />
              <button
                className={selected === "output" ? "is-selected" : ""}
                aria-pressed={selected === "output"}
                onClick={() => selectPart("output")}
              >
                <span className="hv-output-icon">◎</span>
                <span>
                  <small>03 / OUTPUT</small>
                  {config.output}
                </span>
              </button>
            </div>
          </div>
          <div className="hv-insight" aria-live="polite">
            <span className="hv-section-label">
              SELECTED POINT <span>✳</span>
            </span>
            <h3>{details.title}</h3>
            <p>{details.text}</p>
            <div className="hv-atlas-link">
              <span>ATLAS CORRELATE · {link.network.name}</span>
              <strong>{link.node.label}</strong>
              <p>
                {link.node.role}. The diagram is schematic; atlas parcels and
                connected tracts are approximate, not a diagnosis.
              </p>
              <button
                type="button"
                className="btn btn--small"
                onClick={showStageInBrain}
              >
                <Brain size={13} aria-hidden /> View selected stage in 3D
              </button>
            </div>
          </div>
        </div>
      )}
      {presentation === "full" && (
        <div className="hv-end">
          <span>
            Illustrative model, not a diagnostic tool. Experiences vary between
            individuals.
          </span>
          <a href="#lab-interactive-exercise">
            CONTINUE TO INTERACTIVE EXERCISE <ArrowDown size={14} />
          </a>
        </div>
      )}
    </div>
  );
}
