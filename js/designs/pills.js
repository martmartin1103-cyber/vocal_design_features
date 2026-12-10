/*
 * Design "Pilules" — quelques capsules colorées qui s'étirent
 * avec la voix (style indicateur d'assistant vocal).
 */
(function () {
  const { roundRect, paletteAt, glow, noGlow, rgba } = VV.util;

  VV.registerDesign({
    id: 'pills',
    name: 'Pilules',
    description: 'Capsules colorées qui s’étirent au rythme de la voix.',
    params: [
      { key: 'pillCount', label: 'Nombre de pilules', type: 'range', min: 1, max: 12, step: 1, def: 4 },
      { key: 'pillSize', label: 'Taille', type: 'range', min: 6, max: 80, step: 1, def: 26 },
      { key: 'pillGap', label: 'Espacement', type: 'range', min: 0, max: 2, step: 0.05, def: 0.6 },
      { key: 'pillStretch', label: 'Étirement max', type: 'range', min: 0.5, max: 10, step: 0.1, def: 4 },
    ],
    draw(ctx, w, h, fx, c, s, t) {
      const n = c.pillCount | 0;
      const size = c.pillSize;
      const gap = size * c.pillGap;
      const total = n * size + (n - 1) * gap;
      const x0 = (w - total) / 2;
      const cy = h * c.yPos;
      if (!s.v || s.v.length !== n) s.v = new Float32Array(n);

      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0.3 : i / (n - 1);
        const idle = fx.idle * (0.5 + 0.5 * Math.sin(t * 4 - i * 0.9));
        const target = fx.band(0.08 + u * 0.5) * c.amplitude + idle;
        s.v[i] += (target - s.v[i]) * (target > s.v[i] ? 0.5 : 0.18);
        const ph = size * (1 + s.v[i] * c.pillStretch);
        const x = x0 + i * (size + gap);
        const color = paletteAt(c.colors, u);
        glow(ctx, color, c.glow * 22);
        ctx.fillStyle = rgba(color, Math.max(0.15, 0.4 + c.fillOpacity * 0.6));
        ctx.beginPath();
        roundRect(ctx, x, cy - ph / 2, size, ph, size / 2);
        ctx.fill();
        noGlow(ctx);
      }
    },
  });
})();
