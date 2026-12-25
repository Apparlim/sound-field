// Every animal call is made from maths, so there are no sound files to download.

// Lets one band of pitch through, like the shape of an animal's throat.
function band(rate, pitch, width) {
  const r = Math.exp(-Math.PI * width / rate);
  const c = 2 * r * Math.cos(2 * Math.PI * pitch / rate);
  let y1 = 0, y2 = 0;
  return x => {
    const y = (1 - r) * x + c * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

// Volume that rises quickly, holds, then fades. p runs from 0 to 1.
const swell = (p, attack = .1, release = .4) =>
  p < 0 || p > 1 ? 0 : Math.min(1, p / attack, (1 - p) / release);

const noise = () => Math.random() * 2 - 1;

// Each voice: total length in seconds, when its notes start, how long a note is,
// and a function that makes the sound. "p" is how far through the note we are.
const VOICES = {
  dog: {
    length: 1.3, notes: [0, .42], note: .22,
    make(rate) {
      const a = band(rate, 750, 260), b = band(rate, 1500, 400), c = band(rate, 3200, 900);
      let phase = 0;
      return p => {
        phase += (260 + 330 * Math.sin(Math.PI * Math.min(1, p * 1.3))) / rate;
        const x = ((phase % 1) * 2 - 1 + noise() * .7) * swell(p, .08, .6);
        return a(x) * 3 + b(x) * 2 + c(x) * 2;
      };
    }
  },
  duck: {
    length: 1.5, notes: [0, .3, .6], note: .22,
    make(rate) {
      const a = band(rate, 1150, 180), b = band(rate, 2400, 300), c = band(rate, 4200, 700);
      let phase = 0;
      return p => {
        phase += (250 - 70 * p) / rate;
        const x = ((phase % 1) * 2 - 1 + noise() * .2) * swell(p, .1, .35);
        return a(x) * 3 + b(x) * 3 + c(x) * 2;
      };
    }
  },
  frog: {
    length: 1.4, notes: [0, .5], note: .36,
    make(rate) {
      const a = band(rate, 700, 200), b = band(rate, 1700, 300), c = band(rate, 3500, 800);
      let phase = 0;
      return p => {
        phase += (38 + 34 * p) / rate;
        const click = Math.exp(-(phase % 1) * 9);
        const x = (noise() * .8 + Math.sin(phase * 40)) * click * swell(p, .1, .15);
        return a(x) * 3 + b(x) * 3 + c(x) * 2;
      };
    }
  },
  owl: {
    length: 1.9, notes: [0, .55, .85], note: .28,
    make(rate) {
      const breath = band(rate, 2600, 1500);
      let phase = 0;
      return p => {
        phase += (560 + 50 * Math.sin(Math.PI * p)) / rate;
        const t = 2 * Math.PI * phase;
        const tone = Math.sin(t) + .4 * Math.sin(2 * t) + .25 * Math.sin(3 * t);
        return (tone * .5 + breath(noise()) * 1.2) * swell(p, .2, .4);
      };
    }
  },
  bird: {
    length: 1.3, notes: [0, .16, .32, .6, .74], note: .11,
    make(rate) {
      let phase = 0;
      return p => {
        phase += (2600 + 2400 * Math.sin(Math.PI * p * .9)) / rate;
        const t = 2 * Math.PI * phase;
        return (Math.sin(t) + .3 * Math.sin(2 * t) + noise() * .12) * swell(p, .15, .4);
      };
    }
  },
  bee: {
    length: 1.5, notes: [0], note: 1.4,
    make(rate) {
      const a = band(rate, 900, 500), b = band(rate, 2800, 1200);
      let phase = 0;
      return p => {
        phase += (215 + 14 * Math.sin(p * 40) + 8 * Math.sin(p * 97)) / rate;
        const x = ((phase % 1) * 2 - 1 + noise() * .35) * swell(p, .1, .15);
        return a(x) * 2 + b(x) * 3 + x * .2;
      };
    }
  }
};

// One full call as a list of samples, all animals at the same loudness.
function synth(name, rate) {
  const voice = VOICES[name];
  const out = new Float32Array(Math.round(voice.length * rate));
  for (const start of voice.notes) {
    const make = voice.make(rate), first = Math.round(start * rate), n = Math.round(voice.note * rate);
    for (let i = 0; i < n && first + i < out.length; i++) out[first + i] += make(i / n);
  }
  let energy = 0, count = 0, peak = 0;
  for (const x of out) if (x) { energy += x * x; count++; peak = Math.max(peak, Math.abs(x)); }
  const gain = Math.min(.2 / Math.sqrt(energy / count), .95 / peak);
  return out.map(x => x * gain);
}

// Plays calls from any direction. The browser's HRTF panner copies how a
// real head and ears change a sound, which is what makes it feel 3D.
class Speaker {
  constructor() {
    const Context = window.AudioContext || window.webkitAudioContext;
    this.ctx = new Context();
    this.buffers = {};
    this.now = null;
    this.out = this.ctx.createDynamicsCompressor();
    this.out.connect(this.ctx.destination);
    this.cave = this.ctx.createConvolver();
    this.cave.buffer = this.echo();
    this.cave.connect(this.out);
  }

  // A cave: a few clear echoes, then a long fading wash.
  echo() {
    const rate = this.ctx.sampleRate, n = Math.round(rate * 1.6), b = this.ctx.createBuffer(2, n, rate);
    for (let ear = 0; ear < 2; ear++) {
      const d = b.getChannelData(ear);
      for (let i = 0; i < n; i++) d[i] = noise() * .25 * Math.exp(-i / rate * 3.6);
      for (const s of [.09, .17, .31]) d[Math.round((s + ear * .013) * rate)] += .8;
    }
    return b;
  }

  buffer(name) {
    if (!this.buffers[name]) {
      const samples = synth(name, this.ctx.sampleRate);
      const b = this.ctx.createBuffer(1, samples.length, this.ctx.sampleRate);
      b.copyToChannel(samples, 0);
      this.buffers[name] = b;
    }
    return this.buffers[name];
  }

  // "direction" is a function: seconds since the start -> angle from the nose.
  async play(name, { direction, times = 3, echo = false, done = () => {} }) {
    this.stop();
    const token = this.now = {};
    await this.ctx.resume();
    if (this.now !== token) return;

    const source = this.ctx.createBufferSource(), panner = this.ctx.createPanner(), dry = this.ctx.createGain();
    source.buffer = this.buffer(name);
    source.loop = true;
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'linear';
    panner.rolloffFactor = 0;
    source.connect(panner).connect(dry).connect(this.out);
    dry.gain.value = echo ? .8 : 1;
    if (echo) {
      const wet = this.ctx.createGain();
      wet.gain.value = .3;
      source.connect(wet).connect(this.cave);
      token.wet = wet;
    }

    const began = this.ctx.currentTime;
    const steer = smooth => {
      const a = direction(this.ctx.currentTime - began) * Math.PI / 180;
      const x = Math.sin(a) * 2, z = -Math.cos(a) * 2;
      if (!panner.positionX) panner.setPosition(x, 0, z);
      else if (smooth) {
        panner.positionX.setTargetAtTime(x, this.ctx.currentTime, .02);
        panner.positionZ.setTargetAtTime(z, this.ctx.currentTime, .02);
      } else {
        panner.positionX.value = x;
        panner.positionZ.value = z;
      }
    };
    steer(false);
    token.timer = setInterval(() => steer(true), 25);
    token.source = source;
    token.dry = dry;
    source.start();
    source.stop(began + source.buffer.duration * times);
    source.onended = () => {
      clearInterval(token.timer);
      if (this.now === token) { this.now = null; done(); }
    };
  }

  stop() {
    const old = this.now;
    this.now = null;
    if (!old || !old.source) return;
    clearInterval(old.timer);
    const t = this.ctx.currentTime;
    for (const g of [old.dry, old.wet]) if (g) g.gain.setTargetAtTime(0, t, .015);   // fade, so it doesn't click
    old.source.stop(t + .1);
  }
}

if (typeof module !== 'undefined') module.exports = { VOICES, synth };
