# Capacités de Claude Motion (source : Claude lui-même)

Document de référence pour le futur skill pi-motion — ce que le pipeline original sait faire,
telle que décrit par Claude lors de la démo (janvier 2026). À convertir en instructions
agent (workflow) quand on monte le skill.

## Explorer et exécuter du code

- **Environnement** : conteneur Linux avec git, Node, Python, Java, Go, Rust, PHP, Ruby, ffmpeg,
  ImageMagick, et Chromium piloté par Playwright (.NET absent, installable à la demande).
- **Repo** : cloner (privé via token ou archive), lire, installer les dépendances, lancer,
  faire tourner tests et builds.
- **Navigateur** : visiter l'appli lancée en local, cliquer, remplir des formulaires, capturer,
  enregistrer un parcours en vidéo, lire le CSS réel des pages.
- **Web** : recherches et lecture de pages.
- **Vidéo de référence** : analyse image par image avec ffmpeg (sans le son).

### Limites

- Réseau sortant via liste de sites autorisés → une API privée / DB hébergée chez le client
  peut être inaccessible.
- Un serveur laissé en arrière-plan s'arrête quelques minutes après la réponse.
- L'ordinateur du client accessible seulement si la session est reliée depuis l'app desktop.

## Générer des assets

Tout est produit **en code** (pas d'IA générative d'images) :

| Type | Méthode |
|---|---|
| Illustrations vectorielles | SVG : décors, objets, icônes, pictos, UI maquettées, schémas, cartes, personnages stylisés simples → exportable en PNG |
| Textures et motifs | Génération par code : grain, grilles, dégradés, bruit, motifs répétés |
| Graphiques / data viz | SVG, ou matplotlib et autres outils |
| Diagrammes | Mermaid, ou SVG dessiné à la main |
| Palette & typo | Couleurs (palettes), Google Fonts ou fichiers de police fournis |
| Son | Musique et bruitages synthétisés (cf. `kit/audio.js`) |
| Captures réelles | Screenshots du produit via le navigateur |
| Traitement de fichiers | Recadrer, convertir, compresser, détourer simplement, monter avec ffmpeg |

**Ne fait pas** : images par IA (photos, illustrations réalistes), vidéo générée par IA,
voix off, 3D réaliste. Ne pique pas d'images sur le web (droits) — intègre les visuels
ou la banque d'images fournis par le client.

## Le scénario

Tout ce qui est écrit est fait par Claude :

- l'idée et l'angle du film ;
- le script, découpé scène par scène avec les durées ;
- le storyboard en texte, ou en vignettes SVG ;
- les textes à l'écran, adaptés selon le public ;
- le texte d'une voix off (écrit, pas enregistré) ;
- les traductions ;
- les intentions musicales et le calage du son.

Le scénario peut être bâti à partir du matériau trouvé : le code, la doc, le site du client
ou une recherche web.

## Correspondance avec la démo exportée

| Scène de la démo | Capacité illustrée |
|---|---|
| `refs` | Analyse d'une vidéo de référence (images clés) + recherche web |
| `repo` | Exploration du repo client (arborescence, code) |
| `serve` | Lancer le produit, naviguer, capturer |
| `lab` | Génération d'assets en code (SVG, fenêtres, schémas, compteur) |
| `open` / `end` | Habillage, musique, montage |

C'est exactement la partie **workflow** à encoder dans le SKILL.md du futur skill pi-motion
(le runtime est déjà prêt dans le dossier parent).

## Catalogue de techniques d'animation (niveau produit fini)

Liste fournie par Claude après la démo V2 (« La boîte à outils » = `scenes/lab.js` de la démo exportée).
Ce que la démo couvre : entrées « glisse et se pose », texte mot à mot, compteur, balle qui rebondit,
trait qui se dessine, morphing cercle→carré→fleur, barres/anneaux, confettis, carte qui se retourne
en 3D, écrasement/étirement avec traînée, parallaxe, zoom caméra, 4 transitions, musique + bruitages.

Ce que le moteur permet en plus (non couvert par la démo) :

- **Illustration** : vraies scènes SVG (paysages, machines en coupe) avec lumière/ombres/textures,
  styles au choix (papier découpé, gouache, blueprint, pixel art, lino).
- **Caméra** : travellings, plan-séquence continu, couches de profondeur à vitesses différentes.
- **Transformations** : morphing continu d'une forme en une autre, trait qui se dessine,
  objet qui en devient un autre sans coupure.
- **Mouvements vivants** : anticipation, rebond et stabilisation, écrasement à l'impact,
  trajectoires en arc, flou sur les objets rapides.
- **Boucles d'effets** : fumée, pluie, feuilles, nuées d'oiseaux, particules, eau.
- **Typo animée** : texte qui se divise, devient l'objet qu'il nomme, soulignés dessinés main.
- **Data** : chiffres, graphiques qui se construisent, jauges, cartes avec trajets.
- **Interface simulée** : curseur qui clique, menus, saisie, zoom sur le détail.
- **2,5D** : cartes retournées, perspective CSS, profondeur simulée.

Faibles (irrationalles) : vraie 3D, photoréalisme, acting de personnage en gros plan,
images/vidéo IA, voix off.

## Formats de sortie possibles

- **Intégrés au lecteur Motion** : MP4 (bouton Export), itération par commentaire à un
  instant précis (« à 0:07, plus lent »).
- **Rendus par ffmpeg** : MP4, GIF, MOV transparent (overlay), ratios multiples
  (vertical réseaux, carré).
- **Autres formats de code** : Lottie, SVG animé, CSS/JS à intégrer directement dans un site.
- Dans l'export natif (ce dépôt) : MP4 via `export-mp4.js`, standalone.html via `scripts/pack.js` (roadmap).
