# pi-motion

Skill for the **pi** coding agent: generate motion-design films on demand — storyboard,
scenes, synthesized music, deterministic QA, export. The engine is **pure** HTML/CSS/JS:
no dependencies, no build, every frame is a pure function of time (`render(t)`).

Loaded by pi, the skill exposes a full workflow (explore → storyboard → scenes → music →
QA → export). Without pi, the kit also works by hand: see `references/api.md`.

*Français : [README.fr.md](README.fr.md).*

## What you get

- **Films as a folder** — open `player.html` by double-click, no server, no build.
- **Deterministic QA** — key instants of every scene rendered to PNG by a dedicated
  headless Chrome (~1.5 s per pass), plus per-scene error collection.
- **Exports on request** — MP4 **with sound**, GIF, transparent MOV (ProRes 4444),
  standalone `standalone.html` (CSS + JS inlined, fonts as data: URIs) — kept
  readable so the recipient can rework the scenes right in the file.
- **Any aspect ratio** — 16:9 default, plus 9:16 / 1:1 / 4:5 presets at scaffold time.
- **Zero npm install** — Node ≥ 22 + a local Chrome/Edge (+ ffmpeg for video) is all
  you need; Playwright is an optional fallback.

## Quick start (without pi)

```bash
node scripts/new-film.js ../my-film intro features outro   # scaffold a film (16:9)
node scripts/new-film.js ../my-film intro --format 9:16    # vertical, for social
# write the scenes in ../my-film/scenes/*.js (see references/api.md), then:
node scripts/qa-cdp.js ../my-film                           # key instants + errors
node scripts/pack.js ../my-film                             # → standalone.html
node scripts/export-cdp.js ../my-film 30 film.mp4           # MP4 (Chrome + ffmpeg, with sound)
```

Video export: `node scripts/export-cdp.js <dir> [fps] [output] [format]` — launches a
dedicated headless Chrome (throwaway blank profile: nothing shows up, the user's
Chrome is not touched), **with sound** in mp4.

Or just open `examples/demo/player.html` (double-click) to see the 6-scene demo run.

## Structure

| Entry | Role |
|---|---|
| `SKILL.md` | Skill instructions (workflow) |
| `assets/kit/` | The engine copied into every film: `engine.js`, `audio.js`, `widgets.js`, `style.css`, `fonts/`, templates. **Only copy of the engine.** |
| `scripts/` | `new-film.js` (scaffold), `qa-cdp.js` (QA through a dedicated headless Chrome), `qa.js` (Playwright QA fallback), `pack.js` (standalone.html, readable), `export-cdp.js` (video through a dedicated headless Chrome), `export-mp4.js` (Playwright fallback), `peak.js` (audio level measurement) |
| `references/` | `api.md` (authoring doc), `techniques.md` (ambition catalog) |
| `examples/demo/` | 6-scene demo, the visual reference for what the engine can do — loads `engine.js`/`audio.js`/`widgets.js` straight from `assets/kit/`, only keeps its own presentation layer (`player.html`, `style.css`, `fonts/`, scenes) |
| `PROJECT.md` | Project state, decisions, roadmap (French) |

## Installing as a pi skill

Copy this folder into `~/.pi/agent/skills/` (or the project's `.agents/skills/`), then
`/skill:pi-motion` or just ask ("make me a motion-design film about my project").

Player console: `film.render(12.5)` jumps to instant 12.5 s; `film.END`; `film.scenes`.

## License

MIT — see [LICENSE](LICENSE).
