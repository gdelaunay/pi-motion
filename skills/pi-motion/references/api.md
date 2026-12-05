# API — writing a pi-motion film

Full kit documentation. Scene skeleton: `assets/kit/scenes/_template.js`.
Visual reference: `examples/demo/` (6 scenes, everything the engine can do).

## Principle

Every scene exposes `render(t)`: it computes **all** of its frame from the time `t`
(seconds since its start). No CSS transitions, no timers. You can therefore jump to
any instant, step backwards, render frame by frame to export video —
and the frame is always identical.

## A film folder (self-contained — double-click `player.html`, no server)

| File | Role |
|---|---|
| `engine.js`, `audio.js` | **Core** — clock, scenes, transitions, synth. Do not touch. |
| `widgets.js` | Windows, "slides in and settles" entrances, background drift. |
| `style.css` | Theme: the palette reduces to 4 variables at the top of `#stage`. |
| `player.html` | Player + script loading (one line per scene). |
| `film.js` | The montage: order, durations, transitions. This is where you retime the film. |
| `scenes/*.js` | One scene per file. |
| `score.js` | The music (optional — without it the film is silent). |

Player console: `film.render(12.5)` shows instant 12.5 s; `film.play()` / `film.pause()`;
`film.END`; `film.scenes` (with each scene's `.start` and `.dur`).

## Writing a scene

Contract:

- `init(kit)` — builds the DOM **once** (`kit.stage` = the scene layer).
  Remember the elements with `Object.assign(this, {...})`.
- `render(t, kit)` — called on every frame with **the scene's** kit (`kit.stage` =
  its layer); recomputes everything from `t` alone. Careful: the global `kit` does not
  expose `stage` — inside `render`, read elements from `this`/`kit.stage`, not
  from `kit`.
  Forbidden: timers, CSS transitions, state accumulating between frames.

### Kit API (in scenes: `const { seg, eo, ... } = kit;`)

| Function | Role |
|---|---|
| `seg(t, a, b)` | 0 → 1 between instants a and b (the basis of everything) |
| `lerp(a, b, p)` | linear interpolation |
| `eo` / `ei` / `eio` / `eob(x, s)` | easing curves: decelerates / accelerates / symmetric / overshoots then settles |
| `rng(seed)` | **deterministic** random: same seed → same values on every frame |
| `h(html)` / `esc(s)` | create an element from HTML (multiple roots are wrapped automatically) / escape text |
| `typist(text, t0, cps)` | typing effect → `.count(t)` = number of visible characters, `.end` = end of typing |
| `count(el, t, t0, t1, {from})` | animates a number written in the HTML ("+12,480", "72%") up to its final value |
| `TextFx.fadeFromRight(el, t, t0, {stagger, dur, dx})` | words arrive one by one from the right |
| `TextFx.letters(el)` | splits a text into `<span class="char">` and returns them — animating those letters (ripped out, scattered…) is up to the scene, from `t` alone |
| `ui.win(cls, title, x, y, w, h, body)` | a tool window (3-dot bar + content) |
| `ui.enter(el, t, t0, dy)` | "slides in and settles" entrance with a slight overshoot |
| `ui.drift(el, t)` | slow drift of the background grid (nothing is ever frozen) |

Constants: `kit.W` and `kit.H` = the film canvas (default 1920×1080, follows `width`/`height` in film.js). Current scene: `kit.stage`, `kit.dur`, `kit.start`.

## Palette

4 variables at the top of `#stage` in `style.css` (`--ground`, `--main`, `--second`, `--accent`)
recolor the whole film; the derived shades (`--paper`, `--rule`, `--soft`, `--ink2`, `--term`) follow.
**Theme:** the derived shades assume a **light** `--ground` (the default). For a dark film,
scaffold with `node scripts/new-film.js ... --dark` — it retargets `--paper` (slightly lighter
than the ground, not a light gray) and `--ink2` (muted text mixed toward white, not toward the
dark ground). `--rule`, `--soft` and `--term` mix into `--ground` and work either way. Started
light and turning dark later? Override `--paper`/`--ink2` by hand in `#stage`.
Fonts: change `--sans`, `--display`, `--mono` — the default fonts are **vendored in
`fonts/`** (Source Serif 4 + Commit Mono, both SIL OFL 1.1 — see `fonts/LICENSES.txt`), no external loading; drop your
own files into `fonts/` and declare them in `@font-face` at the top of `style.css`.
The default placeholder keeps a 5th free color for scenes (sage `#A3A473`).

## CSS classes provided by the kit (style.css)

