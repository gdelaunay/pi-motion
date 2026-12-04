/*
 * Export MP4 via le browser harness (CDP direct) — zéro npm install.
 * À lancer avec browser_run_script (pi), depuis le dossier du skill :
 *
 *   browser_run_script { path: "scripts/export-cdp.js",
 *                        params: { dir: "../mon-film", fps: 30, out: "film.mp4" } }
 *
 * Prérequis : ffmpeg sur le PATH. Le film doit être autoportant (player.html + kit).
 * Le son : score.js rendu via OfflineAudioContext (audio.js ≥ render) → WAV → mux.
 * La fenêtre Chrome passera devant pendant l'export (Chrome ne peint pas un onglet caché).
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const dir = path.resolve(params.dir || '.');
const fps = +(params.fps || 30);
const outFile = path.resolve(params.out || 'film.mp4');
const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-export-'));
const vid = path.join(tmp, 'video.mp4');
const wav = path.join(tmp, 'audio.wav');
const CALL_OPTS = { timeoutMs: 15000 };

// Côté page : partition rendue hors ligne → WAV (PCM 16 bits) en base64
const WAV_EXPR = `(async () => {
  if (!window.film || !film.audio || typeof film.audio.render !== 'function') return null;
  const b = await film.audio.render();
  const nCh = b.numberOfChannels, len = b.length, bytes = 44 + len * nCh * 2;
  const v = new DataView(new ArrayBuffer(bytes));
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); v.setUint32(4, bytes - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nCh, true);
  v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * nCh * 2, true);
  v.setUint16(32, nCh * 2, true); v.setUint16(34, 16, true); str(36, 'data');
  v.setUint32(40, len * nCh * 2, true);
  const chs = []; for (let c = 0; c < nCh; c++) chs.push(b.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) for (let c = 0; c < nCh; c++) {
    const s = Math.max(-1, Math.min(1, chs[c][i]));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
  }
  const u8 = new Uint8Array(v.buffer); let bin = '';
  for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(bin);
})()`;

// --- 0. Onglet dédié, fenêtre exacte 1920×1080, sans contrôles ---
const url = 'file:///' + path.join(dir, 'player.html').replace(/\\/g, '/');
await daemon.newTab(url);
await new Promise((r) => setTimeout(r, 300));
const cur = await daemon.current();
const s = daemon.session(cur.targetId);

await s.call('Page.bringToFront', {});
await s.call('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await s.call('Runtime.evaluate', { expression: `const st = document.createElement('style');
  st.textContent = '#viewport{bottom:0!important}#controls{display:none}#stage{transform:none!important}html,body{overflow:hidden}';
  document.head.append(st);` });

// --- 1. Attendre le film ---
for (let i = 0; i < 150; i++) {
  const r = await s.call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
  if (r.data.result.value === true) break;
  await new Promise((r2) => setTimeout(r2, 100));
}
const meta = await s.call('Runtime.evaluate', { expression: 'JSON.stringify({ END: film.END, n: film.scenes.length })', returnByValue: true });
const { END } = JSON.parse(meta.data.result.value);

// --- 2. Vidéo : film.render(t) image par image → ffmpeg ---
const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', vid],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const frames = Math.max(1, Math.round(END * fps));
for (let i = 0; i < frames; i++) {
  if (signal.aborted) { ff.kill(); throw new Error('annulé'); }
  await s.call('Runtime.evaluate', { expression: 'film.render(' + (i / fps) + ')' });
  let shot = await s.call('Page.captureScreenshot', { format: 'png' }, CALL_OPTS);
  if (!shot.success) {
    // Chrome ne peint pas un onglet caché : remettre devant et retenter une fois
    await s.call('Page.bringToFront', {});
    shot = await s.call('Page.captureScreenshot', { format: 'png' }, CALL_OPTS);
    if (!shot.success) throw new Error('capture impossible (image ' + i + ') : ' + shot.error.message);
  }
  ff.stdin.write(Buffer.from(shot.data.data, 'base64'));
  if (i % 15 === 0) onUpdate({ content: [{ type: 'text', text: `image ${i}/${frames} (${((i / frames) * 100).toFixed(0)} %)` }] });
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));

// --- 3. Son : rendu hors ligne → WAV ---
let hasAudio = false;
const w = await s.call('Runtime.evaluate', { expression: WAV_EXPR, awaitPromise: true, returnByValue: true }, { timeoutMs: 120000 });
if (w.success && w.data.result.value) {
  fs.writeFileSync(wav, Buffer.from(w.data.result.value, 'base64'));
  hasAudio = true;
}

// --- 4. Mux ---
const mux = spawn(FFMPEG, hasAudio
  ? ['-y', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', outFile]
  : ['-y', '-i', vid, '-c:v', 'copy', outFile], { stdio: 'inherit' });
const code = await new Promise((r) => mux.on('close', r));
await daemon.closeTab(cur.targetId);
if (code !== 0) throw new Error('ffmpeg mux a échoué (code ' + code + ')');
return { content: [{ type: 'text', text: `→ ${outFile} — ${END.toFixed(1)} s à ${fps} fps${hasAudio ? ', avec le son' : ', muet (pas de score ou moteur sans render)'} — ${(fs.statSync(outFile).size / 1e6).toFixed(1)} Mo` }] };
