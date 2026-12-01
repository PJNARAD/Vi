import { useMemo, useRef, useState } from 'react';
import { Eye, Hand, RotateCcw } from 'lucide-react';
import { OBJECTS, ObjectArt } from './art';
import { ChoiceList, Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

const VB_W = 300;
const VB_H = 210;
const CELL = 15;

/** Analytic model of a key: only local samples are ever revealed to the finger. */
function sampleKey(x: number, y: number): { inside: boolean; region: 'shaft' | 'bow' | 'teeth' | null } {
  const inShaft = x >= 90 && x <= 236 && y >= 100 && y <= 114;
  const d = Math.hypot(x - 72, y - 107);
  const inBow = d <= 27 && d >= 13;
  const inTeeth = (x >= 192 && x <= 200 && y > 114 && y <= 134) || (x >= 212 && x <= 220 && y > 114 && y <= 127);
  const inside = inShaft || inBow || inTeeth;
  return { inside, region: inTeeth ? 'teeth' : inBow ? 'bow' : inShaft ? 'shaft' : null };
}

function isEdge(x: number, y: number): boolean {
  const c = sampleKey(x, y).inside;
  return (
    c !== sampleKey(x + 4, y).inside ||
    c !== sampleKey(x - 4, y).inside ||
    c !== sampleKey(x, y + 4).inside ||
    c !== sampleKey(x, y - 4).inside
  );
}

interface CellSample {
  x: number;
  y: number;
  inside: boolean;
  edge: boolean;
  region: 'shaft' | 'bow' | 'teeth' | null;
}

/**
 * Tactile agnosia demonstration.
 * The pad behaves like an eye-closed haptic exploration: only a small fingertip
 * area is sampled at a time, features accumulate, and identification follows —
 * unless touch-recognition access is modelled as affected, in which case vision
 * or the other hand restores identification immediately.
 */
export function TactileRecognitionSim({ sim, modeId, setMode }: SimProps) {
  const affected = modeId === 'affected';
  const [view, setView] = useState<'touch' | 'vision'>('touch');
  const [cells, setCells] = useState<Map<string, CellSample>>(() => new Map());
  const [trail, setTrail] = useState<[number, number][]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<'none' | 'eyes' | 'hand'>('none');
  const padRef = useRef<SVGSVGElement>(null);

  const record = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * VB_W;
    const y = ((clientY - rect.top) / rect.height) * VB_H;
    if (x < 0 || y < 0 || x > VB_W || y > VB_H) return;
    setTrail(t => (t.length > 260 ? t : [...t, [x, y] as [number, number]]));
    setCells(prev => {
      const next = new Map(prev);
      let changed = false;
      for (const [dx, dy] of [
        [0, 0],
        [CELL * 0.55, 0],
        [-CELL * 0.55, 0],
        [0, CELL * 0.55],
        [0, -CELL * 0.55],
      ]) {
        const cx = Math.floor((x + dx) / CELL);
        const cy = Math.floor((y + dy) / CELL);
        if (cx < 0 || cy < 0 || cx * CELL >= VB_W || cy * CELL >= VB_H) continue;
        const key = `${cx}:${cy}`;
        if (next.has(key)) continue;
        const sx = cx * CELL + CELL / 2;
        const sy = cy * CELL + CELL / 2;
        const s = sampleKey(sx, sy);
        next.set(key, { x: cx * CELL, y: cy * CELL, inside: s.inside, edge: s.inside ? isEdge(sx, sy) : false, region: s.region });
        changed = true;
      }
      return changed ? next : prev;
    });
  };

  const features = useMemo(() => {
    const list: string[] = [];
    const arr = [...cells.values()];
    if (!arr.length) return list;
    if (arr.some(c => c.inside)) list.push('hard, cool metal');
    if (arr.filter(c => c.edge).length >= 2) list.push('firm, defined edges');
    if (arr.some(c => c.region === 'shaft')) list.push('a flat shaft');
    if (arr.some(c => c.region === 'teeth')) list.push('small serrations');
    if (arr.some(c => c.region === 'bow')) list.push('a round loop at one end');
    return list;
  }, [cells]);

  const insideCount = [...cells.values()].filter(c => c.inside).length;
  const coverage = Math.round((cells.size / (VB_W * VB_H / (CELL * CELL))) * 100);
  const ready = features.length >= 3;
  const quizOptions = useMemo(
    () => ['keys', 'scissors', 'watch', 'padlock'].map(id => ({ id, label: OBJECTS.find(o => o.id === id)!.name })),
    [],
  );

  const reset = () => {
    setCells(new Map());
    setTrail([]);
    setPicked(null);
    setRevealed('none');
  };

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={setMode} ariaLabel="Touch processing mode" />
      <ModeDescription modes={sim.modes} value={modeId} />

      <div className="sim-taskbar">
        <button type="button" className={view === 'touch' ? 'is-active' : ''} onClick={() => setView('touch')}>
          <Hand size={12} style={{ verticalAlign: -2 }} /> Explore by touch (eyes closed)
        </button>
        <button type="button" className={view === 'vision' ? 'is-active' : ''} onClick={() => setView('vision')} data-testid="sim-touch-vision">
          <Eye size={12} style={{ verticalAlign: -2 }} /> Look with vision
        </button>
      </div>

      {view === 'vision' ? (
        <>
          <div className="sim-objrow">
            <figure className="sim-objcard is-target" style={{ margin: 0 }}>
              <ObjectArt id="keys" size={150} />
              <figcaption>Identified instantly by sight</figcaption>
            </figure>
          </div>
          <Feedback tone="ok">
            Vision delivers the whole configuration at once — the object is known immediately. This is why people with tactile agnosia
            identify the same item the moment they open their eyes (or hand it to the other side).
          </Feedback>
        </>
      ) : (
        <>
          <div className="sim-haptic">
            <div
              className="sim-hpad"
              onPointerMove={e => record(e.clientX, e.clientY)}
              onPointerDown={e => record(e.clientX, e.clientY)}
              data-testid="sim-haptic-pad"
            >
              <svg
                ref={padRef}
                viewBox={`0 0 ${VB_W} ${VB_H}`}
                preserveAspectRatio="none"
                aria-label="Haptic exploration pad — drag to feel the hidden object"
              >
                {[...cells.values()].map(c => (
                  <rect
                    key={`${c.x}:${c.y}`}
                    x={c.x + 1}
                    y={c.y + 1}
                    width={CELL - 2}
                    height={CELL - 2}
                    rx={3}
                    fill={c.edge ? 'rgba(245,184,75,.85)' : c.inside ? 'rgba(143,163,189,.8)' : 'rgba(255,255,255,.07)'}
                    stroke={c.edge ? 'rgba(245,184,75,.35)' : 'transparent'}
                  />
                ))}
                {trail.length > 1 && (
                  <polyline
                    points={trail.map(p => p.join(',')).join(' ')}
                    fill="none"
                    stroke="rgba(0,213,232,.35)"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <span className="sim-hpad__hint">Drag your finger across the pad — only the fingertip area is sampled</span>
            </div>
            <div>
              <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
                Features gathered so far ({features.length}/5)
              </h4>
              <div className="sim-chips">
                {features.length === 0 && <span className="sim-chip sim-chip--pending">nothing touched yet</span>}
                {features.map(f => (
                  <span className="sim-chip" key={f}>
                    {f}
                  </span>
                ))}
                {['hard, cool metal', 'firm, defined edges', 'a flat shaft', 'small serrations', 'a round loop at one end']
                  .filter(f => !features.includes(f))
                  .map(f => (
                    <span className="sim-chip sim-chip--pending" key={f}>
                      ?
                    </span>
                  ))}
              </div>
              <SimNote>
                Coverage {coverage}% · local samples {cells.size} · interior contacts {insideCount}
              </SimNote>
              <SimNote>Elementary touch works: edges, temperature and material are all reportable — that is sensation, not recognition.</SimNote>
            </div>
          </div>

          {!ready && <SimNote>Explore a little more (at least three features) before identifying the object.</SimNote>}

          {ready && (
            <section aria-label="Object identification by touch">
              <h4 style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '.08em', margin: '4px 0' }}>
                What is in your hand?
              </h4>
              <ChoiceList
                options={quizOptions}
                selectedId={picked}
                correctId="keys"
                reveal={picked !== null && (!affected || revealed !== 'none')}
                disabled={picked !== null}
                onSelect={setPicked}
              />
              {picked && !affected && (
                <Feedback tone={picked === 'keys' ? 'ok' : 'warn'}>
                  {picked === 'keys'
                    ? 'Multi-finger exploration assembled a 3D shape that reached meaning — ordinary haptic recognition.'
                    : 'The features were there, but the shape did not assemble correctly — try exploring the ends of the object more.'}
                </Feedback>
              )}
              {picked && affected && revealed === 'none' && (
                <>
                  <Feedback tone="warn">
                    You can describe the object perfectly — “hard, cool metal, a flat shaft, serrations” — yet the object itself does not
                    name itself. Feature report is intact; recognition through touch is what fails. Two routes restore it:
                  </Feedback>
                  <div className="brain-actions">
                    <button type="button" className="btn btn--small" onClick={() => setRevealed('eyes')} data-testid="sim-touch-open-eyes">
                      <Eye size={13} /> Open your eyes
                    </button>
                    <button type="button" className="btn btn--small btn--ghost" onClick={() => setRevealed('hand')} data-testid="sim-touch-other-hand">
                      <Hand size={13} /> Pass it to the other hand
                    </button>
                  </div>
                </>
              )}
              {revealed !== 'none' && (
                <Feedback tone="ok">
                  <strong>Keys.</strong>{' '}
                  {revealed === 'eyes'
                    ? 'Vision identified it instantly — recognition by sight was never impaired.'
                    : 'The unaffected hand identified it immediately — the knowledge was always there; only this hand’s route to it was disrupted.'}
                </Feedback>
              )}
            </section>
          )}
        </>
      )}

      <div className="brain-actions">
        <button type="button" className="btn btn--small btn--ghost" onClick={reset}>
          <RotateCcw size={12} /> Clear exploration
        </button>
      </div>

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>Somatosensory route</strong>
        Skin &amp; proprioception → thalamus → postcentral gyrus (S1) → parietal operculum / supramarginal integration → temporal semantic
        memory. Damage anywhere along the association stages can interrupt touch-based recognition while elementary sensation survives.
      </div>
      <SimNote>
        Illustrative demonstration — a pointer cannot simulate real tactile sensation; the sampled cells are a schematic stand-in for local
        touch input. Experiences vary between individuals.
      </SimNote>
    </SimStage>
  );
}
