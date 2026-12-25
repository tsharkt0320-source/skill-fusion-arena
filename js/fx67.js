// 디스펠 초승달 칼날 (시안 67 가). 블렌더로 만들어 빛을 구운 모델(models/fx/dispel.glb) + 날을 스치는 반짝임. 판정은 rules.js의 stepDispel 그대로
// render.js의 syncDispel34가 매 장면 begin → draw로 부른다. 모델을 못 받으면 render.js의 예전 칼날(waveGeo34)이 나온다
const FX67 = (() => {
  const T = T3, time = { value: 0 }, set = []; let D = null, last = 0;
  function body() {
    const m = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
    m.onBeforeCompile = s => {
      s.uniforms.uT = time; LAND89(s);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP67;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP67 = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP67; uniform float uT;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat g67 = vP67.z + vP67.x * .55 - (fract(uT * 2.1) * 4.2 - 2.1); diffuseColor.rgb += vec3(.85, 1., 1.) * (1. - smoothstep(.02, .16, abs(g67))) * .75;');
    };
    m.customProgramCacheKey = () => 'fx67'; return m;
  }
  function make() {
    const g = new T.Group(), a = new T.Group(), M = [
      new T.Mesh(D.moon, body()),
      new T.Mesh(D.moon_line, new T.MeshBasicMaterial({ color: 0x0c2536, fog: false })),   // 부풀려 뒤집은 외곽선
      new T.Mesh(D.moon_edge, new T.MeshBasicMaterial({ color: 0x3fd8cc, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))];
    for (const m of M) { m.frustumCulled = false; a.add(m); }
    const sh = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x06222e, transparent: true, opacity: .28, depthWrite: false, fog: false }));
    sh.renderOrder = 1; sh.position.y = .13; a.rotation.order = 'ZXY'; a.position.y = .62;
    g.add(a, sh); scene.add(g); return { g, a, sh, edge: M[2] };
  }
  if (T && window.GLTF && !/[?&]nomodel/.test(location.search)) new GLTF.GLTFLoader().loadAsync('models/fx/dispel.glb?v=55').then(o => {
    const d = {}; o.scene.traverse(m => { if (m.isMesh) d[m.name] = m.geometry; }); if (d.moon && d.moon_line && d.moon_edge) D = d;
  }).catch(() => {});
  function begin(now) { time.value = (time.value + Math.min(.05, Math.max(0, (now - last) / 1000))) % 600; last = now; for (const v of set) if (v) v.g.visible = false; }
  function draw(i, x, z, dx, dy, d) {   // i = 쏜 사람, (x, z) = 칼날 앞 가운데, d = 날아간 거리(칸). 나가면서 돌며 커진다
    const v = set[i] || (set[i] = make()), k = Math.min(1, d / 1.1), s = SK.dispel.w / (2 * U) * (.30 + .70 * (1 - (1 - k) ** 3)), t = time.value;
    v.g.visible = true; v.g.position.set(x, 0, z); v.g.rotation.y = Math.atan2(-dy, dx); v.a.scale.setScalar(s);
    v.a.rotation.set(.10 * Math.sin(t * 11), (1 - k) * 1.2, -.20); v.edge.material.opacity = .42 + .16 * Math.sin(t * 24);
    v.sh.scale.set(s * .42, 1, s * .95); v.sh.position.x = -s * .42;
  }
  return { begin, draw, get on() { return !!D; } };
})();
