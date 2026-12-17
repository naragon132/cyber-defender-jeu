/*
 * CYBER DEFENDER 8.1 — Security Operations Center
 * camera.js — Système de caméra FPS dédié (hiérarchie Yaw/Pitch sans gimbal
 * lock, Pointer Lock API sécurisé, filtre des pics Chromium, transitions
 * ordinateur et réglages utilisateur : sensibilité, inversion Y, FOV, tête).
 */
(function (window, document) {
  "use strict";

  const CD = window.CD || {};
  window.CD = CD;

  // Vecteurs/matrices pré-alloués pour éviter toute allocation en boucle de rendu
  const _startPos = new THREE.Vector3();
  const _targetPos = new THREE.Vector3();
  const _startQuat = new THREE.Quaternion();
  const _targetQuat = new THREE.Quaternion();
  const _lookEye = new THREE.Vector3();
  const _lookAt = new THREE.Vector3();
  const _lookMat = new THREE.Matrix4();
  const _up = new THREE.Vector3(0, 1, 0);
  const _worldPos = new THREE.Vector3();
  const _worldQuat = new THREE.Quaternion();

  const Camera = {
    canvas: null,
    scene: null,
    camera: null,
    yawNode: null,
    pitchNode: null,
    yaw: 0,
    pitch: -0.04,
    eyeHeight: 1.62,
    settings: {
      sensitivity: 1.0,
      invertY: false,
      fov: 70,
      headBob: true
    },
    locked: false,
    fpsActive: false,
    skipNextMove: false,
    transitioning: false,
    transitionType: null, // "TO_TARGET" | "FROM_TARGET"
    transitionT: 0,
    transitionDuration: 0.38,
    onTransitionDone: null,
    onLockChange: null,
    listenersBound: false
  };

  function getCfg() {
    return (CD.Config && CD.Config.camera) ? CD.Config.camera : {
      sensibiliteBase: 0.0021,
      pitchMaxRad: (89 * Math.PI) / 180,
      fovMin: 60,
      fovMax: 100,
      seuilPicSouris: 180
    };
  }

  Camera.init = function (canvasEl, sceneObj, threeCamera, onLockChange) {
    Camera.canvas = canvasEl;
    Camera.scene = sceneObj;
    Camera.camera = threeCamera;
    Camera.onLockChange = onLockChange || null;

    Camera.yawNode = new THREE.Object3D();
    Camera.pitchNode = new THREE.Object3D();
    Camera.yawNode.name = "FPS_YawNode";
    Camera.pitchNode.name = "FPS_PitchNode";

    Camera.yawNode.add(Camera.pitchNode);
    Camera.pitchNode.add(Camera.camera);
    Camera.scene.add(Camera.yawNode);

    Camera.reset(0, 1.6, 0, -0.04);

    if (!Camera.listenersBound) {
      Camera.listenersBound = true;

      document.addEventListener("pointerlockchange", function () {
        const wasLocked = Camera.locked;
        const isLocked = document.pointerLockElement === Camera.canvas;
        Camera.locked = isLocked;
        if (isLocked) {
          // Ignore le tout premier delta souris juste après verrouillage (pic Chromium)
          Camera.skipNextMove = true;
        }
        if (Camera.onLockChange) Camera.onLockChange(isLocked, wasLocked);
      });

      document.addEventListener("pointerlockerror", function () {
        Camera.locked = false;
      });

      document.addEventListener("mousemove", function (e) {
        if (!Camera.fpsActive || !Camera.locked || Camera.transitioning) return;

        if (Camera.skipNextMove) {
          Camera.skipNextMove = false;
          return;
        }

        const dx = e.movementX || 0;
        const dy = e.movementY || 0;
        const cfg = getCfg();

        // Filtre des pics anormaux de mouvement brut sur navigateur
        if (Math.abs(dx) > cfg.seuilPicSouris || Math.abs(dy) > cfg.seuilPicSouris) {
          return;
        }

        const sens = cfg.sensibiliteBase * Camera.settings.sensitivity;
        const ySign = Camera.settings.invertY ? -1 : 1;

        // Rotation horizontale continue à 360°, indépendante du framerate
        Camera.yaw -= dx * sens;
        Camera.pitch -= dy * sens * ySign;

        if (Camera.pitch > cfg.pitchMaxRad) Camera.pitch = cfg.pitchMaxRad;
        if (Camera.pitch < -cfg.pitchMaxRad) Camera.pitch = -cfg.pitchMaxRad;

        Camera.applyRigRotation();
      });
    }
  };

  Camera.applySettings = function (opts) {
    if (!opts) return;
    const cfg = getCfg();
    if (opts.sensitivity !== undefined) {
      Camera.settings.sensitivity = Math.max(0.2, Math.min(2.5, Number(opts.sensitivity) || 1.0));
    }
    if (opts.invertY !== undefined) {
      Camera.settings.invertY = Boolean(opts.invertY);
    }
    if (opts.headBob !== undefined) {
      Camera.settings.headBob = Boolean(opts.headBob);
    }
    if (opts.fov !== undefined) {
      const fov = Math.max(cfg.fovMin, Math.min(cfg.fovMax, Number(opts.fov) || 70));
      Camera.settings.fov = fov;
      if (Camera.camera && Camera.camera.fov !== fov) {
        Camera.camera.fov = fov;
        Camera.camera.updateProjectionMatrix();
      }
    }
  };

  Camera.applyRigRotation = function () {
    if (!Camera.yawNode || !Camera.pitchNode) return;
    Camera.yawNode.rotation.set(0, Camera.yaw, 0);
    Camera.pitchNode.rotation.set(Camera.pitch, 0, 0);
  };

  Camera.attachToRig = function () {
    if (!Camera.camera || !Camera.pitchNode) return;
    if (Camera.camera.parent !== Camera.pitchNode) {
      Camera.pitchNode.add(Camera.camera);
    }
    Camera.camera.position.set(0, 0, 0);
    Camera.camera.rotation.set(0, 0, 0);
    Camera.camera.quaternion.identity();
    Camera.applyRigRotation();
  };

  Camera.reset = function (x, z, yaw, pitch) {
    Camera.yaw = yaw !== undefined ? yaw : 0;
    Camera.pitch = pitch !== undefined ? pitch : -0.04;
    Camera.transitioning = false;
    Camera.transitionType = null;
    Camera.onTransitionDone = null;
    Camera.attachToRig();
    Camera.setRigPosition(x || 0, z || 0, 0);
    if (Camera.yawNode) Camera.yawNode.updateMatrixWorld(true);
  };

  Camera.setRigPosition = function (x, z, bobOffset) {
    if (!Camera.yawNode || !Camera.pitchNode) return;
    const sinY = Math.sin(Camera.yaw);
    const cosY = Math.cos(Camera.yaw);
    // Légèrement en avant du torse pour voir son corps vers le bas sans clipping
    Camera.yawNode.position.set(
      x - sinY * 0.14,
      Camera.eyeHeight,
      z - cosY * 0.14
    );
    Camera.pitchNode.position.set(0, Camera.settings.headBob ? (bobOffset || 0) : 0, 0);
  };

  Camera.setFpsActive = function (active) {
    Camera.fpsActive = Boolean(active);
  };

  Camera.lock = function () {
    if (!Camera.canvas || !Camera.canvas.requestPointerLock) return;
    try {
      const res = Camera.canvas.requestPointerLock();
      if (res && typeof res.catch === "function") {
        res.catch(function () {});
      }
    } catch (e) {}
  };

  Camera.unlock = function () {
    if (document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch (e) {}
    }
  };

  Camera.isLocked = function () {
    return document.pointerLockElement === Camera.canvas;
  };

  // Transition fluide vers une cible monde (ex: écran de l'ordinateur)
  Camera.transitionToTarget = function (eyePos, lookAtPos, duration, onDone) {
    if (!Camera.camera || !Camera.scene) return;
    Camera.fpsActive = false;
    Camera.transitioning = true;
    Camera.transitionType = "TO_TARGET";
    Camera.transitionT = 0;
    Camera.transitionDuration = duration || 0.4;
    Camera.onTransitionDone = onDone || null;

    Camera.camera.updateMatrixWorld(true);
    Camera.camera.getWorldPosition(_worldPos);
    Camera.camera.getWorldQuaternion(_worldQuat);

    if (Camera.camera.parent !== Camera.scene) {
      Camera.scene.add(Camera.camera);
    }
    Camera.camera.position.copy(_worldPos);
    Camera.camera.quaternion.copy(_worldQuat);

    _startPos.copy(_worldPos);
    _startQuat.copy(_worldQuat);

    _targetPos.set(eyePos.x, eyePos.y, eyePos.z);
    _lookEye.copy(_targetPos);
    _lookAt.set(lookAtPos.x, lookAtPos.y, lookAtPos.z);
    _lookMat.lookAt(_lookEye, _lookAt, _up);
    _targetQuat.setFromRotationMatrix(_lookMat);
  };

  // Transition fluide de retour vers le rig FPS exact du joueur
  Camera.transitionBackToPlayer = function (playerX, playerZ, duration, onDone) {
    if (!Camera.camera || !Camera.scene) return;
    Camera.fpsActive = false;
    Camera.transitioning = true;
    Camera.transitionType = "FROM_TARGET";
    Camera.transitionT = 0;
    Camera.transitionDuration = duration || 0.34;
    Camera.onTransitionDone = onDone || null;

    Camera.setRigPosition(playerX, playerZ, 0);
    Camera.applyRigRotation();
    Camera.yawNode.updateMatrixWorld(true);

    Camera.pitchNode.getWorldPosition(_targetPos);
    Camera.pitchNode.getWorldQuaternion(_targetQuat);

    if (Camera.camera.parent !== Camera.scene) {
      Camera.scene.add(Camera.camera);
    }
    _startPos.copy(Camera.camera.position);
    _startQuat.copy(Camera.camera.quaternion);
  };

  // Caméra libre pour l'écran d'accueil
  Camera.setMenuPose = function (x, y, z, lookX, lookY, lookZ) {
    if (!Camera.camera || !Camera.scene) return;
    if (Camera.camera.parent !== Camera.scene) {
      Camera.scene.add(Camera.camera);
    }
    Camera.camera.position.set(x, y, z);
    Camera.camera.lookAt(lookX, lookY, lookZ);
  };

  Camera.update = function (dt) {
    if (!Camera.transitioning) return;
    Camera.transitionT += dt / Camera.transitionDuration;
    const t = Math.min(1, Camera.transitionT);
    const smooth = t * t * (3 - 2 * t);

    Camera.camera.position.lerpVectors(_startPos, _targetPos, smooth);
    Camera.camera.quaternion.slerpQuaternions(_startQuat, _targetQuat, smooth);

    if (t >= 1) {
      const doneType = Camera.transitionType;
      const cb = Camera.onTransitionDone;
      Camera.transitioning = false;
      Camera.transitionType = null;
      Camera.onTransitionDone = null;

      if (doneType === "FROM_TARGET") {
        Camera.attachToRig();
        Camera.fpsActive = true;
      }
      if (cb) cb();
    }
  };

  CD.Camera = Camera;
})(window, document);
