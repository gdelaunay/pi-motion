# Catalogue de techniques

Niveau d'ambition par scène, du prouvé au faisable. Le code des techniques prouvées vit dans
`examples/demo/scenes/` (surtout `lab.js`, « la boîte à outils »).

## Couvert par la démo (à copier/adapter directement)

Entrées « glisse et se pose » (`ui.enter`), dépasse-puis-revient (`eob`), texte mot à mot
(`TextFx`), frappe clavier (`typist`), compteur (`count`), balle qui rebondit, trait qui se
dessine, morphing cercle→carré→fleur, barres/anneaux, confettis, carte qui se retourne en 3D,
écrasement/étirement avec traînée, parallaxe, zoom caméra, 4 transitions (`fade`, `push`,
`wipe`, `iris`), musique + bruitages calés sur l'image.

## Faisable en plus (niveau produit fini)

- **Illustration** : vraies scènes SVG (paysages, machines en coupe) avec lumière/ombres/textures ;
  styles au choix (papier découpé, gouache, blueprint, pixel art, lino).
- **Caméra** : travellings, plan-séquence continu, couches de profondeur à vitesses différentes.
- **Transformations** : morphing continu d'une forme en une autre, objet qui en devient un autre sans coupure.
- **Mouvements vivants** : anticipation, rebond et stabilisation, écrasement à l'impact,
  trajectoires en arc, flou sur les objets rapides.
- **Boucles d'effets** : fumée, pluie, feuilles, nuées d'oiseaux, particules, eau.
- **Typo animée** : texte qui se divise, devient l'objet qu'il nomme, soulignés dessinés main.
- **Data** : chiffres, graphiques qui se construisent, jauges, cartes avec trajets.
- **Interface simulée** : curseur qui clique, menus, saisie, zoom sur le détail.
- **2,5D** : cartes retournées, perspective CSS, profondeur simulée.

## Faibles (à éviter ou à maquiller)

Vraie 3D, photoréalisme, acting de personnage en gros plan, images/vidéo générées par IA,
voix off. Pas d'images piquées sur le web (droits) : les visuels sont produits en code (SVG,
captures du produit, matplotlib en option) ou fournis par le client.

## Idiomes rapides

```js
// Entrée posée
ui.enter(el, t, 0.2, 80);
// Dépasse puis revient (carte, modale)
const p = eob(seg(t, 0.2, 1.1));
// Particules/poussière déterministes
const r = rng(i + 1); // positions fixes ; clignotement : eo((t * 0.8 + i * 0.37) % 1)
// Le fond ne tient jamais en place
ui.drift(grid, t);
```

## Pièges connus

Constatés en pratique ; chacun coûte une scène muette ou des heures de débogage.

- **Scène vide = scène plantée.** Le moteur intercepte les erreurs de scène
  (`engine.js` : try/catch + console.error par image) pour ne pas tuer la lecture.
  Le moteur enregistre chaque interception dans `film.errors` (une entrée par
  scène×phase×message) : une scène blanche a généralement planté à la première ligne
  de son `render()` — lire `film.errors` ou la console.
- **Destructurer tout ce qui est utilisé** depuis `kit` (`seg`, `eo`, `eio`, `eob`,
  `lerp`, `clamp`, `clamp01`, `rng`, `TextFx`, `typist`, `count`…). Un helper
  non déstructuré = `ReferenceError` intercepté = scène morte silencieuse.
- **Fichier partagé** (`shared.js`…) : déclarer son `<script>` dans `player.html`.
  `pack.js` n'inline que les scripts déclarés — un fichier omis sortira du
  standalone ou de l'export.
- **Plusieurs racines dans un seul `h()`** : tout est enveloppé dans un `<div>`
  automatiquement (la position des enfants absolus est inchangée, le `<div>` n'a
  pas de style). Historiquement `h()` ne gardait que le premier élément et jetait
  le reste en silence — symptôme typique : `render X : Cannot read properties of
  null (reading 'style')` sur toutes les scènes d'un coup.
- **SVG : dégradé partagé entre formes** → `gradientUnits="userSpaceOnUse"`,
  sinon le dégradé redémarre par forme (liserés visibles aux jointures).
- **Empilement** : une brume, un voile ou une vignette placé après le sujet
  l'efface. Donner un `z-index` au sujet, ou placer l'effet avant lui.
- **Coût par image** : éviter `filter: blur()` sur des dizaines d'éléments en
  1920×1080 — l'export rend en logiciel (`--disable-gpu`) et paie chaque frame.
  Préférer des `radial-gradient` pré-adoucis, un grain généré une fois sur
  `<canvas>`, et animer `transform`/`opacity`.
- **Niveau audio** : viser un pic autour de 0,7 après montage. Mesurer avec
  `node scripts/peak.js <dossier>` (rend la partition hors ligne et sort le pic).
  `S.master({gain})` s'exprime en **dB** (défaut 0) : pour un pic mesuré `p`, régler
  `S.master({ gain: 20 * Math.log10(0.7 / p) })` (négatif si trop fort).
- **Canvas 2D (matière)** : le kit est DOM/SVG ; un `<canvas>` plein cadre par scène
  reste la bonne réponse pour de la matière organique (herbe, poussière, encre).
  Pièges constatés : un `fillStyle` invalide (`'rgb(NaN,NaN,NaN)'` d'un `mix()` qui ne
  mâche que du hex) est **silencieux** — le canvas garde la couleur précédente, sans
  erreur ; `globalAlpha` doit être réinitialisé après usage ; un
  `createRadialGradient` par frame coûte cher en rendu logiciel (pré-générer si
  possible) ; un `transform` CSS sur un canvas pleine trame rééchantillonne
  1920×1080 par image — déplacer la caméra dans le dessin (`ctx.setTransform`), pas
  le DOM ; `init()` s'exécute avant `fit()` → les `getBoundingClientRect()` sont en
  pixels stage ; un calque d'étalonnage (grain/vignette) posé sur `#stage` tient —
  le moteur ne remet que les zIndex des calques `.scene` (1|2).
