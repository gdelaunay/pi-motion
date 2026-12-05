/*
 * Scaffolds a new film: copies the kit (assets/kit) into <dir> and creates one
 * scene skeleton per name passed as an argument.
 *
 * Usage:   node new-film.js <dir> <scene1> [scene2 ...] [--format 16:9|9:16|1:1|4:5] [--dark]
 * Example: node new-film.js ../my-film intro features outro --format 9:16
 *
 * --dark adjusts the derived shades in style.css for a dark --ground (default is light).
 */
const fs = require('fs');
const path = require('path');

const KIT = path.join(__dirname, '..', 'assets', 'kit');
const FORMATS = {
  '16:9': [1920, 1080], // landscape (default)
  '9:16': [1080, 1920], // vertical (social)
  '1:1': [1080, 1080],  // square
  '4:5': [1080, 1350],  // portrait
};
let argv = process.argv.slice(2);
let fmt = '16:9';
const fi = argv.indexOf('--format');
if (fi !== -1) {
  fmt = argv[fi + 1];
  argv.splice(fi, 2);
}
const dark = argv.includes('--dark');
if (dark) argv.splice(argv.indexOf('--dark'), 1);
const [dir, ...sceneIds] = argv;

if (!dir || !sceneIds.length || !FORMATS[fmt]) {
  console.error('Usage: node new-film.js <dir> <scene1> [scene2 ...] [--format 16:9|9:16|1:1|4:5] [--dark]');
  process.exit(1);
}

// 1. The kit: core + player + minimal score + vendored fonts
fs.mkdirSync(path.join(dir, 'scenes'), { recursive: true });
fs.mkdirSync(path.join(dir, 'fonts'), { recursive: true });
for (const f of fs.readdirSync(path.join(KIT, 'fonts')))
  fs.copyFileSync(path.join(KIT, 'fonts', f), path.join(dir, 'fonts', f));
for (const f of ['engine.js', 'audio.js', 'widgets.js', 'style.css', 'player.html', 'score.js'])
  fs.copyFileSync(path.join(KIT, f), path.join(dir, f));

// --dark: the derived shades assume a light --ground by default; retarget the two
// that break on a dark one (--paper mixed toward white, --ink2 toward the ground).
if (dark) {
  const cssPath = path.join(dir, 'style.css');
  const css = fs.readFileSync(cssPath, 'utf8')
    .replace('  --paper: color-mix(in srgb, var(--ground) 60%, white);',
             '  --paper: color-mix(in srgb, var(--ground) 84%, white); /* dark film: slightly lighter than the ground */')
    .replace('  --ink2:  color-mix(in srgb, var(--second) 62%, var(--ground));',
             '  --ink2:  color-mix(in srgb, var(--second) 62%, white); /* dark film: mixed toward white, not the dark ground */');
  if (!css.includes('dark film:')) throw new Error('--dark: style.css no longer matches — update the replacements in new-film.js');
  fs.writeFileSync(cssPath, css);
}

// 2. player.html: one <script> tag per scene
let html = fs.readFileSync(path.join(KIT, 'player.html'), 'utf8');
html = html.replace('  <!--SCENES-->',
  sceneIds.map((id) => `  <script src="scenes/${id}.js"></script>`).join('\n'));
fs.writeFileSync(path.join(dir, 'player.html'), html);

// 3. film.js: the montage, one entry per scene (default durations: 5 s)
const scenes = sceneIds.map((id) => `    { id: '${id}', dur: 5 },`).join('\n');
const dim = fmt === '16:9' ? '' : `  width: ${FORMATS[fmt][0]}, height: ${FORMATS[fmt][1]}, // ${fmt} ratio
`;
const film = `/*
 * The montage. Scene order, duration (seconds) and entry transition.
 * Transitions: 'fade' | 'push' | 'wipe' | 'iris' (nothing = hard cut).
 * The music re-syncs itself on scene starts (T.<scene> in score.js).
 */
Film.start({
${dim}  transition: 0.6, // duration of a transition, in seconds
  scenes: [
${scenes}
  ],
});
`;
fs.writeFileSync(path.join(dir, 'film.js'), film);

// 4. One scene skeleton per name (id replaced in the template)
const tpl = fs.readFileSync(path.join(KIT, 'scenes', '_template.js'), 'utf8');
for (const id of sceneIds)
  fs.writeFileSync(path.join(dir, 'scenes', `${id}.js`),
    tpl.replace('my-scene-name', id));

console.log(`→ ${dir} — ${sceneIds.length} scene(s): ${sceneIds.join(', ')}` + (dark ? ' — dark theme (style.css shades adjusted)' : ''));
console.log(`  Open ${path.join(dir, 'player.html')} (double-click, no server).`);
