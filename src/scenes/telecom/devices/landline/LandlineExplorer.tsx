import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Box,
  Camera,
  Check,
  CircuitBoard,
  Eye,
  Focus,
  Layers3,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Share2,
} from "lucide-react";
import { Viewport } from "../../../shared/Viewport";
import type { Bounds, CameraPreset } from "../../../shared/mapping";
import { captureScreenshot } from "../../../shared/capture";
import { useCameraStore } from "../../../../store/useCameraStore";
import { useImmersiveMode } from "../../../../hooks/useImmersiveMode";
import {
  ExplorerShell,
  useExplorerPanel,
} from "../../../../components/layout/ExplorerShell";
import { ExplorerPlayback } from "../../../../components/layout/ExplorerPlayback";
import { Slider } from "../../../../components/controls/Controls";
import { copyText, downloadBlob } from "../../../../utils/clipboard";
import { buildShareUrl } from "../../../../app/urlState";
import { toast } from "../../../../store/useRuntimeStore";
import type {
  Category,
  DeviceDefinition,
  Perspective,
} from "../../engine/types";
import { circuitReadings } from "../../engine/electronics";
import { useSimulation } from "../../engine/useSimulation";
import { TelecomAudio } from "../../engine/audio";
import { CircuitMonitor } from "../../engine/CircuitMonitor";
import { Schematic } from "../../engine/Schematic";
import { Communication } from "../../engine/Communication";
import { ComponentInfo } from "../../engine/ComponentInfo";
import { Laboratories, type ToneControls } from "../../engine/Laboratories";
import { telecomParams } from "../../params";
import { PCBModal } from "./PCBModal";
import { componentPosition, TelephoneScene } from "./TelephoneScene";