| Class | Role |
|---|---|
| `.ground` | full-bleed background of a scene (`inset: 0`) |
| `.grid` | background grid (drifts with `ui.drift`) |
| `.words` | absolute column text block (children have no margin) |
| `.line` / `.sub` / `.tag` / `.mono` | display title / sub-text / accent label / monospace face |
| `.word` / `.char` | spans split by `TextFx.fadeFromRight` / `TextFx.letters` (`inline-block`) |
| `.win`, `.win-bar`, `.win-body` | tool window (with `ui.win`) |

## Montage (film.js)

```js
Film.start({
  width: 1080, height: 1920, // optional — film canvas (default 1920×1080)
  transition: 0.6, // duration of a transition, in seconds
  scenes: [
    { id: '<name>', dur: 5, enter: 'push' }, // enter: 'fade' | 'push' | 'wipe' | 'iris' | hard cut
  ],
});
```

Per-scene transitions — an object instead of the name:
`{ kind: 'push', dir: -1 }` (comes from the left), `{ kind: 'wipe', dir: -1 }` (closes
to the left), `{ kind: 'iris', at: [30, 60], dur: 1.2 }` (opens on a point, own duration).
`dur` per transition; otherwise the global `transition` applies.

Formats ready in the scaffold: `new-film.js … --format 16:9` (default), `9:16`, `1:1`, `4:5`.
One film = one ratio: a vertical film is storyboarded vertically from the start, it is not
"converted". The export/QA scripts read the size from `film.W` / `film.H`.

## Music and sound effects (score.js)

The music is a list of events on the same timeline as the image.
`T.<scene>` = the scene's start instant (re-syncs itself when you change a duration), `T.END` = end.

```js
kit.score((S, T) => {
  S.tempo(120);                                  // BPM (option { t0 }: shifts the grid)
  S.program('lead', 'keys', { pan: 0.2 });       // pad, bass, marimba, ep, vibes, glock, pluck, keys
  S.note('lead', 'C4', { beat: 0, beats: 2 });   // on the tempo grid…
  S.note('lead', 'C4', { t: 3.5, dur: 0.4 });    // …or at an exact instant
  S.chord('pad', ['C3','G3','E4'], { beat: 0, beats: 4 });
  S.run('lead', ['C4','E4','G4'], { t: 2, step: 0.1 });            // fast arpeggio
  S.pattern('mallet', 'x.x.X.xx', { from: 8, pitch: ['D5','A4'] }); // 'x', 'X' accent, 'o' soft, '.' rest
  S.drums({ kick: 'x...x...', hat: '.x.x.x.x' }, { from: 12 });     // kick, snare, clap, hat, openhat, shaker, crash
  S.fx('pop', T.hello + 1.4, { vel: 50 });       // tick, click, pop, ding, chime, sparkle, thud, boing, whoosh, revswell
  S.ticks([1.0, 1.2, 1.5], { vel: 22 });        // burst of ticks (keyboard typing)
  S.master({ gain: -6, fadeOut: 1.5 });          // overall level + final fade
});
```

`vel` = velocity 0–127. Everything is synthesized in the browser, no audio files.

Worth knowing, as measured in `audio.js`:

- **Grid**: 1 character of `pattern`/`drums` = **half a beat** (eighth note); `X` accented
  (×1.25), `o` soft (×0.5), `.` rest. For 16ths/32nds, call `S.drum` in a loop
  with `S.beat(n)`.
- **`S.tempo(bpm, { t0 })`**: `t0` = instant (seconds, often `T.<scene>` minus a
  number of beats) that anchors beat 0 — the grid is shifted, not the tempo.
- **Patches**: two families. Sustained (`pad`, `bass`) honor `dur`/`beats` with
  release; percussive (`marimba`, `ep`, `vibes`, `glock`, `pluck`, `keys`) **ignore
  `dur`** — their decay is the instrument's.
- **`freq()`/notes**: `'A1'`–`'G#9'` format only, no transposition built in —
  to transpose, write a `tr(note, semitones)` helper in `score.js`.
- **`S.fx`**: `pitch` in **semitones**; `into: true` reverses the whoosh (rising, peaks at
  `t+dur`); `revswell` is a rising whoosh timed to peak at `t`.

**Level**: aim for a peak ≈ 0.7, measured with `node scripts/peak.js <dir>`, then
`S.master({ gain: 20 * Math.log10(0.7 / peak) })`.

## Golden rules

1. **Everything derives from `t`**: if a state depends on anything but `t`, seeking and export break.
2. Randomness always goes through `rng(seed)`, never `Math.random()` inside `render`.
3. Durations live in `film.js`, the music re-syncs itself — retiming breaks nothing.
