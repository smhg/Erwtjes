// Erwtjes sound module.
// Everything is synthesised with the Web Audio API: no audio files, no libraries.
//
//   audio.unlock()        call from the first tap; creates/resumes the AudioContext. Safe to repeat.
//   audio.setSfx(on)      effects on/off (default on)
//   audio.setMusic(on)    background music on/off (default off until asked; starts after unlock)
//   audio.setRain(on)     soft rain ambience, fades in/out in about 2 s
//   audio.setNight(on)    night mood: music sparser, lower and darker, quiet crickets; about 3 s
//   audio.sfx(name, opts) one-shot effect; unknown names are ignored.
//                         opts.step 0..12 raises the pitch step by step: `pea` (and the pluck
//                         of `plant` and `harvest`) walks up a pentatonic scale, `pop` rises
//                         a little; the other effects ignore it.
//                         opts.variant 0..2 picks one of the mews of `meow` (default: random)
//
// Effects: tap open close page plant water refill grow ready harvest pop pea lucky purr meow
//          heart order deliver levelup discover wonder sticker buy place bee spot snail nope star
//   audio.suspend()       page hidden: freezes everything
//   audio.resume()        page visible again
//
// Every method is safe before unlock() and when Web Audio is missing (it does nothing).
// Nothing is created before unlock().
//
// Character: calm. Every sound has a rounded attack, nothing is sudden or harsh. All tuned
// sounds use D major pentatonic (D E F# A B), the home key of the music, so effects and
// music always agree. The music is short mallet notes with natural decay: no pads, no drones.
//
// Signal path:  effects  -> sfx bus  ----------------\
//               music notes -> session bus -> tone -> music bus -> master -> limiter -> out
//               rain, crickets -> ambience bus ------/              ^
//               (some notes) -> send -> delay <-> damp -> wet ------/     one shared echo
//
// For a slow tablet: a note is one or two oscillators and a gain; nothing runs per frame.
// One timer (5 times a second) schedules the notes of the next half second.

const hasWindow = typeof window !== 'undefined';
const hasDocument = typeof document !== 'undefined';
const AC = hasWindow ? (window.AudioContext || window.webkitAudioContext || null) : null;
const OAC = hasWindow ? (window.OfflineAudioContext || window.webkitOfflineAudioContext || null) : null;

// ---------------------------------------------------------------- levels

const SFX_LEVEL = 1.0;
const MUSIC_LEVEL = 0.7; // with the note levels below: clearly under the effects
const AMB_LEVEL = 1.0;
const OUT_LEVEL = 1.0; // after the limiter
const MEL_VOL = 0.055; // one melody note
const BASS_VOL = 0.06;
const ARP_VOL = 0.026;
const MUSIC_ECHO = 0.3; // how much of melody and broken chords goes into the echo
const SFX_ECHO = 0.22;
const RAIN_VOL = 0.02;
const TONE_DAY = 5200; // low-pass over the music, Hz
const TONE_NIGHT = 1900;

const TICK_MS = 200; // scheduler interval
const AHEAD = 0.55; // seconds scheduled ahead of currentTime
const MAX_LIVE = 40; // live sound sources before new effects are dropped
const MAX_LIVE_MUSIC = 56; // music notes may go a little further

