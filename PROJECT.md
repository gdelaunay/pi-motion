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
| `README.md` | Doc utilisateur du framework (API, montage, musique, export) |
| `engine.js`, `audio.js`, `widgets.js`, `style.css` | Le noyau (runtime) |
| `player.html`, `film.js`, `score.js`, `scenes/` | Projet starter qui tourne tel quel (`scenes/_template.js` = squelette) |
| `export-mp4.js` | Export vidéo image par image (Node + Playwright + ffmpeg) |
| `examples/demo/` | **La démo originale de Claude, copie complète et autonome** — 6 scènes, le meilleur référentiel de ce que le moteur sait faire |
| `references/claude-motion-capacites.md` | Capacités déclarées de Claude Motion (exploration, génération d'assets, scénario, limites) |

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
- **Skill vs extension : skill.** Tout le pipeline tient avec les outils pi existants
  (bash, web_search, browser harness = l'équivalent du Chromium+Playwright de Claude Motion).
  Une extension ne se justifierait que pour une commande interactive `/motion:export`
  ou une publication au gallery pi.
- **Dépendances externes : aucune pi-package requise** (harness déjà installé).
  Binaires locaux à la demande : ffmpeg (vidéo), Node+Playwright (export MP4),
  ImageMagick / Python+matplotlib (optionnels).

## Points forts vs Claude Motion (ses limites annoncées)

- API privée / DB du client : **accessible** (exécution locale, pas de liste blanche réseau).
- Serveur en arrière-plan : **persiste** (pas de coupure après la réponse).
- Mêmes limites assumées : pas d'images IA, pas de voix off, pas d'images prises sur le web.

## Roadmap

1. ✅ Noyau extrait + starter fonctionnel + démo importée + capacités documentées
2. ⬜ `scripts/pack.js` — export `standalone.html` (concat + inline CSS + minify via esbuild
   si dispo, fonts base64 en option)
3. ⬜ Skill `pi-motion/` : SKILL.md (workflow : explorer → référencer → storyboard →
   scènes → musique → QA boucle browser via `render(t)` → export) + kit en assets + scripts
4. ⬜ (optionnel) package pi pour publication (`pi install`), license MIT

