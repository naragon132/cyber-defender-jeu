/* Forêt des Cendres. Décor reproductible et instancié, interventions indépendantes. */
(function (CD) {
  "use strict";
  const cfg = CD.Config.service;
  const racks = [
    {
      x: -7.35,
      z: -18.4,
      name: "Aster",
      color: 0xf7a751,
      watts: 18,
      threat: "Port de maintenance exposé",
      options: ["Fermer le port inutilisé", "Ignorer l’alerte", "Ouvrir tous les ports"],
      correct: 0,
    },
    {
      x: -22.8,
      z: -26.4,
      name: "Brume",
      color: 0x84e7ee,
      watts: 24,
      threat: "Sauvegarde altérée",
      options: ["Écraser les copies", "Restaurer la copie vérifiée", "Désactiver les sauvegardes"],
      correct: 1,
    },
    {
      x: -12.5,
      z: -39.5,
      name: "Orme",
      color: 0xbca8ff,
      watts: 30,
      threat: "Compte administrateur compromis",
      options: ["Partager la session", "Masquer le journal", "Révoquer les sessions et renouveler le secret"],
      correct: 2,
    },
  ];
  const batches = new Map(),
    tmp = new THREE.Object3D();
  const cube = new THREE.BoxGeometry(),
    stone = new THREE.DodecahedronGeometry(1, 0),
    trunk = new THREE.CylinderGeometry(0.63, 1, 1, 7),
    cone = new THREE.ConeGeometry(1, 1, 8);
  let seed = 52036,
    group,
    scene,
    col,
    particles,
    beams,
    nightColor,
    original,
    beacon;
  const rd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function add(geo, x, y, z, w, h, d, c, rot = 0, rz = 0) {
    tmp.position.set(x, y, z);
    tmp.scale.set(w, h, d);
    tmp.rotation.set(0, rot, rz);
    tmp.updateMatrix();
    if (!batches.has(geo)) batches.set(geo, []);
    batches.get(geo).push([tmp.matrix.clone(), new THREE.Color(c)]);
  }
  function block(x, z, w, h, d, c) {
    add(cube, x, h * 0.5, z, w, h, d, c);
    col(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  }
  function pillar(x, z, h) {
    const w = 1.02;
    col(x - 0.56, x + 0.56, z - 0.56, z + 0.56);
    for (let i = 0; i < h; i++)
      add(cube, x, i * 0.64 + 0.32, z, w, 0.638, w, [0x485053, 0x535057, 0x393e47][i % 3], 0.06 * rd());
    add(cube, x, h * 0.64 + 0.09, z, 1.22, 0.18, 1.22, 0x516253);
    for (let j = 0; j < 4; j++)
      add(trunk, x - 0.43 + j * 0.24, h * 0.64 - 0.44, z + 0.55, 0.027, 1.2, 0.027, 0x425637, 0, 0.05);
  }
  function arch(x, z, w) {
    for (const s of [-1, 1]) pillar(x + (s * w) / 2, z, 7);
    add(cube, x, 4.92, z, w + 1.3, 0.52, 1, 0x434956);
    add(cube, x, 5.25, z, w + 1.32, 0.15, 1.1, 0x486144);
    add(cube, x, 4.85, z + 0.55, 0.59, 0.59, 0.16, 0x98825c, 0, 0.785);
  }
  function tree(x, z, h, solid) {
    const r = h * 0.041;
    add(trunk, x, h * 0.39, z, r, h * 0.8, r, 0x322d34, rd() * 5);
    for (let i = 0; i < 4; i++) {
      const a = rd() * 6.28;
      add(
        stone,
        x + Math.cos(a) * r * 1.1,
        0.07,
        z - Math.sin(a) * r * 1.1,
        r * 2,
        0.24,
        r * 0.34,
        0x393735,
        a,
      );
      add(
        cone,
        x,
        h * (0.59 + i * 0.125),
        z,
        h * (0.248 - i * 0.037),
        h * 0.49,
        h * (0.248 - i * 0.037),
        [0x122933, 0x18373b, 0x22423f, 0x2a4845][i],
        a,
      );
    }
    if (solid) col(x - r, x + r, z - r, z + r);
  }
  function rackMesh(r) {
    const { x, z } = r;
    block(x, z, 1.52, 2.52, 1.14, 0x222730);
    for (let j = 0; j < 9; j++) {
      add(cube, x, 0.33 + j * 0.215, z + 0.593, 1.32, 0.19, 0.085, j % 2 ? 0x44464b : 0x333746);
      for (let k = 0; k < 6; k++)
        add(cube, x - 0.47 + k * 0.115, 0.33 + j * 0.215, z + 0.64, 0.063, 0.078, 0.016, 0x11151e);
    }
    for (const s of [-1, 1]) {
      add(cube, x + s * 0.695, 1.29, z + 0.62, 0.086, 2.53, 0.1, 0x7d604b);
      add(stone, x + s * 0.57, 0.17, z + 0.31, 0.5, 0.3, 0.44, 0x536549);
    }
    add(cube, x, 2.57, z, 1.62, 0.12, 1.28, 0x496042);
    r.vines = [];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      group.add(g);
      r.vines.push(g);
      const mat = new THREE.MeshStandardMaterial({ color: [0x637346, 0x5c4d2e, 0x344c31][i] });
      const pts = [];
      for (let j = 0; j <= 8; j++) {
        const a = x - 0.49 + i * 0.49 + 0.16 * Math.sin(i + j * 1.2),
          y = 2.63 - j * 0.324;
        pts.push(new THREE.Vector3(a, y, z + 0.755));
        const leaf = new THREE.Mesh(stone, mat);
        leaf.scale.set(0.185, 0.073, 0.064);
        leaf.rotation.z = j % 2 ? 0.65 : -0.65;
        leaf.position.set(a + (j % 2 ? 0.12 : -0.12), y, z + 0.77);
        g.add(leaf);
      }
      g.add(
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.052, 6, false), mat),
      );
    }
    r.hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.63, 2.7, 1.65),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    r.hit.position.set(x, 1.35, z);
    group.add(r.hit);
    r.lamp = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: r.color }));
    r.lamp.position.set(x, 2.28, z + 0.68);
    r.lamp.scale.set(1.13, 0.052, 0.045);
    group.add(r.lamp);
    const sign = CD.Models.createSignboard(
      r.name.toUpperCase(),
      "RELAIS  /  " + r.watts + " V",
      "#141825",
      "#" + r.color.toString(16),
      "#fff5cd",
    );
    sign.position.set(x, 2.036, z + 0.65);
    sign.scale.set(0.32, 0.33, 1);
    group.add(sign);
    r.sparks = new THREE.Group();
    group.add(r.sparks);
    const hot = new THREE.MeshBasicMaterial({ color: 0xffbc49 });
    for (let j = 0; j < 9; j++) {
      let spark = new THREE.Mesh(cube, hot);
      spark.scale.set(0.014, 0.056, 0.014);
      r.sparks.add(spark);
    }
    const light = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({ color: r.color }));
    light.position.set(x, 2.99, z);
    light.scale.set(0.095, 0.72, 0.095);
    r.cap = light;
    group.add(light);
  }
  function grounds() {
    // Sol, mousse et sentiers de terre.
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const c = canvas.getContext("2d");
    c.fillStyle = "#33403c";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = ["#212d32", "#38462e", "#4b5143", "#1e2b2c"][i % 4];
      c.fillRect(rd() * 512, rd() * 512, rd() * 7 + 1, rd() * 4 + 1);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(8, 9);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(35, 38),
      new THREE.MeshStandardMaterial({ map, roughness: 1 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(-14.35, -0.014, -28.3);
    group.add(floor);
    add(cube, -7.3, -0.078, -7.65, 3.8, 0.12, 3.8, 0x45464b);
    for (const x of [-9.22, -5.38]) block(x, -7.66, 0.25, 3.4, 3.76, 0x333640);
    block(-20.52, -9.6, 22.64, 4, 0.65, 0x262e32);
    block(-1.04, -9.6, 8.69, 4, 0.65, 0x262e32);
    arch(-7.3, -9.7, 4.1);
    for (const x of [-31.54, 2.68]) block(x, -28.46, 0.83, 2, 37.7, 0x293533);
    block(-14.4, -46.52, 35, 2.5, 1.22, 0x293533);
    for (const r of racks) rackMesh(r);
    arch(-16.9, -24.3, 4.4);
    arch(-12.4, -34, 5.7);
    for (const [x, z, h] of [
      [-3, -18, 4],
      [-20, -25, 6],
      [-25, -27, 5],
      [-8, -31, 5],
      [-22, -38, 3],
      [-17, -36, 4],
      [-28, -18, 6],
      [-5, -40, 4],
    ])
      pillar(x, z, h);
    for (let i = 0; i < 45; i++) {
      const z = -10 - rd() * 36;
      tree(-32 - rd() * 5, z, 8 + rd() * 9, false);
      tree(3 + rd() * 2, z, 8 + rd() * 8, false);
      tree(-34 + rd() * 39, -47 - rd() * 4, 7 + rd() * 9, false);
    }
    for (let i = 0; i < 95; i++) {
      const x = -30 + rd() * 31,
        z = -44 + rd() * 33;
      if (
        Math.abs(x + 7.3) < 2 ||
        Math.abs(x + 12.5) < 2 ||
        Math.abs(z + 21.5) < 2.3 ||
        Math.abs(x + 22.8) < 2 ||
        Math.abs(z + 31) < 1.9 ||
        colNearby(x, z)
      )
        continue;
      tree(x, z, 5 + rd() * 7, true);
    }
    for (let i = 0; i < 2800; i++) {
      const x = -31 + rd() * 33,
        z = -45 + rd() * 35;
      const path =
        (Math.abs(x + 7.3) < 1.25 && z > -21.5) ||
        Math.abs(z + 21.5) < 1.15 ||
        Math.abs(x + 12.5) < 1.24 ||
        (Math.abs(x + 22.8) < 1.2 && z < -21 && z > -27);
      if (path) {
        add(stone, x, -0.03, z, 0.44, 0.055, 0.34, 0x605447, rd() * 4);
        continue;
      }
      const h = 0.08 + rd() * 0.35;
      if (i % 6 === 0) add(stone, x, 0.025, z, h * 1.5, h * 0.65, h, 0x475249, rd() * 6);
      else add(cone, x, h * 0.43, z, 0.082, h, 0.124, [0x386045, 0x426756, 0x665d37][i % 3], rd() * 6, 0.33);
    }
  }
  function colNearby(x, z) {
    return CD.World.colliders.some(
      (c) => x > c.minX - 1.6 && x < c.maxX + 1.6 && z > c.minZ - 1.6 && z < c.maxZ + 1.6,
    );
  }
  function build(s, collider) {
    scene = s;
    col = collider;
    original = s.background.clone();
    nightColor = new THREE.Color(0x152636);
    group = new THREE.Group();
    scene.add(group);
    grounds();
    group.name = "Forêt des Cendres";
    // Three r147 ne recalcule pas la sphère d'un lot instancié. L'étendre
    // aux matrices de toute la parcelle, y compris les cimes en bordure.
    const material = new THREE.MeshStandardMaterial({ roughness: 0.97, flatShading: true });
    const scratch = new THREE.Box3();
    for (const [geo, list] of batches) {
      geo.computeBoundingBox();
      const cells = new Map();
      for (const entry of list) {
        const m = entry[0].elements;
        const key = Math.floor(m[12] / 12) + "," + Math.floor(m[14] / 12);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(entry);
      }
      for (const entries of cells.values()) {
        const bounds = new THREE.Box3();
        const inst = new THREE.InstancedMesh(geo.clone(), material, entries.length);
        entries.forEach(([m, c], i) => {
          inst.setMatrixAt(i, m);
          inst.setColorAt(i, c);
          bounds.union(scratch.copy(geo.boundingBox).applyMatrix4(m));
        });
        inst.geometry.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
        inst.frustumCulled = true;
        group.add(inst);
      }
    }
    batches.clear();
    const dust = new THREE.BufferGeometry(),
      pts = [];
    for (let i = 0; i < 650; i++) pts.push(-31 + rd() * 33, rd() * 5, -45 + rd() * 35);
    dust.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    particles = new THREE.Points(
      dust,
      new THREE.PointsMaterial({
        color: 0xf6d697,
        size: 0.043,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    group.add(particles);
    beams = new THREE.Group();
    group.add(beams);
    for (let i = 0; i < 10; i++) {
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 1.44, 15, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x739ab8,
          transparent: true,
          opacity: 0.048,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      shaft.position.set(-26 + rd() * 27, 5, -12 - rd() * 30);
      shaft.rotation.z = 0.65;
      beams.add(shaft);
    }
    beacon = new THREE.PointLight(0xffbe6d, 0, 8, 1.5);
    scene.add(beacon);
    const moon = new THREE.DirectionalLight(0xa6c9e6, 0);
    moon.position.set(-10, 6, -18);
    scene.add(moon);
    group.userData.moon = moon;
    const sign = CD.Models.createSignboard(
      "FORÊT DES CENDRES",
      "ANCIEN RÉSEAU   /   03",
      "#132427",
      "#b4c39f",
      "#e7c89a",
    );
    sign.position.set(-7.3, 3.1, -5.74);
    sign.scale.set(0.84, 0.84, 1);
    group.add(sign);
    addReturnSign();
  }
  function addReturnSign() {
    const sign = CD.Models.createSignboard("RETOUR", "RUELLE   /   BUREAU", "#152436", "#8ad9ee", "#fff5d5");
    sign.position.set(-7.3, 4.68, -10.39);
    sign.rotation.y = Math.PI;
    group.add(sign);
  }
  function snapshot() {
    return racks.map(({ stage, cuts, deadline, expired, span }) => ({
      stage,
      cuts,
      deadline,
      expired,
      span: span || 0,
    }));
  }
  function restore(data) {
    racks.forEach((r, i) => {
      const a = data[i];
      r.stage = a.stage;
      r.cuts = a.cuts;
      r.deadline = a.deadline;
      r.expired = a.expired;
      r.span = a.span;
      r.vines.forEach((v, j) => (v.visible = j >= r.cuts));
    });
  }
  function reset() {
    racks.forEach((r) => {
      r.stage = 0;
      r.span = 0;
      r.cuts = 0;
      r.deadline = 0;
      r.expired = false;
      r.vines.forEach((v) => (v.visible = true));
      r.sparks.visible = false;
    });
  }
  function nearest() {
    const p = CD.Player.pos;
    let best = null,
      min = Infinity;
    for (const r of racks)
      if (r.stage !== 4) {
        const d = Math.hypot(p.x - r.x, p.z - r.z);
        if (d < min) {
          min = d;
          best = r;
        }
      }
    return best;
  }
  const names = ["Scanner", "Coupe-ronces", "Module de réparation", "Scanner", "Sécurisé"];
  const work = [
    "Diagnostiquer",
    "Dégager les racines",
    "Rétablir l’alimentation",
    "Sécuriser le relais",
    "Opérationnel",
  ];
  function bind() {
    racks.forEach((r, i) =>
      CD.Interactions.register({
        id: "relais_" + i,
        nom: "Relais " + r.name,
        mesh: r.hit,
        distanceMax: 2.55,
        getInfo: () => ({
          prompt: r.stage === 4 ? "En ligne" : "[E] " + work[r.stage],
          detail: r.stage === 4 ? "" : names[r.stage] + " · T pour changer",
          badge: r.stage === 4 ? "Réparé" : r.deadline ? "Critique" : "Maintenance",
        }),
        onInteract: () => use(r),
      }),
    );
  }
  function use(r) {
    if (r.stage === 4) return;
    const f = CD.Field,
      shift = CD.Shift;
    if (shift.tool !== [0, 1, 2, 0][r.stage])
      return CD.UI.notifier("T · Sélectionnez " + names[r.stage], "info");
    shift.use();
    CD.Save.dirty();
    if (r.stage === 0) {
      r.stage = 1;
      return CD.UI.notifier(
        "Diagnostic · Trois racines bloquent le panneau. Utilisez le coupe-ronces.",
        "info",
      );
    }
    if (r.stage === 1) {
      r.cuts = Math.min(3, r.cuts + (shift.has("cut") ? 3 : 1));
      r.vines.forEach((v, i) => (v.visible = i >= r.cuts));
      if (r.cuts >= 3) r.stage = 2;
      return CD.UI.notifier(
        r.stage === 2
          ? "Accès dégagé · Passez au module de réparation."
          : "Racines retirées · " + r.cuts + " / 3",
        "succes",
      );
    }
    if (r.stage === 2) {
      let total = 0;
      function circuit() {
        f.show(
          "RELAIS " + r.name.toUpperCase(),
          "Alimentation · " + total + " / " + r.watts + " V",
          "Assemblez les cellules en série pour atteindre la tension exacte. Une surcharge réinitialise le montage.",
        );
        for (const n of [6, 9, 12]) {
          f.button("+ " + n + " V", () => {
            total += n;
            if (total === r.watts) {
              r.stage = 3;
              CD.Save.dirty();
              f.close();
              const s = CD.EventManager.currentState;
              if (!s.dawn && (r === racks[1] || Math.random() < 0.38)) {
                r.deadline =
                  cfg.urgenceRelais -
                  (CD.Expedition.cycle(s.night) === 1 ? 20 : 0) +
                  (shift.has("guard") ? cfg.prolongation : 0);
                r.span = r.deadline;
                CD.Direction.warn("Relais " + r.name + " · Isolez l’anomalie avec le scanner", r);
              } else
                CD.UI.notifier(
                  "Alimentation rétablie · Utilisez le scanner pour sécuriser le relais.",
                  "succes",
                );
            } else {
              if (total > r.watts) {
                total = 0;
                CD.UI.notifier("Surtension · Circuit réinitialisé", "erreur");
              }
              circuit();
            }
          });
        }
        f.button("Déconnecter", () => {
          total = 0;
          circuit();
        });
      }
      circuit();
      return;
    }
    f.show(
      "DIAGNOSTIC / " + r.name.toUpperCase(),
      r.threat,
      "Choisissez la mesure qui protège ce relais avant sa remise en ligne.",
    );
    r.options.forEach((label, i) =>
      f.button(label, () => {
        if (i !== r.correct) {
          $("field-text").textContent = "Cette mesure laisse un risque. Réessayez sans exposer le système.";
          return;
        }
        r.stage = 4;
        CD.Direction.clearWarning(r);
        r.deadline = 0;
        CD.EventManager.currentState.forestCount++;
        const money = r.expired ? cfg.primeTardive : cfg.primeRelais;
        shift.reward(money, cfg.xpRelais);
        f.close();
        CD.Save.write();
        CD.Audio.playRepairSuccess();
        CD.UI.notifier(
          "Relais " + r.name + " sécurisé · +" + money + " € et " + cfg.xpRelais + " XP",
          "succes",
        );
      }),
    );
  }
  const $ = (id) => document.getElementById(id);
  function tick(dt) {
    for (const r of racks)
      if (r.deadline > 0) {
        r.deadline = Math.max(0, r.deadline - dt);
        if (r.deadline === 0) {
          r.expired = true;
          CD.Direction.clearWarning(r);
          CD.UI.notifier("Relais " + r.name + " · Prime réduite, réparation toujours possible.", "erreur");
        }
      }
  }
  function urgency() {
    const r = racks.filter((r) => r.deadline > 0).sort((a, b) => a.deadline - b.deadline)[0];
    return r ? [r.name + " · " + Math.ceil(r.deadline) + " s", 100 * (1 - r.deadline / r.span)] : null;
  }
  function hint() {
    const r = nearest();
    if (!r) return CD.Realm.hint();
    const p = CD.Player.pos;
    if (CD.Shift.has("probe")) {
      const a = Math.atan2(p.x - r.x, p.z - r.z) - CD.Camera.yaw;
      const arrow = ["↑", "↖", "←", "↙", "↓", "↘", "→", "↗"][
        ((Math.round((a * 4) / Math.PI) % 8) + 8) % 8
      ];
      return (
        arrow + " " + r.name + " · " + Math.round(Math.hypot(p.x - r.x, p.z - r.z)) + " m · " + names[r.stage]
      );
    }
    return "Relais " + r.name + " · " + work[r.stage];
  }
  function draw(active, t) {
    const p = CD.Player.pos;
    const strength = active && p.x < 3.8 ? THREE.MathUtils.smoothstep(-p.z, 5.5, 12) : 0;
    // La clairière s'étend vers l'est au-delà de la ruelle.
    group.visible = active && ((p.x < -3.2 && p.z < 5.95) || (p.x < 3.8 && p.z < -8.9));
    const q = CD.World.quality;
    const far = q === "faible" ? 38 : q === "eleve" ? 78 : 58;
    scene.fog.near = THREE.MathUtils.lerp(q === "faible" ? 10 : q === "eleve" ? 22 : 16, 2, strength);
    scene.fog.far = THREE.MathUtils.lerp(far, 27, strength);
    scene.background.copy(original).lerp(nightColor, strength);
    scene.fog.color.copy(scene.background);
    group.userData.moon.intensity = strength * 0.76;
    beacon.intensity = 0;
    if (!group.visible) return;
    beams.visible = q !== "faible";
    particles.visible = q !== "faible";
    particles.position.y = 0.35 * Math.sin(t * 0.43);
    particles.position.x = 0.6 * Math.sin(t * 0.29);
    let d = 10;
    for (const r of racks) {
      const dist = Math.hypot(p.x - r.x, p.z - r.z);
      const color = r.stage === 4 ? 0x67efa9 : r.deadline ? 0xff4037 : r.color;
      r.lamp.material.color.setHex(color);
      r.cap.material.color.setHex(color);
      r.lamp.visible = r.stage === 4 || Math.sin(t * 7) > -0.5;
      r.sparks.visible = r.stage === 3 && dist < 12;
      if (r.sparks.visible)
        r.sparks.children.forEach((o, j) => {
          const u = (t * 1.8 + j * 0.143) % 1;
          o.position.set(r.x + 0.46 + Math.sin(j) * u * 0.42, 1.8 - u * u * 0.9, r.z + 0.76 + 0.33 * u);
          o.rotation.z = u * 4;
          o.visible = u < 0.7;
        });
      if (dist < d) {
        d = dist;
        beacon.color.setHex(color);
        beacon.position.set(r.x, 2.2, r.z + 1.5);
        beacon.intensity = 2.1;
      }
    }
  }
  CD.Wilds = { build, bind, draw, reset, snapshot, restore, tick, urgency, hint, racks };
})(window.CD);
