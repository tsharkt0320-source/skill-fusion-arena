// ---------- 시안 64: 결계 5개의 화면 효과 ----------
// 규칙(rules.js)의 s.fo duel·cage·mire·bare·veil을 그린다. fx56.js 다음에 불러온다 (만드는 도구는 Fx44.kit을 같이 쓴다)
const FV64 = new Map();
const Fx64 = (() => {
if (!T3) return {};
const { tn, BX, CY, SP, TR, eo, bk, cl, keep } = Fx44.kit;
// 결계마다 색: w 벽, e 테두리, d 바닥, h 벽 높이, o 벽 진하기
const LOOK = {
  duel: { w: 0xff5a2c, e: 0xffd06a, d: 0xff6a3a, h: 2.1, o: .62, fl: .16 },
  cage: { w: 0x9a5cff, e: 0xe0c4ff, d: 0x7a3cff, h: 1.9, o: .6, fl: .18 },
  mire: { w: 0x66c8ff, e: 0xd8f4ff, d: 0x5ab4ff, h: .55, o: .5, fl: .26 },
  bare: { w: 0xffc23c, e: 0xfff0b8, d: 0xffb83a, h: .7, o: .55, fl: .2 },
  veil: { w: 0x2a1650, e: 0x9a6aff, d: 0x150a30, h: 0, o: .5, fl: .62 }
};
const flat = (geo, c, op, y) => { const m = new T3.Mesh(geo, surface27(c, op)); m.rotation.x = -PI / 2; m.position.y = y; return m; };
const wallTex = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.55, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 128, 64); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(i * 16, 12, 3, 52); }
  t = new T3.CanvasTexture(c); t.wrapS = T3.RepeatWrapping; t.repeat.x = 4; return t; }; })();
