/*
 * Le montage. Ordre des scènes, durée (secondes) et transition d'entrée.
 * Transitions possibles : 'fade', 'push', 'wipe', 'iris' (ou rien = coupe franche).
 * La musique se recale toute seule sur les débuts de scène.
 */
Film.start({
  transition: 0.6, // durée d'une transition, en secondes
  scenes: [
    { id: 'hello', dur: 5,              },
    { id: 'outro', dur: 3, enter: 'fade' },
  ],
});
