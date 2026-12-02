import type { Track } from '../types';
import { db2lin, lin2db } from '../lib/utils';

const WORKLET = `
class Exp extends AudioWorkletProcessor {
  static get parameterDescriptors(){ return [{name:'amount',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'}]; }
  constructor(){ super(); this.env=0; this.floor=0.01; this.g=1; }
  process(inputs,outputs,params){
    const i=inputs[0], o=outputs[0];
    if(!i||!i.length) return true;
    const amt=params.amount[0];
    const n=i[0].length;
    for(let k=0;k<n;k++){
      let m=0; for(let c=0;c<i.length;c++) m=Math.max(m,Math.abs(i[c][k]));
      this.env += (m>this.env?0.2:0.0008)*(m-this.env);
      if(this.env<this.floor) this.floor += 0.01*(this.env-this.floor); else this.floor += 0.000002*(this.env-this.floor);
      const thr=this.floor*(2.5+amt*5);
      let target=1;
      if(amt>0 && this.env<thr) target=Math.pow(Math.max(this.env,1e-5)/thr,1+amt*2);
      target=Math.max(target,1-amt*0.97);
      this.g += (target>this.g?0.01:0.002)*(target-this.g);
      for(let c=0;c<o.length;c++){ const ic=i[Math.min(c,i.length-1)]; o[c][k]=ic[k]*this.g; }
    }
    return true;
  }
}
registerProcessor('expander',Exp);
`;

export interface Chain {
  input: GainNode;
  notch: BiquadFilterNode;
  hp: BiquadFilterNode;
  exp: AudioWorkletNode | null;
  low: BiquadFilterNode;
  mid: BiquadFilterNode;
  high: BiquadFilterNode;
  comp: DynamicsCompressorNode;
  makeup: GainNode;
  delaySend: GainNode;
  delay: DelayNode;
  fb: GainNode;
  revSend: GainNode;
  rev: ConvolverNode;
  sum: GainNode;
  pan: StereoPannerNode;
  duck: GainNode;
  fader: GainNode;
  mute: GainNode;
  an: AnalyserNode;
  buf: Float32Array<ArrayBuffer>;
}

function impulse(ctx: AudioContext, seconds = 2.2, decay = 3): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return b;
}

export class AudioEngine {
  ctx: AudioContext;
  master: GainNode;
  limiter: DynamicsCompressorNode;
  dest: MediaStreamAudioDestinationNode;
  splitter: ChannelSplitterNode;
  anL: AnalyserNode;
  anR: AnalyserNode;
  kAn: AnalyserNode;
  chains = new Map<string, Chain>();
  sources = new Map<HTMLMediaElement, { node: MediaElementAudioSourceNode; gain: GainNode; chain: string }>();
  ready = false;
  monitoring = true;
  reverbBuf: AudioBuffer;
  bufL: Float32Array<ArrayBuffer>;
  bufR: Float32Array<ArrayBuffer>;
  bufK: Float32Array<ArrayBuffer>;
  // loudness
  history: { t: number; ms: number }[] = [];
  blocks: number[] = [];
  lufs = { m: -70, s: -70, i: -70 };
  peakL = -120;
  peakR = -120;
  tracks: Track[] = [];
  private lastLoudT = 0;

