/* Les salles de sauvegarde sont des embranchements facultatifs.
   Les séquences restent locales à la fenêtre et seule la victoire est persistée. */
(function (CD) {
  "use strict";
  const titles = [
    "Observatoire des signes",
    "Fonderie de l’aube",
    "Caveau des clés",
    "Tour des copistes",
    "Salle des marées",
    "Chambre des jumeaux",
    "Roseraie de verre",
    "Reliquaire du givre",
    "Oratoire des braises",
  ];
  const side = (i) => (i % 2 === 0 ? -1 : 1);
  const runes = ["Lune", "Cendre", "Onde", "Corne"];
  function puzzle(i) {
    const f = CD.Field,
      s = CD.EventManager.currentState,
      r = s.realm;
    if (!r.inside || f.open) return;
    function reward() {
      f.show(
        "RELAIS DU GUET",
        titles[i],
        "La connexion avec Maëlle est stable. Vous pouvez rejoindre son échoppe ou repartir à pied.",
        "trial",
      );
      f.button(
        "Rejoindre Maëlle",
        () => {
          f.close();
          CD.Realm.visitCamp();
        },
        true,
      );
    }
    if (r.vaults.includes(i)) return reward();
    const sequence = Array.from(
      { length: 3 + Math.floor(i / 3) },
      (_, n) => (i + r.curse + n * 3 + Math.floor(n / 3)) % 4,
    );
    const answer = [...sequence].reverse();
    let progress = 0;
    f.show(
      "MIROIR   /   " + (i + 1),
      titles[i],
      "Le relais fonctionne en miroir. Activez les runes de droite à gauche pour rétablir la liaison.",
      "trial",
    );
    const line = document.createElement("p");
    line.className = "runes";
    const labels = sequence.map((n) => {
      const el = document.createElement("span");
      el.textContent = runes[n];
      line.append(el);
      return el;
    });
    document.getElementById("field-content").append(line);
    runes.forEach((name, n) =>
      f.button(name, () => {
        if (r.vaults.includes(i)) return;
        if (answer[progress] !== n) {
          f.close();
          CD.Realm.misfire(i);
          return;
        }
        labels[sequence.length - 1 - progress].classList.add("lit");
        progress++;
        CD.Audio.playNotification("info");
        if (progress === answer.length) {
          r.vaults.push(i);
          CD.Shift.reward(...CD.Config.chateau.recompenses.miroir);
          CD.Save.write();
          CD.Audio.playRepairSuccess();
          CD.UI.notifier(
            "Relais du guet rétabli · +" + CD.Config.chateau.recompenses.miroir[0] + " €",
            "succes",
          );
          reward();
        }
      }),
    );
  }
  function build(g, kit, i, depth, tone) {
    const { box, crystal, rock, pillar, batch, object, sign, target, wall } = kit;
    const n = side(i),
      mid = n * 12.3,
      add = (...args) => batch(g, ...args);
    add(box, mid, -0.2, 11.88, 12.58, 0.4, 7.77, 0x35384a);
    add(box, mid, 7.33, 11.88, 12.58, 0.66, 7.77, 0x181729);
    for (const [x, u, w, b] of [
      [6.2 * n, 11.93, 0.44, 7.75],
      [18.45 * n, 11.93, 0.44, 7.75],
      [mid, 15.64, 12.6, 0.38],
    ]) {
      wall(x, depth + u, w, b);
      add(box, x, 3.55, u, w, 7.1, b, 0x342e49);
    }
    sign(g, titles[i].toUpperCase(), "RELAIS   /   " + (i + 1), n * 14, 3.45, 7.72);
    add(box, n * 14, 4.84, 8, 2.94, 4.32, 0.48, 0x382e4c);
    // Une passerelle décalée mène au miroir.
    for (let j = 0; j < 14; j++) {
      const d = 9.04 + Math.floor(j / 7) * 5.28,
        x = n * (7.53 + (j % 7) * 1.6);
      if (j === 4 || j === 3 || j === 5) continue;
      if (i % 3 === 0) {
        add(pillar, x, 1.98, d, 0.27, 3.96, 0.27, 0x625374);
        add(crystal, x, 4.5, d, 0.3, 0.82, 0.3, tone, true);
      } else if (i % 3 === 1) {
        add(rock, x, 0.54, d, 0.68, 0.89, 0.71, 0x464062);
        add(crystal, x, 1.52, d, 0.31, 0.89, 0.34, tone, true);
      } else {
        add(box, x, 1.55, d, 1.27, 3.1, 0.76, 0x161624);
        for (let l = 0; l < 9; l++)
          add(box, x, 0.24 + 0.31 * l, d - 0.42, 0.99, 0.064, 0.04, l % 3 ? tone : 0xff715d, true);
      }
      wall(x, depth + d, 1.3, 1.01);
    }
    const x = n * 8.46;
    add(pillar, x, 0.52, 11.68, 0.74, 1.04, 0.74, 0x7d685e);
    wall(x, depth + 11.68, 1.48, 1.48);
    object(g, crystal, x, 1.5, -11.68, 0.36, 0.61, 0.36, tone, true);
    const ring = object(
      g,
      new THREE.TorusGeometry(0.92, 0.053, 6, 36),
      x,
      1.57,
      -11.68,
      1,
      1,
      1,
      0xe6b55f,
      true,
    );
    ring.rotation.y = (n * Math.PI) / 2;
    CD.Finish.halo(g, x, 1.69, -11.68, tone, 3.4);
    target(g, x, 1.39, -11.68, 1.56, 2.66, 1.56, "mirror" + i, "Activer le miroir", () => puzzle(i));
  }
  CD.Vaults = { titles, side, build };
})(window.CD);
