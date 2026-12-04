/*
 * The music and sound effects. T.<scene> = instant where the scene starts (in s), T.END = end of the film.
 * Music on the tempo grid (beats), sound effects landing on the exact action.
 */
kit.score(function (S, T) {
  const BPM = 102.857, B = 60 / BPM, t0 = T.lab - 28 * B;   // the "lab" scene lands on a bar
  S.tempo(BPM, { t0 });
  S.program('pad', 'pad'); S.program('bass', 'bass');
  S.program('mallet', 'marimba', { pan: -0.2 }); S.program('ep', 'ep', { pan: 0.2 });

  // Chord grid (D major): D – Bm – G – A, one bar each
  const prog = [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']];
  const roots = ['D2', 'B1', 'G1', 'A1'];
  for (let b = 0, k = 0; b < 44; b += 4, k++) {
    S.chord('pad', prog[k % 4], { beat: b, beats: 4, vel: b < 8 ? 26 : 38 });
    if (b >= 8) S.note('bass', roots[k % 4], { beat: b, beats: 3, vel: 60 });
  }
  S.note('pad', 'D3', { t: 0, dur: t0 + 0.2, vel: 22 });
  S.pattern('mallet', 'x.x.X.xx', { from: 8, repeat: 9, pitch: ['D5', 'A4', 'F#5', 'A4'], vel: 50 });
  S.drums({ kick: 'x...x...', hat: '.x.x.x.x' }, { from: 12, repeat: 8 });
  S.drums({ shaker: 'xoxoxoxo' }, { from: 28, repeat: 4 });

  // Scene 1: the chips
  [0.9, 1.2, 1.5, 1.8].forEach((t, i) => S.fx('pop', T.open + t + 0.1, { vel: 50, pitch: i }));
  // Scene 2: keyboard typing + results
  S.ticks(Array.from({ length: 24 }, (_, i) => T.refs + 1.0 + i / 22), { vel: 22 });
  [0, 1, 2].forEach((i) => S.fx('pop', T.refs + 2.25 + i * 0.25, { vel: 45 }));
  // Scene 3: code lines
  Array.from({ length: 9 }, (_, i) => S.fx('tick', T.repo + 1.3 + i * 0.28, { vel: 30 }));
  // Scene 4: terminal, browser, screenshot
  [0, 1, 2, 3, 4].forEach((i) => S.fx('click', T.serve + 0.1 + i * 0.45, { vel: 35 }));
  S.fx('whoosh', T.serve + 1.5, { dur: 0.5, vel: 45 });
  S.run('ep', ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6'], { t: T.serve + 1.9, step: 0.07, vel: 40 });
  S.fx('click', T.serve + 2.6, { vel: 70 }); S.fx('thud', T.serve + 3.25, { vel: 45 });
  // Scene 5: a whoosh on every camera move, one sound per technique
  for (let i = 1; i <= 5; i++) S.fx('whoosh', T.lab + i * 1.75 - 0.75, { dur: 0.7, vel: 50, pan: 0.3 });
  S.fx('sparkle', T.lab + 1.1, { vel: 45 });
  S.fx('boing', T.lab + 1.85, { vel: 40 }); S.fx('boing', T.lab + 2.6, { vel: 40, pitch: 3 });
  S.run('mallet', ['D5', 'E5', 'F#5', 'A5', 'B5'], { t: T.lab + 3.6, step: 0.08, vel: 55 });
  S.fx('ding', T.lab + 4.6, { vel: 45 });
  S.fx('pop', T.lab + 5.25, { vel: 55 }); S.fx('pop', T.lab + 5.57, { vel: 80 }); S.fx('sparkle', T.lab + 5.65, { vel: 50 });
  S.fx('whoosh', T.lab + 7.35, { dur: 0.6, vel: 40, into: 1 });
  [0, 0.9].forEach((d) => S.fx('thud', T.lab + 8.75 + d, { vel: 70 }));
  // Scene 6: build-up, then the final chord ringing out
  S.fx('revswell', T.end, { dur: 1.4, vel: 50 });
  [0, 1, 2, 3].forEach((i) => S.fx('pop', Math.max(T.end, T.end - 0.4 + i * 0.25), { vel: 50, pitch: i }));
  S.chord('pad', ['D3', 'A3', 'F#4', 'A4'], { t: T.end, dur: 3.5, vel: 85 });
  S.note('bass', 'D2', { t: T.end, dur: 2.5, vel: 85 });
  S.drum('crash', { t: T.end, vel: 70 }); S.drum('kick', { t: T.end, vel: 95 });
  S.fx('chime', T.end + 0.6, { vel: 60 });
  S.master({ gain: -6, fadeOut: 1.5 });
});
