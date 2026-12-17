/* Le vestiaire a son propre éclairage et sa caméra. Les dimensions sont
   recalculées seulement quand la taille CSS de l'aperçu change. */
(function (CD) {
  "use strict";
  const T = THREE;
  const { group, parts, panel } = CD.Fittings;
  function outfit(model) {
    const p = model.userData.parts;
    const k = parts(p.torsoGroup);
    for (const n of [-1, 1]) {
      k.box(n * 0.157, 0.247, 0.122, 0.027, 0.449, 0.011, 0x263244);
      k.box(n * 0.157, 0.2, 0.13, 0.033, 0.059, 0.013, 0xb5ab91);
      k.box(n * 0.093, 0.146, 0.124, 0.082, 0.056, 0.018, 0x263647);
      k.box(n * 0.092, 0.167, 0.137, 0.081, 0.013, 0.013, 0x9caab9);
    }
    k.box(0, 0.224, 0.124, 0.007, 0.449, 0.009, 0x192331);
    k.box(0, 0.346, 0.131, 0.014, 0.028, 0.012, 0xcacdd6);
    k.box(0, 0.049, 0, 0.435, 0.063, 0.272, 0x18202d);
    k.box(0, 0.049, 0.138, 0.079, 0.049, 0.012, 0x9eaeaf);
    for (let i = 0; i < 5; i++)
      k.box(
        0.048 + i * 0.017,
        0.337,
        0.13,
        0.012,
        0.042,
        0.022,
        [0x485867, 0xe68c47, 0x374555, 0x386f88, 0xb9b497][i],
      );
    for (let j = 0; j < 3; j++) k.box(-0.1, 0.309 + j * 0.014, 0.138, 0.054, 0.005, 0.006, 0x1e2c34);
    k.bake();
    for (const [leg, n] of [
      [p.leftLeg, -1],
      [p.rightLeg, 1],
    ]) {
      const bag = parts(leg);
      bag.box(0, -0.445, 0.072, 0.118, 0.123, 0.062, 0x263243);
      bag.box(0, -0.467, 0.101, 0.087, 0.013, 0.012, 0x849ab1);
      bag.box(n * 0.088, -0.229, 0.007, 0.05, 0.148, 0.135, 0x33404b);
      bag.box(n * 0.106, -0.188, 0.009, 0.035, 0.038, 0.147, 0x141e2e);
      bag.box(0, -0.861, 0.042, 0.151, 0.032, 0.252, 0x0d1523);
      bag.bake();
    }
  }
  function init(stage, portrait, lens, renderer) {
    const steel = 0x203146,
      shine = 0xa7fbff,
      slate = 0x132034,
      brass = 0xc8996e;
    const k = parts(stage);
    k.box(0, -0.164, 0, 9, 0.087, 6, slate);
    k.pin(0, -0.071, 0, 0.863, 0.128, steel);
    k.pin(0, -0.063, 0, 0.873, 0.014, shine, true);
    k.pin(0, -0.007, 0, 0.769, 0.014, 0x1e3145);
    k.pin(0, 0.002, 0, 0.441, 0.003, 0x0a1524);
    for (const n of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = n * (1.532 + 0.428 * j);
        k.box(x, 1.44, -1.218, 0.401, 3.124, 0.644, steel);
        k.box(x, 1.442, -0.891, 0.379, 3.071, 0.041, slate);
        for (let l = 0; l < 7; l++) k.box(x, 0.217 + l * 0.056, -0.862, 0.286, 0.018, 0.021, 0x344c61);
        k.box(x, 1.727, -0.861, 0.295, 0.141, 0.029, 0x344459);
        k.box(x, 1.727, -0.842, 0.236, 0.065, 0.018, brass, true);
        k.box(x - n * 0.119, 1.012, -0.847, 0.023, 0.276, 0.043, brass);
      }
      k.box(n * 1.231, 1.44, -1.16, 0.124, 3.127, 0.432, slate);
      k.box(n * 1.218, 1.387, -0.934, 0.041, 2.733, 0.054, jewel(n), true);
      k.box(n * 0.978, 0.3, -1.733, 0.031, 1.087, 0.078, steel);
      k.box(n * 0.936, 0.129, -1.75, 0.569, 0.437, 0.281, steel);
      k.box(n * 0.936, 0.237, -1.6, 0.416, 0.017, 0.024, shine, true);
    }
    k.bake();
    function jewel(n) {
      return n > 0 ? 0xffbe89 : 0x74e9ff;
    }
    panel(stage, 0, 1.328, -1.995, 3.1, 3.032, 0, (c, w, h) => {
      let grd = c.createRadialGradient(w / 2, h * 0.45, 11, w / 2, h * 0.45, h * 0.63);
      grd.addColorStop(0, "#406281");
      grd.addColorStop(0.69, "#1b3148");
      grd.addColorStop(1, "#081525");
      c.fillStyle = grd;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#a5eaff13";
      for (let j = 0; j < w; j += 30) for (let y = 0; y < h; y += 30) c.fillRect(j, y, 3, 3);
      c.fillStyle = "#6cd1e623";
      c.font = "900 342px monospace";
      c.fillText("03", 172, 424);
      c.fillStyle = "#aadbec";
      c.font = "bold 23px monospace";
      c.textAlign = "center";
      c.fillText("CENTRE   /   DE   VEILLE", w / 2, 125);
    });
    const rim = new T.PointLight(0xff9859, 1.87, 4);
    rim.position.set(1.43, 1.62, -0.52);
    stage.add(rim);
    const rotor = group(stage),
      m = parts(rotor);
    for (let j = 0; j < 60; j++) {
      const a = (2 * Math.PI * j) / 60;
      m.box(
        Math.sin(a) * 0.719,
        0.008,
        Math.cos(a) * 0.719,
        0.011,
        0.008,
        j % 5 ? 0.038 : 0.098,
        j % 5 ? 0x429aaa : 0x75eeff,
        true,
        0,
        a,
      );
    }
    m.bake();
    let w = 0,
      h = 0;
    const canvas = document.getElementById("portrait");
    return (time) => {
      if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        lens.aspect = w / Math.max(1, h);
        lens.updateProjectionMatrix();
        renderer.setSize(Math.min(w * 2, 1200), Math.min(h * 2, 768), false);
      }
      rotor.rotation.y = time * 0.143;
    };
  }
  CD.Locker = { init, outfit };
})(window.CD);
