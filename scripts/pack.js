/*
 * Empaquette un film en un seul fichier HTML autonome (CSS + JS inline).
 * Minifie le JS si esbuild est disponible (npm i esbuild — optionnel), sinon inline brut.
 * Les polices Google restent en <link> : hors ligne, le film bascule sur les polices système.
 *
 * Usage :   node pack.js [dossier=. ] [sortie=<dossier>/standalone.html]
 * Exemple : node pack.js ../mon-film ../mon-film/index.html
 */
const fs = require('fs');
const path = require('path');

(async () => {
  const dir = path.resolve(process.argv[2] || '.');
  const out = path.resolve(process.argv[3] || path.join(dir, 'standalone.html'));

  let minify;
  try { minify = (await import('esbuild')).transformSync; } catch { minify = null; }

  const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  let html = read('player.html');

  // CSS inline (attributs dans n'importe quel ordre)
  html = html.replace(/<link\b[^>]*href=["']style\.css["'][^>]*>/,
    () => '<style>\n' + read('style.css') + '\n</style>');

  // JS inline (sécurité : un éventuel "</script>" dans le code est neutralisé)
  html = html.replace(/[ \t]*<script src="([^"]+)"><\/script>\n?/g, (m, src) => {
    let code = read(src);
    if (minify) {
      try { code = minify(code, { loader: 'js', minify: true }).code; } catch (e) { console.warn(`esbuild a échoué sur ${src}, inline brut : ${e.message}`); }
    }
    return '  <script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n  </script>\n';
  });

  fs.writeFileSync(out, html);
  console.log(`→ ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} Ko, ${minify ? 'JS minifié' : 'sans minification'})`);
})();
