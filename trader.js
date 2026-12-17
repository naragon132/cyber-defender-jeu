/* Une seule source de prix et d’identifiants pour la boutique et la sauvegarde. */
(function (CD) {
  "use strict";
  const prices = CD.Config.chateau.prix;
  const stock = [
    ["edge", "Fil de givre", prices.edge, "Portée de lame accrue et gardiens bannis en un coup."],
    ["aegis", "Écu du guet", prices.aegis, "Prolonge le pare-feu jusqu’à 4 secondes."],
    ["sand", "Sablier de cuivre", prices.sand, "Réduit de 30 % la recharge des cinq pouvoirs."],
    [
      "lens",
      "Œil de cendre",
      prices.lens,
      "Double la durée du scan et prolonge la neutralisation des pièges.",
    ],
  ];
  function shop() {
    const s = CD.EventManager.currentState,
      f = CD.Field;
    if (!s?.realm.inside) return;
    f.show(
      "MAËLLE   /   RELAIS DE LA VEILLEUSE",
      "Les trésors du guet",
      "Bourse · " + s.budget + " €   ·   Équipement permanent pour cette campagne.",
      "trader",
    );
    for (const [id, title, price, description] of stock) {
      const purchased = s.realm.gear.includes(id);
      const b = f.button(title + "   ·   " + (purchased ? "Équipé" : price + " €"), () => {
        if (!s.realm.inside || s.budget < price || s.realm.gear.includes(id)) return;
        s.budget -= price;
        s.realm.gear.push(id);
        CD.Audio.playPurchase();
        CD.Save.write();
        shop();
      });
      const hint = document.createElement("small");
      hint.textContent = description;
      b.append(hint);
      b.disabled = purchased || s.budget < price;
    }
    CD.Expedition.shop(shop);
    if (s.realm.arrived)
      f.button(
        "Retour au dernier sceau",
        () => {
          f.close();
          CD.Realm.returnToGate();
        },
        true,
      );
  }
  function meet() {
    if (!CD.Realm.inside) return;
    CD.Field.talk(
      "Maëlle, la Veilleuse",
      CD.EventManager.currentState.expedition.chiefs.length === 3
        ? "Trois gardiens tombés. Maintenant, lis la dernière page du journal. Si tu te réveilles avant moi, garde la coupe."
        : CD.EventManager.currentState.expedition.keys.length
          ? "Les gardiens frappent dans le cercle rouge. Lève ton pare-feu juste avant le choc. Leur propre force te servira."
          : "Je garde le pont depuis la chute des archives. Après la première porte, va vers l’est. Derrière le fragment, un escalier descend aux citernes. Leurs journaux parlent de toi.",
      [162.27, 1.81, -10.25],
      shop,
    );
  }
  function build(root, k) {
    const { box, crystal, rock, pillar, spire, object, group, wall, target } = k;
    const tent = group(root, 2.38, 0, -10.25);
    tent.rotation.y = -Math.PI / 2;
    const put = (...args) => object(tent, ...args);
    const wood = 0x613326,
      gold = 0xd79853,
      velvet = 0x672849,
      cyan = 0x94ffff;
    wall(2.42, 10.25, 1.82, 3.54);
    for (const side of [-1, 1]) {
      put(pillar, 1.61 * side, 1.24, 0.8, 0.059, 2.48, 0.06, wood);
      put(pillar, 1.61 * side, 1.24, -0.85, 0.059, 2.48, 0.06, wood);
      put(crystal, 1.61 * side, 2.59, 0.8, 0.086, 0.22, 0.086, gold);
      put(box, side * 0.88, 2.79, 0, 1.95, 0.11, 2.12, velvet).rotation.z = -side * 0.36;
      for (let i = 0; i < 5; i++)
        put(
          spire,
          side * (0.18 + i * 0.34),
          2.98 - i * 0.13,
          1.05,
          0.17,
          0.41,
          0.07,
          i % 2 ? velvet : gold,
        ).rotation.x = Math.PI;
      put(box, side * 1.41, 1.16, -0.77, 0.35, 2.3, 0.12, velvet);
      put(box, side * 1.32, 2.19, 0.9, 0.034, 0.46, 0.034, gold);
      put(pillar, side * 1.32, 1.89, 0.9, 0.105, 0.23, 0.105, 0xffbb60, true);
      put(spire, side * 1.32, 2.08, 0.9, 0.17, 0.16, 0.17, 0x443026);
      CD.Finish.halo(tent, side * 1.32, 1.88, 0.9, 0xff8439, 1.12);
    }
    put(box, 0, 1.2, -0.91, 3.3, 2.4, 0.11, wood);
    put(box, 0, 0.42, 0.64, 3.18, 0.84, 0.59, wood);
    put(box, 0, 0.86, 0.64, 3.36, 0.1, 0.76, 0x9a6547);
    put(box, 0, 0.48, 0.95, 1.17, 0.77, 0.04, velvet);
    put(box, 0, 0.48, 0.98, 0.44, 0.44, 0.031, gold).rotation.z = 0.785;
    put(crystal, 0, 0.48, 1.02, 0.16, 0.21, 0.03, cyan, true);
    const body = group(tent, 0, 0, 0.08);
    object(body, new THREE.CylinderGeometry(0.213, 0.46, 1.43, 12), 0, 0.715, 0, 1, 1, 1, 0x25445b);
    object(body, rock, 0, 1.37, 0, 0.43, 0.245, 0.35, 0x4c284d);
    const hood = group(body, 0, 1.68, 0);
    object(hood, rock, 0, 0, 0, 0.309, 0.346, 0.31, 0x683967);
    object(hood, rock, 0, -0.015, 0.145, 0.228, 0.245, 0.19, 0x12101f);
    object(hood, spire, 0, 0.296, -0.08, 0.28, 0.435, 0.248, 0x663760).rotation.x = -0.38;
    object(body, crystal, 0, 1.3, 0.34, 0.084, 0.144, 0.055, gold);
    for (const n of [-1, 1]) {
      object(hood, crystal, n * 0.08, 0.027, 0.325, 0.043, 0.018, 0.02, cyan, true);
      object(body, rock, n * 0.353, 1.16, 0.19, 0.15, 0.3, 0.144, 0x322c4e).rotation.x = -0.42;
      object(body, rock, n * 0.34, 0.986, 0.39, 0.09, 0.081, 0.099, 0x997256);
    }
    for (let j = 0; j < 4; j++) {
      const x = [-1.11, -0.66, 0.68, 1.13][j];
      put(pillar, x, 0.94, 0.71, 0.167, 0.06, 0.167, gold);
      put(crystal, x, 1.12, 0.71, 0.111, 0.17, 0.111, [cyan, 0xff8172, 0xfbd186, 0xbc8afd][j], true);
    }
    const plate = CD.Models.createSignboard(
      "LA VEILLEUSE",
      "RELIQUES   /   ARMURERIE",
      "#271926",
      "#b78651",
      "#ffe4ad",
    );
    plate.scale.setScalar(0.61);
    plate.position.set(0, 2.5, 0.9);
    tent.add(plate);
    const hit = target(tent, 0, 1.23, 0.54, 3.2, 2.46, 1.22, "veilleuse", "Parler à Maëlle", meet);
    return {
      hit,
      animate(t, d) {
        tent.visible = d < 31;
        hood.rotation.y = 0.25 * Math.sin(t * 0.86);
        hood.rotation.x = 0.07 * Math.cos(t * 2);
      },
    };
  }
  CD.Trader = { build, stock };
})(window.CD);
