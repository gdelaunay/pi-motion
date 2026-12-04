# Démo Claude — animation en HTML / CSS / JS pur

Ouvre `index.html` dans un navigateur (double-clic, aucun serveur nécessaire).
Espace = lecture/pause, la barre permet de naviguer, 🔇/🔊 active le son.

## Principe
Chaque scène expose `render(t)` : elle calcule toute son image à partir du temps `t` (en secondes depuis son début).
Pas de transitions CSS ni de timers. On peut donc sauter à n'importe quel instant et l'image est toujours identique.

## Où modifier quoi
| Je veux changer… | Fichier |
|---|---|
| L'ordre, la durée ou la transition des scènes | `film.js` |
| Les couleurs ou les polices de tout le film | `style.css` (les 4 variables en haut de `#stage`) |
| Un texte, une position, un timing dans une scène | `scenes/<scène>.js` (`init` construit, `render` anime) |
| Les éléments réutilisés (fenêtres, entrées, dérive du fond) | `shared.js` |
| La musique et les bruitages | `score.js` (partition) et `audio.js` (synthé) |
| Le moteur (easing, effet de frappe, compteurs, lecteur) | `engine.js` |

Utilitaires disponibles dans les scènes : `seg(t, a, b)` (0→1 entre a et b), `lerp`, les courbes d'easing
`eo` `ei` `eio` `eob` (avec dépassement), `rng(seed)` (aléatoire reproductible), `typist`, `count`, `TextFx.fadeFromRight`.

Console : `film.render(12.5)` affiche l'instant 12,5 s.

## Export vidéo
`node export-mp4.js 30 demo.mp4` rend le film image par image (Playwright + ffmpeg, sans le son).

Les polices (Inter, Inter Tight, DM Mono) viennent de Google Fonts : il faut être en ligne, sinon les polices système prennent le relais.
