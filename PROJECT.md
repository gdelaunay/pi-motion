# pi-motion — état du projet

## Ce que c'est

Un mini-framework d'animation motion-design en HTML/CSS/JS pur, sans dépendance ni build.
Réécriture « clean-room » du moteur de **Claude Motion** (le mode vidéo de Claude) :
le code de `engine.js` / `audio.js` est original — son auteur n'a jamais eu accès au code
source propriétaire, seulement à l'architecture vue de l'intérieur.

Objectif final : un **skill du coding agent pi** qui génère des films motion-design à la
demande (pipeline complet : exploration du projet cible, références, storyboard, scènes,
musique, QA automatique, export).

## Contenu du dossier

| Entrée | Rôle |
|---|---|
| `SKILL.md` | Instructions du skill — le workflow complet (explorer → storyboard → scènes → musique → QA → export) |
| `assets/kit/` | Le moteur copié dans chaque film : `engine.js`, `audio.js`, `widgets.js`, `style.css`, templates (`player.html`, `score.js`, `scenes/_template.js`) |
| `scripts/` | `new-film.js` (scaffold), `qa-cdp.js` (QA via Chrome headless dédié), `qa.js` (QA fallback Playwright), `pack.js` (standalone.html), `export-cdp.js` (MP4/GIF/MOV via Chrome headless dédié, avec son), `export-mp4.js` (fallback Playwright) |
| `references/` | `api.md` (doc d'authoring), `techniques.md` (catalogue) |
| `examples/demo/` | **La démo originale, complète et autonome** — 6 scènes, le meilleur référentiel de ce que le moteur sait faire. Charge le kit directement depuis `assets/kit/` (aucune copie du moteur) ; garde sa propre couche de présentation (`player.html`, `style.css`, `fonts/`, scènes). |
| `README.md` / `README.fr.md` | Doc du dépôt (anglais par défaut) + démarrage rapide sans pi |

## Architecture du concept (à la Motion/Remotion)

Chaque scène expose `render(t)` : l'image entière est une fonction pure du temps.
Zéro timer, zéro transition CSS → seek arbitraire, export image par image, QA déterministe.
Montage dans `film.js` (ordres/durées/transitions), palette en 4 variables CSS,
musique synthétisée calée sur la timeline (`T.<scène>` se recale seule).

## Décisions prises

- **Copyright : position saine.** Réimplémentation from scratch par l'auteur original du film,
  qui n'a jamais eu accès au code interne du lecteur Motion : « je ne le copierais pas de toute
  façon, j'écris mes propres équivalents. » Les idées (paradigme `render(t)`, easings) ne sont
  pas protégeables, seul le code l'est.
- **Nom : pi-motion.** Le nom de travail « MotionKit » était déjà pris
  (motionkit.io, motionkitui.com) — renommé avant publication.
- **Un seul moteur versionné.** `assets/kit/` est la seule copie de `engine.js`/`audio.js` du
  dépôt : `examples/starter/` (sortie de scaffold commitée) et les copies de la démo ont été
  supprimées — la démo pointe vers `assets/kit/`. L'historique avait déjà montré le coût de
  ces copies (propagation manuelle à chaque modif du moteur ; la démo est devenue inexportable
  faute de synchro). Un artefact généré ne se versionne pas : `new-film.js` le reproduit.
- **Langue : anglais.** Skill (`SKILL.md`, `references/`, kit, scripts, README) en anglais,
  README français en `README.fr.md`. L'historique du projet (`PROJECT.md`) et le texte affiché
  dans le film de démo restent en français.
- **Export : headless dédié.** Vidéo via un Chrome/Edge `--headless=new` jetable (profil
  vierge temporaire : le Chrome de l'utilisateur n'est jamais touché, rien au premier plan),
  piloté en CDP brut sur le WebSocket natif de Node (≥ 22) : zéro dépendance npm, **son
  inclus** (partition rendue hors ligne via OfflineAudioContext, WAV par `audio.js
  renderWav()` → mux ffmpeg). `--disable-gpu` : le readback GPU était le bottleneck
  (870 → 60 ms par image 1080p, ×14) — 30 s de film ≈ 1 min de capture. Le coût restant
  est l'encodage PNG de la capture, pas le rendu (≈ 2 ms/frame) : `optimizeForSpeed`
  (mêmes pixels, compression libpng rapide) fait passer `skill-demo` de 132 à 82 ms par
  image et un film dense à halos de 481 à 162 ms. Playwright
  (`export-mp4.js`) garde le fallback si aucun Chrome/Edge local ; non testé en local.
- **QA : headless aussi.** `scripts/qa-cdp.js` réutilise le lanceur de l'export
  (profil vierge, CDP brut) : instants clés en PNG + lecture de `film.errors`, ~1,5 s
  par passe, invisible. Le browser harness garde deux rôles : capture de parcours
  (exploration de la cible, étape 1) et débogage interactif ponctuel. Le headful est
  réservé à la livraison — l'utilisateur regarde le film.
- **Formats : un film = un ratio.** `width`/`height` déclarés dans film.js (défaut 1920×1080),
  presets au scaffold (`new-film.js --format 9:16|1:1|4:5`), export/QA lisent `film.W/H`.
  Pas de conversion automatique — un film vertical se scénarise verticalement.
- **Sorties : parité Motion atteinte.** MP4 avec son, GIF (palette ffmpeg), MOV transparent
  (ProRes 4444 + alpha pour l'overlay, fond retiré en authoring), ratios multiples,
  standalone.html (≈ « CSS/JS à intégrer dans un site »), captures de parcours via le harness.
  Lottie/SVG animé : assumé non couvert (réécriture du renderer pour un format d'export
  radicalement différent ; le standalone joue déjà ce rôle).
- **Skill vs extension : skill.** Tout le pipeline tient avec les outils pi existants
  (bash, web_search, browser harness = l'équivalent du Chromium+Playwright de Claude Motion).
  Une extension ne se justifierait que pour une commande interactive `/motion:export`
  ou une publication au gallery pi.
- **Dépendances externes : aucune pi-package requise** (harness déjà installé).
  Binaires locaux à la demande : ffmpeg + Chrome/Edge (vidéo), Playwright (fallback export),
  ImageMagick / Python+matplotlib (optionnels).

## Points forts vs Claude Motion (ses limites annoncées)

- API privée / DB du client : **accessible** (exécution locale, pas de liste blanche réseau).
- Serveur en arrière-plan : **persiste** (pas de coupure après la réponse).
- Mêmes limites assumées : pas d'images IA, pas de voix off, pas d'images prises sur le web.

## Roadmap

1. ✅ Noyau extrait + scaffold fonctionnel + démo importée + capacités documentées
2. ✅ `scripts/pack.js` — export `standalone.html` (inline, polices en data: URI ; lisible par principe — les scènes restent retouchables dans le fichier)
3. ✅ Skill : `SKILL.md` (workflow : explorer → storyboard → scènes → musique → QA à 3 niveaux →
   export) + kit en `assets/` + scripts (`new-film.js`, `qa.js` fallback sans harness)
4. ✅ Licence MIT + doc bilingue (`README.md` anglais, `README.fr.md`) + nettoyage : un seul
   moteur versionné, plus de sortie de scaffold dans le dépôt
5. ⬜ (optionnel) package pi pour publication (`pi install`)

