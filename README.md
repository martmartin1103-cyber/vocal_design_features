# vocal_design_features — Visualiseur de voix (POC)

Reproduction de l'effet « onde lumineuse qui réagit à la voix » (lecteur audio type
résumé audio / podcast IA), en version **simple, modulaire et personnalisable**.

👉 Ouvrir `index.html` dans un navigateur (aucune installation, aucun build).
Pour le **micro**, servir en `https` ou `localhost` : `python3 -m http.server` puis http://localhost:8000.

## Comment fonctionne la feature

```
source audio ─► AnalyserNode (FFT, Web Audio API) ─► haut-parleurs
                      │
                      ├─ spectre de fréquences ─► 32 bandes log (graves → aigus), lissées
                      └─ forme d'onde brute    ─► niveau global (RMS)
                                   │
                                   ▼
             design (canvas 2D) : courbes / barres / orbe… pilotées par ces valeurs 0..1
```

1. **Analyse** (`js/audio.js`) : à chaque frame (60 fps), la Web Audio API donne le spectre de
   l'instant. On le regroupe en bandes sur une échelle logarithmique (comme l'oreille), puis on
   lisse : *attaque rapide* (réagit vite quand la voix monte) et *relâche lente* (retombe en douceur).
   C'est ce lissage qui donne l'aspect « organique ».
2. **Rendu** (`js/designs/*.js`) : le design de la capture (« Ruban lumineux ») est une ligne
   horizontale ; au centre, plusieurs **bosses gaussiennes** dont la hauteur suit chacune une bande
   de fréquence de la voix. Plusieurs couches décalées se croisent, une **enveloppe** garde les bords
   plats, et l'éclat vient d'un **halo dégradé + `shadowBlur` + fusion additive** (`lighter`).
3. Une petite **animation au repos** évite un écran figé pendant les silences.

## Fonctionnalités

- Sources : **fichier audio ou vidéo** (mp3, wav, m4a, mp4…, glisser-déposer accepté),
  **micro** en direct, **voix de démo** synthétique (pour tester sans fichier).
- Lecteur : lecture/pause, ±10 s, barre de progression, vitesse 0.75x → 2x, vignette vidéo.
- **7 designs** : Ruban lumineux, Ondes sinusoïdales, Égaliseur, Orbe, Oscilloscope, Pilules, Aura.
- **12 presets** + presets perso (sauvés dans le navigateur) + bouton **aléatoire**.
- Réglages : palette de 1 à 6 couleurs, fond (ou transparent), amplitude, sensibilité, vitesse,
  lueur, épaisseur, remplissage, position, traînée, mode de fusion + réglages propres à chaque design.
- **Mode « Comparer »** : tous les presets animés en même temps sur le même son ; clic = appliquer.
- Configuration **JSON** : copier / exporter / importer / éditer à la main.
- Raccourcis : `espace` lecture, `g` galerie, `r` aléatoire.

## Structure

```
index.html            page de démo
css/style.css
js/core.js            utilitaires, registre de designs, paramètres communs, classe Visualizer
js/audio.js           AudioEngine (fichier / micro / démo → bandes + niveau + forme d'onde)
js/designs/*.js       un fichier = un design
js/presets.js         variantes prêtes à l'emploi
js/app.js             interface (panneau généré automatiquement depuis les schémas)
```

## Ajouter un design

Créer `js/designs/mon-design.js`, puis l'ajouter dans `index.html` :

```js
VV.registerDesign({
  id: 'mon-design',
  name: 'Mon design',
  params: [ // apparaissent automatiquement dans le panneau
    { key: 'taille', label: 'Taille', type: 'range', min: 0, max: 1, step: 0.01, def: 0.5 },
  ],
  draw(ctx, w, h, fx, cfg, state, t) {
    // fx.level (0..1), fx.band(x) avec x ∈ [0,1] graves→aigus, fx.wave (forme d'onde), fx.idle
    // cfg.colors, cfg.amplitude, cfg.taille…  state = mémoire libre entre frames, t = temps
  },
});
```

## Réutiliser dans un autre projet

```html
<script src="js/core.js"></script><script src="js/audio.js"></script>
<script src="js/designs/ribbon.js"></script>
<script>
  const engine = new VV.AudioEngine();
  const viz = new VV.Visualizer(document.querySelector('canvas'), {
    config: { design: 'ribbon', colors: ['#1e5bff', '#b05cff'] }, // ou un JSON exporté
  });
  engine.useMediaElement(document.querySelector('audio')); // après un clic utilisateur
  (function loop() { viz.render(engine.update()); requestAnimationFrame(loop); })();
</script>
```
