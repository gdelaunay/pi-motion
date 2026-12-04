/*
 * La musique et les bruitages (optionnel — supprime ce fichier pour un film muet).
 * T.<scène> = instant où la scène commence (en s), T.END = fin du film.
 * Musique sur la grille de tempo (beats), bruitages calés à l'instant exact de l'action.
 */
kit.score(function (S, T) {
  S.tempo(120); // BPM

  // Instrument : program(nomDePiste, patch, { pan }) — patchs dispo dans audio.js
  S.program('lead', 'keys', { pan: 0.15 });
  S.program('pad', 'pad');

  // Quelques notes calées sur les beats
  S.note('pad', 'C3', { beat: 0, beats: 4, vel: 40 });
  S.chord('lead', ['C4', 'E4', 'G4'], { beat: 0, beats: 2, vel: 55 });
  S.chord('lead', ['D4', 'F4', 'A4'], { beat: 2, beats: 2, vel: 55 });
  S.chord('pad', ['G3', 'B3', 'D4'], { t: T.outro, dur: 2.5, vel: 60 });

  // Bruitages synchronisés sur l'image (pop = la carte se pose, ding = la fin)
  S.fx('boing', T.hello + 1.1, { vel: 45 });
  S.fx('pop', T.hello + 1.4, { vel: 50 });
  S.fx('ding', T.outro + 0.8, { vel: 55 });
  S.master({ fadeOut: 1.5 });
});
