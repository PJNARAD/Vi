import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Eye, MousePointerClick, RotateCcw, Scan } from 'lucide-react';
import { Feedback, ModeDescription, ModeSegmented, SimNote, SimStage, type SimProps } from './shared';

interface SceneItem {
  id: string;
  name: string;
  side: 'left' | 'right';
  x: number;
  y: number;
}

const ITEMS: SceneItem[] = [
  { id: 'cup', name: 'Cup', side: 'left', x: 66, y: 96 },
  { id: 'book', name: 'Book', side: 'left', x: 150, y: 150 },
  { id: 'keys', name: 'Keys', side: 'left', x: 60, y: 178 },
  { id: 'phone', name: 'Phone', side: 'right', x: 336, y: 96 },
  { id: 'pen', name: 'Pen', side: 'right', x: 258, y: 152 },
  { id: 'glasses', name: 'Glasses', side: 'right', x: 344, y: 178 },
];

function ItemShape({ item }: { item: SceneItem }) {
  const { id, x, y } = item;
  if (id === 'cup')
    return (
      <g>
        <path d={`M${x - 13} ${y - 16} h26 l-4 30 h-18 z`} fill="#d8dde7" />
        <path d={`M${x + 13} ${y - 10} a8 8 0 0 1 0 16`} fill="none" stroke="#d8dde7" strokeWidth={4} />
      </g>
    );
  if (id === 'book')
    return (
      <g>
        <rect x={x - 24} y={y - 16} width={48} height={32} rx={3} fill="#4f7fd1" />
        <rect x={x - 24} y={y - 16} width={10} height={32} rx={3} fill="#3a5fa3" />
      </g>
    );
  if (id === 'keys')
    return (
      <g stroke="#e6b84f" strokeWidth={4} fill="none" strokeLinecap="round">
        <circle cx={x - 8} cy={y - 6} r={9} />
        <path d={`M${x - 1} ${y} L${x + 18} ${y + 14}`} />
        <path d={`M${x + 12} ${y + 9} l-6 6`} />
      </g>
    );
  if (id === 'phone')
    return (
      <g>
        <rect x={x - 13} y={y - 22} width={26} height={44} rx={5} fill="#2c3444" stroke="#8fa3bd" strokeWidth={2} />
        <rect x={x - 9} y={y - 16} width={18} height={26} rx={2} fill="#59b7c9" opacity={0.7} />
      </g>
    );
  if (id === 'pen')
    return (
      <g>
        <rect x={x - 26} y={y - 4} width={52} height={8} rx={4} fill="#e8e2d4" transform={`rotate(-18 ${x} ${y})`} />
        <path d={`M${x + 22} ${y - 8} l10 3 l-10 4 z`} fill="#59b7c9" transform={`rotate(-18 ${x} ${y})`} />
      </g>
    );
  return (
    <g stroke="#9fb4cc" strokeWidth={4} fill="none">
      <circle cx={x - 12} cy={y} r={11} />
      <circle cx={x + 12} cy={y} r={11} />
      <path d={`M${x - 1} ${y} h2`} />
    </g>
  );
}

/**
 * Hemispatial neglect demonstration.
 * The scene is rendered identically on both sides — nothing on the left is
 * blurred or hidden. What changes is the modelled *attention* scan: which
 * items get registered without deliberate effort. Direct cues always work,
 * which is the key educational point: attention ≠ vision.
 */
