// Scene 2 — The seek (4.4 s): we jump to arbitrary instants, including one jump back.
// The frame is recomputed from t each time — so identical at the same instant.
(() => {
  const { seg, eo, eio, lerp, clamp, clamp01, TextFx } = kit;

  const MARKS = [1.2, 3.1, 1.2, 2.4];               // timeline 0 → 4 s
  const HOLD = 0.75, FIRST = 0.75;
  const CAPS = [
    'we jump to t = 1.2 s',
    'then to t = 3.1 s',
    'jump back: t = 1.2 s — identical frame',
    'and finally t = 2.4 s',
  ];

  const CODE = [
    ['// a scene = a function of time', 'cm'],
    ["kit.scene('square', {", ''],
    ['  render(t) {', ''],
    ['    const p = seg(t, 0.4, 1.6);', ''],
    ['    box.style.transform =', ''],
    ['      `translateX(${lerp(0, 480, eo(p))}px)`;', ''],
    ['  },', ''],
    ['});', ''],
  ];

  kit.scene('scrub', {
    init(kit) {
      const code = CODE.map(([txt, cls]) =>
        '<div class="sc-ln ' + cls + '"><span class="sc-txt">' + kit.esc(txt) + '</span></div>').join('');

      kit.stage.append(kit.h('<div class="ground">' +
        '<div class="grid sc-grid"></div>' +
        '<div class="words" style="left:126px;top:120px;width:1200px">' +
          '<p class="tag">The engine</p>' +
          '<h2 class="line sc-head" style="font-size:64px">One frame = one function of time.</h2>' +
        '</div>' +
        ui.win('sc-code', 'square.js', 126, 312, 780, 424,
          '<pre class="sc-pre mono">' + code + '<span class="sc-caret">▌</span></pre>') +
        '<div class="sc-panel" style="position:absolute;left:960px;top:290px;width:836px;height:460px;border-radius:22px;' +
          'background:var(--paper);box-shadow:0 0 0 2px var(--rule), 0 24px 60px rgba(37,47,61,.16);overflow:hidden">' +
          '<div class="sc-tt" style="position:absolute;left:44px;top:30px;font-family:var(--mono);font-size:64px;font-variant-numeric:tabular-nums;letter-spacing:-.02em">t = 0.00 s</div>' +
          '<div class="mono" style="position:absolute;right:44px;top:44px;font-size:20px;letter-spacing:.16em;color:var(--ink2)">SEEK</div>' +
          '<svg viewBox="0 0 836 436" style="position:absolute;inset:0;width:100%;height:100%">' +
            '<defs><linearGradient id="sc-g" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0" stop-color="var(--main)"/><stop offset="1" stop-color="var(--accent)"/></linearGradient></defs>' +
            '<circle cx="418" cy="250" r="150" style="fill:none;stroke:var(--rule);stroke-width:2;stroke-dasharray:6 12"/>' +
            '<path class="sc-shape" style="fill:url(#sc-g)"/>' +
          '</svg>' +
          '<div class="sc-cap mono" style="position:absolute;left:44px;bottom:30px;font-size:23px;color:var(--ink2)"></div>' +
        '</div>' +
        '<div class="sc-tl" style="position:absolute;left:126px;top:846px;width:1668px;height:6px;border-radius:3px;background:var(--rule)">' +
          '<div class="sc-fill" style="position:absolute;left:0;top:0;height:6px;border-radius:3px;background:var(--main);width:0"></div>' +
          '<div class="sc-play" style="position:absolute;top:-22px;width:6px;height:50px;border-radius:3px;background:var(--accent);left:0"></div>' +
        '</div>' +
        [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((v) =>
          '<div class="mono" style="position:absolute;top:878px;left:' + (126 + v / 4 * 1668) + 'px;width:60px;text-align:center;font-size:17px;color:var(--ink2);opacity:' + (v % 1 === 0 ? 0.85 : 0.45) + '">' + v + ' s</div>').join('') +
        '<div class="idx">02 / 06 — The engine</div>' +
      '</div>'));

      const q = (s) => kit.stage.querySelector(s);
      const lines = [...kit.stage.querySelectorAll('.sc-ln')];
      Object.assign(this, {
        grid: q('.sc-grid'), head: q('.sc-head'), pre: q('.sc-pre'), caret: q('.sc-caret'),
        shape: q('.sc-shape'), tt: q('.sc-tt'), cap: q('.sc-cap'),
        fill: q('.sc-fill'), play: q('.sc-play'), panel: q('.sc-panel'),
      });
      this.lines = CODE.map(([txt], i) => ({ txt, el: lines[i].querySelector('.sc-txt') }));
      this.typen = kit.typist(CODE.map(([t]) => t).join('\n'), 0.55, 105);
    },

    // The shape at time v — purely deterministic
    shapeAt(v) {
      const rot = v * 0.55;
      const sq = 0.74 / Math.max(0.001, Math.max(Math.abs(Math.cos(rot * 1.7)), Math.abs(Math.sin(rot * 1.7))));
      const mixSq = 0.5 + 0.5 * Math.sin(v * 2.3 - 1.1);
      const mixFl = 0.5 + 0.5 * Math.sin(v * 1.4 + 2.2);
      let d = '';
      for (let j = 0; j < 96; j++) {
        const th = j / 96 * Math.PI * 2;
        const flower = 1 + 0.17 * Math.sin(6 * th);
        const rr = 148 * lerp(1, lerp(sq, flower, mixFl), mixSq);
        const a = th + rot * 1.4;
        d += (j ? 'L' : 'M') + (418 + rr * Math.cos(a)).toFixed(1) + ' ' + (250 + rr * Math.sin(a)).toFixed(1);
      }
      return d + 'Z';
    },

    render(t) {
      ui.drift(this.grid, t);
      TextFx.fadeFromRight(this.head, t, -0.3);

      // ----- The code types itself -----
      let n = this.typen.count(t), tail = null;
      this.lines.forEach((l) => {
        const take = clamp(n, 0, l.txt.length);
        l.el.textContent = l.txt.slice(0, take);
        if (take > 0) tail = l.el;
        n -= l.txt.length + 1;
      });
      const typing = t < this.typen.end;
      this.caret.style.opacity = typing ? 1 : (Math.sin(t * 7) > 0 ? 0.85 : 0);
      if (tail && this.caret.parentNode !== tail) tail.append(this.caret);

      // ----- The seek -----
      const i = clamp(Math.floor((t - FIRST) / HOLD), 0, MARKS.length - 1);
      const vt = MARKS[i];
      const local = t - (FIRST + i * HOLD);
      const pulse = Math.exp(-Math.max(0, local) * 7);

      this.shape.setAttribute('d', this.shapeAt(vt));
      this.shape.style.transformOrigin = '418px 250px';
      this.shape.style.transform = 'scale(' + (1 + 0.05 * pulse).toFixed(4) + ')';

      this.tt.textContent = 't = ' + vt.toFixed(2) + ' s';
      this.tt.style.transform = 'scale(' + (1 + 0.03 * pulse).toFixed(4) + ')';
      this.tt.style.transformOrigin = 'left center';

      // The timeline: nothing is continuous here, the playhead teleports
      const x = vt / 4 * 1668;
      this.fill.style.width = x.toFixed(1) + 'px';
      this.play.style.left = (x - 3).toFixed(1) + 'px';
      this.play.style.boxShadow = '0 0 0 ' + (10 * pulse).toFixed(1) + 'px color-mix(in srgb, var(--accent) ' + (34 * pulse).toFixed(0) + '%, transparent)';

      const started = t > FIRST - 0.35;
      this.cap.textContent = started ? CAPS[i] : '';
      this.cap.style.color = i === 2 ? 'var(--accent)' : 'var(--ink2)';
      this.cap.style.opacity = eo(seg(t, FIRST - 0.35, FIRST));
    },
  });
})();
