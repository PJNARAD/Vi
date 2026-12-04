import { useEffect, useMemo, useState } from "react";
import {
  Anchor,
  Brain,
  FlaskConical,
  Minimize2,
  Network,
  ScanEye,
  Sparkles,
  X,
  BookOpen,
  Info,
  SlidersHorizontal,
} from "lucide-react";
import { disorderById, disorders } from "../../data/brain/disorders";
import {
  simulationDisclaimer,
  simulationForDisorderId,
} from "../../data/brain/simulations";
import { networks } from "../../data/brain/networks";
import { structureById } from "../../data/brain/structures";
import { sourceById } from "../../data/brain/sources";
import { useBrainStore } from "../../services/brain/brainSelectionService";
import { usePerceptionLabStore } from "./simulations/labStore";
import { simulationComponent } from "./simulations/registry";
import {
  HumanVisualization,
  type View,
} from "./simulations/HumanVisualization";
import type { DiagramPart } from "./simulations/pathwayLinks";
import { GuideGrid, ProcessingPipeline, SimNote } from "./simulations/shared";
import "./simulations/simulations.css";
import { ExplorerShell, useExplorerPanel } from "../layout/ExplorerShell";

type LabTab =
  "overview" | "experience" | "anatomy" | "networks" | "everyday" | "science";

const EVIDENCE_LABELS: Record<string, string> = {
  established: "Established",
  "network-level": "Network-level",
  "educational-approximation": "Educational approximation",
};

export function PerceptionLab() {
  const disorderId = usePerceptionLabStore((s) => s.disorderId);
  if (!disorderId) return null;
  return <LabPanel key={disorderId} disorderId={disorderId} />;
}

