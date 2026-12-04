#!/usr/bin/env node
/*
 * Video export (mp4 / gif / alpha) through a DEDICATED headless Chrome — zero npm install.
 * The instance has a throwaway blank profile: the user's Chrome is never touched,
 * nothing comes to the foreground, and the instance is killed + wiped at the end.
 *
 *   node scripts/export-cdp.js <dir> [fps=30] [output] [format=mp4]
 *   format: "mp4" (default, with sound) | "gif" (social/mail, silent, 15 fps max)
 *         | "alpha" (MOV ProRes 4444 + alpha, to lay over other footage — silent,
 *           background removed: scenes must not paint a .ground)
 *
 * Requirements: Node ≥ 22 (native WebSocket), Chrome or Edge, ffmpeg on PATH.
 * The film must be self-contained (player.html + kit). Sound: score.js rendered offline
 * by the engine (audio.js ≥ renderWav) → ffmpeg mux.
 */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function main() {
const dir = path.resolve(process.argv[2] || '.');
const fps = +(process.argv[3] || 30);
const format = process.argv[5] || 'mp4';
if (!['mp4', 'gif', 'alpha'].includes(format)) throw new Error('unknown format: ' + format + ' (mp4 | gif | alpha)');
const outFile = path.resolve(process.argv[4] || ('film.' + (format === 'alpha' ? 'mov' : format)));
const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
// Fail immediately, with the fix, when ffmpeg is missing
const probe = spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' });
if (probe.error || probe.status !== 0)
  throw new Error("ffmpeg not found on PATH. Install: Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Debian/Ubuntu `sudo apt install ffmpeg` — then rerun the export.");

if (!fs.existsSync(path.join(dir, 'player.html'))) throw new Error('no player.html in ' + dir);
const url = 'file:///' + path.join(dir, 'player.html').replace(/\\/g, '/');

// --- Chrome/Edge: first binary found ---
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
      if (spawnSync('which', [b]).status === 0) return b;
    throw new Error('no Chrome/Chromium/Edge in PATH — install Chrome and rerun');
  }
  const hit = exe.find((p) => fs.existsSync(p));
  if (!hit) throw new Error('Chrome/Edge not found — install Chrome and rerun (paths tried: ' + exe.join(' ; ') + ')');
  return hit;
}

// --- Blank headless instance, random port, kept away from the user profile ---
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-chrome-'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-export-'));
const vid = path.join(tmp, 'video.mp4');
const wav = path.join(tmp, 'audio.wav');
const chrome = spawn(findBrowser(), [
  '--headless=new',
  '--disable-gpu', // PNG capture ~15× faster: the GPU readback is the real bottleneck
  '--remote-debugging-port=0', // port chosen by Chrome, read from stderr
  '--user-data-dir=' + userData, // blank profile: NEVER the user's
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  'about:blank',
]);

// --- CDP entry point: wait for the "DevTools listening on ws://…" line ---
const port = await new Promise((ok, ko) => {
  let buf = '';
  const to = setTimeout(() => ko(new Error('headless Chrome does not start: ' + buf.slice(-300))), 20000);
  chrome.stderr.on('data', (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
    if (m) { clearTimeout(to); ok(+m[1]); }
  });
  chrome.on('exit', (c) => { clearTimeout(to); ko(new Error('headless Chrome died on launch (code ' + c + '): ' + buf.slice(-300))); });
});

