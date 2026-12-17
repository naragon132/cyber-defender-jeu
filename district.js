/* Décors statiques regroupés par matériau, volumes de collision séparés. */
(function (CD) {
  "use strict";
  let scene, collide, fire, visitor, lantern, visitorHit;
  const props = [],
    lights = [],
    flames = [],
    targets = [];
  const cube = new THREE.BoxGeometry(),
    scratch = new THREE.Object3D();
  const metal = 0x323743,
    brass = 0xba7846,
    wood = 0x86563d;
  function box(x, y, z, w, h, d, color, lit = false, rx = 0, ry = 0, rz = 0) {
    scratch.position.set(x, y, z);
    scratch.rotation.set(rx, ry, rz);
    scratch.scale.set(w, h, d);
    scratch.updateMatrix();
    (lit ? lights : props).push([scratch.matrix.clone(), new THREE.Color(color)]);
  }
  function batch(items, mat) {
    const group = new THREE.InstancedMesh(cube, mat, items.length);
    items.forEach(([m, c], i) => {
      group.setMatrixAt(i, m);
      group.setColorAt(i, c);
    });
    group.receiveShadow = true;
    group.frustumCulled = false;
    scene.add(group);
  }
  function solid(x, z, w, h, d, color) {
    box(x, h / 2, z, w, h, d, color);
    collide(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  }
  function place(mesh, x, y, z, angle = 0) {
    mesh.position.set(x, y, z);
    mesh.rotation.y = angle;
    scene.add(mesh);
    return mesh;
  }
  function label(x, y, z, w, h, angle, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = Math.round((1024 * h) / w);
    const c = canvas.getContext("2d");
    paint(c, canvas.height);
    return place(
      new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }),
      ),
      x,
      y,
      z,
      angle,
    );
  }
  function letters(ctx, str, x, y, font, color, max = 990 - x) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, max);
  }
  function board(x, y, z, angle) {
    label(x, y, z, 2.4, 1.22, angle, (c, h) => {
      c.fillStyle = "#91a4ac";
      c.fillRect(0, 0, 1024, h);
      c.fillStyle = "#e1e9e7";
      c.fillRect(11, 11, 1002, h - 22);
      letters(c, "Garde de nuit", 56, 86, "italic bold 59px serif", "#1f4257");
      c.strokeStyle = "#3b646e";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(50, 108);
      c.lineTo(946, 101);
      c.stroke();
      [
        "01   Consulter les alertes du SOC",
        "02   Office   →   aide aux postes",
        "03   Urgence   →   baie signalée",
      ].forEach((t, i) => {
        letters(c, t, 60, 194 + i * 85, "italic 36px sans-serif", "#1c435f");
        c.fillStyle = ["#ffb1ab", "#ffdc86", "#b3e1cb"][i];
        c.fillRect(790 + i * 21, 144 + i * 105, 116, 87);
        letters(c, ["PC", "Wi-Fi", "SAV"][i], 802 + i * 21, 196 + i * 105, "bold 24px monospace", "#27454c");
      });
      letters(c, "Accès de service  ←  Ruelle", 58, 461, "italic 34px serif", "#9d4c3a");
    });
  }
  function plant(x, z) {
    solid(x, z, 0.4, 0.43, 0.4, 0xa55533);
    box(x, 0.42, z, 0.46, 0.08, 0.46, 0xca8055);
    box(x, 0.47, z, 0.36, 0.025, 0.36, 0x211916);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39,
        l = 0.63 + (i % 3) * 0.18;
      box(
        x + 0.13 * Math.cos(a),
        0.44 + l * 0.44,
        z + 0.13 * Math.sin(a),
        0.115,
        l,
        0.056,
        [0x438763, 0x265b4c, 0x61955d][i % 3],
        false,
        0,
        -a,
        -0.34,
      );
    }
  }
  function couch(x, z) {
    solid(x, z, 2.38, 0.33, 0.84, 0x1e2b3c);
    box(x, 0.67, z + 0.32, 2.4, 0.74, 0.23, 0x334963);
    for (const dir of [-1, 1]) {
      box(x + dir * 1.12, 0.52, z, 0.2, 0.39, 0.87, 0x334963);
      box(x + dir * 0.51, 0.42, z - 0.07, 0.995, 0.19, 0.68, 0x45607a);
      box(x + dir * 0.51, 0.76, z + 0.15, 0.995, 0.49, 0.15, 0x3a576e, false, 0.14);
    }
    box(x + 0.72, 0.73, z - 0.065, 0.38, 0.38, 0.15, 0xd18c58, false, 0.18, 0, -0.17);
  }
  function decorate() {
    board(-0.52, 1.94, -3.94, 0);
    couch(1.73, 3.43);
    plant(3.43, 3.35);
    plant(-3.29, 3.44);
    plant(3.46, -3.38);
    box(1.57, 0.006, 2.84, 3.04, 0.01, 1.97, 0x203042);
    solid(-1.78, 3.48, 1.47, 0.74, 0.63, wood);
    for (const s of [-1, 1]) {
      box(-1.78 + s * 0.36, 0.39, 3.15, 0.69, 0.66, 0.032, 0x604232);
      box(-1.78 + s * 0.25, 0.55, 3.12, 0.14, 0.026, 0.03, brass);
    }
    for (let i = 0; i < 4; i++)
      box(
        -1.49,
        0.77 + i * 0.06,
        3.44,
        0.38,
        0.06,
        0.29,
        [0x778679, 0xc3b89e, 0x803536, 0x3c596a][i],
        false,
        0,
        0.09 * i,
      );
    box(-2.2, 0.96, 3.52, 0.04, 0.44, 0.04, metal);
    box(-2.2, 1.23, 3.52, 0.39, 0.26, 0.33, 0xffd294, true);
    place(new THREE.PointLight(0xffbb78, 0.7, 3), -2.2, 1.16, 3.31);
    // Affiche au-dessus du canapé et patères fixées au mur
    label(1.73, 1.93, 3.947, 1.94, 0.97, Math.PI, (c, h) => {
      c.fillStyle = "#101b28";
      c.fillRect(0, 0, 1024, h);
      c.fillStyle = "#faab78";
      c.beginPath();
      c.arc(700, 231, 141, 0, Math.PI * 2);
      c.fill();
      for (let j = 0; j < 3; j++) {
        c.fillStyle = ["#804656", "#453450", "#202337"][j];
        c.beginPath();
        c.moveTo(0, h);
        for (let i = 0; i < 18; i++)
          c.lineTo(i * 63, 250 + j * 76 + Math.sin(i * 0.65 + j) * 57 + Math.cos(i * 1.35) * 21);
        c.lineTo(1024, h);
        c.fill();
      }
      letters(c, "NIGHT SHIFT", 47, 104, "bold 66px monospace", "#ffe9cd");
      letters(c, "S O C     /     0 3", 52, 158, "30px monospace", "#e5b3aa");
    });
    box(-3.92, 1.84, 1.88, 0.055, 0.16, 1.09, wood);
    for (const z of [1.5, 1.88, 2.26]) box(-3.84, 1.84, z, 0.134, 0.045, 0.045, brass);
    // Office, couloir et salle technique
    plant(4.72, 2.58);
    plant(13.23, 7.2);
    board(4.21, 1.69, 4.62, Math.PI / 2);
    const rack = CD.Models.createOfficeShelf();
    place(rack, 13.07, 0, -4.41, -Math.PI / 2);
    collide(12.81, 13.31, -5.15, -3.67);
    for (let i = 0; i < 3; i++) {
      const x = 6.9 + i * 2.03;
      box(x, 3.15, -4.55, 1.12, 0.065, 0.35, 0x94d9ff, true);
      box(x, 2.95, -5.47, 0.04, 0.09, 6.45, metal);
    }
    for (const x of [6.1, 11.8]) box(x, 2.77, -6.9, 0.05, 0.79, 0.05, metal);
    for (let i = 0; i < 4; i++) box(9, 0.009, -3.65 - i * 0.53, 0.13, 0.017, 0.26, 0xcc9b5b);
    place(CD.Models.createBench(), 6.14, 0, 1.39, Math.PI);
    collide(5.36, 6.91, 1.04, 1.77);
    plant(12.89, 1.38);
    for (const z of [-1.76, 1.76]) {
      for (const x of [6.15, 11.85]) box(x, 0.15, z, 3.63, 0.045, 0.02, 0x4994af, true);
    }
    // Comptoir SAV et rayons
    box(41.8, 1.06, 0, 1, 0.04, 3.62, 0x302728);
    for (let j = 0; j < 18; j++) box(41.304, 0.51, -1.69 + j * 0.198, 0.04, 1, 0.071, wood);
    for (const z of [-4.42, 4.42]) {
      for (let j = 0; j < 25; j++) box(35.9 + j * 0.18, 1.42, z, 0.086, 2.84, 0.045, 0x634537);
      box(38, 1.85, z * 0.96, 4.5, 0.04, 0.32, brass);
      box(38, 1.818, z * 0.929, 4.42, 0.022, 0.03, 0xffd190, true);
      for (let j = 0; j < 9; j++)
        box(36.2 + j * 0.45, 2.04, z * 0.96, 0.28, 0.34, 0.23, j % 3 === 0 ? 0xab653f : 0x283241);
    }
    for (const x of [36, 38, 40, 42]) box(x, 3.33, 0, 0.09, 0.04, 4.45, 0xffdea6, true);
    label(43.93, 2.17, 0, 3.5, 0.86, -Math.PI / 2, (c, h) => {
      c.fillStyle = "#23262d";
      c.fillRect(0, 0, 1024, h);
      letters(c, "SAV  /  24h", 42, 139, "bold 134px monospace", "#ffc68a");
      letters(c, "COMPOSANTS     •     DÉPANNAGE", 50, 215, "bold 42px sans-serif", "#fff6e3");
    });
    label(33.91, 2.95, 0, 4, 0.86, -Math.PI / 2, (c, h) => {
      c.fillStyle = "#ecad55";
      c.fillRect(0, 0, 1024, h);
      letters(c, "CYBER", 40, 154, "italic 900 142px sans-serif", "#18202c", 492);
      letters(c, "SHOP", 568, 154, "bold 139px monospace", "#341d10");
    });
    plant(42.97, -3.46);
    plant(35.04, 3.67);
    collide(42.57, 43.23, -0.33, 0.33);
    place(CD.Models.createOfficeShelf(), 43.5, 0, 2.91, -Math.PI / 2);
    collide(43.21, 43.78, 2.16, 3.64);
  }
  function glassDoor(door) {
    door.leaf.material = new THREE.MeshBasicMaterial({
      color: 0x8ddbef,
      opacity: 0.2,
      transparent: true,
      depthWrite: false,
    });
    door.leaf.castShadow = false;
    door.pivot.children[1].visible = false;
    for (const y of [0.07, 1.03, 2.27]) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(1.31, 0.1, 0.092),
        new THREE.MeshStandardMaterial({ color: metal }),
      );
      bar.position.set(0.66, y, 0);
      door.pivot.add(bar);
    }
  }
  function cafe(door) {
    solid(14.26, -8.7, 0.18, 3.3, 6.62, 0x342739);
    solid(20.74, -8.7, 0.18, 3.3, 6.62, 0x342739);
    solid(17.5, -11.97, 6.6, 3.3, 0.16, 0x241933);
    const deck = place(
      new THREE.Mesh(new THREE.BoxGeometry(6.48, 0.11, 6.55), CD.Floors.floor("cafe")),
      17.5,
      0.033,
      -8.74,
    );
    deck.receiveShadow = true;
    box(17.5, 3.21, -8.75, 6.63, 0.2, 6.54, 0x170e20);
    const upper = CD.Models.createNeighborBuilding(6.6, 6.7, 5.9, 0x222938, false, 3);
    place(upper, 17.5, 3.3, -8.45);
    for (const x of [15.52, 19.48]) {
      solid(x, -5.5, 2.54, 0.56, 0.14, 0x472f36);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(2.54, 1.89, 0.04),
        new THREE.MeshBasicMaterial({ color: 0xbc9fff, transparent: true, opacity: 0.14, depthWrite: false }),
      );
      place(glass, x, 1.5, -5.5);
      box(x, 1.51, -5.45, 0.06, 1.91, 0.08, metal);
    }
    box(17.5, 2.84, -5.5, 6.58, 0.85, 0.2, 0x201421);
    glassDoor(door(scene, "porte_cafe", "Data Cafe", 17.5, -5.5, 0, metal));
    label(17.5, 2.85, -5.39, 3.58, 0.75, 0, (c, h) => {
      c.fillStyle = "#241422";
      c.fillRect(0, 0, 1024, h);
      letters(c, "data café", 48, 152, "italic bold 171px Georgia, serif", "#ffb5a2", 706);
      letters(c, "ARCADE", 803, 92, "bold 40px monospace", "#ec95cf");
      letters(c, "24 / 7", 803, 145, "38px monospace", "#eeced3");
    });
    const map = new THREE.TextureLoader().load(CD.arcadeScreen);
    map.anisotropy = 4;
    const screenMat = new THREE.MeshBasicMaterial({ map });
    for (let i = 0; i < 3; i++) {
      const x = 15.84 + i * 1.66,
        color = [0xe577bb, 0xff9770, 0xa38cff][i];
      box(x, 1.16, -11.17, 1.49, 2.14, 0.91, 0x181322);
      for (const s of [-1, 1]) {
        box(x + s * 0.71, 1.18, -10.67, 0.059, 2.15, 0.09, color, true);
        box(x + s * 0.7, 0.6, -10.45, 0.1, 1.02, 0.42, 0x281e39);
      }
      const screen = place(
        new THREE.Mesh(new THREE.PlaneGeometry(1.3, (1.3 * 707) / 1046), screenMat),
        x,
        1.61,
        -10.696,
      );
      box(x, 1.08, -10.48, 1.48, 0.11, 0.52, 0x432d4b);
      box(x - 0.41, 1.211, -10.47, 0.035, 0.16, 0.035, metal);
      box(x - 0.41, 1.31, -10.47, 0.092, 0.092, 0.092, color, true);
      for (let j = 0; j < 3; j++) box(x + 0.18 + j * 0.12, 1.16, -10.42, 0.082, 0.05, 0.082, color, true);
      box(x, 0.74, -10.69, 0.2, 0.043, 0.088, color, true);
      targets.push({
        id: "arcade_" + i,
        nom: "Dopamine.gg · 0" + (i + 1),
        mesh: screen,
        distanceMax: 2.55,
        getInfo: () => ({ prompt: "[E] Voir l’écran", detail: "Expérience fictive · Aucun argent réel" }),
        onInteract: CD.Field.arcade,
      });
    }
    collide(15, 20, -11.65, -10.19);
    for (const x of [15, 20]) box(x, 3.06, -8.57, 0.065, 0.056, 4.55, 0xff98cb, true);
    box(17.5, 2.7, -11.868, 5.68, 0.026, 0.02, 0xb978ed, true);
    place(new THREE.PointLight(0xf993ce, 1.52, 7), 17.4, 2.85, -8.96);
    solid(14.91, -7.77, 0.87, 0.94, 2.55, wood);
    box(14.91, 0.96, -7.77, 0.95, 0.055, 2.6, 0xb68b68);
    box(14.91, 1.278, -8.44, 0.54, 0.58, 0.67, metal);
    for (let j = 0; j < 4; j++) box(15.07, 1.07, -7.84 + j * 0.19, 0.115, 0.17, 0.115, 0xf5c999);
    plant(20.14, -6.11);
    for (const z of [-7.3, -8.65]) {
      box(19.97, 0.124, z, 0.96, 0.07, 0.68, 0x584139);
      box(19.97, 0.46, z, 0.13, 0.61, 0.13, metal);
      box(19.97, 0.78, z, 0.95, 0.08, 0.82, wood);
      collide(19.47, 20.47, z - 0.41, z + 0.41);
      place(CD.Models.createChair(), 19.05, 0.09, z, -Math.PI / 2);
      collide(18.76, 19.34, z - 0.29, z + 0.29);
    }
  }
  function workshop(door) {
    const x = 24.6;
    solid(21.4, 8.9, 0.18, 3.38, 7, 0x363841);
    solid(27.8, 8.9, 0.18, 3.38, 7, 0x363841);
    solid(x, 12.32, 6.6, 3.38, 0.2, 0x353942);
    const deck = place(
      new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.11, 6.85), CD.Floors.floor("atelier")),
      x,
      0.033,
      8.9,
    );
    deck.receiveShadow = true;
    box(x, 3.31, 8.9, 6.5, 0.15, 6.84, 0x222636);
    box(x, 2.9, 5.5, 6.5, 0.94, 0.18, 0x242a34);
    for (const a of [22.65, 26.55]) {
      solid(a, 5.5, 2.5, 0.53, 0.17, 0x343542);
      place(
        new THREE.Mesh(
          new THREE.BoxGeometry(2.5, 1.93, 0.036),
          new THREE.MeshBasicMaterial({
            color: 0x93d8ff,
            opacity: 0.18,
            transparent: true,
            depthWrite: false,
          }),
        ),
        a,
        1.49,
        5.5,
      );
      box(a, 1.48, 5.52, 0.055, 1.92, 0.1, metal);
      box(a, 3.21, 8.76, 0.11, 0.056, 5.9, 0xffebb2, true);
    }
    place(CD.Models.createNeighborBuilding(6.6, 6, 6.8, 0x282938, false, 9), x, 3.38, 8.9, Math.PI);
    glassDoor(door(scene, "porte_atelier", "Atelier 24", x, 5.5, Math.PI, metal));
    label(x, 2.92, 5.398, 4.2, 0.77, Math.PI, (c, h) => {
      c.fillStyle = "#113d3d";
      c.fillRect(0, 0, 1024, h);
      letters(c, "ATELIER 24", 28, 134, "bold 132px monospace", "#afffde", 699);
      letters(c, "OUTILS", 774, 80, "bold 44px sans-serif", "#ffcc82");
      letters(c, "TENUES", 774, 135, "bold 44px sans-serif", "#ffcc82");
    });
    place(new THREE.PointLight(0xffe6bf, 1.9, 9, 1.5), x, 2.9, 8.8);
    for (const side of [-1, 1]) {
      const a = x + side * 1.6;
      solid(a, 10.36, 2.28, 0.88, 1.09, wood);
      box(a, 0.92, 10.36, 2.34, 0.08, 1.16, 0xb18466);
      const suit = side > 0;
      const sign = CD.Models.createSignboard(
        suit ? "VESTIAIRE" : "OUTILLAGE",
        suit ? "SÉRIE PULSAR" : "PIÈCES ET MODULES",
        "#103738",
        "#9af7df",
        "#eef2dc",
      );
      sign.scale.set(0.66, 0.65, 1);
      place(sign, a, 2.39, 12.19, Math.PI);
      const hit = place(
        new THREE.Mesh(
          new THREE.BoxGeometry(2.32, 1.84, 1.18),
          new THREE.MeshBasicMaterial({ visible: false }),
        ),
        a,
        1.14,
        10.36,
      );
      targets.push({
        id: suit ? "vestiaire" : "outillage",
        nom: suit ? "Vestiaire" : "Outillage",
        mesh: hit,
        distanceMax: 2.55,
        getInfo: () => ({ prompt: "[E] Consulter les articles" }),
        onInteract: () => CD.Shift.shop(false, suit ? "skins" : "tools"),
      });
      if (suit) {
        const mannequin = CD.Models.createTechnician();
        mannequin.scale.setScalar(0.87);
        CD.Wardrobe.paint(mannequin, 8);
        place(mannequin, a, 0.96, 10.36, Math.PI);
        for (const offset of [-0.69, 0.69])
          for (let i = 0; i < 3; i++)
            box(a + offset, 1.016 + i * 0.112, 10.28, 0.51, 0.112, 0.44, [0x914160, 0x313247, 0x49b9ae][i]);
      } else {
        for (let i = 0; i < 3; i++) {
          const b = a - 0.71 + i * 0.71;
          box(b, 1.12, 10.3, 0.51, 0.32, 0.49, [0x325861, 0x674832, 0x314669][i]);
          box(b, 1.3, 10.3, 0.33, 0.06, 0.076, brass);
          box(b, 1.14, 10.05, 0.26, 0.061, 0.02, 0x7ae1d0, true);
        }
      }
      for (const row of [1.22, 1.89]) {
        box(a, row, 11.98, 2.4, 0.06, 0.47, wood);
        for (let i = 0; i < 6; i++)
          box(a - 0.92 + i * 0.366, row + 0.221, 11.98, 0.31, 0.382, 0.34, i % 2 ? 0x395661 : 0xb17655);
      }
    }
    plant(21.96, 6.27);
    plant(27.22, 6.27);
  }
  function alley(door) {
    glassDoor(door(scene, "porte_ruelle", "Ruelle de service", -4.05, 0, Math.PI / 2, metal));
    solid(-4.05, -0.96, 0.14, 3.2, 0.53, 0x29354a);
    solid(-4.05, 0.96, 0.14, 3.2, 0.53, 0x29354a);
    box(-4.05, 2.81, 0, 0.14, 0.8, 1.4, 0x29354a);
    solid(-9.73, -5.91, 1.58, 3.3, 0.16, 0x322d33);
    solid(-4.89, -5.91, 1.7, 3.3, 0.16, 0x322d33);
    box(-7.3, 3.06, -5.91, 3.32, 1.02, 0.16, 0x322d33);
    for (const z of [5.91]) {
      solid(-7.23, z, 6.53, 3.3, 0.16, 0x322d33);
      for (let j = 0; j < 10; j++) box(-10.2 + j * 0.64, 1.65, z * 0.981, 0.04, 3.3, 0.05, metal);
    }
    for (const z of [-4.95, 4.95]) solid(-4.09, z, 0.2, 3.42, 2, 0x282e38);
    collide(-11, -10.51, -6, 6);
    collide(-10.04, -9.78, 0.74, 1.0);
    for (const y of [0.5, 0.8, 2.94]) box(-10.43, y, 0, 0.13, 0.12, 11.8, 0x694736);
    // Abri orienté vers la porte. Les pans se rejoignent sur la faîtière.
    const x = -8.23,
      z = 4.37;
    box(x, 0.04, z, 3.24, 0.08, 2.46, 0x4d402b);
    for (const side of [-1, 1]) {
      box(
        x + side * 0.84,
        1.2,
        z,
        2.88,
        0.056,
        2.67,
        side === 1 ? 0x806440 : 0x524c38,
        false,
        0,
        0,
        -side * 0.955,
      );
      box(x + side * 0.84, 1.2, z - 1.34, 2.9, 0.05, 0.05, brass, false, 0, 0, -side * 0.955);
    }
    box(x, 2.37, z, 0.075, 0.075, 2.79, metal);
    box(x, 0.17, z + 0.52, 1.52, 0.19, 0.63, 0x403839);
    collide(x - 1.68, x + 1.68, 3.06, 5.77);
    visitor = place(CD.Models.createTechnician(), x, 0.08, 3.72, Math.PI - 0.3);
    CD.Wardrobe.paint(visitor, 5);
    const head = visitor.userData.parts.headGroup;
    const add = (y, d, w, h, l, c) => {
      const part = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, l),
        new THREE.MeshStandardMaterial({ color: c }),
      );
      part.position.set(0, y, d);
      head.add(part);
    };
    add(0.064, 0.112, 0.206, 0.155, 0.091, 0xb5aa94);
    add(0.317, 0, 0.284, 0.123, 0.27, 0x49382f);
    add(0.243, 0, 0.293, 0.059, 0.275, 0x735744);
    add(0.178, 0.117, 0.235, 0.05, 0.023, 0x231e21);
    add(0.008, 0, 0.31, 0.095, 0.284, 0x942e1d);
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 1.94, 0.72),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    place(hit, x, 1, 3.72);
    visitorHit = hit;
    box(-6.3, 1.05, 3.34, 0.075, 2.1, 0.075, metal);
    box(-6.14, 2.09, 3.34, 0.39, 0.05, 0.05, metal);
    lantern = place(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.087, 0.087, 0.25, 8),
        new THREE.MeshBasicMaterial({ color: 0x7affa6 }),
      ),
      -6,
      1.94,
      3.34,
    );
    collide(-6.38, -6.22, 3.25, 3.42);
    targets.push({
      id: "veilleur",
      nom: "Marcel",
      mesh: hit,
      distanceMax: 2.86,
      getInfo: () => ({
        prompt: "[E] Voir l’offre de Marcel",
        detail: "Départ dans " + Math.ceil(CD.Shift.marketTime) + " s",
      }),
      onInteract: CD.Shift.talk,
    });
    const bx = -6.38,
      bz = 2.41;
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.325, 0.31, 0.87, 14),
      new THREE.MeshStandardMaterial({ color: 0x844428, metalness: 0.43 }),
    );
    place(drum, bx, 0.42, bz);
    for (const y of [0.07, 0.59, 0.84]) {
      place(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.335, 0.335, 0.04, 14),
          new THREE.MeshStandardMaterial({ color: metal }),
        ),
        bx,
        y,
        bz,
      );
    }
    for (let i = 0; i < 8; i++) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.117, 0.53, 5),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffab2a : 0xff511b }),
      );
      flames.push(place(flame, bx + Math.sin(i * 2.4) * 0.154, 1.02, bz + Math.cos(i * 2.4) * 0.154));
    }
    fire = place(new THREE.PointLight(0xff7925, 2.4, 6, 1.4), bx, 1.28, bz);
    collide(bx - 0.34, bx + 0.34, bz - 0.34, bz + 0.34);
    place(new THREE.PointLight(0xa6c8ed, 1.7, 7), -7, 3.4, -2.16);
    solid(-5.46, -4.95, 1.66, 1.06, 1.08, 0x244439);
    box(-5.46, 1.1, -4.95, 1.72, 0.09, 1.16, metal);
    for (let j = 0; j < 3; j++) solid(-9.85, -3.93 + j * 0.84, 0.78, 0.62 + j * 0.17, 0.74, wood);
  }
  function update(t) {
    if (!fire) return;
    flames.forEach((f, i) => {
      f.scale.y = 0.86 + 0.28 * Math.sin(t * 9 + i) + 0.22 * Math.cos(t * 14 - i);
      f.position.y = 0.84 + 0.26 * f.scale.y;
      f.rotation.z = 0.16 * Math.sin(t * 4 + i);
    });
    fire.intensity = 2.65 + 0.28 * Math.sin(t * 14) + 0.19 * Math.sin(t * 21);
    visitor.userData.parts.headGroup.rotation.y = 0.27 * Math.sin(t * 1.3);
    visitor.userData.parts.torsoGroup.rotation.x = 0.14 + 0.025 * Math.cos(t * 2);
  }
  CD.District = {
    build(s, collider, door) {
      scene = s;
      collide = collider;
      decorate();
      cafe(door);
      workshop(door);
      alley(door);
      batch(props, new THREE.MeshStandardMaterial({ roughness: 0.79 }));
      batch(lights, new THREE.MeshBasicMaterial());
    },
    bind() {
      targets.forEach((item) => CD.Interactions.register(item));
    },
    market(present) {
      visitor.visible = present;
      lantern.visible = present;
      visitorHit.userData.inactive = !present;
    },
    update,
  };
})(window.CD);
