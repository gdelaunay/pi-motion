#!/usr/bin/env node
/*
 * Measures a film's audio level: renders the score offline (renderWav, same synth as the
 * player) and prints peak + RMS + the absolute S.master({ gain }) to apply for a peak ≈ 0.7.
 * The measured peak already includes the master gain currently set in the score, so the printed
 * gain is absolute (replaces the current one), not a delta — see references/techniques.md, "Audio level").
 *
 *   node scripts/peak.js <dir>
 *
 * Exit code 1 when the film has no music (score.js missing/silent).
 * Requirements: Node ≥ 22 (native WebSocket) + Chrome/Edge.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function main() {
  const dir = path.resolve(process.argv[2] || '.');
  if (!fs.existsSync(path.join(dir, 'player.html'))) throw new Error('no player.html in ' + dir);
  const url = 'file:///' + path.join(dir, 'player.html').replace(/\\/g, '/');

  // --- Chrome/Edge: first binary found (same as qa-cdp.js) ---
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
      throw new Error('no Chrome/Chromium/Edge in PATH — install Chrome and rerun');
    }
    const hit = exe.find((p) => fs.existsSync(p));
    if (!hit) throw new Error('Chrome/Edge not found — install Chrome and rerun (paths tried: ' + exe.join(' ; ') + ')');
    return hit;
  }

  // --- Blank headless instance (same as qa-cdp.js) ---
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-peak-'));
  const chrome = spawn(findBrowser(), [
    '--headless=new', '--disable-gpu', '--remote-debugging-port=0',
    '--user-data-dir=' + userData, '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
    'about:blank',
  ]);
  const port = await new Promise((ok, ko) => {
    let buf = '';
    const to = setTimeout(() => ko(new Error('headless Chrome does not start: ' + buf.slice(-300))), 20000);
    chrome.stderr.on('data', (d) => {
      const m = (buf += d).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
      if (m) { clearTimeout(to); ok(+m[1]); }
    });
    chrome.on('exit', (c) => { clearTimeout(to); ko(new Error('headless Chrome died on launch (code ' + c + '): ' + buf.slice(-300))); });
  });
  const target = await (await fetch('http://127.0.0.1:' + port + '/json/new', { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = () => ko(new Error('cannot connect to the CDP WebSocket')); });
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

    // Offline render of the whole score + peak/RMS measurement, inside the page.
    const r = await call('Runtime.evaluate', {
      awaitPromise: true, returnByValue: true,
      expression: `(async () => {
        if (!film.audio) return 'no-audio';
        const masterDb = typeof film.audio._masterDb === 'function' ? (film.audio._masterDb() ?? 0) : null;
        const buf = await film.audio.render(); // raw AudioBuffer (OfflineAudioContext)
        let peak = 0, sum = 0, n = 0;
        for (let c = 0; c < buf.numberOfChannels; c++) {
          const d = buf.getChannelData(c);
          for (let i = 0; i < d.length; i += 4) { const a = Math.abs(d[i]); if (a > peak) peak = a; sum += d[i] * d[i]; n++; }
        }
        return JSON.stringify({ peak, rms: Math.sqrt(sum / n), dur: buf.duration, masterDb });
      })()`,
    });
    if (r.result.value === 'no-audio') {
      console.log('no music (no usable score.js) — nothing to measure.');
      process.exitCode = 1;
    } else {
      const { peak, rms, dur, masterDb } = JSON.parse(r.result.value);
      console.log('score: ' + dur.toFixed(1) + ' s — peak ' + peak.toFixed(4) + ' · rms ' + rms.toFixed(4) +
        (masterDb == null ? '' : ' · current master gain: ' + masterDb.toFixed(1) + ' dB'));
      if (peak > 0) {
        const delta = 20 * Math.log10(0.7 / peak); // correction relative to the current master gain
        if (Math.abs(delta) < 0.3) { console.log('on target (peak ≈ 0.7) — nothing to change'); return; }
        const label = peak > 0.7 ? 'too loud' : peak < 0.35 ? 'low (check vel before compensating in dB)' : 'slightly off';
        if (masterDb == null) {
          console.log(label + ' → add ' + (delta >= 0 ? '+' : '') + delta.toFixed(1) + ' dB to the current master gain (do NOT replace it)');
        } else {
          const abs = masterDb + delta;
          console.log(label + ' → set S.master({ gain: ' + (abs >= 0 ? '+' : '') + abs.toFixed(1) + ' }) — absolute value, replaces the current gain');
        }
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
