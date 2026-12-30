// ---------- 늪가시 히드라의 모습과 이펙트 (시안 124) : 머리 셋 · 독가시 · 눈 뜨기 · 굳음 ----------
// 규칙은 rules.js의 outHydra·hyHit, 수치는 CFG.chief['λ'].hyd. 모습은 코드로 그린 임시 모양이다. 피하는 방법을 글로 띄우지 않고, 예고는 깜박이지 않는다
const HydraE = (() => {
  const no = () => { }; if (!T3) return { mk: () => null, shot: () => null, ev: no, frame: no, clear: no };
  const T = T3, { tn, cl, keep } = Fx44.kit, TAU = PI * 2, V = (x, y, z) => new T.Vector3(x, y, z), sec = () => performance.now() / 1000;
  const ball = () => keep('hy1', () => new T.SphereGeometry(1, 14, 10)), cone = () => keep('hy2', () => new T.ConeGeometry(.5, 1, 7).translate(0, .5, 0)), rock = () => keep('hy3', () => new T.DodecahedronGeometry(1, 0)), disc = () => keep('hy4', () => new T.CircleGeometry(1, 40)), rim = () => keep('hy5', () => new T.RingGeometry(.975, 1, 64));
  const basic = (c, o = 1, top) => new T.MeshBasicMaterial({ color: c, transparent: o < 1 || !!top, opacity: o, side: T.DoubleSide, depthWrite: false, depthTest: !top }), sph = (c, x, y, z, a, b, d, l = .05) => { const m = tn(ball(), c, x, y, z, l); m.scale.set(a, b, d); return m; };
  const drop = g => { scene.remove(g); g.traverse(o => { if (o.isMesh && o.material && !o.material.userData.keep) o.material.dispose?.(); }); };
  const SP = new Map(), HW = new Map(), GZ = new Map(), LK = new Map(), SKIN = 0x4f8f4a, BELLY = 0xc9d98a, THORN = 0xe0c46a, DARK = 0x2f5c3a;

  if (window.TOON_MLY) window.TOON_MLY['λ'] = 3.5; else window.TOON_MLY = { 'λ': 3.5 };
  // ---- 몸: 앞은 +z. 목은 공을 이어 붙이고 매 장면 다시 놓는다 ----
  function head() {
    const h = new T.Group(); h.add(sph(SKIN, 0, 0, 0, .4, .3, .5), sph(SKIN, 0, -.02, .42, .27, .19, .3)); const jaw = new T.Group(); jaw.position.set(0, -.14, .1); jaw.add(sph(BELLY, 0, -.05, .28, .25, .09, .38, .04)); h.add(jaw);
    const eyes = []; for (const q of [-1, 1]) { const e = new T.Mesh(ball(), basic(0xffd24a)), p = new T.Mesh(ball(), basic(0x1c2a18)); e.scale.set(.1, .12, .08); e.position.set(q * .27, .15, .24); p.scale.set(.034, .1, .04); p.position.set(q * .3, .15, .3); h.add(e, p); eyes.push(e, p); const c = tn(cone(), THORN, q * .2, .2, -.12, .04); c.scale.set(.2, .5, .2); c.rotation.set(-.75, 0, -q * .4); h.add(c); }
    for (let i = 0; i < 2; i++) { const c = tn(cone(), THORN, 0, .25 - i * .06, .06 - i * .26, .035); c.scale.set(.15, .32, .15); c.rotation.x = -.6; h.add(c); } h.userData = { jaw, eyes }; return h;
  }
  // ---- 모델(models/mon/hydra.glb, 키 3칸 = 1): 목 뼈 셋을 아래 tick 의 곡선에 놓는다. 못 받으면 예전 공 모양 ----
  let AS = null, asked = 0; const Q0 = {}, UP = V(0, .62, -.1);
  function ask() {
    if (asked++ || !window.GLTF || /[?&]nomodel/.test(location.search)) return;
    new window.GLTF.GLTFLoader().load('models/mon/hydra.glb?v=99', r => {
      const body = r.scene.getObjectByName('body'); if (!body || !body.isSkinnedMesh) return;
      r.scene.traverse(o => { if (!o.isMesh) return; o.frustumCulled = false; if (o === body) { const t = o.material.map; if (t) { t.colorSpace = T.NoColorSpace; t.needsUpdate = true; } o.material = new T.MeshLambertMaterial({ color: 0xe4e4e4, map: t, vertexColors: !t, side: T.DoubleSide, shadowSide: T.FrontSide }); o.castShadow = true; } else o.material = o.name === 'clear' ? new T.MeshLambertMaterial({ color: 0xe4e4e4, vertexColors: true, transparent: true }) : new T.MeshBasicMaterial({ vertexColors: true }); });
      AS = r.scene;
    }, undefined, e => console.warn('히드라 모델을 못 불러왔어요', e));
  }
  function skin(g) {   // 예전 공을 감추고 뼈대에 붙인다
    const M = window.GLTF.SkU.clone(AS), b = g.children[0], K = {}; let gl = null; for (const o of b.children) o.visible = false; M.scale.setScalar(3); b.add(M);
    M.traverse(o => { if (o.isBone) K[o.name.slice(6)] = o; else if (o.name === 'glow') gl = o.material = o.material.clone(); });
    const w = V(0, 0, 0), t = V(0, 0, 0), N = 'RCL';
    const at = (e, k, o) => { const u = 1 - k, a = e.a, c = e.c, p = e.p; return o.set(u * u * a.x + 2 * u * k * c.x + k * k * p.x, u * u * a.y + 2 * u * k * c.y + k * k * p.y, u * u * a.z + 2 * u * k * c.z + k * k * (p.z - .22)); };
    const dir = (e, k, o) => at(e, k + .04, o).sub(at(e, k - .04, w)).normalize();
    for (const q of [-1, 0, 1]) if (!Q0[q]) { const e = { a: V(q * .42, 1 + (q ? 0 : .12), .12), p: V(q * .98, 2.3 + (q ? 0 : .55), .85), c: V(0, 0, 0) }; e.c.set(e.a.x * 1.7 + e.p.x * .25, (e.a.y + e.p.y) * .55 + .1, -.35); Q0[q] = [0, 1, 2, 3, 4, 5, 6].map(i => dir(e, (i + .3) / 7.2, V(0, 0, 0))); }
    return (L, eye, t0, mv) => {
      for (const e of L) {
        const s = N[e.q + 1], h = K['head' + s]; for (let i = 0; i < 7; i++) { const o = K['n' + s + i], k = (i + .3) / 7.2; o.quaternion.setFromUnitVectors(Q0[e.q][i], dir(e, k, t)); at(e, k, o.position).sub(UP).divideScalar(3); }
        h.position.copy(e.p).sub(UP).divideScalar(3); h.rotation.set(e.pitch, e.yaw, 0); h.scale.setScalar(1 + (e.g9 || 0)); K['jaw' + s].rotation.x = e.op * .75;
      }
      for (let i = 0; i < 5; i++) K['t' + i].rotation.y = .16 * Math.sin(t0 * 1.3 - i * .6);
      for (const [k, ph] of [['FL', 0], ['BR', 0], ['FR', PI], ['BL', PI]]) { const f = mv ? Math.sin(t0 * 6 + ph) : 0; K['up' + k].rotation.x = -.4 * f; K['lo' + k].rotation.x = .35 * Math.max(0, f); }
      if (gl) gl.color.setScalar(Math.min(1.5, .12 + .88 * eye));
    };
  }
  function mk(m) {
    if (m.ty !== 'λ') return null; ask(); let sk = null; const g = new T.Group(), b = new T.Group(); g.add(b); const body = sph(SKIN, 0, .62, -.1, .92, .66, 1.05, .07); b.add(body, sph(BELLY, 0, .52, .32, .68, .5, .72, .03));
    for (let i = 0; i < 5; i++) { const k = i / 4, t = sph(i % 2 ? SKIN : DARK, Math.sin(k * 2.4) * .55, .34 - k * .12, -.95 - k * 1.05, .46 - k * .32, .34 - k * .2, .46 - k * .24); b.add(t); }   // 꼬리
    for (const [x, z] of [[-.8, .5], [.8, .5], [-.82, -.5], [.82, -.5]]) b.add(sph(DARK, x, .2, z, .27, .2, .36));
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6, c = tn(cone(), THORN, Math.cos(a) * .48, 1.08, -.25 + Math.sin(a) * .5, .05); c.scale.set(.26, .5, .26); c.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); b.add(c); }
    const N = [-1, 0, 1].map(q => { const h = head(), L = Array.from({ length: 7 }, (_, i) => sph(i % 2 ? SKIN : DARK, 0, 0, 0, .33 - i * .024, .33 - i * .024, .33 - i * .024, .045)); b.add(h, ...L); return { q, h, L, a: V(q * .42, 1 + (q ? 0 : .12), .12), p: V(q, 2, .8), c: V(0, 0, 0), t: V(0, 0, 0), pitch: 0, yaw: 0 }; });
    let t0 = m.id % 7, born = 0, spT = 0, E9 = 1; g.userData.tick = (v, m, mv, dt) => {
      t0 += dt; born += dt; const la = m.la || '', n = sec(), S = SP.get(m.id) || [], gz = GZ.get(m.id), gt = gz && la === 'gaze' ? n - gz.t : -1, hw = la === 'spit' && HW.get(m.id), hk = hw ? Math.sin(cl((n - hw.t + hw.d) / (hw.d * .7)) * PI / 2) : 0;
      for (const e of N) {
        const q = e.q, sw = Math.sin(t0 * 1.7 + q * 1.9), sh = n - (S[q + 1] || -9); let x = q * .98 + sw * .1, y = 2.3 + (q ? 0 : .55) + Math.sin(t0 * 2.1 + q) * .09, z = .85, pit = .12, yaw = 0, open = .1, eye = 1;
        if (la === 'sleep') { x = q * .85; y = .52; z = 1.25 - Math.abs(q) * .25; pit = .1; eye = .12; } else if (la === 'tired') { x = q * .95; y = .8 + sw * .06; z = 1.45; pit = .5; eye = .45; open = .45; }
        else if (la === 'roar') { y += .5; z = .55; pit = -.6; open = .8; } else if (la === 'gaze') { const k = cl(gt / .5); x = q * (.98 - .2 * k); y += .5 * k; z = .6; pit = .2; eye = .15 + 1.5 * cl(gt / CFG.chief['λ'].hyd.gaze.see); } else if (la === 'spray') { yaw = q * .95; x = q * 1.25; y = 1.9 + (q ? 0 : .3); }
        let sw9 = 0; if (hw && n < hw.t + .1 && (hw.h < 0 || hw.h === q + 1)) { const k = hk * (hw.c && hw.h >= 0 ? 1.5 : 1); y += .5 * k; z -= .85 * k; pit = .12 - .75 * k; open = .15 + .3 * k; sw9 = .22 * k; } else if (la === 'spray') { const k = cl((n - (spT || (spT = n))) / .5) * (sh < .4 ? 0 : 1); y += .45 * k; z -= .6 * k; pit = -.5 * k; sw9 = .2 * k; } if (la !== 'spray') spT = 0;
        if (sh < .34 && la !== 'sleep') { const k = sh < .07 ? -sh / .07 : Math.sin(cl((sh - .07) / .27) * PI); z += .85 * k; y -= .3 * k; open = Math.max(open, .85 * (1 - sh / .34)); }
        const f = 1 - Math.exp(-dt * (sh < .34 ? 30 : sw9 ? 16 : 8)); e.g9 = (e.g9 || 0) + (sw9 - (e.g9 || 0)) * f; e.h.scale.setScalar(1 + e.g9); e.p.x += (x - e.p.x) * f; e.p.y += (y - e.p.y) * f; e.p.z += (z - e.p.z) * f; e.pitch += (pit - e.pitch) * f; e.yaw += (yaw - e.yaw) * f;
        e.h.position.copy(e.p); e.h.rotation.set(e.pitch, e.yaw, 0); e.h.userData.jaw.rotation.x = (e.op = open) * .75; E9 = eye; e.h.userData.eyes.forEach((o, i) => { o.scale.y = (i % 2 ? .1 : .12) * eye; o.scale.x = (i % 2 ? .034 : .1) * (.7 + .3 * eye); });
        const mid = e.c.set(e.a.x * 1.7 + e.p.x * .25, (e.a.y + e.p.y) * .55 + .1, -.35 + (e.p.z - .85) * .5); e.L.forEach((o, i) => { const k = (i + .3) / 7.2, u = 1 - k; o.position.set(u * u * e.a.x + 2 * u * k * mid.x + k * k * e.p.x, u * u * e.a.y + 2 * u * k * mid.y + k * k * e.p.y, u * u * e.a.z + 2 * u * k * mid.z + k * k * (e.p.z - .22)); });
      }
      const w = 1 + .025 * Math.sin(t0 * 2.4), k = Math.min(1, born / .3) * 1.12; b.scale.set(k / w + .001, k * w + .001, k / w + .001); b.position.y = mv ? Math.abs(Math.sin(t0 * 6)) * .05 : 0; if (AS) (sk ||= skin(g))(N, E9, t0, mv);
    }; return g;
  }

  // ---- 독가시: 가시 앞뒤로 독 방울 ----
  function shot(q) { const g = new T.Group(), i = new T.Group(), c = tn(cone(), THORN, 0, 0, .1, .05), p = new T.Mesh(ball(), basic(0x9be34a, .75)), o = new T.Mesh(ball(), basic(0xb55cff, .45)); c.scale.set(.24, .75, .24); c.rotation.x = PI / 2; p.scale.set(.16, .16, .26); o.scale.set(.1, .1, .34); o.position.z = -.3; i.add(c, p, o); g.add(i); return g; }

  // ---- 늪의 거품. 늪 바닥과 바위는 맵 그림(floor-wave.webp·lairs.glb)에 있다 ----
  let bog = null; const BB = [];
  function swamp(s, dt) {
    const at = !DARKM && !s.rf && CFG.wave.lair.at[3]; if (!at) { if (bog) bog.visible = false; return; }
    if (!bog) { bog = new T.Group();
      for (let i = 0; i < 7; i++) { const b = new T.Mesh(ball(), new T.MeshBasicMaterial({ color: 0x8fc85a })); b.userData = { a: i * 2.4, r: .8 + (i * .37) % 1.6, t: i * .5 }; bog.add(b); BB.push(b); } bog.position.set(X(at[0]), 0, Z(at[1])); scene.add(bog); }
    bog.visible = true; for (const b of BB) { const u = b.userData; u.t += dt; const k = (u.t * .45) % 1; b.position.set(Math.cos(u.a) * u.r, .02 + .1 * k, Math.sin(u.a) * u.r); b.scale.setScalar(.16 * Math.sin(Math.min(1, k * 1.15) * PI) + .001); }
  }

  // ---- 눈 ----
  const almond = () => keep('hy6', () => { const s = new T.Shape(); s.moveTo(-1, 0); s.quadraticCurveTo(0, 1.05, 1, 0); s.quadraticCurveTo(0, -1.05, -1, 0); return new T.ShapeGeometry(s, 14); });
  function eye(c, big) { const g = new T.Group(), k = new T.Mesh(almond(), basic(0x14210f, .92, 1)), a = new T.Mesh(almond(), basic(c, 1, 1)), p = new T.Mesh(disc(), basic(0x1b2a12, 1, 1)); k.scale.set(1.16, 1.24, 1); p.scale.set(big ? .17 : .22, .44, 1); [k, a, p].forEach((o, i) => { o.renderOrder = 20 + i; o.position.z = i * .01; g.add(o); }); g.userData.lid = [k, a, p]; return g; }
  function lid(g, k) { const [a, b, c] = g.userData.lid; a.scale.y = .2 + 1.04 * k; b.scale.y = Math.max(.001, k); c.scale.y = .44 * Math.max(.001, k); b.visible = c.visible = k > .06; }
  const G0 = () => CFG.chief['λ'].hyd.gaze;
  function frame(s, dt) {
    if (!s || s.mode !== 'wave') { if (GZ.size || LK.size) clear(); if (bog) bog.visible = false; return; } const n = sec(); swamp(s, dt);
    for (const [id, z] of GZ) {
      const m = s.m.find(m => m.id === id && m.hp > 0), v = m && MV.get(id), t = n - z.t, G = G0(); if (!v || m.la !== 'gaze' && t > .3 || t > G.end + .3) { drop(z.g); drop(z.f); GZ.delete(id); for (const [j, o] of LK) { drop(o.g); LK.delete(j); } continue; }
      const o = cl(t / G.see), out = 1 - cl((t - G.see - G.hold) / .25), on = t >= G.see && t < G.see + G.hold; z.g.position.set(X(v.x), 5.1, Z(v.y)); z.g.quaternion.copy(cam.quaternion); z.g.scale.setScalar(1.15 * (.7 + .3 * o) * Math.max(.001, out)); lid(z.g, o * o);
      z.f.position.set(X(v.x), 0, Z(v.y)); const r = G.rng / U; z.a.scale.setScalar(r); z.b.scale.setScalar(Math.max(.001, r * o)); z.b.material.opacity = (on ? .3 : .17) * out; z.a.material.opacity = .7 * out;
    }
    for (const [j, o] of LK) { const h = heroAt(j); if (!h || !(s.p[j].hp > 0)) { o.g.visible = false; continue; } o.g.visible = true; o.k += ((o.on ? 1 : 0) - o.k) * (1 - Math.exp(-dt * 14)); lid(o.g, o.k); o.g.position.set(X(h.x), 4.15, Z(h.y)); o.g.quaternion.copy(cam.quaternion); o.g.scale.setScalar(.42); }
  }
  function ev(e) {
    if (e.k !== 'dk') return; const x = X(e.x), z = Z(e.y), w = e.w, at = { x: e.x, y: e.y };
    if (w === 'hyOpen') { HW.set(e.b, { h: -1, t: sec() + e.t, d: e.t, c: e.c }); emit(x, 2, z, 'poison', 10, 3, 3); snd('last', { v: .6, ...at }); }
    else if (w === 'hySpit') { if (e.t) HW.set(e.b, { h: (e.h + 1) % 3, t: sec() + e.t, d: Math.min(e.t, e.c ? .75 : .42), c: e.c }); else HW.delete(e.b); let S = SP.get(e.b); if (!S) SP.set(e.b, S = []); if (e.h > 2) S[0] = S[1] = S[2] = sec(); else S[e.h] = sec(); snd('slash', { v: .45, gap: 60, ...at }); }
    else if (w === 'hyAct') { shock(x, z, 3, e.a === 'gaze' ? 0xffd24a : 0x9be34a, .55); snd('summon', { v: .7, ...at });
      if (e.a === 'gaze') { const old = GZ.get(e.b); if (old) { drop(old.g); drop(old.f); } const g = eye(0xffc93a, 1), f = new T.Group(), a = new T.Mesh(rim(), basic(0xffd24a, .7)), b = new T.Mesh(disc(), basic(0xd8a92a, .17)); for (const q of [a, b]) { q.rotation.x = -PI / 2; q.position.y = q === a ? .06 : .05; q.renderOrder = 3; f.add(q); } scene.add(g, f); GZ.set(e.b, { t: sec(), g, f, a, b }); } }
    else if (w === 'hyLook') { let o = LK.get(e.j); if (!o) { o = { g: eye(0xffc93a), k: e.on ? 1 : 0 }; scene.add(o.g); LK.set(e.j, o); } o.on = e.on; }
    else if (w === 'hyStone') { const u = X(e.u), v = Z(e.v), g = new T.Group(); g.position.set(u, 0, v); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, r = tn(rock(), i % 2 ? 0x9a9a8c : 0x7d8074, Math.cos(a) * .52, .22, Math.sin(a) * .52, .05); r.scale.set(.27, .3 + .16 * (i % 3), .27); r.rotation.y = a * 2; g.add(r); } addFx(g, e.t, f => { const k = Math.min(1, f.t / .12) * (1 - cl((f.t - e.t + .2) / .2)); g.scale.set(1, Math.max(.001, k), 1); }); emit(u, .8, v, 'earth', 12, 3, 3); shake = Math.max(shake, .2); snd('earth', { x: e.u, y: e.v }); }
    else if (w === 'hyHit') { emit(x, 1, z, 'poison', e.im ? 2 : 7, 2.4, 2); if (!e.n) emit(x, 1, z, 'earth', e.c ? 12 : 4, e.c ? 5 : 3, 3); if (e.c) { stars(x, 1.4, z, 10, [0xff5a2a, 0xffc27a], 5, 5, .5); shake = Math.max(shake, .3); snd('maul', { v: .9, ...at }); } else snd('slash', { v: .4, gap: 70, ...at }); }
  }
  function clear() { for (const z of GZ.values()) { drop(z.g); drop(z.f); } GZ.clear(); for (const o of LK.values()) drop(o.g); LK.clear(); SP.clear(); HW.clear(); }
  return { mk, shot, ev, frame, clear, load: ask };
})();
