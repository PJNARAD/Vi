/**
 * Original procedural SVG artwork for the perception simulations.
 * Everything is drawn from simple primitives — no external image assets.
 */
import type { CSSProperties, ReactNode } from 'react';

/* ------------------------------------------------------------------ faces */

export interface FaceFeatures {
  id: string;
  name: string;
  /** Fundamental frequency stand-in for the voice cue (Hz). */
  voicePitch: number;
  context: string;
  skin: string;
  hair: string;
  hairStyle: 'short' | 'long' | 'curly' | 'bald' | 'ponytail' | 'afro';
  glasses: boolean;
  beard: boolean;
  faceShape: 'oval' | 'round' | 'square';
  brow: 'straight' | 'arched';
}

export const FACES: FaceFeatures[] = [
  {
    id: 'ava', name: 'Ava', voicePitch: 210, context: 'Sits beside you in the morning lab session.',
    skin: '#e8b98f', hair: '#3a2417', hairStyle: 'long', glasses: false, beard: false, faceShape: 'oval', brow: 'arched',
  },
  {
    id: 'ben', name: 'Ben', voicePitch: 112, context: 'Your neighbour in the shared studio — always mentions the weather.',
    skin: '#c98b5f', hair: '#1d1a17', hairStyle: 'short', glasses: true, beard: true, faceShape: 'square', brow: 'straight',
  },
  {
    id: 'carla', name: 'Carla', voicePitch: 246, context: 'Runs the Thursday reading group you attend.',
    skin: '#8a5a3b', hair: '#241612', hairStyle: 'curly', glasses: false, beard: false, faceShape: 'round', brow: 'arched',
  },
  {
    id: 'diego', name: 'Diego', voicePitch: 128, context: 'Cooks at the cafe you visit on Tuesdays.',
    skin: '#d9a06b', hair: '#2b1d12', hairStyle: 'ponytail', glasses: false, beard: true, faceShape: 'oval', brow: 'straight',
  },
  {
    id: 'elena', name: 'Elena', voicePitch: 198, context: 'Cycles past your window at the same time each evening.',
    skin: '#f0cbb0', hair: '#8a6a2f', hairStyle: 'bald', glasses: true, beard: false, faceShape: 'round', brow: 'arched',
  },
  {
    id: 'farid', name: 'Farid', voicePitch: 104, context: 'The voice that calls your name at the bus stop each morning.',
    skin: '#b57b4e', hair: '#141210', hairStyle: 'afro', glasses: false, beard: true, faceShape: 'square', brow: 'straight',
  },
];

export function faceById(id: string): FaceFeatures {
  return FACES.find(f => f.id === id) ?? FACES[0];
}

