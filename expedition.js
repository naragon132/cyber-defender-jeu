/* Le dossier du joueur ne contient que des valeurs JSON. Les effets visuels et les
   commandes en attente sont recréés à partir de ces données après chargement. */
(function (CD) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const items = [
    [
      "cool",
      "Capsule cryogénique",
      32,
      "Pendant une intervention thermique, H stabilise la baie à 55 °C. Terminez le réglage de la ventilation.",
    ],
    [
      "care",
      "Kit de secours",
      45,
      "En exploration, H dissipe les malus et restaure 15 points de disponibilité.",
    ],
    [
      "ward",
      "Pare-feu portatif",
      55,
      "B absorbe une pénalité matérielle, un choc de gardien majeur ou une altération pendant 45 s.",
    ],
  ];
  const nights = [
    [
      "La garde des cendres",
      "Trois collègues ont demandé du renfort. Leurs écrans affichent tous la même tour.",
    ],
    [
      "Orage magnétique",
      "Les relais instables chauffent plus vite. Le dépannage des postes rapporte 25 € de plus.",
    ],
    ["Convoi clandestin", "Marcel reste plus longtemps et apporte des nouvelles des souterrains."],
    ["Veille écarlate", "Les pannes se rapprochent. Une capsule cryogénique vous attend dans le sac."],
  ];
  const cycle = (n) => (n === 1 ? 0 : 1 + ((n - 2) % 3));
  const state = () => CD.EventManager.currentState;
  function fresh(s) {
    return {
      cool: 1,
      care: 1,
      ward: 1,
      guard: 0,
      slow: 0,
      glitch: 0,
      keys: [],
      chiefs: [],
      links: [],
      logs: [],
      mistakes: 0,
      orders: 0,
      previous: s.realm.cleared,
      nightKills: 0,
      nightQuiz: 0,
    };
  }
  function begin(s, prev) {
    const e = (s.expedition = prev
      ? {
          ...prev.expedition,
          guard: 0,
          slow: 0,
          glitch: 0,
          previous: s.realm.cleared,
          nightKills: 0,
          nightQuiz: 0,
        }
      : fresh(s));
    if (cycle(s.night) === 3) e.cool = Math.min(9, e.cool + 1);
  }
  function valid(e) {
    if (!e) return false;
    const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
    const set = (v, max) =>
      Array.isArray(v) && v.every((n) => integer(n, max)) && new Set(v).size === v.length;
    return (
      items.every(([k]) => integer(e[k], 9)) &&
      ["guard", "slow", "glitch"].every((k) => Number.isFinite(e[k]) && e[k] >= 0 && e[k] <= 45) &&
      ["keys", "chiefs", "links", "logs"].every((k) => set(e[k], k === "logs" ? 8 : 2)) &&
      e.chiefs.every((n) => e.keys.includes(n)) &&
      e.links.every((n) => e.chiefs.includes(n)) &&
      ["mistakes", "orders", "previous", "nightKills", "nightQuiz"].every((k) => integer(e[k], 1e8))
    );
  }
  function warn(key, seconds) {
    const e = state()?.expedition;
    if (!e) return;
    if (e.guard > 0) {
      e.guard = 0;
      CD.UI.notifier("Charge absorbée par le pare-feu", "succes");
      return true;
    }
    if (key) e[key] = Math.max(e[key], seconds);
    CD.Save.dirty();
    return false;
  }
  function use(id) {
    const s = state(),
      e = s?.expedition;
    if (!e || s.statut !== "en_cours") return;
    if (!e[id]) return CD.UI.notifier("Réserve vide · Atelier 24 ou Maëlle", "info");
    if (id === "cool") {
      if (!CD.ServerRepair.cool()) return;
    } else if (id === "ward") {
      if (e.guard) return CD.UI.notifier("Pare-feu déjà actif", "info");
      e.guard = 45;
    } else {
      if (!e.slow && !e.glitch && s.disponibilite >= 100)
        return CD.UI.notifier("Votre état est déjà optimal.", "info");
      e.slow = e.glitch = 0;
      CD.Moteur.appliquerImpactExterne(s, { disponibilite: 15 });
    }
    e[id]--;
    CD.Save.write();
    CD.Audio.playPurchase();
    CD.UI.notifier(items.find((i) => i[0] === id)[1] + " · utilisé", "succes");
  }
  function supply(back) {
    const s = state(),
      e = s.expedition;
    const f = CD.Field;
    f.show(
      "INTENDANCE   /   " + s.budget + " €",
      "Réserve de terrain",
      "Neuf unités maximum par objet. Le sac est partagé entre les deux mondes.",
      "trader",
    );
    for (const [id, title, cost, desc] of items) {
      const b = f.button(title + " × " + e[id] + "    ·    " + cost + " €", () => {
        if (s.budget < cost || e[id] >= 9) return;
        s.budget -= cost;
        e[id]++;
        e.orders++;
        CD.Audio.playPurchase();
        CD.Save.write();
        supply(back);
      });
      const hint = document.createElement("small");
      hint.textContent = desc;
      b.append(hint);
      b.disabled = s.budget < cost || e[id] >= 9;
    }
    f.button("Retour à la boutique", back);
  }
  function shop(back) {
    CD.Field.button("Acheter des consommables", () => supply(back));
  }
  function journal() {
    const s = state(),
      e = s.expedition,
      r = s.realm;
    const [title, story] = nights[cycle(s.night)];
    const f = CD.Field;
    f.show("JOURNAL   /   NUIT " + s.night + "   ·   " + s.budget + " €", title, story, "atlas");
    const line = (t) => {
      const a = document.createElement("p");
      a.textContent = t;
      $("field-content").append(a);
    };
    line(
      "H · Soin × " +
        e.care +
        " ou froid × " +
        e.cool +
        " pendant la maintenance thermique   /   B · Pare-feu × " +
        e.ward,
    );
    line(
      "Relais " +
        s.forestCount +
        "/3     ·     Sceaux " +
        r.cleared +
        "/9     ·     Gardiens majeurs " +
        e.chiefs.length +
        "/3     ·     Graal " +
        (r.grail ? "acquis" : "absent"),
    );
    if (!r.entered)
      line(
        "Marcel a vu une lumière au nord du carrefour. Réparez Aster, Brume et Orme, puis traversez le portail.",
      );
    else CD.Galleries.atlas(s, line);
    if (e.logs.length)
      f.button("Lire les archives récupérées · " + e.logs.length + "/9", () => {
        f.show(
          "MÉMOIRE   /   " + e.logs.length + " FRAGMENTS",
          "Le dernier administrateur",
          "La date des messages correspond à demain.",
          "atlas",
        );
        e.logs
          .slice()
          .sort((a, b) => a - b)
          .forEach((j) => line("0" + (j + 1) + "   /   " + CD.Galleries.notes[j]));
        f.button("Retour au journal", journal);
      });
  }
  function update(s, dt) {
    const e = s?.expedition,
      el = $("condition");
    const visible = e && s.statut === "en_cours" && CD.Player.mode === "FPS";
    document.body.classList.toggle("aberration", !!(visible && e.glitch));
    if (!visible) {
      el.hidden = true;
      return;
    }
    const bits = [];
    for (const [k, name] of [
      ["guard", "Bouclier"],
      ["glitch", "Corruption"],
      ["slow", "Ralenti"],
    ]) {
      e[k] = Math.max(0, e[k] - dt);
      if (e[k]) bits.push(name + " " + Math.ceil(e[k]) + " s");
    }
    if (e.slow || e.glitch) bits.push("H · Soins × " + e.care);
    const line = bits.join("   /   ");
    el.hidden = !line;
    if (el.textContent !== line) el.textContent = line;
  }
  CD.Expedition = { fresh, begin, cycle, valid, shop, use, warn, journal, update, nights };
})(window.CD);
