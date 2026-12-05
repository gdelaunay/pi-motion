<div align="center">

# pi-motion

**Générer des films motion design avec l'agent pi — storyboard, scènes, musique synthétisée, QA déterministe et export.**

[![npm](https://img.shields.io/npm/v/pi-motion?color=98971a)](https://www.npmjs.com/package/pi-motion)
[![Node](https://img.shields.io/badge/node-%E2%89%A5%2022-b8bb26)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[**English**](README.md) · [**Changelog**](CHANGELOG.md)

</div>

---

<div align="center">

<img src="https://raw.githubusercontent.com/gdelaunay/pi-motion/main/media/preview.gif" alt="démo pi-motion" width="480" />

*Un film en 6 scènes généré par le skill — [démo complète](skills/pi-motion/examples/demo/player.html).*

</div>

Tout est en HTML/CSS/JS ordinaire — zéro dépendance, zéro build — et chaque image est une fonction pure du temps (`render(t)`). Tout ce qui apparaît à l'écran est écrit ou capturé en code : formes, typographie, graphiques, captures du produit. Aucune image générée par IA.

- **Un film = un dossier** — on ouvre `player.html` en double-clic, sans serveur ni build.
- **QA déterministe** — les instants clés de chaque scène rendus en PNG par un Chrome headless dédié (~1,5 s par passe), plus collecte des erreurs par scène.
- **Exports à la demande** — MP4 avec son, GIF, MOV transparent (ProRes 4444), ou un fichier HTML unique et lisible.
- **Tous les formats** — 16:9 par défaut, presets 9:16 / 1:1 / 4:5 au scaffolding.

## Prérequis

- **[Node](https://nodejs.org) ≥ 22** — déjà requis par pi lui-même.
- **Un [navigateur Chromium](https://helium.computer)** (Chrome, Edge, Helium, Brave…) — QA et export vidéo.
- **Playwright** — repli optionnel si aucun navigateur Chromium n'est disponible ; il télécharge le sien (`npm i playwright`, `npx playwright install chromium`).
- **[ffmpeg](https://ffmpeg.org)** — export vidéo (MP4 / GIF / alpha).

## Installation

```bash
pi install npm:pi-motion
```

ou depuis git : `pi install git:github.com/gdelaunay/pi-motion@v1.0.0`.
Puis simplement demander : *« fais-moi un film motion design de mon projet »*.

## Utilisation autonome (sans pi)

Depuis le dossier du skill :

```bash
node scripts/new-film.js ../mon-film intro features outro   # scaffolder un film (16:9)
node scripts/new-film.js ../mon-film intro --format 9:16    # vertical, pour les réseaux
# écrire les scènes dans ../mon-film/scenes/*.js — API dans references/api.md, puis :
node scripts/qa-cdp.js ../mon-film                           # QA : instants PNG + erreurs
node scripts/export-cdp.js ../mon-film 30 film.mp4           # MP4 (avec le son)
```

Démo : `examples/demo/player.html` — un film en 6 scènes, à ouvrir en double-clic.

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