export function FaceSvg({ face, size = 132, title }: { face: FaceFeatures; size?: number; title?: string }) {
  const { skin, hair, hairStyle, glasses, beard, faceShape, brow } = face;
  const w = size;
  const h = size;
  const cx = 60;
  const faceProps =
    faceShape === 'oval'
      ? { cx, cy: 62, rx: 34, ry: 42 }
      : faceShape === 'round'
        ? { cx, cy: 62, rx: 37, ry: 38 }
        : { cx, cy: 62, rx: 35, ry: 40 };

  const hairBack: ReactNode =
    hairStyle === 'long' ? (
      <path d="M22 58 Q20 110 34 118 L86 118 Q100 110 98 58 Q96 24 60 20 Q24 24 22 58 Z" fill={hair} />
    ) : hairStyle === 'afro' ? (
      <circle cx={cx} cy={44} r={42} fill={hair} />
    ) : hairStyle === 'curly' ? (
      <g fill={hair}>
        <circle cx={30} cy={40} r={16} />
        <circle cx={48} cy={26} r={18} />
        <circle cx={70} cy={26} r={18} />
        <circle cx={88} cy={42} r={16} />
        <circle cx={60} cy={30} r={18} />
      </g>
    ) : null;

  const hairFront: ReactNode =
    hairStyle === 'bald' ? null : hairStyle === 'short' ? (
      <path d="M24 58 Q24 24 60 22 Q96 24 96 58 Q88 38 60 36 Q32 38 24 58 Z" fill={hair} />
    ) : hairStyle === 'ponytail' ? (
      <path d="M24 58 Q24 24 60 22 Q96 24 96 56 Q84 36 60 36 Q34 36 24 58 Z" fill={hair} />
    ) : hairStyle === 'long' ? (
      <path d="M23 56 Q26 24 60 22 Q94 24 97 56 Q86 36 60 36 Q34 36 23 56 Z" fill={hair} />
    ) : (
      <path d="M26 54 Q28 26 60 24 Q92 26 94 54 Q84 38 60 38 Q36 38 26 54 Z" fill={hair} />
    );

  return (
    <svg viewBox="0 0 120 130" width={w} height={h} role="img" aria-label={title ?? `Illustrated face of ${face.name}`}>
      {hairBack}
      <ellipse {...faceProps} fill={skin} />
      {/* ears */}
      <circle cx={25} cy={64} r={7} fill={skin} />
      <circle cx={95} cy={64} r={7} fill={skin} />
      {/* brows */}
      <path
        d={brow === 'arched' ? 'M38 52 Q46 46 54 51' : 'M38 50 L54 51'}
        stroke="#2c2320" strokeWidth={3} fill="none" strokeLinecap="round"
      />
      <path
        d={brow === 'arched' ? 'M66 51 Q74 46 82 52' : 'M66 51 L82 50'}
        stroke="#2c2320" strokeWidth={3} fill="none" strokeLinecap="round"
      />
      {/* eyes */}
      <ellipse cx={46} cy={60} rx={8} ry={6} fill="#fff" />
      <ellipse cx={74} cy={60} rx={8} ry={6} fill="#fff" />
      <circle cx={46} cy={60} r={3.4} fill="#33475c" />
      <circle cx={74} cy={60} r={3.4} fill="#33475c" />
      {/* nose */}
      <path d="M60 64 Q56 74 60 76 Q64 74 62 70" stroke="#a9764f" strokeWidth={2.4} fill="none" strokeLinecap="round" opacity={0.75} />
      {/* mouth */}
      <path d="M48 88 Q60 96 72 88" stroke="#8c4a44" strokeWidth={3} fill="none" strokeLinecap="round" />
      {beard && (
        <path d="M28 70 Q30 104 60 108 Q90 104 92 70 Q86 96 60 98 Q34 96 28 70 Z" fill={hair} opacity={0.92} />
      )}
      {glasses && (
        <g stroke="#20242c" strokeWidth={3} fill="rgba(255,255,255,0.14)">
          <circle cx={46} cy={60} r={12} />
          <circle cx={74} cy={60} r={12} />
          <path d="M58 60 H62" />
          <path d="M34 58 L25 56 M86 58 L95 56" fill="none" />
        </g>
      )}
      {hairFront}
    </svg>
  );
}

/* ---------------------------------------------------------------- objects */

export type ObjectArtId = 'keys' | 'padlock' | 'whistle' | 'watch' | 'umbrella' | 'scissors';

export const OBJECTS: { id: ObjectArtId; name: string; use: string }[] = [
  { id: 'keys', name: 'Keys', use: 'They unlock a door.' },
  { id: 'padlock', name: 'Padlock', use: 'It fastens a gate shut.' },
  { id: 'whistle', name: 'Whistle', use: 'It makes a sharp alerting sound.' },
  { id: 'watch', name: 'Wristwatch', use: 'It tells the time on your wrist.' },
  { id: 'umbrella', name: 'Umbrella', use: 'It shelters you from rain.' },
  { id: 'scissors', name: 'Scissors', use: 'They cut paper and thread.' },
];

const OBJECT_PATHS: Record<ObjectArtId, string[]> = {
  keys: [
    'M28 50 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0',
    'M44 50 H92',
    'M74 50 V62',
    'M84 50 V58',
    'M34 44 a8 8 0 0 0 0 12',
  ],
  padlock: [
    'M34 46 v-8 a16 16 0 0 1 32 0 v8',
    'M26 46 h48 v34 a6 6 0 0 1 -6 6 h-36 a6 6 0 0 1 -6 -6 z',
    'M50 58 a5 5 0 1 1 0.01 0',
    'M50 63 v8',
  ],
  whistle: [
    'M24 44 h44 a14 14 0 0 1 0 28 h-44 a6 6 0 0 1 -6 -6 v-16 a6 6 0 0 1 6 -6 z',
    'M40 44 v10',
    'M78 50 a10 10 0 1 0 0.01 0',
    'M88 58 l8 6',
  ],
  watch: [
    'M60 20 a30 30 0 1 1 -0.01 0',
    'M42 24 l4 -14 h28 l4 14',
    'M42 96 l4 -14 h28 l4 14',
    'M60 38 V58 L74 66',
  ],
  umbrella: [
    'M16 56 a44 36 0 0 1 88 0 z',
    'M16 56 q11 -10 22 0 q11 -10 22 0 q11 -10 22 0 q11 -10 22 0',
    'M60 56 v34 a10 10 0 0 1 -20 0',
    'M60 20 v-6',
  ],
  scissors: [
    'M30 20 L66 66',
    'M90 20 L54 66',
    'M66 66 a12 12 0 1 1 -0.01 0',
    'M54 66 a12 12 0 1 1 -0.01 0',
    'M40 40 L80 40',
  ],
};

