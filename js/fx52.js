// ---------- 시안 52: 먼 거리 스킬 6개의 화면 효과 ----------
// 규칙(rules.js)의 s.fo net·farr·iorb·cloud·ball과 몸 상태 ba(검은 화살)를 그린다. fx46.js 다음에 불러온다 (만드는 도구는 Fx44.kit을 같이 쓴다)
const FV52 = new Map(), HX52 = seats(() => ({}));
const Fx52 = (() => {
if (!T3) return {};
const V3 = T3.Vector3, { tn, BX, CY, SP, TR, GR, heroPos, eo, bk, cl, keep } = Fx44.kit;
const own = g => GR(...g), CO = (r, h, n = 10) => keep('46co' + [r, h, n], () => new T3.ConeGeometry(r, h, n));
const flat = (geo, c, op, r, y = .06) => { const m = new T3.Mesh(geo, surface27(c, op)); m.rotation.x = -PI / 2; m.position.y = y; m.scale.setScalar(r); return m; };
const line = (m, a, b, w) => { m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.set(w, w, Math.max(.01, a.distanceTo(b))); };
const who = id => { if (id < 0) { const h = HV[-id - 1]; return h ? { x: X(h.x), z: Z(h.y), top: h.top || 2.45, r: .62 } : null; } const v = MV.get(id); return v ? { x: v.g.position.x, z: v.g.position.z, top: v.labY || 1.6, r: .5 } : null; };
const stick = (id, life, g, up) => addFx(g, life, (f, k, dt) => { const q = who(id); if (!q || !Game.s) { g.visible = false; return; } g.position.set(q.x, 0, q.z); if (up) up(k, dt, q); });
// ---- 모양 ----
const starG = () => keep('52star', () => { const s = new T3.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? .17 : .4; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return new T3.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }).translate(0, 0, -.06); });
function mArrow() {   // 먼 별 화살: 별 촉이 달린 큰 화살 (앞 = +z)
  const g = new T3.Group(), s = tn(CY(.07, .07, 1.7, 8), 0xb9803e, 0, 0, -.35, .07), t = tn(CO(.3, .62, 4), 0xffe27a, 0, 0, .72, .09, 0x6a4a00), st = tn(starG(), 0xffd23c, 0, 0, .3, .09, 0x7a5200);
  s.rotation.x = t.rotation.x = PI / 2; g.add(s, t, st); for (let i = 0; i < 3; i++) { const f = tn(BX(.04, .34, .5), i ? 0xfff3d0 : 0x57b0ff, 0, 0, 0, .05), h = new T3.Group(); f.position.set(0, .2, -1.08); f.rotation.x = -.35; h.add(f); h.rotation.z = i * PI * 2 / 3; g.add(h); }
  g.userData.st = st; return g;
}
function mNet(r) {   // 그물: 테두리 + 엮은 줄 + 추 (xy 평면)
  const g = new T3.Group(), C = 0xe8cf98; g.add(tn(TR(r, .05, 7, 24), C, 0, 0, 0, .05));
  for (const a of [0, PI / 2]) for (const o of [-.5, 0, .5]) { const L = 2 * r * Math.sqrt(1 - o * o), m = tn(CY(.03, .03, L, 5), C, 0, 0, 0, .04); m.position.set(a ? 0 : o * r, a ? o * r : 0, 0); m.rotation.z = a; g.add(m); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.add(tn(SP(.1), 0x7a8496, Math.cos(a) * r, Math.sin(a) * r, 0, .05)); } return g;
}
function mWrap() {   // 몸을 덮은 그물
  const g = new T3.Group(), C = 0xe8cf98; for (const [y, r] of [[.12, .78], [.62, .74], [1.1, .6], [1.5, .36]]) { const m = tn(TR(r, .035, 6, 22), C, 0, y, 0, .04); m.rotation.x = PI / 2; g.add(m); }
  for (let i = 0; i < 4; i++) { const m = tn(TR(.8, .035, 6, 22, PI), C, 0, .1, 0, .04); m.scale.y = 1.95; m.rotation.y = i * PI / 4; g.add(m); } for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.add(tn(SP(.1), 0x7a8496, Math.cos(a) * .8, .1, Math.sin(a) * .8, .05)); } return g;
}
function mOrb(c) {   // 환영 구슬: 속이 비치는 구슬 + 두 고리 + 안의 별
  const g = new T3.Group(), s = tn(starG(), 0xfff4ff, 0, 0, 0, .06, 0x5a2a8a), b = new T3.Mesh(SP(.5), surface27(0xa66bff, .42)), r1 = tn(TR(.62, .045, 7, 28), 0xffd26a, 0, 0, 0, .04, 0x4a3000), r2 = tn(TR(.62, .045, 7, 28), 0x7fe9ff, 0, 0, 0, .04, 0x0a3a4a), h = new T3.Mesh(SP(.7), light27(0x9a5cff, .22));
  s.scale.setScalar(.8); g.add(s, b, r1, r2, h); g.userData = { s, r1, r2, b }; return g;
}
function mCloud() {   // 심술 난 먹구름
  const g = new T3.Group(); for (const [x, y, z, r, c] of [[0, .08, 0, .56, 0x66708c], [-.58, -.04, .04, .42, 0x5b6480], [.6, -.02, 0, .44, 0x5b6480], [-.26, .34, -.1, .42, 0x7c87a4], [.32, .3, -.08, .4, 0x7c87a4], [0, -.1, .34, .38, 0x6d7794]]) g.add(tn(SP(.5), c, x, y, z, .07)).children.at(-1).scale.setScalar(r / .5);
  for (const s of [-1, 1]) { const e = tn(SP(.1), 0xfff4b0, s * .2, .06, .68, 0, 0x887000), b = tn(BX(.26, .06, .06), 0x23283a, s * .2, .2, .7, 0); b.rotation.z = s * .45; g.add(e, b); } return g;
}
function mBall(c) {   // 풍선: 줄과 추가 달려 둥실둥실
  const g = new T3.Group(), h = new T3.Group(), b = tn(SP(.46), c, 0, 0, 0, .09, new T3.Color(c).multiplyScalar(.22).getHex()), k = tn(CO(.11, .16, 8), c, 0, -.52, 0, .05), hi = new T3.Mesh(SP(.1), fmat(0xffffff, .8)); b.scale.y = 1.14; hi.position.set(-.17, .24, .34); hi.scale.set(1, 1.5, .6); const m4 = Set104.make('balloon', c);
  const st = tn(starG(), 0xfff2b0, 0, .02, .43, .04, 0x4a3a00); st.scale.setScalar(.55); m4 ? h.add(m4) : h.add(b, k, hi, st); h.position.y = 1.35; g.add(h, tn(CY(.09, .13, .14, 10), 0x7a8496, 0, .07, 0, .05)); const l = new T3.Mesh(G.seg, fmat(0xfff6e0, .9)); g.add(l); g.userData = { h, l }; return g;
}
function mk(F) {
  const v = { k: F.k, o: F.o, x: F.x, y: F.y, born: 0 }, g = v.g = new T3.Group(), c = teamCol(F.o), foe = !mySide(F.o);
  switch (F.k) {
    case 'net': v.n = mNet(F.r / U + .1); g.add(v.n); break;
    case 'farr': v.a = mArrow(); v.r = flat(G.ring, foe ? 0xff6a5a : 0xffe27a, .7, F.r / U + .1, .07); v.h = new T3.Mesh(SP(.55), light27(0xffd84a, .2)); g.add(v.a, v.h, v.r); break;
    case 'iorb': v.q = mOrb(c); v.r = flat(G.ring, c, .85, .62, .07); v.d = flat(G.disc, 0x9a5cff, .28, .6, .05); g.add(v.q, v.r, v.d); break;
    case 'cloud': { const r = F.r / U; v.c = mCloud(); v.c.scale.setScalar(.95); v.c.position.y = 2.75; v.d = flat(G.disc, 0x2a4668, .3, r, .05); v.r = flat(G.ring, foe ? 0xff6a5a : 0x7fc4ff, .85, r * 1.02, .07); v.n = 34; v.f = new T3.InstancedMesh(G.seg, surface27(0xa8dcff, .85), v.n); v.f.frustumCulled = false; v.p = Array.from({ length: v.n }, () => [Math.sqrt(rnd()) * r * .95, rnd() * 6.3, rnd()]); g.add(v.c, v.d, v.r, v.f); break; }
    case 'ball': { v.b = mBall([[0x3d8bff, 0xff4d5e][F.o && 1], [0x44c2ff, 0xff7a3c][F.o && 1], [0x7b6bff, 0xff5aa8][F.o && 1]][F.id % 3]); v.r = flat(G.thin, c, .5, F.r / U, .06); v.d = flat(G.disc, c, .1, F.r / U, .04); g.add(v.b, v.r, v.d); v.k0 = [F.dx, F.dy]; v.L = []; break; }
  }
  scene.add(g); return v;
}
const yaw = (x, z) => Math.atan2(cam.position.x - x, cam.position.z - z);   // 얼굴이 늘 카메라를 본다 (세로·가로·손님 화면 모두)
const V0 = new V3(), D3 = new T3.Object3D();
const DRAW = {
  net(F, v, dt, now) { const k = eo(v.born / .28); v.g.position.set(X(v.x), 1, Z(v.y)); v.g.rotation.y = Math.atan2(F.dx, F.dy); v.n.scale.setScalar(.25 + .85 * k); v.n.rotation.z = now / 160; if (rnd() < dt * 30) emit(X(v.x), 1, Z(v.y), 'plain', 1, .8, .6, 0xe8d8b0); },
  farr(F, v, dt, now) {   // 멀리 갈수록 커지고 붉은 금빛으로 뜨거워진다 = 기절이 길어진다
    const x = X(v.x), z = Z(v.y), on = !(F.w > 0); if (on) v.fly = (v.fly || 0) + dt; const k = cl((v.fly || 0) * SK.fstar.v / SK.fstar.rng), s = (on ? .8 + k * .75 : .45 + .35 * eo(v.born / .3)); v.g.position.set(x, 0, z); v.g.rotation.y = Math.atan2(F.dx, F.dy);
    v.a.position.y = 1.1; v.a.scale.setScalar(s); v.a.rotation.z = on ? now / 260 : 0; v.a.userData.st.rotation.z = now / 120; v.h.position.set(0, 1.1, .3); v.h.scale.setScalar(s * (1 + .1 * Math.sin(now / 50))); v.h.material.opacity = .12 + k * .25; v.h.material.color.setHex(k > .66 ? 0xff7a2a : k > .33 ? 0xffc23a : 0xfff0a0);
    if (on) { v.tr = (v.tr || 0) + dt; if (v.tr > .035) { v.tr = 0; stars(x - F.dx * .7, 1.1, z - F.dy * .7, 1 + (k > .5), k > .6 ? [0xff9a3a, 0xffe27a] : [0xffe27a, 0xffffff], 1, .8, .3 + k * .3); } }
  },
  iorb(F, v, dt, now, s) {
    const x = X(v.x), z = Z(v.y), k = bk(v.born / .25), U0 = v.q.userData; v.g.position.set(x, 0, z); v.q.position.y = 1.05 + Math.sin(now / 190) * .08; v.q.scale.setScalar(k); U0.r1.rotation.set(now / 300, now / 420, 0); U0.r2.rotation.set(PI / 2 + now / 380, 0, now / 350); U0.s.quaternion.copy(cam.quaternion); U0.s.rotateZ(now / 500);
    v.r.material.opacity = .55 + .35 * Math.sin(now / 90); v.r.scale.setScalar(.62 * (1 + .1 * Math.sin(now / 90))); if (rnd() < dt * 28) emit(x - F.dx * .3, 1 + rnd() * .3, z - F.dy * .3, 'plain', 1, .5, .6, rnd() < .5 ? 0xb98cff : 0x7fe9ff);
    if (F.o === Game.me && orbOn(s.p[F.o], fsk(F))) { v.t = (v.t || 0) + dt; if (v.t > .12) { v.t = 0; const c = heroPos(F.o), n = 5, w = (now / 600) % 1; for (let i = 0; i < n; i++) { const u = (i + w) / n; emit(c.x + (x - c.x) * u, .15, c.z + (z - c.z) * u, 'plain', 1, .05, .15, 0xc9a6ff); } } }   // 내 구슬: 옮겨 갈 길
  },
  cloud(F, v, dt, now) {
    const x = X(v.x), z = Z(v.y), k = bk(v.born / .35) * cl(F.t / .3); v.g.position.set(x, 0, z); v.c.scale.setScalar(Math.max(.01, 1.2 * k) * (1 + .03 * Math.sin(now / 170))); v.c.position.y = 3 + Math.sin(now / 340) * .1; v.c.rotation.y = yaw(x, z); v.r.material.opacity = .6 + .25 * Math.sin(now / 160);
    v.p.forEach(([r, a, p], i) => { const u = (now / 420 + p) % 1; D3.position.set(Math.cos(a) * r, 2.4 * (1 - u), Math.sin(a) * r); D3.rotation.set(PI / 2, 0, 0); D3.scale.set(.035, .035, .42 * k + .001); D3.updateMatrix(); v.f.setMatrixAt(i, D3.matrix); }); v.f.instanceMatrix.needsUpdate = true;
    v.s = (v.s || 0) + dt; if (v.s > .09) { v.s = 0; const a = rnd() * 6.3, r = Math.sqrt(rnd()) * F.r / U; ringFx(x + Math.cos(a) * r, z + Math.sin(a) * r, .28, 0xbfe6ff, .3); }
  },
  ball(F, v, dt, now, s) {
    const U0 = v.b.userData, x = X(F.x), z = Z(F.y), a = eo(v.born / SK[fsk(F)].arm), on = a >= 1; v.g.position.set(x, 0, z); if (!on) { const h = HV[F.o]; if (h) { const u = 1 - a; v.g.position.set(x + (X(h.x) - x) * u, Math.sin(a * PI) * 1.2, z + (Z(h.y) - z) * u); } }
    const w = Math.sin(now / 420 + F.id) * .12, y = 1.35 + Math.sin(now / 520 + F.id * 2) * .08; U0.h.position.set(w, y, 0); U0.h.rotation.z = -w * .8; const end = F.t < 2 ? .5 + .5 * Math.abs(Math.sin(now / 110)) : 1; U0.h.scale.setScalar((.35 + .65 * bk(v.born / .4)) * (F.t < 2 ? .92 + .08 * end : 1)); U0.h.rotation.y = yaw(x, z);
    line(U0.l, V0.set(0, .14, 0), new V3(w, y - .56, 0), .03); v.r.visible = v.d.visible = on; v.r.material.opacity = .35 + .15 * Math.sin(now / 240);
    const near = on ? s.fo.filter(q => q.k === 'ball' && q.o === F.o && q.id > F.id && Math.hypot(q.x - F.x, q.y - F.y) <= SK[fsk(F)].link) : [];   // 이어 터질 풍선끼리 잇는 줄
    while (v.L.length < near.length) { const m = new T3.Mesh(G.seg, surface27(0xffe9a0, .7)); scene.add(m); v.L.push(m); } v.L.forEach((m, i) => { const q = near[i]; m.visible = !!q; if (q) line(m, new V3(x, .1, z), new V3(X(q.x), .1, Z(q.y)), .06 + .02 * Math.sin(now / 120)); });
  }
};
function syncField(s, now, dt) {
  const seen = new Set();
  for (const F of (s && s.fo) || []) {
    if (!DRAW[F.k]) continue; seen.add(F.id); let v = FV52.get(F.id); if (!v) FV52.set(F.id, v = mk(F)); v.born += dt;
    const sp = F.w > 0 ? 0 : ['net', 'farr', 'iorb'].includes(F.k) ? SK[fsk(F)].v : 0; v.x += F.dx * sp * dt; v.y += F.dy * sp * dt; if (!sp || Math.hypot(F.x - v.x, F.y - v.y) > 90) { const q = F.k === 'cloud' ? Math.min(1, dt * 14) : 1; v.x += (F.x - v.x) * q; v.y += (F.y - v.y) * q; } else { v.x += (F.x - v.x) * Math.min(1, dt * 10); v.y += (F.y - v.y) * Math.min(1, dt * 10); }
    DRAW[F.k](F, v, dt, now, s);
  }
  for (const [id, v] of FV52) if (!seen.has(id)) { FV52.delete(id); if (v.L) v.L.forEach(release27); if (s && v.k === 'cloud') { emit(X(v.x), 2.6, Z(v.y), 'plain', 14, 2.4, 1.4, 0x8a93ac); } release27(v.g); }
}
function mSkull() { const g = own([tn(SP(.22), 0xf3eaff, 0, .05, 0, .06, 0x2a0a4a), tn(BX(.22, .14, .22), 0xf3eaff, 0, -.15, .03, .06, 0x2a0a4a)]); for (const s of [-1, 1]) { const e = new T3.Mesh(SP(.07), surface27(0x7a2ad0, 1)); e.position.set(s * .09, .05, .19); g.add(e); } return g; }
function syncBody(s, now, dt) {
  for (let i = 0; i < SEATS; i++) {
    const p = s && s.p[i], h = HV[i], v = HX52[i], on = !!(p && h && p.hp > 0 && h.g.visible && p.ba > 0);
    if (on && !v.g) { v.g = new T3.Group(); v.b = 0; v.q = [0, 1, 2].map(() => { const m = mSkull(); v.g.add(m); return m; }); v.r = flat(G.ring, 0x9a4aff, .8, .85); v.d = flat(G.disc, 0x2a0a4a, .4, .82, .05); v.g.add(v.r, v.d); scene.add(v.g); }
    if (!on) { if (v.g) { release27(v.g); v.g = null; } continue; }
    v.b += dt; const x = X(h.x), z = Z(h.y), k = bk(v.b / .3) * cl(p.ba * 3); v.g.position.set(x, 0, z); v.r.rotation.z = now / 500; v.q.forEach((m, n) => { const a = now / 620 + n * PI * 2 / 3; m.position.set(Math.cos(a) * 1, 1.15 + Math.sin(now / 260 + n * 2) * .15, Math.sin(a) * 1); m.quaternion.copy(cam.quaternion); m.scale.setScalar(Math.max(.01, k)); });
    if (rnd() < dt * 16) { const a = rnd() * 6.3; emit(x + Math.cos(a) * .6, .2, z + Math.sin(a) * .6, 'dark', 1, .4, 2.2); }
    for (const q of s.pr) if (q.autoKind && q.o === i) { const a = q.at ? Math.min(.2, (now - q.at) / 1000) : 0, qx = X(q.x + q.vx * a), qz = Z(q.y + q.vy * a); emit(qx, 1.1, qz, 'dark', 2, .5, .4); if (rnd() < .5) burst(qx, 1.1, qz, 0x8a3aff, .8, .14); }
  }
}
function sx(e) {
  const x = X(e.x), z = Z(e.y), tx = e.tx !== undefined ? X(e.tx) : 0, tz = e.ty !== undefined ? Z(e.ty) : 0;
  switch (e.w) {
    case 'recoil': { for (let i = 0; i < 4; i++) later(() => { ghost(e.a, .26); const c = heroPos(e.a); emit(c.x, .15, c.z, 'earth', 4, 1.6, 1.4); }, i * .055); burst(x + e.dx * .8, 1.1, z + e.dy * .8, 0xffd890, 2, .18); vring(x + e.dx * .9, 1.1, z + e.dy * .9, Math.atan2(e.dx, e.dy), 0xffe9b0, 1.2, .22); shake = Math.max(shake, .12); return true; }
    case 'netHit': { const g = mWrap(); stick(e.b, e.t, g, (k, dt, q) => { const u = k < .1 ? bk(k * 10) : k > .88 ? (1 - k) / .12 : 1; g.scale.set(q.r / .62 * (1.06 + (1 - u) * .5), Math.max(.01, u) * q.top / 2.45, q.r / .62 * (1.06 + (1 - u) * .5)); }); shock(x, z, 1.2, 0xffe9b0, .3); emit(x, .3, z, 'earth', 8, 2.6, 2); return true; }
    case 'starHit': { const n = e.t > 1.1 ? 3 : e.t > .65 ? 2 : 1; burst(x, 1, z, 0xffd23c, 1.6 + n * .7, .24); shock(x, z, .9 + n * .5, 0xffe27a, .4); stars(x, 1.1, z, 6 + n * 5, [0xffe27a, 0xffffff, 0xff9a3a], 3 + n, 4, .5); shake = Math.max(shake, .1 * n);
      const g = new T3.Group(), L = Array.from({ length: n + 1 }, () => { const m = tn(starG(), 0xffd23c, 0, 0, 0, .07, 0x7a5200); m.scale.setScalar(.55); g.add(m); return m; }); stick(e.b, e.t, g, (k, dt, q) => { const w = performance.now() / 230; L.forEach((m, i) => { const a = w + i / L.length * PI * 2; m.position.set(Math.cos(a) * .55, q.top + .15 + Math.sin(w * 2 + i) * .06, Math.sin(a) * .55); m.rotation.y = -a; }); g.scale.setScalar(1); }); return true; }
    case 'orbHit52': burst(x, 1, z, 0xb98cff, 1.7, .2); stars(x, 1, z, 7, [0xb98cff, 0x7fe9ff, 0xffffff], 4, 3, .42); return true;
    case 'orbOff': burst(x, 1, z, 0x9a5cff, 1.4, .22); stars(x, 1, z, 6, [0xb98cff, 0xffffff], 2.4, 2, .36); return true;
    case 'blink52': { streak(x, z, tx, tz, 0xb98cff, .5, .4); for (const [a, b, r] of [[x, z, 1.2], [tx, tz, 1.7]]) { shock(a, b, r, 0xb98cff, .4); burst(a, 1.1, b, 0x9a5cff, r * 1.5, .24); stars(a, 1.1, b, 10, [0xb98cff, 0x7fe9ff, 0xffffff], 4, 4, .45); } const g = mOrb(); addFx(g, .3, (f, k) => { g.position.set(tx, 1.05, tz); g.scale.setScalar((1 + eo(k) * 1.5) * (1 - k * .4)); g.traverse(o => { if (o.isMesh && o.material.userData.own) o.material.opacity *= .86; }); }); return true; }
    case 'pop52': { const r = e.r / U, c = teamCol(e.a); burst(x, 1.2, z, 0xfff0b0, r * 1.3, .16); shock(x, z, r, 0xffffff, .26); ringFx(x, z, r * 1.02, c, .42); decal(x, z, r * .8, c, .28, .8); scatter27(keep('52bit', () => new T3.BoxGeometry(1.7, 2.3, .4)), x, 1.1, z, 16, c, r * 1.15, .6); stars(x, 1.2, z, 10, [0xffe27a, 0xffffff, c], 5, 4, .5); emit(x, .8, z, 'plain', 8, 4, 3, 0xfff2d0); shake = Math.max(shake, .2); return true; }
    case 'ballOff': emit(x, 1.3, z, 'plain', 8, 1.6, 2.4, 0xdfe6f2); return true;
    case 'raise': { decal(x, z, 1, 0x3a0a6a, .7, 1.2); shock(x, z, 1.2, 0x9a4aff, .5); emit(x, .2, z, 'dark', 18, 2.2, 4); const m = mSkull(); addFx(m, .8, (f, k) => { m.position.set(x, .4 + eo(k) * 1.9, z); m.quaternion.copy(cam.quaternion); m.scale.setScalar((k < .2 ? bk(k / .2) : k > .7 ? (1 - k) / .3 : 1) * 1.7 + .01); }); return true; }
  }
  return false;
}
function clear() { for (const v of FV52.values()) { if (v.L) v.L.forEach(release27); release27(v.g); } FV52.clear(); HX52.forEach(v => { if (v.g) release27(v.g); v.g = null; }); }
return { syncField, syncBody, sx, clear };
})();
const syncField52 = Fx52.syncField, syncBody52 = Fx52.syncBody, sxFx52 = Fx52.sx, reset52 = Fx52.clear;
