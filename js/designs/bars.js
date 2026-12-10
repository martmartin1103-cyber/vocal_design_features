/*
 * Design "Égaliseur" — barres arrondies, symétriques ou non,
 * avec chute douce et reflet optionnel.
 */
(function () {
  const { gradient, roundRect, glow, noGlow, paletteAt, rgba } = VV.util;

  VV.registerDesign({
    id: 'bars',
    name: 'Égaliseur (barres)',
    description: 'Barres de fréquence arrondies, centrées ou posées.',
    params: [
      { key: 'barCount', label: 'Nombre de barres', type: 'range', min: 4, max: 128, step: 1, def: 48 },
      { key: 'barGap', label: 'Espacement', type: 'range', min: 0, max: 0.9, step: 0.01, def: 0.35 },
      { key: 'barRadius', label: 'Arrondi', type: 'range', min: 0, max: 1, step: 0.01, def: 1 },
      { key: 'barMin', label: 'Hauteur minimale', type: 'range', min: 0, max: 30, step: 1, def: 4 },
      { key: 'centered', label: 'Centré verticalement (miroir)', type: 'toggle', def: true },
      { key: 'symmetric', label: 'Symétrique gauche/droite', type: 'toggle', def: true },
      { key: 'barWidthPct', label: 'Largeur occupée', type: 'range', min: 0.2, max: 1, step: 0.01, def: 0.8 },
    ],
    draw(ctx, w, h, fx, c, s, t) {
      const n = c.barCount | 0;
      const totalW = w * c.barWidthPct;
      const x0 = (w - totalW) / 2;
      const slot = totalW / n;
      const bw = Math.max(1, slot * (1 - c.barGap));
      const maxH = h * 0.42 * c.amplitude;
      const base = h * c.yPos;
      if (!s.vals || s.vals.length !== n) s.vals = new Float32Array(n);

      ctx.fillStyle = gradient(ctx, x0, 0, x0 + totalW, 0, c.colors, 1);
      glow(ctx, rgba(paletteAt(c.colors, 0.5), 0.8), c.glow * 20);
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0.5 : i / (n - 1);
        const pos = c.symmetric ? Math.abs(u - 0.5) * 2 : u; // graves au centre si symétrique
        const idle = fx.idle * (0.5 + 0.5 * Math.sin(t * 3 + i * 0.5));
        const target = fx.band(pos * 0.85) + idle;
        s.vals[i] += (target - s.vals[i]) * (target > s.vals[i] ? 0.6 : 0.15);
        const bh = c.barMin + s.vals[i] * maxH;
        const x = x0 + i * slot + (slot - bw) / 2;
        const y = c.centered ? base - bh / 2 : base - bh;
        ctx.beginPath();
        roundRect(ctx, x, y, bw, bh, (bw / 2) * c.barRadius);
        ctx.fill();
      }
      noGlow(ctx);

      // Reflet discret sous les barres (mode posé)
      if (!c.centered && c.fillOpacity > 0) {
        ctx.globalAlpha = c.fillOpacity * 0.5;
        for (let i = 0; i < n; i++) {
          const bh = (c.barMin + s.vals[i] * maxH) * 0.35;
          const x = x0 + i * slot + (slot - bw) / 2;
          ctx.beginPath();
          roundRect(ctx, x, base + 4, bw, bh, (bw / 2) * c.barRadius);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    },
  });
})();
