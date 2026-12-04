#!/usr/bin/env node
/*
 * QA d'un film via un Chrome headless dédié — zéro npm install, invisible.
 * Le navigateur de l'utilisateur n'est pas touché (profil vierge temporaire).
 *
 *   node scripts/qa-cdp.js <dossier> [instants]
 *     instants = "auto" (défaut : début/plan établi/fin de chaque scène + dernier plan)
 *                ou une liste explicite : "0.5 3 7.2"
 *
 * Sortie : <dossier>/qa/*.png + film.errors. Exit code 1 si erreur.
 * Prérequis : Node ≥ 22 (WebSocket natif) + Chrome/Edge. ffmpeg non requis.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function main() {
  const dir = path.resolve(process.argv[2] || '.');
  const arg = process.argv[3] || 'auto';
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
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.ko(new Error(m.error.message + ' — CDP ' + p.method)) : p.ok(m.result); }
  };
  const call = (method, params = {}) => new Promise((ok, ko) => { pend.set(++seq, { ok, ko, method }); ws.send(JSON.stringify({ id: seq, method, params })); });

  try {
    await call('Page.enable');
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
      }
      times.push(END - 0.05);
      times = [...new Set(times.map((t) => +t.toFixed(2)))].sort((a, b) => a - b);
    } else {
      times = arg.split(/[\s,]+/).map(Number).filter((x) => !Number.isNaN(x));
    }
    if (!times.length) throw new Error('aucun instant à rendre');

    // Rendre chaque instant → PNG (les erreurs de render partent dans film.errors)
    fs.mkdirSync(path.join(dir, 'qa'), { recursive: true });
    for (let i = 0; i < times.length; i++) {
      const t = times[i];
      await call('Runtime.evaluate', { expression: 'film.render(' + t + ')' });
      const shot = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(dir, 'qa', 't' + String(t).replace('.', '_') + '.png'), Buffer.from(shot.data, 'base64'));
      process.stdout.write('\r✓ ' + (i + 1) + '/' + times.length);
    }

    // Verdict : film.errors (init + render, dédupliqué par le moteur)
    const errs = JSON.parse((await call('Runtime.evaluate', { expression: 'JSON.stringify(film.errors || [])', returnByValue: true })).result.value);
    await ws.close();
    console.log('\n' + times.length + ' instants → ' + path.join(dir, 'qa') + path.sep + '*.png (' + scenes.length + ' scènes, ' + END.toFixed(1) + ' s, ' + W + '×' + H + ')');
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
