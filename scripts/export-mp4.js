/*
 * Export MP4 image par image — fallback Node + Playwright quand le browser harness
 * n'est pas disponible (primaire : scripts/export-cdp.js via le harness).
 * Prérequis : Node, `npm i playwright` (+ `npx playwright install chromium`), ffmpeg.
 * Le son est rendu hors ligne par le moteur (audio.js ≥ renderWav) puis muxé.
 *
 * Usage : node export-mp4.js [dossier=. ] [fps=30] [sortie=film.mp4]
 */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

(async () => {
  const dir = path.resolve(process.argv[2] || '.');
  const fps = +(process.argv[3] || 30), outFile = process.argv[4] || 'film.mp4';
  const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const wav = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pm-export-')), 'audio.wav');

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1920 } }); // fixé, redimensionné après lecture du film
  const entry = ['player.html', 'index.html'].find((f) => fs.existsSync(path.join(dir, f)));
  if (!entry) throw new Error('pas de player.html ni index.html dans ' + dir);
  await page.goto('file://' + path.join(dir, entry));
  await page.waitForSelector('body[data-ready="1"]');
  await page.addStyleTag({ content: '#viewport{bottom:0!important} #controls{display:none} #stage{transform:none!important}' });
  await page.setViewportSize({ width: W, height: H });
  const { END, W, H } = await page.evaluate(() => ({ END: film.END, W: film.W, H: film.H }));

  // 1. Vidéo, image par image
  const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(END * fps);
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => film.render(t), i / fps);
    ff.stdin.write(await page.screenshot({ type: 'png' }));
    if (i % fps === 0) process.stdout.write(`\r${(i / fps).toFixed(0)} / ${END.toFixed(0)} s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));

  // 2. Son : rendu hors ligne → WAV (pendant que la page est encore ouverte)
  const wav64 = await page.evaluate(async () => {
    if (!window.film || !film.audio || typeof film.audio.renderWav !== 'function') return null;
    return await film.audio.renderWav();
  });
  await browser.close();

  // 3. Mux (si le moteur du film expose le son)
  if (wav64) {
    fs.writeFileSync(wav, Buffer.from(wav64, 'base64'));
    const tmpOut = outFile + '.tmp.mp4';
    const mux = spawn(FFMPEG, ['-y', '-i', outFile, '-i', wav,
      '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', tmpOut], { stdio: 'inherit' });
    const code = await new Promise((r) => mux.on('close', r));
    if (code === 0) fs.renameSync(tmpOut, outFile);
    else console.error('mux échoué (code ' + code + ') — le fichier reste muet : ' + outFile);
  } else {
    console.log('film muet : pas de score.js, ou moteur sans renderWav');
  }
  console.log('\n→ ' + outFile);
})();
