/* Mélange local Web Audio. Un graphe partagé par toutes les visites. */
(function (CD) {
  "use strict";
  let ctx,
    last = "",
    time = 0,
    until = 0;
  const levels = new Map();
  function channel(name) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(CD.Audio.masterGain);
    levels.set(name, gain);
    return gain;
  }
  function voice(bus, source, frequency, vol, speed = 0, depth = 0) {
    const noise = source === "noise",
      osc = noise ? ctx.createBufferSource() : ctx.createOscillator();
    const gain = ctx.createGain(),
      filter = ctx.createBiquadFilter();
    if (noise) {
      osc.buffer = CD.Audio.noiseBuffer;
      osc.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = frequency;
    } else {
      osc.type = source;
      osc.frequency.value = frequency;
      filter.frequency.value = 3600;
    }
    gain.gain.value = vol;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    if (speed) {
      const mod = ctx.createOscillator(),
        amp = ctx.createGain();
      mod.frequency.value = speed;
      amp.gain.value = depth;
      mod.connect(amp);
      amp.connect(noise ? filter.frequency : osc.frequency);
      mod.start();
    }
    osc.start();
  }
  function init() {
    ctx = CD.Audio.ctx;
    const cafe = channel("Data Cafe");
    voice(cafe, "triangle", 76, 0.04, 0.16, 1.3);
    voice(cafe, "noise", 310, 0.05, 0.22, 60);
    const office = channel("Office");
    for (let j = 0; j < 4; j++) voice(office, "noise", 300 + j * 147, 0.026, 1.23 + j * 0.5, 190);
    const alley = channel("Ruelle");
    voice(alley, "noise", 240, 0.074, 0.15, 125);
    voice(alley, "noise", 1710, 0.008, 1.2, 470);
    const dream=channel("Citadelle");
    voice(dream,"noise",184,.057,.12,115);
    voice(dream,"sine",41.2,.032,.162,.52);
    voice(dream,"sine",123.47,.012,.09,.48);
    const wood = channel("Forêt des Cendres");
    voice(wood, "noise", 310, 0.09, 0.095, 171);
    voice(wood, "sine", 55, 0.033, 0.08, 0.54);
    voice(wood, "sine", 82.41, 0.016, 0.147, 0.38);
    voice(wood, "noise", 1450, 0.009, 0.29, 590);
    voice(channel("Atelier 24"), "triangle", 94, 0.013, 0.26, 1);
    voice(channel("Rue extérieure"), "noise", 175, 0.044, 0.18, 58);
  }
  function transient(zone) {
    const fire = zone === "Ruelle",
      woods = zone === "Forêt des Cendres";
    const osc = fire ? ctx.createBufferSource() : ctx.createOscillator(),
      gain = ctx.createGain();
    if (fire) osc.buffer = CD.Audio.noiseBuffer;
    else {
      osc.type = "sine";
      osc.frequency.value = woods
        ? [164.81, 246.94, 329.63][Math.floor(Math.random() * 3)]
        : 480 + Math.random() * 180;
    }
    const duration = fire ? 0.044 : woods ? 3.5 : 0.072,
      now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(fire ? 0.042 : woods ? 0.025 : 0.007, now + duration * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(levels.get(zone));
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start();
    osc.stop(now + duration);
  }
  CD.Soundscape = {
    update(zone, dt) {
      if (!CD.Audio.ctx) return;
      if (!ctx) init();
      time += dt;
      if (zone !== last) {
        for (const [name, bus] of levels)
          bus.gain.setTargetAtTime(name === zone ? 1 : 0, ctx.currentTime, 0.25);
        last = zone;
        until = time + 0.5;
      }
      if (zone === "Ruelle") {
        const p = CD.Player.pos;
        levels
          .get(zone)
          .gain.setTargetAtTime(
            Math.max(0.26, 1.2 - Math.hypot(p.x + 6.38, p.z - 2.41) * 0.14),
            ctx.currentTime,
            0.15,
          );
      }
      if (["Office", "Ruelle", "Forêt des Cendres"].includes(zone) && time > until && !CD.Audio.muted) {
        transient(zone);
        until =
          time +
          (zone === "Ruelle"
            ? 0.09 + Math.random() * 0.38
            : zone === "Office"
              ? 0.18 + Math.random() * 1.5
              : 3.6 + Math.random() * 4);
      }
    },
  };
})(window.CD);
