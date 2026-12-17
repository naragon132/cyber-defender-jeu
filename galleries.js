/* Trois boucles latérales sur des altitudes différentes. Le repère local de
   chaque boucle a pour origine la première porte de son étage. */
(function (CD) {
  "use strict";
  const T = THREE,
    floors = [
      {
        name: "Les citernes noyées",
        side: 1,
        h: -3,
        color: 0x5de6dd,
        boss: "Le Noyé",
        rooms: ["Puits des courriers", "Bassin de quarantaine", "Écluse des témoins"],
      },
      {
        name: "La tour des horloges",
        side: -1,
        h: 4,
        color: 0xf9b967,
        boss: "La Pendulière",
        rooms: ["Atelier des clés", "Mécanisme des heures", "Beffroi du guet"],
      },
      {
        name: "Les jardins suspendus",
        side: 1,
        h: 5,
        color: 0xe893ef,
        boss: "Le Roi sans visage",
        rooms: ["Conservatoire", "Cour des épines", "Belvédère du roi"],
      },
    ];
  const notes = [
    "Le messager portait ma signature. Je l’ai fait rappeler par le guet. Le vrai dormait encore.",
    "La brèche portait le sceau d’un faux artisan. Seuls les correctifs vérifiés de la forge l’ont refermée.",
    "La même clé ouvrait toutes les cellules. Au premier vol, il a fallu les remplacer toutes.",
    "Nous avons caché les archives sous un chiffre. Maëlle en garde la clé de l’autre côté du pont.",
    "Les hôtes avaient accès au trésor. J’ai enfin séparé leur réseau du nôtre.",
    "Une demande de connexion au milieu du sommeil. J’ai refusé, puis réveillé le guet.",
    "Le roi exigeait les codes. J’ai demandé à l’intendant de confirmer son identité.",
    "Quand les ronces ont tout chiffré, il nous restait une sauvegarde saine, vérifiée et déconnectée.",
    "Je t’ai laissé un accès en lecture seule. Tu n’as besoin que du dernier feuillet. Tu es mon prochain réveil.",
  ];
  const start = (f) => 46 + 48 * f,
    here = () => CD.EventManager.currentState;
  const say = (m, type = "info") => CD.UI.notifier(m, type);
  function locate(x, z) {
    const f = Math.floor((z - 46) / 48),
      data = floors[f];
    if (!data || x * data.side < 18.6) return null;
    const d = z - start(f),
      a = Math.abs(x),
      j = Math.max(0, Math.min(2, Math.floor((d + 4) / 16)));
    return {
      f,
      d,
      a,
      j,
      data,
      zone: a < 25 ? "Escalier · " + data.name : a < 31 ? data.name : data.rooms[j],
    };
  }
  function height(x, z) {
    const p = locate(x, z);
    return p ? p.data.h * T.MathUtils.clamp((p.a - 19) / 6, 0, 1) : 0;
  }
  function atlas(s, line) {
    const e = s.expedition;
    line(
      "Depuis la première nef de chaque étage, contournez le fragment au fond de l’aile indiquée. Restaurez le réseau, affrontez le gardien, puis activez le relais au nord.",
    );
    const grid = document.createElement("div");
    grid.className = "floor-plan";
    floors.forEach(({ name, side }, f) => {
      const row = document.createElement("div");
      const label = document.createElement("strong");
      label.textContent = f + 1 + "  /  " + (side > 0 ? "Est" : "Ouest") + " · " + name;
      row.append(label);
      for (const [key, text] of [
        ["keys", "Clé"],
        ["chiefs", "Gardien"],
        ["links", "Traversée"],
      ]) {
        const node = document.createElement("span");
        node.textContent = text;
        node.className = e[key].includes(f) ? "done" : "";
        row.append(node);
      }
      grid.append(row);
    });
    document.getElementById("field-content").append(grid);
    line(
      "L · Éclair    /    F · Onde    /    C · Bouclier    /    V · Ruée    /    X · Scan    /    R · Quitter le rêve",
    );
  }
  function showNote(f, j) {
    const index = f * 3 + j,
      s = here(),
      e = s.expedition;
    if (!e.logs.includes(index)) {
      e.logs.push(index);
      CD.Shift.reward(18, 9);
      CD.Save.write();
    }
    CD.Field.show(
      "JOURNAL DU VEILLEUR    /    0" + (index + 1),
      CD.Trials[index].name,
      notes[index],
      "trial",
    );
  }
  // Chaque motif est produit par une suite de coups réversibles sur la grille.
  const masks = Array.from({ length: 9 }, (_, i) =>
    [i, i > 2 ? i - 3 : -1, i < 6 ? i + 3 : -1, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].reduce(
      (a, n) => (n < 0 ? a : a | (1 << n)),
      0,
    ),
  );
  function board(f, curse) {
    let v = 511;
    for (let i = 0; i < 3 + f; i++) v ^= masks[(curse + f * 2 + i * 4) % 9];
    return v;
  }
  function puzzle(f, sync) {
    const s = here(),
      e = s.expedition,
      field = CD.Field;
    if (e.keys.includes(f)) return say("Clé déjà accordée · L’arène est ouverte.");
    field.show(
      "DISTRIBUTEUR   /   ÉTAGE " + (1 + f),
      "Rétablir les neuf nœuds",
      "Allumez toutes les cases. Un choix inverse la case et ses voisines directes. Les diagonales sont indépendantes.",
      "circuit",
    );
    let v = board(f, s.realm.curse);
    const labels = [];
    function refresh() {
      labels.forEach((b, j) => {
        const on = !!(v & (1 << j));
        b.classList.toggle("on", on);
        b.textContent = (on ? "◆  " : "◇  ") + (j + 1);
        b.setAttribute("aria-pressed", on);
      });
    }
    for (let j = 0; j < 9; j++)
      labels.push(
        field.button("", () => {
          v ^= masks[j];
          refresh();
          if (v !== 511) return CD.Audio.playNotification("info");
          field.close();
          e.keys.push(f);
          sync();
          CD.Shift.reward(55, 25);
          CD.Save.write();
          CD.Audio.playRepairSuccess();
          say("Clé forgée · Rejoignez la salle centrale.", "succes");
        }),
      );
    field.button("Recommencer", () => puzzle(f, sync));
    field.button("Indice", () => {
      document.getElementById("field-text").textContent =
        "Repartez du motif initial et actionnez une fois les cases " +
        Array.from({ length: 3 + f }, (_, i) => 1 + ((s.realm.curse + f * 2 + i * 4) % 9)).join(", ") +
        ". L’ordre est libre.";
    });
    refresh();
  }
  function construct(fort, kit) {
    const { box, rock, spire, pillar, crystal, group, batch, object, sign, wall, target } = kit;
    const branches = [],
      gold = 0xaa7950,
      ink = 0x26263b,
      wallTone = 0x4a4253;
    const field = CD.Field;
    let clock = 0,
      boltTime = 0;
    const bolt = new T.Line(
      new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(17 * 3), 3)),
      new T.LineBasicMaterial({ color: 0xbfffff, depthTest: false, transparent: true }),
    );
    bolt.frustumCulled = false;
    bolt.visible = false;
    bolt.renderOrder = 10;
    fort.add(bolt);
    function control(f) {
      const s = here(),
        e = s.expedition,
        r = s.realm;
      if (!e.chiefs.includes(f)) return say("Le gardien de la salle centrale protège ce relais.");
      if (!e.links.includes(f)) {
        e.links.push(f);
        sync();
        CD.Shift.reward(85, 30);
        CD.Save.write();
        CD.Audio.playRepairSuccess();
      }
      field.show(
        "RELAIS TRAVERSANT    /    " + (f + 1),
        floors[f].name,
        "Les sorties rejoignent les nefs ouvertes. Vous pouvez résoudre les deux premiers sceaux de cet étage ici. Le dernier se trouve dans la troisième nef.",
        "trial",
      );
      if (r.cleared >= 3 * f && r.cleared < 3 * f + 2)
        field.button(
          "Interroger le sceau " + (r.cleared + 1),
          () => {
            field.close();
            CD.Realm.remote(f);
          },
          true,
        );
      field.button("Rejoindre Maëlle", () => {
        field.close();
        CD.Realm.visitCamp();
      });
    }
    function boss(g, f, c) {
      const root = group(g, 0, 0, 0),
        torso = group(root, 0, 1.9, 0);
      const rig = CD.Spectres.build(torso, f, true, c);
      const pattern = CD.Wardens.build(kit, g, torso, f, c, floors[f].side);
      const hp = 4 + 2 * f;
      return {
        root,
        torso,
        rig,
        pattern,
        hp,
        max: hp,
        x: 37,
        d: 20,
        stun: 0,
        charge: 0,
        cool: 2,
        hurt: 0,
        shock: 0,
      };
    }
    for (let f = 0; f < 3; f++) {
      const cfg = floors[f],
        n = cfg.side,
        base = start(f),
        lift = cfg.h,
        c = cfg.color;
      const groupFloor = group(fort, 0, 3 * f, -base),
        g = group(groupFloor, 0, lift);
      const add = (geo, x, y, d, w, h, b, color, lit = false, ang = 0) =>
        batch(g, geo, n * x, y, d, w, h, b, color, lit, n * ang);
      const solid = (x, d, w, b) => {
        add(box, x, 3.94, d, w, 8.1, b, wallTone);
        wall(x * n, base + d, w, b);
      };
      const gates = [];
      // Trois escaliers par coursive. Une grille reste fermée tant que la nef correspondante est scellée.
      for (let j = 0; j < 3; j++) {
        const d = 4 + j * 16;
        for (let m = 0; m < 18; m++) {
          const y = ((m + 0.5) * lift) / 18;
          batch(groupFloor, box, n * (19 + (m + 0.5) / 3), y - 0.25, d, 0.335, 0.5, 3.95, 0x4b4857);
          for (const k of [-1, 1]) {
            batch(groupFloor, box, n * (19 + (m + 0.5) / 3), y + 2.68, d + k * 1.93, 0.34, 6.12, 0.33, ink);
            if (m % 5 === 1)
              batch(
                groupFloor,
                box,
                n * (19 + (m + 0.5) / 3),
                y + 0.65,
                d + k * 1.73,
                0.27,
                0.12,
                0.12,
                c,
                true,
              );
          }
        }
        batch(groupFloor, box, 19 * n, -0.151, d, 0.91, 0.3, 3.9, wallTone);
        for (const k of [-1, 1]) wall(n * 22, d + base + k * 1.93, 6.64, 0.42);
        const gate = group(g, n * 24.95, 0, -d);
        for (let i = -5; i <= 5; i++) batch(gate, pillar, 0, 2.4, i * 0.37, 0.049, 4.84, 0.049, gold);
        batch(gate, box, 0, 1.61, 0, 0.11, 0.14, 4, gold);
        gates.push({ gate, bar: wall(n * 24.95, d + base, 0.2, 3.86) });
        sign(
          groupFloor,
          j ? "TRAVERSÉE" : cfg.name.toUpperCase(),
          j ? "RELAIS NORD" : lift > 0 ? "MONTER" : "DESCENDRE",
          n * 18.49,
          3.66,
          d,
          (-n * Math.PI) / 2,
        );
        add(box, 36.4, -0.23, d, 11.4, 0.46, j === 1 ? 14 : 9, 0x4f4850);
        add(box, 36.4, 8.14, d, 11.4, 0.33, j === 1 ? 14 : 9, ink);
        const half = j === 1 ? 7 : 4.5;
        for (const k of [-1, 1]) {
          solid(36.5, d + k * half, 11.6, 0.41);
          solid(31, d + (k * (half + 1.93)) / 2, 0.47, half - 1.93);
          for (const x of [32.5, 35.6, 39.6, 41.2]) {
            add(pillar, x, 3.96, d + k * (half - 0.64), 0.33, 7.99, 0.33, ink);
            add(pillar, x, 0.4, d + k * (half - 0.64), 0.48, 0.8, 0.48, gold);
            add(crystal, x, 2.67, d + k * (half - 0.96), 0.11, 0.42, 0.11, c, true);
            wall(n * x, d + base + k * (half - 0.64), 0.8, 0.85);
          }
        }
        solid(42, d, 0.48, half * 2);
        for (let m = -4; m <= 4; m++) {
          add(box, 41.69, 4.05, d + m * 0.69, 0.09, 4.92 - Math.abs(m) * 0.65, 0.43, c, true);
          for (const y of [2.91, 4, 5.08]) add(box, 41.57, y, d + m * 0.69, 0.11, 0.06, 0.65, gold);
        }
        sign(
          g,
          cfg.rooms[j].toUpperCase(),
          j === 0 ? "DISTRIBUTEUR" : j === 1 ? "GARDIEN" : "RELAIS",
          30.68 * n,
          3.57,
          d,
          (-n * Math.PI) / 2,
        );
        add(box, 31, 5.31, d, 0.51, 5.27, 3.98, wallTone);
        for (const k of [-1, 1]) {
          add(pillar, 30.77, 1.52, d + k * 1.92, 0.17, 3.04, 0.17, gold);
          add(crystal, 30.63, 2.29, d + k * 1.79, 0.16, 0.32, 0.16, c, true);
        }
        // Consoles secondaires lisibles depuis la galerie.
        add(box, 30.35, 0.86, d + 2.69, 0.55, 1.72, 0.8, 0x232839);
        add(box, 30.04, 1.38, d + 2.69, 0.092, 0.52, 0.57, c, true);
        wall(30.35 * n, d + 2.69 + base, 0.55, 0.8);
        target(g, n * 30.02, 1.32, -d - 2.69, 0.52, 1.66, 1.12, "memo" + (3 * f + j), "Lire le journal", () =>
          showNote(f, j),
        );
        if (j !== 1) {
          add(pillar, 37, 0.58, d, 0.87, 1.16, 0.87, ink);
          add(pillar, 37, 1.18, d, 0.91, 0.16, 0.91, gold);
          add(crystal, 37, 1.79, d, 0.43, 0.65, 0.43, c, true);
          for (let m = 0; m < 3; m++)
            object(
              g,
              new T.TorusGeometry(0.93 + 0.102 * m, 0.026, 6, 36),
              37 * n,
              1.78,
              -d,
              1,
              1,
              1,
              m % 2 ? gold : c,
              true,
            ).rotation.y = (n * Math.PI) / 2;
          wall(n * 37, base + d, 1.7, 1.7);
          target(
            g,
            n * 37,
            1.51,
            -d,
            1.71,
            2.72,
            1.71,
            (j ? "link" : "key") + f,
            j ? "Ouvrir le relais" : "Forger la clé",
            () => (j ? control(f) : puzzle(f, sync)),
          );
        }
      }
      add(box, 28, -0.25, 20, 6.43, 0.5, 41, 0x4b4650);
      add(box, 28, 8.13, 20, 6.43, 0.35, 41, ink);
      for (const d of [-0.4, 40.4]) solid(28, d, 6.2, 0.43);
      for (const d of [0.8, 12, 28, 39.2]) solid(25, d, 0.35, d === 12 || d === 28 ? 12.23 : 2.55);
      for (const d of [10.26, 29.74]) solid(31, d, 0.48, 4.75);
      for (let j = 0; j < 10; j++) {
        const d = 1.6 + j * 4;
        for (const k of [-1, 1]) {
          add(pillar, 28 + k * 2.7, 3.96, d, 0.25, 8, 0.25, wallTone);
          add(pillar, 28 + k * 2.7, 0.19, d, 0.38, 0.38, 0.38, gold);
          add(box, 28 + k * 1.45, 6.53, d, 3.44, 0.29, 0.46, wallTone, false, k * 0.53);
          wall(n * (28 + k * 2.7), d + base, 0.59, 0.59);
          if (j % 2 === 0) {
            add(crystal, 28 + k * 2.37, 2.31, d, 0.12, 0.53, 0.12, c, true);
            CD.Finish.halo(g, n * (28 + k * 2.36), 2.31, -d, c, 2);
          }
        }
      }
      // Trois ensembles visuellement distincts : canalisations, mouvements d'horlogerie, racines.
      for (const k of [-1, 1])
        for (let j = 0; j < 22; j++) {
          const d = 20 + k * (j % 2 ? 4.7 : 5.48),
            x = 32.4 + j * 0.407;
          if (f === 0) {
            add(pillar, x, 1.67, d, 0.169, 3.32, 0.169, j % 3 === 0 ? gold : 0x274551);
            add(pillar, x, 2.42, d, 0.178, 0.098, 0.178, c, true);
          } else if (f === 1) {
            const a = (j * Math.PI) / 11;
            add(
              box,
              36.71 + 2.3 * Math.sin(a),
              4.63 + 2.3 * Math.cos(a),
              20 + k * 6.28,
              0.38,
              0.82,
              0.39,
              gold,
              false,
              -a,
            );
            add(
              box,
              36.71 + 1.48 * Math.sin(a),
              4.63 + 1.48 * Math.cos(a),
              20 + k * 6.29,
              0.34,
              0.077,
              0.3,
              c,
              true,
              -a,
            );
          } else {
            add(rock, x, 0.3, d, 0.54, 0.73, 0.6, 0x315142);
            add(spire, x, 1.4, d, 0.26, 2.4 + Math.sin(j) * 1.3, 0.33, 0x436452, false, Math.sin(j) * 0.42);
            add(pillar, x, 7.02, d, 0.046, 2.37 + Math.cos(j) * 1.3, 0.046, 0x416343, false, 0.07);
          }
        }
      const trap = [];
      for (let j = 0; j < 2; j++) {
        const d = 12 + j * 16,
          strip = group(g, n * 28, 0, -d);
        for (const k of [-1, 1]) add(box, 28 + k * 2.75, 0.11, d, 0.28, 0.27, 2.01, gold);
        const grate = object(strip, box, 0, 0.035, 0, 5.74, 0.06, 1.5, 0xc72d48, true);
        const sweep = object(strip, crystal, 0, 1.05, 0, 0.35, 1.05, 0.24, 0xffac69, true);
        trap.push({ d, grate, sweep });
      }
      const chief = boss(g, f, c);
      const lock = group(g, n * 31, 0, -20);
      for (let l = -4; l <= 4; l++) batch(lock, box, 0, 1.5, l * 0.45, 0.12, 3, 0.12, c, true);
      const bar = wall(n * 31, base + 20, 0.33, 3.94);
      branches.push({ f, cfg, g: groupFloor, gates, chief, lock, bar, trap });
    }
    function sync() {
      const s = here(),
        e = s?.expedition,
        r = s?.realm;
      for (const { gates, f, bar, lock, chief } of branches) {
        bar.active = lock.visible = !e?.keys.includes(f);
        chief.root.visible = !e?.chiefs.includes(f);
        gates.forEach(({ gate, bar }, j) => {
          bar.active = gate.visible = j > 0 && (!e?.links.includes(f) || r.cleared < 3 * f + j);
        });
      }
    }
    function reset() {
      bolt.visible = false;
      boltTime = 0;
      for (const { chief: b, trap } of branches) {
        Object.assign(b, {
          hp: b.max,
          strikes: 0,
          x: 37,
          d: 20,
          stun: 0,
          charge: 0,
          cool: 2,
          hurt: 0,
          shock: 0,
        });
        for (const m of trap) {
          m.disable = m.contact = 0;
        }
      }
      sync();
    }
    function loc() {
      const p = CD.Player.pos;
      return locate(p.x - 160, -p.z);
    }
    function err(f, slow) {
      const s = here();
      if (CD.Expedition.warn(slow ? "slow" : "glitch", slow ? 5 : 7)) return;
      s.expedition.mistakes++;
      CD.Audio.playNotification("erreur");
      say(
        slow ? "Onde de choc · Ralenti 5 s · H pour se soigner" : "Corruption · H pour se soigner",
        "erreur",
      );
    }
    function hit(b, f, amount) {
      const e = here().expedition;
      if (e.chiefs.includes(f) || b.hurt > 0) return false;
      b.hp = Math.max(0, b.hp - amount);
      b.hurt = 0.23;
      if (!b.hp) {
        e.chiefs.push(f);
        e.nightKills++;
        if (!CD.Wardrobe.owns(13)) {
          CD.Wardrobe.unlock(13);
          say("Tenue Corbeau débloquée", "succes");
        }
        e.care = Math.min(9, e.care + 1);
        CD.Shift.reward(185, 100);
        CD.Audio.playRepairSuccess();
        sync();
        CD.Save.write();
        say(floors[f].boss + " vaincu · +185 € · Activez le relais au nord", "succes");
      }
      return true;
    }
    function blade(facing, contact, chain) {
      const p = loc();
      if (!p) return false;
      const { f, j, data, d, a } = p,
        { chief: b, trap } = branches[f],
        n = data.side;
      if (
        a > 31 &&
        j === 1 &&
        Math.abs(d - 20) < 7 &&
        facing(n * b.x, b.d - Math.floor(d / 16) * 16) &&
        hit(b, f, chain === 2 || here().realm.gear.includes("edge") ? 2 : 1)
      ) {
        contact(
          n * b.x,
          b.d - Math.floor(d / 16) * 16,
          b.hp ? data.boss + " · " + b.hp + "/" + b.max : "Gardien banni",
        );
        return true;
      }
      for (const m of trap) {
        const u = m.d - Math.floor(d / 16) * 16;
        if (a > 24.9 && a < 31 && facing(n * 28, u)) {
          m.disable = clock + 5;
          contact(n * 28, u, "Circuit interrompu · 5 s");
          return true;
        }
      }
      return false;
    }
    function cast(key) {
      const p = loc();
      if (!p) return false;
      const { f, d, a, data } = p,
        b = branches[f].chief;
      if (
        a <= 31 ||
        Math.abs(d - 20) >= 6.9 ||
        here().expedition.chiefs.includes(f) ||
        Math.hypot(b.x - a, b.d - d) > 8
      )
        return false;
      if (key === "KeyF") {
        b.stun = 1.6;
        b.charge = 0;
        b.cool = 1.1;
        return true;
      }
      if (key === "KeyL" && hit(b, f, 2)) {
        b.stun = 1;
        b.charge = 0;
        b.cool = 1;
        line(b.x * data.side, start(f) + b.d);
        return true;
      }
      return false;
    }
    function line(x, d) {
      const p = CD.Player.pos,
        buf = bolt.geometry.attributes.position,
        y = -fort.position.y;
      for (let j = 0; j <= 16; j++) {
        const a = j / 16,
          amp = Math.sin(a * 3.14159) * 0.32;
        buf.setXYZ(
          j,
          T.MathUtils.lerp(p.x - 160, x, a) + amp * Math.sin(j * 13),
          y + 1.23 + a * 0.42 + amp * Math.sin(j * 16),
          T.MathUtils.lerp(p.z, -d, a) + amp * Math.cos(j * 11),
        );
      }
      buf.needsUpdate = true;
      bolt.visible = true;
      boltTime = 0.32;
      CD.Audio.playNotification("succes");
    }
    function tick(dt, t, skill) {
      clock = t;
      boltTime = Math.max(0, boltTime - dt);
      bolt.visible = boltTime > 0;
      const p = loc();
      if (!p) return;
      const { f, d, a } = p,
        { chief: b, trap } = branches[f],
        e = here().expedition;
      const defended = skill.shield || skill.dash || skill.wave;
      for (const [j, m] of trap.entries()) {
        const v = (t * (1 + 0.07 * f) + j * 1.6) % 4.8;
        const active = !e.links.includes(f) && m.disable <= t;
        m.grate.visible = active && v < 1.53;
        m.sweep.visible = active && v > 1.3;
        m.sweep.position.x = Math.sin(t * 2.7 + j) * 2.59;
        if (m.contact > 0) m.contact -= dt;
        if (
          active &&
          !defended &&
          !(m.contact > 0) &&
          Math.abs(d - m.d) < 0.76 &&
          a > 25 &&
          a < 31 &&
          (m.grate.visible || (m.sweep.visible && Math.abs(a - 28 - p.data.side * m.sweep.position.x) < 0.47))
        ) {
          m.contact = 1.6;
          err(f, !!j);
          b.cool = 0.4;
        }
      }
      if (a < 31 || Math.abs(d - 20) > 6.9 || e.chiefs.includes(f)) {
        b.charge = b.shock = 0;
        b.cool = Math.max(1, b.cool);
        return;
      }
      b.hurt = Math.max(0, b.hurt - dt);
      b.stun = Math.max(0, b.stun - dt);
      b.shock = Math.max(0, b.shock - dt);
      if (b.stun > 0) return;
      const dx = a - b.x,
        dz = d - b.d,
        dist = Math.hypot(dx, dz);
      b.cool -= dt;
      if (b.charge > 0) {
        b.charge = Math.max(0, b.charge - dt);
        if (!b.charge) {
          b.cool = 2.46 - f * 0.3;
          b.shock = 0.46;
          if (!CD.Wardens.covers(f, b, a, d)) return;
          if (!defended) {
            const ward = e.guard;
            err(f, true);
            if (!ward) {
              b.strikes = (b.strikes || 0) + 1;
              if (b.strikes >= 3) {
                b.strikes = 0;
                b.x = 37;
                b.d = 20;
                CD.Realm.returnToGate();
                say("Trois impacts · Retour au dernier sceau", "erreur");
              }
            }
          } else if (skill.shield) {
            b.stun = 1.62;
            hit(b, f, 1);
          }
        }
      } else if (dist < CD.Wardens.styles[f].reach && b.cool <= 0) {
        CD.Wardens.aim(f, b, a, d);
        CD.Audio.playNotification("info");
      } else if (dist > 1.68) {
        b.x = T.MathUtils.clamp(b.x + (dx / dist) * (1.55 + f * 0.42) * dt, 32.45, 40);
        b.d = T.MathUtils.clamp(b.d + (dz / dist) * (1.55 + f * 0.42) * dt, 15.9, 24.1);
      }
    }
    function render(z, x, t) {
      const q = loc();
      for (const { f, g, chief: b, cfg } of branches) {
        g.visible = z >= start(f) - 7 && z < start(f) + 51 && (x * cfg.side > 8 || q?.f === f);
        if (!g.visible) continue;
        b.root.position.set(cfg.side * b.x, 0, -b.d);
        b.torso.position.y = f === 0 ? 1.655 : f === 1 ? (b.stun ? 1.434 : 1.832) : 1.958;
        b.torso.rotation.set(0, Math.atan2(x - cfg.side * b.x, start(f) + b.d - z), 0);
        const charge = b.charge ? 1 - b.charge / CD.Wardens.styles[f].windup : b.shock / 0.46;
        b.rig.pose(
          t,
          q?.f === f && q.a > 31 && Math.abs(q.d - 20) < 7,
          charge,
          b.stun,
          b.hurt,
          -b.torso.position.y,
        );
        b.pattern.render(b, t, b.root.visible);
      }
      const el = document.getElementById("chief");
      const live =
        q &&
        q.a > 31 &&
        Math.abs(q.d - 20) < 7 &&
        here().expedition.keys.includes(q.f) &&
        !here().expedition.chiefs.includes(q.f);
      el.hidden = !live;
      if (live) {
        const b = branches[q.f].chief;
        el.querySelector("strong").textContent =
          q.data.boss + "   ·   " + b.hp + "/" + b.max + "   ·   Impacts " + (b.strikes || 0) + "/3";
        el.querySelector("progress").value = b.hp / b.max;
        el.querySelector("small").textContent = b.charge
          ? CD.Wardens.styles[q.f].warn
          : b.stun
            ? "Étourdi · Frappez !"
            : "L · Éclair     C · Riposte     J · Épée";
      }
    }
    function hint(p) {
      const e = here().expedition;
      if (p.a < 25) {
        const id = 2 * (3 * p.f + p.j) + Number(p.data.side > 0);
        if (p.j && (!e.links.includes(p.f) || here().realm.cleared < 3 * p.f + p.j))
          return "Grille scellée · Activez le relais nord et le sceau précédent";
        if ((p.data.side > 0 || id % 4 === 0) && !here().realm.banished.includes(id))
          return "Gardien dans l’aile · C pour se protéger avant de sortir";
        return p.data.name + " · Longez les lampes";
      }
      if (p.a < 31 && Math.min(Math.abs(p.d - 12), Math.abs(p.d - 28)) < 3.1 && !e.links.includes(p.f))
        return "Dalles et lame · C pour traverser ou J pour interrompre";
      if (p.a < 31)
        return (
          (p.j === 0 ? "Sud · Distributeur" : p.j === 1 ? "Centre · Arène" : "Nord · Relais") +
          "   /   I · Journal"
        );
      if (!e.keys.includes(p.f)) return "Rétablissez les nœuds du distributeur au sud";
      if (!e.chiefs.includes(p.f)) return "Vaincre " + p.data.boss + " dans l’arène centrale";
      return e.links.includes(p.f)
        ? "Relais actif · Ouvrez les sceaux depuis la salle nord"
        : "Rejoignez le relais au nord";
    }
    return { sync, reset, tick, render, blade, cast, line, hint, branches };
  }
  CD.Galleries = { construct, locate, atlas, floors, height, notes, board, masks };
})(window.CD);
