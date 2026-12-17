/* Une seule carte d'éclairage précalculée pour les sols, en coordonnées monde.
   Les portes et les personnages mobiles ne déposent pas d'ombre permanente. */
(function (CD) {
  "use strict";
  const T = THREE,
    materials = new Map();
  const bake = document.createElement("canvas");
  bake.width = 2048;
  bake.height = 1024;
  const ctx = bake.getContext("2d");
  ctx.scale(32, 32);
  ctx.translate(14, 15);
  ctx.fillStyle = "#868686";
  ctx.fillRect(-14, -15, 64, 32);
  function wash(x, z, w, d, color, mode = "screen") {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w, d);
    const v = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    v.addColorStop(0, color);
    v.addColorStop(1, color.slice(0, 7) + "00");
    ctx.fillStyle = v;
    ctx.globalCompositeOperation = mode;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  const baked = new T.CanvasTexture(bake);
  baked.flipY = false;
  baked.anisotropy = 4;
  function finish() {
    for (const r of CD.World.colliders) {
      if (r.maxZ < -13 || CD.World.doors.some((o) => o.collider === r)) continue;
      const w = r.maxX - r.minX,
        d = r.maxZ - r.minZ;
      for (let j = 0; j < 7; j++) {
        const e = 0.009 + j * j * 0.009;
        ctx.fillStyle = "rgba(0,0,9," + 0.31 / (1 + j * 0.35) + ")";
        ctx.fillRect(r.minX - e, r.minZ - e, w + 2 * e, d + 2 * e);
      }
    }
    baked.needsUpdate = true;
  }
  function floor(kind) {
    if (materials.has(kind)) return materials.get(kind);
    const paving = kind === "bitume",
      server = kind === "baies",
      cafe = kind === "cafe",
      wood = kind === "atelier",
      shop = kind === "magasin",
      stone = kind === "trottoir";
    const canvas = document.createElement("canvas");
    const n = 512;
    canvas.width = n;
    canvas.height = n;
    const c = canvas.getContext("2d");
    let seed = 68;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const tiles = wood ? 16 : cafe ? 8 : server ? 6 : 4,
      tw = n / tiles,
      th = wood ? 256 : tw;
    c.fillStyle = "#111923";
    c.fillRect(0, 0, n, n);
    if (paving) {
      c.fillStyle = "#293344";
      c.fillRect(0, 0, n, n);
      for (let j = 0; j < 16; j++) {
        c.strokeStyle = "#141b2480";
        c.lineWidth = 0.9;
        c.beginPath();
        let x = rand() * n,
          y = rand() * n;
        c.moveTo(x, y);
        for (let i = 0; i < 9; i++) c.lineTo((x += 12 * rand() - 8), (y += 16 * rand()));
        c.stroke();
      }
    } else {
      for (let i = 0; i < tiles; i++)
        for (let j = -1; j < n / th; j++) {
          const x = i * tw,
            y = j * th + (wood || stone ? ((i % 2) * th) / 2 : 0);
          c.fillStyle = wood
            ? "#89583d"
            : cafe
              ? (i + j) % 2
                ? "#73505c"
                : "#413044"
              : shop
                ? "#796759"
                : server
                  ? "#293f55"
                  : stone
                    ? "#485061"
                    : "#374558";
          c.fillRect(x + 1, y + 1, tw - 1.6, th - 1.6);
          c.fillStyle = "rgba(0,8,19," + rand() * 0.16 + ")";
          c.fillRect(x + 1, y + 1, tw - 2, th - 2);
          c.fillStyle = "#fffffc33";
          c.fillRect(x + 1, y + 1, tw - 2, 1.3);
          c.fillRect(x + 1, y + 1, 1, th - 2);
          if (wood)
            for (let k = 0; k < 52; k++) {
              c.fillStyle = k % 2 ? "#b1755525" : "#1c102314";
              c.fillRect(x + rand() * tw, y + rand() * th, 0.85, rand() * th);
            }
          if (server) {
            c.fillStyle = "#101621";
            for (let a of [5, tw - 6]) for (let b of [5, th - 6]) c.fillRect(x + a, y + b, 2.4, 2.4);
            if ((i + j * 2) % 4 === 0)
              for (let k = 0; k < 10; k++) c.fillRect(x + 12, y + 15 + 6 * k, tw - 24, 2.8);
          }
          if (cafe || shop) {
            c.save();
            c.translate(x, y);
            c.rotate(Math.PI / 4);
            c.fillStyle = cafe ? "#cca677" : "#54473a";
            c.fillRect(-4, -4, 8, 8);
            c.restore();
          }
        }
    }
    const img = c.getImageData(0, 0, n, n);
    for (let i = 0; i < img.data.length; i += 4) {
      const noise = (rand() - 0.5) * (paving ? 32 : 12);
      for (let k = 0; k < 3; k++) img.data[i + k] += noise;
    }
    c.putImageData(img, 0, 0);
    const tex = new T.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 4;
    const base = CD.Surfaces.get(wood ? "wood" : "wet");
    const mat = new T.MeshStandardMaterial({
      map: tex,
      roughness: 0.96,
      roughnessMap: base.roughnessMap,
      normalMap: base.normalMap,
      normalScale: new T.Vector2(0.29, 0.29),
    });
    mat.customProgramCacheKey = () => "service-" + kind;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.baked = { value: baked };
      shader.vertexShader =
        "varying vec3 site;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
       #include <project_vertex>
       site=(modelMatrix*vec4(transformed,1.)).xyz;
       vUv=site.xz*${server ? "0.27778" : cafe ? "0.3125" : "0.25"};`,
        );
      shader.fragmentShader =
        "varying vec3 site;uniform sampler2D baked;\n" +
        shader.fragmentShader.replace(
          "#include <output_fragment>",
          `
       vec2 floorUV=(site.xz+vec2(14.,15.))/vec2(64.,32.);
       vec3 local=texture2D(baked,floorUV).rgb;
       vec3 bounce=max(local-.53,vec3(0.));
       float occlusion=clamp(min(local.r,min(local.g,local.b))*1.91,.07,1.);
       vec3 vn=inverseTransformDirection(normal,viewMatrix);
       vec3 reflection=reflect(normalize(site-cameraPosition),vn);
       vec2 probe=(site.xz+reflection.xz*1.83/max(reflection.y,.16)+vec2(14.,15.))/vec2(64.,32.);
       vec3 sheen=max(texture2D(baked,probe).rgb-.55,vec3(0.));
       float gloss=(1.-roughnessFactor)*${paving ? "1.22" : wood ? "0.44" : "0.79"};
       float graze=pow(1.-clamp(reflection.y,0.,1.),2.);
       outgoingLight=(outgoingLight*.89+diffuseColor.rgb*(.43+.13*graze)+bounce*.48+gloss*(sheen*(.45+graze)+vec3(.09,.145,.22)*graze))*occlusion;
       #include <output_fragment>`,
        );
    };
    materials.set(kind, mat);
    return mat;
  }
  CD.Floors = { floor, wash, finish };
})(window.CD);
