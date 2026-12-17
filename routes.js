// Parcours continu à vitesse de marche. Utilise les collisions et le viseur du jeu.
() => {
  const { Player: p, World: world, Interactions: hit, Camera: cam } = CD;
  let time = 100000;
  function tick(n = 1) {
    while (n--) {
      world.scene.updateMatrixWorld(true);
      window.frame((time += 25));
    }
  }
  function check(ok, why) {
    if (!ok)
      throw Error(
        why +
          " @ " +
          p.pos
            .toArray()
            .map((n) => n.toFixed(2))
            .join(","),
      );
  }
  function walk(x, z) {
    const dx = x - p.pos.x,
      dz = z - p.pos.z;
    cam.reset(p.pos.x, p.pos.z, Math.atan2(-dx, -dz), 0);
    p.keys.forward = true;
    tick(Math.round(Math.hypot(dx, dz) / 0.095));
    p.clearKeys();
    check(Math.hypot(p.pos.x - x, p.pos.z - z) < 0.15, "passage vers " + x + "," + z);
  }
  function aim(id) {
    const t = hit.registry[id].mesh.getWorldPosition(new THREE.Vector3());
    const dx = t.x - p.pos.x,
      dz = t.z - p.pos.z;
    cam.reset(p.pos.x, p.pos.z, Math.atan2(-dx, -dz), Math.atan2(t.y - cam.eyeHeight, Math.hypot(dx, dz)));
    tick(2);
    check(hit.currentTarget?.id === id, "visée " + id + " reçue " + hit.currentTarget?.id);
  }
  function use(id) {
    aim(id);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", code: "KeyE" }));
    tick(9);
  }
  document.querySelector("#btn-nouvelle-partie").click();
  tick(3);
  walk(0, 0);
  walk(-2.6, 0);
  use("porte_ruelle");
  walk(-5.92, 0);
  walk(-7.93, 0.7);
  if (CD.Shift.market) aim("veilleur");
  walk(-7.3, 0);
  walk(-7.3, -12);
  walk(-7.3, -16.46);
  aim("relais_0");
  walk(-10, -16.46);
  walk(-10, -21.5);
  walk(-22.8, -21.5);
  walk(-22.8, -24.3);
  aim("relais_1");
  walk(-22.8, -21.5);
  walk(-12.5, -21.5);
  walk(-12.5, -37.4);
  aim("relais_2");
  walk(-12.5, -16.46);
  walk(-7.3, -16.46);
  walk(-7.3, 0);
  walk(0, 0);
  walk(2.6, 0);
  use("porte_bureau");
  walk(9, 0);
  use("porte_serveurs");
  walk(9, -4.8);
  aim("baie_serveur_2");
  walk(9, 0);
  walk(9, 4.7);
  for (const i of [1, 0, 2]) {
    walk(5.55 + i * 3, 4.7);
    use("support_" + i);
    check(CD.Field.open, "dialogue");
    CD.Field.close();
    if (i === 1) continue;
    aim("device_" + i);
  }
  walk(11.9, 3.8);
  aim("device_1");
  walk(9, 3.8);
  walk(9, 0);
  walk(12.7, 0);
  use("porte_sortie");
  walk(17.5, 0);
  walk(17.5, -4.3);
  use("porte_cafe");
  walk(17.5, -8.8);
  aim("arcade_1");
  walk(17.5, 0);
  walk(24.6, 0);
  walk(24.6, 4.2);
  use("porte_atelier");
  walk(24.6, 8.35);
  aim("vestiaire");
  aim("outillage");
  walk(24.6, 0);
  walk(32.75, 0);
  use("porte_boutique");
  walk(38, 0);
  walk(38, -2.14);
  aim("produit_parefeu");
  walk(38, 0);
  walk(40.61, 0);
  aim("vendeur_boutique");
  return "OK · forêt, Atelier 24, ruelle, serveurs, Office, rue, café, boutique, portes et visée";
};
