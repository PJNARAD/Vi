import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Focus,
  Info,
  Maximize2,
  Minimize2,
  Scan,
  Search,
  X,
} from "lucide-react";
import { BrainCanvas } from "./BrainCanvas";
import {
  BrainSidebar,
  type BrowserTab,
} from "../../components/brain/BrainSidebar";
import { BrainInfoPanel } from "../../components/brain/BrainInfoPanel";
import { BrainToolbar } from "../../components/brain/BrainToolbar";
import { PerceptionLab } from "../../components/brain/PerceptionLab";
import { Slider } from "../../components/controls/Controls";
import {
  ExplorerShell,
  useExplorerPanel,
} from "../../components/layout/ExplorerShell";
import { useBrainStore } from "../../services/brain/brainSelectionService";
import { guidedTours } from "../../data/brain/tours";
import { structureById } from "../../data/brain/structures";
import {
  peekPendingExperiment,
  requestExperiment,
} from "../../components/hud/LearningPanel";
import { runCapabilityCheck } from "../shared/renderer";
import { useImmersiveMode } from "../../hooks/useImmersiveMode";
import "./brain.css";

export default function BrainExplorer() {
  const rootRef = useRef<HTMLDivElement>(null);
  const immersive = useImmersiveMode(rootRef);
  const { panel, setPanel } = useExplorerPanel();
  const [tab, setTab] = useState<BrowserTab>("anatomy");
  const [intersections, setIntersections] = useState<string[]>([]);
  const state = useBrainStore();
  const { selected, activeTour } = state;
  const last = selected.at(-1);
  const cortical = [
    "frontal",
    "parietal",
    "temporal",
    "occipital",
    "cingulate",
    "insula",
  ] as const;
  const opacity =
    cortical.reduce((n, id) => n + (state.layerOpacity[id] ?? 1), 0) /
    cortical.length;
  useEffect(() => {
    void runCapabilityCheck();
    const pending = peekPendingExperiment();
    if (pending && guidedTours.some((t) => t.id === pending)) {
      useBrainStore.getState().startTour(pending, 0);
      setPanel("tour");
      requestExperiment("");
    }
  }, [setPanel]);
  const tourId = activeTour?.tourId;
  useEffect(() => {
    if (tourId) setPanel("tour");
  }, [tourId, setPanel]);
  const currentTour = activeTour
    ? guidedTours.find((t) => t.id === activeTour.tourId)
    : null;
  const currentStep =
    currentTour && activeTour ? currentTour.steps[activeTour.stepIndex] : null;
  const guide =
    currentTour && currentStep && activeTour ? (
      <div
        className="brain-tour-bar"
        role="region"
        aria-label="Guided 3D walkthrough"
      >
        <div className="brain-tour-bar__head">
          <span className="pill">
            Step {activeTour.stepIndex + 1} / {currentTour.steps.length} ·{" "}
            {currentTour.title}
          </span>
          <div className="brain-tour-bar__controls">
            <button
              className="btn btn--small btn--ghost"
              disabled={activeTour.stepIndex === 0}
              onClick={() =>
                useBrainStore
                  .getState()
                  .startTour(currentTour.id, activeTour.stepIndex - 1)
              }
              aria-label="Previous tour step"
            >
              <ChevronLeft size={13} /> Prev
            </button>
            <button
              className="btn btn--small"
              disabled={activeTour.stepIndex >= currentTour.steps.length - 1}
              onClick={() =>
                useBrainStore
                  .getState()
                  .startTour(currentTour.id, activeTour.stepIndex + 1)
              }
              aria-label="Next tour step"
            >
              Next <ChevronRight size={13} />
            </button>
            <button
              className="icon-btn"
              aria-label="Close guided tour"
              onClick={() => useBrainStore.getState().stopTour()}
            >
              <X size={14} />
            </button>
          </div>
        </div>
        <strong>{currentStep.title}</strong>
        <p>{currentStep.narration}</p>
      </div>
    ) : (
      <>
        <p>
          Choose an anatomical walkthrough in the Atlas panel. Each step
          connects a structure to its role.
        </p>
        <button
          className="btn"
          onClick={() => {
            setTab("anatomy");
            setPanel("atlas");
          }}
        >
          Browse walkthroughs
        </button>
      </>
    );
  return (
    <div
      ref={rootRef}
      className={`brain-explorer brain-lens ${immersive.active ? "brain-explorer--immersive lens-immersive" : ""}`}
    >
      <ExplorerShell
        title="Human Brain Explorer"
        eyebrow="NEUROSCIENCE / 149 STRUCTURES"
        panel={panel}
        onPanelChange={setPanel}
        panels={[
          {
            id: "atlas",
            title: "Atlas",
            icon: Search,
            content: (
              <div className="brain-lens-browser">
                <BrainSidebar tab={tab} setTab={setTab} />
              </div>
            ),
          },
          {
            id: "info",
            title: "Inspect",
            icon: Info,
            content: (
              <BrainInfoPanel
                onOpenTab={(t) => {
                  setTab(t);
                  setPanel("atlas");
                }}
              />
            ),
          },
          {
            id: "view",
            title: "View",
            icon: Scan,
            content: (
              <>
                <BrainToolbar intersections={intersections} />
                <div className="brain-range">
                  <Slider
                    label="Cortical peel opacity (immersive)"
                    value={Number(opacity.toFixed(2))}
                    min={0}
                    max={1}
                    step={0.05}
                    format={(v) => `${Math.round(v * 100)}%`}
                    onChange={state.setCorticalPeel}
                  />
                </div>
                <label className="brain-check">
                  <input
                    type="checkbox"
                    checked={state.animatePathways}
                    onChange={(e) =>
                      useBrainStore.setState({
                        animatePathways: e.target.checked,
                      })
                    }
                  />
                  Pathway signal pulses
                </label>
                <label className="brain-check">
                  <input
                    type="checkbox"
                    checked={state.showLabels3D}
                    onChange={(e) =>
                      useBrainStore.setState({ showLabels3D: e.target.checked })
                    }
                  />
                  3D landmark pins
                </label>
                <button
                  className="btn btn--small"
                  onClick={() => {
                    state.resetVisibility();
                    state.resetMaterials();
                  }}
                >
                  Restore all layers
                </button>
                <p>
                  Multi-atlas educational model, not for diagnosis. R / L: right
                  / left · A / P: anterior / posterior · S / I: superior /
                  inferior.
                </p>
              </>
            ),
          },
          { id: "tour", title: "Guide", icon: BookOpen, content: guide },
        ]}
        actions={[
          {
            id: "fit",
            label: "Reset camera",
            icon: Focus,
            onClick: state.resetCamera,
          },
          {
            id: "immersive",
            label: immersive.active ? "Exit full screen" : "Enter full screen",
            icon: immersive.active ? Minimize2 : Maximize2,
            onClick: () => void immersive.toggle(),
            testId: "brain-fullscreen",
          },
        ]}
        footer={
          last ? (
            <button className="chip" onClick={() => setPanel("info")}>
              Inspect {structureById[last]?.name ?? "selection"} →
            </button>
          ) : (
            "Drag to orbit · scroll to zoom · select a structure"
          )
        }
      >
        <div className="brain-canvas">
          <BrainCanvas onIntersections={setIntersections} />
        </div>
      </ExplorerShell>
      <PerceptionLab />
    </div>
  );
}
