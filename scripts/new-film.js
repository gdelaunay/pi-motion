/*
 * Scaffold d'un nouveau film : copie le kit (assets/kit) vers <dossier> et crée
 * une scène squelette par nom passé en argument.
 *
 * Usage :   node new-film.js <dossier> <scène1> [scène2 ...] [--format 16:9|9:16|1:1|4:5]
 * Exemple : node new-film.js ../mon-film intro features outro --format 9:16
 */
const fs = require('fs');
const path = require('path');

const KIT = path.join(__dirname, '..', 'assets', 'kit');
const FORMATS = {
  '16:9': [1920, 1080], // paysage (défaut)
  '9:16': [1080, 1920], // vertical (réseaux)
  '1:1': [1080, 1080],  // carré
  '4:5': [1080, 1350],  // portrait
};
let argv = process.argv.slice(2);
let fmt = '16:9';
const fi = argv.indexOf('--format');
if (fi !== -1) {
  fmt = argv[fi + 1];
  argv.splice(fi, 2);
}
const [dir, ...sceneIds] = argv;

if (!dir || !sceneIds.length || !FORMATS[fmt]) {
  console.error('Usage : node new-film.js <dossier> <scène1> [scène2 ...] [--format 16:9|9:16|1:1|4:5]');
  process.exit(1);
}

// 1. Le kit : noyau + lecteur + score minimal + fontes vendées
fs.mkdirSync(path.join(dir, 'scenes'), { recursive: true });
fs.mkdirSync(path.join(dir, 'fonts'), { recursive: true });
for (const f of fs.readdirSync(path.join(KIT, 'fonts')))
  fs.copyFileSync(path.join(KIT, 'fonts', f), path.join(dir, 'fonts', f));
for (const f of ['engine.js', 'audio.js', 'widgets.js', 'style.css', 'player.html', 'score.js'])
  fs.copyFileSync(path.join(KIT, f), path.join(dir, f));

// 2. player.html : une balise <script> par scène
let html = fs.readFileSync(path.join(KIT, 'player.html'), 'utf8');
html = html.replace('  <!--SCENES-->',
  sceneIds.map((id) => `  <script src="scenes/${id}.js"></script>`).join('\n'));
fs.writeFileSync(path.join(dir, 'player.html'), html);

// 3. film.js : le montage, une entrée par scène (durées par défaut : 5 s)
const scenes = sceneIds.map((id) => `    { id: '${id}', dur: 5 },`).join('\n');
const dim = fmt === '16:9' ? '' : `  width: ${FORMATS[fmt][0]}, height: ${FORMATS[fmt][1]}, // format ${fmt}
`;
const film = `/*
 * Le montage. Ordre des scènes, durée (secondes) et transition d'entrée.
 * Transitions : 'fade' | 'push' | 'wipe' | 'iris' (rien = coupe franche).
 * La musique se recale toute seule sur les débuts de scène (T.<scène> dans score.js).
 */
Film.start({
${dim}  transition: 0.6, // durée d'une transition, en secondes
  scenes: [
${scenes}
  ],
});
`;
fs.writeFileSync(path.join(dir, 'film.js'), film);

// 4. Une scène squelette par nom (id remplacée dans le template)
const tpl = fs.readFileSync(path.join(KIT, 'scenes', '_template.js'), 'utf8');
for (const id of sceneIds)
  fs.writeFileSync(path.join(dir, 'scenes', `${id}.js`),
    tpl.replace('nom-de-ma-scene', id));

console.log(`→ ${dir} — ${sceneIds.length} scène(s) : ${sceneIds.join(', ')}`);
console.log(`  Ouvre ${path.join(dir, 'player.html')} (double-clic, aucun serveur).`);
