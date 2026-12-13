// 脑雾 · Web Audio mixer. Original loops have short cyclic guards so the
// playable middle remains gapless even on decoders that retain MP3 padding.
(() => {
  'use strict';
  const periods = {
    menu:60, intro:44, explore:84, tension:68, truth:60, end:64,
    river:41, lobby:34, booth:37, home:32, office:35, pump:40, stage:38
  };
  const foley = new Set('tap paper step tape phone stamp mark wrong door bell horn knock splice water rewind mic drip'.split(' '));
  const foreground = new Set(['bell','horn','knock','phone']);
  const options = {music:.65, amb:.70, fx:.80, mute:false};
  const requested = {music:'none', amb:'none'};
  const channels = {}, live = {}, pending = {}, offsets = new Map();
  const cache = new Map(), voices = new Set();
  let ctx, master, bed, retry, signal = 0;
  let visible = !document.hidden;

  function bus(parent, level) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(parent);
    return node;
  }

  function fade(node, level, seconds) {
    node.gain.setTargetAtTime(level, ctx.currentTime, seconds);
  }

  function set(values) {
    for (const k of ['music','amb','fx']) {
      if (Number.isFinite(values[k])) {
        options[k] = Math.max(0, Math.min(1, values[k]));
        if (ctx) fade(channels[k],options[k],.029);
      }
    }
    if (typeof values.mute === 'boolean') {
      options.mute = values.mute;
      if (options.mute) stopCue();
      if (ctx) fade(master,options.mute ? 0 : 1,.015);
    }
    if (ctx && !options.mute) sync();
  }

  function unlock() {
    if (!visible) return;
    if (!ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      try {
        ctx = new Context({sampleRate:32000, latencyHint:'interactive'});
      } catch {
        try { ctx = new Context(); } catch { return; }
      }
      const guard = ctx.createDynamicsCompressor();
      guard.threshold.value = -7;
      guard.ratio.value = 6;
      guard.knee.value = 5;
      guard.attack.value = .004;
      guard.release.value = .22;
      guard.connect(ctx.destination);
      master = bus(guard,options.mute ? 0 : 1);
      bed = bus(master,1);
      channels.music = bus(bed,options.music);
      channels.amb = bus(bed,options.amb);
      channels.fx = bus(master,options.fx);
      // iOS requires a source started inside a trusted event.
      const prime = ctx.createBufferSource();
      prime.buffer = ctx.createBuffer(1,1,ctx.sampleRate);
      prime.connect(master);
      prime.start();
    }
    if (ctx.state !== 'running') ctx.resume().catch(()=>{});
    if (!options.mute) sync();
  }

  async function read(name) {
    const uri = window.EMBEDDED_SOUND?.[name] || 'sound/'+name+'.mp3';
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),14000);
    try {
      const response = await fetch(uri,{signal:controller.signal});
      if (!response.ok) throw Error('audio: '+response.status);
      const bytes = await response.arrayBuffer();
      return await new Promise((resolve,reject)=>ctx.decodeAudioData(bytes,resolve,reject));
    } finally {
      clearTimeout(timeout);
    }
  }

  function sample(name) {
    // Keep short effects, never a chapter's worth of decoded score in memory.
    if (!cache.has(name)) {
      const promise = read(name).catch(()=>{
        cache.delete(name);
        return null;
      });
      cache.set(name,promise);
      if (periods[name]) promise.then(()=>cache.delete(name));
    }
    return cache.get(name);
  }

  function stop(voice, seconds) {
    if (!voice || voice.stopping) return;
    voice.stopping = true;
    fade(voice.level,0,seconds/5);
    voice.src.stop(ctx.currentTime+seconds);
  }

  function voice(name, buffer, type, initial, pan=0) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const level = bus(channels[type],initial);
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      src.connect(panner).connect(level);
    } else src.connect(level);
    const v = {src,level,name,at:ctx.currentTime};
    src.onended = () => {
      src.disconnect();
      level.disconnect();
      voices.delete(v);
      if (v.signal === signal && ![...voices].some(x=>x.signal === signal)) fade(bed,1,.26);
    };
    return v;
  }

  async function syncLoop(type) {
    const name = requested[type];
    if (live[type]?.name === name || pending[type] === name) return;
    if (!periods[name]) {
      stop(live[type],.71);
      delete live[type];
      return;
    }
    pending[type] = name;
    const buffer = await sample(name);
    if (pending[type] !== name) return;
    delete pending[type];
    if (requested[type] !== name || !visible || options.mute) return;
    if (!buffer) {
      // Keep the existing bed during a short interruption. A later action,
      // or the online event, can also retry without reloading the game.
      clearTimeout(retry);
      retry = setTimeout(()=>{ if (navigator.onLine) sync(); },12000);
      return;
    }
    const old = live[type];
    if (old) {
      offsets.set(old.name,(ctx.currentTime-old.at)%periods[old.name]);
      stop(old,type==='music' ? 1.6 : 1.1);
    }
    const v = live[type] = voice(name,buffer,type,0);
    const start = Math.max(0,(buffer.duration-periods[name])/2);
    const cursor = ['intro','end'].includes(name) ? 0 : offsets.get(name) || 0;
    v.src.loop = true;
    v.src.loopStart = start;
    v.src.loopEnd = start + periods[name];
    v.at -= cursor;
    v.src.start(0,start+cursor);
    fade(v.level,1,type==='music' ? .49 : .28);
  }

  function sync() {
    if (!ctx || !visible || options.mute) return;
    syncLoop('music');
    syncLoop('amb');
  }

  function play(track,room) {
    requested.music = track || 'none';
    requested.amb = room || 'none';
    sync();
  }

  function stopCue() {
    signal++;
    for (const v of voices) if (v.signal) stop(v,.045);
    if (bed) fade(bed,1,.23);
  }

  // A cue is a single, cancellable transport. Schedule its entire pattern on
  // the audio clock so DOM layout, frame rate and timer jitter cannot alter it.
  async function audition(name, events) {
    stopCue();
    if (!events.length || !ctx || !visible || options.mute || !options.fx) return;
    const serial = signal, at = performance.now();
    const buffer = await sample(name);
    if (!buffer || !visible || options.mute || serial !== signal || performance.now()-at > 3000) return;
    const start = ctx.currentTime+.008;
    fade(bed,.48,.048);
    for (const [delay,gain,pan] of events) {
      const v = voice(name,buffer,'fx',gain,pan);
      v.signal = serial;
      voices.add(v);
      v.src.start(start+delay);
    }
  }

  function compare(offset) {
    const delta = (Number(offset)-3)*.2;
    if (!Number.isFinite(delta)) return;
    return audition('bell',[[Math.max(0,-delta),.56,-.95],[Math.max(0,delta),.56,.95]]);
  }

  function rhythm(array) {
    const beats = new Set(array.map(Number));
    return audition('pipe',[1,2,3,4].filter(b=>beats.has(b)).map(b=>[(b-1)*.28,.9,0]));
  }

  async function hit(name) {
    if (!ctx || !visible || options.mute || !options.fx || !foley.has(name)) return;
    if (foreground.has(name)) return audition(name,[[0,1,0]]);
    const at = performance.now();
    const buffer = await sample(name);
    if (!buffer || !visible || options.mute || performance.now()-at > 750) return;
    for (const v of voices) {
      if (!v.signal && v.name === name) stop(v,.055);
    }
    if (voices.size >= 7) stop([...voices].find(v=>!v.stopping && !v.signal),.06);
    const v = voice(name,buffer,'fx',1);
    voices.add(v);
    if (['paper','step','tap','mark','door'].includes(name)) {
      v.src.playbackRate.value = .962 + Math.random()*.076;
    }
    v.src.start();
  }

  function visibility(show) {
    visible = show;
    if (!ctx) return;
    if (show) unlock();
    else ctx.suspend().catch(()=>{});
  }
  document.addEventListener('visibilitychange',()=>visibility(!document.hidden));
  window.addEventListener('pagehide',()=>visibility(false));
  window.addEventListener('pageshow',()=>visibility(!document.hidden));
  window.addEventListener('online',sync);
  window.addEventListener('click',unlock,{capture:true,passive:true});
  window.addEventListener('keydown',unlock,{capture:true,passive:true});
  window.Sound = {unlock,set,play,hit,compare,rhythm,stop:stopCue};
})();
