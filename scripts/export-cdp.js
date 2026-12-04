#!/usr/bin/env node
/*
 * Export vidéo (mp4 / gif / alpha) via un Chrome headless DÉDIÉ — zéro npm install.
 * L'instance a un profil vierge temporaire : le Chrome de l'utilisateur n'est pas
 * touché, rien ne passe au premier plan, et l'instance est tuée + effacée à la fin.
 *
 *   node scripts/export-cdp.js <dossier> [fps=30] [sortie] [format=mp4]
 *   format : "mp4" (défaut, avec son) | "gif" (réseaux/mail, muet, 15 fps max)
 *          | "alpha" (MOV ProRes 4444 + alpha, pour poser en overlay — muet,
 *            fond retiré : les scènes ne posent pas de .ground)
 *
 * Prérequis : Node ≥ 22 (WebSocket natif), Chrome ou Edge, ffmpeg sur le PATH.
 * Le film doit être autoportant (player.html + kit). Le son : score.js rendu hors
 * ligne par le moteur (audio.js ≥ renderWav) → mux ffmpeg.
 */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function main() {
const dir = path.resolve(process.argv[2] || '.');
const fps = +(process.argv[3] || 30);
const format = process.argv[5] || 'mp4';
if (!['mp4', 'gif', 'alpha'].includes(format)) throw new Error('format inconnu : ' + format + ' (mp4 | gif | alpha)');
const outFile = path.resolve(process.argv[4] || ('film.' + (format === 'alpha' ? 'mov' : format)));
const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
// Échouer tout de suite, avec la marche à suivre, si ffmpeg est absent
const probe = spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' });
if (probe.error || probe.status !== 0)
  throw new Error("ffmpeg introuvable sur le PATH. Installation : Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Debian/Ubuntu `sudo apt install ffmpeg` — puis relancer l'export.");

const entry = ['player.html', 'index.html'].find((f) => fs.existsSync(path.join(dir, f)));
if (!entry) throw new Error('pas de player.html ni index.html dans ' + dir);
const url = 'file:///' + path.join(dir, entry).replace(/\\/g, '/');

// --- Chrome/Edge : premier binaire trouvé ---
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
    throw new Error('aucun Chrome/Chromium/Edge dans le PATH — installer Chrome puis relancer');
  }
  const hit = exe.find((p) => fs.existsSync(p));
  if (!hit) throw new Error('Chrome/Edge introuvable — installer Chrome puis relancer (chemins testés : ' + exe.join(' ; ') + ')');
  return hit;
}

// --- Instance headless vierge, port aléatoire, protégée du profil utilisateur ---
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-chrome-'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-export-'));
const vid = path.join(tmp, 'video.mp4');
const wav = path.join(tmp, 'audio.wav');
const chrome = spawn(findBrowser(), [
  '--headless=new',
  '--disable-gpu', // capture PNG ~15× plus rapide : le readback GPU est le vrai bottleneck
  '--remote-debugging-port=0', // port choisi par Chrome, lu sur stderr
  '--user-data-dir=' + userData, // profil vierge : JAMAIS celui de l'utilisateur
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  'about:blank',
]);

// --- Point d'entrée CDP : attendre la ligne "DevTools listening on ws://…" ---
const port = await new Promise((ok, ko) => {
  let buf = '';
  const to = setTimeout(() => ko(new Error('Chrome headless ne démarre pas : ' + buf.slice(-300))), 20000);
  chrome.stderr.on('data', (d) => {
    buf += d;
    const m = buf.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);
    if (m) { clearTimeout(to); ok(+m[1]); }
  });
  chrome.on('exit', (c) => { clearTimeout(to); ko(new Error('Chrome headless est mort au lancement (code ' + c + ') : ' + buf.slice(-300))); });
});

// --- Onglet sur le film, puis client CDP sur son WebSocket ---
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

  // Plein écran sans contrôles, fond transparent pour l'alpha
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
  if (chk.result.value !== true) throw new Error('le film ne s’initialise pas dans ' + dir + ' (' + entry + ') — ouvrir la page et lire sa console');
  const meta = await call('Runtime.evaluate', { expression: 'JSON.stringify({ END: film.END, W: film.W, H: film.H })', returnByValue: true });
  const { END, W, H } = JSON.parse(meta.result.value);
  await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

  // --- Vidéo : film.render(t) image par image → ffmpeg ---
  const vcodec = format === 'alpha'
    ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] // alpha préservée (overlay)
    : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18'];
  const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...vcodec, vid],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.max(1, Math.round(END * fps));
  const t0 = Date.now();
  for (let i = 0; i < frames; i++) {
    await call('Runtime.evaluate', { expression: 'film.render(' + (i / fps) + ')' });
    const shot = await call('Page.captureScreenshot', { format: 'png', omitBackground: format === 'alpha' });
    const buf = Buffer.from(shot.data, 'base64');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r)); // PNG 1080p : laisser respirer ffmpeg
    if (i % 15 === 0) process.stdout.write(`\rcapture ${i + 1}/${frames} (${(((Date.now() - t0) / 1000) / Math.max(1, i)).toFixed(1)} s/image)`);
  }
  ff.stdin.end();
  const vcode = await new Promise((r) => ff.on('close', r));
  if (vcode !== 0) throw new Error('encodage vidéo échoué (code ' + vcode + ')');
  const captureS = ((Date.now() - t0) / 1000).toFixed(0);

  // --- Son (mp4 seulement) : partition rendue hors ligne → WAV, pendant que la page vit ---
  let hasAudio = false;
  if (format === 'mp4') {
    const w = await call('Runtime.evaluate', { expression: `(async () => {
      if (!window.film || !film.audio || typeof film.audio.renderWav !== 'function') return null;
      return await film.audio.renderWav();
    })()`, awaitPromise: true, returnByValue: true });
    if (w.result.value) { fs.writeFileSync(wav, Buffer.from(w.result.value, 'base64')); hasAudio = true; }
  }
  await ws.close();

  // --- GIF : palette depuis la vidéo intermédiaire (muet par nature) ---
  if (format === 'gif') {
    const g = spawn(FFMPEG, ['-y', '-i', vid,
      '-vf', 'fps=' + Math.min(fps, 15) + ',split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse', outFile], { stdio: 'inherit' });
    const gcode = await new Promise((r) => g.on('close', r));
    if (gcode !== 0) throw new Error('conversion GIF échouée (code ' + gcode + ')');
  } else {
    const mux = spawn(FFMPEG, hasAudio
      ? ['-y', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', outFile]
      : ['-y', '-i', vid, '-c:v', 'copy', outFile], { stdio: 'inherit' });
    const code = await new Promise((r) => mux.on('close', r));
    if (code !== 0) throw new Error('ffmpeg mux a échoué (code ' + code + ')');
  }

  const note = format === 'gif' ? ' — GIF muet à ' + Math.min(fps, 15) + ' fps'
    : hasAudio ? ' — avec le son' : format === 'alpha' ? ' — overlay alpha (muet par design)' : ' — muet (pas de score ou moteur sans render)';
  console.log('\n→ ' + outFile + ' — ' + END.toFixed(1) + ' s à ' + fps + ' fps' + note
    + ' — ' + (fs.statSync(outFile).size / 1e6).toFixed(1) + ' Mo'
    + ' — capture ' + captureS + ' s (' + frames + ' images)');
} finally {
  try { await ws.close(); } catch {}
  chrome.kill();
  await new Promise((r) => chrome.on('exit', r));
  // Chrome peut garder le profil une fraction de seconde après son exit : réessayer
  fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
}
main().catch((e) => { console.error(e.message); process.exit(1); });
