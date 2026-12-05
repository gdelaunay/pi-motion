# Changelog

## 1.1.0 - 2026-12-05

- `ui.camera` in the kit: zoom / pan / roll / 3D sweep (`persp` + `ry`/`rx`), applied to an
  inner wrapper of a scene - the whole frame can move, with per-layer parallax.
- New demo station "Camera moves" (workshop, station 7): the full frame dollies, rolls and
  sweeps in 3D across a small landscape.
- Generic Chromium-browser detection: shared `scripts/browser.js` (well-known paths,
  Windows App Paths registry, PATH on Linux) used by `qa-cdp.js`, `export-cdp.js`, `peak.js`.
- `peak.js` now prints the absolute `S.master({ gain })` to set (the measured peak includes
  the current master gain - it is not a delta).
- `new-film.js --dark`: derived palette shades retargeted for a dark `--ground` (default light).
- README: precise requirements, npm/git install instructions, demo GIF.

## 1.0.0 - 2026-12-05

First public release.

- Deterministic `render(t)` engine, pure HTML/CSS/JS — no dependency, no build, no server.
- Scaffolding (`new-film.js`) with 16:9 / 9:16 / 1:1 / 4:5 pre-defined formats and a `--dark` theme flag.
- Synthesized music (`audio.js`): programs, patterns, drums, FX, master bus.
- QA scripts: `qa-cdp.js` (dedicated headless Chrome, PNG instants + `film.errors`),
  `qa.js` (Playwright fallback), `peak.js` (audio level — prints the absolute `S.master`
  gain to set).
- Exports: `export-cdp.js` / `export-mp4.js` (MP4 with sound, GIF, transparent ProRes 4444),
  `pack.js` (single readable HTML file).
- 6-scene demo in `examples/demo/`.
