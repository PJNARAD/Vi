import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CircuitBoard,
  RotateCcw,
  Search,
  X,
  SlidersHorizontal,
  Info,
} from "lucide-react";
import {
  ExplorerShell,
  useExplorerPanel,
} from "../../../../components/layout/ExplorerShell";
import { useDialogFocus } from "../../../../hooks/useDialogFocus";
import { useCameraStore } from "../../../../store/useCameraStore";
import type { Clock } from "../../../../store/clock";
import { Viewport } from "../../../shared/Viewport";
import type { Bounds, CameraPreset } from "../../../shared/mapping";
import { ComponentInfo } from "../../engine/ComponentInfo";
import type { DeviceComponent, DeviceDefinition } from "../../engine/types";
import { TelephoneScene } from "./TelephoneScene";

const BOARD_PRESETS: CameraPreset[] = [
  {
    id: "iso",
    label: "Component side · 3D",
    short: "3D",
    dir: [0.7, 1.6, 1],
    up: [0, 1, 0],
    description: "Oblique view of the populated PCB",
    projection: "perspective",
  },
  {
    id: "top",
    label: "Component side · top",
    short: "Top",
    dir: [0, 1, 0.001],
    up: [0, 0, -1],
    description: "Top-down component placement",
    projection: "orthographic",
  },
  {
    id: "bottom",
    label: "Board underside",
    short: "Bottom",
    dir: [0, -1, 0.001],
    up: [0, 0, 1],
    description:
      "Illustrative board underside; not a verified copper-layer layout",
    projection: "orthographic",
  },
];
const BOARD_BOUNDS: Bounds = { min: [-2.65, 0.35, -3], max: [2.65, 1.25, 2.5] };

/** The removable keypad sheet and enclosure are deliberately lifted away for inspection. */
export function pcbComponents(definition: DeviceDefinition): DeviceComponent[] {
  const mounted = new Set(
    definition.components
      .filter((c) => c.parent === "pcb" && c.id !== "matrix")
      .map((c) => c.id),
  );
  return definition.components.filter(
    (c) =>
      c.id === "pcb" || mounted.has(c.id) || (!!c.host && mounted.has(c.host)),
  );
}

