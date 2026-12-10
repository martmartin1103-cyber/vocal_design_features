/*
 * app.js — interface de démonstration : sources, lecteur, panneau de
 * réglages généré à partir des schémas de paramètres, presets, galerie.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const LS_CONFIG = 'vv.config';
  const LS_PRESETS = 'vv.userPresets';

  const engine = new VV.AudioEngine({ bands: 32 });
  const media = $('media');
  const viz = new VV.Visualizer($('viz'));

  let config = VV.resolveConfig(load(LS_CONFIG) || VV.presets[0].config);
  let activePreset = load(LS_CONFIG) ? null : VV.presets[0].name;
  let userPresets = load(LS_PRESETS) || [];
  let gallery = []; // [{viz, el, preset}]

  /* ---------- Persistance ---------- */
  function load(k) {
    try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; }
  }
  function save(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ }
  }
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('show'), 1800);
  }

  /* ---------- Application de la config ---------- */
  let jsonTimer;
  function apply({ rebuild = false } = {}) {
    viz.setConfig(config);
    // Interface sombre sur fond clair (contraste automatique)
    const [r, g, b] = VV.util.hexToRgb(config.bg);
    $('stage').classList.toggle('light', !config.bgTransparent && (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6);
    save(LS_CONFIG, VV.compactConfig(config));
    if (rebuild) buildUI();
    clearTimeout(jsonTimer);
    jsonTimer = setTimeout(() => ($('jsonBox').value = JSON.stringify(VV.compactConfig(config), null, 2)), 150);
    document.querySelectorAll('.g-item').forEach((el) => el.classList.toggle('active', el.dataset.name === activePreset));
  }

  function setConfig(partial, presetName = null) {
    config = VV.resolveConfig(partial);
    activePreset = presetName;
    apply({ rebuild: true });
  }

  /* ---------- Construction du panneau ---------- */
  function paramControl(p) {
    const wrap = document.createElement('div');
    wrap.className = 'param';
    const v = config[p.key];
    if (p.type === 'toggle') {
      wrap.innerHTML = `<label class="toggle"><input type="checkbox" ${v ? 'checked' : ''}/> ${p.label}</label>`;
      wrap.querySelector('input').addEventListener('change', (e) => {
        config[p.key] = e.target.checked;
        activePreset = null;
        apply();
        markPresets();
      });
    } else if (p.type === 'select') {
      wrap.innerHTML = `<div class="lbl">${p.label}</div><select>${p.options
        .map(([val, lab]) => `<option value="${val}" ${val === v ? 'selected' : ''}>${lab}</option>`).join('')}</select>`;
      wrap.querySelector('select').addEventListener('change', (e) => {
        config[p.key] = e.target.value;
        activePreset = null;
        apply();
        markPresets();
      });
    } else {
      wrap.innerHTML = `<div class="lbl"><span>${p.label}</span><span class="val">${fmt(v, p)}</span></div>
        <input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${v}"/>`;
      const out = wrap.querySelector('.val');
      wrap.querySelector('input').addEventListener('input', (e) => {
        config[p.key] = parseFloat(e.target.value);
        out.textContent = fmt(config[p.key], p);
        activePreset = null;
        apply();
        markPresets();
      });
    }
    return wrap;
  }
  const fmt = (v, p) => (p.step >= 1 ? String(Math.round(v)) : Number(v).toFixed(2));

  function buildParams() {
    const d = VV.designs[config.design];
    const dp = $('designParams');
    dp.innerHTML = '';
    (d.params || []).forEach((p) => dp.appendChild(paramControl(p)));
    const cp = $('commonParams');
    cp.innerHTML = '';
    VV.commonParams.forEach((p) => cp.appendChild(paramControl(p)));
    $('designDesc').textContent = d.description || '';
  }

  function buildDesigns() {
    const el = $('designList');
    el.innerHTML = '';
    VV.designOrder.forEach((id) => {
      const b = document.createElement('button');
      b.className = 'chip' + (id === config.design ? ' on' : '');
      b.textContent = VV.designs[id].name;
      b.onclick = () => {
        config.design = id;
        activePreset = null;
        apply({ rebuild: true });
      };
      el.appendChild(b);
    });
  }

  function allPresets() {
    return [...VV.presets, ...userPresets.map((p) => ({ ...p, user: true }))];
  }

  function buildPresets() {
    const el = $('presetList');
    el.innerHTML = '';
    allPresets().forEach((p) => {
      const b = document.createElement('button');
      b.className = 'chip' + (p.name === activePreset ? ' on' : '');
      b.dataset.name = p.name;
      const cols = p.config.colors || VV.baseDefaults.colors;
      b.innerHTML = `<span class="sw" style="background:linear-gradient(90deg,${cols.join(',')})"></span>${p.name}`;
      if (p.user) {
        const x = document.createElement('span');
        x.className = 'del';
        x.textContent = '✕';
        x.title = 'Supprimer ce preset';
        x.onclick = (e) => {
          e.stopPropagation();
          userPresets = userPresets.filter((u) => u.name !== p.name);
          save(LS_PRESETS, userPresets);
          buildPresets();
          if (!$('gallery').hidden) buildGallery();
        };
        b.appendChild(x);
      }
      b.onclick = () => setConfig(p.config, p.name);
      el.appendChild(b);
    });
  }
  function markPresets() {
    document.querySelectorAll('#presetList .chip').forEach((c) => c.classList.toggle('on', c.dataset.name === activePreset));
  }

  function buildColors() {
    const el = $('colorList');
    el.innerHTML = '';
    config.colors.forEach((col, i) => {
      const w = document.createElement('div');
      w.className = 'c';
      const inp = document.createElement('input');
      inp.type = 'color';
      inp.value = col;
      inp.oninput = (e) => {
        config.colors[i] = e.target.value;
        activePreset = null;
        apply();
      };
      w.appendChild(inp);
      if (config.colors.length > 1) {
        const del = document.createElement('button');
        del.textContent = '✕';
        del.onclick = () => {
          config.colors.splice(i, 1);
          activePreset = null;
          apply({ rebuild: true });
        };
        w.appendChild(del);
      }
      el.appendChild(w);
    });
    if (config.colors.length < 6) {
      const add = document.createElement('button');
      add.className = 'btn';
      add.textContent = '+';
      add.title = 'Ajouter une couleur au dégradé';
      add.onclick = () => {
        config.colors.push(randomColor());
        activePreset = null;
        apply({ rebuild: true });
      };
      el.appendChild(add);
    }
    $('bgColor').value = config.bg;
  }

  function buildUI() {
    buildPresets();
    buildDesigns();
    buildColors();
    buildParams();
  }

  $('bgColor').addEventListener('input', (e) => {
    config.bg = e.target.value;
    activePreset = null;
    apply();
  });

  /* ---------- Aléatoire ---------- */
  function randomColor() {
    const h = Math.random() * 360, s = 70 + Math.random() * 30, l = 50 + Math.random() * 15;
    const k = (n) => (n + h / 30) % 12;
    const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    const f = (n) => Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
    return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  function rnd(p) {
    if (p.type === 'toggle') return Math.random() < 0.5;
    if (p.type === 'select') return p.options[(Math.random() * p.options.length) | 0][0];
    const v = p.min + Math.random() * (p.max - p.min);
    return Math.round(v / p.step) * p.step;
  }
  $('btnRandom').onclick = () => {
    const design = VV.designOrder[(Math.random() * VV.designOrder.length) | 0];
    const cfg = { design, colors: Array.from({ length: 2 + ((Math.random() * 3) | 0) }, randomColor), bg: '#000000' };
    (VV.designs[design].params || []).forEach((p) => (cfg[p.key] = rnd(p)));
    cfg.glow = 0.3 + Math.random() * 0.9;
    cfg.lineWidth = 1 + Math.random() * 3;
    cfg.fillOpacity = Math.random() * 0.6;
    setConfig(cfg);
    toast('Design aléatoire généré');
  };

  /* ---------- Presets utilisateur ---------- */
  $('btnSavePreset').onclick = () => {
    const name = $('presetName').value.trim() || 'Mon design ' + (userPresets.length + 1);
    $('presetName').value = '';
    userPresets = userPresets.filter((p) => p.name !== name);
    userPresets.push({ name, config: VV.compactConfig(config) });
    save(LS_PRESETS, userPresets);
    activePreset = name;
    buildPresets();
    if (!$('gallery').hidden) buildGallery();
    toast('Preset enregistré');
  };

  /* ---------- JSON import / export ---------- */
  $('btnCopy').onclick = async () => {
    const txt = JSON.stringify(VV.compactConfig(config), null, 2);
    try { await navigator.clipboard.writeText(txt); toast('JSON copié'); } catch (e) { $('jsonBox').select(); toast('Sélectionné : Ctrl+C'); }
  };
  $('btnExport').onclick = () => {
    const blob = new Blob([JSON.stringify(VV.compactConfig(config), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `voice-viz-${config.design}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('importInput').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try { setConfig(JSON.parse(await f.text())); toast('Configuration importée'); } catch (err) { toast('JSON invalide'); }
    e.target.value = '';
  };
  $('btnApplyJson').onclick = () => {
    try { setConfig(JSON.parse($('jsonBox').value)); toast('JSON appliqué'); } catch (err) { toast('JSON invalide'); }
  };
  $('btnReset').onclick = () => setConfig(VV.presets[0].config, VV.presets[0].name);

  /* ---------- Sources ---------- */
  function setSourceLabel(txt, title) {
    $('sourceLabel').textContent = txt;
    if (title) $('title').textContent = title;
    $('btnMic').classList.toggle('on', engine.mode === 'mic');
    $('btnDemo').classList.toggle('on', engine.mode === 'demo');
  }

  let objectUrl;
  function loadFile(file) {
    if (!file) return;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    engine.useMediaElement(media);
    media.src = objectUrl;
    media.playbackRate = rate;
    const isVideo = file.type.startsWith('video');
    media.classList.toggle('visible', isVideo && $('showVideo').checked);
    media.dataset.video = isVideo ? '1' : '';
    media.play().catch(() => {});
    setSourceLabel(isVideo ? 'Vidéo' : 'Audio', file.name.replace(/\.[^.]+$/, ''));
  }
  $('fileInput').onchange = (e) => loadFile(e.target.files[0]);
  $('showVideo').onchange = (e) => media.classList.toggle('visible', e.target.checked && !!media.dataset.video && engine.mode === 'media');

  $('btnMic').onclick = async () => {
    if (engine.mode === 'mic') {
      engine.stopMic();
      setSourceLabel('Aucune source');
      return;
    }
    try {
      await engine.useMic();
      media.classList.remove('visible');
      setSourceLabel('Micro en direct', 'Micro — parlez !');
    } catch (e) {
      toast('Micro refusé ou indisponible (https requis)');
    }
  };
  $('btnDemo').onclick = () => {
    if (engine.mode === 'demo') {
      engine.stopDemo();
      setSourceLabel('Aucune source');
      return;
    }
    engine.startDemo();
    media.classList.remove('visible');
    setSourceLabel('Voix synthétique de démo', 'Démo — voix synthétique');
  };

  // Glisser-déposer
  const stage = $('stage');
  ['dragenter', 'dragover'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); stage.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); stage.classList.remove('drag'); }));
  stage.addEventListener('drop', (e) => loadFile(e.dataTransfer.files[0]));

  /* ---------- Lecteur ---------- */
  const rates = [0.75, 1, 1.25, 1.5, 2];
  let rate = 1;
  const tfmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

  $('btnPlay').onclick = () => {
    if (engine.mode === 'demo') return engine.toggleDemo();
    if (engine.mode === 'mic') return;
    if (!media.src) return toast('Choisissez d’abord un fichier ou la voix démo');
    engine.useMediaElement(media);
    media.paused ? media.play() : media.pause();
  };
  $('btnBack').onclick = () => { if (media.src) media.currentTime = Math.max(0, media.currentTime - 10); };
  $('btnFwd').onclick = () => { if (media.src) media.currentTime = Math.min(media.duration || 0, media.currentTime + 10); };
  $('btnRate').onclick = () => {
    rate = rates[(rates.indexOf(rate) + 1) % rates.length];
    media.playbackRate = rate;
    $('btnRate').textContent = rate + 'x';
  };
  let seeking = false;
  $('seek').addEventListener('input', () => {
    seeking = true;
    if (media.duration) media.currentTime = ($('seek').value / 1000) * media.duration;
  });
  $('seek').addEventListener('change', () => (seeking = false));

  function updatePlayer() {
    let playing = false;
    if (engine.mode === 'media') {
      playing = !media.paused;
      $('tCur').textContent = tfmt(media.currentTime);
      $('tDur').textContent = tfmt(media.duration);
      if (!seeking && media.duration) $('seek').value = (media.currentTime / media.duration) * 1000;
    } else if (engine.mode === 'demo') {
      playing = engine.demoPlaying;
    }
    $('btnPlay').textContent = playing ? '❚❚' : '▶';
  }

  /* ---------- Galerie de comparaison ---------- */
  function buildGallery() {
    const g = $('gallery');
    g.innerHTML = '';
    gallery = allPresets().map((p) => {
      const el = document.createElement('div');
      el.className = 'g-item' + (p.name === activePreset ? ' active' : '');
      el.dataset.name = p.name;
      const cv = document.createElement('canvas');
      el.appendChild(cv);
      const lab = document.createElement('span');
      lab.textContent = p.name;
      el.appendChild(lab);
      el.onclick = () => setConfig(p.config, p.name);
      g.appendChild(el);
      return { el, viz: new VV.Visualizer(cv, { config: p.config, dprCap: 1 }) };
    });
  }
  $('btnGallery').onclick = () => {
    const g = $('gallery');
    g.hidden = !g.hidden;
    $('btnGallery').classList.toggle('on', !g.hidden);
    $('viz').style.opacity = g.hidden ? 1 : 0.25;
    if (!g.hidden) buildGallery();
    else gallery = [];
  };

  /* ---------- Divers ---------- */
  $('btnPanel').onclick = () => $('app').classList.toggle('panel-hidden');
  $('btnFullscreen').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };
  if (window.innerWidth < 900) $('app').classList.add('panel-hidden');
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.code === 'Space') { e.preventDefault(); $('btnPlay').click(); }
    if (e.key === 'g') $('btnGallery').click();
    if (e.key === 'r') $('btnRandom').click();
  });

  /* ---------- Boucle de rendu ---------- */
  function frame() {
    const f = engine.update();
    viz.render(f);
    for (const g of gallery) g.viz.render(f);
    updatePlayer();
    requestAnimationFrame(frame);
  }

  buildUI();
  apply();
  // API exposée pour tester depuis la console
  VV.app = { engine, viz, setConfig, getConfig: () => VV.compactConfig(config) };
  requestAnimationFrame(frame);
})();
