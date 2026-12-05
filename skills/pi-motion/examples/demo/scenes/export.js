// Scene 5 — The output (4.2 s): the player, the frame-by-frame render, the MP4 landing on the desktop.
(() => {
  const { seg, eo, eio, eob, TextFx } = kit;

  const TERM = [
    ['$ node scripts/export-cdp.js', 'var(--second)'],
    ['  render     831 frames  ·  30 fps', 'var(--ink2)'],
    ['  audio      offline synthesis  ·  27.7 s', 'var(--ink2)'],
    ['  encode     h264 + aac', 'var(--ink2)'],
    ['✓ pi-motion.mp4', 'var(--accent)'],
  ];

  kit.scene('export', {
    init(kit) {
      const lines = TERM.map(([l, c]) =>
        '<div class="ex-ln mono" style="font-size:20px;line-height:2.05;white-space:pre;color:' + c + '">' + kit.esc(l) + '</div>').join('');

      kit.stage.append(kit.h('<div class="ground">' +
        '<div class="grid ex-grid"></div>' +
        '<div class="words" style="left:126px;top:104px;width:1200px">' +
          '<p class="tag">The output</p>' +
          '<h2 class="line ex-head" style="font-size:60px">An MP4. With sound.</h2>' +
        '</div>' +
        // Player
        ui.win('ex-win', 'player.html', 126, 306, 780, 430,
          '<div style="position:absolute;inset:22px;border-radius:14px;background:var(--term);overflow:hidden">' +
            '<div class="ex-mini-grid" style="position:absolute;inset:-40px;opacity:.5;background-size:34px 34px;' +
              'background-image:linear-gradient(color-mix(in srgb, var(--paper) 70%, transparent) 1px, transparent 1px),linear-gradient(90deg, color-mix(in srgb, var(--paper) 70%, transparent) 1px, transparent 1px)"></div>' +
            '<div class="mono" style="position:absolute;left:30px;top:26px;font-size:15px;letter-spacing:.2em;color:var(--accent)">PI-MOTION</div>' +
            '<div class="ex-mini-t" style="position:absolute;left:30px;bottom:96px;font-family:var(--display);font-size:52px;font-weight:550;letter-spacing:-.02em;color:var(--paper)">A film.</div>' +
            '<div class="ex-mini-o" style="position:absolute;right:44px;top:70px;width:150px;height:150px;border-radius:50%;' +
              'background:radial-gradient(circle at 34% 30%, color-mix(in srgb, var(--accent) 55%, white), var(--accent))"></div>' +
            '<div style="position:absolute;left:26px;right:26px;bottom:22px;display:flex;align-items:center;gap:16px">' +
              '<span style="font-size:18px;color:var(--paper)">▶</span>' +
              '<div style="flex:1;height:5px;border-radius:3px;background:color-mix(in srgb, var(--paper) 30%, transparent)">' +
                '<div class="ex-mini-fill" style="height:5px;border-radius:3px;background:var(--accent);width:0"></div></div>' +
              '<span class="ex-mini-time mono" style="font-size:15px;color:var(--paper)">0:00 / 0:27</span>' +
            '</div>' +
          '</div>') +
        '<div class="mono" style="position:absolute;left:126px;top:764px;font-size:19px;letter-spacing:.1em;color:var(--ink2)">double-click · no server · no build</div>' +
        // Terminal
        ui.win('ex-term', 'terminal', 960, 250, 834, 300, '<div style="position:absolute;left:32px;top:26px;right:24px">' + lines + '</div>') +
        // Progress
        '<div class="ex-prog" style="position:absolute;left:960px;top:610px;width:834px;height:10px;border-radius:5px;background:var(--rule)">' +
          '<div class="ex-prog-fill" style="height:10px;border-radius:5px;background:linear-gradient(90deg, var(--main), var(--accent));width:0"></div></div>' +
        '<div class="ex-pct mono" style="position:absolute;left:960px;top:640px;width:834px;text-align:right;font-size:34px;color:var(--ink2)">100%</div>' +
        // The file
        '<div class="ex-file" style="position:absolute;left:960px;top:724px;width:834px;height:130px;border-radius:18px;background:var(--paper);' +
          'box-shadow:0 0 0 2px var(--rule), 0 18px 45px rgba(37,47,61,.14);display:flex;align-items:center;gap:24px;padding:0 30px;box-sizing:border-box">' +
          '<div style="width:60px;height:60px;border-radius:14px;background:var(--accent);display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:var(--ground)">MP4</div>' +
          '<div><div style="font-size:30px;font-weight:600;letter-spacing:-.01em">pi-motion.mp4</div>' +
          '<div class="mono" style="font-size:17px;color:var(--ink2);margin-top:8px">1920 × 1080 · 30 fps · 27.7 s · 18.4 MB</div></div>' +
          '<div class="mono" style="margin-left:auto;font-size:17px;letter-spacing:.16em;color:var(--accent)">READY</div></div>' +
        '<div class="idx">05 / 06 — The output</div>' +
      '</div>'));

      const q = (s) => kit.stage.querySelector(s);
      Object.assign(this, {
        grid: q('.ex-grid'), head: q('.ex-head'), mini: q('.ex-mini-grid'), miniT: q('.ex-mini-t'),
        miniO: q('.ex-mini-o'), miniFill: q('.ex-mini-fill'), miniTime: q('.ex-mini-time'),
        lines: [...kit.stage.querySelectorAll('.ex-ln')], term: q('.ex-term'),
        prog: q('.ex-prog'), fill: q('.ex-prog-fill'), pct: q('.ex-pct'), file: q('.ex-file'),
      });
    },

    render(t) {
      ui.drift(this.grid, t);
      TextFx.fadeFromRight(this.head, t, -0.3);

      // ----- The player: a miniature of the film, also a function of t -----
      const p = seg(t, 0.1, 4.1);
      this.miniFill.style.width = (p * 100).toFixed(2) + '%';
      this.miniTime.textContent = '0:' + String(Math.floor(p * 27)).padStart(2, '0') + ' / 0:27';
      this.miniO.style.transform = 'translateY(' + (Math.sin(t * 2.1) * 14).toFixed(1) + 'px) rotate(' + (t * 26).toFixed(1) + 'deg) scale(' + (1 + 0.05 * Math.sin(t * 3)).toFixed(3) + ')';
      this.mini.style.transform = 'translate(' + (-t * 6).toFixed(1) + 'px,' + (-t * 3).toFixed(1) + 'px)';
      this.miniT.style.opacity = eo(seg(t, 0.15, 0.7));

      // ----- The terminal fills up -----
      this.lines.forEach((el, i) => ui.enter(el, t, 0.32 + i * 0.26, 14));

      // ----- The render bar -----
      const r = eio(seg(t, 1.05, 3.05));
      this.fill.style.width = (r * 100).toFixed(2) + '%';
      kit.count(this.pct, t, 1.05, 3.05, { from: 0 });
      this.pct.style.color = r > 0.999 ? 'var(--accent)' : 'var(--ink2)';

      // ----- The file lands -----
      const e = eob(seg(t, 2.95, 3.5), 1.5);
      this.file.style.opacity = Math.min(1, seg(t, 2.95, 3.1) * 3);
      this.file.style.transform = 'translateY(' + ((1 - e) * 46).toFixed(1) + 'px) scale(' + (0.94 + 0.06 * e).toFixed(3) + ')';
    },
  });
})();
