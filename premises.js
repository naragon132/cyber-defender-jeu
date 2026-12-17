/* Aménagement fixe du centre opérationnel. Toutes les cotes sont en mètres.
   Chaque pièce possède deux lots de géométrie, plus les écrans et le verre. */
(function (CD) {
  "use strict";
  const T = THREE,
    { group, parts, panel } = CD.Fittings,
    { wash } = CD.Floors,
    ink = 0x141d2a,
    steel = 0x435061,
    brass = 0xb88b57,
    warm = 0xffd697,
    ice = 0x7fe4fe,
    teak = 0x94583c,
    mid = 0x263346;
  const zones = [],
    animated = [];
  function room(scene, x, z, r, build) {
    const g = group(scene),
      kit = parts(g, CD.Fittings.painted);
    zones.push({ g, x, z, r });
    build(g, kit);
    kit.bake();
  }
  function lamp(g, x, y, z, tint, size) {
    const glow = CD.Finish.halo(g, x, y, z, tint, size);
    glow.material.depthTest = true;
  }
  function led(g, x, y, z, c, intensity, r) {
    const l = new T.PointLight(c, intensity, r, 1.65);
    l.position.set(x, y, z);
    g.add(l);
  }
  function print(c, txt, x, y, size, color, w = 690) {
    c.fillStyle = color;
    c.font = "bold " + size + "px monospace";
    c.fillText(txt, x, y, w);
  }
  function meter(name, color = "#83e9ee") {
    return (c, w, h) => {
      c.fillStyle = "#091728";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#173645";
      c.lineWidth = 1.5;
      for (let i = 0; i < 32; i++) c.strokeRect(i * 24, 0, 24, h);
      for (let i = 0; i < h; i += 24) c.strokeRect(0, i, w, 24);
      c.fillStyle = "#162c40";
      c.fillRect(0, 0, w, 71);
      print(c, name, 34, 48, 33, "#cbeced");
      print(c, "• SOC", 603, 48, 32, color);
      c.save();
      c.translate(w * 0.32, h * 0.565);
      for (let j = 1; j <= 4; j++) {
        c.beginPath();
        c.arc(0, 0, h * 0.079 * j, 0, 7);
        c.strokeStyle = j === 4 ? color : "#295369";
        c.stroke();
      }
      for (let j = 0; j < 21; j++) {
        const a = j * 2.39,
          d = (0.16 + 0.144 * Math.sin(1 + j * 0.68)) * h;
        const x = Math.sin(a) * d,
          y = Math.cos(a) * d;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(x, y);
        c.strokeStyle = "#549aa9";
        c.stroke();
        c.fillStyle = j % 4 ? color : "#ffb469";
        c.fillRect(x - 4, y - 4, 9, 9);
      }
      c.restore();
      for (let i = 0; i < 7; i++) {
        const y = h * 0.27 + i * h * 0.09;
        print(c, ["WAN", "DNS", "VPN", "NAS", "SSL", "LAN", "SYS"][i], 454, y + 10, 23, "#8cb9d1");
        for (let j = 0; j < 15; j++) {
          c.fillStyle = j < 8 + Math.cos(i * 8) * 5 ? color : "#24394c";
          c.fillRect(522 + 14 * j, y - 9, 11, 18);
        }
      }
    };
  }
  // Vue nocturne peinte une seule fois à partir d'une graine fixe.
  function skyline(c, w, h) {
    let s = 13;
    const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#162445");
    sky.addColorStop(0.52, "#cc7862");
    sky.addColorStop(1, "#22203e");
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      c.fillStyle = "#f2dcbc8a";
      c.fillRect(rand() * w, rand() * h * 0.47, 1.5, 1.5);
    }
    c.fillStyle = "#ffdda5";
    c.beginPath();
    c.arc(w * 0.72, h * 0.33, h * 0.19, 0, 7);
    c.fill();
    for (let j = 0; j < 3; j++) {
      const tone = ["#5c5268", "#2b344d", "#101e32"][j];
      for (let x = 0; x < w; ) {
        const y = h * (0.1 + 0.19 * j + 0.45 * rand()),
          b = 28 + rand() * 55;
        c.fillStyle = tone;
        c.fillRect(x, y, b, h - y);
        c.fillRect(x + 5, y - 7, b * 0.4, 9);
        if (rand() < 0.24) {
          c.fillRect(x + 8, y - 42, 2, 43);
          c.fillStyle = "#ff7073";
          c.fillRect(x + 7, y - 42, 4, 3);
        }
        for (let i = x + 5; i < x + b - 8; i += 10)
          for (let k = y + 6; k < h; k += 14) {
            c.fillStyle = rand() < 0.25 ? (rand() < 0.5 ? "#ffbb7a" : "#99c1de") : "#0b172a80";
            c.fillRect(i, k, 5, 7);
          }
        x += b + rand() * 9;
      }
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = "#a2e8ff40";
      c.fillRect(rand() * w, rand() * h, 1, 1 + 6 * rand());
    }
  }
  function windowBay(g, k, x, y, z, w, h, rot) {
    const { box } = k,
      cos = Math.cos(rot),
      sin = Math.sin(rot);
    const bar = (a, b, t, width, height, d, color, lit = false) =>
      box(x + a * cos + t * sin, y + b, z - a * sin + t * cos, width, height, d, color, lit, 0, rot);
    panel(g, x, y, z, w, h, rot, skyline, 1536);
    for (const t of [-1, 1]) {
      bar(0, (t * h) / 2, 0.045, w + 0.13, 0.086, 0.121, ink);
      bar(0, t * (h / 2 - 0.05), 0.064, w, 0.012, 0.09, steel);
    }
    for (let j = -2; j <= 2; j++) bar((j * w) / 4, 0, 0.054, 0.061, h, 0.108, ink);
    bar(0, -h / 2, 0.086, w + 0.2, 0.058, 0.19, teak);
    for (let j = 0; j < 4; j++) bar(0, h / 2 - 0.071 - j * 0.058, 0.095, w, 0.025, 0.089, steel);
    bar(0, -h / 2 - 0.035, 0.13, w, 0.016, 0.027, warm, true);
  }
  function ceiling(k, x, z, y, w, d) {
    const { box } = k;
    for (let i = 1; i < Math.round(w); i++) box(x - w / 2 + i, y - 0.012, z, 0.022, 0.03, d, mid);
    for (let i = 1; i < Math.round(d); i++) box(x, y - 0.013, z - d / 2 + i, w, 0.03, 0.021, mid);
    for (const a of [-1, 1]) {
      box(x + a * (w * 0.5 - 0.16), y - 0.053, z, 0.29, 0.12, d, ink);
      box(x + a * (w * 0.5 - 0.32), y - 0.077, z, 0.023, 0.039, d - 0.1, steel);
    }
  }
  function strip(k, x, y, z, w, c, rot = 0) {
    const { box } = k;
    box(x, y, z, w, 0.135, 0.17, mid, false, 0, rot);
    box(x, y - 0.051, z, w - 0.051, 0.028, 0.179, c, true, 0, rot);
  }
  function desk(k, x, z, off) {
    const { box, wire, pin } = k;
    for (let j = 0; j < 3; j++) {
      const a = x + 0.064 * j + off;
      wire(
        [
          [a, 0.952, z - 0.29],
          [a + 0.08, 0.82, z - 0.405],
          [a + 0.08, 0.75, z - 0.506],
          [x + 0.48, 0.424 - j * 0.071, z - 0.42],
          [x + 0.83, 0.41, z - 0.42],
          [x + 0.93, 0.2, z - 0.38],
        ],
        0.01,
        j === 1 ? 0x356981 : ink,
      );
    }
    for (let j = 0; j < 12; j++)
      for (let r = 0; r < 4; r++)
        box(
          x + off - 0.2 + j * 0.033,
          0.816,
          z + 0.137 + r * 0.034,
          0.028,
          0.009,
          0.029,
          (j + r) % 8 ? steel : 0x9ca5a6,
        );
    for (let q = 0; q < 7; q++) box(x + 0.52 + off, 0.805 + q * 0.012, z + 0.135, 0.14, 0.006, 0.008, steel);
    box(x, 0.744, z + 0.476, 2.1, 0.017, 0.007, brass);
    pin(x + (off ? -0.18 : 0.813), 0.866, z + 0.11, 0.068, 0.17, 0x829694);
    pin(x + (off ? -0.18 : 0.813), 0.952, z + 0.11, 0.057, 0.003, 0x44291e);
    box(x, 0.68, z - 0.34, 1.5, 0.067, 0.12, ink);
    for (let i = 0; i < 3; i++) box(x - 0.742, 0.111 + i * 0.2, z + 0.412, 0.46, 0.009, 0.01, 0x080f19);
  }
  function bureau(g, k) {
    const { box, pin } = k;
    ceiling(k, 0, 0, 3.2, 7.92, 7.92);
    desk(k, 0, -1.85, 0);
    for (const n of [-1, 1]) {
      for (let j = 0; j < 12; j++)
        box(n * (2.42 + j * 0.125), 1.6, -3.908, 0.088, 3.19, 0.084, j % 3 ? teak : 0x70412d);
      for (const z of [-2.49, 2.49]) {
        box(n * 3.93, 0.473, z, 0.049, 0.95, 2.92, mid);
        box(n * 3.917, 0.973, z, 0.079, 0.049, 2.92, brass);
        box(n * 3.915, 0.102, z, 0.076, 0.2, 2.92, ink);
      }
      box(n * 2.276, 1.58, -3.9, 0.026, 3.12, 0.048, warm, true);
      box(n * 3.63, 3.09, 0, 0.047, 0.046, 7.85, ice, true);
    }
    box(0, 2.978, -3.93, 4.59, 0.102, 0.069, mid);
    strip(k, 0, 2.977, -3.824, 4.59, ice);
    box(-0.52, 1.287, -3.89, 2.405, 0.047, 0.139, steel);
    for (let i = 0; i < 4; i++)
      box(i * 0.19 - 0.55, 1.323, -3.87, 0.15, 0.022, 0.025, [ink, 0xc3362b, 0x2074a1, mid][i]);
    box(1.48, 1.49, -3.907, 1.32, 0.865, 0.081, ink);
    panel(g, 1.48, 1.49, -3.862, 1.246, 0.794, 0, meter("CARTE DU RÉSEAU"));
    windowBay(g, k, 3.937, 1.964, -2.36, 2.79, 1.68, -Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const z = -2.995 + i * 0.321;
      box(-3.65, 0.255, z, 0.358, 0.37, 0.295, [mid, 0x7c6449, steel][i]);
      box(-3.467, 0.288, z, 0.012, 0.065, 0.161, 0x9fadb1);
      box(-3.65, 2.123, z, 0.359, 0.208, 0.271, mid);
    }
    box(-3.63, 1.98, -2.6, 0.028, 0.023, 1.32, warm, true);
    for (let j = 0; j < 30; j++)
      box(-3.87 + j * 0.087, 1.58, 3.907, 0.052, 3.16, 0.06, j % 4 ? teak : 0x513525);
    box(-2.51, 2.43, 3.862, 2.62, 0.038, 0.03, warm, true);
    box(1.7, 2.81, 3.966, 3.94, 0.104, 0.081, mid);
    strip(k, 1.7, 2.81, 3.862, 3.94, warm);
    box(1.73, 1.93, 3.954, 2.03, 1.054, 0.01, brass);
    for (let i = 0; i < 2; i++) box(1.57, 0.013, 1.94 + i * 0.067, 2.98, 0.003, 0.026, 0x567388);
    led(g, 1.23, 1.9, -3.35, 0x64c9ff, 0.84, 3.5);
    led(g, 2, 2.38, 3, 0xffbb79, 0.91, 4.6);
    lamp(g, -0.693, 1.083, -2.067, 0xffbb66, 0.58);
    wash(0.12, -1.01, 2.48, 2.04, "#5ba1d9");
    wash(-3.25, 0.25, 1.55, 3, "#fcc080");
    wash(1.9, 3.41, 2.8, 2, "#f7b976");
  }
  function openSpace(g, k) {
    const { box } = k;
    ceiling(k, 9, 4.89, 3, 9.58, 5.75);
    windowBay(g, k, 9, 1.84, 7.834, 9.24, 2.057, Math.PI);
    for (const a of [6, 9, 12]) {
      desk(k, a, 6.1, 0.46);
      box(a, 0.033, 4.62, 2.53, 0.007, 0.024, 0x637787);
      for (let j = 0; j < 4; j++) {
        box(a + 0.46, 1.044 + j * 0.046, 5.84, 0.33, 0.023, 0.008, 0x232531);
      }
      box(a + 0.46, 0.888, 5.841, 0.18, 0.043, 0.01, 0x607382);
      wash(a, 4.02, 1.72, 2.82, "#c18a57");
    }
    strip(k, 9, 2.77, 7.65, 9.56, warm);
    for (const x of [7.46, 10.48]) {
      box(x, 1.5, 7.72, 0.17, 3, 0.18, ink);
      box(x, 1.5, 7.623, 0.031, 2.89, 0.019, warm, true);
    }
    for (let i = 0; i < 21; i++) box(13.762, 1.49, 2.22 + i * 0.147, 0.087, 2.98, 0.092, teak);
    box(13.67, 1.91, 3.43, 0.094, 1, 1.16, ink);
    panel(g, 13.606, 1.91, 3.43, 1.067, 0.902, -Math.PI / 2, meter("IMPRESSION", "#ffb368"));
  }
  function corridor(g, k) {
    const { box } = k;
    ceiling(k, 9, 0, 3, 9.86, 3.54);
    for (const x of [4.6, 7.94, 10.12, 13.45]) {
      for (const n of [-1, 1]) {
        box(x, 1.49, n * 1.718, 0.145, 2.98, 0.115, mid);
        box(x, 1.49, n * 1.654, 0.045, 2.43, 0.023, ice, true);
      }
      strip(k, x, 2.89, 0, 3.42, ice, Math.PI / 2);
      wash(x, 0, 0.55, 2.4, "#5c99ca");
    }
    box(11.76, 1.65, -1.74, 2.57, 1.055, 0.084, ink);
    panel(g, 11.76, 1.65, -1.691, 2.456, 0.953, 0, (c, w, h) => {
      c.fillStyle = "#102331";
      c.fillRect(0, 0, w, h);
      print(c, "NIVEAU   /   01", 38, 54, 30, "#71e6ff");
      ["←  Bureau de garde", "↑  Serveurs    /    Office  ↓", "Rue et commerces  →"].forEach((a, i) =>
        print(c, a, 38, 116 + 64 * i, 39, "#f5f2e7"),
      );
    });
  }
  function technical(g, k) {
    const { box, wire, pin } = k;
    ceiling(k, 9, -5.34, 3.2, 8.9, 6.78);
    for (const n of [-1, 1]) {
      const x = 9 + n * 4.344;
      for (let i = 0; i < 9; i++) {
        box(x, 1.45, -2.36 - i * 0.74, 0.105, 2.895, 0.687, mid);
        box(x - 0.056 * n, 1.44, -2.64 - i * 0.74, 0.033, 2.632, 0.016, ice, true);
      }
      for (let j = 0; j < 4; j++) box(x - n * 0.093, 2.65, -3.44 - j * 1.42, 0.09, 0.078, 1.26, brass);
      box(9 + n * 3.524, 0.007, -5.43, 0.053, 0.012, 6.07, 0xcd8c45);
    }
    for (let j = 0; j < 4; j++) {
      const x = 6.2 + 1.8 * j;
      const tint = [ice, 0xffcc6e, 0x9debcc, 0xa69bff][j];
      for (const n of [-1, 1]) {
        box(x + n * 0.46, 1.045, -6.406, 0.033, 2.08, 0.039, steel);
        box(x + n * 0.469, 1.45, -6.38, 0.009, 1.267, 0.012, tint, true);
      }
      for (let l = 0; l < 6; l++) {
        const y = 0.35 + l * 0.28;
        box(x + 0.155, y, -6.405, 0.059, 0.127, 0.013, steel);
        for (let i = 0; i < 11; i++) box(x - 0.333 + i * 0.038, y, -6.396, 0.019, 0.107, 0.008, 0x324054);
        wire(
          [
            [x + 0.15, y, -6.39],
            [x + 0.31, y - 0.063, -6.317],
            [x + 0.436, y - 0.024, -6.354],
            [x + 0.444, y + 0.13, -6.41],
          ],
          0.008,
          l % 2 ? 0x7197b1 : 0xbf7242,
        );
      }
      box(x, 2.165, -6.683, 1.026, 0.129, 0.563, mid);
      box(x, 2.236, -6.881, 0.34, 0.15, 0.12, ink);
      for (let i = 0; i < 5; i++) {
        const a = x + (i - 2) * 0.068;
        wire(
          [
            [a, 2.16, -6.59],
            [a + 0.16, 2.386, -6.55],
            [a + 0.038, 2.486, -6.73],
            [a, 2.388, -6.857],
          ],
          0.024,
          [0xd2944e, ink, steel, 0x2a8799, ink][i],
        );
      }
      panel(
        g,
        x,
        2.161,
        -6.397,
        0.952,
        0.114,
        0,
        (c, w, h) => {
          c.fillStyle = "#0a1120";
          c.fillRect(0, 0, w, h);
          print(c, "RACK  /  0" + (j + 1), 73, 46, 41, "#caf5ff");
        },
        512,
      );
      wash(x, -6.15, 0.88, 2.45, "#32caff");
      box(x, 0.013, -6.36, 0.9, 0.025, 0.14, tint, true);
    }
    for (let j = 0; j < 3; j++) {
      const x = 6.9 + 2.03 * j;
      for (const z of [-2.6, -5.3, -8.4]) pin(x, 3.056, z, 0.026, 0.32, steel);
      strip(k, x, 2.869, -5.5, 6.32, ice, Math.PI / 2);
      wash(x, -4.32, 0.38, 3.6, "#388dc6");
    }
    led(g, 9, 1.7, -5.81, 0xaedfff, 1.25, 4.69);
    led(g, 12.41, 1.92, -6, 0x607dff, 0.97, 4);
    led(g, 5.32, 1.97, -6, 0x52dffc, 0.99, 4);
  }
  function build(scene) {
    room(scene, 0, 0, 10, bureau);
    room(scene, 9, 4.9, 11, openSpace);
    room(scene, 9, 0, 13, corridor);
    room(scene, 9, -5.35, 11, technical);
    CD.Quartier.build(scene, { room, strip, windowBay, ceiling, lamp, led, print, meter, animated });
    CD.Floors.finish();
  }
  function update(view, t) {
    view.getWorldPosition(eye);
    for (const zone of zones)
      zone.g.visible = !CD.Realm.inside && Math.hypot(eye.x - zone.x, eye.z - zone.z) < zone.r;
    for (const fn of animated) fn(eye, t);
  }
  const eye = new T.Vector3();
  CD.Premises = { build, update };
})(window.CD);
