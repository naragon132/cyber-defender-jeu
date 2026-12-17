/* La ronde des neuf sceaux. Mélodie originale en 6/8 et accompagnement généré localement.
   Une pulsation partagée par les cordes, le bourdon, les percussions et la flûte. */
(function (CD) {
  "use strict";
  const melody = [
    [76, 0, 79, 83, 81, 79],
    [78, 74, 0, 71, 74, 78],
    [72, 76, 79, 84, 83, 79],
    [78, 0, 75, 71, 0, 75],
    [76, 79, 83, 88, 86, 83],
    [81, 0, 84, 88, 84, 81],
    [83, 79, 76, 78, 81, 75],
    [76, 0, 0, 71, 74, 75],
    [79, 83, 86, 91, 90, 86],
    [83, 0, 81, 78, 74, 78],
    [81, 84, 88, 86, 84, 81],
    [80, 0, 83, 88, 0, 83],
    [84, 81, 76, 72, 76, 79],
    [78, 74, 71, 74, 78, 81],
    [83, 0, 79, 78, 76, 75],
    [76, 0, 0, 0, 71, 75],
  ];
  const bass = [40, 38, 36, 35, 40, 33, 35, 40, 43, 38, 33, 40, 33, 38, 35, 40];
  const step = 60 / 216;
  let ctx,
    session,
    at = 0,
    index = 0;
  function note(key, t, len, volume, type, bend = 0) {
    const src = ctx.createOscillator(),
      amp = ctx.createGain(),
      f = 440 * 2 ** ((key - 69) / 12);
    src.type = type;
    src.frequency.setValueAtTime(f, t);
    if (bend) src.frequency.exponentialRampToValueAtTime(f * bend, t + len);
    amp.gain.setValueAtTime(0.00001, t);
    amp.gain.exponentialRampToValueAtTime(volume, t + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.00001, t + len);
    src.connect(amp);
    amp.connect(session);
    src.onended = () => {
      src.disconnect();
      amp.disconnect();
    };
    src.start(t);
    src.stop(t + len + 0.01);
  }
  function beat(i, t) {
    const bar = Math.floor(i / 6) % 16,
      p = i % 6,
      n = melody[bar][p],
      root = bass[bar];
    if (n) {
      note(n, t, 0.63, 0.064, "sine");
      note(n - 12, t, 0.34, 0.029, "triangle");
      note(n, t + 0.17, 0.52, 0.011, "sine");
    }
    if (p === 0) {
      note(root, t, 2.4, 0.08, "triangle");
      note(root + 7, t, 1.9, 0.027, "sine");
    }
    if (p === 0 || p === 3) {
      note(43, t, 0.38, 0.117, "sine", 0.34);
      note(root + 12, t, 0.7, 0.045, "triangle");
    } else note(root + (p === 2 ? 24 : 19), t, 0.24, 0.017, "triangle");
    if (p === 5 || p === 2) note(90, t, 0.077, 0.007, "square", 0.5);
  }
  function update(active) {
    if (!CD.Audio.ctx || !CD.Audio.masterGain) return;
    ctx = CD.Audio.ctx;
    if (!active || CD.Audio.muted) {
      if (session) {
        const old = session;
        old.gain.setTargetAtTime(0, ctx.currentTime, 0.065);
        setTimeout(() => old.disconnect(), 420);
        session = null;
      }
      return;
    }
    if (!session) {
      session = ctx.createGain();
      session.connect(CD.Audio.masterGain);
      at = ctx.currentTime + 0.03;
    }
    if (at < ctx.currentTime) at = ctx.currentTime + 0.015;
    while (at < ctx.currentTime + 0.43) {
      beat(index++ % 96, at);
      at += step;
    }
  }
  CD.Score = { update };
})(window.CD);
