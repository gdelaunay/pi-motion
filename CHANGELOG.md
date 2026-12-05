# Changelog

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
