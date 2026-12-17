(function (CD) {
  "use strict";
  const skins = [
    ["Marine", 0x1b365d, 0x202630, 0x22d3ee],
    ["Volt", 0x315142, 0x111f20, 0xb3ff48],
    ["Nova", 0x713b97, 0x251c3c, 0xf397ff],
    ["Secours", 0xd05326, 0x272838, 0xffcf70],
    ["Polaire", 0xb2c6d4, 0x272c39, 0x3e92ff],
    ["Terrain", 0x6a6541, 0x403325, 0xf2a463],
    ["Orbite", 0x436486, 0x293d53, 0x83ffda],
    ["Encore", 0x7d284f, 0x2a142a, 0xffbb4f],
    ["Pulsar", 0xfc7958, 0x212034, 0x83ffea],
    ["Nocturne", 0x192132, 0x121623, 0xc581ff],
    ["Sentinelle", 0x5e6638, 0x312c29, 0xffe6a3],
    ["Balise", 0xe8a948, 0x272528, 0xffffc9],
    ["Nacre", 0xefe9de, 0x163045, 0x55ffdb],
    ["Corbeau", 0x282035, 0x151122, 0xb7a3ff],
    ["Régent", 0x681b32, 0x302339, 0xffcb6d],
  ];
  let equipSkin;
  const owned = new Set([0, 1, 2, 3, 4, 5, 6, 7, 11, 12]);
  const unlockKey = "cd.wardrobe.unlocked";
  try {
    for (const n of JSON.parse(localStorage.getItem(unlockKey) || "[]"))
      if (Number.isInteger(n) && skins[n]) owned.add(n);
  } catch {}
  function unlock(n) {
    owned.add(n);
    const b = document.querySelectorAll("#skins button")[n];
    if (b) {
      b.disabled = false;
      b.title = "Équiper";
      b.classList.remove("locked");
    }
    try {
      localStorage.setItem(unlockKey, JSON.stringify([...owned]));
    } catch {}
  }
  function costume(mesh) {
    const p = mesh.userData.parts;
    const groups = [];
    const trim = mesh.userData.uniform[2],
      cloth = mesh.userData.uniform[0];
    const black = new THREE.MeshStandardMaterial({ color: 0x151927 });
    function detail(i, parent, x, y, z, w, h, d, m, rz = 0) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      o.rotation.z = rz;
      parent.add(o);
      groups.push([i, o]);
    }
    const t = p.torsoGroup,
      h = p.headGroup;
    for (const side of [-1, 1]) {
      const arm = side === 1 ? p.rightArm.shoulder : p.leftArm.shoulder;
      detail(6, t, side * 0.123, 0.245, 0.131, 0.035, 0.43, 0.018, black, side * 0.09);
      detail(6, t, side * 0.118, 0.185, 0.146, 0.069, 0.055, 0.028, trim);
      detail(7, t, side * 0.074, 0.324, 0.136, 0.043, 0.33, 0.021, trim, -side * 0.37);
      detail(7, arm, 0, 0.006, 0, 0.146, 0.064, 0.172, trim);
      detail(7, h, 0.054 * side, 0.184, 0.128, 0.099, 0.063, 0.022, black, 0.13 * side);
      detail(8, arm, 0, -0.013, 0, 0.146, 0.118, 0.15, black);
      detail(8, arm, 0, 0.044, 0, 0.154, 0.032, 0.154, trim);
      detail(9, h, side * 0.122, 0.232, 0, 0.055, 0.27, 0.273, cloth);
      detail(9, t, side * 0.16, 0.35, -0.137, 0.105, 0.52, 0.094, cloth);
      detail(10, t, side * 0.105, 0.203, 0.151, 0.166, 0.126, 0.082, black);
      detail(10, t, side * 0.105, 0.239, 0.199, 0.09, 0.021, 0.017, trim);
    }
    const leather = new THREE.MeshStandardMaterial({ color: 0x402c29 }),
      metal = new THREE.MeshStandardMaterial({ color: 0x928689, metalness: 0.25 });
    for (const n of [-1, 1]) {
      const arm = n === 1 ? p.rightArm.shoulder : p.leftArm.shoulder;
      detail(11, t, 0.113 * n, 0.24, 0.135, 0.041, 0.44, 0.026, trim);
      detail(11, arm, 0, -0.041, 0, 0.165, 0.087, 0.174, trim);
      detail(12, h, n * 0.137, 0.176, 0.024, 0.077, 0.194, 0.176, cloth);
      detail(12, t, n * 0.12, 0.34, 0.147, 0.175, 0.057, 0.032, trim, 0.18 * n);
      detail(13, arm, 0, 0.036, 0, 0.227, 0.117, 0.211, black, n * 0.24);
      detail(13, h, 0.078 * n, 0.201, 0.145, 0.096, 0.025, 0.073, trim, -n * 0.3);
      detail(13, h, 0.121 * n, 0.343, -0.006, 0.061, 0.243, 0.082, black, -n * 0.42);
      detail(14, arm, 0, 0.052, 0, 0.223, 0.118, 0.254, trim, 0.23 * n);
      detail(14, t, n * 0.107, 0.316, 0.145, 0.025, 0.345, 0.033, trim, n * 0.55);
      detail(14, h, n * 0.119, 0.354, -0.032, 0.053, 0.17, 0.13, trim, -n * 0.23);
    }
    detail(11, t, 0, 0.082, 0.14, 0.4, 0.092, 0.032, leather);
    detail(11, h, 0, 0.322, 0, 0.313, 0.126, 0.31, cloth);
    detail(11, h, 0, 0.28, 0.085, 0.37, 0.036, 0.246, black);
    detail(11, h, 0, 0.345, 0.166, 0.101, 0.058, 0.032, trim);
    detail(12, h, 0, 0.214, 0.143, 0.272, 0.123, 0.062, black);
    detail(12, h, 0, 0.215, 0.178, 0.227, 0.023, 0.02, trim);
    detail(12, t, 0, 0.211, 0.157, 0.081, 0.166, 0.041, metal);
    detail(13, h, 0, 0.211, 0.134, 0.267, 0.121, 0.071, black);
    detail(13, h, 0, 0.126, 0.178, 0.102, 0.136, 0.14, metal);
    detail(13, t, 0, 0.073, -0.193, 0.455, 0.751, 0.05, cloth);
    detail(14, t, 0, 0.073, -0.194, 0.462, 0.814, 0.042, cloth);
    detail(14, h, 0, 0.302, 0.042, 0.301, 0.073, 0.29, trim);
    detail(14, h, 0, 0.394, 0.153, 0.061, 0.15, 0.057, trim);
    detail(6, t, 0, 0.31, -0.17, 0.31, 0.43, 0.132, cloth);
    detail(6, h, 0, 0.316, 0.012, 0.27, 0.086, 0.26, black);
    detail(7, t, 0, 0.065, 0.129, 0.406, 0.054, 0.03, black);
    detail(8, h, 0, 0.184, 0.118, 0.235, 0.061, 0.036, trim);
    detail(8, t, 0, 0.258, 0.141, 0.405, 0.042, 0.014, black, -0.34);
    detail(9, h, 0, 0.366, 0, 0.298, 0.092, 0.294, cloth);
    detail(9, h, 0, 0.113, 0.123, 0.23, 0.09, 0.047, black);
    detail(9, h, 0, 0.15, 0.149, 0.209, 0.017, 0.007, trim);
    detail(10, t, 0, 0.429, 0.117, 0.417, 0.093, 0.092, cloth);
    detail(10, h, 0, 0.272, 0.059, 0.316, 0.044, 0.33, black);
    return groups;
  }
  const key = "cyber-defender.uniform.v1";
  let skin = 0,
    favorite = 0,
    age = 0,
    gesture = -1,
    previewAge = 3;
  let studio, fill, portrait, renderer, stage, lens;
  const third = new THREE.PerspectiveCamera(54, 1, 0.04, 65);
  const player = CD.Player;
  const duration = 2.6;
  let gear = 0,
    angle = -18,
    returning = 0;
  const from = new THREE.PerspectiveCamera(),
    home = new THREE.Vector3(),
    facing = new THREE.Quaternion();
  function accessories(mesh) {
    const head = mesh.userData.parts.headGroup;
    const groups = [null, new THREE.Group(), new THREE.Group(), new THREE.Group()];
    const trim = mesh.userData.uniform[2],
      cloth = mesh.userData.uniform[0];
    const black = new THREE.MeshStandardMaterial({ color: 0x101622 });
    function detail(i, x, y, z, w, h, d, m) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      groups[i].add(o);
    }
    for (const side of [-1, 1]) {
      detail(1, 0.125 * side, 0.211, 0, 0.045, 0.147, 0.105, black);
      detail(1, 0.148 * side, 0.195, 0, 0.008, 0.072, 0.062, trim);
      detail(1, 0.128 * side, 0.298, 0, 0.018, 0.11, 0.056, black);
      detail(2, 0.115 * side, 0.178, 0, 0.02, 0.025, 0.23, black);
    }
    detail(1, 0, 0.35, 0, 0.265, 0.022, 0.055, black);
    detail(1, 0.126, 0.132, 0.086, 0.016, 0.018, 0.17, black);
    detail(1, 0.078, 0.132, 0.172, 0.11, 0.022, 0.024, black);
    detail(2, 0, 0.18, 0.12, 0.246, 0.078, 0.024, black);
    detail(2, 0, 0.19, 0.134, 0.227, 0.015, 0.006, trim);
    detail(3, 0, 0.322, 0, 0.26, 0.108, 0.27, cloth);
    detail(3, 0, 0.28, 0.136, 0.26, 0.026, 0.153, cloth);
    detail(3, 0, 0.326, 0.137, 0.075, 0.025, 0.013, trim);
    head.add(...groups.slice(1));
    return () => groups.slice(1).forEach((group, i) => (group.visible = i + 1 === gear));
  }
  function paint(mesh, index) {
    if (index >= 6 && !mesh.userData.extras) mesh.userData.extras = costume(mesh);
    mesh.userData.extras?.forEach(([n, obj]) => (obj.visible = n === index));
    mesh.userData.uniform.forEach((mat, i) => mat.color.setHex(skins[index][i + 1]));
  }
  function attachRadio(mesh) {
    const radio = new THREE.Group();
    for (const [w, h, d, x, y, z, color] of [
      [0.071, 0.157, 0.046, 0, -0.27, 0.048, 0x151f29],
      [0.014, 0.094, 0.014, 0.022, -0.154, 0.047, 0x10121a],
      [0.046, 0.031, 0.006, 0, -0.236, 0.074, 0x5debea],
    ]) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
      o.position.set(x, y, z);
      radio.add(o);
    }
    mesh.userData.parts.rightArm.elbow.add(radio);
    radio.visible = false;
    mesh.userData.radio = radio;
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify([skin, favorite, gear, angle]));
    } catch {}
  }
  function pose(mesh, id, t) {
    const p = mesh.userData.parts;
    const k = Math.max(0, Math.min(1, t * 5, (duration - t) * 5));
    const wave = Math.sin(t * 9) * k;
    const a = p.leftArm,
      b = p.rightArm;
    p.torsoGroup.rotation.z = id === 2 ? wave * 0.21 : 0;
    p.torsoGroup.rotation.y = id === 2 ? Math.sin(t * 5) * k * 0.36 : 0;
    p.headGroup.rotation.x = id === 0 ? wave * 0.1 : 0;
    a.shoulder.rotation.set(0, 0, id === 0 ? 0 : -2.35 * k + wave * 0.32);
    b.shoulder.rotation.set(0, 0, id === 0 ? 2.65 * k + wave * 0.33 : 2.35 * k + wave * 0.32);
    a.elbow.rotation.set(id === 2 ? -1.3 * k : 0, 0, 0);
    b.elbow.rotation.set(id === 2 ? -1.3 * k : 0, 0, 0);
    mesh.userData.radio.visible = id === 3 && k > 0.1;
    if (id === 3) {
      a.shoulder.rotation.z = 0;
      b.shoulder.rotation.set(-1.32 * k, 0, -0.27 * k);
      b.elbow.rotation.set(-2.26 * k, 0, -0.32 * k);
      p.headGroup.rotation.z = -0.16 * k;
    } else p.headGroup.rotation.z = 0;
    p.torsoGroup.rotation.x = 0;
    if (id === 4) {
      const bow = k * Math.sin(Math.min(1, t / duration) * Math.PI);
      p.torsoGroup.rotation.x = 0.74 * bow;
      p.headGroup.rotation.x = 0.28 * bow;
      a.shoulder.rotation.set(0.44 * k, 0, 0.1 * k);
      b.shoulder.rotation.set(-1.18 * k, 0, 0.46 * k);
      b.elbow.rotation.set(-1.09 * k, 0, 0.93 * k);
    } else if (id === 5) {
      const punch = Math.sin(11 * t);
      p.torsoGroup.rotation.y = 0.34 * punch * k;
      for (const [arm, n] of [
        [a, 1],
        [b, -1],
      ]) {
        const reach = Math.max(0, punch * n);
        arm.shoulder.rotation.set((-1.12 - 0.53 * reach) * k, 0, -0.24 * n * k);
        arm.elbow.rotation.set(-1.68 * (1 - reach) * k, 0, 0);
      }
    }
    p.leftLeg.rotation.x = id === 2 ? wave * 0.35 : 0;
    p.rightLeg.rotation.x = -p.leftLeg.rotation.x;
  }
  function init() {
    fill = new THREE.PointLight(0xfff4e3, 1.9, 5, 1.2);
    fill.intensity = 0;
    player.mesh.parent.add(fill);
    const select = document.getElementById("gesture");
    const list = document.getElementById("skins");
    try {
      const [s, f, g, r] = JSON.parse(localStorage.getItem(key) || "[]");
      if (Number.isInteger(s) && owned.has(s)) skin = s;
      if ([0, 1, 2, 3, 4, 5].includes(f)) favorite = f;
      if ([0, 1, 2, 3].includes(g)) gear = g;
      if (Number.isFinite(r)) angle = r;
    } catch {}
    stage = new THREE.Scene();
    portrait = CD.Models.createTechnician();
    lens = new THREE.PerspectiveCamera(36, 1, 0.05, 12);
    lens.position.set(0, 1.3, 3.55);
    lens.lookAt(0, 0.96, 0);
    renderer = new THREE.WebGLRenderer({
      canvas: document.getElementById("portrait"),
      alpha: true,
      antialias: true,
    });
    const light = new THREE.DirectionalLight(0xfff4df, 0.8);
    light.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight(0x42dfff, 2);
    rim.position.set(-2, 2, -2);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.665, 64),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    ring.rotation.x = -Math.PI / 2;
    stage.add(portrait, light, rim, ring, new THREE.HemisphereLight(0xffffff, 0x8195cc, 0.72));
    studio = CD.Locker.init(stage, portrait, lens, renderer);
    function choose(i) {
      skin = i;
      document.getElementById("costume").textContent = skins[i][0] + "  /  " + String(i + 1).padStart(2, "0");
      paint(player.mesh, i);
      paint(portrait, i);
      Array.from(list.children).forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    }
    equipSkin = (i) => {
      if (owned.has(i)) {
        choose(i);
        save();
      }
    };
    skins.forEach(([name, , , accent], i) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.className = "bouton";
      b.style.setProperty("--sample", "#" + accent.toString(16).padStart(6, "0"));
      if (!owned.has(i)) {
        b.disabled = true;
        b.classList.add("locked");
        b.title =
          i === 13
            ? "Vaincre un gardien majeur"
            : i === 14
              ? "Rapporter le Graal"
              : i === 8
                ? "Atelier 24"
                : i === 9
                  ? "Marché de nuit"
                  : "Terminer trois interventions en une nuit";
      }
      b.onclick = () => {
        choose(i);
        save();
      };
      list.append(b);
    });
    const kit = document.getElementById("gear"),
      turn = document.getElementById("turn");
    attachRadio(player.mesh);
    attachRadio(portrait);
    const equip = [accessories(player.mesh), accessories(portrait)];
    kit.selectedIndex = gear;
    equip.forEach((fn) => fn());
    kit.onchange = () => {
      gear = kit.selectedIndex;
      equip.forEach((fn) => fn());
      save();
    };
    turn.value = angle;
    turn.oninput = () => {
      angle = Number(turn.value);
      save();
    };
    CD.Wardrobe.restore = (a, force = false) => {
      for (const n of a.owned) if (!owned.has(n)) unlock(n);
      let existing = false;
      try {
        existing = !!localStorage.getItem(key);
      } catch {}
      if (!force && existing) return;
      [skin, favorite, gear, angle] = a.choice;
      choose(skin);
      select.selectedIndex = favorite;
      kit.selectedIndex = gear;
      turn.value = angle;
      equip.forEach((fn) => fn());
      save();
    };
    choose(skin);
    select.selectedIndex = favorite;
    select.onchange = () => {
      favorite = select.selectedIndex;
      save();
      previewAge = 0;
    };
    document.getElementById("preview").onclick = () => {
      previewAge = 0;
    };
  }
  function preview(dt, time) {
    if (document.getElementById("ecran-accueil").hidden) return;
    previewAge += dt;
    portrait.rotation.y = (angle * Math.PI) / 180 + 0.045 * Math.sin(time * 1.35);
    pose(portrait, favorite, previewAge);
    studio(time);
    renderer.render(stage, lens);
  }
  // Chercher une vue dégagée autour du joueur sans modifier le rig FPS.
  function frame() {
    const { x, z } = player.pos;
    let best = 0,
      angle = 0;
    for (let i = 0; i < 16; i++) {
      const a = CD.Camera.yaw + Math.PI + (i * Math.PI) / 8;
      let d = 0.15;
      for (; d < 2.6; d += 0.08) {
        const u = x + d * Math.sin(a),
          v = z + d * Math.cos(a);
        if (
          (CD.Realm.inside ? CD.Realm.colliders : CD.World.colliders).some(
            (c) => c.active && u > c.minX - 0.1 && u < c.maxX + 0.1 && v > c.minZ - 0.1 && v < c.maxZ + 0.1,
          )
        )
          break;
      }
      if (d > best) {
        best = d;
        angle = a;
      }
      if (best >= 2.6) break;
    }
    const zone = player.getZoneName();
    player.mesh.position.y =
      zone === "Data Cafe" || (zone === "Rue extérieure" && Math.abs(z) > 3.6) ? 0.09 : 0;
    player.mesh.rotation.y = angle;
    third.position.set(x + (best - 0.1) * Math.sin(angle), 1.25, z + (best - 0.1) * Math.cos(angle));
    fill.position.copy(third.position);
    fill.position.y = 2.1;
    fill.intensity = 1.1;
    third.lookAt(x, 0.96, z);
    third.fov = Math.max(54, Math.min(105, (Math.atan(1.23 / Math.max(0.1, best - 0.25)) * 360) / Math.PI));
  }
  function stop(smooth = false) {
    if (gesture < 0) return;
    if (smooth && !returning) {
      returning = 0.21;
      from.position.copy(third.position);
      from.quaternion.copy(third.quaternion);
      from.fov = third.fov;
      return;
    }
    returning = 0;
    gesture = -1;
    fill.intensity = 0;
    pose(player.mesh, 0, 0);
    player.mesh.userData.parts.headGroup.visible = false;
    player.syncMesh();
    CD.Camera.setFpsActive(player.enabled);
    document.body.classList.remove("gesture");
  }
  function start(code) {
    if (gesture >= 0) return stop(true);
    gesture = code === "KeyG" ? favorite : Number(code.slice(-1)) - 1;
    age = 0;
    player.interactTimer = 0;
    CD.Camera.setFpsActive(false);
    player.mesh.userData.parts.headGroup.visible = true;
    CD.Interactions.currentTarget = null;
    document.body.classList.add("gesture");
    frame();
  }
  function update(dt) {
    if (gesture < 0) return;
    age += dt;
    const k = player.keys;
    if (!player.enabled) return stop();
    if (!returning && (k.forward || k.backward || k.left || k.right || age >= duration - 0.21)) stop(true);
    if (returning) {
      returning -= dt;
      if (returning <= 0) return stop();
      const f = 1 - returning / 0.21,
        ease = f * f * (3 - 2 * f);
      CD.Camera.camera.getWorldPosition(home);
      CD.Camera.camera.getWorldQuaternion(facing);
      third.position.lerpVectors(from.position, home, ease);
      third.fov = THREE.MathUtils.lerp(from.fov, CD.Camera.camera.fov, ease);
      third.quaternion.slerpQuaternions(from.quaternion, facing, ease);
      if (f > 0.47) player.mesh.visible = false;
    }
    third.aspect = innerWidth / innerHeight;
    third.updateProjectionMatrix();
    pose(player.mesh, gesture, age);
  }
  CD.Wardrobe = {
    init,
    preview,
    start,
    snapshot: () => ({ owned: [...owned], choice: [skin, favorite, gear, angle] }),
    stop,
    update,
    paint,
    owns: (i) => owned.has(i),
    unlock,
    equip: (i) => equipSkin(i),
    get camera() {
      return gesture < 0 ? null : third;
    },
  };
})(window.CD);
