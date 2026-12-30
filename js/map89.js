// 새 맵 (시안 89, 2026-12-25 사용자 "가나나가"): 아레나 별빛 천문대 · 라인전 갈림길 협곡 · 웨이브 네 소굴의 숲의 모습. 보스전 얼음 궁전은 ice.js
// 판정은 rules.js의 stepStar(별똥별)·laneH(높이)·sees(시야)·stepLair(소굴). 모델은 Blender에서 빛까지 구운 것(models/map/star·canyon·lairs.glb)과 바닥 그림(floor-*.webp). 못 받으면 예전 맵(arena·lane·wave.glb)이 나온다
// 땅 높이: 라인전에서는 모든 그림(영웅·바닥 예고·이펙트·그림자)이 땅을 따라 오르내린다. 맵 자신은 onBeforeCompile을 따로 가져서 빠진다. rules.js laneU와 같은 식
const LAND_ON = { value: 0 }, LAND_GL = `uniform float uLand;
float landH(vec2 q) {
  float a = abs(q.x), z = q.y, w = .32 * cos(a * 1.35) + .2 * cos(a * 2.7 + 1.), h, r;
  if (z < 0.) {
    h = 1.7 * clamp((-5.5 + w - z) / .38, 0., 1.) * clamp((10.6 + .3 * cos(z * 1.7) - a) / .38, 0., 1.);
    if (z > -11.3 && z < -7.6 && a > 9.8) h = max(h, 1.7 * clamp((14.4 - a) / 3.9, 0., 1.) * clamp((z + 11.3) / .3, 0., 1.) * clamp((-7.6 - z) / .3, 0., 1.));
    if (a < 2.2) { r = 1.7 * clamp((-4.4 - z) / 3.1, 0., 1.); h = r + (h - r) * clamp((a - 1.85) / .3, 0., 1.); }
  } else {
    h = -1.6 * clamp((z - 5.5 + w) / .38, 0., 1.) * clamp((11.4 + .3 * cos(z * 1.7) - a) / .38, 0., 1.);
    if (z > 7.4 && z < 11.1 && a > 10.6) h = min(h, -1.6 * clamp((15.4 - a) / 4.1, 0., 1.) * clamp((z - 7.4) / .3, 0., 1.) * clamp((11.1 - z) / .3, 0., 1.));
    if (a < 2.2) { r = -1.6 * clamp((z - 4.4) / 3.1, 0., 1.); h = r + (h - r) * clamp((a - 1.85) / .3, 0., 1.); }
  }
  return h + .03 * step(.03, abs(h));
}
`;
const LAND89 = s => {
  const v = s.vertexShader; if (!s.uniforms || v.includes('uLand')) return; const sp = 'vec4 mvPosition = modelViewMatrix[ 3 ];';
  if (v.includes('#include <project_vertex>')) s.vertexShader = LAND_GL + v.replace('#include <project_vertex>', `#include <project_vertex>
    if (uLand > .5) { vec4 lw = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        lw = instanceMatrix * lw;
      #endif
      lw = modelMatrix * lw; lw.y += landH(lw.xz); mvPosition = viewMatrix * lw; gl_Position = projectionMatrix * mvPosition; }`)
    .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
    #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
      if (uLand > .5) worldPosition.y += landH(worldPosition.xz);
    #endif`);
  else if (v.includes(sp)) s.vertexShader = LAND_GL + v.replace(sp, sp + ' if (uLand > .5) mvPosition += viewMatrix * vec4(0., landH(modelMatrix[ 3 ].xz), 0., 0.);');
  else return;
  s.uniforms.uLand = LAND_ON;
};
if (T3) T3.Material.prototype.onBeforeCompile = LAND89;
const Map89 = (() => {
  const T = T3, F = 'models/map/', Q = '?v=91', QW = '?v=94', FILE = { arena: ['star', 'floor-star'], lake: ['lake', 'floor-lake'], lane: ['canyon', 'floor-lane'], wave: ['lairs', 'floor-wave'], dark: ['dark', 'floor-dark'] };
  // 하늘색 · 안개 · 위 빛 · 아래 빛 · 세기 · 해 색 · 세기
  const SKY = { lake: [0xf2bcae, 42, 95, 0xffeef0, 0x8fb4cc, .95, 0xffdcc0, .95], arena: [0x4b3f9e, 38, 80, 0xd9d4ff, 0x5a4a9a, .9, 0xe6e2ff, .9], lane: [0xe8c7a2, 38, 80, 0xe8f6ff, 0x58783a, .85, 0xfff0d0, .95], wave: [0xb98fae, 42, 90, 0xf4ecff, 0x5c7040, .85, 0xffe8c8, .95], dark: [0x0b0816, 60, 130, 0xece4ff, 0x4a3c6c, .88, 0xfff0dc, .9] };
  const flat = (m, y) => { m.rotation.x = -PI / 2; m.position.y = y; return m; }, vcol = o => new T.MeshBasicMaterial(Object.assign({ vertexColors: true, side: T.DoubleSide }, o));
  const shade = (geo, y, op) => { const m = flat(new T.Mesh(geo, new T.ShadowMaterial({ opacity: op, color: 0x0c1030 })), y); m.receiveShadow = true; m.renderOrder = 1; return m; };
  function load(k) {   // → 맵 조각 { parts, towers, m89: 1 }
    const l = new GLTF.GLTFLoader(), tx = n => new T.TextureLoader().loadAsync(n).then(t => { t.anisotropy = 4; return t; });
    return Promise.all([l.loadAsync(F + FILE[k][0] + '.glb' + (k === 'wave' ? QW : Q)), tx(F + FILE[k][1] + '.webp' + (k === 'wave' ? QW : Q)), k === 'arena' || k === 'lake' ? tx('models/boss/lava.webp?v=55') : k === 'lane' || k === 'wave' || k === 'dark' ? l.loadAsync(F + (k === 'dark' ? 'wave' : k) + '.glb?v=53') : null]).then(([g, floor, more]) => {
      const M = { parts: [], towers: [], m89: 1 }, o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (m.isMesh) o[m.name] = m; }); if (k === 'dark' ? !o.wall0 : !o.wall || !o.sky) throw new Error('빠진 부분');
      for (const n in o) { const m = o[n]; m.frustumCulled = k === 'dark' && n !== 'glow'; m.material = vcol(n === 'sky' ? { fog: false } : k === 'dark' && n === 'glow' ? { transparent: true } : {}); if (n !== 'ground') M.parts.push(m); }
      BUILD[k === 'lake' ? 'arena' : k](M, o, floor, more, k === 'lake'); return M;
    });
  }
  const BUILD = {
    arena(M, o, floor, lava, lake) {   // lake: 얼음 호수 (시안 111). 용암 대신 차가운 물
      const f = flat(new T.Mesh(new T.CircleGeometry(ARENA_OUT / U, 96), new T.MeshBasicMaterial({ map: floor })), 0), u = f.geometry.attributes.uv, p = f.geometry.attributes.position, R1 = 11.05;
      for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / R1 / 2 + .5, p.getY(i) / R1 / 2 + .5);
      f.material.onBeforeCompile = lake ? waterFloor : lavaFloor(true); f.material.customProgramCacheKey = () => lake ? 'lake111' : 'star89';
      lava.wrapS = lava.wrapT = T.RepeatWrapping; M.parts.push(f, shade(new T.CircleGeometry(11, 64), .012, .34)); M.lava = { material: new T.MeshBasicMaterial() };
    },
    lane(M, o, floor, more) {
      const g = o.ground.geometry, P = g.attributes.position, sc = o.ground.scale.x, u = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { u[i * 2] = P.getX(i) * sc / 41.75 + .5; u[i * 2 + 1] = .5 - P.getZ(i) * sc / 25; }
      g.setAttribute('uv', new T.BufferAttribute(u, 2)); g.deleteAttribute('color'); o.ground.material = fogged(new T.MeshBasicMaterial({ map: floor, side: T.DoubleSide })); o.wall.material = fogged(vcol()); o.sky.material.onBeforeCompile = () => {}; o.sky.material.customProgramCacheKey = () => 'sky89';
      const sh = new T.Mesh(g, new T.ShadowMaterial({ opacity: .3, color: 0x0c1030, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); sh.material.onBeforeCompile = () => {}; sh.material.customProgramCacheKey = () => 'shade89'; sh.scale.copy(o.ground.scale); sh.position.copy(o.ground.position); sh.quaternion.copy(o.ground.quaternion); sh.receiveShadow = true; sh.renderOrder = 1; sh.frustumCulled = false;
      M.parts.push(o.ground, sh); M.towers = readMap('lane', more.scene).towers;
    },
    wave(M, o, floor, more) {   // 보라 문 넷은 따로 떼어 구웠다 (v90): gate 돌 · portal 소용돌이 · crack 금 · ruin 부서진 돌 · ember 남은 조각. 켜고 끄기는 exped.js의 doors
      M.gates = [0, 1, 2, 3].map(i => { const g = {}; for (const n of ['gate', 'portal', 'crack', 'ruin', 'ember']) { g[n] = o[n + i]; g[n].visible = n === 'gate' || n === 'portal'; } return g; });
      M.parts.push(flat(new T.Mesh(new T.PlaneGeometry(34, 38.5), new T.MeshBasicMaterial({ map: floor })), 0), shade(new T.PlaneGeometry(34, 38.5), .012, .32), flat(new T.Mesh(new T.CircleGeometry(27, 48), new T.MeshBasicMaterial({ color: 0x86ab4c })), -.05)); M.towers = readMap('wave', more.scene).towers;
    },
    dark(M, o, floor, more) {   // 웨이브: 어둠지하 (v91). 벽은 여러 조각으로 나뉘어 있어 화면에 보이는 것만 그린다. 어둠·횃불은 dark.js
      M.parts.push(flat(new T.Mesh(new T.PlaneGeometry(83, 88), new T.MeshBasicMaterial({ map: floor })), 0), shade(new T.PlaneGeometry(83, 88), .012, .32), flat(new T.Mesh(new T.CircleGeometry(90, 48), new T.MeshBasicMaterial({ color: 0x120d20 })), -.05)); M.towers = readMap('wave', more.scene).towers;
    }
  };
  // ---- 라인전 시야 안개: 안 보이는 땅을 어둡게 한다 (84 × 50칸) ----
  const VW9 = 84, VH9 = 50, visD = new Uint8Array(VW9 * VH9 * 4).fill(255), visG = new Uint8Array(VW9 * VH9).fill(255), visO = { value: 0 }, LQ = []; let visT = null, visAt = 0; const last = [];
  const vis = () => { if (!visT) { visT = new T.DataTexture(visD, VW9, VH9); visT.magFilter = visT.minFilter = T.LinearFilter; visT.needsUpdate = true; } return visT; };
  function fogged(m) {
    m.onBeforeCompile = s => {
      s.uniforms.vT = { value: vis() }; s.uniforms.vO = visO; s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = 'uniform sampler2D vT; uniform float vO; varying vec3 vWp;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `vec2 q9 = vWp.xz / vec2(41.75, 25.) + .5; float v9 = texture2D(vT, clamp(q9, .01, .99)).r;
        outgoingLight = mix(outgoingLight, mix(outgoingLight * vec3(.36, .42, .62), outgoingLight, v9), vO);
        #include <opaque_fragment>`);
    }; m.customProgramCacheKey = () => 'fog89'; return m;
  }
  function sight(s, dt, now) {
    const on = s && LANEM && !s.mode; LAND_ON.value = on && MAPG.lane && MAPG.lane.m89 ? 1 : 0; const go = on && sightOn(s); visO.value += ((go ? 1 : 0) - visO.value) * Math.min(1, dt * 4); if (!go) { for (const q of last) q.d.hidden = true; return; }
    const me = Game.me;
    if (now - visAt > 110) {
      visAt = now; visG.fill(0); const C = CFG.lane.sight, L = sightOf(s, me); let k = 0; s.p.forEach((p, j) => { if (p.hp > 0 && mySide(j)) { if (HV[j]) { L[k][0] = HV[j].x; L[k][1] = HV[j].y; } k++; } });
      if (!LQ.length) for (let j = 0; j < VH9; j++) for (let i = 0; i < VW9; i++) LQ.push([(i + .5) / VW9 * W, (j + .5) / VH9 * 1000]);
      for (const q of L) { const r = (q[2] || C.up * q[3]) / W * VW9 + 1, ci = q[0] / W * VW9, cj = q[1] / 1000 * VH9; for (let j = Math.max(0, Math.floor(cj - r)); j <= Math.min(VH9 - 1, cj + r); j++) for (let i = Math.max(0, Math.floor(ci - r)); i <= Math.min(VW9 - 1, ci + r); i++) { const n = j * VW9 + i; if (!visG[n] && sees(q[0], q[1], LQ[n][0], LQ[n][1], q[2], q[3])) visG[n] = 255; } }
    }
    const k = Math.min(1, dt * 8); for (let n = 0; n < visG.length; n++) { const q = n * 4, d = visG[n] - visD[q]; if (d) visD[q] += Math.abs(d) < 9 ? d : d * k; } vis().needsUpdate = true;
    // 마지막으로 본 자리에 물음표
    foeL(s, me).forEach((j, n) => {
      if (!last[n]) { const d = document.createElement('div'); d.className = 'q89'; d.textContent = '?'; labs.append(d); last[n] = { d, x: 0, y: 0, t: 9 }; }
      const l = last[n], o = s.p[j], h = HV[j]; if (o.hp > 0 && o.uns > 0) l.t += dt; else { l.t = o.hp > 0 ? 0 : 9; if (h) { l.x = h.x; l.y = h.y; } }
      l.d.hidden = !(l.t > 0 && l.t < 3.5); if (!l.d.hidden) { place(l.d, X(l.x), 1.6, Z(l.y)); l.d.style.opacity = Math.min(1, (3.5 - l.t) / .8); }
    });
  }
  let hemi = null;
  function sky(mode) {
    const v = MAPG[mapKey(mode)]?.m89 && SKY[mapKey(mode)]; if (!v) return; hemi = hemi || scene.children.find(o => o.isHemisphereLight);
    scene.background.setHex(v[0]); scene.fog.color.setHex(v[0]); scene.fog.near = v[1]; scene.fog.far = v[2]; hemi.color.setHex(v[3]); hemi.groundColor.setHex(v[4]); hemi.intensity = v[5] * LK; sun.color.setHex(v[6]); sun.intensity = v[7] * LK;
  }
  // ---- 별똥별: 빨간 원이 천천히 나타나 차오르고(깜박이지 않는다), 별이 비스듬히 떨어진다. 남은 조각은 둥실거린다 ----
  let SG = null, fall = null; const BIT = new Map();
  function starKit() {
    if (SG) return SG; const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? .24 : .52; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    return SG = { g: new T.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }).translate(0, 0, -.07), m: new T.MeshLambertMaterial({ color: 0xffd34a, emissive: 0x7a4a00 }), tg: new T.ConeGeometry(.42, 5, 8, 1, true).translate(0, 2.9, 0), tm: new T.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: .55, depthWrite: false, side: T.DoubleSide }), pg: new T.RingGeometry(.55, .72, 32), pm: new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .8, depthWrite: false }) };
  }
  function mkFall(r) {
    const K = starKit(), g = new T.Group(), z = new T.Group(), f = new T.Group(), c = op => new T.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0, depthWrite: false, userData: { op } }), add = (geo, op, y) => { const m = flat(new T.Mesh(geo, c(op)), y); m.renderOrder = 3; z.add(m); return m; };
    add(new T.CircleGeometry(r, 40), .26, .05); const fill = add(new T.CircleGeometry(r, 40), .26, .06); add(new T.RingGeometry(r - .09, r, 48), .95, .07);
    const s = new T.Mesh(K.g, K.m), t = new T.Mesh(K.tg, K.tm); s.scale.setScalar(1.5); t.rotation.z = -.5; f.add(s, t); g.add(z, f); return { g, z, f, s, fill, u: 0, key: '' };
  }
  function stars89(s, dt, now) {
    const S = s && s.mode === 'arena' && !(s.hold > 0) ? s.str : null, C = CFG.arena.star, z = S && S.z;
    if (z) {
      if (!fall) { fall = mkFall(C.r / U); scene.add(fall.g); } const key = z.x + ',' + z.y; if (fall.key !== key) { fall.key = key; fall.u = C.t - z.t; } fall.u = Math.max(fall.u + dt, C.t - z.t - .12); fall.g.visible = true; fall.g.position.set(X(z.x), 0, Z(z.y));
      const q = Math.min(1, fall.u / C.t), k = Math.min(1, fall.u / .28), h = (1 - Math.max(0, Math.min(1, (fall.u - C.t / 2) / (C.t / 2)))) * 15;
      for (const m of fall.z.children) m.material.opacity = m.material.userData.op * k; fall.fill.scale.setScalar(Math.max(.001, q)); fall.f.visible = fall.u > C.t / 2; fall.f.position.set(h * .52, h + .4, 0); fall.s.rotation.z += dt * 9;
    } else if (fall) { fall.g.visible = false; fall.key = ''; }
    const seen = new Set(); if (S) for (const b of S.b) {
      seen.add(b.id); let v = BIT.get(b.id); if (!v) { const K = starKit(), g = new T.Group(), m = new T.Mesh(K.g, K.m), p = flat(new T.Mesh(K.pg, K.pm), .05); m.castShadow = true; m.scale.setScalar(.8); g.add(m, p); g.position.set(X(b.x), 0, Z(b.y)); scene.add(g); BIT.set(b.id, v = { g, m }); }
      v.m.position.y = .75 + Math.sin(now / 330) * .1; v.m.rotation.y += dt * 2.2;
    }
    for (const [id, v] of BIT) if (!seen.has(id)) { scene.remove(v.g); BIT.delete(id); }
  }
  function ev(e) {
    if (e.k !== 'star') return; const x = X(e.x), z = Z(e.y);
    if (e.w === 'hit') { stars(x, .5, z, 26, [0xffd34a, 0xfff2b0, 0xb48cff, 0x8fd0ff], 6, 6, .6); ringFx(x, z, CFG.arena.star.r / U, 0xffd98a, .4); if (dist(heroAt(Game.me), e) < 260) shake = Math.max(shake, .22); snd('blast', { v: .55, gap: 60, x: e.x, y: e.y }); }
    else { const h = heroAt(e.b); stars(x, .9, z, 14, [0xffd34a, 0x8fd0ff], 4, 5, .5); float(h.x, h.y, '마나 +' + NM(CFG.arena.star.mana), 'mana', '', 3.2); snd('card', { v: e.b === Game.me ? 1 : .5, gap: 60, x: e.x, y: e.y }); }
  }
  function frame(s, dt, now) { stars89(s, dt, now); sight(s, dt, now); }
  return { load, sky, frame, ev, FILE };
})();
