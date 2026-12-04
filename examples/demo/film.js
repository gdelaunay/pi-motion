/*
 * The montage. Scene order, duration (seconds) and entry transition.
 * Transitions: 'fade', 'push', 'wipe', 'iris' (nothing = hard cut).
 * The music re-syncs itself on scene starts.
 */
Film.start({
  transition: 0.6, // duration of a transition, in seconds
  scenes: [
    { id: 'open',  dur: 3.5 },
    { id: 'refs',  dur: 4.5,  enter: 'push' },
    { id: 'repo',  dur: 4,    enter: 'wipe' },
    { id: 'serve', dur: 4.5,  enter: 'iris' },
    { id: 'lab',   dur: 10.5, enter: 'fade' },
    { id: 'end',   dur: 3.5,  enter: 'fade' },
  ],
});
