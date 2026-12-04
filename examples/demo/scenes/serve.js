// Scène 4 — Le serveur (4,5 s) : terminal, navigateur, puis une capture qui s'en détache.
(() => {
  const { seg, eo, eob, lerp, TextFx } = kit;

  kit.scene('serve', {
    init(kit) {
      const out = ['$ git clone …/mon-projet', '$ npm install', '$ npm run dev', '  ➜ Local: http://localhost:5173', '$ capture des écrans… ✓'];
      const term = '<div class="mono" style="position:absolute;inset:0;background:var(--term);color:var(--ground);padding:28px 30px;font-size:24px;line-height:2">' +
        out.map((s, i) => '<div class="serve-out" style="white-space:pre;' + (i === 3 ? 'color:var(--accent)' : '') + '">' + s + '</div>').join('') + '</div>';

      // L'appli dans le navigateur : barre latérale, champ, histogramme
      const bars = [0.55, 0.8, 0.4, 0.95, 0.7, 0.6, 0.85].map((v, i) => '<div class="serve-bar" style="position:absolute;bottom:40px;left:' + (330 + i * 62) + 'px;width:40px;height:' + Math.round(v * 220) + 'px;border-radius:6px 6px 0 0;background:' + (i === 3 ? 'var(--accent)' : 'var(--main)') + ';transform-origin:50% 100%"></div>').join('');
      const app = '<div class="serve-app" style="position:absolute;inset:0"><div style="position:absolute;left:0;top:0;bottom:0;width:260px;background:var(--soft)"></div><div style="position:absolute;left:30px;top:34px;width:170px;height:20px;border-radius:10px;background:var(--main)"></div>' +
        [0, 1, 2].map((i) => '<div style="position:absolute;left:30px;top:' + (90 + i * 50) + 'px;width:' + (150 - i * 20) + 'px;height:14px;border-radius:7px;background:var(--rule)"></div>').join('') +
        '<div style="position:absolute;left:300px;right:40px;top:34px;height:50px;border-radius:10px;box-shadow:0 0 0 2px var(--rule)"></div>' + bars + '</div>';

      // La capture d'écran (miniature de l'appli)
      const shot = '<div class="serve-shot" style="position:absolute;left:1360px;top:520px;width:420px;height:262px;border-radius:14px;background:var(--paper);box-shadow:0 20px 50px rgba(0,0,0,.2), 0 0 0 4px var(--accent);overflow:hidden"><div style="position:absolute;left:0;top:0;bottom:0;width:120px;background:var(--soft)"></div>' +
        [0.55, 0.8, 0.4, 0.95, 0.7].map((v, i) => '<div style="position:absolute;bottom:30px;left:' + (150 + i * 46) + 'px;width:30px;height:' + Math.round(v * 140) + 'px;border-radius:4px 4px 0 0;background:' + (i === 3 ? 'var(--accent)' : 'var(--main)') + '"></div>').join('') +
        '<div style="position:absolute;right:12px;top:10px;padding:4px 14px;border-radius:20px;background:var(--accent);color:var(--paper);font-size:18px;font-weight:700">capture-01.png</div></div>';

      kit.stage.append(kit.h('<div class="ground"><div class="grid serve-grid"></div>' +
        ui.win('serve-term', 'Terminal', 120, 110, 720, 520, term) +
        ui.win('serve-web', 'Navigateur', 900, 110, 900, 560, app) + shot +
        '<div class="words" style="left:120px;bottom:90px;width:1150px"><h2 class="line serve-line" style="font-size:68px">Lancer ton projet, et capturer.</h2><p class="sub serve-sub">Je fais tourner le serveur et je photographie tes interfaces moi-même.</p></div></div>'));

      const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
      Object.assign(this, { grid: q('.serve-grid'), termw: q('.serve-term'), web: q('.serve-web'), outs: qa('.serve-out'), app: q('.serve-app'), bars: qa('.serve-bar'), shot: q('.serve-shot'), line: q('.serve-line'), sub: q('.serve-sub') });
    },
    render(t) {
      ui.drift(this.grid, t);
      ui.enter(this.termw, t, -0.3, 80);
      this.outs.forEach((o, i) => { o.style.opacity = eo(seg(t, 0.1 + i * 0.45, 0.3 + i * 0.45)); }); // une ligne toutes les 0,45 s
      ui.enter(this.web, t, 1.5, 100);
      this.app.style.opacity = eo(seg(t, 1.8, 2.2));
      this.bars.forEach((b, i) => { b.style.transform = 'scaleY(' + eob(seg(t, 1.9 + i * 0.07, 2.5 + i * 0.07), 1.6).toFixed(3) + ')'; });
      // La capture part du navigateur (grande), puis se pose en bas à droite, légèrement inclinée
      const e = eob(seg(t, 2.6, 3.3), 1.5);
      this.shot.style.opacity = eo(seg(t, 2.6, 2.8));
      this.shot.style.transform = 'translate(' + lerp(-260, 0, e).toFixed(1) + 'px,' + lerp(-260, 0, e).toFixed(1) + 'px) rotate(' + lerp(0, -3, e).toFixed(2) + 'deg) scale(' + lerp(1.9, 1, e).toFixed(3) + ')';
      TextFx.fadeFromRight(this.line, t, 0.4);
      this.sub.style.opacity = eo(seg(t, 1.4, 1.9));
    },
  });
})();
