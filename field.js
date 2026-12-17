/* Interventions de proximité. Une seule fenêtre possède les entrées à la fois. */
(function (CD) {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const panel = $("field"),
    title = $("field-title"),
    text = $("field-text"),
    content = $("field-content");
  const inputs = ["HDMI 2", "DisplayPort", "USB-C", "HDMI 1"];
  let gate,
    speech = "",
    cursor = 0,
    focus = null,
    tracked = null;
  const jobs = [
    {
      name: "Inès",
      device: "Point d’accès",
      where: "sur le bureau d’Inès",
      line: "Mon Wi-Fi décroche à chaque appel. Tu peux vérifier le canal du boîtier à deux antennes, sur mon bureau ?",
    },
    {
      name: "Sam",
      device: "Imprimante",
      where: "près du mur, côté Lou",
      line: "La feuille est restée en travers. L’imprimante est à côté de Lou. Débloque le papier avant de relancer mon dossier.",
    },
    {
      name: "Lou",
      device: "Écran",
      where: "sur le bureau de Lou",
      line: "",
    },
  ];
  function reset() {
    panel.hidden = true;
    content.replaceChildren();
    tracked = focus = null;
    speech = "";
    const night = CD.EventManager.currentState?.night || 1;
    jobs[2].port = inputs[(night - 1) % inputs.length];
    jobs[2].line =
      "J’ai déplacé mon écran. Il affiche « Aucun signal ». Le câble est branché sur la prise " +
      jobs[2].port +
      ". Tu peux regarder ?";
    for (const job of jobs) {
      job.done = false;
      job.asked = false;
      job.stage = 0;
    }
  }
  function show(tag, heading, description, kind = "task") {
    if (kind !== "talk") {
      speech = "";
      focus = null;
    }
    panel.className = kind;
    $("field-tag").textContent = tag;
    title.textContent = heading;
    text.textContent = description;
    content.replaceChildren();
    if (panel.hidden) {
      gate(true);
      panel.hidden = false;
      $("field-close").focus({ preventScroll: true });
    }
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    content.replaceChildren();
    focus = null;
    speech = "";
    gate(false);
  }
  function button(label, fn, primary = false) {
    const b = document.createElement("button");
    b.className = "bouton" + (primary ? " bouton--principal" : "");
    b.textContent = label;
    b.onclick = () => {
      if (!panel.hidden && content.contains(b) && !b.disabled) fn();
    };
    content.append(b);
    return b;
  }
  function talk(name, line, point, fn) {
    show("CONVERSATION", name, "", "talk");
    focus = point;
    cursor = 0;
    speech = line;
    button(fn ? "Voir le stock" : "Continuer", fn || close, true);
  }
  function speak(job) {
    const day = CD.EventManager.currentState.night;
    if (job.done)
      return talk(
        job.name,
        [
          "Ça tient. Le canal est enfin libre.",
          "Première impression sans bourrage ! J’ai gardé la feuille pour toi.",
          "Je retrouve mon bureau. Pendant une seconde, j’ai vu une porte dans l’écran.",
        ][jobs.indexOf(job)],
        job.face,
      );
    job.asked = true;
    CD.Save.dirty();
    tracked = job;
    const intro = [
      "",
      "Même incident à l’étage du dessous. ",
      "Le SOC dit que tout est normal. Regarde par toi-même. ",
      "Quelqu’un a laissé de la cendre sur mon clavier. ",
    ][CD.Expedition.cycle(day)];
    talk(job.name, intro + job.line, job.face);
  }
  function update(dt) {
    if (!speech || cursor >= speech.length) return;
    cursor += dt * 46;
    text.textContent = speech.slice(0, Math.floor(cursor));
  }
  function solve(job) {
    if (job.done || !job.asked) return;
    job.done = true;
    if (tracked === job) tracked = jobs.find((j) => j.asked && !j.done) || null;
    const { xpOffice } = CD.Config.service;
    const primeOffice =
      CD.Config.service.primeOffice +
      (CD.Expedition.cycle(CD.EventManager.currentState.night) === 1 ? 25 : 0);
    CD.Shift.reward(primeOffice, xpOffice);
    close();
    CD.Audio.playRepairSuccess();
    CD.UI.notifier(
      job.device + " · Service rétabli, +" + primeOffice + " € et " + xpOffice + " XP",
      "succes",
    );
  }
  function task(i) {
    const job = jobs[i];
    if (job.done) return CD.UI.notifier("Poste opérationnel", "info");
    if (!job.asked) return CD.UI.notifier("Parlez d’abord à " + job.name + ".", "info");
    const start = (detail) => show("OFFICE   /   " + job.name.toUpperCase(), job.device, detail);
    if (i === 0) {
      const quiet = Math.floor(Math.random() * 3);
      const signals = [1, 6, 11].map((c, k) => ({
        c,
        load: k === quiet ? 12 : 65 + Math.floor(Math.random() * 30),
      }));
      start("Les trois canaux sont disponibles. Choisissez le moins occupé pour relancer la connexion.");
      signals.forEach(({ c, load }) => {
        const b = button("Canal " + c + "   ·   " + load + " %", () => {
          if (load === 12) solve(job);
          else {
            text.textContent = "Canal encombré. Comparez les taux d’occupation.";
            b.disabled = true;
          }
        });
        b.style.background = "linear-gradient(90deg,#17617a " + load + "%,#102334 " + load + "%)";
      });
    } else if (i === 1) {
      const steps = ["Ouvrir le capot", "Retirer la feuille", "Fermer le capot", "Imprimer le test"];
      const log = [
        "Bourrage détecté dans le bac. Libérez le passage avant de relancer la file.",
        "Capot ouvert. La feuille bloque les galets.",
        "Passage dégagé. Sécurisez le bac.",
        "Prêt. Vérifiez le résultat avec une page de test.",
      ];
      start(log[job.stage]);
      const diagram = document.createElement("div");
      diagram.className = "printer step" + job.stage;
      diagram.innerHTML = "<i></i><b></b>";
      content.append(diagram);
      for (const k of [3, 0, 2, 1]) {
        button(steps[k], () => {
          if (k !== job.stage) {
            text.textContent = "Action impossible. " + log[job.stage];
            return;
          }
          CD.Save.dirty();
          if (++job.stage === 4) solve(job);
          else task(i);
        }).disabled = k < job.stage;
      }
    } else {
      start("Aucun signal. Sélectionnez l’entrée qui correspond au branchement indiqué par Lou.");
      for (const port of inputs) {
        button(port, () => {
          if (port === job.port) solve(job);
          else text.textContent = port + " · Aucun signal. Lou a utilisé la prise " + job.port + ".";
        });
      }
    }
  }
  function shop() {
    const s = CD.EventManager.currentState,
      fault = CD.ServerRepair.fault;
    focus = null;
    speech = "";
    show(
      "CYBER SHOP   /   PIÈCES",
      "Comptoir SAV · " + s.budget + " €",
      fault
        ? "Baie en panne · " + fault.log
        : "Stock limité à une unité par référence. Les protections sont sur les présentoirs.",
    );
    CD.ServerRepair.catalog.forEach((part, i) => {
      const price = CD.Field.partPrice(part);
      const need = fault === part;
      const emergency = need && s.budget < price;
      const owned = !!s.stock[part.id];
      const b = button(
        (need ? "★ " : "") +
          part.label +
          " · " +
          (owned ? "En stock" : emergency ? "Prêt de secours" : price + " €"),
        () => {
          if (panel.hidden || s.stock[part.id] || (!emergency && s.budget < price)) return;
          s.stock[part.id] = 1;
          CD.Save.dirty();
          if (!emergency) s.budget -= price;
          CD.Audio.playPurchase();
          CD.UI.preparerEcranJeu(s);
          CD.World.synchroniserEtat(s);
          shop();
        },
        need && !owned,
      );
      b.disabled = owned || (!emergency && s.budget < price);
    });
  }
  function arcade() {
    show(
      "DATA CAFE   /   ARCADE",
      "Dopamine.gg",
      "Site externe · dopamine-gg.vercel.app · Nouvel onglet",
      "arcade",
    );
    const img = new Image();
    img.src = CD.arcadeScreen;
    img.alt = "Accueil de Dopamine.gg, expérience fictive sans argent réel";
    content.append(img);
    button(
      "Ouvrir Dopamine.gg ↗",
      () => {
        window.open("https://dopamine-gg.vercel.app/", "_blank", "noopener,noreferrer");
        panel.hidden = true;
        content.replaceChildren();
        gate(false, true);
      },
      true,
    );
  }
  CD.Field = {
    partPrice(part) {
      return CD.Config.service.prixPieces[part.id];
    },
    init(fn) {
      gate = fn;
      $("field-close").onclick = close;
      reset();
    },
    reset,
    snapshot() {
      return {
        tracked: jobs.indexOf(tracked),
        jobs: jobs.map(({ asked, done, stage }) => ({ asked, done, stage })),
      };
    },
    restore(data) {
      jobs.forEach((j, i) => {
        const a = data.jobs[i];
        j.asked = a.asked;
        j.done = a.done;
        j.stage = a.stage;
      });
      tracked = jobs[data.tracked] || null;
    },
    update,
    close,
    talk,
    speak,
    task,
    show,
    button,
    arcade,
    jobs,
    vendor() {
      talk(
        "Malik",
        "Je tiens les pièces de rechange ici. Pour une panne urgente, je peux aussi te prêter la pièce si tu manques de budget.",
        [42.9, 1.63, 0],
        shop,
      );
    },
    get open() {
      return !panel.hidden;
    },
    get focus() {
      return focus;
    },
    get objective() {
      return tracked ? tracked.device + " · " + tracked.where + "  [E]" : "";
    },
  };
})(window.CD);
