// Scene 4 — The soundtrack (4.2 s): a sequencer playing, a spectrum, the score on the right.
(() => {
  const { seg, eo, eio, TextFx } = kit;

  const BPM = 108, STEP = 60 / BPM / 4;   // one sixteenth note
  const ROWS = [
    ['KICK', 'x...x...x...x...'],
    ['HAT', '.x.xXx.x.x.xXx.x'],
    ['SNARE', '....x.......x...'],
    ['LEAD', 'x.ox.xo.x.ox.xo.'],
  ];
  const SRC = [
    "S.tempo(108);",
    "S.program('pad', 'pad');",
    "S.chord('pad', ['A2','E3','C4'],",
    "        { beat: 0, beats: 4 });",
    "S.pattern('lead', 'x.ox.xo.x.ox.xo.',",
    "        { pitch: ['A4','C5','E5','B4'] });",
    "S.drums({ kick: 'x...x...' });",
  ];

  kit.scene('music', {
    init(kit) {
      const cell = (r, c, ch) => {
        const on = ch !== '.';
        return '<div class="mu-cell" style="position:absolute;left:' + (82 + c * 62) + 'px;top:' + (90 + r * 62) + 'px;' +
          'width:54px;height:54px;border-radius:11px;background:var(--paper);box-shadow:inset 0 0 0 2px var(--rule);overflow:hidden">' +
          '<i class="mu-hit" style="position:absolute;inset:0;border-radius:11px;opacity:0;background:' + (on ? 'var(--accent)' : 'transparent') + '"></i></div>';
      };
      const grid = ROWS.map(([name, pat], r) =>
        '<div class="mono" style="position:absolute;left:0;top:' + (90 + r * 62 + 16) + 'px;width:62px;text-align:right;font-size:15px;letter-spacing:.1em;color:var(--ink2)">' + name + '</div>' +
        [...pat].map((ch, c) => cell(r, c, ch)).join('')).join('');

      const src = SRC.map((l, i) =>
        '<div class="mu-src mono" style="font-size:18px;line-height:1.75;color:var(--ink2);white-space:pre">' + kit.esc(l) + '</div>').join('');

      kit.stage.append(kit.h('<div class="ground">' +
        '<div class="grid mu-grid"></div>' +
        '<div class="words" style="left:126px;top:104px;width:1300px">' +
          '<p class="tag">The score</p>' +
          '<h2 class="line mu-head" style="font-size:60px">The music is code too.</h2>' +
        '</div>' +
        '<div class="mu-bpm" style="position:absolute;right:126px;top:126px;display:flex;align-items:center;gap:16px">' +
          '<span class="mu-beat" style="width:18px;height:18px;border-radius:50%;background:var(--accent)"></span>' +
          '<span class="mono" style="font-size:22px;letter-spacing:.14em;color:var(--ink2)">' + BPM + ' BPM · A MINOR</span></div>' +
        // Sequencer
        '<div style="position:absolute;left:126px;top:300px;width:1094px;height:360px;border-radius:22px;background:var(--paper);' +
          'box-shadow:0 0 0 2px var(--rule), 0 24px 55px rgba(37,47,61,.14)">' +
          '<div class="mono" style="position:absolute;left:26px;top:26px;font-size:17px;letter-spacing:.18em;color:var(--ink2)">16 STEPS · ONE BAR</div>' +
          '<div class="mu-play" style="position:absolute;left:80px;top:84px;width:3px;height:250px;border-radius:2px;' +
            'background:var(--main);opacity:.85"></div>' + grid + '</div>' +
        // The score
        ui.win('mu-win', 'score.js', 1268, 300, 526, 360, '<div style="position:absolute;left:34px;top:30px;right:20px">' + src + '</div>') +
        // Spectrum
        '<div class="mu-spec" style="position:absolute;left:126px;top:734px;width:1668px;height:210px;display:flex;align-items:flex-end;justify-content:space-between"></div>' +
        '<div style="position:absolute;left:126px;top:950px;width:1668px;height:2px;background:var(--rule)"></div>' +
        '<div class="idx">04 / 06 — The score</div>' +
      '</div>'));

      const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
      Object.assign(this, {
        grid: q('.mu-grid'), head: q('.mu-head'), beat: q('.mu-beat'), play: q('.mu-play'),
        spec: q('.mu-spec'), cells: qa('.mu-cell'), hits: qa('.mu-hit'), srcs: qa('.mu-src'),
      });

      // The spectrum: 64 bars whose height is a function of time
      this.spec.innerHTML = Array.from({ length: 64 }, () =>
        '<div class="mu-bar" style="width:16px;height:4px;border-radius:8px 8px 2px 2px;transform-origin:50% 100%"></div>').join('');
      this.bars = qa('.mu-bar').map((el, i) => ({
        el,
        col: i > 40 ? 'var(--accent)' : 'var(--main)',
        seed: i * 0.55,
      }));
      this.bars.forEach((b) => { b.el.style.background = b.col; b.el.style.opacity = 0.35 + 0.65 * (1 - Math.abs(b.seed % 3 - 1.5) / 1.5); });
    },

    render(t) {
      ui.drift(this.grid, t);
      TextFx.fadeFromRight(this.head, t, -0.3);
      this.srcs.forEach((el, i) => ui.enter(el, t, 0.35 + i * 0.13, 18));

      // ----- The sequencer plays -----
      const ph = t / STEP, idx = Math.floor(ph) % 16, frac = ph - Math.floor(ph);
      const pulse = Math.exp(-frac * 5.5);
      this.beat.style.transform = 'scale(' + (1 + 0.5 * pulse).toFixed(3) + ')';
      this.beat.style.boxShadow = '0 0 0 ' + (14 * pulse).toFixed(1) + 'px color-mix(in srgb, var(--accent) ' + (30 * pulse).toFixed(0) + '%, transparent)';
      this.play.style.left = (78 + (idx + frac) * 62).toFixed(1) + 'px';

      ROWS.forEach(([, pat], r) => {
        [...pat].forEach((ch, c) => {
          const el = this.hits[r * 16 + c];
          if (ch === '.') { el.style.opacity = 0; return; }
          const since = ((idx - c + 16) % 16) + frac;
          const a = Math.max(0.17, Math.exp(-since * 0.7)) * (ch === 'X' ? 1 : 0.75);
          el.style.opacity = a.toFixed(3);
        });
      });

      // ----- The spectrum -----
      const bar = ((t / (60 / BPM)) % 1);
      const kick = Math.exp(-bar * 7);
      this.bars.forEach((b, i) => {
        const wave = Math.abs(Math.sin(b.seed + t * 2.7)) * 0.55 + Math.abs(Math.sin(b.seed * 2.3 + t * 4.1)) * 0.28;
        const h = Math.max(0.05, Math.min(1, 0.1 + wave + kick * 0.42 * (i < 46 ? 1 : 0.6)));
        b.el.style.height = (h * 200).toFixed(1) + 'px';
      });
    },
  });
})();
