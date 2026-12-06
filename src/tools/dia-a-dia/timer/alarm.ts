/**
 * Alarme sintetizado com Web Audio (sem arquivo de som). Crie e chame
 * `unlock()` num clique do usuário para o navegador liberar o áudio.
 */
export class Alarm {
  private ctx: AudioContext | null = null;
  private interval: ReturnType<typeof setInterval> | null = null;
  private stopTimeout: ReturnType<typeof setTimeout> | null = null;

  unlock() {
    if (typeof window === 'undefined' || !('AudioContext' in window)) return;
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** Três bipes curtos a cada 1,2 s, por até `maxSeconds`. */
  start(volume = 0.6, maxSeconds = 60) {
    this.unlock();
    if (!this.ctx) return;
    this.stop();
    const ring = () => {
      for (let i = 0; i < 3; i += 1) this.beep(i * 0.22, volume);
    };
    ring();
    this.interval = setInterval(ring, 1200);
    this.stopTimeout = setTimeout(() => this.stop(), maxSeconds * 1000);
  }

  /** Um bipe só (teste de volume). */
  test(volume = 0.6) {
    this.unlock();
    this.beep(0, volume);
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
    if (this.stopTimeout) clearTimeout(this.stopTimeout);
    this.interval = null;
    this.stopTimeout = null;
  }

  dispose() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
  }

  private beep(offset: number, volume: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}