export function SpatialAttentionSim({ sim, modeId, setMode }: SimProps) {
  const affected = modeId === 'affected';
  const [sub, setSub] = useState<'scene' | 'extinction' | 'bisect'>('scene');
  const [found, setFound] = useState<Set<string>>(() => new Set());
  const [scanning, setScanning] = useState(false);
  const [scanDone, setScanDone] = useState(false);
  const [cued, setCued] = useState(false);
  const [flash, setFlash] = useState<'left' | 'right' | 'both' | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [bisectAt, setBisectAt] = useState<number | null>(null);
  const bisectRef = useRef<HTMLDivElement>(null);

  const resetScene = () => {
    setFound(new Set());
    setScanDone(false);
    setCued(false);
    setScanning(false);
  };

  const runScan = () => {
    if (scanning) return;
    resetScene();
    setScanning(true);
    const order = affected
      ? ITEMS.filter(i => i.side === 'right').map(i => i.id)
      : ['cup', 'phone', 'book', 'pen', 'keys', 'glasses'];
    order.forEach((id, idx) => {
      window.setTimeout(() => {
        setFound(prev => new Set(prev).add(id));
        if (idx === order.length - 1) {
          setScanning(false);
          setScanDone(true);
        }
      }, 350 * (idx + 1));
    });
  };

  const registerFlash = (kind: 'left' | 'right' | 'both') => {
    setFlash(kind);
    window.setTimeout(() => setFlash(null), 650);
    const line =
      kind === 'left'
        ? 'Left stimulus alone → registered ✓ (primary vision intact)'
        : kind === 'right'
          ? 'Right stimulus alone → registered ✓'
          : affected
            ? 'Both at once → right registered, left missed — extinction when stimuli compete'
            : 'Both at once → both registered ✓';
    setLog(prev => [line, ...prev].slice(0, 5));
  };

  const onBisect = (e: ReactPointerEvent<HTMLDivElement>) => {
    const rect = bisectRef.current?.getBoundingClientRect();
    if (!rect) return;
    setBisectAt(Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width)));
  };

  const typical = 0.66;
  const accurate = bisectAt !== null && Math.abs(bisectAt - 0.5) < 0.05;

  return (
    <SimStage title={sim.title}>
      <ModeSegmented modes={sim.modes} value={modeId} onChange={setMode} ariaLabel="Attention mode" />
      <ModeDescription modes={sim.modes} value={modeId} />

      <div className="sim-taskbar" role="tablist" aria-label="Attention tasks">
        <button type="button" role="tab" aria-selected={sub === 'scene'} className={sub === 'scene' ? 'is-active' : ''} onClick={() => setSub('scene')}>
          Scene exploration
        </button>
        <button type="button" role="tab" aria-selected={sub === 'extinction'} className={sub === 'extinction' ? 'is-active' : ''} onClick={() => setSub('extinction')}>
          Competition (extinction)
        </button>
        <button type="button" role="tab" aria-selected={sub === 'bisect'} className={sub === 'bisect' ? 'is-active' : ''} onClick={() => setSub('bisect')}>
          Line bisection
        </button>
      </div>

      {sub === 'scene' && (
        <>
          <div className="sim-scene">
            <svg viewBox="0 0 400 240" role="img" aria-label="A desk scene with objects on both the left and right side">
              <rect x="0" y="0" width="400" height="240" fill="#0e131c" />
              <rect x="14" y="58" width="372" height="164" rx="10" fill="#161d29" stroke="rgba(255,255,255,.08)" />
              <line x1="200" y1="58" x2="200" y2="222" stroke="rgba(255,255,255,.07)" strokeDasharray="5 7" />
              <text x="66" y="46" fill="#7d8899" fontSize="11" textAnchor="middle" fontFamily="monospace">
                LEFT
              </text>
              <text x="334" y="46" fill="#7d8899" fontSize="11" textAnchor="middle" fontFamily="monospace">
                RIGHT
              </text>
              {affected && (
                <ellipse cx="308" cy="140" rx="120" ry="104" fill="rgba(0,213,232,.10)" />
              )}
              {ITEMS.map(item => (
                <g
                  key={item.id}
                  onClick={() => setFound(prev => new Set(prev).add(item.id))}
                  style={{ cursor: 'pointer' }}
                  opacity={found.has(item.id) ? 1 : 0.96}
                >
                  <ItemShape item={item} />
                  {found.has(item.id) && (
                    <circle cx={item.x} cy={item.y} r={26} fill="none" stroke="#55d6a5" strokeWidth={2} strokeDasharray="4 5" />
                  )}
                </g>
              ))}
              {affected && (
                <text x="308" y="232" fill="#00d5e8" fontSize="9.5" textAnchor="middle" fontFamily="monospace">
                  modelled attention bias (illustrative — the left side is fully drawn)
                </text>
              )}
            </svg>
          </div>

          <div className="brain-actions">
            <button type="button" className="btn btn--small" onClick={runScan} disabled={scanning} data-testid="sim-scan">
              <Scan size={13} /> {scanning ? 'Scanning…' : 'Scan the scene spontaneously'}
            </button>
            <button
              type="button"
              className="btn btn--small btn--ghost"
              onClick={() => {
                setCued(true);
                setFound(new Set(ITEMS.map(i => i.id)));
              }}
              data-testid="sim-look-left"
            >
              <Eye size={13} /> Deliberately look LEFT
            </button>
            <button type="button" className="btn btn--small btn--ghost" onClick={resetScene}>
              <RotateCcw size={12} /> Reset
            </button>
          </div>

          <div className="sim-checklist" aria-label="Objects registered">
            {ITEMS.map(i => (
              <span key={i.id} className={found.has(i.id) ? 'is-found' : ''}>
                {found.has(i.id) ? '✓ ' : '· '}
                {i.name} ({i.side})
              </span>
            ))}
          </div>

          {scanDone && !affected && (
            <Feedback tone="ok">Both sides were explored — balanced spatial attention registers the whole scene.</Feedback>
          )}
          {scanDone && affected && !cued && (
            <Feedback tone="warn">
              The spontaneous scan covered the right side only — the cup, book and keys were never registered, even though they are drawn
              with identical clarity. Nothing on the left is blurred: attention, not eyesight, skipped them. Now try the cue above.
            </Feedback>
          )}
          {cued && (
            <Feedback tone="ok">
              Every left-side object is now identified perfectly — deliberate cueing recruits intact vision. That is why neglect is an
              attention disorder, not blindness: awareness and sensation can be fully dissociated.
            </Feedback>
          )}
          <SimNote>Click any object directly to register it — direct fixation works even in the affected profile.</SimNote>
        </>
      )}

      {sub === 'extinction' && (
        <>
          <SimNote>
            Single stimuli are noticed on both sides. When two appear at once, competition can make the contralesional one disappear from
            awareness — with primary sensation still intact.
          </SimNote>
          <div className="sim-extinction">
            <button type="button" className={`sim-flash ${flash === 'left' ? 'is-active' : ''}`} onClick={() => registerFlash('left')} data-testid="sim-flash-left">
              Show LEFT only
            </button>
            <button type="button" className={`sim-flash ${flash === 'right' ? 'is-active' : ''}`} onClick={() => registerFlash('right')}>
              Show RIGHT only
            </button>
            <button type="button" className={`sim-flash ${flash === 'both' ? 'is-active' : ''}`} onClick={() => registerFlash('both')} data-testid="sim-flash-both">
              Show BOTH at once
            </button>
          </div>
          <div className="sim-scene" style={{ minHeight: 96 }}>
            <svg viewBox="0 0 400 96" role="img" aria-label="Two stimulus boxes, left and right">
              <rect x="30" y="22" width="130" height="52" rx="8" fill={flash === 'left' || flash === 'both' ? '#1c3a44' : '#141a26'} stroke={flash === 'left' || flash === 'both' ? '#00d5e8' : 'rgba(255,255,255,.1)'} strokeWidth={2} />
              <rect x="240" y="22" width="130" height="52" rx="8" fill={flash === 'right' || flash === 'both' ? '#1c3a44' : '#141a26'} stroke={flash === 'right' || flash === 'both' ? '#00d5e8' : 'rgba(255,255,255,.1)'} strokeWidth={2} />
              <text x="95" y="53" fill="#a8b2c1" fontSize="13" textAnchor="middle">★</text>
              <text x="305" y="53" fill="#a8b2c1" fontSize="13" textAnchor="middle">◆</text>
            </svg>
          </div>
          {log.length > 0 && (
            <div className="sim-output" data-testid="sim-extinction-log">
              {log.map((line, i) => (
                <div key={i} style={{ fontSize: 11.5, color: i === 0 ? 'var(--text)' : 'var(--text-3)' }}>
                  {line}
                </div>
              ))}
            </div>
          )}
          <Feedback tone="info">
            Extinction is a competitive-attention phenomenon: the left stimulus is detectable alone but loses the rivalry when the right side
            competes. It demonstrates intact sensation with biased awareness.
          </Feedback>
        </>
      )}

      {sub === 'bisect' && (
        <>
          <SimNote>Click where you think the exact middle of the line is.</SimNote>
          <div className="sim-bisect" ref={bisectRef} onPointerDown={onBisect} data-testid="sim-bisect">
            <div className="sim-bisect__line">
              {bisectAt !== null && (
                <span className="sim-bisect__marker" style={{ left: `${bisectAt * 100}%` }}>
                  <span className="sim-bisect__label">your click</span>
                </span>
              )}
              {affected && (
                <span className="sim-bisect__marker is-typical" style={{ left: `${typical * 100}%` }}>
                  <span className="sim-bisect__label">typical neglect bisect</span>
                </span>
              )}
            </div>
          </div>
          {bisectAt !== null && (
            <Feedback tone={accurate ? 'ok' : 'warn'}>
              {accurate
                ? 'Your click was accurate. The simulation never alters your own perception — instead it shows the pattern clinicians measure: in left neglect, bisected lines land systematically right of centre (cyan marker) because attention is pulled toward the right side of space.'
                : `Your click landed ${bisectAt > 0.5 ? 'right' : 'left'} of centre. In left neglect the error is reliably rightward — the attentional centre of gravity shifts away from the neglected side.`}
            </Feedback>
          )}
        </>
      )}

      <div className="callout" style={{ marginBottom: 0 }}>
        <strong>
          <MousePointerClick size={12} style={{ verticalAlign: -2 }} /> Attention ≠ vision
        </strong>
        The scene never changes between modes — only which items get registered without deliberate effort. Real neglect also affects
        listening, touch and even imagined space, and can follow right-hemisphere TPJ, inferior frontal and SLF II injury.
      </div>
      <SimNote>
        Illustrative demonstration — one possible presentation. Experiences vary between individuals; this simulation simplifies a complex
        neurological condition and is never a diagnostic tool.
      </SimNote>
    </SimStage>
  );
}