function mSword() { const g = new T3.Group(); g.add(tn(BX(.2, 1.15, .07), 0xe8eef8, 0, .62, 0, .06, 0x3a1408), tn(BX(.56, .12, .14), 0xffc24a, 0, 1.22, 0, .05), tn(CY(.06, .06, .36, 7), 0x7a3a22, 0, 1.44, 0, .05), tn(SP(.1), 0xffc24a, 0, 1.66, 0, .05)); return g; }   // 땅에 꽂힌 칼
function mSpike() { const m = tn(keep('64sp', () => new T3.ConeGeometry(.2, 1.7, 5)), 0x7a48d8, 0, .8, 0, .07, 0x1c0a48), g = new T3.Group(); g.add(m); return g; }
function mFist() { const g = new T3.Group(), C = 0xffd27a, k = 0x5a3408; const p = tn(BX(.46, .4, .4), C, 0, 0, 0, .06, k); g.add(p); for (let i = 0; i < 4; i++) g.add(tn(SP(.1), C, -.17 + i * .115, .17, .2, .04, k)); const t = tn(BX(.34, .13, .16), C, .04, -.04, .24, .04, k); g.add(t); return g; }
function mk(F) {
  const L = LOOK[F.k], g = new T3.Group(), v = { k: F.k, g, born: 0, r: F.r / U, ps: [] };
  v.d = flat(G.disc, L.d, L.fl, .05); v.e = flat(G.ring, L.e, .95, .08); g.add(v.d, v.e);
  if (L.h) { const mt = surface27(L.w, L.o); mt.map = wallTex(); v.w = new T3.Mesh(keep('64cyl', () => new T3.CylinderGeometry(1, 1, 1, 48, 1, true)), mt); g.add(v.w); }
  else { const mt = surface27(L.w, L.o); v.w = new T3.Mesh(keep('64dome', () => new T3.SphereGeometry(1, 32, 12, 0, PI * 2, 0, PI / 2)), mt); v.w2 = new T3.Mesh(keep('64dome'), surface27(0x6a3cc8, .16)); g.add(v.w, v.w2); }
  const n = { duel: 8, cage: 14, bare: 4 }[F.k] || 0; for (let i = 0; i < n; i++) { const m = F.k === 'duel' ? mSword() : F.k === 'cage' ? mSpike() : mFist(); g.add(m); v.ps.push(m); }
  if (F.k === 'mire') { v.h = [[.06, .82, 0], [.09, .55, 1]].map(([w, l]) => { const m = new T3.Mesh(keep('64hand' + l, () => new T3.PlaneGeometry(w, l).translate(0, l / 2, 0)), surface27(0xffffff, .8)); m.rotation.x = -PI / 2; m.position.y = .1; g.add(m); return m; }); v.tk = Array.from({ length: 12 }, (_, i) => { const m = flat(keep('64tick', () => new T3.PlaneGeometry(.05, .13)), 0xffffff, .85, .1), a = i / 12 * PI * 2; m.position.x = Math.cos(a) * .88; m.position.z = Math.sin(a) * .88; m.rotation.z = -a + PI / 2; g.add(m); return m; }); }
  scene.add(g); return v;
}
function draw(F, v, dt, now) {
  const L = LOOK[F.k], wait = F.w > 0, x = X(F.x), z = Z(F.y); if (!wait && !v.on) { v.on = 1; v.t = 0; } v.t = (v.t || 0) + dt;
  v.r += (F.r / U - v.r) * Math.min(1, dt * 14); const r = v.r, up = wait ? 0 : bk(v.t / .3), end = !wait && F.t < .8 ? .45 + .55 * Math.abs(Math.sin(now / 70)) : 1;
  v.g.position.set(x, 0, z); const u = wait ? cl(v.born / (SK[F.k].wind || .2)) : 1;
  v.d.scale.setScalar(r * Math.max(.02, eo(u))); v.e.scale.setScalar(r); v.e.material.opacity = (wait ? .55 + .35 * Math.sin(now / 45) : .95) * end; v.e.rotation.z += dt * .3;
  v.w.visible = up > .02; if (L.h) { const h = Math.max(.02, up * L.h * (1 + .04 * Math.sin(now / 260))); v.w.scale.set(r, h, r); v.w.position.y = h / 2; v.w.rotation.y += dt * (F.k === 'cage' ? .9 : .35); v.w.material.opacity = L.o * end; }
  else { const h = r * .62 * Math.max(.02, up); v.w.scale.set(r, h, r); v.w.material.opacity = L.o * end; v.w2.visible = v.w.visible; v.w2.scale.set(r * 1.03, h * 1.04, r * 1.03); v.w2.material.opacity = (.13 + .06 * Math.sin(now / 240)) * end; if (rnd() < dt * 16) { const a = rnd() * 6.3, q = r * (.6 + rnd() * .4); emit(x + Math.cos(a) * q, .2, z + Math.sin(a) * q, 'dark', 1, .6, 1.2); } }
  v.ps.forEach((m, i) => { const n = v.ps.length, a = i / n * PI * 2 + (F.k === 'bare' ? now / 900 : F.k === 'cage' ? now / 2600 : 0), q = r * (F.k === 'bare' ? .98 : 1), k = Math.max(.01, bk((v.t - i * .012) / .28)); m.visible = !wait; m.position.set(Math.cos(a) * q, F.k === 'bare' ? 1 + .12 * Math.sin(now / 180 + i) : -.12, Math.sin(a) * q); m.rotation.set(0, -a + PI / 2, 0);
    if (F.k === 'cage') { m.rotation.order = 'YXZ'; m.rotation.x = -.32; } m.scale.set(k, k, k); });
  if (v.h) { v.h.forEach((m, i) => { m.scale.setScalar(r); m.rotation.z = -now / (i ? 5200 : 1500); m.visible = !wait; }); const c = r; v.tk.forEach((m, i) => { const a = i / 12 * PI * 2; m.position.x = Math.cos(a) * .88 * c; m.position.z = Math.sin(a) * .88 * c; m.scale.setScalar(c); }); }
  if (!wait && F.k === 'duel' && rnd() < dt * 22) { const a = rnd() * 6.3; emit(x + Math.cos(a) * r, .15, z + Math.sin(a) * r, 'fire', 1, .5, 2.4); }
}
// 기둥 생성: 솟은 수(F.hp)만큼 돌기둥을 세운다. 끝나면 하나씩 부서진다
const PV64 = new Map();
function mPil(i) {
  const h = 1.55 + (i % 3) * .16, m4 = Set104.make('pillar', h); if (m4) { m4.rotation.y = i * 1.1; return m4; } const g = new T3.Group();
  g.add(tn(keep('64pil', () => new T3.CylinderGeometry(.5, .62, 1, 6)), 0x84735f, 0, h / 2, 0, .07, 0x3a2a1c), tn(keep('64cap', () => new T3.CylinderGeometry(.66, .56, .24, 6)), 0xa08c70, 0, h, 0, .07, 0x3a2a1c), tn(keep('64band', () => new T3.CylinderGeometry(.6, .6, .12, 6)), 0xe08a2a, 0, h * .55, 0, .04, 0x5a3408));
  g.children[0].scale.y = h; g.rotation.y = i * 1.1; return g;
}
const pilPos = (F, k) => { const p = pilAt(F, k); return [X(p.x), Z(p.y)]; };
function pilBreak(v) { v.L.forEach((q, i) => { release27(q.g); if (q.done) return; scatter27(G.oct, q.x, .8, q.z, 4, i % 2 ? 0xb9a58a : 0x8f7b60, 1.1, .4); emit(q.x, .3, q.z, 'earth', 4, 1.6, 2); }); }
function pillars(s, now, dt) {
  const on = new Set();
  for (const F of (s && s.fo) || []) { if (F.k !== 'pil') continue; on.add(F.id); let v = PV64.get(F.id); if (!v) PV64.set(F.id, v = { L: [] });
    while (v.L.length < F.hp) { const i = v.L.length, [x, z] = pilPos(F, i), g = mPil(i), k = F.r / 34; g.position.set(x, 0, z); scene.add(g); v.L.push({ g, x, z, b: 0, k }); shock(x, z, .95 * k, 0xffd08a, .28); emit(x, .15, z, 'earth', 8, 2.4, 3.4); decal(x, z, .8 * k, 0x4a3422, .35, 1); shake = Math.max(shake, .08); if (i) snd('earth', { v: .45 }); }
    for (const q of v.L) { q.b += dt; const u = bk(q.b / .16), e = cl(F.t / .25); q.g.scale.set(q.k, Math.max(.01, u * e), q.k); }
  }
  for (const [id, v] of PV64) if (!on.has(id)) { PV64.delete(id); if (s) pilBreak(v); else v.L.forEach(q => release27(q.g)); }
}
function syncField(s, now, dt) {
  const seen = new Set(); pillars(s, now, dt);
  for (const F of (s && s.fo) || []) { if (!LOOK[F.k]) continue; seen.add(F.id); let v = FV64.get(F.id); if (!v) FV64.set(F.id, v = mk(F)); v.born += dt; draw(F, v, dt, now); }
  for (const [id, v] of FV64) if (!seen.has(id)) { FV64.delete(id); if (s) addFx(v.g, .25, (f, k) => v.g.scale.set(1, Math.max(.01, 1 - k), 1)); else release27(v.g); }
}
function sx(e) {
  const x = X(e.x), z = Z(e.y), k = FK64[e.n], L = LOOK[k];
  if (!L || !['ringOn', 'ringOff', 'ringZap'].includes(e.w)) return false;
  if (e.w === 'ringZap') { burst(x, 1, z, L.e, 1.3, .18); stars(x, 1, z, 5, [L.e, 0xffffff], 3.4, 3, .36); return true; }
  const r = e.r / U; shock(x, z, r * 1.05, L.e, .4); if (e.w === 'ringOn') { ringFx(x, z, r, L.w, .45); shake = Math.max(shake, k === 'duel' || k === 'cage' ? .25 : .08); if (k === 'duel') flashText('둘만의 결투!', '#ffb36a'); } return true;
}
function clear() { for (const v of FV64.values()) release27(v.g); FV64.clear(); for (const v of PV64.values()) v.L.forEach(q => release27(q.g)); PV64.clear(); }
return { syncField, sx, clear };
})();
const syncField64 = Fx64.syncField, sxFx64 = Fx64.sx, reset64 = Fx64.clear;
