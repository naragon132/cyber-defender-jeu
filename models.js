/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * models.js — Constructeurs de modèles 3D procéduraux (esthétique PS1/PS2 low poly)
 * et support optionnel de modèles GLB externes via THREE.GLTFLoader.
 *
 * Tous les matériaux de base et textures légères sont partagés pour limiter
 * les draw calls et la consommation mémoire.
 */
(function (window) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  const Models = {};

  // Cache de textures et matériaux partagés
  const cache = {
    textures: {},
    materials: {},
    geometries: {},
  };

  function makeCanvasTex(key, size, drawFn, repeatX, repeatY) {
    if (cache.textures[key]) return cache.textures[key];
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    cache.textures[key] = tex;
    return tex;
  }

  Models.getTexture = function (kind, repeatX, repeatY) {
    const key = kind + "_" + (repeatX || 1) + "x" + (repeatY || 1);
    if (kind === "tile_office") {
      return makeCanvasTex(
        key,
        64,
        function (ctx, s) {
          ctx.fillStyle = "#222936";
          ctx.fillRect(0, 0, s, s);
          ctx.fillStyle = "#293242";
          ctx.fillRect(1, 1, s / 2 - 2, s / 2 - 2);
          ctx.fillRect(s / 2 + 1, s / 2 + 1, s / 2 - 2, s / 2 - 2);
          ctx.fillStyle = "#1c222d";
          ctx.fillRect(s / 2 + 1, 1, s / 2 - 2, s / 2 - 2);
          ctx.fillRect(1, s / 2 + 1, s / 2 - 2, s / 2 - 2);
        },
        repeatX,
        repeatY,
      );
    }
    if (kind === "tile_server") {
      return makeCanvasTex(
        key,
        64,
        function (ctx, s) {
          ctx.fillStyle = "#161d26";
          ctx.fillRect(0, 0, s, s);
          ctx.strokeStyle = "#202b38";
          ctx.lineWidth = 2;
          ctx.strokeRect(2, 2, s - 4, s - 4);
          ctx.fillStyle = "#1d2733";
          for (let y = 8; y < s - 8; y += 10) {
            for (let x = 8; x < s - 8; x += 10) {
              ctx.fillRect(x, y, 4, 4);
            }
          }
        },
        repeatX,
        repeatY,
      );
    }
    if (kind === "asphalt") {
      return makeCanvasTex(
        key,
        64,
        function (ctx, s) {
          ctx.fillStyle = "#171a20";
          ctx.fillRect(0, 0, s, s);
          for (let i = 0; i < 180; i++) {
            ctx.fillStyle = i % 2 === 0 ? "#1f242c" : "#101318";
            ctx.fillRect((i * 19) % s, (i * 37) % s, 2, 2);
          }
        },
        repeatX,
        repeatY,
      );
    }
    if (kind === "tile_shop") {
      return makeCanvasTex(
        key,
        64,
        function (ctx, s) {
          ctx.fillStyle = "#3a3630";
          ctx.fillRect(0, 0, s, s);
          ctx.fillStyle = "#47423a";
          ctx.fillRect(2, 2, s - 4, s - 4);
        },
        repeatX,
        repeatY,
      );
    }
    if (kind === "wall_office") {
      return makeCanvasTex(
        key,
        64,
        function (ctx, s) {
          ctx.fillStyle = "#374151";
          ctx.fillRect(0, 0, s, s);
          ctx.fillStyle = "#2f3847";
          ctx.fillRect(0, s - 12, s, 12);
          ctx.fillStyle = "#445063";
          ctx.fillRect(0, s - 14, s, 2);
        },
        repeatX,
        repeatY,
      );
    }
    if (kind === "wall_brick") {
      return makeCanvasTex(
        key,
        64,
        function (ctx, s) {
          ctx.fillStyle = "#2a2f3a";
          ctx.fillRect(0, 0, s, s);
          ctx.fillStyle = "#20242d";
          for (let y = 0; y < s; y += 16) {
            ctx.fillRect(0, y, s, 2);
            const off = y % 32 === 0 ? 0 : 16;
            for (let x = off; x < s; x += 32) {
              ctx.fillRect(x, y, 2, 16);
            }
          }
        },
        repeatX,
        repeatY,
      );
    }
    return null;
  };

  function getMat(key, factory) {
    if (!cache.materials[key]) cache.materials[key] = factory();
    return cache.materials[key];
  }

  function sharedMat(hex, opts) {
    const o = opts || {};
    const key = hex + "_" + (o.roughness || 0.85) + "_" + (o.metalness || 0.1) + "_" + (o.emissive || 0);
    return getMat(key, function () {
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: o.roughness !== undefined ? o.roughness : 0.85,
        metalness: o.metalness !== undefined ? o.metalness : 0.1,
        emissive: o.emissive || 0x000000,
        emissiveIntensity: o.emissiveIntensity || 0,
      });
    });
  }

  function addShadow(mesh, cast, receive) {
    mesh.castShadow = Boolean(cast);
    mesh.receiveShadow = receive !== false;
    return mesh;
  }

  // Charge un GLB si disponible et retourne fallback sinon (architecture extensible)
  Models.loadExternalOrFallback = function (glbUrl, fallbackFactory, onLoaded) {
    const container = new THREE.Group();
    const fallback = fallbackFactory();
    container.add(fallback);

    if (glbUrl && THREE.GLTFLoader && window.location.protocol !== "file:") {
      const loader = new THREE.GLTFLoader();
      loader.load(
        glbUrl,
        function (gltf) {
          container.remove(fallback);
          container.add(gltf.scene);
          if (onLoaded) onLoaded(container, true);
        },
        undefined,
        function () {
          if (onLoaded) onLoaded(container, false);
        },
      );
    } else if (onLoaded) {
      onLoaded(container, false);
    }
    return container;
  };

  // --------------------------- 1. ORDINATEUR INTERACTIF ------------------
  Models.createComputer = function () {
    const group = new THREE.Group();

    const matBeige = sharedMat(0xb8b2a2, { roughness: 0.78 });
    const matDark = sharedMat(0x1f2630, { roughness: 0.7 });
    const matSilver = sharedMat(0x7c8694, { roughness: 0.5, metalness: 0.4 });

    // Écran rétro (boîtier + socle + dalle lumineuse CanvasTexture)
    const standBase = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.22), matBeige), true);
    standBase.position.set(0, 0.015, 0);
    group.add(standBase);

    const standNeck = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), matBeige), true);
    standNeck.position.set(0, 0.075, -0.02);
    group.add(standNeck);

    const monitorBody = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.24), matBeige), true);
    monitorBody.position.set(0, 0.34, -0.04);
    group.add(monitorBody);

    // Arrière type CRT compact
    const crtBack = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.16), matBeige), true);
    crtBack.position.set(0, 0.33, -0.2);
    group.add(crtBack);

    // Cadre écran noir
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.02), matDark);
    bezel.position.set(0, 0.34, 0.08);
    group.add(bezel);

    // Texture dynamique de l'écran (mise à jour selon l'état du jeu)
    const screenCanvas = document.createElement("canvas");
    screenCanvas.width = 256;
    screenCanvas.height = 192;
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    screenTex.magFilter = THREE.NearestFilter;
    const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
    const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.51, 0.35), screenMat);
    screenMesh.position.set(0, 0.34, 0.092);
    group.add(screenMesh);

    // LED d'alimentation écran
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.01), ledMat);
    led.position.set(0.24, 0.13, 0.085);
    group.add(led);

    // Tour PC posée à droite sur le bureau
    const tower = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.46, 0.44), matBeige), true);
    tower.position.set(0.52, 0.23, -0.05);
    group.add(tower);

    const towerFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.02), matDark);
    towerFront.position.set(0.52, 0.23, 0.17);
    group.add(towerFront);

    const driveSlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.025), matSilver);
    driveSlot.position.set(0.52, 0.36, 0.172);
    group.add(driveSlot);

    const towerLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.014, 0.01),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    towerLed.position.set(0.46, 0.14, 0.182);
    group.add(towerLed);

    // Clavier + Souris + Tapis
    const kb = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.025, 0.16), matBeige), true);
    kb.position.set(-0.02, 0.013, 0.24);
    group.add(kb);

    const keys = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.01, 0.12), matDark);
    keys.position.set(-0.02, 0.028, 0.24);
    group.add(keys);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.005, 0.2), sharedMat(0x162132));
    pad.position.set(0.32, 0.003, 0.24);
    group.add(pad);

    const mouse = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.1), matBeige), true);
    mouse.position.set(0.32, 0.018, 0.24);
    group.add(mouse);

    function drawScreen(tour, statut, dispo, integ, conf) {
      const ctx = screenCanvas.getContext("2d");
      ctx.fillStyle = "#080d16";
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, 248, 184);

      ctx.fillStyle = "#101827";
      ctx.fillRect(8, 8, 240, 26);
      ctx.fillStyle = "#22d3ee";
      ctx.font = "bold 13px monospace";
      ctx.fillText("CYBER DEFENDER SOC", 14, 25);

      ctx.fillStyle = "#f1f5f9";
      ctx.font = "12px monospace";
      ctx.fillText("MISSIONS " + (tour || "0"), 13, 54, 99);
      ctx.fillText(
        "STATUT : " + (statut === "en_cours" ? "ACTIF" : (statut || "PRÊT").toUpperCase()),
        122,
        54,
        123,
      );

      const bars = [
        { label: "DISP", val: dispo !== undefined ? dispo : 100, y: 78 },
        { label: "INTG", val: integ !== undefined ? integ : 100, y: 108 },
        { label: "CONF", val: conf !== undefined ? conf : 100, y: 138 },
      ];
      bars.forEach(function (b) {
        ctx.fillStyle = "#94a3b8";
        ctx.fillText(b.label, 16, b.y + 11);
        ctx.fillStyle = "#162132";
        ctx.fillRect(62, b.y, 140, 14);
        ctx.fillStyle = b.val > 60 ? "#22c55e" : b.val > 30 ? "#f59e0b" : "#ef4444";
        ctx.fillRect(62, b.y, Math.round(1.4 * Math.max(0, Math.min(100, b.val))), 14);
        ctx.fillStyle = "#f1f5f9";
        ctx.fillText(String(b.val), 210, b.y + 11);
      });

      ctx.fillStyle = "#22d3ee";
      ctx.font = "11px monospace";
      ctx.fillText("[E] ACCÉDER AU TERMINAL", 42, 174);
      screenTex.needsUpdate = true;
    }

    drawScreen(1, "en_cours", 100, 100, 100);

    group.userData.updateScreen = drawScreen;
    group.userData.screenMesh = screenMesh;
    return group;
  };

  // --------------------------- 2. BUREAU + ACCESSOIRES -------------------
  Models.createDesk = function () {
    const group = new THREE.Group();
    const matWood = sharedMat(0x52463a, { roughness: 0.85 });
    const matMetal = sharedMat(0x28313e, { roughness: 0.65, metalness: 0.3 });
    const matPaper = sharedMat(0xd9dde3, { roughness: 0.9 });
    const matRed = sharedMat(0x8c2d2d, { roughness: 0.8 });
    const matPhone = sharedMat(0x1b2129, { roughness: 0.7 });

    // Plateau
    const top = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.95), matWood), true);
    top.position.set(0, 0.75, 0);
    group.add(top);

    // Caisson tiroirs gauche
    const drawers = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.72, 0.82), matMetal), true);
    drawers.position.set(-0.74, 0.36, 0);
    group.add(drawers);

    // Poignées tiroirs
    for (let i = 0; i < 3; i++) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.03), sharedMat(0x94a3b8));
      h.position.set(-0.74, 0.2 + i * 0.2, 0.42);
      group.add(h);
    }

    // Pieds droits
    const leg1 = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), matMetal), true);
    leg1.position.set(0.95, 0.36, 0.38);
    group.add(leg1);
    const leg2 = leg1.clone();
    leg2.position.set(0.95, 0.36, -0.38);
    group.add(leg2);

    // Téléphone de bureau (gauche)
    const phoneBase = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.24), matPhone), true);
    phoneBase.position.set(-0.72, 0.815, 0.08);
    group.add(phoneBase);
    const handset = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.22), matPhone), true);
    handset.position.set(-0.79, 0.86, 0.08);
    group.add(handset);

    // Documents & classeur
    const doc1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.32), matPaper);
    doc1.position.set(-0.44, 0.79, 0.16);
    doc1.rotation.y = 0.14;
    group.add(doc1);

    const folder = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.33), matRed);
    folder.position.set(-0.46, 0.795, -0.18);
    folder.rotation.y = -0.12;
    group.add(folder);

    // Lampe de bureau
    const lampBase = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 8), matMetal),
      true,
    );
    lampBase.position.set(-0.82, 0.795, -0.28);
    group.add(lampBase);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), matMetal);
    lampArm.position.set(-0.82, 0.96, -0.28);
    lampArm.rotation.z = -0.2;
    group.add(lampArm);
    const lampHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 8), sharedMat(0x2a4f4b));
    lampHead.position.set(-0.74, 1.12, -0.25);
    lampHead.rotation.z = 0.7;
    group.add(lampHead);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xffdf9e }),
    );
    bulb.position.set(-0.72, 1.08, -0.24);
    group.add(bulb);

    return group;
  };

  // --------------------------- 3. CHAISE DE BUREAU -----------------------
  Models.createChair = function () {
    const group = new THREE.Group();
    const matFabric = sharedMat(0x1f2d3d, { roughness: 0.9 });
    const matMetal = sharedMat(0x1b2028, { roughness: 0.5, metalness: 0.4 });

    // Pied en croix
    for (let i = 0; i < 5; i++) {
      const ang = (i * Math.PI * 2) / 5;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.3), matMetal);
      leg.position.set(Math.sin(ang) * 0.15, 0.04, Math.cos(ang) * 0.15);
      leg.rotation.y = ang;
      group.add(leg);
    }

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8), matMetal);
    stem.position.y = 0.24;
    group.add(stem);

    const seat = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.46), matFabric), true);
    seat.position.y = 0.45;
    group.add(seat);

    const backPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.04), matMetal);
    backPost.position.set(0, 0.65, -0.22);
    group.add(backPost);

    const back = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.07), matFabric), true);
    back.position.set(0, 0.78, -0.21);
    group.add(back);

    [-0.25, 0.25].forEach(function (x) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.28), matMetal);
      arm.position.set(x, 0.55, -0.02);
      group.add(arm);
    });

    return group;
  };

  // --------------------------- 4. POUBELLE / HORLOGE / ÉTAGÈRE -----------
  Models.createTrashBin = function () {
    const g = new THREE.Group();
    const bin = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.38, 8), sharedMat(0x2d3748)),
      true,
    );
    bin.position.y = 0.19;
    g.add(bin);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 8), sharedMat(0x1a202c));
    rim.position.y = 0.38;
    g.add(rim);
    return g;
  };

  Models.createWallClock = function () {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), sharedMat(0x1e293b));
    frame.rotation.x = Math.PI / 2;
    g.add(frame);

    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.055, 12), sharedMat(0xdbe4ee));
    face.rotation.x = Math.PI / 2;
    g.add(face);

    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.1, 0.01), sharedMat(0x0f172a));
    hourHand.position.set(0, 0.04, 0.032);
    const hourPivot = new THREE.Group();
    hourPivot.add(hourHand);
    g.add(hourPivot);
    g.userData.hourPivot = hourPivot;

    const minutePivot = new THREE.Group();
    minutePivot.position.set(0, 0, 0.036);
    const minuteHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.01, 0.14, 0.008),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
    );
    minuteHand.position.y = 0.05;
    minutePivot.add(minuteHand);
    g.add(minutePivot);

    g.userData.minutePivot = minutePivot;
    return g;
  };

  Models.createOfficeShelf = function () {
    const g = new THREE.Group();
    const matMetal = sharedMat(0x364152);
    const matBinder1 = sharedMat(0x2563eb);
    const matBinder2 = sharedMat(0x16a34a);
    const matBinder3 = sharedMat(0xb45309);

    [0.05, 0.7, 1.35, 2.0].forEach(function (y) {
      const plank = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.42), matMetal), true);
      plank.position.y = y;
      g.add(plank);
    });
    [-0.66, 0.66].forEach(function (x) {
      [-0.18, 0.18].forEach(function (z) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.05, 0.05), matMetal);
        post.position.set(x, 1.02, z);
        g.add(post);
      });
    });

    // Classeurs & boîtes techniques
    for (let i = 0; i < 6; i++) {
      const m = i % 3 === 0 ? matBinder1 : i % 3 === 1 ? matBinder2 : matBinder3;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.24), m);
      b.position.set(-0.48 + i * 0.1, 0.87, 0);
      g.add(b);
    }
    const spareBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.3), sharedMat(0x8a7962));
    spareBox.position.set(0.25, 1.49, 0);
    g.add(spareBox);

    return g;
  };

  // --------------------------- 5. BAIE DE SERVEURS -----------------------
  Models.createServerRack = function (index) {
    const group = new THREE.Group();
    const matCabinet = sharedMat(0x171d26, { roughness: 0.65, metalness: 0.35 });
    const matBlade = sharedMat(0x242e3b, { roughness: 0.55, metalness: 0.4 });
    const matVent = sharedMat(0x0d1218, { roughness: 0.9 });

    // Châssis principal (2.1m de haut)
    const body = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.95), matCabinet), true);
    body.position.y = 1.05;
    group.add(body);

    const blades = [];
    const leds = [];

    // 6 unités serveur empilées
    for (let i = 0; i < 6; i++) {
      const y = 0.35 + i * 0.28;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.04), matBlade);
      blade.position.set(0, y, 0.47);
      group.add(blade);
      blades.push(blade);

      // Grille d'aération sur la lame
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.01), matVent);
      grille.position.set(-0.14, y, 0.495);
      group.add(grille);

      // 2 voyants LED par lame (matériau individuel pour changer d'état selon les indicateurs)
      for (let j = 0; j < 2; j++) {
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.015), ledMat);
        led.position.set(0.22 + j * 0.08, y + 0.03, 0.496);
        group.add(led);
        leds.push({ mesh: led, mat: ledMat, bladeIndex: i, ledIndex: j });
      }
    }

    // Bandeau supérieur d'alerte sécurité
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.06), beaconMat);
    beacon.position.set(0, 2.02, 0.47);
    group.add(beacon);

    group.userData.rackIndex = index || 0;
    group.userData.leds = leds;
    group.userData.beaconMat = beaconMat;
    return group;
  };

  // --------------------------- 6. PORTE INTERACTIVE ----------------------
  Models.createDoor = function (options) {
    const opts = options || {};
    const width = opts.width || 1.25;
    const height = opts.height || 2.35;
    const color = opts.color || 0x3b4859;

    const container = new THREE.Group();
    const matFrame = sharedMat(0x1c232e, { roughness: 0.7 });
    const matLeaf = sharedMat(color, { roughness: 0.75 });
    const matHandle = sharedMat(0xcbd5e1, { roughness: 0.3, metalness: 0.7 });
    const matGlass = new THREE.MeshBasicMaterial({ color: 0x1e3a4c, transparent: true, opacity: 0.6 });

    // Cadre fixe
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.08, height, 0.16), matFrame);
    jambL.position.set(-width / 2 - 0.04, height / 2, 0);
    container.add(jambL);

    const jambR = jambL.clone();
    jambR.position.x = width / 2 + 0.04;
    container.add(jambR);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.1, 0.16), matFrame);
    lintel.position.set(0, height + 0.05, 0);
    container.add(lintel);

    // Pivot sur la charnière gauche
    const pivot = new THREE.Group();
    pivot.position.set(-width / 2, 0, 0);
    container.add(pivot);

    const leaf = addShadow(new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.04, 0.08), matLeaf), true);
    leaf.position.set(width / 2, (height - 0.04) / 2, 0);
    pivot.add(leaf);

    // Hublot rectangulaire
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.09), matGlass);
    glass.position.set(width * 0.5, height * 0.68, 0);
    pivot.add(glass);

    // Poignée recto/verso
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.15), matHandle);
    handle.position.set(width - 0.14, 1.05, 0);
    pivot.add(handle);

    container.userData.pivot = pivot;
    container.userData.leaf = leaf;
    return container;
  };

  // --------------------------- 7. PERSONNAGE JOUABLE (TECHNICIEN) --------
  Models.createTechnician = function () {
    const root = new THREE.Group();

    const matPolo = new THREE.MeshStandardMaterial({ color: 0x1b365d, roughness: 0.85 }); // Polo bleu marine
    const matCargo = new THREE.MeshStandardMaterial({ color: 0x202630, roughness: 0.9 }); // Pantalon cargo sombre
    const matShoes = sharedMat(0x111419, { roughness: 0.8 }); // Chaussures de travail
    const matSkin = sharedMat(0xd4a382, { roughness: 0.85 }); // Peau stylisée
    const matHair = sharedMat(0x231d19, { roughness: 0.9 }); // Cheveux
    const matBadge = sharedMat(0xe2e8f0, { roughness: 0.5 }); // Badge pro
    const matStripe = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

    // Torse & hanches
    const hips = new THREE.Group();
    hips.position.y = 0.88;
    root.add(hips);

    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.22), matCargo);
    hips.add(pelvis);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 0.08;
    hips.add(torsoGroup);

    const torso = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.48, 0.24), matPolo), true);
    torso.position.y = 0.24;
    torsoGroup.add(torso);

    // Col du polo + badge professionnel
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.18), matPolo);
    collar.position.set(0, 0.49, 0);
    torsoGroup.add(collar);

    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.015), matBadge);
    badge.position.set(-0.1, 0.34, 0.128);
    torsoGroup.add(badge);
    const badgeStripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.017), matStripe);
    badgeStripe.position.set(-0.1, 0.37, 0.13);
    torsoGroup.add(badgeStripe);

    // Tête (masquée en vue FPS pour ne jamais bloquer la caméra)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.52, 0);
    torsoGroup.add(headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 6), matSkin);
    neck.position.y = 0.03;
    headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.22), matSkin);
    head.position.y = 0.18;
    headGroup.add(head);

    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.24), matHair);
    hair.position.y = 0.29;
    headGroup.add(hair);

    // Bras avec pivots épaule + coude
    function buildArm(side) {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 0.25, 0.43, 0);
      torsoGroup.add(shoulder);

      const upper = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.11), matPolo), true);
      upper.position.y = -0.12;
      shoulder.add(upper);

      const elbow = new THREE.Group();
      elbow.position.y = -0.25;
      shoulder.add(elbow);

      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.09), matSkin);
      forearm.position.y = -0.11;
      elbow.add(forearm);

      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.08), matSkin);
      hand.position.y = -0.25;
      elbow.add(hand);

      return { shoulder: shoulder, elbow: elbow };
    }

    const leftArm = buildArm(-1);
    const rightArm = buildArm(1);

    // Jambes + poches cargo + chaussures
    function buildLeg(side) {
      const hip = new THREE.Group();
      hip.position.set(side * 0.11, 0, 0);
      hips.add(hip);

      const thigh = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, 0.16), matCargo), true);
      thigh.position.y = -0.21;
      hip.add(thigh);

      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.11), matCargo);
      pocket.position.set(side * 0.085, -0.24, 0);
      hip.add(pocket);

      const shin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.38, 0.14), matCargo), true);
      shin.position.y = -0.59;
      hip.add(shin);

      const shoe = addShadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), matShoes), true);
      shoe.position.set(0, -0.82, 0.04);
      hip.add(shoe);

      return hip;
    }

    const leftLeg = buildLeg(-1);
    const rightLeg = buildLeg(1);

    root.userData.uniform = [matPolo, matCargo, matStripe];
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.024, 0.012), matHair);
      eye.position.set(side * 0.053, 0.18, 0.112);
      headGroup.add(eye);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.032, 0.114), matStripe);
      band.position.y = -0.2;
      (side < 0 ? leftArm : rightArm).shoulder.add(band);
    }
    root.userData.parts = {
      hips: hips,
      torsoGroup: torsoGroup,
      headGroup: headGroup,
      leftArm: leftArm,
      rightArm: rightArm,
      leftLeg: leftLeg,
      rightLeg: rightLeg,
    };
    CD.Locker.outfit(root);
    return root;
  };

  // --------------------------- 8. VENDEUR STATIQUE -----------------------
  Models.createVendor = function () {
    const tech = Models.createTechnician();
    // Remplace la couleur du torse par une veste de boutique chaleureuse
    const matVest = sharedMat(0x6d3b2e, { roughness: 0.85 });
    const matGlasses = sharedMat(0x0f172a);
    tech.userData.parts.torsoGroup.children[0].material = matVest;

    const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.03), matGlasses);
    glasses.position.set(0, 0.2, 0.115);
    tech.userData.parts.headGroup.add(glasses);
    return tech;
  };

  // --------------------------- 9. BOUTIQUE & PRODUITS --------------------
  Models.createShopShelf = function () {
    const g = new THREE.Group();
    const matWood = sharedMat(0x4a3b2c, { roughness: 0.85 });
    const matTrim = sharedMat(0xd97706, { roughness: 0.6 });

    const base = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.65), matWood), true);
    base.position.y = 0.425;
    g.add(base);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, 0.67), matTrim);
    trim.position.y = 0.86;
    g.add(trim);

    return g;
  };

  Models.createAntivirusBox = function () {
    const g = new THREE.Group();
    const box = addShadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.08), sharedMat(0x1d4ed8, { roughness: 0.5 })),
      true,
    );
    box.position.y = 0.16;
    g.add(box);
    const shield = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      sharedMat(0x22d3ee, { emissive: 0x0e7490, emissiveIntensity: 0.4 }),
    );
    shield.position.set(0, 0.2, 0.05);
    g.add(shield);
    return g;
  };

  Models.createFirewall = function () {
    const g = new THREE.Group();
    const chassis = addShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.14, 0.26),
        sharedMat(0x991b1b, { roughness: 0.55, metalness: 0.3 }),
      ),
      true,
    );
    chassis.position.y = 0.07;
    g.add(chassis);
    for (let i = 0; i < 4; i++) {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.02), sharedMat(0x0f172a));
      port.position.set(-0.12 + i * 0.08, 0.06, 0.132);
      g.add(port);
    }
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.02, 0.02),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
    );
    led.position.set(0.16, 0.1, 0.132);
    g.add(led);
    return g;
  };

  Models.createHardDrive = function () {
    const g = new THREE.Group();
    const nas = addShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.26, 0.28),
        sharedMat(0x334155, { roughness: 0.5, metalness: 0.4 }),
      ),
      true,
    );
    nas.position.y = 0.13;
    g.add(nas);
    [-0.045, 0.045].forEach(function (x) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.02), sharedMat(0x1e293b));
      bay.position.set(x, 0.12, 0.142);
      g.add(bay);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.015, 0.01),
        new THREE.MeshBasicMaterial({ color: 0x22c55e }),
      );
      led.position.set(x, 0.21, 0.15);
      g.add(led);
    });
    return g;
  };

  Models.createAntiDDoSRouter = function () {
    const g = new THREE.Group();
    const body = addShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.1, 0.24),
        sharedMat(0x1e293b, { roughness: 0.5, metalness: 0.3 }),
      ),
      true,
    );
    body.position.y = 0.05;
    g.add(body);
    [-0.14, 0, 0.14].forEach(function (x) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.24, 6), sharedMat(0x475569));
      ant.position.set(x, 0.2, -0.08);
      g.add(ant);
    });
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.02, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    bar.position.set(0, 0.06, 0.122);
    g.add(bar);
    return g;
  };

  Models.createTrainingKit = function () {
    const g = new THREE.Group();
    const book1 = addShadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.22), sharedMat(0x047857)),
      true,
    );
    book1.position.y = 0.025;
    g.add(book1);
    const book2 = addShadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.2), sharedMat(0x0d9488)),
      true,
    );
    book2.position.set(0.01, 0.075, 0);
    book2.rotation.y = 0.15;
    g.add(book2);
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.02), sharedMat(0xe2e8f0));
    tablet.position.set(0, 0.18, -0.05);
    tablet.rotation.x = -0.25;
    g.add(tablet);
    return g;
  };

  Models.createIDSAppliance = function () {
    const g = new THREE.Group();
    const unit = addShadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.16, 0.26),
        sharedMat(0x0f172a, { roughness: 0.5, metalness: 0.4 }),
      ),
      true,
    );
    unit.position.y = 0.08;
    g.add(unit);
    const eye = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    eye.rotation.x = Math.PI / 2;
    eye.position.set(0, 0.09, 0.13);
    g.add(eye);
    return g;
  };

  Models.createProductModel = function (protectionId) {
    switch (protectionId) {
      case "antivirus":
        return Models.createAntivirusBox();
      case "parefeu":
        return Models.createFirewall();
      case "sauvegardes":
        return Models.createHardDrive();
      case "antiddos":
        return Models.createAntiDDoSRouter();
      case "sensibilisation":
        return Models.createTrainingKit();
      case "ids":
        return Models.createIDSAppliance();
      default:
        return Models.createFirewall();
    }
  };

  Models.createPriceTag = function (nom, prix) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    function drawTag(bought) {
      ctx.fillStyle = bought ? "#064e3b" : "#0f172a";
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = bought ? "#22c55e" : "#f59e0b";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, 248, 120);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 20px sans-serif";
      const shortName = nom.length > 20 ? nom.slice(0, 19) + "…" : nom;
      ctx.fillText(shortName, 16, 44, 224);

      ctx.fillStyle = bought ? "#4ade80" : "#22d3ee";
      ctx.font = "bold 36px monospace";
      ctx.fillText(bought ? "ACQUIS" : prix + " EUR", 16, 100);
    }

    drawTag(false);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;

    const tagGroup = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.21),
      new THREE.MeshBasicMaterial({ map: tex }),
    );
    plate.rotation.x = -0.45;
    plate.position.y = 0.09;
    tagGroup.add(plate);

    tagGroup.userData.setBought = function (bought) {
      drawTag(bought);
      tex.needsUpdate = true;
    };
    return tagGroup;
  };

  // --------------------------- 10. EXTÉRIEUR / BÂTIMENTS -----------------
  Models.createBuilding = function (w, h, d, color) {
    const mesh = addShadow(
      new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sharedMat(color || 0x1b222e, { roughness: 0.92 })),
      true,
    );
    mesh.position.y = h / 2;
    return mesh;
  };

  Models.createStreetLamp = function () {
    const g = new THREE.Group();
    const matPole = sharedMat(0x1f2937, { roughness: 0.7, metalness: 0.4 });
    const pole = addShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 7), matPole), true);
    pole.position.y = 2.1;
    g.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.08), matPole);
    arm.position.set(0.35, 4.15, 0);
    g.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.24), matPole);
    head.position.set(0.68, 4.08, 0);
    g.add(head);

    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.04, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xffe4b5 }),
    );
    glow.position.set(0.68, 4.02, 0);
    g.add(glow);
    return g;
  };

  Models.createSignboard = function (text, subtext, bg, border, fg) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    const guild = !!subtext && /SCEAU|AILE |ARMURERIE/.test(subtext);
    const direction = text.includes("SORTIE") || text.includes("SERVEURS");
    const person = text.startsWith("!");
    const relay = subtext?.includes("RELAIS");
    ctx.fillStyle = bg || "#141f2f";
    ctx.fillRect(0, 0, 1024, 256);
    ctx.fillStyle = border || "#89eddf";
    if (guild) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 7;
      ctx.strokeRect(8, 8, 1008, 240);
      ctx.lineWidth = 2;
      ctx.strokeRect(22, 22, 980, 212);
      for (const x of [48, 976]) {
        ctx.save();
        ctx.translate(x, 128);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-14, -14, 28, 28);
        ctx.restore();
      }
    } else if (direction) {
      ctx.fillRect(0, 0, 19, 256);
      ctx.fillRect(53, 150, 917, 5);
    } else if (person) {
      ctx.fillRect(0, 235, 1024, 21);
    } else if (relay) {
      for (let j = 0; j < 3; j++) ctx.fillRect(30 + j * 27, 28, 12, 200);
    } else {
      ctx.fillRect(0, 0, 1024, 11);
      ctx.fillRect(0, 245, 1024, 11);
    }
    ctx.textAlign = direction ? "left" : "center";
    ctx.textBaseline = "middle";
    function line(str, center, size, family, color) {
      ctx.fillStyle = color;
      do {
        ctx.font = "bold " + size-- + "px " + family;
      } while (ctx.measureText(str).width > 858 && size > 26);
      ctx.fillText(str, direction ? 54 : relay ? 550 : 512, center, 858);
    }
    line(text, subtext ? 88 : 128, person ? 103 : 88, relay || guild ? "Georgia" : "Arial", fg || "#fff");
    if (subtext) line(subtext, 194, 44, direction ? "Arial" : "monospace", "#e7f2ff");
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: tex }));
  };

  Models.createBench = function () {
    const g = new THREE.Group();
    const matWood = sharedMat(0x6b4c35, { roughness: 0.85 });
    const matIron = sharedMat(0x1f2937, { roughness: 0.6, metalness: 0.4 });
    const seat = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.07, 0.45), matWood), true);
    seat.position.y = 0.45;
    g.add(seat);
    const back = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 0.06), matWood), true);
    back.position.set(0, 0.7, -0.2);
    back.rotation.x = -0.15;
    g.add(back);
    [-0.6, 0.6].forEach(function (x) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.42), matIron);
      leg.position.set(x, 0.225, 0);
      g.add(leg);
    });
    return g;
  };

  Models.createStreetBin = function () {
    const g = new THREE.Group();
    const body = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 8), sharedMat(0x1f2937)),
      true,
    );
    body.position.y = 0.36;
    g.add(body);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 8), sharedMat(0x15803d));
    ring.position.y = 0.72;
    g.add(ring);
    return g;
  };

  Models.createBarrier = function () {
    const g = new THREE.Group();
    const matMetal = sharedMat(0x64748b, { roughness: 0.5, metalness: 0.4 });
    const bar = addShadow(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 0.08), sharedMat(0xb91c1c)), true);
    bar.position.y = 0.78;
    g.add(bar);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.145, 0.085), sharedMat(0xe2e8f0));
    stripe.position.y = 0.78;
    g.add(stripe);
    [-0.65, 0.65].forEach(function (x) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.07), matMetal);
      post.position.set(x, 0.45, 0);
      g.add(post);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.42), matMetal);
      foot.position.set(x, 0.025, 0);
      g.add(foot);
    });
    return g;
  };

  Models.createLowPolyTree = function () {
    const g = new THREE.Group();
    const trunk = addShadow(
      new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.5, 6), sharedMat(0x3f2e21)),
      true,
    );
    trunk.position.y = 0.75;
    g.add(trunk);
    const kit = CD.Fittings.parts(g, CD.Fittings.painted),
      leaf = new THREE.DodecahedronGeometry(1);
    kit.pin(0, 0.048, 0, 0.35, 0.096, 0x303c45);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        x = Math.cos(a),
        z = Math.sin(a),
        y = 1.94 + i * 0.135,
        r = 0.57 - i * 0.037;
      kit.wire(
        [
          [0, 1.16, 0],
          [0.26 * x, y - 0.46, 0.26 * z],
          [r * x, y, r * z],
        ],
        0.062,
        0x47392d,
      );
      kit.add(
        leaf,
        r * x,
        y,
        r * z,
        0.467,
        0.58,
        0.444,
        [0x2d5941, 0x164539, 0x426345][i % 3],
        false,
        a,
        0,
        0.2,
      );
      kit.add(leaf, (r + 0.27) * x, y - 0.108, (r + 0.27) * z, 0.31, 0.294, 0.31, 0x356149, false, 0, a);
    }
    kit.bake();
    return g;
  };

  Models.createParkedCar = function (colorHex) {
    const g = new THREE.Group();
    const matBody = sharedMat(colorHex || 0x2b4162, { roughness: 0.55, metalness: 0.3 });
    const matGlass = sharedMat(0x0f172a, { roughness: 0.3, metalness: 0.5 });
    const matTire = sharedMat(0x111418, { roughness: 0.9 });

    const chassis = addShadow(new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.65, 1.65), matBody), true);
    chassis.position.y = 0.52;
    g.add(chassis);

    const cabin = addShadow(new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.56, 1.42), matBody), true);
    cabin.position.set(-0.15, 1.1, 0);
    g.add(cabin);

    const windows = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.42, 1.45), matGlass);
    windows.position.set(-0.15, 1.1, 0);
    g.add(windows);

    // Roues
    [-1.1, 1.1].forEach(function (wx) {
      [-0.82, 0.82].forEach(function (wz) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16), matTire);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.3, wz);
        g.add(wheel);
      });
    });

    // Phares avant & feux arrière
    const matHead = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const matTail = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    [-0.55, 0.55].forEach(function (z) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.26), matHead);
      hl.position.set(1.86, 0.56, z);
      g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.26), matTail);
      tl.position.set(-1.86, 0.56, z);
      g.add(tl);
    });
    const kit = CD.Fittings.parts(g),
      dark = 0x141d29,
      trim = 0x8293a2;
    for (const n of [-1, 1]) {
      kit.box(n - 0.15, 1.103, 0, 0.032, 0.416, 1.33, dark);
      kit.box(1.866 * n, 0.36, 0, 0.083, 0.162, 1.635, dark);
      kit.box(1.908 * n, 0.39, 0, 0.018, 0.104, 0.411, 0xc3cfcc);
      kit.box(-0.15, 1.1, n * 0.727, 0.091, 0.475, 0.031, colorHex);
      kit.box(-0.15, 0.88, n * 0.734, 1.966, 0.044, 0.032, trim);
      kit.box(0.742, 0.945, n * 0.81, 0.187, 0.116, 0.218, dark);
      kit.box(0, 0.34, n * 0.826, 1.58, 0.108, 0.042, dark);
      for (const wx of [-1.1, 1.1]) {
        kit.box(wx * 0.43 - 0.29, 0.737, n * 0.829, 0.174, 0.046, 0.035, trim);
        kit.pin(wx, 0.3, n * 0.932, 0.182, 0.033, trim, false, 0, 0, Math.PI / 2);
        kit.pin(wx, 0.3, n * 0.95, 0.103, 0.015, dark, false, 0, 0, Math.PI / 2);
        for (let j = 0; j < 3; j++)
          kit.box(wx, 0.3, n * 0.961, 0.042, 0.269, 0.012, trim, false, (j * Math.PI) / 3);
      }
    }
    for (let j = 0; j < 5; j++) kit.box(1.856, 0.489 + 0.04 * j, 0, 0.027, 0.026, 0.716, dark);
    kit.bake();
    return g;
  };

  Models.createRoadSign = function (text) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), sharedMat(0x64748b));
    pole.position.y = 1.2;
    g.add(pole);

    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1e3a8a";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(text || "P", 64, 80);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.52, 0.04),
      new THREE.MeshBasicMaterial({ map: tex }),
    );
    plate.position.y = 2.25;
    g.add(plate);
    return g;
  };

  Models.createManhole = function () {
    const cover = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.03, 10),
      sharedMat(0x28303b, { roughness: 0.7, metalness: 0.5 }),
    );
    cover.position.y = 0.01;
    return cover;
  };

  Models.createACUnit = function () {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.48, 0.34), sharedMat(0x94a3b8));
    g.add(box);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 8), sharedMat(0x1e293b));
    fan.rotation.x = Math.PI / 2;
    fan.position.set(-0.12, 0, 0.175);
    g.add(fan);
    return g;
  };

  Models.createNeighborBuilding = function (w, h, d, wallColor, hasShopfront, seed) {
    const g = new THREE.Group();
    const body = addShadow(
      new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sharedMat(wallColor || 0x242c38, { roughness: 0.92 })),
      false,
    );
    body.position.y = h / 2;
    g.add(body);

    // Corniche supérieure
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.16, 0.25, d + 0.16),
      sharedMat(0x181e28, { roughness: 0.9 }),
    );
    trim.position.y = h + 0.05;
    g.add(trim);

    // Fenêtres irrégulièrement éclairées sur la façade avant (+Z)
    const matLit = new THREE.MeshBasicMaterial({ color: 0xfde68a });
    const matCool = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const matDarkWin = sharedMat(0x0f172a, { roughness: 0.4 });
    const cols = Math.max(2, Math.floor(w / 1.4));
    const rows = Math.max(2, Math.floor((h - 2.2) / 1.8));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = ((r + 1) * 31 + (c + 1) * 17 + (seed || 7)) % 11;
        const mat = hash < 3 ? matLit : hash === 4 ? matCool : matDarkWin;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.95), mat);
        const wx = -w / 2 + 0.9 + c * ((w - 1.8) / Math.max(1, cols - 1));
        const wy = 2.6 + r * 1.75;
        win.position.set(wx, wy, d / 2 + 0.02);
        g.add(win);
      }
    }

    if (hasShopfront) {
      const vitrine = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.72, 1.9),
        new THREE.MeshBasicMaterial({ color: 0x1e3a4c, transparent: true, opacity: 0.65 }),
      );
      vitrine.position.set(0, 1.15, d / 2 + 0.02);
      g.add(vitrine);
    }

    return g;
  };

  Models.createMoon = function () {
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 }),
    );
    return moon;
  };

  CD.Models = Models;
})(window);
