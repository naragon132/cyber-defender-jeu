/* Le gain est déjà sauvegardé quand la vision débute. Recharger pendant le
   fondu conduit au bureau, sans seconde attribution de la récompense. */
(function (CD) {
  "use strict";
  let remaining = 0,
    model,
    veil,
    orbit;
  function init(cam) {
    model = new THREE.Group();
    cam.add(model);
    model.visible = false;
    const relic = CD.Regalia.chalice(model, 0, -0.24, 0, 0.49);
    relic.rotation.x = 0.15;
    orbit = new THREE.Group();
    model.add(orbit);
    const ray = new THREE.OctahedronGeometry(1),
      glow = new THREE.MeshBasicMaterial({ color: 0xffe6aa });
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        m = new THREE.Mesh(ray, glow);
      m.position.set(0.34 * Math.sin(a), 0.34 * Math.cos(a), -0.13);
      m.scale.set(0.008, j % 3 === 0 ? 0.092 : 0.035, 0.008);
      m.rotation.z = -a;
      orbit.add(m);
    }
    CD.Finish.halo(model, 0, 0, -0.2, 0xffba57, 1.56);
    veil = document.getElementById("awakening");
  }
  function stop() {
    if (!model) return;
    model.visible = false;
    veil.hidden = true;
    remaining = 0;
    document.body.classList.remove("vision");
  }
  function play() {
    remaining = 3.35;
    model.visible = true;
    veil.hidden = false;
    document.body.classList.add("vision");
    CD.Player.clearKeys();
    const { ctx, masterGain, muted } = CD.Audio;
    if (!ctx || muted) return;
    [220, 330, 440, 554.36, 659.26, 880, 1108.72].forEach((hz, j) => {
      const o = ctx.createOscillator(),
        a = ctx.createGain(),
        t = ctx.currentTime + j * 0.157;
      o.type = "sine";
      o.frequency.value = hz;
      o.connect(a);
      a.connect(masterGain);
      a.gain.setValueAtTime(0.0001, t);
      a.gain.exponentialRampToValueAtTime(0.104, t + 0.044);
      a.gain.exponentialRampToValueAtTime(0.0001, t + 2);
      o.onended = () => {
        o.disconnect();
        a.disconnect();
      };
      o.start(t);
      o.stop(t + 2.01);
    });
  }
  function draw(dt) {
    if (!remaining) return;
    remaining -= dt;
    const k = CD.Player.keys;
    if (
      remaining <= 0 ||
      k.left ||
      k.right ||
      k.forward ||
      k.backward ||
      CD.Player.mode !== "FPS" ||
      CD.Wardrobe.camera ||
      CD.Field.open
    )
      return stop();
    const elapsed = 3.35 - remaining,
      u = Math.min(1, elapsed * 1.35);
    model.position.set(0, -0.57 * (1 - u) ** 3 + 0.019 * Math.sin(elapsed * 3), -0.74);
    model.rotation.y = elapsed * 1.82;
    orbit.rotation.z = elapsed * 0.53;
    model.scale.setScalar(
      (Math.min(1, remaining * 2.35) * Math.tan((CD.Camera.camera.fov * Math.PI) / 360)) / 0.7,
    );
    veil.style.opacity = Math.min(1, remaining * 1.65, elapsed * 4);
  }
  CD.Awakening = {
    init,
    play,
    stop,
    draw,
    get active() {
      return remaining > 0;
    },
  };
})(window.CD);
