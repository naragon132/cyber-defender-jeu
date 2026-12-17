/* Motifs vectoriels des verrières, ferrures et appareillage des pierres. */
(function (CD) {
  "use strict";
  const T = THREE,
    pi = Math.PI,
    cache = new Map();
  function windowMap(color, rose) {
    const id = color + ":" + rose;
    if (cache.has(id)) return cache.get(id);
    const cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = rose ? 512 : 1024;
    const c = cv.getContext("2d");
    c.translate(256, 256);
    const ink = "#121327",
      gold = "#ddac62",
      tint = "#" + new T.Color(color).getHexString();
    c.lineWidth = 7;
    c.strokeStyle = ink;
    function path(fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
      c.stroke();
    }
    function circle(r, fill) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * pi);
      path(fill);
    }
    if (!rose) {
      c.beginPath();
      c.moveTo(-235, 764);
      c.lineTo(-235, 60);
      c.quadraticCurveTo(-221, -141, 0, -253);
      c.quadraticCurveTo(221, -141, 235, 60);
      c.lineTo(235, 764);
      path(ink);
      for (let j = -2; j < 3; j++) {
        c.save();
        c.translate(j * 85, 0);
        for (let k = 0; k < 6; k++) {
          c.beginPath();
          c.moveTo(0, 214 + 89 * k - 55);
          c.lineTo(42, 214 + 89 * k);
          c.lineTo(0, 214 + 89 * k + 55);
          c.lineTo(-42, 214 + 89 * k);
          path([tint, "#285084", "#f5d490", "#541c49", tint, "#356aad"][(k + Math.abs(j)) % 6]);
        }
        c.restore();
      }
      for (const y of [239, 423, 609, 726]) {
        c.fillStyle = gold;
        c.fillRect(-226, y, 452, 6);
      }
      c.scale(0.81, 0.81);
    }
    circle(250, ink);
    circle(239, gold);
    circle(230, "#152746");
    for (let j = 0; j < 20; j++) {
      c.rotate(pi / 10);
      c.beginPath();
      c.moveTo(0, -95);
      c.bezierCurveTo(13, -151, 59, -162, 0, -226);
      c.bezierCurveTo(-59, -162, -13, -151, 0, -95);
      path(j % 4 === 0 ? "#faac67" : j % 2 ? tint : "#8e395f");
      c.save();
      c.translate(0, -176);
      circle(12, j % 2 ? "#fff1c4" : "#34447d");
      c.restore();
    }
    circle(123, gold);
    circle(116, "#121c3a");
    for (let j = 0; j < 10; j++) {
      c.rotate(pi / 5);
      c.beginPath();
      c.ellipse(0, 68, 19, 43, 0, 0, 2 * pi);
      path(j % 2 ? tint : "#f5915b");
    }
    circle(43, ink);
    circle(34, gold);
    circle(18, "#fff9ce");
    const tex = new T.CanvasTexture(cv);
    tex.anisotropy = 4;
    const mat = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.42, side: T.DoubleSide });
    cache.set(id, mat);
    return mat;
  }
  const pane = new T.PlaneGeometry();
  function glass(g, x, y, d, w, h, color, turn = 0, rose = false) {
    const o = new T.Mesh(pane, windowMap(color, rose));
    o.position.set(x, y, -d);
    o.scale.set(w, h, 1);
    o.rotation.y = turn;
    g.add(o);
    return o;
  }
  let haze;
  function shaft(g, x, y, d, n) {
    if (!haze) {
      const cv = document.createElement("canvas");
      cv.width = 128;
      cv.height = 256;
      const c = cv.getContext("2d");
      for (let i = 0; i < 128; i++) {
        c.fillStyle =
          "rgba(170,203,255," +
          0.115 * Math.sin((i * pi) / 128) ** 2 * (0.7 + 0.3 * Math.cos(i * 0.32)) +
          ")";
        c.fillRect(i, 0, 1, 256);
      }
      c.globalCompositeOperation = "destination-in";
      const grad = c.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, "#ffffff00");
      grad.addColorStop(0.24, "#ffffffff");
      grad.addColorStop(1, "#ffffff00");
      c.fillStyle = grad;
      c.fillRect(0, 0, 128, 256);
      haze = new T.MeshBasicMaterial({
        map: new T.CanvasTexture(cv),
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
    }
    const o = new T.Mesh(pane, haze);
    o.position.set(x, y, -d);
    o.rotation.z = -n * 0.77;
    o.scale.set(2.49, 10, 1);
    g.add(o);
  }
  function nave(g, i, q, k) {
    const { box, crystal, pillar, spire, batch } = k,
      add = (...args) => batch(g, ...args),
      brass = 0xaa7950;
    const c = q?.color || 0xffc565,
      top = i % 3 ? 9 : 12,
      climb = q && i % 3 === 2,
      end = climb ? 3 : 0;
    if (!climb) glass(g, 0, q ? 7.34 : 5.48, q ? 15.29 : 13.97, q ? 2.75 : 6.25, q ? 2.75 : 6.25, c, 0, true);
    for (const n of [-1, 1]) {
      for (const z of [1.8, 6.2, 13.8]) {
        const y = climb && z > 10 ? 3 : 0;
        for (const s of [-1, 1]) {
          add(pillar, n * 4.81, y + 2.28, z + s * 0.294, 0.13, 4.54, 0.12, 0x535363);
          add(pillar, n * 4.81, y + 0.32, z + s * 0.294, 0.195, 0.63, 0.195, brass);
        }
        for (const yy of [0.82, 2.01, 2.93, 4.8])
          add(pillar, n * 5.03, y + yy, z, 0.451, 0.084, 0.451, brass);
      }
      for (const z of [7.6, 9.21, 10.82]) {
        glass(g, n * 5.265, top * 0.57, z, 1.44, 4.32, c, (-n * pi) / 2);
        add(box, n * 5.24, top * 0.57 - 2.27, z, 0.45, 0.16, 1.47, 0x716075);
      }
      shaft(g, n * 3, top * 0.3, 9.4, n);
      for (const d of [1.26, 10.8]) {
        add(box, n * 5.35, 0.24, d, 0.27, 0.46, d > 2 ? 10.3 : 2.4, 0x41384c);
        add(box, n * 5.28, 0.51, d, 0.31, 0.051, d > 2 ? 10.3 : 2.4, brass);
      }
      for (const s of [-1, 1]) {
        add(box, n * 3.4 + s * 0.83, end + 3.45, 15.46, 0.04, 4.64, 0.046, brass);
        add(spire, n * 3.4 + s * 0.83, end + 5.73, 15.46, 0.095, 0.46, 0.095, brass);
      }
      for (let j = 0; j < 12; j++) {
        const d = ((j * 0.731 + i * 0.41) % 8) + 6.6;
        add(
          k.rock,
          n * (4.42 + 0.41 * Math.sin(6.77 * j)),
          0.057,
          d,
          0.05 + 0.1 * (j % 3),
          0.061,
          0.13,
          0x454451,
        );
      }
      if (!q) continue;
      // Archivoltes en claveaux et filets de cuivre.
      for (let m = 0; m < 13; m++) {
        const a = ((m + 0.5) * pi) / 26;
        const r = 1.81;
        add(
          box,
          n * (r * Math.cos(a) - 0.11),
          end + 3.61 + r * Math.sin(a),
          15.37,
          0.37,
          0.22,
          0.33,
          0x716577,
          false,
          n * a,
        );
        add(
          box,
          n * ((r + 0.23) * Math.cos(a) - 0.11),
          end + 3.61 + (r + 0.23) * Math.sin(a),
          15.39,
          0.062,
          0.27,
          0.13,
          brass,
          false,
          n * a,
        );
      }
      for (let j = 0; j < 5; j++) {
        const x = 1.44 + 0.114 * j;
        add(pillar, n * x, end + 1.86, 15.36, 0.06, 3.72, 0.062, j % 2 ? brass : 0x28263e);
      }
    }
  }
  function tower(g, x, d, w, h, k) {
    const { batch, box, pillar, spire } = k,
      add = (...a) => batch(g, ...a);
    for (const y of [h - 1.11, h - 0.23, h + 0.19]) {
      add(pillar, x, y, d, w * 1.14, 0.161, w * 1.14, 0x726775);
    }
    for (let j = 0; j < 16; j++) {
      const a = (2 * pi * j) / 16,
        u = x + Math.sin(a) * w,
        v = d + Math.cos(a) * w;
      add(pillar, u, h - 1.02, v, 0.136, 1.23, 0.136, 0x695a68);
      if (j % 4 === 1) {
        add(pillar, u, h + 0.48, v, w * 0.164, 1.62, w * 0.164, 0x4f465c);
        add(spire, u, h + 1.97, v, w * 0.207, 2.15, w * 0.207, 0x192138);
        add(pillar, u, h + 3.23, v, 0.043, 1.19, 0.043, 0xba874b);
      }
    }
    for (let j = 0; j < 8; j++) {
      const s = 1 - j / 9;
      add(pillar, x, h + w * (0.026 + 0.31 * j), d, w * s * 1.132, 0.095, w * s * 1.132, 0x40435b);
    }
    for (let j = -1; j < 2; j++)
      for (let y = 3; y < h - 1; y += 3) {
        const u = x + w * j * 0.5,
          v = d - w * (j === 0 ? 1 : 0.86) - 0.156;
        for (const a of [-1, 1]) add(box, u + a * 0.203, y, v, 0.08, 1.45, 0.14, 0x19192a);
        add(box, u, y, v - 0.03, 0.46, 0.05, 0.11, 0x282531);
        add(box, u, y - 0.73, v, 0.64, 0.124, 0.265, 0x746779);
        add(box, u, y + 0.76, v, 0.414, 0.414, 0.132, 0x242136, false, pi / 4);
      }
  }
  function span(g, k) {
    const { box, batch, rock, crystal, pillar, spire } = k,
      add = (...args) => batch(g, ...args),
      brass = 0xaa7950;
    for (const n of [-1, 1]) {
      for (let d = 1; d < 46; d += 6) {
        const x = n * 3;
        for (const [y, r, h] of [
          [0.23, 0.47, 0.46],
          [0.55, 0.411, 0.13],
          [1.73, 0.378, 0.15],
          [1.96, 0.435, 0.22],
          [2.09, 0.39, 0.07],
          [2.69, 0.363, 0.066],
        ])
          add(pillar, x, y, d, r, h, r, y === 2.09 || y === 0.55 ? brass : 0x363342);
        for (let j = 0; j < 6; j++) {
          const a = (j * pi) / 3;
          add(pillar, x + 0.27 * Math.cos(a), 2.42, d + 0.27 * Math.sin(a), 0.024, 0.68, 0.024, brass);
        }
        add(spire, x, 2.91, d, 0.4, 0.48, 0.4, 0x26202e);
        add(crystal, x, 3.13, d, 0.063, 0.17, 0.063, brass);
        for (let j = 0; j < 5; j++)
          add(box, x - n * 0.314, 0.92 + j * 0.14, d, 0.032, 0.076, 0.056 + j * 0.037, brass);
      }
      for (let j = 0; j < 164; j++) {
        const d = 13 + ((j * 0.67933) % 32),
          x = n * (2.76 - 0.26 * Math.cos(j * 2.7));
        add(rock, x, 0.018, d, 0.069, 0.021 + (j % 4) * 0.009, 0.12, j % 3 ? 0x383947 : 0x3e5444);
      }
      for (let j = 0; j < 32; j++) {
        const d = 13 + j;
        add(box, n * 3.11, 0.921, d, 0.59, 0.16, 0.972, 0x575361);
        add(box, n * 2.86, 0.776, d, 0.14, 0.08, 1, brass);
        add(box, n * 2.52, 0.012, d, 0.044, 0.032, 1, brass);
      }
    }
  }
  // Deux versants calculés une seule fois. La teinte dépend de l'exposition
  // des strates et de l'altitude. Les conifères reposent sur les sommets du maillage.
  function peaks(g, batch, spire) {
    let s = 21;
    const rng = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const rock = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.96 });
    const rows = 34,
      cols = 123;
    for (const n of [-1, 1]) {
      const positions = [],
        indices = [],
        colors = [],
        tint = new T.Color(),
        cap = new T.Color(0xb0aabe),
        haze = new T.Color(0x534d69);
      const wave = (x, z) =>
        Math.sin(x * 0.31 + z * 0.098) +
        0.48 * Math.sin(x * 0.99 + z * 0.537) +
        0.26 * Math.sin(x * 3.1 - z * 2.7);
      for (let j = 0; j <= rows; j++)
        for (let i = 0; i <= cols; i++) {
          const d = i - 19 + 0.52 * rng(),
            x = 13 + j * 1.52 + 0.79 * rng(),
            a = i + n * 8,
            edge = T.MathUtils.smoothstep(x, 14, 30);
          const ridge = x - 47 + 3.46 * wave(a * 0.33, x * 0.37);
          const top = 25 + 4.3 * wave(a * 0.69, a * 0.11) + 4.8 * Math.sin(a * 0.058);
          const facets = 2.2 * wave(d * 0.85, x * 0.87) + 2.5 * rng();
          const y = -13 + edge * (top + 13 - Math.abs(ridge) * 1.12 + facets);
          positions.push(n * x, y, -d);
          tint.setHex(0x28283f).lerp(cap, T.MathUtils.smoothstep(y + facets * 0.69, 24, 32) * 0.65);
          tint.multiplyScalar(0.72 + 0.42 * rng());
          tint.lerp(haze, 1 - T.MathUtils.smoothstep(y, -16, 9));
          colors.push(tint.r, tint.g, tint.b);
          if (i && j) {
            const v = j * (cols + 1) + i,
              w = v - cols - 1;
            if (n === 1) indices.push(w - 1, v - 1, v, w - 1, v, w);
            else indices.push(w - 1, v, v - 1, w - 1, w, v);
          }
          if (y > -6 && y < 10 && x > 22 && x < 39 && rng() > 0.57) {
            const h = 2 + 5 * rng();
            batch(g, spire, n * x, y + 0.31 * h, d, 0.207 * h, h * 1.39, 0.207 * h, 0x15162b);
            batch(g, spire, n * x, y + 0.73 * h, d, 0.123 * h, 0.96 * h, 0.123 * h, 0x272944);
          }
        }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      g.add(new T.Mesh(geo, rock));
    }
  }
  CD.Masonry = { glass, nave, tower, span, peaks };
})(window.CD);
