import type { DeviceDefinition, Perspective } from "./types";
import type { CallState } from "./types";
import type { circuitReadings } from "./electronics";

export function Communication({
  definition,
  call,
  signals,
  time,
  view,
  select,
}: {
  definition: DeviceDefinition;
  call: CallState;
  signals: ReturnType<typeof circuitReadings>;
  time: number;
  view: Perspective;
  select(id: string): void;
}) {
  const connected = call.phase === "connected" && !signals.blocked;
  const stage = [
    "on-hook",
    "dial-tone",
    "dialling",
    "routing",
    "ringing",
    "connected",
    "incoming",
  ].indexOf(call.phase);
  const waveform = (x: number, y: number, w: number, on: boolean) =>
    Array.from(
      { length: 150 },
      (_, i) =>
        `${i ? "L" : "M"}${x + (i * w) / 149},${y + (on ? Math.sin(i * 0.45 - time * 6) * Math.sin(i * 0.024 + time) * 10 : 0)}`,
    ).join(" ");
  const person = (x: number, flip = false) => (
    <g
      transform={`translate(${x},55) scale(${flip ? -1 : 1},1)`}
      className="tl-person"
    >
      <circle cy="-3" r="23" />
      <path d="M-32 112V70Q-32 35 0 35T32 70V112M-12 112L-20 171M12 112L20 171M26 65L47 90 56 28" />
      <path d="M45 14l14 -5 10 32 -14 5Z" className="tl-person__phone" />
      <path d="M8 7q8 5 14 0" />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d={`M${58 + i * 10} 6q${8 + i * 3} 12 0 24`}
          className="tl-sound"
          style={{
            opacity: connected
              ? (i + Math.floor(time * 3)) % 3 === 0
                ? 0.9
                : 0.3
              : 0.1,
          }}
        />
      ))}
    </g>
  );
  return (
    <section
      className={`tl-communication tl-communication--${view}`}
      aria-label="Human-to-human communication system"
    >
      <div className="tl-diagram-heading">
        <strong>
          {view === "network"
            ? "NETWORK / CALL ESTABLISHMENT"
            : "TWO PEOPLE. ONE CONVERSATION."}
        </strong>
        <span>{call.phase} · animations share the same simulation clock</span>
      </div>
      <svg
        viewBox="0 0 960 370"
        role="group"
        aria-label="Speaking, conversion, network transmission and hearing"
      >
        {view !== "network" && (
          <>
            {person(95)}
            {person(865, true)}
            <text x="95" y="280" textAnchor="middle">
              PERSON A / SPEAKING
            </text>
            <text x="865" y="280" textAnchor="middle">
              PERSON B / HEARING
            </text>
          </>
        )}
        <path
          d={waveform(185, 85, 590, connected && signals.tx)}
          fill="none"
          className="tl-voice-wave"
        />
        <text x="480" y="53" textAnchor="middle" className="tl-svg-note">
          {connected
            ? signals.tx
              ? "ACOUSTIC → ELECTRICAL → ACOUSTIC"
              : "TRANSMIT PATH SILENT"
            : "SIGNALLING ESTABLISHES THE SPEECH PATH"}
        </text>
        {definition.network.map((n, i) => {
          const x = 142 + i * 168,
            y = 170;
          const isActive = connected || i <= Math.max(0, stage - 1);
          return (
            <g
              key={n.id}
              transform={`translate(${x},${y})`}
              role="button"
              tabIndex={0}
              aria-label={`Network: ${n.name}`}
              onClick={() => n.componentId && select(n.componentId)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (n.componentId) select(n.componentId);
                }
              }}
              className={`tl-network-node ${isActive ? "is-active" : ""}`}
            >
              {i < 4 && <path d="M62 0H102" className="tl-network-wire" />}
              <rect x="-65" y="-39" width="130" height="78" rx="10" />
              <text y="-9" textAnchor="middle">
                {n.name.split(" ").slice(0, -1).join(" ")}
              </text>
              <text y="11" textAnchor="middle">
                {n.name.split(" ").at(-1)}
              </text>
              <title>{n.detail}</title>
            </g>
          );
        })}
        {Array.from({ length: 7 }, (_, i) => (
          <circle
            key={i}
            r="3"
            cx={180 + ((time * 95 + i * 85) % 590)}
            cy={170}
            fill="#edc482"
            opacity={connected || call.phase === "routing" ? 0.9 : 0.1}
          />
        ))}
        <path
          d={waveform(185, 245, 590, connected && signals.rx)}
          fill="none"
          className="tl-return-wave"
        />
        <text x="480" y="288" textAnchor="middle" className="tl-svg-note">
          {connected
            ? signals.rx
              ? "RETURN AUDIO / SAME COPPER PAIR"
              : "RECEIVER PATH SILENT"
            : "RINGBACK AT THE CALLER IS NOT THE RINGING VOLTAGE AT THE DESTINATION"}
        </text>
        <text x="480" y="328" textAnchor="middle" className="tl-svg-note">
          Logical route and optional inter-exchange hop · no real network
          traffic · animation is not electron velocity
        </text>
      </svg>
      <div className="tl-signal-legend">
        <span>① Pressure at microphone</span>
        <span>② Analog electrical signal</span>
        <span>③ Network switching</span>
        <span>④ Receiver motion</span>
      </div>
    </section>
  );
}
