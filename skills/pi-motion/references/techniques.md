# Technique catalog

Ambition level per scene, from proven to feasible. The code of the proven techniques lives in
`examples/demo/scenes/` (especially `toolbox.js`, "the workshop").

## Covered by the demo (copy/adapt directly)

"Slides in and settles" entrances (`ui.enter`), overshoot-then-settle (`eob`), word-by-word text
(`TextFx`), keyboard typing (`typist`), counter (`count`), bouncing ball, self-drawing line,
circle→square→flower morphing, bars/rings, confetti, card flipping in 3D,
squash/stretch with a trail, parallax, camera moves (`ui.camera`: dolly, roll, 3D sweep),
4 transitions (`fade`, `push`,
`wipe`, `iris`), music + sound effects synced to the image.

## Additionally feasible (finished-product level)

- **Illustration**: real SVG scenes (landscapes, cutaway machines) with light/shadows/textures;
  any style (paper cut-out, gouache, blueprint, pixel art, linocut).
- **Camera moves** (`ui.camera`): dolly/zoom toward a subject (`ox`/`oy` on it), pan (`x`/`y`),
  roll, and true 3D sweeps (`persp` + `ry`/`rx`) - the DOM is real geometry, the viewing angle
  really changes, and text stays vectorial so a zoom never blurs. Apply it to an inner wrapper
  of the scene, never the layer itself (transitions own the layer transform). Depth: 2-3 nested
  layers translated at different rates against the same value = parallax. String several moves
  over one station, always returning to identity so the cut stays clean.
- **Transformations**: continuous morphing of one shape into another, an object becoming another without a cut.
- **Living motion**: anticipation, bounce and settle, squash on impact,
  arcing trajectories, motion blur on fast objects.
- **Effect loops**: smoke, rain, leaves, flocks of birds, particles, water.
- **Animated type**: text that splits, becomes the object it names, hand-drawn underlines.
- **Data**: numbers, charts that build themselves, gauges, maps with routes.
- **Simulated interface**: cursor clicking, menus, typing, zoom into the detail.
- **2.5D**: flipped cards, CSS perspective, simulated depth.
- **3D / WebGL**: a real three.js scene, or an imported GL project (a shader background, a
  product's effect), renders fine in the export — 6–30 ms/frame, the screenshot remains the
  dominant cost. The only condition is the clock: an imported animation that owns its own
  loop (`requestAnimationFrame` + `performance.now()`) must give it up and be driven from `t`,
  otherwise the exported film runs 2–10× slower than the player and seeking breaks.
  See the clock idiom below.

## Weak spots (avoid or fake)

Photorealism, character acting in close-up, AI-generated images/video,
voice-over. No images taken from the web (rights): visuals are produced in code (SVG,
product captures, optional matplotlib) or supplied by the client.

## Quick idioms

```js
// Settled entrance
ui.enter(el, t, 0.2, 80);
// Overshoots then settles (card, modal)
const p = eob(seg(t, 0.2, 1.1));
// Deterministic particles/dust
const r = rng(i + 1); // fixed positions; flicker: eo((t * 0.8 + i * 0.37) % 1)
// The background never holds still
ui.drift(grid, t);
// Imported animation that owns its own clock (rAF, performance.now):
// stop its loop, then feed it t — render(t) stays pure. Without this the export
// renders slower than real time, so the motion would not be the one you saw.
bg.pause();                 // drop its own loop
bg.phase = base + t;        // the effect's time becomes a function of t
bg.draw();                  // optional: draw now instead of waiting for rAF
```

## Known pitfalls

Observed in practice; each one costs a blank scene or hours of debugging.

- **Blank scene = crashed scene.** The engine catches scene errors
  (`engine.js`: try/catch + console.error per frame) so playback never dies.
  Every catch is recorded in `film.errors` (one entry per
  scene×phase×message): a white scene usually crashed on the first line
  of its `render()` — read `film.errors` or the console.
- **Destructure everything you use** from `kit` (`seg`, `eo`, `eio`, `eob`,
  `lerp`, `clamp`, `clamp01`, `rng`, `TextFx`, `typist`, `count`…). A helper
  that is not destructured = caught `ReferenceError` = silent dead scene.
- **Shared file** (a helpers file, `widgets.js`…): declare its `<script>` in `player.html`.
  `pack.js` only inlines declared scripts — an omitted file will be missing from the
  standalone or the export.
- **Several roots in a single `h()`**: everything is wrapped in a `<div>`
  automatically (absolutely positioned children are unaffected, the `<div>` has
  no style). Historically `h()` kept only the first element and dropped
  the rest silently — typical symptom: `render X : Cannot read properties of
  null (reading 'style')` on every scene at once.
- **SVG: gradient shared between shapes** → `gradientUnits="userSpaceOnUse"`,
  otherwise the gradient restarts per shape (visible seams at the joints).
- **Stacking**: a haze, veil or vignette placed after the subject
  erases it. Give the subject a `z-index`, or place the effect before it.
- **Cost per frame**: avoid `filter: blur()` on dozens of elements at
  1920×1080 — the export renders in software (`--disable-gpu`) and pays for every frame.
  Prefer pre-softened `radial-gradient`, a grain generated once on
  `<canvas>`, and animate `transform`/`opacity`.
- **Audio level**: aim for a peak around 0.7 after the montage. Measure with
  `node scripts/peak.js <dir>`: it renders the score offline (so the peak it reports
  **already includes the master gain set in the score**) and prints the exact
  `S.master({ gain })` to set — an **absolute dB value that replaces the current
  gain**, not a delta. Never eyeball the dB yourself from the measured peak.
- **2D canvas (material)**: the kit is DOM/SVG; a full-frame `<canvas>` per scene
  remains the right answer for organic material (grass, dust, ink).
  Observed pitfalls: an invalid `fillStyle` (`'rgb(NaN,NaN,NaN)'` from a `mix()` that only
  chews hex) is **silent** — the canvas keeps the previous color, without an
  error; `globalAlpha` must be reset after use; one
  `createRadialGradient` per frame is expensive in software rendering (pre-generate when
  possible); a CSS `transform` on a full-frame canvas resamples
  1920×1080 every frame — move the camera inside the drawing (`ctx.setTransform`), not
  the DOM; `init()` runs before `fit()` → `getBoundingClientRect()` values are in
  stage pixels; a grading layer (grain/vignette) placed on `#stage` survives —
  the engine only resets the zIndex of `.scene` layers (1|2).
