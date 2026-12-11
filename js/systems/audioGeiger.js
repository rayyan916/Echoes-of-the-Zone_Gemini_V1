window.GeigerAudio = (function () {
  var ctx = null;
  var masterGain = null;
  var windFilter = null;
  var windGain = null;
  var tinnitusOsc = null;
  var tinnitusGain = null;
  var noiseBuffer = null;
  var muted = false;
  var lowDoseMode = false;
  var currentDoseRate = 0.2;
  var nextClickTimer = null;

  function createNoiseBuffer(audioCtx) {
    var len = audioCtx.sampleRate * 2;
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function unlock() {
    try {
      if (!ctx) {
        var AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0 : 0.65;
        masterGain.connect(ctx.destination);

        noiseBuffer = createNoiseBuffer(ctx);

        // Ambient wind / distant industrial drone
        var windSrc = ctx.createBufferSource();
        windSrc.buffer = noiseBuffer;
        windSrc.loop = true;
        windFilter = ctx.createBiquadFilter();
        windFilter.type = "bandpass";
        windFilter.frequency.value = 320;
        windFilter.Q.value = 2.2;
        windGain = ctx.createGain();
        windGain.gain.value = 0.055;
        windSrc.connect(windFilter);
        windFilter.connect(windGain);
        windGain.connect(masterGain);
        windSrc.start();

        // Subtle high-dose tinnitus oscillator
        tinnitusOsc = ctx.createOscillator();
        tinnitusOsc.type = "sine";
        tinnitusOsc.frequency.value = 3850;
        tinnitusGain = ctx.createGain();
        tinnitusGain.gain.value = 0;
        tinnitusOsc.connect(tinnitusGain);
        tinnitusGain.connect(masterGain);
        tinnitusOsc.start();

        scheduleGeiger();
      }
      if (ctx.state === "suspended") {
        ctx.resume();
      }
    } catch (e) {
      // Ignore audio errors on restricted devices
    }
  }

  function triggerClick() {
    if (!ctx || muted || ctx.state !== "running") return;
    try {
      var now = ctx.currentTime;
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      var filt = ctx.createBiquadFilter();
      filt.type = "highpass";
      filt.frequency.value = 2200 + Math.random() * 1400;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.18 + Math.random() * 0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
      src.connect(filt);
      filt.connect(g);
      g.connect(masterGain);
      src.start(now, Math.random() * 1.5, 0.015);
    } catch (e) {}
  }

  function scheduleGeiger() {
    if (nextClickTimer) clearTimeout(nextClickTimer);
    // Poisson interval scaled by dose rate (uSv/h)
    var ratePerSec = Math.min(42, 0.7 + Math.pow(Math.max(0.1, currentDoseRate), 0.62) * 1.9);
    var intervalMs = Math.max(22, (-Math.log(Math.max(0.01, Math.random())) / ratePerSec) * 1000);
    nextClickTimer = setTimeout(function () {
      triggerClick();
      scheduleGeiger();
    }, intervalMs);
  }

  function updateAtmosphere(doseRate, timeBlend) {
    currentDoseRate = doseRate;
    if (!ctx || ctx.state !== "running") return;
    var now = ctx.currentTime;
    if (windFilter) {
      // 1986: harsher metallic wind (520Hz), 2026: softer forest breeze (240Hz)
      var targetFreq = 520 - (timeBlend / 2) * 280;
      windFilter.frequency.setTargetAtTime(targetFreq, now, 0.2);
    }
    if (tinnitusGain) {
      var targetTin = (!lowDoseMode && doseRate > 12) ? Math.min(0.04, (doseRate - 12) * 0.0008) : 0;
      tinnitusGain.gain.setTargetAtTime(targetTin, now, 0.3);
    }
  }

  function playTone(freq, duration, type, volume) {
    if (!ctx || muted || ctx.state !== "running") return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(volume || 0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (duration || 0.15));
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + (duration || 0.15) + 0.02);
    } catch (e) {}
  }

  function playShutter() {
    triggerClick();
    playTone(900, 0.05, "triangle", 0.12);
    setTimeout(function () { playTone(520, 0.06, "triangle", 0.09); }, 55);
  }

  function playChime() {
    playTone(523.25, 0.25, "sine", 0.1);
    setTimeout(function () { playTone(659.25, 0.35, "sine", 0.09); }, 110);
  }

  function playAlarm() {
    playTone(440, 0.25, "sawtooth", 0.14);
    setTimeout(function () { playTone(310, 0.35, "sawtooth", 0.14); }, 240);
  }

  function setMuted(isMuted) {
    muted = !!isMuted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.65, ctx.currentTime, 0.05);
    }
  }

  function setLowDoseMode(enabled) {
    lowDoseMode = !!enabled;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock: unlock,
    updateAtmosphere: updateAtmosphere,
    playShutter: playShutter,
    playChime: playChime,
    playAlarm: playAlarm,
    setMuted: setMuted,
    setLowDoseMode: setLowDoseMode,
    isMuted: isMuted
  };
})();
