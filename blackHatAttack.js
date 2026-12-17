/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * blackHatAttack.js — Mini-jeu temps réel "BLACK HAT ATTACK" intégré à
 * l'ordinateur principal. Simule des menaces réseau progressives avec effets
 * des protections achetées en boutique et conséquences via CD.Moteur.
 */
(function (window, document) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  const NODES = [
    { id: "wan", label: "Passerelle WAN", x: 12, y: 18 },
    { id: "web", label: "Serveur Web", x: 50, y: 15 },
    { id: "mail", label: "Proxy Mail", x: 84, y: 22 },
    { id: "switch", label: "Switch Cœur", x: 32, y: 60 },
    { id: "rh", label: "Poste RH", x: 68, y: 58 },
    { id: "bdd", label: "Base Clients", x: 50, y: 84 },
  ];

  const THREAT_TEMPLATES = [
    {
      type: "ransomware",
      label: "Rançongiciel",
      symptom: "Chiffrement massif de fichiers (.lock)",
      color: "#ef4444",
      danger: 3,
      action: "isoler",
      ttl: 11,
      impact: { disponibilite: -5, integrite: -7, confidentialite: -2 },
    },
    {
      type: "malware",
      label: "Malware",
      symptom: "Exécutable suspect en mémoire (trojan.bin)",
      color: "#a855f7",
      danger: 2,
      action: "quarantaine",
      ttl: 11,
      impact: { disponibilite: -2, integrite: -6, confidentialite: -3 },
    },
    {
      type: "ddos",
      label: "Attaque DDoS",
      symptom: "Saturation SYN Flood (8 400 req/s)",
      color: "#f59e0b",
      danger: 3,
      action: "filtrer",
      ttl: 10,
      impact: { disponibilite: -8, integrite: 0, confidentialite: 0 },
    },
    {
      type: "ver",
      label: "Ver informatique",
      symptom: "Propagation latérale SMB sur le réseau",
      color: "#f97316",
      danger: 2,
      action: "isoler",
      ttl: 11,
      impact: { disponibilite: -4, integrite: -5, confidentialite: -2 },
    },
    {
      type: "intrusion",
      label: "Tentative d'intrusion",
      symptom: "Scan de ports & force brute SSH externe",
      color: "#ef4444",
      danger: 2,
      action: "bloquer",
      ttl: 11,
      impact: { disponibilite: -1, integrite: -3, confidentialite: -7 },
    },
    {
      type: "phishing",
      label: "Phishing",
      symptom: "Courriel usurpé avec pièce jointe piégée",
      color: "#ec4899",
      danger: 1,
      action: "bloquer",
      ttl: 12,
      impact: { disponibilite: 0, integrite: -2, confidentialite: -5 },
    },
    {
      type: "legitime",
      label: "Trafic légitime",
      symptom: "Synchronisation HTTPS interne autorisée",
      color: "#38bdf8",
      danger: 0,
      action: "autoriser",
      ttl: 11,
      impact: { disponibilite: 0, integrite: 0, confidentialite: 0 },
    },
  ];

  const ACTIONS = [
    { id: "bloquer", label: "Bloquer connexion" },
    { id: "quarantaine", label: "Mettre en quarantaine" },
    { id: "isoler", label: "Isoler machine" },
    { id: "filtrer", label: "Filtrer le trafic" },
    { id: "autoriser", label: "Autoriser (légitime)" },
  ];

  const BlackHat = {
    active: false,
    windowOpen: false,
    duration: 30,
    timeLeft: 30,
    totalToSpawn: 8,
    spawnedCount: 0,
    spawnTimer: 0,
    spawnInterval: 2.8,
    nextItemId: 1,
    items: [],
    selectedId: null,
    neutralized: 0,
    legitAllowed: 0,
    errors: 0,
    autoBlocked: 0,
    domBound: false,
    el: {},
    onFinished: null,
  };

  function hasProtection(state, id) {
    return Boolean(state && state.protections && state.protections.indexOf(id) !== -1);
  }

  function pickTemplate(state) {
    // Pondération influencée par les protections de la boutique
    const pool = [];
    THREAT_TEMPLATES.forEach(function (tpl) {
      let weight = tpl.type === "legitime" ? 2 : 3;
      if (tpl.type === "intrusion" && hasProtection(state, "parefeu")) weight = 1;
      if (tpl.type === "phishing" && hasProtection(state, "sensibilisation")) weight = 1;
      if (tpl.type === "ddos" && hasProtection(state, "antiddos")) weight = 2;
      for (let i = 0; i < weight; i++) pool.push(tpl);
    });
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function spawnThreat(state) {
    if (BlackHat.spawnedCount >= BlackHat.totalToSpawn) return;
    if (BlackHat.items.length >= 5) return;

    // Trouver un nœud libre si possible
    const occupied = BlackHat.items.map(function (it) {
      return it.node.id;
    });
    const freeNodes = NODES.filter(function (n) {
      return occupied.indexOf(n.id) === -1;
    });
    const node =
      freeNodes.length > 0
        ? freeNodes[Math.floor(Math.random() * freeNodes.length)]
        : NODES[Math.floor(Math.random() * NODES.length)];

    const tpl = pickTemplate(state);
    BlackHat.spawnedCount += 1;

    // Antivirus : neutralisation automatique occasionnelle d'un malware/rançongiciel
    if (
      (tpl.type === "malware" || tpl.type === "ransomware") &&
      hasProtection(state, "antivirus") &&
      Math.random() < 0.35
    ) {
      BlackHat.autoBlocked += 1;
      BlackHat.neutralized += 1;
      addLog("Antivirus : " + tpl.label + " neutralisé automatiquement sur " + node.label + ".", "ok");
      render();
      return;
    }

    let ttl = tpl.ttl;
    if (tpl.type === "intrusion" && hasProtection(state, "parefeu")) ttl += 3;
    if (tpl.type === "ddos" && hasProtection(state, "antiddos")) ttl += 4;

    const item = {
      id: BlackHat.nextItemId++,
      node: node,
      tpl: tpl,
      timeLeft: ttl,
      maxTime: ttl,
    };
    BlackHat.items.push(item);
    if (!BlackHat.selectedId) BlackHat.selectedId = item.id;
    render();
  }

  function addLog(text, kind) {
    if (!BlackHat.el.log) return;
    const p = document.createElement("div");
    p.className = "bh-log-item bh-log--" + (kind || "info");
    p.textContent = text;
    BlackHat.el.log.insertBefore(p, BlackHat.el.log.firstChild);
    while (BlackHat.el.log.children.length > 6) {
      BlackHat.el.log.removeChild(BlackHat.el.log.lastChild);
    }
  }

  function applyDamage(state, impact, reason) {
    if (!state) return;
    const adjusted = {
      disponibilite: impact.disponibilite || 0,
      integrite: impact.integrite || 0,
      confidentialite: impact.confidentialite || 0,
    };
    if (hasProtection(state, "sauvegardes") && adjusted.integrite < 0) {
      adjusted.integrite = Math.round(adjusted.integrite * 0.5);
    }
    if (hasProtection(state, "antiddos") && adjusted.disponibilite < 0) {
      adjusted.disponibilite = Math.round(adjusted.disponibilite * 0.65);
    }
    CD.Moteur.appliquerImpactExterne(state, adjusted);
    if (CD.World) CD.World.synchroniserEtat(state);
    if (CD.UI) {
      CD.UI.preparerEcranJeu(state);
      CD.UI.majHud(state, CD.Player ? CD.Player.getZoneName() : "");
    }
    addLog(reason, "err");
  }

  function bindDom() {
    if (BlackHat.domBound) return;
    BlackHat.domBound = true;

    BlackHat.el = {
      banner: document.getElementById("pc-blackhat-banner"),
      btnOpen: document.getElementById("btn-ouvrir-blackhat"),
      modal: document.getElementById("blackhat-overlay"),
      btnMinimize: document.getElementById("btn-bh-reduire"),
      timerText: document.getElementById("bh-timer-text"),
      timerBar: document.getElementById("bh-timer-bar"),
      statsText: document.getElementById("bh-stats-text"),
      protectionsText: document.getElementById("bh-protections-text"),
      map: document.getElementById("bh-network-map"),
      selectedInfo: document.getElementById("bh-selected-info"),
      actions: document.getElementById("bh-actions"),
      log: document.getElementById("bh-log"),
    };

    CD.Watch.init(BlackHat.el, NODES, (id) => {
      if (!BlackHat.active || !BlackHat.windowOpen || !BlackHat.items.some((it) => it.id === id)) return;
      BlackHat.selectedId = id;
      render();
    });
    if (BlackHat.el.btnOpen) {
      BlackHat.el.btnOpen.addEventListener("click", function () {
        BlackHat.openWindow();
      });
    }
    if (BlackHat.el.btnMinimize) {
      BlackHat.el.btnMinimize.addEventListener("click", function () {
        BlackHat.closeWindow();
      });
    }
    if (BlackHat.el.actions) {
      BlackHat.el.actions.innerHTML = "";
      ACTIONS.forEach(function (act) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bouton bouton--mini bh-action-btn";
        btn.dataset.action = act.id;
        btn.textContent = act.label;
        btn.addEventListener("click", function () {
          BlackHat.handleAction(act.id);
        });
        BlackHat.el.actions.appendChild(btn);
      });
    }
  }

  function render() {
    bindDom();
    const el = BlackHat.el;
    if (!el.modal) return;

    if (el.banner) {
      el.banner.hidden = !BlackHat.active;
    }
    el.modal.hidden = !(BlackHat.active && BlackHat.windowOpen);
    if (!BlackHat.active) {
      CD.Watch.reset(el);
      return;
    }

    const pct = Math.max(0, Math.min(100, (BlackHat.timeLeft / BlackHat.duration) * 100));
    el.timerText.textContent = Math.ceil(BlackHat.timeLeft) + " s";
    el.timerBar.style.width = pct + "%";
    el.statsText.textContent =
      "Neutralisées : " +
      BlackHat.neutralized +
      " • Légitimes OK : " +
      BlackHat.legitAllowed +
      " • Erreurs : " +
      BlackHat.errors +
      " • Restantes : " +
      (BlackHat.totalToSpawn - BlackHat.spawnedCount + BlackHat.items.length);

    const state = BlackHat.currentState;
    if (el.protectionsText && state) {
      const ids = state.protections || [];
      el.protectionsText.textContent =
        ids.length > 0
          ? "Protections actives : " + ids.join(", ")
          : "Aucune protection réseau active (achetez-en à CYBER SHOP).";
    }

    CD.Watch.render(el, BlackHat.items, BlackHat.selectedId, hasProtection(state, "ids"));
  }

  BlackHat.start = function (state, onFinished) {
    if (BlackHat.active || !state) return false;
    bindDom();

    const cfg = CD.Config.evenementsDynamiques.blackHat;
    BlackHat.active = true;
    BlackHat.currentState = state;
    BlackHat.onFinished = onFinished || null;
    BlackHat.duration = cfg.dureeMin + Math.random() * (cfg.dureeMax - cfg.dureeMin);
    BlackHat.timeLeft = BlackHat.duration;
    BlackHat.totalToSpawn = cfg.menacesParDifficulte[state.difficulte] || 8;
    BlackHat.spawnedCount = 0;
    BlackHat.spawnInterval = Math.max(1.5, (BlackHat.duration * 0.72) / BlackHat.totalToSpawn);
    BlackHat.spawnTimer = 0.5;
    BlackHat.items = [];
    BlackHat.selectedId = null;
    BlackHat.neutralized = 0;
    BlackHat.legitAllowed = 0;
    BlackHat.errors = 0;
    BlackHat.autoBlocked = 0;

    if (BlackHat.el.log) BlackHat.el.log.innerHTML = "";
    addLog("ALERTE — INTRUSION DÉTECTÉE sur le réseau de l'entreprise.", "err");

    // Si le joueur est déjà devant l'ordinateur, ouvrir la fenêtre de surveillance
    BlackHat.windowOpen = Boolean(CD.Player && CD.Player.mode === "COMPUTER");

    CD.Direction.warn("Attaque Black Hat · Rejoignez le terminal");
    if (CD.UI) CD.UI.notifier("ALERTE — INTRUSION DÉTECTÉE ! Utilisez l'ordinateur.", "erreur");

    // Temps de trajet avant la première vague. Le moniteur permet de la lancer immédiatement.
    const pos = CD.Player.pos;
    const distance = Math.abs(pos.x) + Math.abs(pos.z + 1.8);
    BlackHat.approach = BlackHat.windowOpen ? 0 : Math.min(37, 7 + distance * 0.53);
    BlackHat.travelLeft = BlackHat.approach;
    if (!BlackHat.travelLeft) spawnThreat(state);
    render();
    return true;
  };

  BlackHat.openWindow = function () {
    if (!BlackHat.active) return;
    BlackHat.windowOpen = true;
    if (BlackHat.travelLeft > 0) {
      BlackHat.travelLeft = 0;
      spawnThreat(BlackHat.currentState);
    }
    render();
  };

  BlackHat.closeWindow = function () {
    BlackHat.windowOpen = false;
    render();
  };

  BlackHat.handleAction = function (actionId) {
    if (!BlackHat.active) return;
    const idx = BlackHat.items.findIndex(function (it) {
      return it.id === BlackHat.selectedId;
    });
    if (idx === -1) return;

    const item = BlackHat.items[idx];
    CD.Watch.result(item, actionId === item.tpl.action);
    BlackHat.items.splice(idx, 1);
    BlackHat.selectedId = BlackHat.items.length > 0 ? BlackHat.items[0].id : null;

    if (item.tpl.type === "legitime") {
      if (actionId === "autoriser") {
        BlackHat.legitAllowed += 1;
        addLog("Trafic légitime autorisé sur " + item.node.label + ".", "ok");
      } else {
        BlackHat.errors += 1;
        applyDamage(
          BlackHat.currentState,
          { disponibilite: -4, integrite: 0, confidentialite: 0 },
          "Erreur : trafic légitime bloqué sur " + item.node.label + " (-Disponibilité).",
        );
      }
    } else {
      if (actionId === item.tpl.action) {
        BlackHat.neutralized += 1;
        addLog(item.tpl.label + " neutralisé sur " + item.node.label + " !", "ok");
      } else {
        BlackHat.errors += 1;
        const partial = {
          disponibilite: Math.round((item.tpl.impact.disponibilite || 0) * 0.5),
          integrite: Math.round((item.tpl.impact.integrite || 0) * 0.5),
          confidentialite: Math.round((item.tpl.impact.confidentialite || 0) * 0.5),
        };
        applyDamage(
          BlackHat.currentState,
          partial,
          "Contre-mesure inadaptée contre " + item.tpl.label + " sur " + item.node.label + ".",
        );
      }
    }

    // Fin anticipée si toutes les menaces sont traitées
    if (BlackHat.spawnedCount >= BlackHat.totalToSpawn && BlackHat.items.length === 0) {
      BlackHat.finish();
      return;
    }
    render();
  };

  BlackHat.finish = function () {
    if (!BlackHat.active) return;
    const state = BlackHat.currentState;
    const cfg = CD.Config.evenementsDynamiques.blackHat;

    // Pénalité pour toute menace encore non traitée à la fin
    BlackHat.items.forEach(function (item) {
      if (item.tpl.type !== "legitime") {
        BlackHat.errors += 1;
        applyDamage(state, item.tpl.impact, item.tpl.label + " a réussi sur " + item.node.label + ".");
      }
    });

    const xpGain = BlackHat.neutralized * cfg.xpParMenace;
    const cleanBonus = BlackHat.errors === 0 && BlackHat.neutralized > 0 ? cfg.bonusBudgetClean : 0;

    if (state && state.statut === "en_cours") {
      CD.Moteur.appliquerImpactExterne(state, { xp: xpGain, budget: cleanBonus });
      if (cleanBonus) {
        CD.Shift.reward(0, 0);
        state.earnings += cleanBonus;
      }
    }

    const summary =
      "Attaque Black Hat terminée : " +
      BlackHat.neutralized +
      " menace(s) bloquée(s), " +
      BlackHat.errors +
      " erreur(s)" +
      (xpGain > 0 ? " (+" + xpGain + " XP" + (cleanBonus > 0 ? ", +" + cleanBonus + " €" : "") + ")" : "") +
      ".";

    if (BlackHat.errors > 0 && state?.statut === "en_cours") CD.Expedition.warn("glitch", 7);
    BlackHat.active = false;
    BlackHat.windowOpen = false;
    BlackHat.items = [];
    render();

    if (CD.UI) {
      CD.UI.notifier(summary, BlackHat.errors === 0 ? "succes" : "info");
      if (state) {
        CD.UI.preparerEcranJeu(state);
        CD.UI.majHud(state, CD.Player ? CD.Player.getZoneName() : "");
      }
    }
    if (CD.World && state) CD.World.synchroniserEtat(state);

    const cb = BlackHat.onFinished;
    BlackHat.onFinished = null;
    if (cb) cb(state);
  };

  const fields = [
    "duration",
    "timeLeft",
    "travelLeft",
    "approach",
    "totalToSpawn",
    "spawnedCount",
    "spawnTimer",
    "spawnInterval",
    "nextItemId",
    "selectedId",
    "neutralized",
    "legitAllowed",
    "errors",
    "autoBlocked",
  ];
  BlackHat.snapshot = function () {
    if (!this.active) return null;
    const a = Object.fromEntries(fields.map((k) => [k, this[k]]));
    a.items = this.items.map(({ node, tpl, id, timeLeft, maxTime }) => ({
      node: node.id,
      type: tpl.type,
      id,
      timeLeft,
      maxTime,
    }));
    return a;
  };
  BlackHat.valid = function (a) {
    return (
      fields.every((k) => Number.isFinite(a[k]) || (k === "selectedId" && a[k] === null)) &&
      a.duration > 0 &&
      a.timeLeft > 0 &&
      a.items.length <= 10 &&
      a.items.every(
        (t) =>
          NODES.some((n) => n.id === t.node) &&
          THREAT_TEMPLATES.some((m) => m.type === t.type) &&
          Number.isFinite(t.id) &&
          Number.isFinite(t.timeLeft) &&
          t.maxTime > 0,
      )
    );
  };
  BlackHat.restore = function (s, cb, a) {
    bindDom();
    this.currentState = s;
    this.onFinished = cb;
    this.active = true;
    this.windowOpen = false;
    for (const k of fields) this[k] = a[k];
    this.items = a.items.map((t) => ({
      id: t.id,
      node: NODES.find((n) => n.id === t.node),
      tpl: THREAT_TEMPLATES.find((m) => m.type === t.type),
      timeLeft: t.timeLeft,
      maxTime: t.maxTime,
    }));
    this.el.log.replaceChildren();
    addLog("Reprise de la surveillance du réseau.", "info");
    render();
  };
  BlackHat.reset = function () {
    BlackHat.active = false;
    BlackHat.windowOpen = false;
    BlackHat.items = [];
    BlackHat.selectedId = null;
    BlackHat.travelLeft = 0;
    BlackHat.currentState = null;
    BlackHat.onFinished = null;
    render();
  };

  BlackHat.update = function (dt, state) {
    if (!BlackHat.active) return;
    BlackHat.currentState = state;

    if (BlackHat.travelLeft > 0) {
      BlackHat.travelLeft = Math.max(0, BlackHat.travelLeft - dt);
      if (!BlackHat.travelLeft) spawnThreat(state);
      return;
    }
    BlackHat.timeLeft -= dt;
    BlackHat.spawnTimer -= dt;

    if (BlackHat.spawnTimer <= 0 && BlackHat.spawnedCount < BlackHat.totalToSpawn) {
      spawnThreat(state);
      BlackHat.spawnTimer = BlackHat.spawnInterval;
    }

    // Décompte des menaces actives
    let changed = false;
    for (let i = BlackHat.items.length - 1; i >= 0; i--) {
      const it = BlackHat.items[i];
      it.timeLeft -= dt;
      if (it.timeLeft <= 0) {
        BlackHat.items.splice(i, 1);
        changed = true;
        if (it.tpl.type !== "legitime") {
          CD.Watch.result(it, false);
          BlackHat.errors += 1;
          applyDamage(
            state,
            it.tpl.impact,
            "Expiration : " + it.tpl.label + " a compromis " + it.node.label + " !",
          );
        }
      }
    }

    if (
      changed &&
      !BlackHat.items.some(function (it) {
        return it.id === BlackHat.selectedId;
      })
    ) {
      BlackHat.selectedId = BlackHat.items.length > 0 ? BlackHat.items[0].id : null;
    }

    if (state && state.statut !== "en_cours") {
      BlackHat.finish();
      return;
    }

    if (
      BlackHat.timeLeft <= 0 ||
      (BlackHat.spawnedCount >= BlackHat.totalToSpawn && BlackHat.items.length === 0)
    ) {
      BlackHat.finish();
      return;
    }

    if (changed) {
      render();
    } else if (BlackHat.windowOpen && BlackHat.el.timerText) {
      // Mise à jour légère des compteurs uniquement, sans recréer les boutons cliquables
      const pct = Math.max(0, Math.min(100, (BlackHat.timeLeft / BlackHat.duration) * 100));
      BlackHat.el.timerText.textContent = Math.ceil(BlackHat.timeLeft) + " s";
      BlackHat.el.timerBar.style.width = pct + "%";
      BlackHat.items.forEach(CD.Watch.tick);
    }
  };

  CD.BlackHat = BlackHat;
})(window, document);
