/*
 * Design "Ondes sinusoïdales" — plusieurs sinusoïdes colorées superposées,
 * atténuées sur les bords, dont l'amplitude suit la voix.
 */
(function () {
  const { rgba, paletteAt, glow, noGlow, smoothPath } = VV.util;

  VV.registerDesign({
    id: 'sine',
    name: 'Ondes sinusoïdales',
    description: 'Sinusoïdes colorées superposées, façon assistant vocal.',
    params: [
      { key: 'waves', label: 'Nombre d’ondes', type: 'range', min: 1, max: 8, step: 1, def: 4 },
      { key: 'frequency', label: 'Fréquence des ondes', type: 'range', min: 0.5, max: 6, step: 0.1, def: 1.6 },
      { key: 'taper', label: 'Atténuation des bords', type: 'range', min: 0.5, max: 6, step: 0.1, def: 2 },
      { key: 'mirror', label: 'Effet miroir', type: 'toggle', def: true },
    ],
    draw(ctx, w, h, fx, c, s, t) {
      const base = h * c.yPos;
      const amp = h * 0.28 * c.amplitude;
      const N = Math.max(60, Math.ceil(w / 4));
      const W = c.waves | 0;

      for (let i = 0; i < W; i++) {
        const color = paletteAt(c.colors, W === 1 ? 0 : i / (W - 1));
        const freq = c.frequency * (1 + i * 0.27);
        const phase = t * (1.2 + i * 0.35) * 2 + i * 1.7;
        const e = fx.band(0.06 + (i / Math.max(1, W)) * 0.5) * 0.8 + fx.level * 0.4 + fx.idle;
        const A = amp * e * (1 - i * 0.06);
        for (const sign of c.mirror ? [1, -1] : [1]) {
          const pts = [];
          for (let j = 0; j < N; j++) {
            const x = j / (N - 1);
            const env = Math.pow(Math.sin(Math.PI * x), c.taper);
            pts.push([x * w, base + sign * A * env * Math.sin(2 * Math.PI * freq * x + phase)]);
          }
          if (c.fillOpacity > 0) {
            ctx.beginPath();
            smoothPath(ctx, pts);
            ctx.lineTo(w, base);
            ctx.lineTo(0, base);
            ctx.closePath();
            ctx.fillStyle = rgba(color, c.fillOpacity * 0.6);
            ctx.fill();
          }
          if (c.lineWidth > 0) {
            glow(ctx, color, c.glow * 22);
            ctx.beginPath();
            smoothPath(ctx, pts);
            ctx.strokeStyle = rgba(color, 0.95);
            ctx.lineWidth = c.lineWidth;
            ctx.stroke();
            noGlow(ctx);
          }
        }
      }
    },
  });
})();
