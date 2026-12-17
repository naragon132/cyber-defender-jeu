/* Boutiques et extérieurs. Le mobilier reste dans les volumes de collision existants. */
(function (CD) {
  "use strict";
  const T = THREE,
    { group, parts, panel } = CD.Fittings,
    { wash } = CD.Floors,
    black = 0x141522,
    metal = 0x374154,
    copper = 0xaf6235,
    warm = 0xffd49d,
    mint = 0x6cf8d7,
    rose = 0xff769e;
  function build(scene, { room, strip, windowBay, ceiling, lamp, led, print, meter, animated }) {
    function plaque(g, x, y, z, w, h, ang, line, col, bg = "#101827") {
      return panel(g, x, y, z, w, h, ang, (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.fillStyle = col;
        c.fillRect(0, 0, W * 0.012, H);
        print(c, line, 37, H * 0.7, H * 0.56, col, W - 66);
      });
    }
    function pendant(g, k, x, z, y, d, tint) {
      k.pin(x, y - d * 0.5, z, 0.012, d, black);
      k.pin(x, y - d, z, 0.074, 0.16, copper);
      k.add(new T.CylinderGeometry(0.075, 0.22, 0.21, 16), x, y - d - 0.085, z, 1, 1, 1, metal);
      k.pin(x, y - d - 0.196, z, 0.198, 0.032, tint, true);
      lamp(g, x, y - d - 0.23, z, tint, 0.86);
    }
    function cafe(g, k) {
      const { box, wire, pin } = k;
      ceiling(k, 17.5, -8.72, 3.108, 6.26, 6.26);
      for (let i = 0; i < 32; i++)
        box(14.51 + i * 0.193, 1.58, -11.8, 0.093, 3, 0.14, i % 4 ? 0x894337 : 0x502537);
      box(17.5, 2.638, -11.7, 6.19, 0.759, 0.104, 0x231529);
      box(17.5, 2.281, -11.631, 6.15, 0.027, 0.039, rose, true);
      panel(
        g,
        17.5,
        2.675,
        -11.637,
        5.81,
        0.587,
        0,
        (c, w, h) => {
          c.fillStyle = "#1d1326";
          c.fillRect(0, 0, w, h);
          c.fillStyle = "#ffc48f";
          c.font = "italic bold 75px Georgia";
          c.fillText("Data Café", 532, 104);
          print(c, "P L A Y   /   0 3", 83, 91, 36, "#ea82b0");
          for (let j = 0; j < 20; j++) {
            c.fillStyle = j % 3 ? "#ff716f" : "#ffd197";
            const a = Math.sin(j * 0.68) * 24;
            c.fillRect(w - 457 + j * 17, 45 - a, 11, 65 + a * 2);
          }
        },
        1536,
      );
      for (let i = 0; i < 3; i++) {
        const x = 15.84 + i * 1.66,
          light = [0xe577bb, 0xff9770, 0xa38cff][i];
        const tint = ["#ff7acd", "#ffbe70", "#c198ff"][i];
        box(x, 2.173, -10.65, 1.49, 0.233, 0.22, black);
        plaque(g, x, 2.176, -10.535, 1.377, 0.19, 0, "0" + (i + 1) + "   DOPAMINE.GG", tint);
        for (const n of [-1, 1]) {
          for (let j = 0; j < 8; j++)
            box(x + n * (0.25 + 0.039 * j), 0.51, -10.706, 0.02, 0.22, 0.029, metal);
          for (let j = 0; j < 5; j++)
            box(x + n * (0.39 + j * 0.048), 1.052, -10.207, 0.018, 0.044, 0.026, light, true);
          box(x + n * 0.532, 0.79, -10.681, 0.063, 0.272, 0.091, metal);
        }
        for (let j = 0; j < 3; j++)
          box(
            x,
            0.263 + j * 0.044,
            -10.698,
            1.28 - j * 0.104,
            0.018,
            0.065,
            j === 0 ? light : metal,
            j === 0,
          );
        led(g, x, 1.808, -10.041, light, 0.68, 2.83);
        wash(x, -10.02, 1.06, 2.72, tint);
      }
      for (const z of [-8.65, -7.3]) {
        pendant(g, k, 19.92, z, 3.12, 0.749, warm);
        pin(19.99, 0.89, z, 0.066, 0.148, 0xf2dfa7);
        pin(19.99, 0.964, z, 0.051, 0.003, 0x372323);
      }
      windowBay(g, k, 20.62, 1.862, -8.02, 3.33, 1.61, -Math.PI / 2);
      for (let j = 0; j < 6; j++) box(20.573, 0.264 + 0.116 * j, -8.08, 0.085, 0.097, 3.83, 0x693732);
      for (const y of [1.73, 2.227]) {
        box(14.467, y, -7.84, 0.249, 0.055, 2.73, copper);
        box(14.59, y - 0.019, -7.84, 0.02, 0.024, 2.72, warm, true);
        for (let j = 0; j < 11; j++) {
          const z = -9 + j * 0.228,
            h = 0.184 + (j % 4) * 0.042;
          pin(14.466, y + 0.028 + h * 0.5, z, 0.076, h, j % 2 ? 0xbe8464 : 0x688883);
          pin(14.466, y + 0.03 + h, z, 0.079, 0.031, 0x422524);
        }
      }
      plaque(g, 14.431, 2.72, -7.755, 2.824, 0.39, Math.PI / 2, "ESPRESSO    /    24 H", "#ffb483");
      box(15.189, 1.368, -8.446, 0.028, 0.141, 0.466, black);
      for (let i = 0; i < 3; i++) box(15.207, 1.368, -8.559 + i * 0.108, 0.028, 0.037, 0.041, mint, true);
      for (let j = 0; j < 13; j++) box(15.35, 0.517, -8.94 + j * 0.194, 0.04, 0.838, 0.086, copper);
      led(g, 15.2, 2.21, -7.49, 0xffb875, 1.54, 4);
      wash(15.42, -7.86, 1.66, 2.72, "#f6965b");
      wash(19.84, -7.63, 1.33, 2.77, "#d195ff");
      wire(
        [
          [14.41, 2.9, -6.8],
          [14.5, 2.92, -9.6],
          [15.4, 2.91, -11.6],
        ],
        0.021,
        metal,
      );
    }
    function atelier(g, k) {
      const { box, pin } = k;
      ceiling(k, 24.6, 8.85, 3.217, 6.15, 6.51);
      for (const side of [-1, 1]) {
        const x = 24.6 + 1.6 * side;
        box(x, 2.906, 11.882, 2.51, 0.17, 0.618, black);
        box(x, 2.794, 11.688, 2.388, 0.074, 0.161, mint, true);
        for (const n of [-1, 1]) {
          box(x + n * 1.221, 1.488, 12.074, 0.089, 2.978, 0.157, metal);
          for (let i = 0; i < 6; i++)
            box(x - 0.92 + i * 0.366, 1.444 + (n > 0 ? 0.67 : 0), 11.807, 0.203, 0.077, 0.022, 0xd7d8ce);
        }
        for (let j = 0; j < 14; j++) box(x - 1.026 + j * 0.158, 0.523, 9.803, 0.073, 0.83, 0.052, 0x374248);
        box(x, 0.871, 9.781, 2.253, 0.043, 0.045, mint, true);
        box(x, 0.223, 9.781, 2.25, 0.04, 0.048, black);
        pendant(g, k, x, 9.61, 3.23, 0.422, warm);
        const wx = 24.6 + side * 3.072,
          rz = (-side * Math.PI) / 2;
        box(wx, 1.78, 8.681, 0.124, 2.046, 4.137, black);
        for (let j = 0; j < 28; j++)
          box(
            wx - side * 0.074,
            1.744,
            6.76 + j * 0.141,
            0.031,
            1.924,
            0.076,
            side < 0 ? 0x634436 : 0x13433c,
          );
        for (let j = 0; j < 9; j++) {
          const z = 7.021 + j * 0.397;
          box(wx - side * 0.115, 1.889, z, 0.1, 0.036, 0.049, copper);
          if (side < 0) {
            pin(wx + 0.182, 1.581, z, 0.026, 0.606, 0x8798a1);
            pin(wx + 0.183, 1.377, z, 0.056, 0.205, j % 2 ? 0xbc743e : 0x339182);
            box(wx + 0.167, 1.886, z, 0.095, 0.138, 0.17, metal);
          } else {
            for (let s of [-1, 1])
              box(wx - 0.158, 1.724, z + s * 0.068, 0.065, 0.34, 0.087, 0x101924, false, 0, 0, 0.41 * s);
            box(wx - 0.158, 1.526, z, 0.094, 0.316, 0.169, j % 2 ? 0xb96443 : 0x2a7087);
            box(wx - 0.216, 1.57, z, 0.026, 0.039, 0.096, 0xccddd6);
          }
        }
        plaque(
          g,
          wx - side * 0.11,
          2.374,
          8.691,
          3.477,
          0.418,
          rz,
          side < 0 ? "01   /   DIAGNOSTIC" : "02   /   ACCRÉDITATIONS",
          "#8bf3cc",
        );
        led(g, x, 1.87, 9.117, 0xffbd76, 1, 4.35);
        wash(x, 9.56, 1.6, 1.87, "#63fdcb");
      }
      for (let i = 0; i < 3; i++) {
        const x = 25.49 + 0.71 * i;
        for (const n of [-1, 1]) box(x + 0.18 * n, 1.131, 10.05, 0.049, 0.12, 0.02, 0xcdb073);
        box(x, 1.043, 10.047, 0.31, 0.035, 0.02, metal);
      }
      for (const x of [22.12, 24.6, 27.08]) pin(x, 3.166, 7.77, 0.035, 0.149, metal);
      strip(k, 24.6, 3.11, 7.77, 5.8, warm);
    }
    function shop(g, k) {
      const { box, pin } = k;
      ceiling(k, 39, 0, 3.391, 9.72, 8.907);
      for (const n of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const x = 36.4 + j * 1.6;
          for (const z of [3.29, 4.04]) box(x, 1.46, n * z, 1.54, 0.041, 0.046, brass);
          for (const s of [-1, 1]) box(x + s * 0.726, 1.164, n * 3.93, 0.035, 0.651, 0.044, brass);
          box(x, 1.505, n * 3.67, 1.526, 0.054, 0.83, black);
          box(x, 1.481, n * 3.27, 1.385, 0.029, 0.08, warm, true);
          for (let l = 0; l < 11; l++)
            box(x - 0.663 + l * 0.132, 0.43, n * 3.312, 0.051, 0.786, 0.024, 0x90614b);
          box(x, 0.82, n * 3.305, 1.43, 0.017, 0.041, 0xe7be82, true);
          pin(x, 3.183, n * 3.107, 0.11, 0.364, metal);
          pin(x, 3, n * 3.107, 0.1, 0.023, warm, true);
          wash(x, n * 3, 1.129, 1.296, "#ffd28c");
        }
        box(38, 2.795, n * 4.41, 4.69, 0.105, 0.15, metal);
        strip(k, 38, 2.792, n * 4.29, 4.69, warm);
        for (let j = 0; j < 3; j++) box(43.886, 1.74, n * (1.9 + j * 0.134), 0.122, 3.42, 0.061, copper);
        led(g, 37.87, 1.9, n * 2.94, 0xffb96c, 1.21, 4.5);
        box(43.843, 1.667, n * 1.657, 0.117, 2.816, 0.034, warm, true);
      }
      for (const x of [36, 38, 40, 42]) for (const z of [-2, 2]) pin(x, 3.362, z, 0.027, 0.08, metal);
      panel(g, 41.601, 1.204, 0.8, 0.318, 0.186, -Math.PI / 2, meter("SAV"));
      box(41.28, 1.03, 0, 0.045, 0.055, 3.48, warm, true);
      for (let j = 0; j < 26; j++) box(43.884, 0.68, -1.62 + j * 0.13, 0.09, 1.36, 0.059, 0x824c35);
      for (let j = 0; j < 3; j++) pendant(g, k, 41.55, (j - 1) * 1.265, 3.38, 0.716, warm);
      wash(40.77, 0, 1.288, 2.76, "#ffb963");
    }
    const brass = 0xb99464;
    function street(g, k) {
      const { box, wire, pin } = k;
      for (const n of [-1, 1]) {
        for (let j = 0; j < 5; j++) {
          const x = 14.93 + 4.41 * j;
          box(x, 4.414, n * 5.368, 0.173, 8.769, 0.238, metal);
          for (let m = 0; m < 4; m++) box(x, 1.9 + m * 1.614, n * 5.258, 0.219, 0.096, 0.071, copper);
        }
        box(24, 3.347, n * 5.27, 19.83, 0.156, 0.371, metal);
        for (let j = 0; j < 4; j++) box(24, 4.06 + j * 1.508, n * 5.448, 19.9, 0.095, 0.172, 0x394252);
        for (let j = 0; j < 12; j++) box(14.716 + j * 1.69, 0.105, 3.573 * n, 0.35, 0.017, 0.074, 0xa5966b);
        for (const [x, z, c] of [
          [17.5, -5.074, rose],
          [24.6, 5.074, mint],
        ]) {
          if (z * n < 0) continue;
          box(x, 3.312, z, 6.36, 0.135, 0.796, black);
          box(x, 3.246, z - n * 0.385, 6.28, 0.052, 0.054, c, true);
          for (const side of [-1, 1]) {
            box(x + side * 3.01, 1.6, z + n * 0.276, 0.078, 3.2, 0.111, metal);
            box(x + side * 3.01, 1.7, z + n * 0.232, 0.032, 2.94, 0.04, c, true);
          }
          wash(x, z - 0.91 * n, 4, 2.979, n < 0 ? "#fa5492" : "#59eacc");
          led(g, x, 2.7, n * 4.56, c, 1.72, 6);
        }
        for (const y of [5.26, 5.477])
          wire(
            [
              [14.17, y, n * 5.25],
              [19.332, y - 1.107, n * 5.17],
              [24, y, n * 5.25],
              [28.57, y - 0.732, n * 5.2],
              [33.97, y, n * 5.26],
            ],
            0.027,
            black,
          );
      }
      for (const x of [18.227, 28.16]) {
        const pts = [
          [x, 6.094, -5.42],
          [x + 0.517, 5.24, 0.037],
          [x, 6.094, 5.42],
        ];
        const cable = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
        wire(pts, 0.026, black);
        for (let j = -4; j <= 4; j++) {
          const { x: a, y, z } = cable.getPoint(0.5 + j * 0.1);
          pin(a, y - 0.082, z, 0.041, 0.22, black);
          pin(a, y - 0.192, z, 0.061, 0.099, warm, true);
        }
      }
      for (let j = 0; j < 13; j++)
        box(34.033, 3.01 + j * 0.088, 0, 0.14, 0.071, 10.883, j % 2 ? metal : black);
      box(33.97, 3.47, 0, 0.24, 0.14, 10, metal);
      strip(k, 33.871, 3.51, 0, 9.87, warm, Math.PI / 2);
      for (const [x, n] of [
        [19.5, 1],
        [29, -1],
      ])
        wash(x, 2.8 * n, 1.734, 1.932, "#c99357");
      led(g, 33.29, 3.06, 0, 0xffb968, 1.73, 6);
      wash(33.18, 0, 3.7, 4.4, "#ecad5c");
    }
    function alley(g, k) {
      const { box, wire, pin } = k;
      for (let j = 0; j < 11; j++) {
        const x = -10.23 + j * 0.574;
        box(x, 1.64, 5.757, 0.533, 3.277, 0.037, j % 2 ? metal : 0x2a333f);
        for (let l = 0; l < 3; l++) box(x - 0.183 + l * 0.179, 1.64, 5.717, 0.024, 3.276, 0.076, black);
      }
      box(-7.31, 3.38, 5.783, 6.43, 0.158, 0.426, metal);
      for (let j = 0; j < 5; j++) {
        const d = -4.53 + j * 2.3;
        box(-10.346, 4.394, d, 0.109, 1.71, 1.79, black);
        box(-10.28, 4.393, d, 0.045, 1.491, 1.56, j % 3 ? 0xffbe7b : 0x2d475c, true);
        box(-10.219, 4.393, d, 0.09, 1.481, 0.073, black);
        box(-10.229, 4.591, d, 0.068, 0.074, 1.566, black);
        box(-10.285, 3.554, d, 0.32, 0.073, 1.84, steel);
      }
      for (let j = 0; j < 3; j++) {
        pin(-10.312, 2.738, -2.066 + j * 0.231, 0.081, 5.496, j === 1 ? copper : metal);
        for (let i = 0; i < 6; i++) pin(-10.312, 0.213 + i * 0.93, -2.066 + j * 0.231, 0.103, 0.057, black);
      }
      for (let j = 0; j < 3; j++)
        wire(
          [
            [-10.4, 4 + j * 0.17, -0.41],
            [-7.58, 3.499 + j * 0.17, -0.89],
            [-4.091, 3.05 + j * 0.07, -2.59],
          ],
          0.019,
          black,
        );
      for (const z of [-1.6, 1.53]) {
        const x = -4.181;
        box(x, 1.694, z, 0.064, 3.25, 0.15, metal);
        box(x - 0.038, 1.772, z, 0.022, 1.916, 0.041, 0x8db7e2, true);
      }
      plaque(g, -4.649, 1.87, -5.782, 1.093, 0.724, 0, "←  RELAIS", "#f6d692");
      box(-7.38, 2.58, -5.822, 3.44, 0.107, 0.116, 0x8ce3c8, true);
      box(-7.531, 0.006, -0.17, 0.23, 0.048, 10.756, black);
      for (let i = 0; i < 66; i++) box(-7.531, 0.033, -5.443 + i * 0.16, 0.21, 0.019, 0.067, metal);
      for (let j = 0; j < 6; j++) {
        const x = -8.23 + (j - 2.5) * 0.212;
        box(x, 0.117, 4.489, 0.184, 0.076, 0.424, 0x474439);
      }
      for (const s of [-1, 1])
        wire(
          [
            [-8.23 + s * 1.7, 0, 3.005],
            [-8.23 + s * 0.84, 1.2, 3.008],
            [-8.23, 2.392, 3.04],
          ],
          0.018,
          0xa18a63,
        );
      wash(-6.38, 2.38, 1.906, 2.311, "#ff8b38");
      wash(-7.28, -4.692, 2.23, 3.35, "#5bd9bc");
      wash(-9.84, 0.84, 1.64, 4.643, "#ed9551");
      lamp(g, -6.38, 1.09, 2.41, 0xff882c, 1.7);
      led(g, -9.831, 2.63, 3.071, 0xffb269, 1.7, 5.46);
      const sparks = new T.BufferGeometry(),
        pts = new Float32Array(23 * 3);
      sparks.setAttribute("position", new T.BufferAttribute(pts, 3));
      const cloud = new T.Points(
        sparks,
        new T.PointsMaterial({
          color: 0xffbb60,
          size: 0.023,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      );
      cloud.frustumCulled = false;
      g.add(cloud);
      animated.push((eye, t) => {
        if (!g.visible) return;
        cloud.visible = CD.World.quality !== "faible";
        if (!cloud.visible) return;
        for (let i = 0; i < 23; i++) {
          const a = (i * 0.417 + t * 0.432) % 1;
          pts[3 * i] = -6.38 + Math.sin(17 * i + 5 * a) * (0.17 + 0.14 * a);
          pts[3 * i + 1] = 0.9 + 1.694 * a;
          pts[3 * i + 2] = 2.41 + Math.cos(i + 4 * a) * 0.161 + 0.237 * a * a;
        }
        sparks.attributes.position.needsUpdate = true;
      });
    }
    const steel = 0x576378;
    room(scene, 17.5, -8.71, 17, cafe);
    room(scene, 24.6, 8.82, 17, atelier);
    room(scene, 39, 0, 22, shop);
    room(scene, 24, 0, 26, street);
    room(scene, -7.12, 0, 14, alley);
    for (const door of CD.World.doors) {
      const k = parts(door.pivot);
      const pane = door.leaf.material.transparent;
      for (let n of [-1, 1]) {
        for (let i = 0; i < 6; i++)
          k.box(0.169 + i * 0.197, 1.966, n * 0.048, 0.121, 0.023, 0.01, pane ? 0xeed8ac : 0x637789, true);
        k.pin(1.187, 1.071, n * 0.099, 0.018, 0.476, copper);
        for (let y of [0.864, 1.27]) k.box(1.187, y, 0, 0.039, 0.045, 0.214, metal);
      }
      if (!pane) for (let i = 0; i < 4; i++) k.box(0.623, 0.364 + i * 0.069, 0, 0.714, 0.028, 0.099, black);
      k.bake();
      if (door.id === "porte_ruelle") {
        const d = parts(door.obj);
        d.box(0, 2.748, 0.118, 1.66, 0.47, 0.12, black);
        plaque(door.obj, 0, 2.747, 0.183, 1.51, 0.369, 0, "SORTIE  /  RUELLE", "#ffe6b4");
        for (const s of [-1, 1]) d.box(0.788 * s, 1.26, 0.105, 0.038, 2.49, 0.041, warm, true);
        d.bake();
      }
    }
  }
  CD.Quartier = { build };
})(window.CD);
