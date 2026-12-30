// 얼음공주 보스전의 모습 (시안 89 가, 2026-12-25 사용자 "가나나가"): 얼음 궁전 · 공주 모델과 자세 · 공격 네 가지의 예고와 이펙트 · 미끄러지는 눈가루
// 판정은 rules.js의 iceSeq·iceBite·snowLand·stepHole·glide, 수치는 CFG.boss.ice·spear·spike·hole·snow·shard. 단계·체력 막대·카메라는 boss.js를 같이 쓴다
// 시안 116: 옮겨 다니는 모습(미끄러지기·사라지기)과 새 공격 여섯도 여기. 자리와 길은 rules.js의 skAt·vanAt·twinAt·ballAt·danceF로 셈해 두 폰이 같다
// 예고는 깜박이지 않고 하얀 번쩍임이 없다. 빨강 = 비킨다, 파랑 = 느려진다. 모델은 models/boss/arena-ice.glb·princess.glb·floor-ice.webp, 못 받으면 간단한 모양이 나온다
const IceFx = (() => {
  const T = window.THREE, TAU = Math.PI * 2, RED = 0xff2a1c, BLU = 0x4aa8ff, ICE = 0x9fd8ff, PALE = 0xd6f0ff, F = 'models/boss/', D3 = new T.Object3D();
  let st = 0, D = null, sea = null, arena = null, B = null, spin = 0;
  function load() {   // 스킬 책을 열 때 미리 받는다
    if (st || !window.GLTF || /[?&]nomodel/.test(location.search)) return; st = 1; const q = '?v=94', gl = n => new GLTF.GLTFLoader().loadAsync(F + n + '.glb' + q);
    Promise.all([gl('arena-ice'), gl('princess'), new T.TextureLoader().loadAsync(F + 'floor-ice.webp' + q)]).then(([a, p, floor]) => { floor.anisotropy = 4; D = { a, p, floor }; st = 2; if (arena) fill(arena); if (B) dress(); }).catch(e => { st = 3; console.warn('얼음 궁전 모델을 못 불러왔어요', e); });
  }
  function seaT() {   // 짙은 파란 물에 뜬 얼음 조각
    if (sea) return sea; const c = document.createElement('canvas'), s = c.width = c.height = 512, x = c.getContext('2d'); x.fillStyle = '#1f4f9c'; x.fillRect(0, 0, s, s); let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { const px = r() * s, py = r() * s, q = 8 + r() * 30, n = 5 + (r() * 3 | 0), A = r() * 6, k = i % 3 ? 1 : .6; x.fillStyle = i % 3 ? ['', '#255aa8', '#326ec2'][i % 3] : '#cfe8fa'; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { x.beginPath(); for (let j = 0; j < n; j++) { const e = q * k * (.8 + .3 * Math.sin(j * 5 + i)); x.lineTo(px + ox + Math.cos(A + j / n * TAU) * e, py + oy + Math.sin(A + j / n * TAU) * e * .85); } x.fill(); } }
    sea = new T.CanvasTexture(c); sea.wrapS = sea.wrapT = T.RepeatWrapping; return sea;
  }
  const lay = (m, y) => { m.rotation.x = -PI / 2; m.position.y = y; return m; }, ringUV = (g, k) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * k, p.getY(i) * k); return g; };
  function fill(g) {
    g.clear(); const R0 = CFG.boss.r / U;
    if (D) for (const m of [...meshes(D.a.scene)]) { m.material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: m.name !== 'sky' }); m.frustumCulled = false; g.add(m); }
    const f = lay(new T.Mesh(new T.CircleGeometry(R0 + .05, 96), new T.MeshBasicMaterial(D ? { map: D.floor } : { color: 0xa9d4f2 })), 0), sh = lay(new T.Mesh(new T.CircleGeometry(R0, 64), new T.ShadowMaterial({ opacity: .3, color: 0x0c1c50 })), .012); sh.receiveShadow = true; g.add(f, sh);
    if (!D) for (const [x, y] of SNOWP) g.add(lay(new T.Mesh(new T.CircleGeometry(CFG.boss.ice.sr / U, 32), new T.MeshBasicMaterial({ color: 0xf4faff })), .02));
    if (!D) g.children.slice(-SNOWP.length).forEach((m, i) => { m.position.x = SNOWP[i][0] / U; m.position.z = SNOWP[i][1] / U; });
    g.add(lay(new T.Mesh(ringUV(new T.RingGeometry(11.3, 13.2, 96), .12), new T.MeshBasicMaterial({ map: seaT() })), -.6), lay(new T.Mesh(ringUV(new T.RingGeometry(14.5, 46, 64), .06), new T.MeshBasicMaterial({ map: seaT(), color: 0xd8e4ff })), -1.5));
  }
  function* meshes(o) { const L = []; o.updateMatrixWorld(true); o.traverse(m => { if (m.isMesh) L.push(m); }); for (const m of L) { const q = m.clone(); m.matrixWorld.decompose(q.position, q.quaternion, q.scale); yield q; } }
  function world() { load(); if (!arena) fill(arena = new T.Group()); return arena; }

  // ---- 공주 ----
  let P = null; const root = new T.Group();
  function faceG(g0) {   // 얼굴 살색만 둥글게 비추게 한다 (각진 공이라 줄무늬가 졌다)
    const g = g0.index ? g0.toNonIndexed() : g0.clone(), p = g.attributes.position, c = g.attributes.color, N = new Float32Array(p.count * 3), skin = i => c.getX(i) > .97 && c.getZ(i) < .87 && c.getY(i) > .85, b = new T.Box3(), v = new T.Vector3(), w = new T.Vector3(), u = new T.Vector3(), o = new T.Vector3();
    for (let i = 0; i < p.count; i++) if (skin(i)) b.expandByPoint(v.fromBufferAttribute(p, i)); b.getCenter(o);
    for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); w.fromBufferAttribute(p, i + 1).sub(v); u.fromBufferAttribute(p, i + 2).sub(v); w.cross(u).normalize(); for (let k = 0; k < 3; k++) { const q = skin(i + k) ? u.fromBufferAttribute(p, i + k).sub(o).normalize() : w; N.set([q.x, q.y, q.z], (i + k) * 3); } }
    g.setAttribute('normal', new T.BufferAttribute(N, 3)); return g;
  }
  function dress() {   // B: boss.js의 보스 (몸통 g에 붙인다)
    root.clear(); P = {}; root.scale.setScalar(1.12);
    if (D) { const piv = D.p.parser.json.scenes[0].extras.piv, mt = (c, e, f) => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, color: c, emissive: e, flatShading: f }), m = mt(0xe2e2e2, 0x101420, true), sm = mt(0xb4b4b4, 0x4a4650, false); D.p.scene.traverse(o => { if (!o.isMesh || !piv[o.name]) return; const h = new T.Group(), q = o.clone(), [x, z, y] = piv[o.name]; if (o.name === 'head') q.geometry = faceG(o.geometry); q.material = o.name === 'head' ? sm : m; q.castShadow = true; q.frustumCulled = false; h.add(q); h.position.set(x, y, z); root.add(h); P[o.name] = h; }); }
    else { const L = c => new T.MeshLambertMaterial({ color: c }), add = (n, g, c, x, y, z) => { const h = new T.Group(), q = new T.Mesh(g, L(c)); q.castShadow = true; h.add(q); h.position.set(x, y, z); root.add(h); P[n] = h; return q; }; add('body', new T.ConeGeometry(.95, 2.3, 10), 0x7fbcf0, 0, 1.15, 0); add('head', new T.SphereGeometry(.62, 14, 10), 0xffe6d6, 0, 2.75, 0); for (const s of [-1, 1]) add(s < 0 ? 'armR' : 'armL', new T.CylinderGeometry(.11, .13, 1, 6).translate(0, -.45, 0), 0xffe6d6, s * .55, 2.1, 0); }
    if (root.parent !== B.g) B.g.add(root);
  }
  const POSE = {   // [오른팔 x, z, 왼팔 x, z, 머리 x, 높이]
    idle: [0, 0, 0, 0, 0, 0], up: [-2.2, .3, -2, -.5, -.18, .3], spin: [-1.3, .9, -1.3, -.9, 0, .1], slam: [-2.5, 0, -.4, 0, .12, .1], down: [-.7, 0, -.4, 0, .25, 0], point: [-1.2, 0, -.3, -.2, 0, 0], low: [.1, .1, .1, -.1, .45, -.28], skate: [1, .5, .9, -.55, -.2, .05], dash: [-1.5, .1, 1.1, -.4, -.25, 0], guard: [-1.5, -.35, -1.5, .35, .05, 0], hug: [-.7, -.5, -.7, .5, .3, .2] };
  const ACT = { spear: 'up', spike: 'spin', hole: 'slam', snow: 'point', mark: 'point', bite: 'point', share: 'up', armor: 'up', van: 'spin', twin: 'up', jail: 'point', sball: 'slam', mirror: 'guard', dance: 'spin' };
  let spd = 0, sc = 1, lean = 0;   // 지금 빠르기 · 크기(사라지는 동안 0) · 앞으로 기운 정도
  function pose(B0, a, dt) {   // a: { act, imp, low, sleep, wake }
    B = B0; if (!P) { load(); dress(); }
    for (const c of B.g.children) if (c !== B.armor) c.visible = c === root;
    const n = !a.low && a.act === 'skate' ? spd > 1.5 ? 'skate' : 'hug' : !a.low && a.act === 'slash' ? spd > 8 ? 'dash' : 'hug' : a.low ? 'low' : a.wake ? 'up' : a.act ? a.imp && ACT[a.act] === 'slam' ? 'down' : ACT[a.act] || 'idle' : 'idle', q = POSE[n], t = performance.now() / 1000, k = Math.min(1, dt * (a.imp ? 16 : 7)), w = a.sleep ? .3 : 1, to = (o, key, v) => { if (o) o.rotation[key] += (v - o.rotation[key]) * k; };
    root.position.y += ((a.low ? 0 : .32) + Math.sin(t * 1.8) * .1 * w + q[5] - root.position.y) * Math.min(1, dt * 6);
    to(P.armR, 'x', q[0] + Math.sin(t * 1.8) * .05); to(P.armR, 'z', q[1]); to(P.armL, 'x', q[2] + Math.sin(t * 1.8 + 1) * .07); to(P.armL, 'z', q[3]); to(P.head, 'x', q[4]); if (P.head) P.head.rotation.z = Math.sin(t * .9) * .04 * w; if (P.body) P.body.rotation.y = Math.sin(t * .9) * .05 * w;
    spin = n === 'spin' ? spin + dt * 5 : spin + angD(-spin) * Math.min(1, dt * 6); root.rotation.y = spin; lean += ((n === 'dash' ? .5 : n === 'skate' ? .28 : 0) - lean) * Math.min(1, dt * 12); root.rotation.x = lean; root.scale.setScalar(1.12 * sc);
    if (!a.sleep && sc > .5 && rnd() < dt * (a.act === 'twin' ? 16 : 5)) emit(B.g.position.x + (rnd() - .5) * 2, .5 + rnd() * 1.6, B.g.position.z + (rnd() - .5) * 2, 'ice', 1, .5, .9, PALE);   // 분신 때도 진짜 둘레에만 눈이 날린다
  }
  function undress(B0) { B0.g.position.x = B0.g.position.z = 0; for (const c of B0.g.children) if (c !== B0.armor) c.visible = c !== root; }

  // ---- 바닥 예고 ----
  const flat = (g, geo, c, o, y) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = y * 100; g.add(m); return m; };
  const spikeG = (() => { const P = [], C = [], c0 = [.42, .72, .95], c1 = [.88, .96, 1]; let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) { const a = i * 1.05, q = i ? .55 : 0, x = Math.cos(a) * q, z = Math.sin(a) * q, h = i ? .8 + r() * .7 : 2.1, w = i ? .2 : .32, lx = x * .7, lz = z * .7; for (let k = 0; k < 5; k++) { const b = k / 5 * TAU, d = (k + 1) / 5 * TAU, s = .82 + .2 * r(); P.push(x + Math.cos(b) * w, 0, z + Math.sin(b) * w, x + lx, h, z + lz, x + Math.cos(d) * w, 0, z + Math.sin(d) * w); C.push(...c0.map(v => v * s), ...c1, ...c0.map(v => v * s)); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; })();
  // ---- 시안 116의 예고 도우미 (v.g는 z.x·z.y에 놓여 있다) ----
  const circ = (g, r, blue) => { const h = new T.Group(); g.add(h); flat(h, new T.CircleGeometry(r, 40), blue ? BLU : RED, .42, .06); h.fill = flat(h, new T.CircleGeometry(r, 40), blue ? 0x1d6fe0 : 0xff1408, .5, .07); flat(h, new T.RingGeometry(r - .07, r + .06, 48), 0xffffff, 1, .08); h.fill.scale.setScalar(.01); return h; };
  const lane = (g, x, z, a, L, w) => { const h = new T.Group(), pl = (l, q, y = 0) => new T.PlaneGeometry(l, q).translate(l / 2, y, 0); h.position.set(x, 0, z); h.rotation.y = -a; g.add(h); flat(h, pl(L, w), RED, .4, .06); h.fill = flat(h, pl(L, w), 0xff1408, .5, .07); for (const s of [-1, 1]) flat(h, pl(L, .1, s * w / 2), 0xffffff, 1, .08); h.fill.scale.x = .01; return h; };
  function ribbon(g, z, w, c, o, y) {   // 미끄러지는 길 모양의 띠. setDrawRange로 지나간 만큼만 그린다
    const N = 40, P = [], I = []; for (let i = 0; i <= N; i++) { const p = skAt(z, i / N), a = skAt(z, Math.max(0, i / N - .02)), b = skAt(z, Math.min(1, i / N + .02)), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; for (const s of [-1, 1]) P.push((p.x - z.x - dy / l * w * s) / U, y, (p.y - z.y + dx / l * w * s) / U); if (i < N) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.renderOrder = y * 100; m.frustumCulled = false; g.add(m); return m; }
  let BM = null, FG = null, DM = null; const AX = new T.Vector3();
  function ballM() { if (!BM) { const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const x = p.getX(i) + p.getX(i + 1), y = p.getY(i) + p.getY(i + 1), v = Math.sin(x * 4 + y * 3) > .35 ? [.62, .82, 1] : [.95, .98, 1]; for (let k = 0; k < 3; k++) c.set(v, (i + k) * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); BM = [g, new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x24406a, flatShading: true })]; } const m = new T.Mesh(...BM); m.castShadow = true; m.userData.keep = 1; return m; }
  function flakeG() { if (FG) return FG; const S = []; for (let i = 0; i < 6; i++) for (const q of [new T.PlaneGeometry(.4, .085).translate(.2, 0, 0), new T.PlaneGeometry(.17, .07).translate(.085, 0, 0).rotateZ(.95).translate(.22, 0, 0), new T.PlaneGeometry(.17, .07).translate(.085, 0, 0).rotateZ(-.95).translate(.22, 0, 0)]) S.push(q.rotateZ(i * TAU / 6)); const P = []; for (const g of S) { const q = g.toNonIndexed(); P.push(...q.attributes.position.array); g.dispose(); q.dispose(); } FG = new T.BufferGeometry(); FG.setAttribute('position', new T.Float32BufferAttribute(P, 3)); return FG.rotateX(-PI / 2); }
  function danceM() { if (!DM) DM = [[new T.CircleGeometry(.44, 20).rotateX(-PI / 2), RED, .55, 6], [new T.RingGeometry(.4, .47, 20).rotateX(-PI / 2), 0xffffff, .9, 7], [flakeG(), 0x3f8fe0, 1, 11], [flakeG(), 0xffffff, 1, 12]].map(([g, c, o, q]) => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false }), 160); m.frustumCulled = false; m.renderOrder = q; m.userData.keep = 1; return m; }); return DM; }
  function add2(z, v, r) {   // 만들었으면 1
    const g = v.g, D = CFG.boss, a = Math.atan2(z.dy, z.dx);
    if (z.k === 'iSkate') { v.fr = ribbon(g, z, D.skate.r, 0x5fb4ff, .34, .035); v.pa = ribbon(g, z, 9, BLU, .8, .05); }
    else if (z.k === 'iVan') { v.ci = circ(g, r); v.wh = [0, 1, 2].map(i => { const h = new T.Group(), p = vanAt(z, i); h.position.set((p.x - z.x) / U, 0, (p.y - z.y) / U); g.add(h); h.ms = [0, 1, 2, 3].map(k => { const m = new T.Mesh(new T.TorusGeometry(.5 + k * .24, .075, 5, 26, 4.6), new T.MeshBasicMaterial({ color: k % 2 ? ICE : PALE, transparent: true, opacity: 0 })); m.rotation.x = PI / 2; m.position.y = .2 + k * .62; h.add(m); return m; }); return h; }); }
    else if (z.k === 'iTwin') ;
    else if (z.k === 'iShot' || z.k === 'iSlash') v.ln = lane(g, 0, 0, a, r, z.w / U);
    else if (z.k === 'iJail') v.ci = circ(g, r, 1);
    else if (z.k === 'iBall') { const S = D.sball; let l = 0; v.ln = ballWay(z).map(q => { l += q[4]; return lane(g, (q[0] - z.x) / U, (q[1] - z.y) / U, Math.atan2(q[3], q[2]), q[4] / U, 2 * (S.r0 + Math.min(S.r1, l * S.grow)) * .85 / U); }); g.add(v.m = ballM()); v.go = 0; }
    else if (z.k === 'iMirror') { const h = v.m = new T.Group(); g.add(h); flat(h, new T.CircleGeometry(2.75, 40, -D.mirror.back, D.mirror.back * 2), BLU, .32, .05); flat(h, new T.RingGeometry(2.68, 2.8, 40, 1, -D.mirror.back, D.mirror.back * 2), 0xffffff, .9, .06); v.pn = []; for (let i = -3; i <= 3; i++) { const e = new T.Group(); e.rotation.y = -i * .5; h.add(e); const c = new T.Mesh(new T.OctahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0x9fdcff, emissive: 0x3a78c0, transparent: true, opacity: .78, flatShading: true })); c.position.x = 2.15; c.add(new T.LineSegments(new T.EdgesGeometry(c.geometry), new T.LineBasicMaterial({ color: 0xffffff }))); e.add(c); v.pn.push(c); } }
    else if (z.k === 'iDance') { v.ci = circ(g, 1.6); v.da = 1; g.add(...danceM()); }
    else return 0; return 1;
  }
  function draw2(z, v, left, fk) {
    const e = -left, D = CFG.boss, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
    if (z.k === 'iSkate') { const T0 = skDur(z), n = e > 0 ? easeI(Math.min(1, e / T0)) : 0, i = Math.floor(n * 40), k = Math.floor(cl(fk * 1.25) * 40); v.pa.geometry.setDrawRange(i * 6, Math.max(0, k - i) * 6); v.fr.geometry.setDrawRange(0, i * 6); v.fr.material.opacity = .34 * cl(T0 + D.skate.hold - e); }
    else if (z.k === 'iVan') { const q = z.t0 - left; v.ci.visible = q > 1.1 && left > 0; v.ci.fill.scale.setScalar(cl((q - 1.1) / .85, .01)); v.wh.forEach((h, i) => { const o = cl((q - .4) * 3) * (i ? cl(1.35 - q, 0, .4) / .4 : left > 0 ? 1 : 0); h.visible = o > .01; h.ms.forEach((m, k) => { m.material.opacity = o * .85; m.rotation.z = q * (7 - k) + k; }); }); }
    else if (z.k === 'iShot' || z.k === 'iSlash') { v.ln.fill.scale.x = fk; v.ln.visible = left > 0; }
    else if (z.k === 'iJail') {
      v.ci.visible = left > 0; v.ci.fill.scale.setScalar(fk); if (!jailOn(z)) return;
      if (!v.m) { v.bl = circ(v.g, D.jail.br / U); const m = v.m = new T.Mesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xa8dcff, emissive: 0x2a5f9a, transparent: true, opacity: .55, flatShading: true })); m.scale.set(1.15, 1.55, 1.15); m.position.y = 1.15; m.castShadow = true; m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0xf2fbff }))); v.g.add(m); v.px = z.x; v.py = z.y; }
      const h = HV[z.w], x = h ? h.x : z.x, y = h ? h.y : z.y; v.g.position.set(X(x), 0, Z(y)); v.bl.position.set((z.dx - x) / U, 0, (z.dy - y) / U); v.bl.fill.scale.setScalar(cl(e / D.jail.on, .01)); v.m.rotation.y += Math.hypot(x - v.px, y - v.py) * .01; v.px = x; v.py = y;
    } else if (z.k === 'iBall') {
      const q = ballAt(z, Math.max(0, e)), L = ballWay(z), go = Math.max(0, e) * D.sball.v, r = q.r / U * (e < 0 ? cl(fk * 1.4, .05) : 1); let l = go; for (let k = 0; k < q.k && k < 3; k++) l -= L[k][4]; v.m.visible = !q.end; v.m.scale.setScalar(r); v.m.position.set((q.x - z.x) / U, r, (q.y - z.y) / U); v.m.rotateOnWorldAxis(AX.set(q.n, 0, -q.c), (go - v.go) / q.r); v.go = go;
      v.ln.forEach((n, k) => { n.visible = !q.end && (k === q.k || k === q.k + 1 && l / L[q.k][4] > .6); n.fill.scale.x = k === q.k && e > 0 ? cl(l / L[k][4] + .1, .01) : .01; });
      if (e > 0 && !q.end && rnd() < .25) emit(X(q.x), .2, Z(q.y), 'ice', 1, 1.3, 1.5, PALE);
    } else if (z.k === 'iMirror') { if (B) v.g.position.set(B.g.position.x, 0, B.g.position.z); v.m.rotation.y = -Math.atan2(z.dy, z.dx); const q = z.t0 - left, u = cl(q / .4, .01); v.pn.forEach((c, i) => { c.scale.set(.13, (1.35 - Math.abs(i - 3) * .1) * u, .5); c.position.y = 1.45 + Math.sin(q * 2 + i) * .05; c.visible = !(z.w && i % 4 < z.w - 1 && i !== 3); }); }
    else if (z.k === 'iDance') { v.ci.visible = left > 0; v.ci.fill.scale.setScalar(fk); const F = e > 0 ? danceF(z, e).slice(0, 160) : []; DM.forEach((m, k) => { m.count = F.length; F.forEach((f, i) => { D3.position.set((f.x - z.x) / U, k < 2 ? .06 + k * .01 : .78, (f.y - z.y) / U); D3.rotation.set(k < 2 ? 0 : .5, k < 2 ? 0 : f.g * 3, 0); D3.scale.setScalar(Math.min(1, f.g / .25 + .2) * (k === 2 ? 1.28 : 1)); D3.updateMatrix(); m.setMatrixAt(i, D3.matrix); }); m.instanceMatrix.needsUpdate = true; }); }
  }
  // 분신: 공주와 같은 모양에 조금 더 파랗고 눈이 안 날린다 (render.js mkMinion이 부른다)
  const TM = new Map(), tint = m => { if (!TM.has(m)) { const q = m.clone(); q.color.multiply(new T.Color(.94, .98, 1.03)); TM.set(m, q); } return TM.get(m); };
  function clone(m0) {
    if (!P) dress(); const g = new T.Group(), r = root.clone(true), I = {}; r.position.y = .32; r.rotation.set(0, 0, 0); r.scale.setScalar(1.12); r.visible = true; r.traverse(o => { if (o.isMesh) { o.material = tint(o.material); o.userData.keep = 1; } }); g.add(r); for (const n in P) I[n] = r.children[root.children.indexOf(P[n])];
    g.userData.tick = (v, m) => { if (v && v.lab) v.lab.style.visibility = 'hidden'; m = m || m0; const s = Game.s, z = s && s.zn.find(q => q.k === 'iShot' && Math.hypot(q.x - m.x, q.y - m.y) < 12), h = !z && s && s.p.filter(p => p.hp > 0).sort((a, b) => dist(a, m) - dist(b, m))[0], a = z ? Math.atan2(z.dy, z.dx) : h ? Math.atan2(h.y - m.y, h.x - m.x) : 0, q = POSE.up, k = .15; g.rotation.y += angD(PI / 2 - a - g.rotation.y) * .2; for (const [n, i, j] of [['armR', 0, 1], ['armL', 2, 3]]) if (I[n]) { I[n].rotation.x += (q[i] - I[n].rotation.x) * k; I[n].rotation.z += (q[j] - I[n].rotation.z) * k; } r.position.y = .32 + q[5] + Math.sin(performance.now() / 1000 * 1.8) * .1; };
    return g;
  }
  function add(z, v, r) {
    if (add2(z, v, r)) return;
    const a0 = Math.atan2(z.dy, z.dx), g = v.g;
    if (z.k === 'iSpear' || z.k === 'iHole') {
      const h = v.nw = new T.Group(); g.add(h); flat(h, new T.CircleGeometry(r, 40), RED, .42, .06); v.fill = flat(h, new T.CircleGeometry(r, 40), 0xff1408, .5, .07); flat(h, new T.RingGeometry(r - .07, r + .06, 48), 0xffffff, 1, .08);
      if (z.k === 'iSpear') { v.sp = new T.Mesh(spikeG, new T.MeshBasicMaterial({ vertexColors: true })); v.sp.userData.keep = 1; v.sp.rotation.x = PI; g.add(v.sp); }
      else {   // 금이 가다가 깨진 구멍
        const c = v.cr = new T.Group(); h.add(c); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rnd() * .5, m = flat(c, new T.PlaneGeometry(r * (.6 + rnd() * .35), .07).translate(r * .42, 0, 0), 0x17356e, .85, .085); m.rotation.z = a; }
        const s = new T.Shape(), R1 = CFG.boss.hole.hr / U, n = 14; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = R1 * (.9 + rnd() * .2); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
        v.h = new T.Group(); g.add(v.h); flat(v.h, new T.ShapeGeometry(s), 0xeefaff, 1, .03); flat(v.h, new T.ShapeGeometry(s), 0x16407e, 1, .035).scale.setScalar(.9); v.w2 = flat(v.h, new T.ShapeGeometry(s), 0x2c66b8, 1, .04); v.w2.scale.setScalar(.66); v.h.visible = false;
      }
    } else if (z.k === 'iSpike') {
      const S = CFG.boss.spike, w = S.w / U; v.fl = [];
      for (let i = 0; i < S.n; i++) { const h = new T.Group(); h.rotation.y = -(a0 + i * TAU / S.n); g.add(h); const pl = (a, b, y) => new T.PlaneGeometry(a, b).translate(a / 2, y, 0); flat(h, pl(r, w, 0), RED, .42, .06); v.fl.push(flat(h, pl(r, w, 0), 0xff1408, .5, .07)); for (const s of [-1, 1]) flat(h, pl(r, .1, s * w / 2), 0xffffff, 1, .08); }
    } else {
      const w = CFG.boss.snow.ang, a = -a0 - w; flat(g, new T.CircleGeometry(r, 40, a, w * 2), BLU, .4, .06); v.fill = flat(g, new T.CircleGeometry(r, 40, a, w * 2), 0x1d6fe0, .45, .07); flat(g, new T.RingGeometry(r - .08, r + .05, 40, 1, a, w * 2), 0xffffff, 1, .08);
      for (const s of [0, 1]) flat(g, new T.PlaneGeometry(r, .12).translate(r / 2, 0, 0), 0xffffff, 1, .08).rotation.z = a + s * w * 2;
    }
  }
  function draw(z, v, left, fk) {
    if (!z.at) { const n = performance.now(); if (v.zt !== z.t) { v.zt = z.t; v.za = n; } left -= Math.min(.033, (n - v.za) / 1000); }   // 방장 화면도 규칙 한 칸 사이를 이어 그린다
    draw2(z, v, left, fk);
    if (v.sp) { const k = Math.min(1, Math.max(0, left / .45)); v.sp.position.y = 2.2 + k * 9; v.sp.visible = left < .45 && left > 0; }
    if (v.cr) v.cr.children.forEach((m, i) => { m.scale.x = Math.min(1, Math.max(.01, fk * 1.5 - i * .06)); });
    if (v.h) { const on = left <= 0, H = CFG.boss.hole, e = Math.max(0, H.on + left); v.nw.visible = !on; v.h.visible = on; if (on) { v.h.scale.setScalar(Math.min(1, -left / .12 + .3) * Math.min(1, e / .5 + .001)); v.w2.position.x = Math.sin(-left * 1.4) * .06; } }
  }
  // ---- 떨어진 순간 ----
  const SM = () => new T.MeshBasicMaterial({ vertexColors: true });
  function spikes(L, life = .85) {   // L: [x, z, 크기, 늦게] 한 번에 그린다
    if (!L.length || !rd) return; const m = new T.InstancedMesh(spikeG, SM(), L.length), R = L.map(() => rnd() * TAU); m.frustumCulled = false; m.userData.keep = 1;
    addFx(m, life + .3, (f, k) => { const t = k * (life + .3); L.forEach(([x, z, s, d = 0], i) => { const u = t - d, e = u <= 0 ? .001 : u < .1 ? u / .1 : t > life ? Math.max(.001, 1 - (t - life) / .3) : 1; D3.position.set(x, 0, z); D3.rotation.set(0, R[i], 0); D3.scale.set(s, s * e, s); D3.updateMatrix(); m.setMatrixAt(i, D3.matrix); }); m.instanceMatrix.needsUpdate = true; });
  }
  function ev(e, k) {   // 처리했으면 1
    if (e.w !== 'hit' || !k || k[0] !== 'i') return 0; const x = X(e.x), z = Z(e.y), r = e.r / U, a = Math.atan2(e.dy || 0, e.dx || 1);
    if (k === 'iSpear') { spikes([[x, z, r * .95]], .7); Boss71.shock(x, z, r * 1.1, ICE, .3); emit(x, .4, z, 'ice', 6, 3.2, 3.4, PALE); shake = Math.max(shake, .12); snd('ice', { v: .5, gap: 60, x: e.x, y: e.y }); }
    else if (k === 'iSpike') { const S = CFG.boss.spike, L = []; for (let i = 0; i < S.n; i++) for (let q = 2; q < CFG.boss.r / U - .3; q += 1.35) L.push([Math.cos(a + i * TAU / S.n) * q, Math.sin(a + i * TAU / S.n) * q, .72 + q * .02, (q - 2) * .02]); spikes(L, .6); shake = Math.max(shake, .3); Boss71.shock(0, 0, 3, ICE, .35); snd('ice', { v: 1, gap: 60 }); }
    else if (k === 'iHole') { Boss71.shock(x, z, r * 1.1, ICE, .4); emit(x, .3, z, 'ice', 18, 4.4, 5, PALE); shake = Math.max(shake, .35); snd('ice', { v: 1, gap: 60, x: e.x, y: e.y }); sfx('hit-heavy', .7); }
    else if (k === 'iShot' || k === 'iSlash') { const L = [], n = Math.max(1, Math.round(r / 1.1)), c = Math.cos(a), q = Math.sin(a); for (let i = 1; i <= n; i++) L.push([x + c * r * i / n, z + q * r * i / n, .8, i * .012]); spikes(L, .5); shake = Math.max(shake, .22); snd(k === 'iSlash' ? 'move' : 'ice', { v: 1, gap: 60, x: e.x, y: e.y }); }
    else if (k === 'iVan') { Boss71.shock(x, z, 2.6, ICE, .4); emit(x, .6, z, 'ice', 24, 3.4, 3.4, PALE); shake = Math.max(shake, .25); snd('ice', { v: 1, gap: 60, x: e.x, y: e.y }); }
    else if (k === 'iJail') { Boss71.shock(x, z, 1.9, ICE, .35); emit(x, .8, z, 'ice', 18, 3.4, 3.4, PALE); snd('ice', { v: 1, gap: 60, x: e.x, y: e.y }); }
    else if (k !== 'iSnow') snd(k === 'iMirror' || k === 'iTwin' ? 'ice' : 'move', { v: .8, gap: 60, x: e.x, y: e.y });
    else { const w = CFG.boss.snow.ang; for (let i = 0; i < 22; i++) later(() => { const q = a + (rnd() * 2 - 1) * w, d = 1.6 + rnd() * (r - 2); emit(Math.cos(q) * d, .5 + rnd() * 1.4, Math.sin(q) * d, 'ice', 2, 2.4, 1.2, PALE); }, i * .02 + .001); snd('move', { v: .9, gap: 60 }); }
    return 1;
  }
  function fx(e) {   // 새 공격의 알림. 처리했으면 1
    const x = X(e.x || 0), z = Z(e.y || 0), puff = (n, y = .8) => emit(x, y, z, 'ice', n, 3.4, 3.4, PALE), ice = v => snd('ice', { v, gap: 60, x: e.x, y: e.y }), w = e.w;
    if (w === 'cast' && BACT[e.c] === 'van') { if (B) emit(B.g.position.x, 1.6, B.g.position.z, 'ice', 26, 3.4, 3.4, PALE); snd('move', { v: .9, gap: 60 }); return 1; }
    if (w === 'shard') { puff(20, 1.4); spikes([[x, z, .8]], .3); ice(.8); }
    else if (w === 'ice') { puff(20, 1); ice(1); }
    else if (w === 'shove') { puff(8, .5); snd('hit2', { v: .8, gap: 60, x: e.x, y: e.y }); }
    else if (w === 'free2') { puff(26, 1); spikes([[x, z, .7]], .35); ice(1); if (e.ok) { Boss71.shock(x, z, 3.2, ICE, .4); shake = Math.max(shake, .6); sfx('hit-heavy', 1); } }
    else if (w === 'blast') { const r = CFG.boss.jail.br / U; spikes([0, 1, 2, 3, 4, 5, 6].map(i => i ? [x + Math.cos(i) * r * .65, z + Math.sin(i) * r * .65, .8] : [x, z, 1.1]), .6); Boss71.shock(x, z, r * 1.1, ICE, .4); shake = Math.max(shake, .4); ice(1); }
    else if (w === 'wall') { Boss71.shock(x, z, 1.8, ICE, .3); puff(e.ok ? 24 : 10, .7); shake = Math.max(shake, .2); snd('hit2', { v: .7, gap: 60, x: e.x, y: e.y }); if (e.ok) ice(1); }
    else if (w === 'mir') { stars(x, 1.6, z, 8, [ICE, 0xffffff], 4, 3, .35); ice(.6); }
    else if (w === 'crack') { puff(34, 1.8); Boss71.shock(x, z, 3.4, ICE, .4); shake = Math.max(shake, .5); sfx('hit-heavy', .9); ice(1); }
    else return 0; return 1;
  }
  function move(s, dt) {   // 공주를 규칙의 자리로 옮기고, 사라지는 동안 작게 한다
    const g = B && B.g.position, b = s.m.find(m => m.ty === 'L'); if (!g || !b) return; const v = s.zn.find(z => z.k === 'iVan'), left = v ? v.at ? v.t - (performance.now() - v.at) / 1000 : v.t : 0, G = CFG.boss.van.gone, x0 = g.x, z0 = g.z, far = Math.hypot(X(b.x) - g.x, Z(b.y) - g.z), k = far > 6 || v && left <= G && left > 0 ? 1 : Math.min(1, dt * 22);
    g.x += (X(b.x) - g.x) * k; g.z += (Z(b.y) - g.z) * k; spd += (Math.hypot(g.x - x0, g.z - z0) / Math.max(dt, .004) * (k < 1 ? 1 : 0) - spd) * Math.min(1, dt * 20);
    sc = v && left > 0 ? left > G ? Math.max(.001, (left - G) / (v.t0 - G)) : .001 : Math.min(1, sc + dt * 5);
    if (spd > 2 && rnd() < dt * 40) emit(g.x, .15, g.z, 'ice', 1, 1.6, 1.4, PALE);
  }
  let pt = 0;
  function step(s, dt) {   // 물결 · 미끄러지는 발밑의 눈가루
    if (sea) { sea.offset.x += dt * .004; sea.offset.y += dt * .003; } if (s) move(s, dt); else { sc = 1; if (B) B.g.position.x = B.g.position.z = 0; } if (!s || (pt += dt) < .07) return; pt = 0;
    for (let i = 0; i < SEATS; i++) { const p = i === Game.me && Game.role === 'guest' && Game.pred || s.p[i], h = HV[i]; if (h && p.hp > 0 && Math.hypot(p.glx || 0, p.gly || 0) > 100 && !onSnow(p.x, p.y)) emit(X(h.x), .08, Z(h.y), 'ice', 1, .8, .7, PALE); }
  }
  return { load, world, show(on) { if (arena) arena.visible = on; }, pose, undress, add, draw, ev, fx, clone, step, get on() { return st === 2; } };
})();
