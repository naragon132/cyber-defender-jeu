/* Objectif temporaire indépendant du rig souris. Aucun minuteur asynchrone. */
(function (CD) {
  "use strict";
  const reveal = document.getElementById("reveal"),
    alarm = document.getElementById("critical");
  const seen = new Set(),
    lens = new THREE.PerspectiveCamera(),
    target = new THREE.Vector3();
  const base = new THREE.Quaternion();
  const shots = {
    "Bureau du technicien": [0, 1.2, -1.85],
    Couloir: [9, 1.55, 0],
    Office: [8.5, 1.6, 6.8],
    "Salle des serveurs": [9, 1.4, -6.8],
    "Rue extérieure": [19, 2, -5.5],
    "Data Cafe": [17.5, 1.5, -10],
    "Boutique informatique": [42.8, 1.4, 0],
    Ruelle: [-8, 1, 3.8],
    "Forêt des Cendres": [-7.3, 1.8, -22],
    "Atelier 24": [24.6, 1.4, 10.4],
  };
  let portalShot = false,
    warningSource = null;
  let age = 0,
    place = "",
    warning = 0,
    poor = false,
    zoom = 0;
  function reset() {
    seen.clear();
    warningSource = null;
    portalShot = false;
    age = warning = zoom = 0;
    place = "";
    poor = false;
    reveal.hidden = alarm.hidden = true;
    document.body.classList.remove("framed");
  }
  function warn(message, source = null) {
    warningSource = source;
    alarm.querySelector("p").textContent = message;
    alarm.hidden = false;
    warning = 2.8;
    CD.Audio.playAlarm();
  }
  function draw(cam, dt, s, canExplore) {
    if (!s || s.statut !== "en_cours") {
      return cam;
    }
    warning = Math.max(0, warning - dt);
    alarm.hidden = warning === 0 || CD.ServerRepair.modalOpen || CD.Field.open || CD.BlackHat.windowOpen;
    const low = Math.min(s.disponibilite, s.integrite, s.confidentialite) <= 25;
    if (low && !poor && !s.dawn && !CD.Nights.asleep) warn("Infrastructure à risque · Indicateur ≤ 25 %");
    poor = low;
    const person = CD.Field.focus;
    const zone = portalShot ? "Le portail des Cendres" : CD.Player.getZoneName();
    const aim = portalShot ? [-12.5, 2, -31] : CD.Realm.inside ? CD.Realm.aim() : shots[zone];
    if (canExplore && !warning && !seen.has(zone) && aim) {
      seen.add(zone);
      CD.Save.dirty();
      place = zone;
      age = 0;
      reveal.querySelector("strong").textContent = zone;
    }
    age += dt;
    if (CD.Realm.inside || (age >= 1.85 && seen.has("Le portail des Cendres"))) portalShot = false;
    const playing = canExplore && place === zone && age < 1.85 && !warning;
    reveal.hidden = !playing;
    document.body.classList.toggle("framed", !!person || playing);
    if (!person) zoom = 0;
    if (!person && !playing) return cam;
    cam.getWorldPosition(lens.position);
    cam.getWorldQuaternion(base);
    lens.aspect = cam.aspect;
    lens.near = cam.near;
    lens.far = cam.far;
    zoom = Math.min(1, zoom + dt * 4);
    const k = person ? zoom : Math.sin((Math.PI * age) / 1.85) ** 2;
    target.set(...(person || aim));
    if (person) target.y -= 0.14;
    lens.lookAt(target);
    lens.quaternion.slerp(base, 1 - k * (person ? 1 : 0.42));
    lens.fov = cam.fov * (1 - k * (person ? 0.35 : 0.12));
    lens.updateProjectionMatrix();
    return lens;
  }
  CD.Direction = {
    draw,
    mode: "menu",
    resolve(cam, lens, exploring) {
      this.mode = CD.Wardrobe.camera
        ? "emote"
        : CD.Field.focus
          ? "dialogue"
          : lens !== cam
            ? "découverte"
            : exploring
              ? "FPS"
              : CD.Player.mode;
      return CD.Wardrobe.camera || lens;
    },
    warn,
    seen,
    reset,
    clearWarning(source = null) {
      if (source && source !== warningSource) return;
      warningSource = null;
      warning = 0;
      alarm.hidden = true;
    },
    portal() {
      if (!seen.has("Le portail des Cendres")) {
        portalShot = true;
        age = 0;
      }
    },
    skip() {
      portalShot = false;
      age = 2;
    },
  };
})(window.CD);
