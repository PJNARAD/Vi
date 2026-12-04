import { RelatedConcepts } from "../discovery/RelatedConcepts";
import { isModuleId } from "../../app/routes";
import { type ReactNode, useEffect, useRef } from "react";
import {
  BookOpen,
  Copy,
  Gauge,
  SlidersHorizontal,
  Scan,
  Maximize2,
  Minimize2,
  Focus,
  Timer,
} from "lucide-react";
import { Tex } from "../equations/Tex";
import { CameraToolbar, applyPreset } from "../hud/CameraToolbar";
import { PlaybackBar, type PlaybackBarProps } from "../hud/PlaybackBar";
import { Chips } from "../hud/Readout";
import { useCameraStore } from "../../store/useCameraStore";
import { useModuleActions } from "../../store/useModuleActions";
import type { CameraPreset } from "../../scenes/shared/mapping";
import type { CsvData } from "../../utils/clipboard";
import { copyText } from "../../utils/clipboard";
import { useImmersiveMode } from "../../hooks/useImmersiveMode";
import { ExplorerShell, useExplorerPanel } from "./ExplorerShell";
import { ExplorerPlayback } from "./ExplorerPlayback";
import { peekPendingExperiment } from "../hud/LearningPanel";

export interface ModuleLayoutProps {
  id: string;
  title: string;
  subtitle: string;
  equation: { tex: string; plain: string };
  assumptions?: ReactNode[];
  controls: ReactNode;
  stage: ReactNode;
  presets: CameraPreset[];
  playback?: PlaybackBarProps;
  measurements: ReactNode;
  learn: ReactNode;
  onReset: () => void;
  exportCsv?: () => CsvData;
  stageExtras?: ReactNode;
}

function isTypingTarget(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable
  );
}

export function ModuleLayout(props: ModuleLayoutProps) {
  const {
    id,
    title,
    subtitle,
    equation,
    assumptions,
    controls,
    stage,
    presets,
    playback,
    measurements,
    learn,
    onReset,
    exportCsv,
    stageExtras,
  } = props;
  const root = useRef<HTMLDivElement>(null);
  const immersive = useImmersiveMode(root);
  const { panel, setPanel } = useExplorerPanel(
    peekPendingExperiment() ? "learn" : null,
  );

  // Expose actions to the global header.
  useEffect(() => {
    useModuleActions.setState({
      moduleId: id,
      reset: onReset,
      exportCsv: exportCsv ?? null,
      equation,
    });
  });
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

  // Fresh camera for every explorer (no stale view from the previous module).
  useEffect(() => {
    useCameraStore.setState({ projection: "perspective", activePreset: "iso" });
  }, [id]);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        isTypingTarget(e.target) ||
        document.querySelector('[aria-modal="true"]')
      )
        return;
      const cam = useCameraStore.getState();
      const preset = presets.find((p) => p.key === e.key);
      if (preset) {
        applyPreset(preset);
        e.preventDefault();
        return;
      }
      switch (e.key.toLowerCase()) {
        case "o":
          cam.toggleProjection();
          break;
        case "f":
          cam.requestFit();
          break;
        case "r":
          cam.requestReset();
          break;
        case " ":
          if (playback && !(e.target as HTMLElement)?.closest?.("button")) {
            playback.clock.getState().toggle();
            e.preventDefault();
          }
          break;
        case ",":
          playback?.clock.getState().step(-playback.stepSize);
          break;
        case ".":
          playback?.clock.getState().step(playback.stepSize);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presets, playback]);

  const header = (
    <header className="module__head">
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <div className="equation-card">
        <Tex tex={equation.tex} block label={equation.plain} />
        <div className="equation-card__actions">
          <button
            className="icon-btn icon-btn--xs"
            onClick={() => copyText(equation.tex, "LaTeX copied")}
            title="Copy LaTeX"
            aria-label="Copy equation as LaTeX"
          >
            <Copy size={12} aria-hidden /> <span>TeX</span>
          </button>
          <button
            className="icon-btn icon-btn--xs"
            onClick={() => copyText(equation.plain, "Equation copied")}
            title="Copy plain text"
            aria-label="Copy equation as plain text"
          >
            <Copy size={12} aria-hidden /> <span>Text</span>
          </button>
        </div>
      </div>
      {assumptions && assumptions.length > 0 && <Chips items={assumptions} />}
    </header>
  );

  return (
    <div
      ref={root}
      className={`math-explorer ${immersive.active ? "lens-immersive" : ""}`}
      data-module={id}
    >
      <ExplorerShell
        title={title}
        panel={panel}
        onPanelChange={setPanel}
        headerActions={playback && <ExplorerPlayback clock={playback.clock} />}
        panels={[
          {
            id: "controls",
            title: "Controls",
            icon: SlidersHorizontal,
            content: (
              <>
                {header}
                <div className="controls">{controls}</div>
              </>
            ),
          },
          {
            id: "data",
            title: "Measurements",
            icon: Gauge,
            content: measurements,
          },
          {
            id: "learn",
            title: "Learn",
            icon: BookOpen,
            content: (
              <>
                {learn}
                {isModuleId(id) && <RelatedConcepts module={id} />}
              </>
            ),
          },
          {
            id: "view",
            title: "View",
            icon: Scan,
            content: <CameraToolbar presets={presets} />,
          },
          ...(playback
            ? [
                {
                  id: "simulation",
                  title: "Timeline",
                  icon: Timer,
                  content: <PlaybackBar {...playback} />,
                },
              ]
            : []),
        ]}
        actions={[
          {
            id: "fit",
            label: "Fit scene",
            icon: Focus,
            onClick: () => useCameraStore.getState().requestFit(),
          },
          {
            id: "immersive",
            label: immersive.active ? "Exit full screen" : "Enter full screen",
            icon: immersive.active ? Minimize2 : Maximize2,
            onClick: () => void immersive.toggle(),
          },
        ]}
      >
        <div className="stage__viewports">{stage}</div>
        {stageExtras}
      </ExplorerShell>
    </div>
  );
}
