/*
 * Design "Aura" — grandes taches de lumière floues qui gonflent
 * avec la voix (effet ambiant plein écran, très léger à calculer).
 */
(function () {
  const { rgba, paletteAt } = VV.util;

  VV.registerDesign({
    id: 'aura',
    name: 'Aura',
    description: 'Nappes de lumière douces et ambiantes.',
    params: [
      { key: 'blobs', label: 'Nombre de nappes', type: 'range', min: 1, max: 10, step: 1, def: 5 },
      { key: 'blobSize', label: 'Taille des nappes', type: 'range', min: 0.1, max: 1.2, step: 0.01, def: 0.45 },
      { key: 'drift', label: 'Dérive', type: 'range', min: 0, max: 1, step: 0.01, def: 0.4 },
    ],
    draw(ctx, w, h, fx, c, s, t) {
      const n = c.blobs | 0;
      const cy = h * c.yPos;
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0.5 : i / (n - 1);
        const e = fx.band(0.05 + u * 0.6) + fx.idle;
        const x = w * (0.15 + 0.7 * u) + Math.sin(t * 0.5 + i * 2.3) * w * 0.12 * c.drift;
        const y = cy + Math.cos(t * 0.4 + i * 1.7) * h * 0.1 * c.drift;
        const r = Math.min(w, h) * c.blobSize * (0.6 + e * 0.8 * c.amplitude);
        const color = paletteAt(c.colors, u);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const a = (0.35 + c.fillOpacity * 0.5) * (0.6 + c.glow * 0.5) * (0.7 + e * 0.6);
        g.addColorStop(0, rgba(color, a));
        g.addColorStop(0.6, rgba(color, a * 0.3));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    },
  });
})();
