/* 全部音效用 WebAudio 现场合成，不依赖音频文件 */
window.GAME_AUDIO = (function () {
  'use strict';

  let ctx = null, master = null, bgm = null, muted = false, timer = null, nextTime = 0, step = 0;
  let noiseBuf = null;

  const BPM = 108;
  const STEP = 60 / BPM / 2;
  const hz = function (midi) { return 440 * Math.pow(2, (midi - 69) / 12); };

  const MELODY = [
    76, 79, 81, 79, 76, 74, 72, 0,
    74, 76, 79, 76, 74, 0, 0, 0,
    76, 79, 81, 84, 81, 79, 76, 0,
    74, 76, 74, 71, 74, 0, 0, 0,
    76, 79, 81, 79, 76, 74, 72, 0,
    81, 79, 76, 79, 81, 84, 81, 79,
    79, 76, 74, 76, 72, 74, 76, 0,
    74, 0, 67, 0, 72, 0, 0, 0
  ];
  const BASS = [48, 45, 41, 43, 48, 45, 41, 48];

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      bgm = ctx.createGain();
      bgm.gain.value = 0.55;
      bgm.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }

  function tone(freq, t0, dur, type, vol, dest, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(dest || master);
    o.start(t0);
    o.stop(t0 + dur + 0.03);
  }

  function noise(t0, dur, vol, dest, cutoff) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'lowpass';
    f.frequency.value = cutoff || 1400;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest || master);
    s.start(t0);
    s.stop(t0 + dur + 0.03);
  }

  function schedule() {
    if (!ctx) return;
    while (nextTime < ctx.currentTime + 0.3) {
      const i = step % MELODY.length, pos = i % 8, bar = Math.floor(i / 8) % BASS.length;
      const m = MELODY[i];
      if (m) tone(hz(m), nextTime, STEP * 1.7, 'triangle', 0.11, bgm);
      if (pos === 0) tone(hz(BASS[bar]), nextTime, STEP * 3.4, 'sine', 0.16, bgm);
      if (pos === 4) tone(hz(BASS[bar] + 7), nextTime, STEP * 1.9, 'sine', 0.1, bgm);
      if (pos % 2 === 0) noise(nextTime, 0.035, 0.03, bgm, 5200);
      nextTime += STEP;
      step++;
    }
  }

  function bgmStart() {
    if (!unlock() || timer) return;
    nextTime = ctx.currentTime + 0.08;
    step = 0;
    timer = setInterval(schedule, 90);
  }

  function bgmStop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  function setMuted(v) {
    muted = !!v;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.02);
  }

  const SFX = {
    click: function (t) { tone(560, t, 0.06, 'triangle', 0.16); },
    good: function (t) { tone(1318.5, t, 0.11, 'sine', 0.24); tone(1760, t + 0.08, 0.24, 'sine', 0.22); },
    bad: function (t) { tone(190, t, 0.2, 'sawtooth', 0.13, null, 70); noise(t, 0.14, 0.16, null, 700); },
    event: function (t) { tone(523.25, t, 0.1, 'triangle', 0.18); tone(783.99, t + 0.1, 0.2, 'triangle', 0.18); },
    stamp: function (t) { noise(t, 0.12, 0.35, null, 500); tone(90, t, 0.18, 'sine', 0.35, null, 50); },
    fail: function (t) { [220, 196, 174.6, 146.8].forEach(function (f, i) { tone(f, t + i * 0.27, 0.42, 'sawtooth', 0.1, null, f * 0.94); }); },
    pass: function (t) { [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, t + i * 0.11, 0.24, 'triangle', 0.2); }); },
    ace: function (t) { [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].forEach(function (f, i) { tone(f, t + i * 0.1, 0.32, 'triangle', 0.2); }); tone(1046.5, t + 0.66, 0.7, 'sine', 0.18); },
    rebirth: function (t) { tone(180, t, 0.9, 'sine', 0.2, null, 1400); tone(360, t + 0.1, 0.8, 'triangle', 0.08, null, 2800); }
  };

  function sfx(name) {
    if (muted || !unlock() || !SFX[name]) return;
    SFX[name](ctx.currentTime + 0.01);
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  return { unlock: unlock, setMuted: setMuted, sfx: sfx, bgmStart: bgmStart, bgmStop: bgmStop };
})();
