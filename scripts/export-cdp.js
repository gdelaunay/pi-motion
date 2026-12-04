/*
 * Export MP4 via le browser harness (CDP direct) — zéro npm install.
 * À lancer avec browser_run_script (pi), depuis le dossier du skill :
 *
 *   browser_run_script { path: "scripts/export-cdp.js",
 *                        params: { dir: "../mon-film", fps: 30, out: "film.mp4", format: "mp4" } }
 *   format : "mp4" (défaut, avec son) | "gif" (réseaux/mail, muet, 15 fps max)
 *            | "alpha" (MOV ProRes 4444 + alpha, pour poser en overlay — muet,
 *              fond retiré : les scènes ne posent pas de .ground)
 *
 * Prérequis : ffmpeg sur le PATH. Le film doit être autoportant (player.html + kit).
 * Le son : score.js rendu hors ligne par le moteur (audio.js ≥ renderWav) → mux.
 * La fenêtre Chrome passera devant pendant l'export (Chrome ne peint pas un onglet caché).
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const dir = path.resolve(params.dir || '.');
const fps = +(params.fps || 30);
const format = params.format || 'mp4';
if (!['mp4', 'gif', 'alpha'].includes(format)) throw new Error('format inconnu : ' + format + ' (mp4 | gif | alpha)');
const outFile = path.resolve(params.out || ('film.' + (format === 'alpha' ? 'mov' : format)));
const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
// Échouer tout de suite, avec la marche à suivre, si ffmpeg est absent
const probe = require('child_process').spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' });
if (probe.error || probe.status !== 0)
  throw new Error("ffmpeg introuvable sur le PATH. Installation : Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Debian/Ubuntu `sudo apt install ffmpeg` — puis relancer l'export.");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-export-'));
const vid = path.join(tmp, 'video.mp4');
const wav = path.join(tmp, 'audio.wav');
const CALL_OPTS = { timeoutMs: 15000 };

// Côté page : la partition rendue hors ligne par le moteur (audio.js ≥ renderWav)
const WAV_EXPR = `(async () => {
  if (!window.film || !film.audio || typeof film.audio.renderWav !== 'function') return null;
  return await film.audio.renderWav();
})()`;

// --- 0. Onglet dédié, fenêtre exacte 1920×1080, sans contrôles ---
const entry = ['player.html', 'index.html'].find((f) => fs.existsSync(path.join(dir, f)));
if (!entry) throw new Error('pas de player.html ni index.html dans ' + dir);
const url = 'file:///' + path.join(dir, entry).replace(/\\/g, '/');
await daemon.newTab(url);
await new Promise((r) => setTimeout(r, 300));
const cur = await daemon.current();
const s = daemon.session(cur.targetId);

await s.call('Page.bringToFront', {});
await s.call('Runtime.evaluate', { expression: `const st = document.createElement('style');
  st.textContent = '#viewport{bottom:0!important}#controls{display:none}#stage{transform:none!important}html,body{overflow:hidden}'
    + (format === 'alpha' ? 'html,body,#viewport,#stage,.ground{background:transparent!important}' : '');
  document.head.append(st);` });

// --- 1. Attendre le film ---
for (let i = 0; i < 150; i++) {
  const r = await s.call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
  if (r.data.result.value === true) break;
  await new Promise((r2) => setTimeout(r2, 100));
}
const chk = await s.call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
if (!chk.data.result.value) throw new Error('le film ne s’initialise pas dans ' + dir + ' (' + entry + ') — ouvrir la page et lire sa console');
const meta = await s.call('Runtime.evaluate', { expression: 'JSON.stringify({ END: film.END, W: film.W, H: film.H })', returnByValue: true });
const { END, W, H } = JSON.parse(meta.data.result.value);
await s.call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

// --- 2. Vidéo : film.render(t) image par image → ffmpeg ---
const vcodec = format === 'alpha'
  ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] // alpha préservée (overlay)
  : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18'];
const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...vcodec, vid],
  { stdio: ['pipe', 'inherit', 'inherit'] });
const frames = Math.max(1, Math.round(END * fps));
for (let i = 0; i < frames; i++) {
  if (signal.aborted) { ff.kill(); throw new Error('annulé'); }
  await s.call('Runtime.evaluate', { expression: 'film.render(' + (i / fps) + ')' });
  let shot = await s.call('Page.captureScreenshot', { format: 'png', omitBackground: format === 'alpha' }, CALL_OPTS);
  if (!shot.success) {
    // Chrome ne peint pas un onglet caché : remettre devant et retenter une fois
    await s.call('Page.bringToFront', {});
    shot = await s.call('Page.captureScreenshot', { format: 'png', omitBackground: format === 'alpha' }, CALL_OPTS);
    if (!shot.success) throw new Error('capture impossible (image ' + i + ') : ' + shot.error.message);
  }
  ff.stdin.write(Buffer.from(shot.data.data, 'base64'));
  if (i % 15 === 0) onUpdate({ content: [{ type: 'text', text: `image ${i}/${frames} (${((i / frames) * 100).toFixed(0)} %)` }] });
}
ff.stdin.end();
const vcode = await new Promise((r) => ff.on('close', r));
if (vcode !== 0) throw new Error('encodage vidéo échoué (code ' + vcode + ')');

// --- 3. GIF : conversion palette depuis la vidéo intermédiaire (muet par nature) ---
if (format === 'gif') {
  await daemon.closeTab(cur.targetId);
  const g = spawn(FFMPEG, ['-y', '-i', vid,
    '-vf', 'fps=' + Math.min(fps, 15) + ',split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse', outFile], { stdio: 'inherit' });
  const gcode = await new Promise((r) => g.on('close', r));
  if (gcode !== 0) throw new Error('conversion GIF échouée (code ' + gcode + ')');
  return { content: [{ type: 'text', text: `→ ${outFile} — ${END.toFixed(1)} s à ${Math.min(fps, 15)} fps (GIF) — ${(fs.statSync(outFile).size / 1e6).toFixed(1)} Mo` }] };
}

// --- 4. Son (mp4 seulement) : rendu hors ligne → WAV ---
let hasAudio = false;
if (format === 'mp4') {
  const w = await s.call('Runtime.evaluate', { expression: WAV_EXPR, awaitPromise: true, returnByValue: true }, { timeoutMs: 120000 });
  if (w.success && w.data.result.value) {
    fs.writeFileSync(wav, Buffer.from(w.data.result.value, 'base64'));
    hasAudio = true;
  }
}

// --- 5. Mux ---
const mux = spawn(FFMPEG, hasAudio
  ? ['-y', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', outFile]
  : ['-y', '-i', vid, '-c:v', 'copy', outFile], { stdio: 'inherit' });
const code = await new Promise((r) => mux.on('close', r));
await daemon.closeTab(cur.targetId);
if (code !== 0) throw new Error('ffmpeg mux a échoué (code ' + code + ')');
const note = hasAudio ? ', avec le son' : format === 'alpha' ? ', overlay alpha (muet par design)' : ', muet (pas de score ou moteur sans render)';
return { content: [{ type: 'text', text: `→ ${outFile} — ${END.toFixed(1)} s à ${fps} fps${note} — ${(fs.statSync(outFile).size / 1e6).toFixed(1)} Mo` }] };
