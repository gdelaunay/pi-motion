// Drawings and motions reused by several scenes.
window.ui = {
  // A tool window: three-dot bar + title, then its content.
  win(cls, title, x, y, w, h, body) {
    return '<div class="win ' + cls + '" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"><div class="win-bar"><i></i><i></i><i></i><span>' + title + '</span></div><div class="win-body">' + (body || '') + '</div></div>';
  },
  // "Slides in and settles" entrance (slight overshoot), starting at t0.
  enter(el, t, t0, dy) {
    const p = Math.max(0, Math.min(1, (t - t0) / 0.6)), c = 1.5, q = p - 1, e = 1 + (c + 1) * q * q * q + c * q * q;
    el.style.opacity = Math.min(1, p * 2.5);
    el.style.transform = 'translateY(' + ((1 - e) * (dy || 60)).toFixed(1) + 'px)';
  },
  // Slow drift of the background grid: nothing is ever frozen.
  drift(el, t) { el.style.transform = 'translate(' + (-t * 8).toFixed(1) + 'px,' + (-t * 4).toFixed(1) + 'px)'; },
};
