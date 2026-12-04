# API — écrire un film pi-motion

Doc complète du kit. Le squelette de scène : `assets/kit/scenes/_template.js`.
Référentiel visuel : `examples/demo/` (6 scènes, tout ce que le moteur sait faire).

## Principe

Chaque scène expose `render(t)` : elle calcule **toute** son image à partir du temps `t`
(secondes depuis son début). Aucune transition CSS, aucun timer. On peut donc sauter à
n'importe quel instant, revenir en arrière, rendre image par image pour exporter en vidéo —
et l'image est toujours identique.

## Dossier d'un film (autoportant — double-clic sur `player.html`, aucun serveur)

| Fichier | Rôle |
|---|---|
| `engine.js`, `audio.js` | **Noyau** — horloge, scènes, transitions, synthé. Ne pas toucher. |
| `widgets.js` | Fenêtres, entrées « glisse et se pose », dérive du fond. |
| `style.css` | Thème : la palette se réduit à 4 variables en haut de `#stage`. |
| `player.html` | Lecteur + chargement des scripts (une ligne par scène). |
| `film.js` | Le montage : ordre, durées, transitions. C'est ici qu'on retime le film. |
| `scenes/*.js` | Une scène par fichier. |
| `score.js` | La musique (optionnel — sans lui, le film est muet). |

Console du lecteur : `film.render(12.5)` affiche l'instant 12,5 s ; `film.play()` / `film.pause()` ;
`film.END` ; `film.scenes` (avec `.start` et `.dur` de chaque scène).

## Écrire une scène

Contrat :

- `init(kit)` — construit le DOM **une seule fois** (`kit.stage` = le calque de la scène).
  Mémorise les éléments avec `Object.assign(this, {...})`.
- `render(t)` — appelé à chaque image ; recalcule tout depuis `t` seul.
  Interdit : timers, transitions CSS, état qui s'accumule entre images.

### API du kit (dans les scènes : `const { seg, eo, ... } = kit;`)

| Fonction | Rôle |
|---|---|
| `seg(t, a, b)` | 0 → 1 entre les instants a et b (c'est la base de tout) |
| `lerp(a, b, p)` | interpolation linéaire |
| `eo` / `ei` / `eio` / `eob(x, s)` | courbes d'easing : décélère / accélère / symétrique / dépasse puis revient |
| `rng(seed)` | aléatoire **déterministe** : même graine → mêmes valeurs à chaque image |
| `h(html)` / `esc(s)` | crée un élément depuis du HTML (plusieurs racines = enveloppées automatiquement) / échappe du texte |
| `typist(texte, t0, cps)` | effet de frappe → `.count(t)` = nb de caractères visibles, `.end` = fin de frappe |
| `count(el, t, t0, t1, {from})` | anime un nombre écrit dans le HTML (« +12 480 », « 72 % ») jusqu'à sa valeur finale |
| `TextFx.fadeFromRight(el, t, t0, {stagger, dur, dx})` | les mots arrivent un par un depuis la droite |
| `ui.win(cls, titre, x, y, w, h, body)` | une fenêtre d'outil (barre à 3 points + contenu) |
| `ui.enter(el, t, t0, dy)` | entrée « glisse et se pose » avec léger dépassement |
| `ui.drift(el, t)` | lente dérive de la grille de fond (rien n'est jamais figé) |

Constantes : `kit.W` et `kit.H` = canvas du film (défaut 1920×1080, suit `width`/`height` de film.js). Scène courante : `kit.stage`, `kit.dur`, `kit.start`.

## Palette

4 variables en haut de `#stage` dans `style.css` (`--ground`, `--main`, `--second`, `--accent`)
recolorent tout le film ; les teintes dérivées (`--paper`, `--rule`, `--soft`, `--ink2`, `--term`) suivent.
Polices : changer `--sans`, `--display`, `--mono`.

## Montage (film.js)

```js
Film.start({
  width: 1080, height: 1920, // optionnel — canvas du film (défaut 1920×1080)
  transition: 0.6, // durée d'une transition, en secondes
  scenes: [
    { id: '<nom>', dur: 5, enter: 'push' }, // enter : 'fade' | 'push' | 'wipe' | 'iris' | coupe franche
  ],
});
```

Formats prêts au scaffold : `new-film.js … --format 16:9` (défaut), `9:16`, `1:1`, `4:5`.
Un film = un ratio : un film vertical se scénarise verticalement dès le storyboard, il ne se « convertit » pas. Les scripts d'export/QA lisent la taille sur `film.W` / `film.H`.

## Musique et bruitages (score.js)

La musique est une liste d'événements sur la même ligne de temps que l'image.
`T.<scène>` = instant de début de la scène (se recale seul si tu changes une durée), `T.END` = fin.

```js
kit.score((S, T) => {
  S.tempo(120);                                  // BPM (option { t0 } : décale la grille)
  S.program('lead', 'keys', { pan: 0.2 });       // pad, bass, marimba, ep, vibes, glock, pluck, keys
  S.note('lead', 'C4', { beat: 0, beats: 2 });   // sur la grille de tempo…
  S.note('lead', 'C4', { t: 3.5, dur: 0.4 });    // …ou à un instant exact
  S.chord('pad', ['C3','G3','E4'], { beat: 0, beats: 4 });
  S.run('lead', ['C4','E4','G4'], { t: 2, step: 0.1 });            // arpège rapide
  S.pattern('mallet', 'x.x.X.xx', { from: 8, pitch: ['D5','A4'] }); // 'x', 'X' accent, 'o' doux, '.' silence
  S.drums({ kick: 'x...x...', hat: '.x.x.x.x' }, { from: 12 });     // kick, snare, clap, hat, openhat, shaker, crash
  S.fx('pop', T.hello + 1.4, { vel: 50 });       // tick, click, pop, ding, chime, sparkle, thud, boing, whoosh, revswell
  S.ticks([1.0, 1.2, 1.5], { vel: 22 });        // rafale de ticks (frappe clavier)
  S.master({ gain: -6, fadeOut: 1.5 });          // volume général + fondu final
});
```

`vel` = vélocité 0–127. Tout est synthétisé dans le navigateur, aucun fichier audio.

## Règles d'or

1. **Tout part de `t`** : si un état dépend d'autre chose que de `t`, le seek et l'export casseront.
2. L'aléatoire passe toujours par `rng(seed)`, jamais `Math.random()` dans `render`.
3. Les durées vivent dans `film.js`, la musique se recale seule — retimer ne casse rien.
