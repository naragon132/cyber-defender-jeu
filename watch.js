/* Le moniteur ne crée aucun minuteur. Les six nœuds restent en place pendant
   toute la session. Leur sélection et leur échéance suivent BlackHat. */
(function (CD) {
  "use strict";
  const profiles = {
    ransomware: [
      "Verrou",
      "#ff6868",
      '<path d="M27 42V27a21 21 0 0 1 42 0v15M18 42l10-9h40l10 9v32l-11 9H29l-11-9Z"/><path d="M7 39v36m82-36v36M24 49h10m28 0h10M24 58h10m28 0h10"/><path class="diode" d="M48 46a8 8 0 0 1 4 15l3 11H41l3-11a8 8 0 0 1 4-15Z"/>',
    ],
    malware: [
      "Parasite",
      "#d98cff",
      '<path d="M39 25 25 7M57 25 71 7M31 34 8 25v15m57-6 23-9v15M25 51H8l-4 9m67-9h17l4 9M28 66 12 77l3 11m53-22 16 11-3 11"/><path d="m48 17 20 15v32L48 82 28 64V32Z"/><path class="diode" d="m48 32 10 16-10 18-10-18Z"/>',
    ],
    ddos: [
      "Essaim",
      "#ffb456",
      '<path d="M32 10h32l10 17v31L48 84 22 58V27ZM12 14 4 27v18m80-31 8 13v18M31 65 15 49m50 16 16-16"/><path class="diode" d="M32 26h32v7H32zm0 14h32v6H32zm8 14h16v6H40Z"/><path d="M6 62 26 82m64-20L70 82"/>',
    ],
    ver: [
      "Mue",
      "#ff9363",
      '<path d="M19 11 8 26l15 18 18-7 3-17-10-9ZM43 33l16 8m-11 7 11 3M41 62l-8 9 10 12 19 1 18-11 7-20-10-16H64L51 53Z"/><path class="diode" d="M18 22h7v7h-7zm12 0h6v7h-6z"/><path d="M61 44 82 57M53 54l21 20M43 66l12 16M28 74 9 83"/>',
    ],
    intrusion: [
      "Sonde",
      "#ff5e88",
      '<path d="M6 36V12h22m62 24V12H68M6 60v24h22m62-24v24H68M6 48Q48-8 90 48 48 104 6 48Z"/><circle cx="48" cy="48" r="20"/><circle class="diode" cx="48" cy="48" r="10"/>',
    ],
    phishing: [
      "Leurre",
      "#ff84d0",
      '<path d="M9 29h78v51H9ZM9 29l39 32 39-32M10 80l26-28m50 28L60 52"/><path d="M65 6v11q-13 22-28 0l7 1"/><path class="diode" d="M34 34h28L48 48Z"/>',
    ],
    legitime: [
      "Certificat",
      "#75e4c9",
      '<path d="M48 7 81 20v33L66 74 48 87 30 74 15 53V20Z"/><path d="m29 46 13 14 26-28" stroke-width="8"/>',
    ],
  };
  const nodes = new Map();
  let lastId = null;
  function icon(type) {
    const el = document.createElement("span");
    el.className = "signature " + type;
    el.setAttribute("aria-hidden", "true");
    el.style.setProperty("--signal", profiles[type][1]);
    el.innerHTML =
      '<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round">' +
      profiles[type][2] +
      "</svg>";
    return el;
  }
  function init(el, network, pick) {
    const grid = document.createElement("div");
    grid.className = "flow-grid";
    for (const node of network) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "bh-node";
      const title = document.createElement("strong");
      title.textContent = node.label;
      const label = document.createElement("span");
      label.className = "bh-node-type";
      const ttl = document.createElement("span");
      ttl.className = "bh-node-ttl";
      b.addEventListener("click", () => {
        if (!b.disabled) pick(Number(b.dataset.itemId));
      });
      b.append(title, label, ttl);
      grid.append(b);
      nodes.set(node.id, { b, label, ttl });
    }
    const mast = document.createElement("div");
    mast.className = "flow-caption";
    mast.textContent = "TOPOLOGIE   /   06 HÔTES";
    const footer = document.createElement("div");
    footer.className = "flow-foot";
    footer.textContent = "Surveillance active";
    el.map.replaceChildren(mast, grid, footer);
  }
  function tick(item) {
    const tile = nodes.get(item.node.id);
    if (!tile || Number(tile.b.dataset.itemId) !== item.id) return;
    const left = Math.max(0, Math.ceil(item.timeLeft)) + " s";
    if (tile.ttl.textContent !== left) tile.ttl.textContent = left;
    const danger = item.timeLeft < 3 && item.tpl.danger > 0;
    tile.b.classList.toggle("surge", danger);
    if (item.id === lastId) {
      const timer = document.getElementById("selected-countdown");
      if (timer && timer.textContent !== left) timer.textContent = left;
    }
  }
  function render(el, items, id, hasIds) {
    const selected = items.find((a) => a.id === id);
    for (const [key, { b, label, ttl }] of nodes) {
      const item = items.find((a) => a.node.id === key);
      b.disabled = !item;
      b.classList.toggle("bh-node--alerte", !!item);
      b.classList.toggle("bh-node--selected", !!item && item === selected);
      b.setAttribute("aria-pressed", String(!!item && item === selected));
      if (!item) {
        b.querySelector(".signature")?.remove();
        delete b.dataset.itemId;
        delete b.dataset.type;
        label.textContent = "Stable";
        ttl.textContent = "";
        b.classList.remove("surge");
        b.style.removeProperty("--signal");
        continue;
      }
      b.classList.remove("accepted", "rejected");
      const type = item.tpl.type;
      if (b.dataset.type !== type) {
        b.querySelector(".signature")?.remove();
        b.prepend(icon(type));
        b.dataset.type = type;
        b.style.setProperty("--signal", profiles[type][1]);
      }
      b.dataset.itemId = item.id;
      label.textContent =
        item.tpl.label + (hasIds ? (type === "legitime" ? " · vérifié" : " · alerte IDS") : "");
    }
    const ref = selected?.id ?? null;
    if (lastId !== ref || !selected) {
      lastId = ref;
      const info = el.selectedInfo;
      info.replaceChildren();
      if (selected) {
        const { tpl, node } = selected,
          [name, color] = profiles[tpl.type];
        const text = document.createElement("div"),
          title = document.createElement("strong"),
          sub = document.createElement("span"),
          desc = document.createElement("p");
        sub.className = "flow-family";
        sub.style.color = color;
        sub.textContent =
          name.toUpperCase() + "  /  " + (tpl.danger ? "RISQUE " + tpl.danger + " SUR 3" : "TRAFIC VÉRIFIÉ");
        title.textContent = node.label + " · " + tpl.label;
        desc.textContent = tpl.symptom + " · ";
        const timer = document.createElement("b");
        timer.id = "selected-countdown";
        desc.append(timer);
        text.append(sub, title, desc);
        info.append(icon(tpl.type), text);
      } else info.textContent = "En attente d’un signal réseau.";
    }
    items.forEach(tick);
    for (const button of el.actions.children) button.disabled = !selected;
  }
  function result(item, ok) {
    const target = document.querySelector(".flow-foot");
    if (!target) return;
    target.className = "flow-foot " + (ok ? "success" : "failure");
    target.textContent =
      item.node.label +
      "   /   " +
      (ok ? (item.tpl.danger ? "Menace neutralisée" : "Flux autorisé") : "Incident détecté");
    const b = nodes.get(item.node.id).b;
    b.classList.remove("accepted", "rejected");
    void b.offsetWidth;
    b.classList.add(ok ? "accepted" : "rejected");
  }
  function reset(el) {
    if (!nodes.size) return;
    render(el, [], null, false);
    for (const { b } of nodes.values()) b.classList.remove("accepted", "rejected");
    const f = el.map.querySelector(".flow-foot");
    f.className = "flow-foot";
    f.textContent = "Surveillance active";
  }
  CD.Watch = { init, render, result, tick, reset };
})(window.CD);
