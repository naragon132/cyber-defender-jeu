/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * serverRepair.js — Pannes physiques en salle des serveurs et 4 mini-jeux de
 * maintenance interactifs : Reconnexion des câbles, Remplacement de
 * composants, Redémarrage sécurisé et Régulation thermique.
 */
(function (window, document) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  const CABLE_DEFS = [
    { id: "c1", label: "A ▲", color: "#ef4444" },
    { id: "c2", label: "B ●", color: "#22d3ee" },
    { id: "c3", label: "C ■", color: "#22c55e" },
    { id: "c4", label: "D ◆", color: "#f59e0b" },
    { id: "c5", label: "E ★", color: "#a855f7" },
  ];

  const PART_DEFS = [
    { id: "psu", label: "Alimentation", log: "Alerte tension : rail 12V instable sur bloc d'alimentation." },
    { id: "hdd", label: "Disque dur", log: "Erreur E/S : secteurs défectueux détectés sur baie RAID." },
    { id: "ram", label: "Mémoire RAM", log: "Erreur critique ECC sur barrette mémoire DIMM-B2." },
    { id: "fan", label: "Ventilateur", log: "Tachymètre à 0 RPM : bloc de ventilation bloqué." },
    { id: "nic", label: "Carte réseau", log: "Perte de lien eth0 : contrôleur réseau hors service." },
  ];

  const REBOOT_CMDS = [
    { id: "CHK_FS", label: "CHK_FS" },
    { id: "SYNC_RAID", label: "SYNC_RAID" },
    { id: "MOUNT_VOL", label: "MOUNT_VOL" },
    { id: "START_NET", label: "START_NET" },
    { id: "VERIFY_SEC", label: "VERIFY_SEC" },
  ];

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  const ServerRepair = {
    active: false,
    modalOpen: false,
    faultyRackIndex: -1,
    miniGameType: "cables", // "cables" | "composants" | "reboot" | "thermique"
    penaltyTimer: 0,
    currentState: null,
    onCloseCallback: null,
    onSolvedCallback: null,
    domBound: false,
    el: {},
    // État interne des mini-jeux
    cables: null,
    parts: null,
    reboot: null,
    thermal: null,
  };

  function bindDom() {
    if (ServerRepair.domBound) return;
    ServerRepair.domBound = true;
    ServerRepair.el = {
      banner: document.getElementById("pc-server-banner"),
      overlay: document.getElementById("server-repair-overlay"),
      title: document.getElementById("sr-titre"),
      subtitle: document.getElementById("sr-sous-titre"),
      body: document.getElementById("sr-body"),
      status: document.getElementById("sr-status"),
      btnClose: document.getElementById("btn-sr-quitter"),
    };
    if (ServerRepair.el.btnClose) {
      ServerRepair.el.btnClose.addEventListener("click", function () {
        ServerRepair.closeModal();
      });
    }
  }

  function setStatus(text, type) {
    if (!ServerRepair.el.status) return;
    ServerRepair.el.status.textContent = text || "";
    ServerRepair.el.status.className = "sr-status sr-status--" + (type || "info");
  }

  function setupMiniGame(type) {
    ServerRepair.miniGameType = type;

    if (type === "cables") {
      ServerRepair.cables = {
        left: CABLE_DEFS.slice(),
        right: shuffle(CABLE_DEFS),
        selectedLeft: null,
        matched: [],
      };
    } else if (type === "composants") {
      const faulty = ServerRepair.fault;
      ServerRepair.parts = {
        faultyId: faulty.id,
        log: faulty.log,
        removed: false,
        spares: shuffle(PART_DEFS),
      };
    } else if (type === "reboot") {
      ServerRepair.reboot = {
        stage: 1,
        errors: 0,
        maxStage: 3,
        sequence: [],
        inputIndex: 0,
        revealing: true,
        revealIndex: 0,
        revealTimer: 0,
      };
      generateRebootStage();
    } else {
      ServerRepair.thermal = {
        temp: 78,
        fanPower: 35,
        stableTime: 0,
        targetTime: 4.5,
        heatWaveTimer: 0,
        heatLoad: 52,
      };
    }
  }

  function generateRebootStage() {
    const rb = ServerRepair.reboot;
    const len = 2 + rb.stage; // 3, 4, 5
    rb.sequence = [];
    for (let i = 0; i < len; i++) {
      rb.sequence.push(REBOOT_CMDS[Math.floor(Math.random() * REBOOT_CMDS.length)].id);
    }
    rb.inputIndex = 0;
    rb.revealing = true;
    rb.revealIndex = 0;
    rb.revealTimer = 0.72;
  }

  let controls;
  function clearControls() {
    if (controls) controls.abort();
    controls = null;
    if (ServerRepair.el.body) ServerRepair.el.body.replaceChildren();
  }

  function clearAttempt() {
    clearControls();
    ServerRepair.reboot = ServerRepair.thermal = null;
    ServerRepair.cables = ServerRepair.parts = null;
    setStatus("", "info");
  }

  function failAttempt(reason) {
    const type = ServerRepair.miniGameType;
    clearAttempt();
    controls = new AbortController();
    CD.Audio.playNotification("erreur");
    setStatus(reason, "err");
    const retry = document.createElement("button");
    retry.className = "bouton bouton--principal";
    retry.textContent = "Réessayer";
    retry.addEventListener(
      "click",
      () => {
        if (!ServerRepair.modalOpen || !ServerRepair.active || !retry.isConnected) return;
        setupMiniGame(type);
        setStatus("", "info");
        renderModal();
      },
      { signal: controls.signal },
    );
    ServerRepair.el.body.append(retry);
    retry.focus({ preventScroll: true });
  }

  function completeRepair() {
    if (!ServerRepair.active || !ServerRepair.modalOpen) return;
    const state = ServerRepair.currentState;
    const cfg = CD.Config.evenementsDynamiques.serverRepair;

    if (state && state.statut === "en_cours") {
      CD.Moteur.appliquerImpactExterne(state, {
        disponibilite: cfg.recompenseDisponibilite,
        xp: cfg.recompenseXp,
      });
    }

    CD.Shift.reward(CD.Config.service.primeBaie, 0);
    if (CD.Audio) CD.Audio.playRepairSuccess();
    const closeCb = ServerRepair.onCloseCallback;
    const solvedCb = ServerRepair.onSolvedCallback;
    ServerRepair.reset(false);
    if (CD.World && state) CD.World.synchroniserEtat(state);

    if (CD.UI) {
      CD.UI.notifier(
        "Serveur réparé · +" +
          CD.Config.service.primeBaie +
          " € (+" +
          cfg.recompenseDisponibilite +
          " Disponibilité, +" +
          cfg.recompenseXp +
          " XP)",
        "succes",
      );
      if (state) {
        CD.UI.preparerEcranJeu(state);
        CD.UI.majHud(state, CD.Player ? CD.Player.getZoneName() : "");
      }
    }

    try {
      if (solvedCb) solvedCb(state);
    } finally {
      if (closeCb) closeCb();
    }
  }

  function renderCables(body) {
    const c = ServerRepair.cables;
    ServerRepair.el.title.textContent =
      "Maintenance Baie #" + (ServerRepair.faultyRackIndex + 1) + " — Reconnexion des câbles";
    ServerRepair.el.subtitle.textContent =
      "Cliquez sur un connecteur à gauche puis sur son correspondant à droite (" +
      c.matched.length +
      "/" +
      c.left.length +
      ").";

    const wrap = document.createElement("div");
    wrap.className = "sr-cables-wrap";

    const colL = document.createElement("div");
    colL.className = "sr-cables-col";
    c.left.forEach(function (item) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton sr-port";
      const isMatched = c.matched.indexOf(item.id) !== -1;
      const isSel = c.selectedLeft === item.id;
      btn.style.borderColor = item.color;
      btn.textContent = item.label + (isMatched ? " ✓" : "");
      btn.disabled = isMatched;
      if (isSel) btn.classList.add("sr-port--selected");
      btn.addEventListener(
        "click",
        function () {
          c.selectedLeft = item.id;
          setStatus("Sélectionnez le port " + item.label + " à droite.", "info");
          renderModal();
        },
        { signal: controls.signal },
      );
      colL.appendChild(btn);
    });

    // Lignes SVG visuelles des connexions établies
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "sr-cables-svg");
    svg.setAttribute("viewBox", "0 0 120 260");
    c.matched.forEach(function (id) {
      const def = CABLE_DEFS.find(function (d) {
        return d.id === id;
      });
      const idxL = c.left.findIndex(function (d) {
        return d.id === id;
      });
      const idxR = c.right.findIndex(function (d) {
        return d.id === id;
      });
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", "0");
      line.setAttribute("y1", String(26 + idxL * 52));
      line.setAttribute("x2", "120");
      line.setAttribute("y2", String(26 + idxR * 52));
      line.setAttribute("stroke", def.color);
      line.setAttribute("stroke-width", "5");
      line.setAttribute("stroke-linecap", "round");
      svg.appendChild(line);
    });

    const colR = document.createElement("div");
    colR.className = "sr-cables-col";
    c.right.forEach(function (item) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton sr-port";
      const isMatched = c.matched.indexOf(item.id) !== -1;
      btn.style.borderColor = item.color;
      btn.textContent = item.label + (isMatched ? " ✓" : "");
      btn.disabled = isMatched;
      btn.addEventListener(
        "click",
        function () {
          if (!c.selectedLeft) {
            setStatus("Sélectionnez d'abord un port dans la colonne de gauche.", "info");
            return;
          }
          if (c.selectedLeft === item.id) {
            c.matched.push(item.id);
            c.selectedLeft = null;
            setStatus("Câble " + item.label + " reconnecté.", "ok");
            if (c.matched.length >= c.left.length) {
              completeRepair();
              return;
            }
          } else {
            c.selectedLeft = null;
            if (ServerRepair.currentState) {
              CD.Moteur.appliquerImpactExterne(ServerRepair.currentState, { disponibilite: -1 });
            }
            setStatus("Mauvaise connexion ! Court-circuit léger (-1 Disponibilité).", "err");
          }
          renderModal();
        },
        { signal: controls.signal },
      );
      colR.appendChild(btn);
    });

    wrap.appendChild(colL);
    wrap.appendChild(svg);
    wrap.appendChild(colR);
    body.appendChild(wrap);
  }

  function renderParts(body) {
    const p = ServerRepair.parts;
    ServerRepair.el.title.textContent =
      "Maintenance Baie #" + (ServerRepair.faultyRackIndex + 1) + " — Remplacement matériel";
    ServerRepair.el.subtitle.textContent =
      "Identifiez le composant en panne via le journal, retirez-le, puis installez la pièce neuve.";

    const diag = document.createElement("div");
    diag.className = "sr-diag-box";
    diag.textContent = "DIAGNOSTIC : " + p.log;
    body.appendChild(diag);

    const grid = document.createElement("div");
    grid.className = "sr-parts-grid";

    const rackCol = document.createElement("div");
    rackCol.className = "sr-parts-col";
    const h1 = document.createElement("h4");
    h1.textContent = "Emplacements du serveur";
    rackCol.appendChild(h1);

    PART_DEFS.forEach(function (part) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton sr-part-btn";
      const isFaulty = part.id === p.faultyId;

      if (isFaulty && p.removed) {
        btn.textContent = "[EMPLACEMENT VIDE — Installer la pièce neuve]";
        btn.classList.add("sr-part--empty");
        btn.disabled = true;
      } else {
        btn.textContent = part.label + " — Retirer";
        btn.addEventListener(
          "click",
          function () {
            if (isFaulty) {
              p.removed = true;
              setStatus("Composant retiré. Vérifiez le stock à droite.", "ok");
              renderModal();
            } else {
              setStatus("Ce composant fonctionne normalement ! Vérifiez le journal.", "err");
            }
          },
          { signal: controls.signal },
        );
      }
      rackCol.appendChild(btn);
    });

    const spareCol = document.createElement("div");
    spareCol.className = "sr-parts-col";
    const h2 = document.createElement("h4");
    h2.textContent = "Stock de pièces neuves";
    spareCol.appendChild(h2);

    const stock = ServerRepair.currentState.stock;
    if (!stock[p.faultyId]) {
      const guide = document.createElement("p");
      guide.textContent =
        "Pièce manquante. Fermez le diagnostic et passez au comptoir du Cyber Shop. Prêt gratuit si votre budget est insuffisant.";
      spareCol.append(guide);
    }
    p.spares
      .filter((part) => stock[part.id])
      .forEach(function (part) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bouton sr-part-btn";
        btn.textContent = "Installer : " + part.label;
        btn.disabled = !p.removed;
        btn.addEventListener(
          "click",
          function () {
            if (!p.removed) return;
            if (part.id === p.faultyId && stock[part.id]) {
              delete stock[part.id];
              completeRepair();
            } else {
              setStatus("Pièce incompatible pour cet emplacement !", "err");
            }
          },
          { signal: controls.signal },
        );
        spareCol.appendChild(btn);
      });

    grid.appendChild(rackCol);
    grid.appendChild(spareCol);
    body.appendChild(grid);
  }

  function renderReboot(body) {
    const rb = ServerRepair.reboot;
    ServerRepair.el.title.textContent =
      "Maintenance Baie #" + (ServerRepair.faultyRackIndex + 1) + " — Redémarrage sécurisé";
    ServerRepair.el.subtitle.textContent =
      "Étape " + rb.stage + "/" + rb.maxStage + " : mémorisez puis reproduisez la séquence système.";

    const seqBox = document.createElement("div");
    seqBox.className = "sr-seq-box";
    seqBox.setAttribute("aria-live", "polite");

    if (rb.revealing) {
      const label = document.createElement("p");
      label.textContent = "Lecture de la séquence d'amorçage...";
      seqBox.appendChild(label);

      const chips = document.createElement("div");
      chips.className = "sr-seq-chips";
      rb.sequence.forEach(function (cmd, idx) {
        const span = document.createElement("span");
        span.className = "badge " + (idx === rb.revealIndex ? "badge--axe sr-chip-active" : "");
        span.textContent = idx <= rb.revealIndex ? cmd : "••••";
        chips.appendChild(span);
      });
      seqBox.appendChild(chips);
    } else {
      const label = document.createElement("p");
      label.textContent = "Saisissez la séquence (" + rb.inputIndex + "/" + rb.sequence.length + ") :";
      seqBox.appendChild(label);

      const replayBtn = document.createElement("button");
      replayBtn.type = "button";
      replayBtn.className = "bouton bouton--mini";
      replayBtn.textContent = "Revoir la séquence";
      replayBtn.addEventListener(
        "click",
        function () {
          rb.revealing = true;
          rb.revealIndex = 0;
          rb.revealTimer = 0.72;
          rb.inputIndex = 0;
          renderModal();
        },
        { signal: controls.signal },
      );
      seqBox.appendChild(replayBtn);
    }
    body.appendChild(seqBox);

    const cmdRow = document.createElement("div");
    cmdRow.className = "sr-cmd-row";
    REBOOT_CMDS.forEach(function (cmd) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bouton sr-cmd-btn";
      btn.dataset.cmd = cmd.id;
      btn.textContent = cmd.label;
      btn.disabled = rb.revealing;
      btn.addEventListener(
        "click",
        function () {
          if (!ServerRepair.modalOpen || ServerRepair.reboot !== rb || rb.revealing) return;
          if (cmd.id === rb.sequence[rb.inputIndex]) {
            rb.inputIndex += 1;
            setStatus(
              "Commande " + cmd.label + " validée (" + rb.inputIndex + "/" + rb.sequence.length + ").",
              "ok",
            );
            if (rb.inputIndex >= rb.sequence.length) {
              if (rb.stage >= rb.maxStage) {
                completeRepair();
                return;
              }
              rb.stage += 1;
              generateRebootStage();
              setStatus("Étape validée ! Séquence suivante...", "ok");
            }
          } else {
            if (++rb.errors >= 3) return failAttempt("Trois erreurs de séquence. Relancez le redémarrage.");
            rb.inputIndex = 0;
            rb.revealing = true;
            rb.revealIndex = 0;
            rb.revealTimer = 0.72;
            setStatus("Erreur " + rb.errors + "/3 · Relecture en cours…", "err");
          }
          renderModal();
          if (!rb.revealing) body.querySelector('[data-cmd="' + cmd.id + '"]').focus({ preventScroll: true });
        },
        { signal: controls.signal },
      );
      cmdRow.appendChild(btn);
    });
    body.appendChild(cmdRow);
  }

  function renderThermal(body) {
    const th = ServerRepair.thermal;
    ServerRepair.el.title.textContent =
      "Maintenance Baie #" + (ServerRepair.faultyRackIndex + 1) + " — Régulation thermique";
    ServerRepair.el.subtitle.textContent =
      "Maintenez la température entre 45 °C et 65 °C pendant " + th.targetTime.toFixed(1) + " s.";

    const panel = document.createElement("div");
    panel.className = "sr-thermal-panel";

    const tempLabel = document.createElement("div");
    tempLabel.className = "sr-thermal-readout";
    tempLabel.id = "sr-thermal-temp";
    tempLabel.textContent = th.temp.toFixed(1) + " °C";
    panel.appendChild(tempLabel);

    const gaugeWrap = document.createElement("div");
    gaugeWrap.className = "sr-thermal-gauge";
    const safeZone = document.createElement("div");
    safeZone.className = "sr-thermal-safe";
    const needle = document.createElement("div");
    needle.className = "sr-thermal-needle";
    needle.id = "sr-thermal-needle";
    gaugeWrap.appendChild(safeZone);
    gaugeWrap.appendChild(needle);
    panel.appendChild(gaugeWrap);

    const fanRow = document.createElement("div");
    fanRow.className = "sr-fan-row";

    const btnMinus = document.createElement("button");
    btnMinus.type = "button";
    btnMinus.className = "bouton bouton--mini";
    btnMinus.textContent = "-10 %";
    btnMinus.addEventListener(
      "click",
      function () {
        th.fanPower = Math.max(0, th.fanPower - 10);
        const sl = document.getElementById("sr-fan-slider");
        const lb = document.getElementById("sr-fan-val");
        if (sl) sl.value = th.fanPower;
        if (lb) lb.textContent = th.fanPower + " %";
      },
      { signal: controls.signal },
    );

    const slider = document.createElement("input");
    slider.type = "range";
    slider.setAttribute("aria-label", "Ventilation en pourcentage");
    slider.id = "sr-fan-slider";
    slider.min = "0";
    slider.max = "100";
    slider.value = String(th.fanPower);
    slider.addEventListener(
      "input",
      function () {
        th.fanPower = Number(slider.value);
        const lb = document.getElementById("sr-fan-val");
        if (lb) lb.textContent = th.fanPower + " %";
      },
      { signal: controls.signal },
    );

    const btnPlus = document.createElement("button");
    btnPlus.type = "button";
    btnPlus.className = "bouton bouton--mini";
    btnPlus.textContent = "+10 %";
    btnPlus.addEventListener(
      "click",
      function () {
        th.fanPower = Math.min(100, th.fanPower + 10);
        const sl = document.getElementById("sr-fan-slider");
        const lb = document.getElementById("sr-fan-val");
        if (sl) sl.value = th.fanPower;
        if (lb) lb.textContent = th.fanPower + " %";
      },
      { signal: controls.signal },
    );

    const fanVal = document.createElement("span");
    fanVal.id = "sr-fan-val";
    fanVal.textContent = th.fanPower + " %";

    fanRow.appendChild(document.createTextNode("Ventilation : "));
    fanRow.appendChild(btnMinus);
    fanRow.appendChild(slider);
    fanRow.appendChild(btnPlus);
    fanRow.appendChild(fanVal);
    panel.appendChild(fanRow);

    const progLabel = document.createElement("p");
    progLabel.textContent = "Stabilisation dans la zone verte :";
    panel.appendChild(progLabel);

    const progOuter = document.createElement("div");
    progOuter.className = "barre-conteneur";
    const progInner = document.createElement("div");
    progInner.className = "barre-remplissage";
    progInner.id = "sr-thermal-progress";
    progOuter.appendChild(progInner);
    panel.appendChild(progOuter);

    body.appendChild(panel);
    updateThermalDom();
  }

  function updateThermalDom() {
    const th = ServerRepair.thermal;
    if (!th) return;
    const tempEl = document.getElementById("sr-thermal-temp");
    const needleEl = document.getElementById("sr-thermal-needle");
    const progEl = document.getElementById("sr-thermal-progress");
    if (tempEl) {
      tempEl.textContent = th.temp.toFixed(1) + " °C";
      tempEl.style.color = th.temp >= 45 && th.temp <= 65 ? "#22c55e" : th.temp > 75 ? "#ef4444" : "#f59e0b";
    }
    if (needleEl) {
      const pct = Math.max(0, Math.min(100, ((th.temp - 20) / 85) * 100));
      needleEl.style.left = pct + "%";
    }
    if (progEl) {
      progEl.style.width = Math.min(100, (th.stableTime / th.targetTime) * 100) + "%";
    }
  }

  function renderModal() {
    bindDom();
    const el = ServerRepair.el;
    if (!el.overlay || !el.body) return;

    el.overlay.hidden = !(ServerRepair.active && ServerRepair.modalOpen);
    if (!ServerRepair.active || !ServerRepair.modalOpen) return;

    clearControls();
    controls = new AbortController();
    if (ServerRepair.miniGameType === "cables") renderCables(el.body);
    else if (ServerRepair.miniGameType === "composants") renderParts(el.body);
    else if (ServerRepair.miniGameType === "reboot") renderReboot(el.body);
    else renderThermal(el.body);
  }

  ServerRepair.triggerFailure = function (state, forcedType, onSolved, saved = null) {
    if (ServerRepair.active || !state || state.statut !== "en_cours") return false;
    bindDom();

    const alias = String(forcedType || "")
      .trim()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/^sr[-_]/, "");
    forcedType = ["temperature", "themperature", "thermal"].includes(alias) ? "thermique" : alias;
    if (["piece", "pieces"].includes(forcedType)) forcedType = "composants";
    const types = ["cables", "composants", "reboot", "thermique"];
    const type =
      forcedType && types.indexOf(forcedType) !== -1
        ? forcedType
        : types[Math.floor(Math.random() * types.length)];

    ServerRepair.active = true;
    CD.Save.dirty();
    ServerRepair.modalOpen = false;
    ServerRepair.currentState = state;
    ServerRepair.faultyRackIndex = Math.floor(Math.random() * 4);
    ServerRepair.penaltyTimer = 0;
    ServerRepair.onSolvedCallback = onSolved || null;

    ServerRepair.miniGameType = type;
    ServerRepair.fault =
      type === "composants" ? PART_DEFS[Math.floor(Math.random() * PART_DEFS.length)] : null;
    if (saved) {
      ServerRepair.faultyRackIndex = saved.index;
      ServerRepair.penaltyTimer = saved.timer;
      ServerRepair.fault = PART_DEFS.find((p) => p.id === saved.part) || null;
    }
    setStatus("", "info");

    if (CD.World) CD.World.setFaultyRack(ServerRepair.faultyRackIndex);
    if (CD.Player.mode === "COMPUTER") CD.UI.preparerEcranJeu(state);
    if (ServerRepair.el.banner) ServerRepair.el.banner.hidden = false;
    CD.Direction.warn("Panne matérielle · Baie " + (ServerRepair.faultyRackIndex + 1));
    if (CD.UI) {
      CD.UI.notifier(
        "PANNE MATÉRIELLE — Intervention requise en salle serveur (Baie #" +
          (ServerRepair.faultyRackIndex + 1) +
          ")",
        "erreur",
      );
    }
    return true;
  };

  ServerRepair.openModal = function (onClose) {
    if (!ServerRepair.active || ServerRepair.modalOpen || ServerRepair.currentState.statut !== "en_cours")
      return false;
    setupMiniGame(ServerRepair.miniGameType);
    bindDom();
    ServerRepair.onCloseCallback = onClose || null;
    ServerRepair.modalOpen = true;
    CD.Direction.clearWarning();
    setStatus("", "info");
    renderModal();
    const initial =
      ServerRepair.el.body.querySelector("input") ||
      ServerRepair.el.body.querySelector("button:not(:disabled)") ||
      ServerRepair.el.btnClose;
    if (initial) initial.focus({ preventScroll: true });
    return true;
  };

  ServerRepair.closeModal = function () {
    if (!ServerRepair.modalOpen) return;
    clearAttempt();
    ServerRepair.modalOpen = false;
    if (ServerRepair.el.overlay) ServerRepair.el.overlay.hidden = true;
    const cb = ServerRepair.onCloseCallback;
    ServerRepair.onCloseCallback = null;
    if (cb) cb();
  };

  ServerRepair.reset = function (restoreInput = true) {
    const resume = restoreInput && ServerRepair.modalOpen && ServerRepair.onCloseCallback;
    clearAttempt();
    ServerRepair.penaltyTimer = 0;
    ServerRepair.miniGameType = null;
    ServerRepair.fault = null;
    ServerRepair.active = false;
    ServerRepair.modalOpen = false;
    ServerRepair.faultyRackIndex = -1;
    ServerRepair.currentState = null;
    ServerRepair.onCloseCallback = null;
    ServerRepair.onSolvedCallback = null;
    if (ServerRepair.el.overlay) ServerRepair.el.overlay.hidden = true;
    if (ServerRepair.el.banner) ServerRepair.el.banner.hidden = true;
    if (CD.World) CD.World.setFaultyRack(-1);
    if (resume) resume();
  };

  ServerRepair.cool = function () {
    const th = ServerRepair.thermal;
    if (!ServerRepair.modalOpen || !th || !ServerRepair.active) return false;
    th.temp = 55;
    th.stableTime = 0;
    th.heatWaveTimer = 0;
    th.fanPower = Math.round(th.heatLoad / 0.85);
    const slider = document.getElementById("sr-fan-slider");
    if (slider) {
      slider.value = th.fanPower;
      slider.dispatchEvent(new Event("input"));
    }
    updateThermalDom();
    return true;
  };

  ServerRepair.update = function (dt, state) {
    if (!Number.isFinite(dt) || dt <= 0 || document.hidden) return;
    if (ServerRepair.modalOpen && dt > 0.05) {
      // Pas bornés, y compris si le rendu ralentit pendant une tentative.
      for (let remaining = Math.min(dt, 0.25); remaining > 1e-8 && ServerRepair.modalOpen; remaining -= 0.05)
        ServerRepair.update(Math.min(0.05, remaining), state);
      return;
    }
    if (!ServerRepair.active || state !== ServerRepair.currentState || state.statut !== "en_cours") return;
    const cfg = CD.Config.evenementsDynamiques.serverRepair;

    if (ServerRepair.modalOpen) {
      if (ServerRepair.miniGameType === "reboot" && ServerRepair.reboot && ServerRepair.reboot.revealing) {
        const rb = ServerRepair.reboot;
        rb.revealTimer -= dt;
        if (rb.revealTimer <= 0) {
          rb.revealIndex += 1;
          rb.revealTimer += 0.66;
          if (rb.revealIndex >= rb.sequence.length) {
            rb.revealing = false;
          }
          renderModal();
          if (!rb.revealing) ServerRepair.el.body.querySelector(".sr-cmd-btn").focus({ preventScroll: true });
        }
      } else if (ServerRepair.miniGameType === "thermique" && ServerRepair.thermal) {
        const th = ServerRepair.thermal;
        th.heatWaveTimer += dt;
        if (th.heatWaveTimer >= 2.2) {
          th.heatWaveTimer -= 2.2;
          th.heatLoad = 44 + Math.random() * 16;
        }
        const before = th.temp;
        const cooling = th.fanPower * 0.85;
        th.temp += (th.heatLoad - cooling) * dt * 0.45;
        if (th.temp >= 105 || th.temp <= 20)
          return failAttempt("Seuil critique atteint. Ajustez la ventilation plus tôt.");
        setStatus(
          "H · Froid × " +
            state.expedition.cool +
            "    /    Ventilation ≈ " +
            Math.round(th.heatLoad / 0.85) +
            " % · " +
            th.stableTime.toFixed(1) +
            " / 4,5 s",
          "info",
        );

        if (th.temp >= 45 && th.temp <= 65) {
          // Ne compter que la fraction de ce pas réellement passée dans la zone verte.
          const entry = Math.max(45, Math.min(65, before));
          th.stableTime += before === th.temp ? dt : (dt * (th.temp - entry)) / (th.temp - before);
          if (th.stableTime >= th.targetTime) {
            completeRepair();
            return;
          }
        } else {
          th.stableTime = 0;
        }
        updateThermalDom();
      }
      return;
    }

    // Pénalité progressive raisonnable si la panne est ignorée longtemps
    if (state && state.statut === "en_cours" && state.disponibilite > 18) {
      ServerRepair.penaltyTimer += dt;
      if (ServerRepair.penaltyTimer >= cfg.intervallePenalite) {
        ServerRepair.penaltyTimer = 0;
        if (CD.Expedition.warn(null, 0)) return;
        CD.Moteur.appliquerImpactExterne(state, { disponibilite: -cfg.penaliteDisponibilite });
        if (CD.World) CD.World.synchroniserEtat(state);
        if (CD.UI) {
          CD.UI.preparerEcranJeu(state);
          CD.UI.majHud(state, CD.Player ? CD.Player.getZoneName() : "");
        }
      }
    }
  };

  ServerRepair.catalog = PART_DEFS;
  CD.ServerRepair = ServerRepair;
})(window, document);
