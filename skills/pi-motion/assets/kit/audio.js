/*
 * Small Web Audio synthesizer. score.js describes the music as a list of events
 * (notes, drums, sound effects) on the same timeline as the image; this file plays them.
 * Everything is synthesized: no audio files.
 */
(() => {
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const freq = (name) => {
    const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
    const midi = 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  };

  // Instruments: oscillators [type, frequency multiple, detune, level] + envelope
  const PATCHES = {
    pad:     { osc: [['sawtooth', 1, -7, .5], ['sawtooth', 1, 7, .5]], a: .4, r: .8, sustain: true, lp: 900, gain: .10 },
    bass:    { osc: [['triangle', 1, 0, 1], ['sine', .5, 0, .6]], a: .01, r: .15, sustain: true, gain: .32 },
    marimba: { osc: [['sine', 1, 0, 1], ['sine', 4, 0, .25]], a: .003, d: .45, gain: .28 },
    ep:      { osc: [['sine', 1, 0, 1], ['triangle', 2, 0, .2]], a: .005, d: 1.0, gain: .22 },
    vibes:   { osc: [['sine', 1, 0, 1], ['sine', 3, 0, .15]], a: .005, d: 1.2, gain: .2 },
    glock:   { osc: [['sine', 1, 0, 1], ['sine', 2.7, 0, .3]], a: .002, d: .8, gain: .18 },
    pluck:   { osc: [['triangle', 1, 0, 1]], a: .002, d: .3, gain: .25 },
    keys:    { osc: [['triangle', 1, 0, 1]], a: .01, d: .9, gain: .2 },
  };

  // ---------- Building the score ----------
  function build(scoreFn, scenes, END) {
    const events = [];
    let bpm = 120, t0 = 0, masterDb = 0, fadeOut = 0;
    const programs = {};
    const beatT = (b) => t0 + b * 60 / bpm;
    const when = (o) => (o.t != null ? o.t : beatT(o.beat || 0));
    const len = (o, def) => (o.dur != null ? o.dur : o.beats != null ? o.beats * 60 / bpm : def);
    const hitsOf = (pat, from, repeat) => {
      const hits = [];
      for (let r = 0; r < repeat; r++) [...pat].forEach((c, i) => {
        if (c === '.') return;
        hits.push({ beat: from + (r * pat.length + i) * 0.5, acc: c === 'X' ? 1.25 : c === 'o' ? 0.5 : 1 });
      });
      return hits;
    };

    const S = {
      tempo(b, o = {}) { bpm = b; t0 = o.t0 || 0; },
      beat: (n) => beatT(n),
      program(track, patch, o = {}) { programs[track] = { patch, pan: o.pan || 0 }; },
      note(track, pitch, o = {}) { events.push({ kind: 'note', track, f: freq(pitch), t: when(o), dur: len(o, 0.5), vel: o.vel ?? 80 }); },
      chord(track, pitches, o = {}) { pitches.forEach((p) => S.note(track, p, o)); },
      run(track, pitches, o = {}) { pitches.forEach((p, i) => S.note(track, p, { t: o.t + i * (o.step || 0.1), dur: 0.4, vel: o.vel })); },
      pattern(track, pat, o = {}) {
        const pitches = o.pitch || ['C4'];
        hitsOf(pat, o.from || 0, o.repeat || 1).forEach((h, i) => S.note(track, pitches[i % pitches.length], { beat: h.beat, beats: 0.5, vel: (o.vel ?? 70) * h.acc }));
      },
      drum(name, o = {}) { events.push({ kind: 'drum', name, t: when(o), vel: o.vel ?? 80 }); },
      drums(map, o = {}) { for (const name in map) hitsOf(map[name], o.from || 0, o.repeat || 1).forEach((h) => S.drum(name, { beat: h.beat, vel: (o.vel ?? 75) * h.acc })); },
      fx(name, t, o = {}) {
        const dur = o.dur || 0.5;
        events.push({ kind: 'fx', name, t: name === 'revswell' ? t - dur : t, dur, vel: o.vel ?? 70, pitch: o.pitch || 0, pan: o.pan || 0, into: o.into });
      },
      ticks(times, o = {}) { times.forEach((t) => S.fx('tick', t, o)); },
      master(o = {}) { masterDb = o.gain || 0; fadeOut = o.fadeOut || 0; },
    };
    const T = { END };
    scenes.forEach((s) => { T[s.id] = s.start; });
    if (scoreFn) scoreFn(S, T);
    events.sort((a, b) => a.t - b.t);

    // ---------- Real-time playback and offline render (export) ----------
    let ctx = null, sched = null;
    // Builds the master bus + the noise buffer for a context; now = anchor instant.
    const graph = (ctx2, from) => {
      const out = ctx2.createGain();
      out.connect(ctx2.destination);
      const g0 = Math.pow(10, masterDb / 20), now = ctx2.currentTime + 0.05;
      out.gain.setValueAtTime(g0, now);
      if (fadeOut && from < END) {
        out.gain.setValueAtTime(g0, now + Math.max(0, END - fadeOut - from));
        out.gain.linearRampToValueAtTime(0.0001, now + END - from);
      }
      const noiseBuf = ctx2.createBuffer(1, ctx2.sampleRate, ctx2.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const X = { ctx: ctx2, out, noiseBuf };
      return { X, now };
    };
    const fire = (X, at, e) => {
      if (e.kind === 'note') { const p = programs[e.track] || { patch: 'keys', pan: 0 }; tone(X, at, e.f, e.dur, e.vel, p.patch, p.pan); }
      else if (e.kind === 'drum') drum(X, at, e.name, e.vel);
      else fx(X, at, e);
    };
    // Offline: everything is scheduled at once (off the real-time path).
    const playInto = (ctx2, from) => {
      const { X, now } = graph(ctx2, from);
      for (const e of events) {
        if (e.t < from - 0.02 || e.t > END) continue;
        fire(X, now + (e.t - from), e);
      }
    };
    return {
      events,
      // Current master gain (dB), as set by S.master in the score — read by scripts/peak.js.
      _masterDb: () => masterDb,
      // Real-time: sliding-window scheduler (LOOK s ahead).
      // Scheduling all ~1000 events at once creates thousands of live nodes:
      // the audio thread misses its deadlines → random crackles.
      play(from) {
        this.stop();
        ctx = new AudioContext();
        const { X, now } = graph(ctx, from);
        const LOOK = 1.5;
        let i = 0, done = false;
        const tick = () => {
          if (!ctx || done) return;
          const head = ctx.currentTime - now + LOOK;
          while (i < events.length && events[i].t - from <= head) {
            const e = events[i++];
            if (e.t > END) { done = true; break; }
            if (e.t < from - 0.02) continue;
            fire(X, Math.max(now + (e.t - from), ctx.currentTime + 0.005), e);
          }
          if (done || head > END - from + 0.7) this.stop();
        };
        tick();
        sched = setInterval(tick, 200);
      },
      stop() { if (sched) { clearInterval(sched); sched = null; } if (ctx) { ctx.close(); ctx = null; } },
      // Renders the whole score offline → Promise<AudioBuffer> (same synth,
      // but not real time — used by the export scripts).
      render() {
        const sr = 44100, octx = new OfflineAudioContext(2, Math.ceil(sr * (END + 0.6)), sr);
        playInto(octx, 0);
        return octx.startRendering();
      },
      // Same, encoded as base64 WAV — what the export scripts consume.
      async renderWav() {
        const b = await this.render();
        const nCh = b.numberOfChannels, len = b.length, bytes = 44 + len * nCh * 2;
        const v = new DataView(new ArrayBuffer(bytes));
        const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
        str(0, 'RIFF'); v.setUint32(4, bytes - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
        v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, nCh, true);
        v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * nCh * 2, true);
        v.setUint16(32, nCh * 2, true); v.setUint16(34, 16, true); str(36, 'data');
        v.setUint32(40, len * nCh * 2, true);
        const chs = []; for (let c = 0; c < nCh; c++) chs.push(b.getChannelData(c));
        let o = 44;
        for (let i = 0; i < len; i++) for (let c = 0; c < nCh; c++) {
          const s = Math.max(-1, Math.min(1, chs[c][i]));
          v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
        }
        const u8 = new Uint8Array(v.buffer); let bin = '';
        for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
        return btoa(bin);
      },
    };
  }

  // ---------- Sound building blocks ----------
  const panned = (X, pan) => { if (!pan) return X.out; const p = X.ctx.createStereoPanner(); p.pan.value = pan; p.connect(X.out); return p; };

  function tone(X, at, f, dur, vel, patch, pan = 0) {
    const { ctx } = X, P = PATCHES[patch] || PATCHES.keys;
    const g = ctx.createGain(); g.connect(panned(X, pan));
    const peak = (vel / 127) * P.gain;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + P.a);
    let stop;
    if (P.sustain) { g.gain.setValueAtTime(peak, at + Math.max(P.a, dur)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur + P.r); stop = at + dur + P.r; }
    else { g.gain.exponentialRampToValueAtTime(0.0001, at + P.a + P.d); stop = at + P.a + P.d; }
    let node = g;
    if (P.lp) { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = P.lp; lp.connect(g); node = lp; }
    for (const [type, mult, det, lvl] of P.osc) {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = type; o.frequency.value = f * mult; o.detune.value = det; og.gain.value = lvl;
      o.connect(og).connect(node); o.start(at); o.stop(stop + 0.05);
    }
  }

  function noise(X, at, dur, vel, type, f, q = 1, pan = 0) {
    const { ctx } = X, src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = X.noiseBuf; src.loop = true;
    flt.type = type; flt.frequency.value = f; flt.Q.value = q;
    g.gain.setValueAtTime((vel / 127) * 0.5, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(flt).connect(g).connect(panned(X, pan));
    src.start(at); src.stop(at + dur + 0.05);
    return { flt, g };
  }

  function sweep(X, at, f0, f1, dur, vel, type = 'sine', level = 0.6) {
    const { ctx } = X, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur);
    g.gain.setValueAtTime((vel / 127) * level, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(X.out); o.start(at); o.stop(at + dur + 0.05);
  }

  function drum(X, at, name, vel) {
    switch (name) {
      case 'kick': sweep(X, at, 150, 45, 0.3, vel, 'sine', 0.9); break;
      case 'snare': noise(X, at, 0.15, vel, 'bandpass', 1800); break;
      case 'clap': noise(X, at, 0.12, vel, 'bandpass', 1200, 2); break;
      case 'openhat': noise(X, at, 0.25, vel * 0.5, 'highpass', 7000); break;
      case 'shaker': noise(X, at, 0.06, vel * 0.5, 'highpass', 5000); break;
      case 'crash': noise(X, at, 1.4, vel * 0.6, 'highpass', 4000); break;
      default: noise(X, at, 0.05, vel * 0.5, 'highpass', 7000); // hat & co
    }
  }

  function fx(X, at, e) {
    const st = Math.pow(2, e.pitch / 12), v = e.vel;
    switch (e.name) {
      case 'tick': noise(X, at, 0.02, v, 'highpass', 6000, 1, e.pan); break;
      case 'click': noise(X, at, 0.03, v, 'bandpass', 3000, 2, e.pan); break;
      case 'doubleclick': noise(X, at, 0.03, v, 'bandpass', 3000, 2); noise(X, at + 0.09, 0.03, v, 'bandpass', 3000, 2); break;
      case 'pop': sweep(X, at, 380 * st, 900 * st, 0.09, v, 'sine', 0.5); break;
      case 'ding': tone(X, at, 1320 * st, 1, v, 'vibes'); break;
      case 'chime': [1, 1.5, 2].forEach((m) => tone(X, at, 1320 * m * st, 1.5, v * 0.7, 'vibes')); break;
      case 'sparkle': [0, 1, 2, 3, 4, 5].forEach((i) => tone(X, at + i * 0.04, 2000 * Math.pow(2, i / 6) * st, 0.3, v * 0.5, 'glock')); break;
      case 'thud': sweep(X, at, 110, 40, 0.25, v, 'sine', 0.9); noise(X, at, 0.1, v * 0.6, 'lowpass', 300); break;
      case 'boing': {
        const { ctx } = X, o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        o.frequency.setValueAtTime(180 * st, at); o.frequency.exponentialRampToValueAtTime(480 * st, at + 0.35);
        lfo.frequency.value = 18; lg.gain.value = 30; lfo.connect(lg).connect(o.frequency);
        g.gain.setValueAtTime((v / 127) * 0.4, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.4);
        o.connect(g).connect(X.out); [o, lfo].forEach((n) => { n.start(at); n.stop(at + 0.45); });
        break;
      }
      case 'whoosh':
      case 'revswell': {
        // filtered noise whose filter sweeps and whose volume rises then falls back
        const n = noise(X, at, e.dur + 0.1, v, 'bandpass', 400, 1.2, e.pan);
        const rising = e.name === 'revswell' || e.into;
        n.flt.frequency.setValueAtTime(rising ? 300 : 2500, at);
        n.flt.frequency.exponentialRampToValueAtTime(rising ? 3000 : 400, at + e.dur);
        const peak = (v / 127) * 0.5;
        n.g.gain.cancelScheduledValues(at);
        n.g.gain.setValueAtTime(0.0001, at);
        n.g.gain.exponentialRampToValueAtTime(peak, at + (rising ? e.dur : e.dur * 0.35));
        n.g.gain.exponentialRampToValueAtTime(0.0001, at + e.dur + 0.1);
        break;
      }
      default: noise(X, at, 0.03, v, 'highpass', 5000);
    }
  }

  window.Audio2 = { build };
})();
