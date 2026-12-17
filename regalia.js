/* Construction des décors de la dimension. Les pierres, arbres, fenêtres et
   ferrures utilisent des instances. Les mécanismes animés restent indépendants. */
(function (CD) {
  "use strict";
  const pi = Math.PI;
  const cube = new THREE.BoxGeometry(),
    cylinder = new THREE.CylinderGeometry(1, 1, 1, 12),
    cone = new THREE.ConeGeometry(1, 1, 10),
    gem = new THREE.OctahedronGeometry(1),
    rock = new THREE.DodecahedronGeometry(1);
  const metal = new THREE.MeshStandardMaterial({ color: 0x546079, roughness: 0.43, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x222136, roughness: 0.72 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0xc19654, metalness: 0.25, roughness: 0.44 });
  CD.Surfaces.coat(metal, "iron");
  CD.Surfaces.coat(bronze, "iron");
  const lights = new Map();
  function bright(color) {
    if (!lights.has(color)) lights.set(color, new THREE.MeshBasicMaterial({ color }));
    return lights.get(color);
  }
  function mesh(parent, geo, mat, x, y, z, w = 1, h = 1, d = 1) {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function volume(parent, x, y, z, w, h, d) {
    return mesh(parent, cube, new THREE.MeshBasicMaterial({ visible: false }), x, y, z, w, h, d);
  }
  function halo(parent, x, y, z, color, size) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext("2d"),
      grad = ctx.createRadialGradient(48, 48, 1, 48, 48, 47);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.24, "#ffffff70");
    grad.addColorStop(1, "#ffffff00");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 96, 96);
    const o = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(canvas),
        color,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    o.position.set(x, y, z);
    o.scale.setScalar(size);
    parent.add(o);
    return o;
  }
  function chalice(parent, x, y, z, size) {
    const g = group(parent, x, y, z);
    g.scale.setScalar(size);
    const path = [
      [0, 0],
      [0.29, 0],
      [0.29, 0.06],
      [0.24, 0.095],
      [0.095, 0.145],
      [0.06, 0.4],
      [0.12, 0.48],
      [0.19, 0.51],
      [0.3, 0.65],
      [0.36, 0.91],
      [0.36, 0.96],
      [0.32, 0.96],
      [0.29, 0.7],
      [0.18, 0.56],
      [0, 0.54],
    ];
    const gold = new THREE.MeshStandardMaterial({
      color: 0xffb83f,
      roughness: 0.26,
      metalness: 0.28,
      emissive: 0x8c3914,
      emissiveIntensity: 0.47,
      side: THREE.DoubleSide,
    });
    mesh(
      g,
      new THREE.LatheGeometry(
        path.map((a) => new THREE.Vector2(...a)),
        24,
      ),
      gold,
      0,
      0,
      0,
    );
    for (const [h, r] of [
      [0.06, 0.29],
      [0.86, 0.36],
      [0.96, 0.355],
      [0.42, 0.09],
    ]) {
      mesh(g, new THREE.TorusGeometry(r, 0.018, 6, 24), bright(0xffdf7c), 0, h, 0).rotation.x = pi / 2;
    }
    for (let i = 0; i < 8; i++)
      mesh(
        g,
        gem,
        bright(i % 2 ? 0xa9f8ff : 0x86ffe6),
        0.32 * Math.cos((i * pi) / 4),
        0.745,
        0.32 * Math.sin((i * pi) / 4),
        0.047,
        0.094,
        0.047,
      );
    mesh(g, cylinder, bright(0xffeb9a), 0, 0.905, 0, 0.323, 0.016, 0.323);
    halo(g, 0, 0.92, 0, 0xffcb65, 1.35);
    for (const s of [-1, 1])
      mesh(g, new THREE.TorusGeometry(0.166, 0.029, 5, 14), gold, s * 0.335, 0.7, 0, 0.9, 1.25, 1);
    return g;
  }
  function knight(cam) {
    const body = CD.Player.mesh,
      p = body.userData.parts;
    const rig = [];
    const mount = (parent) => {
      const g = group(parent);
      rig.push(g);
      return g;
    };
    const h = mount(p.headGroup),
      t = mount(p.torsoGroup),
      blue = bright(0x71ebff);
    mesh(h, cylinder, metal, 0, 0.205, 0, 0.187, 0.335, 0.188);
    mesh(h, cone, bronze, 0, 0.43, 0, 0.198, 0.155, 0.197);
    mesh(h, cube, dark, 0, 0.212, 0.172, 0.31, 0.117, 0.075);
    mesh(h, cube, blue, 0, 0.222, 0.212, 0.29, 0.027, 0.02);
    mesh(h, cube, bronze, 0, 0.185, 0.228, 0.027, 0.23, 0.033);
    mesh(t, cube, metal, 0, 0.237, 0, 0.446, 0.483, 0.315);
    mesh(t, cube, bronze, 0, 0.067, 0, 0.456, 0.067, 0.33);
    mesh(t, gem, bronze, 0, 0.308, 0.162, 0.135, 0.157, 0.056);
    mesh(t, gem, blue, 0, 0.308, 0.185, 0.084, 0.104, 0.057);
    const cape = mesh(
      t,
      cube,
      new THREE.MeshStandardMaterial({ color: 0x751d40 }),
      0,
      -0.074,
      -0.251,
      0.47,
      1.09,
      0.053,
    );
    CD.Surfaces.coat(cape.material, "cloth");
    cape.rotation.x = 0.145;
    for (const [n, side] of [
      [1, p.rightArm],
      [-1, p.leftArm],
    ]) {
      const upper = mount(side.shoulder),
        lower = mount(side.elbow);
      mesh(upper, rock, metal, 0, -0.035, 0, 0.166, 0.183, 0.212);
      mesh(upper, cylinder, bronze, 0, -0.126, 0, 0.131, 0.042, 0.149);
      mesh(lower, cylinder, metal, 0, -0.144, 0, 0.088, 0.249, 0.096);
      mesh(lower, cylinder, bronze, 0, -0.251, 0, 0.086, 0.038, 0.105);
      const leg = mount(n === 1 ? p.rightLeg : p.leftLeg);
      mesh(leg, cube, metal, 0, -0.61, 0, 0.168, 0.34, 0.189);
      mesh(leg, gem, bronze, 0, -0.448, 0.097, 0.102, 0.107, 0.055);
    }
    const grip = group(cam);
    function blade(g) {
      mesh(g, cylinder, dark, 0, 0, 0, 0.023, 0.24, 0.023);
      mesh(g, cube, bronze, 0, 0.115, 0, 0.29, 0.032, 0.064);
      mesh(g, gem, blue, 0, 0.12, 0.026, 0.032, 0.046, 0.026);
      mesh(g, cube, metal, 0, 0.435, 0, 0.077, 0.59, 0.027);
      mesh(g, cube, blue, 0, 0.437, 0.015, 0.013, 0.585, 0.007);
      mesh(g, cone, metal, 0, 0.81, 0, 0.039, 0.17, 0.025);
      for (const n of [-1, 1]) {
        mesh(g, cube, bronze, n * 0.14, 0.136, 0, 0.033, 0.081, 0.05).rotation.z = n * 0.8;
        mesh(g, cube, bright(0xbdeeff), n * 0.038, 0.435, 0.001, 0.005, 0.59, 0.019);
      }
      for (const n of [-1, 1]) {
        mesh(g, cube, bronze, n * 0.027, 0.225, 0.017, 0.007, 0.176, 0.012).rotation.z = n * 0.095;
        mesh(g, cube, bronze, n * 0.075, 0.134, 0.021, 0.104, 0.013, 0.012).rotation.z = n * 0.21;
      }
      for (let j = 0; j < 5; j++)
        mesh(g, cube, bright(0xc3eeff), 0, 0.278 + 0.072 * j, 0.021, 0.019, 0.019, 0.005).rotation.z = 0.785;
      mesh(g, gem, bronze, 0, -0.139, 0, 0.045, 0.052, 0.045);
      mesh(g, gem, blue, 0, -0.139, 0.034, 0.019, 0.027, 0.019);
      for (let j = 0; j < 5; j++) mesh(g, cylinder, bronze, 0, -0.096 + 0.039 * j, 0, 0.025, 0.006, 0.025);
    }
    blade(grip);
    grip.scale.setScalar(0.45);
    // Le gantelet suit la poignée, même pendant le retour du troisième coup.
    mesh(grip, rock, dark, 0.026, 0, 0.012, 0.104, 0.104, 0.084);
    for (let j = 0; j < 4; j++) mesh(grip, cube, metal, -0.003, 0.064 - j * 0.04, 0.072, 0.113, 0.034, 0.05);
    mesh(grip, rock, bronze, 0.069, 0.032, 0.069, 0.05, 0.075, 0.045).rotation.z = 0.73;
    const wrist = group(cam);
    grip.userData.wrist = wrist;
    wrist.visible = false;
    wrist.rotation.z = 0.58;
    wrist.rotation.x = -0.67;
    mesh(wrist, cylinder, metal, 0, -0.17, 0, 0.1, 0.35, 0.095);
    for (const y of [-0.04, -0.09, -0.25]) mesh(wrist, cylinder, bronze, 0, y, 0, 0.108, 0.023, 0.106);
    mesh(wrist, cube, blue, 0, -0.154, 0.093, 0.027, 0.093, 0.012);
    const sword = mount(p.rightArm.elbow);
    blade(sword);
    sword.position.y = -0.26;
    sword.rotation.x = 1.1;
    const decor = p.headGroup.children.filter((o) => o !== h && o.isGroup);
    let previous = null;
    return {
      grip,
      sword,
      equip(active) {
        if (active && !previous) {
          previous = [...decor, ...(body.userData.extras || []).map((a) => a[1])].map((o) => [o, o.visible]);
          previous.forEach(([o]) => (o.visible = false));
        } else if (!active && previous) {
          previous.forEach(([o, v]) => (o.visible = v));
          previous = null;
        }
        rig.forEach((g) => (g.visible = active));
        wrist.visible = false;
        grip.visible = active;
      },
    };
  }
  function gateway(scene, portal) {
    const g = group(scene, portal.x, 0, portal.z);
    const light = bright(0x89e7ff);
    for (let i = 0; i < 22; i++) {
      const a = (2 * pi * i) / 22,
        x = 1.99 * Math.sin(a),
        y = 2.015 + 1.99 * Math.cos(a);
      mesh(g, cube, i % 3 ? metal : bronze, x, y, 0, 0.54, 0.39, 0.61).rotation.z = -a;
      mesh(g, gem, light, x, y, 0.316, 0.072, 0.113, 0.055).rotation.z = -a;
    }
    const torus = new THREE.TorusGeometry(1.81, 0.046, 9, 66);
    mesh(g, torus, bright(0xc5acff), 0, 2, 0);
    const m = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader:
        "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform float time;
 void main(){
  float r=length(v);
  float a=atan(v.y,v.x)+3.6*r-time*.72;
  float s=sin(a*5.+sin(r*19.+time*2.7)+sin(a*3.))*0.5+0.5;
  float k=pow(s,5.)*r*.7;
  vec3 c=mix(vec3(.045,.018,.12),vec3(.39,.21,.9),r);
  c+=vec3(.16,.54,.87)*k+vec3(.23,.48,.56)*pow(r,12.);
  gl_FragColor=vec4(c,.95);
 }`,
    });
    mesh(g, new THREE.CircleGeometry(1.81, 64), m, 0, 2, 0);
    const orbit = group(g, 0, 2);
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6;
      mesh(orbit, gem, light, 1.54 * Math.sin(a), 1.54 * Math.cos(a), 0.04, 0.028, 0.086, 0.027).rotation.z =
        -a;
    }
    for (const s of [-1, 1]) {
      mesh(g, cube, dark, s * 1.76, 0.58, 0, 0.5, 1.16, 0.65);
      mesh(g, cone, bronze, s * 1.76, 1.42, 0, 0.36, 0.57, 0.36);
    }
    mesh(g, cylinder, dark, 0, 0.033, 0, 2.52, 0.092, 1.36);
    const lamp = new THREE.PointLight(0x9b69ff, 0, 8, 1.6);
    lamp.position.set(portal.x, 2, portal.z + 1);
    scene.add(lamp);
    return (visible, rise, age) => {
      g.visible = visible;
      lamp.intensity = visible ? (4 * rise) / 2 : 0;
      if (!visible) return;
      g.position.y = -4.5 * (1 - rise / 2) ** 2;
      m.uniforms.time.value = age;
      orbit.rotation.z = age * 0.43;
    };
  }
  CD.Regalia = { gateway, knight, chalice, halo };
})(window.CD);
