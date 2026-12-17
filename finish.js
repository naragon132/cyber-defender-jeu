/* Textures générées une seule fois. La teinte reste celle du matériau partagé. */
(function (CD) {
  "use strict";
  const cache = new Map();
  function surface(kind) {
    if (cache.has(kind)) return cache.get(kind);
    const cv = document.createElement("canvas"),
      s = (cv.width = cv.height = 256),
      c = cv.getContext("2d");
    let seed = 127;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    if (kind === "halo") {
      const grad = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      [
        [0, "#ffffff"],
        [0.17, "#ffffff88"],
        [0.42, "#ffffff25"],
        [1, "#ffffff00"],
      ].forEach(([d, color]) => grad.addColorStop(d, color));
      c.fillStyle = grad;
      c.fillRect(0, 0, s, s);
    } else {
      const stone = kind === "stone",
        wood = kind === "wood",
        im = c.createImageData(s, s);
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          const i = (y * s + x) * 4;
          const seam = Math.min(x, y, 255 - y, 255 - x);
          let level = wood
            ? 218 + 12 * Math.sin(y * 0.62 + Math.sin(x * 0.042) + Math.sin(y * 0.11) * 2) + rand() * 15
            : stone
              ? 211 + rand() * 36 + 7 * Math.sin(x * 0.15 + Math.sin(y * 0.2)) * Math.cos(0.16 * y)
              : 239 + rand() * 12 + 3 * Math.sin(y * 3);
          if (stone && seam < 6) level -= 42 * (1 - seam / 6);
          im.data[i] = im.data[i + 1] = im.data[i + 2] = level;
          im.data[i + 3] = 255;
        }
      c.putImageData(im, 0, 0);
      if (stone)
        for (let k = 0; k < 110; k++) {
          c.fillStyle = rand() < 0.5 ? "#0000001f" : "#ffffff21";
          c.fillRect(rand() * 256, rand() * 256, rand() * 5, rand() * 3);
        }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    cache.set(kind, tex);
    return tex;
  }
  function halo(parent, x, y, z, color, size) {
    const key = "lamp" + color;
    if (!cache.has(key))
      cache.set(
        key,
        new THREE.SpriteMaterial({
          map: surface("halo"),
          color,
          transparent: true,
          opacity: 0.64,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
    const s = new THREE.Sprite(cache.get(key));
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }
  function pane(m) {
    if (m.userData.reflective) return;
    m.userData.reflective = true;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 vEye;varying vec3 vPaneNormal;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        vEye=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
        vPaneNormal=normalize(mat3(modelMatrix)*normal);
      `,
        );
      shader.fragmentShader =
        "varying vec3 vEye;varying vec3 vPaneNormal;\n" +
        shader.fragmentShader.replace(
          "#include <output_fragment>",
          `
        vec3 direction=normalize(vEye);
        vec3 refl=reflect(direction,normalize(vPaneNormal));
        float glare=smoothstep(.78,.97,cos(refl.y*16.+refl.x*3.))*max(refl.y,0.);
        float fresnel=pow(1.-abs(dot(direction,normalize(vPaneNormal))),3.);
        outgoingLight=mix(outgoingLight,vec3(.76,.88,1.),.3*fresnel+.55*glare);
        diffuseColor.a=min(.79,diffuseColor.a+fresnel*.39+glare*.23);
        #include <output_fragment>
      `,
        );
    };
    m.depthWrite = false;
    m.needsUpdate = true;
  }
  function polish(scene) {
    const seen = new Set();
    scene.traverse((o) => {
      const m = o.material;
      if (
        m?.isMeshBasicMaterial &&
        m.transparent &&
        !m.map &&
        o.geometry?.type === "BoxGeometry" &&
        m.opacity <= 0.65 &&
        m.opacity >= 0.12
      )
        pane(m);
      if (!m?.isMeshStandardMaterial || m.map || m.transparent || seen.has(m) || m.emissive.getHex() !== 0)
        return;
      seen.add(m);
      const { r, g, b } = m.color;
      if (r > g * 1.22 && g > b * 1.12 && r < 0.61) CD.Surfaces.coat(m, "wood");
      else if (m.metalness >= 0.22) CD.Surfaces.coat(m, "iron");
    });
    const sun = CD.World.dirLight;
    sun.shadow.bias = -0.0002;
    sun.shadow.normalBias = 0.018;
  }
  CD.Finish = {
    surface,
    halo,
    polish,
    stone: () =>
      new THREE.MeshStandardMaterial({ roughness: 0.89, flatShading: true, map: surface("stone") }),
  };
})(window.CD);
