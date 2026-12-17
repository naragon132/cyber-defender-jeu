/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * main.js — Initialisation 3D, boucle de rendu unique, coordination entre le
 * moteur pédagogique (CD.Moteur), l'interface (CD.UI), le monde 3D (CD.World),
 * la caméra FPS (CD.Camera), le joueur (CD.Player), les interactions, l'audio,
 * et le gestionnaire centralisé d'événements (CD.EventManager).
 */
(function (window, document) {
  "use strict";

  const CD = window.CD;
  let etatJeu = null;
  let renderer = null;
  let camera = null;
  let scene = null;
  let canvas = null;
  let paused = false;
  let modalBlocking = false;
  let lastTime = 0;
  let elapsed = 0;
  let prefs = {
    difficulte: "normal",
    qualite: "moyen",
    volume: 50,
    muet: false,
    sensibilite: 1.0,
    inverserY: false,
    fov: 70,
    headBob: true,
    devMode: false,
  };

  function requestPointerLockSafe() {
    if (!CD.Camera || CD.Player.mode !== "FPS" || paused || modalBlocking) return;
    if (document.querySelector(".ecran:not([hidden])")) return;
    CD.Camera.lock();
  }

  function exitPointerLockSafe() {
    if (CD.Camera) CD.Camera.unlock();
  }

  function savePreferences() {
    CD.Moteur.enregistrerPreferences(prefs);
  }

  function applySettings(newPrefs) {
    Object.keys(newPrefs).forEach(function (k) {
      if (newPrefs[k] !== undefined) prefs[k] = newPrefs[k];
    });
    savePreferences();

    if (CD.World && renderer && camera) {
      CD.World.applyQuality(renderer, camera, prefs.qualite);
    }
    if (CD.Camera) {
      CD.Camera.applySettings({
        sensitivity: prefs.sensibilite,
        invertY: prefs.inverserY,
        fov: prefs.fov,
        headBob: prefs.headBob,
      });
    }
    if (CD.Audio) {
      CD.Audio.setVolume(prefs.volume / 100);
      CD.Audio.setMuted(prefs.muet);
    }
    if (CD.EventManager) {
      CD.EventManager.setDevMode(prefs.devMode);
    }
  }

  function handleEndStateIfNeeded() {
    if (!etatJeu || etatJeu.statut === "en_cours") return;
    if (CD.Player.mode === "IDLE") return;
    CD.ServerRepair.reset(false);
    modalBlocking = false;
    if (CD.BlackHat && CD.BlackHat.active) CD.BlackHat.reset();
    if (CD.EventManager) CD.EventManager.setSuspended(true);

    CD.Wardrobe.stop();
    CD.Field.reset();
    CD.Direction.reset();
    CD.Player.mode = "IDLE";
    CD.Interactions.currentTarget = null;
    CD.Player.enabled = false;
    if (CD.Camera) CD.Camera.setFpsActive(false);
    exitPointerLockSafe();
    CD.UI.setHudVisible(false);
    CD.UI.afficherResultat(etatJeu);
  }

  function registerWorldInteractions() {
    const handlers = {
      ordinateur: {
        nom: "Ordinateur SOC",
        distanceMax: 2.3,
        getInfo: function (state) {
          const bh = CD.BlackHat && CD.BlackHat.active;
          return {
            nom: bh ? "Terminal SOC [ALERTE INTRUSION]" : "Terminal de sécurité",
            prompt: "[E] Utiliser l'ordinateur",
            detail: bh
              ? "Attaque Black Hat en cours ! Ouvrez le moniteur réseau."
              : state?.pcPending
                ? "Dossier reçu"
                : "Veille active · aucun dossier",
            badge: bh ? "ALERTE" : "",
            badgeType: bh ? "mauvais" : "",
          };
        },
        onInteract: function () {
          ouvrirOrdinateur();
        },
      },
      console_serveurs: {
        nom: "Diagnostic Baies",
        distanceMax: 2.2,
        getInfo: function () {
          return { nom: "Console des serveurs", prompt: "[E] Inspecter l'état des baies" };
        },
        onInteract: function () {
          if (!etatJeu) return;
          CD.Player.triggerInteract();
          CD.UI.notifier(
            "Baies : Disponibilité " +
              etatJeu.disponibilite +
              " % • Intégrité " +
              etatJeu.integrite +
              " % • Confidentialité " +
              etatJeu.confidentialite +
              " %",
            "info",
          );
        },
      },
      vendeur_boutique: {
        nom: "Vendeur CYBER SHOP",
        distanceMax: 2.5,
        getInfo: function () {
          return { nom: "Vendeur informatique", prompt: "[E] Parler et acheter des pièces" };
        },
        onInteract: function () {
          if (!etatJeu) return;
          CD.Player.triggerInteract();
          CD.Field.vendor();
        },
      },
      produitFactory: function (protId) {
        const prot = CD.Data.protections.find(function (p) {
          return p.id === protId;
        });
        if (!prot) return null;
        return {
          nom: prot.nom,
          distanceMax: 2.2,
          getInfo: function (state) {
            if (!state) return { nom: prot.nom, prompt: prot.prix + " €" };
            const possedee = state.protections.indexOf(prot.id) !== -1;
            const check = CD.Moteur.achatPossible(state, prot.id);
            let prompt = "[E] Acheter (" + prot.prix + " €)";
            let badge = "Disponible";
            let badgeType = "axe";

            if (possedee) {
              prompt = "Déjà installée dans votre infrastructure";
              badge = "Acquise";
              badgeType = "optimal";
            } else if (!check.possible && check.raison === "tour_verrouille") {
              prompt = "Archivez la décision sur l’ordinateur";
              badge = "Décision en attente";
              badgeType = "acceptable";
            } else if (!check.possible && check.raison === "budget_insuffisant") {
              prompt = "Budget insuffisant (" + state.budget + " € / " + prot.prix + " €)";
              badge = "Trop cher";
              badgeType = "mauvais";
            }

            return {
              nom: prot.nom + " — " + prot.prix + " €",
              prompt: prompt,
              detail: prot.description,
              badge: badge,
              badgeType: badgeType,
            };
          },
          onInteract: function () {
            demanderAchatPhysique(prot);
          },
        };
      },
    };

    // Portes interactives
    CD.World.doors.forEach(function (door) {
      handlers[door.id] = {
        nom: door.label,
        distanceMax: 2.3,
        getInfo: function () {
          return {
            nom: door.label,
            prompt: door.open ? "[E] Fermer la porte" : "[E] Ouvrir la porte",
          };
        },
        onInteract: function () {
          CD.Player.triggerInteract();
          const d = CD.World.toggleDoor(door.id);
          if (d && CD.Audio) CD.Audio.playDoor(d.open);
        },
      };
    });

    // Baies de serveurs (interactives en cas de panne Server Repair)
    for (let r = 0; r < 4; r++) {
      (function (rackIdx) {
        handlers["baie_serveur_" + rackIdx] = {
          nom: "Baie serveur #" + (rackIdx + 1),
          distanceMax: 2.3,
          getInfo: function () {
            const faulty =
              CD.ServerRepair && CD.ServerRepair.active && CD.ServerRepair.faultyRackIndex === rackIdx;
            if (faulty) {
              return {
                nom: "Baie serveur #" + (rackIdx + 1) + " [PANNE]",
                prompt: "[E] Diagnostiquer le serveur",
                detail: "Intervention matérielle requise.",
                badge: "Panne",
                badgeType: "mauvais",
              };
            }
            return {
              nom: "Baie serveur #" + (rackIdx + 1),
              prompt: "Serveur opérationnel",
              badge: "Nominal",
              badgeType: "optimal",
            };
          },
          onInteract: function () {
            const faulty =
              CD.ServerRepair && CD.ServerRepair.active && CD.ServerRepair.faultyRackIndex === rackIdx;
            if (!faulty) {
              CD.UI.notifier("La baie serveur #" + (rackIdx + 1) + " fonctionne normalement.", "info");
              return;
            }
            ouvrirMaintenanceServeur();
          },
        };
      })(r);
    }

    CD.Interactions.bindWorldObjects(scene, handlers);
  }

  function ouvrirMaintenanceServeur() {
    if (
      !etatJeu ||
      !CD.ServerRepair?.active ||
      CD.ServerRepair.modalOpen ||
      etatJeu.statut !== "en_cours" ||
      modalBlocking ||
      paused
    )
      return;
    CD.Player.triggerInteract();
    modalBlocking = true;
    CD.Player.enabled = false;
    CD.Player.clearKeys();
    if (CD.Camera) CD.Camera.setFpsActive(false);
    exitPointerLockSafe();

    const opened = CD.ServerRepair.openModal(function () {
      modalBlocking = false;
      if (etatJeu && etatJeu.statut === "en_cours") {
        CD.Player.enabled = true;
        if (CD.Camera) CD.Camera.setFpsActive(true);
        requestPointerLockSafe();
      } else {
        handleEndStateIfNeeded();
      }
    });
    if (!opened) {
      modalBlocking = false;
      CD.Player.enabled = true;
      CD.Camera.setFpsActive(true);
      requestPointerLockSafe();
    }
  }

  function demanderAchatPhysique(prot) {
    if (!etatJeu) return;
    const verif = CD.Moteur.achatPossible(etatJeu, prot.id);
    if (!verif.possible) {
      if (verif.raison === "deja_achetee") {
        CD.UI.notifier(prot.nom + " est déjà active.", "info");
      } else if (verif.raison === "budget_insuffisant") {
        CD.UI.notifier("Budget insuffisant pour " + prot.nom + " (" + prot.prix + " € requis).", "erreur");
      } else if (verif.raison === "tour_verrouille") {
        CD.UI.notifier("Archivez le dossier sur l’ordinateur avant cet achat.", "erreur");
      } else {
        CD.UI.notifier("Cet achat n'est pas possible pour le moment.", "erreur");
      }
      return;
    }

    CD.Player.triggerInteract();
    modalBlocking = true;
    CD.Player.enabled = false;
    CD.Player.clearKeys();
    if (CD.Camera) CD.Camera.setFpsActive(false);
    exitPointerLockSafe();

    CD.UI.demanderConfirmation(
      "Acheter « " + prot.nom + " » pour " + prot.prix + " € ? (" + prot.description + ")",
      function () {
        modalBlocking = false;
        acheterProtection(prot.id);
        CD.Player.enabled = true;
        if (CD.Camera) CD.Camera.setFpsActive(true);
        requestPointerLockSafe();
      },
      function () {
        modalBlocking = false;
        CD.Player.enabled = true;
        if (CD.Camera) CD.Camera.setFpsActive(true);
        requestPointerLockSafe();
      },
    );
  }

  function ouvrirOrdinateur() {
    if (!etatJeu || CD.Player.mode !== "FPS") return;
    CD.Player.triggerInteract();
    CD.Player.enabled = false;
    CD.Player.clearKeys();
    paused = false;
    if (CD.Camera) CD.Camera.setFpsActive(false);
    exitPointerLockSafe();
    if (CD.Audio) CD.Audio.playComputer(true);

    CD.UI.majInteraction(null);
    CD.Player.enterComputer(function () {
      CD.UI.setHudVisible(false);
      CD.UI.afficherEcranJeu(etatJeu);
      if (CD.BlackHat && CD.BlackHat.active) {
        CD.BlackHat.openWindow();
      }
    });
  }

  function quitterOrdinateur(fromClick) {
    if (!etatJeu || CD.Player.mode !== "COMPUTER") return;
    if (CD.BlackHat && CD.BlackHat.windowOpen) {
      CD.BlackHat.closeWindow();
    }
    if (CD.Audio) CD.Audio.playComputer(false);
    CD.UI.masquerEcrans();
    CD.Player.exitComputer(function () {
      paused = false;
      CD.Player.enabled = true;
      if (CD.Camera) CD.Camera.setFpsActive(true);
      CD.UI.setHudVisible(true);
      CD.UI.majHud(etatJeu, CD.Player.getZoneName());
    });
    if (fromClick && CD.Camera) {
      CD.Camera.lock();
    }
  }

  function demarrerPartie(difficulte, previous = null, loaded = null) {
    if (CD.Audio) CD.Audio.unlock();
    prefs.difficulte = difficulte;
    savePreferences();

    const forest = previous ? CD.Wilds.snapshot() : null;
    const visited = previous ? [...CD.Direction.seen] : [];
    CD.Wardrobe.stop();
    etatJeu = loaded?.s || CD.Moteur.creerPartie(difficulte);
    CD.Nights.reset(etatJeu, previous, !!loaded);
    paused = false;
    modalBlocking = false;

    CD.World.resetDoors();
    CD.World.setFaultyRack(-1);
    CD.World.lastSyncHash = "";
    CD.World.synchroniserEtat(etatJeu);

    if (CD.EventManager) CD.EventManager.reset(etatJeu, !!loaded);

    CD.Field.reset();
    CD.Direction.reset();
    if (forest) {
      CD.Wilds.restore(forest);
      etatJeu.forestCount = forest.filter((r) => r.stage === 4).length;
      visited.forEach((name) => CD.Direction.seen.add(name));
    }
    CD.Annex.reset();
    CD.Interactions.currentTarget = null;
    CD.Player.reset();
    CD.Player.mode = "FPS";
    CD.Player.enabled = true;
    if (CD.Camera) CD.Camera.setFpsActive(true);

    if (loaded) CD.Save.apply(loaded);
    CD.Realm.reset(etatJeu, !!loaded);
    CD.Annex.update(elapsed);
    CD.World.synchroniserEtat(etatJeu);
    CD.UI.masquerEcrans();
    CD.UI.masquerPause();
    CD.UI.preparerEcranJeu(etatJeu);
    CD.UI.setHudVisible(true);
    CD.UI.majHud(etatJeu, CD.Player.getZoneName());
    if (loaded?.asleep) {
      CD.Nights.start();
      return;
    }
    CD.UI.notifier(
      loaded
        ? "Campagne reprise · " + CD.Player.getZoneName()
        : "Office face aux serveurs · Forêt par la ruelle · Repos sur le canapé.",
      "info",
    );
    if (!loaded) CD.Save.write(false, !previous);

    requestPointerLockSafe();
  }

  function choisirDecision(idDecision) {
    if (!etatJeu) return;
    if (!etatJeu.pcPending) return;
    const resultat = CD.Moteur.validerDecision(etatJeu, idDecision);
    if (!resultat) return;
    CD.UI.afficherResultatDecision(etatJeu, resultat);
    CD.Save.dirty();
    CD.World.synchroniserEtat(etatJeu);
    CD.UI.majHud(etatJeu, CD.Player.getZoneName());
  }

  function passerAuTourSuivant() {
    if (!etatJeu) return;
    if (!etatJeu.pcPending || !etatJeu.decisionVerrouillee) return;
    CD.Shift.archive(etatJeu);
    CD.Moteur.passerTourSuivant(etatJeu);
    CD.World.synchroniserEtat(etatJeu);

    if (etatJeu.statut !== "en_cours") {
      handleEndStateIfNeeded();
    } else {
      CD.UI.afficherEcranJeu(etatJeu);
      CD.UI.majHud(etatJeu, CD.Player.getZoneName());
    }
  }

  function acheterProtection(idProtection) {
    if (!etatJeu) return;
    const resultat = CD.Moteur.acheterProtection(etatJeu, idProtection);
    if (resultat.possible) {
      if (CD.Audio) CD.Audio.playPurchase();
      CD.UI.notifier(resultat.protection.nom + " ajoutée à vos protections actives.", "succes");
      CD.UI.actualiserApresAchat(etatJeu);
      CD.Save.dirty();
      CD.World.synchroniserEtat(etatJeu);
      CD.UI.majHud(etatJeu, CD.Player.getZoneName());
    } else {
      CD.UI.notifier("Cet achat n'est pas possible pour le moment.", "erreur");
    }
  }

  function retourAccueil() {
    if (etatJeu?.statut === "en_cours") CD.Save.write();
    CD.Realm.reset(null);
    etatJeu = null;
    CD.Nights.reset(null);
    paused = false;
    modalBlocking = false;
    if (CD.EventManager) CD.EventManager.reset(null);
    CD.Wardrobe.stop();
    CD.Field.reset();
    CD.Direction.reset();
    CD.Player.mode = "IDLE";
    CD.Interactions.currentTarget = null;
    CD.Player.enabled = false;
    CD.Player.clearKeys();
    if (CD.Camera) CD.Camera.setFpsActive(false);
    exitPointerLockSafe();
    CD.UI.setHudVisible(false);
    CD.UI.masquerPause();
    CD.UI.afficherAccueil();
    CD.Expedition.update(null, 0);
    CD.Save.menu();
  }

  function reprendrePause() {
    if (!etatJeu) return;
    paused = false;
    CD.UI.masquerPause();
    CD.Player.enabled = true;
    if (CD.Camera) CD.Camera.setFpsActive(true);
    requestPointerLockSafe();
  }

  function handleDevTrigger(action) {
    if (CD.Realm.inside) return CD.UI.notifier("Les alertes sont suspendues dans le rêve.", "info");
    if (!etatJeu || !CD.EventManager) {
      CD.UI.notifier("Lancez une partie avant d'utiliser les déclencheurs développeur.", "erreur");
      return;
    }
    let ok = false;
    if (action === "blackhat") ok = CD.EventManager.triggerBlackHatNow();
    else if (action === "sr_cables") ok = CD.EventManager.triggerServerRepairNow("cables");
    else if (action === "sr_composants") ok = CD.EventManager.triggerServerRepairNow("composants");
    else if (action === "sr_reboot") ok = CD.EventManager.triggerServerRepairNow("reboot");
    else if (action === "sr_thermique") ok = CD.EventManager.triggerServerRepairNow("thermique");

    if (ok) {
      reprendrePause();
    } else {
      CD.UI.notifier(
        "Événement non déclenchable pour le moment (un événement incompatible est déjà actif).",
        "info",
      );
    }
  }

  function initThree() {
    canvas = document.getElementById("jeu-canvas");
    camera = new THREE.PerspectiveCamera(prefs.fov || 70, window.innerWidth / window.innerHeight, 0.08, 65);
    scene = CD.World.init();

    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      CD.World.applyQuality(renderer, camera, prefs.qualite);
    } catch (e) {
      renderer = null;
      CD.UI.notifier("WebGL indisponible dans ce navigateur.", "erreur");
      return;
    }

    CD.Camera.init(canvas, scene, camera, function (locked, wasLocked) {
      if (
        !locked &&
        wasLocked &&
        etatJeu &&
        CD.Player.mode === "FPS" &&
        !paused &&
        !modalBlocking &&
        !CD.UI.estModaleOuverte()
      ) {
        CD.Wardrobe.stop();
        paused = true;
        CD.Player.enabled = false;
        CD.Player.clearKeys();
        CD.Camera.setFpsActive(false);
        CD.UI.afficherPause();
      }
    });

    CD.Player.init(scene);
    registerWorldInteractions();
    CD.Wardrobe.init();
    CD.Annex.bind();
    CD.District.bind();
    CD.Nights.init(scene, (prev) => demarrerPartie(prev.difficulte, prev), handleEndStateIfNeeded);
    CD.Shift.init(scene, camera);
    CD.Wilds.bind();
    CD.Finish.polish(scene);
    CD.Realm.init(scene, camera);
    CD.Field.init((open, pauseAfter = false) => {
      CD.Realm.cancel();
      modalBlocking = open;
      paused = pauseAfter;
      CD.Player.clearKeys();
      CD.Player.enabled = !open && !paused;
      CD.Camera.setFpsActive(CD.Player.enabled);
      if (open) exitPointerLockSafe();
      else if (paused) CD.UI.afficherPause();
      else requestPointerLockSafe();
    });

    window.addEventListener("resize", function () {
      if (!renderer || !camera) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        CD.Wardrobe.stop();
        CD.Player.clearKeys();
      } else {
        lastTime = performance.now();
      }
    });

    canvas.addEventListener("mousedown", function (e) {
      if (
        e.button === 0 &&
        CD.Camera.isLocked() &&
        !document.hidden &&
        !paused &&
        !modalBlocking &&
        !CD.UI.estModaleOuverte()
      )
        CD.Realm.strike();
    });
    canvas.addEventListener("click", function () {
      if (CD.Audio) CD.Audio.unlock();
      if (etatJeu && CD.Player.mode === "FPS" && !paused && !modalBlocking && !CD.UI.estModaleOuverte()) {
        requestPointerLockSafe();
      }
    });

    window.addEventListener("keydown", function (e) {
      if (e.repeat || CD.Nights.asleep) return;
      if (CD.Awakening.active) CD.Awakening.stop();
      if (e.code === "KeyH" && CD.ServerRepair.modalOpen && !paused) {
        CD.Expedition.use("cool");
        return;
      }
      if (e.key === "Tab" && (CD.Field.open || CD.ServerRepair.modalOpen)) {
        const active = CD.Field.open ? "#field" : "#server-repair-overlay";
        const buttons = Array.from(
          document.querySelector(active).querySelectorAll("button:not(:disabled),input"),
        );
        if (buttons.length) {
          const i = buttons.indexOf(document.activeElement);
          e.preventDefault();
          buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
        }
        return;
      }
      if (
        e.code === "KeyP" &&
        etatJeu &&
        CD.Player.mode === "FPS" &&
        !modalBlocking &&
        !CD.UI.estModaleOuverte()
      ) {
        if (paused && !document.getElementById("pause-overlay").hidden) reprendrePause();
        else if (!paused) {
          CD.Wardrobe.stop();
          paused = true;
          CD.Player.enabled = false;
          CD.Player.clearKeys();
          CD.Camera.setFpsActive(false);
          exitPointerLockSafe();
          CD.UI.afficherPause();
        }
        return;
      }
      if (CD.Field.open) {
        if (e.key === "Escape") CD.Field.close();
        return;
      }
      if (e.code === "Space" && CD.Player.mode === "FPS" && !paused && !modalBlocking) {
        e.preventDefault();
        CD.Direction.skip();
        CD.Realm.skip();
        return;
      }
      if (e.code === "KeyE" || e.code === "KeyG") CD.Direction.skip();
      if (
        etatJeu &&
        CD.Player.mode === "FPS" &&
        CD.Player.enabled &&
        !paused &&
        !modalBlocking &&
        !CD.UI.estModaleOuverte()
      ) {
        if (!CD.Wardrobe.camera) {
          if (e.code === "KeyI") {
            CD.Direction.skip();
            CD.Expedition.journal();
            return;
          }
          if (e.code === "KeyH" || e.code === "KeyB") {
            CD.Expedition.use(e.code === "KeyH" ? "care" : "ward");
            return;
          }
          if (e.code === "F6") {
            e.preventDefault();
            CD.Save.write(true);
            return;
          }
        }
        if (CD.Realm.inside && !CD.Wardrobe.camera) {
          if (e.code === "KeyJ") {
            CD.Realm.strike();
            return;
          }
          if (["KeyR", "KeyX", "KeyC", "KeyF", "KeyV", "KeyL"].includes(e.code)) {
            CD.Direction.skip();
            CD.Realm.power(e.code);
            return;
          }
        }
        if (!CD.Realm.inside && !CD.Wardrobe.camera && e.code === "KeyT") {
          CD.Shift.nextTool();
          return;
        }

        if (["KeyG", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6"].includes(e.code)) {
          CD.Realm.cancel();
          CD.Direction.skip();
          CD.Wardrobe.start(e.code);
          return;
        }
        if (CD.Wardrobe.camera && ["Escape", "KeyE"].includes(e.code)) {
          CD.Wardrobe.stop(true);
          return;
        }
      }

      if (
        (e.key === "e" || e.key === "E") &&
        etatJeu &&
        CD.Player.mode === "FPS" &&
        !paused &&
        !modalBlocking
      ) {
        CD.Interactions.trigger();
        return;
      }

      if (e.key === "Escape") {
        if (CD.UI.estModaleOuverte()) return;
        if (CD.ServerRepair && CD.ServerRepair.modalOpen) {
          CD.ServerRepair.closeModal();
          return;
        }
        const lexique = document.getElementById("ecran-lexique");
        const regles = document.getElementById("ecran-regles");
        if (lexique && !lexique.hidden) {
          document.getElementById("btn-retour-lexique").click();
          return;
        }
        if (regles && !regles.hidden) {
          document.getElementById("btn-retour-regles").click();
          return;
        }
        if (etatJeu && CD.Player.mode === "COMPUTER") {
          if (CD.BlackHat && CD.BlackHat.windowOpen) {
            CD.BlackHat.closeWindow();
          } else {
            quitterOrdinateur(false);
          }
          return;
        }
        if (etatJeu && paused) {
          reprendrePause();
        }
      }
    });
  }

  // Boucle de rendu unique
  function animate(now) {
    requestAnimationFrame(animate);
    if (!renderer || !scene || !camera) return;

    // Limiter les pas physiques sans ralentir la maintenance sur écran peu fluide.
    const delta = lastTime ? Math.min(0.25, Math.max(0, (now - lastTime) / 1000)) : 0.016;
    const dt = Math.min(0.05, delta);
    lastTime = now;
    elapsed += dt;

    if (etatJeu) {
      CD.Nights.animate(document.hidden ? 0 : delta);
      const suspended =
        CD.Nights.asleep || paused || document.hidden || modalBlocking || etatJeu.statut !== "en_cours";
      if (CD.EventManager) {
        CD.EventManager.setSuspended(suspended || CD.Realm.inside || CD.Awakening.active);
        // La modale suspend le monde, mais conserve sa propre horloge.
        if (
          modalBlocking &&
          CD.ServerRepair.modalOpen &&
          !paused &&
          !document.hidden &&
          etatJeu.statut === "en_cours"
        ) {
          CD.ServerRepair.update(delta, etatJeu);
        } else {
          CD.EventManager.update(delta, etatJeu, camera, CD.Player.pos, CD.Player.mode);
        }
      }

      if (etatJeu.statut !== "en_cours") {
        handleEndStateIfNeeded();
      }

      CD.World.update(dt, elapsed, etatJeu);
      if (!paused && !document.hidden) {
        CD.Annex.update(elapsed);
        CD.District.update(elapsed);
        CD.Field.update(delta);
      }
      CD.Expedition.update(etatJeu, suspended ? 0 : delta);
      CD.Wardrobe.update(delta);
      if (!CD.Wardrobe.camera && !document.hidden)
        CD.Player.update(
          CD.Camera.transitioning ? delta : dt,
          elapsed,
          CD.Realm.inside ? CD.Realm.colliders : CD.World.colliders,
        );
      if (!suspended) {
        CD.Realm.run(dt);
        CD.Realm.tick(dt);
      } else CD.Realm.cancel();
      if (etatJeu.statut === "en_cours") CD.Save.tick(suspended ? 0 : delta);

      if (CD.Player.mode === "FPS" && !paused && !modalBlocking && !CD.Wardrobe.camera) {
        camera.updateWorldMatrix(true, false);
        const hit = CD.Interactions.update(camera, etatJeu);
        CD.UI.majInteraction(hit);
        CD.UI.majHud(etatJeu, CD.Player.getZoneName());
        CD.UI.majPointerHint(CD.Camera ? !CD.Camera.isLocked() : false);
      } else {
        CD.UI.majInteraction(null);
        CD.UI.majPointerHint(false);
      }

      if (CD.Audio) {
        CD.Audio.updateAmbient(CD.Player.pos.x, CD.Player.pos.z);
      }
    } else {
      CD.World.update(dt, elapsed, null);
      if (CD.Player.mesh) CD.Player.mesh.visible = false;
      if (CD.Camera) {
        CD.Camera.setMenuPose(
          Math.sin(elapsed * 0.18) * 1.4,
          1.75 + Math.sin(elapsed * 0.25) * 0.08,
          1.6,
          0,
          1.05,
          -1.9,
        );
      }
      if (CD.Audio) CD.Audio.updateAmbient(999, 999);
    }

    if (!etatJeu && !document.hidden) CD.Wardrobe.preview(delta, elapsed);
    const exploring = CD.Player.mode === "FPS" && !paused && !modalBlocking && !CD.Wardrobe.camera;
    const lens = CD.Direction.draw(camera, paused || document.hidden ? 0 : delta, etatJeu, exploring);
    const view = CD.Direction.resolve(camera, lens, exploring);
    const running = etatJeu?.statut === "en_cours" && !CD.Nights.asleep && !paused && !document.hidden;
    CD.Soundscape.update(running ? (CD.Realm.inside ? "Citadelle" : CD.Player.getZoneName()) : "", delta);
    CD.Shift.draw(!CD.Realm.inside && running && exploring && view === camera, dt);
    CD.Wilds.draw(!!etatJeu, elapsed);
    CD.Realm.draw(view, running && exploring && view === camera, running ? delta : 0);
    CD.Score.update(running && CD.Realm.inside);
    if (
      !etatJeu ||
      document.hidden ||
      CD.Player.mode === "COMPUTER" ||
      CD.Nights.asleep ||
      (etatJeu && etatJeu.statut !== "en_cours")
    )
      return;
    CD.Premises.update(view, elapsed);
    CD.World.selectLights(view);
    CD.Optics.render(renderer, scene, view, !!etatJeu);
  }

  document.addEventListener("DOMContentLoaded", function () {
    const saved = CD.Moteur.obtenirPreferences();
    Object.keys(prefs).forEach(function (k) {
      if (saved[k] !== undefined) prefs[k] = saved[k];
    });

    CD.UI.init({
      onNouvellePartie: demarrerPartie,
      onChoisirDecision: choisirDecision,
      onTourSuivant: passerAuTourSuivant,
      onAcheterProtection: acheterProtection,
      onQuitterOrdinateur: quitterOrdinateur,
      onReprendrePause: reprendrePause,
      onChangerParametres: applySettings,
      onDevTrigger: handleDevTrigger,
      onRetourDepuisRegles: retourAccueil,
      onRetourAccueilDepuisJeu: retourAccueil,
      onRetourAccueilDepuisResultat: retourAccueil,
    });

    initThree();
    if (!renderer) return;
    CD.Save.init(demarrerPartie);
    applySettings(prefs);
    requestAnimationFrame(animate);
  });
})(window, document);
