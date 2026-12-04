/*
 * Export MP4 image par image — fallback Node + Playwright quand le browser harness
 * n'est pas disponible (primaire : scripts/export-cdp.js via le harness).
 * Prérequis : Node, `npm i playwright` (+ `npx playwright install chromium`), ffmpeg.
 *
 * Usage : node export-mp4.js [dossier=. ] [fps=30] [sortie] [format=mp4]
 *   format : mp4 (avec son — audio.js ≥ renderWav) | gif (muet, 15 fps max)
 *            | alpha (MOV ProRes 4444 + alpha, muet, fond retiré — les scènes
 *              ne posent pas de .ground)
 */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

(async () => {
  const dir = path.resolve(process.argv[2] || '.');
  const fps = +(process.argv[3] || 30);
  const format = process.argv[5] || 'mp4';
  if (!['mp4', 'gif', 'alpha'].includes(format)) throw new Error('format inconnu : ' + format);
  const outFile = path.resolve(process.argv[4] || ('film.' + (format === 'alpha' ? 'mov' : format)));
  const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
// Échouer tout de suite, avec la marche à suivre, si ffmpeg est absent
const probe = require('child_process').spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' });
if (probe.error || probe.status !== 0)
  throw new Error("ffmpeg introuvable sur le PATH. Installation : Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Debian/Ubuntu `sudo apt install ffmpeg` — puis relancer l'export.");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-export-'));
  const vid = path.join(tmp, 'video.mp4');
  const wav = path.join(tmp, 'audio.wav');

  const entry = ['player.html', 'index.html'].find((f) => fs.existsSync(path.join(dir, f)));
  if (!entry) throw new Error('pas de player.html ni index.html dans ' + dir);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1920 } });
  await page.goto('file://' + path.join(dir, entry));
  await page.waitForSelector('body[data-ready="1"]');
  await page.addStyleTag({ content: '#viewport{bottom:0!important} #controls{display:none} #stage{transform:none!important}'
    + (format === 'alpha' ? ' html,body,#viewport,#stage,.ground{background:transparent!important}' : '') });
  const { END, W, H } = await page.evaluate(() => ({ END: film.END, W: film.W, H: film.H }));
  await page.setViewportSize({ width: W, height: H });

  // 1. Vidéo, image par image → fichier intermédiaire
  const vcodec = format === 'alpha'
    ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] // alpha préservée (overlay)
    : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18'];
  const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...vcodec, vid],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.max(1, Math.round(END * fps));
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => film.render(t), i / fps);
    ff.stdin.write(await page.screenshot({ type: 'png', omitBackground: format === 'alpha' }));
    if (i % fps === 0) process.stdout.write(`\r${(i / fps).toFixed(0)} / ${END.toFixed(0)} s`);
  }
  ff.stdin.end();
  const vcode = await new Promise((r) => ff.on('close', r));
  if (vcode !== 0) throw new Error('encodage vidéo échoué (code ' + vcode + ')');

  // 2. Son (mp4 seulement) : rendu hors ligne → WAV (pendant que la page est ouverte)
  const wav64 = format === 'mp4'
    ? await page.evaluate(async () => {
        if (!window.film || !film.audio || typeof film.audio.renderWav !== 'function') return null;
        return await film.audio.renderWav();
      })
    : null;
  await browser.close();
  if (wav64) fs.writeFileSync(wav, Buffer.from(wav64, 'base64'));

  // 3. Finalisation selon le format
  let args;
  if (format === 'gif') {
    args = ['-y', '-i', vid, '-vf', 'fps=' + Math.min(fps, 15) + ',split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse', outFile];
  } else if (wav64) {
    args = ['-y', '-i', vid, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', outFile];
  } else {
    args = ['-y', '-i', vid, '-c:v', 'copy', outFile];
  }
  const mux = spawn(FFMPEG, args, { stdio: 'inherit' });
  const code = await new Promise((r) => mux.on('close', r));
  if (code !== 0) throw new Error('finalisation échouée (code ' + code + ')');
  if (format === 'mp4' && !wav64) console.log('film muet : pas de score.js, ou moteur sans renderWav');
  console.log('\n→ ' + outFile);
})();
