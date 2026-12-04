// Scène 1 — Le pitch (3,5 s) : titre + quatre pastilles qui arrivent une à une.
(() => {
  const { seg, eo, TextFx } = kit;

  kit.scene('open', {
    init(kit) {
      const chips = ['Vidéo de référence', 'Recherche web', 'Code source', 'Serveur + captures'];
      kit.stage.append(kit.h('<div class="ground"><div class="grid open-grid"></div>' +
        '<div style="position:absolute;right:140px;top:200px;display:flex;flex-direction:column;gap:22px;align-items:flex-end">' +
        chips.map((s, i) => '<div class="open-chip" style="padding:16px 28px;border-radius:40px;font-size:30px;background:var(--paper);box-shadow:0 0 0 2px var(--rule);display:flex;gap:16px;align-items:center"><b style="width:14px;height:14px;border-radius:50%;background:' + (i === 3 ? 'var(--accent)' : 'var(--main)') + '"></b>' + s + '</div>').join('') +
        '</div>' +
        '<div class="words" style="left:140px;bottom:170px;width:1060px">' +
          '<p class="tag open-tag">Démo · Claude</p>' +
          '<h1 class="line open-title" style="font-size:104px">De la référence à l’animation.</h1>' +
          '<p class="sub open-sub">Tout dans une seule session de travail.</p>' +
        '</div></div>'));
      const q = (s) => kit.stage.querySelector(s);
      this.grid = q('.open-grid'); this.title = q('.open-title'); this.sub = q('.open-sub'); this.tag = q('.open-tag');
      this.chips = [...kit.stage.querySelectorAll('.open-chip')];
    },
    render(t) {
      ui.drift(this.grid, t);
      this.tag.style.opacity = eo(seg(t, -0.5, 0));
      TextFx.fadeFromRight(this.title, t, -0.5);          // le titre arrive mot par mot
      this.sub.style.opacity = eo(seg(t, 0.7, 1.2));
      this.chips.forEach((c, i) => ui.enter(c, t, 0.9 + i * 0.3, 40)); // une pastille toutes les 0,3 s
    },
  });
})();
