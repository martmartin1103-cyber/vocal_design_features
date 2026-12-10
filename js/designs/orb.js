/*
 * Design "Orbe" — un cercle organique qui se déforme avec la voix,
 * plusieurs contours décalés + un cœur lumineux qui pulse.
 */
(function () {
  const { rgba, paletteAt, glow, noGlow, smoothClosed, gradient } = VV.util;

  VV.registerDesign({
    id: 'orb',
    name: 'Orbe',
    description: 'Blob circulaire qui respire et se déforme.',
    params: [
      { key: 'radius', label: 'Rayon', type: 'range', min: 0.05, max: 0.45, step: 0.01, def: 0.2 },
      { key: 'rings', label: 'Nombre de contours', type: 'range', min: 1, max: 8, step: 1, def: 3 },
      { key: 'lobes', label: 'Nombre de lobes', type: 'range', min: 1, max: 12, step: 1, def: 5 },
      { key: 'core', label: 'Cœur lumineux', type: 'range', min: 0, max: 1, step: 0.01, def: 0.6 },
    ],
    draw(ctx, w, h, fx, c, s, t) {
      const cx = w / 2, cy = h * c.yPos;
      const R = Math.min(w, h) * c.radius;
      const P = 96;
      const rings = c.rings | 0;

      // Cœur
      if (c.core > 0) {
        const rc = R * (1.1 + fx.level * 0.6 * c.amplitude);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rc * 1.6);
        g.addColorStop(0, rgba(paletteAt(c.colors, 0.5), 0.55 * c.core));
        g.addColorStop(0.5, rgba(c.colors[0], 0.18 * c.core));
        g.addColorStop(1, rgba(c.colors[0], 0));
        ctx.fillStyle = g;
        ctx.fillRect(cx - rc * 1.6, cy - rc * 1.6, rc * 3.2, rc * 3.2);
      }

      for (let i = 0; i < rings; i++) {
        const dir = i % 2 ? -1 : 1;
        const rot = t * 0.25 * dir + i * 0.7;
        const pts = [];
        for (let j = 0; j < P; j++) {
          const a = (j / P) * Math.PI * 2;
          const m = 1 - Math.abs(((j / P) * 2) % 2 - 1); // symétrique
          const e = fx.band(0.05 + m * 0.6) + fx.idle;
          const wob = 0.55 + 0.45 * Math.sin(a * c.lobes + t * 2 * dir + i * 1.3);
          const r = R * (1 + c.amplitude * 0.45 * e * wob) * (1 - i * 0.04);
          pts.push([cx + Math.cos(a + rot) * r, cy + Math.sin(a + rot) * r]);
        }
        const color = paletteAt(c.colors, rings === 1 ? 0 : i / (rings - 1));
        ctx.beginPath();
        smoothClosed(ctx, pts);
        if (c.fillOpacity > 0) {
          ctx.fillStyle = gradient(ctx, cx - R, cy - R, cx + R, cy + R, c.colors, c.fillOpacity * 0.35);
          ctx.fill();
        }
        if (c.lineWidth > 0) {
          glow(ctx, color, c.glow * 25);
          ctx.strokeStyle = rgba(color, 0.9);
          ctx.lineWidth = c.lineWidth;
          ctx.stroke();
          noGlow(ctx);
        }
      }
    },
  });
})();
