/* Les rigs ne pilotent ni les collisions ni les dégâts. Les phases de combat et
   l'horloge de la dimension déterminent la pose, même après une pause. */
(function (CD) {
  "use strict";
  const T = THREE,
    { parts, group } = CD.Fittings;
  const coal = 0x101524,
    plate = 0x29334c,
    edge = 0x62768b,
    gold = 0xbc8253,
    white = 0xe3f6ff;
  const types = [
    { name: "Bastion", protocol: "Pare-feu", color: 0xff6048 },
    { name: "Sonde", protocol: "Intrusion", color: 0xffbe33 },
    { name: "Mue", protocol: "Ver réseau", color: 0xdf6cff },
  ];
  const armor = CD.Surfaces.coat(new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.63 }), "iron");
  armor.metalness = 0.53;
  armor.normalScale.setScalar(0.23);
  const hoop = new T.TorusGeometry(1, 0.058, 5, 24);
  const bevel = (() => {
    const path = new T.Shape();
    for (const [i, [x, y]] of [
      [-0.36, 0.5],
      [0.36, 0.5],
      [0.5, 0.34],
      [0.5, -0.33],
      [0.31, -0.5],
      [-0.31, -0.5],
      [-0.5, -0.33],
      [-0.5, 0.34],
    ].entries()) {
      if (!i) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return new T.ExtrudeGeometry(path, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
  })();
  function armorPart(parent, name, x, y, z, paint) {
    const mount = group(parent, x, y, z);
    mount.name = name;
    const k = parts(mount, armor);
    k.slab = (...a) => k.add(bevel, ...a);
    k.circle = (x, y, z, r, c, on = true) => k.add(hoop, x, y, z, r, r, r, c, on);
    paint(k);
    k.bake();
    return mount;
  }
  function rack(k, x, y, z, w, c, rows) {
    for (let j = 0; j < rows; j++) {
      const h = y - j * 0.097;
      k.slab(x, h, z, w, 0.087, 0.11, j % 2 ? plate : edge);
      k.box(x, h, z + 0.06, w * 0.87, 0.054, 0.013, coal);
      for (let i = 0; i < 5; i++)
        k.box(x + w * (0.05 - i * 0.103), h, z + 0.069, w * 0.035, 0.039, 0.012, edge);
      for (let i = 0; i < 2; i++)
        k.box(x + w * (0.251 + i * 0.087), h, z + 0.072, 0.023, 0.023, 0.017, (i + j) % 3 ? c : white, true);
    }
  }
  function seal(k, x, y, z, r, c) {
    k.slab(x, y, z, 0.41 * r, 0.293 * r, 0.078, coal);
    k.circle(x, y + 0.126 * r, z - 0.012, 0.136 * r, c);
    k.slab(x, y, z + 0.047, 0.342 * r, 0.234 * r, 0.029, c, true);
    k.box(x, y, z + 0.065, 0.049 * r, 0.123 * r, 0.02, coal);
    k.pin(x, y + 0.042 * r, z + 0.081, 0.054 * r, 0.031, coal, false, 0, 0, Math.PI / 2);
  }
  function lens(k, x, y, z, r, c) {
    k.pin(x, y, z, r, 0.1, coal, false, 0, 0, Math.PI / 2);
    k.circle(x, y, z + 0.059, r * 0.94, edge, false);
    k.circle(x, y, z + 0.061, r * 0.7, c);
    k.pin(x, y, z + 0.073, r * 0.475, 0.032, c, true, 0, 0, Math.PI / 2);
    k.pin(x, y, z + 0.093, r * 0.243, 0.022, white, true, 0, 0, Math.PI / 2);
  }
  function head(k, f, c) {
    const w = f === 0 ? 0.81 : f === 1 ? 0.59 : 0.54;
    k.slab(0, 0, 0, w, 0.49, 0.5, plate);
    k.slab(0, 0.177, 0.034, w + 0.047, 0.188, 0.522, edge);
    k.slab(0, 0.029, 0.274, w + 0.038, 0.231, 0.106, coal);
    if (f === 0) {
      k.box(0, 0.05, 0.334, w * 0.907, 0.034, 0.023, c, true);
      for (let i = -1; i <= 1; i++) k.box(i * 0.111, 0.021, 0.345, 0.033, 0.105, 0.032, white, true);
      for (let i = -2; i <= 2; i++) k.box(i * 0.071, -0.166, 0.259, 0.032, 0.111, 0.022, gold);
    } else if (f === 1) {
      lens(k, 0, 0.033, 0.297, 0.233, c);
      for (let n of [-1, 1]) lens(k, n * 0.29, 0.064, 0.276, 0.091, c);
    } else {
      for (const n of [-1, 1]) {
        k.box(n * 0.121, 0.028, 0.344, 0.222, 0.044, 0.023, c, true, n * 0.36);
        k.gem(n * 0.146, -0.179, 0.205, 0.06, 0.247, 0.097, edge, false, -n * 0.18);
      }
      k.gem(0, 0.127, 0.344, 0.048, 0.075, 0.05, white, true);
    }
    for (const n of [-1, 1]) {
      k.slab(n * (w / 2 + 0.033), 0.009, -0.06, 0.142, 0.332, 0.34, coal);
      k.box(n * (w / 2 + 0.038), -0.025, 0.119, 0.047, 0.147, 0.03, c, true);
      k.wire(
        [
          [n * w * 0.53, -0.075, -0.089],
          [n * w * 0.6, -0.306, 0.073],
          [n * 0.246, -0.387, 0.068],
        ],
        0.029,
        coal,
      );
    }
  }
  function wing(k, n, f, c) {
    if (f === 0) {
      k.slab(0, 0, 0, 0.34, 0.454, 0.43, edge);
      k.slab(n * 0.086, -0.264, 0.132, 0.332, 0.635, 0.37, coal, false, -n * 0.17);
      k.slab(n * 0.093, -0.24, 0.34, 0.404, 0.724, 0.129, plate);
      for (let i = 0; i < 4; i++)
        k.box(n * 0.1, -0.101 - 0.083 * i, 0.409, 0.312, 0.045, 0.02, i ? edge : c, !i);
      for (let j = 0; j < 3; j++) k.slab(n * (-0.014 + 0.107 * j), -0.601, 0.175, 0.094, 0.222, 0.163, gold);
    } else if (f === 1) {
      k.slab(n * 0.16, 0, 0, 0.353, 0.252, 0.315, edge);
      for (let j = 0; j < 3; j++) {
        k.slab(
          n * (0.322 - j * 0.072),
          0.087 - j * 0.18,
          -0.011,
          0.648,
          0.118,
          0.168,
          j === 0 ? edge : plate,
          false,
          n * 0.51,
        );
        k.box(n * (0.362 - j * 0.072), 0.1 - j * 0.18, 0.083, 0.46, 0.017, 0.024, c, true, n * 0.51);
      }
      k.wire(
        [
          [0, 0.01, 0],
          [n * 0.43, -0.21, 0.059],
          [n * 0.346, -0.462, 0.15],
        ],
        0.038,
        edge,
      );
      k.gem(n * 0.346, -0.47, 0.15, 0.046, 0.128, 0.057, c, true);
    } else {
      k.wire(
        [
          [0, 0, 0],
          [n * 0.263, 0.13, -0.018],
          [n * 0.479, 0.043, 0.15],
          [n * 0.451, -0.258, 0.256],
        ],
        0.069,
        plate,
      );
      k.slab(n * 0.421, 0.062, 0.105, 0.179, 0.251, 0.193, edge, false, n * 0.49);
      k.gem(n * 0.43, -0.289, 0.272, 0.087, 0.244, 0.09, c, true, -n * 0.22);
      k.wire(
        [
          [0, -0.056, 0.059],
          [n * 0.278, 0.065, 0.09],
          [n * 0.389, -0.13, 0.263],
        ],
        0.015,
        c,
        true,
      );
    }
  }
  function shape(f, c, big) {
    const root = new T.Group();
    armorPart(root, "centre", 0, 0, 0, (k) => {
      if (f === 0) {
        k.slab(0, -0.073, 0, 0.94, 0.898, 0.587, plate);
        rack(k, 0, 0.204, 0.285, 0.802, c, 4);
        k.slab(0, -0.307, 0.29, 0.573, 0.29, 0.184, edge);
        seal(k, 0, -0.339, 0.397, 0.806, c);
        for (const n of [-1, 1]) {
          k.slab(n * 0.427, -0.608, -0.077, 0.154, 0.474, 0.342, edge, false, -n * 0.134);
          k.box(n * 0.427, -0.651, 0.11, 0.056, 0.223, 0.037, c, true);
        }
      } else if (f === 1) {
        k.gem(0, -0.084, -0.057, 0.469, 0.612, 0.462, plate);
        k.circle(0, -0.095, 0.256, 0.267, c);
        for (const n of [-1, 1]) {
          k.slab(n * 0.234, -0.254, 0.26, 0.152, 0.531, 0.119, edge, false, -n * 0.564);
          k.box(n * 0.099, -0.22, 0.369, 0.182, 0.042, 0.026, c, true, -n * 0.654);
        }
        k.gem(0, -0.048, 0.42, 0.072, 0.118, 0.061, c, true);
        k.pin(0, -0.483, 0, 0.148, 0.115, coal, false);
        k.pin(0, -0.544, 0, 0.113, 0.029, c, true);
      } else {
        k.slab(0, 0.018, 0, 0.566, 0.494, 0.403, plate);
        for (const n of [-1, 1])
          for (let j = 0; j < 3; j++)
            k.box(n * 0.143, 0.139 - j * 0.123, 0.227, 0.292, 0.077, 0.079, j === 0 ? c : edge, !j, n * 0.38);
      }
      for (const n of [-1, 1]) {
        k.wire(
          [
            [n * 0.119, 0.275, -0.013],
            [n * 0.286, 0.32, -0.115],
            [n * 0.36, 0.097, 0.022],
          ],
          0.062,
          coal,
        );
        k.wire(
          [
            [n * 0.197, 0.196, 0.128],
            [n * 0.34, 0.34, 0.178],
            [n * 0.412, 0.117, 0.091],
          ],
          0.016,
          c,
          true,
        );
      }
    });
    armorPart(root, "tete", 0, f === 1 ? 0.254 : 0.422, 0, (k) => {
      head(k, f, c);
      for (const n of [-1, 1]) {
        if (f === 1) {
          k.pin(0.264 * n, 0.419, 0, 0.024, 0.434, edge, false, -n * 0.236);
          k.gem(0.314 * n, 0.642, 0, 0.034, 0.061, 0.034, c, true);
        }
        if (f === 2) k.slab(0.324 * n, 0.279, -0.094, 0.139, 0.528, 0.232, plate, false, -n * 0.36);
      }
    });
    for (const n of [-1, 1]) {
      armorPart(root, "bras" + n, n * (f === 0 ? 0.515 : 0.315), 0.09, 0, (k) => wing(k, n, f, c));
      if (f !== 2)
        armorPart(root, "patin" + n, n * 0.237, -0.446, 0, (k) => {
          if (f === 0) {
            k.pin(0, -0.19, 0, 0.093, 0.436, edge);
            k.slab(0, -0.416, 0.02, 0.243, 0.367, 0.26, plate);
            k.slab(0, -0.605, 0.053, 0.272, 0.162, 0.443, coal);
            k.box(0, -0.358, 0.162, 0.161, 0.032, 0.024, c, true);
          } else {
            k.slab(n * 0.029, -0.05, -0.09, 0.153, 0.31, 0.217, coal, false, n * 0.51);
            k.gem(n * 0.108, -0.249, -0.089, 0.046, 0.164, 0.037, c, true, n * 0.18);
          }
        });
    }
    if (f === 2)
      for (let i = 0; i < 6; i++)
        armorPart(root, "vertebre" + i, 0, -0.277 - 0.145 * i, -i * 0.053, (k) => {
          const w = 1 - i * 0.104;
          k.slab(0, 0, 0, 0.468 * w, 0.134, 0.373 * w, plate);
          k.box(0, 0.037, 0.19 * w, 0.261 * w, 0.027, 0.033, c, true);
          for (let n of [-1, 1])
            k.gem(n * 0.211 * w, -0.042, 0, 0.075, 0.127, 0.081, edge, false, -n * 0.597);
        });
    if (big)
      armorPart(root, "couronne", 0, 0, 0, (k) => {
        for (const n of [-1, 1]) {
          if (f === 0) {
            k.slab(n * 0.623, 0.421, -0.297, 0.312, 0.723, 0.458, plate, false, -n * 0.125);
            rack(k, n * 0.627, 0.59, -0.062, 0.295, c, 5);
            for (let j = 0; j < 3; j++) {
              const pts = [
                [n * 0.72, 0.426 - j * 0.137, -0.272],
                [n * (0.918 + j * 0.062), 0.21, -0.51],
                [n * 0.897, -0.624 - j * 0.094, -0.268],
                [n * 0.306, -0.512, -0.217],
              ];
              k.wire(pts, 0.034, j === 1 ? c : coal, j === 1);
            }
            k.gem(n * 0.562, 0.926, -0.342, 0.135, 0.492, 0.124, edge, false, -n * 0.245);
          } else if (f === 1) {
            k.slab(n * 0.276, -0.613, -0.172, 0.153, 0.979, 0.124, plate, false, n * 0.193);
            k.box(n * 0.279, -0.604, -0.098, 0.023, 0.872, 0.044, c, true, n * 0.193);
            k.gem(n * 0.548, 0.481, -0.218, 0.128, 0.729, 0.102, gold, false, -n * 0.29);
          } else {
            for (let j = 0; j < 4; j++) {
              const a = n * (0.468 + j * 0.144);
              k.wire(
                [
                  [n * 0.167, 0.439, -0.12],
                  [n * 0.361, 0.746, -0.099],
                  [a, 0.96 - j * 0.105, -0.077],
                  [a * 1.13, 1.31 - 0.093 * j, -0.021],
                ],
                0.047,
                j % 2 ? gold : plate,
              );
              k.gem(a * 1.13, 1.31 - j * 0.093, -0.021, 0.067, 0.153, 0.067, c, true);
              k.slab(
                n * (0.192 + j * 0.096),
                -0.59,
                -0.311 - 0.056 * j,
                0.131,
                1.18 - 0.08 * j,
                0.164,
                j % 2 ? plate : coal,
                false,
                n * 0.164,
              );
            }
          }
        }
        if (f === 1) seal(k, 0, -0.222, 0.457, 0.802, c);
        if (f === 2) seal(k, 0, -0.044, 0.32, 0.93, c);
      });
    return root;
  }
  const prototypes = [];
  function build(parent, f, big = false, tint = types[f].color) {
    const root = big ? shape(f, tint, true) : (prototypes[f] ??= shape(f, tint, false)).clone();
    parent.add(root);
    root.name = types[f].name;
    const size = big ? (f === 1 ? 1.57 : 1.47) : 0.907;
    root.scale.setScalar(size);
    const head = root.getObjectByName("tete"),
      arms = [-1, 1].map((n) => root.getObjectByName("bras" + n)),
      lower = Array.from({ length: f === 2 ? 6 : 2 }, (_, i) =>
        root.getObjectByName(f === 2 ? "vertebre" + i : "patin" + (i ? 1 : -1)),
      );
    const effect = group(parent);
    effect.name = "Paquets";
    effect.visible = false;
    const chips = parts(effect);
    for (let i = 0; i < 15; i++) {
      const a = 2.4 * i,
        r = 0.26 + (i % 7) * 0.07;
      chips.box(
        Math.cos(a) * r,
        Math.sin(a) * r,
        0.47 + 0.076 * (i % 3),
        i % 4 ? 0.073 : 0.249,
        0.028,
        0.039,
        i % 4 ? tint : white,
        true,
        a,
      );
    }
    chips.bake();
    const scan = new T.Mesh(
      new T.PlaneGeometry(1.63, 0.011),
      new T.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.83, depthWrite: false }),
    );
    scan.name = "Balayage";
    root.add(scan);
    const flash = new T.Mesh(
      new T.RingGeometry(0.778, 0.811, 40),
      new T.MeshBasicMaterial({
        color: tint,
        transparent: true,
        opacity: 0.78,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    flash.rotation.x = -Math.PI * 0.5;
    parent.add(flash);
    let previous = 0,
      recoil = 0,
      stamp = -1,
      phase = "";
    function pose(time, alert, strike, stun, hurt, ground) {
      if (stamp > time) previous = recoil = 0;
      if (stun > previous + 0.01 || hurt > 0.185) recoil = time + 0.38;
      previous = stun;
      stamp = time;
      const hit = Math.max(0, (recoil - time) / 0.38),
        pulse = Math.sin(time * (3 + f) + f),
        down = stun > 0;
      phase = down ? "rupture" : strike > 0.12 ? "attaque" : alert ? "verrouillage" : "veille";
      root.userData.phase = phase;
      const stride = Math.sin(time * (alert ? 10 : 4.66));
      root.position.y = down ? -0.05 : f === 0 ? 0.017 * Math.abs(stride) : 0.063 * pulse;
      root.position.z = down ? -0.112 : Math.min(strike, 0.6) * 0.233;
      root.rotation.x = (down ? 0.22 : 0) + strike * 0.116 - hit * 0.457;
      root.rotation.z = down ? 0.194 : f === 1 ? 0.096 * stride : 0.027 * pulse;
      head.rotation.y = down ? 0.12 : alert ? 0 : 0.376 * Math.sin(time * 1.8);
      head.rotation.x = down ? 0.39 : -0.084 * strike;
      arms.forEach((arm, i) => {
        const n = i ? 1 : -1;
        arm.rotation.z =
          n *
          (down
            ? -0.32
            : f === 0
              ? 0.07 * stride + strike * 0.667
              : f === 1
                ? 0.178 * pulse + strike * 0.526
                : -0.204 * pulse - 0.467 * strike);
        arm.rotation.x = down
          ? 0.21
          : f === 0
            ? -0.299 * n * stride - strike * 1.027
            : f === 1
              ? 0.484 * strike
              : -strike * 0.815;
      });
      lower.forEach((o, i) => {
        if (f === 2) {
          o.position.x = (0.011 + i * 0.028) * Math.sin(time * 4.4 - i * 0.611);
          o.position.z = -0.048 * i - 0.024 * i * strike;
          o.rotation.y = 0.264 * Math.sin(time * 3 - i * 0.52);
        } else o.rotation.x = (i ? 1 : -1) * (f === 0 ? 0.34 : 0.084) * (down ? 0 : stride);
      });
      scan.visible = alert && !down;
      scan.position.set(0, 0.064 + Math.sin(time * 4) * 0.277, 0.618);
      flash.visible = (alert || down) && !big;
      flash.position.y = ground + 0.046;
      flash.scale.setScalar(down ? 0.69 : 0.76 + 0.307 * strike);
      effect.visible = !!(hit || strike > 0.15 || down);
      effect.scale.setScalar(size * (0.88 + hit * 0.64 + 0.23 * strike));
      effect.rotation.z = time * (down ? -2.3 : 1.76);
      effect.position.x = hit * 0.08 * Math.sin(75 * time);
    }
    return { pose, root };
  }
  CD.Spectres = { build, types };
})(window.CD);
