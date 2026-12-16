// A small look-ahead sequencer. Sound is entirely local, with no samples to fetch.
// Time is measured on the audio thread so frame rate doesn't affect the groove.
let ctx, output, band, hiss, timer;
let track = 'off', muted = false, paused = false, step = 0, next = 0;
const last = new Map();
const hz = n => 440 * 2 ** ((n - 69) / 12);

function envelope(when, length, volume, dest, attack, pan) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(volume, when + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, when + length);
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(dest);
  } else g.connect(dest);
  return g;
}

function tone(at, type, from, to, seconds, gain, dest = output, attack = .004, pan = 0) {
  const source = ctx.createOscillator();
  source.type = type;
  source.frequency.setValueAtTime(from, at);
  if (from !== to) source.frequency.exponentialRampToValueAtTime(to, at + seconds * .82);
  source.connect(envelope(at, seconds, gain, dest, attack, pan));
  source.start(at);
  source.stop(at + seconds + .01);
}

function noise(at, frequency, duration, volume, dest = output, mode = 'bandpass', pan = 0) {
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
  src.buffer = hiss;
  filter.type = mode;
  filter.frequency.setValueAtTime(frequency, at);
  filter.Q.value = .8;
  src.connect(filter).connect(envelope(at, duration, volume, dest, .004, pan));
  src.start(at, Math.random() * .5, duration);
}

function note(t, n, length, volume, type = 'triangle', pan = 0, attack = .008) {
  tone(t, type, hz(n), hz(n), length, volume, band, attack, pan);
}

function schedule() {
  if (!ctx || muted || paused || track === 'off') return;
  if (next < ctx.currentTime - .03) next = ctx.currentTime + .01;
  const unit = 15 / tempo[track];
  while (next < ctx.currentTime + .13) {
    if ((track === 'win' || track === 'lose') && step > 18) {
      clearInterval(timer);
      return;
    }
    playStep(track, step++, next, unit);
    next += unit;
  }
}

function sync() {
  if (!ctx) return;
  clearInterval(timer);
  output.gain.setTargetAtTime(muted || paused ? 0 : .72, ctx.currentTime, .012);
  if (!muted && !paused && track !== 'off') {
    timer = setInterval(schedule, 40);
    schedule();
  }
}

function newBand() {
  if (band) {
    const retired = band;
    retired.gain.setTargetAtTime(0, ctx.currentTime, .025);
    setTimeout(() => retired.disconnect(), 300);
  }
  band = ctx.createGain();
  band.gain.value = .69;
  band.connect(output);
  next = ctx.currentTime + .025;
}

