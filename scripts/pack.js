/*
 * Packs a film into a single standalone HTML file (CSS + JS inline).
 * Minifies the JS when esbuild is available (npm i esbuild — optional), otherwise inlines it raw.
 * Fonts referenced as fonts/*.woff2 are inlined as data: URIs, so the single file stays
 * self-contained; a missing font file keeps its declaration (system fallback).
 *
 * Usage:   node pack.js [dir=.] [output=<dir>/standalone.html]
 * Example: node pack.js ../my-film ../my-film/index.html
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

  // CSS inline (attributes in any order), vendored fonts as data: URIs
  // (the single file stays self-contained — no fonts/ folder to carry around)
  const inlineFonts = (css) => css.replace(/url\(['"]?fonts\/[^'"()]+['"]?\)/g, (m) => {
    const f = m.match(/fonts\/[^'"()]+/)[0];
    if (!fs.existsSync(path.join(dir, f))) return m; // font missing: keep the declaration (system fallback)
    const mime = f.endsWith('.otf') ? 'font/otf' : 'font/woff2';
    return `url(data:${mime};base64,${fs.readFileSync(path.join(dir, f)).toString('base64')})`;
  });
  html = html.replace(/<link\b[^>]*href=["']style\.css["'][^>]*>/,
    () => '<style>\n' + inlineFonts(read('style.css')) + '\n</style>');

  // JS inline (safety: any "</script>" inside the code is neutralized)
  html = html.replace(/[ \t]*<script src="([^"]+)"><\/script>\n?/g, (m, src) => {
    let code = read(src);
    if (minify) {
      try { code = minify(code, { loader: 'js', minify: true }).code; } catch (e) { console.warn(`esbuild failed on ${src}, inlining raw: ${e.message}`); }
    }
    return '  <script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n  </script>\n';
  });

  fs.writeFileSync(out, html);
  console.log(`→ ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB, ${minify ? 'JS minified' : 'no minification'})`);
})();
