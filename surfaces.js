/* Textures périodiques calculées hors de la boucle de rendu. Trois cartes partagées
   par famille : albédo, normales tangentes, et occlusion/rugosité/métal. */
(function (CD) {
  "use strict";
  const T = THREE,
    cache = new Map(),
    paint = new Map();
  function maps(kind) {
    if (cache.has(kind)) return cache.get(kind);
    const blocks = kind === "wall",
      wet = kind === "wet",
      metal = kind === "iron",
      wood = kind === "wood",
      cloth = kind === "cloth";
    const n = blocks || wet ? 512 : 256,
      size = n * n,
      relief = new Float32Array(size);
    const albedo = new Uint8Array(size * 4),
      arm = new Uint8Array(size * 4),
      normal = new Uint8Array(size * 4);
    let seed = 762435;
    function rand() {
      return (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    }
    const table = Float32Array.from({ length: 65536 }, rand);
    const hash = (i, j) => table[((j & 255) << 8) | (i & 255)];
    function noise(x, y, f) {
      const u = x * f,
        v = y * f,
        a = Math.floor(u),
        b = Math.floor(v),
        m = f - 1;
      const l = u - a,
        r = v - b,
        s = l * l * (3 - 2 * l),
        t = r * r * (3 - 2 * r);
      const i = a & m,
        j = b & m,
        k = (a + 1) & m,
        h = (b + 1) & m;
      return (1 - t) * ((1 - s) * hash(i, j) + s * hash(k, j)) + t * ((1 - s) * hash(i, h) + s * hash(k, h));
    }
    const sat = (x) => Math.min(1, Math.max(0, x)),
      fract = (x) => x - Math.floor(x);
    function put(data, i, r, g, b) {
      data[4 * i] = Math.round(255 * sat(r));
      data[4 * i + 1] = Math.round(255 * sat(g));
      data[4 * i + 2] = Math.round(255 * sat(b));
      data[4 * i + 3] = 255;
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = i / n,
          y = j / n,
          p = j * n + i;
        const coarse = noise(x, y, 4) * 0.5 + noise(x, y, 8) * 0.29 + noise(x, y, 16) * 0.21;
        const fine =
          noise(x, y, 32) * 0.46 + noise(x, y, 64) * 0.28 + noise(x, y, 128) * 0.18 + rand() * 0.08;
        const grit = rand() - 0.5;
        let value = 0.55 + coarse * 0.29 + fine * 0.36 + 0.09 * grit,
          ao = 1,
          rough = 0.64,
          ore = 0,
          tint = 0;
        if (metal) {
          const rust = sat((fine + coarse * 0.8 - 0.99) * 4.4);
          const brushed = Math.sin(3015 * y + 18 * noise(x, y, 4));
          const cut = hash(Math.floor(8 * x), j) > 0.978 ? 0.34 : 0;
          value = 0.88 - 0.31 * rust + 0.08 * brushed + grit * 0.13 - cut;
          tint = rust * 0.26;
          relief[p] = 0.4 * rust + 0.036 * brushed - cut;
          ore = 0.95 - rust * 0.7;
          rough = 0.27 + rust * 0.61 + 0.09 * grit;
        } else if (cloth) {
          const a = Math.sin(2 * Math.PI * 64 * x) * Math.cos(2 * Math.PI * 64 * y);
          value = 0.82 + 0.104 * a + 0.16 * grit;
          relief[p] = 0.1 * a;
          rough = 0.91;
        } else if (wood) {
          const grain = Math.cos(2 * Math.PI * (x * 26 + noise(x, y * 0.25, 8) * 1.5 + fine * 0.34));
          value = 0.73 + grain * 0.134 + 0.2 * coarse + 0.16 * grit;
          tint = 0.065;
          relief[p] = grain * 0.09 + fine * 0.24;
        } else {
          const row = blocks ? 8 : 4,
            cols = blocks ? 4 : 4,
            warp = (fine - 0.5) * 0.021 + (coarse - 0.5) * 0.009;
          const v = (y + warp) * row,
            u = (x + warp) * cols + (blocks ? 0.5 * (Math.floor(v) & 1) : 0);
          const a = Math.floor(u) & (cols - 1),
            b = Math.floor(v) & (row - 1);
          const edge = Math.min(
            Math.abs(fract(u) - 0.5) < 0.5 ? (0.5 - Math.abs(fract(u) - 0.5)) / cols : 0,
            (0.5 - Math.abs(fract(v) - 0.5)) / row,
          );
          const joint = sat(edge * 114 - 0.16 - (fine < 0.31 ? 0.22 : 0));
          const crack =
            (1 - sat(Math.abs(noise(x + coarse * 0.08, y, 8) - 0.44) * 148)) * sat((fine - 0.42) * 6);
          const moss = sat((coarse * 0.79 + fine * 0.48 - 0.8) * 7) * (wet ? 0.25 : 0.84);
          ao = 0.53 + 0.47 * joint - 0.23 * crack;
          value = (value - 0.26 + hash(a + 11, b + 14) * 0.29 + 0.14 * grit) * ao;
          tint = (hash(a, b) - 0.5) * 0.099;
          const puddle = wet ? sat((coarse - fine * 0.2 - 0.29) * 6) : 0.02;
          relief[p] =
            (joint * 0.95 + fine * 0.31 + coarse * 0.32 - 0.6 * crack + grit * 0.05) * (1 - 0.55 * puddle);
          rough = 0.83 - 0.64 * puddle + 0.11 * grit;
          put(
            albedo,
            p,
            value * (1 - moss * 0.46) + tint,
            value * (1 - moss * 0.02),
            value * (1 - moss * 0.57) - tint,
          );
        }
        if (wood || metal || cloth) put(albedo, p, value, value - tint, value - 1.6 * tint);
        put(arm, p, ao, rough, ore);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const p = j * n + i,
          m = n - 1;
        const dx = (relief[j * n + ((i - 1) & m)] - relief[j * n + ((i + 1) & m)]) * 1.14;
        const dy = (relief[((j - 1) & m) * n + i] - relief[((j + 1) & m) * n + i]) * 1.14;
        const l = 0.5 / Math.sqrt(1 + dx * dx + dy * dy);
        put(normal, p, 0.5 + dx * l, 0.5 + dy * l, 0.5 + l);
      }
    function texture(data) {
      const t = new T.DataTexture(data, n, n);
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.generateMipmaps = true;
      t.anisotropy = 4;
      t.magFilter = T.LinearFilter;
      t.minFilter = T.LinearMipmapLinearFilter;
      t.needsUpdate = true;
      return t;
    }
    const packed = texture(arm),
      out = { map: texture(albedo), normalMap: texture(normal), roughnessMap: packed, metalnessMap: packed };
    cache.set(kind, out);
    return out;
  }
  function coat(m, kind, castle = false) {
    if (m.userData.surface) return m;
    Object.assign(m, maps(kind));
    m.normalScale.setScalar(kind === "wall" ? 0.95 : kind === "wet" ? 0.8 : 0.43);
    m.metalness = kind === "iron" ? 0.88 : 0;
    m.roughness = 1;
    m.userData.surface = kind;
    m.customProgramCacheKey = () => kind + "-" + castle;
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 vStone;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
       #include <project_vertex>
       vec4 loc=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         loc=instanceMatrix*loc;
       #endif
       vStone=(modelMatrix*loc).xyz;
       ${
         castle
           ? `vec3 nw=abs(inverseTransformDirection(transformedNormal,viewMatrix));
        vec2 st=nw.y>0.63?vStone.xz:(nw.z>nw.x?vStone.xy:vStone.zy);
        vUv=st*${kind === "wall" ? "0.26" : kind === "wet" ? "0.32" : "0.68"};`
           : ""
       }
     `,
        );
      shader.fragmentShader =
        "varying vec3 vStone;\n" +
        shader.fragmentShader.replace(
          "#include <output_fragment>",
          `
       vec3 Nw=inverseTransformDirection(normal,viewMatrix);
       vec3 Iw=normalize(vStone-cameraPosition);
       vec3 Rw=reflect(Iw,Nw);
       float graze=pow(max(0.,1.-abs(dot(Nw,Iw))),3.);
       vec3 reflectSky=mix(vec3(.045,.033,.036),vec3(.18,.28,.46),smoothstep(-.28,.6,Rw.y));
       float sheen=(1.-roughnessFactor)*(1.-roughnessFactor);
       outgoingLight+=reflectSky*sheen*(.19+graze+metalnessFactor*.55);
       ${
         castle
           ? `
        float x=abs(vStone.x-160.),d=-vStone.z;
        float nave=smoothstep(42.,47.,d);
        float lane=mix(3.,4.7,nave);
        float rz=mix(mod(d+2.,6.)-3.,mod(d-46.,16.)-8.7,nave);
        float dx=abs(x-lane);
        float pool=1./(1.+dx*dx*.56+rz*rz*.31);
        vec3 amber=vec3(1.,.392,.105);
        vec3 sky=mix(amber,vec3(.26,.64,1.),nave);
        float spec=pow(max(dot(Rw,normalize(vec3(sign(vStone.x-160.)*(lane-x),2.65-vStone.y,rz))),0.),14.);
        float up=smoothstep(.35,.8,Nw.y);
        float lobe=exp(-dx*dx*6.)*exp(-abs(rz)*.68);
        outgoingLight+=sky*(pool*diffuseColor.rgb*1.15+up*sheen*(spec*1.13+lobe*.59));
        float contacts=1.-.56*up*exp(-abs(x-5.5)*3.)*nave;
        outgoingLight*=contacts*(.71+.29*texture2D(roughnessMap,vUv).r);
        outgoingLight+=vec3(.052,.073,.12)*graze*(1.-up);
       `
           : ""
       }
       #include <output_fragment>
     `,
        );
    };
    m.needsUpdate = true;
    return m;
  }
  function get(kind) {
    if (!paint.has(kind)) paint.set(kind, coat(new T.MeshStandardMaterial(), kind, true));
    return paint.get(kind);
  }
  CD.Surfaces = { get, coat };
})(window.CD);
