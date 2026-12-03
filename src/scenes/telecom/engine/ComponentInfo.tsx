import { useState } from "react";
import { Eye, EyeOff, Focus, ScanLine } from "lucide-react";
import { Tex } from "../../../components/equations/Tex";
import type { DeviceComponent, DeviceDefinition, Level } from "./types";
import { CircuitSymbol } from "./Schematic";

export function ComponentInfo({
  definition,
  component,
  select,
  focus,
  isolate,
  hidden,
  toggleHidden,
}: {
  definition: DeviceDefinition;
  component: DeviceComponent | undefined;
  select(id: string): void;
  focus(): void;
  isolate(): void;
  hidden: boolean;
  toggleHidden(): void;
}) {
  const [level, setLevel] = useState<Level>("beginner");
  if (!component)
    return (
      <div className="tl-info-empty">
        <span className="tl-eyebrow">A DEVICE, NOT A BLACK BOX</span>
        <h2>Start with a single part.</h2>
        <p>
          Select a component in the model, the browser or the schematic. The
          same selection connects all three views.
        </p>
        <button className="tl-primary" onClick={() => select("mic")}>
          Explore the microphone →
        </button>
        <div className="tl-fact">
          <strong>{definition.components.length}</strong>
          <span>selectable parts &amp; logical regions</span>
        </div>
        <p className="tl-small">
          Use Explode to separate real assembly parts. Translucent functional
          markers identify regions inside shared ICs, not extra chips.
        </p>
      </div>
    );
  const c = component,
    l = c.lesson;
  const neighbours = definition.connections
    .filter((e) => e.from === c.id || e.to === c.id)
    .map((e) => ({
      edge: e,
      part: definition.components.find(
        (p) => p.id === (e.from === c.id ? e.to : e.from),
      )!,
    }));
  return (
    <article className="tl-component-info">
      <div className="tl-eyebrow">
        {c.designator} / {c.category}
      </div>
      <h2 data-testid="telecom-selected">{c.name}</h2>
      <span className={`tl-badge ${!c.physical ? "tl-badge--logical" : ""}`}>
        {c.physical
          ? "Physical component"
          : `Functional region · hosted by ${c.host?.toUpperCase()}`}
      </span>
      <div className="tl-levels" aria-label="Explanation level">
        {(["beginner", "intermediate", "advanced"] as const).map((n) => (
          <button
            key={n}
            aria-pressed={level === n}
            onClick={() => setLevel(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <p>{l.levels[level]}</p>
      <div className="tl-actions">
        <button onClick={focus}>
          <Focus size={15} /> Focus
        </button>
        <button onClick={isolate}>
          <ScanLine size={15} /> Isolate
        </button>
        <button onClick={toggleHidden}>
          {hidden ? <Eye size={15} /> : <EyeOff size={15} />}{" "}
          {hidden ? "Show" : "Hide"}
        </button>
      </div>
      <div className="tl-mini-circuit">
        <svg
          viewBox="-60 -35 120 70"
          role="img"
          aria-label={`${c.name} simplified schematic symbol`}
        >
          <g className="tl-symbol__glyph">
            <CircuitSymbol component={c} />
          </g>
        </svg>
        <span>
          {["Enclosure", "Mechanics"].includes(c.category)
            ? "Mechanical reference tile — no electrical node"
            : "Simplified symbol / functional block"}
        </span>
      </div>
      <h3>Definition</h3>
      <p>{l.definition}</p>
      <h3>Role in the telephone</h3>
      <p>{l.role}</p>
      <details
        open={level !== "beginner"}
        key={`${c.id}-${level}-construction`}
      >
        <summary>Construction, materials &amp; internal structure</summary>
        <p>{l.construction}</p>
        <p>{l.materials}</p>
        <p>{l.structure}</p>
      </details>
      <details open={level === "advanced"} key={`${c.id}-${level}-electrical`}>
        <summary>Working principle &amp; electrical behaviour</summary>
        <p>{l.principle}</p>
        <p>{l.electrical}</p>
        <h3>Input → output</h3>
        <p>{l.io}</p>
      </details>
      <div className="tl-equation">
        <Tex tex={l.equation} block />
      </div>
      <details>
        <summary>
          Physical location &amp; connections ({neighbours.length})
        </summary>
        <p>{c.location}</p>
        {c.parent && (
          <p>
            Assembly parent:{" "}
            {definition.components.find((p) => p.id === c.parent)?.name}.
          </p>
        )}
        <div className="tl-neighbours">
          {neighbours.map(({ edge, part }, i) => (
            <button key={`${edge.id}-${i}`} onClick={() => select(part.id)}>
              <span>{part.name}</span>
              <small>
                {edge.kind} · {edge.explanation}
              </small>
            </button>
          ))}
        </div>
      </details>
      <details>
        <summary>Failure conditions &amp; removal</summary>
        <h3>Common failure</h3>
        <p>{l.failures}</p>
        <h3>If this component is removed</h3>
        <p>{l.removed}</p>
      </details>
      <details>
        <summary>Practical applications &amp; references</summary>
        <p>{l.applications}</p>
        {l.references
          .map((id) => definition.references.find((r) => r.id === id))
          .filter(Boolean)
          .map((r) => (
            <a key={r!.id} href={r!.url} target="_blank" rel="noreferrer">
              {r!.title} ↗<small>{r!.scope}</small>
            </a>
          ))}
      </details>
    </article>
  );
}
