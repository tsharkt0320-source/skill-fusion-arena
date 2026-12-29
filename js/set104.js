// ---------- 블렌더 모델 묶음 (시안 104): 틈 경기장(둥지 모델은 어둠지하용으로 남김) · 타워 벽·대포·금·무너짐 · 스킬 물건. 모습만 바꾸고 판정은 없다 ----------
// 모델은 models/set/nest·rift·tower-wave·tower-lane·items.glb 와 floor-a(보라)·floor-b(파랑).webp. 못 받으면 부르는 쪽의 예전 모양이 나온다. 만드는 스크립트는 시안공유/시안104-블렌더셋/만들기
const Set104 = (() => {
  const off = { nest: () => null, arena: () => null, make: () => null, geo: () => null, tower() { }, part: () => null, tick() { }, load() { }, begin() { }, has: () => false }; if (!T3 || !window.GLTF || /[?&](nomodel|no104)/.test(location.search)) return off;
  const T = T3, F = 'models/set/', Q = '?v=' + (window.GAMEV || 0), TAU = PI * 2, B = {}, wait = {}, lerp = (a, b, k) => a + (b - a) * k;
  const LIT = new T.MeshLambertMaterial({ color: 0xe6e6e6, vertexColors: true, flatShading: true, side: T.DoubleSide }), FLAT = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), STONE = new T.MeshBasicMaterial({ color: 0xddcbb8, vertexColors: true, side: T.DoubleSide }), CRACK = new T.MeshBasicMaterial({ color: 0x8c7a70, vertexColors: true, side: T.DoubleSide }), DIM = LIT.clone(), tms = {}; DIM.color.set(0xc9c9c9);
  const team = c => tms[c] || (tms[c] = new T.MeshLambertMaterial({ color: c, vertexColors: true, flatShading: true, side: T.DoubleSide }));
  function load(f) {   // 묶음 하나를 한 번만 받는다 → B[f] = { 이름: 모양 }
    if (wait[f]) return; wait[f] = 1;
    new GLTF.GLTFLoader().loadAsync(F + f + '.glb' + Q).then(g => {
      const o = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(m => {
        if (!m.isMesh) return; const s = m.geometry, p = s.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3(), q = new T.BufferGeometry(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3);
        q.setAttribute('position', new T.BufferAttribute(a, 3)); q.setAttribute('color', s.attributes.color); q.setIndex(s.index); q.computeVertexNormals(); o[m.name] = q;
      }); B[f] = o;
    }).catch(e => console.warn('모델 묶음을 못 불러왔어요', f, e));
  }
  const mk = (f, n, m, sh = 1) => { const o = new T.Mesh(B[f][n], m || (/glow$/.test(n) ? FLAT : f === 'items' ? DIM : LIT)); o.castShadow = !!sh && !/glow$/.test(n);   // 그늘은 구워 넣었으니 그림자는 주기만 한다 (받으면 줄무늬가 생긴다)
    return o; };
  const G2 = (...a) => { const g = new T.Group(); g.add(...a); return g; }, D = new T.Object3D();
  // ---- 둥지 ----
  const now_ = [-1, -1, -1, -1].map(() => ({ op: -.24, up: 1, st: 0, hp: 1 })); let glowT = null;
  const halo = (c, s, y) => { glowT = glowT || canvasTex(64, 64, (x, w) => { const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.4, '#fff5'); q.addColorStop(1, '#fff0'); x.fillStyle = q; x.fillRect(0, 0, w, w); }, 1, 1); const p = new T.Sprite(new T.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false })); p.position.y = y; p.scale.setScalar(s); return p; };
  const DOME = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 n; varying vec3 v; varying float h; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; h = position.y; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; varying float h; uniform float t; void main() { float f = 1. - abs(dot(normalize(n), normalize(v))), b = smoothstep(.9, 1., sin(h * 2.6 - t * 1.1)); gl_FragColor = vec4(mix(vec3(.42, .72, 1.), vec3(.88, .97, 1.), pow(f, 2.)), .1 + .72 * pow(f, 2.4) + .1 * b); }' });
  const DG = new T.SphereGeometry(2.9, 32, 14, 0, TAU, 0, PI / 2), RG = new T.RingGeometry(2.78, 2.98, 56).rotateX(-PI / 2);
  function nest(v, i) {   // v 0 막 · 1 열림 · 2 닫은 문. i = 문 번호
    load('nest'); if (!B.nest) return null; const g = new T.Group(), S = now_[i], n = k => mk('nest', k); g.userData.n104 = { i, v }; const U0 = g.userData.n104;
    if (v === 2) { const w = G2(n('seal')); w.position.z = -2.15; g.add(n('ruin'), w); g.rotation.y = [-PI / 2, PI / 2, 0, PI][i]; U0.w = w; if (S.st !== 2) S.up = S.st ? 0 : 1; S.st = 2; return g; }
    const im = new T.InstancedMesh(B.nest.petal, LIT, 8), h = G2(mk('nest', 'heartglow'), n('crack')), r = n('halo'), ch = n('chips'); im.castShadow = true; im.frustumCulled = false; h.position.y = r.position.y = 2.1; g.add(n('base'), mk('nest', 'baseglow'), im, h, r, ch, halo(0xff5fd2, 3.6, 2.1)); Object.assign(U0, { im, h, r, ch, cr: h.children[1], ha: g.children[6] }); S.st = v; if (!v) S.hp = 1;
    if (!v) { const d = new T.Mesh(DG, DOME()), e = new T.Mesh(RG, new T.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: .85, depthWrite: false })); d.scale.y = 1.24; d.renderOrder = 4; e.position.y = .07; g.add(d, e); U0.d = d; }
    return g;
  }
  function tick(g, hp, dt, now) {   // 꽃잎이 벌어지고, 심장이 뛰고, 반 아래면 금이 간다
    const u = g.userData.n104; if (!u) return; const S = now_[u.i];
    if (u.v === 2) { S.up = Math.min(1, S.up + dt / .55); const k = S.up, e = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; u.w.scale.y = Math.max(.02, e); return; }
    S.op += ((u.v ? .62 : -.24) - S.op) * Math.min(1, dt * 5); if (hp > 0) S.hp = hp; const b = now / (u.v ? 1000 : 2600), beat = Math.max(0, Math.sin(b * 5.2)) ** 6 + .6 * Math.max(0, Math.sin(b * 5.2 - .9)) ** 6, hurt = u.v && S.hp < .5;
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8, w = S.op + .025 * Math.sin(now / 700 + k); D.position.set(Math.cos(a) * 1.36, .5, Math.sin(a) * 1.36); D.rotation.set(0, -a, -w, 'YXZ'); D.scale.setScalar(hurt && k % 3 === 1 ? .55 : k % 2 ? .88 : 1); D.updateMatrix(); u.im.setMatrixAt(k, D.matrix); } u.im.instanceMatrix.needsUpdate = true;
    u.h.scale.setScalar(1 + .07 * beat); u.h.rotation.y = now / 2600; u.r.rotation.set(.2 * Math.sin(now / 1500), now / 1900, .2 * Math.cos(now / 1500)); u.r.position.y = 2.1 + .06 * Math.sin(now / 800); u.cr.visible = hurt; u.ch.visible = hurt; u.ha.material.opacity = (u.v ? .42 : .2) + .22 * beat; if (u.d) u.d.material.uniforms.t.value = now / 1000;
  }
  // ---- 틈 경기장 · 거울 경기장 ----
  const tx = {}, tex = k => tx[k] || (tx[k] = new T.TextureLoader().load(F + 'floor-' + k + '.webp' + Q, t => { t.anisotropy = 4; })), blue = {};
  const cool = n => { if (blue[n]) return blue[n]; const g = B.rift[n].clone(), c = g.attributes.color.clone(), a = c.array; for (let i = 0; i < a.length; i += 4) if (a[i + 2] > a[i] * .92) { const r = a[i]; a[i] = a[i + 1]; a[i + 1] = r; } else { const q = (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = q * .92; a[i + 1] = q * 1.04; a[i + 2] = Math.min(255, q * 1.25); } g.setAttribute('color', c); return blue[n] = g; };
  function arena(r, open, tone) {
    load('rift'); if (!B.rift) return null; const g = new T.Group(), k = r / 12.1, sp = []; for (const n of ['rim', 'rimglow', 'rock', 'rockglow']) { const m = mk('rift', n, 0, n === 'rim'); if (tone) m.geometry = cool(n); m.scale.setScalar(k); g.add(m); }
    const f = new T.Mesh(new T.CircleGeometry(r, 72).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: tex(tone ? 'b' : 'a'), color: 0xc4c4c4 })); f.receiveShadow = true; f.position.y = .012; f.userData.own = 1; g.add(f);
    if (open) [[1, 0], [-1, 0], [0, -1], [0, 1]].forEach(([x, z], i) => { const e = G2(mk('rift', 'gate')); e.position.set(x * (r + .1), 0, z * (r + .1)); e.rotation.y = [-PI / 2, PI / 2, 0, PI][i]; const p = mk('rift', 'portalglow'); p.position.y = 1.7; p.userData.z4 = 1; sp.push(p); e.add(p, halo(0xd060ff, 4.4, 1.7)); const MG = MAPG.wave && MAPG.wave.gates;
      if (!open[i] && MG) { e.children[0].visible = false; for (const n of ['ruin', 'ember']) { const c = MG[i][n].clone(); if (c.userData.sy) c.scale.y = c.userData.sy; c.visible = true; c.position.x += x * (r - 17.05); c.position.z += z * (r - 19.3); g.add(c); } } g.add(e); });
    g.userData.spin = sp; return g;
  }
  // ---- 타워 ----
  const WALL = .84;   // 벽을 타워 밑동에 바짝 붙인다 (막는 범위 waveR 밖으로 많이 나가지 않게)
  function tower(t, s, k) {   // t = 화면의 타워, k = 번호. 벽·대포는 야영지에서 산 만큼 세 단까지, 반 아래 금, 넷에 하나 아래 그을음
    const w = worldMode === 'wave', f = w ? 'tower-wave' : 'tower-lane', q = s && s.t[k]; if (s) load(f); if (w && s && s.wave >= 8 && !tx.a) { load('rift'); tex('a'); tex('b'); } if (!B[f]) return; let u = t.s104;
    if (!u) {
      u = t.s104 = { p: {}, lv: '' }; const base = t.alive.position, put = (n, par) => { const m = mk(f, n, /^hurt/.test(n) ? CRACK : STONE); m.castShadow = true; m.visible = false; par.add(m); u.p[n] = m; return m; };
      if (w) for (const n of ['wall1', 'wall2', 'wall3', 'gun1', 'gun2', 'gun3', 'hurt1', 'hurt2']) put(n, t.alive);
      if (MAPG[mapKey(worldMode)]?.towers[t.tm]) { t.ruin.clear(); const m = put(w ? 'ruinW' : t.tm ? 'ruinR' : 'ruinB', t.ruin); m.visible = true; m.position.copy(base); }
    }
    if (!w || !q) return; const hp = q.hp / q.mhp, lv = { wall: Math.min(3, q.wl || 0), gun: Math.min(3, q.gun || 0) };
    for (const n of ['wall', 'gun']) for (let i = 1; i < 4; i++) { const m = u.p[n + i], on = lv[n] >= i; if (on && !m.visible) m.userData.b = 0; m.visible = on; if (on && (m.userData.b ?? 1) < 1) { const b = m.userData.b = Math.min(1, (m.userData.b || 0) + .035), e = 1 + 2.7 * (b - 1) ** 3 + 1.7 * (b - 1) ** 2; m.scale.setScalar(1); if (n === 'wall') m.scale.x = m.scale.z = WALL; n === 'wall' ? m.scale.y = Math.max(.02, e) : m.position.y = (1 - e) * 2.5; } }
    u.p.hurt1.visible = hp < .5; u.p.hurt2.visible = hp < .25; if (hp > 0 && hp < .25 && rnd() < .1) emit(X(t.x) + (rnd() - .5), 2.2, Z(t.y) + .8, 'dark', 1, .5, 1.6);
  }
  // ---- 스킬 물건: 이름 → 그 자리에서 쓰는 묶음 (예전 모양과 같은 자리·크기) ----
  const it = (n, m) => mk('items', n, m), at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const MAKE = {
    bomb: () => G2(it('bomb'), it('bombglow')), maul: () => G2(it('maul'), it('maulglow')), hook: () => it('hook'), shard: () => it('shard'), magma: () => G2(it('magma'), it('magmaglow')),
    tank(c) { const g = G2(it('tank'), it('tank_t', team(c)), at(G2(it('ram')), 0, .86, .55)); g.userData.w = []; for (const s of [-1, 1]) for (const z of [-.6, .55]) { const w = at(G2(it('wheel')), s * .66, .38, z); if (s < 0) w.children[0].rotation.y = PI; g.add(w); g.userData.w.push(w); } g.userData.ram = g.children[2]; return g; },
    mini(c) { const b = G2(it('mini'), it('mini_t', team(c)), it('miniglow', new T.MeshBasicMaterial({ color: new T.Color(c).lerp(new T.Color(0xffffff), .45), vertexColors: true }))), k = G2(it('cage')), g = G2(b, k); g.userData = { k: .85, top: 2.5, body: b, cage: k }; return g; },
    meteor() { const r = G2(it('meteor'), it('meteorglow')), f = it('tailglow', new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })), g = G2(r, f); f.rotation.z = .27; f.scale.set(1.05, 1.5, 1.05); g.userData.rock = r; return g; },
    pillar(h) { const g = G2(it('pillar'), it('pillarglow')); g.children.forEach(m => m.scale.y = h / 1.7); return g; },
    balloon(c) { return G2(it('balloon_t', team(c)), it('balloon')); }
  };
  const make = (n, a) => { load('items'); return B.items ? MAKE[n](a) : null; }, geo = n => { load('items'); return B.items ? B.items[n] : null; };
  const part = (f, n) => { load(f); return B[f] && B[f][n] ? mk(f, n, STONE) : null; };   // 구운 색 그대로 쓰는 조각 (tow.js)
  return { load, nest, tick, arena, tower, make, geo, part, LIT, has: f => !!B[f], begin: () => load('items') };   // begin: 판을 시작할 때 스킬 물건을 미리 받는다
})();
