/* Les empreintes au sol et les tests de contact partagent les mêmes dimensions.
   Coordonnées locales de l'arène, avec a orienté de la porte vers le fond. */
(function (CD) {
  "use strict";
  const styles = [
    { radius: 3.8, windup: 1.32, reach: 3.8, warn: "Marée · Sortez du cercle ou parez avec C" },
    {
      half: 0.76,
      length: 5.25,
      windup: 1.48,
      reach: 5.2,
      warn: "Aiguilles · Quittez la croix ou parez avec C",
    },
    { radius: 1.82, windup: 1.24, reach: 5.8, warn: "Racines · Quittez la marque ou parez avec C" },
  ];
  function covers(f, b, a, d) {
    const spec = styles[f],
      x = Math.abs(a - b.markX),
      z = Math.abs(d - b.markD);
    if (f === 1) return Math.min(x, z) <= spec.half && Math.max(x, z) <= spec.length;
    return x * x + z * z <= spec.radius * spec.radius;
  }
  function aim(f, b, a, d) {
    b.charge = styles[f].windup;
    b.markX = f === 2 ? a : b.x;
    b.markD = f === 2 ? d : b.d;
  }
  function build(kit, parent, body, f, color, side) {
    const { box, crystal, pillar, spire, batch, group, object } = kit;
    const gold = 0xaa7950,
      spec = styles[f];
    const emblem = group(body, 0, 0.84, -0.35);
    const accent = f === 0 ? 0x447786 : f === 1 ? gold : 0x9a629d;
    const orbit = object(emblem, new THREE.TorusGeometry(1.19, 0.027, 6, 40), 0, 0, 0, 1, 1, 1, accent);
    if (f === 1) {
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * i) / 6;
        batch(
          emblem,
          box,
          Math.sin(a) * 1.13,
          Math.cos(a) * 1.13,
          0,
          0.059,
          i % 3 ? 0.18 : 0.34,
          0.09,
          color,
          true,
          -a,
        );
      }
      batch(emblem, box, 0.44, 0.44, -0.06, 0.062, 1.26, 0.07, gold, false, -0.7854);
      batch(emblem, box, -0.31, 0.31, -0.06, 0.09, 0.91, 0.08, gold, false, 0.7854);
    }
    // La Pendulière garde son cadran. Les deux autres gardiens possèdent leur propre couronne.
    emblem.visible = f === 1;
    const mark = group(parent),
      flash = group(mark);
    mark.visible = false;
    const red = 0xff4a34;
    const fill = new THREE.MeshBasicMaterial({
      color: red,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    if (f === 1) {
      for (let k = 0; k < 2; k++) {
        const axis = group(mark);
        axis.rotation.y = (k * Math.PI) / 2;
        const band = new THREE.Mesh(new THREE.PlaneGeometry(spec.half * 2, spec.length * 2), fill);
        band.rotation.x = -Math.PI / 2;
        axis.add(band);
        for (const n of [-1, 1]) {
          batch(axis, box, n * spec.half, 0.006, 0, 0.052, 0.022, 2 * spec.length, red, true);
          batch(
            flash,
            box,
            k ? n * spec.length * 0.5 : 0,
            0.14,
            k ? 0 : n * spec.length * 0.5,
            k ? spec.length : 0.13,
            0.27,
            k ? 0.13 : spec.length,
            color,
            true,
          );
        }
      }
    } else {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(spec.radius, 60), fill);
      disc.rotation.x = -Math.PI / 2;
      mark.add(disc);
      object(
        mark,
        new THREE.RingGeometry(spec.radius - 0.095, spec.radius, 60),
        0,
        0.014,
        0,
        1,
        1,
        1,
        red,
        true,
      ).rotation.x = -Math.PI / 2;
      for (let i = 0; i < 18; i++) {
        const a = (Math.PI * i) / 9;
        batch(
          flash,
          f === 0 ? crystal : spire,
          Math.sin(a) * spec.radius * 0.91,
          0.15,
          Math.cos(a) * spec.radius * 0.91,
          0.12,
          f === 0 ? 0.58 : 1.71,
          0.12,
          color,
          true,
        );
      }
    }
    function render(b, t, alive) {
      emblem.rotation.z = f === 1 ? -t * (b.charge ? 2 : 0.25) : 0.13 * Math.sin(t * 1.6);
      orbit.rotation.y = 0.24 * Math.sin(t);
      mark.visible = alive && !!(b.charge || b.shock);
      if (!mark.visible) return;
      mark.position.set(side * b.markX, 0.067, -b.markD);
      fill.opacity = b.charge ? 0.14 + 0.36 * (1 - b.charge / spec.windup) : 0.15;
      flash.visible = b.shock > 0;
      if (flash.visible) flash.scale.y = Math.max(0.01, Math.sin((b.shock / 0.46) * Math.PI));
    }
    return { render };
  }
  CD.Wardens = { aim, covers, build, styles };
})(window.CD);
