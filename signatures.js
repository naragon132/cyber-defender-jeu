// Entrée dans les trois premières alcôves à l'est, puis impulsion sur le gardien.
() => {
  const { Player: p, Realm: r, Camera: c } = CD;
  c.lock = () => {};
  document.querySelector("#btn-nouvelle-partie").click();
  window.frame(100);
  const forest = CD.World.scene.getObjectByName("Forêt des Cendres");
  for (const [x, z, visible] of [
    [0, 0, false],
    [-7, 1, true],
    [1, -19, true],
    [-22, -32, true],
    [8, -6, false],
  ]) {
    p.pos.set(x, 0, z);
    CD.Wilds.draw(true, 1);
    if (forest.visible !== visible) throw new Error("Visibilité de la forêt en " + x + "," + z);
  }
  const s = CD.EventManager.currentState;
  CD.Wilds.racks.forEach((o) => {
    o.stage = 4;
    o.cuts = 3;
  });
  s.forestCount = 3;
  s.realm.arrived = s.realm.entered = s.realm.inside = true;
  s.realm.cleared = 9;
  s.realm.secret = [0, 1, 2, 3, 4, 5];
  s.realm.cut = [0, 1, 2, 3, 4, 5];
  let time = 100;
  for (const [j, name] of ["Bastion", "Sonde", "Mue"].entries()) {
    r.reset(s);
    p.pos.set(170.95, 0, -(50 + 16 * j));
    c.reset(p.pos.x, p.pos.z, -Math.PI / 2, 0);
    CD.Direction.skip();
    r.tick(0.05);
    window.frame((time += 30));
    function visiblePhase() {
      let result = null;
      CD.World.scene.traverseVisible((o) => {
        if (o.name === name && o.parent.position.x > 0 && o.userData.phase) result = o.userData.phase;
      });
      return result;
    }
    if (visiblePhase() !== "attaque") throw new Error(name + " en approche " + visiblePhase());
    r.power("KeyL");
    r.tick(0.05);
    window.frame((time += 30));
    if (visiblePhase() !== "rupture") throw new Error(name + " après éclair " + visiblePhase());
  }
  return "OK · visibilité de la forêt, Bastion, Sonde et Mue, attaque et rupture par éclair";
};
