/*
 * Finds a Chromium-based browser binary for the QA/export/peak scripts (CDP-capable).
 * Order: well-known install paths, then the Windows App Paths registry (catches
 * brave/vivaldi/opera/chromium and non-standard install locations), then PATH on Linux.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function findBrowser() {
  const exe = [];
  if (process.platform === 'win32') {
    const roots = [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean);
    for (const r of roots) exe.push(path.join(r, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    for (const r of roots) exe.push(path.join(r, 'imput', 'Helium', 'Application', 'chrome.exe'));
    for (const r of roots) exe.push(path.join(r, 'Chromium', 'Application', 'chrome.exe'));
    for (const r of roots) exe.push(path.join(r, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'));
    for (const r of roots.slice(0, 2)) exe.push(path.join(r, 'Microsoft', 'Edge', 'Application', 'msedge.exe'));
    // App Paths registry: any Chromium browser registered by its installer.
    const reg = (hive, name) => {
      const q = spawnSync('reg',
        ['query', hive + '\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\' + name, '/ve'], { encoding: 'utf8' });
      const m = q.status === 0 && q.stdout.match(/REG_SZ\s+(.+\.exe)/i);
      return m ? m[1].trim() : null;
    };
    for (const n of ['brave.exe', 'vivaldi.exe', 'opera.exe', 'chromium.exe', 'chrome.exe', 'msedge.exe'])
      for (const h of ['HKLM', 'HKCU']) { const p = reg(h, n); if (p && fs.existsSync(p)) exe.push(p); }
  } else if (process.platform === 'darwin') {
    const apps = ['Google Chrome', 'Chromium', 'Microsoft Edge', 'Brave Browser', 'Vivaldi', 'Opera', 'Helium'];
    const roots = ['/Applications', path.join(require('os').homedir(), 'Applications')];
    for (const app of apps)
      for (const r of roots)
        exe.push(path.join(r, app + '.app', 'Contents', 'MacOS', app === 'Helium' ? 'chrome' : app));
  } else {
    for (const b of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'brave-browser', 'brave', 'vivaldi', 'vivaldi-stable', 'opera', 'microsoft-edge'])
      if (spawnSync('which', [b]).status === 0) return b;
    throw new Error('no Chromium browser in PATH — install one and rerun');
  }
  const hit = exe.find((p) => fs.existsSync(p));
  if (!hit) throw new Error('no Chromium browser found — install one and rerun (tried: ' + exe.join(' ; ') + ' + App Paths registry)');
  return hit;
}

module.exports = { findBrowser };
