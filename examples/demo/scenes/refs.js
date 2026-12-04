// Scène 2 — Les références (4,5 s) : une vidéo découpée en images clés + une recherche web.
(() => {
  const { seg, eo, eio, lerp, TextFx } = kit;

  kit.scene('refs', {
    init(kit) {
      // Lecteur vidéo : une balle qui rebondit, puis 4 images clés extraites
      const frames = [0, 1, 2, 3].map((i) => '<div class="refs-frame" style="position:absolute;left:' + (40 + i * 190) + 'px;top:380px;width:170px;height:100px;border-radius:10px;background:var(--soft);overflow:hidden"><div style="position:absolute;left:' + (20 + i * 28) + 'px;top:' + (60 - i * 12) + 'px;width:44px;height:44px;border-radius:50%;background:var(--accent)"></div><div style="position:absolute;left:0;right:0;bottom:0;height:22px;background:var(--main)"></div></div>').join('');
      const player = '<div style="position:absolute;left:40px;top:30px;width:740px;height:320px;border-radius:12px;background:var(--term);overflow:hidden">' +
        '<div class="refs-ball" style="position:absolute;top:150px;width:70px;height:70px;border-radius:50%;background:var(--accent)"></div>' +
        '<div style="position:absolute;left:0;right:0;bottom:0;height:70px;background:var(--main)"></div>' +
        '<div class="refs-head" style="position:absolute;bottom:0;left:0;height:6px;background:var(--ground)"></div></div>' + frames;

      // Recherche web : la requête se tape, puis trois résultats
      const results = ['Courbes d’easing : guide', 'Références motion design 2026', 'Docs de l’API cible'];
      const res = results.map((s) => '<div class="refs-res" style="margin:0 32px 18px;padding:18px 22px;border-radius:12px;background:var(--ground);font-size:28px"><b style="display:block;color:var(--main)">' + s + '</b><span style="font-size:20px;color:var(--ink2)">lu et résumé</span></div>').join('');
      const search = '<div class="mono" style="margin:30px 32px 26px;padding:18px 24px;border-radius:40px;box-shadow:0 0 0 2px var(--rule);font-size:28px"><span class="refs-q">références animation UI</span><span class="refs-caret" style="color:var(--accent)">|</span></div>' + res;

      kit.stage.append(kit.h('<div class="ground"><div class="grid refs-grid"></div><div class="refs-cam" style="position:absolute;inset:0">' +
        ui.win('refs-vid', 'reference.mp4 → images clés', 120, 110, 820, 560, player) +
        ui.win('refs-web', 'Recherche web', 1010, 110, 790, 560, search) + '</div>' +
        '<div class="words" style="left:120px;bottom:90px;width:1500px"><h2 class="line refs-line" style="font-size:68px">Regarder une vidéo, chercher des références.</h2><p class="sub refs-sub">Je découpe ta vidéo en images et je les analyse ; je fouille le web.</p></div></div>'));

      const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
      Object.assign(this, { grid: q('.refs-grid'), cam: q('.refs-cam'), vid: q('.refs-vid'), web: q('.refs-web'), ball: q('.refs-ball'), head: q('.refs-head'), frames: qa('.refs-frame'), res: qa('.refs-res'), qtext: q('.refs-q'), caret: q('.refs-caret'), line: q('.refs-line'), sub: q('.refs-sub') });
      this.full = this.qtext.textContent;
      this.ty = kit.typist(this.full, 1.0, 22); // frappe à 22 caractères/s à partir de 1 s
    },
    render(t) {
      ui.drift(this.grid, t);
      this.cam.style.transform = 'scale(' + lerp(1, 1.025, eio(seg(t, 0, 4.5))) + ')'; // lente poussée caméra
      ui.enter(this.vid, t, -0.3, 80); ui.enter(this.web, t, 0.2, 80);
      const p = (t % 2) / 2; // la balle traverse en 2 s, en arc
      this.ball.style.left = (40 + 600 * p).toFixed(1) + 'px';
      this.ball.style.transform = 'translateY(' + (-120 * Math.sin(Math.PI * p)).toFixed(1) + 'px)';
      this.head.style.width = (100 * (t / 4.5)).toFixed(1) + '%';
      this.frames.forEach((f, i) => ui.enter(f, t, 0.6 + i * 0.3, 30));
      this.qtext.textContent = this.full.slice(0, this.ty.count(t));
      this.caret.style.opacity = Math.floor(t / 0.53) % 2 ? 0 : 1;
      this.res.forEach((r, i) => ui.enter(r, t, this.ty.end + 0.15 + i * 0.25, 30));
      TextFx.fadeFromRight(this.line, t, 0.4);
      this.sub.style.opacity = eo(seg(t, 1.4, 1.9));
    },
  });
})();
