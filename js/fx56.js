// ---------- 시안 56: 몬스터 기술 9가지의 화면 효과 ----------
// 규칙(rules.js)의 stepMsk가 깔아 둔 예고(s.zn의 m…)와 몬스터 몸 상태(how·arm·rl·belly·stk)를 그린다. fx52.js 다음에 불러온다
// 예고 색: 빨강 = 비켜서기, 파랑 = 묶이거나 느려짐, 청록 = 디스펠, 보라 = 때려서 끊기
const Fx56 = (() => {
if (!T3) return {};
const V3 = T3.Vector3, { tn, BX, CY, SP, TR, eo, bk, cl, keep, heroPos } = Fx44.kit;
const RED = 0xff3b30, BLU = 0x2f8dff, CYA = 0x22e0cc, PUR = 0xa24dff, WH = 0xffffff;
const ZV = new Map(), BV = new Map();
const CO = (r, h, n = 10) => keep('46co' + [r, h, n], () => new T3.ConeGeometry(r, h, n));
const flat = (g, geo, c, op, r, y) => { const m = new T3.Mesh(geo, surface27(c, op)); m.rotation.x = -PI / 2; m.position.y = y; m.scale.setScalar(r); g.add(m); return m; };
const chev = () => keep('56chev', () => { const s = new T3.Shape(); [[-.32, -.5], [.12, 0], [-.32, .5], [.02, .5], [.46, 0], [.02, -.5]].forEach(([a, b], i) => s[i ? 'lineTo' : 'moveTo'](a, b)); s.closePath(); return new T3.ShapeGeometry(s); });
// ---- 바닥 예고 ----
function circle(z, c) { const g = new T3.Group(), r = z.r / U; g.position.set(X(z.x), 0, Z(z.y)); return { g, r, a: flat(g, G.disc, c, .22, r, .06), f: flat(g, G.disc, c, .38, .01, .07), e: flat(g, G.ring, c, .95, r, .08), w: flat(g, G.thin, WH, .8, r * 1.03, .085) }; }
function lane(z, c) {   // 줄 예고: 화살촉이 가는 쪽으로 흐른다
  const g = new T3.Group(), L = z.r / U, w = z.w / U; g.position.set(X(z.x), 0, Z(z.y)); g.rotation.y = Math.atan2(-z.dy, z.dx);
  const mk = (cc, op, l, ww, y, x, zz = 0) => { const m = new T3.Mesh(G.plane, surface27(cc, op)); m.rotation.x = -PI / 2; m.scale.set(l, ww, 1); m.position.set(x, y, zz); g.add(m); return m; };
  mk(c, .24, L, w, .06, L / 2); const f = mk(c, .4, .01, w, .07, 0); for (const s of [-1, 1]) mk(c, .95, L, .07, .08, L / 2, s * w / 2);
  const n = Math.max(2, Math.round(L / .9)), q = Array.from({ length: n }, () => { const m = new T3.Mesh(chev(), surface27(WH, .75)); m.rotation.x = -PI / 2; m.scale.setScalar(w * .62); g.add(m); return m; });
  return { g, L, w, f, q };
}
const flow = (v, k, now) => { v.f.scale.x = Math.max(.01, v.L * k); v.f.position.x = v.L * k / 2; v.q.forEach((m, i) => { const u = ((i + now / 260) % v.q.length) / v.q.length; m.position.set(u * v.L, .09, 0); m.material.opacity = .75 * Math.sin(u * PI) + .1; }); };
const fill = (v, k, now) => { v.f.scale.setScalar(Math.max(.01, v.r * k)); v.e.material.opacity = .65 + .3 * Math.sin(now / 60); };
function thornG() { const g = new T3.Group(), t = tn(CO(.12, 1.35, 6), 0x7a4a22, 0, .68, 0, .05), w = tn(CO(.075, .6, 6), 0xfff0c8, 0, .26, 0, .035), b = tn(CO(.12, .4, 6), 0x7a4a22, 0, 1.55, 0, .05); t.rotation.x = w.rotation.x = PI; g.add(t, w, b); return g; }   // 떨어지는 가시: 양 끝이 뾰족하고 아래 끝이 희다
function spikeG(h) { const g = new T3.Group(), b = tn(CO(.21, h, 6), 0x7a4a22, 0, h / 2, 0, .06), w = tn(CO(.1, h * .46, 6), 0xfff0c8, 0, h * .79, 0, .035); g.add(b, w); return g; }   // 땅에서 솟은 가시
function clawG() {   // 집게: 땅에서 올라오는 두 발톱
  const g = new T3.Group(), L = [-1, 1].map(s => { const h = new T3.Group(), a = tn(TR(.55, .15, 8, 14, PI * .62), 0x6f7f9c, 0, 0, 0, .08), t = tn(CO(.15, .36, 7), 0xe8eefc, 0, 0, 0, .06); a.rotation.z = PI * .08; const q = PI * .7; t.position.set(Math.cos(q) * .55, Math.sin(q) * .55, 0); t.rotation.z = q; h.add(a, t); h.scale.x = -s; h.position.x = s * .1; g.add(h); return h; }); g.userData.L = L; return g;
}
const MK = {
  mBite: z => { const v = circle(z, BLU); v.c = clawG(); v.c.scale.setScalar(1.7); v.g.add(v.c); return v; },
  mRain: z => { const v = circle(z, RED); v.p = Array.from({ length: 6 }, (_, i) => { const m = thornG(), a = i * 2.4, r = i ? v.r * .72 : 0; m.position.set(Math.cos(a) * r, 9, Math.sin(a) * r); m.rotation.z = -.12; m.visible = false; v.g.add(m); return m; }); return v; },
  mBack: z => lane(z, RED), mRoll: z => lane(z, RED), mTong: z => lane(z, RED),
  mLatch: z => circle(z, BLU), mHop: z => circle(z, RED), mSlam: z => circle(z, RED),
  mHowl: z => { const v = circle(z, PUR); v.a.material.opacity = .1; v.b = Array.from({ length: 3 }, () => flat(v.g, G.ring, PUR, .8, .1, .1)); return v; },
  mArm: z => { const v = circle(z, CYA); v.s = Array.from({ length: 8 }, (_, i) => { const m = tn(keep('56rk', () => new T3.DodecahedronGeometry(.3, 0)), i % 2 ? 0x8d97ab : 0x74809a, 0, 0, 0, .07); v.g.add(m); return m; }); return v; },
  mGoo: z => { const g = new T3.Group(), r = z.r / U; g.position.set(X(z.x), 0, Z(z.y)); const v = { g, r, a: flat(g, G.disc, 0x1f6fd8, .5, r, .06), i: flat(g, G.disc, 0x57b4ff, .5, r * .72, .07), e: flat(g, G.ring, 0x9fd8ff, .95, r, .08) }; v.d = Array.from({ length: 5 }, (_, i) => { const m = tn(SP(.16), 0x58b8ff, Math.cos(i * 2.5) * r * .6, .06, Math.sin(i * 2.5) * r * .6, .05); g.add(m); return m; }); return v; }
};
const UP = {
  mBite(z, v, k, t, dt, now) { fill(v, k, now); const u = k < .85 ? .2 + .5 * k : 1; v.c.position.set(0, -.75 + .85 * eo(cl(k * 1.3)), 0); v.c.quaternion.copy(cam.quaternion); v.c.rotation.x *= .35; v.c.userData.L.forEach((h, i) => { h.rotation.z = (i ? 1 : -1) * (.75 - .1 * Math.sin(now / 45)) * (u < 1 ? 1 : .6); }); },
  mRain(z, v, k, t, dt, now) { fill(v, k, now); v.p.forEach((m, i) => { const q = t - i * .015; m.visible = q < .32; m.position.y = Math.max(.15, q * 30); }); },
  mBack(z, v, k, t, dt, now) { flow(v, k, now); const m = MV.get(z.src); if (m) { m.g.rotation.y = m.face = Math.atan2(z.dx, z.dy); m.g.position.x += Math.sin(now / 22) * .04; if (rnd() < dt * 26) emit(m.g.position.x - z.dx * .5, .15, m.g.position.z - z.dy * .5, 'earth', 1, 1.6, 1.4); } },
  mRoll(z, v, k, t, dt, now) { flow(v, k, now); },
  mTong(z, v, k, t, dt, now) { flow(v, k, now); const m = MV.get(z.src); if (m) { m.g.rotation.y = m.face = Math.atan2(z.dx, z.dy); m.g.scale.set(1 + .12 * k, 1 - .1 * k, 1 + .06 * k); v.sq = m; } },
  mLatch(z, v, k, t, dt, now) { fill(v, k, now); const m = MV.get(z.src); if (m && t < .3) { const u = eo(1 - t / .3); m.g.position.x += (X(z.x) - m.g.position.x) * u; m.g.position.z += (Z(z.y) - m.g.position.z) * u; } },
  mHop(z, v, k, t, dt, now) { fill(v, k, now); const m = MV.get(z.src), A = CFG.msk.j.air; if (!m) return; v.sq = m; if (t > A) { const q = cl(k * 2); m.g.scale.set(1 + .25 * q, 1 - .3 * q + .04 * Math.sin(now / 35), 1 + .25 * q); } else { const u = 1 - t / A; m.g.position.y += Math.sin(u * PI) * 2.3; m.g.scale.set(.88, 1.2, .88); } },
  mSlam(z, v, k, t, dt, now) { fill(v, k, now); const m = MV.get(z.src); if (m) { v.sq = m; if (t < .4) m.g.position.y += Math.sin(cl(1 - t / .4) * PI) * 1.9; else m.g.scale.set(1 + .1 * k, 1 - .16 * k, 1 + .1 * k); } },
  mHowl(z, v, k, t, dt, now) { fill(v, k, now); v.f.material.opacity = .14; v.b.forEach((m, i) => { const u = (now / 900 + i / 3) % 1; m.scale.setScalar(.3 + v.r * u); m.material.opacity = .9 * (1 - u); }); const m = MV.get(z.src); if (m) { m.g.rotation.x = -.28 - .05 * Math.sin(now / 30); if (rnd() < dt * 14) emit(m.g.position.x, 1.6, m.g.position.z, 'plain', 1, 2, 2.6, 0xc99bff); } },
  mArm(z, v, k, t, dt, now) { v.g.position.set(X(z.x), 0, Z(z.y)); fill(v, k, now); v.s.forEach((m, i) => { const a = i / 8 * PI * 2 + now / 500, r = 2.6 - 1.4 * eo(k); m.position.set(Math.cos(a) * r, .3 + eo(k) * (1 + .5 * (i % 3)), Math.sin(a) * r); m.rotation.set(now / 300 + i, now / 260, 0); }); },
  mGoo(z, v, k, t, dt, now) { const u = Math.min(1, bk(cl((z.t0 - t) / .25))) * cl(t / .5); v.g.scale.set(u + .001, 1, u + .001); v.i.scale.setScalar(v.r * (.72 + .05 * Math.sin(now / 190))); v.d.forEach((m, i) => { const q = (now / 900 + i * .37) % 1; m.scale.setScalar(Math.max(.01, Math.sin(q * PI))); m.position.y = .04 + q * .16; }); }
};
const free = v => { if (v.sq && v.sq.g) v.sq.g.scale.setScalar(1); scene.remove(v.g); release27(v.g); };
function syncZ(s, now, dt) {
  const seen = new Set();
  for (const z of s.zn) {
    if (!MK[z.k]) continue; const t = z.at ? z.t - (now - z.at) / 1000 : z.t, k = cl(1 - t / z.t0); let v = ZV.get(z.id); if (!v) { v = MK[z.k](z); scene.add(v.g); ZV.set(z.id, v); } seen.add(z.id); UP[z.k](z, v, k, t, dt, now);
  }
  for (const [id, v] of ZV) if (!seen.has(id)) { free(v); ZV.delete(id); }
}
// ---- 몬스터 몸에 붙는 것 ----
function plates() { const g = new T3.Group(); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, m = tn(keep('56pl', () => new T3.BoxGeometry(.62, .74, .2)), i % 2 ? 0x8893aa : 0x9aa6bd, Math.cos(a) * 1.12, .75 + (i % 2) * .62, Math.sin(a) * 1.12, .07, 0x0a3a38); m.rotation.y = -a + PI / 2; m.rotation.z = (i % 3 - 1) * .12; g.add(m); } const h = new T3.Mesh(SP(1.35), light27(CYA, .16)); h.position.y = 1.1; g.add(h); const r = flat(g, G.ring, CYA, .95, 1.5, .08); g.userData = { h, r }; return g; }
function brkBar() { const d = document.createElement('div'); d.className = 't56'; d.innerHTML = '<b>때려서 끊기</b><i><s></s></i>'; labs.append(d); return d; }
function syncB(s, now, dt) {
  const seen = new Set();
  for (const m of s.m) {
    if (!(m.how || m.arm > 0 || m.rl || m.belly > 0 || m.stk || m.hst > s.time)) continue; const v = MV.get(m.id); if (!v) continue; seen.add(m.id);
    let b = BV.get(m.id); if (!b) BV.set(m.id, b = { v, t: 0 }); b.t += dt; b.v = v; const x = v.g.position.x, z = v.g.position.z;
    if (m.arm > 0) { if (!b.p) { b.p = plates(); scene.add(b.p); b.t = 0; } const u = bk(cl(b.t / .3)); b.p.position.set(x, 0, z); b.p.rotation.y = now / 1400; b.p.scale.setScalar(Math.max(.01, u)); b.p.userData.h.material.opacity = .12 + .08 * Math.sin(now / 130); b.p.userData.r.material.opacity = m.arm < 2 ? .4 + .5 * Math.sin(now / 60) : .9; } else if (b.p) { release27(b.p); b.p = null; }
    if (m.how) { if (!b.d) b.d = brkBar(); v3.set(x, (v.labY || 2) + .75, z).project(cam); b.d.style.transform = `translate(${((v3.x * .5 + .5) * VW).toFixed(1)}px,${((-v3.y * .5 + .5) * VH).toFixed(1)}px) translate(-50%,-100%)`; b.d.lastChild.firstChild.style.width = (cl(m.brk / m.brk0) * 100).toFixed(0) + '%'; } else if (b.d) { b.d.remove(); b.d = null; }
    if (m.rl) { b.a = (b.a || 0) + dt * 17; v.g.rotation.y = b.a; v.g.position.y += .12; b.rl = 1; if (rnd() < dt * 45) emit(x, .15, z, 'earth', 1, 2.4, 1.8); }
    if (m.belly > 0) { const u = eo(cl((CFG.msk.q.belly - m.belly) / .28)), e = cl(m.belly / .25), q = Math.min(u, e), H = Math.max(.9, (window.TOON_MLY?.q || 1.3) - .3); v.g.rotation.z = PI * q + Math.sin(now / 75) * .16 * q; v.g.position.y = H * .86 * q + Math.sin(u * PI) * .8; if (v.g.monModel) v.g.monModel.ground.visible = q < .3; b.up = 1; if (rnd() < dt * 5) stars(x, 1.2, z, 1, 0xffe27a, 1, 2, .4); }
    if (m.stk) { const h = heroPos(m.stk - 1), a = now / 300 + m.id; v.g.position.set(h.x + Math.cos(a) * .34, 1.75 + Math.sin(now / 70) * .07, h.z + Math.sin(a) * .34); v.g.rotation.y = -a - PI / 2; if (rnd() < dt * 9) emit(h.x, 1.4, h.z, 'plain', 1, 1, 1.6, 0xff4d6a); }
    if (m.hst > s.time && rnd() < dt * 11) emit(x, .2, z, 'plain', 1, .5, 2.4, 0xc99bff);
  }
  for (const [id, b] of BV) if (!seen.has(id)) { if (b.p) release27(b.p); if (b.d) b.d.remove(); if (b.v.g) { b.v.g.rotation.z = 0; if (b.v.g.monModel) b.v.g.monModel.ground.visible = true; } BV.delete(id); }
  for (const v of MV.values()) if (v.g.rotation.x && !s.zn.some(z => z.k === 'mHowl' && z.src === v.id)) v.g.rotation.x = 0;
}
// ---- 공포: 머리 위의 보라 유령, 떨리는 몸 ----
const FV = seats(() => null);
function ghostG() { const g = new T3.Group(), P = 0x7a3fd0, h = tn(SP(.42), P, 0, .2, 0, .07, 0x2a0a5a), b = tn(CY(.42, .46, .42, 12), P, 0, 0, 0, .07, 0x2a0a5a); g.add(h, b); g.userData.f = [-1, 0, 1].map(i => { const q = tn(SP(.16), P, i * .29, -.24, 0, .06, 0x2a0a5a); g.add(q); return q; }); for (const s of [-1, 1]) { const e = tn(SP(.115), 0xffffff, s * .16, .24, .38, .02, 0xaaaaaa), i = tn(SP(.05), 0x1a0a2a, s * .16, .23, .48, 0); g.add(e, i); } const m = tn(SP(.1), 0x1a0a2a, 0, .02, .42, 0); m.scale.y = 1.5; g.add(m); return g; }
function syncF(s, now, dt) {
  for (let i = 0; i < SEATS; i++) {
    const p = s.p[i], h = HV[i], on = p && p.hp > 0 && p.fear > 0 && h && h.g.visible; let v = FV[i];
    if (!on) { if (v) { scene.remove(v.g); release27(v.g); FV[i] = null; } continue; }
    if (!v) { v = FV[i] = { g: ghostG(), t: 0 }; scene.add(v.g); } v.t += dt; const c = heroPos(i);
    h.g.position.x += Math.sin(now / 16) * .07; v.g.position.set(c.x + Math.sin(now / 160) * .12, (h.top || 2.45) + 1.95 + Math.sin(now / 120) * .09, c.z); v.g.quaternion.copy(cam.quaternion); v.g.rotateZ(Math.sin(now / 90) * .14); v.g.scale.setScalar(1.35 * Math.max(.01, bk(cl(v.t / .2)))); v.g.userData.f.forEach((q, n) => { q.position.y = -.24 + Math.sin(now / 70 + n * 2) * .05; });
    if (rnd() < dt * 22) emit(c.x, 1.5 + rnd() * .6, c.z, 'plain', 1, 2.2, 1.6, rnd() < .5 ? 0x9fd8ff : 0xb48aff);
  }
}
// ---- 한 번 터지는 것 ----
function sx(e) {
  const x = X(e.x), z = Z(e.y), r = (e.r || 40) / U;
  switch (e.w) {
    case 'mBite': { const c = clawG(); c.scale.setScalar(1.7); c.quaternion.copy(cam.quaternion); c.rotation.x *= .35; addFx(c, e.n ? .75 : .4, (f, k) => { c.position.set(x, .1 - (k > .7 ? (k - .7) * 3 : 0), z); c.userData.L.forEach((h, i) => { h.rotation.z = (i ? 1 : -1) * (.6 * (1 - cl(k * 9)) - .12); }); }); shock(x, z, r, e.n ? 0x6fb6ff : 0xd8d0c0, .3); stars(x, .9, z, e.n ? 8 : 3, [0x9fd0ff, WH], 3, 3, .42); if (e.n) shake = Math.max(shake, .12); return true; }
    case 'mRain': { shock(x, z, r, 0xffb08a, .28); emit(x, .15, z, 'earth', 8, 3, 2); const g = new T3.Group(); for (let i = 0; i < 8; i++) { const m = spikeG(i ? .8 + (i % 3) * .16 : 1.3), a = i * 2.4, q = i ? r * (.5 + (i % 2) * .28) : 0; m.position.set(Math.cos(a) * q, 0, Math.sin(a) * q); m.rotation.set(Math.sin(a) * q * .5, 0, -Math.cos(a) * q * .5); g.add(m); } addFx(g, .75, (f, k) => { g.position.set(x, k > .7 ? -(k - .7) * 5 : 0, z); g.scale.y = Math.max(.01, bk(cl(k * 7))); }); return true; }
    case 'mBack': streak(x, z, x + e.dx * r, z + e.dy * r, 0xffb27a, 1, .3); for (let i = 0; i < 5; i++) emit(x + e.dx * r * i / 5, .2, z + e.dy * r * i / 5, 'earth', 4, 2.4, 2); shake = Math.max(shake, .14); return true;
    case 'mLatch': shock(x, z, r * 1.2, 0x6fb6ff, .25); emit(x, .8, z, 'dark', 6, 2, 2); return true;
    case 'mShake': stars(x, 1.5, z, e.n ? 9 : 3, [0xffe27a, WH], 4, 3, .42); if (e.n) burst(x, 1.4, z, 0xffe27a, 1.5, .2); return true;
    case 'mFear': burst(x, 1.6, z, 0x8a4ae0, 2.4, .26); shock(x, z, 1.3, 0xa56bff, .35); stars(x, 1.7, z, 8, [0xb48aff, WH], 4, 3, .45); return true;
    case 'mFlip': shock(x, z, 1.3, 0xe0d0b0, .35); emit(x, .2, z, 'earth', 9, 2.6, 2.6); return true;
    case 'mHowl': shock(x, z, r * 1.15, PUR, .55); burst(x, 1.4, z, PUR, 3, .3); shake = Math.max(shake, .2); return true;
    case 'mCut': burst(x, 1.4, z, 0xffe27a, 2.6, .24); stars(x, 1.5, z, 14, [0xffe27a, 0xc99bff, WH], 5, 4, .5); shock(x, z, 1.5, 0xc99bff, .35); return true;
    case 'mArm': shock(x, z, 1.9, CYA, .4); burst(x, 1.1, z, CYA, 2.6, .24); shake = Math.max(shake, .14); return true;
    case 'mClang': vring(x, 1.1, z, Math.atan2(cam.position.x - x, cam.position.z - z), 0x8ff8ea, .8, .2); stars(x, 1.2, z, 3, [0x8ff8ea, WH], 3, 2, .28); return true;
    case 'mStrip': burst(x, 1.2, z, CYA, 3.2, .28); shock(x, z, 2.2, CYA, .45); scatter27(keep('56rk', () => new T3.DodecahedronGeometry(.3, 0)), x, .7, z, 14, 0x9aa6bd, 2.6, .7); stars(x, 1.3, z, 12, [0x8ff8ea, WH], 5, 4, .5); shake = Math.max(shake, .22); return true;
    case 'mHop': shock(x, z, r * 1.1, 0x7cc6ff, .35); emit(x, .3, z, 'plain', 14, 4, 3.4, 0x58b8ff); return true;
    case 'mTong': { const L = e.len / U, g = new T3.Group(), b = tn(CY(.13, .16, 1, 8), 0xff6f91, 0, 0, 0, .07), t = tn(SP(.28), 0xff8fab, 0, 0, 0, .08); b.rotation.x = PI / 2; g.add(b, t); g.rotation.y = Math.atan2(e.dx, e.dy); addFx(g, e.n ? .42 : .32, (f, k) => { const u = k < .3 ? eo(k / .3) : 1 - eo((k - .3) / .7), l = Math.max(.05, L * u); g.position.set(x, .85, z); b.scale.set(1, 1, 1); b.scale.y = l; b.position.z = l / 2; t.position.z = l; }); if (e.n) burst(x + e.dx * L, 1, z + e.dy * L, 0xff8fab, 1.6, .2); return true; }
    case 'mSlam': shock(x, z, r, 0xffa070, .42); shock(x, z, r * .6, 0xfff0d0, .28); emit(x, .2, z, 'earth', 22, 5, 3.4); shake = Math.max(shake, .3); return true;
  }
  return false;
}
function clear() { for (const v of ZV.values()) free(v); ZV.clear(); for (const b of BV.values()) { if (b.p) release27(b.p); if (b.d) b.d.remove(); } BV.clear(); FV.forEach((v, i) => { if (v) { scene.remove(v.g); release27(v.g); FV[i] = null; } }); }
return { sync(s, now, dt) { syncZ(s, now, dt); syncB(s, now, dt); syncF(s, now, dt); }, sx, clear, kit: { lane, flow, circle, fill } };
})();
const syncMsk56 = Fx56.sync || (() => {}), sxFx56 = Fx56.sx || (() => false), reset56 = Fx56.clear || (() => {});
