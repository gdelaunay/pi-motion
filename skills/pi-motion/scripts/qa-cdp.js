#!/usr/bin/env node
/*
 * QA for a film through a dedicated headless Chrome — zero npm install, invisible.
 * The user's browser is never touched (throwaway blank profile).
 *
 *   node scripts/qa-cdp.js <dir> [instants] [--stats] [--jpg]
 *     instants = "auto" (default: start / established shot / end of each scene + last frame)
 *                or an explicit list: "0.5 3 7.2"
 *
 * Output: <dir>/qa/*.png (or .jpg) + film.errors + console errors.
 * Exit code 1 on error. Previous instants are purged (qa/ starts from scratch).
 * --stats: additionally, text stats per instant (luminance, content % — pixels differing
 *   from ground in luminance, coverage per palette color, near-uniform frame notice)
 *   — for models without vision.
 * --jpg: JPEG (quality 85) instead of PNG — lighter to read in context.
 * Requirements: Node ≥ 22 (native WebSocket) + Chrome/Edge. ffmpeg not required.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

async function main() {
  const stats = process.argv.includes('--stats');
  const jpg = process.argv.includes('--jpg');
  const pos = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const dir = path.resolve(pos[0] || '.');
  const arg = pos[1] || 'auto';
  if (!fs.existsSync(path.join(dir, 'player.html'))) throw new Error('no player.html in ' + dir);
  const url = 'file:///' + path.join(dir, 'player.html').replace(/\\/g, '/');

  // --- Chrome/Edge: first binary found (same as export-cdp.js) ---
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

  // --- Blank headless instance ---
  // First sweep leftovers from previous runs (a failed rmSync leaves a dir behind) — 1 h of age so a concurrent run is never touched.
  let tmp;
  try { tmp = fs.readdirSync(os.tmpdir()); } catch {}
  for (const d of (tmp || []).filter((n) => /^pm-qa-/.test(n))) {
    try {
      const p = path.join(os.tmpdir(), d);
      if (Date.now() - fs.statSync(p).mtimeMs > 3600e3) fs.rmSync(p, { recursive: true, force: true });
    } catch {} // gone or raced between readdir and stat: nothing to do
  }
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-qa-'));
  const chrome = spawn(findBrowser(), [
    '--headless=new',
    '--disable-gpu', // same as export: fast capture through software rendering
    '--remote-debugging-port=0',
    '--user-data-dir=' + userData, // blank profile: NEVER the user's
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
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
  const consoleErrs = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.ko(new Error(m.error.message + ' — CDP ' + p.method)) : p.ok(m.result); return; }
    // Page console errors/exceptions (e.g. a SyntaxError while loading a scene, invisible
    // to film.errors) — engine interceptions are filtered out below.
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error')
      consoleErrs.push(m.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '));
    if (m.method === 'Runtime.exceptionThrown')
      consoleErrs.push((m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description) || m.params.exceptionDetails.text);
  };
  const call = (method, params = {}) => new Promise((ok, ko) => { pend.set(++seq, { ok, ko, method }); ws.send(JSON.stringify({ id: seq, method, params })); });

  try {
    await call('Page.enable');
    await call('Runtime.enable'); // page console + exceptions
    await call('Page.navigate', { url });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 150; i++) {
      const r = await call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
      if (r.result.value === true) break;
      await sleep(100);
    }
    const chk = await call('Runtime.evaluate', { expression: 'document.body.dataset.ready === "1"', returnByValue: true });
    if (chk.result.value !== true) throw new Error('the film does not initialize in ' + dir + ' — open the page and read its console');

    // Full frame without controls, at the film size
    await call('Runtime.evaluate', { expression: `const st = document.createElement('style');
      st.textContent = '#viewport{bottom:0!important}#controls{display:none}#stage{transform:none!important}html,body{overflow:hidden}';
      document.head.append(st);` });
    const meta = await call('Runtime.evaluate', { expression: 'JSON.stringify({ END: film.END, W: film.W, H: film.H, scenes: film.scenes.map((s) => ({ id: s.id, start: s.start, dur: s.dur })) })', returnByValue: true });
    const { END, W, H, scenes } = JSON.parse(meta.result.value);
    await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });

    let times;
    if (arg === 'auto') {
      times = [];
      for (const s of scenes) {
        times.push(s.start + 0.05);                       // first frame (transition running)
        times.push(s.start + Math.min(0.8, s.dur * 0.5)); // transition over
        times.push(s.start + s.dur * 0.6);                // established shot
        times.push(s.start + s.dur - 0.05);              // end of scene (fall-out, drain)
      }
      times.push(END - 0.05);
      times = [...new Set(times.map((t) => +t.toFixed(2)))].sort((a, b) => a - b);
    } else {
      times = arg.split(/[\s,]+/).map(Number).filter((x) => !Number.isNaN(x));
    }
    if (!times.length) throw new Error('no instant to render');

    // In-page pixel analyzer: the captured PNG comes back as a data: URL (no taint,
    // no flag) and the stats travel back as text — usable without vision.
    if (stats) {
      await call('Runtime.evaluate', { expression: `window.__pxStats = (b64) => new Promise((ok) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = img.width; c.height = img.height;
          const x = c.getContext('2d', { willReadFrequently: true });
          x.drawImage(img, 0, 0);
          const css = getComputedStyle(document.querySelector('#stage'));
          const conv = (v) => { if (!v) return null; x.fillStyle = v; const m = ('' + x.fillStyle).match(/^#(..)(..)(..)/); return m ? [17, 17, 17].map((_, i) => parseInt(m[i + 1], 16)) : null; };
          const pal = {};
          for (const k of ['ground', 'main', 'second', 'accent']) pal[k] = conv(css.getPropertyValue('--' + k).trim());
          const near = (p, col) => col && Math.abs(p[0] - col[0]) <= 48 && Math.abs(p[1] - col[1]) <= 48 && Math.abs(p[2] - col[2]) <= 48;
          const gl = pal.ground ? 0.2126 * pal.ground[0] + 0.7152 * pal.ground[1] + 0.0722 * pal.ground[2] : null; // ground luminance — content is judged by Δlum, robust for dark monochrome palettes
          const d = x.getImageData(0, 0, c.width, c.height).data;
          let n = 0, lum = 0, ax = 0, ay = 0, acc = 0, cont = 0;
          const cov = { ground: 0, main: 0, second: 0, accent: 0 };
          for (let y = 0; y < c.height; y += 2) for (let xx = 0; xx < c.width; xx += 2) {
            const i = (y * c.width + xx) * 4, p = [d[i], d[i + 1], d[i + 2]];
            n++;
            const pl = 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2];
            lum += pl;
            if (gl !== null && Math.abs(pl - gl) > 16) cont++; // pixels that differ from ground in luminance
            for (const k of Object.keys(cov)) if (near(p, pal[k])) { cov[k]++; if (k === 'accent') { acc++; ax += xx; ay += y; } }
          }
          ok(JSON.stringify({
            lum: +(lum / n / 255).toFixed(3),
            cont: +(cont / n * 100).toFixed(2),
            ground: +(cov.ground / n * 100).toFixed(1),
            main: +(cov.main / n * 100).toFixed(1),
            second: +(cov.second / n * 100).toFixed(1),
            accent: +(cov.accent / n * 100).toFixed(1),
            accentAt: acc > 30 ? [+((ax / acc / c.width)).toFixed(2), +((ay / acc / c.height)).toFixed(2)] : null,
          }));
        };
        img.src = 'data:image/png;base64,' + b64;
      })` });
    }

    // Render each instant → PNG (render errors land in film.errors)
    fs.mkdirSync(path.join(dir, 'qa'), { recursive: true });
    const qadir = path.join(dir, 'qa');
    for (const f of fs.existsSync(qadir) ? fs.readdirSync(qadir) : []) // purge previous passes
      if (/\.(png|jpg)$/.test(f)) fs.unlinkSync(path.join(qadir, f));
    const rows = [];
    const sceneAt = (t) => scenes.find((s) => t >= s.start && t < s.start + s.dur) || scenes[scenes.length - 1];
    for (let i = 0; i < times.length; i++) {
      const t = times[i];
      await call('Runtime.evaluate', { expression: 'film.render(' + t + ')' });
      const shot = await call('Page.captureScreenshot', jpg ? { format: 'jpeg', quality: 85 } : { format: 'png' });
      fs.writeFileSync(path.join(dir, 'qa', 't' + String(t).replace('.', '_') + (jpg ? '.jpg' : '.png')), Buffer.from(shot.data, 'base64'));
      if (stats) {
        const r = await call('Runtime.evaluate', { expression: 'window.__pxStats(\'' + shot.data + '\')', awaitPromise: true, returnByValue: true });
        const s = JSON.parse(r.result.value);
        const sc = sceneAt(t), frac = sc ? (t - sc.start) / sc.dur : 1;
        const dead = frac > 0.3 && s.cont < 0.5; // a fade-in at scene start is legitimate; Δlum vs ground is robust for dark films
        rows.push(Object.assign({ t, scene: sc ? sc.id : '?', dead }, s));
      }
      process.stdout.write('\r✓ ' + (i + 1) + '/' + times.length);
    }

    // Verdict: film.errors (init + render, deduplicated by the engine)
    const errs = JSON.parse((await call('Runtime.evaluate', { expression: 'JSON.stringify(film.errors || [])', returnByValue: true })).result.value);
    await ws.close();
    console.log('\n' + times.length + ' instants → ' + path.join(dir, 'qa') + path.sep + '*' + (jpg ? '.jpg' : '.png') + ' (' + scenes.length + ' scenes, ' + END.toFixed(1) + ' s, ' + W + '×' + H + ')');
    const pageErrs = [...new Set(consoleErrs)].filter((e) => !/^(init|render) \S+ : /.test(e)); // already in film.errors
    if (pageErrs.length) { console.error('CONSOLE:\n' + pageErrs.map((e) => '  ' + e).join('\n')); process.exitCode = 1; }
    if (stats) {
      console.log('STATS  t  scene  lum  cont%  ground%  main%  second%  accent%  accent@(x,y)');
      for (const r of rows)
        console.log('  ' + r.t.toFixed(2).padStart(6) + '  ' + r.scene.padEnd(12) + '  ' + r.lum.toFixed(2) + '  ' +
          String(r.cont).padStart(5) + '  ' + String(r.ground).padStart(5) + '  ' + String(r.main).padStart(5) + '  ' + String(r.second).padStart(5) + '  ' +
          String(r.accent).padStart(5) + '  ' + (r.accentAt ? r.accentAt.join(',') : '—') + (r.dead ? '  ~ uniforme' : ''));
      const deads = rows.filter((r) => r.dead);
      if (deads.length) console.log('info: frames quasi uniformes (souvent voulues — films abstraits, respirations) : ' + deads.map((r) => r.scene + '@' + r.t + 's').join(', '));
    }
    if (errs.length) {
      console.error('ERRORS:\n' + errs.map((e) => '  ' + e).join('\n'));
      process.exitCode = 1;
    } else {
      console.log('film.errors: no errors.');
    }
  } finally {
    try { await ws.close(); } catch {}
    chrome.kill();
    await new Promise((r) => chrome.on('exit', r));
    // Windows often hasn't released the profile files yet when Chrome exits — best effort, silent.
    try { fs.rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
