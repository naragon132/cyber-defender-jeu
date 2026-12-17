() => {
  const { Player: p, Realm: r, Camera: c, Field: f, EventManager: e, Interactions: hit } = CD;
  const $ = (sel) => document.querySelector(sel);
  const assert = (a, msg) => {
    if (!a) throw Error(msg + " · " + JSON.stringify([p.pos.x, p.pos.z, hit.currentTarget?.id]));
  };
  let stamp = 150;
  function frame(count = 1) {
    while (count--) window.frame((stamp += 50));
  }
  function press(code) {
    window.dispatchEvent(new KeyboardEvent("keydown", { code, key: code === "KeyE" ? "e" : code }));
  }
  function look(x, d, yaw = 0) {
    p.pos.set(x, 0, -d);
    c.reset(x, -d, yaw, 0);
    frame(2);
    CD.Direction.skip();
  }
  function walk(x, d) {
    const dx = x - p.pos.x,
      dz = d + p.pos.z;
    c.reset(p.pos.x, p.pos.z, Math.atan2(-dx, dz), 0);
    p.keys.forward = true;
    frame(Math.round(Math.hypot(dx, dz) / 0.19));
    p.clearKeys();
    assert(Math.hypot(x - p.pos.x, p.pos.z + d) < 0.2, "passage inaccessible");
  }
  function interact(id) {
    assert(hit.currentTarget?.id === id, "cible " + id);
    press("KeyE");
  }
  function choose(prefix) {
    const b = [...document.querySelectorAll("#field-content button")].find((o) =>
      o.textContent.startsWith(prefix),
    );
    assert(b && !b.disabled, "bouton " + prefix);
    b.click();
  }
  c.lock = () => {};
  $("#btn-nouvelle-partie").click();
  frame(3);
  const s = e.currentState,
    b = s.realm;
  CD.Wilds.racks.forEach((o) => {
    o.stage = 4;
    o.cuts = 3;
  });
  s.forestCount = 3;
  b.cleared = 9;
  b.arrived = b.entered = b.inside = true;
  r.reset(s);
  frame(3);
  look(160, 10.25, -Math.PI / 2);
  interact("veilleuse");
  choose("Voir");
  const budget = s.budget;
  s.budget = 0;
  f.close();
  interact("veilleuse");
  choose("Voir");
  assert(
    [...document.querySelectorAll("#field-content button")].slice(0, 4).every((b) => b.disabled),
    "achat à découvert",
  );
  f.close();
  s.budget = budget;
  interact("veilleuse");
  choose("Voir");
  for (const item of CD.Trader.stock) choose(item[1]);
  assert(b.gear.length === 4 && s.budget === budget - 460, "équipement permanent");
  choose("Retour");
  frame(2);
  assert(p.getZoneName() === "Sanctuaire du Graal", "téléportation");
  // Combat, danger, pause, coups enchaînés, retour au seuil.
  look(171.5, 50, -Math.PI / 2);
  press("KeyJ");
  frame(4);
  assert(b.banished.includes(1), "gardien banni");
  const bonus = s.budget;
  press("KeyJ");
  frame(6);
  assert(s.budget === bonus, "gardien déjà banni");
  press("KeyP");
  frame(3);
  assert(!r.combat.swinging, "pause pendant une attaque");
  press("KeyP");
  frame(2);
  look(160, 48);
  frame(170);
  press("KeyC");
  press("KeyX");
  for (let i = 0; i < 9; i++) {
    const a = 46 + 16 * i;
    // Positionnement dans le vestibule de la salle testée. Les portails principaux sont couverts par campaign.js.
    for (const n of [-1, 1]) {
      const id = i * 2 + Number(n > 0);
      look(160, a + 4);
      frame(170);
      press("KeyC");
      press("KeyX");
      walk(160 + n * 6.4, a + 4);
      if (id % 3 === 1 || id === 0) {
        press("KeyJ");
        frame(4);
        assert(b.cut.includes(id), "ronces " + id);
      }
      if (i % 3 === Number(n > 0)) {
        walk(160 + n * 8.6, a + 4);
        frame(2);
        interact("secret" + i);
        assert(b.secret.includes(i), "fissure " + i);
      }
      walk(160 + n * 14.75, a + 4);
      frame(2);
      interact("archive" + id);
      assert(b.loot.includes(id), "fragment " + id);
      const money = s.budget;
      press("KeyE");
      assert(s.budget === money, "double prime");
      if (CD.Vaults.side(i) !== n) continue;
      press("KeyF");
      walk(160 + n * 14, a + 4);
      walk(160 + n * 14, a + 11.68);
      walk(160 + n * 10.6, a + 11.68);
      frame(2);
      assert(p.getZoneName() === CD.Vaults.titles[i], "chambre " + i);
      interact("mirror" + i);
      const words = [...document.querySelectorAll(".runes span")].map((x) => x.textContent).reverse();
      assert(words.length === 3 + Math.floor(i / 3), "runes");
      for (const word of words) choose(word);
      assert(b.vaults.includes(i), "miroir " + i);
      if (i === 8) {
        choose("Rejoindre");
        frame(2);
        assert(p.getZoneName() === "Relais de la Veilleuse", "liaison");
      } else f.close();
    }
  }
  assert(b.loot.length === 18 && b.secret.length === 6 && b.vaults.length === 9, "toutes les branches");
  assert(CD.Save.write(), "enregistrement des branches");
  return "OK · 18 ailes parcourues, 6 passages, 9 miroirs, 4 achats, gardien, coup interrompu et primes uniques";
};
