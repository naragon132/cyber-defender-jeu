/* Le coup s’exécute dans l’horloge du rêve. Un impact par geste, sans changer le rig FPS. */
(function (CD) {
  "use strict";
  function sfx(hit) {
    const { ctx, masterGain, noiseBuffer, muted } = CD.Audio;
    if (!ctx || muted) return;
    function sound(noise, hz, end, life, level) {
      const o = noise ? ctx.createBufferSource() : ctx.createOscillator(),
        env = ctx.createGain(),
        now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.1;
      if (noise) o.buffer = noiseBuffer;
      else o.type = "sine";
      const p = noise ? filter.frequency : o.frequency;
      p.setValueAtTime(hz, now);
      p.exponentialRampToValueAtTime(end, now + life);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(level, now + 0.017);
      env.gain.exponentialRampToValueAtTime(0.0001, now + life);
      if (noise) {
        o.connect(filter);
        filter.connect(env);
      } else o.connect(env);
      env.connect(masterGain);
      o.onended = () => {
        o.disconnect();
        env.disconnect();
        filter.disconnect();
      };
      o.start();
      o.stop(now + life + 0.015);
    }
    if (noiseBuffer) sound(true, hit ? 4800 : 1550, hit ? 410 : 320, hit ? 0.15 : 0.27, 0.38);
    if (hit) {
      sound(false, 1305, 805, 0.28, 0.09);
      sound(false, 185, 44, 0.18, 0.15);
    }
  }
  function build(camera, scene, blade) {
    const cfg = CD.Config.chateau;
    let age = -1,
      chain = 0,
      buffer = false,
      rest = 0,
      drawTime = 0,
      sparkTime = 0;
    const wrist = blade.userData.wrist;
    const down = new THREE.Vector3(0, -1, 0),
      aim = new THREE.Vector3();
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(0.266, 0.276, 40, 1, -1.04, 2.08),
      new THREE.MeshBasicMaterial({
        color: 0x9cffff,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
        transparent: true,
      }),
    );
    camera.add(arc);
    arc.visible = false;
    const burst = new THREE.Group(),
      gem = new THREE.OctahedronGeometry(1),
      glow = new THREE.MeshBasicMaterial({ color: 0xf9df97 });
    scene.add(burst);
    burst.visible = false;
    for (let i = 0; i < 13; i++) {
      const m = new THREE.Mesh(gem, glow);
      m.rotation.z = -i * 2.4;
      m.scale.set(0.019, 0.084, 0.013);
      burst.add(m);
    }
    function cancel() {
      age = -1;
      rest = drawTime = sparkTime = chain = 0;
      buffer = burst.visible = arc.visible = false;
    }
    function start() {
      chain = rest > 0 ? (chain + 1) % 3 : 0;
      rest = 0.93;
      age = 0;
      buffer = false;
      sfx(false);
    }
    function attack() {
      if (age >= 0) {
        if (age >= 0.11) buffer = true;
        return;
      }
      drawTime = 0;
      start();
    }
    function update(dt, time, world, r, here) {
      sparkTime = Math.max(0, sparkTime - dt);
      drawTime = Math.max(0, drawTime - dt);
      rest = Math.max(0, rest - dt);
      if (age < 0) return;
      const duration = chain === 2 ? 0.51 : 0.38;
      const last = age;
      age += dt;
      if (last < 0.14 && age >= 0.14) impact(world, r, here, time);
      if (age >= duration) {
        age = -1;
        if (buffer) start();
      }
    }
    function impact(world, r, { i, x, u }, time) {
      const reach = (r.gear.includes("edge") ? cfg.porteeGivre : cfg.portee) + (chain === 2 ? 0.38 : 0);
      const heading = CD.Camera.yaw;
      function facing(px, pu) {
        const dx = px - x,
          du = pu - u,
          dist = Math.hypot(dx, du);
        return dist <= reach && -Math.sin(heading) * dx + Math.cos(heading) * du > dist * 0.38;
      }
      function contact(px, pu, caption) {
        sparkTime = 0.31;
        burst.position.set(160 + px, 1.15, -world.base(i) - pu);
        sfx(true);
        CD.UI.notifier(caption, "succes");
      }
      if (Math.abs(x) > 18.59) {
        world.galleries.blade(facing, contact, chain);
        return;
      }
      for (const thorn of world.obstacles) {
        if (!thorn.collider.active || thorn.i !== i || !facing(thorn.x, thorn.u)) continue;
        r.cut.push(thorn.id);
        thorn.collider.active = thorn.node.visible = false;
        contact(thorn.x, thorn.u, "Passage dégagé");
        CD.Save.dirty();
        return;
      }
      for (const g of world.sentinels) {
        if (!g || g.i !== i || g.side * x < 5.4 || !facing(g.x, g.u)) continue;
        if (i % 3 === Number(g.side > 0) && !r.secret.includes(i) && Math.abs(x) < 10.7) continue;
        const id = i * 2 + Number(g.side > 0);
        if (r.banished.includes(id)) continue;
        if (g.stun > 0 || r.gear.includes("edge") || chain === 2) {
          r.banished.push(id);
          g.body.visible = false;
          CD.Shift.reward(...cfg.recompenses.gardien);
          CD.Save.dirty();
          contact(g.x, g.u, "Gardien banni · +" + cfg.recompenses.gardien[0] + " €");
        } else {
          contact(g.x, g.u, "Gardien étourdi · Frappez à nouveau");
          g.stun = 2.8;
          g.x = g.side * Math.min(17.7, Math.abs(g.x) + 0.33);
        }
        return;
      }
      if (i !== r.cleared) return;
      for (const h of world.hazards[i] || []) {
        if (h.kind === "levier" || h.off > time) continue;
        const m = world.motion(h, time);
        const px = ["trait", "pendule"].includes(h.kind) ? m.x : x;
        if (!m.live || !facing(px, h.d)) continue;
        h.off = time + (r.gear.includes("lens") ? cfg.neutralisationLongue : cfg.neutralisation);
        contact(px, h.d, "Piège neutralisé temporairement");
        return;
      }
    }
    function draw(r, t, visible, skill) {
      const active = r?.inside && visible;
      burst.visible = !!active && sparkTime > 0;
      if (burst.visible)
        burst.children.forEach((m, j) => {
          const f = 1 - sparkTime / 0.31,
            d = (0.5 + (j % 3) * 0.14) * f;
          m.position.set(Math.sin(j * 2.4) * d, Math.cos(j * 2.4) * d - 0.24 * f * f, 0.2 * f);
          m.scale.y = 0.106 * (1 - f);
        });
      arc.visible = !!active && age >= 0.07 && age < 0.31;
      wrist.visible = !!active;
      if (!active) return;
      const z = Math.tan((camera.fov * Math.PI) / 360),
        s = z / 0.7;
      const f = age < 0 ? 0 : Math.min(1, age / (chain === 2 ? 0.51 : 0.38)),
        a = Math.sin(f * Math.PI);
      const sign = chain === 1 ? -1 : 1,
        draw = drawTime / 0.56;
      const slash = Math.sin((f - 0.13) * Math.PI * 2) * a;
      const pos = z * Math.min(1.61, camera.aspect);
      blade.position.set(
        pos * (0.322 - 0.17 * a * sign - 0.158 * a),
        s * (-0.24 + 0.011 * Math.sin(t * 2) - draw * 0.37 + slash * 0.11),
        -0.49 - 0.09 * a,
      );
      blade.scale.setScalar(0.43 * s);
      blade.rotation.set(
        -0.35 - 0.66 * a + 0.86 * draw,
        -0.26 + 0.73 * slash,
        -0.28 + sign * (1.9 * a - 0.62 * slash) + 0.022 * Math.sin(t * 1.6) + draw * 1.65,
      );
      // Position de l’avant-bras entre la poignée et le coude hors champ.
      wrist.position
        .set(0.052, -0.026, 0.008)
        .multiplyScalar(blade.scale.x)
        .applyQuaternion(blade.quaternion)
        .add(blade.position);
      aim.set(0.47 * pos, -0.53 * s, -0.25).sub(wrist.position);
      wrist.scale.set(0.42 * s, aim.length() / 0.345, 0.42 * s);
      wrist.quaternion.setFromUnitVectors(down, aim.normalize());
      if (arc.visible) {
        arc.position.set(0, -0.045 * s, -0.62);
        arc.rotation.set(0.85 * sign, 0, 1.57 + sign * (f - 0.4) * 1.83);
        arc.scale.setScalar(1.17 * s);
        arc.material.opacity = 0.48 * Math.sin(((age - 0.07) / 0.24) * Math.PI);
        arc.material.color.setHex(r.gear.includes("edge") ? 0x78edff : 0xffdca2);
      }
    }
    return {
      draw,
      update,
      cancel,
      attack,
      drawBlade() {
        cancel();
        drawTime = 0.56;
      },
      get swinging() {
        return age >= 0;
      },
      get combo() {
        return chain;
      },
    };
  }
  CD.Combat = { build };
})(window.CD);
