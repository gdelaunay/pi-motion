/*
 * SQUELETTE DE SCÈNE — généré par scripts/new-film.js (scaffold). Contrat : déclare
 * l'id dans film.js : { id: '<ton-nom>', dur: 5 }. API complète : references/api.md du skill.
 * Règle d'or : render(t) reconstruit toute l'image depuis t SEUL — pas de
 * timer, pas de transition CSS, pas d'état qui s'accumule entre les images.
 */
(() => {
  // Utilitaires disponibles (voir README) :
  // seg, lerp, eo, ei, eio, eob, rng, h, esc, typist, TextFx, count, ui
  const { seg, eo } = kit;

  kit.scene('nom-de-ma-scene', {
    // init : construit le DOM une seule fois. kit.stage = le calque de la scène.
    init(kit) {
      kit.stage.append(kit.h('<div class="ground"><div class="grid bg"></div><div class="line my-line">Bonjour.</div></div>'));
      Object.assign(this, { grid: kit.stage.querySelector('.bg'), line: kit.stage.querySelector('.my-line') });
      // this.x = kit.stage.querySelector(…) — mémorise tes éléments ici
    },

    // render : appelé à chaque image avec t = secondes depuis le début de la scène.
    render(t) {
      ui.drift(this.grid, t);
      this.line.style.opacity = eo(seg(t, 0.3, 1.2)); // apparaît entre 0,3 s et 1,2 s
    },
  });
})();
