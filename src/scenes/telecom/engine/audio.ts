import { dtmfPair } from "./electronics";

/** User-gesture-only, short, gain-limited previews. No microphone access or real calls. */
export class TelecomAudio {
  private context: AudioContext | null = null;
  private nodes: OscillatorNode[] = [];
  private gains = new Set<GainNode>();
  private generation = 0;
  stop() {
    this.generation++;
    for (const node of this.nodes) {
      try {
        node.stop();
      } catch {
        /* already ended */
      }
      node.disconnect();
    }
    this.nodes = [];
    for (const gain of this.gains) gain.disconnect();
    this.gains.clear();
  }
  async play(
    key: string,
    volume = 0.035,
    low = true,
    high = true,
  ): Promise<boolean> {
    this.stop();
    const generation = this.generation;
    if (!low && !high) return true;
    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return false;
      this.context ??= new Ctor();
      const ac = this.context;
      if (ac.state === "suspended") await ac.resume();
      if (generation !== this.generation || ac !== this.context) return false;
      const gain = ac.createGain(),
        t = ac.currentTime;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(
        Math.min(0.08, Math.max(0, volume)) / 2,
        t + 0.008,
      );
      gain.gain.setValueAtTime(
        Math.min(0.08, Math.max(0, volume)) / 2,
        t + 0.16,
      );
      gain.gain.linearRampToValueAtTime(0, t + 0.18);
      gain.connect(ac.destination);
      this.gains.add(gain);
      let remaining = Number(low) + Number(high);
      dtmfPair(key).forEach((f, i) => {
        if (!(i === 0 ? low : high)) return;
        const osc = ac.createOscillator();
        osc.frequency.value = f;
        osc.connect(gain);
        this.nodes.push(osc);
        osc.onended = () => {
          osc.disconnect();
          this.nodes = this.nodes.filter((n) => n !== osc);
          if (--remaining === 0) { gain.disconnect(); this.gains.delete(gain); }
        };
        osc.start(t);
        osc.stop(t + 0.19);
      });
      return true;
    } catch {
      return false;
    }
  }
  dispose() {
    this.stop();
    if (this.context) void this.context.close().catch(() => {});
    this.context = null;
  }
}
