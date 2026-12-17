// Les fonctions sont recréées après chaque rechargement de page par run.py.
() => {
  const {
    EventManager: e,
    Player: p,
    Interactions: i,
    Shift: q,
    Nights: n,
    Wilds: w,
    Field: f,
    Realm: r,
    Camera: cam,
  } = CD;
  cam.lock = () => {};
  let time = 50;
  const $ = (s) => document.querySelector(s),
    s = () => e.currentState;
  function assert(ok, msg) {
    if (!ok)
      throw Error(
        msg +
          " @ " +
          p.pos
            .toArray()
            .map((a) => a.toFixed(2))
            .join(","),
      );
  }
  function step(count = 1) {
    while (count--) {
      CD.World.scene.updateMatrixWorld(true);
      window.frame((time += 50));
    }
  }
  function use(id) {
    i.registry[id].onInteract();
  }
  function button(value) {
    const b = [...document.querySelectorAll("#field-content button")].find((b) =>
      b.textContent.includes(value),
    );
    assert(b && !b.disabled, "choix " + value);
    b.click();
  }
  function key(code) {
    window.dispatchEvent(new KeyboardEvent("keydown", { code, key: code === "KeyE" ? "e" : code }));
  }
  function go(x, d, yaw = 0, pitch = 0) {
    p.pos.set(x, 0, -d);
    cam.reset(x, -d, yaw, pitch);
    step(2);
  }
  function start() {
    $("#btn-nouvelle-partie").click();
    step(2);
  }
  function resume() {
    assert(!$("#resume").hidden, "continuer visible");
    $("#resume").click();
    step(2);
    assert(s(), "partie en cours");
  }
  function rack(j) {
    const target = () => use("relais_" + j),
      rail = w.racks[j];
    while (q.tool !== 0) q.nextTool();
    target();
    q.nextTool();
    for (let x = 0; x < 3 && rail.stage === 1; x++) target();
    q.nextTool();
    target();
    for (let k = 0; k < rail.watts / 6; k++) button("+ 6 V");
    q.nextTool();
    target();
    button(rail.options[rail.correct]);
    step(2);
    assert(rail.stage === 4, "activation du relais");
  }
  function prepare() {
    start();
    // La panne de composant sera déclenchée explicitement après la visite.
    e.nextServerRepairAt = 1100;
    e.activeTime = 85;
    step();
    q.shop(false, "tools");
    button("Lame carbure");
    f.close();
    use("support_1");
    f.close();
    use("device_1");
    button("Ouvrir");
    f.close();
    s().stock.hdd = 1;
    s().protections.push("parefeu");
    rack(0);
    CD.World.toggleDoor("porte_ruelle");
    go(-7.3, 12);
    assert(CD.Direction.seen.has("Forêt des Cendres"), "découverte avant sauvegarde");
    assert(e.triggerServerRepairNow("SR-Pièce"), "panne planifiée");
    const id = CD.ServerRepair.fault.id;
    key("KeyP");
    $("#save-now").click();
    assert($("#save-state").textContent.startsWith("Enregistré"), "sauvegarde");
    return [s().budget, id, e.activeTime];
  }
  function completeForest(params) {
    resume();
    assert(
      s().budget === params[0] && q.has("cut") && s().stock.hdd === 1 && s().protections[0] === "parefeu",
      "inventaire",
    );
    assert(CD.ServerRepair.active && CD.ServerRepair.fault.id === params[1], "même pièce");
    assert(
      Math.abs(params[2] - e.activeTime) < 0.2 &&
        CD.Direction.seen.has("Forêt des Cendres") &&
        $("#reveal").hidden,
      "heure, découverte",
    );
    assert(f.jobs[1].asked && f.jobs[1].stage === 1 && w.racks[0].stage === 4, "interventions restaurées");
    CD.ServerRepair.reset();
    e.nextServerRepairAt = 1100;
    rack(1);
    rack(2);
    assert(s().forestCount === 3, "tous les relais");
    step(42);
    go(-12.5, 31);
    assert(r.inside, "portail");
    const t = e.activeTime;
    key("KeyG");
    step(2);
    assert(CD.Wardrobe.camera, "chevalier en vue extérieure");
    key("KeyG");
    step(7);
    assert(!CD.Wardrobe.camera, "retour chevalier");
    walk(160, 10.25);
    cam.reset(p.pos.x, p.pos.z, -Math.PI / 2, 0);
    step(2);
    assert(i.currentTarget?.id === "veilleuse", "visée Maëlle");
    key("KeyE");
    step(2);
    assert(f.open && f.focus && CD.Direction.mode === "dialogue", "dialogue marchand");
    button("Voir le stock");
    const balance = s().budget;
    button("Fil de givre");
    assert(s().budget === balance - 120 && s().realm.gear.includes("edge"), "achat épée");
    assert($("#field-content button").disabled, "pas de double achat");
    key("KeyJ");
    assert(!r.combat.swinging, "achat sans attaque");
    f.close();
    walk(160, 47.5);
    assert(t === e.activeTime, "horloge suspendue");
    step(20);
    walk(160, 54.2, true);
    assert(s().realm.attempts === 1, "piège");
    walk(160, 50);
    walk(166.2, 50);
    key("KeyJ");
    step(3);
    assert(s().realm.cut.includes(1), "ronces coupées");
    key("KeyJ");
    step(6);
    assert(r.combat.combo === 1, "deuxième frappe");
    key("KeyG");
    step(2);
    assert(!r.combat.swinging && CD.Wardrobe.camera, "interruption par emote");
    key("KeyG");
    step(6);
    walk(160, 50);
    walk(160, 52.35);
    key("KeyJ");
    step(4);
    assert(r.hazards[0][0].off > 0, "piège désamorcé");
    walk(160, 55);
    walk(162, 56.2);
    walk(162, 58.8);
    walk(160, 60);
    cam.reset(p.pos.x, p.pos.z, 0, 0);
    step(2);
    key("KeyE");
    button(CD.Trials[0].answers[1]);
    step(32);
    assert(s().realm.cleared === 0 && s().realm.attempts === 2, "mauvaise réponse");
    traverse(0);
    traverse(1);
    assert(s().realm.cleared === 2, "deux portes");
  }
  function walk(x, d, expectHit = false) {
    const dx = x - p.pos.x,
      dz = d + p.pos.z;
    cam.reset(p.pos.x, p.pos.z, Math.atan2(-dx, dz), -0.17);
    p.keys.forward = true;
    step(Math.round(Math.hypot(dx, dz) / 0.19));
    p.clearKeys();
    if (!expectHit) assert(Math.hypot(x - p.pos.x, p.pos.z + d) < 0.19, "trajet vers " + x + "," + d);
  }
  function traverse(j) {
    const a = 46 + 16 * j;
    walk(160, a + 1.55);
    if (j === 0) {
      walk(158, a + 5.25);
      walk(158, a + 9.22);
      walk(162, a + 10.58);
      walk(162, a + 13.22);
      walk(160, a + 14);
    } else if (j === 3) {
      const n = s().realm.real;
      walk(160, a + 6.6);
      cam.reset(p.pos.x, p.pos.z, Math.atan2(n * 2.5, 1.4), -0.14);
      step(2);
      assert(i.currentTarget?.id === "levier3:" + -n, "faux levier");
      key("KeyE");
      step(20);
      assert(!s().realm.unlocked.includes(3) && s().realm.attempts === 3, "punition levier");
      walk(160, a + 6.6);
      key("KeyX");
      step(1);
      cam.reset(p.pos.x, p.pos.z, Math.atan2(-n * 2.5, 1.4), -0.14);
      step(2);
      key("KeyE");
      assert(s().realm.unlocked.includes(3), "bon levier");
      walk(160, a + 14);
    } else {
      walk(160, a + 6.75);
      if (j === 4) {
        key("KeyV");
        step(6);
        assert(-p.pos.z > a + 9, "ruée");
      }
      step(166);
      key("KeyC");
      step();
      assert($("#aura").className === "shield", "protection");
      walk(160, a + 14);
    }
    cam.reset(p.pos.x, p.pos.z, 0, 0.03);
    step(2);
    assert(i.currentTarget?.id === "sceau_" + j, "visée porte " + j);
    key("KeyE");
    assert(f.open, "quiz");
    button(CD.Trials[j].answers[0]);
    step(20);
    assert(s().realm.cleared === j + 1, "sceau " + j);
  }
  function finalRooms() {
    resume();
    assert(
      r.inside &&
        s().realm.cleared === 2 &&
        s().realm.gear.includes("edge") &&
        s().realm.cut.includes(1) &&
        Math.abs(p.pos.z + 79.55) < 0.1,
      "point de reprise au château",
    );
    key("KeyR");
    step(4);
    assert(!r.inside && s().realm.cleared === 2, "retour volontaire");
    go(-12.5, 31);
    assert(r.inside, "nouvelle traversée");
    for (let j = 2; j < 9; j++) traverse(j);
    walk(160, 198);
    cam.reset(160, -198, 0, -0.06);
    step(2);
    assert(i.currentTarget?.id === "graal", "visée Graal");
    key("KeyE");
    step(2);
    assert(!r.inside && s().realm.grail && p.getZoneName() === "Bureau du technicien", "réveil et Graal");
  }
  function rest() {
    resume();
    assert(s().realm.grail && s().realm.cleared === 9 && !$("#relic").hidden, "Graal sauvegardé");
    go(-1.88, -1.7, Math.PI, -0.31);
    assert(i.currentTarget?.id === "relique", "commode");
    use("relique");
    f.close();
    go(1.73, -1.53, Math.PI, -0.29);
    key("KeyE");
    step(34);
    assert(n.asleep, "bilan sauvegardé");
  }
  function next() {
    resume();
    step(34);
    assert(n.asleep, "reprise sur le bilan");
    $("#wake").click();
    step(3);
    assert(
      s().night === 2 && s().realm.grail && s().forestCount === 3 && s().completed === 0,
      "nuit suivante avec le Graal",
    );
    assert(e.triggerBlackHatNow(), "attaque");
    CD.BlackHat.openWindow();
    step(10);
    assert(CD.Save.write(), "attaque sauvegardée");
  }
  function verifyAttack() {
    resume();
    assert(CD.BlackHat.active && CD.BlackHat.spawnedCount > 0, "attaque restaurée");
    CD.BlackHat.reset();
    q.tick(CD.Config.service.premierDossier[1] + 1, s());
    use("ordinateur");
    step(18);
    $(".bouton--decision").click();
    assert(s().decisionVerrouillee && CD.Save.write(), "dossier sauvegardé");
  }
  function verifyPC() {
    resume();
    assert(s().decisionVerrouillee && s().pcPending, "dossier repris");
    use("ordinateur");
    step(18);
    $("#btn-tour-suivant").click();
    assert(!s().pcPending && s().pcCount === 1, "dossier archivé");
    $("#btn-quitter-ordinateur").click();
    step(15);
    key("KeyP");
    $("#save-now").click();
    assert(CD.Save.write(), "copie de secours");
  }
  function backup() {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith("cyberdefender.campagne"));
    const newest = keys.sort(
      (l, b) =>
        JSON.parse(JSON.parse(localStorage[b]).body).seq - JSON.parse(JSON.parse(localStorage[l]).body).seq,
    )[0];
    localStorage.setItem(newest, "incomplet");
    CD.Save.menu();
    assert($("#save-summary").textContent.includes("secours"), "repli annoncé");
    resume();
    assert(s().night === 2 && s().realm.grail, "copie valide");
    key("KeyP");
    $("#btn-pause-quitter").click();
    $("#modal-confirmation-confirmer").click();
    $("#btn-nouvelle-partie").click();
    $("#modal-confirmation-annuler").click();
    assert(!s(), "confirmation annulée");
    $("#btn-nouvelle-partie").click();
    $("#modal-confirmation-confirmer").click();
    step();
    assert(
      !r.inside &&
        !s().realm.grail &&
        !s().forestCount &&
        s().night === 1 &&
        w.racks.every((x) => !x.stage) &&
        !s().upgrades.cut,
      "nouvelle partie propre",
    );
    return "OK · 8 rechargements, 9 sceaux, Maëlle, combat, pouvoirs, pièges, Graal, reprise du bilan, copie de secours, reset";
  }
  window.test = { prepare, completeForest, finalRooms, rest, next, verifyAttack, verifyPC, backup };
};
