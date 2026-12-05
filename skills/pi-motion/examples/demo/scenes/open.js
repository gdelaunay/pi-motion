// Scene 1 — The opener (3.2 s): the title letter by letter, four promises on the right.
(() => {
  const { seg, eo, eob } = kit;

  const CHIPS = [
    ['HTML · CSS · JS', 'no library'],
    ['Synthesized music', 'zero audio files'],
    ['MP4 export', 'frame by frame, with sound'],
    ['One folder', 'double-click, no server'],
  ];

  // Splits a text into animatable letters (spaces stay spaces)
  const chars = (el, txt) => {
    el.textContent = '';
    return [...txt].map((c) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c === ' ' ? '\u00A0' : c;
      el.append(s);
      return s;
    });
  };

  kit.scene('open', {
    init(kit) {
      const chip = (c, i) => '<div class="op-chip" style="padding:20px 30px;border-radius:16px;background:var(--paper);box-shadow:0 0 0 2px var(--rule)">' +
        '<div style="font-size:29px;font-weight:600;letter-spacing:-.01em">' + c[0] + '</div>' +
        '<div class="mono" style="font-size:18px;color:var(--ink2);margin-top:8px">' + c[1] + '</div></div>';

      kit.stage.append(kit.h('<div class="ground">' +
        '<div class="grid op-grid"></div>' +
        '<div class="op-glow" style="position:absolute;left:760px;top:-260px;width:1500px;height:1500px;border-radius:50%;' +
          'background:radial-gradient(circle, color-mix(in srgb, var(--main) 22%, transparent) 0%, transparent 64%)"></div>' +
        '<div class="words" style="left:126px;top:286px;width:1080px">' +
          '<p class="tag">pi-motion</p>' +
          '<h1 class="line op-l1" style="font-size:140px"></h1>' +
          '<h1 class="line op-l2" style="font-size:140px;color:var(--accent)"></h1>' +
          '<p class="sub op-sub" style="font-size:38px;margin-top:14px">Six scenes, one score, zero editing software.</p>' +
        '</div>' +
        '<div class="op-chips" style="position:absolute;right:120px;top:300px;display:flex;flex-direction:column;gap:18px;align-items:flex-end">' +
          CHIPS.map(chip).join('') + '</div>' +
        '<div class="mono" style="position:absolute;left:126px;bottom:44px;font-size:19px;letter-spacing:.2em;color:var(--ink2);opacity:.6">1920 × 1080 · 27.7 S · 30 FPS</div>' +
        '<div class="idx">01 / 06 — Opening</div>' +
      '</div>'));

      const q = (s) => kit.stage.querySelector(s);
      const l1 = q('.op-l1'), l2 = q('.op-l2');
      Object.assign(this, {
        grid: q('.op-grid'), glow: q('.op-glow'), sub: q('.op-sub'), tag: q('.tag'),
        c1: chars(l1, 'A film.'), c2: chars(l2, 'That is code.'),
        chips: [...kit.stage.querySelectorAll('.op-chip')],
      });
    },

    render(t) {
      ui.drift(this.grid, t);

      // Each letter rises, overshoots then settles
      const rise = (el, i, t0) => {
        const p = seg(t, t0 + i * 0.028, t0 + i * 0.028 + 0.6), e = eob(p, 1.7);
        el.style.opacity = Math.min(1, p * 3.5);
        el.style.transform = 'translateY(' + ((1 - e) * 78).toFixed(1) + 'px) rotate(' + ((1 - e) * -7).toFixed(2) + 'deg)';
      };
      this.c1.forEach((c, i) => rise(c, i, 0.12));
      this.c2.forEach((c, i) => rise(c, i, 0.42));

      this.tag.style.opacity = eo(seg(t, 0, 0.35));
      this.sub.style.opacity = eo(seg(t, 1.35, 1.85));
      this.sub.style.transform = 'translateY(' + ((1 - eo(seg(t, 1.35, 1.95))) * 22).toFixed(1) + 'px)';
      this.chips.forEach((c, i) => ui.enter(c, t, 1.05 + i * 0.17, 54));

      // The halo breathes
      this.glow.style.opacity = 0.7 + 0.3 * Math.sin(t * 1.5);
    },
  });
})();
