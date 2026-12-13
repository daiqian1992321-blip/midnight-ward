// The game calls unlock from a touch or key event so mobile browsers can start sound.
window.audio = (() => {
  let ctx, fx, score, noise, timer;
  let musicOn = false, soundOn = true, meadow = false;
  let beat = 0, next = 0, foot = 0;

  function bus(volume, dest) {
    const node = ctx.createGain();
    node.gain.value = volume;
    node.connect(dest);
    return node;
  }

  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || document.hidden) return;
    if (!ctx) {
      try { ctx = new Context(); } catch { return; }
      fx = bus(soundOn ? 1 : 0, ctx.destination);
      score = bus(musicOn ? 1 : 0, ctx.destination);
      // A short, muted reflection gives the flute a little space.
      const delay = ctx.createDelay();
      delay.delayTime.value = .235;
      const low = ctx.createBiquadFilter();
      low.frequency.value = 1500;
      score.connect(low).connect(delay);
      delay.connect(bus(.15, ctx.destination));
      delay.connect(bus(.22, low));
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .4), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (musicOn && !timer) start();
  }

  // All voices, including percussion, end on their own and use short fades.
  function voice(source, dest, t, length, volume, attack = .008, sustain = 0) {
    const node = bus(0, dest), env = node.gain;
    env.setValueAtTime(0, t);
    env.linearRampToValueAtTime(volume, t + attack);
    if (sustain) env.linearRampToValueAtTime(volume * .78, t + sustain);
    env.exponentialRampToValueAtTime(.00005, t + length);
    source.connect(node);
    source.start(t);
    source.stop(t + length + .01);
  }

  function tone(dest, t, hz, length, volume, type = 'sine', end = hz, attack, sustain) {
    const oscillator = ctx.createOscillator();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz, t);
    if (end !== hz) oscillator.frequency.exponentialRampToValueAtTime(end, t + length * .75);
    voice(oscillator, dest, t, length, volume, attack, sustain);
    return oscillator;
  }

  function brush(t, hz, end, length, volume) {
    const source = ctx.createBufferSource(), band = ctx.createBiquadFilter();
    source.buffer = noise;
    band.type = 'bandpass';
    band.frequency.setValueAtTime(hz, t);
    band.frequency.exponentialRampToValueAtTime(end, t + length);
    band.connect(fx);
    voice(source, band, t, length, volume, length * .22);
  }

  const pitch = midi => 440 * 2 ** ((midi - 69) / 12);
  const chimes = {
    click: [[76], .05, .12, .055],
    coin: [[83, 88], .075, .38, .081],
    heal: [[74, 78, 81, 86], .09, .58, .078],
    quest: [[74, 81, 85, 86], .115, .54, .084],
    win: [[71, 74, 78, 83, 81], .085, .49, .086],
    level: [[74, 78, 81, 86, 85, 88, 90], .095, .68, .085],
    travel: [[81, 78, 74, 76, 81, 85], .08, .65, .064]
  };

  function play(id) {
    if (!ctx || !soundOn || document.hidden) return;
    const t = ctx.currentTime;
    if (Object.hasOwn(chimes, id)) {
      const [pitches, interval, length, volume] = chimes[id];
      pitches.forEach((p, i) => {
        const start = t + i * interval, f = pitch(p);
        tone(fx, start, f, length, volume);
        tone(fx, start, f * 2.01, length * .48, volume * .19);
      });
      return;
    }
    switch (id) {
      case 'slash':
        brush(t, 790, 5500, .18, .24);
        tone(fx, t, 880, .15, .056, 'triangle', 125);
        break;
      case 'hit':
        tone(fx, t, 205, .2, .17, 'triangle', 49);
        brush(t, 1100, 240, .12, .32);
        break;
      case 'dash':
        brush(t, 1850, 190, .32, .26);
        break;
      case 'step':
        brush(t, foot++ % 2 ? 730 : 960, 420, .09, .065);
        tone(fx, t, 103, .082, .028, 'sine', 72);
        break;
      case 'talk':
        tone(fx, t, 435, .13, .073, 'triangle', 494);
        tone(fx, t + .084, 581, .2, .072, 'triangle', 620);
        break;
      case 'cat': {
        const meow = tone(fx, t, 620, .46, .072, 'triangle', 620, .065, .22);
        meow.frequency.linearRampToValueAtTime(937, t + .092);
        meow.frequency.linearRampToValueAtTime(873, t + .19);
        meow.frequency.exponentialRampToValueAtTime(462, t + .39);
        break;
      }
    }
  }

  // Two 6/8 tunes, each with a six-step bar. Digits are scale degrees above
  // the tonic, '-' holds a note, and spaces leave room for the strings.
  const villageTune = [
    'D2-4 54', 'A1-- 01', 'b2-45--', 'G3-- 32',
    'e1-35-7', 'D4-- 42', 'G3-21-0', 'A1--- 4',
    'D7-67-4', 'A8-- 64', 'b5-42-1', 'f2--- 2',
    'G3-45-3', 'D2-40-2', 'A1-26-8', 'D7---- '
  ];
  const meadowTune = [
    'G5--7-5', 'D4-20--', 'e1-35-3', 'b2-- 45',
    'G7-58-7', 'D4-- 02', 'e3-51-3', 'A4---- ',
    'b2-45-7', 'f6-42--', 'G3-57-8', 'D9-- 87',
    'e8-75-3', 'b2-- 45', 'A6-41-6', 'D7---- '
  ];
  const chords = {
    D: [0, 4, 7, 9], A: [-3, 1, 4, 6], G: [-4, 0, 3, 5],
    b: [-2, 2, 5, 7], e: [1, 5, 8, 10], f: [-5, -1, 2, 4]
  };
  const scale = [0, 2, 4, 5, 7, 9, 11];
  function note(degree) {
    return pitch((meadow ? 48 : 50) + 12 * Math.floor(degree / 7) + scale[(degree + 7) % 7]);
  }

  function schedule() {
    const now = ctx.currentTime;
    if (next < now) next = now + .01;
    const pulse = 20 / (meadow ? 82 : 70);
    while (next < now + .24) {
      const bar = Math.floor(beat / 6), i = beat % 6;
      const line = (meadow ? meadowTune : villageTune)[bar];
      const pattern = bar % 2 ? [0, 2, 3, 1, 2, 3] : [0, 1, 2, 3, 2, 1];
      const f = note(chords[line[0]][pattern[i]]);
      tone(score, next, f, i ? .81 : 1.48, i ? .044 : .079, 'triangle');
      tone(score, next, f * 2, .33, .013);

      if (/\d/.test(line[i + 1])) {
        let n = 1;
        while (line[i + 1 + n] === '-') n++;
        const length = n * pulse, hz = note(7 + Number(line[i + 1]));
        const flute = tone(score, next, hz, length + .22, .067, 'sine', hz, .06, length * .76);
        flute.detune.setValueAtTime(-8, next);
        flute.detune.linearRampToValueAtTime(2, next + .09);
        tone(score, next, hz * 2, length + .075, .011, 'sine', hz * 2, .045, length * .55);
        if (!i && (meadow || bar % 2 === 0)) tone(score, next, hz * 2.003, .85, .019);
      }
      next += pulse;
      beat = (beat + 1) % 96;
    }
  }

  function start() {
    schedule();
    timer = setInterval(schedule, 110);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  function music(on) {
    musicOn = !!on;
    if (!ctx) return;
    score.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .05);
    if (!on) stop();
    else if (!document.hidden && !timer) start();
  }

  function sound(on) {
    soundOn = !!on;
    if (ctx) fx.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, .01);
  }

  function area(name) {
    const field = name === 'meadow';
    if (field !== meadow) beat = 0;
    meadow = field;
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      stop();
      ctx.suspend().catch(() => {});
    } else unlock();
  });

  return { unlock, music, sound, play, area };
})();
