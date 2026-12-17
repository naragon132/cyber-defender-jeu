/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * player.js — Personnage low poly animé, déplacements ZQSD/WASD normalisés,
 * collisions AABB glissantes et synchronisation avec CD.Camera.
 */
(function (window) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  const WALK_SPEED = 3.8;
  const SPRINT_SPEED = 5.8;
  const PLAYER_RADIUS = 0.34;

  // Vecteurs pré-alloués (aucune allocation par frame)
  const _forward = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _pcEye = { x: 0, y: 1.15, z: -1.22 };
  const _pcLook = { x: 0, y: 1.12, z: -1.88 };

  const Player = {
    mesh: null,
    pos: new THREE.Vector3(0, 0, 1.6),
    keys: { forward: false, backward: false, left: false, right: false, sprint: false },
    mode: "IDLE", // "IDLE" | "FPS" | "TO_COMPUTER" | "COMPUTER" | "FROM_COMPUTER" | "MINIGAME"
    enabled: false,
    walkCycle: 0,
    stepPhase: 0,
    interactTimer: 0,
    listenersBound: false,
  };

  function resolveCollisions(nx, nz, colliders) {
    let x = CD.Realm.inside ? Math.max(117, Math.min(203, nx)) : Math.max(-32, Math.min(43.65, nx));
    let z = CD.Realm.inside ? Math.max(-204, Math.min(2, nz)) : Math.max(-48, Math.min(12.6, nz));

    const curX = Player.pos.x;
    const curZ = Player.pos.z;

    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (!c.active) continue;
      if (curZ + PLAYER_RADIUS > c.minZ && curZ - PLAYER_RADIUS < c.maxZ) {
        if (x + PLAYER_RADIUS > c.minX && x - PLAYER_RADIUS < c.maxX) {
          if (curX <= c.minX) x = c.minX - PLAYER_RADIUS - 0.001;
          else if (curX >= c.maxX) x = c.maxX + PLAYER_RADIUS + 0.001;
          else x = curX;
        }
      }
    }

    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (!c.active) continue;
      if (x + PLAYER_RADIUS > c.minX && x - PLAYER_RADIUS < c.maxX) {
        if (z + PLAYER_RADIUS > c.minZ && z - PLAYER_RADIUS < c.maxZ) {
          if (curZ <= c.minZ) z = c.minZ - PLAYER_RADIUS - 0.001;
          else if (curZ >= c.maxZ) z = c.maxZ + PLAYER_RADIUS + 0.001;
          else z = curZ;
        }
      }
    }

    Player.pos.x = x;
    Player.pos.z = z;
  }

  // Les petites sous-étapes empêchent de traverser une grille en ruée.
  Player.dash = function (distance, colliders) {
    const steps = Math.ceil(distance / 0.09);
    for (let n = 0; n < steps; n++) {
      resolveCollisions(
        Player.pos.x - (Math.sin(CD.Camera.yaw) * distance) / steps,
        Player.pos.z - (Math.cos(CD.Camera.yaw) * distance) / steps,
        colliders,
      );
    }
    CD.Camera.setRigPosition(Player.pos.x, Player.pos.z, 0);
    Player.syncMesh();
  };

  function updateKeyState(event, pressed) {
    const code = event.code;
    const key = event.key ? event.key.toLowerCase() : "";

    if (code === "KeyW" || code === "ArrowUp" || key === "z" || key === "w") {
      Player.keys.forward = pressed;
    } else if (code === "KeyS" || code === "ArrowDown" || key === "s") {
      Player.keys.backward = pressed;
    } else if (code === "KeyA" || code === "ArrowLeft" || key === "q" || key === "a") {
      Player.keys.left = pressed;
    } else if (code === "KeyD" || code === "ArrowRight" || key === "d") {
      Player.keys.right = pressed;
    } else if (code === "ShiftLeft" || code === "ShiftRight" || event.key === "Shift") {
      Player.keys.sprint = pressed;
    }
  }

  Player.clearKeys = function () {
    Player.keys.forward = false;
    Player.keys.backward = false;
    Player.keys.left = false;
    Player.keys.right = false;
    Player.keys.sprint = false;
  };

  Player.init = function (scene) {
    const tech = CD.Models.createTechnician();
    if (tech.userData.parts && tech.userData.parts.headGroup) {
      tech.userData.parts.headGroup.visible = false;
    }
    scene.add(tech);
    Player.mesh = tech;
    Player.reset();

    if (!Player.listenersBound) {
      Player.listenersBound = true;

      window.addEventListener("keydown", function (e) {
        if (Player.mode === "FPS" && Player.enabled) {
          updateKeyState(e, true);
        }
      });

      window.addEventListener("keyup", function (e) {
        updateKeyState(e, false);
      });

      window.addEventListener("blur", function () {
        Player.clearKeys();
      });
    }
  };

  Player.reset = function () {
    Player.pos.set(0, 0, 1.6);
    Player.walkCycle = 0;
    Player.stepPhase = 0;
    Player.interactTimer = 0;
    Player.clearKeys();
    if (CD.Camera) {
      CD.Camera.reset(Player.pos.x, Player.pos.z, 0, -0.04);
    }
    Player.syncMesh();
  };

  Player.syncMesh = function () {
    if (!Player.mesh || !CD.Camera) return;
    Player.mesh.position.set(Player.pos.x, 0, Player.pos.z);
    Player.mesh.rotation.y = CD.Camera.yaw + Math.PI;
    Player.mesh.visible = Player.mode === "FPS" || Player.mode === "FROM_COMPUTER";
  };

  Player.triggerInteract = function () {
    Player.interactTimer = 0.28;
  };

  Player.enterComputer = function (onComplete) {
    if (Player.mode === "COMPUTER" || Player.mode === "TO_COMPUTER") return;
    Player.clearKeys();
    Player.mode = "TO_COMPUTER";
    CD.Camera.transitionToTarget(_pcEye, _pcLook, 0.4, function () {
      Player.mode = "COMPUTER";
      if (Player.mesh) Player.mesh.visible = false;
      if (onComplete) onComplete();
    });
  };

  Player.exitComputer = function (onComplete) {
    if (Player.mode === "FPS" || Player.mode === "FROM_COMPUTER") return;
    Player.clearKeys();
    Player.mode = "FROM_COMPUTER";
    if (Player.mesh) Player.mesh.visible = true;
    CD.Camera.transitionBackToPlayer(Player.pos.x, Player.pos.z, 0.34, function () {
      Player.mode = "FPS";
      if (onComplete) onComplete();
    });
  };

  Player.getZoneName = function () {
    if (CD.Realm.inside) return CD.Realm.zone();
    const x = Player.pos.x;
    const z = Player.pos.z;
    if (z < -6 && x < 3.8) return "Forêt des Cendres";
    if (z > 5.5 && x > 21 && x < 28) return "Atelier 24";
    if (x < -4.06) return "Ruelle";
    if (x > 14 && x < 20.95 && z < -5.48) return "Data Cafe";
    if (x < 4.1) return "Bureau du technicien";
    if (x <= 14 && z > 1.85) return "Office";
    if (x <= 14 && z < -1.85) return "Salle des serveurs";
    if (x <= 14) return "Couloir";
    if (x > 14.0 && x < 34.0) return "Rue extérieure";
    return "Boutique informatique";
  };

  Player.update = function (dt, elapsed, colliders) {
    if (!Player.mesh || !CD.Camera) return;

    if (CD.Camera.transitioning) {
      CD.Camera.update(dt);
      return;
    }

    if (Player.mode !== "FPS") return;

    let moveZ = 0;
    let moveX = 0;
    if (Player.enabled) {
      if (Player.keys.forward) moveZ += 1;
      if (Player.keys.backward) moveZ -= 1;
      if (Player.keys.right) moveX += 1;
      if (Player.keys.left) moveX -= 1;
    }

    const moving = moveX !== 0 || moveZ !== 0;
    const yaw = CD.Camera.yaw;

    if (moving) {
      const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= len;
      moveZ /= len;

      const speed =
        (Player.keys.sprint ? SPRINT_SPEED : WALK_SPEED) *
        (CD.EventManager.currentState?.expedition.slow ? 0.68 : 1);
      _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      _right.set(Math.cos(yaw), 0, -Math.sin(yaw));

      const nextX = Player.pos.x + (_forward.x * moveZ + _right.x * moveX) * speed * dt;
      const nextZ = Player.pos.z + (_forward.z * moveZ + _right.z * moveX) * speed * dt;
      resolveCollisions(nextX, nextZ, colliders);

      const cycleSpeed = Player.keys.sprint ? 12.5 : 8.5;
      Player.walkCycle += dt * cycleSpeed;
      const prevPhase = Player.stepPhase;
      Player.stepPhase = Math.floor(Player.walkCycle / Math.PI);
      if (Player.stepPhase !== prevPhase && CD.Audio) {
        const outdoor = ["Rue extérieure", "Ruelle"].includes(Player.getZoneName());
        CD.Audio.playFootstep(outdoor);
      }
    } else {
      Player.walkCycle *= 0.85;
    }

    const bob = moving ? Math.abs(Math.sin(Player.walkCycle)) * 0.035 : Math.sin(elapsed * 2.0) * 0.005;
    CD.Camera.setRigPosition(Player.pos.x, Player.pos.z, bob);
    CD.Camera.setFpsActive(Player.enabled);

    Player.mesh.position.set(Player.pos.x, 0, Player.pos.z);
    Player.mesh.rotation.y = yaw + Math.PI;
    Player.mesh.visible = true;

    const parts = Player.mesh.userData.parts;
    if (parts) {
      const swing = moving ? Math.sin(Player.walkCycle) * 0.52 : 0;
      parts.leftLeg.rotation.x = swing;
      parts.rightLeg.rotation.x = -swing;
      parts.leftArm.shoulder.rotation.x = -swing * 0.65;

      if (Player.interactTimer > 0) {
        Player.interactTimer = Math.max(0, Player.interactTimer - dt);
        const reach = Math.sin((Player.interactTimer / 0.28) * Math.PI);
        parts.rightArm.shoulder.rotation.x = reach * 0.95;
        parts.rightArm.elbow.rotation.x = reach * 0.45;
      } else {
        parts.rightArm.shoulder.rotation.x = swing * 0.65;
        parts.rightArm.elbow.rotation.x = 0;
      }

      parts.torsoGroup.position.y = 0.08 + Math.sin(elapsed * 2.2) * 0.008;
    }
  };

  CD.Player = Player;
})(window);
