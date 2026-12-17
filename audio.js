/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * audio.js — Ambiance sonore procédurale locale via Web Audio API.
 *
 * Aucun fichier sonore distant : tous les effets (pas, porte, notification,
 * achat, ventilation serveurs, bourdonnement électrique) sont synthétisés
 * localement. Le module reste silencieux sans erreur si Web Audio API est
 * indisponible.
 */
(function (window) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  const AudioSys = {
    ctx: null,
    masterGain: null,
    ambientServerGain: null,
    ambientOfficeGain: null,
    noiseBuffer: null,
    volume: 0.5,
    muted: false,
    initialized: false,
    lastStepTime: 0
  };

  function ensureContext() {
    if (AudioSys.initialized) {
      if (AudioSys.ctx && AudioSys.ctx.state === "suspended") {
        AudioSys.ctx.resume().catch(function () {});
      }
      return Boolean(AudioSys.ctx);
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = AudioSys.muted ? 0 : AudioSys.volume;
      master.connect(ctx.destination);

      // Buffer de bruit blanc réutilisable (pas, ventilation, clics)
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Ambiance 1 : ventilation continue des serveurs (bruit filtré + drone 95 Hz)
      const fanSource = ctx.createBufferSource();
      fanSource.buffer = buffer;
      fanSource.loop = true;
      const fanFilter = ctx.createBiquadFilter();
      fanFilter.type = "bandpass";
      fanFilter.frequency.value = 340;
      fanFilter.Q.value = 1.4;
      const serverGain = ctx.createGain();
      serverGain.gain.value = 0.0;
      fanSource.connect(fanFilter);
      fanFilter.connect(serverGain);
      serverGain.connect(master);
      fanSource.start();

      // Ambiance 2 : léger bourdonnement électrique (50/100 Hz) près du matériel
      const humOsc = ctx.createOscillator();
      humOsc.type = "sawtooth";
      humOsc.frequency.value = 100;
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = "lowpass";
      humFilter.frequency.value = 180;
      const officeGain = ctx.createGain();
      officeGain.gain.value = 0.0;
      humOsc.connect(humFilter);
      humFilter.connect(officeGain);
      officeGain.connect(master);
      humOsc.start();

      AudioSys.ctx = ctx;
      AudioSys.masterGain = master;
      AudioSys.noiseBuffer = buffer;
      AudioSys.ambientServerGain = serverGain;
      AudioSys.ambientOfficeGain = officeGain;
      AudioSys.initialized = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function applyMasterGain() {
    if (!AudioSys.masterGain || !AudioSys.ctx) return;
    const target = AudioSys.muted ? 0 : AudioSys.volume;
    AudioSys.masterGain.gain.setTargetAtTime(target, AudioSys.ctx.currentTime, 0.04);
  }

  AudioSys.unlock = function () {
    ensureContext();
  };

  AudioSys.setVolume = function (val) {
    AudioSys.volume = Math.max(0, Math.min(1, Number(val) || 0));
    applyMasterGain();
  };

  AudioSys.setMuted = function (muted) {
    AudioSys.muted = Boolean(muted);
    applyMasterGain();
  };

  AudioSys.getSettings = function () {
    return { volume: AudioSys.volume, muted: AudioSys.muted };
  };

  AudioSys.playFootstep = function (outdoor) {
    if (AudioSys.muted || AudioSys.volume <= 0) return;
    if (!ensureContext()) return;
    const now = AudioSys.ctx.currentTime;
    if (now - AudioSys.lastStepTime < 0.22) return;
    AudioSys.lastStepTime = now;

    const src = AudioSys.ctx.createBufferSource();
    src.buffer = AudioSys.noiseBuffer;

    const filter = AudioSys.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = outdoor ? 520 : 320;

    const gain = AudioSys.ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(AudioSys.masterGain);
    src.start(now);
    src.stop(now + 0.1);
  };

  AudioSys.playDoor = function (opening) {
    if (AudioSys.muted || AudioSys.volume <= 0) return;
    if (!ensureContext()) return;
    const now = AudioSys.ctx.currentTime;

    const osc = AudioSys.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(opening ? 140 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(opening ? 210 : 95, now + 0.16);

    const gain = AudioSys.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(AudioSys.masterGain);
    osc.start(now);
    osc.stop(now + 0.19);
  };

  AudioSys.playComputer = function (entering) {
    if (AudioSys.muted || AudioSys.volume <= 0) return;
    if (!ensureContext()) return;
    const now = AudioSys.ctx.currentTime;

    const osc = AudioSys.ctx.createOscillator();
    osc.type = "sine";
    if (entering) {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.06);
    } else {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(340, now + 0.06);
    }

    const gain = AudioSys.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(AudioSys.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  };

  AudioSys.playNotification = function (type) {
    if (AudioSys.muted || AudioSys.volume <= 0) return;
    if (!ensureContext()) return;
    const now = AudioSys.ctx.currentTime;

    const osc = AudioSys.ctx.createOscillator();
    osc.type = type === "erreur" ? "sawtooth" : "sine";
    if (type === "erreur") {
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(175, now + 0.09);
    } else if (type === "succes") {
      osc.frequency.setValueAtTime(587, now);
      osc.frequency.setValueAtTime(880, now + 0.07);
    } else {
      osc.frequency.setValueAtTime(620, now);
    }

    const gain = AudioSys.ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(AudioSys.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  };

  AudioSys.playPurchase = function () {
    if (AudioSys.muted || AudioSys.volume <= 0) return;
    if (!ensureContext()) return;
    const now = AudioSys.ctx.currentTime;

    [523.25, 659.25, 783.99].forEach(function (freq, idx) {
      const t = now + idx * 0.055;
      const osc = AudioSys.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      const gain = AudioSys.ctx.createGain();
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(AudioSys.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  };

  AudioSys.playAlarm = function () {
    if (AudioSys.muted || AudioSys.volume <= 0) return;
    if (!ensureContext()) return;
    const now = AudioSys.ctx.currentTime;
    [480, 360].forEach(function (freq, idx) {
      const t = now + idx * 0.14;
      const osc = AudioSys.ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, t);
      const gain = AudioSys.ctx.createGain();
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(AudioSys.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  };

  AudioSys.playRepairSuccess = function () {
    if (AudioSys.muted || AudioSys.volume <= 0) return;
    if (!ensureContext()) return;
    const now = AudioSys.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach(function (freq, idx) {
      const t = now + idx * 0.06;
      const osc = AudioSys.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      const gain = AudioSys.ctx.createGain();
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(AudioSys.masterGain);
      osc.start(t);
      osc.stop(t + 0.19);
    });
  };

  // Ajuste le volume des ambiances locales selon la position du joueur (sans allocation)
  AudioSys.updateAmbient = function (px, pz) {
    if (!AudioSys.initialized || !AudioSys.ctx || !AudioSys.ambientServerGain) return;
    if (AudioSys.muted || AudioSys.volume <= 0) {
      AudioSys.ambientServerGain.gain.setTargetAtTime(0, AudioSys.ctx.currentTime, 0.1);
      AudioSys.ambientOfficeGain.gain.setTargetAtTime(0, AudioSys.ctx.currentTime, 0.1);
      return;
    }

    // Distance à la salle des serveurs (centre ~ x=8.5, z=-5.5)
    const dxSrv = px - 8.5;
    const dzSrv = pz - (-5.5);
    const distSrv = Math.sqrt(dxSrv * dxSrv + dzSrv * dzSrv);
    const srvLevel = Math.max(0, Math.min(1, 1 - distSrv / 14)) * 0.055;

    // Distance au bureau / ordinateur (centre ~ x=0, z=-1.75)
    const dxPc = px - 0;
    const dzPc = pz - (-1.75);
    const distPc = Math.sqrt(dxPc * dxPc + dzPc * dzPc);
    const pcLevel = Math.max(0, Math.min(1, 1 - distPc / 9)) * 0.018;

    const t = AudioSys.ctx.currentTime;
    AudioSys.ambientServerGain.gain.setTargetAtTime(srvLevel, t, 0.12);
    AudioSys.ambientOfficeGain.gain.setTargetAtTime(pcLevel, t, 0.12);
  };

  CD.Audio = AudioSys;
})(window);
