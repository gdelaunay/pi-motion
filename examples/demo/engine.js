/*
 * Mini-moteur d'animation.
 * Règle d'or : chaque scène dessine son image à partir du temps t SEUL (render(t)).
 * Aucune transition CSS, aucun timer : on peut donc sauter à n'importe quel instant,
 * revenir en arrière, ou exporter image par image, et obtenir toujours la même image.
 */
(() => {
  // ---------- Maths du temps ----------
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const clamp01 = (x) => clamp(x, 0, 1);
  const seg = (t, a, b) => clamp01((t - a) / (b - a));   // 0 → 1 entre les instants a et b
  const lerp = (a, b, p) => a + (b - a) * p;              // interpolation linéaire

  // ---------- Courbes d'accélération (easing) ----------
  const eo = (x) => 1 - Math.pow(1 - x, 3);               // décélère (ease-out)
  const ei = (x) => x * x * x;                            // accélère (ease-in)
  const eio = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const eob = (x, s = 1.4) => { const q = x - 1; return 1 + (s + 1) * q * q * q + s * q * q; }; // dépasse puis revient

  // Aléatoire déterministe : même graine → mêmes valeurs à chaque image
  const rng = (seed) => () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };

  // ---------- DOM ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Plusieurs racines → on enveloppe : rien n'est jamais perdu silencieusement.
  const h = (html) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    const roots = [...tpl.content.childNodes].filter((n) => n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()));
    if (roots.length === 1 && roots[0].nodeType === 1) return roots[0];
    const div = document.createElement('div'); div.append(...roots); return div;
  };

  // ---------- Texte ----------
  // Effet de frappe : combien de caractères sont visibles à l'instant t
  const typist = (text, t0, cps) => ({
    end: t0 + text.length / cps,
    count: (t) => clamp(Math.floor((t - t0) * cps), 0, text.length),
  });

  // Les mots arrivent un par un depuis la droite
  const TextFx = {
    // Découpe un texte en lettres : renvoie les <span class="char"> ; l'animation
    // des lettres reste à la charge de la scène, depuis t seul (espaces = nbsp).
    letters(el) {
      if (!el._lts) {
        const chars = [...el.textContent.trim()];
        el.textContent = '';
        el._lts = chars.map((ch) => {
          const s = document.createElement('span'); s.className = 'char'; s.textContent = ch === ' ' ? '\u00A0' : ch; el.append(s); return s;
        });
      }
      return el._lts;
    },

    fadeFromRight(el, t, t0, { stagger = 0.11, dur = 0.5, dx = 30 } = {}) {
      if (!el._words) {
        const words = el.textContent.trim().split(/\s+/);
        el.textContent = '';
        el._words = words.map((w, i) => {
          if (i) el.append(' ');
          const s = document.createElement('span'); s.className = 'word'; s.textContent = w; el.append(s); return s;
        });
      }
      el._words.forEach((s, i) => {
        const p = eo(seg(t, t0 + i * stagger, t0 + i * stagger + dur));
        s.style.opacity = p;
        s.style.transform = 'translateX(' + ((1 - p) * dx).toFixed(1) + 'px)';
      });
    },
  };

  // Un nombre qui compte jusqu'à la valeur écrite dans le HTML ("+12 480", "72%"…)
  const count = (el, t, t0, t1, { from } = {}) => {
    if (el._final == null) el._final = el.textContent;
    const fin = el._final, m = fin.match(/\d[\d\s .,]*\d|\d/);
    if (!m) return;
    const raw = m[0], grouped = /[\s ]/.test(raw);
    const num = parseFloat(raw.replace(/[\s ]/g, '').replace(',', '.'));
    const dec = (raw.split(/[.,]/)[1] || '').length;
    const p = eo(seg(t, t0, t1));
    if (p >= 1) { el.textContent = fin; return; }
    let v = lerp(from ?? num / 2, num, p).toFixed(dec);
    if (grouped) v = v.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    el.textContent = fin.replace(raw, v);
  };

  // ---------- Registre des scènes et de la musique ----------
  const defs = {};
  const kit = window.kit = {
    clamp, clamp01, seg, lerp, eo, ei, eio, eob, rng, esc, h, typist, TextFx, count,
    W: 1920, H: 1080,
    scene: (id, def) => { defs[id] = def; },
    score: (fn) => { kit._score = fn; },
  };

  // ---------- Le film ----------
  window.Film = {
    async start(cfg) {
      const stage = document.getElementById('stage');
      // Canvas du film (défaut 1920×1080) — pour un autre format, déclare
      // width/height dans film.js : new-film.js --format 9:16 | 1:1 | 4:5.
      kit.W = cfg.width || 1920;
      kit.H = cfg.height || 1080;
      stage.style.width = kit.W + 'px';
      stage.style.height = kit.H + 'px';
      let acc = 0;
      // enter : 'push' | { kind, dir, at, dur } — dir inverse le sens (push/wipe),
      // at déplace le centre (iris, en %), dur = durée propre à la scène.
      const scenes = cfg.scenes.map((s) => {
        const e = typeof s.enter === 'string' ? { kind: s.enter } : s.enter;
        const o = { ...s, start: acc, def: defs[s.id], enter: e && e.kind ? e.kind : null, enterOpt: e || {}, enterDur: e && e.dur };
        acc += s.dur; return o;
      });
      const END = acc;
      await document.fonts.ready;

      // Chaque scène a son propre calque et son propre "kit" (kit.stage = son calque)
      // Registre d'erreurs : une entrée par scène×phase×message, lue par la QA (film.errors)
      const errors = [];
      const note = (phase, id, e) => {
        const msg = phase + ' ' + id + ' : ' + ((e && e.message) || e);
        if (!errors.includes(msg)) { errors.push(msg); console.error(msg); }
      };
      for (const s of scenes) {
        s.layer = document.createElement('div');
        s.layer.className = 'scene';
        s.layer.dataset.scene = s.id;
        stage.append(s.layer);
        s.kit = Object.assign(Object.create(kit), { stage: s.layer, dur: s.dur, start: s.start });
        if (!s.def) { note('init', s.id, 'scène introuvable — déclarée dans player.html ? scenes/' + s.id + '.js se charge-t-il sans erreur de syntaxe (voir console) ?'); continue; }
        try { if (s.def.init) await s.def.init(s.kit); } catch (e) { note('init', s.id, e); }
      }

      // Transitions d'entrée entre scènes, p va de 0 à 1 (o = options par scène)
      const TD = cfg.transition || 0.6;
      const enter = {
        fade: (cur, prev, p) => { cur.style.opacity = p; },
        push: (cur, prev, p, o) => { const d = o.dir || 1; cur.style.transform = 'translateX(' + d * (1 - p) * 100 + '%)'; prev.style.transform = 'translateX(' + -d * p * 100 + '%)'; },
        wipe: (cur, prev, p, o) => { cur.style.clipPath = 'inset(0 ' + ((o.dir || 1) > 0 ? (1 - p) * 100 + '% 0 0' : '0 0 ' + (1 - p) * 100 + '%'); },
        iris: (cur, prev, p, o) => { const at = o.at || [50, 50]; cur.style.clipPath = 'circle(' + p * 72 + '% at ' + at[0] + '% ' + at[1] + '%)'; },
      };

      const render = (t) => {
        t = clamp(t, 0, END - 1e-4);
        const i = scenes.findLastIndex((s) => t >= s.start);
        const cur = scenes[i];
        const TDs = cur.enterDur || TD;
        const inTrans = cur.enter && i > 0 && t - cur.start < TDs;
        const prev = inTrans ? scenes[i - 1] : null;
        for (const s of scenes) {
          const on = s === cur || s === prev;
          s.layer.style.display = on ? '' : 'none';
          if (!on) continue;
          Object.assign(s.layer.style, { opacity: '', transform: '', clipPath: '', zIndex: s === cur ? 2 : 1 });
          try { s.def && s.def.render(t - s.start, s.kit); } catch (e) { note('render', s.id, e); }
        }
        if (prev) enter[cur.enter](cur.layer, prev.layer, eio((t - cur.start) / TDs), cur.enterOpt);
      };

      // ---------- Lecteur : lecture, pause, barre de temps, son ----------
      const $ = (id) => document.getElementById(id);
      const btn = $('play'), scrub = $('scrub'), time = $('time'), snd = $('sound');
      let t = +(new URLSearchParams(location.search).get('t') || 0), playing = false, last = 0, soundOn = false;
      snd.textContent = soundOn ? '🔊' : '🔇'; // l'icône suit l'état réel, pas le HTML
      const audio = window.Audio2 ? window.Audio2.build(kit._score, scenes, END) : null;

      const show = () => { render(t); scrub.value = t / END; time.textContent = t.toFixed(1) + ' s'; };
      const play = () => {
        if (t >= END - 0.01) t = 0;
        playing = true; btn.textContent = '❚❚'; last = performance.now();
        if (soundOn && audio) audio.play(t);
        requestAnimationFrame(tick);
      };
      const pause = () => { playing = false; btn.textContent = '▶'; audio && audio.stop(); };
      const tick = (now) => {
        if (!playing) return;
        t += (now - last) / 1000; last = now;
        if (t >= END) { t = END; show(); pause(); return; }
        show(); requestAnimationFrame(tick);
      };
      btn.onclick = () => (playing ? pause() : play());
      scrub.oninput = () => { const was = playing; if (was) pause(); t = scrub.value * END; show(); };
      snd.onclick = () => { soundOn = !soundOn; snd.textContent = soundOn ? '🔊' : '🔇'; if (playing) { audio && audio.stop(); if (soundOn && audio) audio.play(t); } };
      addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); btn.onclick(); } });

      // Mise à l'échelle du canvas du film dans la fenêtre
      const fit = () => { const vp = $('viewport'); $('stage').style.transform = 'scale(' + Math.min(vp.clientWidth / kit.W, vp.clientHeight / kit.H) + ')'; };
      addEventListener('resize', fit); fit();

      show();
      // Accès depuis la console ou un script d'export : film.render(12.5)
      window.film = { render: (x) => { t = x; show(); }, play, pause, END, scenes, audio, W: kit.W, H: kit.H, errors };
      document.body.dataset.ready = '1';
    },
  };
})();
