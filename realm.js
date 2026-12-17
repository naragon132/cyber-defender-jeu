(function installRealm(CD) {
  "use strict";
  const levels = CD.Trials,
    cfg = CD.Config.chateau;
  const $ = (id) => document.getElementById(id),
    P = CD.Player,
    F = CD.Field;
  let state,
    world,
    r,
    t = 0,
    rise = 0,
    fade = 0,
    grace = 0,
    skill = {};
  const commands = { KeyF: "Onde", KeyC: "Pare-feu", KeyV: "Ruée", KeyX: "Scan", KeyL: "Éclair" };
  const inside = () => !!r?.inside;
  const ready = () => state?.forestCount === 3 && !!r && !r.grail;
  const phase = () => Math.floor((-P.pos.z - 46) / 16);
  const side = () => (P.pos.x < 160 ? 0 : 1);
  const clamp = (v, l, h) => Math.max(l, Math.min(v, h));
  function now() {
    const i = phase();
    return { i, x: P.pos.x - 160, u: -P.pos.z - world.base(i) };
  }
  function resetSkills() {
    skill = { wave: 0, shield: 0, dash: 0, scan: 0, cd: {}, echo: 0 };
    for (const k in commands) skill.cd[k] = 0;
  }
  function say(text, kind = "info") {
    CD.UI.notifier(text, kind);
  }
  function flash(text, duration = 1.3) {
    fade = duration;
    const a = $("passage");
    a.textContent = text;
    a.style.opacity = 1;
  }
  function place(x, d, yaw = 0, pitch = 0) {
    CD.Wardrobe.stop();
    CD.Direction.skip();
    CD.Direction.clearWarning();
    P.clearKeys();
    P.interactTimer = P.walkCycle = 0;
    P.pos.set(x, 0, -d);
    CD.Camera.reset(x, -d, yaw, pitch);
    P.syncMesh();
    CD.Interactions.currentTarget = null;
  }
  function checkpoint(i) {
    place(160, world.base(i) + 1.55, 0, -0.12);
    grace = 0.88;
    skill.dash = 0;
    world.fighter.cancel();
    world.sentinels.forEach((o) => {
      o.x = 13 * o.side;
      o.u = 4;
      o.stun = 0;
    });
  }
  function resume() {
    if (r.arrived || r.cleared) checkpoint(r.cleared);
    else place(160, 0, 0, 0.165);
  }
  function enter() {
    if (!ready() || inside()) return;
    r.inside = true;
    r.entered = true;
    resetSkills();
    world.sync(r);
    resume();
    world.fighter.drawBlade();
    flash("Chevalier de la Cybersécurité", 2.3);
    CD.Audio.playRepairSuccess();
    CD.Save.write();
  }
  function leave(won = false) {
    if (!inside() || F.open || (won && r.cleared !== levels.length)) return;
    r.inside = false;
    if (won) {
      r.grail = true;
      CD.Shift.reward(...cfg.recompenses.graal);
      CD.Audio.playRepairSuccess();
      place(0, -1.3, Math.PI, -0.08);
      CD.Wardrobe.unlock(14);
      CD.Awakening.play();
      say("Le Graal repose sur la commode du bureau. Vous l’avez rapporté du rêve.", "succes");
    } else {
      place(-12.5, 28.1);
      flash("Forêt des Cendres");
    }
    resetSkills();
    world.sync(r);
    CD.Save.write();
  }
  function reset(s, loaded) {
    state = s;
    r = s?.realm;
    CD.Awakening.stop();
    world.galleries.reset();
    t = 0;
    fade = 0;
    rise = ready() ? 2 : 0;
    grace = 0;
    resetSkills();
    $("passage").style.opacity = 0;
    world.sync(r);
    $("aura").className = "";
    if (inside()) {
      resume();
      world.fighter.drawBlade();
    }
    hud();
  }
  function fail(i, message) {
    if (!inside() || i < 0 || i >= levels.length) return;
    r.attempts++;
    state.expedition.mistakes++;
    CD.Expedition.warn("glitch", 6);
    checkpoint(i);
    flash("Retour au seuil", 0.79);
    CD.Audio.playAlarm();
    say(message, "erreur");
    CD.Save.write();
  }
  function ask(i, remote = false) {
    if (!inside() || (!remote && i !== phase()) || i !== r.cleared || F.open || !levels[i]) return;
    if (!remote && levels[i].kind === "levier" && !r.unlocked.includes(i))
      return say("Actionnez le vrai levier. X analyse la signature.");
    const q = levels[i];
    F.show(
      "SCEAU " + (i + 1) + "   /   " + q.name.toUpperCase(),
      q.q,
      "Une erreur vous ramène au seuil de cette salle.",
      "trial",
    );
    const order = [0, 1, 2];
    for (let k = 2; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    for (const n of order)
      F.button(q.answers[n], () => {
        if (!F.open || i !== r.cleared || !inside()) return;
        F.close();
        if (n !== 0) return fail(i, q.why);
        if (remote && levels[i].kind === "levier" && !r.unlocked.includes(i)) r.unlocked.push(i);
        r.cleared++;
        state.expedition.nightQuiz++;
        world.sync(r);
        CD.Audio.playRepairSuccess();
        CD.Shift.reward(...cfg.recompenses.sceau);
        say("Porte ouverte · " + q.why, "succes");
        CD.Save.write();
      });
  }
  function loot(i, k) {
    if (inside() && i % 3 === k && !r.secret.includes(i) && Math.abs(P.pos.x - 160) > 10.8)
      return say("Ouvrez d’abord le mur fissuré avec X puis E.");
    const id = 2 * i + k;
    if (
      !inside() ||
      phase() !== i ||
      r.loot.includes(id) ||
      side() !== k ||
      (i % 3 === k && !r.secret.includes(i))
    )
      return;
    const bad = (r.curse + id) % 4 === 0;
    if (bad && !skill.scan) return fail(i, "Archive corrompue. Activez le scan avant de la toucher.");
    r.loot.push(id);
    world.sync(r);
    CD.Shift.reward(...cfg.recompenses.fragment);
    CD.Audio.playRepairSuccess();
    say("Fragment restauré · +" + cfg.recompenses.fragment[0] + " € · Recharge immédiate", "succes");
    for (const key in commands) skill.cd[key] = 0;
    CD.Save.write();
  }
  function secret(i) {
    if (!inside() || phase() !== i || r.secret.includes(i) || Math.abs(P.pos.x - 160) < 8) return;
    if (!skill.scan) return say("Une inscription apparaît sous la poussière. Scannez le mur avec X.");
    r.secret.push(i);
    world.sync(r);
    CD.Audio.playRepairSuccess();
    CD.Save.write();
    say("Passage secret ouvert.", "succes");
  }
  function lever(i, n) {
    if (!inside() || phase() !== i || r.unlocked.includes(i)) return;
    if (n !== r.real) return fail(i, "Faux levier. X vérifie les signatures.");
    r.unlocked.push(i);
    CD.Audio.playRepairSuccess();
    CD.Save.write();
    say("Sceau alimenté · Rejoignez la porte.", "succes");
  }
  function power(key) {
    if (!inside() || F.open || !P.enabled || CD.Wardrobe.camera) return;
    if (key === "KeyR") return leave();
    if (!commands[key] || skill.cd[key] > 0) return;
    skill.cd[key] = cfg.recharges[key] * (r.gear.includes("sand") ? cfg.ralentiSablier : 1);
    if (key === "KeyC") skill.shield = r.gear.includes("aegis") ? cfg.protectionRenforcee : cfg.protection;
    if (key === "KeyV") skill.dash = cfg.dureeRuee;
    if (key === "KeyX") skill.scan = r.gear.includes("lens") ? cfg.scanRenforce : cfg.scan;
    if (key === "KeyL" && !world.galleries.cast(key)) {
      const { x, u, i } = now();
      let nearest = null,
        best = 8.5;
      for (const g of world.sentinels) {
        if (!g || i !== g.i || g.side * x < 5.4 || r.banished.includes(2 * i + Number(g.side > 0))) continue;
        if (i % 3 === Number(g.side > 0) && !r.secret.includes(i) && Math.abs(x) < 10.7) continue;
        const d = Math.hypot(g.x - x, g.u - u);
        if (d < best) {
          nearest = g;
          best = d;
        }
      }
      if (nearest) {
        nearest.stun = 5.1;
        world.galleries.line(nearest.x, world.base(i) + nearest.u);
        say("Gardien paralysé · Épée pour bannir");
      } else {
        const h = world.hazards[i]?.find(
          (h) => Math.abs(h.d - u) < 6 && h.kind !== "levier" && Math.abs(x) < 5.5,
        );
        if (h) {
          h.off = t + 4;
          world.galleries.line(x, world.base(i) + h.d);
          say("Circuit coupé · 4 s");
        } else {
          skill.cd[key] = 0;
          say("Aucune cible à portée.");
        }
      }
    }
    if (key === "KeyF") {
      world.galleries.cast(key);
      skill.wave = 0.45;
      const { i, x, u } = now();
      for (const g of world.sentinels) {
        if (!g || g.i !== i || Math.hypot(g.x - x, g.u - u) > cfg.porteeOnde) continue;
        if (i % 3 === Number(g.side > 0) && !r.secret.includes(i) && Math.abs(x) < 10.7) continue;
        g.stun = cfg.etourdissement;
        g.x = g.side * clamp(Math.abs(g.x) + 3.6, 6.4, 17.45);
      }
    }
    CD.Audio.playNotification("info");
  }
  function run(dt) {
    if (!inside() || !skill.dash || !P.enabled || CD.Wardrobe.camera || F.open) return;
    P.dash(Math.min(dt, skill.dash) * cfg.vitesseRuee, world.colliders);
  }
  function hit(i, h, x, u) {
    const phase = world.motion(h, t);
    if (h.off > t || !phase.live || h.kind === "levier") return false;
    if (h.kind === "dalles" || h.kind === "brèche")
      return Math.abs(u - h.d) < 0.75 && Math.abs(x - h.safe) > 1.5;
    if (h.kind === "barrière") return Math.abs(u - h.d) < 0.27;
    return Math.abs(x - phase.x) < 0.99 && Math.abs(u - h.d) < 0.52;
  }
  function tick(dt) {
    if (!state || !P.enabled || P.mode !== "FPS" || CD.Wardrobe.camera || F.open) return;
    t += dt;
    if (!inside()) {
      if (ready()) {
        if (!rise) {
          CD.Direction.portal();
          CD.Audio.playRepairSuccess();
          say("Un portail se lève au nord du croisement.", "succes");
        }
        rise = Math.min(2, rise + dt);
        if (rise > 1.75 && Math.abs(P.pos.x + 12.5) < 1.32 && Math.abs(P.pos.z + 31) < 0.65) enter();
      }
      return;
    }
    world.fighter.update(dt, t, world, r, now());
    for (const k in commands) skill.cd[k] = Math.max(0, skill.cd[k] - dt);
    for (const k of ["wave", "shield", "dash", "scan"]) skill[k] = Math.max(0, skill[k] - dt);
    grace = Math.max(0, grace - dt);
    const { i, x, u } = now();
    if (i >= 0 && !r.arrived) {
      r.arrived = true;
      CD.Save.write();
    }
    world.galleries.tick(dt, t, skill);
    if (Math.abs(x) > 18.59 || i < 0 || i >= levels.length || grace > 0) return;
    for (const g of world.sentinels) {
      if (!g || g.i !== i || r.banished.includes(g.i * 2 + Number(g.side > 0))) continue;
      g.stun = Math.max(0, g.stun - dt);
      if (g.stun) continue;
      const nearby = x * g.side > 5.8 && u > 0 && u < 8;
      if (i % 3 === Number(g.side > 0) && !r.secret.includes(i) && Math.abs(x) < 10.7) continue;
      if (
        Math.abs(x) < 7.9 &&
        world.obstacles.some((o) => o.i === i && o.x * g.side > 0 && o.collider.active)
      )
        continue;
      const dx = (nearby ? x : g.side * (12 + Math.sin(t * 1.6 + i) * 3.3)) - g.x;
      const dz = (nearby ? u : 4 + Math.cos(t + i) * 1.3) - g.u;
      const dist = Math.max(0.001, Math.hypot(dx, dz)),
        speed = nearby ? 2.36 : 1.55;
      const fraction = dist > 0 ? Math.min(1, (speed * dt) / dist) : 0;
      g.x += dx * fraction;
      g.u += dz * fraction;
      g.x = g.side * clamp(g.side * g.x, 6.2, 17.92);
      g.u = clamp(g.u, 1.98, 6.1);
      if (Math.abs(g.x) > 15.94 && Math.abs(g.x) < 17.78 && Math.abs(g.u - 4) < 0.88)
        g.u = g.u < 4 ? 3.12 : 4.88;
      if (nearby && dist < 0.95 && !skill.shield && !skill.wave && !skill.dash)
        return fail(i, "Le gardien vous a repéré. Repoussez-le avec F.");
    }
    if (r.cleared === i && !skill.shield && !skill.dash && !skill.wave) {
      for (const h of world.hazards[i])
        if (hit(i, h, x, u)) return fail(i, "Piège déclenché. C active le pare-feu et V permet une ruée.");
    }
  }
  function zone() {
    const { i, x, u } = now();
    const loop = CD.Galleries.locate(x, -P.pos.z);
    if (loop) return loop.zone;
    if (i < 0 && P.pos.z < -7.5 && P.pos.z > -13.1) return "Relais de la Veilleuse";
    if (i < 0) return P.pos.z > -13.1 ? "Bois du Songe" : "Pont du crépuscule";
    if (i >= levels.length) return "Sanctuaire du Graal";
    if (Math.abs(x) > 5.6 && u >= 8) return CD.Vaults.titles[i];
    if (Math.abs(x) > 5.6)
      return world.loot[i * 2 + side()].theme + " · " + (side() ? "Est " : "Ouest ") + (i + 1);
    return levels[i].name;
  }
  function aim() {
    const { i, x, u } = now();
    const loop = CD.Galleries.locate(x, -P.pos.z);
    if (loop) return [160 + loop.data.side * 37, 2.02, -world.base(i) - 4];
    if (zone() === "Relais de la Veilleuse") return [162.23, 1.55, -10.25];
    if (i < 0) return [160, 12, -60];
    if (i < levels.length && Math.abs(x) > 5.6 && u >= 8)
      return [160 + Math.sign(x) * 8.46, 1.5, -world.base(i) - 11.68];
    if (i < levels.length && Math.abs(x) > 5.6) return [160 + Math.sign(x) * 16.9, 1.34, -world.base(i) - 4];
    return [160, i < levels.length && i % 3 === 2 ? 5 : 2.4, -world.base(i) - (i < levels.length ? 16 : 10)];
  }
  function hint() {
    if (!inside()) {
      if (!ready()) return "Retour par l’arche au sud";
      const p = P.pos,
        a = Math.atan2(p.x + 12.5, p.z + 31) - CD.Camera.yaw;
      return (
        ["↑", "↖", "←", "↙", "↓", "↘", "→", "↗"][((Math.round((a * 4) / Math.PI) % 8) + 8) % 8] +
        " Portail · " +
        Math.round(Math.hypot(p.x + 12.5, p.z + 31)) +
        " m · Traversez la lumière"
      );
    }
    const { i, x, u } = now();
    const loop = CD.Galleries.locate(x, -P.pos.z);
    if (loop) return world.galleries.hint(loop);
    if (zone() === "Relais de la Veilleuse") return "Échoppe de Maëlle · E";
    if (i < 0) return "Suivez les lanternes jusqu’au château";
    if (world.obstacles.some((o) => o.i === i && o.collider.active && Math.hypot(x - o.x, u - o.u) < 3.6))
      return "Ronces · Clic gauche ou J pour trancher";
    if (i >= levels.length) return "Prenez le Graal sur l’autel · E";
    if (i % 3 === side() && !r.secret.includes(i) && Math.abs(x) > 10.8)
      return "Scannez la fissure au dos du mur · X puis E";
    if (Math.abs(x) > 5.5 && u >= 8) return "Visez le miroir · E pour rétablir la liaison";
    if (Math.abs(x) > 5.5) {
      const id = i * 2 + side();
      if (r.loot.includes(id))
        return CD.Vaults.side(i) === Math.sign(x)
          ? "Passage du miroir · Mur nord de l’aile"
          : "Fragment sécurisé · Retour à la nef";
      const target = world.sentinels[id];
      if (
        target &&
        !r.banished.includes(id) &&
        Math.hypot(target.x - x, target.u - u) < 5.35 &&
        !(i % 3 === side() && !r.secret.includes(i) && Math.abs(x) < 10.7)
      ) {
        const family = CD.Spectres.types[target.family];
        if (target.stun) return family.name + " hors ligne · J pour bannir";
        if (!skill.scan) return family.name + " / " + family.protocol + " · F pour étourdir";
      }
      if (skill.scan)
        return (
          "Analyse · " +
          ((r.curse + id) % 4 === 0 ? "Fragment corrompu · E avant la fin du scan" : "Fragment stable · E")
        );
      return "X · Scanner les murs et les fragments. F · Repousser les gardiens";
    }
    if (i < r.cleared) return "Porte ouverte · Franchissez le seuil";
    if (levels[i].kind === "levier" && !r.unlocked.includes(i))
      return skill.scan
        ? "Levier fiable · " + (r.real === 1 ? "Est" : "Ouest")
        : "Deux leviers · Identifiez la bonne signature avec X";
    if (u > 12) return "Visez le sceau de la porte · E";
    if (u < 5.5)
      return i % 3 === 0
        ? "Passage " +
            (i === 3 ? "ouest" : "est") +
            " · " +
            CD.Galleries.floors[i / 3].name +
            "   /   I · Journal"
        : "Ailes · Fragments    /    En face · Sceau";
    return (
      {
        dalles: "Suivez les losanges bleus",
        brèche: "Les dalles rouges cèdent. Visez le bleu.",
        pendule: "Évitez les lames du pendule",
        barrière: "Franchissez chaque grille quand elle disparaît",
        trait: "Passez derrière les traits de feu",
      }[levels[i].kind] || "Rejoignez le sceau"
    );
  }
  function hud() {
    $("relic").hidden = !r?.grail;
    $("knight").hidden = !inside();
    if (document.body.classList.contains("in-realm") !== inside())
      document.body.classList.toggle("in-realm", inside());
    if (!inside()) return;
    const title =
      "Étage " +
      (1 + Math.max(0, Math.floor(Math.min(phase(), 8) / 3))) +
      "   ·   Sceaux " +
      r.cleared +
      "/9   ·   Fragments " +
      r.loot.length +
      "/18";
    if ($("seals").textContent !== title) $("seals").textContent = title;
    for (const k in commands) {
      const l =
        k.slice(-1) + "  " + commands[k] + (skill.cd[k] > 0 ? " " + Math.ceil(skill.cd[k]) + " s" : "");
      if ($(k).textContent !== l) $(k).textContent = l;
    }
  }
  function draw(view, hand, dt) {
    hud();
    if (!state) return;
    CD.Awakening.draw(dt);
    if (fade > 0) {
      fade = Math.max(0, fade - dt);
      $("passage").style.opacity = Math.min(1, fade * 1.6);
    }
    $("aura").className = inside()
      ? skill.shield
        ? "shield"
        : skill.scan
          ? "scan"
          : skill.dash
            ? "dash"
            : ""
      : "";
    world.render(r, t, view, rise, skill, hand);
  }
  function init(scene, cam) {
    CD.Awakening.init(cam);
    world = CD.createFortress(CD, scene, cam, levels);
    Object.assign(world.events, {
      quiz: ask,
      loot,
      secret,
      switch: lever,
      inspect() {
        if (r?.grail)
          F.show(
            "COLLECTION · RELIQUE",
            "Le Graal de la Cybersécurité",
            "Neuf sceaux sont gravés dans le métal. Une poussière de cendre tombe encore de la coupe.",
          );
      },
      prize() {
        if (inside() && r.cleared === levels.length && phase() === levels.length) leave(true);
      },
    });
    reset(null);
  }
  CD.Realm = {
    init,
    reset,
    zone,
    aim,
    hint,
    power,
    run,
    tick,
    draw,
    leave,
    remote(f) {
      const hall = CD.Galleries.locate(P.pos.x - 160, -P.pos.z);
      if (
        hall?.f === f &&
        hall.j === 2 &&
        state.expedition.links.includes(f) &&
        Math.floor(r.cleared / 3) === f &&
        r.cleared % 3 < 2
      )
        ask(r.cleared, true);
    },
    misfire(i) {
      if (inside() && i === phase()) fail(i, "La suite est inversée. Commencez par la dernière rune.");
    },
    visitCamp() {
      if (!inside()) return;
      place(160, 10.25, -Math.PI / 2);
      flash("Le relais de Maëlle");
      CD.Save.write();
    },
    returnToGate() {
      if (!inside()) return;
      checkpoint(r.cleared);
      flash("Retour au château");
      CD.Save.write();
    },
    skip() {
      CD.Awakening.stop();
      fade = 0;
      $("passage").style.opacity = 0;
    },
    get colliders() {
      return world.colliders;
    },
    get hazards() {
      return world.hazards;
    },
    get gateAge() {
      return rise;
    },
    predict: (h, dt) => world.motion(h, t + dt),
    strike() {
      if (inside() && P.enabled && !F.open && !CD.Wardrobe.camera && P.mode === "FPS") {
        CD.Direction.skip();
        world.fighter.attack();
      }
    },
    cancel() {
      world?.fighter.cancel();
    },
    get combat() {
      return world.fighter;
    },
    get inside() {
      return inside();
    },
  };
})(window.CD);