function LabPanel({ disorderId }: { disorderId: string }) {
  const { panel, setPanel } = useExplorerPanel();
  const setTab = (tab: LabTab) => setPanel(tab === "experience" ? null : tab);
  const root = disorderById[disorderId];
  const subtypeId = usePerceptionLabStore((s) => s.subtypeId);
  const minimized = usePerceptionLabStore((s) => s.minimized);
  const brain = useBrainStore();

  const sim = useMemo(() => simulationForDisorderId(disorderId), [disorderId]);
  const record = (subtypeId && disorderById[subtypeId]) || root;
  const [modeId, setModeId] = useState(sim?.modes[0].id ?? "normal");
  const [preferredMode, setPreferredMode] = useState(
    sim?.modes[1]?.id ?? "normal",
  );
  const updateMode = (id: string) => {
    setModeId(id);
    if (id !== sim?.modes[0].id) setPreferredMode(id);
  };
  const [view, setView] = useState<View>("normal");
  const [selectedPart, setSelectedPart] = useState<DiagramPart>("brain");

  // Keep the 3D highlight and the lab's subtype selection in step when the user
  // switches subtypes inside the lab (without disturbing other brain state).
  useEffect(() => {
    if (!subtypeId) return;
    const matchingMode = sim?.modes.find(
      (m) => m.id === subtypeId || m.id === subtypeId.split("-")[0],
    );
    if (matchingMode) {
      setModeId(matchingMode.id);
      if (matchingMode.id !== sim?.modes[0].id)
        setPreferredMode(matchingMode.id);
    }
    if (useBrainStore.getState().activeDisorderId !== subtypeId) {
      useBrainStore
        .getState()
        .exploreDisorder(subtypeId, useBrainStore.getState().compareDisorderId);
    }
  }, [subtypeId, sim]);

  if (!root) return null;

  const affectedMode = modeId !== sim?.modes[0].id;
  const select = (id: string) => {
    useBrainStore.getState().selectStructure(id);
    useBrainStore.getState().focusStructure(id);
  };
  const showInBrain = () => {
    useBrainStore
      .getState()
      .exploreDisorder(record.id, useBrainStore.getState().compareDisorderId);
    usePerceptionLabStore.getState().minimize();
  };

  const education = (tab: LabTab) => (
    <>
      {tab === "overview" && (
        <>
          <div className="brain-tags">
            <span className="pill">{root.category}</span>
            {subtypeId && subtypeId !== root.id && (
              <span className="pill pill--core">{record.name}</span>
            )}
          </div>
          <p className="lab-lead">{record.overview}</p>
          {record.definition && (
            <section className="lab-section">
              <h3>Definition</h3>
              <p>{record.definition}</p>
            </section>
          )}
          {record.normalFunction && (
            <section className="lab-section">
              <h3>Normal function</h3>
              <p>{record.normalFunction}</p>
            </section>
          )}
          {record.cognitiveFunctions &&
            record.cognitiveFunctions.length > 0 && (
              <section className="lab-section">
                <h3>Cognitive functions involved</h3>
                <div className="brain-tags">
                  {record.cognitiveFunctions.map((fn) => (
                    <span className="pill" key={fn}>
                      {fn}
                    </span>
                  ))}
                </div>
              </section>
            )}
          {record.recognitionVsSensation && (
            <div className="callout" style={{ marginTop: 10 }}>
              <strong>Recognition vs. elementary sensation</strong>
              {record.recognitionVsSensation}
            </div>
          )}

          {root.subtypes && root.subtypes.length > 0 && (
            <section className="lab-section">
              <h3>Compare classical subtypes in this lab</h3>
              <div className="sim-modes">
                <button
                  type="button"
                  className={
                    !subtypeId || subtypeId === root.id ? "is-active" : ""
                  }
                  onClick={() => {
                    usePerceptionLabStore.getState().setSubtype(null);
                    useBrainStore
                      .getState()
                      .exploreDisorder(
                        root.id,
                        useBrainStore.getState().compareDisorderId,
                      );
                  }}
                >
                  {root.name} (all)
                </button>
                {root.subtypes.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    className={subtypeId === sub.id ? "is-active" : ""}
                    onClick={() =>
                      usePerceptionLabStore.getState().setSubtype(sub.id)
                    }
                    data-testid={`lab-subtype-${sub.id}`}
                  >
                    {sub.name}
                  </button>
                ))}
              </div>
            </section>
          )}

          <div className="brain-actions">
            <button
              type="button"
              className="btn btn--small"
              onClick={() => setTab("experience")}
              data-testid="lab-open-experience"
            >
              <Sparkles size={13} /> Experience the perception
            </button>
            <button
              type="button"
              className="btn btn--small btn--ghost"
              onClick={() => setTab("anatomy")}
            >
              <ScanEye size={13} /> Relevant anatomy
            </button>
          </div>

          <div className="callout callout--warn" style={{ marginTop: 8 }}>
            <strong>Educational neuroscience only</strong>
            {simulationDisclaimer}
          </div>
        </>
      )}

      {tab === "anatomy" && (
        <>
          <p className="lab-lead">
            Structures with evidence for involvement in{" "}
            <strong>{record.name}</strong>. Distributed networks — not a single
            disorder centre. Click any structure to select and focus it in the
            3D brain.
          </p>
          <div className="brain-actions">
            <button
              type="button"
              className="btn btn--small"
              onClick={() =>
                useBrainStore
                  .getState()
                  .exploreDisorder(
                    record.id,
                    useBrainStore.getState().compareDisorderId,
                  )
              }
              data-testid="lab-highlight-3d"
            >
              <Brain size={13} /> Highlight all in 3D (
              {record.affectedStructureIds.length})
            </button>
            <button
              type="button"
              className="btn btn--small btn--ghost"
              onClick={() =>
                useBrainStore
                  .getState()
                  .isolateStructures([...record.affectedStructureIds])
              }
            >
              <Anchor size={13} /> Isolate
            </button>
          </div>

          <label className="brain-compare-select">
            Compare in 3D with another syndrome:
            <select
              aria-label={`Compare ${record.name} with another syndrome from the lab`}
              value={brain.compareDisorderId ?? ""}
              onChange={(e) =>
                useBrainStore
                  .getState()
                  .exploreDisorder(record.id, e.target.value || null)
              }
            >
              <option value="">None (single syndrome)</option>
              {disorders
                .filter((other) => other.id !== disorderId)
                .map((other) => (
                  <option key={other.id} value={other.id}>
                    {other.name} (coral highlight)
                  </option>
                ))}
            </select>
          </label>

          <ul className="lab-structures">
            {record.affectedStructureIds.map((id) => {
              const s = structureById[id];
              if (!s) return null;
              const contribution = record.structureContributions?.find(
                (c) => c.structureId === id,
              );
              const active =
                brain.selected.includes(id) || brain.highlighted.includes(id);
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={`linklike ${active ? "is-active" : ""}`}
                    onClick={() => select(id)}
                  >
                    {s.name}
                  </button>
                  <span className="lab-side">
                    {s.side} · {s.systemId}
                  </span>
                  {contribution && (
                    <p>
                      <span
                        className={`pill ${contribution.evidenceLevel === "established" ? "pill--core" : ""}`}
                      >
                        {EVIDENCE_LABELS[contribution.evidenceLevel] ??
                          contribution.evidenceLevel}
                      </span>{" "}
                      {contribution.role}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          {record.sensoryPathways && record.sensoryPathways.length > 0 && (
            <section className="lab-section">
              <h3>Sensory pathway context</h3>
              <ul>
                {record.sensoryPathways.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </section>
          )}
          {record.associationAreas && record.associationAreas.length > 0 && (
            <section className="lab-section">
              <h3>Association areas</h3>
              <ul>
                {record.associationAreas.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {tab === "networks" && (
        <>
          <p className="lab-lead">
            Functional networks associated with this condition. Relationship
            badges distinguish anatomical circuits from functional or
            educational groupings.
          </p>
          {record.affectedNetworkIds.map((nid) => {
            const n = networks.find((x) => x.id === nid);
            if (!n) return null;
            const active = brain.networkId === nid;
            return (
              <section
                key={nid}
                className={`brain-network ${active ? "is-active" : ""}`}
                data-testid={`lab-network-${nid}`}
              >
                <span className="pill">{n.kind}</span>
                <h3>{n.name}</h3>
                <p>{n.explanation}</p>
                {n.flowSummary && (
                  <p className="brain-muted">{n.flowSummary}</p>
                )}
                <div className="brain-actions">
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={() => {
                      useBrainStore.getState().highlightNetwork(nid);
                      if (
                        n.structureIds.some(
                          (id) => structureById[id]?.systemId !== "cortex",
                        )
                      )
                        useBrainStore.getState().setCorticalPeel(0.24);
                    }}
                  >
                    <Network size={13} /> Highlight {n.structureIds.length}{" "}
                    structures
                  </button>
                </div>
                <div className="brain-neighbors">
                  {n.structureIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="linklike"
                      onClick={() => select(id)}
                    >
                      {structureById[id]?.commonName ?? id}
                    </button>
                  ))}
                </div>
                <p className="brain-muted">{n.limitations}</p>
                <div className="brain-refs">
                  {n.sourceIds.map((id) => (
                    <a
                      key={id}
                      href={sourceById[id]?.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {sourceById[id]?.title}
                    </a>
                  ))}
                </div>
              </section>
            );
          })}
        </>
      )}

      {tab === "everyday" && (
        <>
          <section className="lab-section">
            <h3>What it can feel like day to day</h3>
            <p className="lab-lead">
              {record.educationalExamples?.[0]?.description ??
                sim?.guide.everyday ??
                ""}
            </p>
            {record.educationalExamples?.[0]?.illustrative && (
              <SimNote>
                Hypothetical educational vignette — not a real patient account.
              </SimNote>
            )}
          </section>
          <section className="lab-section">
            <h3>Typical perceptual &amp; cognitive features</h3>
            <ul>
              {record.symptoms.map((sym, i) => (
                <li key={i}>
                  {sym.description}
                  {sym.qualifiers?.length ? (
                    <span className="brain-muted">
                      {" "}
                      ({sym.qualifiers.join("; ")})
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
          {sim && (
            <section className="lab-section">
              <h3>Everyday experience (simulation guide)</h3>
              <p>{sim.guide.everyday}</p>
            </section>
          )}
          {record.mechanisms && record.mechanisms.length > 0 && (
            <section className="lab-section">
              <h3>Mechanisms</h3>
              <ul>
                {record.mechanisms.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {tab === "science" && (
        <>
          <div className="callout callout--warn">
            <strong>Limitations &amp; non-diagnostic scope</strong>
            <ul style={{ marginTop: 4 }}>
              {record.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
          {record.establishedVsSimplified && (
            <section className="lab-section">
              <h3>Established science vs. simplified maps</h3>
              <p>
                <strong>Established:</strong>{" "}
                {record.establishedVsSimplified.established}
              </p>
              <p className="brain-muted">
                <strong>Why lesion maps oversimplify:</strong>{" "}
                {record.establishedVsSimplified.simplified}
              </p>
            </section>
          )}
          {sim && (
            <section className="lab-section">
              <h3>What the simulation cannot reproduce</h3>
              <p>{sim.guide.cannotReproduce}</p>
              <p className="brain-muted">{simulationDisclaimer}</p>
            </section>
          )}
          <section className="lab-section">
            <h3>Scientific references</h3>
            <div className="brain-refs">
              {record.references.map((ref) => (
                <a key={ref.id} href={ref.url} target="_blank" rel="noreferrer">
                  {ref.title}
                  {ref.note ? ` — ${ref.note}` : ""}
                </a>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
  const visualization = (presentation: "model" | "context") =>
    sim && (
      <HumanVisualization
        sim={sim}
        modeId={modeId}
        setMode={updateMode}
        preferredMode={preferredMode}
        view={view}
        setView={setView}
        selected={selectedPart}
        setSelected={setSelectedPart}
        presentation={presentation}
      />
    );
  const exercise = sim ? (
    <>
      <div className="hv-exercise" id="lab-interactive-exercise">
        <div className="hv-exercise__heading">
          <span>CONTINUE EXPLORING / 02</span>
          <h2>Try the interactive exercise.</h2>
          <p>Explore this pathway through a hands-on demonstration.</p>
        </div>
        <ProcessingPipeline
          steps={sim.processingSteps}
          affected={affectedMode}
          mode={modeId}
        />
        <SimNote>
          Green stages are intact in this mode; amber stages are the processing
          that may be disrupted. Step-by-step, not one region → one disorder.
        </SimNote>

        {(() => {
          const Component = simulationComponent(sim.kind);
          return <Component sim={sim} modeId={modeId} setMode={updateMode} />;
        })()}

        <section className="lab-section">
          <h3>The seven-point guide</h3>
          <GuideGrid guide={sim.guide} />
        </section>

        <div className="brain-actions">
          <button
            type="button"
            className="btn btn--small"
            onClick={showInBrain}
            data-testid="lab-experience-in-brain"
          >
            <Brain size={13} /> Highlight these structures in the 3D brain
          </button>
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={() =>
              useBrainStore
                .getState()
                .isolateStructures([...record.affectedStructureIds])
            }
          >
            Isolate affected structures
          </button>
        </div>
      </div>
    </>
  ) : (
    <p>No interactive exercise is available for this condition.</p>
  );
  return (
    <>
      <aside
        hidden={minimized}
        className="perception-lab perception-lens"
        aria-label={`Perception lab — ${record.name}`}
        data-testid="perception-lab"
      >
        <ExplorerShell
          title={record.name}
          eyebrow="NEUROSCIENCE / PERCEPTION LAB"
          panel={panel}
          onPanelChange={setPanel}
          headerActions={
            <>
              <button
                className="explorer-tool"
                title="Show in 3D"
                aria-label="Show in 3D"
                onClick={showInBrain}
                data-testid="lab-show-in-brain"
              >
                <Brain size={18} />
              </button>
              <button
                className="explorer-tool"
                title="Minimize perception lab"
                aria-label="Minimize perception lab"
                onClick={() => usePerceptionLabStore.getState().minimize()}
              >
                <Minimize2 size={18} />
              </button>
              <button
                className="explorer-close"
                title="Close perception lab"
                aria-label="Close perception lab"
                onClick={() => usePerceptionLabStore.getState().close()}
              >
                <X size={18} />
              </button>
            </>
          }
          panels={[
            {
              id: "context",
              title: "Pathway",
              icon: SlidersHorizontal,
              content: visualization("context"),
            },
            {
              id: "overview",
              title: "Overview",
              icon: Info,
              content: education("overview"),
            },
            {
              id: "exercise",
              title: "Exercise",
              icon: FlaskConical,
              content: exercise,
            },
            {
              id: "anatomy",
              title: "Anatomy",
              icon: ScanEye,
              content: education("anatomy"),
            },
            {
              id: "networks",
              title: "Networks",
              icon: Network,
              content: education("networks"),
            },
            {
              id: "everyday",
              title: "Everyday",
              icon: BookOpen,
              content: education("everyday"),
            },
            {
              id: "science",
              title: "Science",
              icon: BookOpen,
              content: education("science"),
            },
          ]}
          footer="Illustrative pathways · not a diagnostic tool · experiences vary"
        >
          {sim ? (
            visualization("model")
          ) : (
            <div className="perception-empty">{education("overview")}</div>
          )}
        </ExplorerShell>
      </aside>
      {minimized && <LabPill />}
    </>
  );
}

function LabPill() {
  const disorderId = usePerceptionLabStore((s) => s.disorderId);
  const record = disorderId ? disorderById[disorderId] : null;
  if (!record) return null;
  return (
    <div className="perception-lab__pill" data-testid="perception-lab-pill">
      <button
        type="button"
        className="btn btn--small"
        onClick={() => usePerceptionLabStore.getState().restore()}
        data-testid="lab-restore"
      >
        <Sparkles size={13} /> Experience: {record.name}
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label="Close perception lab"
        onClick={() => usePerceptionLabStore.getState().close()}
      >
        <X size={14} />
      </button>
    </div>
  );
}
