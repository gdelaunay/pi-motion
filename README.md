# pi-motion

![preview](media/preview.png)

Skill for the **pi** coding agent: generate motion-design films — storyboard, scenes,
synthesized music, QA, export. Pure HTML/CSS/JS: no dependency, no build, and every
frame is a pure function of time (`render(t)`).

*Français : [README.fr.md](README.fr.md).*

## Install

```bash
pi install npm:pi-motion
```

or from git: `pi install git:github.com/gdelaunay/pi-motion@v1.0.0`.
Then just ask: "make a motion-design film about my project".

## Features

- **Films as a folder** — open `player.html` by double-click, no server, no build.
- **Deterministic QA** — key instants of every scene rendered to PNG by a dedicated
  headless Chrome (~1.5 s per pass), plus per-scene error collection.
- **Exports on request** — MP4 with sound, GIF, transparent MOV (ProRes 4444), or a
  single readable HTML file.
- **Any aspect ratio** — 16:9 default, 9:16 / 1:1 / 4:5 presets at scaffold time.
- **Zero npm install** — Node ≥ 22 + a local Chrome/Edge (+ ffmpeg for video);
  Playwright is an optional fallback.

## Standalone use (without pi)

From the skill folder:

```bash
node scripts/new-film.js ../my-film intro features outro   # scaffold a film (16:9)
node scripts/new-film.js ../my-film intro --format 9:16    # vertical, for social
# write the scenes in ../my-film/scenes/*.js — API in references/api.md, then:
node scripts/qa-cdp.js ../my-film                           # QA: PNG instants + errors
node scripts/export-cdp.js ../my-film 30 film.mp4           # MP4 (with sound)
```

Demo: open `examples/demo/player.html` (double-click) — a 6-scene film.

## Structure

| Entry | Role |
|---|---|
| `SKILL.md` | Skill instructions (workflow) |
| `assets/kit/` | The engine copied into every film: `engine.js`, `audio.js`, `widgets.js`, `style.css`, `fonts/`, templates |
| `scripts/` | `new-film.js` (scaffold), `qa-cdp.js` (QA), `qa.js` (Playwright fallback), `pack.js` (single HTML file), `export-cdp.js` (video), `export-mp4.js` (Playwright fallback), `peak.js` (audio level) |
| `references/` | `api.md` (authoring doc), `techniques.md` (ambition catalog) |
| `examples/demo/` | 6-scene demo, the visual reference |

Player console: `film.render(12.5)` jumps to instant 12.5 s; `film.END`; `film.scenes`.

## License

MIT — see [LICENSE](LICENSE).
