/*
 * The music and sound effects (optional — delete this file for a silent film).
 * T.<scene> = instant where the scene starts (in s), T.END = end of the film.
 * Music sits on the tempo grid (beats), sound effects land on the exact action.
 * Full API: references/api.md in the skill.
 */
kit.score(function (S, T) {
  S.tempo(120); // BPM
  S.master({ gain: -6, fadeOut: 1.5 });
});