// --- Tab on the film, then a CDP client on its WebSocket ---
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

  // Full frame without controls, transparent background for alpha
  await call('Runtime.evaluate', { expression: `const st = document.createElement('style');
    st.textContent = '#viewport{bottom:0!important}#controls{display:none}#stage{transform:none!important}html,body{overflow:hidden}'
      + (${JSON.stringify(format)} === 'alpha' ? 'html,body,#viewport,#stage,.ground{background:transparent!important}' : '');
    document.head.append(st);` });
  for (let i = 0; i < 150; i++) {
    const r = await call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
    if (r.result.value === true) break;
    await sleep(100);
  }
  const chk = await call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
  if (chk.result.value !== true) throw new Error('the film does not initialize in ' + dir + ' — open the page and read its console');
  const meta = await call('Runtime.evaluate', { expression: 'JSON.stringify({ END: film.END, W: film.W, H: film.H })', returnByValue: true });
  const { END, W, H } = JSON.parse(meta.result.value);
  await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

  // --- Video: film.render(t) frame by frame → ffmpeg ---
  const vcodec = format === 'alpha'
    ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] // alpha preserved (overlay)
    : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18'];
  const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...vcodec, vid],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.max(1, Math.round(END * fps));
  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    await call('Runtime.evaluate', { expression: 'film.render(' + (i / fps) + ')' });
    // optimizeForSpeed: same pixels, faster libpng compression — 2.5-3x on 1080p
    // (the encode is the whole cost: the render itself is ~2 ms/frame).
    const shot = await call('Page.captureScreenshot', { format: 'png', omitBackground: format === 'alpha', optimizeForSpeed: true });
    const buf = Buffer.from(shot.data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); // 1080p PNGs: let ffmpeg breathe
    if (i % 15 === 0) process.stdout.write(`\rcapture ${i + 1}/${frames} (${(((Date.now() - t0) / 1000) / Math.max(1, i)).toFixed(1)} s/frame)`);
  }
  ff.stdin.end();
  const vcode = await new Promise((r) => ff.on('close', r));
  if (vcode !== 0) throw new Error('video encoding failed (code ' + vcode + ')');
  const captureS = ((Date.now() - t0) / 1000).toFixed(0);

  // --- Sound (mp4 only): score rendered offline → WAV, while the page is alive ---
  let hasAudio = false;
  if (format === 'mp4') {
    const w = await call('Runtime.evaluate', { expression: `(async () => {
      if (!window.film || !film.audio || typeof film.audio.renderWav !== 'function') return null;
      return await film.audio.renderWav();
    })()`, awaitPromise: true, returnByValue: true });
    if (w.result.value) { fs.writeFileSync(wav, Buffer.from(w.result.value, 'base64')); hasAudio = true; }
  }
  await ws.close();

  // --- GIF: palette from the intermediate video (silent by nature) ---
  if (format === 'gif') {
    const g = spawn(FFMPEG, ['-y', '-i', vid,
      '-vf', 'fps=' + Math.min(fps, 15) + ',split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse', outFile], { stdio: 'inherit' });
    const gcode = await new Promise((r) => g.on('close', r));
    if (gcode !== 0) throw new Error('GIF conversion failed (code ' + gcode + ')');
  } else {
    const mux = spawn(FFMPEG, hasAudio
      ? ['-y', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', outFile]
      : ['-y', '-i', vid, '-c:v', 'copy', outFile], { stdio: 'inherit' });
    const code = await new Promise((r) => mux.on('close', r));
    if (code !== 0) throw new Error('ffmpeg mux failed (code ' + code + ')');
  }

  const note = format === 'gif' ? ' — silent GIF at ' + Math.min(fps, 15) + ' fps'
    : hasAudio ? ' — with sound' : format === 'alpha' ? ' — alpha overlay (silent by design)' : ' — silent (no score, or engine without render)';
  console.log('\n→ ' + outFile + ' — ' + END.toFixed(1) + ' s at ' + fps + ' fps' + note
    + ' — ' + (fs.statSync(outFile).size / 1e6).toFixed(1) + ' MB'
    + ' — capture ' + captureS + ' s (' + frames + ' frames)');
} finally {
  try { await ws.close(); } catch {}
  chrome.kill();
  await new Promise((r) => chrome.on('exit', r));
  // Chrome may hold the profile for a fraction of a second after exiting: retry
  fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
}
main().catch((e) => { console.error(e.message); process.exit(1); });
