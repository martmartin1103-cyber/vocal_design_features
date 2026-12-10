/*
 * Design "Oscilloscope" — la forme d'onde brute (domaine temporel),
 * avec échos des frames précédentes.
 */
(function () {
  const { gradient, rgba, paletteAt, glow, noGlow, smoothPath } = VV.util;

  VV.registerDesign({
    id: 'scope',
    name: 'Oscilloscope',
    description: 'Forme d’onde brute du signal, avec échos.',
    params: [
      { key: 'echoes', label: 'Échos', type: 'range', min: 0, max: 10, step: 1, def: 4 },
      { key: 'echoOffset', label: 'Décalage des échos', type: 'range', min: 0, max: 20, step: 0.5, def: 5 },
      { key: 'taperEdges', label: 'Bords atténués', type: 'toggle', def: true },
    ],
    draw(ctx, w, h, fx, c, s, t) {
      const base = h * c.yPos;
      const amp = h * 0.45 * c.amplitude * Math.min(2, c.sensitivity);
      const src = fx.wave;
      const n = src.length;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1);
        const env = c.taperEdges ? Math.sin(Math.PI * x) : 1;
        const idle = fx.idle * 0.15 * Math.sin(x * 18 + t * 4);
        pts.push([x * w, base + (src[i] + idle) * amp * env]);
      }
      s.hist = s.hist || [];
      s.hist.unshift(pts);
      s.hist.length = Math.min(s.hist.length, (c.echoes | 0) + 1);

      for (let k = s.hist.length - 1; k >= 0; k--) {
        const a = 1 - k / (s.hist.length + 0.5);
        const off = k * c.echoOffset;
        const p = s.hist[k].map(([x, y]) => [x, y + off * (k % 2 ? -1 : 1)]);
        if (k === 0) glow(ctx, rgba(paletteAt(c.colors, 0.5), 0.9), c.glow * 24);
        ctx.beginPath();
        smoothPath(ctx, p);
        ctx.strokeStyle = gradient(ctx, 0, 0, w, 0, c.colors, a);
        ctx.lineWidth = Math.max(0.5, c.lineWidth * (k === 0 ? 1 : 0.6));
        ctx.stroke();
        noGlow(ctx);
      }
    },
  });
})();
