// Scene 6 — The end card (3 s): the name, the line, the crosshair.
(() => {
  const { seg, eo, eio, eob, TextFx } = kit;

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

  kit.scene('end', {
    init(kit) {
      kit.stage.append(kit.h('<div class="ground">' +
        '<div class="grid en-grid"></div>' +
        '<div class="en-glow" style="position:absolute;left:460px;top:-360px;width:1000px;height:1000px;border-radius:50%;' +
          'background:radial-gradient(circle, color-mix(in srgb, var(--main) 16%, transparent) 0%, transparent 64%)"></div>' +
        '<div class="words en-wrap" style="left:0;right:0;top:296px;align-items:center">' +
          '<h1 class="line en-title" style="font-size:186px;letter-spacing:-.045em"></h1>' +
          '<div class="en-rule" style="width:520px;height:4px;border-radius:2px;background:var(--accent);transform-origin:50% 50%"></div>' +
          '<p class="sub en-sub" style="font-size:40px;text-align:center;max-width:1200px">Motion pictures, made of code.</p>' +
        '</div>' +
        '<div class="en-meta mono" style="position:absolute;left:0;right:0;bottom:200px;text-align:center;font-size:19px;letter-spacing:.22em;color:var(--ink2)">' +
          '6 SCENES · 27.7 S · 1 FOLDER · 0 EDITING SOFTWARE</div>' +
        '<div class="idx">06 / 06 — Credits</div>' +
      '</div>'));

      const q = (s) => kit.stage.querySelector(s);
      Object.assign(this, {
        grid: q('.en-grid'), glow: q('.en-glow'),
        title: q('.en-title'), rule: q('.en-rule'), sub: q('.en-sub'), meta: q('.en-meta'),
      });
      this.chars = chars(this.title, 'pi-motion');
      // "motion" (chars 3..8) turns terracotta in a wave at the very end
      this.mchars = this.chars.slice(3);
    },

    render(t) {
      ui.drift(this.grid, t);
      this.glow.style.opacity = 0.5 + 0.5 * Math.sin(t * 1.4);

      // The letters rise in a wave, and settle
      this.chars.forEach((c, i) => {
        const p = seg(t, -0.3 + i * 0.05, 0.25 + i * 0.05), e = eob(p, 1.8);
        c.style.opacity = Math.min(1, p * 3);
        c.style.transform = 'translateY(' + ((1 - e) * 90).toFixed(1) + 'px)';
      });

      // "motion" shifts from ink to accent, one letter after another
      this.mchars.forEach((c, i) => {
        const p = eio(seg(t, 1.5 + i * 0.06, 1.9 + i * 0.06));
        c.style.color = 'color-mix(in srgb, var(--second) ' + Math.round((1 - p) * 100) + '%, var(--accent))';
      });

      const lw = eio(seg(t, 0.7, 1.45));
      this.rule.style.transform = 'scaleX(' + lw.toFixed(3) + ')';

      // The subtitle rises from below — short and vertical
      this.sub.style.opacity = eo(seg(t, 0.9, 1.25));
      this.sub.style.transform = 'translateY(' + ((1 - eo(seg(t, 0.9, 1.3))) * 26).toFixed(1) + 'px)';
      this.meta.style.opacity = eo(seg(t, 1.7, 2.2));
      this.meta.style.transform = 'translateY(' + ((1 - eo(seg(t, 1.7, 2.3))) * 14).toFixed(1) + 'px)';
    },
  });
})();
