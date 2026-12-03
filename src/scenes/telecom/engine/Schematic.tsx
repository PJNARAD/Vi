import { useEffect, useRef } from "react";
import type { DeviceComponent, DeviceDefinition } from "./types";

export function CircuitSymbol({
  component,
  offHook = false,
}: {
  component: DeviceComponent;
  offHook?: boolean;
}) {
  const type = component.symbol;
  const line = <path d="M-37 0H-21M21 0H37" />;
  if (type === "resistor" || type === "ptc")
    return (
      <g>
        {line}
        <path d="M-21 0l6 -9 6 18 6 -18 6 18 6 -18 6 18 6 -9" />
      </g>
    );
  if (type === "capacitor")
    return (
      <g>
        <path d="M-37 0H-6M6 0H37M-6 -15V15M6 -15V15" />
      </g>
    );
  if (type === "diode")
    return (
      <g>
        {line}
        <path d="M-20 -14L15 0 -20 14ZM17 -15V15" />
      </g>
    );
  if (type === "hook" || type === "key" || type === "matrix")
    return (
      <g>
        <path d={offHook ? "M-37 0H37" : "M-37 0H-15L15 -17M15 0H37"} />
        <circle cx="-15" r="2" />
        <circle cx="15" r="2" />
      </g>
    );
  if (type === "microphone" || type === "receiver" || type === "ringer")
    return (
      <g>
        <circle r="18" />
        <path
          d={
            type === "microphone"
              ? "M-10 -15V15M0 -12V12M8 -9V9"
              : "M-12 -8H-3L10 -16V16L-3 8H-12Z"
          }
        />
        {line}
      </g>
    );
  if (type === "transistor")
    return (
      <g>
        <circle r="21" />
        <path d="M-36 0H-7M-7 -14V14M-7 -6L17 -22M-7 6L17 22M7 17l8 -2 -1 7" />
      </g>
    );
  if (type === "traces" || type === "cable" || type === "connector")
    return (
      <g>
        <path d="M-37 0H37" />
        <circle cx="-20" r="3" />
        <circle cx="20" r="3" />
        {component.id === "return" && (
          <path d="M0 0V14M-12 14H12M-8 19H8M-4 24H4" />
        )}
      </g>
    );
  return (
    <g>
      <rect
        x="-25"
        y="-17"
        width="50"
        height="34"
        rx={component.physical ? 3 : 14}
      />
      {line}
      <path d="M-13 -24V-17M0 -24V-17M13 -24V-17M-13 17V24M0 17V24M13 17V24" />
    </g>
  );
}
const COLORS = {
  speech: "#8cdec9",
  power: "#edc482",
  control: "#8cb9ed",
  ring: "#c5a4e9",
  mechanical: "#778b94",
};
export function Schematic({
  definition,
  selected,
  active,
  offHook,
  time,
  select,
}: {
  definition: DeviceDefinition;
  selected: string;
  active: string[];
  offHook: boolean;
  time: number;
  select(id: string): void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const first = [
    "line-jack",
    "f1",
    "hook",
    "d1",
    "d3",
    "interface",
    "c4",
    "u3",
    "ringer",
    "power",
    "u1",
    "return",
    "mic",
    "c1",
    "trace-tx",
    "hybrid",
    "trace-rx",
    "receiver",
    "matrix",
    "control",
    "u2",
    "dtmf",
    "q1",
    "rv1",
  ];
  const ordered = [
    ...first.map((id) => definition.components.find((c) => c.id === id)!),
    ...definition.components.filter((c) => !first.includes(c.id)),
  ];
  const positions = Object.fromEntries(
    ordered.map((c, i) => [
      c.id,
      { x: 88 + (i % 6) * 152, y: 100 + Math.floor(i / 6) * 100 },
    ]),
  );
  const height = 150 + Math.ceil(ordered.length / 6) * 100;
  useEffect(() => {
    ref.current
      ?.querySelector<SVGElement>('[data-selected="true"]')
      ?.scrollIntoView?.({
        block: "nearest",
        inline: "nearest",
        behavior: "auto",
      });
  }, [selected]);
  return (
    <div className="tl-schematic tl-diagram-scroll" ref={ref}>
      <div className="tl-diagram-heading">
        <strong>SCHEMATIC / CONNECTION ATLAS</strong>
        <span>
          Educational blocks &amp; net relationships · not a manufacturer wiring
          diagram
        </span>
      </div>
      <svg
        viewBox={`0 0 1000 ${height}`}
        role="group"
        aria-label="Interactive telephone schematic"
        style={{ minWidth: 850 }}
      >
        <defs>
          <marker
            id="tl-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M0 1L9 5 0 9" fill="none" stroke="context-stroke" />
          </marker>
        </defs>
        <text x="25" y="28" className="tl-svg-note">
          AMBER: SUPPLY / RETURN · MINT: SPEECH · BLUE: CONTROL · PURPLE: RING ·
          DASHED: MECHANICAL
        </text>
        {definition.connections
          .filter((e) =>
            selected
              ? e.from === selected || e.to === selected
              : e.kind !== "mechanical" &&
                first.includes(e.from) &&
                first.includes(e.to),
          )
          .map((e) => {
            const a = positions[e.from],
              b = positions[e.to];
            const t = (time * 0.65) % 1;
            const cx = (a.x + b.x) / 2,
              cy = Math.min(a.y, b.y) - 38;
            return (
              <g key={e.id}>
                <path
                  d={`M${a.x} ${a.y + 6} Q${(a.x + b.x) / 2} ${Math.min(a.y, b.y) - 38} ${b.x} ${b.y + 6}`}
                  stroke={COLORS[e.kind]}
                  opacity={selected ? 0.7 : 0.24}
                  strokeWidth={selected ? 2 : 1}
                  fill="none"
                  strokeDasharray={e.kind === "mechanical" ? "4 5" : undefined}
                  markerEnd="url(#tl-arrow)"
                />
                {e.kind !== "mechanical" &&
                  active.includes(e.from) &&
                  active.includes(e.to) && (
                    <circle
                      r="3"
                      fill={COLORS[e.kind]}
                      cx={
                        (1 - t) ** 2 * a.x + 2 * (1 - t) * t * cx + t * t * b.x
                      }
                      cy={
                        (1 - t) ** 2 * (a.y + 6) +
                        2 * (1 - t) * t * cy +
                        t * t * (b.y + 6)
                      }
                    />
                  )}
              </g>
            );
          })}
        {ordered.map((c) => {
          const { x, y } = positions[c.id];
          const chosen = c.id === selected;
          return (
            <g
              key={c.id}
              transform={`translate(${x},${y})`}
              role="button"
              tabIndex={0}
              aria-label={`Schematic: ${c.name}`}
              aria-pressed={chosen}
              data-selected={chosen}
              data-component-id={c.id}
              onClick={() => select(c.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  select(c.id);
                }
              }}
              className={`tl-symbol ${chosen ? "is-selected" : ""} ${active.includes(c.id) ? "is-active" : ""}`}
            >
              <rect
                className="tl-symbol__surface"
                x="-67"
                y="-42"
                width="134"
                height="84"
                rx="8"
                strokeDasharray={
                  !c.physical || ["Mechanics", "Enclosure"].includes(c.category)
                    ? "3 3"
                    : undefined
                }
              />
              <g transform="translate(0,-8)" className="tl-symbol__glyph">
                <CircuitSymbol component={c} offHook={offHook} />
              </g>
              <text y="25" textAnchor="middle">
                {c.designator} ·{" "}
                {c.name.length > 19 ? `${c.name.slice(0, 18)}…` : c.name}
              </text>
              <title>
                {c.name}.{" "}
                {c.physical
                  ? c.category
                  : `Logical region of ${c.host?.toUpperCase()}`}
                . {c.lesson.role}
              </title>
            </g>
          );
        })}
        <text x="25" y={height - 25} className="tl-svg-note">
          Mechanical parts are shown as dashed reference tiles, not electrically
          wired devices. VEE is a floating return, never protective earth.
        </text>
      </svg>
    </div>
  );
}
