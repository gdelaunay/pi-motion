/*
 * Scène d'exemple — sert de modèle vivant : copie ce fichier, renomme, adapte.
 * Contrat : init(kit) construit le DOM une seule fois ; render(t) calcule
 * TOUTE l'image à partir du temps t (secondes depuis le début de la scène).
 */
(() => {
  const { seg, eo, eio, eob, lerp, rng, typist, TextFx, count } = kit;

  kit.scene('hello', {
    init(kit) {
      // RNG déterministe : même graine → mêmes positions à chaque lecture
      const dots = Array.from({ length: 24 }, (_, i) => {
        const r = rng(i + 1);
        return '<div class="dot" style="position:absolute;left:' + (r() * 1840).toFixed(0) + 'px;top:' + (r() * 1040).toFixed(0) + 'px;width:8px;height:8px;border-radius:50%;background:var(--accent)"></div>';
      }).join('');

      // Une fenêtre type (widgets.js) avec un terminal qui se tape tout seul
      const term = '<div class="mono" style="padding:26px 30px;font-size:26px;color:var(--ink2)">' +
        '<div class="type1" style="color:var(--main)">$ npx pi-motion create mon-film</div>' +
        '<div class="count1" style="margin-top:14px">1842 fichiers générés</div>' +
        '<div class="res" style="margin-top:8px">✔ prêt en 3 s</div>' +
        '</div>';

      kit.stage.append(kit.h(
        '<div class="ground">' +
        '<div class="grid bg"></div>' + dots +
        ui.win('term', 'terminal — pi-motion', 140, 120, 720, 380, term) +
        '<div class="card" style="position:absolute;left:940px;top:120px;width:820px;padding:36px 40px;border-radius:18px;background:var(--paper);box-shadow:0 24px 60px rgba(0,0,0,.14)">' +
        '<div class="tag">Exemple</div>' +
        '<h2 class="line words2" style="font-size:64px;margin:10px 0 0">Chaque image naît du temps.</h2>' +
        '<p class="sub words2" style="margin:14px 0 0">Zéro timer, zéro transition CSS : on peut chercher à n\u2019importe quel instant.</p>' +
        '</div>' +
        '</div>'
      ));

      const q = (s) => kit.stage.querySelector(s);
      Object.assign(this, {
        grid: q('.bg'), term: q('.term'), card: q('.card'),
        line: kit.stage.querySelectorAll('.words2')[0], sub: kit.stage.querySelectorAll('.words2')[1],
        typed: q('.type1'), counter: q('.count1'), res: q('.res'), dots: [...kit.stage.querySelectorAll('.dot')],
      });
      this.full = this.typed.textContent;
      this.ty = typist(this.full, 0.8, 20); // frappe à 20 caractères/s à partir de 0,8 s
    },

    render(t) {
      ui.drift(this.grid, t); // le fond ne tient jamais en place

      // Fenêtre : glisse et se pose (léger dépassement) à partir de -0,2 s
      ui.enter(this.term, t, -0.2, 80);

      // Carte : dépasse puis revient (eob = ease-out-back)
      const p = eob(seg(t, 0.2, 1.1));
      this.card.style.opacity = Math.min(1, seg(t, 0.2, 0.6) * 2);
      this.card.style.transform = 'translateY(' + ((1 - p) * 70).toFixed(1) + 'px) scale(' + lerp(0.92, 1, p).toFixed(3) + ')';

      // Terminal : texte qui se tape, puis compteur qui monte
      this.typed.textContent = this.full.slice(0, this.ty.count(t));
      this.counter.style.opacity = eo(seg(t, this.ty.end, this.ty.end + 0.3));
      count(this.counter, t, this.ty.end + 0.2, this.ty.end + 1.4, { from: 0 });
      this.res.style.opacity = eo(seg(t, this.ty.end + 1.2, this.ty.end + 1.6));

      // Titre : les mots arrivent un par un depuis la droite
      TextFx.fadeFromRight(this.line, t, 0.5);
      this.sub.style.opacity = eo(seg(t, 1.3, 1.8));

      // Poussière : les pastilles clignotent, chacune à son rythme (déterministe)
      this.dots.forEach((d, i) => {
        d.style.opacity = (0.25 + 0.75 * eo((t * 0.8 + i * 0.37) % 1)).toFixed(2);
      });
    },
  });
})();
