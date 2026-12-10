/*
 * core.js — noyau du visualiseur de voix.
 * Fournit : namespace global VV, utilitaires de dessin, registre de designs,
 * paramètres communs et la classe Visualizer (réutilisable sur n'importe quel <canvas>).
 * Aucun module ES : fonctionne en ouvrant index.html directement (file://).
 */
(function () {
  const VV = (window.VV = window.VV || {});

  /* ---------- Utilitaires ---------- */
  const U = (VV.util = {
    clamp: (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    lerp: (a, b, t) => a + (b - a) * t,
    gauss: (x) => Math.exp(-x * x),

    hexToRgb(hex) {
      let h = String(hex || '#000').replace('#', '');
      if (h.length === 3) h = h.split('').map((c) => c + c).join('');
      const n = parseInt(h.slice(0, 6), 16) || 0;
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    rgba(hex, a = 1) {
      const [r, g, b] = U.hexToRgb(hex);
      return `rgba(${r},${g},${b},${U.clamp(a)})`;
    },
    /** Couleur interpolée dans la palette, t ∈ [0,1] */
    paletteAt(colors, t) {
      if (colors.length === 1) return colors[0];
      const p = U.clamp(t) * (colors.length - 1);
      const i = Math.min(colors.length - 2, Math.floor(p));
      const a = U.hexToRgb(colors[i]), b = U.hexToRgb(colors[i + 1]);
      const k = p - i;
      const c = a.map((v, j) => Math.round(U.lerp(v, b[j], k)));
      return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
    },
    /** Dégradé linéaire suivant toute la palette */
    gradient(ctx, x0, y0, x1, y1, colors, alpha = 1) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      if (colors.length === 1) {
        g.addColorStop(0, U.rgba(colors[0], alpha));
        g.addColorStop(1, U.rgba(colors[0], alpha));
      } else {
        colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), U.rgba(c, alpha)));
      }
      return g;
    },
    /** Trace une courbe lissée (quadratiques passant par les milieux) */
    smoothPath(ctx, pts, move = true) {
      if (!pts.length) return;
      if (move) ctx.moveTo(pts[0][0], pts[0][1]);
      else ctx.lineTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const l = pts[pts.length - 1];
      ctx.lineTo(l[0], l[1]);
    },
    /** Courbe fermée lissée */
    smoothClosed(ctx, pts) {
      const n = pts.length;
      const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let m = mid(pts[n - 1], pts[0]);
      ctx.moveTo(m[0], m[1]);
      for (let i = 0; i < n; i++) {
        const p = pts[i], q = pts[(i + 1) % n];
        m = mid(p, q);
        ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
      }
      ctx.closePath();
    },
    roundRect(ctx, x, y, w, h, r) {
      r = Math.max(0, Math.min(r, w / 2, h / 2));
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },
    /** Effet lumineux : ombre portée colorée = halo */
    glow(ctx, color, amount) {
      ctx.shadowColor = color;
      ctx.shadowBlur = Math.max(0, amount);
    },
    noGlow(ctx) {
      ctx.shadowBlur = 0;
    },
  });

  /* ---------- Registre des designs ---------- */
  VV.designs = {};
  VV.designOrder = [];
  /**
   * def = { id, name, description, params:[...], defaults:{...}, draw(ctx,w,h,fx,cfg,state,t) }
   */
  VV.registerDesign = function (def) {
    VV.designs[def.id] = def;
    if (!VV.designOrder.includes(def.id)) VV.designOrder.push(def.id);
  };

  /* ---------- Paramètres communs à tous les designs ---------- */
  VV.commonParams = [
    { key: 'amplitude', label: 'Amplitude', type: 'range', min: 0, max: 3, step: 0.05, def: 1 },
    { key: 'sensitivity', label: 'Sensibilité audio', type: 'range', min: 0.2, max: 4, step: 0.05, def: 1.4 },
    { key: 'speed', label: 'Vitesse d’animation', type: 'range', min: 0, max: 3, step: 0.05, def: 1 },
    { key: 'glow', label: 'Lueur (glow)', type: 'range', min: 0, max: 1.5, step: 0.05, def: 0.7 },
    { key: 'lineWidth', label: 'Épaisseur du trait', type: 'range', min: 0, max: 10, step: 0.25, def: 2 },
    { key: 'fillOpacity', label: 'Opacité du remplissage', type: 'range', min: 0, max: 1, step: 0.01, def: 0.35 },
    { key: 'yPos', label: 'Position verticale', type: 'range', min: 0.1, max: 0.9, step: 0.01, def: 0.5 },
    { key: 'idle', label: 'Animation au repos', type: 'range', min: 0, max: 1, step: 0.01, def: 0.3 },
    { key: 'trails', label: 'Traînée (persistance)', type: 'range', min: 0, max: 0.95, step: 0.01, def: 0 },
    {
      key: 'blend', label: 'Mode de fusion', type: 'select', def: 'lighter',
      options: [['lighter', 'Additif (lumineux)'], ['source-over', 'Normal'], ['screen', 'Screen'], ['lighten', 'Éclaircir']],
    },
    { key: 'bgTransparent', label: 'Fond transparent', type: 'toggle', def: false },
  ];

  VV.baseDefaults = {
    design: 'ribbon',
    colors: ['#1e5bff', '#7b3cff', '#b05cff', '#2a7bff'],
    bg: '#000000',
  };

  /** Fusionne une config partielle avec les défauts (communs + tous les designs) */
  VV.resolveConfig = function (partial = {}) {
    const cfg = { ...VV.baseDefaults };
    VV.commonParams.forEach((p) => (cfg[p.key] = p.def));
    Object.values(VV.designs).forEach((d) => (d.params || []).forEach((p) => {
      if (!(p.key in cfg)) cfg[p.key] = p.def;
    }));
    Object.assign(cfg, JSON.parse(JSON.stringify(partial || {})));
    if (!VV.designs[cfg.design]) cfg.design = VV.designOrder[0];
    if (!Array.isArray(cfg.colors) || !cfg.colors.length) cfg.colors = VV.baseDefaults.colors.slice();
    return cfg;
  };

  /** Ne garde que les clés utiles au design courant (pour exporter un JSON propre) */
  VV.compactConfig = function (cfg) {
    const out = { design: cfg.design, colors: cfg.colors.slice(), bg: cfg.bg };
    VV.commonParams.forEach((p) => (out[p.key] = cfg[p.key]));
    (VV.designs[cfg.design].params || []).forEach((p) => (out[p.key] = cfg[p.key]));
    return out;
  };

  /* ---------- Visualizer : dessine un design sur un canvas ---------- */
  VV.Visualizer = class {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {{config?:object, dprCap?:number}} opts
     */
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dprCap = opts.dprCap || 2;
      this.config = VV.resolveConfig(opts.config);
      this.state = {};
      this.time = 0;
      this.last = performance.now();
    }

    setConfig(partial) {
      const prev = this.config.design;
      this.config = VV.resolveConfig(partial);
      if (prev !== this.config.design) this.state = {};
    }

    resize() {
      const r = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
      const W = Math.max(1, Math.round(r.width * dpr));
      const H = Math.max(1, Math.round(r.height * dpr));
      if (this.canvas.width !== W || this.canvas.height !== H) {
        this.canvas.width = W;
        this.canvas.height = H;
      }
      this.dpr = dpr;
      this.w = Math.max(1, r.width);
      this.h = Math.max(1, r.height);
    }

    /**
     * @param {object} features — fourni par AudioEngine.features
     */
    render(features) {
      const now = performance.now();
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      const c = this.config;
      this.time += dt * c.speed;

      this.resize();
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      // Fond (avec traînée éventuelle)
      if (c.bgTransparent) {
        ctx.clearRect(0, 0, this.w, this.h);
      } else {
        ctx.globalAlpha = 1 - c.trails;
        ctx.fillStyle = c.bg;
        ctx.fillRect(0, 0, this.w, this.h);
        ctx.globalAlpha = 1;
      }

      // Vue des features ajustée à la sensibilité de CETTE config
      const s = c.sensitivity;
      const t = this.time;
      const breath = c.idle * 0.18 * (0.6 + 0.4 * Math.sin(t * 1.7));
      const fx = {
        level: Math.min(1.5, features.level * s),
        band: (x) => Math.min(1.5, features.band(x) * s),
        wave: features.wave,
        idle: breath, // petite énergie de base quand c'est silencieux
        active: features.level > 0.01,
      };

      const design = VV.designs[c.design];
      ctx.save();
      ctx.globalCompositeOperation = c.blend;
      design.draw(ctx, this.w, this.h, fx, c, this.state, t);
      ctx.restore();
    }
  };
})();
