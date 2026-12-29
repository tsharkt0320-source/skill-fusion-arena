// 스킬 융합 이펙트 (시안 80, 2026-12-25). 앞 스킬은 원래 모습 그대로 두고, 뒤 스킬의 색을 두른 뒤 맞는 순간 끝 효과 12가지를 이어서 보여 준다
// 규칙은 rules.js의 fuHit·stepFuse. 부르는 곳: ui.js frame(sync), render.js onEv(cast)·sxFx(hit), feel.js(sound)
const Fx80 = (() => {
if (!T3) return { fused() {}, hit() {}, cast() {}, sync() {}, sound() {}, clear() {} };
const V3 = T3.Vector3, { tn, BX, CY, SP, TR, eo, bk, cl, keep, flameG } = Fx44.kit, C = Object.fromEntries(FUK.map(k => [k, parseInt(FU[k].c.slice(1), 16)]));
const ON = new Map(), FIRE = new Map(), WEAK = new Map(), WK = new Map(); let hs = seats(() => 0);
const slotFu = (o, id) => { const p = Game.s && Game.s.p[o], x = p && p.sk && p.sk.find(q => q.id === id); return x && x.fu && !SF_A.includes(id) ? isMy(id) ? id : FU_OF[x.fu] : ''; };
const LATE = new Map(), HEAD = new Map();   // 시안 84: 붙은 폭탄·메아리 자리, 머리 위 자물쇠·먹구름
const col = k => isMy(k) ? parseInt(SK[k].my.c.slice(1), 16) : C[k];   // 내가 만든 스킬은 고른 색
const pos = b => { if (b < 0) { const h = heroAt(-b - 1); return [X(h.x), Z(h.y)]; } const v = MV.get(b); return v ? [v.g.position.x, v.g.position.z] : null; };
const sprMat = {}, soft = k => { const m = sprMat[k] || (sprMat[k] = new T3.SpriteMaterial({ map: TXS.soft, transparent: true, opacity: .5, depthWrite: false })); m.color.set(col(k)); return m; };
const solid = (geo, c, op = 1) => { const m = new T3.Mesh(geo, fmat(c, op)); return m; };
const tri = () => keep('fuTri', () => { const s = new T3.Shape(); s.moveTo(0, .5); s.lineTo(.5, 0); s.lineTo(.5, -.32); s.lineTo(0, .18); s.lineTo(-.5, -.32); s.lineTo(-.5, 0); s.closePath(); return new T3.ShapeGeometry(s); });
const plus = () => keep('fuPlus', () => { const s = new T3.Shape(), a = .14, b = .42; for (const [i, [x, y]] of [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]].entries()) i ? s.lineTo(x, y) : s.moveTo(x, y); s.closePath(); return new T3.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); });
const fly = (geo, c, n, from, to, life, size, face) => { for (let i = 0; i < n; i++) { const m = tn(geo, c, 0, 0, 0, .06), a = i / n * PI * 2, r = .5; addFx(m, life + i * .05, (f, k) => { const T = to(), e = k * k * (3 - 2 * k); m.position.set(from[0] + Math.cos(a) * r * (1 - e) + (T[0] - from[0]) * e, 1 + Math.sin(k * PI) * 1.1 + i % 3 * .15, from[1] + Math.sin(a) * r * (1 - e) + (T[1] - from[1]) * e); if (face) m.quaternion.copy(cam.quaternion); else m.rotation.y += .15; m.scale.setScalar(size * (k < .15 ? k / .15 : k > .85 ? (1 - k) / .15 + .01 : 1)); }); } };
// ---- 날아가거나 놓인 앞 스킬에 두르는 색 ----
function mark(k, r, ground) {
  const g = new T3.Group();
  if (ground) { const o = solid(G.ring, col(k), .6); o.rotation.x = -PI / 2; o.position.y = .1; o.scale.setScalar(r); g.add(o); g.userData.r = o; }
  else { const s = new T3.Sprite(soft(k)); s.scale.setScalar(1.9); g.add(s); const o = new T3.Mesh(TR(.44, .06, 6, 22), bas(col(k))); g.add(o); g.userData.o = o; }
  g.userData.k = k; scene.add(g); return g;
}
function sync(s, now, dt) {
  const seen = new Set(), put = (id, k, r, gr, x, y, h) => { if (!k) return; seen.add(id); let v = ON.get(id); if (!v) ON.set(id, v = mark(k, r, gr)); v.position.set(X(x), h || 0, Z(y)); if (gr) { v.userData.r.scale.setScalar(r * (1 + .03 * Math.sin(now / 160))); if (rnd() < .5) { const a = rnd() * PI * 2; emit(X(x) + Math.cos(a) * r * .9, .2, Z(y) + Math.sin(a) * r * .9, 'plain', 1, .2, 1.4, col(k)); } } else { v.userData.o.rotation.x += dt * 7; v.userData.o.rotation.y += dt * 5; if (rnd() < .7) emit(X(x), h, Z(y), 'plain', 1, .5, .5, C[k]); } };
  if (s) {
    for (const q of (s.cpr && s.cpr.length ? s.pr.concat(s.cpr) : s.pr)) { if (q.autoKind || q.sk === 'auto' || q.mon) continue; const a = q.at ? Math.min(.2, (now - q.at) / 1000) : 0; put('p' + q.id, slotFu(q.o, q.sk), 0, 0, q.x + (q.vx || 0) * a, q.y + (q.vy || 0) * a, 1.1); }
    for (const q of s.cq || []) if (q.target && q.id && q.x !== undefined) put('c' + q.id, slotFu(q.i, q.sk), 0, 0, q.x, q.y, 1.1);
    for (const F of s.fo || []) { if (F.o > 1) continue; const id = F.sk || FSRC[F.k], k = slotFu(F.o, id); if (!k) continue; if (['hex', 'rope', 'net', 'farr', 'iorb'].includes(F.k)) put('f' + F.id, k, 0, 0, F.x, F.y, 1.1); else if (F.k !== 'pil') put('f' + F.id, k, Math.max(.6, (F.r || 40) / U), 1, F.x, F.y); }
    for (const F of s.gf || []) put('g' + F.id, slotFu(F.o, 'gravity'), F.r / U, 1, F.x, F.y);
    for (const z of s.zn) if (z.sk && z.o < s.p.length && ['strike', 'met', 'nova', 'slam'].includes(z.k)) put('z' + z.id, slotFu(z.o, z.sk), z.r / U, 1, z.x, z.y);
    // 불바닥
    for (const F of s.fz || []) {
      let v = FIRE.get(F.id); if (!v) { const g = new T3.Group(), r = FU.fire.r / U, d = solid(G.disc, 0xff7a2a, .42), o = solid(G.ring, 0xffd08a, .8); d.rotation.x = o.rotation.x = -PI / 2; d.position.y = .06; o.position.y = .09; d.scale.setScalar(r); o.scale.setScalar(r); g.add(d, o); g.position.set(X(F.x), 0, Z(F.y)); v = { g, L: [], t: 0 }; for (let i = 0; i < 7; i++) { const a = i / 6 * PI * 2, q = i === 6 ? 0 : r * .62, m = solid(flameG, i % 2 ? 0xffb03a : 0xff6a2a, .85), n = solid(flameG, 0xffe9a0, .9); n.scale.set(.5, .55, .5); n.position.y = .02; m.add(n); m.position.set(Math.cos(a) * q, .02, Math.sin(a) * q); g.add(m); v.L.push(m); } scene.add(g); FIRE.set(F.id, v); }
      v.t += dt; v.on = s.time; const e = Math.min(1, v.t / .2, F.t / .4); v.L.forEach((m, i) => { const w = 1 + .22 * Math.sin(now / 90 + i * 2.1); m.scale.set(.62 * e, (.56 + (i === 6 ? .2 : 0)) * w * e + .001, .62 * e); m.rotation.y = now / 400 + i; }); v.g.children[0].material.opacity = .42 * e; v.g.children[1].material.opacity = .8 * e;
      if (rnd() < .35) emit(X(F.x) + (rnd() - .5) * 2, .4, Z(F.y) + (rnd() - .5) * 2, 'fire', 1, .5, 2);
    }
    for (const [id, v] of FIRE) if (!(s.fz || []).some(F => F.id === id)) { release27(v.g); FIRE.delete(id); }
    // 빨라지기: 발밑 자취 · 약하게: 머리 위 표시
    s.p.forEach((p, i) => { if (p.fuH > 0 && (hs[i] -= dt) <= 0) { hs[i] = .09; const h = heroAt(i), f = Math.atan2(p.fx, p.fy), m = solid(tri(), C.haste, .85); m.rotation.set(-PI / 2, 0, f + PI, 'YXZ'); m.rotation.set(-PI / 2, f + PI, 0, 'YXZ'); m.position.set(X(h.x) - Math.sin(f) * .5, .1, Z(h.y) - Math.cos(f) * .5); m.scale.setScalar(.85); addFx(m, .4, (o, k) => { m.material.opacity = .85 * (1 - k); }); }
 });
    // 시한폭탄은 붙은 적 머리 위에, 메아리는 맞은 자리 바닥에. 깜박이지 않고 원이 천천히 조여든다
    for (const F of s.fl || []) {
      const key = F.id; let v = LATE.get(key); const bomb = F.e === 'bomb', r = FU[F.e].r / U, c = bomb ? 0xff5a4a : 0x6fcfff;
      if (!v) { const g = new T3.Group(), o = solid(G.ring, c, .85), i = solid(G.ring, c, .9), d = solid(G.disc, c, .16); for (const m of [o, i, d]) { m.rotation.x = -PI / 2; m.position.y = .08; g.add(m); } o.scale.setScalar(r); d.scale.setScalar(r);
        if (bomb) { const b = tn(SP(.36), 0x2c2a3a, 0, 2.75, 0, .07), w = tn(BX(.1, .3, .1), 0xffd24a, .1, 3.15, 0, .04); w.rotation.z = -.4; g.add(b, w); } scene.add(g); LATE.set(key, v = { g, i }); }
      v.on = now; { const q = bomb && pos(F.b) || [X(F.x), Z(F.y)]; v.g.position.set(q[0], 0, q[1]); } v.i.scale.setScalar(Math.max(.05, r * cl(F.t / FU[F.e].s)));
    }
    s.p.forEach((p, i) => { for (const k of ['sil', 'dk']) {
      const key = k + i; let v = HEAD.get(key); if (!(p[k] > 0) || p.hp <= 0) { if (v) { release27(v); HEAD.delete(key); } continue; }
      if (!v) { v = new T3.Group(); if (k === 'dk') for (const [x, y, z, r] of [[0, 0, 0, .5], [.45, -.06, .05, .36], [-.45, -.04, 0, .38], [.1, .22, -.1, .34]]) v.add(tn(SP(r), 0x3d3654, x, y, z, .06)); else { v.add(tn(BX(.56, .44, .24), 0x9a7bff, 0, 0, 0, .06)); const u = tn(TR(.19, .06, 6, 14), 0xe4dcff, 0, .24, 0, .04); v.add(u); v.add(tn(SP(.08), 0x2c2150, 0, 0, .13, .01)); } scene.add(v); HEAD.set(key, v); }
      const h = heroAt(i); v.position.set(X(h.x) + (k === 'sil' && p.dk > 0 ? .9 : 0), 2.95 + Math.sin(now / 500) * .05, Z(h.y)); v.quaternion.copy(cam.quaternion);
    } });
    for (const [id, v] of LATE) if (v.on !== now) { release27(v.g); LATE.delete(id); }
    for (const [b, t] of WK) if (t < now) WK.delete(b); else weak(b, now);   // 약해진 적: 알림(hit)으로 받아 두 폰이 똑같이 보인다
  }
  for (const [id, v] of ON) if (!seen.has(id)) { release27(v); ON.delete(id); }
  for (const [id, v] of WEAK) if (v.now !== now) { release27(v.g); WEAK.delete(id); }
}
function weak(b, now) {
  const p = pos(b); if (!p) return; let v = WEAK.get(b); if (!v) { const g = new T3.Group(); for (let i = 0; i < 2; i++) { const m = solid(tri(), i ? 0xffc4fb : C.weak, .95); m.rotation.z = PI; m.position.y = -i * .3; m.scale.setScalar(.6); g.add(m); } scene.add(g); WEAK.set(b, v = { g }); }
  v.now = now; v.g.position.set(p[0] + .75, 1.7 - now % 900 / 900 * .3, p[1]); v.g.quaternion.copy(cam.quaternion);
}
// ---- 쓰는 순간: 손이나 칼 끝에 뒤 스킬의 색 ----
function cast(e) {
  const id = SKI[e.id], k = slotFu(e.a, id); if (!k) return; const c = col(k), x = X(e.x), z = Z(e.y), f = Math.atan2(e.dx, e.dy), D = SK[id];
  if (['arc', 'slam', 'spin', 'stab', 'flip'].includes(D.kind)) later(() => { const h = heroAt(e.a); slashFx(X(h.x), Z(h.y), f, .25, c, 1.25); }, (D.wind || 0) * .8);
  else if (D.kind === 'dash') streak(X(e.ox), Z(e.oy), X(e.ox) + e.dx * D.v * D.t / U, Z(e.oy) + e.dy * D.v * D.t / U, c, .9, .5);
  else { vring(x + e.dx * .9, 1.15, z + e.dy * .9, f, c, 1.2, .28); if (D.kind === 'line' || D.kind === 'pillar') later(() => streak(x, z, x + e.dx * (D.len || D.rng) / U, z + e.dy * (D.len || D.rng) / U, c, .8, .6), D.wind || 0); }
  stars(x + e.dx * .8, 1.1, z + e.dy * .8, 5, [c, 0xffffff], 2.5, 2, .35);
}
// ---- 맞는 순간: 끝 효과 12가지 ----
// 하얗게 번지는 빛(burst)은 쓰지 않는다: 앞 스킬이 맞는 빛과 겹쳐 색이 안 보인다. 외곽선 있는 모양과 바닥 색으로 보여 준다
const pop = (geo, c, n, x, z, r, up, size, life, y = .5) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd() * .5, q = r * (.75 + rnd() * .45), m = tn(geo, Array.isArray(c) ? c[i % c.length] : c, 0, 0, 0, .06), sp = 4 + rnd() * 5; addFx(m, life * (.85 + rnd() * .3), (f, k) => { const e = eo(k); m.position.set(x + Math.cos(a) * q * e, y + Math.sin(k * PI) * up, z + Math.sin(a) * q * e); m.rotation.set(k * sp, a, k * sp * .6); m.scale.setScalar(size * (1 - k * k * k) + .001); }); } };
const puff = (x, z, c, r, life, y = .7) => { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, m = solid(SP(.5), Array.isArray(c) ? c[i % c.length] : c, .95); addFx(m, life, (f, k) => { const e = eo(k); m.position.set(x + Math.cos(a) * r * .55 * e, y + e * .5 * (i % 2 + .4), z + Math.sin(a) * r * .55 * e); m.scale.setScalar(r * (.35 + .75 * e) * (1 - cl((k - .55) / .45)) + .001); m.material.opacity = .95 * (1 - k * k); }); } };
const tag = (b, x, z, c, life, r = 1.15) => { const m = solid(G.disc, c, .55), o = solid(G.ring, c, .95); m.rotation.x = o.rotation.x = -PI / 2; const g = new T3.Group(); g.add(m, o); addFx(g, life, (f, k) => { const p = pos(b) || [x, z], w = 1 - cl((k - .8) / .2); g.position.set(p[0], .09, p[1]); g.scale.setScalar(r * bk(cl(k * 6)) + .001); m.material.opacity = .4 * w; o.material.opacity = .95 * w; }); };
const HIT = {
  boom(e, x, z, c) { const r = FU.boom.r / U; puff(x, z, [0xff8a1f, 0xffc23a, 0xff5a1f], r * .8, .42); shock(x, z, r, 0xff8a1f, .45); later(() => ringFx(x, z, r * 1.05, 0xffd24a, .4), .08); pop(SP(.2), [0xff8a2a, 0x4a3a36], 8, x, z, r, 1.7, 1.2, .6); shake = Math.max(shake, .16); },
  fire(e, x, z, c) { shock(x, z, FU.fire.r / U, c, .35); emit(x, .3, z, 'fire', 10, 3.5, 4); },
  slow(e, x, z, c) { tag(e.b, x, z, 0x4fb4ff, FU.slow.s, 1.2); spikes(x, z, 1.05, ICE(), 9, 1, G.crystal, 1.2); pop(keep('fuIce', () => new T3.OctahedronGeometry(.2, 0)), [0x8fd8ff, 0xe4f8ff], 7, x, z, 1.7, 1.2, 1.1, .6); },
  bind(e, x, z, c) { const L = FU.bind.s + .35; for (let i = 0; i < 3; i++) { const g = new T3.Group(); for (let n = 0; n < 10; n++) { const a = n / 10 * PI * 2, m = tn(TR(.19, .07, 6, 10), n % 2 ? 0xffc61f : 0xffe58a, Math.cos(a) * .82, 0, Math.sin(a) * .82, .05); m.rotation.set(n % 2 ? PI / 2 : 0, -a + PI / 2, 0); g.add(m); } addFx(g, L, (f, k) => { const p = pos(e.b) || [x, z], w = eo(cl(k * 4)), o = cl((k - .75) / .25); g.position.set(p[0], .4 + i * .5, p[1]); g.rotation.set((i - 1) * .3, k * (i % 2 ? -1 : 1) * 1.1, 0); g.scale.setScalar((2.2 - 1.15 * w) * (1 - o) + .001); }); } tag(e.b, x, z, 0xffc61f, L); },
  pull(e, x, z, c) { const h = heroAt(e.a), hx = X(h.x), hz = Z(h.y), f = Math.atan2(hx - x, hz - z), L = Math.hypot(hx - x, hz - z); streak(hx, hz, x, z, 0x8f4dff, .5, .5); ringFx(x, z, 1.4, 0x8f4dff, .35); for (let i = 0; i < 5; i++) { const m = solid(tri(), i % 2 ? 0xc9a6ff : 0x8f4dff, 1); addFx(m, .5, (o, k) => { const d = L * cl(k * 1.15 - i * .1); m.position.set(x + Math.sin(f) * d, .16, z + Math.cos(f) * d); m.rotation.set(-PI / 2, f + PI, 0, 'YXZ'); m.scale.setScalar(1.6 * (1 - k * .35)); m.material.opacity = 1 - k * k * k; }, null, i * .03); } },
  push(e, x, z, c) { const dx = e.dx || 0, dz = e.dy || 0, f = Math.atan2(dx, dz); for (let i = 0; i < 3; i++) later(() => vring(x + dx * i * 1.1, 1.1, z + dz * i * 1.1, f, i % 2 ? 0xffffff : 0x4aa8e0, 1.2 + i * .3, .35), i * .06); for (let i = 0; i < 4; i++) { const m = solid(tri(), i % 2 ? 0xffffff : 0x4aa8e0, 1); addFx(m, .55, (o, k) => { const d = .3 + 4 * eo(k) - i * .65; m.position.set(x + dx * d, .16, z + dz * d); m.rotation.set(-PI / 2, f + PI, 0, 'YXZ'); m.scale.setScalar(1.9 - i * .25); m.material.opacity = 1 - k * k; }); } pop(SP(.16), 0xe9f4fb, 6, x, z, 1.3, .5, 1, .45, .2); },
  heal(e, x, z, c) { ringFx(x, z, 1.2, 0x2fc45c, .35); fly(plus(), 0x37d868, 5, [x, z], () => { const h = heroAt(e.a); return [X(h.x), Z(h.y)]; }, .55, 1.15, 1); later(() => { const h = heroAt(e.a); ringFx(X(h.x), Z(h.y), 1.4, 0x2fc45c, .4); float(h.x, h.y, '+' + Math.round(FU.heal.v * lvScale(Game.s ? Game.s.p[e.a].lv : 1)), 'xp'); }, .55); },
  shield(e, x, z, c) { ringFx(x, z, 1.2, c, .35); fly(keep('fuHex', () => new T3.CylinderGeometry(.34, .34, .12, 6).rotateX(PI / 2)), c, 4, [x, z], () => { const h = heroAt(e.a); return [X(h.x), Z(h.y)]; }, .45, 1.1, 1); later(() => { const m = solid(SP(1.2), c, .45); addFx(m, .7, (o, k) => { const h = heroAt(e.a); m.position.set(X(h.x), 1, Z(h.y)); m.scale.setScalar(bk(cl(k * 4))); m.material.opacity = .45 * (1 - k); }); }, .45); },
  split(e, x, z, c) { ringFx(x, z, 1.1, 0x14c4cf, .3); for (const [tx, ty] of e.L || []) { const f = Math.atan2(X(tx) - x, Z(ty) - z), m = tn(keep('fuDart', () => new T3.ConeGeometry(.24, .85, 5).rotateX(PI / 2)), 0x22d6de, 0, 0, 0, .07); streak(x, z, X(tx), Z(ty), 0x14c4cf, .3, .4); addFx(m, .22, (o, k) => { m.position.set(x + (X(tx) - x) * k, 1 + Math.sin(k * PI) * .5, z + (Z(ty) - z) * k); m.rotation.y = f; }, () => { ringFx(X(tx), Z(ty), 1.1, 0x14c4cf, .35); pop(keep('fuIce', () => new T3.OctahedronGeometry(.2, 0)), 0x22d6de, 5, X(tx), Z(ty), 1.1, .8, .9, .4, 1); }); } },
  minion(e, x, z, c) { shock(x, z, 1.4, 0x6b4a8f, .5); decal(x, z, 1.1, 0x4a2f6b, .55, 1); pop(BX(.14, .14, .5), 0xf6efd8, 7, x, z, 1.5, 1.6, 1.1, .6, .2); emit(x, .3, z, 'earth', 6, 2, 4); },
  haste(e, x, z, c) { const h = heroAt(e.a), hx = X(h.x), hz = Z(h.y); ringFx(x, z, 1.1, 0x7fd61f, .3); shock(hx, hz, 1.4, 0x8fe02a, .4); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const m = solid(tri(), i ? 0xd8ff8a : 0x7fd61f, 1); addFx(m, .6, (o, k) => { const q = heroAt(e.a); m.position.set(X(q.x) + s * .85, .4 + k * 1.3 + i * .35, Z(q.y)); m.quaternion.copy(cam.quaternion); m.scale.setScalar(.85); m.material.opacity = 1 - k * k; }); } },
  weak(e, x, z, c) { WK.set(e.b, performance.now() + FU.weak.s * 1000); tag(e.b, x, z, 0xc43fc9, .9); const m = solid(G.ring, 0xc43fc9, 1); m.rotation.x = -PI / 2; addFx(m, .55, (o, k) => { const p = pos(e.b) || [x, z]; m.position.set(p[0], 2.2 * (1 - k) + .1, p[1]); m.scale.setScalar(1.15); m.material.opacity = 1 - k * k * k; }); pop(keep('fuIce', () => new T3.OctahedronGeometry(.2, 0)), [0xd35bd8, 0x6a2a78], 6, x, z, 1.3, .9, .9, .5, .9); },
  // ---- 시안 84 새 끝 효과 ----
  psn(e, x, z, c) { tag(e.b, x, z, 0x7cc51f, .9, 1.1); pop(SP(.17), [0x8bd12f, 0x4f8a1a], 8, x, z, 1.3, 1.5, 1.1, .7, .4); for (let i = 1; i < 7; i++) later(() => { const p = pos(e.b); if (p) pop(SP(.11), 0x9be03a, 2, p[0], p[1], .5, .9, 1, .6, 1.2); }, i * .6); },
  seal(e, x, z, c) { tag(e.b, x, z, 0x9a7bff, .8); for (const s of [-1, 1]) { const m = tn(BX(.12, 1.7, .12), 0xb9a4ff, 0, 0, 0, .05); addFx(m, .5, (o, k) => { const p = pos(e.b) || [x, z], w = eo(cl(k * 3)); m.position.set(p[0], 1.15, p[1]); m.quaternion.copy(cam.quaternion); m.rotateZ(s * PI / 4); m.scale.setScalar((1.7 - .7 * w) * (k > .8 ? (1 - k) / .2 + .01 : 1)); }); } },
  rev(e, x, z, c) { tag(e.b, x, z, 0xff8ad0, .9, 1.1); for (let i = 0; i < 4; i++) { const m = solid(tri(), i % 2 ? 0xffc4ea : 0xff5fc0, 1); addFx(m, .8, (o, k) => { const p = pos(e.b) || [x, z], a = i / 4 * PI * 2 - k * 6; m.position.set(p[0] + Math.cos(a) * 1.25, .2, p[1] + Math.sin(a) * 1.25); m.rotation.set(-PI / 2, -a + PI, 0, 'YXZ'); m.scale.setScalar(.95); m.material.opacity = 1 - k * k * k; }); } },
  lift(e, x, z, c) { ringFx(x, z, 1.3, 0x3fd0ae, .35); for (let i = 0; i < 6; i++) { const m = solid(tri(), i % 2 ? 0xd4fff2 : 0x3fd0ae, 1), a = i / 6 * PI * 2; addFx(m, .6, (o, k) => { m.position.set(x + Math.cos(a) * .85, .2 + 2.6 * eo(k), z + Math.sin(a) * .85); m.quaternion.copy(cam.quaternion); m.scale.setScalar(.8); m.material.opacity = 1 - k * k; }); } later(() => { const p = pos(e.b) || [x, z]; shock(p[0], p[1], 1.5, 0x9a8f7a, .4); emit(p[0], .2, p[1], 'earth', 8, 2.6, 2.4); tag(e.b, x, z, 0xffd447, FU.lift.s, 1.05); }, FU.lift.v); },
  mana(e, x, z, c) { ringFx(x, z, 1.2, 0x3f8cff, .35); fly(keep('fuDrop', () => new T3.OctahedronGeometry(.26, 0).scale(.75, 1.25, .75)), 0x4f9bff, 6, [x, z], () => { const h = heroAt(e.a); return [X(h.x), Z(h.y)]; }, .55, 1.05); if (e.v) later(() => { const h = heroAt(e.a); ringFx(X(h.x), Z(h.y), 1.3, 0x3f8cff, .35); float(h.x, h.y, '마나 +' + e.v, 'xp'); }, .55); },
  swap(e, x, z, c) { for (const [i, q] of (e.L || []).entries()) { const a = X(q[0]), b = Z(q[1]); ringFx(a, b, 1.5, i ? 0xff7fe8 : 0x9a7bff, .45); for (let n = 0; n < 6; n++) { const m = solid(BX(.12, .9, .12), n % 2 ? 0xffc9f8 : 0xff7fe8, 1), t = n / 6 * PI * 2; addFx(m, .5, (o, k) => { m.position.set(a + Math.cos(t + k * 3) * .9, .5 + k * 1.2, b + Math.sin(t + k * 3) * .9); m.scale.setScalar(1 - k * k + .001); }); } } if (e.L && e.L[1]) streak(X(e.L[0][0]), Z(e.L[0][1]), X(e.L[1][0]), Z(e.L[1][1]), 0xff7fe8, .35, .45); },
  bomb(e, x, z, c) { if (!e.z) { ringFx(x, z, 1, 0xff5a4a, .3); return; } const r = FU.bomb.r / U; puff(x, z, [0xff6a3a, 0xffc23a, 0x5a4a52], r * .8, .42); shock(x, z, r, 0xff5a2a, .45); pop(SP(.2), [0xff8a2a, 0x3a3446], 8, x, z, r, 1.7, 1.1, .6); shake = Math.max(shake, .14); },
  echo(e, x, z, c) { const r = FU.echo.r / U; if (!e.z) { ringFx(x, z, r, 0x9fe0ff, .3); return; } for (let i = 0; i < 3; i++) later(() => ringFx(x, z, r * (.55 + i * .25), i % 2 ? 0xdff5ff : 0x4fbfff, .4), i * .08); pop(keep('fuIce', () => new T3.OctahedronGeometry(.2, 0)), [0x9fe0ff, 0x4fbfff], 6, x, z, r * .9, 1, .9, .5); },
  hide(e, x, z, c) { const h = heroAt(e.a), a = X(h.x), b = Z(h.y); puff(a, b, [0xc9d2e2, 0x98a3ba, 0xe6ebf4], 1.25, .55, .6); ringFx(a, b, 1.2, 0xb9c3d6, .4); },
  post(e, x, z, c) { ringFx(x, z, 1.1, 0x8fe0ff, .3); },
  load(e, x, z, c) { const h = heroAt(e.a); ringFx(x, z, 1, 0xffd52a, .3); const g = new T3.Group(), o = new T3.Mesh(TR(.95, .09, 6, 24, PI * 1.6), bas(0xffd52a)), t = solid(keep('fuDart', () => new T3.ConeGeometry(.24, .85, 5).rotateX(PI / 2)), 0xfff0a0, 1); o.rotation.x = PI / 2; t.position.set(.95, 0, -.1); t.scale.setScalar(.7); g.add(o, t); addFx(g, .6, (f, k) => { const q = heroAt(e.a); g.position.set(X(q.x), .35 + k * .9, Z(q.y)); g.rotation.y = k * 7; g.scale.setScalar(bk(cl(k * 5)) * (k > .8 ? (1 - k) / .2 + .01 : 1)); }); float(h.x, h.y, '쿨타임 -' + FU.load.s + '초', 'xp'); },
  dark(e, x, z, c) { puff(x, z, [0x3d3654, 0x5a5078, 0x2a2540], 1.2, .5, 1.6); tag(e.b, x, z, 0x4a4168, .8, 1.1); }
};
const hit = e => { const k = FUK[e.e], p = Game.s && Game.s.p[e.a], my = p && p.sk.find(x => isMy(x.id)), c = my ? col(my.id) : C[k]; later(() => HIT[k](e, X(e.x), Z(e.y), c), .07); };   // 앞 스킬이 맞는 빛이 지나간 다음
const SD = { boom: ['blast', .7], fire: ['fire', .8], slow: ['ice', .8], bind: ['blk', .6], pull: ['move', .8], push: ['knock', .8], heal: ['shield', .5], shield: ['shield', .8], split: ['zap', .7], minion: ['summon', .6], haste: ['move', .6], weak: ['dark', .7], psn: ['dark', .5], seal: ['blk', .7], rev: ['dark', .5], lift: ['knock', .6], mana: ['zap', .5], swap: ['move', .9], bomb: ['blk', .4], echo: ['shield', .5], hide: ['move', .5], post: ['ice', .8], load: ['shield', .6], dark: ['dark', .9] };
const sound = (e, snd) => { const q = e.z ? ['blast', e.e === FUK.indexOf('bomb') ? .7 : .45] : SD[FUK[e.e]]; snd(q[0], { v: q[1], gap: 60, x: e.x, y: e.y }); };
// 라인전에서 합친 순간
function fused(e) { const h = heroAt(e.b), a = SKI[e.a], b = SKI[e.c], c = parseInt(fuCol(b).slice(1), 16); shock(X(h.x), Z(h.y), 1.8, c, .5); stars(X(h.x), 1, Z(h.y), 14, [c, 0xffffff], 4, 4, .5); if (e.b === Game.me) flashText(fuName(a, b) + ' 완성!', fuCol(b), fuTxt(b, a)); }
function clear() { WK.clear(); for (const v of LATE.values()) release27(v.g); LATE.clear(); for (const v of HEAD.values()) release27(v); HEAD.clear(); for (const v of ON.values()) release27(v); ON.clear(); for (const M of [FIRE, WEAK]) { for (const v of M.values()) release27(v.g); M.clear(); } hs = seats(() => 0); }
return { hit, cast, sync, sound, clear, fused };
})();
