/**
 * Small Web Audio synthesizer for the auditory-agnosia demonstration.
 * All sounds are generated procedurally — no audio files, no external assets.
 * AudioContext is created lazily on the first user gesture.
 */

export type SoundId =
  | 'ring'
  | 'rain'
  | 'knock'
  | 'siren'
  | 'doorbell'
  | 'applause'
  | 'syllables'
  | 'melody'
  | 'melody-scrambled';

export interface SoundSpec {
  id: SoundId;
  /** Human label for quizzes. */
  label: string;
  domain: 'environmental' | 'speech' | 'music';
  loudness: 'soft' | 'loud';
  pitch: 'low' | 'high';
}

export const SOUND_LIBRARY: SoundSpec[] = [
  { id: 'ring', label: 'Telephone ringing', domain: 'environmental', loudness: 'loud', pitch: 'high' },
  { id: 'rain', label: 'Rain on a window', domain: 'environmental', loudness: 'soft', pitch: 'high' },
  { id: 'knock', label: 'Knocking on a door', domain: 'environmental', loudness: 'loud', pitch: 'low' },
  { id: 'siren', label: 'Ambulance siren', domain: 'environmental', loudness: 'loud', pitch: 'high' },
  { id: 'doorbell', label: 'Doorbell ding-dong', domain: 'environmental', loudness: 'soft', pitch: 'low' },
  { id: 'applause', label: 'Audience applause', domain: 'environmental', loudness: 'loud', pitch: 'high' },
  { id: 'syllables', label: 'Spoken syllables “ba-da-ga”', domain: 'speech', loudness: 'soft', pitch: 'high' },
  { id: 'melody', label: 'A short four-note tune', domain: 'music', loudness: 'soft', pitch: 'high' },
  { id: 'melody-scrambled', label: 'The same notes in a new order', domain: 'music', loudness: 'soft', pitch: 'high' },
];

export function soundsForDomain(domain: SoundSpec['domain']): SoundSpec[] {
  return SOUND_LIBRARY.filter(s => s.domain === domain);
}

let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  return ctx;
}

function noiseBuffer(ac: AudioContext, seconds: number): AudioBuffer {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function tone(
  ac: AudioContext,
  { freq, start, dur, type = 'sine', gain = 0.18, sweepTo }: { freq: number; start: number; dur: number; type?: OscillatorType; gain?: number; sweepTo?: number },
) {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (sweepTo) osc.frequency.linearRampToValueAtTime(sweepTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.03, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

function noise(ac: AudioContext, { start, dur, gain = 0.16, type = 'bandpass', freq = 1800, q = 0.8, sweepTo }: { start: number; dur: number; gain?: number; type?: BiquadFilterType; freq?: number; q?: number; sweepTo?: number }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, dur + 0.1);
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, start);
  filter.Q.value = q;
  if (sweepTo) filter.frequency.linearRampToValueAtTime(sweepTo, start + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(start);
  src.stop(start + dur + 0.1);
}

/** Play one synthesised sound. Returns false when audio is unavailable. */
export function playSound(id: SoundId): boolean {
  const ac = audioContext();
  if (!ac) return false;
  const t = ac.currentTime + 0.03;
  switch (id) {
    case 'ring': {
      // Classic dual-tone ring: 480/620 Hz, two bursts.
      for (let i = 0; i < 2; i++) {
        const s = t + i * 0.7;
        tone(ac, { freq: 480, start: s, dur: 0.4, type: 'triangle', gain: 0.14 });
        tone(ac, { freq: 620, start: s, dur: 0.4, type: 'triangle', gain: 0.12 });
      }
      return true;
    }
    case 'rain':
      noise(ac, { start: t, dur: 1.8, gain: 0.12, type: 'bandpass', freq: 2600, q: 0.5 });
      noise(ac, { start: t, dur: 1.8, gain: 0.06, type: 'highpass', freq: 5000 });
      return true;
    case 'knock':
      for (let i = 0; i < 3; i++) noise(ac, { start: t + i * 0.28, dur: 0.09, gain: 0.3, type: 'lowpass', freq: 900, q: 1 });
      return true;
    case 'siren':
      tone(ac, { freq: 700, start: t, dur: 1.6, type: 'sawtooth', gain: 0.1, sweepTo: 1250 });
      tone(ac, { freq: 1250, start: t + 1.6, dur: 1.4, type: 'sawtooth', gain: 0.1, sweepTo: 700 });
      return true;
    case 'doorbell':
      tone(ac, { freq: 660, start: t, dur: 0.55, type: 'sine', gain: 0.2 });
      tone(ac, { freq: 524, start: t + 0.5, dur: 0.8, type: 'sine', gain: 0.2 });
      return true;
    case 'applause': {
      for (let i = 0; i < 26; i++) {
        noise(ac, { start: t + Math.random() * 1.4, dur: 0.05, gain: 0.06 + Math.random() * 0.08, type: 'bandpass', freq: 1400 + Math.random() * 2200, q: 1.4 });
      }
      return true;
    }
    case 'syllables': {
      // Three formant-sweep syllables standing in for speech.
      const syllables = [520, 440, 380];
      syllables.forEach((f, i) => {
        const s = t + i * 0.34;
        tone(ac, { freq: f, start: s, dur: 0.26, type: 'sawtooth', gain: 0.12, sweepTo: f * 1.5 });
        tone(ac, { freq: f * 2.4, start: s, dur: 0.26, type: 'triangle', gain: 0.05, sweepTo: f * 3.1 });
      });
      return true;
    }
    case 'melody': {
      [523.25, 587.33, 659.25, 783.99].forEach((f, i) => tone(ac, { freq: f, start: t + i * 0.32, dur: 0.3, type: 'triangle', gain: 0.16 }));
      return true;
    }
    case 'melody-scrambled': {
      [659.25, 523.25, 783.99, 587.33].forEach((f, i) => tone(ac, { freq: f, start: t + i * 0.32, dur: 0.3, type: 'triangle', gain: 0.16 }));
      return true;
    }
    default:
      return false;
  }
}

/** Short distinct voice-profile motif used as a non-facial identity cue. */
export function playVoiceCue(pitch: number): boolean {
  const ac = audioContext();
  if (!ac) return false;
  const t = ac.currentTime + 0.03;
  const contour = [pitch, pitch * 1.12, pitch * 0.94, pitch * 1.05];
  contour.forEach((f, i) => tone(ac, { freq: f, start: t + i * 0.16, dur: 0.15, type: 'sawtooth', gain: 0.1 }));
  return true;
}
