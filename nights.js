/* Le temps de service est celui du gestionnaire d’événements. Le sommeil
   utilise une horloge séparée puisque le monde est alors suspendu. */
(function (CD) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const cfg = CD.Config.service,
    duration = cfg.duree;
  const goalFor = (night) => Math.min(cfg.objectifMax, cfg.premierObjectif + night - 1);
  const screen = $("sleep"),
    clock = $("night-clock"),
    bar = $("night-progress");
  let current = null,
    next,
    exit,
    asleep = false,
    fade = 0;
  function ready(s) {
    return !!s && (s.dawn || s.completed >= s.goal);
  }
  function reset(s, prev, loaded = false) {
    asleep = false;
    screen.hidden = true;
    fade = 0;
    current = s;
    if (!s) return;
    if (!loaded) {
      s.realm = prev?.realm || {
        inside: false,
        entered: false,
        arrived: false,
        cleared: 0,
        grail: false,
        attempts: 0,
        vaults: [],
        loot: [],
        secret: [],
        unlocked: [],
        gear: [],
        cut: [],
        banished: [],
        real: Math.random() < 0.5 ? 1 : -1,
        curse: Math.floor(Math.random() * 4),
      };
      s.night = prev ? prev.night + 1 : 1;
      s.goal = goalFor(s.night);
      s.dawn = false;
      s.earnings = 0;
      s.completed = 0;
      s.pcCount = 0;
      if (prev) {
        for (const k of ["budget", "experience", "protections", "stock", "upgrades", "statsPedagogiques"])
          s[k] = prev[k];
        for (const k of ["disponibilite", "integrite", "confidentialite"])
          s[k] = Math.min(100, prev[k] + cfg.recuperation);
      }
    }
    if (!loaded) CD.Expedition.begin(s, prev);
    s.goal = goalFor(s.night);
    document.querySelectorAll(".target-count").forEach((el) => (el.textContent = s.goal));
    render(0);
  }
  function render(t) {
    if (!current) return;
    const m = (1320 + Math.floor(Math.min(1, t / duration) * 480)) % 1440;
    const label =
      "Nuit " +
      current.night +
      "   ·   " +
      String(Math.floor(m / 60)).padStart(2, "0") +
      ":" +
      String(m % 60).padStart(2, "0");
    if (clock.textContent !== label) clock.textContent = $("pc-clock").textContent = label;
    bar.value = t / duration;
    $("night").classList.toggle("ready", ready(current));
  }
  function update(t) {
    const s = current;
    render(t);
    if (!s || s.dawn || t < duration) return;
    s.dawn = true;
    CD.BlackHat.reset();
    CD.ServerRepair.reset(false);
    if (s.pcPending && s.decisionVerrouillee) {
      CD.Shift.archive(s);
      CD.Moteur.passerTourSuivant(s);
    }
    s.pcPending = false;
    CD.Wilds.racks.forEach((r) => (r.deadline = 0));
    CD.Direction.clearWarning();
    CD.World.synchroniserEtat(s);
    CD.UI.preparerEcranJeu(s);
    CD.UI.notifier("06 h 00 · Fin de garde. Rejoignez le canapé du bureau.", "succes");
  }
  function start() {
    if (!ready(current) || asleep || CD.Player.mode !== "FPS") return;
    asleep = true;
    fade = 0;
    CD.Player.clearKeys();
    CD.Player.enabled = false;
    CD.Player.mode = "SLEEP";
    CD.Camera.setFpsActive(false);
    CD.Camera.unlock();
    CD.UI.setHudVisible(false);
    CD.Wardrobe.stop();
    CD.Direction.skip();
    CD.Direction.clearWarning();
    $("sleep-title").textContent = "Nuit " + current.night + " terminée";
    $("sleep-stats").textContent =
      "Interventions · " +
      current.completed +
      "   /   Gains · " +
      current.earnings +
      " €   /   Relais restaurés · " +
      current.forestCount +
      "/3 · Quiz " +
      current.expedition.nightQuiz +
      " · Boss vaincus " +
      current.expedition.nightKills +
      " · Graal " +
      (current.realm.grail ? "conservé" : "à trouver");
    $("sleep-next").textContent =
      "Nuit " +
      (current.night + 1) +
      "  ·  " +
      goalFor(current.night + 1) +
      " interventions pour partir plus tôt · " +
      CD.Expedition.nights[CD.Expedition.cycle(current.night + 1)][0];
    $("finish-campaign").hidden = current.night < cfg.nuitsCampagne;
    $("sleep-actions").hidden = true;
    screen.hidden = false;
    CD.Save.write();
  }
  function animate(dt) {
    if (!asleep) return;
    fade += dt;
    if (fade >= 1.55 && $("sleep-actions").hidden) {
      $("sleep-actions").hidden = false;
      $("wake").focus();
    }
  }
  function init(scene, onWake, onFinish) {
    next = onWake;
    exit = onFinish;
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.43, 0.93),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.position.set(1.73, 0.72, 3.43);
    scene.add(hit);
    CD.Interactions.register({
      id: "canape",
      nom: "Canapé de garde",
      mesh: hit,
      distanceMax: 2.55,
      getInfo: () => ({
        prompt: ready(current)
          ? "[E] Dormir et valider la nuit"
          : "Repos à 06 h ou après " + current.goal + " interventions",
        badge: ready(current) ? "Fin de service" : "",
      }),
      onInteract: start,
    });
    $("wake").onclick = () => {
      if (asleep && fade >= 1.55) next(current);
    };
    $("finish-campaign").onclick = () => {
      if (!asleep || fade < 1.55 || current.night < cfg.nuitsCampagne) return;
      asleep = false;
      screen.hidden = true;
      current.statut = "victoire";
      exit();
    };
  }
  CD.Nights = {
    init,
    reset,
    animate,
    ready,
    render,
    start,
    update,
    duration,
    get asleep() {
      return asleep;
    },
  };
})(window.CD);
