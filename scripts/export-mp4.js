/*
 * Export MP4 image par image (sans le son).
 * Prérequis : Node, `npm i playwright` (+ `npx playwright install chromium`), ffmpeg.
 * Usage : node export-mp4.js [dossier=. ] [fps=30] [sortie=film.mp4]
 */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

(async () => {
  const dir = path.resolve(process.argv[2] || '.');
  const fps = +(process.argv[3] || 30), outFile = process.argv[4] || 'film.mp4';
  const FFMPEG = process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1136 } });
  await page.goto('file://' + path.join(dir, 'player.html'));
  await page.waitForSelector('body[data-ready="1"]');
  await page.addStyleTag({ content: '#viewport{bottom:0!important} #controls{display:none} #stage{transform:none!important}' });
  await page.setViewportSize({ width: 1920, height: 1080 });
  const END = await page.evaluate(() => film.END);

  const ff = spawn(FFMPEG, ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', outFile], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(END * fps);
  for (let i = 0; i < frames; i++) {
    await page.evaluate((t) => film.render(t), i / fps);
    ff.stdin.write(await page.screenshot({ type: 'png' }));
    if (i % fps === 0) process.stdout.write(`\r${(i / fps).toFixed(0)} / ${END.toFixed(0)} s`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await browser.close();
  console.log('\n→ ' + outFile);
})();
