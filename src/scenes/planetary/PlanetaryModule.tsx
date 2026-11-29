import { useEffect, useMemo, useState } from 'react';
import { ModuleLayout } from '../../components/layout/ModuleLayout';
import { ButtonRow, Section, Segmented, Select, Slider, Toggle } from '../../components/controls/Controls';
import { Callout, Readout } from '../../components/hud/Readout';
import { LearningPanel, type LearningContent } from '../../components/hud/LearningPanel';
import { Tex } from '../../components/equations/Tex';
import { applyPreset } from '../../components/hud/CameraToolbar';
import { Viewport } from '../shared/Viewport';
import type { CameraPreset, V3 } from '../shared/mapping';
import { useClockDriver, useClockValue } from '../../store/clock';
import { useCameraStore } from '../../store/useCameraStore';
import { DEFAULT_PLANETS, KM_S_PER_AU_YR, type FrameParams, type PlanetParams, keplerPeriod, localPosition, localVelocity, norm, sampleTrajectory, sunPosition, translatedPosition, translatedVelocity } from '../../math/orbit';
import { fmt, fmtPlain, texTrim } from '../../math/format';
import { DEFAULT_EDITS, orbitClock, orbitParams } from './params';
import { PlanetaryScene, SUN_COLOR } from './PlanetaryScene';
import { useReducedMotion } from '../../store/useSettingsStore';

export const ORBIT_CAMERA: CameraPreset[] = [
  { id: 'iso', label: '3D Isometric', short: 'Iso', dir: [-1.2, -1.6, 1.1], up: [0, 0, 1], projection: 'perspective', description: 'Oblique 3D view', key: '1' },
  { id: 'side', label: 'Side · along −Y', short: 'Side', dir: [0, -1, 0.0001], up: [0, 0, 1], projection: 'orthographic', description: 'X (direction of travel) → right, Z → up: helix appears as a wave', key: '2' },
  { id: 'front', label: 'Head-on · along −X', short: 'Head-on', dir: [1, 0, 0], up: [0, 0, 1], projection: 'orthographic', description: 'Looking against the direction of travel: the helix collapses to the orbit', key: '3' },
  { id: 'top', label: 'Top · XY', short: 'Top', dir: [0, 0, 1], up: [0, 1, 0], projection: 'orthographic', description: 'Looking down on the reference plane', key: '4' },
];

const fmtV = (v: { x: number; y: number; z: number }, d = 3) => `(${fmt(v.x, d)}, ${fmt(v.y, d)}, ${fmt(v.z, d)})`;

