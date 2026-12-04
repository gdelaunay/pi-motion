# pi-motion

Mini-framework d'animation motion-design en HTML/CSS/JS **pur** — zéro dépendance, zéro build.
Système de scènes déclaratif à la Motion/Remotion : chaque image est une fonction pure du temps.

## Principe

Chaque scène expose `render(t)` : elle calcule toute son image à partir du temps `t` (secondes depuis son début).
**Aucune transition CSS, aucun timer.** On peut donc sauter à n'importe quel instant, revenir en arrière,
rendre image par image pour exporter en vidéo — et l'image est toujours identique.

## Démarrer

1. Copier ce dossier (c'est un projet complet qui fonctionne tel quel).
2. Ouvrir `player.html` (double-clic, aucun serveur) : espace = lecture/pause, la barre permet de naviguer, 🔊 active le son.
3. Remplacer les scènes d'exemple par les tiennes (voir « Écrire une scène »).

Console : `film.render(12.5)` affiche l'instant 12,5 s ; `film.play()` / `film.pause()` ; `film.END` ; `film.scenes`.

## Structure

| Fichier | Rôle |
|---|---|
| `engine.js` | **Noyau** — horloge, scènes, transitions, utilitaires. Ne pas toucher. |
| `audio.js` | **Noyau** — synthétiseur Web Audio (8 instruments, batterie, bruitages). Ne pas toucher. |
| `widgets.js` | Fenêtres, entrées « glisse et se pose », dérive du fond. |
| `style.css` | Thème : la palette se réduit à 4 variables en haut de `#stage`. |
| `player.html` | Coquille du lecteur + chargement des scripts (déclare tes scènes ici). |
| `film.js` | Le montage : ordre, durées, transitions. C'est ici qu'on retime le film. |
| `scenes/*.js` | Une scène par fichier. `_template.js` est le squelette à copier. |
| `examples/demo/` | La démo originale complète (6 scènes) — copie autonome, ouvre `examples/demo/index.html`. |
| `references/` | Doc interne : capacités de Claude Motion, état du projet (`PROJECT.md` à la racine). |
| `score.js` | La musique (optionnel — sans lui, le film est muet). |
| `export-mp4.js` | Export vidéo image par image. |

## Écrire une scène

Copier `scenes/_template.js` en `scenes/<nom>.js`, l'ajouter dans `player.html`
(`<script src="scenes/<nom>.js"></script>`), puis dans `film.js` :

```js
scenes: [
  { id: '<nom>', dur: 5, enter: 'push' }, // enter : 'fade' | 'push' | 'wipe' | 'iris' | coupe franche
],
```

Contrat :

- `init(kit)` — construit le DOM **une seule fois** (`kit.stage` = le calque de la scène). Mémorise les éléments avec `Object.assign(this, {...})`.
- `render(t)` — appelé à chaque image ; recalcule tout depuis `t` seul. Interdit : timers, transitions CSS, état qui s'accumule entre images.

### API du kit (dans les scènes : `const { seg, eo, ... } = kit;`)

| Fonction | Rôle |
|---|---|
| `seg(t, a, b)` | 0 → 1 entre les instants a et b (c'est la base de tout) |
| `lerp(a, b, p)` | interpolation linéaire |
| `eo` / `ei` / `eio` / `eob(x, s)` | courbes d'easing : décélère / accélère / symétrique / dépasse puis revient |
| `rng(seed)` | aléatoire **déterministe** : même graine → mêmes valeurs à chaque image |
| `h(html)` / `esc(s)` | crée un élément depuis du HTML / échappe du texte |
| `typist(texte, t0, cps)` | effet de frappe → `.count(t)` = nb de caractères visibles, `.end` = fin de frappe |
| `count(el, t, t0, t1, {from})` | anime un nombre écrit dans le HTML (« +12 480 », « 72 % ») jusqu'à sa valeur finale |
| `TextFx.fadeFromRight(el, t, t0, {stagger, dur, dx})` | les mots arrivent un par un depuis la droite |
| `W.win(cls, titre, x, y, w, h, body)` | une fenêtre d'outil (barre à 3 points + contenu) |
| `W.enter(el, t, t0, dy)` | entrée « glisse et se pose » avec léger dépassement |
| `W.drift(el, t)` | lente dérive de la grille de fond (rien n'est jamais figé) |

Constantes : `kit.W = 1920`, `kit.H = 1080`. Scène courante : `kit.stage`, `kit.dur`, `kit.start`.

### Palette

4 variables en haut de `#stage` dans `style.css` (`--ground`, `--main`, `--second`, `--accent`)
recolorent tout le film ; les teintes dérivées (`--paper`, `--rule`, `--soft`, `--ink2`, `--term`) suivent.
Polices : changer `--sans`, `--display`, `--mono`.

## Musique et bruitages

`score.js` décrit la musique comme une liste d'événements sur la même ligne de temps que l'image.
`T.<scène>` = instant de début de la scène (la musique se recale toute seule si tu changes une durée), `T.END` = fin.

```js
kit.score((S, T) => {
  S.tempo(120);                                  // BPM (option { t0 } : décale la grille)
  S.program('lead', 'keys', { pan: 0.2 });       // instrument : pad, bass, marimba, ep, vibes, glock, pluck, keys
  S.note('lead', 'C4', { beat: 0, beats: 2 });   // sur la grille de tempo…
  S.note('lead', 'C4', { t: 3.5, dur: 0.4 });    // …ou à un instant exact
  S.chord('pad', ['C3','G3','E4'], { beat: 0, beats: 4 });
  S.run('lead', ['C4','E4','G4'], { t: 2, step: 0.1 });           // arpège rapide
  S.pattern('mallet', 'x.x.X.xx', { from: 8, pitch: ['D5','A4'] });// motif rythmique ('x', 'X' accentué, 'o' doux, '.' silence)
  S.drums({ kick: 'x...x...', hat: '.x.x.x.x' }, { from: 12 });   // kick, snare, clap, hat, openhat, shaker, crash
  S.fx('pop', T.hello + 1.4, { vel: 50 });       // bruitage : tick, click, pop, ding, chime, sparkle, thud, boing, whoosh, revswell
  S.ticks([1.0, 1.2, 1.5], { vel: 22 });        // rafale de ticks (frappe clavier)
  S.master({ gain: -6, fadeOut: 1.5 });          // volume général + fondu final
});
```

`vel` = vélocité 0–127. Tout est synthétisé dans le navigateur, aucun fichier audio.

## Export vidéo

```
npm i playwright && npx playwright install chromium   ( + ffmpeg installé)
node export-mp4.js 30 film.mp4
```

Rend le film image par image via `film.render(t)` — sans le son (à muxer soi-même si besoin).

## Règles d'or

1. **Tout part de `t`** : si un état dépend d'autre chose que de `t`, le seek et l'export casseront.
2. L'aléatoire passe toujours par `rng(seed)`, jamais `Math.random()` directement dans `render`.
3. Les durées vivent dans `film.js`, la musique se recale seule — retimer ne casse rien.
