#!/usr/bin/env node
/*
 * Mesure le niveau audio d'un film : rend la partition hors ligne (renderWav,
 * synthé identique au player) et sort pic + RMS + le gain S.master à appliquer
 * pour viser un pic ≈ 0,7 (voir references/techniques.md, « Niveau audio »).
 *
 *   node scripts/peak.js <dossier>
 *
 * Exit code 1 si le film n'a pas de musique (score.js absent/muet).
 * Prérequis : Node ≥ 22 (WebSocket natif) + Chrome/Edge.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function main() {
  const dir = path.resolve(process.argv[2] || '.');
  const entry = ['player.html', 'index.html'].find((f) => fs.existsSync(path.join(dir, f)));
  if (!entry) throw new Error('pas de player.html ni index.html dans ' + dir);
  const url = 'file:///' + path.join(dir, entry).replace(/\\/g, '/');

  // --- Chrome/Edge : premier binaire trouvé (idem qa-cdp.js) ---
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

  // --- Instance headless vierge (idem qa-cdp.js) ---
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-peak-'));
  const chrome = spawn(findBrowser(), [
    '--headless=new', '--disable-gpu', '--remote-debugging-port=0',
    '--user-data-dir=' + userData, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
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

    // Rendu hors ligne de la partition entière + mesure pic/RMS, dans la page.
    const r = await call('Runtime.evaluate', {
      awaitPromise: true, returnByValue: true,
      expression: `(async () => {
        if (!film.audio) return 'no-audio';
        const buf = await film.audio.render(); // AudioBuffer brut (OfflineAudioContext)
        let peak = 0, sum = 0, n = 0;
        for (let c = 0; c < buf.numberOfChannels; c++) {
          const d = buf.getChannelData(c);
          for (let i = 0; i < d.length; i += 4) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; n++; }
        }
        return JSON.stringify({ peak, rms: Math.sqrt(sum / n), dur: buf.duration });
      })()`,
    });
    if (r.result.value === 'no-audio') {
      console.log('aucune musique (pas de score.js exploitable) — rien à mesurer.');
      process.exitCode = 1;
    } else {
      const { peak, rms, dur } = JSON.parse(r.result.value);
      console.log('partition : ' + dur.toFixed(1) + ' s — pic ' + peak.toFixed(4) + ' · rms ' + rms.toFixed(4));
      if (peak > 0) {
        const gain = 20 * Math.log10(0.7 / peak);
        console.log((peak > 0.7 ? 'trop fort' : peak < 0.35 ? 'faible (vérifier les vel/master avant de compenser en dB)' : 'dans la cible') +
          ' → S.master({ gain: ' + (gain >= 0 ? '+' : '') + gain.toFixed(1) + ' }) vise un pic ≈ 0,7');
      }
    }
    await ws.close();
  } finally {
    try { await ws.close(); } catch {}
    chrome.kill();
    await new Promise((r) => chrome.on('exit', r));
    fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