const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Line drawing of a familiar object.
 * `grouping` (0…1) illustrates perceptual organisation: at 1 the contours form a
 * stable whole; below 1 the same local segments drift apart and break into
 * fragments — a metaphor for apperceptive shape-assembly difficulty, not blurred
 * eyesight. Local edges stay perfectly sharp at every level.
 */
export function ObjectArt({
  id,
  size = 150,
  grouping = 1,
  color = '#cfd8e6',
  strokeWidth = 4,
}: {
  id: ObjectArtId;
  size?: number;
  grouping?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const paths = OBJECT_PATHS[id];
  const drift = 1 - Math.max(0, Math.min(1, grouping));
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`${id} line drawing`}>
      <g fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d, i) => {
          const r1 = hash(i + id.length);
          const r2 = hash(i * 3 + 7);
          const dx = (r1 - 0.5) * 26 * drift;
          const dy = (r2 - 0.5) * 26 * drift;
          const rot = (r1 - 0.5) * 40 * drift;
          return (
            <path
              key={i}
              d={d}
              transform={`translate(${dx} ${dy}) rotate(${rot} 60 60)`}
              strokeDasharray={drift > 0.02 ? `${18 + r1 * 14} ${6 + r2 * 8}` : undefined}
              opacity={drift > 0.6 ? 0.9 : 1}
            />
          );
        })}
      </g>
    </svg>
  );
}

/* --------------------------------------------------------- memory glyphs */

export type GlyphId = 'apple' | 'book' | 'cup' | 'key' | 'sun' | 'fish';

export const GLYPHS: { id: GlyphId; label: string }[] = [
  { id: 'apple', label: 'apple' },
  { id: 'book', label: 'book' },
  { id: 'cup', label: 'cup' },
  { id: 'key', label: 'key' },
  { id: 'sun', label: 'sun' },
  { id: 'fish', label: 'fish' },
];

export function GlyphSvg({ id, size = 56 }: { id: GlyphId; size?: number }) {
  const common: CSSProperties = { display: 'block' };
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={common} role="img" aria-label={id}>
      {id === 'apple' && (
        <g fill="#e2635f">
          <path d="M32 14 c8 -8 24 -6 26 8 c2 14 -10 30 -18 32 c-3 1 -4 1 -8 0 c-8 -2 -20 -18 -18 -32 c2 -14 18 -16 26 -8 z" />
          <path d="M32 14 q2 -8 10 -10" stroke="#5b8f4a" strokeWidth={4} fill="none" strokeLinecap="round" />
          <path d="M33 12 q8 -4 12 2 q-8 4 -12 -2 z" fill="#5b8f4a" />
        </g>
      )}
      {id === 'book' && (
        <g>
          <path d="M10 14 h18 a6 6 0 0 1 6 6 v30 a6 6 0 0 0 -6 -6 h-18 z" fill="#4f7fd1" />
          <path d="M54 14 h-18 a6 6 0 0 0 -6 6 v30 a6 6 0 0 1 6 -6 h18 z" fill="#6ea0e8" />
          <path d="M10 14 v30 M54 14 v30" stroke="#1c2634" strokeWidth={3} />
        </g>
      )}
      {id === 'cup' && (
        <g fill="#e8e2d4">
          <path d="M16 18 h30 l-4 30 a6 6 0 0 1 -6 5 h-10 a6 6 0 0 1 -6 -5 z" />
          <path d="M46 24 a9 9 0 0 1 0 18" fill="none" stroke="#e8e2d4" strokeWidth={5} />
          <path d="M20 12 q6 -6 12 0 q6 -6 12 0" stroke="#8fb7d8" strokeWidth={3} fill="none" />
        </g>
      )}
      {id === 'key' && (
        <g stroke="#e6b84f" strokeWidth={5} fill="none" strokeLinecap="round">
          <circle cx={22} cy={26} r={12} />
          <path d="M31 35 L54 54" />
          <path d="M46 47 l-7 7" />
          <path d="M52 52 l-6 6" />
        </g>
      )}
      {id === 'sun' && (
        <g>
          <circle cx={32} cy={32} r={13} fill="#f5b84b" />
          <g stroke="#f5b84b" strokeWidth={4} strokeLinecap="round">
            <path d="M32 8 v8 M32 48 v8 M8 32 h8 M48 32 h8 M15 15 l6 6 M43 43 l6 6 M49 15 l-6 6 M21 43 l-6 6" />
          </g>
        </g>
      )}
      {id === 'fish' && (
        <g fill="#59b7c9">
          <path d="M10 32 c10 -14 30 -14 40 0 c-10 14 -30 14 -40 0 z" />
          <path d="M50 32 l10 -10 v20 z" />
          <circle cx={22} cy={29} r={2.6} fill="#0d1420" />
        </g>
      )}
    </svg>
  );
}
