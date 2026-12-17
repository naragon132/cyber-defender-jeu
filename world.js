/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * world.js — Construction de la carte continue à 4 zones (Bureau, Salle des
 * serveurs, Rue nocturne, Boutique informatique), collisions AABB, réglages
 * graphiques et synchronisation visuelle avec le moteur de jeu.
 */
(function (window) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  const World = {
    scene: null,
    colliders: [], // Colliders statiques { minX, maxX, minZ, maxZ }
    doors: [], // Portes dynamiques { id, mesh, pivot, open, angle, targetAngle, collider, interactMesh }
    serverRacks: [], // Baies serveurs pour synchronisation des voyants
    serverFans: [], // Pales de ventilation animées
    shopProducts: {}, // idProtection -> { group, productMesh, priceTag, statusMat, interactMesh }
    computerMesh: null,
    wallClock: null,
    officeCeilingLight: null,

    faultyRackIndex: -1,
    pointLights: [],
    dirLight: null,
    ambientLight: null,
    hemiLight: null,
    quality: "moyen",
    lastSyncHash: "",
  };

  function addCollider(minX, maxX, minZ, maxZ) {
    const col = { minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ, active: true };
    World.colliders.push(col);
    return col;
  }

  function addWall(scene, x, y, z, w, h, d, mat, castShadow, noCollider) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = Boolean(castShadow);
    mesh.receiveShadow = true;
    scene.add(mesh);
    if (!noCollider && y - h / 2 < 1.8) {
      addCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    }
    return mesh;
  }

  function addDoorObject(scene, id, label, x, z, rotY, color) {
    const doorObj = CD.Models.createDoor({ width: 1.32, height: 2.38, color: color });
    doorObj.position.set(x, 0, z);
    doorObj.rotation.y = rotY;
    scene.add(doorObj);

    // Collider actif lorsque la porte est fermée
    const halfSpan = 0.7;
    const isAlongZ = Math.abs(Math.sin(rotY)) > 0.7;
    const collider = isAlongZ
      ? addCollider(x - 0.14, x + 0.14, z - halfSpan, z + halfSpan)
      : addCollider(x - halfSpan, x + halfSpan, z - 0.14, z + 0.14);

    const doorData = {
      id: id,
      label: label,
      obj: doorObj,
      pivot: doorObj.userData.pivot,
      leaf: doorObj.userData.leaf,
      open: false,
      angle: 0,
      targetAngle: 0,
      collider: collider,
    };
    doorData.leaf.userData.interactId = id;
    World.doors.push(doorData);
    return doorData;
  }

  function buildOffice(scene) {
    const floorMat = CD.Floors.floor("bureau");
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.95 });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), ceilMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 3.2;
    scene.add(ceil);

    const wallMat = new THREE.MeshStandardMaterial({
      map: CD.Models.getTexture("wall_office", 3, 1),
      roughness: 0.9,
    });

    // Mur Nord (z = -4) et Mur Sud (z = 4)
    addWall(scene, 0, 1.6, -4.05, 8.2, 3.2, 0.18, wallMat, true);
    addWall(scene, 0, 1.6, 4.05, 8.2, 3.2, 0.18, wallMat, true);

    // Mur Ouest (x = -4) avec fenêtre donnant sur l'extérieur nocturne
    addWall(scene, -4.05, 1.6, -2.6, 0.18, 3.2, 2.8, wallMat, true);
    addWall(scene, -4.05, 1.6, 2.6, 0.18, 3.2, 2.8, wallMat, true);
    // Décor nocturne visible par la fenêtre Ouest
    const outGround = new THREE.Mesh(new THREE.PlaneGeometry(10, 12), CD.Floors.floor("bitume"));
    outGround.rotation.x = -Math.PI / 2;
    outGround.position.set(-9, -0.02, 0);
    scene.add(outGround);
    const outLamp = CD.Models.createStreetLamp();
    outLamp.position.set(-9.91, -0.02, 0.87);
    scene.add(outLamp);
    const outBldg = CD.Models.createBuilding(4, 9, 10, 0x111824);
    outBldg.position.set(-12.5, 4.5, -1);
    scene.add(outBldg);

    // Mur Est (x = 4) avec ouverture porte vers couloir (z in [-0.7, 0.7])
    addWall(scene, 4.05, 1.6, -2.35, 0.18, 3.2, 3.3, wallMat, true);
    addWall(scene, 4.05, 1.6, 2.35, 0.18, 3.2, 3.3, wallMat, true);
    addWall(scene, 4.05, 2.8, 0, 0.18, 0.8, 1.4, wallMat, false, true);
    addDoorObject(scene, "porte_bureau", "Porte du bureau", 4.0, 0, Math.PI / 2, 0x334155);

    // Mobilier du bureau
    const desk = CD.Models.createDesk();
    desk.position.set(0, 0, -1.85);
    scene.add(desk);
    addCollider(-1.1, 1.1, -2.35, -1.35);

    const computer = CD.Models.createComputer();
    computer.position.set(0, 0.78, -1.9);
    scene.add(computer);
    World.computerMesh = computer;

    // Zone de visée élargie sur l'ordinateur pour faciliter l'interaction [E]
    const pcHit = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.65, 0.65),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    pcHit.position.set(0, 1.12, -1.85);
    pcHit.userData.interactId = "ordinateur";
    scene.add(pcHit);

    // Chaise légèrement décalée à droite pour laisser l'accès fluide devant l'écran
    const chair = CD.Models.createChair();
    chair.position.set(0.75, 0, -0.82);
    chair.rotation.y = Math.PI + 0.45;
    scene.add(chair);
    addCollider(0.48, 1.02, -1.08, -0.56);

    const bin = CD.Models.createTrashBin();
    bin.position.set(-1.35, 0, -1.95);
    scene.add(bin);
    addCollider(-1.55, -1.15, -2.15, -1.75);

    const shelf = CD.Models.createOfficeShelf();
    shelf.position.set(-3.65, 0, -2.6);
    shelf.rotation.y = Math.PI / 2;
    scene.add(shelf);
    addCollider(-3.95, -3.35, -3.35, -1.85);

    const clock = CD.Models.createWallClock();
    clock.position.set(1.9, 2.25, -3.93);
    scene.add(clock);
    World.wallClock = clock;

    // Affiche SOC sur le mur Nord
    // Éclairage du bureau (plafonnier cyan pâle + lampe chaude sur bureau)
    const ceilingLight = new THREE.PointLight(0xbae5ff, 1.16, 11, 1.6);
    ceilingLight.position.set(0, 2.9, 0.2);
    scene.add(ceilingLight);
    World.officeCeilingLight = ceilingLight;
    World.pointLights.push(ceilingLight);

    const deskLampLight = new THREE.PointLight(0xffbf79, 1.38, 4, 1.8);
    deskLampLight.position.set(-0.7, 1.25, -2.1);
    scene.add(deskLampLight);
    World.pointLights.push(deskLampLight);

    // Panneau plafonnier visuel
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.06, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xbef5ff }),
    );
    fixture.position.set(0, 3.16, 0.2);
    scene.add(fixture);
  }

  function buildCorridorAndServers(scene) {
    const wallMat = new THREE.MeshStandardMaterial({
      map: CD.Models.getTexture("wall_office", 4, 1),
      roughness: 0.9,
    });
    const floorCorrMat = CD.Floors.floor("bureau");
    const floorSrvMat = CD.Floors.floor("baies");
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x161c26, roughness: 0.95 });

    // Couloir x: [4, 14], z: [-1.8, 1.8]
    const corrFloor = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.6), floorCorrMat);
    corrFloor.rotation.x = -Math.PI / 2;
    corrFloor.position.set(9, 0, 0);
    corrFloor.receiveShadow = true;
    scene.add(corrFloor);

    const corrCeil = new THREE.Mesh(new THREE.PlaneGeometry(10, 3.6), ceilMat);
    corrCeil.rotation.x = Math.PI / 2;
    corrCeil.position.set(9, 3.0, 0);
    scene.add(corrCeil);

    // Mur Sud du couloir (z = 1.8)
    CD.Annex.office(scene, addWall, addCollider, floorCorrMat, wallMat, ceilMat);

    // Mur Nord du couloir (z = -1.8) avec fenêtre d'observation + porte serveurs à x = 9
    addWall(scene, 4.75, 1.5, -1.88, 1.5, 3.0, 0.18, wallMat, true);
    // Fenêtre couloir -> serveurs (x: 5.5 .. 7.8)
    addWall(scene, 6.65, 0.5, -1.88, 2.3, 1.0, 0.18, wallMat, true);
    addWall(scene, 6.65, 2.6, -1.88, 2.3, 0.8, 0.18, wallMat, false, true);
    const srvGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 1.2, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x164e63, transparent: true, opacity: 0.35 }),
    );
    srvGlass.position.set(6.65, 1.6, -1.88);
    scene.add(srvGlass);

    addWall(scene, 8.05, 1.5, -1.88, 0.5, 3.0, 0.18, wallMat, true);
    addWall(scene, 9.0, 2.7, -1.88, 1.4, 0.6, 0.18, wallMat, false, true);
    addWall(scene, 11.85, 1.5, -1.88, 4.3, 3.0, 0.18, wallMat, true);
    addDoorObject(scene, "porte_serveurs", "Porte salle des serveurs", 9.0, -1.88, 0, 0x263547);

    // Mur Est du couloir (x = 14) avec porte de sortie vers rue (z in [-0.7, 0.7])
    addWall(scene, 14.05, 1.5, -1.25, 0.18, 3.0, 1.1, wallMat, true);
    addWall(scene, 14.05, 1.5, 1.25, 0.18, 3.0, 1.1, wallMat, true);
    addWall(scene, 14.05, 2.7, 0, 0.18, 0.6, 1.4, wallMat, false, true);
    addDoorObject(scene, "porte_sortie", "Porte de sortie (Rue)", 14.0, 0, Math.PI / 2, 0x3b495e);

    // Panneaux directionnels dans le couloir
    const signExit = CD.Models.createSignboard(
      "SORTIE → BOUTIQUES",
      "RUE EXTÉRIEURE",
      "#0f172a",
      "#f59e0b",
      "#fbbf24",
    );
    signExit.scale.set(0.32, 0.32, 1);
    signExit.rotation.y = -Math.PI / 2;
    signExit.position.set(13.9, 2.55, 0);
    scene.add(signExit);

    const signSrv = CD.Models.createSignboard(
      "SALLE DES SERVEURS",
      "ACCÈS TECHNIQUE",
      "#0f172a",
      "#22d3ee",
      "#22d3ee",
    );
    signSrv.scale.set(0.32, 0.32, 1);
    signSrv.position.set(9.0, 2.55, -1.75);
    scene.add(signSrv);

    const corrLight = new THREE.PointLight(0x8be2ff, 0.9, 12, 1.6);
    corrLight.position.set(9, 2.75, 0);
    scene.add(corrLight);
    World.pointLights.push(corrLight);

    // ---------------- SALLE DES SERVEURS ----------------
    // x: [4.5, 13.5], z: [-8.8, -1.8]
    const srvFloor = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), floorSrvMat);
    srvFloor.rotation.x = -Math.PI / 2;
    srvFloor.position.set(9, 0, -5.3);
    srvFloor.receiveShadow = true;
    scene.add(srvFloor);

    const srvCeil = new THREE.Mesh(new THREE.PlaneGeometry(9, 7), ceilMat);
    srvCeil.rotation.x = Math.PI / 2;
    srvCeil.position.set(9, 3.2, -5.3);
    scene.add(srvCeil);

    addWall(scene, 4.45, 1.6, -5.3, 0.18, 3.2, 7.2, wallMat, true);
    addWall(scene, 13.55, 1.6, -5.3, 0.18, 3.2, 7.2, wallMat, true);
    addWall(scene, 9, 1.6, -8.85, 9.2, 3.2, 0.18, wallMat, true);

    // 4 baies de serveurs alignées (interactives pour Server Repair)
    const rackPositions = [6.2, 8.0, 9.8, 11.6];
    rackPositions.forEach(function (rx, idx) {
      const rack = CD.Models.createServerRack(idx);
      rack.position.set(rx, 0, -6.9);
      scene.add(rack);
      World.serverRacks.push(rack);
      addCollider(rx - 0.5, rx + 0.5, -7.4, -6.4);

      const rackHit = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 2.1, 1.05),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      rackHit.position.set(rx, 1.05, -6.88);
      rackHit.userData.interactId = "baie_serveur_" + idx;
      scene.add(rackHit);
    });

    // Chemin de câbles aérien au-dessus des baies
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.08, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x26303d, roughness: 0.7, metalness: 0.4 }),
    );
    tray.position.set(8.9, 2.35, -6.9);
    scene.add(tray);

    // Ventilateurs muraux (animés)
    [6.5, 11.5].forEach(function (fx) {
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.9, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x1e293b }),
      );
      housing.position.set(fx, 2.25, -8.72);
      scene.add(housing);

      const bladeGroup = new THREE.Group();
      bladeGroup.position.set(fx, 2.25, -8.64);
      for (let b = 0; b < 2; b++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.1, 0.02),
          new THREE.MeshStandardMaterial({ color: 0x64748b }),
        );
        blade.rotation.z = (b * Math.PI) / 2;
        bladeGroup.add(blade);
      }
      scene.add(bladeGroup);
      World.serverFans.push(bladeGroup);
    });

    // Terminal de diagnostic dans la salle des serveurs (interactif)
    const diagStand = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.15, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x243040, roughness: 0.7 }),
    );
    diagStand.position.set(5.3, 0.575, -4.3);
    diagStand.rotation.y = Math.PI / 2;
    scene.add(diagStand);
    addCollider(5.05, 5.55, -4.65, -3.95);

    const diagScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.36, 0.48),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }),
    );
    diagScreen.position.set(5.53, 1.32, -4.3);
    diagScreen.userData.interactId = "console_serveurs";
    scene.add(diagScreen);

    const srvLight = new THREE.PointLight(0x38bdf8, 1.15, 12, 1.5);
    srvLight.position.set(9, 2.8, -5.2);
    scene.add(srvLight);
    World.pointLights.push(srvLight);
  }

  function buildStreetAndShop(scene) {
    // ---------------- RUE NOCTURNE URBAINE (x: [14, 34], z: [-5.5, 5.5]) ----------------
    const asphaltMat = CD.Floors.floor("bitume");
    const road = new THREE.Mesh(new THREE.PlaneGeometry(20, 11), asphaltMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(24, -0.01, 0);
    road.receiveShadow = true;
    scene.add(road);

    // Trottoirs Nord/Sud + bordures surélevées
    const sideMat = CD.Floors.floor("trottoir");
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    [-4.55, 4.55].forEach(function (sz) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(20, 0.1, 1.9), sideMat);
      side.position.set(24, 0.04, sz);
      side.receiveShadow = true;
      scene.add(side);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 0.14), curbMat);
      curb.position.set(24, 0.05, sz > 0 ? 3.55 : -3.55);
      scene.add(curb);
    });

    // Marquages routiers (ligne discontinue + passage piéton) via InstancedMesh
    const markGeo = new THREE.PlaneGeometry(1.1, 0.18);
    const markMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    const dashes = new THREE.InstancedMesh(markGeo, markMat, 8);
    const markDummy = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      markDummy.position.set(15.5 + i * 2.35, 0.005, 0);
      markDummy.rotation.set(-Math.PI / 2, 0, 0);
      markDummy.updateMatrix();
      dashes.setMatrixAt(i, markDummy.matrix);
    }
    scene.add(dashes);

    const crossGeo = new THREE.PlaneGeometry(1.8, 0.45);
    const crosswalk = new THREE.InstancedMesh(crossGeo, markMat, 6);
    for (let i = 0; i < 6; i++) {
      markDummy.position.set(23.5, 0.006, -2.75 + i * 1.1);
      markDummy.rotation.set(-Math.PI / 2, 0, 0);
      markDummy.updateMatrix();
      crosswalk.setMatrixAt(i, markDummy.matrix);
    }
    scene.add(crosswalk);

    // Bouches d'égout
    [
      [17.2, -3.1],
      [30.8, 3.1],
    ].forEach(function (pos) {
      const mh = CD.Models.createManhole();
      mh.position.set(pos[0], 0, pos[1]);
      scene.add(mh);
    });

    // Façades & bâtiments voisins de la rue (hauteurs et couleurs variées)
    const brickMat = new THREE.MeshStandardMaterial({
      map: CD.Models.getTexture("wall_brick", 5, 2),
      roughness: 0.92,
    });
    // Façade extérieure du bâtiment entreprise (x = 14)
    addWall(scene, 14.08, 2.0, -3.6, 0.2, 4.0, 3.8, brickMat, true);
    addWall(scene, 14.08, 2.0, 3.6, 0.2, 4.0, 3.8, brickMat, true);
    addWall(scene, 14.08, 3.4, 0, 0.2, 1.2, 3.6, brickMat, false, true);

    // Limites collision Nord/Sud le long des façades
    addCollider(20.76, 34.2, -5.8, -5.4);
    addCollider(14, 21.4, 5.4, 5.8);
    addCollider(27.8, 34.2, 5.4, 5.8);

    // Rangée de bâtiments Nord (face vers +Z)
    const nbN2 = CD.Models.createNeighborBuilding(7.2, 13.0, 4.2, 0x1a2230, false, 7);
    nbN2.position.set(24.5, 0, -7.6);
    scene.add(nbN2);

    const nbN3 = CD.Models.createNeighborBuilding(6.2, 8.2, 4.0, 0x2b262e, false, 11);
    nbN3.position.set(31.2, 0, -7.5);
    scene.add(nbN3);

    // Rangée de bâtiments Sud (face vers -Z)
    const nbS1 = CD.Models.createNeighborBuilding(6.8, 11.0, 4.0, 0x1d2533, false, 5);
    nbS1.position.set(17.8, 0, 7.5);
    nbS1.rotation.y = Math.PI;
    scene.add(nbS1);

    const nbS3 = CD.Models.createNeighborBuilding(6.4, 12.2, 4.2, 0x171f2c, false, 13);
    nbS3.position.set(31.2, 0, 7.6);
    nbS3.rotation.y = Math.PI;
    scene.add(nbS3);

    // Climatiseurs sur façades + enseignes lumineuses de rue (dont 1 clignotante)
    const ac1 = CD.Models.createACUnit();
    ac1.position.set(19.99, 3.67, -5.35);
    scene.add(ac1);
    const ac2 = CD.Models.createACUnit();
    ac2.position.set(28.0, 3.6, 5.35);
    ac2.rotation.y = Math.PI;
    scene.add(ac2);

    // Mobilier urbain, véhicules stationnés, arbres, bancs, poubelles, barrières, panneaux
    const dumpster = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.1, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x224438, roughness: 0.85 }),
    );
    dumpster.position.set(15.75, 0.64, -4.85);
    dumpster.castShadow = true;
    scene.add(dumpster);
    addCollider(14.89, 16.61, -5.4, -4.3);

    const elecBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.5, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 }),
    );
    elecBox.position.set(28.2, 0.75, 4.95);
    elecBox.castShadow = true;
    scene.add(elecBox);
    addCollider(27.7, 28.7, 4.6, 5.3);

    const bench1 = CD.Models.createBench();
    bench1.position.set(21.0, 0.08, -4.85);
    scene.add(bench1);
    addCollider(20.2, 21.8, -5.2, -4.5);

    const bench2 = CD.Models.createBench();
    bench2.position.set(26.2, 0.08, 4.85);
    bench2.rotation.y = Math.PI;
    scene.add(bench2);
    addCollider(25.4, 27.0, 4.5, 5.2);

    const sBin1 = CD.Models.createStreetBin();
    sBin1.position.set(22.3, 0.08, -4.8);
    scene.add(sBin1);
    addCollider(21.95, 22.65, -5.15, -4.45);

    const sBin2 = CD.Models.createStreetBin();
    sBin2.position.set(31.8, 0.08, 4.8);
    scene.add(sBin2);
    addCollider(31.45, 32.15, 4.45, 5.15);

    const barrier1 = CD.Models.createBarrier();
    barrier1.position.set(17.5, 0.08, 3.9);
    scene.add(barrier1);
    addCollider(16.65, 18.35, 3.65, 4.15);

    const barrier2 = CD.Models.createBarrier();
    barrier2.position.set(30.5, 0.08, -3.9);
    scene.add(barrier2);
    addCollider(29.65, 31.35, -4.15, -3.65);

    // Arbres low poly sur les trottoirs
    [
      [26.4, -4.6],
      [20.55, 4.7],
      [32.4, -4.6],
    ].forEach(function (tPos) {
      const tree = CD.Models.createLowPolyTree();
      tree.position.set(tPos[0], 0.08, tPos[1]);
      scene.add(tree);
      addCollider(tPos[0] - 0.35, tPos[0] + 0.35, tPos[1] - 0.35, tPos[1] + 0.35);
    });

    // Panneaux de signalisation
    const rSign1 = CD.Models.createRoadSign("P");
    rSign1.position.set(22.2, 0.08, 3.85);
    scene.add(rSign1);

    const rSign2 = CD.Models.createRoadSign("30");
    rSign2.position.set(27.8, 0.08, -3.85);
    rSign2.rotation.y = Math.PI;
    scene.add(rSign2);

    // Véhicules stationnés le long des trottoirs
    const car1 = CD.Models.createParkedCar(0x2b4162);
    car1.position.set(27.2, 0, -2.55);
    scene.add(car1);
    addCollider(25.25, 29.15, -3.45, -1.65);

    const car2 = CD.Models.createParkedCar(0x5b2333);
    car2.position.set(19.6, 0, 2.55);
    car2.rotation.y = Math.PI;
    scene.add(car2);
    addCollider(17.65, 21.55, 1.65, 3.45);

    // Lampadaires (éclairage chaud sur la rue)
    const lamp1 = CD.Models.createStreetLamp();
    lamp1.position.set(19.5, 0, 4.4);
    lamp1.rotation.y = Math.PI / 2;
    scene.add(lamp1);

    const lamp2 = CD.Models.createStreetLamp();
    lamp2.position.set(29.0, 0, -4.4);
    lamp2.rotation.y = -Math.PI / 2;
    scene.add(lamp2);
    for (const [x, z] of [
      [19.5, 4.4],
      [29, -4.4],
      [22.2, 3.85],
      [27.8, -3.85],
    ])
      addCollider(x - 0.11, x + 0.11, z - 0.11, z + 0.11);

    const streetLight1 = new THREE.PointLight(0xffd79b, 1.25, 16, 1.5);
    streetLight1.position.set(19.5, 3.8, 3.7);
    scene.add(streetLight1);
    World.pointLights.push(streetLight1);

    const streetLight2 = new THREE.PointLight(0xffcf8b, 1.15, 16, 1.5);
    streetLight2.position.set(29.0, 3.8, -3.7);
    scene.add(streetLight2);
    World.pointLights.push(streetLight2);

    // Lune + étoiles dans le ciel nocturne
    const moon = CD.Models.createMoon();
    moon.position.set(32, 24, -18);
    scene.add(moon);

    const starGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const stars = new THREE.InstancedMesh(starGeo, starMat, 48);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 48; i++) {
      dummy.position.set(6 + ((i * 37) % 40), 15 + ((i * 13) % 10), -18 + ((i * 29) % 36));
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
    }
    scene.add(stars);

    // ---------------- BOUTIQUE INFORMATIQUE (x: [34, 44], z: [-4.5, 4.5]) ----------------
    const shopFloor = new THREE.Mesh(new THREE.PlaneGeometry(10, 9), CD.Floors.floor("magasin"));
    shopFloor.rotation.x = -Math.PI / 2;
    shopFloor.position.set(39, 0, 0);
    shopFloor.receiveShadow = true;
    scene.add(shopFloor);

    const shopCeil = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 9),
      new THREE.MeshStandardMaterial({ color: 0x2b241d, roughness: 0.9 }),
    );
    shopCeil.rotation.x = Math.PI / 2;
    shopCeil.position.set(39, 3.4, 0);
    scene.add(shopCeil);

    const shopWallMat = new THREE.MeshStandardMaterial({ color: 0x3f3830, roughness: 0.88 });

    // Murs Nord, Sud, Est de la boutique
    addWall(scene, 39, 1.7, -4.55, 10.2, 3.4, 0.18, shopWallMat, true);
    addWall(scene, 39, 1.7, 4.55, 10.2, 3.4, 0.18, shopWallMat, true);
    addWall(scene, 44.05, 1.7, 0, 0.18, 3.4, 9.2, shopWallMat, true);

    // Raccord façade rue aux coins (z = ±4.5..5.6)
    addWall(scene, 34.05, 1.7, -5.05, 0.2, 3.4, 1.1, brickMat, true);
    addWall(scene, 34.05, 1.7, 5.05, 0.2, 3.4, 1.1, brickMat, true);

    // Façade Ouest de la boutique (x = 34) avec vitrines et porte
    addWall(scene, 34.05, 1.7, -4.2, 0.18, 3.4, 0.6, shopWallMat, true);
    addWall(scene, 34.05, 1.7, 4.2, 0.18, 3.4, 0.6, shopWallMat, true);
    addWall(scene, 34.05, 1.7, -0.95, 0.18, 3.4, 0.5, shopWallMat, true);
    addWall(scene, 34.05, 1.7, 0.95, 0.18, 3.4, 0.5, shopWallMat, true);
    addWall(scene, 34.05, 2.9, 0, 0.18, 1.0, 1.4, shopWallMat, false, true);

    // Murets sous vitrines et linteaux
    addWall(scene, 34.05, 0.35, -2.55, 0.18, 0.7, 2.7, shopWallMat, true);
    addWall(scene, 34.05, 2.9, -2.55, 0.18, 1.0, 2.7, shopWallMat, false, true);
    addWall(scene, 34.05, 0.35, 2.55, 0.18, 0.7, 2.7, shopWallMat, true);
    addWall(scene, 34.05, 2.9, 2.55, 0.18, 1.0, 2.7, shopWallMat, false, true);

    const shopGlassMat = new THREE.MeshBasicMaterial({ color: 0xffe4b5, transparent: true, opacity: 0.22 });
    [-2.55, 2.55].forEach(function (gz) {
      const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.7, 2.7), shopGlassMat);
      vitrine.position.set(34.05, 1.55, gz);
      scene.add(vitrine);
    });

    addDoorObject(scene, "porte_boutique", "Porte de la boutique", 34.0, 0, Math.PI / 2, 0x6b4f3a);

    // Enseigne lumineuse de la boutique sur la rue
    // Comptoir et vendeur statique
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.05, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.8 }),
    );
    counter.position.set(41.8, 0.525, 0);
    counter.castShadow = true;
    counter.receiveShadow = true;
    scene.add(counter);
    addCollider(41.3, 42.3, -1.85, 1.85);

    const posMonitor = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.26, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x1e293b }),
    );
    posMonitor.position.set(41.75, 1.18, 0.8);
    scene.add(posMonitor);

    const vendor = CD.Models.createVendor();
    vendor.position.set(42.9, 0, 0);
    vendor.rotation.y = -Math.PI / 2;
    scene.add(vendor);
    // Hitbox interaction vendeur (conseil rapide)
    const vendorHit = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1.7, 0.7),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    vendorHit.position.set(42.9, 0.9, 0);
    vendorHit.userData.interactId = "vendeur_boutique";
    scene.add(vendorHit);

    // Étagères & 6 produits interactifs correspondant à CD.Data.protections
    for (const z of [-3.65, 3.65]) {
      for (const x of [36.4, 38, 39.6]) {
        const stand = CD.Models.createShopShelf();
        stand.position.set(x, 0, z);
        scene.add(stand);
      }
      addCollider(35.62, 40.38, z - 0.34, z + 0.34);
    }
    const slots = [
      { x: 36.4, z: -3.65, rotY: 0 },
      { x: 38.0, z: -3.65, rotY: 0 },
      { x: 39.6, z: -3.65, rotY: 0 },
      { x: 36.4, z: 3.65, rotY: Math.PI },
      { x: 38.0, z: 3.65, rotY: Math.PI },
      { x: 39.6, z: 3.65, rotY: Math.PI },
    ];

    CD.Data.protections.forEach(function (prot, idx) {
      const slot = slots[idx];
      if (!slot) return;

      const group = new THREE.Group();
      group.position.set(slot.x, 0.885, slot.z);
      group.rotation.y = slot.rotY;
      scene.add(group);

      const prodMesh = CD.Models.createProductModel(prot.id);
      group.add(prodMesh);

      const priceTag = CD.Models.createPriceTag(prot.nom, prot.prix);
      priceTag.position.set(0, 0.005, 0.265);
      group.add(priceTag);

      // Voyant d'état au pied du produit (cyan/vert/dimmed)
      const statusMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      const statusBar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.03), statusMat);
      statusBar.position.set(0, 0.01, 0.19);
      group.add(statusBar);

      // Volume de visée raycast confortable
      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.85, 0.75),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitbox.position.set(0, 0.3, 0);
      hitbox.userData.interactId = "produit_" + prot.id;
      group.add(hitbox);

      World.shopProducts[prot.id] = {
        protection: prot,
        group: group,
        prodMesh: prodMesh,
        priceTag: priceTag,
        statusMat: statusMat,
        hitbox: hitbox,
      };
    });

    // Éclairage chaleureux de la boutique
    const shopLight1 = new THREE.PointLight(0xffdda4, 1.03, 14, 1.4);
    shopLight1.position.set(38.0, 3.0, 0);
    scene.add(shopLight1);
    World.pointLights.push(shopLight1);

    const shopLight2 = new THREE.PointLight(0xffb86c, 1.0, 11, 1.5);
    shopLight2.position.set(42.0, 2.8, 0);
    scene.add(shopLight2);
    World.pointLights.push(shopLight2);
  }

  // Une seule série de volutes pour les quatre baies, sans allocation par image.
  function buildSmoke(scene) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d"),
      gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    gradient.addColorStop(0, "#e1e9fa");
    gradient.addColorStop(1, "rgba(154,165,182,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
    const texture = new THREE.CanvasTexture(canvas),
      haze = new THREE.Group();
    for (let i = 0; i < 6; i++)
      haze.add(
        new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })),
      );
    scene.add(haze);
    World.updateSmoke = function (t) {
      const rack = World.serverRacks[World.faultyRackIndex];
      haze.visible = !!rack && World.quality !== "faible" && CD.Player.getZoneName() === "Salle des serveurs";
      if (!haze.visible) return;
      haze.position.copy(rack.position);
      haze.children.forEach((v, i) => {
        const u = (t * 0.65 + i / 6) % 1;
        v.position.set(0.19 + Math.sin(4 * u + t) * 0.12, 1.56 + 1.35 * u, 0.56 + 0.3 * u);
        v.scale.setScalar(0.14 + 0.58 * u);
        v.material.opacity = Math.sin(u * Math.PI) * 0.29;
      });
    };
  }

  World.init = function () {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050912);
    scene.fog = new THREE.Fog(0x050912, 16, 58);

    // Lumière ambiante & directionnelle nocturne
    const hemi = new THREE.HemisphereLight(0x3b5b8c, 0x111827, 0.45);
    scene.add(hemi);
    World.hemiLight = hemi;

    const dir = new THREE.DirectionalLight(0x7aa2d4, 0.55);
    dir.position.set(16, 22, -10);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 65;
    dir.shadow.camera.left = -28;
    dir.shadow.camera.right = 28;
    dir.shadow.camera.top = 20;
    dir.shadow.camera.bottom = -20;
    scene.add(dir);
    World.dirLight = dir;

    World.scene = scene;
    World.colliders = [];
    World.doors = [];
    World.serverRacks = [];
    World.serverFans = [];
    World.shopProducts = {};
    World.pointLights = [];

    buildOffice(scene);
    buildCorridorAndServers(scene);
    buildStreetAndShop(scene);
    CD.District.build(scene, addCollider, addDoorObject);
    CD.Wilds.build(scene, addCollider);
    buildSmoke(scene);
    CD.Premises.build(scene);

    return scene;
  };

  // Limite fixe de sources ponctuelles par niveau de qualité. Le nombre de lumières
  // reste stable lors des changements de zone pour éviter de recompiler les shaders.
  let localLights;
  const eye = new THREE.Vector3(),
    sourcePosition = new THREE.Vector3();
  World.selectLights = function (view) {
    if (!localLights) {
      localLights = [];
      World.scene.traverse((obj) => {
        if (obj.isPointLight) localLights.push(obj);
      });
    }
    const limit = World.quality === "faible" ? 4 : World.quality === "eleve" ? 9 : 6;
    view.getWorldPosition(eye);
    for (const light of localLights) {
      light.userData.distance =
        light.intensity > 0 && light.parent?.visible
          ? eye.distanceTo(light.getWorldPosition(sourcePosition)) - 0.25 * light.distance
          : Infinity;
    }
    localLights.sort((a, b) => a.userData.distance - b.userData.distance);
    for (let i = 0; i < localLights.length; i++) localLights[i].visible = i < limit;
  };

  World.applyQuality = function (renderer, camera, quality) {
    World.quality = quality || "moyen";
    if (!renderer || !camera) return;

    if (World.quality === "faible") {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      camera.far = 45;
      if (World.scene && World.scene.fog) {
        World.scene.fog.near = 10;
        World.scene.fog.far = 42;
      }
    } else if (World.quality === "eleve") {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (World.dirLight) {
        World.dirLight.shadow.mapSize.set(2048, 2048);
        if (World.dirLight.shadow.map) {
          World.dirLight.shadow.map.dispose();
          World.dirLight.shadow.map = null;
        }
      }
      camera.far = 90;
      if (World.scene && World.scene.fog) {
        World.scene.fog.near = 22;
        World.scene.fog.far = 78;
      }
    } else {
      // Moyen (défaut)
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      if (World.dirLight) {
        World.dirLight.shadow.mapSize.set(1024, 1024);
        if (World.dirLight.shadow.map) {
          World.dirLight.shadow.map.dispose();
          World.dirLight.shadow.map = null;
        }
      }
      camera.far = 65;
      if (World.scene && World.scene.fog) {
        World.scene.fog.near = 16;
        World.scene.fog.far = 58;
      }
    }
    camera.updateProjectionMatrix();
  };

  World.toggleDoor = function (doorId) {
    const door = World.doors.find(function (d) {
      return d.id === doorId;
    });
    if (!door) return null;
    const c = door.collider,
      p = CD.Player.pos;
    if (
      door.open &&
      p.x > c.minX - 0.35 &&
      p.x < c.maxX + 0.35 &&
      p.z > c.minZ - 0.35 &&
      p.z < c.maxZ + 0.35
    ) {
      CD.UI.notifier("Écartez-vous du seuil pour fermer la porte.", "info");
      return null;
    }
    door.open = !door.open;
    door.targetAngle = door.open ? Math.PI * 0.48 : 0;
    door.collider.active = true;
    return door;
  };

  World.resetDoors = function () {
    World.doors.forEach(function (door) {
      door.open = false;
      door.angle = 0;
      door.targetAngle = 0;
      door.pivot.rotation.y = 0;
      door.collider.active = true;
    });
  };

  // Synchronise les voyants serveurs, l'écran PC et les produits de la boutique
  World.synchroniserEtat = function (state) {
    if (!state) return;
    const hash = [
      state.completed,
      state.goal,
      state.tour,
      state.statut,
      state.disponibilite,
      state.integrite,
      state.confidentialite,
      state.budget,
      state.decisionVerrouillee ? 1 : 0,
      state.protections.join(","),
    ].join("|");

    if (hash === World.lastSyncHash) return;
    World.lastSyncHash = hash;

    // 1. Écran du PC du bureau
    if (World.computerMesh && World.computerMesh.userData.updateScreen) {
      World.computerMesh.userData.updateScreen(
        state.completed + "/" + state.goal,
        state.statut,
        state.disponibilite,
        state.integrite,
        state.confidentialite,
      );
    }

    // 2. Baies de serveurs (Disponibilité / Intégrité / Confidentialité)
    const dispo = state.disponibilite;
    const integ = state.integrite;
    const conf = state.confidentialite;

    // Nombre de lames hors service lorsque la disponibilité chute
    const lamesEteintes = dispo > 60 ? 0 : dispo > 30 ? 2 : 4;

    World.serverRacks.forEach(function (rack, rIdx) {
      const leds = rack.userData.leds;
      const beaconMat = rack.userData.beaconMat;

      leds.forEach(function (led) {
        // Disponibilité : certaines lames s'éteignent ou passent orange/rouge
        if (led.bladeIndex < lamesEteintes && (rIdx + led.bladeIndex) % 2 === 0) {
          led.mat.color.setHex(0x111827); // éteint
          return;
        }
        if (led.ledIndex === 0) {
          // Voyant gauche : disponibilité / santé générale
          if (dispo <= 30) led.mat.color.setHex(0xef4444);
          else if (dispo <= 60) led.mat.color.setHex(0xf59e0b);
          else led.mat.color.setHex(0x22c55e);
        } else {
          // Voyant droit : intégrité des données
          if (integ <= 30) led.mat.color.setHex(0xef4444);
          else if (integ <= 60) led.mat.color.setHex(0xf59e0b);
          else led.mat.color.setHex(0x22d3ee);
        }
      });

      // Bandeau supérieur : confidentialité / alerte sécurité
      if (conf <= 30) beaconMat.color.setHex(0xef4444);
      else if (conf <= 60) beaconMat.color.setHex(0xf59e0b);
      else beaconMat.color.setHex(0x22d3ee);
    });

    // 3. Boutique physique : mise à jour des étiquettes et de l'aspect des produits
    Object.keys(World.shopProducts).forEach(function (id) {
      const item = World.shopProducts[id];
      const bought = state.protections.indexOf(id) !== -1;
      const canAfford = state.budget >= item.protection.prix;

      item.priceTag.userData.setBought(bought);
      if (bought) {
        item.statusMat.color.setHex(0x22c55e);
        item.prodMesh.scale.setScalar(1);
      } else if (canAfford && !state.decisionVerrouillee) {
        item.statusMat.color.setHex(0x22d3ee);
        item.prodMesh.scale.setScalar(1.0);
      } else {
        item.statusMat.color.setHex(0xf59e0b);
        item.prodMesh.scale.setScalar(1.0);
      }
    });
  };

  World.setFaultyRack = function (rackIndex) {
    World.faultyRackIndex = rackIndex;
    World.lastSyncHash = "";
  };

  World.update = function (dt, elapsed, state) {
    // Ouverture/fermeture douce des portes
    for (let i = 0; i < World.doors.length; i++) {
      const d = World.doors[i];
      if (d.open && d.angle > 1.17) d.collider.active = false;
      if (Math.abs(d.angle - d.targetAngle) > 0.005) {
        d.angle += (d.targetAngle - d.angle) * Math.min(1, dt * 10);
        d.pivot.rotation.y = d.angle;
      }
    }

    // Rotation des ventilateurs de la salle des serveurs
    const fanSpeed = state && state.disponibilite <= 30 ? 1.5 : 5.5;
    for (let f = 0; f < World.serverFans.length; f++) {
      World.serverFans[f].rotation.z += dt * fanSpeed;
    }

    // La pendule reste synchronisée sur le service, y compris pendant une pause.
    if (World.wallClock) {
      const minutes = 22 * 60 + 480 * Math.min(1, CD.EventManager.activeTime / CD.Nights.duration);
      World.wallClock.userData.hourPivot.rotation.z = (-minutes * Math.PI) / 360;
      World.wallClock.userData.minutePivot.rotation.z = (-minutes * Math.PI) / 30;
    }
    World.updateSmoke(elapsed);

    // Clignotement des voyants critiques ou d'une baie en panne (Server Repair)
    const blink = Math.sin(elapsed * 7) > 0;
    for (let r = 0; r < World.serverRacks.length; r++) {
      const rack = World.serverRacks[r];
      const beacon = rack.userData.beaconMat;
      if (r === World.faultyRackIndex) {
        beacon.color.setHex(blink ? 0xef4444 : 0x3b0707);
        const leds = rack.userData.leds;
        for (let l = 0; l < leds.length; l++) {
          leds[l].mat.color.setHex(blink ? 0xef4444 : 0x111827);
        }
      } else if (state && state.confidentialite <= 60) {
        if (state.confidentialite <= 30) {
          beacon.color.setHex(blink ? 0xef4444 : 0x450a0a);
        } else {
          beacon.color.setHex(blink ? 0xf59e0b : 0x451a03);
        }
      }
    }
  };

  CD.World = World;
})(window);
