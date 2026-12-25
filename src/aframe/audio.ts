import type { RoomId } from '../ship/rooms';

const AUDIO_STORAGE_KEY = 'aurora9_audio_enabled_v1';

class ShipAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private enabled: boolean = false;
  private currentRoom: RoomId = 'bridge';

  constructor() {
    try {
      const saved = localStorage.getItem(AUDIO_STORAGE_KEY);
      this.enabled = saved === 'true';
    } catch {
      this.enabled = false;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setRoom(roomId: RoomId) {
    this.currentRoom = roomId;
    if (this.enabled && this.ctx) {
      this.updateAmbientProfile(roomId);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.28 : 0.0;
      this.masterGain.connect(this.ctx.destination);
      this.startAmbientDrone();
    }
    if (this.ctx.state === 'suspended' && this.enabled) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startAmbientDrone() {
    if (!this.ctx || !this.masterGain || this.droneOsc1) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.24;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc2.type = 'triangle';

    this.droneOsc1.connect(filter);
    this.droneOsc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);

    this.updateAmbientProfile(this.currentRoom);
    this.droneOsc1.start();
    this.droneOsc2.start();
  }

  private updateAmbientProfile(roomId: RoomId) {
    if (!this.ctx || !this.droneOsc1 || !this.droneOsc2 || !this.droneGain) return;
    const now = this.ctx.currentTime;
    const profiles: Record<RoomId, { f1: number; f2: number; level: number }> = {
      bridge: { f1: 54, f2: 81.2, level: 0.22 },
      corridor: { f1: 48, f2: 72.5, level: 0.2 },
      hydroponics: { f1: 46, f2: 118.0, level: 0.14 },
      holodeck: { f1: 60, f2: 120.4, level: 0.16 },
      observatory: { f1: 44, f2: 110.0, level: 0.14 },
      lounge: { f1: 52, f2: 104.0, level: 0.15 },
      cryobay: { f1: 58, f2: 87.3, level: 0.16 },
      airlock: { f1: 42, f2: 63.0, level: 0.18 },
      engineering: { f1: 64, f2: 96.4, level: 0.34 },
    };
    const p = profiles[roomId] || profiles.bridge;
    this.droneOsc1.frequency.setTargetAtTime(p.f1, now, 0.3);
    this.droneOsc2.frequency.setTargetAtTime(p.f2, now, 0.3);
    this.droneGain.gain.setTargetAtTime(p.level, now, 0.3);
  }

  public setHolodeckProgram(program: 'grid' | 'castle' | 'forest' | 'dragon_cave') {
    if (!this.ctx || !this.droneOsc1 || !this.droneOsc2 || !this.droneGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const map = {
      grid: { f1: 60, f2: 120.4, level: 0.16 },
      castle: { f1: 55, f2: 110.0, level: 0.12 },
      forest: { f1: 73.4, f2: 146.8, level: 0.13 },
      dragon_cave: { f1: 36, f2: 54.5, level: 0.3 },
    };
    const p = map[program] || map.grid;
    this.droneOsc1.frequency.setTargetAtTime(p.f1, now, 0.4);
    this.droneOsc2.frequency.setTargetAtTime(p.f2, now, 0.4);
    this.droneGain.gain.setTargetAtTime(p.level, now, 0.4);
  }

  public setReactorPitch(multiplier: number) {
    if (!this.ctx || !this.droneOsc1 || !this.droneOsc2 || !this.enabled) return;
    const now = this.ctx.currentTime;
    this.droneOsc1.frequency.setTargetAtTime(64 * multiplier, now, 0.35);
    this.droneOsc2.frequency.setTargetAtTime(96.4 * multiplier, now, 0.35);
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, String(this.enabled));
    } catch {
      // ignore
    }
    const ctx = this.ensureContext();
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      if (this.enabled) {
        ctx.resume().catch(() => {});
        this.masterGain.gain.setTargetAtTime(0.28, now, 0.15);
        this.playChime(520, 680);
      } else {
        this.masterGain.gain.setTargetAtTime(0.0, now, 0.12);
      }
    }
    return this.enabled;
  }

  public unlockIfEnabled() {
    if (!this.enabled) return;
    this.ensureContext();
  }

  public playChime(freqStart = 440, freqEnd = 660) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playSnapTick(isSeat = false) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = isSeat ? 690 : 580;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + 0.04);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playMagicPortal() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + idx * 0.065 + 0.28);
      gain.gain.setValueAtTime(0.001, now + idx * 0.065);
      gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.065 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.065 + 0.36);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.38);
    });
  }

  public playDragonRoar() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    // Deep resonant growl oscillator
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(74, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(48, now + 1.35);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(190, now + 1.35);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.36, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.45);

    // Fiery breath noise rush
    const bufferSize = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(680, now);
    bp.frequency.exponentialRampToValueAtTime(280, now + 1.15);
    bp.Q.value = 1.1;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  public playLockedTone() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    [0, 0.11].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now + offset);
      osc.frequency.exponentialRampToValueAtTime(160, now + offset + 0.08);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.22, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.09);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.1);
    });
  }

  public playAirlockTransition() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    // Pneumatic hiss (filtered white noise)
    const bufferSize = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1400, now);
    bandpass.frequency.exponentialRampToValueAtTime(420, now + 0.5);
    bandpass.Q.value = 1.6;

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.35, now);
    hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    noise.connect(bandpass);
    bandpass.connect(hissGain);
    hissGain.connect(this.masterGain);
    noise.start(now);

    // Low mechanical latch thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(135, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    thumpGain.gain.setValueAtTime(0.45, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thump.connect(thumpGain);
    thumpGain.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.26);
  }

  public playHyperjump() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.9);
    osc.frequency.exponentialRampToValueAtTime(110, now + 1.8);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.9);
    filter.frequency.exponentialRampToValueAtTime(300, now + 1.8);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.7);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.9);
  }
}

export const shipAudio = new ShipAudioEngine();
