/*
 * The score. The tempo grid is anchored so the "workshop" scene starts
 * right on a bar; the sound effects land on the action, frame by frame.
 */
kit.score(function (S, T) {
  const BPM = 108, B = 60 / BPM, BAR = 4 * B;
  const t0 = T.toolbox - 3 * BAR;        // beat 12 = start of the tracking shot
  S.tempo(BPM, { t0 });

  S.program('pad', 'pad');
  S.program('bass', 'bass');
  S.program('lead', 'marimba', { pan: -0.18 });
  S.program('ep', 'ep', { pan: 0.22 });

  // A minor – F – C – G, one chord per bar
  const CH = [
    ['A2', 'E3', 'C4', 'B4'],
    ['F2', 'C3', 'A3', 'E4'],
    ['C3', 'G3', 'E4', 'B4'],
    ['G2', 'D3', 'B3', 'F4'],
  ];
  const ROOTS = ['A1', 'F1', 'C2', 'G1'];
  const ARP = [
    ['A4', 'C5', 'E5', 'B4'],
    ['F4', 'A4', 'C5', 'E5'],
    ['C5', 'E5', 'G5', 'B4'],
    ['G4', 'B4', 'D5', 'F5'],
  ];
  // The theme, two beats per note ("score" and "output" scenes)
  const MEL = [
    [['E5', 0, 1.5], ['D5', 1.5, 0.5], ['C5', 2, 1], ['B4', 3, 1]],
    [['A4', 0, 2], ['C5', 2, 1], ['E5', 3, 1]],
    [['G4', 0, 1], ['E5', 1, 1], ['D5', 2, 1.5]],
    [['B4', 0, 2], ['D5', 2, 1], ['G5', 3, 1]],
  ];

  // Opening: a held chord, the pad breathes before the grid comes in
  S.chord('pad', CH[0], { t: 0, dur: t0 + 0.4, vel: 20 });

  for (let bar = 0; bar < 11; bar++) {
    const b = bar * 4, k = bar % 4;
    const dyn = bar < 3 ? 0.55 : bar < 6 ? 0.8 : bar < 9 ? 1 : 1.05;

    S.chord('pad', CH[k], { beat: b, beats: 4, vel: Math.round(30 * dyn) });
    if (bar >= 1) S.note('bass', ROOTS[k], { beat: b, beats: 3, vel: Math.round(58 * dyn) });
    if (bar >= 2) S.note('bass', ROOTS[k], { beat: b + 2.5, beats: 1, vel: 42 });
    // The mallets arpeggio, two bars at a time (the motif spans 8 beats)
    if (bar >= 1 && bar % 2 === 1)
      S.pattern('lead', 'x.ox.xo.x.ox.xo.', { from: b, pitch: [...ARP[k], ...ARP[(k + 1) % 4]], vel: Math.round(36 * dyn) });

    if (bar >= 3) S.drums({ kick: 'x...x...', hat: '.x.x.x.x' }, { from: b });
    if (bar >= 6) S.drums({ snare: '....x...' }, { from: b });
    if (bar >= 7) S.drums({ shaker: 'xoxoxoxo' }, { from: b, vel: 42 });
    if (bar >= 9) S.drums({ hat: '.xXx.xXx' }, { from: b, vel: 46 });
    if (bar >= 10) S.drums({ snare: '..x.x.x.' }, { from: b, vel: 55 });

    // The theme arrives when the "score" scene lights up
    if (bar >= 7 && bar <= 10) MEL[bar - 7].forEach(([p, o, d]) => S.note('ep', p, { beat: b + o, beats: d, vel: 54 }));
  }

  // ---- Opening ----
  S.fx('sparkle', 0.25, { vel: 34 });
  [1.05, 1.22, 1.39, 1.56].forEach((t) => S.fx('pop', t + 0.1, { vel: 42 }));

  // ---- The engine: one click per jump in time, the code striking keys ----
  [0.75, 1.5, 2.25, 3.0].forEach((t, i) => S.fx('click', T.scrub + t + 0.15, { vel: 46, pitch: i === 2 ? -3 : 0 }));
  S.fx('ding', T.scrub + 2.25 + 0.15, { vel: 34 });
  S.ticks(Array.from({ length: 30 }, (_, i) => T.scrub + 0.55 + i / 18), { vel: 17 });

  // ---- The workshop: a breath per tracking shot, one sound per technique ----
  for (let i = 1; i < 7; i++) S.fx('whoosh', T.toolbox + i * 1.45 - 0.7, { dur: 0.65, vel: 44, pan: 0.25 });
  for (let i = 0; i < 7; i++) S.fx('pop', T.toolbox + i * 1.45 - 0.35, { vel: 30, pitch: 6 });
  S.fx('sparkle', T.toolbox + 1.0, { vel: 40 });
  S.fx('boing', T.toolbox + 1.45 + 0.3, { vel: 34 });
  S.fx('ding', T.toolbox + 2.9 + 0.85, { vel: 40 });
  S.fx('pop', T.toolbox + 4.35 + 0.24, { vel: 58 });
  S.fx('sparkle', T.toolbox + 4.35 + 0.3, { vel: 40 });
  S.fx('whoosh', T.toolbox + 5.8 + 0.2, { dur: 0.5, vel: 38, into: 1 });
  [0, 0.9].forEach((d, i) => S.fx('thud', T.toolbox + 7.25 + d, { vel: 62 - i * 14 }));
  S.fx('revswell', T.toolbox + 6 * 1.45, { dur: 0.9, vel: 26 });
  S.fx('sparkle', T.toolbox + 6 * 1.45 + 0.75, { vel: 42 });

  // ---- The score: it lights up ----
  S.fx('sparkle', T.music + 0.2, { vel: 46 });
  S.fx('chime', T.music + 1.1, { vel: 38 });
  S.fx('ding', T.music + 2.6, { vel: 34 });
  S.fx('whoosh', T.music + 3.9, { dur: 0.55, vel: 38, into: 1 });

  // ---- The output: the terminal types, the render completes, the file lands ----
  S.ticks(Array.from({ length: 5 }, (_, i) => T.export + 0.32 + i * 0.26), { vel: 24 });
  S.fx('whoosh', T.export + 2.85, { dur: 0.5, vel: 34, into: 1 });
  S.fx('ding', T.export + 3.05, { vel: 52 });

  // ---- The end card ----
  S.fx('revswell', T.end, { dur: 1.6, vel: 44 });
  [0, 1, 2, 3, 4].forEach((i) => S.fx('pop', T.end + 0.05 + i * 0.14, { vel: 38, pitch: i }));
  S.chord('pad', ['A2', 'E3', 'C4', 'B4', 'A4'], { beat: 44, beats: 6, vel: 84 });
  S.chord('lead', ['A5', 'E5', 'C6'], { beat: 44, beats: 2, vel: 42 });
  S.note('bass', 'A1', { beat: 44, beats: 4, vel: 86 });
  S.note('ep', 'A4', { beat: 44, beats: 3, vel: 62 });
  S.drum('crash', { beat: 44, vel: 72 });
  S.drum('kick', { beat: 44, vel: 96 });
  S.fx('sparkle', 26.3, { vel: 40 });

  S.master({ gain: -1.5, fadeOut: 1.2 });
});