export const audio = {
  voice,
  unlock() {
    if (!ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return;
      try {
        ctx = new Context();
        output = ctx.createGain();
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.ratio.value = 6;
        limiter.attack.value = .002;
        limiter.release.value = .16;
        output.connect(limiter).connect(ctx.destination);
        hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        newBand();
        sync();
      } catch {
        // If Web Audio is unavailable the game remains playable.
        ctx = undefined;
        return;
      }
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  },
  pause(flag) {
    if (paused !== flag) { paused = flag; sync(); }
  },
  mute(flag) {
    if (muted !== flag) { muted = flag; sync(); }
  },
  music(name) {
    if (track === name || (name !== 'off' && !Object.hasOwn(tempo, name))) return;
    track = name;
    step = 0;
    if (ctx) newBand();
    sync();
  },
  sfx(name, volume = 1) {
    if (!ctx || paused || muted || !(volume > 0)) return;
    const t = ctx.currentTime;
    if (t - (last.get(name) ?? -1) < (cooldowns[name] ?? .045)) return;
    last.set(name, t);
    const v = Math.min(1, volume);
    effect(name, t, v);
  },
};

// "Liquid Assets" • syncopated marimba, upright bass, offbeat keys and a tiny
// brass section. The board speeds up the band as the water starts to rise.
const tempo = { menu: 104, game: 112, intense: 138, win: 122, lose: 86 };
const changes = [
  [41, 57, 60, 64, 67], [38, 54, 60, 64, 69], [31, 58, 62, 65, 69], [36, 58, 62, 64, 69],
  [41, 57, 60, 64, 67], [34, 57, 62, 65, 69], [31, 58, 62, 65, 69], [36, 58, 61, 64, 67],
];
const highTide = [[38, 57, 60, 65, 69], [34, 57, 62, 65, 69], [31, 58, 62, 65, 69], [33, 55, 61, 64, 70]];
const verse = [
  [0, 69, 3, 72, 6, 76, 10, 79, 14, 76], [0, 78, 4, 76, 6, 74, 12, 72],
  [0, 70, 5, 69, 6, 67, 10, 62, 12, 65], [2, 64, 5, 65, 6, 67, 11, 72],
  [0, 69, 3, 72, 6, 76, 10, 77, 12, 79], [0, 81, 3, 77, 6, 74, 14, 72],
  [0, 70, 6, 69, 8, 67, 11, 65], [0, 64, 3, 67, 6, 70, 10, 67, 14, 64],
];

function marimba(t, n, v, pan) {
  note(t, n, .48, v, 'sine', pan, .003);
  note(t, n + 24, .085, v * .36, 'sine', pan, .002);
  note(t + .017, n + .1, .32, v * .4, 'triangle', -pan);
}

function playStep(mode, step, t, u) {
  if (mode === 'lose' || mode === 'win') {
    const notes = mode === 'win' ? [65, 69, 72, 69, 74, 76, 77, 81] : [65, 64, 62, 60, 57, 56, 53];
    const n = notes[step / 2];
    if (n) {
      marimba(t, n, .16, 0);
      note(t, n - 12, .51, .12);
      if (step % 4 === 0) note(t, n - 24, .84, .19);
    }
    return;
  }
  const alert = mode === 'intense', lobby = mode === 'menu';
  const bar = (step >> 4) % 32, row = bar % 8, s = step % 16;
  const part = bar >> 3;
  const chord = alert ? highTide[row % 4] : changes[row];
  if (s % 2) t += .14 * u;
  const root = chord[0];

  if (s === 0 || s === 8 || s === 6 || (alert && s === 14)) {
    const n = root + (s === 8 ? 7 : s === 6 ? 12 : 0);
    note(t, n, s === 6 ? u * 2.4 : .62, .225);
    note(t, n + 12, .18, .066, 'sine');
    noise(t, 690, .04, .11, band);
  }
  if (s === 0 || s === 8 || (alert && s % 4 === 0)) {
    tone(t, 'sine', 112, 52, .23, .23, band);
  }
  if (s === 4 || s === 12 || (s === 15 && row % 2)) {
    tone(t, 'triangle', 523, 313, .07, .081, band, .001, -.36);
    noise(t, 2100, .09, .17, band);
  }
  if (s % 2 === 0 || alert) noise(t, 6800, .093, s % 4 === 2 ? .069 : .038, band, 'highpass', .35);
  if (s === 2 || s === 10 || s === 14 && row % 2 || s === 5 && part === 2) {
    for (let k = 1; k < chord.length; k++) {
      const n = chord[k];
      note(t + .008 * k, n, .33, .054, 'triangle', -.35);
      note(t + .008 * k, n + 12, .14, .029, 'sine', .3);
    }
  }
  if (alert) {
    if (s % 2 === 0) marimba(t, chord[[1, 3, 2, 4, 3, 1, 4, 2][s / 2]] + (row % 2 ? 12 : 0), .11, .26);
    if ([0, 3, 6].includes(s) && row % 2) {
      note(t, chord[4], .36, .05, 'sawtooth', .12, .035);
      note(t, chord[2], .32, .09, 'triangle', -.14, .023);
    }
    return;
  }
  if (part === 1 || part === 3 && !lobby) {
    if ([0, 6, 10, 13].includes(s)) {
      const n = chord[(Math.floor(s / 4) + row) % 4 + 1] + (part === 1 ? 12 : 0);
      marimba(t, n, .099, .25);
    }
  } else {
    const phrase = verse[row];
    for (let i = 0; i < phrase.length; i += 2) {
      if (s !== phrase[i]) continue;
      const n = phrase[i + 1];
      marimba(t, n, .124, .21);
      if (part === 2 || lobby && row % 2 === 0) {
        note(t + .016, n - 12, .37, .048, 'square', -.07, .036);
        note(t, n + .09, .32, .079, 'triangle', -.28, .04);
      }
    }
  }
}

const cooldowns = { step: .118, boom: .087, hit: .065, splash: .123, hover: .09 };
function effect(name, t, v) {
  const pitch = .91 + .18 * Math.random();
  const sweep = (a, b, d, g, wave = 'sine', dt = 0) => tone(t + dt, wave, a, b, d, g * v);
  const chime = (keys, gap = .071, amp = .155) => keys.forEach((key, i) => {
    const f = hz(key);
    sweep(f, f, .35, amp, 'triangle', gap * i);
    sweep(f * 3, f * 3, .11, amp * .31, 'sine', gap * i);
  });
  const click = (dt, f, g) => {
    sweep(f, f * .62, .057, g, 'triangle', dt);
    noise(t + dt, 1900, .064, g * v);
  };
  switch (name) {
    case 'hover': click(0, 940, .076); break;
    case 'click': click(0, 550, .18); click(.055, 820, .12); break;
    case 'select': sweep(580, 830, .084, .115, 'triangle'); break;
    case 'start': chime([65, 69, 72, 77, 81]); break;
    case 'turn': chime([72, 77], .088, .114); break;
    case 'step': click(0, 410 * pitch, .082); click(.067, 610 * pitch, .072); break;
    case 'jump': sweep(192, 742, .25, .138, 'triangle'); sweep(360, 940, .21, .044); break;
    case 'canopy':
      noise(t, 1250, .39, .23 * v);
      sweep(210, 77, .22, .17);
      chime([81, 88, 93], .05, .09);
      break;
    case 'land': sweep(145, 41, .18, .19); noise(t, 710, .124, .22 * v); break;
    case 'launch': noise(t, 2100, .32, .22 * v); sweep(425, 1260, .31, .092); break;
    case 'lob': sweep(157, 444, .34, .18, 'triangle'); noise(t, 680, .24, .21 * v); break;
    case 'split': [0, .038, .075].forEach((dt, i) => click(dt, 312 + 170 * i, .19)); break;
    case 'boom':
      sweep(153, 32, .81, .38);
      sweep(95, 29, .6, .24, 'triangle');
      noise(t, 410, .94, .81 * v, output, 'lowpass');
      noise(t, 1900, .48, .29 * v);
      for (let i = 0; i < 6; i++) click(.13 + Math.random() * .37, 300 + Math.random() * 800, .055);
      break;
    case 'hit':
      sweep(610 * pitch, 260, .21, .117, 'triangle');
      sweep(340 * pitch, 743, .085, .1, 'triangle', .043);
      break;
    case 'splash':
      noise(t, 1100, .76, .35 * v);
      noise(t + .04, 4250, .54, .24 * v);
      for (let i = 0; i < 8; i++) {
        const f = 230 + Math.random() * 570;
        sweep(f, f * 1.65, .115, .072, 'sine', i * .041);
      }
      break;
    case 'ko': sweep(610, 82, .72, .154, 'triangle'); break;
    case 'heal': chime([65, 72, 77, 81]); break;
    case 'tide':
      sweep(169, 178, .95, .13, 'sawtooth');
      sweep(252, 267, .91, .126, 'triangle', .09);
      noise(t, 540, 1.2, .28 * v);
      break;
    case 'tick': click(0, 1270, .189); break;
    case 'win': chime([77, 81, 84, 89], .078, .094); break;
    case 'lose': sweep(368, 134, .68, .156, 'triangle'); break;
  }
}

// Little nonverbal vocal performances. Each syllable runs one glottal source
// through the two resonances of a cartoon vowel. The six crabs have different
// pitches and speak at slightly different rates.
const personalities = [330, 268, 220, 187, 244, 385];
const vowels = [[720, 1280], [370, 2350], [470, 880], [530, 1720], [320, 1000]];
const lines = {
  talk:  [[0, 3, 1, 0], [4, 1, 2], [3, 2, 0, 1], [1, 0, 4]],
  ouch:  [[0, 4], [3, 0], [1, 0, 2]],
  happy: [[1, 0, 1], [0, 0, 0], [4, 1]],
  panic: [[2, 0, 1, 0], [1, 1, 1, 2], [0, 3, 1]],
};
function voice(id = 0, mood = 'talk') {
  if (!ctx || muted || paused) return;
  let t = ctx.currentTime;
  if (t - (last.get('voice') ?? -1) < .63) return;
  last.set('voice', t);
  const base = personalities[id] || 275;
  const phrases = lines[mood] || lines.talk;
  const syllables = phrases[Math.floor(Math.random() * phrases.length)];
  syllables.forEach((vowel, index) => {
    const final = index === syllables.length - 1;
    const duration = (.095 + .038 * Math.random() + (final ? .11 : 0)) * (mood === 'panic' ? .79 : 1);
    const f0 = base * (.94 + .18 * Math.random()) * (index % 2 ? 1.21 : 1);
    const pitch = mood === 'ouch' ? 1.55 : mood === 'happy' || mood === 'panic' ? 1.22 : 1;
    const end = final ? (mood === 'happy' ? 1.42 : .67) : index % 2 ? .82 : 1.35;
    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(f0 * pitch, t);
    voice.frequency.exponentialRampToValueAtTime(f0 * pitch * end, t + duration);
    const g = envelope(t, duration, .265, output, duration * .29, id < 3 ? -.12 : .12);
    vowels[vowel].forEach((frequency, i) => {
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = frequency * (1 + (base - 270) * .0009);
      formant.Q.value = i ? 5 : 2;
      voice.connect(formant).connect(g);
    });
    voice.start(t);
    voice.stop(t + duration);
    t += duration * (.91 + Math.random() * .23);
  });
}
