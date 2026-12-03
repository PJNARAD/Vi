import { useEffect } from 'react';
import { REVISION } from 'three';
import { Cpu, Gauge, MonitorCog, RotateCcw, Accessibility, Eye } from 'lucide-react';
import { Segmented, Toggle } from '../components/controls/Controls';
import { useRuntimeStore } from '../store/useRuntimeStore';
import { useSettingsStore, type Appearance, type MotionPreference, type QualityMode, type RendererPreference } from '../store/useSettingsStore';
import { runCapabilityCheck } from '../scenes/shared/renderer';
import { MODULES } from '../app/modules';
import { isModuleId, useRoute } from '../app/routes';
import { copyText } from '../utils/clipboard';
import { toast } from '../store/useRuntimeStore';

function Dot({ tone }: { tone: 'ok' | 'warn' | 'error' | 'off' }) {
  return <span className={`status-dot ${tone === 'off' ? '' : `status-dot--${tone}`}`} aria-hidden />;
}

export default function Settings() {
  const s = useSettingsStore();
  const r = useRuntimeStore((x) => x.renderer);
  const d = useRuntimeStore((x) => x.diagnostics);
  const scale = useRuntimeStore((x) => x.adaptiveScale);
  const errors = useRuntimeStore((x) => x.renderErrors);
  const go = useRoute((x) => x.go);
  useEffect(() => {
    void runCapabilityCheck();
  }, []);
  const systemReduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const sceneTitle = isModuleId(d.scene) ? MODULES[d.scene].title : null;
  const age = d.at ? Math.round((Date.now() - d.at) / 1000) : null;

  const report = () =>
    [
      `Renderer active: ${r.active}`,
      `WebGPU available: ${r.webgpuAvailable} (${r.webgpuReason})`,
      `WebGL2 available: ${r.webgl2Available}`,
      `Preference: ${s.rendererPreference}, quality ${s.quality}, motion ${s.motion}`,
      `Last scene: ${sceneTitle ?? 'none'} — ${d.fps.toFixed(0)} fps, ${d.vertices} vertices, ${d.triangles} triangles, ${d.calls} draw calls, ${d.width}×${d.height}px @ dpr ${d.dpr.toFixed(2)}, sample scale ×${scale}`,
      `three r${REVISION}`,
      `UA: ${navigator.userAgent}`,
      ...(r.lastError ? [`Last error: ${r.lastError}`] : []),
    ].join('\n');

  return (
    <div className="page">
      <div className="page__inner">
        <div className="eyebrow">Settings</div>
        <h1>Settings &amp; rendering</h1>
        <p className="lead">Preferences are stored in this browser only. Renderer details below are measured, not assumed: WebGPU is reported only if WebGPURenderer actually initialised with its WebGPU backend.</p>

        <div className="grid-2" style={{ marginTop: 20 }}>
          <section className="settings-card" aria-labelledby="st-appearance">
            <h3 id="st-appearance"><Eye size={16} aria-hidden /> Appearance</h3>
            <Segmented<Appearance> label="Background" value={s.appearance}
              options={[{ value: 'dotted', label: 'Dotted' }, { value: 'dark', label: 'Plain dark' }, { value: 'white', label: 'Pure white' }]}
              onChange={appearance => s.set({ appearance })} />
            <p className="dim">Pure white removes the pattern and glow and switches text and controls to a light palette. You can also change this from the top bar on any page.</p>
          </section>
          <section className="settings-card" aria-labelledby="st-renderer">
            <h3 id="st-renderer" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Cpu size={16} aria-hidden /> Renderer</h3>
            <dl className="kv" data-testid="renderer-status">
              <dt>Active backend</dt>
              <dd>
                <Dot tone={r.active === 'none' ? 'off' : r.active === 'WebGPU' ? 'ok' : 'warn'} />
                {r.active === 'none' ? 'no viewport rendered yet' : r.active}
              </dd>
              <dt>WebGPU</dt>
              <dd><Dot tone={!r.checked ? 'off' : r.webgpuAvailable ? 'ok' : 'warn'} />{!r.checked ? 'checking…' : r.webgpuAvailable ? 'available' : 'unavailable'}</dd>
              <dt>WebGPU detail</dt>
              <dd style={{ fontFamily: 'inherit' }}>{r.webgpuReason}</dd>
              <dt>WebGL2</dt>
              <dd><Dot tone={r.webgl2Available ? 'ok' : 'error'} />{r.webgl2Available ? 'available' : 'unavailable'}</dd>
              {r.forceWebGL && (
                <>
                  <dt>Fallback</dt>
                  <dd>WebGL2 forced after a WebGPU failure</dd>
                </>
              )}
            </dl>
            <Segmented<RendererPreference>
              label="Preferred renderer"
              value={s.rendererPreference}
              options={[
                { value: 'auto', label: 'Auto' },
                { value: 'webgpu', label: 'WebGPU' },
                { value: 'webgl', label: 'WebGL2' },
              ]}
              onChange={(rendererPreference) => {
                s.set({ rendererPreference });
                if (rendererPreference !== 'webgl') useRuntimeStore.getState().setRenderer({ forceWebGL: false });
              }}
              tip="Auto uses WebGPU only when an adapter and device can be obtained, otherwise WebGL2. Choosing WebGPU on a browser without it still falls back to WebGL2."
            />
            {s.rendererPreference === 'webgpu' && r.checked && !r.webgpuAvailable && <p className="dim" style={{ fontSize: 12.5, margin: 0 }}>WebGPU is not available here, so explorers will keep using WebGL2.</p>}
            {r.lastError && <p style={{ color: 'var(--warning)', fontSize: 12.5, margin: 0 }}>{r.lastError}</p>}
          </section>

          <section className="settings-card" aria-labelledby="st-diag">
            <h3 id="st-diag" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Gauge size={16} aria-hidden /> Diagnostics (last measured)</h3>
            {d.at ? (
              <dl className="kv" data-testid="diagnostics">
                <dt>Scene</dt>
                <dd style={{ fontFamily: 'inherit' }}>{sceneTitle ?? d.scene}</dd>
                <dt>Frame rate</dt>
                <dd>{d.fps.toFixed(0)} fps ({d.frameMs.toFixed(1)} ms)</dd>
                <dt>Vertices</dt>
                <dd>{d.vertices.toLocaleString()}</dd>
                <dt>Triangles</dt>
                <dd>{d.triangles.toLocaleString()}</dd>
                <dt>Draw calls</dt>
                <dd>{d.calls}</dd>
                <dt>Geometries / textures</dt>
                <dd>{d.geometries} / {d.textures}</dd>
                <dt>Canvas resolution</dt>
                <dd>{d.width} × {d.height} px @ dpr {d.dpr.toFixed(2)}</dd>
                <dt>Adaptive sample scale</dt>
                <dd>×{scale}</dd>
                <dt>Measured</dt>
                <dd>{age !== null && age < 2 ? 'just now' : `${age}s ago`}</dd>
              </dl>
            ) : (
              <p className="dim" style={{ fontSize: 13, margin: 0 }}>No measurements yet — open any explorer; its viewport reports frame rate, geometry and resolution here.</p>
            )}
            <Toggle label="Show diagnostics overlay in viewports" checked={s.diagnostics} onChange={(diagnostics) => s.set({ diagnostics })} />
            <div className="btn-row">
              {d.at > 0 && isModuleId(d.scene) && (
                <button className="btn btn--small" onClick={() => isModuleId(d.scene) && go(d.scene)}>Back to {MODULES[d.scene].nav}</button>
              )}
              <button className="btn btn--small btn--ghost" onClick={() => void copyText(report(), 'Diagnostics copied')}>Copy report</button>
            </div>
          </section>

          <section className="settings-card" aria-labelledby="st-quality">
            <h3 id="st-quality" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><MonitorCog size={16} aria-hidden /> Quality</h3>
            <Segmented<QualityMode>
              label="Render quality"
              value={s.quality}
              options={[
                { value: 'auto', label: 'Auto' },
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ]}
              onChange={(quality) => s.set({ quality })}
              tip="Auto lowers pixel ratio and sampling density when the frame rate stays below ~32 fps and restores it when there is headroom."
            />
            <p className="dim" style={{ fontSize: 12.5, margin: 0 }}>Low/medium reduce pixel ratio, antialiasing and surface/field sampling density.</p>
          </section>

          <section className="settings-card" aria-labelledby="st-motion">
            <h3 id="st-motion" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Accessibility size={16} aria-hidden /> Motion &amp; accessibility</h3>
            <Segmented<MotionPreference>
              label="Animation"
              value={s.motion}
              options={[
                { value: 'system', label: `System (${systemReduced ? 'reduced' : 'full'})` },
                { value: 'reduce', label: 'Reduce' },
                { value: 'full', label: 'Full' },
              ]}
              onChange={(motion) => s.set({ motion })}
              tip="With reduced motion, explorers do not auto-play and camera transitions are instant."
            />
            <p className="dim" style={{ fontSize: 12.5, margin: 0 }}>Keyboard (outside text fields): <span className="kbd">Space</span> play/pause, <span className="kbd">,</span> <span className="kbd">.</span> step, <span className="kbd">1</span>–<span className="kbd">4</span> camera presets, <span className="kbd">R</span> reset camera, <span className="kbd">F</span> fit, <span className="kbd">O</span> perspective/orthographic.</p>
          </section>

          <section className="settings-card" aria-labelledby="st-display">
            <h3 id="st-display" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Eye size={16} aria-hidden /> Display</h3>
            <Toggle label="Grid" checked={s.showGrid} onChange={(showGrid) => s.set({ showGrid })} />
            <Toggle label="Axes" checked={s.showAxes} onChange={(showAxes) => s.set({ showAxes })} />
            <Toggle label="Tick labels" checked={s.showTickLabels} onChange={(showTickLabels) => s.set({ showTickLabels })} />
            <Toggle label="Orientation gizmo" checked={s.showGizmo} onChange={(showGizmo) => s.set({ showGizmo })} />
            <Toggle label="Orthographic camera for flat presets" checked={s.autoOrthographic} onChange={(autoOrthographic) => s.set({ autoOrthographic })} />
          </section>

          <section className="settings-card" aria-labelledby="st-reset">
            <h3 id="st-reset" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><RotateCcw size={16} aria-hidden /> Reset &amp; about</h3>
            <div className="btn-row">
              <button className="btn btn--small" onClick={() => { s.reset(); toast('Settings restored to defaults', 'success'); }}>Restore default settings</button>
              <button className="btn btn--small btn--ghost" onClick={() => { try { localStorage.removeItem('vi-experiments-done-v1'); } catch { /* ignore */ } window.dispatchEvent(new Event('vi-experiments')); toast('Experiment progress cleared', 'success'); }}>Clear experiment progress</button>
            </div>
            <dl className="kv">
              <dt>three.js</dt>
              <dd>r{REVISION}</dd>
              <dt>Device pixel ratio</dt>
              <dd>{window.devicePixelRatio}</dd>
              <dt>Logical CPU cores</dt>
              <dd>{navigator.hardwareConcurrency ?? 'unknown'}</dd>
              <dt>Data</dt>
              <dd style={{ fontFamily: 'inherit' }}>no accounts, no analytics, no server</dd>
            </dl>
          </section>
        </div>

        {errors.length > 0 && (
          <>
            <h2>Render log</h2>
            <pre className="settings-card" style={{ fontSize: 12, whiteSpace: 'pre-wrap', margin: 0 }}>{errors.join('\n')}</pre>
          </>
        )}
      </div>
    </div>
  );
}
