---
name: pi-motion
description: Generate motion-design films as pure HTML/CSS/JS with a deterministic render(t) engine and synthesized music. Use when the user asks for an animated promo/explainer video, a motion-design film about a project or product, or to QA/export/pack an existing pi-motion film.
---

# pi-motion — générer un film motion-design

Chaque scène expose `render(t)` : l'image entière est une fonction pure du temps.
Zéro timer, zéro transition CSS → seek arbitraire, QA déterministe image par image, export vidéo.
Films autoportants : un dossier qu'on ouvre en double-cliquant `player.html`, aucun serveur.

**À lire avant d'écrire une scène :** `references/api.md` (contrat + API complète du kit).
**Niveau d'ambition par scène :** `references/techniques.md`.
**Référentiel visuel :** `examples/demo/` — 6 scènes prouvées, `scenes/lab.js` est la boîte à outils.
Tous les chemins ci-dessous sont relatifs à ce dossier du skill.

## Workflow

1. **Explorer la cible.** Le film parle de quelque chose : projet, produit, repo. Lire le code,
   la doc ; avec le browser harness si dispo, visiter l'appli lancée en local et capturer
   (screenshots = matière première légitime). **Capturer un parcours** (démo, feature) :
   naviguer, cliquer, saisir, et sauver un screenshot de chaque état clé (browser_screenshot)
   vers `<film>/captures/` — puis les assembler en clip avec ffmpeg (image2pipe), ou les
   réutiliser comme matière dans une scène « interface simulée ». Recueillir textes,
   chiffres, noms.
2. **Storyboard — proposer, faire valider.** Liste de scènes (id, durée ~3–8 s, une idée par
   scène), **format** (16:9 défaut ; 9:16 pour les réseaux, 1:1, 4:5), palette (4 couleurs),
   intentions musicales. Ne pas écrire de code avant validation.
3. **Scaffold.** `node scripts/new-film.js <dossier> <scène1> [scène2 ...] [--format 9:16]` —
   copie le kit (`assets/kit/`) et crée un squelette par scène. Livrer le film **dans son
   propre dossier**, jamais au milieu du projet cible.
4. **Écrire les scènes** (`scenes/*.js`). Une idée par scène ; ambition calée sur
   `references/techniques.md`. Règles d'or :
   - tout part de `t` — sinon seek et export cassent ;
   - aléatoire uniquement via `rng(seed)` ;
   - durées dans `film.js`, jamais en dur dans les scènes.
5. **Musique** (`score.js`) : caler sur `T.<scène>`, bruitages sur l'action (`S.fx('pop', T.intro + 1.4)`).
6. **QA en boucle** — trois niveaux, dans l'ordre de préférence :
   - **Browser harness** (le meilleur) : naviguer vers `file://…/<dossier>/player.html`,
     puis rendre et inspecter des instants : `film.render(12.5)` via `browser_execute_js`,
     screenshots pour le visuel, `browser_console` pour les erreurs. Instants clés :
     début + milieu + fin de chaque scène (voir `film.scenes`), pendant les transitions,
     `film.END - 0.05`. Itérer jusqu'à zéro erreur et image juste. Une scène qui
     rend vide a généralement planté : `film.errors` liste les erreurs interceptées
     par scène (pièges connus dans `references/techniques.md`).
   - **Sans harness** : `node scripts/qa.js <dossier>` — mêmes prérequis que l'export
     (Node, `npm i playwright`, `npx playwright install chromium`). Sort les PNG dans
     `<dossier>/qa/` + les erreurs console ; exit code 1 si problème.
   - **Sans rien** : demander à l'utilisateur d'ouvrir `player.html` et décrire ce qu'il voit
     (espace = pause, barre = seek).
7. **Livraison** — par défaut, **le dossier suffit** : ouvrir `player.html` dans le
   navigateur de l'utilisateur, attendre son retour, itérer. Les sorties ci-dessous sont
   des options **uniquement sur demande explicite** (« fais-en un mp4 », « un gif pour
   les réseaux », « un seul fichier ») — jamais d'export automatique, même court :
   - un seul fichier : `node scripts/pack.js <dossier> [sortie.html]` — tout inline
     (JS minifié si esbuild dispo, sinon brut) ;
   - vidéo : `node scripts/export-cdp.js <dossier> [fps] [sortie] [format]` — Chrome
     headless **dédié et invisible** (profil vierge temporaire : le Chrome de
     l'utilisateur n'est pas touché, rien ne passe au premier plan). Zéro npm install
     (Node ≥ 22 + Chrome/Edge + ffmpeg). Formats : `mp4` (défaut, **avec le son**),
     `gif` (réseaux/mail), `alpha` (MOV ProRes 4444 transparent, pour poser en overlay
     — les scènes ne posent pas de `.ground`). Ordre de grandeur : ~1 min de capture
     pour 30 s de film en 1080p ;
   - sans Chrome/Edge installé : `node scripts/export-mp4.js <dossier> [fps] [sortie]
     [format]` — Playwright + ffmpeg, mêmes formats, avec le son en mp4 ;
   - le dossier entier : `player.html` suffit, itérable à la main.

## Limites assumées

Pas d'images IA, pas de voix off, pas d'images prises sur le web. Les assets sont produits
en code : SVG, captures du produit, data viz — c'est une esthétique, pas un manque.
