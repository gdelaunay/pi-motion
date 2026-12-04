// Scène 6 — Le résultat (3,5 s) : les quatre étapes en ligne, puis la phrase de fin.
(() => {
  const { seg, eo, eio, TextFx } = kit;

  kit.scene('end', {
    init(kit) {
      const steps = ['Références', 'Code', 'Captures', 'Animation'];
      const row = steps.map((s, i) => '<div class="end-step" style="position:absolute;top:250px;left:' + (150 + i * 420) + 'px;width:340px;padding:30px 0;border-radius:18px;text-align:center;font-size:40px;font-weight:700;background:' + (i === 3 ? 'var(--accent)' : 'var(--paper)') + ';color:' + (i === 3 ? 'var(--paper)' : 'var(--second)') + ';box-shadow:0 0 0 2px var(--rule)">' + s + '</div>').join('') +
        [0, 1, 2].map((i) => '<div class="end-arrow" style="position:absolute;top:300px;left:' + (500 + i * 420) + 'px;width:60px;height:6px;border-radius:3px;background:var(--main);transform-origin:0 50%"></div>').join('');
      kit.stage.append(kit.h('<div class="ground"><div class="grid end-grid"></div>' + row +
        '<div class="words" style="left:150px;top:520px;width:1600px"><h2 class="line end-line" style="font-size:120px">Cette vidéo ? Faite comme ça.</h2><p class="sub end-sub">En code, sans logiciel de montage, exportable en MP4.</p></div></div>'));
      const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
      Object.assign(this, { grid: q('.end-grid'), steps: qa('.end-step'), arrows: qa('.end-arrow'), line: q('.end-line'), sub: q('.end-sub') });
    },
    render(t) {
      ui.drift(this.grid, t);
      this.steps.forEach((s, i) => ui.enter(s, t, -0.4 + i * 0.25, 50));
      this.arrows.forEach((a, i) => { a.style.transform = 'scaleX(' + eio(seg(t, -0.1 + i * 0.25, 0.3 + i * 0.25)).toFixed(3) + ')'; });
      TextFx.fadeFromRight(this.line, t, 0.6);
      this.sub.style.opacity = eo(seg(t, 1.6, 2.1));
      this.steps[3].style.scale = String(1 + 0.015 * Math.sin(t * 2.1)); // la dernière étape « respire »
    },
  });
})();
