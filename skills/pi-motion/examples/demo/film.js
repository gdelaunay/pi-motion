/*
 * The montage. Scene order, duration (seconds) and enter transition.
 * Transitions: 'fade' | 'push' | 'wipe' | 'iris' (none = hard cut).
 * The music realigns itself on scene starts (T.<scene> in score.js).
 */
Film.start({
  transition: 0.6, // duration of a transition, in seconds
  scenes: [
    { id: 'open',    dur: 3.2, enter: 'fade' },
    { id: 'scrub',   dur: 4.4, enter: 'push' },
    { id: 'toolbox', dur: 10.15, enter: 'wipe' },
    { id: 'music',   dur: 4.2, enter: 'iris' },
    { id: 'export',  dur: 4.2, enter: 'push' },
    { id: 'end',     dur: 3.0, enter: 'fade' },
  ],
});
