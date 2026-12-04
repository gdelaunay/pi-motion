/*
 * Le montage. Ordre des scènes, durée (secondes) et transition d'entrée.
 * Transitions possibles : 'fade', 'push', 'wipe', 'iris' (ou rien = coupe franche).
 * La musique se recale toute seule sur les débuts de scène.
 */
Film.start({
  transition: 0.6, // durée d'une transition, en secondes
  scenes: [
    { id: 'open',  dur: 3.5 },
    { id: 'refs',  dur: 4.5,  enter: 'push' },
    { id: 'repo',  dur: 4,    enter: 'wipe' },
    { id: 'serve', dur: 4.5,  enter: 'iris' },
    { id: 'lab',   dur: 10.5, enter: 'fade' },
    { id: 'end',   dur: 3.5,  enter: 'fade' },
  ],
});
