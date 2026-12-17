// Test navigateur avec horloge contrôlée. Voir tests/run.py.
() => {
  const {
    ServerRepair: r,
    EventManager: events,
    Player: player,
    Interactions: hit,
    Wardrobe: w,
    Moteur: m,
  } = CD;
  const $ = (s) => document.querySelector(s);
  function check(condition, message) {
    if (!condition) throw Error(message);
  }
  function key(code, key) {
    window.dispatchEvent(new KeyboardEvent("keydown", { code, key }));
  }
  let clock = 100;
  function tick(n = 1) {
    while (n--) window.frame((clock += 50));
  }
  CD.Camera.lock = () => {};
  $("#btn-nouvelle-partie").click();
  tick();
  const state = events.currentState;
  function open() {
    hit.registry["baie_serveur_" + r.faultyRackIndex].onInteract();
    check(r.modalOpen && !player.enabled, "ouverture");
  }
  function clickCmd(correct) {
    const rb = r.reboot;
    Array.from(document.querySelectorAll(".sr-cmd-btn"))
      .find((b) => (b.textContent === rb.sequence[rb.inputIndex]) === correct)
      .click();
  }
  for (let i = 0; i < 5; i++) {
    for (const type of ["SR-Reboot", i ? "SR-Temperature" : "SR-Themperature"]) {
      const xp = state.experience;
      check(events.triggerServerRepairNow(type), "panne");
      open();
      tick(4);
      const old = $("#sr-body button");
      key("Escape", "Escape");
      check(!r.modalOpen && r.active && !r.reboot && !r.thermal && player.enabled, "interruption");
      open();
      old.click();
      const active = events.activeTime;
      if (r.reboot) {
        tick(60);
        check(!r.reboot.revealing, "lecture");
        $("#sr-body button").click();
        check(r.reboot.revealing, "relecture");
        for (let j = 0; j < 3; j++) {
          tick(60);
          clickCmd(false);
        }
        check(!r.reboot, "échec séquence");
        $("#sr-body button").click();
        for (let j = 0; j < 3; j++) {
          tick(75);
          for (const cmd of r.reboot.sequence) clickCmd(true);
        }
      } else {
        check(r.thermal.fanPower === 35, "ancien bouton");
        tick(80);
        check(!r.thermal, "échec température");
        $("#sr-body button").click();
        const slider = $("#sr-fan-slider");
        slider.value = 100;
        slider.dispatchEvent(new Event("input"));
        for (let j = 0; j < 200 && r.active; j++) {
          if (r.thermal.temp < 60) {
            slider.value = Math.round(r.thermal.heatLoad / 0.85);
            slider.dispatchEvent(new Event("input"));
          }
          tick();
        }
      }
      check(
        !r.active && !r.modalOpen && !r.currentState && !r.onSolvedCallback && !$("#sr-body").children.length,
        "nettoyage",
      );
      check(
        state.experience === xp + CD.Config.evenementsDynamiques.serverRepair.recompenseXp && player.enabled,
        "prime unique",
      );
      check(events.activeTime === active, "horloge suspendue");
    }
  }
  check(events.triggerServerRepairNow("SR-Temperature"), "avant reset");
  open();
  key("KeyH", "h");
  check(r.thermal.temp === 55 && state.expedition.cool === 0, "utilisation de la capsule cryogénique");
  key("KeyH", "h");
  check(state.expedition.cool === 0, "réserve vide");
  const stale = $("#sr-fan-slider");
  r.reset();
  tick();
  check(player.enabled && !r.modalOpen && !r.active, "réinitialisation directe");
  stale.value = 0;
  stale.dispatchEvent(new Event("input"));
  check(!r.thermal, "ancien événement désactivé");
  for (const code of ["KeyG", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6"]) {
    key(code, "g");
    tick();
    check(w.camera && player.mesh.userData.parts.headGroup.visible, "troisième personne");
    if (code === "Digit1") key("KeyW", "z");
    else if (code === "Digit2") key("KeyG", "g");
    tick(code === "Digit1" || code === "Digit2" ? 7 : 55);
    player.clearKeys();
    check(!w.camera && !player.mesh.userData.parts.headGroup.visible && CD.Camera.fpsActive, "retour FPS");
  }
  player.pos.set(9, 0, 4.7);
  const xp = state.experience;
  const click = (label) => {
    const b = Array.from(document.querySelectorAll("#field-content button")).find((b) =>
      b.textContent.includes(label),
    );
    check(b && !b.disabled, "action " + label);
    b.click();
  };
  for (let i = 0; i < 3; i++) {
    const job = hit.registry["support_" + i],
      device = hit.registry["device_" + i];
    device.onInteract();
    check(!CD.Field.open, "demande préalable");
    job.onInteract();
    tick(3);
    check(CD.Field.focus && !CD.Field.jobs[i].done, "dialogue");
    key("Escape", "Escape");
    device.onInteract();
    tick();
    if (i === 0) click("12 %");
    if (i === 1) {
      click("Imprimer");
      click("Ouvrir");
      CD.Field.close();
      device.onInteract();
      click("Retirer");
      click("Fermer le capot");
      click("Imprimer");
    }
    if (i === 2) {
      click("DisplayPort");
      click("HDMI 2");
    }
    device.onInteract();
    check(!CD.Field.open && CD.Field.jobs[i].done, "objet réparé");
  }
  check(state.experience === xp + 75, "Office");
  for (const budget of [500, 0]) {
    state.budget = budget;
    events.triggerServerRepairNow("composants");
    open();
    const part = r.fault;
    r.closeModal();
    hit.registry.vendeur_boutique.onInteract();
    click("Voir le stock");
    click(part.label);
    CD.Field.close();
    check(state.stock[part.id] && (budget ? state.budget < budget : state.budget === 0), "stock");
    open();
    check(part === r.fault && part.id === r.parts.faultyId, "même diagnostic");
    const rows = [...document.querySelectorAll(".sr-part-btn")];
    rows.find((b) => b.textContent.startsWith(part.label)).click();
    $(".sr-parts-col:last-child button").click();
    check(!state.stock[part.id] && !r.active, "pièce consommée");
  }
  hit.registry.arcade_1.onInteract();
  $("#field-close").click();
  check(player.enabled, "annulation arcade");
  let link;
  window.open = (...args) => {
    link = args;
  };
  hit.registry.arcade_2.onInteract();
  click("Ouvrir Dopamine");
  check(link[0] === "https://dopamine-gg.vercel.app/" && link[2] === "noopener,noreferrer", "arcade");
  $("#btn-pause-reprendre").click();
  for (const diff of ["facile", "normal", "expert"]) {
    const s = m.creerPartie(diff);
    for (let i = 0; i < CD.Config.totalTours; i++) {
      check(m.obtenirPhaseCourante(s).id === 1 + i, "phase");
      s.disponibilite = s.integrite = s.confidentialite = 100;
      m.validerDecision(s, s.ordreDecisionsAffiche[0]);
      m.passerTourSuivant(s);
    }
    check(s.statut === "victoire", "fin");
  }
  state.disponibilite = 20;
  tick();
  check(!$("#critical").hidden, "alerte seuil");
  check(events.triggerServerRepairNow("SR-Reboot"), "nouvelle panne");
  open();
  state.statut = "defaite";
  tick();
  check(
    !r.active && !r.reboot && !player.enabled && !$("#ecran-resultat").hidden,
    "défaite en cours de maintenance",
  );
  $("#btn-rejouer").click();
  $("#modal-confirmation-confirmer").click();
  tick();
  check(
    player.enabled &&
      !CD.Field.jobs.some((j) => j.done || j.asked) &&
      CD.EventManager.currentState.night === 1,
    "nouveau service",
  );
  key("KeyP", "p");
  tick();
  check(!$("#pause-overlay").hidden, "pause");
  key("KeyP", "p");
  tick();
  check(player.enabled, "reprise");
  return "OK · 10 réparations, 7 raccourcis, Office, arcade et 3 difficultés";
};
