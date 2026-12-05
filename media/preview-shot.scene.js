/*
 * PREVIEW SHOT — source of media/preview.png, not part of the demo film.
 * Regenerate: node skills/pi-motion/scripts/new-film.js media/preview-shot presentation,
 * drop this file in media/preview-shot/scenes/, then run
 * node skills/pi-motion/scripts/qa-cdp.js media/preview-shot and copy qa/t3.png
 * to media/preview.png.
 */
(() => {
  const { seg, eo, eio, eob } = kit;

  const chars = (el, txt) => {
    el.textContent = '';
    return [...txt].map((c) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      el.append(s);
      return s;
    });
  };

  kit.scene('presentation', {
    init(kit) {
      const TERM = [
        ['$ node scripts/export-cdp.js', 'var(--second)'],
        ['  render     831 frames  ·  30 fps', 'var(--ink2)'],
        ['  audio      offline synthesis  ·  27.7 s', 'var(--ink2)'],
        ['  encode     h264 + aac', 'var(--ink2)'],
        ['✓ pi-motion.mp4', 'var(--accent)'],
      ];
      const lines = TERM.map(([l, c]) =>
        '<div class="mono" style="font-size:19px;line-height:1.95;white-space:pre;color:' + c + '">' + kit.esc(l) + '</div>').join('');

      kit.stage.append(kit.h('<div class="ground">' +
        '<div class="grid ps-grid"></div>' +
        '<div class="ps-glow" style="position:absolute;left:560px;top:-520px;width:1100px;height:1100px;border-radius:50%;' +
          'background:radial-gradient(circle, color-mix(in srgb, var(--main) 16%, transparent) 0%, transparent 64%)"></div>' +
        // ---- Framing: title, rule, subtitle ----
        '<div class="words" style="left:0;right:0;top:76px;align-items:center">' +
          '<h1 class="line ps-title" style="font-size:178px;letter-spacing:-.04em"></h1>' +
          '<div style="width:420px;height:4px;border-radius:2px;background:var(--accent);margin-top:10px"></div>' +
          '<p class="sub" style="font-size:34px;margin-top:26px;color:var(--ink2)">Motion pictures, made of code.</p>' +
        '</div>' +
        // ---- Left column: the film ----
        ui.win('ps-win', 'player.html', 150, 500, 700, 420,
          '<div style="position:absolute;inset:20px;border-radius:14px;background:var(--term);overflow:hidden">' +
            '<div style="position:absolute;inset:-40px;opacity:.5;background-size:34px 34px;' +
              'background-image:linear-gradient(color-mix(in srgb, var(--paper) 70%, transparent) 1px, transparent 1px),linear-gradient(90deg, color-mix(in srgb, var(--paper) 70%, transparent) 1px, transparent 1px)"></div>' +
            '<div class="mono" style="position:absolute;left:28px;top:24px;font-size:14px;letter-spacing:.2em;color:var(--accent)">PI-MOTION</div>' +
            '<div style="position:absolute;left:28px;bottom:88px;font-family:var(--display);font-size:43px;font-weight:550;letter-spacing:-.02em;color:var(--paper)">Your project, as a film.</div>' +
            '<div style="position:absolute;right:38px;top:62px;width:132px;height:132px;border-radius:50%;' +
              'background:radial-gradient(circle at 34% 30%, color-mix(in srgb, var(--accent) 55%, white), var(--accent))"></div>' +
            '<div style="position:absolute;left:24px;right:24px;bottom:20px;display:flex;align-items:center;gap:16px">' +
              '<span style="font-size:17px;color:var(--paper)">▶</span>' +
              '<div style="flex:1;height:5px;border-radius:3px;background:color-mix(in srgb, var(--paper) 30%, transparent)">' +
                '<div style="height:5px;border-radius:3px;background:var(--accent);width:38%"></div></div>' +
              '<span class="mono" style="font-size:14px;color:var(--paper)">0:10 / 0:27</span>' +
            '</div>' +
          '</div>') +
        // ---- Right column: the export ----
        ui.win('ps-term', 'terminal', 1010, 500, 746, 232, '<div style="position:absolute;left:30px;top:22px;right:22px">' + lines + '</div>') +
        '<div style="position:absolute;left:1010px;top:766px;width:746px;height:10px;border-radius:5px;background:var(--rule)">' +
          '<div style="height:10px;border-radius:5px;background:linear-gradient(90deg, var(--main), var(--accent));width:100%"></div></div>' +
        '<div class="mono" style="position:absolute;left:1010px;top:792px;width:746px;text-align:right;font-size:28px;color:var(--accent)">100%</div>' +
        '<div style="position:absolute;left:1010px;top:842px;width:746px;height:78px;border-radius:16px;background:var(--paper);' +
          'box-shadow:0 0 0 2px var(--rule), 0 18px 45px rgba(37,47,61,.14);display:flex;align-items:center;gap:20px;padding:0 26px;box-sizing:border-box">' +
          '<div style="width:44px;height:44px;border-radius:12px;background:var(--accent);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;color:var(--ground)">MP4</div>' +
          '<div><div style="font-size:24px;font-weight:600;letter-spacing:-.01em">pi-motion.mp4</div>' +
          '<div class="mono" style="font-size:15px;color:var(--ink2);margin-top:5px">1920 × 1080 · 30 fps · 27.7 s · with sound</div></div>' +
          '<div class="mono" style="margin-left:auto;font-size:15px;letter-spacing:.16em;color:var(--accent)">READY</div></div>' +
      '</div>'));

      const q = (s) => kit.stage.querySelector(s);
      Object.assign(this, { grid: q('.ps-grid'), glow: q('.ps-glow') });
      this.chars = chars(q('.ps-title'), 'pi-motion');
      // "motion" wears the accent, "pi-" stays ink — the end card's final state
      this.chars.slice(3).forEach((c) => { c.style.color = 'var(--accent)'; });
    },

    render(t) {
      ui.drift(this.grid, t);
      this.glow.style.opacity = 0.55 + 0.25 * Math.sin(t * 1.4);
      // Everything is placed by init; the frame is already complete at t = 0.
    },
  });
})();
