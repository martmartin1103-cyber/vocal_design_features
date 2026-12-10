/*
 * Design "Ruban lumineux" — reproduction du rendu de la capture :
 * une ligne horizontale lumineuse sur toute la largeur, qui se soulève
 * au centre en plusieurs "bosses" douces quand la voix parle.
 *
 * Construction :
 *  - plusieurs couches de courbes (layers) qui se croisent légèrement ;
 *  - chaque courbe = somme de gaussiennes (bosses) dont la hauteur suit
 *    une bande de fréquence, et dont la position dérive lentement ;
 *  - une enveloppe gaussienne (spread) garde les bords plats ;
 *  - un halo (haze) dégradé au-dessus + une lueur (shadowBlur) + fusion additive.
 */
(function () {
  const { gauss, gradient, rgba, smoothPath, paletteAt, glow, noGlow } = VV.util;

  VV.registerDesign({
    id: 'ribbon',
    name: 'Ruban lumineux',
    description: 'Ligne lumineuse qui ondule au centre (style de la capture).',
    params: [
      { key: 'layers', label: 'Nombre de couches', type: 'range', min: 1, max: 8, step: 1, def: 4 },
      { key: 'bumps', label: 'Nombre de bosses', type: 'range', min: 1, max: 9, step: 1, def: 5 },
      { key: 'spread', label: 'Largeur de la zone animée', type: 'range', min: 0.08, max: 0.8, step: 0.01, def: 0.28 },
      { key: 'thickness', label: 'Épaisseur du ruban', type: 'range', min: 0, max: 60, step: 1, def: 14 },
      { key: 'haze', label: 'Halo au-dessus', type: 'range', min: 0, max: 1, step: 0.01, def: 0.55 },
      { key: 'cross', label: 'Croisement des couches', type: 'range', min: 0, max: 1, step: 0.01, def: 0.6 },
    ],
    draw(ctx, w, h, fx, c, s, t) {
      const base = h * c.yPos;
      const amp = h * 0.2 * c.amplitude;
      const N = Math.max(40, Math.ceil(w / 5));
      const L = c.layers | 0;
      const K = c.bumps | 0;
      const cols = c.colors;
      const midColor = paletteAt(cols, 0.5);

      const layers = [];
      for (let i = 0; i < L; i++) {
        const pts = [];
        const layerScale = 1 - (i / Math.max(1, L)) * 0.35;
        for (let j = 0; j < N; j++) {
          const x = j / (N - 1);
          const env = gauss((x - 0.5) / c.spread);
          let d = 0;
          for (let k = 0; k < K; k++) {
            const off = K === 1 ? 0 : (k / (K - 1) - 0.5);
            const ck = 0.5 + off * c.spread * 1.6 + 0.05 * Math.sin(t * 0.6 + i * 1.3 + k * 2.1);
            const wk = c.spread * (0.22 + 0.08 * Math.sin(t * 0.4 + k));
            // chaque bosse écoute une zone du spectre de la voix (150 Hz → 3 kHz environ)
            const e = fx.band(0.08 + (K === 1 ? 0.2 : (k / (K - 1)) * 0.55)) + fx.idle;
            const mod = (1 - c.cross) + c.cross * 1.25 * Math.sin(t * 0.9 + i * 2.4 + k * 1.9);
            d += e * mod * gauss((x - ck) / wk);
          }
          pts.push([x * w, base - env * amp * d * layerScale]);
        }
        layers.push(pts);
      }

      // 1) Halo (brume colorée au-dessus de la courbe principale)
      if (c.haze > 0) {
        const hh = h * 0.35 * c.haze * (0.6 + 0.6 * fx.level);
        const top = layers[0];
        ctx.beginPath();
        smoothPath(ctx, top);
        ctx.lineTo(w, base - hh);
        ctx.lineTo(0, base - hh);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, base, 0, base - hh);
        g.addColorStop(0, rgba(midColor, 0.45 * c.haze));
        g.addColorStop(0.35, rgba(cols[0], 0.18 * c.haze));
        g.addColorStop(1, rgba(cols[0], 0));
        ctx.fillStyle = g;
        ctx.fill();
      }

      // 2) Corps des rubans + 3) trait lumineux
      layers.forEach((pts, i) => {
        const a = 1 - i * (0.5 / Math.max(1, L));
        if (c.fillOpacity > 0 && c.thickness > 0) {
          ctx.beginPath();
          smoothPath(ctx, pts);
          const back = pts.map(([x, y]) => [x, y + c.thickness * (0.4 + 0.6 * (base - y + 4) / (amp + 4))]).reverse();
          smoothPath(ctx, back, false);
          ctx.closePath();
          ctx.fillStyle = gradient(ctx, 0, 0, w, 0, cols, c.fillOpacity * a * 0.8);
          ctx.fill();
        }
        if (c.lineWidth > 0) {
          glow(ctx, rgba(paletteAt(cols, i / Math.max(1, L - 1)), 0.9), c.glow * 28);
          ctx.beginPath();
          smoothPath(ctx, pts);
          ctx.strokeStyle = gradient(ctx, 0, 0, w, 0, cols, a);
          ctx.lineWidth = c.lineWidth * (i === 0 ? 1 : 0.7);
          ctx.lineJoin = ctx.lineCap = 'round';
          ctx.stroke();
          noGlow(ctx);
        }
      });
    },
  });
})();
