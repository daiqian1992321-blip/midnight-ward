// Original Web Audio score and spell sounds. No audio or timers run before a gesture.
window.sfx = (() => {
  'use strict';
  let ctx, musicBus, effectBus, noiseBuffer, timer;
  let musicOn = false, soundOn = true, cursor = 0, next = 0;
  const pitch = note => 440 * 2 ** ((note - 69) / 12);
  const random = (a,b) => a + (b-a) * Math.random();

  function gain(value, dest) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(dest);
    return g;
  }

  function filter(type, hz, dest) {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = hz;
    f.connect(dest);
    return f;
  }

  function track(master, enabled, level, echo, amount) {
    const out = gain(enabled ? level : 0, master);
    const input = gain(1, out);
    // Short, progressively darker reflections.
    const delay = ctx.createDelay();
    delay.delayTime.value = echo;
    const walls = filter('lowpass', 2200, delay);
    input.connect(walls);
    delay.connect(gain(.23, walls));
    delay.connect(gain(amount, out));
    return {
      input, set(on) {
        out.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, .022);
      }
    };
  }

  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context || document.hidden) return;
    if (!ctx) {
      try { ctx = new Context(); } catch { return; }
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.knee.value = 8;
      limiter.ratio.value = 5;
      limiter.attack.value = .004;
      limiter.release.value = .17;
      limiter.connect(ctx.destination);
      musicBus = track(limiter, musicOn, .68, .417, .21);
      effectBus = track(limiter, soundOn, .8, .174, .11);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; ++i) data[i] = random(-1,1);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (musicOn && !timer) startScore();
  }

  // A softly attacked tone with an optional pitch sweep and sustained portion.
  function envelope(out, t, len, level, attack, hold) {
    const amp = gain(0, out);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + attack);
    if (hold) amp.gain.linearRampToValueAtTime(level * .8, t + hold);
    amp.gain.exponentialRampToValueAtTime(.00004, t + len);
    return amp;
  }

  function tone(out, t, hz, len, level, wave = 'sine', end = hz, attack = .007, hold = 0) {
    const osc = ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    if (end !== hz) osc.frequency.exponentialRampToValueAtTime(end, t + len * .62);
    osc.connect(envelope(out, t, len, level, attack, hold));
    osc.start(t);
    osc.stop(t + len + .01);
    return osc;
  }

  function sweep(out, t, from, to, len, level) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const band = filter('bandpass', from, envelope(out, t, len, level, .18 * len, .26 * len));
    band.frequency.setValueAtTime(from, t);
    band.frequency.exponentialRampToValueAtTime(to, t + len * .85);
    src.connect(band);
    src.start(t, random(0,1-len), len);
  }

  function bell(out, t, note, len, level) {
    const hz = pitch(note);
    tone(out, t, hz, len, level);
    tone(out, t, hz * 2.006, len * .44, level * .23);
  }

  // 108 BPM, D minor. Each string gives a chord and eight melody steps.
  // '-' holds a note; a space is a rest. 'x' raises C to C# on the dominant.
  const chords = {
    d: [50,57,62,65], g: [43,50,55,58], B: [46,53,58,62],
    F: [41,48,53,57], C: [48,55,60,64], A: [45,52,57,61]
  };
  const scale = {1:62,2:64,3:65,4:67,5:69,6:70,7:72,x:73,8:74,9:76,a:77};
  const score = [
    'd5--3-2-1','B6--5-3--','F1--2-3-5','C4---2-- ',
    'g4--5-6-8','d5---3-21','B3--2-1-2','A2---x---',
    'd8--5-3-5','C7--5-4--','B6--5-3-4','F5--- 3-2',
    'g1--4-6-8','B9-8--6--','A5--4-2-x','d8------ ',
    'B  8-9-a-','C9---7-54','d5--8-3-5','d2-3--1--',
    'B  8-9-a-','C9---7-54','g6-5-4-6-','A5---x---',
    'd8--5-3-5','B6--5-3--','F1--2-3-5','C4---2---',
    'g4--5-6-8','B9-8--6--','A5--4-2-x','d1------ '
  ];
  const step = 30/108;
  function beat(t, n) {
    const bar = n >> 3, i = n % 8, line = score[bar];
    const chord = chords[line[0]], out = musicBus.input;
    const strong = bar >= 8 && bar < 30;
    if (i === 0) {
      // The bass and fifth bloom under the short, plucked arpeggio.
      tone(out, t, pitch(chord[0]), 3.1, .066, 'triangle', pitch(chord[0]), .28, 1.8);
      tone(out, t, pitch(chord[1]), 2.9, .043, 'sine', pitch(chord[1]) * 1.002, .37, 1.65);
      tone(out, t, pitch(chord[3]), 3.1, .027, 'sine', pitch(chord[3]) * .998, .42, 1.81);
    }
    const arp = bar % 2 ? [0,2,1,3,2,1,3,2] : [0,1,2,3,1,2,3,1];
    if (i !== 7 || strong)
      tone(out, t, pitch(chord[arp[i]] + 12), .77, i % 2 ? .026 : .042, 'triangle');
    if (i === 0 || i === 4 || (strong && (i === 3 || i === 6))) {
      const accent = i % 4 === 0;
      tone(out, t, accent ? 135 : 183, .36, accent ? .135 : .072, 'sine', accent ? 58 : 93);
      sweep(out, t, 620, 260, .14, accent ? .15 : .09);
    }
    if (i === 2 || i === 6) sweep(out, t, 3750, 1680, .155, strong ? .044 : .022);
    const midi = scale[line[i+1]];
    if (midi) {
      let beats = 1;
      while (line[i+1+beats] === '-') beats++;
      const len = beats * step, hz = pitch(midi);
      const lead = tone(out,t,hz,len+.31,.074,'sine',hz,.068,len*.78);
      lead.detune.setValueAtTime(-11,t);
      lead.detune.linearRampToValueAtTime(1.5,t+.105);
      tone(out, t, hz*2, len+.22, .012, 'triangle', hz*1.998, .082, len*.63);
      if (!i && strong) bell(out,t,midi+12,.95,.019);
    }
  }

  function schedule() {
    const now = ctx.currentTime;
    if (next < now) next = now + .012;
    while (next < now + .23) {
      beat(next, cursor);
      cursor = (cursor + 1) % (score.length * 8);
      next += step;
    }
  }

  function startScore() {
    schedule();
    timer = setInterval(schedule, 100);
  }
  function stopScore() {
    clearInterval(timer);
    timer = null;
  }

  const jingles = {
    click: [[78],.04,.11,.06],
    drop: [[74,81],.062,.34,.058],
    rare: [[74,77,81,88,86],.082,.8,.084],
    level: [[62,69,74,77,81,86],.093,.96,.088],
    clear: [[62,69,72,76,79,84,86],.103,1.1,.087],
    gold: [[81,86],.057,.39,.063],
    claim: [[69,74,78,81],.074,.65,.079],
    fail: [[65,62,57,50],.165,.94,.091]
  };
  // Maximum sound lifetime and retrigger interval, in seconds.
  const limits = {
    click:[.15,.055], zap:[.32,.095], hit:[.22,.08], fire:[.54,.14],
    ice:[.62,.14], void:[.75,.16], ultimate:[1.6,.64], boss:[1.5,.7],
    drop:[.43,.13], rare:[1.2,.45], level:[1.5,.5], equip:[.52,.12],
    forge:[.87,.2], clear:[1.78,.72], gold:[.47,.13], claim:[.92,.23], fail:[1.5,.65]
  };
  const last = new Map();
  let active = [];
  function play(id) {
    if (!ctx || !soundOn || document.hidden || !Object.prototype.hasOwnProperty.call(limits,id)) return;
    const t = ctx.currentTime, [duration,interval] = limits[id];
    if (t - (last.get(id) ?? -1) < interval) return;
    active = active.filter(group => group.until > t);
    // Reserve two layers for rewards and major attacks during crowded fights.
    if (active.length >= (duration < .8 ? 6 : 8)) return;
    active.push({until:t+duration});
    last.set(id,t);
    const out = effectBus.input;
    const r = random(.94,1.06);
    if (jingles[id]) {
      const [notes,gap,len,level] = jingles[id];
      notes.forEach((p,i) => bell(out, t+i*gap, p, len, level));
      return;
    }
    switch(id) {
      case 'zap':
        tone(out,t,610*r,.24,.078,'triangle',1230*r);
        tone(out,t+.026,417*r,.27,.057,'sine',155*r);
        sweep(out,t,1700,440,.14,.095);
        break;
      case 'hit':
        tone(out,t,188*r,.19,.112,'triangle',66*r);
        sweep(out,t,1100,325,.104,.17);
        break;
      case 'fire':
        sweep(out,t,360,1770,.45,.26);
        tone(out,t+.04,164*r,.47,.131,'triangle',54);
        sweep(out,t+.09,890,237,.32,.18);
        break;
      case 'ice':
        sweep(out,t,3000,950,.28,.12);
        bell(out,t,81,.46,.066);
        bell(out,t+.065,86,.52,.061);
        break;
      case 'void':
        tone(out,t,103*r,.71,.127,'sine',370,.085,.14);
        tone(out,t+.09,372*r,.61,.065,'triangle',83);
        sweep(out,t,880,175,.56,.17);
        break;
      case 'ultimate':
        sweep(out,t,290,2700,.67,.29);
        [62,69,74,77,81].forEach((p,i) => bell(out,t+i*.068,p,.82,.075));
        tone(out,t+.35,191,1.16,.23,'triangle',48);
        sweep(out,t+.36,1500,220,.82,.34);
        break;
      case 'boss':
        [110,164.81,220.8].forEach(hz=>tone(out,t,hz,1.47,.093,'triangle',hz*.92,.19,.71));
        sweep(out,t,600,130,.85,.21);
        break;
      case 'equip':
        sweep(out,t,600,2600,.16,.15);
        bell(out,t+.066,79,.41,.077);
        tone(out,t+.048,273,.17,.081,'triangle',119);
        break;
      case 'forge':
        tone(out,t,390,.26,.119,'triangle',105);
        sweep(out,t,2450,610,.28,.21);
        bell(out,t+.028,85,.71,.072);
        bell(out,t+.11,81,.75,.061);
        break;
    }
  }

  function music(on) {
    musicOn = !!on;
    if (!ctx) return;
    musicBus.set(musicOn);
    if (!musicOn) stopScore();
    else if (!document.hidden && !timer) startScore();
  }
  function sound(on) {
    soundOn = !!on;
    if (ctx) effectBus.set(soundOn);
  }
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      stopScore();
      ctx.suspend().catch(() => {});
    } else unlock();
  });
  return {unlock, music, sound, play};
})();
