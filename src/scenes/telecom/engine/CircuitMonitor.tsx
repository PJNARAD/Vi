import { LinePlot } from "../../../components/charts/LinePlot";
import type { CallState, FailureId } from "./types";
import { circuitReadings, dtmfPair } from "./electronics";

export function CircuitMonitor({
  call,
  failure,
  time,
  supply,
  loopResistance,
  setResistance,
}: {
  call: CallState;
  failure: FailureId;
  time: number;
  supply: number;
  loopResistance: number;
  setResistance: number;
}) {
  const r = circuitReadings(
    call,
    failure,
    loopResistance,
    supply,
    setResistance,
  );
  const [a, b] = dtmfPair(call.key);
  const trace = (kind: "tx" | "rx") =>
    Array.from({ length: 121 }, (_, i) => {
      const t = i / 10000;
      const on = kind === "tx" ? r.tx : r.rx;
      const y =
        call.phase === "dialling" && kind === "tx"
          ? 0.3 *
            (Math.sin(2 * Math.PI * a * t) + Math.sin(2 * Math.PI * b * t))
          : on
            ? 0.3 *
              Math.sin(2 * Math.PI * (kind === "tx" ? 440 : 660) * t + time)
            : 0;
      return [t * 1000, y] as [number, number];
    });
  return (
    <div className="tl-circuit-monitor">
      <div className="tl-monitor-numbers">
        <strong>VIRTUAL METER</strong>
        <span>Iloop {(r.current * 1000).toFixed(2)} mA</span>
        <span>Vset {r.setVoltage.toFixed(2)} V</span>
        <span>
          {r.ringing
            ? "Ring input: virtual 75 Vrms / 20 Hz"
            : "No ringing voltage applied"}
        </span>
      </div>
      <LinePlot
        title="Circuit input / output — normalised AC variations"
        xRange={[0, 12]}
        yRange={[-1, 1]}
        height={100}
        xLabel="time / ms"
        series={[
          { label: "TX input / DTMF", color: "#93dcc4", points: trace("tx") },
          { label: "RX output", color: "#97bfe8", points: trace("rx") },
        ]}
      />
      {r.ringing && (
        <LinePlot
          title="Virtual incoming AC ring voltage"
          xRange={[0, 150]}
          yRange={[-110, 110]}
          height={100}
          xLabel="time / ms"
          yLabel="V"
          series={[
            {
              label: "75 V RMS / 20 Hz · virtual only",
              color: "#c4a5eb",
              points: Array.from({ length: 151 }, (_, i) => [
                i,
                75 * Math.SQRT2 * Math.sin((2 * Math.PI * 20 * i) / 1000),
              ]),
            },
          ]}
        />
      )}
      <p>
        AC waveforms are synthetic, uncalibrated illustrations. Meters solve the
        independent resistive loop, not every schematic node. Pick a symbol for
        its function, I/O and connections.
      </p>
    </div>
  );
}
