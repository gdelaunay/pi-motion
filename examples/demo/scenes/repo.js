// Scène 3 — Le code (4 s) : un éditeur, l'arborescence, des lignes surlignées une à une.
(() => {
  const { seg, eo, eio, lerp, TextFx } = kit;

  kit.scene('repo', {
    init(kit) {
      const files = ['src/', '  App.tsx', '  routes.ts', '  components/', '    Header.tsx', '    Dashboard.tsx', 'package.json'];
      const code = [
        'import { Header } from "./components/Header";',
        'export function Dashboard({ user }) {',
        '  const stats = useStats(user.id);',
        '  return (',
        '    <Card title="Activité">',
        '      <Chart data={stats.week} />',
        '    </Card>',
        '  );',
        '}',
      ];
      const tree = '<div class="mono" style="position:absolute;left:0;top:0;bottom:0;width:380px;background:var(--soft);padding:26px 24px;font-size:24px;line-height:1.9">' +
        files.map((f) => '<div class="repo-file" style="white-space:pre;border-radius:8px;padding:0 10px">' + f + '</div>').join('') + '</div>';
      const lines = '<div class="mono" style="position:absolute;left:380px;right:0;top:0;bottom:0;padding:26px 0;font-size:25px;line-height:1.85">' +
        code.map((c, i) => '<div class="repo-ln" style="position:relative;padding-left:90px;white-space:pre"><b class="repo-hl" style="position:absolute;inset:0;background:color-mix(in srgb, var(--accent) 22%, transparent);opacity:0"></b><span style="position:absolute;left:28px;color:var(--ink2)">' + (i + 1) + '</span><span style="position:relative">' + kit.esc(c) + '</span></div>').join('') + '</div>';

      kit.stage.append(kit.h('<div class="ground"><div class="grid repo-grid"></div><div class="repo-cam" style="position:absolute;inset:0;transform-origin:1100px 400px">' +
        ui.win('repo-ed', 'mon-projet — Dashboard.tsx', 120, 100, 1680, 600, tree + lines) + '</div>' +
        '<div class="words" style="left:120px;bottom:90px;width:1500px"><h2 class="line repo-line" style="font-size:68px">Lire le code source de ton repo.</h2><p class="sub repo-sub">Composants, routes, styles : je recrée tes vrais écrans.</p></div></div>'));

      const q = (s) => kit.stage.querySelector(s), qa = (s) => [...kit.stage.querySelectorAll(s)];
      Object.assign(this, { grid: q('.repo-grid'), cam: q('.repo-cam'), ed: q('.repo-ed'), files: qa('.repo-file'), lns: qa('.repo-ln'), hls: qa('.repo-hl'), line: q('.repo-line'), sub: q('.repo-sub') });
    },
    render(t) {
      ui.drift(this.grid, t);
      this.cam.style.transform = 'scale(' + lerp(1, 1.06, eio(seg(t, 0.3, 4))) + ')'; // zoom lent sur le code
      ui.enter(this.ed, t, -0.3, 80);
      const sel = Math.min(5, Math.floor(seg(t, 0.2, 1.4) * 6)); // la sélection descend jusqu'à Dashboard.tsx
      this.files.forEach((f, i) => { f.style.background = i === sel ? 'color-mix(in srgb, var(--main) 22%, transparent)' : 'transparent'; });
      this.lns.forEach((l, i) => { l.style.opacity = eo(seg(t, 0.2 + i * 0.08, 0.6 + i * 0.08)); });
      this.hls.forEach((h, i) => { // surlignage qui passe de ligne en ligne
        const a = 1.3 + i * 0.28;
        h.style.opacity = (eo(seg(t, a, a + 0.25)) * (1 - 0.75 * eo(seg(t, a + 0.5, a + 0.9)))).toFixed(2);
      });
      TextFx.fadeFromRight(this.line, t, 0.4);
      this.sub.style.opacity = eo(seg(t, 1.4, 1.9));
    },
  });
})();
