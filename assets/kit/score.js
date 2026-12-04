/*
 * La musique et les bruitages (optionnel — supprime ce fichier pour un film muet).
 * T.<scène> = instant où la scène commence (en s), T.END = fin du film.
 * Musique sur la grille de tempo (beats), bruitages calés à l'instant exact de l'action.
 * API complète : references/api.md du skill.
 */
kit.score(function (S, T) {
  S.tempo(120); // BPM
  S.master({ gain: -6, fadeOut: 1.5 });
});
