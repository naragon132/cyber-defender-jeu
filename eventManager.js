/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * eventManager.js — Gestionnaire centralisé des événements dynamiques
 * (attaques Black Hat, pannes serveur) basé sur le temps de
 * jeu actif, sans multiplication de setInterval/setTimeout.
 */
(function (window) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  const EventManager = {
    activeTime: 0,
    suspended: false,
    devMode: false,
    nextBlackHatAt: Infinity,
    nextServerRepairAt: Infinity,
    currentState: null,
  };

  EventManager.setDevMode = function (enabled) {
    EventManager.devMode = Boolean(enabled);
  };

  EventManager.setSuspended = function (flag) {
    EventManager.suspended = Boolean(flag);
  };

  EventManager.reset = function (state, loaded = false) {
    const cfg = CD.Config.evenementsDynamiques;
    const diff = state ? state.difficulte : "normal";
    const srvMult =
      (cfg.serverRepair.multiplicateurFrequence && cfg.serverRepair.multiplicateurFrequence[diff]) || 1.0;

    EventManager.activeTime = 0;
    EventManager.suspended = false;
    EventManager.currentState = state || null;
    EventManager.nextBlackHatAt = randomRange(cfg.blackHat.delaiMin, cfg.blackHat.delaiMax);
    EventManager.nextServerRepairAt =
      (randomRange(cfg.serverRepair.delaiMin, cfg.serverRepair.delaiMax) * srvMult) /
      Math.min(1.5, 1 + 0.12 * ((state?.night || 1) - 1));

    if (CD.BlackHat) CD.BlackHat.reset();
    if (CD.ServerRepair) CD.ServerRepair.reset(false);
    CD.Shift.reset(state, loaded);
  };

  function scheduleNextBlackHat() {
    const cfg = CD.Config.evenementsDynamiques.blackHat;
    EventManager.nextBlackHatAt = EventManager.activeTime + randomRange(cfg.cooldownMin, cfg.cooldownMax);
  }

  function scheduleNextServerRepair(state) {
    const cfg = CD.Config.evenementsDynamiques.serverRepair;
    const diff = state ? state.difficulte : "normal";
    const mult = (cfg.multiplicateurFrequence && cfg.multiplicateurFrequence[diff]) || 1.0;
    EventManager.nextServerRepairAt =
      EventManager.activeTime +
      randomRange(cfg.cooldownMin, cfg.cooldownMax) *
        mult *
        (CD.Expedition.cycle(state.night) === 3 ? 0.79 : 1);
  }

  EventManager.triggerBlackHatNow = function () {
    if (
      !EventManager.currentState ||
      EventManager.currentState.dawn ||
      EventManager.currentState.statut !== "en_cours"
    )
      return false;
    if (CD.BlackHat && CD.BlackHat.active) return false;
    if (CD.ServerRepair && CD.ServerRepair.active) return false;

    return CD.BlackHat.start(EventManager.currentState, function () {
      scheduleNextBlackHat();
    });
  };

  EventManager.triggerServerRepairNow = function (type) {
    if (
      !EventManager.currentState ||
      EventManager.currentState.dawn ||
      EventManager.currentState.statut !== "en_cours"
    )
      return false;
    if (CD.ServerRepair && CD.ServerRepair.active) return false;
    if (CD.BlackHat && CD.BlackHat.active) return false;

    return CD.ServerRepair.triggerFailure(EventManager.currentState, type || null, function () {
      scheduleNextServerRepair(EventManager.currentState);
    });
  };

  EventManager.update = function (dt, state, camera, playerPos, playerMode) {
    if (!state || state.statut !== "en_cours" || EventManager.suspended) return;

    EventManager.currentState = state;
    if (state.dawn) return;
    EventManager.activeTime += dt;
    CD.Nights.update(EventManager.activeTime);
    if (state.dawn) return;

    // Mise à jour des événements actifs
    if (CD.BlackHat && CD.BlackHat.active) {
      CD.BlackHat.update(dt, state);
    }
    if (CD.ServerRepair && CD.ServerRepair.active) {
      CD.ServerRepair.update(dt, state);
    }
    const bhActive = Boolean(CD.BlackHat && CD.BlackHat.active);
    const srActive = Boolean(CD.ServerRepair && CD.ServerRepair.active);
    CD.Shift.tick(dt, state);

    // 1. Déclenchement automatique Black Hat Attack
    if (
      !bhActive &&
      !srActive &&
      !state.pcPending &&
      EventManager.activeTime >= EventManager.nextBlackHatAt
    ) {
      if (CD.BlackHat && CD.BlackHat.start(state, scheduleNextBlackHat)) {
        // Assure qu'une panne serveur ne tombe pas immédiatement pendant l'attaque
        if (EventManager.nextServerRepairAt < EventManager.activeTime + 35) {
          EventManager.nextServerRepairAt = EventManager.activeTime + 35;
        }
      }
    }

    // 2. Déclenchement automatique Server Repair (pas pendant une attaque Black Hat)
    if (!srActive && !CD.BlackHat.active && EventManager.activeTime >= EventManager.nextServerRepairAt) {
      if (
        CD.ServerRepair &&
        CD.ServerRepair.triggerFailure(state, null, function () {
          scheduleNextServerRepair(state);
        })
      ) {
        // Déclenché avec succès
      }
    }
  };

  EventManager.restore = function (a) {
    this.activeTime = a.activeTime;
    this.nextBlackHatAt = a.nextBlackHatAt;
    this.nextServerRepairAt = a.nextServerRepairAt;
    const s = this.currentState;
    if (a.failure && !s.dawn) {
      const r = CD.ServerRepair,
        f = a.failure;
      r.triggerFailure(s, f.type, () => scheduleNextServerRepair(s), f);
    }
    if (a.attack && !s.dawn) CD.BlackHat.restore(s, scheduleNextBlackHat, a.attack);
  };
  CD.EventManager = EventManager;
})(window);
