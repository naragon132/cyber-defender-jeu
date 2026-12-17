/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * interactions.js — Système générique d'interaction par raycasting depuis
 * le centre de la caméra.
 *
 * Chaque objet interactif est enregistré avec un identifiant, un nom, une
 * distance maximale (2 m par défaut), un générateur d'invite et une action.
 */
(function (window) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  const _center = new THREE.Vector2(0, 0);
  const _raycaster = new THREE.Raycaster();

  const Interactions = {
    registry: {},
    targetMeshes: [],
    currentTarget: null,
  };

  Interactions.clear = function () {
    Interactions.registry = {};
    Interactions.targetMeshes = [];
    Interactions.currentTarget = null;
  };

  Interactions.register = function (item) {
    if (!item || !item.id || !item.mesh) return;
    item.mesh.userData.interactId = item.id;
    Interactions.registry[item.id] = {
      id: item.id,
      nom: item.nom || item.id,
      mesh: item.mesh,
      distanceMax: item.distanceMax || 2.2,
      getInfo: item.getInfo || null,
      onInteract: item.onInteract || null,
    };
    if (Interactions.targetMeshes.indexOf(item.mesh) === -1) {
      Interactions.targetMeshes.push(item.mesh);
    }
  };

  // Enregistre automatiquement tous les objets de la scène portant userData.interactId
  Interactions.bindWorldObjects = function (scene, handlers) {
    Interactions.clear();
    scene.traverse(function (obj) {
      const id = obj.userData && obj.userData.interactId;
      if (!id) return;
      const cfg =
        handlers[id] ||
        (id.indexOf("produit_") === 0 && handlers.produitFactory
          ? handlers.produitFactory(id.slice(8))
          : null);
      if (!cfg) return;
      Interactions.register({
        id: id,
        nom: cfg.nom,
        mesh: obj,
        distanceMax: cfg.distanceMax || 2.2,
        getInfo: cfg.getInfo,
        onInteract: cfg.onInteract,
      });
    });
  };

  Interactions.update = function (camera, state) {
    if (!camera || Interactions.targetMeshes.length === 0) {
      Interactions.currentTarget = null;
      return null;
    }

    _raycaster.setFromCamera(_center, camera);
    _raycaster.far = 3.2;

    const hits = _raycaster.intersectObjects(Interactions.targetMeshes, false);
    let found = null;

    for (let i = 0; i < hits.length; i++) {
      const hit = hits[i];
      const id = hit.object.userData && hit.object.userData.interactId;
      const entry = id ? Interactions.registry[id] : null;
      if (!entry || hit.object.userData.inactive) continue;
      if (hit.distance <= entry.distanceMax) {
        const info = entry.getInfo ? entry.getInfo(state, entry) : { prompt: "[E] " + entry.nom };
        found = {
          entry: entry,
          id: entry.id,
          nom: info.nom || entry.nom,
          prompt: info.prompt || "[E] " + entry.nom,
          detail: info.detail || "",
          badge: info.badge || "",
          badgeType: info.badgeType || "",
        };
        break;
      }
    }

    Interactions.currentTarget = found;
    return found;
  };

  Interactions.trigger = function () {
    if (!Interactions.currentTarget || !Interactions.currentTarget.entry.onInteract) return false;
    Interactions.currentTarget.entry.onInteract(Interactions.currentTarget);
    return true;
  };

  CD.Interactions = Interactions;
})(window);
