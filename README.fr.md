# pi-motion

![preview](media/preview.png)

Skill du coding agent **pi** : générer des films motion design — storyboard, scènes,
musique synthétisée, QA, export. HTML/CSS/JS pur : zéro dépendance, zéro build, et chaque
image est une fonction pure du temps (`render(t)`).

*English : [README.md](README.md).*

## Installation

```bash
pi install npm:pi-motion
```

ou depuis git : `pi install git:github.com/gdelaunay/pi-motion@v1.0.0`.
Puis simplement demander : « fais-moi un film motion design de mon projet ».

## Fonctionnalités

- **Un film = un dossier** — on ouvre `player.html` en double-clic, sans serveur ni build.
- **QA déterministe** — les instants clés de chaque scène rendus en PNG par un Chrome
  headless dédié (~1,5 s par passe), plus collecte des erreurs par scène.
- **Exports à la demande** — MP4 avec son, GIF, MOV transparent (ProRes 4444), ou un
  fichier HTML unique et lisible.
- **Tous les formats** — 16:9 par défaut, presets 9:16 / 1:1 / 4:5 au scaffolding.
- **Zéro npm install** — Node ≥ 22 + un Chrome/Edge local (+ ffmpeg pour la vidéo) ;
  Playwright en repli optionnel.

## Utilisation autonome (sans pi)

Depuis le dossier du skill :

```bash
node scripts/new-film.js ../mon-film intro features outro   # scaffolder un film (16:9)
node scripts/new-film.js ../mon-film intro --format 9:16    # vertical, pour les réseaux
# écrire les scènes dans ../mon-film/scenes/*.js — API dans references/api.md, puis :
node scripts/qa-cdp.js ../mon-film                           # QA : instants PNG + erreurs
node scripts/export-cdp.js ../mon-film 30 film.mp4           # MP4 (avec le son)
```

Démo : ouvrir `examples/demo/player.html` (double-clic) — un film en 6 scènes.

## Structure

| Entrée | Rôle |
|---|---|
| `SKILL.md` | Instructions du skill (workflow) |
| `assets/kit/` | Le moteur copié dans chaque film : `engine.js`, `audio.js`, `widgets.js`, `style.css`, `fonts/`, templates |
| `scripts/` | `new-film.js` (scaffolding), `qa-cdp.js` (QA), `qa.js` (repli Playwright), `pack.js` (HTML unique), `export-cdp.js` (vidéo), `export-mp4.js` (repli Playwright), `peak.js` (niveau audio) |
| `references/` | `api.md` (doc d'authoring), `techniques.md` (catalogue d'ambition) |
| `examples/demo/` | Démo en 6 scènes, la référence visuelle |

Console du lecteur : `film.render(12.5)` saute à l'instant 12,5 s ; `film.END` ; `film.scenes`.

## Licence

MIT — voir [LICENSE](LICENSE).
