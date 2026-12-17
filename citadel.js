/* La dimension est divisée en tronçons visibles à proximité. */
window.CD.createFortress = function createFortress(CD, scene, camera, levels) {
  "use strict";
  const colliders = [];
  const X = 160,
    L = 16,
    base = (i) => 46 + L * i,
    up = (i) => Math.floor(i / 3) * 3;
  const pi = Math.PI,
    sides = [-1, 1];
  const mat = new Map(),
    rows = new Map(),
    dummy = new THREE.Object3D();
  const box = new THREE.BoxGeometry(),
    pillar = new THREE.CylinderGeometry(1, 1, 1, 10),
    spire = new THREE.ConeGeometry(1, 1, 8),
    crystal = new THREE.OctahedronGeometry(),
    rock = new THREE.DodecahedronGeometry();
  const solid = CD.Surfaces.get("wall"),
    glow = new THREE.MeshBasicMaterial();
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new THREE.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  }
  const fort = group(scene, X),
    outside = group(fort),
    bridge = group(fort),
    segments = [],
    doors = [],
    hazards = [],
    sentinels = [],
    levers = [],
    loot = [];
  function object(parent, geo, x, y, z, w, h, b, color, lit = false) {
    const key = color + "." + lit;
    if (!mat.has(key))
      mat.set(
        key,
        lit
          ? new THREE.MeshBasicMaterial({ color })
          : new THREE.MeshStandardMaterial({ color, roughness: 0.57, metalness: 0.16 }),
      );
    const m = new THREE.Mesh(geo, mat.get(key));
    if (!lit && [0xc39659, 0x9e593e, 0xb79574, 0xaa7950, 0x546079, 0x564465].includes(color))
      CD.Surfaces.coat(m.material, "iron");
    if (!lit && [0x514758, 0x634944, 0x613b40].includes(color)) CD.Surfaces.coat(m.material, "wood");
    m.position.set(x, y, z);
    m.scale.set(w, h, b);
    parent.add(m);
    return m;
  }
  function target(parent, x, y, z, w, h, b, id, name, action) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, b), new THREE.MeshBasicMaterial({ visible: false }));
    const label = id.startsWith("key")
      ? "Distributeur"
      : id.startsWith("link")
        ? "Relais traversant"
        : id.startsWith("memo")
          ? "Journal du veilleur"
          : id === "veilleuse"
            ? "Maëlle · Marchande"
            : id.startsWith("sceau_")
              ? "Porte scellée"
              : id.startsWith("archive")
                ? "Archive du guet"
                : id.startsWith("secret")
                  ? "Mur fissuré"
                  : id.startsWith("levier")
                    ? "Mécanisme"
                    : id.startsWith("mirror")
                      ? "Relais du guet"
                      : "Graal de la Cybersécurité";
    m.position.set(x, y, z);
    parent.add(m);
    CD.Interactions.register({
      id,
      nom: label,
      mesh: m,
      distanceMax: 2.9,
      getInfo: () => ({ prompt: "[E] " + name }),
      onInteract: action,
    });
    return m;
  }
  function batch(g, geo, x, y, d, w, h, b, color, lit = false, rot = 0) {
    const skin = lit
      ? "light"
      : geo === box && h < 0.6 && w > 0.8 && b > 0.3
        ? "wet"
        : color === 0x802945 ||
            color === 0x2a405b ||
            color === 0x78253b ||
            color === 0x533971 ||
            color === 0x285e55 ||
            color === 0xb32c48
          ? "cloth"
          : color === 0xaa7950 || color === 0x987353 || color === 0x8e6945 || color === 0xd39856
            ? "iron"
            : "wall";
    const id = g.id + ":" + geo.id + ":" + skin;
    if (!rows.has(id)) rows.set(id, { geo, g, lit, skin, items: [] });
    dummy.position.set(x, y, -d);
    dummy.rotation.set(0, 0, rot);
    dummy.scale.set(w, h, b);
    dummy.updateMatrix();
    rows.get(id).items.push([dummy.matrix.clone(), new THREE.Color(color)]);
  }
  function finish() {
    for (const { geo, g, lit, skin, items } of rows.values()) {
      const m = new THREE.InstancedMesh(
        geo,
        lit ? glow : skin === "wall" ? solid : CD.Surfaces.get(skin),
        items.length,
      );
      m.castShadow = !lit && skin !== "wet";
      m.receiveShadow = !lit;
      items.forEach(([a, c], i) => {
        m.setMatrixAt(i, a);
        m.setColorAt(i, c);
      });
      m.frustumCulled = false;
      g.add(m);
    }
    rows.clear();
  }
  function wall(x, d, w, b) {
    const c = { minX: X + x - w / 2, maxX: X + x + w / 2, minZ: -d - b / 2, maxZ: -d + b / 2, active: true };
    colliders.push(c);
    return c;
  }
  const entrance = group(fort, 0, 0, -46);
  for (const side of sides) batch(entrance, box, side * 3.88, 5, 0, 3.6, 10, 0.79, 0x423e51);
  batch(entrance, box, 0, 7.9, 0, 4.2, 5.3, 0.79, 0x423e51);
  let seed = 34197;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const stone = () => [0x48475c, 0x44435a, 0x514d60, 0x303048][Math.floor(rand() * 4)];
  const slate = new THREE.CylinderGeometry(0.76, 1, 1, 8, 1, true);
  function tower(x, d, w, h) {
    const add = (...args) => batch(outside, ...args);
    CD.Masonry.tower(outside, x, d, w, h, { batch, box, pillar, spire });
    add(pillar, x, h / 2, d, w, h, w, stone());
    add(spire, x, h + 1.37 * w, d, w * 1.22, w * 3, w * 1.22, 0x21172c);
    for (let j = 0; j < 16; j++) {
      const radius = w * 1.22 * (1 - j / 16);
      add(
        slate,
        x,
        h + w * (-0.123 + ((j + 0.5) * 3) / 16),
        d,
        radius * 1.05,
        (w * 3.1) / 16,
        radius * 1.05,
        j % 3 ? 0x2d233e : 0x24243c,
      );
    }
    for (const y of [h * 0.34, h * 0.72, h - 0.6]) add(pillar, x, y, d, w * 1.1, 0.56, w * 1.1, 0x655776);
    for (let n = -1; n <= 1; n++)
      for (let y = 3; y < h - 1; y += 3) {
        add(
          box,
          x + w * n * 0.5,
          y,
          d - w * (n === 0 ? 1 : 0.86),
          0.32,
          1.31,
          0.29,
          rand() < 0.65 ? 0xffab5f : 0x15152a,
          true,
        );
      }
    add(crystal, x, h + 3 * w, d, 0.23, 0.69, 0.23, 0xffdb94, true);
    add(box, x, h + 3 * w + 1.1, d, 0.09, 2.2, 0.09, 0x161328);
    add(box, x + 0.93, h + 3 * w + 1.67, d, 1.86, 0.77, 0.1, 0xb32c48, false, -0.1);
  }
  const ext = (...args) => batch(outside, ...args);
  CD.Masonry.peaks(outside, batch, spire);
  CD.Masonry.glass(outside, 0, 8, 45.18, 2.58, 2.58, 0x97e0ff, 0, true);
  tower(0, 78, 4.6, 34);
  CD.Interior.skyline(outside, { batch, box, rock, crystal, pillar, spire, object });
  for (const side of sides) {
    tower(17 * side, 49, 3.8, 17);
    tower(6.6 * side, 48, 3.1, 14);
    tower(9.8 * side, 61, 3.2, 25);
    tower(20 * side, 70, 3.8, 23);
    tower(4.5 * side, 67, 3, 28);
    ext(box, side * 12, 4.6, 48, 19, 9.2, 4, 0x433d56);
    for (let i = 0; i < 16; i++) ext(box, side * (2.9 + i * 1.2), 9.67, 46.6, 0.65, 1.14, 1.2, stone());
    for (let i = 0; i < 9; i++) ext(box, side * 2.85, 0.56 + i * 1.12, 45.55, 1.29, 1.08, 0.7, stone());
    wall(side * 3.88, 46, 3.6, 0.85);
    for (let j = 0; j < 60; j++) {
      const x = side * (3.92 + rand() * 15),
        d = rand() * 20 - 5,
        h = 5 + rand() * 11;
      ext(pillar, x, h * 0.45, d, 0.32, h * 0.94, 0.32, 0x221f2a);
      for (let k = 0; k < 3; k++)
        ext(
          spire,
          x,
          h * (0.58 + k * 0.16),
          d,
          1.84 - k * 0.39,
          h * 0.58,
          1.84 - k * 0.39,
          [0x151527, 0x222334, 0x343043][k],
        );
      if (Math.abs(x) < 6) wall(x, d, 0.64, 0.64);
    }
    wall(side * 4.68, 22, 3.3, 49);
  }
  ext(box, 0, 10.57, 48, 8.6, 9.8, 4, 0x493f5a);
  for (let i = -6; i <= 6; i++) {
    const a = (i * pi) / 13;
    ext(box, 2.34 * Math.sin(a), 3.88 + 2.34 * Math.cos(a), 45.4, 0.51, 0.73, 0.6, stone(), false, -a);
  }
  for (let i = -1; i <= 1; i++) ext(box, i * 1.3, 11.4, 45.9, 0.53, 3.2, 0.25, 0xffbf72, true);
  object(outside, new THREE.TorusGeometry(1.25, 0.075, 6, 36), 0, 8, -45.14, 1, 1, 1, 0xffb779, true);
  for (let i = 0; i < 8; i++) ext(box, 0, 8, 45.15, 2.43, 0.04, 0.05, 0xffb779, true, (i * pi) / 8);
  const skyTime = CD.Optics.sky(fort);
  const road = (...args) => batch(bridge, ...args);
  road(box, 0, -0.24, 5, 39, 0.43, 18, 0x262633);
  road(box, 0, -1.23, 30, 6.8, 2.36, 33, 0x232439);
  for (let i = -3; i < 46; i++) {
    for (let k = -2; k <= 2; k++) road(box, k * 1.21, -0.105, i, 1.19, 0.21, 0.97, stone());
    for (const side of sides) {
      if (i >= 12) road(box, side * 3.14, 0.42, i, 0.49, 0.87, 1, stone());
      if (i > 0 && i % 6 === 1) {
        CD.Finish.halo(bridge, side * 3, 2.32, -i, 0xff963a, 1.9);
        road(box, side * 3, 1.01, i, 0.61, 2.07, 0.61, 0x333345);
        road(crystal, side * 3, 2.3, i, 0.18, 0.44, 0.18, 0xffad5c, true);
        wall(side * 3, i, 0.62, 0.62);
      }
    }
  }
  function sign(g, name, sub, x, y, d, rotation = 0) {
    if (!CD.Models?.createSignboard) return;
    const o = CD.Models.createSignboard(name, sub, "#151427", "#ca9058", "#ffdfa1");
    g.add(o);
    o.position.set(x, y, -d);
    o.rotation.y = rotation;
  }
  function guardian(g, i, side) {
    const body = group(g, side * 13, 1.2, -4.2);
    const id = 2 * i + Number(side > 0),
      family = (i + Number(side < 0)) % 3;
    const rig = CD.Spectres.build(body, family);
    sentinels[id] = { body, rig, family, x: 13 * side, u: 4, side, stun: 0, i };
  }
  function hall(i) {
    const q = levels[i],
      a = base(i),
      g = group(fort, 0, up(i), -a),
      climb = i < levels.length && up(i + 1) > up(i);
    segments.push(g);
    const add = (...args) => batch(g, ...args),
      color = q?.color || 0xffdc82,
      ceiling = i % 3 === 0 ? 12 : 9;
    const height = (u) => (climb ? 3 * Math.min(1, Math.max(0, (u - 7) / 4)) : 0);
    add(box, 0, ceiling + 0.24, 8, 12, 0.46, 16, 0x29233a);
    for (let j = 0; j < 32; j++) {
      const y = height((j + 0.5) / 2),
        isBridge = climb && j >= 22 && j < 29;
      for (let k = -5; k <= 5; k++) {
        if (Math.abs(k) > 2 && isBridge) continue;
        add(box, k, y - 0.21, j / 2 + 0.25, 0.986, 0.42, 0.49, stone());
      }
      if (isBridge)
        for (const n of sides) add(box, n * 2.4, y + 0.36, j / 2 + 0.25, 0.14, 0.77, 0.5, 0x776380);
    }
    if (climb) for (const n of sides) wall(n * 4.04, a + 12.75, 3.5, 3.6);
    for (const n of sides) {
      for (const [d, b] of q
        ? [
            [1.25, 2.5],
            [10.75, 10.5],
          ]
        : [[8, 16]]) {
        add(box, n * 5.82, ceiling / 2, d, 0.72, ceiling, b, 0x383344);
        wall(n * 5.82, a + d, 0.72, b);
      }
      for (const v of [1.8, 6.2, 13.8]) {
        add(pillar, n * 5.03, ceiling * 0.4, v, 0.42, ceiling * 0.81, 0.42, stone());
        add(box, n * 2.6, ceiling - 1.24, v, 5.86, 0.44, 0.84, 0x59516c, false, -n * 0.47);
        wall(n * 5.04, a + v, 0.89, 0.84);
      }
      for (let j = 0; j < 3; j++) {
        add(box, n * 5.39, ceiling * 0.55, 8 + j * 0.73, 0.09, j === 1 ? 4.8 : 3.24, 0.46, color, true);
      }
      for (const y of [3.7, 4.2]) add(box, n * 5.31, y, 8.7, 0.18, 0.1, 2.3, 0xd39856);
    }
    if (!q) {
      add(box, 0, 5, 15, 12, 10, 0.91, 0x362943);
      for (let j = -5; j <= 5; j++)
        add(box, j * 0.68, 4, 14.4, 0.25, 6 - Math.abs(j) * 0.85, 0.24, color, true);
      return;
    }
    const end = height(16);
    for (const n of sides) {
      wall(3.41 * n, a + 16, 4.13, 0.61);
      add(box, 3.41 * n, 6, 16, 4.13, 12, 0.61, 0x39314a);
      add(box, 3.37 * n, end + 3.45, 15.59, 1.72, 4.64, 0.18, i % 2 ? 0x802945 : 0x2a405b);
      add(box, 3.37 * n, end + 3.53, 15.46, 0.63, 0.63, 0.08, color, true, pi / 4);
      add(box, 3.37 * n, end + 3.21, 15.45, 0.05, 3.3, 0.09, color, true);
      for (let j = 0; j < 7; j++) add(box, n * 1.67, end + 0.39 + j * 0.754, 15.6, 0.6, 0.71, 0.64, stone());
      const side = n === 1 ? 1 : 0,
        k = 2 * i + side;
      const style = (k + Math.floor(i / 3)) % 5;
      const theme = ["Archives", "Forge", "Chapelle", "Serres", "Crypte"][style];
      sign(g, theme.toUpperCase(), n < 0 ? "AILE OUEST" : "AILE EST", 5.33 * n, 3.6, 4, (-n * pi) / 2);
      add(box, n * 12.32, -0.22, 4, 13.74, 0.44, 8.02, 0x413d51);
      add(box, n * 12.32, 7.23, 4, 13.74, 0.54, 8.1, 0x272337);
      const passage = n === CD.Vaults.side(i);
      if (passage) {
        CD.Vaults.build(g, kit, i, a, color);
        for (const [x, w] of [
          [9, 7.1],
          [17.31, 3.72],
        ]) {
          wall(x * n, a + 8, w, 0.47);
          wall(x * n, a + 7.15, w, 1.44);
          add(box, x * n, 3.5, 8, w, 7, 0.47, 0x272639);
        }
      }
      for (const u of passage ? [0] : [0, 8]) {
        wall(12.32 * n, a + u, 13.8, 0.47);
        add(box, 12.32 * n, 3.5, u, 13.8, 7, 0.47, 0x272639);
      }
      if (n === CD.Galleries.floors[Math.floor(i / 3)].side) {
        for (const v of [1.01, 6.99]) {
          add(box, n * 18.88, 3.47, v, 0.58, 7, 2.1, 0x322c40);
          wall(n * 18.88, a + v, 0.58, 2.1);
        }
        add(box, n * 18.88, 5.04, 4, 0.58, 4.1, 4.05, 0x322c40);
      } else {
        add(box, n * 18.88, 3.47, 4, 0.58, 7, 8, 0x322c40);
        wall(n * 18.88, a + 4, 0.58, 8);
      }
      for (let j = 0; j < 6; j++) {
        const x = n * (7.17 + 1.97 * j);
        for (const u of [0.8, 7.2]) {
          if (passage && u > 4 && (j === 3 || j === 4)) continue;
          if (style === 0) {
            add(box, x, 1.56, u, 1.43, 3.13, 0.75, 0x171728);
            for (let h = 0; h < 8; h++)
              add(
                box,
                x,
                0.33 + 0.34 * h,
                u + (u < 4 ? 0.39 : -0.39),
                1.17,
                0.067,
                0.04,
                h % 3 === 0 ? 0xff4b4b : color,
                true,
              );
          } else if (style === 1) {
            add(pillar, x, 1, u, 0.64, 2, 0.64, stone());
            add(spire, x, 2.45, u, 0.56, 0.99, 0.56, 0xff6424, true);
            add(box, x, 5.3, u, 0.08, 3.54, 0.08, 0x8e6945);
          } else if (style === 2) {
            add(pillar, x, 2.93, u, 0.37, 5.86, 0.37, stone());
            add(crystal, x, 4.5, u, 0.44, 1.47, 0.5, color, true);
          } else if (style === 3) {
            add(rock, x, 0.48, u, 0.69, 0.67, 0.74, 0x284539);
            for (let z = 0; z < 4; z++)
              add(
                spire,
                x + rand() * 0.63 - 0.32,
                1.33,
                u,
                0.12,
                2 + rand(),
                0.22,
                z % 2 ? 0x42926c : 0x416279,
                false,
                rand() - 0.5,
              );
          } else {
            add(box, x, 0.41, u, 1.6, 0.82, 0.86, 0x60546a);
            add(box, x, 0.93, u, 1.82, 0.22, 1.13, stone());
            add(crystal, x, 1.31, u, 0.26, 0.38, 0.26, color, true);
          }
        }
      }
      for (const u of passage ? [0.85] : [0.85, 7.15]) wall(12.2 * n, a + u, 12.99, 1.44);
      const handle = group(g, n * 16.9, 0, -4);
      object(handle, pillar, 0, 0.54, 0, 0.5, 1.08, 0.5, 0x564465);
      object(handle, crystal, 0, 1.32, 0, 0.21, 0.36, 0.21, color, true);
      const hit = target(handle, 0, 0.99, 0, 1.1, 2, 1.1, "archive" + k, "Vérifier le fragment", () =>
        events.loot(i, side),
      );
      const pedestal = wall(n * 16.9, a + 4, 1, 1);
      loot[k] = { handle, hit, theme, pedestal };
      if (i % 2 === 0 || side === 1) guardian(g, i, n);
      const secret = i % 3 === side;
      if (secret) {
        const door = group(g, n * 10.6, 0, -4);
        object(door, box, 0, 3.48, 0, 0.42, 7, 8, 0x252535);
        object(door, crystal, -n * 0.22, 1.6, 0, 0.1, 0.34, 0.19, 0xa87351);
        object(door, crystal, n * 0.22, 1.6, 0, 0.1, 0.34, 0.19, 0xa87351);
        const collider = wall(n * 10.6, a + 4, 0.42, 8);
        const hit = target(door, 0, 1.56, 0, 0.62, 1.6, 1.9, "secret" + i, "Inspecter la fissure", () =>
          events.secret(i),
        );
        levers.push({ door, collider, hit, i });
      }
    }
    add(box, 0, end + 9.4, 16, 2.96, 9.12, 0.72, 0x302b44);
    sign(g, q.name.toUpperCase(), "SCEAU   " + (i + 1), 0, end + 5.28, 15.03);
    const leaf = group(g, 0, end, -16);
    object(leaf, box, 0, 2.45, 0, 2.79, 4.93, 0.44, 0x302f42);
    for (let k = -3; k <= 3; k++) object(leaf, box, k * 0.382, 2.42, 0.235, 0.354, 4.84, 0.045, 0x514758);
    for (const h of [0.31, 1.08, 3.1, 4.36]) object(leaf, box, 0, h, 0.28, 2.61, 0.086, 0.092, 0xc39659);
    object(leaf, box, 0, 1.89, 0.32, 1.01, 1.01, 0.064, color, true).rotation.z = pi / 4;
    object(leaf, box, 0, 1.89, 0.36, 0.88, 0.88, 0.064, 0x20182e).rotation.z = pi / 4;
    object(leaf, crystal, 0, 1.89, 0.46, 0.24, 0.41, 0.13, color, true);
    const hit = target(leaf, 0, 1.8, 0.3, 2.71, 3.61, 0.67, "sceau_" + i, "Répondre au sceau", () =>
      events.quiz(i),
    );
    doors.push({ leaf, hit, wall: wall(0, a + 16, 2.74, 0.56), end });
    hazards[i] = [];
    const kind = q.kind;
    for (let k = 0; k < 2; k++) {
      const d = 8.21 + 3.51 * k,
        y = height(d),
        g0 = group(g, 0, y, -d);
      const o = { i, d, kind, k, g: g0, off: 0 };
      hazards[i].push(o);
      if (kind === "dalles" || kind === "brèche") {
        o.safe = (k === 0 ? -1 : 1) * (i % 2 === 0 ? 2 : 1);
        for (let v = -5; v <= 5; v++) {
          const safe = Math.abs(v - o.safe) <= 1;
          object(g0, box, v, 0.043, 0, 0.987, 0.049, 1.43, safe ? 0x187878 : 0x992d47, true);
          object(g0, box, v, 0.077, 0, 0.88, 0.029, 1.29, 0x292735);
          object(
            g0,
            box,
            v,
            0.099,
            0,
            safe ? 0.34 : 0.084,
            0.014,
            safe ? 0.34 : 0.97,
            safe ? 0x69edee : 0xff654b,
            true,
          ).rotation.y = pi / 4;
          if (!safe) object(g0, box, v, 0.099, 0, 0.084, 0.014, 0.97, 0xff654b, true).rotation.y = -pi / 4;
        }
      } else if (kind === "pendule") {
        object(g0, box, 0, -2.36, 0, 0.11, 4.72, 0.1, 0xb79574);
        object(g0, rock, 0, -4.82, 0, 0.79, 0.69, 0.28, 0xff6055, true);
      } else if (kind === "trait") {
        object(g0, crystal, 0, 1.08, 0, 0.78, 0.28, 0.21, 0xff8855, true);
        object(g0, box, 0, 0.98, 0, 1.41, 0.03, 0.052, 0xffcf77, true);
      } else if (kind === "levier") {
        if (k === 0)
          for (const side of sides) {
            const m = group(g, side * 2.5, 0, -8);
            object(m, box, 0, 0.58, 0, 0.59, 1.16, 0.52, 0x634944);
            object(m, box, 0, 1.38, 0, 0.1, 0.67, 0.11, 0xceb08b).rotation.x = 0.42;
            object(m, crystal, 0, 1.71, 0.15, 0.23, 0.22, 0.21, color, true);
            target(m, 0, 1, 0, 0.9, 2.2, 0.8, "levier" + i + ":" + side, "Tirer le levier", () =>
              events.switch(i, side),
            );
            wall(side * 2.5, a + 8, 0.59, 0.56);
          }
      } else
        for (let j = 0; j < 5; j++)
          object(g0, box, 0, 0.36 + j * 0.46, 0, 10.8, 0.073, 0.085, 0xff5841, true);
    }
  }
  const obstacles = [];
  const kit = { group, object, sign, wall, target, box, rock, crystal, pillar, spire, batch };
  CD.Masonry.span(bridge, kit);
  const camp = CD.Trader.build(outside, kit);
  for (let i = 0; i <= levels.length; i++) {
    hall(i);
    CD.Masonry.nave(segments[i], i, levels[i], kit);
    CD.Interior.furnish(segments[i], kit, i, levels[i], base(i), obstacles);
  }
  const end = base(levels.length) + 10,
    h = up(levels.length);
  ext(rock, 0, -9, 24, 10, 3, 8, stone());
  batch(segments.at(-1), pillar, 0, 0.54, 10, 0.91, 1.08, 0.91, 0x665269);
  wall(0, end, 1.83, 1.83);
  wall(0, end + 4.5, 11, 0.83);
  const galleries = CD.Galleries.construct(fort, kit);
  finish();
  const events = {};
  const cup = CD.Regalia.chalice;
  cup(fort, 0, h + 1.08, -end, 1.15);
  target(fort, 0, h + 1.47, -end, 1.86, 2.8, 1.86, "graal", "Emporter le Graal", () => events.prize());
  const home = cup(scene, -1.88, 0.74, 3.42, 0.46);
  const homeHit = target(scene, -1.88, 1.02, 3.42, 0.6, 0.7, 0.57, "relique", "Examiner le Graal", () =>
    events.inspect(),
  );
  const updateGate = CD.Regalia.gateway(scene, { x: -12.5, z: -31 });
  const armor = CD.Regalia.knight(camera),
    sword = armor.grip,
    blade = armor.sword;
  const fighter = CD.Combat.build(camera, scene, sword);
  const pulse = object(scene, new THREE.TorusGeometry(1, 0.018, 6, 60), 0, 0, 0, 1, 1, 1, 0x9befff, true);
  pulse.rotation.x = pi / 2;
  const light = new THREE.PointLight(0xff9556, 0, 12, 1.25),
    rim = new THREE.PointLight(0x9a8cff, 0, 12, 1.32);
  scene.add(light, rim);
  fort.add(new THREE.HemisphereLight(0xe4cdee, 0x665090, 0.31));
  const dust = new THREE.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 2200; i++) pts.push(rand() * 43 - 21, rand() * 15, -rand() * (end + 4));
  dust.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const ash = new THREE.Points(
    dust,
    new THREE.PointsMaterial({
      color: 0xffd692,
      size: 0.052,
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
    }),
  );
  fort.add(ash);
  let restoreSky = null;
  const sky = new THREE.Color(0x433859),
    mist = new THREE.Color(0x17142a);
  function motion(h, t) {
    const k = (t / (h.kind === "barrière" ? 4 : 3.14) + h.k * 0.47) % 1;
    if (h.kind === "pendule") {
      const a = 1.25 * Math.sin(k * pi * 2);
      return { angle: a, x: 4.82 * Math.sin(a), live: Math.cos(a) > 0.69 };
    }
    if (h.kind === "trait") return { x: (h.k ? -1 : 1) * (k * 12 - 6), live: true };
    return { x: 0, live: h.kind !== "barrière" || k < 0.5 };
  }
  function sync(r) {
    if (!r?.inside && restoreSky) {
      const sun = CD.World.dirLight;
      sun.position.copy(restoreSky.sun);
      sun.color.copy(restoreSky.tint);
      sun.intensity = restoreSky.power;
      scene.remove(sun.target);
      sun.target.position.set(0, 0, 0);
      sun.target.updateMatrixWorld();
      scene.background.copy(restoreSky.bg);
      scene.fog.color.copy(restoreSky.fog);
      scene.fog.near = restoreSky.near;
      scene.fog.far = restoreSky.far;
      camera.far = CD.World.quality === "faible" ? 45 : CD.World.quality === "eleve" ? 90 : 65;
      camera.updateProjectionMatrix();
      restoreSky = null;
    }
    galleries.sync();
    document.getElementById("chief").hidden = true;
    fort.visible = !!r?.inside;
    if (fort.visible && !fort.parent) scene.add(fort);
    if (!fort.visible && fort.parent) scene.remove(fort);
    home.visible = !!r?.grail;
    homeHit.userData.inactive = !home.visible;
    armor.equip(fort.visible);
    sword.visible = pulse.visible = false;
    updateGate(false, 0, 0);
    light.intensity = rim.intensity = 0;
    doors.forEach((o, i) => {
      o.wall.active = i >= (r?.cleared || 0);
      o.hit.userData.inactive = !o.wall.active;
      o.leaf.position.y = o.end + (o.wall.active ? 0 : 5.1);
    });
    levers.forEach((o) => {
      o.door.visible = o.collider.active = !r?.secret.includes(o.i);
      o.hit.userData.inactive = !o.collider.active;
    });
    loot.forEach((o, i) => {
      o.handle.visible = o.pedestal.active = !r?.loot.includes(i);
      o.hit.userData.inactive = !o.handle.visible;
    });
    for (const o of obstacles) o.node.visible = o.collider.active = !r?.cut.includes(o.id);
    camp.hit.userData.inactive = !r?.inside;
    if (!r?.inside) {
      galleries.reset();
      fighter.cancel();
      for (const hs of hazards) for (const h of hs) h.off = 0;
    }
    fort.updateMatrixWorld(true);
  }
  function render(r, t, view, rise, skill, hand) {
    const p = CD.Player.pos,
      z = -p.z,
      x = p.x - X;
    if (r?.inside && !restoreSky)
      restoreSky = {
        sun: CD.World.dirLight.position.clone(),
        tint: CD.World.dirLight.color.clone(),
        power: CD.World.dirLight.intensity,
        bg: scene.background.clone(),
        fog: scene.fog.color.clone(),
        near: scene.fog.near,
        far: scene.fog.far,
      };
    if (r?.inside && view.far !== 116) {
      view.far = 116;
      view.updateProjectionMatrix();
    }
    updateGate(!!r && !r.inside && !r.grail && rise > 0, rise, t);
    home.visible = !!r?.grail && !CD.Awakening.active;
    homeHit.userData.inactive = !home.visible;
    fighter.draw(r, t, hand, skill);
    sword.visible = !!r?.inside && hand;
    blade.visible = !!r?.inside && !!CD.Wardrobe.camera;
    pulse.visible = !!r?.inside && skill.wave > 0;
    if (!r?.inside) return;
    const i = Math.floor((z - 46) / 16),
      u = z - base(i);
    const h =
      i < 0
        ? 0
        : up(i) +
          (Math.abs(x) < 5.6 && i < levels.length ? up(i + 1) - up(i) : 0) *
            Math.min(1, Math.max(0, (u - 7) / 4));
    fort.position.y = -h - CD.Galleries.height(x, z);
    galleries.render(z, x, t);
    const k = THREE.MathUtils.smoothstep(z, 39, 50);
    scene.background.copy(sky).lerp(mist, k);
    scene.fog.color.copy(scene.background);
    scene.fog.near = 7 - 5 * k;
    scene.fog.far = 119 - 78 * k;
    skyTime(t, z);
    scene.fog.color.setHex(0x474156).lerp(mist, k);
    const sun = CD.World.dirLight;
    if (!sun.target.parent) scene.add(sun.target);
    sun.target.position.set(p.x, 0, p.z - 4);
    sun.position.set(p.x - 14, 22, p.z + 6);
    sun.intensity = 1.03 - k * 0.87;
    sun.color.setHex(0xa6c8ff);
    sun.target.updateMatrixWorld();
    outside.visible = z < 46.5;
    bridge.visible = z < 82;
    camp.animate(t, z);
    segments.forEach(
      (o, j) =>
        (o.visible =
          i < 0
            ? j === 0
            : Math.abs(x) > 19
              ? Math.floor(i / 3) === Math.floor(j / 3)
              : Math.abs(j - i) <= 1),
    );
    ash.position.y = h + 0.43 * Math.sin(t * 0.63);
    ash.visible = CD.World.quality !== "faible";
    light.position.set(p.x + 1.7, 3.5, p.z + 1);
    rim.position.set(p.x - 1.1, 3, p.z - 5);
    light.intensity = 1.45 + 0.098 * Math.sin(t * 7);
    rim.intensity = 1.42;
    rim.color.setHex(i < 0 ? 0x83aaff : levels[i]?.color || 0xffbf55);
    if (i < 0) {
      const lantern = Math.round((z - 1) / 6) * 6 + 1;
      light.position.set(X + 3, 2.4, -lantern);
      rim.position.set(X - 3, 2.4, -lantern);
      rim.color.setHex(0xffa05b);
      light.intensity = rim.intensity = 2.3;
    }
    pulse.position.set(p.x, 0.24, p.z);
    pulse.scale.setScalar(0.15 + 6 * (1 - skill.wave / 0.45));
    for (const hs of hazards)
      for (const trap of hs) {
        const o = motion(trap, t);
        trap.g.visible = (o.live || trap.kind === "pendule") && trap.i >= r.cleared && !(trap.off > t);
        if (trap.kind === "pendule") {
          trap.g.position.y = 5.84;
          trap.g.rotation.z = o.angle;
        }
        if (trap.kind === "trait") trap.g.position.x = o.x;
      }
    sentinels.forEach((o) => {
      const id = o.i * 2 + Number(o.side > 0);
      o.body.visible = !r.banished.includes(id);
      if (!o.body.visible || !o.body.parent.visible) return;
      const du = base(o.i) + o.u - z;
      const locked =
        o.i === i &&
        x * o.side > 5.8 &&
        u > 0 &&
        u < 8 &&
        !(o.i % 3 === Number(o.side > 0) && !r.secret.includes(o.i) && Math.abs(x) < 10.7) &&
        !obstacles.some(
          (thorn) => thorn.i === i && thorn.x * o.side > 0 && thorn.collider.active && Math.abs(x) < 7.9,
        );
      const distance = Math.hypot(x - o.x, du);
      const strike = locked && !o.stun ? 1 - THREE.MathUtils.smoothstep(distance, 0.945, 2.93) : 0;
      const y = o.family === 0 ? 1.026 : o.family === 1 ? (o.stun ? 0.91 : 1.425) : 1.273;
      o.body.position.set(o.x, y, -o.u);
      o.body.rotation.y = Math.atan2(x - o.x, du);
      o.rig.pose(t, locked, strike, o.stun, 0, -y);
    });
    fort.updateMatrixWorld();
  }
  sync(null);
  return {
    sync,
    render,
    events,
    doors,
    loot,
    sentinels,
    hazards,
    galleries,
    base,
    motion,
    colliders,
    fighter,
    obstacles,
  };
};
