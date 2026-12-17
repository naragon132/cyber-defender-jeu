/* Deux emplacements alternés. Un enregistrement est relu et contrôlé avant de remplacer
   la référence courante. Les fenêtres, écouteurs et objets WebGL ne sont jamais sérialisés. */
(function (CD) {
  "use strict";
  const legacy = ["cyberdefender.campagne.7.a", "cyberdefender.campagne.7.b"];
  const slots = ["cyberdefender.campagne.8.a", "cyberdefender.campagne.8.b"];
  const books = ["cd8.étape.1", "cd8.étape.2", "cd8.étape.3"];
  const $ = (id) => document.getElementById(id);
  let current = null,
    pending = false,
    elapsed = 0,
    failed = false,
    conflict = false;
  const int = (v, lo = 0, hi = 1e9) => Number.isInteger(v) && v >= lo && v <= hi;
  const flag = (v) => typeof v === "boolean";
  const finite = Number.isFinite;
  const list = (a, test) => Array.isArray(a) && a.every(test);
  // Somme de contrôle des écritures incomplètes ou altérées.
  function checksum(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return (h >>> 0).toString(16);
  }
  function valid(d) {
    const { s, time: a, forest, office, shift, avatar, pose } = d,
      r = s.realm;
    if (
      s.statut !== "en_cours" ||
      !CD.Expedition.valid(s.expedition) ||
      !Object.hasOwn(CD.Config.difficultes, s.difficulte) ||
      !int(s.night, 1) ||
      ![s.completed, s.experience, s.budget, s.earnings].every((n) => int(n)) ||
      ![s.disponibilite, s.integrite, s.confidentialite].every((n) => int(n, 1, 100)) ||
      !int(s.tour, 1, 3) ||
      !int(s.pcCount, 0, 3) ||
      ![s.pcPending, s.dawn, s.decisionVerrouillee, d.asleep].every(flag) ||
      !list(s.protections, (id) => CD.Data.protections.some((x) => x.id === id)) ||
      !Object.keys(s.stock).every(
        (k) => CD.ServerRepair.catalog.some((p) => p.id === k) && s.stock[k] === 1,
      ) ||
      !Object.keys(s.upgrades).every(
        (k) => ["cut", "probe", "guard"].includes(k) && s.upgrades[k] === true,
      ) ||
      !list(s.journal, (j) => int(j.tour, 1, 3) && typeof j.titre === "string")
    )
      return false;
    for (const { axe } of CD.Config.phases) {
      const pool = s.evenementsSelectionnes[axe];
      if (
        !int(s.indexParAxe[axe], 0, 1) ||
        pool.length !== 1 ||
        !CD.Data.evenements.some((e) => e.axe === axe && e.id === pool[0]) ||
        !["rencontres", "optimal", "acceptable", "mauvais"].every((k) => int(s.statsPedagogiques[axe][k]))
      )
        return false;
    }
    if (
      !CD.Moteur.obtenirEvenementCourant(s) ||
      s.ordreDecisionsAffiche.length !== 3 ||
      !CD.Moteur.obtenirDecisionsAffichees(s).every(Boolean) ||
      (s.decisionVerrouillee && (!s.pcPending || !s.decisionResultat?.effetsAppliques))
    )
      return false;
    const unique = (arr, check) => list(arr, check) && new Set(arr).size === arr.length;
    if (
      !flag(r.arrived) ||
      ![1, -1].includes(r.real) ||
      !int(r.curse, 0, 3) ||
      !unique(r.gear, (id) => CD.Trader.stock.some((item) => item[0] === id)) ||
      ![r.loot, r.banished, r.cut].every((arr) => unique(arr, (n) => int(n, 0, 17))) ||
      ![r.secret, r.unlocked, r.vaults].every((arr) => unique(arr, (n) => int(n, 0, 8))) ||
      (r.inside && !r.entered) ||
      (r.grail && !r.entered)
    )
      return false;
    if (
      !int(r.cleared, 0, CD.Trials.length) ||
      ![r.grail, r.inside, r.entered].every(flag) ||
      !int(r.attempts) ||
      (r.grail && r.cleared !== CD.Trials.length) ||
      (r.inside && (d.asleep || r.grail)) ||
      (d.asleep && !(s.dawn || s.completed >= Math.min(CD.Config.service.objectifMax, s.night + 2)))
    )
      return false;
    if (
      forest.length !== 3 ||
      s.forestCount !== forest.filter((a) => a.stage === 4).length ||
      !list(
        forest,
        (f) =>
          int(f.stage, 0, 4) &&
          int(f.cuts, 0, 3) &&
          (f.stage < 2 ? f.cuts < 3 : f.cuts === 3) &&
          finite(f.deadline) &&
          f.deadline >= 0 &&
          finite(f.span) &&
          f.deadline <= f.span &&
          flag(f.expired),
      ) ||
      (r.entered && !forest.every((f) => f.stage === 4))
    )
      return false;
    if (
      office.jobs.length !== 3 ||
      !list(
        office.jobs,
        (j, i) => flag(j.asked) && flag(j.done) && int(j.stage, 0, j.done ? 4 : i === 1 ? 3 : 0),
      ) ||
      !int(office.tracked, -1, 2)
    )
      return false;
    if (
      !list(d.doors, (k) => CD.World.doors.some((o) => o.id === k)) ||
      !list(d.seen, (k) => typeof k === "string") ||
      !list(pose, finite) ||
      pose.length !== 4
    )
      return false;
    if (
      ![a.activeTime, a.nextServerRepairAt, a.nextBlackHatAt, shift.marketDue, shift.pcDue].every(finite) ||
      a.activeTime < 0 ||
      a.activeTime > CD.Nights.duration ||
      !int(shift.idx, 0, 2) ||
      !flag(shift.open) ||
      !flag(shift.used)
    )
      return false;
    if (a.failure) {
      const f = a.failure;
      if (
        a.attack ||
        !int(f.index, 0, 3) ||
        !finite(f.timer) ||
        !["cables", "composants", "reboot", "thermique"].includes(f.type) ||
        (f.type === "composants" && !CD.ServerRepair.catalog.some((p) => p.id === f.part))
      )
        return false;
    }
    if (a.attack && !CD.BlackHat.valid(a.attack)) return false;
    const [skin, emote, gear, angle] = avatar.choice;
    return (
      list(avatar.owned, (n) => int(n, 0, 14)) &&
      avatar.owned.includes(skin) &&
      int(emote, 0, 5) &&
      int(gear, 0, 3) &&
      finite(angle)
    );
  }
  function decode(raw) {
    try {
      if (!raw || raw.length > 250000) return null;
      const env = JSON.parse(raw);
      if (!["CD7", "CD8"].includes(env.format) || checksum(env.body) !== env.hash) return null;
      const data = JSON.parse(env.body);
      if (env.format === "CD7") {
        data.s.expedition = CD.Expedition.fresh(data.s);
        data.s.forestCount = data.forest.filter((a) => a.stage === 4).length;
      }
      if (!int(data.seq, 1) || !valid(data)) return null;
      return { raw, data };
    } catch {
      return null;
    }
  }
  function latest() {
    let newest = null,
      invalid = false;
    for (const key of slots.some((k) => localStorage.getItem(k)) ? slots : legacy) {
      const raw = localStorage.getItem(key),
        rec = decode(raw);
      if (raw && !rec) invalid = true;
      if (rec && (!newest || rec.data.seq > newest.data.seq)) newest = { ...rec, key };
    }
    return { newest, invalid };
  }
  function capture() {
    const e = CD.EventManager,
      s = e.currentState,
      p = CD.Player.pos,
      r = CD.ServerRepair;
    return {
      s,
      asleep: CD.Nights.asleep,
      pose: [p.x, p.z, CD.Camera.yaw, CD.Camera.pitch],
      doors: CD.World.doors.filter((d) => d.open).map((d) => d.id),
      seen: [...CD.Direction.seen],
      forest: CD.Wilds.snapshot(),
      office: CD.Field.snapshot(),
      shift: CD.Shift.snapshot(),
      avatar: CD.Wardrobe.snapshot(),
      time: {
        activeTime: Math.min(e.activeTime, CD.Nights.duration),
        nextBlackHatAt: e.nextBlackHatAt,
        nextServerRepairAt: e.nextServerRepairAt,
        attack: CD.BlackHat.snapshot(),
        failure: r.active
          ? {
              type: r.miniGameType,
              index: r.faultyRackIndex,
              timer: r.penaltyTimer,
              part: r.fault?.id || null,
            }
          : null,
      },
    };
  }
  function encode(data) {
    const body = JSON.stringify({ ...data, seq: (current?.data.seq || 0) + 1 });
    return JSON.stringify({ format: "CD8", hash: checksum(body), body });
  }
  function commit(data, replace = false) {
    const raw = encode(data),
      rec = decode(raw);
    if (!rec) throw Error("Données de campagne incohérentes");
    const last = latest().newest;
    if ((last?.raw || null) !== (current?.raw || null)) {
      conflict = true;
      throw Error("Autre session");
    }
    const key = slots[current?.key === slots[0] ? 1 : 0];
    localStorage.setItem(key, raw);
    if (localStorage.getItem(key) !== raw) throw Error("Écriture incomplète");
    current = { ...rec, key };
    pending = false;
    elapsed = 0;
    failed = false;
    // Une nouvelle campagne ne doit pas revenir à la précédente après un incident.
    if (replace) localStorage.setItem(slots[key === slots[0] ? 1 : 0], raw);
  }
  function reportError() {
    $("save-state").textContent = conflict
      ? "Version plus récente dans un autre onglet. Exportez votre partie."
      : "Sauvegarde locale indisponible. Exportez une copie depuis la pause.";
    if (!failed) CD.UI.notifier($("save-state").textContent, "erreur");
    failed = true;
  }
  function write(manual = false, replace = false) {
    const s = CD.EventManager.currentState;
    if (!s || s.statut !== "en_cours") return false;
    pending = false;
    elapsed = 0;
    try {
      commit(capture(), replace);
      $("save-state").textContent = "Enregistré · " + $("night-clock").textContent;
      if (manual) CD.UI.notifier("Campagne sauvegardée.", "succes");
      return true;
    } catch {
      reportError();
      return false;
    }
  }
  function menu() {
    let invalid = false;
    try {
      const got = latest();
      current = got.newest;
      invalid = got.invalid;
      conflict = false;
    } catch {
      reportError();
    }
    listBooks();
    $("btn-nouvelle-partie").textContent = current ? "Nouvelle partie" : "Jouer";
    $("resume").hidden = !current;
    $("save-summary").hidden = !current && !invalid && !failed;
    const a = current?.data,
      s = a?.s;
    const period = a ? Math.floor((480 * a.time.activeTime) / CD.Nights.duration) : 0;
    $("save-summary").textContent =
      (a
        ? "Nuit " +
          s.night +
          " · " +
          String((22 + Math.floor(period / 60)) % 24).padStart(2, "0") +
          ":" +
          String(period % 60).padStart(2, "0") +
          " · " +
          s.budget +
          " € · " +
          (a.asleep
            ? "Bilan"
            : s.realm.grail
              ? "Graal acquis"
              : s.realm.inside
                ? "Château · " + s.realm.cleared + "/9"
                : s.forestCount + "/3 relais")
        : "") +
      (invalid
        ? a
          ? " · Copie de secours disponible"
          : "Sauvegarde endommagée. Importez une copie ou commencez une partie."
        : failed
          ? " · Stockage indisponible"
          : "");
  }
  function exportFile() {
    const raw = encode(capture());
    if (!decode(raw)) return reportError();
    const a = document.createElement("a");
    a.download = "Cyber-Defender-nuit-" + CD.EventManager.currentState.night + ".json";
    a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function label(key, i) {
    const game = decode(localStorage.getItem(key))?.data?.s;
    return (
      "Point " +
      (i + 1) +
      " · " +
      (game
        ? "Nuit " + game.night + " · " + game.realm.cleared + "/9 sceaux · " + game.budget + " €"
        : "Libre")
    );
  }
  function listBooks() {
    const select = $("book"),
      list = $("bookmarks"),
      old = select.selectedIndex;
    list.replaceChildren();
    select.replaceChildren();
    try {
      books.forEach((key, i) => {
        const title = label(key, i);
        select.add(new Option(title, String(i)));
        const b = document.createElement("button");
        b.className = "bouton";
        b.textContent = title;
        b.disabled = !decode(localStorage.getItem(key));
        b.onclick = () =>
          CD.UI.demanderConfirmation("Charger ce point et remplacer la reprise automatique ?", () => {
            if (CD.EventManager.currentState) return;
            try {
              const rec = decode(localStorage.getItem(key));
              if (!rec) throw Error();
              commit(rec.data, true);
              CD.Wardrobe.restore(rec.data.avatar, true);
              menu();
              $("resume").click();
            } catch {
              reportError();
            }
          });
        list.append(b);
      });
      select.selectedIndex = Math.max(0, old);
    } catch {
      reportError();
    }
  }
  function mark() {
    const key = books[$("book").selectedIndex];
    if (!key) return;
    const run = () => {
      try {
        const raw = encode(capture());
        if (!decode(raw)) throw Error();
        localStorage.setItem(key, raw);
        if (localStorage.getItem(key) !== raw) throw Error();
        listBooks();
        $("save-state").textContent = "Point de reprise enregistré.";
      } catch {
        reportError();
      }
    };
    try {
      if (localStorage.getItem(key)) CD.UI.demanderConfirmation("Remplacer ce point manuel ?", run);
      else run();
    } catch {
      reportError();
    }
  }
  function init(start) {
    $("book-write").onclick = mark;
    $("purge").onclick = () =>
      CD.UI.demanderConfirmation(
        "Effacer les parties locales 7 et 8, les trois points, les tenues, les records et les réglages ? Les fichiers JSON exportés restent disponibles.",
        () => {
          if (CD.EventManager.currentState) return;
          try {
            for (const k of [
              ...legacy,
              ...slots,
              ...books,
              "cd.wardrobe.unlocked",
              "cyber-defender.uniform.v1",
              ...Object.values(CD.Config.stockage),
            ])
              localStorage.removeItem(k);
            location.reload();
          } catch {
            reportError();
          }
        },
      );
    menu();
    $("save-now").onclick = () => write(true);
    $("export-save").onclick = exportFile;
    $("resume").onclick = () => {
      menu();
      if (current) start(current.data.s.difficulte, null, JSON.parse(JSON.stringify(current.data)));
    };
    $("import-save").onchange = async (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      let parsed;
      try {
        if (file.size < 250000) parsed = decode(await file.text());
      } catch {}
      if (!parsed)
        return CD.UI.notifier("Fichier incompatible ou endommagé. La campagne est intacte.", "erreur");
      if (CD.EventManager.currentState) return;
      CD.UI.demanderConfirmation("Importer cette campagne et remplacer la sauvegarde actuelle ?", () => {
        if (CD.EventManager.currentState) return;
        try {
          commit(parsed.data, true);
          CD.Wardrobe.restore(parsed.data.avatar, true);
          menu();
          CD.UI.notifier("Campagne importée. Cliquez sur Continuer.", "succes");
        } catch {
          reportError();
        }
      });
    };
    window.addEventListener("pagehide", () => write());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) write();
    });
  }
  function apply(d) {
    CD.Wardrobe.restore(d.avatar);
    CD.Direction.seen.clear();
    d.seen.forEach((name) => CD.Direction.seen.add(name));
    CD.Field.restore(d.office);
    CD.Wilds.restore(d.forest);
    CD.Shift.restore(d.shift);
    CD.World.doors.forEach((o) => {
      if (d.doors.includes(o.id)) {
        o.open = true;
        o.targetAngle = o.angle = o.pivot.rotation.y = Math.PI * 0.48;
        o.collider.active = false;
      }
    });
    CD.EventManager.restore(d.time);
    CD.Nights.render(d.time.activeTime);
    const [x, z, yaw, pitch] = d.pose;
    if (
      !d.s.realm.inside &&
      x >= -32 &&
      x <= 43.65 &&
      z >= -48 &&
      z <= 12.6 &&
      !CD.World.colliders.some(
        (o) => o.active && x > o.minX - 0.18 && x < o.maxX + 0.18 && z > o.minZ - 0.18 && z < o.maxZ + 0.18,
      )
    ) {
      CD.Player.pos.set(x, 0, z);
      CD.Camera.reset(x, z, yaw, pitch);
      CD.Player.syncMesh();
    }
    elapsed = 0;
    pending = false;
  }
  CD.Save = {
    init,
    menu,
    apply,
    write,
    dirty: () => {
      pending = true;
    },
    tick(dt) {
      elapsed += dt;
      if (pending || elapsed >= 15) write();
    },
    startFresh(fn) {
      menu();
      if (current)
        CD.UI.demanderConfirmation(
          "Recommencer à la nuit 1 et remplacer votre campagne ? Vos tenues débloquées et réglages restent disponibles.",
          fn,
        );
      else fn();
    },
  };
})(window.CD);
