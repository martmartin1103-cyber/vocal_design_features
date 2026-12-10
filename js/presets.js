/*
 * presets.js — variantes prêtes à l'emploi. Chaque preset est une config
 * PARTIELLE : les clés absentes prennent les valeurs par défaut.
 * Pour ajouter un design : copier un bloc et changer les valeurs.
 */
(function () {
  VV.presets = [
    {
      name: 'Aurore (capture)',
      config: {
        design: 'ribbon', colors: ['#1e5bff', '#7b3cff', '#b05cff', '#2a7bff'], bg: '#000000',
        glow: 0.8, lineWidth: 2, layers: 4, bumps: 5, spread: 0.26, thickness: 14, haze: 0.6, fillOpacity: 0.35,
      },
    },
    {
      name: 'Néon cyan/rose',
      config: {
        design: 'ribbon', colors: ['#00e5ff', '#7c4dff', '#ff2bd6'], bg: '#05010d',
        glow: 1.1, lineWidth: 1.5, layers: 6, bumps: 7, spread: 0.35, thickness: 6, haze: 0.4, cross: 0.85,
      },
    },
    {
      name: 'Ruban large doux',
      config: {
        design: 'ribbon', colors: ['#3a7bd5', '#00d2ff'], bg: '#020814',
        glow: 0.5, lineWidth: 3, layers: 3, bumps: 3, spread: 0.6, thickness: 30, haze: 0.8, fillOpacity: 0.5, cross: 0.3,
      },
    },
    {
      name: 'Ondes pastel',
      config: {
        design: 'sine', colors: ['#3ee6ff', '#7c5cff', '#ff4fd8'], bg: '#07070f',
        waves: 4, frequency: 1.6, taper: 2, glow: 0.7, lineWidth: 2, fillOpacity: 0.18,
      },
    },
    {
      name: 'Égaliseur sunset',
      config: {
        design: 'bars', colors: ['#ff7a18', '#ff3d77', '#7a2cff'], bg: '#0b0612',
        barCount: 40, barGap: 0.4, centered: true, symmetric: true, glow: 0.6,
      },
    },
    {
      name: 'Égaliseur minimal',
      config: {
        design: 'bars', colors: ['#ffffff'], bg: '#000000', blend: 'source-over',
        barCount: 64, barGap: 0.55, barMin: 2, centered: false, symmetric: false, yPos: 0.7, glow: 0, fillOpacity: 0.4,
      },
    },
    {
      name: 'Orbe violet',
      config: {
        design: 'orb', colors: ['#4f46e5', '#a855f7', '#ec4899'], bg: '#030014',
        radius: 0.2, rings: 3, lobes: 5, core: 0.7, glow: 0.9, lineWidth: 2,
      },
    },
    {
      name: 'Orbe corail',
      config: {
        design: 'orb', colors: ['#ff9966', '#ff5e62'], bg: '#120606',
        radius: 0.16, rings: 5, lobes: 3, core: 0.4, glow: 0.6, lineWidth: 1.25, fillOpacity: 0.15,
      },
    },
    {
      name: 'Oscillo rétro',
      config: {
        design: 'scope', colors: ['#39ff14', '#b6ff00'], bg: '#010801',
        echoes: 3, echoOffset: 0, glow: 1, lineWidth: 2, trails: 0.6, amplitude: 1.2,
      },
    },
    {
      name: 'Pilules assistant',
      config: {
        design: 'pills', colors: ['#5b8cff', '#ff5b7f', '#ffc85b', '#3ddc97'], bg: '#0d0f14', blend: 'source-over',
        pillCount: 4, pillSize: 26, pillStretch: 4, glow: 0.5, fillOpacity: 1,
      },
    },
    {
      name: 'Aura douce',
      config: {
        design: 'aura', colors: ['#2b5876', '#4e4376', '#b06ab3', '#4facfe'], bg: '#000000',
        blobs: 5, blobSize: 0.5, drift: 0.5, glow: 0.8,
      },
    },
    {
      name: 'Clair (fond blanc)',
      config: {
        design: 'ribbon', colors: ['#2563eb', '#7c3aed', '#db2777'], bg: '#ffffff', blend: 'source-over',
        glow: 0.3, lineWidth: 2.5, layers: 3, haze: 0.25, fillOpacity: 0.2, thickness: 10,
      },
    },
  ];
})();
