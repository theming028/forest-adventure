import { CHAPTERS } from '../data/content';
import type { WeatherType } from './types';

type Scene = 'title' | 'hub' | 'play' | 'ending';

type AudioCtor = typeof AudioContext;

const WEATHER_BLEND: Record<WeatherType, { rain: number; wind: number; snow: number; storm: number }> = {
  sunny: { rain: 0, wind: 0.04, snow: 0, storm: 0 },
  rain: { rain: 0.9, wind: 0.12, snow: 0, storm: 0 },
  wind: { rain: 0, wind: 0.95, snow: 0, storm: 0 },
  thunder: { rain: 0.14, wind: 0.45, snow: 0, storm: 0.85 },
  snow: { rain: 0, wind: 0.16, snow: 0.9, storm: 0 },
  thunderstorm: { rain: 0.95, wind: 0.45, snow: 0, storm: 1 },
  blizzard: { rain: 0.1, wind: 0.95, snow: 1, storm: 0.25 },
};

const MELODY_PATTERNS: number[][] = [
  [0, 2, 4, -1, 7, 4, 2, -1, 5, 7, 9, 7, 4, 2, 0, -1],
  [0, 2, 3, -1, 5, 3, 2, 0, -1, 7, 5, 3, 2, -1, 0, -1],
  [0, 2, 5, 7, -1, 10, 7, 5, 2, -1, 5, 7, 9, 7, 5, -1],
  [0, 1, 5, 7, 8, 7, 5, 1, 0, -1, 8, 7, 5, 1, 0, -1],
  [0, 2, 4, 7, 11, 7, 4, 2, 0, 4, 7, 9, 7, 4, 2, -1],
];

const SCALES: number[][] = [
  [0, 2, 4, 5, 7, 9, 11, 12],
  [0, 2, 3, 5, 7, 8, 10, 12],
  [0, 2, 5, 7, 9, 10, 12, 14],
  [0, 1, 3, 5, 7, 8, 10, 12],
  [0, 2, 4, 7, 9, 11, 12, 14],
];

function midiFromFrequency(f: number): number {
  return Math.round(69 + 12 * Math.log2(f / 440));
}

