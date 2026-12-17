/* Horloge active, commandes de terrain, primes et commerces. */
(function (CD) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const rng = (a, b) => a + (b - a) * Math.random();
  const cfg = CD.Config.service;
  const tools = ["Scanner", "Coupe-ronces", "Module de réparation"];
  const equipment = [
    {
      id: "cut",
      name: "Lame carbure",
      price: cfg.prixEquipements.cut,
      desc: "Dégage trois racines à la fois.",
    },
    {
      id: "probe",
      name: "Sonde longue portée",
      price: cfg.prixEquipements.probe,
      desc: "Guide vers la baie oubliée la plus proche et indique sa distance.",
    },
    {
      id: "guard",
      name: "Batterie de secours",
      price: cfg.prixEquipements.guard,
      desc: "Prolonge de 45 s les prochaines urgences en forêt.",
    },
    {
      id: 8,
      name: "Tenue · Pulsar",
      price: cfg.prixEquipements.pulsar,
      desc: "Visière de course et épaulières réfléchissantes. Tenue permanente.",
    },
    {
      id: 9,
      name: "Tenue · Nocturne",
      price: cfg.prixEquipements.nocturne,
      desc: "Série de contrebande, disponible seulement sous la tente.",
    },
  ];
  let state,
    pcDue,
    marketDue,
    open = false,
    idx = 0,
    held = [],
    hand,
    pulse = 0,
    marketItem,
    used;
  function setMarket(enabled) {
    open = enabled;
    used = false;
    if (enabled) {
      const offers = equipment.slice(0, 3).filter((item) => !state.upgrades[item.id]);
      marketItem = CD.Wardrobe.owns(9) ? offers[Math.floor(Math.random() * offers.length)] : equipment[4];
      if (!marketItem) {
        const part = CD.ServerRepair.catalog.find((p) => !state.stock[p.id]);
        marketItem = part
          ? {
              id: part.id,
              name: part.label,
              part: true,
              price: CD.Field.partPrice(part),
              desc: "Pièce de rechange pour une baie.",
            }
          : {
              id: "charge",
              name: "Accumulateur",
              price: 50,
              desc: "Restaure 20 points de disponibilité.",
              charge: true,
            };
      }
    }
    marketDue = enabled
      ? rng(...cfg.presence) + (CD.Expedition.cycle(state.night) === 2 ? 50 : 0)
      : rng(...cfg.absence);
    CD.District.market(enabled);
  }
  function reset(s, loaded = false) {
    state = s;
    idx = 0;
    pulse = 0;
    if (s && !loaded) {
      Object.assign(s, { completed: 0, forestCount: 0, pcPending: false, upgrades: s.upgrades || {} });
      pcDue = rng(...cfg.premierDossier);
    }
    setMarket(!!s && Math.random() < cfg.visiteInitiale);
    if (!open) marketDue = rng(...cfg.arrivee);
    CD.Wilds.reset();
    $("risk").hidden = true;
  }
  function reward(money, xp) {
    if (!state || state.statut !== "en_cours") return;
    CD.Save.dirty();
    state.completed++;
    state.earnings += money;
    CD.Moteur.appliquerImpactExterne(state, { budget: money, xp });
    if (state.completed === 3 && !CD.Wardrobe.owns(10)) {
      CD.Wardrobe.unlock(10);
      CD.UI.notifier("Tenue débloquée · Sentinelle", "succes");
    }
    CD.World.synchroniserEtat(state);
  }
  function archive(s) {
    if (s !== state || !s.pcPending) return;
    reward(0, 0);
    s.pcCount++;
    s.earnings += CD.Config.allocationFinTour;
    s.pcPending = false;
    pcDue = rng(...cfg.dossierSuivant);
    CD.EventManager.nextBlackHatAt = Math.max(
      CD.EventManager.nextBlackHatAt,
      CD.EventManager.activeTime + rng(...cfg.repitPC),
    );
  }
  function tick(dt, s) {
    if (state !== s || s.statut !== "en_cours") return;
    marketDue -= dt;
    if (marketDue <= 0) setMarket(!open);
    const rack = CD.ServerRepair;
    if (
      s.pcCount < CD.Config.totalTours &&
      !rack.active &&
      !CD.BlackHat.active &&
      !s.pcPending &&
      (pcDue -= dt) <= 0
    ) {
      s.pcPending = true;
      CD.UI.preparerEcranJeu(s);
      CD.UI.notifier("SOC · Un nouveau dossier attend votre décision.", "info");
    }
    CD.Wilds.tick(dt);
  }
  function objective(s, zone) {
    if (s.pcPending && zone !== "Forêt des Cendres")
      return s.decisionVerrouillee ? "SOC · Archivez votre dossier" : "SOC · Dossier reçu sur l’ordinateur";
    if (zone === "Forêt des Cendres") return CD.Wilds.hint();
    if (zone === "Ruelle") return "Sous l’arche · Forêt des Cendres";
    if (zone === "Atelier 24") return "Visez un présentoir · E pour acheter";
    if (zone === "Rue extérieure") return "Atelier 24 à droite · Cyber Shop au bout de la rue";
    if (CD.Field.jobs.some((j) => !j.done)) return "Office · Parlez aux collègues qui lèvent la main";
    return "Forêt des Cendres · Porte vitrée du bureau, puis l’arche";
  }
  function shop(secret = false, category = "all") {
    if (!state || (secret && !open)) return;
    const f = CD.Field;
    f.show(
      secret ? "MARCHÉ DE NUIT   /   " + Math.ceil(marketDue) + " s" : "ATELIER 24   /   FOURNITURES",
      secret ? "La réserve de Marcel" : "Équipement · " + state.budget + " €",
      secret
        ? "Une seule offre par visite du marchand. Le temps de jeu reprend en fermant cette fenêtre."
        : "Les améliorations durent toute la campagne. Les tenues restent au vestiaire.",
    );
    if (!secret && category !== "skins") CD.Expedition.shop(() => shop(false, category));
    const list = secret
      ? [marketItem]
      : equipment
          .slice(0, 4)
          .filter((item) => category === "all" || (category === "skins") === (typeof item.id === "number"));
    for (const item of list) {
      const skin = typeof item.id === "number";
      const price = secret && !skin && !item.charge ? Math.ceil(item.price * 0.2) : item.price;
      const owned = item.part
        ? state.stock[item.id]
        : skin
          ? CD.Wardrobe.owns(item.id)
          : state.upgrades[item.id];
      const status = secret && used ? "Vendu" : owned ? "Acquis" : price + " €";
      const b = f.button(item.name + " · " + status, () => {
        if (state.budget < price || (secret && (!open || used))) return;
        if (skin) {
          CD.Wardrobe.unlock(item.id);
          CD.Wardrobe.equip(item.id);
        } else if (item.part) state.stock[item.id] = 1;
        else if (item.charge) CD.Moteur.appliquerImpactExterne(state, { disponibilite: 20 });
        else state.upgrades[item.id] = true;
        state.budget -= price;
        CD.Save.dirty();
        if (secret) used = true;
        CD.Audio.playPurchase();
        CD.World.synchroniserEtat(state);
        shop(secret, category);
      });
      const info = document.createElement("small");
      info.textContent = (secret && !skin && !item.charge ? "−80 % · " : "") + item.desc;
      b.append(info);
      b.disabled = owned || (secret && used) || state.budget < price;
    }
  }
  function talk() {
    if (!open) return;
    CD.Field.talk(
      "Marcel",
      "Sous les orties, les machines n’ont jamais cessé de tourner. Regarde ce que j’ai retrouvé avant que je reparte.",
      [-8.23, 1.68, 3.72],
      () => shop(true),
    );
  }
  function init(scene, cam) {
    hand = new THREE.Group();
    cam.add(hand);
    const shell = 0x202c38,
      mint = 0x69f5d6;
    const cube = new THREE.BoxGeometry();
    function piece(parent, x, y, z, w, h, d, color, angle = 0) {
      const o = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color }));
      o.scale.set(w, h, d);
      o.position.set(x, y, z);
      o.rotation.y = angle;
      parent.add(o);
      return o;
    }
    tools.forEach((name, i) => {
      const g = new THREE.Group();
      hand.add(g);
      held.push(g);
      piece(g, 0, -0.045, 0.04, 0.055, 0.15, 0.068, shell);
      piece(g, 0, -0.062, 0.07, 0.092, 0.078, 0.073, 0x3c505c);
      if (i === 1) {
        for (const side of [-1, 1]) {
          piece(g, 0.026 * side, 0, 0.03, 0.021, 0.029, 0.185, 0xe68c47, side * 0.32);
          piece(g, 0.022 * side, 0, -0.106, 0.018, 0.018, 0.112, 0xaec3cb, -side * 0.36);
        }
        piece(g, 0, 0, -0.052, 0.05, 0.043, 0.05, shell);
      } else if (i === 0) {
        piece(g, 0, 0.012, 0, 0.144, 0.123, 0.07, shell);
        piece(g, 0, 0.01, 0.036, 0.115, 0.084, 0.004, 0x103631);
        for (let n = 0; n < 6; n++)
          piece(
            g,
            -0.04 + n * 0.016,
            0.007,
            0.04,
            0.009,
            0.012 + Math.abs(Math.sin(n * 1.3)) * 0.04,
            0.005,
            mint,
          );
        piece(g, 0.047, 0.097, 0, 0.012, 0.082, 0.014, 0x384759);
      } else {
        piece(g, 0, 0.013, 0, 0.1, 0.095, 0.173, 0x486074);
        piece(g, 0, 0.012, -0.109, 0.054, 0.054, 0.1, 0xadb7be);
        piece(g, 0, 0.012, -0.18, 0.016, 0.016, 0.075, 0xffcb69);
        piece(g, 0, 0.013, 0.087, 0.074, 0.021, 0.004, mint);
      }
    });
    hand.visible = false;
  }
  function nextTool() {
    idx = (idx + 1) % 3;
    pulse = 0.25;
    CD.Audio.playNotification("info");
  }
  function draw(visible, dt) {
    hand.visible = !!(visible && state);
    $("tools-hud").hidden = !hand.visible;
    if (!hand.visible) {
      $("risk").hidden = true;
      return;
    }
    const zone = CD.Player.getZoneName();
    const forest = zone === "Forêt des Cendres";
    hand.visible = forest || pulse > 0;
    held.forEach((o, i) => (o.visible = i === idx));
    const a = CD.Camera.camera;
    const factor = Math.tan((a.fov * Math.PI) / 360);
    hand.scale.setScalar(factor * Math.min(1, a.aspect) * 0.87);
    hand.position.set(0.32 * factor * a.aspect, -factor * 0.29, -0.48);
    hand.rotation.set(-0.26 + Math.sin(pulse * 11) * 0.19, -0.36, 0);
    pulse = Math.max(0, pulse - dt);
    const tool = $("tool-name"),
      task = $("tool-task");
    const name = "T  /  " + tools[idx];
    if (tool.textContent !== name) tool.textContent = name;
    const progress = forest ? CD.Wilds.hint() : "E  Interagir   ·   I  Journal   ·   G  Emote";
    if (task.textContent !== progress) task.textContent = progress;
    let risk = CD.Wilds.urgency();
    if (CD.ServerRepair.active) {
      const cfg = CD.Config.evenementsDynamiques.serverRepair;
      const wait = cfg.intervallePenalite - CD.ServerRepair.penaltyTimer;
      const label = "Baie " + (CD.ServerRepair.faultyRackIndex + 1);
      risk =
        state.disponibilite > 18
          ? [label + " · Pénalité dans " + Math.ceil(wait) + " s", 100 * (1 - wait / cfg.intervallePenalite)]
          : [label + " · Réparation requise", 100];
    }
    if (CD.BlackHat.active && CD.BlackHat.travelLeft > 0)
      risk = [
        "Rejoignez le PC · " + Math.ceil(CD.BlackHat.travelLeft) + " s",
        100 * (1 - CD.BlackHat.travelLeft / CD.BlackHat.approach),
      ];
    else if (CD.BlackHat.active)
      risk = [
        "Intrusion · " + Math.ceil(CD.BlackHat.timeLeft) + " s",
        100 - (CD.BlackHat.timeLeft / CD.BlackHat.duration) * 100,
      ];
    const el = $("risk");
    el.hidden = !risk;
    if (risk) {
      el.querySelector("span").textContent = "CRITIQUE   /   " + risk[0];
      el.querySelector("progress").value = risk[1];
    }
  }
  CD.Shift = {
    reset,
    snapshot() {
      return { idx, pcDue, open, marketDue, used, offer: open ? marketItem.id : null };
    },
    restore(a) {
      setMarket(a.open);
      idx = a.idx;
      pcDue = a.pcDue;
      marketDue = a.marketDue;
      used = a.used;
      const item = equipment.find((b) => b.id === a.offer);
      const part = CD.ServerRepair.catalog.find((b) => b.id === a.offer);
      if (item) marketItem = item;
      if (part)
        marketItem = {
          id: part.id,
          name: part.label,
          part: true,
          price: CD.Field.partPrice(part),
          desc: "Pièce de rechange pour une baie.",
        };
      if (a.offer === "charge")
        marketItem = {
          id: "charge",
          name: "Accumulateur",
          price: 50,
          desc: "Restaure 20 points de disponibilité.",
        };
    },
    tick,
    objective,
    init,
    draw,
    archive,
    reward,
    nextTool,
    shop,
    talk,
    get tool() {
      return idx;
    },
    get market() {
      return open;
    },
    get marketTime() {
      return marketDue;
    },
    use() {
      pulse = 0.28;
      CD.Player.triggerInteract();
    },
    has(id) {
      return !!state?.upgrades[id];
    },
  };
})(window.CD);