const PRESETS: CameraPreset[] = [
  {
    id: "iso",
    label: "Three-quarter",
    short: "3D",
    dir: [1, 1.2, 1.25],
    up: [0, 1, 0],
    description: "Overall instrument and handset",
    projection: "perspective",
  },
  {
    id: "top",
    label: "Top / PCB",
    short: "Top",
    dir: [0, 1, 0.001],
    up: [0, 0, -1],
    description: "Plan view of assembly",
    projection: "orthographic",
  },
  {
    id: "front",
    label: "Front",
    short: "Front",
    dir: [0, 0.3, 1],
    up: [0, 1, 0],
    description: "Keypad face",
    projection: "perspective",
  },
  {
    id: "rear",
    label: "Line connector",
    short: "Rear",
    dir: [0, 0.4, -1],
    up: [0, 1, 0],
    description: "Incoming pair and connector",
    projection: "perspective",
  },
];
const CATEGORIES: Category[] = [
  "Enclosure",
  "Controls",
  "Transducers",
  "Electronics",
  "Functional blocks",
  "Connections",
  "Mechanics",
];
export function LandlineExplorer({
  definition,
  onExit,
}: {
  definition: DeviceDefinition;
  onExit(): void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [pcbOpen, setPcbOpen] = useState(false);
  const pcbOpener = useRef<HTMLButtonElement>(null);
  const pcbCamera = useRef({
    projection: useCameraStore.getState().projection,
    activePreset: useCameraStore.getState().activePreset,
  });
  const openPcb = () => {
    const camera = useCameraStore.getState();
    pcbCamera.current = {
      projection: camera.projection,
      activePreset: camera.activePreset,
    };
    useCameraStore.setState({
      projection: "perspective",
      activePreset: "iso",
      request: null,
    });
    sim.clock.getState().pause();
    audio.current?.stop();
    setPcbOpen(true);
  };
  const closePcb = useCallback(() => {
    useCameraStore.setState({ ...pcbCamera.current, request: null });
    setPcbOpen(false);
    requestAnimationFrame(() => pcbOpener.current?.focus());
  }, []);
  const fullscreen = useImmersiveMode(root);
  const params = telecomParams.use((v) => v);
  const cameraPreset = useCameraStore((s) => s.activePreset);
  const { panel, setPanel } = useExplorerPanel();
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState("All"),
    [hidden, setHidden] = useState<string[]>([]),
    [isolated, setIsolated] = useState<string | null>(null);
  const [clip, setClip] = useState<"none" | "x" | "y" | "z">("none"),
    [clipPosition, setClipPosition] = useState(0),
    [focused, setFocused] = useState(false),
    [focusNonce, setFocusNonce] = useState(0);
  const [captureBusy, setCaptureBusy] = useState(false);
  const [supply, setSupply] = useState(48),
    [loopResistance, setLoopResistance] = useState(1200),
    [setResistance, setSetResistance] = useState(300);
  const scenario = definition.scenarios.find((s) => s.id === params.scenario)!;
  const sim = useSimulation(scenario, params.failure);
  const signals = circuitReadings(
    sim.call,
    params.failure,
    loopResistance,
    supply,
    setResistance,
  );
  const component = definition.components.find((c) => c.id === params.part);
  const audio = useRef<TelecomAudio | null>(null);
  const [enabled, setEnabled] = useState(false),
    [low, setLow] = useState(true),
    [high, setHigh] = useState(true),
    [volume, setVolume] = useState(0.035),
    [audioMessage, setAudioMessage] = useState(
      "Sound is off. The waveforms always remain available.",
    );
  useEffect(() => {
    audio.current = new TelecomAudio();
    const stop = () => {
      if (document.hidden) audio.current?.stop();
    };
    document.addEventListener("visibilitychange", stop);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      audio.current?.dispose();
      audio.current = null;
    };
  }, []);
  const choose = useCallback(
    (id: string, openInfo = true) => {
      const c = definition.components.find((p) => p.id === id);
      if (!c) return;
      telecomParams.set({
        part: id,
        ...([
          "Electronics",
          "Functional blocks",
          "Transducers",
          "Connections",
        ].includes(c.category)
          ? { transparent: true }
          : {}),
      });
      setHidden((prev) => prev.filter((v) => v !== id));
      setIsolated((prev) => (prev ? id : null));
      setFocused(false);
      if (openInfo) {
        setPanel("component");
      }
    },
    [definition, setPanel],
  );
  const press = (key: string) => {
    sim.dispatch({ type: "digit", digit: key });
    const c = definition.components.find((c) => c.digit === key);
    if (c) choose(c.id, false);
    if (enabled)
      void audio.current
        ?.play(key, volume, low, high)
        .then((ok) =>
          setAudioMessage(
            ok
              ? "Short, gain-limited tone preview played."
              : "Audio is unavailable or blocked here; the analytical visualisations still work.",
          ),
        );
  };
  const activate3D = (id: string) => {
    const c = definition.components.find((c) => c.id === id);
    if (c?.digit) press(c.digit);
    else {
      choose(id);
      if (c?.function === "mute") sim.dispatch({ type: "mute" });
      if (c?.function === "flash") {
        sim.dispatch({ type: "hangup" });
        sim.dispatch({ type: "lift" });
      }
      if (c?.function === "redial") {
        sim.dispatch({ type: "lift" });
        ["2", "0", "4"].forEach((digit) =>
          sim.dispatch({ type: "digit", digit }),
        );
      }
    }
  };
  const tone: ToneControls = {
    enabled,
    toggle: () => {
      audio.current?.stop();
      setEnabled((v) => !v);
      setAudioMessage(
        enabled
          ? "Sound muted."
          : "Sound enabled. Press a keypad key to hear a short tone.",
      );
    },
    low,
    high,
    setLow,
    setHigh,
    volume,
    setVolume,
    message: audioMessage,
  };
  const active = useMemo(() => {
    const path =
      params.scenario === "dtmf"
        ? "dial"
        : signals.ringing
          ? "ring"
          : signals.tx
            ? "tx"
            : signals.rx
              ? "rx"
              : sim.call.phase === "dialling"
                ? "dial"
                : signals.current
                  ? "dc"
                  : "";
    return definition.paths.find((p) => p.id === path)?.components ?? [];
  }, [
    definition,
    params.scenario,
    signals.ringing,
    signals.tx,
    signals.rx,
    signals.current,
    sim.call.phase,
  ]);
  const selectedRelations = useMemo(
    () =>
      component
        ? definition.connections
            .filter(
              (e) =>
                e.kind !== "mechanical" &&
                (e.from === component.id || e.to === component.id),
            )
            .flatMap((e) => [e.from, e.to])
        : [],
    [component, definition],
  );
  const visibleActive = component
    ? [component.id, ...selectedRelations]
    : active;
  const bounds = useMemo<Bounds>(() => {
    if (focused && component) {
      const pos = componentPosition(
        component,
        params.separation,
        sim.call.offHook,
      );
      const r = Math.max(0.5, ...component.size.map((v) => v * 0.7));
      return {
        min: pos.map((v) => v - r) as [number, number, number],
        max: pos.map((v) => v + r) as [number, number, number],
      };
    }
    return {
      min: [-3.7, -0.6, -5.8],
      max: [
        3.7,
        params.separation > 0 ? 2.5 + params.separation * 4.5 : 2.5,
        3.6,
      ],
    };
  }, [focused, component, params.separation, sim.call.offHook]);
  useEffect(() => {
    if (!focusNonce) return;
    // Fit after a docked panel has closed and ResizeObserver has committed the
    // new canvas dimensions; fitting the previous aspect can crop the part.
    let next = 0;
    const frame = requestAnimationFrame(() => {
      next = requestAnimationFrame(() =>
        useCameraStore.getState().requestFit(),
      );
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(next);
    };
  }, [focusNonce]);
  useEffect(() => {
    if (params.part && !component) telecomParams.set({ part: "" });
  }, [params.part, component]);
  const reset = () => {
    telecomParams.set({
      part: "",
      separation: 0,
      transparent: false,
      xray: false,
      labels: false,
      failure: "none",
    });
    setHidden([]);
    setIsolated(null);
    setClip("none");
    setClipPosition(0);
    setFocused(false);
    sim.seek(0);
    useCameraStore.getState().requestReset();
  };
  const capture = async () => {
    setCaptureBusy(true);
    try {
      downloadBlob(await captureScreenshot(), `vi-landline-${Date.now()}.png`);
    } catch (e) {
      toast((e as Error).message, "error");
    } finally {
      setCaptureBusy(false);
    }
  };
  return (
    <div
      ref={root}
      className={`tl tl-explorer tl-lens ${fullscreen.active ? "lens-immersive" : ""}`}
      data-testid="telecom-explorer"
    >
      <div className="tl-main-shell" inert={pcbOpen}>
        <ExplorerShell
          title={definition.name}
          eyebrow="ENGINEERING / INSIDE THE PHONE"
          panel={panel}
          onPanelChange={setPanel}
          headerActions={
            <>
              <button
                className="explorer-tool"
                onClick={onExit}
                aria-label="Back to device catalogue"
                title="Back to device catalogue"
              >
                <ArrowLeft size={18} />
              </button>
              <ExplorerPlayback
                clock={sim.clock}
                label="telephone simulation"
              />
            </>
          }
          panels={[
            {
              id: "browser",
              title: "Parts",
              icon: Search,
              content: (
                <div className="tl-lens-parts">
                  {" "}
                  <h2>Look a little closer.</h2>
                  <div className="tl-search">
                    <Search size={15} />
                    <input
                      aria-label="Search telephone components"
                      value={query}
                      placeholder="Search parts, materials, functions…"
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                  <select
                    aria-label="Component category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option>All</option>
                    {CATEGORIES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <div className="tl-component-list">
                    {definition.components
                      .filter(
                        (c) =>
                          (category === "All" || c.category === category) &&
                          `${c.name} ${c.designator} ${c.category} ${c.lesson.definition} ${c.lesson.materials}`
                            .toLowerCase()
                            .includes(query.toLowerCase()),
                      )
                      .map((c) => (
                        <div
                          key={c.id}
                          className={`tl-browser-row ${c.id === component?.id ? "is-selected" : ""}`}
                        >
                          <button
                            onClick={() => choose(c.id)}
                            aria-pressed={c.id === component?.id}
                            data-testid={`part-${c.id}`}
                          >
                            <span
                              className="tl-part-dot"
                              style={{ background: c.color }}
                            />
                            <span>
                              <strong>{c.name}</strong>
                              <small>
                                {c.designator} /{" "}
                                {c.physical ? c.category : "logical region"}
                              </small>
                            </span>
                          </button>
                          <button
                            className="tl-icon"
                            onClick={() =>
                              setHidden((v) =>
                                v.includes(c.id)
                                  ? v.filter((id) => id !== c.id)
                                  : [...v, c.id],
                              )
                            }
                            aria-label={`${hidden.includes(c.id) ? "Show" : "Hide"} ${c.name}`}
                          >
                            {hidden.includes(c.id) ? (
                              <Eye size={13} />
                            ) : (
                              <Check size={13} />
                            )}
                          </button>
                        </div>
                      ))}
                  </div>
                  <footer>
                    <small>
                      Dashed functional regions live inside shared ICs. Geometry
                      and dimensions are illustrative.
                    </small>
                  </footer>
                </div>
              ),
            },
            {
              id: "component",
              title: "Inspect",
              icon: Box,
              content: (
                <>
                  {" "}
                  <ComponentInfo
                    definition={definition}
                    component={component}
                    select={choose}
                    focus={() => {
                      setFocused(true);
                      setFocusNonce((v) => v + 1);
                      setPanel(null);
                    }}
                    isolate={() => {
                      setIsolated(component?.id ?? null);
                      setFocused(true);
                      setFocusNonce((v) => v + 1);
                      setPanel(null);
                    }}
                    hidden={hidden.includes(component?.id ?? "")}
                    toggleHidden={() => {
                      if (component)
                        setHidden((v) =>
                          v.includes(component.id)
                            ? v.filter((id) => id !== component.id)
                            : [...v, component.id],
                        );
                    }}
                  />
                </>
              ),
            },
            {
              id: "lab",
              title: "Labs",
              icon: BookOpen,
              content: (
                <>
                  <div className="tl-timeline">
                    <select
                      aria-label="Functional simulation"
                      value={params.scenario}
                      onChange={(e) => {
                        telecomParams.set({
                          scenario: e.target.value as typeof params.scenario,
                        });
                      }}
                    >
                      {definition.scenarios.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                    <button
                      className="tl-icon"
                      onClick={() =>
                        sim.playing
                          ? sim.clock.getState().pause()
                          : sim.clock.getState().play()
                      }
                      aria-label={
                        sim.playing
                          ? "Pause telephone simulation"
                          : "Play telephone simulation"
                      }
                    >
                      {sim.playing ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                    <button
                      className="tl-icon"
                      onClick={() => sim.seek(0)}
                      aria-label="Restart telephone timeline"
                    >
                      <RotateCcw size={15} />
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={scenario.duration}
                      step={0.1}
                      value={sim.time}
                      onChange={(e) => sim.seek(+e.target.value)}
                      aria-label="Telephone simulation time"
                    />
                    <output>
                      {sim.time.toFixed(1)} / {scenario.duration}s
                    </output>
                  </div>
                  <p className="tl-lens-phase">
                    {sim.call.phase.toUpperCase()}
                  </p>
                  <p>
                    Loop current: {(signals.current * 1000).toFixed(1)} mA ·{" "}
                    {signals.tx ? "TX available" : "TX silent"} ·{" "}
                    {signals.rx ? "RX available" : "RX silent"}
                  </p>
                  <Laboratories
                    definition={definition}
                    scenario={scenario}
                    sim={sim}
                    failure={params.failure}
                    setFailure={(failure) => telecomParams.set({ failure })}
                    select={(id) => choose(id, false)}
                    press={press}
                    tone={tone}
                    electrical={{
                      supply,
                      loopResistance,
                      setResistance,
                      setSupply,
                      setLoopResistance,
                      setSetResistance,
                    }}
                  />
                </>
              ),
            },
            {
              id: "view",
              title: "View tools",
              icon: Focus,
              content: (
                <>
                  {" "}
                  <Slider
                    label="Exploded separation"
                    value={params.separation}
                    min={0}
                    max={1}
                    step={0.01}
                    onChange={(separation) => {
                      setFocused(false);
                      telecomParams.set({ separation });
                    }}
                  />
                  <label className="tl-check">
                    <input
                      type="checkbox"
                      checked={params.transparent}
                      onChange={(e) =>
                        telecomParams.set({ transparent: e.target.checked })
                      }
                    />{" "}
                    Transparent casing
                  </label>
                  <label className="tl-check">
                    <input
                      type="checkbox"
                      checked={params.xray}
                      onChange={(e) =>
                        telecomParams.set({ xray: e.target.checked })
                      }
                    />{" "}
                    X-ray style (not an X-ray scan)
                  </label>
                  <label className="tl-check">
                    <input
                      type="checkbox"
                      checked={params.labels}
                      onChange={(e) =>
                        telecomParams.set({ labels: e.target.checked })
                      }
                    />{" "}
                    Component labels
                  </label>
                  <label className="tl-field">
                    Clipping plane
                    <select
                      aria-label="Telephone clipping plane"
                      value={clip}
                      onChange={(e) => setClip(e.target.value as typeof clip)}
                    >
                      <option value="none">None</option>
                      <option value="x">X / side cut</option>
                      <option value="y">Y / horizontal cut</option>
                      <option value="z">Z / front cut</option>
                    </select>
                  </label>
                  {clip !== "none" && (
                    <Slider
                      label="Clip offset"
                      value={clipPosition}
                      min={-5}
                      max={6}
                      step={0.1}
                      onChange={setClipPosition}
                    />
                  )}
                  <label className="tl-field">
                    Camera preset
                    <select
                      aria-label="Telephone camera preset"
                      value={cameraPreset ?? "custom"}
                      onChange={(e) => {
                        setFocused(false);
                        const p = PRESETS.find((p) => p.id === e.target.value)!;
                        useCameraStore
                          .getState()
                          .requestPreset(p.id, p.projection);
                      }}
                    >
                      {PRESETS.map((p) => (
                        <option value={p.id} key={p.id}>
                          {p.label}
                        </option>
                      ))}
                      <option value="custom" disabled>
                        Custom orbit
                      </option>
                    </select>
                  </label>
                  <button
                    onClick={() => {
                      setFocused(false);
                      setFocusNonce((v) => v + 1);
                    }}
                  >
                    Fit complete assembly
                  </button>
                  <button
                    onClick={() => {
                      setIsolated(null);
                      setHidden([]);
                    }}
                  >
                    Show all components
                  </button>
                  <button
                    onClick={() => {
                      setFocused(false);
                      useCameraStore.getState().requestReset();
                    }}
                  >
                    Reset camera
                  </button>
                  <nav
                    className="tl-perspectives"
                    aria-label="Communication perspective"
                  >
                    {(
                      [
                        ["device", "Device"],
                        ["circuit", "Circuit"],
                        ["human", "Human"],
                        ["network", "Network"],
                        ["system", "Complete system"],
                      ] as [Perspective, string][]
                    ).map(([id, title]) => (
                      <button
                        key={id}
                        aria-pressed={params.perspective === id}
                        onClick={() => telecomParams.set({ perspective: id })}
                      >
                        {title}
                      </button>
                    ))}
                    <span>REPRESENTATIVE MODEL · NOT A REPAIR GUIDE</span>
                  </nav>
                  <p>
                    Drag to orbit · pinch to zoom · right-drag to pan.
                    Representative virtual model, not a repair guide. Real
                    ringing voltages and surges can be hazardous.
                  </p>
                  <button
                    onClick={() =>
                      void copyText(
                        buildShareUrl(),
                        "Telephone scene link copied",
                      )
                    }
                    aria-label="Share telephone scene"
                  >
                    <Share2 size={16} /> Share scene
                  </button>
                  <button
                    disabled={
                      captureBusy ||
                      !["device", "system"].includes(params.perspective)
                    }
                    onClick={() => void capture()}
                    aria-label="Save telephone screenshot"
                  >
                    <Camera size={16} /> Save image
                  </button>
                  <button onClick={reset} aria-label="Reset telephone model">
                    <RotateCcw size={16} /> Reset model
                  </button>
                </>
              ),
            },
          ]}
          actions={[
            {
              id: "pcb",
              label: "Inspect landline PCB",
              icon: CircuitBoard,
              onClick: () => {
                pcbOpener.current = document.activeElement as HTMLButtonElement;
                openPcb();
              },
            },
            {
              id: "explode",
              label: params.separation > 0.01 ? "Assemble" : "Explode",
              icon: Layers3,
              active: params.separation > 0.01,
              onClick: () => {
                setFocused(false);
                telecomParams.set({
                  separation: params.separation > 0.01 ? 0 : 1,
                });
                setFocusNonce((v) => v + 1);
              },
            },
            {
              id: "immersive",
              label: fullscreen.active
                ? "Exit telephone fullscreen"
                : "Enter telephone fullscreen",
              icon: fullscreen.active ? Minimize2 : Maximize2,
              onClick: () => void fullscreen.toggle(),
            },
          ]}
          footer={
            component ? (
              <button className="chip" onClick={() => setPanel("component")}>
                Inspect {component.name} →
              </button>
            ) : (
              "Drag to orbit · select a part · explore inside"
            )
          }
        >
          <div
            className={`tl-lens-stage ${params.perspective === "system" ? "tl-lens-stage--system" : ""}`}
          >
            {!pcbOpen && ["device", "system"].includes(params.perspective) && (
              <Viewport
                rendererMode="webgl"
                mapping="y-up"
                bounds={bounds}
                presets={PRESETS}
                axes={null}
                ariaLabel="Interactive exploded landline telephone"
                gizmoLabels={{ x: "X", y: "Y", z: "Z" }}
              >
                <TelephoneScene
                  definition={definition}
                  selected={component?.id ?? ""}
                  hidden={hidden}
                  isolated={isolated}
                  offHook={sim.call.offHook}
                  active={visibleActive}
                  clock={sim.clock}
                  clip={clip}
                  clipPosition={clipPosition}
                  select={activate3D}
                />
              </Viewport>
            )}
            {params.perspective === "circuit" && (
              <>
                <CircuitMonitor
                  call={sim.call}
                  failure={params.failure}
                  time={sim.time}
                  supply={supply}
                  loopResistance={loopResistance}
                  setResistance={setResistance}
                />
                <Schematic
                  definition={definition}
                  selected={component?.id ?? ""}
                  active={active}
                  offHook={sim.call.offHook}
                  time={sim.time}
                  select={choose}
                />
              </>
            )}
            {["human", "network", "system"].includes(params.perspective) && (
              <Communication
                definition={definition}
                call={sim.call}
                signals={signals}
                time={sim.time}
                view={params.perspective}
                select={choose}
              />
            )}
          </div>
        </ExplorerShell>
      </div>
      {pcbOpen && (
        <PCBModal
          definition={definition}
          selected={params.part}
          clock={sim.clock}
          onSelect={(id) => choose(id, false)}
          onClose={closePcb}
        />
      )}
    </div>
  );
}