function freqFromMidi(m: number): number {
  return 440 * 2 ** ((m - 69) / 12);
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private music: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private snowGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private scene: 'title' | 'hub' | 'play' | 'ending' = 'title';
  private chapter = 0;
  private weather: WeatherType = 'sunny';
  private boss = false;
  private paused = false;
  private musicVolume = 0.62;
  private sfxVolume = 0.78;

  private stepIndex = 0;
  private stepAccumulator = 0;
  private layerAccumulator = 0;
  private melodyIndex = 0;
  private started = false;

  get isStarted(): boolean {
    return this.started;
  }

  start(): void {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor: AudioCtor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    this.ctx = ctx;
    this.started = true;

    this.master = ctx.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(ctx.destination);

    this.music = ctx.createGain();
    this.music.gain.value = 0.0001;
    this.music.connect(this.master);

    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.sfxVolume;
    this.sfxBus.connect(this.master);

    this.noiseBuffer = this.makeNoise(ctx, 4);

    // Rain bed: looped filtered noise.
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 3900;
    rainFilter.Q.value = 0.5;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0.0001;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.sfxBus);
    rainSrc.start();

    // Wind bed: low, slowly breathing band-passed noise.
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;
    windSrc.playbackRate.value = 0.72;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 460;
    windFilter.Q.value = 0.65;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.0001;
    windSrc.connect(windFilter).connect(this.windGain).connect(this.sfxBus);
    windSrc.start();

    // Snow air pad: high airy noise, used gently.
    const snowSrc = ctx.createBufferSource();
    snowSrc.buffer = this.noiseBuffer;
    snowSrc.loop = true;
    snowSrc.playbackRate.value = 1.25;
    const snowFilter = ctx.createBiquadFilter();
    snowFilter.type = 'highpass';
    snowFilter.frequency.value = 4200;
    this.snowGain = ctx.createGain();
    this.snowGain.gain.value = 0.0001;
    snowSrc.connect(snowFilter).connect(this.snowGain).connect(this.sfxBus);
    snowSrc.start();

    if (ctx.state === 'suspended') void ctx.resume();
    this.paused = false;
    this.setLayerTargets(true);
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.ctx && this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    this.setLayerTargets();
  }

  setScene(scene: Scene, chapter = this.chapter, boss = false): void {
    this.scene = scene;
    this.chapter = chapter;
    this.boss = boss;
    this.setLayerTargets();
  }

  setWeather(weather: WeatherType): void {
    this.weather = weather;
    this.setLayerTargets();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.setLayerTargets();
  }

  private setLayerTargets(immediate = false): void {
    if (!this.ctx || !this.music) return;
    const t = this.ctx.currentTime;
    const tau = immediate ? 0.015 : 0.28;
    const baseMusic = this.scene === 'ending' ? 0.72 : this.scene === 'title' ? 0.62 : this.scene === 'hub' ? 0.72 : 0.86;
    const targetMusic = this.paused ? 0.0001 : this.musicVolume * baseMusic;
    this.music.gain.setTargetAtTime(targetMusic, t, tau);

    const blend = WEATHER_BLEND[this.weather];
    const ambientScale = this.paused ? 0 : this.scene === 'play' ? 1 : this.scene === 'ending' ? 0.7 : 0.42;
    this.rainGain?.gain.setTargetAtTime((0.0001 + blend.rain * 0.16) * ambientScale, t, tau);
    this.windGain?.gain.setTargetAtTime((0.0001 + blend.wind * 0.13) * ambientScale, t, tau);
    this.snowGain?.gain.setTargetAtTime((0.0001 + blend.snow * 0.035) * ambientScale, t, tau);
  }

  update(dt: number): void {
    if (!this.ctx || !this.music || !this.started) return;
    if (this.ctx.state === 'suspended') return;

    this.layerAccumulator += dt;
    if (this.layerAccumulator > 0.35) {
      this.layerAccumulator = 0;
      this.setLayerTargets();
    }
    if (this.paused) return;

    const stepDuration = this.scene === 'play' ? (this.boss ? 0.235 : 0.29) : this.scene === 'ending' ? 0.34 : 0.36;
    this.stepAccumulator += dt;
    while (this.stepAccumulator >= stepDuration) {
      this.stepAccumulator -= stepDuration;
      this.scheduleStep(stepDuration);
    }
  }

  private scheduleStep(stepDuration: number): void {
    if (!this.ctx || !this.music) return;
    const when = this.ctx.currentTime + 0.025;
    const chapter = this.scene === 'hub' || this.scene === 'title' ? 0 : this.chapter;
    const root = midiFromFrequency(CHAPTERS[chapter]?.musicRoot ?? 220);
    const scale = SCALES[chapter % SCALES.length];
    const pattern = MELODY_PATTERNS[chapter % MELODY_PATTERNS.length];
    const step = this.stepIndex % 16;
    const blend = WEATHER_BLEND[this.weather];

    if (this.scene === 'play' || this.scene === 'ending' || this.scene === 'hub') {
      const degree = pattern[(step + this.melodyIndex) % pattern.length];
      const playChance = this.scene === 'play' ? 0.9 : 0.65;
      if (degree >= 0 && (this.stepIndex % 2 === 0 || Math.random() < playChance)) {
        const octave = this.scene === 'play' ? (step % 8 === 0 ? 12 : 0) : 0;
        const pitch = freqFromMidi(root + scale[degree % scale.length] + octave);
        const wave: OscillatorType = this.scene === 'play' ? 'triangle' : 'sine';
        this.tone(pitch, stepDuration * 1.55, wave, 0.055, when, this.music);
        if (blend.snow > 0.3 && step % 4 === 0) {
          this.tone(pitch * 2, stepDuration * 2.2, 'sine', 0.025, when + 0.04, this.music);
        }
      }
    }

    // Bass pulse.
    if (this.scene !== 'title' && this.scene !== 'hub') {
      if (step % 4 === 0) {
        const bass = freqFromMidi(root - 24 + (step % 8 === 0 ? 0 : 7));
        this.tone(bass, stepDuration * 2.4, this.boss ? 'sawtooth' : 'sine', this.boss ? 0.050 : 0.036, when, this.music);
      }
      if (this.scene === 'play' && step % 2 === 0) {
        this.noiseHit(0.025, step % 4 === 0 ? 0.026 : 0.012, 500, when);
      }
      if (blend.storm > 0.4 && step % 2 === 1) {
        this.tone(freqFromMidi(root - 36), 0.11, 'sawtooth', 0.035 * blend.storm, when, this.music);
      }
    }

    // Hub has a quiet warm chord every four bars.
    if (this.scene === 'hub' && this.stepIndex % 32 === 0) {
      [0, 4, 7].forEach((deg, i) => {
        this.tone(freqFromMidi(root + scale[deg % scale.length]), 1.8, 'sine', 0.022, when + i * 0.08, this.music);
      });
    }

    this.stepIndex++;
    if (this.stepIndex % 64 === 0) this.melodyIndex++;
  }

  private makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.35 + white * 0.65;
      data[i] = last;
    }
    return buffer;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    when: number,
    dest: AudioNode | null,
    slideTo?: number,
  ): void {
    if (!this.ctx || !dest) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freq), when);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), when + duration);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.04, duration));
    osc.connect(gain).connect(dest);
    osc.start(when);
    osc.stop(when + duration + 0.03);
  }

  private noiseHit(volume: number, duration: number, centerFreq: number, when: number, dest?: AudioNode | null): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const target = dest ?? this.sfxBus;
    if (!target) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = centerFreq;
    filter.Q.value = 0.8;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0002, volume), when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    src.connect(filter).connect(gain).connect(target);
    src.start(when);
    src.stop(when + duration + 0.03);
  }

  sfx(name: string): void {
    if (!this.ctx || !this.sfxBus) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    const now = this.ctx.currentTime + 0.005;
    const bus = this.sfxBus;
    const seq = (notes: number[], step: number, type: OscillatorType, vol: number, dur = 0.12) => {
      notes.forEach((n, i) => this.tone(n, dur, type, vol, now + i * step, bus));
    };

    switch (name) {
      case 'ui':
        this.tone(520, 0.06, 'square', 0.055, now, bus);
        break;
      case 'confirm':
        seq([420, 630], 0.055, 'triangle', 0.07, 0.1);
        break;
      case 'jump':
        this.tone(284, 0.16, 'triangle', 0.065, now, bus, 562);
        break;
      case 'land':
        this.noiseHit(0.08, 0.07, 190, now);
        break;
      case 'slash':
        this.noiseHit(0.12, 0.085, 2300, now);
        this.tone(540, 0.06, 'triangle', 0.035, now, bus, 290);
        break;
      case 'hit':
        this.tone(165, 0.1, 'square', 0.09, now, bus, 72);
        this.noiseHit(0.1, 0.08, 750, now);
        break;
      case 'hurt':
        this.tone(185, 0.24, 'sawtooth', 0.12, now, bus, 58);
        break;
      case 'dodge':
        this.noiseHit(0.09, 0.15, 1400, now);
        break;
      case 'collect':
        seq([620, 820, 1040], 0.045, 'triangle', 0.06, 0.09);
        break;
      case 'ring':
        seq([523, 659, 784, 1046], 0.055, 'sine', 0.075, 0.16);
        break;
      case 'egg':
        seq([440, 554, 659, 880, 1108], 0.06, 'triangle', 0.075, 0.2);
        break;
      case 'interact':
        this.tone(380, 0.08, 'square', 0.055, now, bus, 500);
        break;
      case 'stump':
        this.noiseHit(0.13, 0.08, 320, now);
        this.tone(120, 0.1, 'square', 0.06, now, bus, 80);
        break;
      case 'upgrade':
        seq([392, 523, 659, 784, 1046], 0.075, 'triangle', 0.075, 0.25);
        break;
      case 'bloom':
        seq([659, 988, 1318, 1568], 0.095, 'sine', 0.06, 0.54);
        this.tone(329.63, 0.88, 'triangle', 0.033, now, bus);
        break;
      case 'checkpoint':
        seq([659, 880, 1174], 0.085, 'sine', 0.065, 0.28);
        break;
      case 'warning':
        seq([310, 310, 390], 0.12, 'square', 0.055, 0.09);
        break;
      case 'weather':
        seq([392, 523, 659, 784], 0.06, 'sine', 0.05, 0.3);
        break;
      case 'thunder':
        this.noiseHit(0.22, 0.55, 160, now);
        this.tone(48, 0.65, 'sawtooth', 0.16, now, bus, 31);
        break;
      case 'skill':
        seq([523, 784, 1046, 1318], 0.045, 'triangle', 0.075, 0.19);
        this.noiseHit(0.07, 0.16, 1800, now);
        break;
      case 'boss':
        this.tone(74, 0.55, 'sawtooth', 0.13, now, bus, 45);
        this.noiseHit(0.12, 0.35, 220, now);
        break;
      case 'bossDown':
        seq([196, 262, 330, 392, 523, 659], 0.1, 'triangle', 0.09, 0.4);
        this.tone(62, 0.7, 'sine', 0.13, now, bus, 38);
        break;
      case 'clear':
        seq([392, 494, 587, 784, 988], 0.09, 'triangle', 0.085, 0.35);
        break;
      case 'hurtBlocked':
        this.tone(700, 0.07, 'square', 0.055, now, bus, 920);
        break;
      case 'freeze':
        seq([1174, 1568, 2093], 0.04, 'sine', 0.055, 0.18);
        break;
      default:
        this.tone(440, 0.06, 'square', 0.04, now, bus);
    }
  }
}
