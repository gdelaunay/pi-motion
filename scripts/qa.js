/*
 * QA d'un film : rend des instants clés en PNG et rapporte les erreurs console.
 * Fallback quand aucun browser harness n'est disponible.
 * Prérequis (idem export-mp4.js) : Node, `npm i playwright` + `npx playwright install chromium`.
 *
 * Usage :   node qa.js [dossier=. ] [instants]
 *   instants = "auto" (défaut : début + milieu de chaque scène, fins de transition, dernier plan)
 *              ou une liste explicite : "0.5 3 7.2"
 *
 * Sortie :  <dossier>/qa/*.png + résumé. Exit code 1 si erreurs console ou de page.
 */
const path = require('path');
const fs = require('fs');

(async () => {
  const dir = path.resolve(process.argv[2] || '.');
  const arg = process.argv[3] || 'auto';
  const { chromium } = require('playwright');

  const errors = [];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1136 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('page: ' + e.message));

  const entry = ['player.html', 'index.html'].find((f) => fs.existsSync(path.join(dir, f)));
  if (!entry) throw new Error('pas de player.html ni index.html dans ' + dir);
  await page.goto('file://' + path.join(dir, entry));
  await page.waitForSelector('body[data-ready="1"]');
  await page.addStyleTag({ content: '#viewport{bottom:0!important} #controls{display:none} #stage{transform:none!important}' });
  const { END, scenes, W, H } = await page.evaluate(() => ({ END: film.END, scenes: film.scenes, W: film.W, H: film.H }));
  await page.setViewportSize({ width: W, height: H });

  let times;
  if (arg === 'auto') {
    times = [];
    for (const s of scenes) {
      times.push(s.start + 0.05);                       // premier plan de la scène
      times.push(s.start + Math.min(0.8, s.dur * 0.5)); // transition passée
      times.push(s.start + s.dur * 0.6);                // plan établi
    }
    times.push(END - 0.05);
    times = [...new Set(times.map((t) => +t.toFixed(2)))].sort((a, b) => a - b);
  } else {
    times = arg.split(/[\s,]+/).map(Number);
  }

  fs.mkdirSync(path.join(dir, 'qa'), { recursive: true });
  for (const t of times) {
    await page.evaluate((x) => film.render(x), t);
    await page.screenshot({ path: path.join(dir, 'qa', `t${String(t).replace('.', '_')}.png`) });
    process.stdout.write(`\r✓ ${t}s / ${END.toFixed(1)}s`);
  }
  const filmErrors = JSON.parse(await page.evaluate(() => JSON.stringify((window.film && film.errors) || [])));
  for (const e of filmErrors) errors.push('film: ' + e);
  await browser.close();

  console.log(`\n${times.length} instants rendus → ${path.join(dir, 'qa')}${path.sep}*.png`);
  if (errors.length) {
    console.error('ERREURS :\n' + errors.map((e) => '  ' + e).join('\n'));
    process.exit(1);
  }
  console.log('Aucune erreur console.');
})();
