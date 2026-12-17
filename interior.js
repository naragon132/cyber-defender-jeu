/* Détails d’architecture instanciés et obstacles destructibles. */
(function (CD) {
  "use strict";
  const pi = Math.PI;
  function skyline(g, { batch, box, rock, crystal, pillar, spire, object }) {
    for (const n of [-1, 1]) {
      for (let j = 0; j < 20; j++) {
        const x = n * (3.52 + 0.6 * (j % 3)),
          z = 4 + j * 2;
        batch(g, rock, x, -0.8, z, 1.3, 1.28, 1.54, 0x353048);
        batch(g, crystal, n * 3.41, 0.7, z, 0.067, 0.53, 0.08, 0x98606c, false, n * 0.38);
      }
      for (let k = 0; k < 4; k++) {
        batch(g, box, n * (4.4 + 3.75 * k), 4.3, 45.68, 0.74, 8.6, 0.69, 0x4d4356);
        batch(g, spire, n * (4.4 + 3.75 * k), 9.16, 45.68, 0.59, 1.26, 0.59, 0x33243b);
      }
      batch(g, box, n * 3.19, 6.83, 45.21, 0.86, 6.83, 0.08, 0x85293e);
      batch(g, box, n * 3.19, 7.19, 45.1, 0.42, 0.42, 0.05, 0xffdb94, true, pi / 4);
      batch(g, box, n * 3.19, 6.21, 45.1, 0.045, 2.01, 0.05, 0xe69d61, true);
      for (let j = 0; j < 21; j++) {
        const z = 15 + j * 1.35;
        batch(g, box, n * 3.25, 0.78 + 0.9 * ((j % 5) / 5 - 0.4) ** 2, z, 0.06, 0.065, 1.42, 0x987353);
      }
    }
    for (let i = 0; i < 24; i++) {
      const a = (i * pi) / 12;
      batch(
        g,
        crystal,
        1.48 * Math.sin(a),
        8 + 1.48 * Math.cos(a),
        45.14,
        0.074,
        0.18,
        0.13,
        0xffd685,
        true,
        -a,
      );
    }
    CD.Finish.halo(g, 0, 8, -45, 0xff844a, 6.2);
  }
  function furnish(g, kit, i, q, depth, obstacles) {
    const { box, crystal, rock, pillar, spire, batch, object, group, wall } = kit;
    const add = (...args) => batch(g, ...args),
      tone = q?.color || 0xffd886,
      top = i % 3 === 0 ? 12 : 9;
    const brass = 0xaa7950,
      ink = 0x242035;
    // Arcs brisés et socles appareillés. Les appliques libèrent la largeur de marche.
    for (const side of [-1, 1]) {
      const n = side;
      for (const d of [1.8, 6.2, 13.8]) {
        for (const y of [0.22, 0.54, top * 0.79])
          add(pillar, n * 5.03, y, d, 0.55, 0.24, 0.55, y === 0.54 ? brass : 0x282133);
        for (let j = 0; j < 9; j++) {
          const a = ((j + 0.5) * pi) / 18;
          add(
            box,
            n * (4.94 * Math.cos(a)),
            top - 6 + 4.94 * Math.sin(a),
            d,
            0.39,
            0.87,
            0.53,
            j % 2 ? 0x635468 : 0x584b62,
            false,
            n * a,
          );
        }
        add(box, n * 4.62, 2.26, d, 0.41, 0.13, 0.4, brass);
        add(crystal, n * 4.51, 2.68, d, 0.139, 0.41, 0.14, tone, true);
        CD.Finish.halo(g, n * 4.49, 2.7, -d, tone, 1.62);
      }
      for (let j = 0; j < 3; j++) {
        const d = 8 + 0.73 * j;
        for (const y of [2.91, 4.84, 5.93]) {
          add(box, n * 5.29, y, d, 0.14, 0.074, 0.62, brass);
          add(crystal, n * 5.23, y, d, 0.096, 0.289, 0.136, 0x221f34);
        }
      }
      for (const u of [0.8, 5.8, 12.6]) {
        for (let j = 0; j < 4; j++)
          add(box, n * (1.22 + 0.12 * j), 0.014, u, 0.073, 0.018, 0.073, brass, false, 0);
      }
      if (!q) continue;
      // Sur la passerelle, les fissures sont bordées de garde-corps.
      if (i % 3 === 2) {
        for (let j = 0; j < 4; j++) {
          add(pillar, n * 2.35, 3.54, 11.21 + j, 0.095, 1.16, 0.095, brass);
          add(crystal, n * 2.35, 4.23, 11.21 + j, 0.102, 0.164, 0.102, tone, true);
        }
      }
      const id = i * 2 + Number(n > 0);
      if (id % 3 === 1 || id === 0) {
        const x = n * 7.9,
          u = 4,
          node = group(g, x, 0, -u);
        for (let j = 0; j < 10; j++) {
          const z = -2.12 + 0.47 * j;
          const h = 1.81 + Math.sin(j * 3.93) * 0.51;
          object(node, spire, 0, h * 0.45, z, 0.17, h, 0.22, 0x3e3342).rotation.x = 0.34 * Math.sin(j * 4);
          object(node, crystal, -n * 0.115, h * 0.74, z, 0.115, 0.37, 0.09, 0xb75371).rotation.z = n * 0.64;
          object(node, rock, 0, 0.24, z, 0.34, 0.29, 0.31, 0x354539);
        }
        for (const h of [0.63, 1.06, 1.39])
          object(node, box, 0, h, 0, 0.15, 0.13, 4.67, 0x613b40).rotation.x = Math.sin(h * 6) * 0.14;
        obstacles.push({ i, id, x, u, node, collider: wall(x, depth + u, 0.55, 4.87) });
      }
      add(box, n * 5.74, 2.97, 4, 0.85, 0.23, 3.14, 0x67586d);
      for (const d of [2.55, 5.45]) add(pillar, n * 5.74, 1.47, d, 0.17, 2.97, 0.17, brass);
    }
    // Suspensions différentes selon le lieu.
    const ring = (y, d, r, count, angle, color) => {
      for (let j = 0; j < count; j++) {
        const a = (j * pi * 2) / count + angle;
        add(
          box,
          Math.sin(a) * r,
          y + Math.cos(a) * r,
          d,
          2 * r * Math.tan(pi / count),
          0.14,
          0.14,
          color,
          false,
          -a,
        );
      }
    };
    for (let j = 0; j < 2; j++) {
      const u = 4 + 7 * j,
        y = top - 3.1;
      add(pillar, 0, (y + top) / 2, u, 0.039, top - y, 0.039, brass);
      for (let l = 0; l < 8; l++) {
        const a = (l * pi) / 4;
        add(crystal, 0.99 * Math.sin(a), y, u + Math.cos(a), 0.089, 0.34, 0.086, tone, true);
      }
      add(pillar, 0, y - 0.21, u, 1.12, 0.096, 1.12, brass);
      add(crystal, 0, y - 0.46, u, 0.25, 0.49, 0.25, tone, true);
      CD.Finish.halo(g, 0, y - 0.37, -u, tone, 2.65);
    }
    if (i === 0 || i === 3 || i === 6 || !q) {
      const color = q ? [0x78253b, 0x533971, 0x285e55][i / 3] : 0x802a46;
      for (const n of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const d = 2.74 + 3.44 * j;
          add(box, n * 3.85, 7.39, d, 1.06, 4.38, 0.05, color);
          add(box, n * 3.85, 7.38, d - 0.05, 0.38, 0.38, 0.07, tone, true, pi / 4);
          add(box, n * 3.85, 7.25, d - 0.05, 0.032, 2.42, 0.09, brass);
        }
      }
      add(box, 0, 0.011, 3, 2.9, 0.018, 5.89, color);
      for (const n of [-1, 1]) add(box, n * 1.36, 0.026, 3, 0.037, 0.012, 5.81, brass);
    } else if (i === 1 || i === 4 || i === 7) {
      for (let j = 0; j < 3; j++) ring(6.7, 14.95, 1.37 - j * 0.21, 14, 0.2 * j, j === 1 ? tone : brass);
      for (let j = 0; j < 16; j++) {
        const a = (j * pi) / 8;
        add(box, Math.sin(a) * 1.48, 6.7 + Math.cos(a) * 1.48, 14.95, 0.19, 0.39, 0.18, brass, false, -a);
      }
    } else {
      for (let j = 0; j < 24; j++) {
        const a = j * 1.32;
        add(
          crystal,
          Math.sin(a) * 3.91,
          6.27,
          1 + j * 0.53,
          0.12,
          0.43 + Math.cos(a) * 0.23,
          0.12,
          tone,
          true,
        );
        add(pillar, Math.sin(a) * 3.91, 7.64, 1 + j * 0.53, 0.014, 2.72, 0.014, brass);
      }
    }
    if (!q) {
      ring(4.31, 13.7, 3.11, 28, 0, brass);
      ring(4.31, 13.7, 2.91, 28, 0, tone);
      for (let j = 0; j < 24; j++) {
        const a = (j * pi) / 12;
        add(crystal, 2.49 * Math.sin(a), 4.31 + 2.49 * Math.cos(a), 13.58, 0.11, 0.29, 0.11, tone, true, -a);
      }
      CD.Finish.halo(g, 0, 2.45, -10, tone, 4);
    }
  }
  CD.Interior = { skyline, furnish };
})(window.CD);
