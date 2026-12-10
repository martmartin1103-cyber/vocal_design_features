/*
 * audio.js — moteur audio basé sur la Web Audio API.
 *
 * Principe (c'est le cœur de la "feature") :
 *   source (fichier mp3/vidéo, micro ou voix de démo)
 *     └─> AnalyserNode (FFT)  ──> haut-parleurs
 *              │
 *              ├─ getByteFrequencyData  → spectre (graves → aigus)
 *              └─ getByteTimeDomainData → forme d'onde brute
 *
 * À chaque frame on réduit le spectre en N "bandes" logarithmiques
 * (comme l'oreille), on les lisse (attaque rapide / relâche lente),
 * et on calcule un niveau global (RMS). Les designs ne lisent que ces
 * valeurs normalisées 0..1 : ils sont donc indépendants de la source.
 */
(function () {
  const VV = (window.VV = window.VV || {});
  const { clamp } = VV.util;

  VV.AudioEngine = class {
    constructor(opts = {}) {
      this.nBands = opts.bands || 32;
      this.minHz = 70;
      this.maxHz = 9000;
      this.attack = 0.55; // réactivité à la montée
      this.release = 0.12; // douceur à la descente
      this.mode = 'none'; // none | media | mic | demo
      this.bands = new Float32Array(this.nBands);
      this.level = 0;
      this.wave = new Float32Array(256);
      this.features = {
        level: 0,
        wave: this.wave,
        band: (x) => this._bandAt(x),
      };
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 2048;
        this.analyser.minDecibels = -90;
        this.analyser.maxDecibels = -22;
        this.analyser.smoothingTimeConstant = 0.6;
        this.monitor = this.ctx.createGain(); // volume de sortie
        this.analyser.connect(this.monitor).connect(this.ctx.destination);
        this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
        this.timeData = new Uint8Array(this.analyser.fftSize);
        this._buildBandMap();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }

    /** Pré-calcule quelles cases FFT tombent dans chaque bande (échelle log) */
    _buildBandMap() {
      const binHz = this.ctx.sampleRate / this.analyser.fftSize;
      const maxBin = this.freqData.length - 1;
      this.bandMap = [];
      for (let i = 0; i < this.nBands; i++) {
        const f0 = this.minHz * Math.pow(this.maxHz / this.minHz, i / this.nBands);
        const f1 = this.minHz * Math.pow(this.maxHz / this.minHz, (i + 1) / this.nBands);
        const b0 = clamp(Math.floor(f0 / binHz), 0, maxBin);
        const b1 = clamp(Math.max(b0 + 1, Math.ceil(f1 / binHz)), 1, maxBin + 1);
        this.bandMap.push([b0, b1]);
      }
    }

    /* ---------- Sources ---------- */

    /** Fichier audio OU vidéo via un élément <video>/<audio> réutilisé */
    useMediaElement(el) {
      this.ensureContext();
      this.stopDemo();
      this.stopMic();
      if (!this.mediaSource) {
        // createMediaElementSource ne peut être appelé qu'une fois par élément
        this.mediaSource = this.ctx.createMediaElementSource(el);
        this.mediaSource.connect(this.analyser);
      }
      this.mediaEl = el;
      this.monitor.gain.value = 1;
      this.mode = 'media';
    }

    async useMic() {
      this.ensureContext();
      this.stopDemo();
      if (this.mediaEl) this.mediaEl.pause();
      this.stopMic();
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.micSource = this.ctx.createMediaStreamSource(this.micStream);
      this.micSource.connect(this.analyser);
      this.monitor.gain.value = 0; // pas de retour → pas d'effet Larsen
      this.mode = 'mic';
    }

    stopMic() {
      if (this.micSource) this.micSource.disconnect();
      if (this.micStream) this.micStream.getTracks().forEach((t) => t.stop());
      this.micSource = this.micStream = null;
      if (this.mode === 'mic') this.mode = 'none';
    }

    /**
     * Voix de démo synthétique : un oscillateur "glottal" (dent de scie)
     * filtré par 2 formants qui changent à chaque "syllabe", + souffle.
     * Suffisant pour produire un rythme et un spectre proches de la parole.
     */
    startDemo() {
      const ctx = this.ensureContext();
      if (this.mediaEl) this.mediaEl.pause();
      this.stopMic();
      this.stopDemo();
      this.monitor.gain.value = 1;

      const n = {};
      n.osc = ctx.createOscillator();
      n.osc.type = 'sawtooth';
      n.osc.frequency.value = 150;
      n.vib = ctx.createOscillator();
      n.vib.frequency.value = 5.5;
      n.vibGain = ctx.createGain();
      n.vibGain.gain.value = 4;
      n.vib.connect(n.vibGain).connect(n.osc.frequency);

      n.f1 = ctx.createBiquadFilter();
      n.f1.type = 'bandpass';
      n.f1.Q.value = 5;
      n.f2 = ctx.createBiquadFilter();
      n.f2.type = 'bandpass';
      n.f2.Q.value = 7;
      n.mix = ctx.createGain();
      n.mix.gain.value = 2.2;
      n.osc.connect(n.f1).connect(n.mix);
      n.osc.connect(n.f2).connect(n.mix);

      // souffle / consonnes
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.noise = ctx.createBufferSource();
      n.noise.buffer = buf;
      n.noise.loop = true;
      n.hp = ctx.createBiquadFilter();
      n.hp.type = 'highpass';
      n.hp.frequency.value = 3500;
      n.noiseGain = ctx.createGain();
      n.noiseGain.gain.value = 0;
      n.noise.connect(n.hp).connect(n.noiseGain);

      n.env = ctx.createGain();
      n.env.gain.value = 0;
      n.mix.connect(n.env);
      n.noiseGain.connect(n.env);
      n.out = ctx.createGain();
      n.out.gain.value = 0.35;
      n.env.connect(n.out).connect(this.analyser);

      n.osc.start();
      n.vib.start();
      n.noise.start();
      this.demo = n;
      this.mode = 'demo';
      this.demoPlaying = true;

      const vowels = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [660, 1720], [400, 2000], [570, 840]];
      let pitch = 150;
      const syllable = () => {
        if (!this.demo || this.demo !== n) return;
        const now = ctx.currentTime;
        let dur;
        if (!this.demoPlaying) {
          n.env.gain.setTargetAtTime(0, now, 0.05);
          dur = 0.2;
        } else if (Math.random() < 0.13) {
          // pause entre deux "phrases"
          n.env.gain.setTargetAtTime(0, now, 0.06);
          dur = 0.25 + Math.random() * 0.45;
          pitch = 120 + Math.random() * 60;
        } else {
          dur = 0.11 + Math.random() * 0.2;
          const [a, b] = vowels[(Math.random() * vowels.length) | 0];
          n.f1.frequency.setTargetAtTime(a, now, 0.03);
          n.f2.frequency.setTargetAtTime(b, now, 0.03);
          pitch = clamp(pitch + (Math.random() - 0.55) * 25, 95, 220);
          n.osc.frequency.setTargetAtTime(pitch, now, 0.05);
          const peak = 0.5 + Math.random() * 0.5;
          n.env.gain.setTargetAtTime(peak, now, 0.025);
          n.env.gain.setTargetAtTime(peak * 0.15, now + dur * 0.65, 0.04);
          if (Math.random() < 0.35) {
            n.noiseGain.gain.setValueAtTime(0.25, now);
            n.noiseGain.gain.setTargetAtTime(0, now + 0.03, 0.02);
          }
        }
        n.timer = setTimeout(syllable, dur * 1000);
      };
      syllable();
    }

    toggleDemo() {
      if (this.mode !== 'demo') return this.startDemo();
      this.demoPlaying = !this.demoPlaying;
    }

    stopDemo() {
      const n = this.demo;
      if (!n) return;
      clearTimeout(n.timer);
      try {
        n.osc.stop(); n.vib.stop(); n.noise.stop();
      } catch (e) { /* déjà arrêté */ }
      n.out.disconnect();
      this.demo = null;
      if (this.mode === 'demo') this.mode = 'none';
    }

    /* ---------- Analyse (à appeler à chaque frame) ---------- */
    update() {
      if (!this.analyser) return this.features;
      const a = this.analyser;
      a.getByteFrequencyData(this.freqData);
      a.getByteTimeDomainData(this.timeData);

      // Bandes log + lissage attaque/relâche
      const floor = 0.12;
      for (let i = 0; i < this.nBands; i++) {
        const [b0, b1] = this.bandMap[i];
        let sum = 0;
        for (let b = b0; b < b1; b++) sum += this.freqData[b];
        let v = sum / ((b1 - b0) * 255);
        v = clamp((v - floor) / (1 - floor));
        const prev = this.bands[i];
        this.bands[i] = prev + (v - prev) * (v > prev ? this.attack : this.release);
      }

      // Niveau global (RMS) + forme d'onde rééchantillonnée
      let rms = 0;
      const td = this.timeData;
      for (let i = 0; i < td.length; i++) {
        const s = (td[i] - 128) / 128;
        rms += s * s;
      }
      rms = Math.sqrt(rms / td.length);
      const lvl = clamp(rms * 4.5);
      this.level += (lvl - this.level) * (lvl > this.level ? this.attack : this.release);

      const step = td.length / this.wave.length;
      for (let i = 0; i < this.wave.length; i++) this.wave[i] = (td[(i * step) | 0] - 128) / 128;

      this.features.level = this.level;
      return this.features;
    }

    /** Interpolation de bande, x ∈ [0,1] (0 = graves, 1 = aigus) */
    _bandAt(x) {
      const p = clamp(x) * (this.nBands - 1);
      const i = Math.floor(p);
      const k = p - i;
      const a = this.bands[i], b = this.bands[Math.min(this.nBands - 1, i + 1)];
      return a + (b - a) * k;
    }
  };
})();
