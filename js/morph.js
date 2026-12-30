// 동물 변신의 모습 (시안 129, v94. 20초·동물 스킬 셋). 규칙은 rules.js "변신". 모델은 models/set/leopard·bear·hawk.glb (뼈대, 시안 134)이고 못 받으면 morph.glb·morph2.glb 조각, 여기서 조각을 움직인다. 못 받으면 간단한 모양
const MorphE = (() => {
  const no = () => { }; if (!T3) return { ev: no, frame: no, clear: no };
  const T = T3, { tn, cl, eo, bk, keep } = Fx44.kit, TAU = PI * 2, C1 = ['', 0xffb52e, 0xff9a4a, 0xffe0a0], DK = ['', 0x3b1f2a, 0x4a2414, 0x4a2818];
  // ---- 모델 ----
  const GH = new T.MeshBasicMaterial({ vertexColors: true, color: 0x9a86c8, transparent: true, opacity: .42, depthWrite: false }); GH.userData.keep = 1;
  // ---- 새 모델(models/set/leopard·bear·hawk·avatar.glb, 키로 나눈 크기): 뼈를 아래 조각들의 각도에 맞춘다. 못 받으면 예전 조각(morph·morph2.glb) ----
  const AS = {}, AK = {}, FN = ['', 'leopard', 'bear', 'hawk', 'avatar'], US = [0, 2.05, 2.35, 2, 2.2], NG = new T.MeshBasicMaterial({ color: 0x9a86c8, transparent: true, opacity: .42, depthWrite: false }); NG.userData.keep = 1;
  // 화신 조각 [이름, 뼈, 자리, 크기, 예전 조각의 범위(몸에 맞추는 자)]
  const AP = [['a_chest', 'joint_body', [0, 0, 0], 1, [-.56, -.03, -.62, .56, 1.03, .63]], ['a_helm', 'joint_head', [0, 1.62, 0], .6, [-1.56, -.1, -1.07, 1.56, 1.16, 1.09]], ['a_shl', 'joint_shL', [.6, .95, 0], .37, [-.7, -.35, -.94, 1.18, 1.39, .94]], ['a_shr', 'joint_shR', [-.6, .95, 0], .37, [-1.18, -.35, -.94, .7, 1.39, .94]], ['a_arm', 'joint_armL', [1.2, .42, 0], .24, [-1.37, -.58, -1.3, 1.37, .6, 1.3]]];
  function cut(r) {   // 화신: 뼈마다 조각을 떼어 제자리(뼈가 0)로
    r.updateMatrixWorld(true); const v = new T.Vector3(), out = {}; let map = null;
    r.traverse(m => {
      if (!m.isSkinnedMesh) return; const s = m.geometry, si = s.attributes.skinIndex, sw = s.attributes.skinWeight, N = m.skeleton.bones, ix = s.index, gl = m.name === 'glow'; if (m.material.map) { map = m.material.map; map.colorSpace = T.NoColorSpace; map.needsUpdate = true; }
      const bn = i => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = sw.getComponent(i, k); if (q > w) { w = q; b = si.getComponent(i, k); } } return N[b].name; };
      for (const [n, b, o, k, B] of AP) {
        const I = []; for (let i = 0; i < ix.count; i += 3) if (bn(ix.getX(i)) === b) I.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); if (!I.length) continue;
        const u = [...new Set(I)], at = new Map(u.map((q, i) => [q, i])), g = new T.BufferGeometry(), P = new Float32Array(u.length * 3); u.forEach((q, i) => { m.getVertexPosition(q, v); P[i * 3] = (v.x * US[4] - o[0]) / k; P[i * 3 + 1] = (v.y * US[4] - o[1]) / k; P[i * 3 + 2] = (v.z * US[4] - o[2]) / k; });
        const pick = (a, c) => { const d = new Float32Array(u.length * c); u.forEach((q, i) => { for (let j = 0; j < c; j++) d[i * c + j] = a.getComponent(q, j); }); return new T.BufferAttribute(d, c); };
        g.setAttribute('position', new T.BufferAttribute(P, 3)); if (s.attributes.normal) g.setAttribute('normal', pick(s.attributes.normal, 3)); if (s.attributes.uv) g.setAttribute('uv', pick(s.attributes.uv, 2)); if (s.attributes.color) g.setAttribute('color', pick(s.attributes.color, 3)); g.setIndex(I.map(q => at.get(q)));
        g.boundingBox = new T.Box3(new T.Vector3(B[0], B[1], B[2]), new T.Vector3(B[3], B[4], B[5])); out[n + (gl ? 'glow' : '')] = g;
      }
    });
    if (!AP.every(q => out[q[0]])) throw new Error('화신 조각이 모자라요'); Object.assign(M, out); M.map = map;
  }
  function ask(k) {
    if (AK[k]) return; AK[k] = 1; if (!window.GLTF || /[?&]nomodel/.test(location.search)) return old();
    new GLTF.GLTFLoader().load(`models/set/${FN[k]}.glb?v=100`, g => {
      try {
        if (k === 4) { cut(g.scene); return; }
        const body = g.scene.getObjectByName('body'); if (!body || !body.isSkinnedMesh) throw new Error('몸이 없어요');
        g.scene.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (o === body) { const t = o.material.map; if (t) { t.colorSpace = T.NoColorSpace; t.needsUpdate = true; } o.material = new T.MeshLambertMaterial({ color: 0xe4e4e4, map: t, vertexColors: !t, side: T.DoubleSide, shadowSide: T.FrontSide }); o.castShadow = true; } else o.material = o.name === 'glow' ? FLAT : LIT; o.material.userData.keep = 1; });
        AS[k] = g.scene; for (let i = 0; i < SEATS; i++) if (V[i].g && V[i].mf === k) drop(i);
      } catch (e) { console.warn('변신 모델이 이상해요', e); old(); }
    }, undefined, e => { console.warn('변신 모델을 못 불러왔어요', FN[k], e); old(); });
  }
  const GN = {}, ng = t => GN[t ? t.uuid : 0] ||= Object.assign(NG.clone(), { map: t || null, userData: { keep: 1 } });   // 숨은 표범: 보랏빛으로 비친다
  function load(s) { if (s && s.p) for (const p of s.p) for (const x of p && p.sk || []) { const c = SK[x.id]; if (c && c.mf) ask(c.mf); if (x.id === 'giant') ask(4); } }
  const JN = [['body', 'rear'], ['head', 'head'], ['jaw', 'jaw'], ['foreL', 'fl'], ['foreR', 'fr'], ['hindL', 'hl'], ['hindR', 'hr'], ['wingL', 'wl'], ['wingR', 'wr'], ['tipL', 'vl'], ['tipR', 'vr'], ['legL', 'hl'], ['legR', 'hr']];
  function skin(o, i) {
    const m = GLTF.SkU.clone(AS[o.kind]), K = {}; m.scale.setScalar(US[o.kind]); o.g.add(m); m.traverse(q => { if (q.isBone) K[q.name.replace('joint_', '')] = q; else if (q.isSkinnedMesh) { (o.sks ||= []).push(q); if (q.name === 'clear') q.material = new T.MeshLambertMaterial({ color: teamCol(i), vertexColors: true, side: T.DoubleSide }); } });
    const L = JN.filter(([a, b]) => K[a] && o[b]).map(([a, b]) => [K[a], o[b]]); o.tail.forEach((q, j) => { if (K['t' + j]) L.push([K['t' + j], q]); });
    o.sync = run => {
      for (const [b, q] of L) b.quaternion.copy(q.quaternion); if (K.body) K.body.position.y = o.rear.position.y / US[o.kind];
      for (const s of ['L', 'R']) { if (K['paw' + s]) K['paw' + s].rotation.x = .55 * Math.max(0, -K['fore' + s].rotation.x) + .12 * run; if (K['foot' + s]) K['foot' + s].rotation.x = .5 * Math.max(0, K['hind' + s].rotation.x); }
    };
  }
  const M = {}, LIT = new T.MeshLambertMaterial({ color: 0xe8e8e8, vertexColors: true }), FLAT = new T.MeshBasicMaterial({ vertexColors: true }); LIT.userData.keep = FLAT.userData.keep = 1; let asked = 0;
  function old() { if (asked || !window.GLTF) return; asked = 1; for (const f of ['morph', 'morph2']) new GLTF.GLTFLoader().loadAsync(`models/set/${f}.glb?v=` + (window.GAMEV || 0)).then(g => { g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (!m.isMesh) return; const s = m.geometry, p = s.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3(), q = new T.BufferGeometry(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3); q.setAttribute('position', new T.BufferAttribute(a, 3)); if (s.attributes.normal) q.setAttribute('normal', s.attributes.normal); q.setAttribute('color', s.attributes.color); q.setIndex(s.index); M[m.name] = q; }); for (let i = 0; i < SEATS; i++) if (V[i].g) drop(i); }).catch(e => console.warn('변신 모델을 못 불러왔어요', e)); }
  const P = ['', { k: 'l', sc: .98, hip: .98, head: [0, 1.36, .95], jaw: [0, -.06, .35], fx: .24, fz: .6, hx: .24, hz: -.68, top: 2.25 }, { k: 'b', sc: 1.02, hip: 1.05, head: [0, 1.5, 1.02], jaw: [0, -.18, .4], fx: .4, fz: .62, hx: .36, hz: -.66, top: 2.7 }, { k: 'h', sc: 1.12, hip: 1.2, head: [0, 1.36, .42], jaw: [0, 0, 0], fx: 0, fz: 0, hx: .13, hz: 0, top: 2.3 }];
  let NW = 0; function piece(n, mat = LIT) { const g = new T.Group(); if (!NW && M[n]) { const m = new T.Mesh(M[n], mat); m.castShadow = true; g.add(m); if (M[n + 'glow']) g.add(new T.Mesh(M[n + 'glow'], FLAT)); } return g; }
  function build(kind, i) {   // root > rear(뒷다리 엉덩이를 축으로 일어섬) > body·head·fore, 뒷다리는 땅에 남는다
    NW = AS[kind] ? 1 : 0; const D = P[kind], k = D.k, g = new T.Group(), rear = new T.Group(), off = new T.Group(), o = { g, rear, off, D, kind }, at = (q, x, y, z, p = off) => { q.position.set(x, y, z); p.add(q); return q; }; g.scale.setScalar(D.sc);
    const sh = new T.Mesh(keep('mf0', () => new T.CircleGeometry(1, 24).rotateX(-PI / 2)), new T.MeshBasicMaterial({ color: 0x14280e, transparent: true, opacity: .3, depthWrite: false })); sh.position.y = .02; sh.scale.set(kind === 1 ? .62 : .95, 1, kind === 1 ? 1.25 : 1.35); g.add(sh);
    const rg = new T.Mesh(new T.RingGeometry(1.2, 1.36, 48), new T.MeshBasicMaterial({ color: teamCol(i), transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide })); rg.rotation.set(-PI / 2, 0, 0); rg.position.y = .045; o.ring = rg; scene.add(rg);   // 발밑 고리: 편 색, 남은 시간만큼
    o.sh = sh; if (kind === 3) { const mk = new T.Mesh(new T.RingGeometry(.94, 1, 48), new T.MeshBasicMaterial({ color: teamCol(i), transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })); mk.rotation.x = -PI / 2; mk.scale.setScalar(SK.eagle.sk[0].r / U); mk.visible = false; o.mark = mk; scene.add(mk); sh.scale.set(.8, 1, .8); }   // 내려찍을 자리
    rear.position.set(0, D.hip, D.hz); off.position.set(0, -D.hip, -D.hz); rear.add(off); g.add(rear);
    if (kind === 3) {   // 매: 몸 하나에 머리·날개 두 마디씩·다리·목도리
      const has = NW || M.h_body, ball = (r, c) => { const q = new T.Group(); q.add(tn(new T.SphereGeometry(r, 12, 9), c, 0, 0, 0, .04)); return q; }, pc = (n, r, c) => has ? piece(n) : ball(r, c); at(pc('h_body', .38, 0x7a4526), 0, D.hip, 0); o.head = at(pc('h_head', .28, 0xfff4de), ...D.head); o.jaw = new T.Group(); if (has) o.scf = at(piece('h_scf', new T.MeshLambertMaterial({ color: teamCol(i), vertexColors: true })), 0, D.hip, 0);
      o.wl = at(pc('h_wil', .2, 0xa9673a), .2, D.hip + .14, .12); o.wr = at(pc('h_wir', .2, 0xa9673a), -.2, D.hip + .14, .12); o.vl = at(pc('h_wol', .18, 0x4a2818), .72, .04, .03, o.wl); o.vr = at(pc('h_wor', .18, 0x4a2818), -.72, .04, .03, o.wr);
      o.hl = at(piece('h_leg'), .13, D.hip - .2, -.12); o.hr = at(piece('h_leg'), -.13, D.hip - .2, -.12); o.fl = new T.Group(); o.fr = new T.Group(); o.tail = [];
    } else if (NW || M[k + '_body']) {
      at(piece(k + '_body'), 0, 0, 0); o.head = at(piece(k + '_head'), ...D.head); o.jaw = at(piece(k + '_jaw'), ...D.jaw, o.head); o.scf = at(piece(k + '_scf', new T.MeshLambertMaterial({ color: teamCol(i), vertexColors: true })), 0, 0, 0);
      o.fl = at(piece(k + '_fore'), D.fx, D.hip, D.fz); o.fr = at(piece(k + '_fore'), -D.fx, D.hip, D.fz); o.hl = at(piece(k + '_hind'), D.hx, D.hip, D.hz, g); o.hr = at(piece(k + '_hind'), -D.hx, D.hip, D.hz, g); o.tail = [];
      if (kind === 1) { let p = off; [[0, 1.08, -1.1], [0, 0, -.45], [0, 0, -.45]].forEach((q, j) => { p = at(piece('l_t' + j), ...q, p); o.tail.push(p); }); }
    } else { const c = kind === 1 ? 0xf0a23a : 0x8a4f2c, b = tn(new T.SphereGeometry(1, 14, 10), c, 0, D.hip, 0, .05), h = tn(new T.SphereGeometry(1, 14, 10), c, 0, 0, .25, .05), leg = () => { const q = new T.Group(); q.add(tn(new T.CylinderGeometry(.14, .14, D.hip, 8).translate(0, -D.hip / 2, 0), c, 0, 0, 0, .04)); return q; }; b.scale.set(kind * .22 + .2, kind * .2 + .22, .95); h.scale.setScalar(kind * .05 + .4); off.add(b); o.head = at(new T.Group(), ...D.head); o.head.add(h); o.jaw = new T.Group(); o.fl = at(leg(), D.fx, D.hip, D.fz); o.fr = at(leg(), -D.fx, D.hip, D.fz); o.hl = at(leg(), D.hx, D.hip, D.hz, g); o.hr = at(leg(), -D.hx, D.hip, D.hz, g); o.tail = []; }
    if (NW) skin(o, i); scene.add(g); return o;
  }
  const V = seats(() => ({ mf: 0, g: null, kids: null, ph: 0, at: 9, side: 1, gap: 1.4, jt: 9, hurt: 0, px: 0, pz: 0, sp: 0, b: 0, face: 0, bt: 9, rt: 9, rL: .3, wt: 9, hid: 0, pot: null, hy: 0, ft: 9, dv: 9, fn: 9, gu: 9, air: 0 }));
  function drop(i) { const v = V[i]; if (v.g) { const o = v.g; scene.remove(o.g, o.ring); if (o.sks) for (const q of o.sks) { q.skeleton.dispose(); if (q.name === 'clear') q.material.dispose(); } o.ring.geometry.dispose(); o.ring.material.dispose(); if (o.mark) { scene.remove(o.mark); o.mark.geometry.dispose(); o.mark.material.dispose(); } v.g = null; } if (v.kids) { for (const [q, on] of v.kids) q.visible = on; v.kids = null; v.hg = null; } }
  function pot() {   // 꿀단지: 앞발로 안고 먹는다
    const g = new T.Group(), c = 0xc9793a; g.add(tn(new T.SphereGeometry(.3, 14, 10).scale(1, .92, 1), c, 0, 0, 0, .04), tn(new T.CylinderGeometry(.21, .24, .14, 14), 0xe39a52, 0, .27, 0, .035), tn(new T.CylinderGeometry(.17, .17, .05, 14), 0xffc22e, 0, .345, 0, .01)); const d = tn(new T.SphereGeometry(.09, 8, 6).scale(.8, 1.7, .8), 0xffc22e, .12, .2, .2, .012); g.add(d); return g;
  }
  // ---- 할퀸 자국: 가늘어지는 초승달 셋을 앞에서 휘두른다 ----
  const FX = [];
  function strip(r, w, a) { const n = 18, p = [], ix = []; for (let k = 0; k <= n; k++) { const u = k / n, t = -a + 2 * a * u, q = w * Math.sin(PI * Math.pow(u, .7)) + .004; p.push(Math.sin(t) * (r - q), 0, Math.cos(t) * (r - q), Math.sin(t) * (r + q * .6), 0, Math.cos(t) * (r + q * .6)); if (k < n) { const j = k * 2; ix.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g; }
  function rake(x, y, z, face, R, kind, side, tilt, big) {
    if (FX.length > 60) return; const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(0, face, 0); const f = new T.Group(); f.rotation.z = tilt * side; f.scale.x = side; g.add(f);
    for (let j = 0; j < (big ? 4 : 3); j++) for (const d of [1, 0]) { const m = new T.Mesh(strip(R * (.72 + .2 * j), (big ? .11 : .075) * (d ? 1.75 : 1), big ? 1.15 : .95), new T.MeshBasicMaterial({ color: d ? DK[kind] : j % 2 ? 0xffe6a8 : C1[kind], transparent: true, opacity: d ? .75 : 1, side: T.DoubleSide, depthWrite: false })); m.position.y = (d ? -.012 : 0) + j * .05; m.renderOrder = 12 + (d ? 0 : 1); m.userData.j = j; m.userData.o = d ? .75 : 1; f.add(m); }
    scene.add(g); FX.push({ g, t: 0, L: big ? .38 : .26, up: k => f.children.forEach(m => { const u = cl(k * 2.4 - m.userData.j * .12), e = cl((k - .4) / .6); m.geometry.setDrawRange(6 * Math.floor(18 * eo(e)), 6 * Math.max(0, Math.ceil(18 * eo(u)) - Math.floor(18 * eo(e)))); m.material.opacity = m.userData.o * (1 - e * e); }) });
  }
  function swirl(x, z, kind, out) {   // 변신 순간: 땅에서 발톱 자국 여섯이 몸으로 감겨 올라온다. 풀릴 때는 밖으로 풀린다
    const g = new T.Group(); g.position.set(x, 0, z); for (let j = 0; j < 6; j++) for (const d of [1, 0]) { const m = new T.Mesh(strip(1, d ? .15 : .09, .62), new T.MeshBasicMaterial({ color: d ? DK[kind] : j % 2 ? C1[kind] : 0xffe6a8, transparent: true, side: T.DoubleSide, depthWrite: false })); m.userData = { a: j / 6 * TAU, d, j }; g.add(m); } scene.add(g);
    FX.push({ g, t: 0, L: out ? .35 : .5, up: k => g.children.forEach(m => { const u = m.userData, q = out ? eo(k) : 1 - eo(k), R = .55 + 1.5 * q; m.rotation.set(.5 - .3 * q, u.a + (out ? -1 : 1) * eo(k) * 3.4, 0, 'YXZ'); m.scale.set(R, 1, R); m.position.y = (.15 + (1 - q) * (1.7 - .22 * (u.j % 3))) - (u.d ? .02 : 0); m.material.opacity = (u.d ? .7 : 1) * (k > .65 ? (1 - k) / .35 : 1); }) });
  }
  const kill = q => { scene.remove(q.g); q.g.traverse(o => { if (o.isMesh) { if (!q.sh) o.geometry.dispose(); o.material.dispose(); } }); };
  function crack(x, z, R) {   // 곰이 땅을 짚는다: 갈라진 금
    const g = new T.Group(); g.position.set(x, .05, z); const n = 9; for (let j = 0; j < n; j++) { const a = j / n * TAU + rnd() * .4, L = R * (.7 + rnd() * .5), p = []; let r = .25, b = a; const ix = []; for (let k = 0; k <= 4; k++) { const w = .085 * (1 - k / 4) + .004, c = Math.cos(b), s = Math.sin(b); p.push(c * r - s * w, 0, s * r + c * w, c * r + s * w, 0, s * r - c * w); if (k < 4) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); r += L / 4; b += (rnd() - .5) * .35; } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); g.add(new T.Mesh(q, new T.MeshBasicMaterial({ color: 0x3a2218, transparent: true, opacity: .8, side: T.DoubleSide, depthWrite: false }))); }
    scene.add(g); FX.push({ g, t: 0, L: .7, up: k => { const s = eo(cl(k * 5)); g.scale.set(s, 1, s); g.children.forEach(m => { m.material.opacity = .8 * (1 - cl((k - .5) * 2)); }); } });
  }
  function wind(i, L) {   // 내려치기 예고: 둘레가 L초 동안 찬다 (편 색, 깜박이지 않는다)
    const g = new T.Group(), R = SK.bear.sk[1].r / U, c = teamCol(i), m = (geo, o) => { const q = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide })); q.rotation.x = -PI / 2; g.add(q); return q; }, a = m(new T.RingGeometry(R - .09, R, 48), .9), b = m(new T.CircleGeometry(R, 48), .22); g.position.y = .05; scene.add(g);
    FX.push({ g, t: 0, L, up: k => { const h = HV[i]; if (h) g.position.set(X(h.x), .05, Z(h.y)); b.scale.setScalar(Math.max(.01, k)); a.material.opacity = V[i].mf === 2 ? .9 : 0; b.material.opacity = V[i].mf === 2 ? .22 : 0; } });
  }
  function fangs(x, z, f) {   // 물기: 위아래 이빨 두 줄이 닫힌다
    const g = new T.Group(), rows = []; g.position.set(x, 1.35, z); g.rotation.y = f; g.scale.setScalar(1.7); for (const u of [1, -1]) { const w = new T.Group(); for (let j = -2; j <= 2; j++) for (const d of [1, 0]) { const l = (j % 2 ? .3 : .46) * (d ? 1.3 : 1), q = new T.Mesh(new T.ConeGeometry(d ? .14 : .095, l, 5).translate(0, -l / 2, 0), new T.MeshBasicMaterial({ color: d ? DK[1] : 0xfff1cf, transparent: true })); q.position.set(j * .2, 0, .12 - Math.abs(j) * .07 - (d ? .05 : 0)); if (u < 0) q.rotation.x = PI; w.add(q); } g.add(w); rows.push([w, u]); } scene.add(g);
    FX.push({ g, t: 0, L: .34, up: k => { for (const [w, u] of rows) { w.position.y = u * (.12 + .75 * (1 - eo(cl(k * 2.6)))); w.children.forEach(q => { q.material.opacity = k > .6 ? (1 - k) / .4 : 1; }); } } });
  }
  const feaG = () => keep('mfe', () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, .5, .12, 0, .1, .09, 0, -.38, 0, 0, -.5, -.09, 0, -.38, -.12, 0, .1, 0, .03, .5, .02, .03, -.7, -.02, .03, -.7], 3)); g.setIndex([0, 1, 5, 1, 2, 4, 1, 4, 5, 2, 3, 4, 6, 7, 8]); return g; });
  function feather(c = 0xfff0d0) { const g = new T.Group(); for (const [k, q, y] of [[1.5, 0x4a2818, -.02], [1, c, 0]]) { const m = new T.Mesh(feaG(), new T.MeshBasicMaterial({ color: q, side: T.DoubleSide, transparent: true })); m.scale.set(k * 1.25, 1, k > 1 ? 1.2 : 1); m.position.y = y; g.add(m); } return g; }
  function fan(x, z, f) {   // 깃털 아홉 장이 부채꼴로 날아간다
    const D = SK.eagle.sk[1], R = D.r / U, A = Math.acos(D.cos), g = new T.Group(); g.position.set(x, 1.1, z); g.rotation.y = f; for (let j = 0; j < 9; j++) { const q = feather(j % 2 ? 0xffd890 : 0xfff4de); q.userData.a = (j / 8 * 2 - 1) * A * .92; q.rotation.y = q.userData.a; q.scale.setScalar(1.5); g.add(q); } scene.add(g);
    FX.push({ g, t: 0, sh: 1, L: .42, up: k => g.children.forEach((q, j) => { const u = eo(cl(k * 1.5)) * R * (j % 2 ? .93 : 1); q.position.set(Math.sin(q.userData.a) * u, -.4 * cl(k * 1.5), Math.cos(q.userData.a) * u); q.rotation.z = Math.sin(k * 9 + j) * .5; q.children.forEach(m => { m.material.opacity = k > .7 ? (1 - k) / .3 : 1; }); }) });
  }
  function gust(x, z, f) {   // 바람 초승달 넷이 앞으로 밀려간다
    const D = SK.eagle.sk[2], R = D.r / U, g = new T.Group(); g.position.set(x, .9, z); g.rotation.y = f; for (let j = 0; j < 4; j++) for (const d of [1, 0]) { const m = new T.Mesh(strip(1, d ? .1 : .055, 1.05), new T.MeshBasicMaterial({ color: d ? 0x5f8f9c : j % 2 ? 0xdff7f4 : 0xffffff, transparent: true, side: T.DoubleSide, depthWrite: false })); m.userData = { j, d }; m.position.y = j * .22 - .3 - d * .02; m.renderOrder = 12 + (d ? 0 : 1); g.add(m); } scene.add(g);
    FX.push({ g, t: 0, L: .5, up: k => g.children.forEach(m => { const u = cl(k * 1.35 - m.userData.j * .1), r = .5 + eo(u) * (R - .5); m.scale.set(r, 1, r); m.material.opacity = (m.userData.d ? .55 : .95) * (u > .6 ? (1 - u) / .4 : cl(u * 8)); }) });
  }
  // ---- 사건 ----
  function ev(e) {
    if (!rd) return; const s = Game.s;
    if (e.k === 'sw') { const v = V[e.a]; if (v && v.mf) { const h = HV[e.a]; if (v.at < 3) v.gap = v.gap * .5 + v.at * .5; v.at = 0; v.side = -v.side; const f = Math.atan2(X(e.tx) - X(h.x), Z(e.ty) - Z(h.y)); if (v.mf === 3) { snd('arrow', { v: e.a === Game.me ? .7 : .4, gap: 60, x: h.x, y: h.y }); return; } if (v.mf === 1) rake(X(h.x) + Math.sin(f) * .35, .95, Z(h.y) + Math.cos(f) * .35, f, 1.15, 1, v.side, .55); snd(v.mf === 1 ? 'slash' : 'maul', { v: e.a === Game.me ? .8 : .5, gap: 60, x: h.x, y: h.y }); } return; }
    if (e.k === 'atk' && V[e.b] && V[e.b].mf && e.d >= 3) { V[e.b].hurt = .16; return; }
    if (e.k !== 'sx') return; const x = X(e.x), z = Z(e.y), h = HV[e.a];
    const v0 = V[e.a], me = e.a === Game.me;
    if (e.w === 'mfBite' && h) { const tx = X(e.tx), tz = Z(e.ty), hx = X(h.x), hz = Z(h.y); if (v0) v0.bt = 0; fangs(tx + (hx - tx) * .3, tz + (hz - tz) * .3, Math.atan2(hx - tx, hz - tz)); snd('hit2', { v: me ? .8 : .5, x: e.x, y: e.y }); return; }
    if (e.w === 'mfFly') { if (v0) v0.ft = 0; ringFx(x, z, 1.8, 0xfff4de, .4); emit(x, .3, z, 'plain', 18, 3.4, 2.2, 0xf3ead0); snd('wv', { v: .7, x: e.x, y: e.y }); return; }
    if (e.w === 'mfDrop') { if (v0) v0.dv = 0; snd('tele', { v: .7, x: e.x, y: e.y }); return; }
    if (e.w === 'mfDive') { const r = SK.eagle.sk[0].r / U; crack(x, z, r * .8); ringFx(x, z, r, C1[3], .4); emit(x, .3, z, 'plain', 22, 4.6, 3, 0xd8cdb4); for (let j = 0; j < 7; j++) { const q = feather(), a = j / 7 * TAU + rnd(); q.position.set(x, .6, z); scene.add(q); FX.push({ g: q, t: 0, sh: 1, L: .8, up: k => { const u = eo(k) * r * .9; q.position.set(x + Math.cos(a) * u, .5 + Math.sin(PI * k) * 1.2, z + Math.sin(a) * u); q.rotation.set(Math.sin(k * 6) * .5, a + k * 4, Math.sin(k * 7) * .5); q.children.forEach(m => { m.material.opacity = 1 - k * k; }); } }); } snd('earth', { x: e.x, y: e.y }); if (me) shake = Math.max(shake, .26); return; }
    if (e.w === 'mfFan' && h) { if (v0) v0.fn = 0; const f = Math.atan2(e.dx, e.dy); setTimeout(() => { if (Game.s && HV[e.a]) { fan(X(HV[e.a].x), Z(HV[e.a].y), f); snd('arrow', { v: me ? 1 : .6, x: e.x, y: e.y }); } }, 150); return; }
    if (e.w === 'mfGust') { if (v0) v0.gu = 0; const f = Math.atan2(e.dx, e.dy); gust(x, z, f); for (let j = 0; j < 14; j++) emit(x + Math.sin(f) * (.6 + rnd() * 3), .5 + rnd(), z + Math.cos(f) * (.6 + rnd() * 3), 'plain', 1, 2.4, .6, 0xe6f6f2); snd('wv', { v: .9, x: e.x, y: e.y }); return; }
    if (e.w === 'mfPuff') { stars(x, 1.1, z, 6, [0xffffff, 0xdff7f4], 3, 2, .35); return; }
    if (e.w === 'mfHide') { swirl(x, z, 1, 1); emit(x, .4, z, 'dark', 12, 2, 1.4); snd('move', { v: .7, x: e.x, y: e.y }); return; }
    if (e.w === 'mfRush') { if (v0) { v0.rt = 0; v0.rL = e.t; } emit(x, .2, z, 'plain', 10, 3, 1.6, 0xcbb89a); snd('wv', { v: .5, x: e.x, y: e.y }); return; }
    if (e.w === 'mfBump' && h) { const f = h.face || 0; if (v0) v0.rt = 9; rake(x, .6, z, f, 1.7, 2, 1, .1, 1); ringFx(x + Math.sin(f) * 1.1, z + Math.cos(f) * 1.1, 1.9, C1[2], .3); emit(x + Math.sin(f), .5, z + Math.cos(f), 'plain', 14, 4, 2.6, 0xd8b48a); snd('knock', { x: e.x, y: e.y }); if (me) shake = Math.max(shake, .2); return; }
    if (e.w === 'mfWind') { if (v0) v0.wt = 0; wind(e.a, e.t); snd('ready', { v: .7, x: e.x, y: e.y }); return; }
    if (e.w === 'mfSlam') { crack(x, z, 2.6); crack(x, z, 1.6); ringFx(x, z, SK.bear.sk[1].r / U, C1[2], .4); emit(x, .3, z, 'plain', 26, 5, 3.4, 0xb79a78); snd('earth', { x: e.x, y: e.y }); if (me) shake = Math.max(shake, .32); return; }
    if (e.w === 'mfHoney') { snd('card', { v: .6, x: e.x, y: e.y }); return; }
    if (e.w === 'mfEat') { emit(x, 1.6, z, 'plain', 7, 1.4, 1.8, 0xffc22e); snd('splash111', { v: .35, x: e.x, y: e.y }); return; }
    if (e.w === 'swipe' && h) { const hx = X(h.x), hz = Z(h.y), f = Math.atan2(x - hx, z - hz); rake(hx, .55, hz, f, 1.95, 2, V[e.a] ? V[e.a].side : 1, .16, 1); crack(hx + Math.sin(f) * 1.4, hz + Math.cos(f) * 1.4, .95); emit(hx + Math.sin(f) * 1.5, .3, hz + Math.cos(f) * 1.5, 'plain', 10, 3, 2.4, 0xcbb89a); if (e.a === Game.me) shake = Math.max(shake, .14); }
    else if (e.w === 'pounce') { const v = V[e.a]; if (v) { v.jt = 0; v.land = [X(e.tx), Z(e.ty)]; } emit(x, .2, z, 'plain', 8, 2.5, 1.6, 0xd8cdb4); snd('tele', { v: .7, x: e.x, y: e.y }); }
  }
  // ---- 매 장면 ----
  const S = Math.sin;
  function pose3(v, o, dt, now) {   // 매: 땅에서도 낮게 떠 있다. 날면 높이 떠서 미끄러지고, 내려찍을 때는 날개를 접는다
    const t = now / 1000, run = cl(v.sp / 5), dive = v.dv < .34, up = v.air ? 1 : 0; v.hy += ((dive ? 0 : up * 2.7) - v.hy) * Math.min(1, dt * (dive ? 26 : 7));
    const flap = v.ft < .5 ? 1 : v.air ? .25 : .62; v.wp = (v.wp || 0) + dt * (v.ft < .5 ? 20 : v.air ? 5 : 9 + 4 * run); let w = Math.sin(v.wp) * flap, w2 = Math.sin(v.wp - .9) * flap * .7, fold = 0, pitch = .08 + .24 * run, roll = 0, y = Math.sin(t * 2.6) * .05, hx = -pitch * .6, leg = .5 + .5 * run;
    if (v.at < .28) { const k = Math.sin(PI * v.at / .28); w = v.side * .2 + .55 * (1 - 2 * cl(v.at / .16)); fold = -.45 * k; pitch -= .22 * k; hx += .25 * k; }   // 깃털 던지기: 날개를 앞으로 휘두른다
    if (v.fn < .42) { const u = cl(v.fn / .16), k = 1 - cl((v.fn - .2) / .22); w = (u < 1 ? 1.05 * eo(u) : -.7) * k; w2 = w * .6; fold = u < 1 ? .3 : -.7 * k; pitch = (u < 1 ? -.4 : .25) * k; }
    if (v.gu < .5) { const k = 1 - cl((v.gu - .1) / .4); w = v.gu < .1 ? 1.1 : -.35; w2 = w * .5; fold = -.95 * k; pitch = -.5 * k; hx = .4 * k; y += .25 * k; }   // 돌풍: 몸을 세우고 두 날개로 민다
    if (dive) { const k = 1 - cl((v.dv - .2) / .14); w = .9 * k; w2 = .3; fold = 1.05 * k; pitch = v.dv < .17 ? 1.05 : -.35 * k; leg = v.dv < .17 ? .2 : -.9 * k; hx = -.3; }
    if (v.b < .5) { const k = 1 - v.b / .5; w = 1.1 * k; w2 = .5 * k; pitch = -.45 * k; }
    if (v.hurt > 0) { pitch -= .2 * v.hurt / .16; } const tr = Math.max(-1, Math.min(1, angD(o.g.rotation.y - (v.f0 ?? o.g.rotation.y)) / Math.max(dt, .001) * .12)); v.f0 = o.g.rotation.y; v.rl = (v.rl || 0) + (tr - (v.rl || 0)) * Math.min(1, dt * 6); roll = -v.rl * .5;
    o.g.position.y = y * o.D.sc + v.hy; o.rear.rotation.set(pitch, 0, roll); o.head.rotation.set(hx, 0, -roll * .6); o.wl.rotation.set(0, fold, w); o.wr.rotation.set(0, -fold, -w); o.vl.rotation.set(0, fold * .9, w2); o.vr.rotation.set(0, -fold * .9, -w2); o.hl.rotation.x = o.hr.rotation.x = leg;
    o.sh.position.y = (.03 - o.g.position.y) / o.g.scale.y; o.sh.material.opacity = .3 - .1 * cl(v.hy / 3); o.mark.visible = !!v.air && o.g.visible; o.mark.position.set(o.g.position.x, .06, o.g.position.z);
  }
  function pose(v, o, dt, now) {   // 조각의 각도. 걷기는 표범이 뛰고(앞다리 둘·뒷다리 둘) 곰은 어기적(대각선)
    const L = o.kind === 1, run = cl(v.sp / (L ? 4 : 3)), t = now / 1000, ph = v.ph, br = S(t * (L ? 3 : 2)) * (1 - run), a = v.at, J = v.jt < .3 ? v.jt / .3 : -1; let pitch = 0, y = 0, fl, fr, hl, hr, hx = 0, hy = 0, jaw = .1 + .03 * br, roll = 0, yaw = 0;
    if (L) { fl = S(ph) * .95 * run; fr = S(ph + .5) * .95 * run; hl = -S(ph + .3) * .95 * run; hr = -S(ph + .8) * .95 * run; pitch = S(ph + 1.2) * .13 * run; y = Math.max(0, S(ph + 2.2)) * .16 * run; hx = -pitch * .7 + br * .03; } else { fl = S(ph) * .55 * run; hr = S(ph + .35) * .55 * run; fr = -S(ph) * .55 * run; hl = -S(ph + .35) * .55 * run; roll = S(ph) * .085 * run; y = Math.abs(S(ph)) * .06 * run; hy = S(ph) * .12 * run; hx = .05 + br * .04; }
    if (J >= 0) { y += S(PI * J) * 1.15; pitch = -.45 + .8 * J; const q = J < .75 ? 1 : (1 - J) * 4; fl = fr = -1.35 * q; hl = hr = 1.1 * q; jaw = .75; hx = -.15; }   // 덮치기: 앞발을 뻗고 몸을 편다
    else if (L && a < .3) { const k = a < .07 ? a / .07 : 1 - (a - .07) / .23, q = -1.55 * k; if (v.side > 0) fl = q; else fr = q; pitch -= .1 * k; yaw = v.side * -.3 * k; hx += .12 * k; jaw = .1 + .5 * k; }
    else if (!L) { const wait = v.gap - a, up = a < .13 ? 1 - eo(a / .13) : wait < .42 && wait > -.5 && a < 2.4 && !(v.sp > 3) ? eo(cl((.42 - wait) / .34)) : 0; if (up > 0) { pitch = -.72 * up; const q = -1.25 * up; fl = v.side > 0 ? q * 1.25 : q * .7; fr = v.side > 0 ? q * .7 : q * 1.25; hx = .42 * up; jaw = .1 + .55 * up; } else if (a < .35) { const k = 1 - (a - .13) / .22; pitch = .09 * k; hx = .12 * k; jaw = .5 * k; fl -= .25 * k; fr -= .25 * k; } }
    if (L && v.bt < .3) { const k = S(PI * v.bt / .3); hx = .3 * k; pitch = .1 * k; jaw = v.bt < .13 ? .95 : .05; y += .1 * k; fl = fr = -.6 * k; }   // 물기: 머리를 내밀어 턱을 닫는다
    if (L && v.hid) { pitch += .05; y -= .3; hx -= .15; fl *= .5; fr *= .5; hl *= .5; hr *= .5; jaw = 0; }   // 숨기: 낮게 긴다
    if (!L && v.rt < v.rL + .05) { const q = v.rt * 26; pitch = .2; hx = .35; jaw = .35; fl = fr = S(q) * .8; hl = hr = -S(q) * .8; y = Math.abs(S(q)) * .16; roll = 0; }   // 돌진: 머리를 숙이고 달린다
    if (!L && v.wt < .62) { const u = v.wt < .4 ? eo(cl(v.wt / .3)) : 1 - eo(cl((v.wt - .4) / .07)); pitch = -1.02 * u + (v.wt > .47 ? .14 * (1 - (v.wt - .47) / .15) : 0); fl = fr = -2.1 * u; hx = .5 * u; jaw = .3 + .5 * u; y = 0; roll = 0; }   // 내려치기: 크게 일어섰다가 두 앞발로 친다
    if (!L && v.eat) { pitch = -.95; fl = fr = -1.15 + .08 * S(t * 9); hx = .75 + .14 * S(t * 9); jaw = .25 + .2 * S(t * 9); y = 0; roll = 0; }   // 꿀: 앉아서 단지를 안고 먹는다
    if (v.b < .55) { const k = 1 - v.b / .55; jaw = Math.max(jaw, .8 * Math.min(1, k * 2)); hx -= .35 * Math.min(1, k * 2); if (!L && J < 0) { pitch = Math.min(pitch, -.6 * Math.min(1, k * 2.2)); fl = fr = Math.min(fl, -.9 * Math.min(1, k * 2.2)); } }   // 나타나며 으르렁
    if (v.hurt > 0) { const k = v.hurt / .16; pitch -= .1 * k; hx += .22 * k; }
    o.rear.rotation.set(pitch, yaw * .5, roll); o.rear.position.y = o.D.hip + (J >= 0 ? 0 : y * .6); o.g.position.y = y; o.fl.rotation.x = fl - pitch * .55; o.fr.rotation.x = fr - pitch * .55; o.hl.rotation.x = hl; o.hr.rotation.x = hr; o.head.rotation.set(hx - pitch * .6, hy + yaw, -roll); o.jaw.rotation.x = jaw;
    o.tail.forEach((q, j) => { q.rotation.set((j ? .55 : .35) - .35 * run + S(t * 2.4 - j * .9) * .1 + (J >= 0 ? -.3 : 0), S(t * 2.1 - j * .8) * (.32 - .16 * run) + S(ph - j) * .16 * run, 0); });
  }
  function frame(s, dt, now) {
    for (let i = FX.length; i--;) { const q = FX[i]; q.t += dt; const k = q.t / q.L; if (k >= 1) { kill(q); FX.splice(i, 1); } else q.up(k); }
    for (let i = 0; i < SEATS; i++) {
      const v = V[i], p = s && s.p[i], h = HV[i], mf = p && h && p.hp > 0 && !(p.frog > 0) ? p.mf || 0 : 0; if (p && p.sk && p.sk.some(x => SK[x.id] && SK[x.id].mf)) load(s);
      if (mf !== v.mf) { const x = h ? X(h.x) : 0, z = h ? Z(h.y) : 0, was = v.mf; if (v.g) drop(i); v.mf = mf; if (h && h.g.visible) { swirl(x, z, mf || was, !mf); if (mf) { ringFx(x, z, mf === 2 ? 2.5 : 1.9, C1[mf], .45); emit(x, .5, z, 'plain', 16, 3.6, 2.6, mf === 1 ? 0xffc861 : mf === 3 ? 0xf3dfb8 : 0xc9a27a); if (mf === 2) { crack(x, z, 1.5); if (i === Game.me) shake = Math.max(shake, .18); } snd(mf === 1 ? 'slash' : mf === 3 ? 'arrow' : 'knock', { v: .9, x: h.x, y: h.y }); } else { emit(x, .9, z, 'plain', 14, 2.8, 2.4, 0xf2e2c4); snd('tele', { v: .5, x: h.x, y: h.y }); } } if (mf) { v.b = 0; v.at = 9; v.jt = 9; v.gap = 1.4; v.hy = 0; v.ft = v.dv = v.fn = v.gu = 9; } }
      if (!mf) continue; if (!v.g || v.g.kind !== mf) { if (v.g) drop(i); v.g = build(mf, i); }
      if (v.hg !== h.g) { v.hg = h.g; v.kids = h.g.children.map(q => [q, q.visible]); } for (const [q] of v.kids) q.visible = false;   // 영웅은 숨기고 자리와 방향만 빌린다
      const o = v.g, x = h.g.position.x, z = h.g.position.z, d = Math.hypot(x - v.px, z - v.pz) / Math.max(dt, .001); v.px = x; v.pz = z; v.sp += ((d > 30 ? 0 : d) - v.sp) * Math.min(1, dt * 12); v.ph += dt * v.sp * (mf === 1 ? 2.5 : 1.9); v.at += dt; v.b += dt; v.hurt = Math.max(0, v.hurt - dt); v.bt += dt; v.rt += dt; v.wt += dt; v.eat = mf === 2 && p.mh > 0;
      if (mf === 2 && v.rt < v.rL && rnd() < dt * 40) emit(x, .15, z, 'plain', 1, 1.6, 1.2, 0xcbb89a);
      const hd = p.hide > 0; if (hd !== v.hid || v.gk !== v.g) { v.hid = hd; v.gk = v.g; v.g.g.traverse(q => { if (!q.isMesh || q === v.g.g.children[0]) return; if (!q.userData.m0) q.userData.m0 = q.material; q.material = hd ? q.name === 'body' ? q.userData.ng ||= ng(q.userData.m0.map) : GH : q.userData.m0; }); }
      if (v.eat) { if (!v.g.pot) { v.g.pot = pot(); v.g.pot.position.set(0, .5, 1.62); v.g.pot.rotation.x = .8; v.g.pot.scale.setScalar(1.45); v.g.off.add(v.g.pot); } } if (v.g.pot) v.g.pot.visible = v.eat;
      const j0 = v.jt; v.jt += dt; if (j0 < .22 && v.jt >= .22) { rake(x + S(h.face) * .3, .8, z + Math.cos(h.face) * .3, h.face, 1.3, 1, 1, .75); rake(x + S(h.face) * .3, .8, z + Math.cos(h.face) * .3, h.face, 1.3, 1, -1, .75); ringFx(x + S(h.face) * .8, z + Math.cos(h.face) * .8, 1.2, C1[1], .3); emit(x, .25, z, 'plain', 9, 3, 1.8, 0xd8cdb4); snd('slash', { x: h.x, y: h.y }); }
      const e = cl(v.b / .32), k = v.b < .32 ? bk(e) : 1, big = h.big || 1, sq = 1 + .28 * S(PI * cl(v.b / .4)); o.g.visible = o.ring.visible = h.g.visible; o.g.position.set(x, 0, z); o.g.rotation.y = h.g.rotation.y; const sc = o.D.sc * big * (.25 + .75 * k); o.g.scale.set(sc / Math.sqrt(sq), sc * sq, sc / Math.sqrt(sq));
      const n = Math.round(48 * cl(p.mfT / SK[MFID[mf]].t)); o.ring.position.set(x, .045, z); o.ring.rotation.z = PI / 2; o.ring.scale.setScalar((mf === 2 ? 1.2 : .95) * big); o.ring.geometry.setDrawRange(0, n * 6);
      if (mf === 3) { v.air = p.mg > 0; v.ft += dt; v.dv += dt; v.fn += dt; v.gu += dt; if (v.air && rnd() < dt * 5) emit(x, v.hy + 1.2, z, 'plain', 1, .6, -.6, 0xf3dfb8); pose3(v, o, dt, now); if (o.sync) o.sync(0); h.labY = o.D.top * big + v.hy; h.lab.classList.toggle('mf', true); continue; }
      pose(v, o, dt, now); if (o.sync) o.sync(cl(v.sp / 4)); h.labY = o.D.top * big + (v.jt < .3 ? .4 : 0); h.lab.classList.toggle('mf', true);
    }
    pad(s);
  }
  // ---- 스킬 단추: 잠긴 칸은 발톱 자국, 동물 스킬 셋은 그림과 이름 (남은 쿨은 어두운 부채꼴) ----
  const I6 = {
    11: '<ellipse cx="12" cy="16" rx="5.600" ry="4.500" fill="$"/><ellipse cx="4.700" cy="10.600" rx="2.200" ry="3" fill="$"/><ellipse cx="9.500" cy="6.300" rx="2.300" ry="3.300" fill="$"/><ellipse cx="14.900" cy="6.300" rx="2.300" ry="3.300" fill="$"/><ellipse cx="19.500" cy="10.600" rx="2.200" ry="3" fill="$"/>',
    12: '<path d="M2.500 4h19l-2.300 7.500L16.600 6l-2.300 4.200L12 6l-2.300 4.200L7.400 6l-2.600 5.500zM3.500 20h17l-2-6.500-2.200 4.300-2-3.500L12 17.800l-2.300-3.500-2 3.500-2.200-4.300z" fill="$"/>',
    13: '<path d="M2 12q10-10.500 20 0-10 10.500-20 0z" fill="none" stroke="$" stroke-width="2.200" stroke-linejoin="round"/><ellipse cx="12" cy="12" rx="1.700" ry="4" fill="$"/><path d="M4 21L20 3" stroke="$" stroke-width="2.400" stroke-linecap="round"/>',
    21: '<path d="M2 7h7M1.500 12h6M2 17h7" stroke="$" stroke-width="2.400" stroke-linecap="round"/><path d="M11 4l10.500 8L11 20l2.800-8z" fill="$"/>',
    22: '<path d="M12 1.500v10M7.300 7.300L12 12.500l4.700-5.200" fill="none" stroke="$" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M1.500 16.500l5 1 2.500 4.500 3-5.500 3 5.500 2.500-4.500 5-1" fill="none" stroke="$" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"/>',
    23: '<path d="M6 3h12v3.500H6z" fill="$"/><path d="M5.500 8h13c2.300 2.200 3 4.600 2.500 7.500-.6 3.600-3 6-6 6H9c-3 0-5.400-2.400-6-6C2.500 12.600 3.200 10.200 5.500 8zm3.200 2.500v4.200a1.700 1.700 0 0 0 3.400 0V13a1.300 1.300 0 0 1 2.600 0v.5a1.300 1.300 0 0 0 2.600 0v-3z" fill="$" fill-rule="evenodd"/>' };
  Object.assign(I6, { 31: '<path d="M12 22V9M6.500 13L12 6.500l5.500 6.500" fill="none" stroke="$" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 5C9 1.500 5 1.500 1 3.500c1 4 3.500 6 7 6.500M12 5c3-3.500 7-3.500 11-1.500-1 4-3.500 6-7 6.500" fill="none" stroke="$" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>',
    32: '<path d="M12 22c-1.700-6-1.700-13 0-20 1.700 7 1.700 14 0 20zM10.500 21.500C5.500 17.500 3 12 2.500 5.500 7.500 9.500 10 15 10.500 21.500zM13.500 21.500c5-4 7.500-9.500 8-16-5 4-7.500 9.500-8 16z" fill="$"/>',
    33: '<path d="M2 8h12.500a3.300 3.300 0 1 0-3.200-4.200M2 13h17a3.300 3.300 0 1 1-3.200 4.300M2 18h8.500" fill="none" stroke="$" stroke-width="2.600" stroke-linecap="round"/>' });
  const FC = ['', '#ffd27a', '#ffc9a0', '#fff0cf'], MC = ['', '#ffb52e', '#ff9a4a', '#ffe0a0'], MB = ['', '#5a3410', '#4a2414', '#3d3a5c'];
  const svg = (d, c) => 'url("data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${d.replaceAll('$', c)}</svg>`) + '")', CLAW = '<path d="M13 7q5 16-1 34M24 5q5 18-1 38M35 7q5 16-1 34" fill="none" stroke="$" stroke-width="5" stroke-linecap="round"/>';
  const css = document.createElement('style'); css.textContent = `#pad .sk.mfx>*,#pad .sk.mfp>:not(.mfi){visibility:hidden}#pad .sk.mfx::after,#pad .sk.mfp::after,#pad .sk.mfx::before,#pad .sk.mfp::before{display:none!important}#pad .sk.mfx{border-color:#5b6478!important;background:${svg(CLAW, '#7d879c')} center/58% no-repeat,#10182b!important;filter:none}
#pad .sk.mfp{border-color:var(--mc)!important;background:var(--mb)!important;opacity:1;filter:none}#pad .mfi{position:absolute;inset:0;border-radius:50%;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;color:#fff;font:400 12px/1 Jua,sans-serif;font-style:normal;pointer-events:none;text-shadow:0 1px 2px #000}#pad .mfi svg{width:50%;height:50%}#pad .mfi .l4{font-size:10.5px;letter-spacing:-.7px}#pad .mfi b{position:absolute;inset:0;display:grid;place-items:center;font:400 20px/1 Jua,sans-serif;background:conic-gradient(#0b1020d8 calc(var(--pc,0)*360deg),#0b102070 0)}#pad .mfi b:empty{display:none}#pad .mfi u{position:absolute;top:3px;right:9px;font-size:11px;text-decoration:none;opacity:.85}.noKey #pad .mfi u{display:none}`; document.head.append(css); let was = 0;
  function pad(s) {
    const p = s && s.p[Game.me], mf = p && p.hp > 0 ? p.mf || 0 : 0; if (!mf && !was) return; const K = mf ? mfKeys(p) : [];
    for (let k = 0; k < 6; k++) {
      const b = $(SLOTS[k]), n = K.indexOf(k) + 1; let q = b.querySelector('.mfi'); b.classList.toggle('mfp', n > 0); b.classList.toggle('mfx', !!(mf && !n && p.sk[k] && mfLock(p, k)));
      if (b.style.opacity && !(mf === 3 && n)) b.style.opacity = '';
      if (!n) { if (q) { q.remove(); Game.slotSig[k] = ''; } continue; }
      const id = mf * 10 + n, D = SK[MFID[mf]].sk[n - 1], c = mf === 3 && n === 1 && p.mg > 0 ? 0 : p['mc' + n] || 0; b.hidden = false; if (mf === 3) b.style.opacity = p.mg > 0 && n > 1 ? .45 : ''; if (!q || q.dataset.i != id) { if (q) q.remove(); q = document.createElement('i'); q.className = 'mfi'; q.dataset.i = id; q.innerHTML = `<svg viewBox="0 0 24 24">${I6[id].replaceAll('$', FC[mf])}</svg><span class="${D.n.length > 3 ? "l4" : ""}">${D.n}</span><u></u><b></b>`; b.append(q); b.classList.add('sk'); b.classList.remove('aura', 'turning', 'nomp', 'aimk'); b.style.setProperty('--mc', MC[mf]); b.style.setProperty('--mb', MB[mf]); }
      const u = q.querySelector('u'), w = KEYS[k] || '', d = q.querySelector('b'), l = c > .05 ? c < 1 ? c.toFixed(1) : '' + Math.ceil(c) : ''; if (u.textContent !== w) u.textContent = w; if (d.textContent !== l) d.textContent = l; b.style.setProperty('--pc', cl(c / D.cd).toFixed(3));
    }
    was = mf;
  }
  function clear() { for (let i = 0; i < SEATS; i++) { drop(i); Object.assign(V[i], { mf: 0, at: 9, jt: 9, sp: 0 }); } for (const q of FX.splice(0)) kill(q); }
  return { ev, frame, clear, load, V, M, feather };
})();
