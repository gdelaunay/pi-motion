#!/usr/bin/env node
/*
 * QA d'un film via un Chrome headless dédié — zéro npm install, invisible.
 * Le navigateur de l'utilisateur n'est pas touché (profil vierge temporaire).
 *
 *   node scripts/qa-cdp.js <dossier> [instants] [--stats] [--jpg]
 *     instants = "auto" (défaut : début/plan établi/fin de chaque scène + dernier plan)
 *                ou une liste explicite : "0.5 3 7.2"
 *
 * Sortie : <dossier>/qa/*.png (ou .jpg) + film.errors + erreurs de console.
 * Exit code 1 si erreur. Les instants précédents sont purgés (qa/ repart à zéro).
 * --stats : en plus, stats texte par instant (luminance, couverture par couleur de
 *   la palette, détection de plan vide) — pour les modèles sans vision.
 * --jpg : JPEG (quality 85) au lieu de PNG — plus léger à lire en contexte.
 * Prérequis : Node ≥ 22 (WebSocket natif) + Chrome/Edge. ffmpeg non requis.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function main() {
  const stats = process.argv.includes('--stats');
  const jpg = process.argv.includes('--jpg');
  const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const dir = path.resolve(pos[0] || '.');
  const arg = pos[1] || 'auto';
  const entry = ['player.html', 'index.html'].find((f) => fs.existsSync(path.join(dir, f)));
  if (!entry) throw new Error('pas de player.html ni index.html dans ' + dir);
  const url = 'file:///' + path.join(dir, entry).replace(/\\/g, '/');

  // --- Chrome/Edge : premier binaire trouvé (idem export-cdp.js) ---
  function findBrowser() {
    const exe = [];
    if (process.platform === 'win32') {
      const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
      for (const r of roots) exe.push(path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'));
      for (const r of roots.slice(0, 2)) exe.push(path.join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    } else if (process.platform === 'darwin') {
      exe.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
               '/Applications/Chromium.app/Contents/MacOS/Chromium',
               '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
    } else {
      for (const b of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'])
        if (require('child_process').spawnSync('which', [b]).status === 0) return b;
      throw new Error('aucun Chrome/Chromium/Edge dans le PATH — installer Chrome puis relancer');
    }
    const hit = exe.find((p) => fs.existsSync(p));
    if (!hit) throw new Error('Chrome/Edge introuvable — installer Chrome puis relancer (chemins testés : ' + exe.join(' ; ') + ')');
    return hit;
  }

  // --- Instance headless vierge ---
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-qa-'));
  const chrome = spawn(findBrowser(), [
    '--headless=new',
    '--disable-gpu', // idem export : capture rapide en rendu logiciel
    '--remote-debugging-port=0',
    '--user-data-dir=' + userData, // profil vierge : JAMAIS celui de l'utilisateur
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
    'about:blank',
  ]);
  const port = await new Promise((ok, ko) => {
    let buf = '';
    const to = setTimeout(() => ko(new Error('Chrome headless ne démarre pas : ' + buf.slice(-300))), 20000);
    chrome.stderr.on('data', (d) => {
      const m = (buf += d).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { clearTimeout(to); ok(+m[1]); }
    });
    chrome.on('exit', (c) => { clearTimeout(to); ko(new Error('Chrome headless est mort au lancement (code ' + c + ') : ' + buf.slice(-300))); });
  });
  const target = await (await fetch('http://127.0.0.1:' + port + '/json/new', { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = () => ko(new Error('connexion WebSocket CDP impossible')); });
  let seq = 0; const pend = new Map();
  const consoleErrs = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.ko(new Error(m.error.message + ' — CDP ' + p.method)) : p.ok(m.result); return; }
    // Erreurs de console/exceptions de la page (ex. SyntaxError au chargement d'une scène,
    // invisible pour film.errors) — les interceptions du moteur sont filtrées plus bas.
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      consoleErrs.push(m.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '));
    if (m.method === 'Runtime.exceptionThrown')
      consoleErrs.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text);
  };
  const call = (method, params = {}) => new Promise((ok, ko) => { pend.set(++seq, { ok, ko, method }); ws.send(JSON.stringify({ id: seq, method, params })); });

  try {
    await call('Page.enable');
    await call('Runtime.enable'); // console + exceptions de la page
    await call('Page.navigate', { url });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 150; i++) {
      const r = await call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
      if (r.result.value === true) break;
      await sleep(100);
    }
    const chk = await call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
    if (chk.result.value !== true) throw new Error('le film ne s’initialise pas dans ' + dir + ' (' + entry + ') — ouvrir la page et lire sa console');

    // Plein écran sans contrôles, à la taille du film
    await call('Runtime.evaluate', { expression: `const st = document.createElement('style');
      st.textContent = '#viewport{bottom:0!important}#controls{display:none}#stage{transform:none!important}html,body{overflow:hidden}';
      document.head.append(st);` });
    const meta = await call('Runtime.evaluate', { expression: 'JSON.stringify({ END: film.END, W: film.W, H: film.H, scenes: film.scenes.map((s) => ({ id: s.id, start: s.start, dur: s.dur })) })', returnByValue: true });
    const { END, W, H, scenes } = JSON.parse(meta.result.value);
    await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

    let times;
    if (arg === 'auto') {
      times = [];
      for (const s of scenes) {
        times.push(s.start + 0.05);                       // premier plan (transition en cours)
        times.push(s.start + Math.min(0.8, s.dur * 0.5)); // transition passée
        times.push(s.start + s.dur * 0.6);                // plan établi
        times.push(s.start + s.dur - 0.05);              // fin de scène (chute, vidange)
      }
      times.push(END - 0.05);
      times = [...new Set(times.map((t) => +t.toFixed(2)))].sort((a, b) => a - b);
    } else {
      times = arg.split(/[\s,]+/).map(Number).filter((x) => !Number.isNaN(x));
    }
    if (!times.length) throw new Error('aucun instant à rendre');

    // Analyseur de pixels in-page : le PNG capturé revient en data: URL (aucun taint,
    // aucun flag) et les stats remontent en texte — utilisable sans vision.
    if (stats) {
      await call('Runtime.evaluate', { expression: `window.__pxStats = (b64) => new Promise((ok) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          const x = c.getContext('2d', { willReadFrequently: true });
          x.drawImage(img, 0, 0);
          const css = getComputedStyle(document.querySelector('#stage'));
          const conv = (v) => { if (!v) return null; x.fillStyle = v; const m = ('' + x.fillStyle).match(/^#(..)(..)(..)/); return m ? [17, 17, 17].map((_, i) => parseInt(m[i + 1], 16)) : null; };
          const pal = {};
          for (const k of ['ground', 'main', 'second', 'accent']) pal[k] = conv(css.getPropertyValue('--' + k).trim());
          const near = (p, col) => col && Math.abs(p[0] - col[0]) <= 48 && Math.abs(p[1] - col[1]) <= 48 && Math.abs(p[2] - col[2]) <= 48;
          const d = x.getImageData(0, 0, c.width, c.height).data;
          let n = 0, lum = 0, ax = 0, ay = 0, acc = 0;
          const cov = { ground: 0, main: 0, second: 0, accent: 0 };
          for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) {
            const i = (y * c.width + xx) * 4, p = [d[i], d[i + 1], d[i + 2]];
            n++;
            lum += 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
            for (const k of Object.keys(cov)) if (near(p, pal[k])) { cov[k]++; if (k === 'accent') { acc++; ax += xx; ay += y; } }
          }
          ok(JSON.stringify({
            lum: +(lum / n / 255).toFixed(3),
            ground: +(cov.ground / n * 100).toFixed(1),
            main: +(cov.main / n * 100).toFixed(1),
            second: +(cov.second / n * 100).toFixed(1),
            accent: +(cov.accent / n * 100).toFixed(1),
            accentAt: acc > 30 ? [+((ax / acc / c.width)).toFixed(2), +((ay / acc / c.height)).toFixed(2)] : null,
          }));
        };
        img.src = 'data:image/png;base64,' + b64;
      })` });
    }

    // Rendre chaque instant → PNG (les erreurs de render partent dans film.errors)
    fs.mkdirSync(path.join(dir, 'qa'), { recursive: true });
    const qadir = path.join(dir, 'qa');
    for (const f of fs.existsSync(qadir) ? fs.readdirSync(qadir) : []) // purge des passes précédentes
      if (/\.(png|jpg)$/.test(f)) fs.unlinkSync(path.join(qadir, f));
    const rows = [];
    const sceneAt = (t) => scenes.find((s) => t >= s.start && t < s.start + s.dur) || scenes[scenes.length - 1];
    for (let i = 0; i < times.length; i++) {
      const t = times[i];
      await call('Runtime.evaluate', { expression: 'film.render(' + t + ')' });
      const shot = await call('Page.captureScreenshot', jpg ? { format: 'jpeg', quality: 85 } : { format: 'png' });
      fs.writeFileSync(path.join(dir, 'qa', 't' + String(t).replace('.', '_') + (jpg ? '.jpg' : '.png')), Buffer.from(shot.data, 'base64'));
      if (stats) {
        const r = await call('Runtime.evaluate', { expression: 'window.__pxStats(\'' + shot.data + '\')', awaitPromise: true, returnByValue: true });
        const s = JSON.parse(r.result.value);
        const sc = sceneAt(t), frac = sc ? (t - sc.start) / sc.dur : 1;
        const dead = frac > 0.3 && s.ground > 99 && s.main + s.second + s.accent < 0.5; // fade-in légitime en début de scène
        rows.push(Object.assign({ t, scene: sc ? sc.id : '?', dead }, s));
      }
      process.stdout.write('\r✓ ' + (i + 1) + '/' + times.length);
    }

    // Verdict : film.errors (init + render, dédupliqué par le moteur)
    const errs = JSON.parse((await call('Runtime.evaluate', { expression: 'JSON.stringify(film.errors || [])', returnByValue: true })).result.value);
    await ws.close();
    console.log('\n' + times.length + ' instants → ' + path.join(dir, 'qa') + path.sep + '*' + (jpg ? '.jpg' : '.png') + ' (' + scenes.length + ' scènes, ' + END.toFixed(1) + ' s, ' + W + '×' + H + ')');
    const pageErrs = [...new Set(consoleErrs)].filter((e) => !/^(init|render) \S+ : /.test(e)); // déjà dans film.errors
    if (pageErrs.length) { console.error('CONSOLE :\n' + pageErrs.map((e) => '  ' + e).join('\n')); process.exitCode = 1; }
    if (stats) {
      console.log('STATS  t  scène  lum  fond%  main%  second%  accent%  accent@(x,y)');
      for (const r of rows)
        console.log('  ' + r.t.toFixed(2).padStart(6) + '  ' + r.scene.padEnd(12) + '  ' + r.lum.toFixed(2) + '  ' +
          String(r.ground).padStart(5) + '  ' + String(r.main).padStart(5) + '  ' + String(r.second).padStart(5) + '  ' +
          String(r.accent).padStart(5) + '  ' + (r.accentAt ? r.accentAt.join(',') : '—') + (r.dead ? '  ⚠ vide' : ''));
      const deads = rows.filter((r) => r.dead);
      if (deads.length) console.log('⚠ quasi vide à vérifier (fondus/plans épurés = légitimes) : ' + deads.map((r) => r.scene + '@' + r.t + 's').join(', '));
    }
    if (errs.length) {
      console.error('ERREURS :\n' + errs.map((e) => '  ' + e).join('\n'));
      process.exitCode = 1;
    } else {
      console.log('film.errors : aucune erreur.');
    }
  } finally {
    try { await ws.close(); } catch {}
    chrome.kill();
    await new Promise((r) => chrome.on('exit', r));
    fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