export default function PlanetaryModule() {
  const v = orbitParams.use((s) => s);
  const set = orbitParams.set;
  const reduced = useReducedMotion();
  const [trailFrom, setTrailFrom] = useState(0);
  useClockDriver(orbitClock);
  useEffect(() => {
    if (!reduced) orbitClock.getState().play();
    return () => orbitClock.getState().pause();
  }, [reduced]);
  // rewinding before a cleared trail restores the full history window
  useEffect(() => orbitClock.subscribe((s) => s.time < trailFrom && setTrailFrom(0)), [trailFrom]);

  const fp: FrameParams = useMemo(() => ({ vSun: v.vSun, tilt: v.tilt, rate: v.rate }), [v.vSun, v.tilt, v.rate]);
  const planets: PlanetParams[] = useMemo(() => DEFAULT_PLANETS.map((p, i) => ({ ...p, ...v.planets[i], period: v.kepler ? keplerPeriod(v.planets[i].a) : v.planets[i].period })), [v.planets, v.kepler]);
  const focus = planets[v.focus];
  const edit = v.planets[v.focus];
  const setPlanet = (patch: Partial<(typeof v.planets)[number]>) => {
    const next = v.planets.map((p, i) => (i === v.focus ? { ...p, ...patch } : p));
    set({ planets: next });
  };

  const t = useClockValue(orbitClock, (s) => s.time, 80);
  const rl = localPosition(focus, fp, t);
  const rt = translatedPosition(focus, fp, t);
  const vl = localVelocity(focus, fp, t);
  const vt = translatedVelocity(focus, fp, t);
  const sun = sunPosition(fp, t);
  const diff = Math.hypot(rt.x - rl.x - sun.x, rt.y - rl.y, rt.z - rl.z);
  const omega = (2 * Math.PI * v.rate) / focus.period;

  const extent = Math.max(...planets.filter((p) => p.visible).map((p) => p.a * (1 + p.e)), 0.6);
  const boundsLocal = useMemo(() => ({ min: [-extent * 0.8, -extent, -extent * 0.35] as V3, max: [extent * 0.8, extent, extent * 0.35] as V3 }), [extent]);
  const followSun = useMemo(() => (v.follow ? () => [fp.vSun * orbitClock.getState().time, 0, 0] as V3 : null), [v.follow, fp.vSun]);

  const show = { orbits: v.orbits, trails: v.trails, sunTrail: v.sunTrail, velocity: v.velocity, radius: v.radius, labels: v.labels, grid: v.grid };
  const common = { planets, fp, clock: orbitClock, trail: v.trail, trailFrom, persist: v.persist, show, focus: v.focus };

  const legend = (
    <div className="legend">
      <div className="legend__item"><i style={{ background: SUN_COLOR }} />Sun</div>
      {planets.filter((p) => p.visible).map((p) => (
        <div key={p.id} className="legend__item"><i style={{ background: p.color }} />{p.name}</div>
      ))}
      <div className="dim" style={{ marginTop: 4 }}>Bodies not to scale</div>
    </div>
  );

  const localVP = (
    <Viewport key="local" mapping="z-up" bounds={boundsLocal} presets={ORBIT_CAMERA} axes={null} badge="Sun-locked frame" ariaLabel={`Sun-locked frame: planets orbit a fixed Sun. t = ${fmt(t, 2)} years.`} primary>
      <PlanetaryScene frame="local" {...common} />
    </Viewport>
  );
  const translatedVP = (
    <Viewport key="translated" mapping="z-up" bounds={boundsLocal} presets={ORBIT_CAMERA} axes={null} follow={followSun} badge={`Translated frame · v = ${fmt(v.vSun, 2)} AU/yr`} ariaLabel={`Translated frame: the Sun moves along +X at ${fmt(v.vSun, 2)} AU per year; planets trace helices.`} primary={v.view === 'translated'} overlay={legend}>
      <PlanetaryScene frame="translated" {...common} />
    </Viewport>
  );

  const stage = (
    <div className="stage__viewports">
      {v.view !== 'translated' && localVP}
      {v.view !== 'local' && translatedVP}
    </div>
  );

  const learn: LearningContent = {
    concept: <p>The same motion looks different from different reference frames. In a frame attached to the Sun a planet traces a closed ellipse; in a frame where the Sun drifts with constant velocity, the planet's path is that ellipse “stretched out” into a helix-like curve. Neither picture is more correct — they differ by a translation that grows with time.</p>,
    definition: (
      <>
        <Tex block tex="\mathbf r_{\text{local}}(t) = \big(0,\ R\cos\omega t,\ R\sin\omega t\big)" />
        <Tex block tex="\mathbf r_{\text{frame}}(t) = \mathbf r_{\odot}(t) + \mathbf r_{\text{local}}(t) = \big(v t,\ R\cos\omega t,\ R\sin\omega t\big)" />
        <p>With eccentricity e &gt; 0 the local orbit is a Kepler ellipse (Sun at a focus), using the mean anomaly <Tex tex="M = M_0 + \omega t" /> and Kepler's equation <Tex tex="E - e\sin E = M" />.</p>
      </>
    ),
    geometry: <p>When the translation is perpendicular to the orbit plane (tilt 0°), the translated path is a circular helix with pitch <Tex tex="v\,T" /> per orbit. Tilting the orbit plane toward the direction of travel makes the path oscillate forwards and backwards along X, and for large tilts and small v the planet can momentarily move “backwards”.</p>,
    controls: (
      <ul>
        <li><strong>Sun speed v</strong> — the translation speed of the frame (0 recovers the local picture).</li>
        <li><strong>Orbit rate k</strong> multiplies every angular speed (0 freezes the orbits, negative reverses them).</li>
        <li><strong>Tilt</strong> is the angle between the orbit-plane normal and the direction of travel.</li>
        <li>Per-planet elements: semi-major axis, eccentricity, period (or Kepler's third law), phase and inclination.</li>
      </ul>
    ),
    observe: (
      <ul>
        <li>Both views show the same instant: positions differ exactly by the Sun's displacement (vt, 0, 0).</li>
        <li>Inner planets wind faster, so their helices are tighter (shorter pitch vT).</li>
        <li>In the head-on view the translated paths collapse back onto the ellipses.</li>
      </ul>
    ),
    experiments: [
      {
        id: 'orbit-v0',
        title: 'Switch the translation off',
        steps: ['Set v = 0.', 'Compare both viewports.'],
        setup: () => {
          set({ vSun: 0, view: 'split' });
          setTrailFrom(orbitClock.getState().time);
        },
        observe: 'The translated frame shows exactly the same closed orbits as the Sun-locked frame.',
        explain: <>With v = 0 the Sun stays at the origin, so <Tex tex="\mathbf r_{\text{frame}} = \mathbf r_{\text{local}}" />.</>,
      },
      {
        id: 'orbit-w0',
        title: 'Freeze the orbits',
        steps: ['Set the orbit rate k = 0.', 'Play the animation.'],
        setup: () => {
          set({ rate: 0, vSun: 2.5, view: 'translated' });
          setTrailFrom(orbitClock.getState().time);
          orbitClock.getState().play();
        },
        observe: 'Every planet moves in a straight line parallel to the Sun — the trails are straight segments.',
        explain: 'With ω = 0 the local position is constant, so the translated path is a constant offset plus the uniform drift vt.',
      },
      {
        id: 'orbit-reverse',
        title: 'Reverse the orbital direction',
        steps: ['Set k = −1 with the side view.', 'Watch the handedness of the helix.'],
        setup: () => {
          set({ rate: -1, view: 'translated' });
          applyPreset(ORBIT_CAMERA[0]);
          setTrailFrom(orbitClock.getState().time);
        },
        observe: 'The helices now twist the other way (left- instead of right-handed) while the drift direction is unchanged.',
        explain: 'Negating ω mirrors the angular part (R cos ωt, R sin ωt) → (R cos ωt, −R sin ωt), which reverses the handedness of the helix.',
      },
    ],
    explanation: <p>A frame translation adds the same time-dependent vector to every position. Closed curves therefore become open curves whose shape depends on the ratio of the drift speed to the orbital speed — this is the whole content of the “helical solar system” picture, and it is a statement about frames, not new physics.</p>,
    limitations: (
      <ul>
        <li>Illustrative model, not an ephemeris: rounded mean elements, no mutual perturbations, all orbits share one reference plane apart from their inclination.</li>
        <li>The Sun's real motion is not a straight line in a single fixed direction relative to the ecliptic; the default tilt of 0° is a teaching choice.</li>
        <li>Body sizes are greatly exaggerated. Units: AU and years (1 AU/yr ≈ {fmt(KM_S_PER_AU_YR, 4)} km/s).</li>
        <li>Animation uses elapsed time; each frame's step is clamped to {0.1} s of wall time, so switching tabs never causes a jump.</li>
      </ul>
    ),
  };

  const measurements = (
    <>
      <Callout tone="info" title="Illustrative model">Rounded mean orbital elements; positions are computed analytically from t (deterministic), not integrated.</Callout>
      <Readout
        title={`${focus.name} at t = ${fmt(t, 3)} yr`}
        copyAll={`t=${fmtPlain(t)} local=(${fmtPlain(rl.x)},${fmtPlain(rl.y)},${fmtPlain(rl.z)}) translated=(${fmtPlain(rt.x)},${fmtPlain(rt.y)},${fmtPlain(rt.z)})`}
        rows={[
          { label: 'time', value: `${fmt(t, 3)} yr · ${fmt(t * 365.25, 1)} d` },
          { label: 'r local (AU)', value: fmtV(rl) },
          { label: '|r local|', value: `${fmt(norm(rl), 4)} AU` },
          { label: 'r translated (AU)', value: fmtV(rt) },
          { label: 'Sun position', value: fmtV(sun) },
          { label: 'speed (local)', value: `${fmt(norm(vl), 3)} AU/yr · ${fmt(norm(vl) * KM_S_PER_AU_YR, 2)} km/s` },
          { label: 'speed (translated)', value: `${fmt(norm(vt), 3)} AU/yr · ${fmt(norm(vt) * KM_S_PER_AU_YR, 2)} km/s` },
          { label: 'angular speed ω', value: `${fmt(omega, 4)} rad/yr` },
          { label: 'period T', value: `${fmt(focus.period, 4)} yr` },
          { label: 'pitch v·T', value: `${fmt(v.vSun * focus.period, 4)} AU` },
        ]}
      />
      <Readout
        title="Consistency checks"
        rows={[
          { label: '|r_frame − r_local − r_☉|', value: diff.toExponential(1), tone: diff < 1e-9 ? 'ok' : 'error', hint: 'Frames differ only by the Sun displacement' },
          { label: 'v = 0 ⇒ frames coincide', value: v.vSun === 0 ? '✓ active' : `differ by ${fmt(Math.abs(sun.x), 3)} AU`, tone: v.vSun === 0 ? 'ok' : 'default' },
          { label: "Kepler's 3rd law T² / a³", value: fmt((focus.period * focus.period) / Math.pow(focus.a, 3), 4), tone: Math.abs((focus.period * focus.period) / Math.pow(focus.a, 3) - 1) < 1e-9 ? 'ok' : 'warn', hint: '= 1 in solar units (yr, AU)' },
        ]}
      />
      {Math.abs(v.rate) < 1e-9 && <Callout tone="warn">Orbit rate k = 0: the orbits are frozen, so the translated paths are straight lines.</Callout>}
      {v.rate < 0 && <Callout>k &lt; 0: orbital motion is reversed (clockwise seen from +Z axis of the orbit plane).</Callout>}
    </>
  );

  const controls = (
    <>
      <Section title="View">
        <Segmented value={v.view} options={[{ value: 'split', label: 'Compare' }, { value: 'local', label: 'Sun-locked' }, { value: 'translated', label: 'Translated' }]} onChange={(view) => set({ view })} />
        <Toggle label="Camera follows the Sun (translated frame)" checked={v.follow} onChange={(follow) => set({ follow })} />
      </Section>
      <Section title="Frame">
        <Slider label="Sun speed v" value={v.vSun} min={0} max={10} step={0.1} unit="AU/yr" onChange={(vSun) => set({ vSun })} defaultValue={2.5} tip="Speed of the Sun along +X in the translated frame" testId="slider-vsun" />
        <Slider label="Orbit rate k" value={v.rate} min={-2} max={2} step={0.05} unit="×" onChange={(rate) => set({ rate })} defaultValue={1} tip="Multiplies every angular speed: 0 freezes, negative reverses" />
        <Slider label="Tilt α" value={v.tilt} min={0} max={90} step={1} unit="°" onChange={(tilt) => set({ tilt })} defaultValue={0} tip="Angle between the orbit-plane normal and the direction of travel" />
      </Section>
      <Section title="Planet elements">
        <Select label="Planet" value={String(v.focus) as '0'} options={planets.map((p, i) => ({ value: String(i) as '0', label: p.name }))} onChange={(f) => set({ focus: Number(f) })} />
        <Toggle label={`Show ${focus.name}`} checked={edit.visible} onChange={(visible) => setPlanet({ visible })} />
        <Slider label="Semi-major axis a" value={edit.a} min={0.2} max={4} step={0.01} unit="AU" onChange={(a) => setPlanet({ a })} defaultValue={DEFAULT_EDITS[v.focus].a} />
        <Slider label="Eccentricity e" value={edit.e} min={0} max={0.9} step={0.005} onChange={(e) => setPlanet({ e })} defaultValue={DEFAULT_EDITS[v.focus].e} tip="0 = circle; Sun stays at a focus of the ellipse" />
        <Toggle label="Period from Kepler's 3rd law (T = a^1.5)" checked={v.kepler} onChange={(kepler) => set({ kepler })} />
        <Slider label="Period T" value={v.kepler ? focus.period : edit.period} min={0.05} max={10} step={0.01} unit="yr" onChange={(period) => setPlanet({ period })} disabled={v.kepler} defaultValue={DEFAULT_EDITS[v.focus].period} />
        <Slider label="Phase M₀" value={edit.phase} min={-Math.PI} max={Math.PI} step={0.01} unit="rad" onChange={(phase) => setPlanet({ phase })} defaultValue={DEFAULT_EDITS[v.focus].phase} />
        <Slider label="Inclination i" value={edit.inclination} min={-30} max={30} step={0.1} unit="°" onChange={(inclination) => setPlanet({ inclination })} defaultValue={DEFAULT_EDITS[v.focus].inclination} />
      </Section>
      <Section title="Trails & display">
        <Slider label="Trail length" value={v.trail} min={0.1} max={10} step={0.1} unit="yr" onChange={(trail) => set({ trail })} defaultValue={2} disabled={v.persist} />
        <Toggle label="Persistent trails (since last clear)" checked={v.persist} onChange={(persist) => set({ persist })} />
        <ButtonRow>
          <button className="btn btn--small" onClick={() => setTrailFrom(orbitClock.getState().time)} data-testid="clear-trails">Clear trails</button>
        </ButtonRow>
        <Toggle label="Local orbit paths" checked={v.orbits} onChange={(orbits) => set({ orbits })} />
        <Toggle label="Planet trails" checked={v.trails} onChange={(trails) => set({ trails })} />
        <Toggle label="Sun path" checked={v.sunTrail} onChange={(sunTrail) => set({ sunTrail })} />
        <Toggle label="Radius vector (selected planet)" checked={v.radius} onChange={(radius) => set({ radius })} />
        <Toggle label="Velocity vectors" checked={v.velocity} onChange={(velocity) => set({ velocity })} />
        <Toggle label="Labels" checked={v.labels} onChange={(labels) => set({ labels })} />
        <Toggle label="Reference grid" checked={v.grid} onChange={(grid) => set({ grid })} />
      </Section>
    </>
  );

  return (
    <ModuleLayout
      id="planetary"
      title="Planetary Motion"
      subtitle="One orbit, two reference frames: closed ellipses or open helices."
      equation={{ tex: `\\mathbf r(t) = \\big(${texTrim(v.vSun, 2)}\\,t,\\ R\\cos\\omega t,\\ R\\sin\\omega t\\big)`, plain: `r(t) = (${fmtPlain(v.vSun, 4)}*t, R*cos(w*t), R*sin(w*t))` }}
      assumptions={['AU, years', 'X = direction of travel', `tilt ${fmt(v.tilt, 0)}°`, 'illustrative model', 'not to scale']}
      controls={controls}
      stage={stage}
      presets={ORBIT_CAMERA}
      playback={{ clock: orbitClock, stepSize: 1 / 52, label: 't =', unit: 'yr', format: (x) => x.toFixed(2), speeds: [0.1, 0.25, 0.5, 1, 2, 4] }}
      measurements={measurements}
      learn={<LearningPanel content={learn} />}
      onReset={() => {
        orbitParams.reset();
        orbitClock.getState().reset();
        setTrailFrom(0);
        useCameraStore.getState().requestReset();
      }}
      exportCsv={() => {
        const n = 401;
        const t1 = Math.max(t, 0.01);
        const L = sampleTrajectory((s) => localPosition(focus, fp, s), 0, t1, n);
        const T = sampleTrajectory((s) => translatedPosition(focus, fp, s), 0, t1, n);
        const rows: number[][] = [];
        for (let i = 0; i < n; i++) rows.push([(t1 * i) / (n - 1), L[i * 3], L[i * 3 + 1], L[i * 3 + 2], T[i * 3], T[i * 3 + 1], T[i * 3 + 2]]);
        return { filename: `${focus.id}_trajectory.csv`, header: ['t_yr', 'local_x', 'local_y', 'local_z', 'frame_x', 'frame_y', 'frame_z'], rows, notes: [`${focus.name}: a=${focus.a} AU, e=${focus.e}, T=${focus.period} yr; v_sun=${v.vSun} AU/yr, tilt=${v.tilt} deg, k=${v.rate}`] };
      }}
    />
  );
}
