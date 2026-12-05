/*
 * Frame-by-frame MP4 export — Node + Playwright fallback when no dedicated headless
 * browser is available (primary: scripts/export-cdp.js).
 * Requirements: Node, `npm i playwright` (+ `npx playwright install chromium`), ffmpeg.
 *
 * Usage: node export-mp4.js [dir=.] [fps=30] [output] [format=mp4]
 *   format: mp4 (with sound — audio.js ≥ renderWav) | gif (silent, 15 fps max)
 *           | alpha (MOV ProRes 4444 + alpha, silent, background removed — scenes
 *             must not paint a .ground)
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
  if (!['mp4', 'gif', 'alpha'].includes(format)) throw new Error('unknown format: ' + format);
  const outFile = path.resolve(process.argv[4] || ('film.' + (format === 'alpha' ? 'mov' : format)));
  const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
// Fail immediately, with the fix, when ffmpeg is missing
const probe = require('child_process').spawnSync(FFMPEG, ['-version'], { stdio: 'ignore' });
if (probe.error || probe.status !== 0)
  throw new Error("ffmpeg not found on PATH. Install: Windows `winget install Gyan.FFmpeg`, macOS `brew install ffmpeg`, Debian/Ubuntu `sudo apt install ffmpeg` — then rerun the export.");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-export-'));
  const vid = path.join(tmp, 'video.mp4');
  const wav = path.join(tmp, 'audio.wav');

  if (!fs.existsSync(path.join(dir, 'player.html'))) throw new Error('no player.html in ' + dir);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1920 } });
  await page.goto('file://' + path.join(dir, 'player.html'));
  await page.waitForSelector('body[data-ready="1"]');
  await page.addStyleTag({ content: '#viewport{bottom:0!important} #controls{display:none} #stage{transform:none!important}'
    + (format === 'alpha' ? ' html,body,#viewport,#stage,.ground{background:transparent!important}' : '') });
  const { END, W, H } = await page.evaluate(() => ({ END: film.END, W: film.W, H: film.H }));
  await page.setViewportSize({ width: W, height: H });

  // 1. Video, frame by frame → intermediate file
  const vcodec = format === 'alpha'
    ? ['-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le'] // alpha preserved (overlay)
    : ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18'];
  const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...vcodec, vid],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.max(1, Math.round(END * fps));
  // Same fast PNG path as export-cdp.js: Playwright's page.screenshot does not expose
  // optimizeForSpeed, so go through a raw CDP session (Chromium-only, which this is).
  const cdp = await page.context().newCDPSession(page);
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => film.render(t), i / fps);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, omitBackground: format === 'alpha' });
    ff.stdin.write(Buffer.from(shot.data, 'base64'));
    if (i % fps === 0) process.stdout.write(`\r${(i / fps).toFixed(0)} / ${END.toFixed(0)} s`);
  }
  ff.stdin.end();
  const vcode = await new Promise((r) => ff.on('close', r));
  if (vcode !== 0) throw new Error('video encoding failed (code ' + vcode + ')');

  // 2. Sound (mp4 only): offline render → WAV (while the page is open)
  const wav64 = format === 'mp4'
    ? await page.evaluate(async () => {
        if (!window.film || !film.audio || typeof film.audio.renderWav !== 'function') return null;
        return await film.audio.renderWav();
      })
    : null;
  await browser.close();
  if (wav64) fs.writeFileSync(wav, Buffer.from(wav64, 'base64'));

  // 3. Finalize according to the format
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
  if (code !== 0) throw new Error('finalization failed (code ' + code + ')');
  if (format === 'mp4' && !wav64) console.log('silent film: no score.js, or engine without renderWav');
  console.log('\n→ ' + outFile);
})();
