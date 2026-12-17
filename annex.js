(function (CD) {
  "use strict";
  const staff = [];
  const targets = [];
  function box(scene, x, y, z, w, h, d, color, lit = false) {
    const Mat = lit ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new Mat({ color }));
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }
  function sign(scene, text, sub, x, y, z, width, color = "#22d3ee", reverse = false) {
    const m = CD.Models.createSignboard(text, sub, "#091526", color, color);
    m.scale.setScalar(width / 3.6);
    m.position.set(x, y, z);
    if (reverse) m.rotation.y = Math.PI;
    scene.add(m);
    return m;
  }
  function office(scene, wall, collider, floor, material, ceil) {
    wall(scene, 6, 1.5, 1.88, 4, 3, 0.18, material, true);
    wall(scene, 12, 1.5, 1.88, 4, 3, 0.18, material, true);
    wall(scene, 9, 2.73, 1.88, 2, 0.54, 0.18, material, false, true);
    wall(scene, 9, -0.055, 4.9, 10, 0.1, 6.2, floor, false, true);
    wall(scene, 9, 3.05, 4.9, 10, 0.1, 6.2, ceil, false, true);
    wall(scene, 9, 1.5, 7.95, 10, 3, 0.16, material, true);
    for (const x of [4.1, 13.9]) wall(scene, x, 1.5, 4.9, 0.18, 3, 6.2, material, true);
    for (const x of [8, 10]) box(scene, x, 1.23, 1.77, 0.045, 2.46, 0.04, 0x22d3ee, true);
    sign(scene, "OFFICE", "ASSISTANCE   /   03", 9, 2.7, 1.765, 1.85, undefined, true);
    const light = new THREE.PointLight(0xffe6cd, 1.65, 10, 1.3);
    light.position.set(9, 2.7, 4.8);
    scene.add(light);
    CD.Field.jobs.forEach((job, i) => {
      const { name } = job;
      const x = 6 + i * 3;
      box(scene, x, 2.97, 5, 1.8, 0.05, 0.42, 0xd7faff, true);
      box(scene, x, 0.012, 5.9, 2.65, 0.018, 2.8, 0x142440);
      const desk = CD.Models.createDesk(),
        pc = CD.Models.createComputer();
      desk.position.set(x, 0, 6.1);
      pc.position.set(x + 0.46, 0.78, 6.12);
      scene.add(desk, pc);
      collider(x - 1.07, x + 1.07, 5.6, 6.62);
      const bot = CD.Models.createTechnician();
      CD.Wardrobe.paint(bot, i + 1);
      bot.rotation.y = Math.PI;
      bot.position.set(x - 0.45, 0, 6.99);
      scene.add(bot);
      collider(x - 0.8, x - 0.1, 6.67, 7.3);
      const marker = sign(
        scene,
        "!  " + name.toUpperCase(),
        "SUPPORT",
        x - 0.45,
        2.29,
        6.95,
        1.45,
        "#ffbf45",
        true,
      );
      job.face = [x - 0.45, 1.63, 6.99];
      const hit = box(scene, x - 0.45, 1.5, 6.9, 1.12, 2, 0.56, 0);
      hit.visible = false;
      const item = { bot, marker, job };
      staff.push(item);
      targets.push({
        id: "support_" + i,
        nom: name,
        mesh: hit,
        distanceMax: 3,
        getInfo: () => ({ prompt: "[E] Parler", badge: job.done ? "Résolu" : "Mineure" }),
        onInteract() {
          CD.Field.speak(job);
        },
      });
      let a = x + 0.46,
        z = 6.12,
        h = 1.13;
      if (i === 0) {
        a = x + 0.04;
        z = 5.84;
        h = 0.94;
        box(scene, a, 0.83, z, 0.37, 0.09, 0.21, 0x111823);
        for (const side of [-1, 1]) box(scene, a + side * 0.145, 0.975, z + 0.06, 0.02, 0.28, 0.02, 0x101822);
      }
      if (i === 1) {
        a = 12.92;
        z = 3.36;
        h = 1.08;
        box(scene, a, 0.38, z, 1.15, 0.76, 0.95, 0x35475d);
        collider(a - 0.58, a + 0.58, z - 0.48, z + 0.48);
        box(scene, a, 0.995, z, 0.88, 0.47, 0.69, 0xb5c4c7);
        box(scene, a, 1.26, z, 0.92, 0.07, 0.72, 0x172636);
        box(scene, a, 1.04, z - 0.35, 0.65, 0.13, 0.025, 0x111723);
        item.sheet = box(scene, a, 0.99, z - 0.45, 0.47, 0.013, 0.26, 0xffffff);
      }
      const device = box(scene, a, h, z, i === 0 ? 0.41 : 0.86, i === 0 ? 0.42 : 0.72, 0.57, 0);
      device.visible = false;
      item.lamp = box(
        scene,
        a,
        h + 0.03,
        z - (i === 1 ? 0.37 : i === 0 ? 0.12 : 0.11),
        0.18,
        0.042,
        0.03,
        0xff8844,
        true,
      );
      item.flag = sign(scene, job.device.toUpperCase(), "[ E ]", a, h + 0.58, z, 1.15, "#61ffdc", true);
      targets.push({
        id: "device_" + i,
        nom: job.device,
        mesh: device,
        distanceMax: 2.55,
        getInfo: () => ({
          prompt: job.done ? "Opérationnel" : job.asked ? "[E] Intervenir" : "[E] Examiner",
          badge: job.asked && !job.done ? "+50 € · 25 XP" : "",
        }),
        onInteract: () => CD.Field.task(i),
      });
    });
  }
  function update(t) {
    staff.forEach(({ bot, marker, flag, lamp, sheet, job }, i) => {
      marker.visible = !job.done && !CD.Field.focus;
      flag.visible = job.asked && !job.done && !CD.Field.focus;
      lamp.material.color.setHex(job.done ? 0x3dff93 : Math.sin(t * 5) > 0 ? 0xff7840 : 0xa32314);
      if (sheet) sheet.visible = job.stage < 2 || job.done;
      marker.position.y = 2.3 + 0.045 * Math.sin(t * 3 + i);
      const arm = bot.userData.parts.rightArm;
      arm.shoulder.rotation.z = job.done ? 0 : 2.7 + 0.2 * Math.sin(t * 5 + i);
      arm.elbow.rotation.x = job.done ? 0 : -0.29;
      bot.userData.parts.headGroup.rotation.x = CD.Field.focus === job.face ? 0.07 * Math.sin(t * 6) : 0;
    });
  }
  CD.Annex = {
    office,
    bind() {
      targets.forEach((item) => CD.Interactions.register(item));
    },
    update,
    reset() {
      update(0);
    },
  };
})(window.CD);