export function PCBModal({
  definition,
  selected,
  clock,
  onSelect,
  onClose,
}: {
  definition: DeviceDefinition;
  selected: string;
  clock: Clock;
  onSelect(id: string): void;
  onClose(): void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const { panel, setPanel } = useExplorerPanel();
  useDialogFocus(dialog, onClose);
  const parts = useMemo(() => pcbComponents(definition), [definition]);
  const ids = useMemo(() => new Set(parts.map((c) => c.id)), [parts]);
  const board = useMemo(
    () => ({ ...definition, components: parts }),
    [definition, parts],
  );
  const [partId, setPartId] = useState(ids.has(selected) ? selected : "u1");
  const [query, setQuery] = useState("");
  const [labels, setLabels] = useState(false);
  const [logical, setLogical] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const [isolated, setIsolated] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [view, setView] = useState("iso");
  const component = parts.find((c) => c.id === partId)!;
  const select = useCallback(
    (id: string) => {
      onSelect(id);
      if (!ids.has(id)) {
        onClose();
        return;
      }
      setPartId(id);
      setPanel("details");
      setHidden((v) => v.filter((p) => p !== id));
      setIsolated((v) => (v ? id : null));
      setFocused(false);
    },
    [ids, onSelect, onClose, setPanel],
  );
  const bounds = useMemo<Bounds>(() => {
    if (!focused) return BOARD_BOUNDS;
    const r = Math.max(0.45, ...component.size.map((v) => v * 0.65));
    return {
      min: component.position.map((v) => v - r) as [number, number, number],
      max: component.position.map((v) => v + r) as [number, number, number],
    };
  }, [focused, component]);
  // Request fitting after React commits new bounds, not from the button's stale render.
  const [fitRequest, setFitRequest] = useState(0);
  const focus = () => {
    setFocused(true);
    setFitRequest((n) => n + 1);
  };
  return (
    <div
      className="tl-pcb-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tl-pcb-title"
        aria-describedby="tl-pcb-description"
        className="tl-pcb-modal tl-pcb-lens"
        onKeyDownCapture={(e) => {
          if (e.key !== "Tab") return;
          // Collapsed lesson details contain links that are not keyboard-visible.
          const items = Array.from(
            dialog.current?.querySelectorAll<HTMLElement>(
              'button:not([disabled]), input, select, a[href], summary, [tabindex="0"]',
            ) ?? [],
          ).filter((el) => el.getClientRects().length > 0);
          if (!items.length) return;
          e.preventDefault();
          e.stopPropagation();
          const i = items.indexOf(document.activeElement as HTMLElement);
          items[
            (i + (e.shiftKey ? -1 : 1) + items.length) % items.length
          ].focus();
        }}
      >
        <span id="tl-pcb-title" className="sr-only">
          Inside the printed circuit board
        </span>
        <p id="tl-pcb-description" className="sr-only">
          Inspect the populated board with the casing and keypad removed. Drag
          to orbit, pinch to zoom. Open Parts to browse components or View for
          camera and label controls.
        </p>
        <ExplorerShell
          title="Inside the printed circuit board"
          eyebrow="ENGINEERING / BOARD INSPECTION"
          panel={panel}
          onPanelChange={setPanel}
          headerActions={
            <button
              data-initial-focus
              className="explorer-close"
              onClick={onClose}
              aria-label="Close PCB inspection"
            >
              <X size={20} />
            </button>
          }
          panels={[
            {
              id: "parts",
              title: "PCB parts",
              icon: Search,
              content: (
                <>
                  {" "}
                  <div className="tl-pcb-search">
                    <Search size={15} />
                    <input
                      aria-label="Search PCB components"
                      placeholder="Find an IC, capacitor, diode, connector…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                    <span>
                      {parts.filter((c) => c.physical).length} physical ·{" "}
                      {parts.filter((c) => !c.physical).length} logical
                    </span>
                  </div>
                  <nav className="tl-pcb-parts" aria-label="PCB components">
                    {parts
                      .filter((c) =>
                        `${c.name} ${c.designator} ${c.lesson.role}`
                          .toLowerCase()
                          .includes(query.toLowerCase()),
                      )
                      .map((c) => (
                        <button
                          key={c.id}
                          aria-pressed={partId === c.id}
                          onClick={() => select(c.id)}
                        >
                          <strong>{c.designator}</strong>
                          <span>{c.name}</span>
                          {!c.physical && (
                            <small>inside {c.host?.toUpperCase()}</small>
                          )}
                        </button>
                      ))}
                    {!parts.some((c) =>
                      `${c.name} ${c.designator} ${c.lesson.role}`
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    ) && (
                      <p>
                        No matching board components. Try “speech”, “capacitor”
                        or “line”.
                      </p>
                    )}
                  </nav>
                </>
              ),
            },
            {
              id: "details",
              title: "Component details",
              icon: Info,
              content: (
                <>
                  {" "}
                  <ComponentInfo
                    definition={definition}
                    component={component}
                    select={select}
                    focus={focus}
                    isolate={() => {
                      setIsolated(partId);
                      focus();
                    }}
                    hidden={hidden.includes(partId)}
                    toggleHidden={() =>
                      setHidden((v) =>
                        v.includes(partId)
                          ? v.filter((id) => id !== partId)
                          : [...v, partId],
                      )
                    }
                  />
                </>
              ),
            },
            {
              id: "view",
              title: "Board view",
              icon: SlidersHorizontal,
              content: (
                <>
                  {" "}
                  <div className="tl-pcb-toolbar">
                    <label>
                      Board view
                      <select
                        aria-label="PCB camera view"
                        value={view}
                        onChange={(e) => {
                          const p = BOARD_PRESETS.find(
                            (p) => p.id === e.target.value,
                          )!;
                          setView(p.id);
                          setFocused(false);
                          useCameraStore
                            .getState()
                            .requestPreset(p.id, p.projection);
                        }}
                      >
                        {BOARD_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="tl-check">
                      <input
                        type="checkbox"
                        checked={labels}
                        onChange={(e) => setLabels(e.target.checked)}
                      />{" "}
                      Labels
                    </label>
                    <label className="tl-check">
                      <input
                        type="checkbox"
                        checked={logical}
                        onChange={(e) => setLogical(e.target.checked)}
                      />{" "}
                      IC functional regions
                    </label>
                    <button
                      onClick={() => {
                        setFocused(false);
                        setHidden([]);
                        setIsolated(null);
                        setFitRequest((n) => n + 1);
                      }}
                    >
                      <RotateCcw size={14} /> Show entire PCB
                    </button>
                  </div>
                  <p>
                    Representative placement and copper paths, not a
                    manufacturer PCB or fabrication drawing. Functional regions
                    are not additional chips.
                  </p>
                </>
              ),
            },
          ]}
          actions={[
            {
              id: "fit",
              label: "Show entire PCB",
              icon: CircuitBoard,
              onClick: () => {
                setFocused(false);
                setHidden([]);
                setIsolated(null);
                setFitRequest((n) => n + 1);
              },
            },
          ]}
        >
          <div className="tl-pcb-canvas">
            <Viewport
              rendererMode="webgl"
              mapping="y-up"
              bounds={bounds}
              presets={BOARD_PRESETS}
              axes={null}
              ariaLabel="Detailed interactive landline PCB"
            >
              <TelephoneScene
                definition={board}
                selected={partId}
                hidden={hidden}
                isolated={isolated}
                offHook={false}
                active={[]}
                clock={clock}
                clip="none"
                clipPosition={0}
                inspection={{
                  separation: 0,
                  labels,
                  transparent: logical,
                  xray: false,
                }}
                select={select}
              />
              <BoardFit request={fitRequest} />
            </Viewport>
          </div>
        </ExplorerShell>
      </div>
    </div>
  );
}

// Lives below CameraRig so its effect observes the freshly committed inspection bounds.
function BoardFit({ request }: { request: number }) {
  useEffect(() => {
    if (request) useCameraStore.getState().requestFit();
  }, [request]);
  return null;
}
