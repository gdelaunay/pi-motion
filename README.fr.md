# pi-motion

Skill du coding agent **pi** : générer des films motion-design à la demande — storyboard,
scènes, musique synthétisée, QA déterministe, export. Le moteur est du HTML/CSS/JS **pur** :
zéro dépendance, zéro build, chaque image est une fonction pure du temps (`render(t)`).

Chargé par pi, le skill expose un workflow complet (explorer → storyboard → scènes → musique →
QA → export). Sans pi, le kit fonctionne aussi à la main : voir `references/api.md`.

*English : [README.md](README.md).*

## Ce que ça donne

- **Un film = un dossier** — on ouvre `player.html` en double-clic, sans serveur ni build.
- **QA déterministe** — les instants clés de chaque scène rendus en PNG par un Chrome headless
  dédié (~1,5 s par passe), plus la collecte des erreurs par scène.
- **Exports à la demande** — MP4 **avec le son**, GIF, MOV transparent (ProRes 4444),
  `standalone.html` autonome (CSS + JS inlinés, polices en data: URI) — gardé lisible
  pour que le destinataire puisse retravailler les scènes directement dans le fichier.
- **Tous les ratios** — 16:9 par défaut, presets 9:16 / 1:1 / 4:5 au scaffold.
- **Zéro npm install** — Node ≥ 22 + un Chrome/Edge local (+ ffmpeg pour la vidéo) suffisent ;
  Playwright est un fallback optionnel.

## Démarrage rapide (sans pi)

```bash
node scripts/new-film.js ../mon-film intro features outro   # scaffold d'un film (16:9)
node scripts/new-film.js ../mon-film intro --format 9:16   # vertical, pour les réseaux
# écrire les scènes dans ../mon-film/scenes/*.js (voir references/api.md), puis :
node scripts/qa-cdp.js ../mon-film                           # rend les instants clés + erreurs
node scripts/pack.js ../mon-film                             # → standalone.html
node scripts/export-cdp.js ../mon-film 30 film.mp4           # MP4 (Chrome + ffmpeg, avec le son)
```

Export vidéo : `node scripts/export-cdp.js <dossier> [fps] [sortie] [format]` — lance un
Chrome headless dédié (profil vierge temporaire : rien ne s'affiche, le Chrome de
l'utilisateur n'est pas touché), **avec le son** en mp4.

Ou simplement ouvrir `examples/demo/player.html` (double-clic) pour voir la démo 6 scènes tourner.

## Structure

| Entrée | Rôle |
|---|---|
| `SKILL.md` | Instructions du skill (workflow) |
| `assets/kit/` | Le moteur copié dans chaque film : `engine.js`, `audio.js`, `widgets.js`, `style.css`, `fonts/`, templates. **Seule copie du moteur.** |
| `scripts/` | `new-film.js` (scaffold), `qa-cdp.js` (QA via Chrome headless dédié), `qa.js` (QA fallback Playwright), `pack.js` (standalone.html, lisible), `export-cdp.js` (vidéo via Chrome headless dédié), `export-mp4.js` (fallback Playwright), `peak.js` (mesure du niveau audio) |
| `references/` | `api.md` (doc d'authoring), `techniques.md` (catalogue d'ambition) |
| `examples/demo/` | Démo 6 scènes, le référentiel visuel de ce que le moteur sait faire — charge `engine.js`/`audio.js`/`widgets.js` directement depuis `assets/kit/`, ne garde que sa couche de présentation (`player.html`, `style.css`, `fonts/`, scènes) |
| `PROJECT.md` | État du projet, décisions, roadmap (français) |

## Installation comme skill pi

Copier ce dossier dans `~/.pi/agent/skills/` (ou `.agents/skills/` du projet), puis
`/skill:pi-motion` ou simple demande (« fais-moi un film motion-design de mon projet »).

Console du lecteur : `film.render(12.5)` saute à l'instant 12,5 s ; `film.END` ; `film.scenes`.

## Licence

MIT — voir [LICENSE](LICENSE).
