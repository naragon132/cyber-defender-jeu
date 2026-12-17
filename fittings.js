/* Construction des décors et des pièces d'armure. Les éléments rigides d'un même
   parent sont fusionnés par finition, y compris les tubes cintrés. */
(function (CD) {
  "use strict";
  const T = THREE;
  const boxGeo = new T.BoxGeometry(),
    pinGeo = new T.CylinderGeometry(1, 1, 1, 12),
    gemGeo = new T.OctahedronGeometry();
  const hard = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.18, roughness: 0.56 });
  const light = new T.MeshBasicMaterial({ vertexColors: true });
  const painted = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 });
  const matrix = new T.Matrix4(),
    rotation = new T.Quaternion(),
    offset = new T.Vector3(),
    scale = new T.Vector3(),
    u = new T.Vector3(),
    tone = new T.Color(),
    normal = new T.Matrix3(),
    euler = new T.Euler();
  function parts(parent, material = hard) {
    const sets = new Map();
    function add(geo, x, y, z, w, h, d, c, lit = false, rz = 0, ry = 0, rx = 0) {
      const type = lit ? light : material;
      if (!sets.has(type)) sets.set(type, { p: [], n: [], uv: [], rgb: [], idx: [] });
      const { p, n, uv, rgb, idx } = sets.get(type);
      const start = p.length / 3,
        a = geo.attributes;
      matrix.compose(
        offset.set(x, y, z),
        rotation.setFromEuler(euler.set(rx, ry, rz, "YXZ")),
        scale.set(w, h, d),
      );
      normal.getNormalMatrix(matrix);
      tone.set(c);
      for (let i = 0; i < a.position.count; i++) {
        u.fromBufferAttribute(a.position, i).applyMatrix4(matrix);
        p.push(u.x, u.y, u.z);
        u.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal);
        n.push(u.x, u.y, u.z);
        uv.push(a.uv.getX(i), a.uv.getY(i));
        rgb.push(tone.r, tone.g, tone.b);
      }
      if (geo.index) {
        for (const i of geo.index.array) idx.push(i + start);
      } else for (let i = 0; i < a.position.count; i++) idx.push(start + i);
    }
    function box(...a) {
      add(boxGeo, ...a);
    }
    function pin(x, y, z, r, h, c, lit = false, rz = 0, ry = 0, rx = 0) {
      add(pinGeo, x, y, z, r, h, r, c, lit, rz, ry, rx);
    }
    function gem(x, y, z, w, h, d, c, lit = false, rz = 0) {
      add(gemGeo, x, y, z, w, h, d, c, lit, rz);
    }
    function wire(points, r, c, lit = false) {
      const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
      add(new T.TubeGeometry(curve, Math.max(7, points.length * 3), r, 5, false), 0, 0, 0, 1, 1, 1, c, lit);
    }
    function bake() {
      for (const [mat, { p, n, uv, rgb, idx }] of sets) {
        const g = new T.BufferGeometry();
        for (const [key, a, k] of [
          ["position", p, 3],
          ["normal", n, 3],
          ["uv", uv, 2],
          ["color", rgb, 3],
        ])
          g.setAttribute(key, new T.Float32BufferAttribute(a, k));
        g.setIndex(idx);
        g.computeBoundingSphere();
        const m = new T.Mesh(g, mat);
        m.receiveShadow = mat !== light;
        parent.add(m);
      }
      sets.clear();
    }
    return { add, box, pin, wire, gem, bake };
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function panel(g, x, y, z, w, h, yaw, paint, res = 768) {
    const c = document.createElement("canvas");
    c.width = res;
    c.height = Math.round((res * h) / w);
    paint(c.getContext("2d"), c.width, c.height);
    const tex = new T.CanvasTexture(c);
    tex.anisotropy = 4;
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    g.add(mesh);
    return mesh;
  }
  CD.Fittings = { parts, group, panel, painted };
})(window.CD);
