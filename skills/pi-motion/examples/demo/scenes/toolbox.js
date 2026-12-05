// Scene 3 - The workshop (10.15 s): seven stations in a row, the camera slides from one to the next.
(() => {
  const { seg, eo, eio, eob, lerp, clamp, clamp01, rng } = kit;

  const D = 1.45;        // time spent on each station
  const X = 1440;        // gap between two stations
  const N = 7;
  const TITLES = ['Trace and trajectory', 'Shape morphing', 'Animated data', 'Particles', '3D card flip', 'Squash and stretch', 'Camera moves'];

  kit.scene('toolbox', {
    init(kit) {
      const svg = (inner) => '<svg viewBox="0 0 820 440" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">' + inner + '</svg>';

      // 0 — a line that draws itself, a dot following it
      const P = 'M40 340 C170 60 300 420 430 220 S660 40 780 190';
      const s0 = svg('<path class="tb-track" d="' + P + '" style="fill:none;stroke:var(--rule);stroke-width:12;stroke-linecap:round"/>' +
        '<path class="tb-path" pathLength="1" d="' + P + '" style="fill:none;stroke:var(--main);stroke-width:12;stroke-linecap:round;stroke-dasharray:1 1"/>' +
        '<circle class="tb-dot" r="23" style="fill:var(--accent)"/>');

      // 1 — a shape recomputed on every frame
      const s1 = svg('<path class="tb-morph" style="fill:var(--main)"/>');

      // 2 — bars, ring, counters
      const bars = [0.5, 0.72, 0.58, 0.92, 0.66].map((v, i) =>
        '<div class="tb-bar" style="position:absolute;left:' + (40 + i * 80) + 'px;bottom:60px;width:54px;height:' + Math.round(v * 300) + 'px;' +
        'border-radius:8px 8px 2px 2px;background:' + (i === 3 ? 'var(--accent)' : 'var(--main)') + ';transform-origin:50% 100%"></div>').join('');
      const s2 = bars +
        '<div style="position:absolute;left:40px;width:400px;bottom:56px;height:3px;background:var(--rule)"></div>' +
        '<svg viewBox="0 0 240 240" style="position:absolute;left:530px;top:60px;width:240px;height:240px">' +
          '<circle cx="120" cy="120" r="98" style="fill:none;stroke:var(--rule);stroke-width:26"/>' +
          '<circle class="tb-ring" cx="120" cy="120" r="98" pathLength="1" transform="rotate(-90 120 120)" style="fill:none;stroke:var(--accent);stroke-width:26;stroke-dasharray:1 1"/>' +
        '</svg>' +
        '<div class="words" style="left:530px;top:60px;width:240px;height:240px;justify-content:center;align-items:center">' +
          '<p class="tb-pct" style="font-size:54px;font-weight:600;font-variant-numeric:tabular-nums">72%</p></div>' +
        '<div class="words" style="left:490px;top:340px;width:320px;align-items:center">' +
          '<p class="tb-num mono" style="font-size:44px;color:var(--main)">+12 480</p></div>';

      // 3 — a bubble bursting into confetti
      const cols = ['var(--main)', 'var(--accent)', 'var(--sage)'];
      const s3 = '<div class="tb-pop" style="position:absolute;left:350px;top:160px;width:120px;height:120px;border-radius:50%;background:var(--accent)"></div>' +
        Array.from({ length: 44 }, (_, i) => '<div class="tb-cf" style="position:absolute;left:401px;top:215px;width:16px;height:10px;border-radius:2px;opacity:0;background:' + cols[i % 3] + '"></div>').join('');

      // 4 — a two-faced card
      const face = (cls, bg, ink, word) => '<div class="' + cls + '" style="position:absolute;left:210px;top:90px;width:400px;height:260px;border-radius:22px;' +
        'background:' + bg + ';color:' + ink + ';box-shadow:0 0 0 2px var(--rule);display:flex;align-items:center;justify-content:center;backface-visibility:hidden">' +
        '<p style="margin:0;font-size:56px;font-weight:600">' + word + '</p></div>';
      const s4 = face('tb-front', 'var(--soft)', 'var(--second)', 'Before') + face('tb-back', 'var(--accent)', 'var(--ground)', 'After');

      // 5 — a ball and its trail
      const ballCss = 'position:absolute;left:360px;top:280px;width:110px;height:110px;border-radius:50%;' +
        'background:radial-gradient(circle at 34% 30%, color-mix(in srgb, var(--accent) 55%, white), var(--accent));transform-origin:50% 100%';
      const s5 = '<div style="position:absolute;left:30px;right:30px;top:390px;height:3px;background:var(--rule)"></div>' +
        [0.32, 0.2, 0.1].map((o) => '<div class="tb-ghost" style="' + ballCss + ';opacity:' + o + '"></div>').join('') +
        '<div class="tb-ball" style="' + ballCss + '"></div>';

      // 6 - the camera does the talking: a small landscape, swept by the full-frame camera
      const s6 = '<div style="position:absolute;inset:0">' +
          '<div class="tb-cam-far" style="position:absolute;inset:0;background-image:radial-gradient(circle, var(--soft) 0 9px, transparent 11px);background-size:150px 150px;opacity:.7"></div>' +
          '<svg viewBox="0 0 900 520" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">' +
            '<circle cx="655" cy="125" r="52" style="fill:var(--accent)"/>' +
            '<path d="M-20 330 L250 175 L430 330 Z" style="fill:var(--soft)"/>' +
            '<path d="M330 330 L520 120 L790 330 Z" style="fill:var(--main)"/>' +
            '<path d="M487 173 L520 120 L553 173 L537 158 L520 172 L503 158 Z" style="fill:var(--paper)"/>' +
            '<path d="M520 120 L520 78" style="stroke:var(--second);stroke-width:7;stroke-linecap:round"/>' +
            '<path d="M520 78 L565 92 L520 106 Z" style="fill:var(--accent)"/>' +
            '<rect x="0" y="328" width="900" height="4" style="fill:var(--rule)"/>' +
          '</svg>' +
        '</div>';

      const panel = (i, inner) => '<div style="position:absolute;left:' + (i * X + 510) + 'px;top:196px;width:900px;height:520px;border-radius:28px;' +
        'background:var(--paper);box-shadow:0 0 0 2px var(--rule), 0 24px 55px rgba(37,47,61,.14);overflow:hidden">' +
        '<div style="position:absolute;inset:40px">' + inner + '</div></div>' +
        '<div style="position:absolute;left:' + (i * X + 510) + 'px;top:768px;width:900px;text-align:center">' +
        '<div class="mono" style="font-size:19px;letter-spacing:.24em;color:var(--accent)">0' + (i + 1) + '</div>' +
        '<div class="tb-label" style="font-size:40px;font-weight:600;letter-spacing:-.02em;margin-top:12px">' + TITLES[i] + '</div></div>';

      kit.stage.append(kit.h('<div class="ground">' +
        '<div class="tb-cam-full" style="position:absolute;inset:0;will-change:transform">' +
        '<div class="grid tb-grid"></div>' +
        '<div class="tb-far" style="position:absolute;left:0;top:0;width:7200px;height:1080px;' +
          'background-image:radial-gradient(circle, var(--soft) 0 11px, transparent 13px);background-size:190px 190px;opacity:.65"></div>' +
        '<div class="tb-world" style="position:absolute;left:0;top:0;width:9600px;height:1080px;transform-origin:0 0">' +
          [s0, s1, s2, s3, s4, s5, s6].map((s, i) => panel(i, s)).join('') +
        '</div>' +
        '</div>' +
        '<div class="words" style="left:126px;top:90px;width:1200px"><p class="tag">The workshop</p></div>' +
        '<div class="tb-rail" style="position:absolute;left:0;right:0;bottom:96px;display:flex;justify-content:center;gap:16px">' +
          Array.from({ length: N }, () => '<div class="tb-pip" style="width:10px;height:10px;border-radius:50%;background:var(--rule)"></div>').join('') +
        '</div>' +
        '<div class="idx">03 / 06 — The workshop</div>' +
      '</div>'));

      const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
      Object.assign(this, {
        world: q('.tb-world'), far: q('.tb-far'), grid: q('.tb-grid'),
        path: q('.tb-path'), dot: q('.tb-dot'), morph: q('.tb-morph'),
        bars: qa('.tb-bar'), ring: q('.tb-ring'), pct: q('.tb-pct'), num: q('.tb-num'),
        pop: q('.tb-pop'), front: q('.tb-front'), back: q('.tb-back'),
        ball: q('.tb-ball'), ghosts: qa('.tb-ghost'), labels: qa('.tb-label'), pips: qa('.tb-pip'),
        camFull: q('.tb-cam-full'), camFar: q('.tb-cam-far'),
      });

      // The curve is measured once: the dot then follows it by computation
      const track = q('.tb-track'), len = track.getTotalLength();
      this.pts = [];
      for (let k = 0; k <= 64; k++) { const p = track.getPointAtLength(len * k / 64); this.pts.push([p.x, p.y]); }

      // Confetti: directions and speeds drawn once, fixed seed
      const r = kit.rng(11);
      this.cf = qa('.tb-cf').map((el) => {
        const a = r() * Math.PI * 2, v = 340 + r() * 460;
        return { el, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 330, sp: (r() - 0.5) * 1500 };
      });
    },

    // Position + deformation of the ball at instant l (a bounce every 0.9 s)
    ballAt(l) {
      const ph = (((l % 0.9) + 0.9) % 0.9) / 0.9;
      const y = -250 * Math.sin(Math.PI * ph);
      const k = Math.abs(Math.cos(Math.PI * ph));              // 1 on the ground
      const squash = Math.max(0, (k - 0.86) / 0.14);
      const sy = 1 + 0.2 * k * (1 - squash) - 0.3 * squash;
      return 'translate(' + lerp(-270, 270, clamp01(l / D)).toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (1 / sy).toFixed(3) + ',' + sy.toFixed(3) + ')';
    },

    render(t, kit) {
      // ----- Camera: slides from station to station, slight zoom-out along the way
      let pos = 0, zd = 0;
      for (let i = 0; i < N - 1; i++) {
        const m = seg(t, (i + 1) * D - 0.7, (i + 1) * D);
        pos += eio(m); zd += Math.sin(Math.PI * m);
      }
      const z = 1 - 0.075 * zd + 0.006 * Math.sin(t * 1.1), cx = 960 + pos * X;
      this.world.style.transform = 'translate(960px,540px) scale(' + z.toFixed(4) + ') translate(' + (-cx).toFixed(1) + 'px,-540px)';
      this.far.style.transform = 'translateX(' + (-pos * X * 0.4).toFixed(1) + 'px)';
      ui.drift(this.grid, t);

      const L = (i) => t - i * D; // local time of station i
      const near = clamp(Math.round(pos), 0, N - 1);
      this.pips.forEach((p, i) => {
        const on = i === near;
        p.style.background = on ? 'var(--accent)' : i < near ? 'var(--main)' : 'var(--rule)';
        p.style.transform = 'scale(' + (on ? 1.5 : 1) + ')';
      });
      this.labels.forEach((el, i) => ui.enter(el, t, i * D - 0.35, 26));

      // ----- 0. Trace -----
      let l = L(0), p = eio(seg(l, 0.1, 1.05));
      this.path.style.strokeDashoffset = (1 - p).toFixed(4);
      const f = p * 64, k0 = Math.min(63, Math.floor(f)), fr = f - k0, a = this.pts[k0], b = this.pts[k0 + 1];
      this.dot.setAttribute('cx', lerp(a[0], b[0], fr).toFixed(1));
      this.dot.setAttribute('cy', lerp(a[1], b[1], fr).toFixed(1));

      // ----- 1. Morphing: circle → square → flower -----
      l = L(1);
      const m1 = eio(seg(l, 0.08, 0.55)), m2 = eio(seg(l, 0.75, 1.25)), rot = l * 0.9;
      let d = '';
      for (let j = 0; j < 96; j++) {
        const th = j / 96 * Math.PI * 2;
        const square = 0.8 / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th)));
        const flower = 0.88 * (1 + 0.18 * Math.sin(6 * th));
        const rr = 170 * lerp(lerp(1, square, m1), flower, m2) * (1 + 0.012 * Math.sin(t * 2));
        const ang = th + rot;
        d += (j ? 'L' : 'M') + (410 + rr * Math.cos(ang)).toFixed(1) + ' ' + (220 + rr * Math.sin(ang)).toFixed(1);
      }
      this.morph.setAttribute('d', d + 'Z');

      // ----- 2. Data -----
      l = L(2);
      this.bars.forEach((el, i) => { el.style.transform = 'scaleY(' + eob(seg(l, 0.06 + i * 0.07, 0.5 + i * 0.07), 1.5).toFixed(3) + ')'; });
      this.ring.style.strokeDashoffset = (1 - 0.72 * eio(seg(l, 0.12, 0.95))).toFixed(4);
      kit.count(this.pct, l, 0.12, 0.95);
      kit.count(this.num, l, 0.2, 0.85);

      // ----- 3. Particles: position = velocity × time + gravity -----
      l = L(3);
      const pop = eob(seg(l, -0.25, 0.15), 1.7) * (l < 0.2 ? 1 + 0.05 * Math.sin(l * 12) : 1 - eo(seg(l, 0.22, 0.36)));
      this.pop.style.transform = 'scale(' + Math.max(0, pop).toFixed(3) + ')';
      const dt = l - 0.24;
      this.cf.forEach((c) => {
        if (dt < 0) { c.el.style.opacity = 0; return; }
        c.el.style.opacity = (1 - seg(dt, 0.9, 1.3)).toFixed(2);
        c.el.style.transform = 'translate(' + (c.vx * dt).toFixed(1) + 'px,' + (c.vy * dt + 520 * dt * dt).toFixed(1) + 'px) rotate(' + (c.sp * dt).toFixed(1) + 'deg)';
      });

      // ----- 4. 3D flip -----
      l = L(4);
      const ang = 180 * eio(seg(l, 0.25, 0.95)), br = 1 + 0.012 * Math.sin(t * 2.2);
      this.front.style.transform = 'perspective(1200px) rotateY(' + ang.toFixed(2) + 'deg) scale(' + br.toFixed(4) + ')';
      this.back.style.transform = 'perspective(1200px) rotateY(' + (ang - 180).toFixed(2) + 'deg) scale(' + br.toFixed(4) + ')';
      this.front.style.opacity = ang < 90 ? 1 : 0;
      this.back.style.opacity = ang < 90 ? 0 : 1;

      // ----- 5. Squash & stretch + trail -----
      l = L(5);
      this.ball.style.transform = this.ballAt(l);
      this.ghosts.forEach((g, i) => { g.style.transform = this.ballAt(l - 0.04 * (i + 1)); });

      // ----- 6. Camera moves: the whole frame dollies, rolls, sweeps in 3D -----
      l = L(6);
      const back = 1 - eio(seg(l, 1.12, 1.42));                  // zoom/roll return to identity
      const ry = -22 * eio(seg(l, 0.32, 0.62))                   // sweep left...
                 + 40 * eio(seg(l, 0.68, 1.02))                  // ...then right...
                 - 18 * eio(seg(l, 1.08, 1.34));                 // ...then back to zero
      ui.camera(this.camFull, {
        zoom: 1 + 0.16 * eio(seg(l, 0.05, 0.45)) * back,          // dolly-in on the whole frame
        roll: Math.sin(Math.PI * seg(l, 0.45, 0.85)) * 2.5 * back, // roll there and back
        persp: 1500, ry,
      });
      // hint of depth inside the landscape: the far field drifts against the sweep
      this.camFar.style.transform = 'translateX(' + (ry * 2.4).toFixed(1) + 'px)';
    },
  });
})();
