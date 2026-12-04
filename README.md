# pi-motion

Skill du coding agent **pi** : générer des films motion-design à la demande — storyboard,
scènes, musique synthétisée, QA déterministe, export. Le moteur est du HTML/CSS/JS **pur** :
zéro dépendance, zéro build, chaque image est une fonction pure du temps (`render(t)`).

Chargé par pi, le skill expose un workflow complet (explorer → storyboard → scènes → musique →
QA → export). Sans pi, le kit fonctionne aussi à la main : voir `references/api.md`.

## Démarrage rapide (sans pi)

```bash
node scripts/new-film.js ../mon-film intro features outro   # scaffold d'un film (16:9)
node scripts/new-film.js ../mon-film intro --format 9:16   # vertical, pour les réseaux
# écrire les scènes dans ../mon-film/scenes/*.js (api.md), puis :
node scripts/pack.js ../mon-film                            # → standalone.html autonome
node scripts/qa.js ../mon-film                              # rend les instants clés + erreurs
node scripts/export-mp4.js ../mon-film 30 film.mp4          # MP4 (Playwright + ffmpeg)
```

Sous pi avec le browser harness : l'export passe par CDP directement, **avec le son** —
`browser_run_script` sur `scripts/export-cdp.js`, params `{ dir, fps, out }`. Aucun npm
install requis (voir `SKILL.md`).

Ou simplement ouvrir `examples/starter/player.html` (double-clic) pour voir le starter tourner.

## Structure

| Entrée | Rôle |
|---|---|
| `SKILL.md` | Instructions du skill (workflow) |
| `assets/kit/` | Le moteur copié dans chaque film : `engine.js`, `audio.js`, `widgets.js`, `style.css`, templates |
| `scripts/` | `new-film.js` (scaffold), `qa.js` (QA sans harness), `pack.js` (standalone.html), `export-mp4.js` (MP4) |
| `references/` | `api.md` (doc d'authoring), `techniques.md` (catalogue d'ambition), `claude-motion-capacites.md` (provenance) |
| `examples/starter/` | Film starter complet (2 scènes), tel que produit par le scaffold |
| `examples/demo/` | Démo 6 scènes — le référentiel de ce que le moteur sait faire |
| `PROJECT.md` | État du projet, décisions, roadmap |

## Installation comme skill pi

Copier ce dossier dans `~/.pi/agent/skills/` (ou `.agents/skills/` du projet), puis
`/skill:pi-motion` ou simple demande (« fais-moi un film motion-design de mon projet »).

Console du lecteur : `film.render(12.5)` saute à l'instant 12,5 s ; `film.END` ; `film.scenes`.
