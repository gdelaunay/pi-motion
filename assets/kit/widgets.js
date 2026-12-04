// Dessins et mouvements réutilisés par plusieurs scènes.
window.ui = {
  // Une fenêtre d'outil : barre à trois points + titre, puis son contenu.
  win(cls, title, x, y, w, h, body) {
    return '<div class="win ' + cls + '" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"><div class="win-bar"><i></i><i></i><i></i><span>' + title + '</span></div><div class="win-body">' + (body || '') + '</div></div>';
  },
  // Entrée « glisse et se pose » (avec léger dépassement), à partir de t0.
  enter(el, t, t0, dy) {
    const p = Math.max(0, Math.min(1, (t - t0) / 0.6)), c = 1.5, q = p - 1, e = 1 + (c + 1) * q * q * q + c * q * q;
    el.style.opacity = Math.min(1, p * 2.5);
    el.style.transform = 'translateY(' + ((1 - e) * (dy || 60)).toFixed(1) + 'px)';
  },
  // Lente dérive de la grille de fond : rien n'est jamais figé.
  drift(el, t) { el.style.transform = 'translate(' + (-t * 8).toFixed(1) + 'px,' + (-t * 4).toFixed(1) + 'px)'; },
};
