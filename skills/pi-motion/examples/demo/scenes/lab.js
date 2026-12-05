// Scene 5 — The toolbox (10.5 s).
// Six "stations" laid out in a wide horizontal world; a camera glides from one to the next
// every D seconds, with a slight zoom-out during the move and a parallax background.
(() => {
  const { seg, eo, eio, eob, lerp, clamp01, TextFx } = kit;

  const D = 1.75;   // time spent on each station
  const X = 1500;   // distance between two stations, in px
  const STATIONS = ['Tracé et trajectoire', 'Morphing de formes', 'Données animées', 'Particules', 'Flip en 3D', 'Écrasement et étirement'];

  kit.scene('lab', {
    init(kit) {
      const station = (i, inner) => '<div class="lab-st" style="position:absolute;left:' + (i * X + 540) + 'px;top:200px;width:840px;height:560px">' + inner +
        '<div class="words" style="left:0;width:840px;top:590px;align-items:center"><p class="sub lab-label" style="font-size:40px;font-weight:700;color:var(--second)">' + STATIONS[i] + '</p></div></div>';
      const svg = (inner) => '<svg viewBox="0 0 840 560" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible">' + inner + '</svg>';

      // 0. A self-drawing line (stroke-dashoffset) and a dot following it
      const P = 'M60 400 C200 100 320 500 440 280 S700 60 780 240';
      const s0 = svg('<path class="lab-track" d="' + P + '" style="fill:none;stroke:var(--rule);stroke-width:14;stroke-linecap:round"/>' +
        '<path class="lab-path" pathLength="1" d="' + P + '" style="fill:none;stroke:var(--main);stroke-width:14;stroke-linecap:round;stroke-dasharray:1 1"/>' +
        '<circle class="lab-dot" r="26" style="fill:var(--accent)"/>');

      // 1. A shape recomputed on every frame (circle → square → flower)
      const s1 = svg('<path class="lab-morph" style="fill:var(--main)"/>');

      // 2. Bars, progress ring, counters
      const s2 = [0.45, 0.7, 0.55, 0.9, 0.75].map((v, i) => '<div class="lab-bar" style="position:absolute;left:' + (40 + i * 80) + 'px;bottom:60px;width:56px;height:' + Math.round(v * 380) + 'px;border-radius:8px 8px 0 0;background:' + (i === 3 ? 'var(--accent)' : 'var(--main)') + ';transform-origin:50% 100%"></div>').join('') +
        '<div style="position:absolute;left:20px;width:420px;bottom:56px;height:4px;background:var(--rule)"></div>' +
        '<svg viewBox="0 0 300 300" style="position:absolute;left:500px;top:40px;width:300px;height:300px"><circle cx="150" cy="150" r="120" style="fill:none;stroke:var(--rule);stroke-width:30"/><circle class="lab-ring" cx="150" cy="150" r="120" pathLength="1" transform="rotate(-90 150 150)" style="fill:none;stroke:var(--accent);stroke-width:30;stroke-dasharray:1 1"/></svg>' +
        '<div class="words" style="left:500px;top:40px;width:300px;height:300px;justify-content:center;align-items:center"><p class="lab-pct" style="font-size:72px;font-weight:700;font-variant-numeric:tabular-nums">72%</p></div>' +
        '<div class="words" style="left:480px;top:380px;width:340px;align-items:center"><p class="lab-num" style="font-size:56px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--main)">+12 480</p></div>';

      // 3. A bubble bursting into 40 confetti pieces
      const cols = ['var(--main)', 'var(--accent)', 'var(--second)'];
      const s3 = '<div class="lab-pop" style="position:absolute;left:360px;top:220px;width:120px;height:120px;border-radius:50%;background:var(--accent)"></div>' +
        Array.from({ length: 40 }, (_, i) => '<div class="lab-cf" style="position:absolute;left:411px;top:275px;width:18px;height:10px;border-radius:2px;opacity:0;background:' + cols[i % 3] + '"></div>').join('');

      // 4. A two-faced card
      const face = (cls, bg, ink, word) => '<div class="' + cls + '" style="position:absolute;left:210px;top:140px;width:420px;height:280px;border-radius:24px;background:' + bg + ';color:' + ink + ';box-shadow:0 0 0 3px var(--rule);display:flex;align-items:center;justify-content:center;backface-visibility:hidden"><p style="margin:0;font-size:64px;font-weight:700">' + word + '</p></div>';
      const s4 = face('lab-front', 'var(--paper)', 'var(--second)', 'Avant') + face('lab-back', 'var(--accent)', 'var(--paper)', 'Après');

      // 5. A ball and its trail (3 copies offset in time)
      const ballCss = 'position:absolute;left:365px;top:360px;width:110px;height:110px;border-radius:50%;background:var(--accent);transform-origin:50% 100%';
      const s5 = '<div style="position:absolute;left:40px;right:40px;top:470px;height:4px;background:var(--rule)"></div>' +
        [0.3, 0.18, 0.09].map((o) => '<div class="lab-ghost" style="' + ballCss + ';opacity:' + o + '"></div>').join('') + '<div class="lab-ball" style="' + ballCss + '"></div>';

      kit.stage.append(kit.h('<div class="ground"><div class="grid lab-grid"></div>' +
        // parallax background: moves at 35 % of the camera speed
        '<div class="lab-far" style="position:absolute;left:0;top:0;width:6000px;height:1080px;background-image:radial-gradient(circle, var(--soft) 0 38px, transparent 40px);background-size:300px 300px;opacity:.8"></div>' +
        '<div class="lab-world" style="position:absolute;left:0;top:0;width:9600px;height:1080px;transform-origin:0 0">' +
        [s0, s1, s2, s3, s4, s5].map((s, i) => station(i, s)).join('') + '</div>' +
        '<div class="words" style="left:120px;top:50px;width:1400px"><p class="tag">Côté animation</p><h2 class="line lab-head" style="font-size:60px">Tout ce qui bouge ici est du code.</h2></div></div>'));

      const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
      Object.assign(this, { world: q('.lab-world'), far: q('.lab-far'), grid: q('.lab-grid'), head: q('.lab-head'), path: q('.lab-path'), dot: q('.lab-dot'), morph: q('.lab-morph'), bars: qa('.lab-bar'), ring: q('.lab-ring'), pct: q('.lab-pct'), num: q('.lab-num'), pop: q('.lab-pop'), front: q('.lab-front'), back: q('.lab-back'), ball: q('.lab-ball'), ghosts: qa('.lab-ghost'), labels: qa('.lab-label') });

      // The curve is measured once: 61 points for the dot to follow
      const track = q('.lab-track'), len = track.getTotalLength();
      this.pts = [];
      for (let k = 0; k <= 60; k++) { const p = track.getPointAtLength(len * k / 60); this.pts.push([p.x, p.y]); }

      // Confetti: direction, speed and spin drawn once, with a fixed seed
      const r = kit.rng(7);
      this.cf = qa('.lab-cf').map((el) => { const a = r() * Math.PI * 2, v = 380 + r() * 420; return { el, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 380, sp: (r() - 0.5) * 1400 }; });
    },

    // Ball position + deformation at instant l (bounces every 0.9 s)
    ballAt(l) {
      const ph = (((l % 0.9) + 0.9) % 0.9) / 0.9;
      const y = -280 * Math.sin(Math.PI * ph);
      const k = Math.abs(Math.cos(Math.PI * ph));          // speed (1 at the ground)
      const squash = Math.max(0, (k - 0.88) / 0.12);       // squashed on contact
      const sy = 1 + 0.22 * k * (1 - squash) - 0.32 * squash; // stretched in flight
      return 'translate(' + lerp(-260, 260, clamp01(l / D)).toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + (1 / sy).toFixed(3) + ',' + sy.toFixed(3) + ')';
    },

    render(t, kit) {
      // ----- Camera -----
      let pos = 0, zd = 0;
      for (let i = 0; i < 5; i++) { const m = seg(t, (i + 1) * D - 0.75, (i + 1) * D); pos += eio(m); zd += Math.sin(Math.PI * m); }
      const z = 1 - 0.12 * zd + 0.01 * Math.sin(t * 1.1), cx = 960 + pos * X;
      this.world.style.transform = 'translate(960px,540px) scale(' + z.toFixed(4) + ') translate(' + (-cx).toFixed(1) + 'px,-540px)';
      this.far.style.transform = 'translateX(' + (-pos * X * 0.35).toFixed(1) + 'px)';
      ui.drift(this.grid, t);
      TextFx.fadeFromRight(this.head, t, -0.5);
      this.labels.forEach((el, i) => ui.enter(el, t, i * D - 0.4, 30));
      const L = (i) => t - i * D; // local time of station i

      // ----- 0. Drawing -----
      let l = L(0);
      const p = eio(seg(l, 0.1, 1.2));
      this.path.style.strokeDashoffset = (1 - p).toFixed(4);
      const f = p * 60, k0 = Math.min(59, Math.floor(f)), fr = f - k0, a = this.pts[k0], b = this.pts[k0 + 1];
      this.dot.setAttribute('cx', lerp(a[0], b[0], fr).toFixed(1));
      this.dot.setAttribute('cy', lerp(a[1], b[1], fr).toFixed(1));

      // ----- 1. Morphing: radius = blend of 3 polar shapes -----
      l = L(1);
      const m1 = eio(seg(l, 0.1, 0.65)), m2 = eio(seg(l, 0.85, 1.4)), rot = l * 0.6;
      let d = '';
      for (let j = 0; j < 96; j++) {
        const th = j / 96 * Math.PI * 2;
        const square = 0.82 / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th)));
        const flower = 0.9 * (1 + 0.2 * Math.sin(6 * th));
        const rr = 220 * lerp(lerp(1, square, m1), flower, m2) * (1 + 0.015 * Math.sin(t * 2));
        d += (j ? 'L' : 'M') + (420 + rr * Math.cos(th + rot)).toFixed(1) + ' ' + (280 + rr * Math.sin(th + rot)).toFixed(1);
      }
      this.morph.setAttribute('d', d + 'Z');

      // ----- 2. Data -----
      l = L(2);
      this.bars.forEach((el, i) => { el.style.transform = 'scaleY(' + eob(seg(l, 0.1 + i * 0.08, 0.6 + i * 0.08), 1.6).toFixed(3) + ')'; });
      this.ring.style.strokeDashoffset = (1 - 0.72 * eio(seg(l, 0.2, 1.1))).toFixed(4);
      kit.count(this.pct, l, 0.2, 1.1);
      kit.count(this.num, l, 0.3, 1.0);

      // ----- 3. Particles: position = velocity × time + gravity -----
      l = L(3);
      const pop = l < 0.3 ? eob(seg(l, -0.3, 0.2), 1.8) * (1 + 0.04 * Math.sin(l * 9)) : 1 - eo(seg(l, 0.3, 0.45));
      this.pop.style.transform = 'scale(' + Math.max(0, pop).toFixed(3) + ')';
      const dt = l - 0.32;
      this.cf.forEach((c) => {
        if (dt < 0) { c.el.style.opacity = 0; return; }
        c.el.style.opacity = (1 - seg(dt, 1.0, 1.4)).toFixed(2);
        c.el.style.transform = 'translate(' + (c.vx * dt).toFixed(1) + 'px,' + (c.vy * dt + 450 * dt * dt).toFixed(1) + 'px) rotate(' + (c.sp * dt).toFixed(1) + 'deg)';
      });

      // ----- 4. 3D flip: each face rotates on its own -----
      l = L(4);
      const ang = 180 * eio(seg(l, 0.35, 1.1)), br = 1 + 0.015 * Math.sin(t * 2.1);
      this.front.style.transform = 'perspective(1200px) rotateY(' + ang.toFixed(2) + 'deg) scale(' + br.toFixed(4) + ')';
      this.back.style.transform = 'perspective(1200px) rotateY(' + (ang - 180).toFixed(2) + 'deg) scale(' + br.toFixed(4) + ')';
      this.front.style.opacity = ang < 90 ? 1 : 0;
      this.back.style.opacity = ang < 90 ? 0 : 1;

      // ----- 5. Squash & stretch + trail -----
      l = L(5);
      this.ball.style.transform = this.ballAt(l);
      this.ghosts.forEach((g, i) => { g.style.transform = this.ballAt(l - 0.035 * (i + 1)); });
    },
  });
})();
