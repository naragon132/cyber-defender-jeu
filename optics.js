/* Le ciel est calculé dans la direction de la vue. L'éclat est filtré à résolution
   réduite, puis réuni à l'image principale sans imposer de dépendance au réseau. */
(function (CD) {
  "use strict";
  const T = THREE;
  function sky(fort) {
    let seed = 2982;
    const noise = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < noise.length; i++) noise[i] = (seed = (1664525 * seed + 1013904223) >>> 0) >>> 24;
    const field = new T.DataTexture(noise, 256, 256);
    field.magFilter = field.minFilter = T.LinearFilter;
    field.wrapS = field.wrapT = T.RepeatWrapping;
    field.needsUpdate = true;
    const uniforms = { field: { value: field }, clock: { value: 0 } };
    const material = new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 world;
       void main(){world=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
      fragmentShader: `varying vec3 world;
      uniform sampler2D field;uniform float clock;
      float f(vec2 p){
        vec2 st=p/256.;
        return texture2D(field,st).r*.5+texture2D(field,st*2.13).g*.25+texture2D(field,st*4.32).b*.145+texture2D(field,st*9.17).a*.075+texture2D(field,st*21.).g*.03;
      }
      void main(){
       vec3 d=normalize(world);
       vec3 moon=normalize(vec3(-.535,.57,-1.));
       float r=distance(d,moon);
       vec2 p=d.xz/(abs(d.y)+.16);
       vec2 v=p*2.2+vec2(clock*.013,0.);
       float vapor=f(v*vec2(1.7,3.8));
       float cloud=smoothstep(.33,.73,vapor);
       vec3 c=mix(vec3(.59,.43,.48),vec3(.055,.105,.214),smoothstep(.0,.63,d.y));
       c+=vec3(.31,.38,.48)*exp(-r*3.85);
       vec2 coord=d.xy*510./(abs(d.z)+.68);
       vec4 star=texture2D(field,(floor(coord)+.5)/256.);
       c+=smoothstep(.976,.999,star.b)*(.18+.43*star.g)*max(0.,1.-length(fract(coord)-.5)*3.)*smoothstep(.08,.51,d.y);
       float maria=f(d.xy*60.);
       c+=vec3(.95,.83,.66)*(1.-smoothstep(.107,.109,r))*(.63+maria*.58);
       c+=vec3(.43,.39,.33)*exp(-abs(r-.106)*37.);
       c=mix(c,vec3(.069,.092,.17)+vec3(.25,.2,.26)*vapor+vec3(.25,.27,.39)*exp(-r*4.),cloud*.83);
       c+=vec3(.17,.115,.057)*exp(-abs(d.y)*4.);
       gl_FragColor=vec4(mix(vec3(.11,.107,.173),c,smoothstep(-.13,.14,d.y)),1.);
      }`,
    });
    const dome = new T.Mesh(new T.SphereGeometry(77, 42, 24), material);
    dome.frustumCulled = false;
    dome.renderOrder = -999;
    fort.add(dome);
    return (t, z) => {
      uniforms.clock.value = t;
      dome.visible = z < 59;
    };
  }
  let pipeline;
  function make(renderer) {
    const quad = new T.Scene(),
      lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const dims = new T.Vector2(),
      uv = new T.Vector2();
    const main = new T.WebGLRenderTarget(1, 1);
    const a = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }),
      b = a.clone();
    function pass(fragment, source) {
      return new T.ShaderMaterial({
        uniforms: {
          src: { value: source.texture },
          halo: { value: b.texture },
          delta: { value: uv },
          strength: { value: 1 },
        },
        depthTest: false,
        depthWrite: false,
        vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 v;uniform sampler2D src,halo;uniform vec2 delta;uniform float strength;
       ${fragment}`,
      });
    }
    const first = pass(
      `vec3 bright(vec2 pos){
       vec3 c=texture2D(src,pos).rgb;
       return c*smoothstep(.48,.97,max(c.r,max(c.b,c.g)));
     }
     void main(){vec3 c=bright(v)*.23;
       for(int i=1;i<=3;i++){vec2 off=vec2(float(i)*delta.x*3.,delta.y);c+=(bright(v+off)+bright(v-off))*(.23-.05*float(i));}
       gl_FragColor=vec4(c,1.);
     }`,
      main,
    );
    const second = pass(
      `void main(){vec2 d=vec2(0.,delta.y*5.);vec3 c=texture2D(src,v).rgb*.26;
       for(int i=1;i<=3;i++)c+=(texture2D(src,v+d*float(i)).rgb+texture2D(src,v-d*float(i)).rgb)*(.22-.05*float(i));
       gl_FragColor=vec4(c,1.);}`,
      a,
    );
    const merge = pass(
      `void main(){
     vec3 c=texture2D(src,v).rgb;
     vec3 bloom=texture2D(halo,v).rgb;
     float vig=dot(v-.5,v-.5);
     c=pow(max(c,vec3(0.)),vec3(.91,.935,.96))*1.065;
     c+=bloom*strength;
     c=c/(1.+max(c-.71,0.)*.6);
     c*=1.-vig*.56;
     gl_FragColor=vec4(c,1.);
   }`,
      main,
    );
    const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), first);
    quad.add(mesh);
    return (scene, cam, quality, castle) => {
      renderer.getDrawingBufferSize(dims);
      if (dims.x < 1 || dims.y < 1) return;
      const aa = quality === "eleve" && renderer.capabilities.isWebGL2 ? 4 : 0;
      if (aa !== main.samples) {
        main.dispose();
        main.samples = aa;
      }
      main.setSize(dims.x, dims.y);
      uv.set(1 / dims.x, 1 / dims.y);
      a.setSize(Math.ceil(dims.x / 4), Math.ceil(dims.y / 4));
      b.setSize(a.width, a.height);
      renderer.setRenderTarget(main);
      renderer.render(scene, cam);
      mesh.material = first;
      renderer.setRenderTarget(a);
      renderer.render(quad, lens);
      mesh.material = second;
      renderer.setRenderTarget(b);
      renderer.render(quad, lens);
      merge.uniforms.strength.value = castle ? 0.44 : 0.21;
      mesh.material = merge;
      renderer.setRenderTarget(null);
      renderer.render(quad, lens);
    };
  }
  function render(renderer, scene, camera, active) {
    if (!active || !renderer.setRenderTarget || CD.World.quality === "faible")
      return renderer.render(scene, camera);
    if (!pipeline) pipeline = make(renderer);
    pipeline(scene, camera, CD.World.quality, CD.Realm.inside);
  }
  CD.Optics = { sky, render };
})(window.CD);
