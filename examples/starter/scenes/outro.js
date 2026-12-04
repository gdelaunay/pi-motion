// Scène de fin — modèle minimal : trois lignes qui apparaissent.
(() => {
  const { seg, eo, TextFx } = kit;

  kit.scene('outro', {
    init(kit) {
      kit.stage.append(kit.h(
        '<div class="ground"><div class="grid bg"></div>' +
        '<div class="words" style="left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;width:1400px">' +
        '<div class="tag">pi-motion</div>' +
        '<h2 class="line end-line" style="font-size:96px">À toi d\u2019écrire la suite.</h2>' +
        '<p class="sub end-sub">Scène copiée depuis _template.js</p>' +
        '</div></div>'
      ));
      const q = (s) => kit.stage.querySelector(s);
      Object.assign(this, { grid: q('.bg'), line: q('.end-line'), sub: q('.end-sub'), tag: q('.tag') });
    },
    render(t) {
      ui.drift(this.grid, t);
      this.tag.style.opacity = eo(seg(t, 0.2, 0.7));
      TextFx.fadeFromRight(this.line, t, 0.4);
      this.sub.style.opacity = eo(seg(t, 1.4, 1.9));
    },
  });
})();
