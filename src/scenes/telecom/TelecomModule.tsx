import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Loader2,
  Phone,
  Radio,
  Signal,
  Wifi,
} from "lucide-react";
import { useRoute } from "../../app/routes";
import { telecomParams } from "./params";
import { DEVICES } from "./engine/registry";
import type { DeviceBundle } from "./engine/types";
import "./telecom.css";

export default function TelecomModule() {
  const device = telecomParams.use((s) => s.device);
  const [bundle, setBundle] = useState<DeviceBundle | null>(null),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    if (device === "catalog") {
      setBundle(null);
      return;
    }
    setError("");
    void DEVICES.find((d) => d.id === device)
      ?.load?.()
      .then((b) => {
        if (current) setBundle(b);
      })
      .catch((e) => {
        if (current) setError(String(e));
      });
    return () => {
      current = false;
    };
  }, [device, attempt]);
  const exit = () => telecomParams.set({ device: "catalog" });
  if (device !== "catalog") {
    if (error)
      return (
        <div className="tl tl-loading">
          <h1>Telephone could not load</h1>
          <p>{error}</p>
          <button onClick={() => setAttempt((n) => n + 1)}>Retry device</button>
          <button onClick={exit}>Back to catalogue</button>
        </div>
      );
    if (!bundle)
      return (
        <div className="tl tl-loading" role="status">
          <Loader2 className="spin" />
          <h1>Opening the telephone…</h1>
          <p>Loading this device only.</p>
          <button onClick={exit}>Back to catalogue</button>
        </div>
      );
    return <bundle.Explorer definition={bundle.definition} onExit={exit} />;
  }
  const icons = [Phone, Radio, Signal, Wifi];
  return (
    <div className="tl tl-catalog">
      <header>
        <button onClick={() => useRoute.getState().go("overview")}>
          <ArrowLeft size={17} /> Back to Vi
        </button>
        <span>VI / ENGINEERING EXPLORATIONS</span>
      </header>
      <section className="tl-catalog-content">
        <div className="tl-eyebrow">
          <i /> TELECOMMUNICATION LAB
        </div>
        <h1 aria-label="Telecommunication Lab">
          Inside the phone.
          <br />
          <em>Beyond the call.</em>
        </h1>
        <p className="tl-catalog-intro">
          Two people. Thousands of transformations.
          <br />
          Explore the hardware, signals and systems that turn a voice into a
          conversation.
        </p>
        <div className="tl-catalog-grid">
          {DEVICES.map((d, i) => {
            const Icon = icons[i];
            return (
              <article
                key={d.id}
                className={`tl-device-card ${d.status === "available" ? "tl-device-card--available" : ""}`}
              >
                <div className="tl-card-top">
                  <span>{d.era}</span>
                  <span>
                    {d.status === "available"
                      ? "PHASE 01 / READY"
                      : "ROADMAP ONLY"}
                  </span>
                </div>
                <div className="tl-device-art">
                  <Icon size={i === 0 ? 95 : 72} strokeWidth={0.7} />
                  {i === 0 && (
                    <div className="tl-art-lines">
                      {Array.from({ length: 12 }, (_, i) => (
                        <i key={i} />
                      ))}
                    </div>
                  )}
                </div>
                <h2>{d.title}</h2>
                <p>{d.description}</p>
                {d.status === "available" ? (
                  <button
                    className="tl-primary"
                    onClick={() => telecomParams.set({ device: "landline" })}
                  >
                    Open the telephone <ArrowUpRight size={17} />
                  </button>
                ) : (
                  <details>
                    <summary>Future architecture</summary>
                    <ul>
                      {d.roadmap.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                    <p>
                      Not implemented in Phase 1. No mobile-device assets are
                      loaded.
                    </p>
                  </details>
                )}
              </article>
            );
          })}
        </div>
        <footer>
          <p>ONE DEVICE AT A TIME. EVERY LAYER CONNECTED.</p>
          <span>
            Phase 1: representative electronic analog landline · original
            procedural geometry · educational simulations only.
          </span>
        </footer>
      </section>
    </div>
  );
}