  constructor() {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -1;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.1;
    this.master.connect(this.limiter);
    this.limiter.connect(ctx.destination);
    this.dest = ctx.createMediaStreamDestination();
    this.limiter.connect(this.dest);
    this.splitter = ctx.createChannelSplitter(2);
    this.limiter.connect(this.splitter);
    this.anL = ctx.createAnalyser();
    this.anR = ctx.createAnalyser();
    this.anL.fftSize = 1024;
    this.anR.fftSize = 1024;
    this.splitter.connect(this.anL, 0);
    this.splitter.connect(this.anR, 1);
    const hs = ctx.createBiquadFilter();
    hs.type = 'highshelf';
    hs.frequency.value = 1500;
    hs.gain.value = 4;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 38;
    hp.Q.value = 0.5;
    this.kAn = ctx.createAnalyser();
    this.kAn.fftSize = 2048;
    this.limiter.connect(hs);
    hs.connect(hp);
    hp.connect(this.kAn);
    this.reverbBuf = impulse(ctx);
    this.bufL = new Float32Array(1024);
    this.bufR = new Float32Array(1024);
    this.bufK = new Float32Array(2048);
    if (ctx.audioWorklet) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
      ctx.audioWorklet
        .addModule(url)
        .then(() => (this.workletOK = true))
        .catch(() => null)
        .finally(() => {
          this.ready = true;
        });
    } else this.ready = true;
  }
  workletOK = false;

  resume() {
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => null);
  }

  setMonitoring(on: boolean) {
    if (on === this.monitoring) return;
    this.monitoring = on;
    if (on) this.limiter.connect(this.ctx.destination);
    else this.limiter.disconnect(this.ctx.destination);
  }

  chain(id: string): Chain {
    let c = this.chains.get(id);
    if (c) return c;
    const ctx = this.ctx;
    const mkB = (type: BiquadFilterType, f: number) => {
      const b = ctx.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      return b;
    };
    let exp: AudioWorkletNode | null = null;
    try {
      if (this.workletOK) exp = new AudioWorkletNode(ctx, 'expander', { outputChannelCount: [2] });
    } catch {
      exp = null;
    }
    const ch: Chain = {
      input: ctx.createGain(),
      notch: mkB('allpass', 1000),
      hp: mkB('highpass', 20),
      exp,
      low: mkB('lowshelf', 120),
      mid: mkB('peaking', 1000),
      high: mkB('highshelf', 8000),
      comp: ctx.createDynamicsCompressor(),
      makeup: ctx.createGain(),
      delaySend: ctx.createGain(),
      delay: ctx.createDelay(2),
      fb: ctx.createGain(),
      revSend: ctx.createGain(),
      rev: ctx.createConvolver(),
      sum: ctx.createGain(),
      pan: ctx.createStereoPanner(),
      duck: ctx.createGain(),
      fader: ctx.createGain(),
      mute: ctx.createGain(),
      an: ctx.createAnalyser(),
      buf: new Float32Array(1024),
    };
    ch.an.fftSize = 1024;
    ch.mid.Q.value = 1;
    ch.notch.Q.value = 30;
    ch.rev.buffer = this.reverbBuf;
    ch.delaySend.gain.value = 0;
    ch.revSend.gain.value = 0;
    ch.fb.gain.value = 0.35;
    let n: AudioNode = ch.input;
    const link = (a: AudioNode) => {
      n.connect(a);
      n = a;
    };
    link(ch.notch);
    link(ch.hp);
    if (exp) link(exp);
    link(ch.low);
    link(ch.mid);
    link(ch.high);
    link(ch.comp);
    link(ch.makeup);
    ch.makeup.connect(ch.sum);
    ch.makeup.connect(ch.delaySend);
    ch.delaySend.connect(ch.delay);
    ch.delay.connect(ch.fb);
    ch.fb.connect(ch.delay);
    ch.delay.connect(ch.sum);
    ch.makeup.connect(ch.revSend);
    ch.revSend.connect(ch.rev);
    ch.rev.connect(ch.sum);
    ch.sum.connect(ch.pan);
    ch.pan.connect(ch.duck);
    ch.duck.connect(ch.fader);
    ch.fader.connect(ch.mute);
    ch.mute.connect(this.master);
    ch.mute.connect(ch.an);
    this.chains.set(id, ch);
    const t = this.tracks.find((x) => x.id === id);
    if (t) this.applyTrack(t, ch);
    return ch;
  }

  attach(el: HTMLMediaElement, chainId: string) {
    if (!this.ready) return null;
    let s = this.sources.get(el);
    if (!s) {
      try {
        const node = this.ctx.createMediaElementSource(el);
        const gain = this.ctx.createGain();
        node.connect(gain);
        s = { node, gain, chain: '' };
        this.sources.set(el, s);
      } catch {
        return null;
      }
    }
    if (s.chain !== chainId) {
      s.gain.disconnect();
      s.gain.connect(this.chain(chainId).input);
      s.chain = chainId;
    }
    return s.gain;
  }

  detach(el: HTMLMediaElement) {
    const s = this.sources.get(el);
    if (s) {
      try {
        s.gain.disconnect();
        s.node.disconnect();
      } catch {
        /* */
      }
      this.sources.delete(el);
    }
  }

  private applyTrack(t: Track, ch: Chain, anySolo = false) {
    const now = this.ctx.currentTime;
    const tc = 0.02;
    ch.fader.gain.setTargetAtTime(db2lin(t.volume), now, tc);
    ch.pan.pan.setTargetAtTime(t.pan, now, tc);
    ch.hp.frequency.setTargetAtTime(Math.max(10, t.lowCut), now, tc);
    ch.low.gain.setTargetAtTime(t.eqLow, now, tc);
    ch.mid.gain.setTargetAtTime(t.eqMid, now, tc);
    ch.mid.frequency.setTargetAtTime(t.eqMidFreq, now, tc);
    ch.high.gain.setTargetAtTime(t.eqHigh, now, tc);
    ch.comp.threshold.setTargetAtTime(t.compOn ? t.compThresh : 0, now, tc);
    ch.comp.ratio.setTargetAtTime(t.compOn ? t.compRatio : 1, now, tc);
    ch.comp.attack.setTargetAtTime(t.compAttack / 1000, now, tc);
    ch.comp.release.setTargetAtTime(t.compRelease / 1000, now, tc);
    ch.comp.knee.value = 6;
    ch.makeup.gain.setTargetAtTime(db2lin(t.compOn ? t.compMakeup : 0), now, tc);
    ch.revSend.gain.setTargetAtTime(t.reverb, now, tc);
    ch.delaySend.gain.setTargetAtTime(t.delay, now, tc);
    ch.delay.delayTime.setTargetAtTime(Math.max(0.01, t.delayTime), now, tc);
    if (ch.exp) (ch.exp.parameters as any).get('amount').setTargetAtTime(t.denoise, now, tc);
    const nt: BiquadFilterType = t.hum ? 'notch' : 'allpass';
    if (ch.notch.type !== nt) ch.notch.type = nt;
    ch.notch.frequency.setTargetAtTime(t.hum || 1000, now, tc);
    const audible = anySolo ? t.solo : !t.muted;
    ch.mute.gain.setTargetAtTime(audible ? 1 : 0, now, tc);
  }

  applyTracks(tracks: Track[], masterDb: number) {
    this.tracks = tracks;
    const anySolo = tracks.some((t) => t.solo);
    for (const t of tracks) {
      const ch = this.chains.get(t.id);
      if (ch) this.applyTrack(t, ch, anySolo);
    }
    this.master.gain.setTargetAtTime(db2lin(masterDb), this.ctx.currentTime, 0.02);
  }

  static rmsPeak(an: AnalyserNode, buf: Float32Array<ArrayBuffer>) {
    an.getFloatTimeDomainData(buf);
    let s = 0;
    let p = 0;
    for (let i = 0; i < buf.length; i++) {
      const v = buf[i];
      s += v * v;
      const a = Math.abs(v);
      if (a > p) p = a;
    }
    return { rms: Math.sqrt(s / buf.length), peak: p };
  }

  meters(): Record<string, { rms: number; peak: number }> {
    const o: Record<string, { rms: number; peak: number }> = {};
    for (const [id, ch] of this.chains) {
      const r = AudioEngine.rmsPeak(ch.an, ch.buf);
      o[id] = { rms: lin2db(r.rms), peak: lin2db(r.peak) };
    }
    return o;
  }

  masterMeters() {
    const l = AudioEngine.rmsPeak(this.anL, this.bufL);
    const r = AudioEngine.rmsPeak(this.anR, this.bufR);
    this.peakL = lin2db(l.peak);
    this.peakR = lin2db(r.peak);
    return { l: { rms: lin2db(l.rms), peak: this.peakL }, r: { rms: lin2db(r.rms), peak: this.peakR } };
  }

  /** Called every frame while engine runs: ducking + loudness integration */
  tick(playing: boolean) {
    const now = this.ctx.currentTime;
    // ducking
    for (const t of this.tracks) {
      const ch = this.chains.get(t.id);
      if (!ch) continue;
      if (t.duckOn && t.duckSource) {
        const sc = this.chains.get(t.duckSource);
        let target = 0;
        if (sc && playing) {
          const r = AudioEngine.rmsPeak(sc.an, sc.buf);
          if (lin2db(r.rms) > t.duckThresh) target = t.duckAmount;
        }
        ch.duck.gain.setTargetAtTime(db2lin(target), now, target < 0 ? 0.07 : 0.35);
      } else if (ch.duck.gain.value !== 1) ch.duck.gain.setTargetAtTime(1, now, 0.1);
    }
    if (playing && now - this.lastLoudT > 0.05) {
      this.lastLoudT = now;
      this.kAn.getFloatTimeDomainData(this.bufK);
      let s = 0;
      for (let i = 0; i < this.bufK.length; i++) s += this.bufK[i] * this.bufK[i];
      const ms = s / this.bufK.length;
      this.history.push({ t: now, ms });
      while (this.history.length && now - this.history[0].t > 3) this.history.shift();
      const avg = (win: number) => {
        let a = 0;
        let n = 0;
        for (const h of this.history) if (now - h.t <= win) {
          a += h.ms;
          n++;
        }
        return n ? a / n : 0;
      };
      const toL = (m: number) => (m > 1e-10 ? -0.691 + 10 * Math.log10(m) : -70);
      this.lufs.m = toL(avg(0.4));
      this.lufs.s = toL(avg(3));
      if (this.lufs.m > -70) {
        this.blocks.push(avg(0.4));
        if (this.blocks.length > 6000) this.blocks.shift();
        const g1 = this.blocks.filter((b) => toL(b) > -70);
        if (g1.length) {
          const rel = toL(g1.reduce((a, b) => a + b, 0) / g1.length) - 10;
          const g2 = g1.filter((b) => toL(b) > rel);
          if (g2.length) this.lufs.i = toL(g2.reduce((a, b) => a + b, 0) / g2.length);
        }
      }
    }
  }

  resetLoudness() {
    this.history = [];
    this.blocks = [];
    this.lufs = { m: -70, s: -70, i: -70 };
  }
}
