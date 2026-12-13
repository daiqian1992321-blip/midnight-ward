// All sounds are synthesized locally. Call set(true) from a touch or click.
(() => {
  'use strict';
  let ctx, mixer, enabled = false, hidden = false, timer, sleep;

  function build(c) {
    const gain = (level, dest) => {
      const node = c.createGain();
      node.gain.value = level;
      node.connect(dest);
      return node;
    };
    const filter = (type, freq, q, dest) => {
      const node = c.createBiquadFilter();
      node.type = type;
      node.frequency.value = freq;
      node.Q.value = q;
      node.connect(dest);
      return node;
    };
    const oscillator = (freq, dest, type = 'sine') => {
      const node = c.createOscillator();
      node.type = type;
      node.frequency.value = freq;
      node.connect(dest);
      return node;
    };
    const randomBuffer = (seconds, channels, decay) => {
      const buf = c.createBuffer(channels, Math.ceil(c.sampleRate * seconds), c.sampleRate);
      for (let ch = 0; ch < channels; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * (decay ? .024 * Math.exp(-i * 6 / data.length) : 1);
        }
      }
      return buf;
    };
    const noiseBuffer = randomBuffer(3.7, 1, false);
    const noise = dest => {
      const source = c.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      source.connect(dest);
      return source;
    };

    const master = gain(0, c.destination);
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.knee.value = 10;
    limiter.ratio.value = 8;
    limiter.release.value = .18;
    limiter.connect(master);
    // A short, cold tiled-room reverb shared by all one-shot sounds.
    const fx = gain(1, limiter);
    const room = c.createConvolver();
    room.normalize = false;
    room.buffer = randomBuffer(1.4, 2, true);
    fx.connect(room);
    room.connect(filter('lowpass', 3800, .5, gain(.38, limiter)));

    // Ventilation, drifting harmonics and a flickering fluorescent ballast.
    function breathe(node, rate, depth) {
      oscillator(rate, gain(depth, node.gain)).start();
      return node;
    }
    const bed = breathe(gain(.32, limiter), .071, .08);
    noise(filter('lowpass', 390, 1.5, gain(.105, bed))).start();
    noise(filter('bandpass', 1430, 2, breathe(gain(.016, bed), .127, .009))).start();
    for (const [hz, level, speed] of [[49, .044, .049], [73.6, .029, .083],
      [98.5, .026, .103], [147, .014, .032], [149.1, .009, .061], [300, .004, 7.8]]) {
      oscillator(hz, breathe(gain(level, bed), speed, level * .75)).start();
    }

    function envelope(t, duration, volume, attack) {
      const node = gain(0, fx);
      node.gain.setValueAtTime(0, t);
      node.gain.linearRampToValueAtTime(volume, t + attack);
      node.gain.exponentialRampToValueAtTime(.00001, t + duration);
      return node;
    }
    function tone(t, from, to, duration, volume, attack = .005, type = 'sine') {
      const node = oscillator(from, envelope(t, duration, volume, attack), type);
      node.frequency.setValueAtTime(from, t);
      node.frequency.exponentialRampToValueAtTime(to, t + duration);
      node.start(t);
      node.stop(t + duration);
    }
    function hiss(t, freq, duration, volume, attack = .003, q = 1) {
      const source = noise(filter('bandpass', freq, q, envelope(t, duration, volume, attack)));
      source.start(t, Math.random() * 2);
      source.stop(t + duration);
    }
    function thud(t, level) {
      tone(t, 118, 32, .75, .21 * level);
      tone(t, 205, 88, .27, .09 * level);
      hiss(t, 230, .53, .49 * level);
    }
    function glass(t, hz, level) {
      tone(t, hz, hz, 1.8, .072 * level, .012);
      tone(t, hz * 2.008, hz * 2, .84, .023 * level);
      tone(t, hz * 3.36, hz * 3.36, .24, .012 * level);
    }
    const sounds = {
      tap(t) {
        hiss(t, 1800, .076, .14);
        tone(t, 440, 132, .115, .076);
      },
      digit(t) {
        tone(t, 697, 697, .128, .046, .023);
        tone(t, 1209, 1209, .119, .037, .023);
      },
      enter(t) {
        thud(t, .75);
        hiss(t, 650, 2.4, .2, .72);
        tone(t, 165, 51, 2.8, .103, .63, 'triangle');
        glass(t + .72, 293.66, .9);
        thud(t + .76, 1);
      },
      clue(t) {
        hiss(t, 2750, .31, .095, .042);
        glass(t, 587.33, .94);
        glass(t + .13, 880, .65);
      },
      knock(t) {
        for (const dt of [0, .21, .65]) {
          const k = t + dt;
          hiss(k, 740, .16, .38);
          tone(k, 225 + dt * 22, 151, .29, .16);
          tone(k, 452, 420, .117, .071);
          thud(k, .43);
        }
      },
      phone(t) {
        for (const dt of [0, .94]) {
          for (let i = 0; i < 9; i++) {
            const hz = i % 2 ? 1140 : 896;
            const k = t + dt + i * .056;
            tone(k, hz, hz, .32, .059);
            tone(k, hz * 1.61, hz * 1.61, .26, .03);
            hiss(k, 2550, .053, .049);
          }
        }
      },
      door(t) {
        sounds.tap(t);
        hiss(t + .071, 800, .23, .31);
        hiss(t + .12, 316, 1.31, .22, .28);
        for (const hz of [178, 184, 357]) {
          tone(t + .11, hz, hz * 1.68, 1.2, .044, .41, 'triangle');
        }
        thud(t + .93, .62);
      },
      scare(t) {
        hiss(t, 1650, 1.62, .25, .026);
        for (const hz of [217, 231, 462, 493, 881]) {
          tone(t, hz, hz * .54, 1.87, .058, .053, 'triangle');
        }
        thud(t, 1.1);
        thud(t + .62, .82);
        thud(t + .8, .53);
      },
      success(t) {
        [293.66, 440, 554.37, 880].forEach((hz, i) => {
          glass(t + i * .19, hz, 1 - i * .12);
          tone(t + i * .19, hz / 2, hz / 2, 3.4, .05, .59);
        });
      },
      fail(t) {
        thud(t, .98);
        tone(t, 865, 865, 1.64, .042, .84);
        tone(t, 211, 42, 2.63, .1, .09, 'triangle');
        tone(t, 222, 43, 2.2, .087, .12);
        hiss(t + 1, 330, 1.37, .23, .09);
      },
      drip(t) {
        const hz = 570 + Math.random() * 330;
        tone(t, hz, hz * 1.64, .23, .034);
        tone(t + .19, hz, hz * 1.64, .22, .011);
      }
    };
    return {
      fade(on) {
        master.gain.cancelScheduledValues(c.currentTime);
        master.gain.setTargetAtTime(on ? .88 : 0, c.currentTime, on ? .026 : .009);
      },
      play(name) {
        if (Object.prototype.hasOwnProperty.call(sounds, name)) sounds[name](c.currentTime + .005);
      }
    };
  }

  function drip() {
    timer = setTimeout(() => {
      if (!enabled || hidden || document.hidden) return;
      if (ctx.state === 'running') mixer.play('drip');
      drip();
    }, 7500 + Math.random() * 12500);
  }
  function resume() {
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  function update() {
    clearTimeout(timer);
    clearTimeout(sleep);
    const active = enabled && !hidden && !document.hidden;
    if (active && !ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        ctx = new Audio();
        mixer = build(ctx);
      } catch {
        if (ctx) ctx.close().catch(() => {});
        ctx = null;
        return;
      }
    }
    if (!ctx) return;
    mixer.fade(active);
    if (active) {
      resume();
      drip();
    } else if (hidden || document.hidden) {
      ctx.suspend().catch(() => {});
    } else {
      // Let any scheduled sounds finish silently before suspending.
      sleep = setTimeout(() => ctx.suspend().catch(() => {}), 4300);
    }
  }
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => { hidden = true; update(); });
  window.addEventListener('pageshow', () => { hidden = false; update(); });
  window.sfx = {
    set(on) {
      enabled = !!on;
      update();
    },
    play(name) {
      if (!enabled || !mixer || hidden || document.hidden) return;
      resume();
      mixer.play(name);
    }
  };
})();
