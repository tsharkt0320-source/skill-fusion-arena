// 보스 협동전 경기장과 마그마 벽 (Blender에서 만들어 빛을 구운 모델, 시안 62). boss.js가 부른다. 못 불러오면 boss.js의 예전 경기장·불줄기가 나온다
const BossMap = (() => {
  const T = window.THREE, F = 'models/boss/', time = { value: 0 }, hole = { value: new Float32Array(20) }; let st = 0, D = null, host = null, wt = null, tt = null; const L = {};
  function load() {
    if (st || !window.GLTF || /[?&]nomodel/.test(location.search)) return; st = 1;
    const q = '?v=55', th = CFG.boss.map, gl = n => new GLTF.GLTFLoader().loadAsync(F + n + '.glb' + (n.startsWith('arena') ? '?v=94' : q)), tx = n => new T.TextureLoader().loadAsync(F + n + '.webp' + q).then(t => { t.anisotropy = 4; return t; });
    Promise.all([gl('arena-' + th), gl('wall'), tx('floor-' + th), tx('lava'), tx('wall-color'), tx('wall-glow'), gl('tide'), tx('tide-color'), tx('tide-glow')]).then(([a, w, floor, lava, wc, wg, td, tc, tg]) => {
      lava.wrapS = lava.wrapT = T.RepeatWrapping; for (const x of [wc, wg, tc, tg]) { x.flipY = false; x.needsUpdate = true; } D = { a, floor, lava, wc, wg, tc, tg, geo: null, tgeo: null }; wt = tt = null;
      const flatG = (sc, nm) => { sc.updateMatrixWorld(true); const m = sc.getObjectByName(nm), g = m.geometry.clone(), p = g.attributes.position, v = new T.Vector3(), P = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(P, i * 3); } g.setAttribute('position', new T.BufferAttribute(P, 3)); return g; }; D.geo = flatG(w.scene, 'wall'); D.tgeo = flatG(td.scene, 'tide');
      st = 2; if (host) host();
    }).catch(e => { st = 3; console.warn('경기장 모델을 못 불러왔어요', e); });
  }
  // 용암: 같은 무늬를 서로 다른 크기·방향으로 흘려 섞는다
  function lavaMat(sc, sp, k = 1) {
    const m = new T.MeshBasicMaterial({ map: D.lava, color: new T.Color(k, k, k) });
    m.onBeforeCompile = s => { s.uniforms.tm = time; s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xz;'); s.fragmentShader = 'varying vec2 vW; uniform float tm;\n' + s.fragmentShader.replace('#include <map_fragment>', `vec2 q = vW * ${sc.toFixed(3)}; float w = tm * ${sp.toFixed(3)}; vec3 a = texture2D(map, q + vec2(w, w * .6) + .02 * sin(q.yx * 9. + tm)).rgb, b = texture2D(map, q * .57 + vec2(-w * .5, w * .4) + .3).rgb; diffuseColor.rgb *= max(a, b * .8) * (.92 + .10 * sin(tm * 1.7 + vW.x * .3)) + a * b * .55;`); };
    m.customProgramCacheKey = () => 'lava' + sc + sp; return m;
  }
  // 벽 재질: 구운 색 + 앞면 용암이 흘러내림. bend.x가 0보다 크면 반지름 bend.x인 호로 휜다 (불꽃 고리)
  function wallMat(bend) {
    const m = new T.MeshBasicMaterial({ map: D.wc, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tm: time, wg: { value: D.wg }, lv: { value: D.lava }, bend: { value: bend || new T.Vector4(0, 0, 0, 0) } });
      s.vertexShader = 'varying vec3 vO; uniform vec4 bend;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; if (bend.x > 0.) { float an = bend.y + (position.x - 6.) / 10. * bend.z * 2.; float rr = bend.x + position.z * bend.w; transformed = vec3(cos(an) * rr, position.y, sin(an) * rr); }');
      s.fragmentShader = 'varying vec3 vO; uniform float tm; uniform sampler2D wg; uniform sampler2D lv;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec3 gl = texture2D(wg, vMapUv).rgb; float fl = texture2D(lv, vec2(vO.x * .16, vO.y * .22 + tm * .42)).g, f2 = texture2D(lv, vec2(vO.x * .31 + .4, vO.y * .3 + tm * .7)).g; diffuseColor.rgb = diffuseColor.rgb * (1. - gl.r * .22) + gl * (fl * 1.1 + f2 * .7 - .22) * .85;');
    };
    m.customProgramCacheKey = () => 'mwall'; return m;
  }
  function wall(bend) { const m = new T.Mesh(D.geo, bend ? wallMat(bend) : (wt = wt || wallMat())); m.userData.keep = 1; m.frustumCulled = false; if (!bend) m.castShadow = true; return m; }
  // 용암 해일 재질: 구운 색 + 말린 앞면으로 용암이 흘러내리고 물마루가 출렁인다. 싸움터 끝(반지름 10.4~11.5)에서는 스르르 가라앉는다
  function tideMat() {
    const m = new T.MeshBasicMaterial({ map: D.tc, side: T.DoubleSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tm: time, wg: { value: D.tg }, lv: { value: D.lava } });
      s.vertexShader = 'varying vec3 vO; varying float vR; uniform float tm;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; float cr = smoothstep(.5, 2.1, position.y); transformed.y += cr * (.13 * sin(position.x * 1.3 + tm * 5.) + .07 * sin(position.x * 3.1 - tm * 7.)); transformed.z += cr * .12 * sin(position.x * 1.9 + tm * 4.); vR = length((modelMatrix * vec4(transformed, 1.)).xz); transformed.y *= 1. - smoothstep(10.4, 11.5, vR);');
      s.fragmentShader = 'varying vec3 vO; varying float vR; uniform float tm; uniform sampler2D wg; uniform sampler2D lv;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if (vR > 11.5) discard;\n#include <map_fragment>\nvec3 gl = texture2D(wg, vMapUv).rgb; float fw = vMapUv.y; float fl = texture2D(lv, vec2(vO.x * .62, fw * .55 + tm * .16)).g, f2 = texture2D(lv, vec2(vO.x * 1.35 + .4, fw * .9 + tm * .3)).g, hot = smoothstep(.12, .75, gl.r); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.12, 1.35, 1.6)); diffuseColor.rgb *= mix(1., .62 + .62 * fl + .42 * f2, hot); diffuseColor.rgb += hot * vec3(.55, .26, .05) * pow(fl, 2.5) + vec3(.35, .12, .02) * smoothstep(1.7, 2.3, vO.y) * hot;');
    };
    m.customProgramCacheKey = () => 'mtide'; return m;
  }
  function tide() { const m = new T.Mesh(D.tgeo, tt = tt || tideMat()); m.userData.keep = 1; m.frustumCulled = false; return m; }
  function arena() {
    const g = new T.Group(), ex = D.a.parser ? D.a.parser.json.scenes[0].extras : {}, RA = 11.06, vc = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: CFG.boss.map === 'sun' ? 0xd2ccc8 : 0xffffff });
    for (const n of ['wall', 'glow', 'sky']) { const m = D.a.scene.getObjectByName(n); m.material = n === 'sky' ? new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }) : vc; m.frustumCulled = false; g.add(m); }
    const f = new T.Mesh(new T.CircleGeometry(RA, 96), new T.MeshLambertMaterial({ map: D.floor, color: CFG.boss.map === 'sun' ? 0xc4bcb4 : 0xe6dce4 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; g.add(f);
    f.material.onBeforeCompile = s => { s.uniforms.hole = hole; s.vertexShader = 'varying vec2 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xz;'); s.fragmentShader = 'varying vec2 vW; uniform float hole[20];\n' + s.fragmentShader.replace('#include <map_fragment>', `float rh = length(vW); int ih = int(mod(floor(atan(vW.y, vW.x) / .62831853 + 10.), 10.)) + (rh > ${(CFG.boss.crum.rm / U).toFixed(3)} ? 10 : 0); if (rh > 1.5 && hole[ih] > .5) discard;\n#include <map_fragment>`); };   // 무너진 칸은 안 그린다 (boss71.js가 돌판을 대신 그린다)
    const mo = new T.Mesh(new T.RingGeometry(11.4, 13.1, 96), lavaMat(.13, .03, .98)); mo.rotation.x = -Math.PI / 2; mo.position.y = -.32; g.add(mo);
    const se = new T.Mesh(new T.RingGeometry(14, 46, 64), lavaMat(.055, .01, .5)); se.rotation.x = -Math.PI / 2; se.position.y = -1.5; g.add(se);
    // 괴수 입에서 해자로 떨어지는 용암
    const fm = new T.MeshBasicMaterial({ map: D.lava, side: T.DoubleSide }); fm.onBeforeCompile = s => { s.uniforms.tm = time; s.fragmentShader = 'uniform float tm;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec3 a = texture2D(map, vec2(vMapUv.x * .5, vMapUv.y * .5 + tm * .55)).rgb, b = texture2D(map, vec2(vMapUv.x * .9 + .3, vMapUv.y * .4 + tm * .8)).rgb; diffuseColor.rgb = max(a, b) * 1.1 + vec3(.32, .09, .0);'); }; fm.customProgramCacheKey = () => 'fall';
    for (const [x, z, h, a] of ex.falls || []) { const n = 8, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, w = .24 + u * .16, r = u * .55; for (const s of [-1, 1]) { P.push(-Math.sin(a) * s * w - Math.cos(a) * r, -(u * u) * (h + .3), Math.cos(a) * s * w - Math.sin(a) * r); U.push(s * .5 + .5, 1 - u); } if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I); const m = new T.Mesh(q, fm); m.position.set(x, h, z); g.add(m); }
    // 화로의 불꽃: 한 번에 그리는 겹친 불꽃잎
    const fs = ex.fires || [], fg = new T.ConeGeometry(.5, 1.7, 7, 5, true).translate(0, .85, 0), fl = new T.InstancedMesh(fg, new T.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), fs.length * 2), M = new T.Object3D();
    fl.material.onBeforeCompile = s => { s.uniforms.tm = time; s.vertexShader = 'uniform float tm; varying float vh;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvh = position.y / 1.7; float ph = instanceMatrix[3].x * 3. + instanceMatrix[3].z * 5.; transformed.x += sin(tm * 9. + position.y * 4. + ph) * .16 * vh; transformed.z += cos(tm * 7. + position.y * 5. + ph) * .16 * vh; transformed.xz *= 1. + .5 * sin(vh * 3.1); transformed.y *= .85 + .2 * sin(tm * 11. + ph);'); s.fragmentShader = 'varying float vh;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(1., .72, .25), vec3(1., .22, .04), vh); diffuseColor.a *= 1. - vh * vh;'); };
    fs.forEach(([x, z, h, r], i) => { for (const k of [0, 1]) { M.position.set(x, h - .05, z); M.rotation.y = k * .8; M.scale.set(r * (k ? 1 : 1.7), (k ? .55 : .85) * (r / .42 * .5 + .5), r * (k ? 1 : 1.7)); M.updateMatrix(); fl.setMatrixAt(i * 2 + k, M.matrix); } }); fl.frustumCulled = false; g.add(fl);
    return g;
  }
  return { hole, lavaMat, get floorTex() { return D && D.floor; }, load, arena, wall, tide, wallMat, ready(f) { host = f; load(); if (st === 2) f(); }, step(dt) { time.value = (time.value + dt) % 600; }, get on() { return st === 2; }, swap(th) { if (st !== 2 || CFG.boss.map === th) return; cfgSet({ boss: { map: th } }); st = 0; load(); } };
})();
