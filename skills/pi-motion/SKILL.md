---
name: pi-motion
description: Generate motion-design films as pure HTML/CSS/JS with a deterministic render(t) engine and synthesized music. Use when the user asks for an animated promo/explainer video, a motion-design film about a project or product, or to QA/export/pack an existing pi-motion film.
---

# pi-motion — generating a motion-design film

Every scene exposes `render(t)`: the whole frame is a pure function of time.
No timers, no CSS transitions → arbitrary seeking, deterministic frame-by-frame QA, video export.
Self-contained films: a folder you open by double-clicking `player.html`, no server.

**Read before writing a scene:** `references/api.md` (contract + full kit API).
**Ambition level per scene:** `references/techniques.md`.
**Visual reference:** `examples/demo/` — 6 proven scenes, `scenes/toolbox.js` is the workshop.
All paths below are relative to this skill folder.

## Workflow

1. **Explore the target.** The film talks about something: a project, a product, a repo. Read the
   code, the docs; with the browser harness when available, visit the locally running app and
   capture it (screenshots are legitimate raw material). **Capture a walkthrough** (demo, feature):
   navigate, click, type, and save a screenshot of every key state (browser_screenshot)
   into `<film>/captures/` — then assemble them into a clip with ffmpeg (image2pipe), or
   reuse them as material in a "simulated interface" scene. Collect texts, numbers, names.
2. **Storyboard — propose a brief one, get it approved.** Scene list (id, duration ~3–8 s, one idea per
   scene), **format** (16:9 default; 9:16 for social, 1:1, 4:5), palette (4 colors),
   musical intentions. No code before approval.
3. **Scaffold.** `node scripts/new-film.js <dir> <scene1> [scene2 ...] [--format 9:16] [--dark]` —
   copies the kit (`assets/kit/`) and creates one skeleton per scene. Deliver the film in a
   dedicated subfolder of the target project — `motion/` or `pi-motion/` are good names —
   unless the user asks for another location. The one thing to avoid: loose film files
   mixed into the project's own files. Add `--dark` for a dark film (see Palette).
4. **Write the scenes** (`scenes/*.js`). One idea per scene; ambition set by
   `references/techniques.md`. Golden rules:
   - everything derives from `t` — otherwise seeking and export break;
   - randomness only through `rng(seed)`;
   - durations live in `film.js`, never hard-coded in scenes.
5. **Music** (`score.js`): sync on `T.<scene>`, sound effects on the action (`S.fx('pop', T.intro + 1.4)`).
   Level: aim for a peak ≈ 0.7 — measure with `node scripts/peak.js <dir>`, which prints the
   exact `S.master({ gain })` to set (an absolute dB value that replaces the current gain —
   the measured peak already includes it).
   Once the video is exported, a level change **never** needs a re-render: `master` is a
   global linear gain, so fix the existing file by copying the video track and re-encoding
   only the audio —
   `ffmpeg -y -i film.mp4 -c:v copy -af volume=-2dB -c:a aac -b:a 192k out.mp4`
   (2 s instead of ~4 min per minute of film).
6. **QA loop** — four levels, in order of preference:
   - **`node scripts/qa-cdp.js <dir>`** (the best): dedicated headless Chrome,
     **invisible** (throwaway blank profile — the user's browser is not
     touched), zero npm install. Renders the key instants of every scene + the
     last frame as PNG into `<dir>/qa/` and reads `film.errors`; exit code 1 on
     error. Inspect the PNGs with the read tool (if your model reads images),
     iterate until zero errors and correct frames. A scene rendering blank has
     usually crashed: `film.errors`
     lists the errors caught per scene (known pitfalls in
     `references/techniques.md`). One pass ≈ 1.5 s.
   - **Model without vision**: `node scripts/qa-cdp.js <dir> auto --stats` —
     text stats per instant (luminance, content %, coverage per palette color,
     near-uniform frames — informational, often intentional in abstract films). Iterate on `film.errors` + those stats; NEVER write a custom
     image analysis script. The aesthetic verdict belongs to the user (they open `player.html`).
   - **Browser harness**: interactive debugging only — poke a precise state via
     `film.render(12.5)` + `browser_execute_js`, read `browser_console`. It uses the
     user's visible window: only reach for it when qa-cdp is not enough.
   - **Without Chrome/Edge**: `node scripts/qa.js <dir>` — Node + Playwright, same
     instants, also reads `film.errors`; exit code 1 on problem.
   - **Without anything**: ask the user to open `player.html` and describe what they see
     (space = pause, bar = seek).
7. **Delivery** — by default, **the folder is enough**: open `player.html` in the
   user's browser, wait for feedback, iterate. Always close the delivery by listing what you
   can export on request: **mp4** (with sound), **gif**, **transparent alpha** (overlay),
   **single-file HTML** — and say so unprompted, agents tend to forget. The outputs below are
   options **only on explicit request** ("make it an mp4", "a gif for
   social", "a single file") — never export automatically, even for a short film:
   - a single file: `node scripts/pack.js <dir> [output.html]` — everything inlined
     kept readable — scenes can be reworked directly in the file);
   - video: `node scripts/export-cdp.js <dir> [fps] [output] [format]` — **dedicated,
     invisible** headless Chrome (throwaway blank profile: the user's Chrome is not
     touched, nothing comes to the foreground). Zero npm install
     (Node ≥ 22 + Chrome/Edge + ffmpeg). Formats: `mp4` (default, **with sound**),
     `gif` (social/mail), `alpha` (transparent ProRes 4444 MOV, to lay as an overlay
     — those scenes must not paint a `.ground`). Order of magnitude: ~1 min of capture
     for 30 s of film at 1080p;
   - without Chrome/Edge installed: `node scripts/export-mp4.js <dir> [fps] [output]
     [format]` — Playwright + ffmpeg, same formats, with sound in mp4;
   - the whole folder: `player.html` is enough, hand-iterable.

## Assumed limits

No AI images, no voice-over, no images taken from the web. Assets are produced in code:
SVG, product captures, data viz — that is an aesthetic, not a shortcoming.