// ---------------------------------------------------------------- notes

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
function N(token) {
  const m = /^([A-G])(#?)(\d)$/.exec(token);
  return hz(12 * (Number(m[3]) + 1) + SEMI[m[1]] + (m[2] ? 1 : 0));
}
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Peas landing in the bowl: D major pentatonic from A4. Step 7 and step 12 land on D.
const PEA = ['A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6', 'E6', 'F#6', 'A6', 'B6', 'D7'].map(N);

// ---------------------------------------------------------------- graph

function buildGraph(ctx) {
  const g = {
    ctx, live: 0, cap: MAX_LIVE, capMusic: MAX_LIVE_MUSIC, noise: null, waves: {},
    rain: null, night: false, nextDrop: 0, nextChirp: 0, nextSway: 0,
  };
  const gain = (v, to) => {
    const n = ctx.createGain();
    n.gain.value = v;
    if (to) n.connect(to);
    return n;
  };
  g.out = gain(OUT_LEVEL, ctx.destination);
  g.master = gain(1);
  let limiter = null;
  try {
    // A safety net only: single sounds stay under its threshold.
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 10;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.2;
  } catch (e) {
    limiter = null;
  }
  if (limiter) {
    g.master.connect(limiter);
    limiter.connect(g.out);
  } else {
    g.master.connect(g.out);
  }
  g.sfx = gain(SFX_LEVEL, g.master);
  g.music = gain(MUSIC_LEVEL, g.master);
  g.amb = gain(AMB_LEVEL, g.master);
  // one low-pass over all the music: it closes at night
  g.tone = ctx.createBiquadFilter();
  g.tone.type = 'lowpass';
  g.tone.frequency.value = TONE_DAY;
  g.tone.Q.value = 0.5;
  g.tone.connect(g.music);
  // the one echo: a dotted eighth, each repeat duller and softer
  g.delay = ctx.createDelay(1);
  g.delay.delayTime.value = ECHO_TIME;
  g.damp = ctx.createBiquadFilter();
  g.damp.type = 'lowpass';
  g.damp.frequency.value = 2000;
  g.damp.Q.value = 0.5;
  g.fb = gain(0.3, g.delay);
  g.wet = gain(1, g.master);
  g.delay.connect(g.damp);
  g.damp.connect(g.fb);
  g.damp.connect(g.wet);
  g.sfxSend = gain(SFX_ECHO, g.delay);
  // crickets fade in and out through this
  g.nightBus = gain(0, g.amb);
  return g;
}

function noiseBuffer(g) {
  if (!g.noise) {
    const n = Math.floor(g.ctx.sampleRate * 2);
    const buf = g.ctx.createBuffer(1, n, g.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    g.noise = buf;
  }
  return g.noise;
}

// Extra oscillator shapes: level of overtone n. All of them round and soft.
const WAVES = {
  warm: [1, 0.26, 0.1, 0.04], // a pluck with a little body
  bass: [1, 0.55, 0.3, 0.14, 0.06], // enough overtones for a small speaker to carry it
  cat: [1, 0.62, 0.5, 0.4, 0.3, 0.24, 0.18, 0.14, 0.1, 0.08, 0.06, 0.05], // a small voice
  buzz: [1, 0.5, 0.33, 0.25, 0.2, 0.16, 0.12, 0.09], // wings
};

function setWave(g, osc, name) {
  if (!name) return; // sine
  if (!Object.prototype.hasOwnProperty.call(WAVES, name)) {
    osc.type = name;
    return;
  }
  if (!g.waves[name]) {
    const amps = WAVES[name];
    const real = new Float32Array(amps.length + 1);
    const imag = new Float32Array(amps.length + 1);
    for (let i = 0; i < amps.length; i++) imag[i + 1] = amps[i];
    g.waves[name] = g.ctx.createPeriodicWave(real, imag);
  }
  osc.setPeriodicWave(g.waves[name]);
}

// ---------------------------------------------------------------- voices

// Straight lines through [offset, value] points.
function line(param, t, pts, scale) {
  param.setValueAtTime(pts[0][1] * scale, t + pts[0][0]);
  for (let i = 1; i < pts.length; i++) param.linearRampToValueAtTime(pts[i][1] * scale, t + pts[i][0]);
}

// A frequency: one number, or [offset, hz] points joined by glides.
function glide(param, t, f, scale) {
  if (typeof f === 'number') {
    param.value = f * scale;
    param.setValueAtTime(f * scale, t);
    return;
  }
  param.value = f[0][1] * scale;
  param.setValueAtTime(f[0][1] * scale, t + f[0][0]);
  for (let i = 1; i < f.length; i++) param.exponentialRampToValueAtTime(f[i][1] * scale, t + f[i][0]);
}

// A struck or plucked note: rounded attack, then it dies away by itself.
function pluckEnv(param, t, dur, vol, a) {
  const at = Math.min(a === undefined ? 0.008 : a, dur * 0.4);
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(vol, t + at);
  param.exponentialRampToValueAtTime(vol * 0.005, t + dur);
  param.linearRampToValueAtTime(0, t + dur + 0.02);
}

// Counts a source as live and takes its nodes out of the graph when it ends.
function launch(g, src, nodes, t0, t1, set, offset) {
  g.live++;
  if (set) set.add(src);
  src.onended = () => {
    g.live--;
    if (set) set.delete(src);
    for (let i = 0; i < nodes.length; i++) {
      try {
        nodes[i].disconnect();
      } catch (e) {
        // already gone
      }
    }
  };
  if (offset === undefined) src.start(t0);
  else src.start(t0, offset);
  src.stop(t1);
}

// One voice:  source -> tremolo -> filters -> loudness -> dest (and the echo send)
//   t, dur   start time and length in seconds
//   src      'noise', an oscillator type or a name from WAVES; default sine
//   f        frequency: a number or [offset, hz] points; k multiplies all of it
//   vol      peak level
//   env      loudness as [offset, level] points ending at [dur, 0]; without it the note
//            is plucked: attack a (default 8 ms), then a natural decay over dur
//   fx       one filter or a list: { type, f (number or points), q }
//   am       tremolo { rate (number or points), depth 0..1 }
//   vib      pitch wobble { rate, depth in Hz }
//   send     a second destination (the echo)
//   set      a Set that holds the source while it lives (music: so it can be stopped)
function voice(g, dest, o) {
  if (g.live >= (o.set ? g.capMusic : g.cap)) return;
  const ctx = g.ctx;
  const t = o.t;
  const dur = o.dur;
  const amp = ctx.createGain();
  const chain = [amp];
  amp.gain.value = 0;
  if (o.env) line(amp.gain, t, o.env, o.vol);
  else pluckEnv(amp.gain, t, dur, o.vol, o.a);
  amp.connect(dest);
  if (o.send) amp.connect(o.send);
  let input = amp;
  if (o.fx) {
    const list = Array.isArray(o.fx) ? o.fx : [o.fx];
    for (let i = list.length - 1; i >= 0; i--) {
      const filter = ctx.createBiquadFilter();
      filter.type = list[i].type || 'lowpass';
      filter.Q.value = list[i].q === undefined ? 0.7 : list[i].q;
      glide(filter.frequency, t, list[i].f, 1);
      filter.connect(input);
      chain.push(filter);
      input = filter;
    }
  }
  const end = t + dur + 0.04;
  const extra = [];
  if (o.am) {
    const trem = ctx.createGain();
    const depth = ctx.createGain();
    const lfo = ctx.createOscillator();
    trem.gain.value = 1 - o.am.depth / 2;
    depth.gain.value = o.am.depth / 2;
    glide(lfo.frequency, t, o.am.rate, 1);
    lfo.connect(depth);
    depth.connect(trem.gain);
    trem.connect(input);
    chain.push(trem, depth);
    input = trem;
    extra.push(lfo);
  }
  let main;
  if (o.src === 'noise') {
    main = ctx.createBufferSource();
    main.buffer = noiseBuffer(g);
    main.loop = true;
  } else {
    main = ctx.createOscillator();
    setWave(g, main, o.src);
    glide(main.frequency, t, o.f, o.k || 1);
    if (o.vib) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = o.vib.rate;
      depth.gain.value = o.vib.depth;
      lfo.connect(depth);
      depth.connect(main.frequency);
      chain.push(depth);
      extra.push(lfo);
    }
  }
  main.connect(input);
  chain.push(main);
  // the main source takes the whole chain with it when it ends; they all end together
  launch(g, main, chain, t, end, o.set, o.src === 'noise' ? Math.random() * 1.5 : undefined);
  for (let i = 0; i < extra.length; i++) launch(g, extra[i], [extra[i]], t, end, o.set);
}

// Several short notes on one oscillator, for runs of tiny blips.
//   notes    [[offset, hz, length, level, hz at the end (optional)], ...], not overlapping
function seq(g, dest, o) {
  if (g.live >= g.cap) return;
  const ctx = g.ctx;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const chain = [amp, osc];
  const a = o.a === undefined ? 0.006 : o.a;
  setWave(g, osc, o.src);
  osc.frequency.value = o.notes[0][1];
  amp.gain.value = 0;
  let end = 0;
  for (let i = 0; i < o.notes.length; i++) {
    const n = o.notes[i];
    const t0 = o.t + n[0];
    const t1 = t0 + n[2];
    osc.frequency.setValueAtTime(n[1], t0);
    if (n[4]) osc.frequency.exponentialRampToValueAtTime(n[4], t1);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(n[3], t0 + Math.min(a, n[2] * 0.4));
    amp.gain.exponentialRampToValueAtTime(n[3] * 0.01, t1);
    amp.gain.linearRampToValueAtTime(0, t1 + 0.012);
    end = t1 + 0.012;
  }
  if (o.fx) {
    const filter = ctx.createBiquadFilter();
    filter.type = o.fx.type || 'lowpass';
    filter.Q.value = o.fx.q === undefined ? 0.7 : o.fx.q;
    filter.frequency.value = o.fx.f;
    osc.connect(filter);
    filter.connect(amp);
    chain.push(filter);
  } else {
    osc.connect(amp);
  }
  amp.connect(dest);
  if (o.send) amp.connect(o.send);
  launch(g, osc, chain, o.t + o.notes[0][0], end + 0.03);
}

// Loudness contour for something soft landing on something: quick, then a rounded tail.
const thud = (dur) => [[0, 0], [0.005, 1], [dur * 0.4, 0.4], [dur, 0]];

// A soft mallet on wood: the note, and a short high partial for the knock.
function mallet(g, t, f, vol, dur, echo) {
  voice(g, g.sfx, { t, dur, f, vol, a: 0.007, send: echo ? g.sfxSend : null });
  voice(g, g.sfx, { t, dur: 0.07, f: f * 4, vol: vol * 0.2, a: 0.004 });
}

// A phrase on soft mallets: [[hz, offset, length], ...], at least 80 ms apart. The
// knocks of all its notes share one oscillator.
function phrase(g, t, notes, vol) {
  const knocks = [];
  for (let i = 0; i < notes.length; i++) {
    voice(g, g.sfx, { t: t + notes[i][1], dur: notes[i][2], f: notes[i][0], vol, a: 0.007, send: g.sfxSend });
    if (notes[i][0] * 4 < 6500) knocks.push([notes[i][1], notes[i][0] * 4, 0.06, vol * 0.2]);
  }
  if (knocks.length) seq(g, g.sfx, { t, a: 0.004, notes: knocks });
}

// A small warm bell: the note, its octave, and optionally a bell-like partial.
function chime(g, t, f, vol, dur, echo, partial) {
  voice(g, g.sfx, { t, dur, f, vol, a: 0.008, send: echo ? g.sfxSend : null });
  voice(g, g.sfx, { t, dur: dur * 0.55, f: f * 2, vol: vol * 0.2, a: 0.008 });
  if (partial) voice(g, g.sfx, { t, dur: dur * 0.3, f: f * partial, vol: vol * 0.07, a: 0.006 });
}

// ---------------------------------------------------------------- the cat

// Three small mews: pitch, mouth (formant) and loudness contours.
const MEWS = [
  { // "mew": up and gently down
    dur: 0.34,
    f: [[0, 640], [0.1, 860], [0.34, 690]],
    formant: [[0, 1100], [0.11, 1900], [0.34, 1250]],
    env: [[0, 0], [0.05, 1], [0.2, 0.85], [0.34, 0]],
  },
  { // "mrrp?": a short chirrup going up, with a little roll in it
    dur: 0.27,
    f: [[0, 520], [0.09, 570], [0.27, 900]],
    formant: [[0, 950], [0.27, 2000]],
    env: [[0, 0], [0.05, 0.8], [0.18, 1], [0.27, 0]],
    am: { rate: 27, depth: 0.45 },
  },
  { // "mee-ow": a little longer, the end falling
    dur: 0.5,
    f: [[0, 700], [0.12, 900], [0.3, 790], [0.5, 580]],
    formant: [[0, 1200], [0.14, 2100], [0.5, 950]],
    env: [[0, 0], [0.06, 1], [0.3, 0.8], [0.5, 0]],
  },
];

function mew(g, t, variant, vol, k) {
  const m = MEWS[variant];
  voice(g, g.sfx, {
    t, dur: m.dur, src: 'cat', f: m.f, k, env: m.env, vol,
    fx: [{ type: 'bandpass', f: m.formant, q: 1.3 }, { f: 3000, q: 0.5 }],
    am: m.am, vib: { rate: 5.5, depth: 7 },
  });
}

function stepOf(opts, max) {
  const s = opts && Number.isFinite(Number(opts.step)) ? Math.floor(Number(opts.step)) : 0;
  return clamp(s, 0, max);
}

// ---------------------------------------------------------------- effects

// Each effect: (g, t, opts) -> schedules its voices on g.sfx starting at time t.
const SFX = {
  // UI button: a soft paper tick.
  tap(g, t) {
    voice(g, g.sfx, { t, dur: 0.035, src: 'noise', vol: 0.4, a: 0.003, fx: { type: 'bandpass', f: 2400, q: 1.1 } });
    voice(g, g.sfx, { t, dur: 0.05, f: [[0, 820], [0.03, 560]], vol: 0.06, a: 0.003 });
  },

  // A panel slides open: paper swishing upwards.
  open(g, t) {
    voice(g, g.sfx, {
      t, dur: 0.24, src: 'noise', env: [[0, 0], [0.09, 1], [0.24, 0]], vol: 0.3,
      fx: { type: 'bandpass', f: [[0, 600], [0.22, 2600]], q: 1.2 },
    });
  },

  // ... and closed: the same swish going down.
  close(g, t) {
    voice(g, g.sfx, {
      t, dur: 0.22, src: 'noise', env: [[0, 0], [0.05, 1], [0.22, 0]], vol: 0.28,
      fx: { type: 'bandpass', f: [[0, 2400], [0.2, 550]], q: 1.2 },
    });
  },

  // A page of the book turns: two soft strokes of paper and a little flick.
  page(g, t) {
    voice(g, g.sfx, {
      t, dur: 0.36, src: 'noise', env: [[0, 0], [0.06, 0.75], [0.13, 0.4], [0.21, 1], [0.36, 0]], vol: 0.19,
      fx: { type: 'bandpass', f: [[0, 1100], [0.2, 3400], [0.36, 2000]], q: 0.9 },
    });
    voice(g, g.sfx, { t: t + 0.3, dur: 0.04, src: 'noise', vol: 0.12, a: 0.004, fx: { type: 'bandpass', f: 2800, q: 1 } });
  },

  // A pea goes into the ground: a soft pat of soil and a tiny pluck (opts.step: higher).
  plant(g, t, opts) {
    voice(g, g.sfx, { t, dur: 0.13, src: 'triangle', f: [[0, 230], [0.1, 105]], env: thud(0.13), vol: 0.18, fx: { f: 700 } });
    voice(g, g.sfx, { t, dur: 0.09, src: 'noise', env: [[0, 0], [0.006, 1], [0.09, 0]], vol: 0.18, fx: { f: 900 } });
    mallet(g, t + 0.08, PEA[Math.min(PEA.length - 1, 2 + stepOf(opts, 12))], 0.08, 0.28);
  },

  // Watering: a gentle trickle with a few bubbles in it.
  water(g, t) {
    voice(g, g.sfx, {
      t, dur: 0.62, src: 'noise', env: [[0, 0], [0.12, 1], [0.4, 0.8], [0.62, 0]], vol: 0.2,
      fx: { type: 'bandpass', f: [[0, 1700], [0.3, 2500], [0.62, 1900]], q: 1.4 },
    });
    const notes = [];
    for (let off = 0.03; off < 0.52; off += 0.062 + Math.random() * 0.03) {
      const f = 700 + Math.random() * 800;
      notes.push([off, f, 0.04 + Math.random() * 0.015, 0.045, f * 1.35]);
    }
    seq(g, g.sfx, { t, notes });
  },

  // The pump fills the watering can: two soft glugs.
  refill(g, t) {
    for (let i = 0; i < 2; i++) {
      const t0 = t + i * 0.24;
      const f0 = 300 * (1 + i * 0.12);
      voice(g, g.sfx, {
        t: t0, dur: 0.15, src: 'warm', f: [[0, f0], [0.11, f0 * 0.58]],
        env: [[0, 0], [0.012, 1], [0.06, 0.6], [0.15, 0]], vol: 0.095, fx: { f: 900 },
      });
      voice(g, g.sfx, { t: t0 + 0.02, dur: 0.1, src: 'noise', env: [[0, 0], [0.02, 1], [0.1, 0]], vol: 0.06, fx: { f: 1400 } });
    }
  },

  // A plant grows a step: a tiny rising blip. Very quiet, it plays often.
  grow(g, t) {
    seq(g, g.sfx, { t, a: 0.008, notes: [[0, N('F#5'), 0.08, 0.035], [0.095, N('A5'), 0.12, 0.035]] });
  },

  // A plant is ripe: a small warm bell.
  ready(g, t) {
    chime(g, t, N('A5'), 0.12, 0.9, true, 3.01);
  },

  // Picking a pod: leaves rustle, a soft pluck (opts.step: higher).
  harvest(g, t, opts) {
    const f = PEA[stepOf(opts, 12)];
    voice(g, g.sfx, {
      t, dur: 0.22, src: 'noise', env: [[0, 0], [0.03, 0.9], [0.09, 0.4], [0.14, 0.8], [0.22, 0]], vol: 0.17,
      fx: { type: 'bandpass', f: [[0, 2600], [0.22, 3800]], q: 0.8 },
    });
    voice(g, g.sfx, { t: t + 0.05, dur: 0.2, src: 'triangle', f: [[0, f * 1.18], [0.035, f]], vol: 0.12, a: 0.005, fx: { f: 2200 } });
  },

  // A pod pops open: a dry little pop, never quite the same twice (opts.step: a little higher).
  pop(g, t, opts) {
    const k = (0.94 + Math.random() * 0.14) * Math.pow(2, stepOf(opts, 12) / 24);
    voice(g, g.sfx, { t, dur: 0.075, f: [[0, 520], [0.012, 1050], [0.06, 640]], k, vol: 0.16, a: 0.003 });
    voice(g, g.sfx, { t, dur: 0.022, src: 'noise', vol: 0.2, a: 0.003, fx: { type: 'bandpass', f: 1900, q: 1 } });
  },

  // One pea lands in the bowl: a round plink. opts.step walks up the scale.
  pea(g, t, opts) {
    const i = stepOf(opts, PEA.length - 1);
    mallet(g, t, PEA[i], i > 8 ? 0.11 : 0.135, 0.38);
    voice(g, g.sfx, { t, dur: 0.02, src: 'noise', vol: 0.08, a: 0.003, fx: { f: 1500 } });
  },

  // A lucky find: a sparkly little arpeggio.
  lucky(g, t) {
    const notes = ['D6', 'F#6', 'A6', 'D7'];
    for (let i = 0; i < notes.length; i++) {
      chime(g, t + i * 0.07, N(notes[i]), 0.075, i === 3 ? 0.55 : 0.3, true);
    }
  },

  // A cat purrs: breathing in and out, about 1.2 s. Cosy, not growly.
  purr(g, t) {
    const dur = 1.25;
    const env = [[0, 0], [0.18, 1], [0.5, 0.55], [0.66, 0.95], [1.0, 0.6], [dur, 0]];
    const rate = [[0, 22], [0.5, 26], [0.6, 21], [dur, 24]];
    voice(g, g.sfx, {
      t, dur, src: 'noise', env, vol: 0.42,
      fx: [{ type: 'bandpass', f: 420, q: 0.6 }, { f: 1000, q: 0.5 }], am: { rate, depth: 0.85 },
    });
    voice(g, g.sfx, {
      t, dur, src: 'warm', f: [[0, 98], [0.5, 104], [0.62, 92], [dur, 96]], env, vol: 0.07,
      fx: { f: 500 }, am: { rate, depth: 0.9 },
    });
  },

  // A small friendly mew, one of three.
  meow(g, t, opts) {
    const want = opts ? Number(opts.variant) : NaN;
    const variant = Number.isInteger(want) && want >= 0 && want < MEWS.length ? want : Math.floor(Math.random() * MEWS.length);
    mew(g, t, variant, 0.18, 0.92 + Math.random() * 0.14);
  },

  // A cat is happy: a warm two-note chime.
  heart(g, t) {
    chime(g, t, N('D5'), 0.105, 0.5, true);
    chime(g, t + 0.16, N('F#5'), 0.105, 0.65, true);
  },

  // A cat arrives with a wish: a chirrup and a small bell.
  order(g, t) {
    mew(g, t, 1, 0.2, 1.04);
    chime(g, t + 0.26, N('A5'), 0.09, 0.45, true);
    chime(g, t + 0.38, N('D6'), 0.085, 0.6, true);
  },

  // The wish is fulfilled: a happy three-note phrase.
  deliver(g, t) {
    phrase(g, t, [[N('F#5'), 0, 0.3], [N('A5'), 0.11, 0.3], [N('D6'), 0.22, 0.55]], 0.12);
  },

  // A new level: five notes on soft mallets, about 1.5 s.
  levelup(g, t) {
    phrase(g, t, [[N('D5'), 0, 0.35], [N('F#5'), 0.17, 0.35], [N('A5'), 0.34, 0.4], [N('B5'), 0.6, 0.35], [N('D6'), 0.82, 0.75]], 0.12);
    // the last note rings on its lower octave
    voice(g, g.sfx, { t: t + 0.82, dur: 0.75, f: N('D5'), vol: 0.05, a: 0.01 });
  },

  // A new pea variety: a rising phrase that ends in a shimmer, about 2 s.
  discover(g, t) {
    const run = ['A4', 'D5', 'F#5', 'A5', 'B5', 'D6', 'F#6', 'A6'];
    phrase(g, t, run.map((name, i) => [N(name), 0.14 * i - 0.004 * i * i, 0.35]), 0.1);
    const shimmer = [['F#6', 0.03, 8], ['A6', 0.035, 9.5], ['D7', 0.028, 11]];
    for (let i = 0; i < shimmer.length; i++) {
      voice(g, g.sfx, {
        t: t + 0.88, dur: 1.1, f: N(shimmer[i][0]), env: [[0, 0], [0.12, 1], [0.5, 0.6], [1.1, 0]],
        vol: shimmer[i][1], am: { rate: shimmer[i][2], depth: 0.6 }, send: g.sfxSend,
      });
    }
    voice(g, g.sfx, {
      t: t + 0.85, dur: 1.0, src: 'noise', env: [[0, 0], [0.15, 1], [1.0, 0]], vol: 0.02,
      fx: { type: 'highpass', f: 6000, q: 0.5 },
    });
  },

  // A wonder pea: a soft, mysterious sparkle (the raised fourth makes it strange and bright).
  wonder(g, t) {
    voice(g, g.sfx, { t, dur: 1.1, f: N('D5'), vol: 0.06, a: 0.02 });
    const notes = [['B5', 0], ['E6', 0.16], ['G#6', 0.3], ['C#7', 0.5]];
    for (let i = 0; i < notes.length; i++) {
      voice(g, g.sfx, {
        t: t + notes[i][1], dur: 0.75, f: N(notes[i][0]), env: [[0, 0], [0.015, 1], [0.2, 0.5], [0.75, 0]],
        vol: 0.07, am: { rate: 7 + i, depth: 0.5 }, send: g.sfxSend,
      });
    }
  },

  // A sticker goes into the book: a soft stamp, then a chime.
  sticker(g, t) {
    voice(g, g.sfx, { t, dur: 0.1, src: 'triangle', f: [[0, 280], [0.08, 130]], env: thud(0.1), vol: 0.17, fx: { f: 800 } });
    voice(g, g.sfx, { t, dur: 0.06, src: 'noise', vol: 0.15, a: 0.004, fx: { f: 1600 } });
    chime(g, t + 0.1, N('A5'), 0.085, 0.5, true);
    chime(g, t + 0.1, N('D6'), 0.075, 0.5, false);
  },

  // Something bought: a soft double plink, a little like coins.
  buy(g, t) {
    voice(g, g.sfx, { t, dur: 0.1, f: N('F#6'), vol: 0.1, a: 0.005 });
    voice(g, g.sfx, { t, dur: 0.05, f: N('F#6') * 2.4, vol: 0.018, a: 0.004 });
    voice(g, g.sfx, { t: t + 0.09, dur: 0.34, f: N('B6'), vol: 0.1, a: 0.005, send: g.sfxSend });
    voice(g, g.sfx, { t: t + 0.09, dur: 0.07, f: N('B6') * 2.4, vol: 0.016, a: 0.004 });
  },

  // An ornament is put down in the garden: a soft wooden thunk.
  place(g, t) {
    voice(g, g.sfx, { t, dur: 0.12, f: [[0, 340], [0.09, 170]], env: thud(0.12), vol: 0.16 });
    voice(g, g.sfx, { t, dur: 0.07, src: 'triangle', f: [[0, 560], [0.05, 300]], env: thud(0.07), vol: 0.075 });
    voice(g, g.sfx, { t, dur: 0.03, src: 'noise', vol: 0.22, a: 0.003, fx: { type: 'bandpass', f: 950, q: 2.5 } });
  },

  // A bee passes by: a gentle buzz that comes and goes, about 0.8 s.
  bee(g, t) {
    voice(g, g.sfx, {
      t, dur: 0.85, src: 'buzz', f: [[0, 205], [0.4, 222], [0.85, 186]],
      env: [[0, 0], [0.35, 1], [0.5, 0.9], [0.85, 0]], vol: 0.1,
      fx: { f: [[0, 700], [0.4, 1500], [0.85, 700]], q: 0.7 },
      am: { rate: 31, depth: 0.35 }, vib: { rate: 11, depth: 5 },
    });
  },

  // An animal is spotted: a bright but soft "a-ha".
  spot(g, t) {
    chime(g, t, N('A5'), 0.11, 0.14, false);
    chime(g, t + 0.1, N('D6'), 0.12, 0.45, true);
  },

  // The snail: a slow, comic slide down with a little curl at the end.
  snail(g, t) {
    voice(g, g.sfx, {
      t, dur: 0.56, src: 'warm', f: [[0, 247], [0.38, 147], [0.53, 165]],
      env: [[0, 0], [0.04, 1], [0.4, 0.8], [0.56, 0]], vol: 0.07, fx: { f: 900 }, vib: { rate: 6, depth: 3 },
    });
  },

  // Not possible right now: two soft low ticks. Never a buzzer.
  nope(g, t) {
    seq(g, g.sfx, { t, src: 'warm', a: 0.008, fx: { f: 800 }, notes: [[0, N('A3'), 0.07, 0.13], [0.12, N('G3'), 0.09, 0.13]] });
  },

  // A falling star: a slide downwards with sparkles trailing behind.
  star(g, t) {
    voice(g, g.sfx, {
      t, dur: 0.75, f: [[0, 2400], [0.7, 740]], env: [[0, 0], [0.05, 1], [0.5, 0.5], [0.75, 0]],
      vol: 0.05, am: { rate: 14, depth: 0.4 }, send: g.sfxSend,
    });
    seq(g, g.sfx, {
      t, send: g.sfxSend,
      notes: [[0.05, N('D7'), 0.1, 0.035], [0.17, N('B6'), 0.1, 0.035], [0.29, N('A6'), 0.1, 0.035], [0.41, N('F#6'), 0.12, 0.035], [0.55, N('D6'), 0.3, 0.04]],
    });
    voice(g, g.sfx, {
      t, dur: 0.7, src: 'noise', env: [[0, 0], [0.1, 1], [0.7, 0]], vol: 0.015,
      fx: { type: 'highpass', f: 5000, q: 0.5 },
    });
  },
};

// Shortest time between two of the same effect, in seconds (default 0.03).
const MIN_GAP = { grow: 0.12, purr: 0.6, meow: 0.15, order: 0.15, bee: 0.3, water: 0.15, tap: 0.04 };

// ---------------------------------------------------------------- ambience

// Rain: a band of soft noise that sways a little, and now and then a tiny drop.
function startRain(g, at) {
  const ctx = g.ctx;
  const src = ctx.createBufferSource();
  const hp = ctx.createBiquadFilter();
  const lp = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  src.buffer = noiseBuffer(g);
  src.loop = true;
  hp.type = 'highpass';
  hp.frequency.value = 600;
  hp.Q.value = 0.5;
  lp.type = 'lowpass';
  lp.frequency.value = 3600;
  lp.Q.value = 0.5;
  amp.gain.value = 0;
  amp.gain.setValueAtTime(0, at);
  amp.gain.setTargetAtTime(RAIN_VOL, at, 0.6); // there in about 2 s
  src.connect(hp);
  hp.connect(lp);
  lp.connect(amp);
  amp.connect(g.amb);
  g.live++;
  src.onended = () => {
    g.live--;
    for (const n of [src, hp, lp, amp]) {
      try {
        n.disconnect();
      } catch (e) {
        // already gone
      }
    }
  };
  src.start(at, Math.random());
  g.rain = { src, amp };
  g.nextDrop = at + 0.9;
  g.nextSway = at + 2.5;
}

function stopRain(g, at) {
  const rain = g.rain;
  if (!rain) return;
  g.rain = null;
  try {
    rain.amp.gain.cancelScheduledValues(at); // a sway that was still to come
    rain.amp.gain.setTargetAtTime(0, at, 0.5); // gone in about 2 s
    rain.src.stop(at + 2.6);
  } catch (e) {
    try {
      rain.amp.disconnect();
    } catch (e2) {
      // already gone
    }
  }
}

function rainDrop(g, t) {
  const f = 1300 + Math.random() * 1300;
  voice(g, g.amb, { t, dur: 0.07, f: [[0, f], [0.03, f * 1.25]], vol: 0.008 + Math.random() * 0.014, a: 0.004 });
}

// Two crickets, each with its own pitch, far away.
function cricket(g, t) {
  const f = Math.random() < 0.5 ? 3650 : 4150;
  const v = 0.007 + Math.random() * 0.006;
  const notes = [];
  const chirps = Math.random() < 0.4 ? 2 : 1;
  for (let c = 0; c < chirps; c++) {
    for (let i = 0; i < 3; i++) notes.push([c * 0.42 + i * 0.058, f, 0.036, v]);
  }
  seq(g, g.nightBus, { t, a: 0.01, notes });
}

// Schedules the rain drops, the sway of the rain and the crickets up to `until`.
function pumpAmbience(g, now, until, rain, night) {
  if (rain && g.rain) {
    if (g.nextDrop < now) g.nextDrop = now + 0.02;
    while (g.nextDrop < until) {
      rainDrop(g, g.nextDrop);
      g.nextDrop += 0.15 - Math.log(1 - Math.random() * 0.98) * 0.45;
    }
    if (g.nextSway < until) {
      g.rain.amp.gain.setTargetAtTime(RAIN_VOL * (0.8 + Math.random() * 0.35), Math.max(now, g.nextSway), 0.8);
      g.nextSway = Math.max(now, g.nextSway) + 1.5 + Math.random() * 2;
    }
  }
  if (night) {
    if (g.nextChirp < now) g.nextChirp = now + 0.02;
    while (g.nextChirp < until) {
      cricket(g, g.nextChirp);
      g.nextChirp += 1.6 + Math.random() * 3.4;
    }
  }
}

function setNightMood(g, on, at) {
  g.nightBus.gain.setTargetAtTime(on ? 1 : 0, at, 0.9); // about 3 s
  g.tone.frequency.setTargetAtTime(on ? TONE_NIGHT : TONE_DAY, at, 0.9);
  if (on) g.nextChirp = at + 1.5 + Math.random() * 1.5;
}

// ---------------------------------------------------------------- music
//
// An endless piece that writes itself, 80 beats a minute, in D major (now and then it
// wanders to G major and comes home). Short mallet notes only; half of the bars are air.
//
//   section   four bars with one chord each, from a handful of gentle progressions
//             (I, I over its third, IV, V, V with a fourth: major colours only)
//   melody    pentatonic, so it never rubs against a chord. Each section plays one or
//             two little motifs (a rhythm cell and a contour) in a form like "A-a-":
//             motif, rest, the motif varied, rest. A motif stays for a few sections, then
//             a new one comes. Phrases begin on a note of the chord and end at home.
//   bass      the root on the first beat, sometimes the fifth on the third
//   texture   melody alone, melody over a quiet broken chord, or just the broken chord
//             with a single high note: decided per section, steered by a slowly
//             wandering "energy"
//   timbre    marimba, kalimba or music box, per section
//   night     half-time cells, fewer phrases, an octave lower, softer knocks
//
// The composer only fills a queue of notes for the coming bar (plain numbers, no audio
// nodes). The scheduler takes from that queue what starts within the next half second.

const BPM = 80;
const STEP = 60 / BPM / 2; // an eighth note
const BAR = STEP * 8;
const ECHO_TIME = STEP * 1.5; // dotted eighth

const PENT = [0, 2, 4, 7, 9];
const pentMidi = (root, i) => root + 12 * Math.floor(i / 5) + PENT[mod(i, 5)];

// Semitones above the tonic. strong: the chord's notes that are in the pentatonic scale.
const CHORDS = {
  I: { bass: 0, b2: 7, arp: [0, 4, 7, 12], strong: [0, 4, 7] },
  I6: { bass: 4, b2: 7, arp: [4, 7, 12, 16], strong: [0, 4, 7] },
  IV: { bass: 5, b2: 0, arp: [5, 9, 12, 17], strong: [9, 0] },
  V: { bass: 7, b2: 2, arp: [7, 11, 14, 19], strong: [7, 2] },
  Vs: { bass: 7, b2: 2, arp: [7, 12, 14, 19], strong: [7, 2, 0] },
};

const PROGS = [
  ['I', 'IV', 'I', 'V'],
  ['I', 'I6', 'IV', 'V'],
  ['IV', 'I', 'V', 'I'],
  ['I', 'V', 'IV', 'I'],
  ['I', 'IV', 'V', 'I'],
  ['IV', 'V', 'I', 'I6'],
  ['I', 'I', 'IV', 'IV'],
  ['I', 'Vs', 'IV', 'I'],
  ['I6', 'IV', 'Vs', 'I'],
  ['IV', 'I', 'IV', 'V'],
];

// Per bar: A, B a motif; a, b the motif varied; e an echo of the last notes, high up; - air.
const FORMS_LOW = ['A---', '-A--', 'A-a-', 'A--e', 'A-e-'];
const FORMS_MID = ['A-a-', 'A-B-', 'A-ae', '-A-b', 'AB--', 'A-b-', 'A-a-'];
const FORMS_HIGH = ['AB-a', 'Aab-', 'A-aB', 'ABa-', 'Aa-b'];
const FORMS_NIGHT = ['A---', '--A-', 'A-e-', 'A-a-', '-A--', 'A--e'];

// Rhythm cells: on which eighths of the bar a note starts.
const CELLS_CALM = [[0, 2, 4], [0, 3, 4], [0, 4], [0, 3, 6], [2, 4, 6], [0, 2, 3, 4], [0, 6], [4, 5, 6], [0, 2, 4, 6]];
const CELLS_BUSY = [[0, 2, 3, 4], [0, 1, 2, 4], [0, 2, 4, 6], [0, 1, 2, 3, 4], [0, 2, 3, 4, 6], [0, 3, 4, 6], [0, 2, 4, 5, 6]];
const CELLS_NIGHT = [[0, 4], [0], [0, 2, 4], [0, 6], [0, 4, 6], [4]];

// Contours, in scale steps from the first note. lift: where the first note sits
// around the middle of the register.
const SHAPES = [
  { lift: -1, at: (i) => i }, // up
  { lift: 2, at: (i) => -i }, // down
  { lift: 0, at: (i, n) => { const mid = Math.ceil((n - 1) / 2); return i <= mid ? i : 2 * mid - i; } }, // arch
  { lift: 1, at: (i, n) => { const mid = Math.ceil((n - 1) / 2); return -(i <= mid ? i : 2 * mid - i); } }, // valley
  { lift: -1, at: (i) => (i >> 1) + (i % 2) * 2 }, // skipping up
  { lift: 2, at: (i) => -((i >> 1) + (i % 2) * 2) }, // skipping down
  // the same note, then a step; longer cells rock around their first note instead
  { lift: 0, at: (i, n) => (n > 3 ? [0, 0, 1, 0, -1][i % 5] : i === n - 1 && n > 1 ? 1 : 0) },
];

const ARP_PATS = [[0, 2, 4, 6], [1, 3, 5], [0, 3, 6], [2, 4, 6], [0, 2, 4], [2, 3, 6], [0, 4]];
const ARP_PATS_NIGHT = [[0, 4], [2], [0], [4]];
const ARP_SHAPES = [[0, 1, 2, 1], [0, 2, 1, 2], [0, 1, 2, 3], [2, 1, 0, 1], [0, 2, 3, 2]];

// Melody voices: the partial that makes the knock (ratio, level, length), how long the
// note rings, its level and attack.
const TIMBRES = {
  mallet: { src: null, ratio: 4, part: 0.2, tick: 0.08, ring: 1, vol: 1, a: 0.007 },
  kalimba: { src: 'warm', ratio: 5.4, part: 0.13, tick: 0.05, ring: 1.15, vol: 0.9, a: 0.006 },
  box: { src: null, ratio: 2, part: 0.28, tick: 0.45, ring: 1.4, vol: 0.7, a: 0.005 },
};

function mulberry32(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r, list) => list[Math.floor(r() * list.length)];

// The scale step closest to a pitch, optionally only among the given notes of the scale.
function degNear(root, midi, pcs) {
  const i0 = Math.round(((midi - root) / 12) * 5);
  let best = i0;
  let bestD = 1e9;
  for (let i = i0 - 5; i <= i0 + 5; i++) {
    if (pcs && pcs.indexOf(PENT[mod(i, 5)]) < 0) continue;
    const d = Math.abs(pentMidi(root, i) - midi);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

function foldMidi(midi, lo, hi) {
  while (midi > hi) midi -= 12;
  while (midi < lo) midi += 12;
  return midi;
}

// One running piece: its own fade bus and echo send, and the composer's memory.
function makeSession(g, t0, seed) {
  const ctx = g.ctx;
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.setValueAtTime(0, t0);
  bus.gain.setTargetAtTime(1, t0, 0.4);
  bus.connect(g.tone);
  const send = ctx.createGain();
  send.gain.value = MUSIC_ECHO;
  send.connect(g.delay);
  const m = makeComposer(t0, seed);
  m.bus = bus;
  m.send = send;
  m.live = new Set();
  return m;
}

// The composer's memory. Same seed, same piece.
function makeComposer(t0, seed) {
  const rnd = mulberry32(seed);
  return {
    rnd, queue: [], nextBar: t0, bar: 0,
    root: 62, keyLeft: 6 + Math.floor(rnd() * 5), energy: 0.5,
    prog: PROGS[0], form: 'A-a-', texture: 'mel', timbre: 'mallet', centre: 78,
    A: null, B: null, ageA: 0, arpPat: ARP_PATS[0], arpShape: ARP_SHAPES[0], last: [], wasAir: true,
  };
}

function makeMotif(m, night) {
  const r = m.rnd;
  const cell = pick(r, night ? CELLS_NIGHT : m.energy > 0.6 ? CELLS_BUSY : CELLS_CALM);
  const shape = pick(r, SHAPES);
  const rel = [];
  for (let i = 0; i < cell.length; i++) rel.push(shape.at(i, cell.length));
  if (cell.length > 2 && r() < 0.3) rel[1 + Math.floor(r() * (cell.length - 1))] += r() < 0.5 ? 1 : -1;
  return { cell, rel, lift: shape.lift };
}

function newSection(m, night) {
  const r = m.rnd;
  // the key: mostly D, now and then a while in G (the effects fit both)
  if (--m.keyLeft <= 0) {
    if (m.root === 62) {
      m.root = 67;
      m.keyLeft = 3 + Math.floor(r() * 3);
    } else {
      m.root = 62;
      m.keyLeft = 6 + Math.floor(r() * 5);
    }
  }
  m.energy = clamp(m.energy + (r() - 0.5) * 0.5, 0, 1);
  let prog = pick(r, PROGS);
  if (prog === m.prog) prog = pick(r, PROGS);
  m.prog = prog;
  // texture
  const x = r();
  if (!m.wasAir && x < 0.11) m.texture = 'air';
  else if (x < (night ? 0.4 : 0.45 + m.energy * 0.2)) m.texture = 'arp';
  else m.texture = 'mel';
  m.wasAir = m.texture === 'air';
  m.arpPat = pick(r, night ? ARP_PATS_NIGHT : ARP_PATS);
  m.arpShape = pick(r, ARP_SHAPES);
  // form
  if (m.texture === 'air') m.form = '----';
  else if (night) m.form = pick(r, FORMS_NIGHT);
  else m.form = pick(r, m.energy < 0.35 ? FORMS_LOW : m.energy > 0.7 ? FORMS_HIGH : FORMS_MID);
  // voice and register
  const y = r();
  if (night) m.timbre = y < 0.6 ? 'mallet' : 'kalimba';
  else m.timbre = y < 0.45 ? 'mallet' : y < 0.8 ? 'kalimba' : 'box';
  m.centre = clamp(m.centre + Math.round((r() - 0.5) * 8), 74, 83);
  // motifs: the first one stays for a while, the second is new every time
  if (!m.A || m.ageA >= 3 || r() < 0.45 || m.A.night !== night) {
    m.A = makeMotif(m, night);
    m.A.night = night;
    m.ageA = 0;
  } else {
    m.ageA++;
  }
  m.B = makeMotif(m, night);
}

// A motif on a chord: scale steps for each of its notes, inside the register lo..hi.
function realise(m, motif, chord, varied, ending, centre, lo, hi) {
  const r = m.rnd;
  const start = degNear(m.root, centre + motif.lift * 2.4, chord.strong);
  let degs = motif.rel.map((d) => start + d);
  let cell = motif.cell;
  if (varied) {
    const v = r();
    if (v < 0.3) {
      degs[degs.length - 1] += r() < 0.5 ? 1 : -1;
    } else if (v < 0.5 && degs.length > 2) {
      degs = degs.slice(0, -1);
      cell = cell.slice(0, -1);
    } else if (v < 0.7) {
      const up = pentMidi(m.root, start) < (lo + hi) / 2;
      degs = degs.map((d) => d + (up ? 5 : -5));
    } else if (v < 0.85 && degs.length > 2) {
      degs = degs.slice().reverse();
    }
  }
  if (ending) {
    const i = degs.length - 1;
    degs[i] = degNear(m.root, pentMidi(m.root, degs[i]), chord.strong);
  }
  // move the whole phrase by octaves into the register, then any stray note by itself
  let top = -1e9;
  let bottom = 1e9;
  for (const d of degs) {
    top = Math.max(top, pentMidi(m.root, d));
    bottom = Math.min(bottom, pentMidi(m.root, d));
  }
  let shift = 0;
  while (top + shift * 12 > hi) shift--;
  while (bottom + shift * 12 < lo) shift++;
  const out = [];
  for (let i = 0; i < degs.length; i++) {
    let d = degs[i] + shift * 5;
    while (pentMidi(m.root, d) > hi) d -= 5;
    while (pentMidi(m.root, d) < lo) d += 5;
    out.push({ step: cell[i], deg: d });
  }
  return out;
}

// Writes the next bar into the queue.
function composeBar(m, night) {
  const r = m.rnd;
  const b = m.bar % 4;
  if (b === 0) newSection(m, night);
  const t0 = m.nextBar;
  const chord = CHORDS[m.prog[b]];
  const evs = [];
  const add = (kind, step, midi, vel, dur, tim) => {
    evs.push({ t: t0 + step * STEP + r() * 0.008, kind, f: hz(midi), vel, dur, tim, night });
  };

  // bass
  const root = foldMidi(m.root + chord.bass, 48, 59);
  if (!(night && b % 2 === 1 && r() < 0.5)) add('bass', 0, root, 1, night ? 1.5 : 1.1);
  if (!night && r() < 0.2 + m.energy * 0.35) {
    add('bass', 4, r() < 0.6 ? foldMidi(m.root + chord.b2, 50, 62) : root, 0.7, 0.9);
  }
  if (!night && m.energy > 0.5 && r() < 0.2) add('bass', 6, root, 0.55, 0.5);

  // broken chord
  if ((m.texture === 'arp' || m.texture === 'air') && (!night || r() < 0.6)) {
    let base = m.root + chord.arp[0];
    if (base > 66) base -= 12;
    for (let i = 0; i < m.arpPat.length; i++) {
      const tone = chord.arp[m.arpShape[i % m.arpShape.length]] - chord.arp[0];
      add('arp', m.arpPat[i], base + tone, (m.arpPat[i] === 0 ? 1 : 0.85) * (0.85 + r() * 0.15), night ? 1.0 : 0.7);
    }
  }

  // melody
  const what = m.form[b];
  const box = m.timbre === 'box';
  const lo = night ? 62 : box ? 74 : 69;
  const hi = night ? 81 : box ? 93 : 90;
  const centre = m.centre + (night ? -9 : box ? 5 : 0);
  if (what === 'A' || what === 'a' || what === 'B' || what === 'b') {
    const motif = what === 'A' || what === 'a' ? m.A : m.B;
    const notes = realise(m, motif, chord, what === 'a' || what === 'b', b === 3 || m.form[b + 1] === '-', centre, lo, hi);
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      const gap = (i + 1 < notes.length ? notes[i + 1].step : n.step + 4) - n.step;
      const accent = n.step % 4 === 0 ? 1 : n.step % 2 === 0 ? 0.85 : 0.75;
      const dur = Math.min(1.3, 0.42 + 0.16 * gap) * (night ? 1.35 : 1);
      add('mel', n.step, pentMidi(m.root, n.deg), accent * (0.9 + r() * 0.2) * (i === notes.length - 1 ? 0.92 : 1), dur, m.timbre);
    }
    m.last = notes.map((n) => n.deg);
  } else if (what === 'e' && m.last.length) {
    // the end of the phrase comes back once, high up and far away
    const tail = m.last.slice(-2);
    for (let i = 0; i < tail.length; i++) {
      let d = tail[i] + 5;
      while (pentMidi(m.root, d) > (night ? 86 : 93)) d -= 5;
      add('mel', tail.length === 1 ? 2 : 2 + i * 3, pentMidi(m.root, d), 0.55, 1.0, 'box');
    }
  } else if (m.texture === 'air' && (b === 1 || b === 3)) {
    const d = degNear(m.root, night ? 78 : 86, chord.strong);
    add('mel', b === 1 ? 4 : 2, pentMidi(m.root, d), 0.6, 1.1, 'box');
  }

  evs.sort((p, q) => p.t - q.t);
  for (let i = 0; i < evs.length; i++) m.queue.push(evs[i]);
  m.bar++;
  m.nextBar = t0 + BAR;
}

function playNote(g, m, ev) {
  // a small speaker loses the low notes: lift them a little, hold the high ones back
  const comp = clamp(Math.pow(560 / ev.f, 0.3), 0.75, 1.3);
  const soft = ev.night ? 0.85 : 1;
  if (ev.kind === 'bass') {
    voice(g, m.bus, { t: ev.t, dur: ev.dur, src: 'bass', f: ev.f, vol: BASS_VOL * ev.vel * soft, a: 0.014, set: m.live });
  } else if (ev.kind === 'arp') {
    voice(g, m.bus, { t: ev.t, dur: ev.dur, src: 'warm', f: ev.f, vol: ARP_VOL * ev.vel * comp, a: 0.009, send: m.send, set: m.live });
  } else {
    const tim = TIMBRES[ev.tim] || TIMBRES.mallet;
    const vol = MEL_VOL * tim.vol * ev.vel * comp * soft;
    voice(g, m.bus, { t: ev.t, dur: ev.dur * tim.ring, src: tim.src, f: ev.f, vol, a: tim.a, send: m.send, set: m.live });
    const pf = ev.f * tim.ratio;
    if (pf < 6500) {
      voice(g, m.bus, { t: ev.t, dur: tim.tick, f: pf, vol: vol * tim.part * (ev.night ? 0.5 : 1), a: 0.004, set: m.live });
    }
  }
}

// Composes what is needed and starts every queued note that begins before `until`.
// now: the clock, to drop what is already late (left out when rendering offline).
function pumpMusic(g, m, until, night, now) {
  if (now !== undefined) {
    // after a long stall skip whole bars: the beat stays where it was
    while (m.nextBar < now - BAR) m.nextBar += BAR;
  }
  for (let guard = 0; guard < 2000 && m.nextBar < until; guard++) composeBar(m, night);
  while (m.queue.length && m.queue[0].t < until) {
    const ev = m.queue.shift();
    if (now !== undefined && ev.t < now + 0.005) continue;
    playNote(g, m, ev);
  }
}

function endSession(g, m, at) {
  try {
    m.bus.gain.setTargetAtTime(0, at, 0.15);
    m.send.gain.setTargetAtTime(0, at, 0.15);
  } catch (e) {
    // it is unplugged below anyway
  }
  setTimeout(() => {
    try {
      for (const src of Array.from(m.live)) src.stop();
      m.bus.disconnect();
      m.send.disconnect();
    } catch (e) {
      // already gone
    }
  }, 1000);
}

// ---------------------------------------------------------------- state

let graph = null; // built on the first unlock()
let unlocked = false;
let asleep = false; // suspend() was called
let sfxOn = true;
let musicOn = false;
let rainOn = false;
let nightOn = false;
let session = null; // the running piece
let timer = null;
let queuedAsleep = 0; // effects accepted while the context was not running yet
const lastSfx = {}; // name(:step) -> context time of the last trigger

const isHidden = () => hasDocument && document.visibilityState === 'hidden';

function wake() {
  if (!graph || asleep || isHidden()) return;
  const ctx = graph.ctx;
  if (ctx.state !== 'running' && ctx.state !== 'closed') {
    const p = ctx.resume();
    if (p && p.catch) p.catch(() => {});
  }
}

function sleep() {
  if (!graph) return;
  const ctx = graph.ctx;
  if (ctx.state === 'running') {
    const p = ctx.suspend();
    if (p && p.catch) p.catch(() => {});
  }
}

function tick() {
  const g = graph;
  if (!g) return;
  try {
    const now = g.ctx.currentTime;
    if (session) pumpMusic(g, session, now + AHEAD, nightOn, now);
    pumpAmbience(g, now, now + AHEAD, rainOn, nightOn);
  } catch (e) {
    // never let a scheduling problem reach the game
  }
}

// The timer runs only while there is something to schedule.
function syncTimer() {
  const need = unlocked && !asleep && !isHidden() && (session !== null || rainOn || nightOn);
  if (need && timer === null) {
    timer = setInterval(tick, TICK_MS);
  } else if (!need && timer !== null) {
    clearInterval(timer);
    timer = null;
  }
}

// Brings music, rain and night in line with what was asked for.
function sync() {
  const g = graph;
  if (!g || !unlocked) return;
  const now = g.ctx.currentTime;
  if (musicOn && !session) {
    session = makeSession(g, now + 0.15, (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) | 0);
  } else if (!musicOn && session) {
    endSession(g, session, now);
    session = null;
  }
  if (rainOn && !g.rain) startRain(g, now + 0.02);
  else if (!rainOn && g.rain) stopRain(g, now);
  if (g.night !== nightOn) {
    g.night = nightOn;
    setNightMood(g, nightOn, now);
  }
  syncTimer();
  if (timer !== null) tick();
}

// ---------------------------------------------------------------- public API

export const audio = {
  unlock() {
    try {
      if (!AC) return;
      // 'balanced': a slightly larger buffer than the smallest one, so that a slow
      // tablet does not crackle. The few extra milliseconds do not matter here.
      if (!graph) graph = buildGraph(new AC({ latencyHint: 'balanced' }));
      unlocked = true;
      wake();
      sync();
    } catch (e) {
      // no sound, but the game goes on
    }
  },

  setSfx(on) {
    sfxOn = !!on;
  },

  setMusic(on) {
    musicOn = !!on;
    try {
      sync();
    } catch (e) {
      // ignore
    }
  },

  setRain(on) {
    rainOn = !!on;
    try {
      sync();
    } catch (e) {
      // ignore
    }
  },

  setNight(on) {
    nightOn = !!on;
    try {
      sync();
    } catch (e) {
      // ignore
    }
  },

  sfx(name, opts) {
    try {
      if (!sfxOn || !graph || !unlocked || asleep || isHidden()) return;
      if (!Object.prototype.hasOwnProperty.call(SFX, name)) return;
      const ctx = graph.ctx;
      if (ctx.state === 'running') {
        queuedAsleep = 0;
      } else {
        // The context may still be waking up from unlock(): let a couple of effects
        // through, but do not pile up a burst for later.
        wake();
        if (++queuedAsleep > 2) return;
      }
      if (graph.live >= graph.cap) return;
      const now = ctx.currentTime;
      const key = opts && opts.step !== undefined ? name + ':' + opts.step : name;
      const gap = MIN_GAP[name] || 0.03;
      if (lastSfx[key] !== undefined && now >= lastSfx[key] && now - lastSfx[key] < gap) return;
      lastSfx[key] = now;
      SFX[name](graph, now + 0.01, opts || {});
    } catch (e) {
      // ignore
    }
  },

  // Page hidden: everything freezes where it is.
  suspend() {
    try {
      asleep = true;
      syncTimer();
      sleep();
    } catch (e) {
      // ignore
    }
  },

  // Page visible again: it carries on.
  resume() {
    try {
      asleep = false;
      if (!unlocked) return;
      wake();
      sync();
    } catch (e) {
      // ignore
    }
  },
};

// ---------------------------------------------------------------- dev only
// For dev/audio-test.html: the names, a few numbers, and rendering to a buffer to
// measure levels without ears. The game does not use this.

// what: { music, night, rain, seed, sfx: [{ t, name, opts }] } -> Promise of an AudioBuffer
function render(seconds, what) {
  if (!OAC) return Promise.reject(new Error('OfflineAudioContext is not available'));
  const rate = 44100;
  const ctx = new OAC(1, Math.ceil(rate * seconds), rate);
  const g = buildGraph(ctx);
  // everything is scheduled at once here, so "live" counts the whole render: no caps
  g.cap = Infinity;
  g.capMusic = Infinity;
  const w = what || {};
  if (w.night) {
    g.nightBus.gain.value = 1;
    g.tone.frequency.value = TONE_NIGHT;
    g.nextChirp = 0.5;
  }
  if (w.rain) startRain(g, 0);
  pumpAmbience(g, 0, seconds, !!w.rain, !!w.night);
  if (w.music) {
    const m = makeSession(g, 0.05, w.seed === undefined ? 1 : w.seed);
    pumpMusic(g, m, seconds, !!w.night);
  }
  for (const ev of w.sfx || []) {
    if (Object.prototype.hasOwnProperty.call(SFX, ev.name)) SFX[ev.name](g, (ev.t || 0) + 0.01, ev.opts || {});
  }
  return ctx.startRendering();
}

// Peak and loudness (RMS: whole buffer, and its loudest 100 ms) of a rendered buffer.
function measure(buffer) {
  const d = buffer.getChannelData(0);
  const win = Math.floor(buffer.sampleRate / 10);
  let peak = 0;
  let sum = 0;
  let wsum = 0;
  let wmax = 0;
  let windows = 0;
  let quiet = 0;
  for (let i = 0; i < d.length; i++) {
    const v = Math.abs(d[i]);
    if (v > peak) peak = v;
    sum += v * v;
    wsum += v * v;
    if ((i + 1) % win === 0) {
      if (wsum > wmax) wmax = wsum;
      windows++;
      if (Math.sqrt(wsum / win) < 0.002) quiet++;
      wsum = 0;
    }
  }
  const r3 = (x) => Math.round(x * 1000) / 1000;
  // air: the share of the time that is (nearly) silent
  return { peak: r3(peak), rms: r3(Math.sqrt(sum / d.length)), loud: r3(Math.sqrt(wmax / win)), air: r3(quiet / Math.max(1, windows)) };
}

export const audioDev = {
  names: Object.keys(SFX),
  barSeconds: BAR,
  render,
  measure,
  get ctx() {
    return graph ? graph.ctx : null;
  },
  // the last node before the speakers, to hang an analyser on
  get output() {
    return graph ? graph.out : null;
  },
  get state() {
    return graph ? graph.ctx.state : 'none';
  },
  get live() {
    return graph ? graph.live : 0;
  },
  get playing() {
    return session !== null;
  },
  get bar() {
    return session ? session.bar : 0;
  },
  get timer() {
    return timer !== null;
  },
  // what the composer would write: n bars as plain notes (no sound), to look at
  compose(bars, seed, night) {
    const m = makeComposer(0, seed === undefined ? 1 : seed);
    const info = [];
    for (let i = 0; i < bars; i++) {
      composeBar(m, !!night);
      if (i % 4 === 0) info.push({ bar: i, key: m.root === 62 ? 'D' : 'G', prog: m.prog.join(' '), form: m.form, texture: m.texture, timbre: m.timbre });
    }
    return { notes: m.queue, sections: info };
  },
};

// ---------------------------------------------------------------- page lifecycle

if (hasDocument && document.addEventListener) {
  // A tablet in a bag must be silent, also when the game forgets to say so.
  document.addEventListener('visibilitychange', () => {
    try {
      if (isHidden()) {
        syncTimer();
        sleep();
      } else if (unlocked && !asleep) {
        wake();
        sync();
      }
    } catch (e) {
      // ignore
    }
  });
}

if (hasWindow && window.addEventListener) {
  // Once the game has unlocked audio, any later touch also wakes a context that the
  // browser put to sleep (a call, a long pause, a failed resume).
  window.addEventListener('pointerdown', () => {
    if (unlocked) wake();
  }, { capture: true, passive: true });
}
