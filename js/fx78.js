// ---------- 시안 78: 웨이브 우두머리 셋의 이펙트와 자세 (여왕벌 Q · 땅굴 왕 k · 거미 여왕 w, 딸린 것 g 구멍 · n 알 · x 새끼 거미) ----------
// 규칙은 rules.js의 LORD·stepLord, 수치는 CFG.wave.lord. 예고는 깜박이지 않고, 피하는 방법을 글로 띄우지 않는다
// 밖에서 부르는 것: syncMsk78(칸마다, syncMsk76 뒤) · sxFx78 · reset78 · ex78(몬스터) = 자세
const Fx78 = (() => {
if (!T3) return {};
const { tn, eo, bk, cl, keep, heroPos } = Fx44.kit, TAU = PI * 2, RED = 0xff3b30, BLU = 0x2f8dff, WH = 0xffffff, SOIL = [0x9a6a3c, 0x7d5430, 0xb98550], SKY = 10;
const flat = (geo, c, op, r, y) => { const m = new T3.Mesh(geo, surface27(c, op)); m.rotation.x = -PI / 2; m.position.y = y; m.scale.setScalar(r); return m; };
const drop = g => { scene.remove(g); release27(g); };
const rockG = () => keep('78rock', () => new T3.DodecahedronGeometry(1, 0)), ballG = () => keep('78ball', () => new T3.IcosahedronGeometry(1, 1)), tubeG = () => keep('78tube', () => new T3.CylinderGeometry(1, 1, 1, 6, 1, true).rotateX(PI / 2).translate(0, 0, .5));
const webG = () => keep('78web', () => {   // 거미줄: 살 여덟 줄과 안으로 휜 고리 네 겹
  const L = [], bar = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), g = new T3.PlaneGeometry(l, w); g.rotateZ(Math.atan2(z1 - z0, x1 - x0)); g.translate((x0 + x1) / 2, (z0 + z1) / 2, 0); L.push(g); };
  for (let i = 0; i < 8; i++) { const a = TAU * i / 8, b = TAU * (i + 1) / 8, m = (a + b) / 2; bar(0, 0, Math.cos(a), Math.sin(a), .035); for (const r of [.26, .48, .7, .92]) { const q = r * .84; bar(Math.cos(a) * r, Math.sin(a) * r, Math.cos(m) * q, Math.sin(m) * q, .028); bar(Math.cos(m) * q, Math.sin(m) * q, Math.cos(b) * r, Math.sin(b) * r, .028); } }
  return GLTF.merge(L);
});
const crackG = () => keep('78crack', () => { const L = []; for (let i = 0; i < 9; i++) { let a = TAU * i / 9 + (i * 37 % 10) / 22, x = .08, z = 0, r = .08; for (let k = 0; k < 4; k++) { const n = .16 + (i * 13 + k * 7) % 5 * .022, b = a + ((i * 17 + k * 29) % 9 - 4) * .13, x0 = Math.cos(a) * r, y0 = Math.sin(a) * r; r += n; const x1 = Math.cos(b) * r, y1 = Math.sin(b) * r, l = Math.hypot(x1 - x0, y1 - y0), g = new T3.PlaneGeometry(l, .055 * (1 - k * .2)); g.rotateZ(Math.atan2(y1 - y0, x1 - x0)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, 0); L.push(g); a = b; } } return GLTF.merge(L); });

// ---- 바닥 예고 ----
const ring = (z, c) => { const g = new T3.Group(), r = z.r / U, v = { g, r, a: flat(G.disc, c, .18, r, .06), f: flat(G.disc, c, .34, .01, .07), e: flat(G.ring, c, .95, r, .08) }; g.add(v.a, v.f, v.e); g.position.set(X(z.x), 0, Z(z.y)); return v; };
const MK = {
  lDive: z => { const v = ring(z, RED); v.s = flat(G.disc, 0x1a1210, .1, v.r * .4, .075); v.g.add(v.s); return v; },
  lUp: z => { const v = ring(z, RED); v.c = flat(crackG(), 0x3a2414, .9, .01, .085); v.g.add(v.c); return v; },
  lFan: z => { const g = new T3.Group(), F = CFG.wave.lord.Q.fan, L = z.r / U; g.position.set(X(z.x), 0, Z(z.y)); g.rotation.y = Math.atan2(-z.dy, z.dx); const l = Array.from({ length: F.n }, (_, i) => { const q = new T3.Group(), m = new T3.Mesh(G.plane, surface27(RED, .5)); m.rotation.x = -PI / 2; m.position.set(.5, .07, 0); m.scale.set(1, .13, 1); q.rotation.y = -(i - (F.n - 1) / 2) * F.a / (F.n - 1); q.add(m); g.add(q); return m; }); return { g, l, L }; },
  wWeb: z => { const v = ring(z, BLU); v.w = new T3.Mesh(webG(), surface27(WH, .95)); v.w.rotation.x = -PI / 2; v.g.add(v.w); return v; },
  wPad: z => { const g = new T3.Group(), r = z.r / U; g.position.set(X(z.x), 0, Z(z.y)); const a = flat(G.disc, BLU, .2, r, .05), w = flat(webG(), WH, .9, r * 1.12, .06); w.rotation.z = z.id; g.add(a, w); return { g, a, w, r }; },
  wThr: () => { const g = new T3.Group(), t = new T3.Mesh(tubeG(), surface27(0xf4f1ff, .95)), k = [0, 1, 2].map(i => { const m = new T3.Mesh(G.ring, surface27(0xf4f1ff, .95)); m.rotation.x = -PI / 2 + (i - 1) * .22; m.scale.setScalar(.52); g.add(m); return m; }); g.add(t); return { g, t, k }; }
};
const UP = {
  lDive(z, v, k, t) { const q = Math.min(1, .3), L = CFG.wave.lord.Q.dive.lock; v.g.position.x += (X(z.x) - v.g.position.x) * q; v.g.position.z += (Z(z.y) - v.g.position.z) * q; const n = cl(1 - t / L); v.f.scale.setScalar(Math.max(.01, v.r * n)); v.s.scale.setScalar(v.r * (.35 + .5 * k)); v.s.material.opacity = .15 + .45 * k; },
  lUp(z, v, k) { v.f.scale.setScalar(Math.max(.01, v.r * k)); v.c.scale.setScalar(Math.max(.01, v.r * .95 * eo(k))); if (rnd() < .5) emit(v.g.position.x + (rnd() - .5) * v.r, .1, v.g.position.z + (rnd() - .5) * v.r, 'earth', 1, .8, 1.5 + 2 * k); },
  lFan(z, v, k) { const n = v.L * eo(cl(k * 1.6)); for (const m of v.l) { m.scale.x = Math.max(.01, n); m.position.x = .5 + n / 2; } },
  wWeb(z, v, k, t) { v.f.scale.setScalar(Math.max(.01, v.r * k)); const q = cl(1 - t / .5); v.w.visible = t < .5; v.w.position.y = .1 + (1 - q * q) * 5; v.w.scale.setScalar(v.r * (.35 + .7 * q)); v.w.rotation.z = q * 1.5; },
  wPad(z, v, k, t) { const u = cl(t / .8), age = z.t0 - t, b = Math.min(1, bk(cl(age / .25))); v.g.scale.setScalar(Math.max(.01, b)); v.w.material.opacity = .9 * u; v.a.material.opacity = .2 * u; },
  wThr(z, v, k) { const m = MV.get(z.src), h = heroPos(z.w, 1); if (!m) return; const a = m.g.position, y0 = 1.25, dx = h.x - a.x, dy = 1 - y0, dz = h.z - a.z, L = Math.max(.1, Math.hypot(dx, dy, dz)); v.t.position.set(a.x, y0, a.z); v.t.lookAt(h.x, 1, h.z); v.t.scale.set(.045, .045, L); v.k.forEach((q, i) => q.position.set(h.x, .75 + i * .28, h.z)); }
};
const ZV = new Map();
function syncZ(s, now) {
  const on = new Set();
  for (const z of s.zn) { if (!MK[z.k] || z.done) continue; const t = z.at ? z.t - (now - z.at) / 1000 : z.t, k = cl(1 - t / z.t0); let v = ZV.get(z.id); if (!v) { v = MK[z.k](z); scene.add(v.g); ZV.set(z.id, v); } on.add(z.id); UP[z.k](z, v, k, t); }
  for (const [id, v] of ZV) if (!on.has(id)) { drop(v.g); ZV.delete(id); }
}

// ---- 몸: 하늘로 솟기 · 땅에 박힘 · 뒤집힘 · 주저앉음 · 타워 파기 ----
const BV = new Map();
function bar() { const d = document.createElement('div'); d.className = 't56'; d.innerHTML = '<i><s></s></i>'; labs.append(d); return d; }
function syncBody(s, now, dt) {
  const on = new Set();
  for (const m of s.m) {
    if (!'Qkwgnx'.includes(m.ty) || m.hp <= 0) continue; const v = MV.get(m.id); if (!v) continue; on.add(m.id); let b = BV.get(m.id); if (!b) BV.set(m.id, b = { t: 0, u: 0, f: 0, la: '' }); b.t += dt; if (b.la !== (m.la || '')) { b.la = m.la || ''; b.t = 0; }
    const p = v.g.position, H = window.TOON_MLY?.[m.ty] || 2.5;
    if (m.ty === 'Q') {
      const z = m.la === 'sky' && s.zn.find(z => z.src === m.id && z.k === 'lDive'), t = z ? z.at ? z.t - (now - z.at) / 1000 : z.t : 0; const y = z ? t < .2 ? SKY * cl(t / .2) : SKY * eo(cl(b.t / .4)) : 0;
      if (z) { v.alt = 0; p.y = y; v.lab.style.visibility = 'hidden'; if (v.elRing) v.elRing.visible = false; if (v.g.monModel) v.g.monModel.ground.visible = false; if (t < .2) v.g.rotation.x = .5; b.h = 1; } else if (b.h) { b.h = 0; v.lab.style.visibility = ''; if (v.elRing) v.elRing.visible = true; if (v.g.monModel) v.g.monModel.ground.visible = true; v.g.rotation.x = 0; }
      if (m.la === 'fan' || m.la === 'call') { const n = heroPos(near(s, m)); v.face = Math.atan2(n.x - p.x, n.z - p.z); v.g.rotation.y = v.face; }
    }
    if (m.ty === 'k') {
      b.u += ((m.la === 'tired' ? 1 : 0) - b.u) * Math.min(1, dt * 9); b.md ||= v.g.getObjectByName('joint_mound');   // 지치면 뒤로 벌렁 눕는다: 흙바닥은 숨긴다
      if (b.u > .01) { v.g.rotation.order = 'YXZ'; v.g.rotation.x = -1.45 * b.u; v.g.rotation.z = Math.sin(now / 110) * .13 * b.u; p.y += .75 * b.u + Math.sin(b.u * PI) * .9; if (b.md) b.md.scale.setScalar(Math.max(.001, 1 - b.u)); b.lay = 1; } else if (b.lay) { b.lay = 0; v.g.rotation.x = v.g.rotation.z = 0; if (b.md) b.md.scale.setScalar(1); }
      if (v.mound) v.mound.scale.multiplyScalar(2.1);
      const tow = m.la === 'tow'; b.f += ((tow ? 1 : 0) - b.f) * Math.min(1, dt * 7); if (b.f > .01) { p.y -= .75 * b.f; const T = s.t[0]; v.face = Math.atan2(X(T.x) - p.x, Z(T.y) - p.z); v.g.rotation.y = v.face; if (tow && rnd() < dt * 26) emit(p.x + Math.sin(v.face) * .9, .3, p.z + Math.cos(v.face) * .9, 'earth', 1, 2.4, 3.4); }
      if (tow) { if (!b.d) b.d = bar(); if (!b.p) { b.p = new T3.Group(); for (let i = 0; i < 9; i++) { const a = TAU * i / 9, q = tn(rockG(), SOIL[i % 3], Math.cos(a) * 1.15, .1, Math.sin(a) * 1.15, .05); q.scale.setScalar(.3 + .09 * (i % 3)); b.p.add(q); } scene.add(b.p); } b.p.position.set(p.x, 0, p.z); b.p.scale.setScalar(Math.max(.01, b.f)); v3.set(p.x, H + .5, p.z).project(cam); b.d.style.transform = `translate(${((v3.x * .5 + .5) * VW).toFixed(1)}px,${((-v3.y * .5 + .5) * VH).toFixed(1)}px) translate(-50%,-100%)`; b.d.firstChild.firstChild.style.width = (cl(m.lbk / m.lb0) * 100).toFixed(0) + '%'; }
      else { if (b.d) { b.d.remove(); b.d = null; } if (b.p) { drop(b.p); b.p = null; } }
    }
    if (m.ty === 'w') { b.u += ((m.la === 'tired' ? 1 : 0) - b.u) * Math.min(1, dt * 9); v.g.scale.set(1 + .14 * b.u, 1 - .42 * b.u, 1 + .14 * b.u); v.g.rotation.z = Math.sin(now / 160) * .05 * b.u; const h = b.la === 'egg' ? .12 * Math.sin(cl(b.t / .8) * PI) : 0; if (h) v.g.scale.set(1 + h, 1 - h, 1 + h); if (b.la === 'web' || b.la === 'thr') { const n = heroPos(near(s, m)); v.face = Math.atan2(n.x - p.x, n.z - p.z); v.g.rotation.y = v.face; } }
    if (m.ty === 'n') { b.n = (b.n || 0) + dt; const C = CFG.wave.lord.w.egg, q = cl(b.n / C.hatch), i = Math.min(1, bk(cl(b.n / .35))); v.g.scale.setScalar(Math.max(.01, i * (.85 + .4 * q))); v.g.rotation.z = Math.sin(now / 130 + m.id) * .16 * q * q; }
    if (m.ty === 'g') v.g.scale.setScalar(Math.max(.01, Math.min(1, bk(cl((b.n = (b.n || 0) + dt) / .35)))));
  }
  for (const [id, b] of BV) if (!on.has(id)) { if (b.d) b.d.remove(); if (b.p) drop(b.p); BV.delete(id); }
}
const near = (s, m) => heroN(s) > 1 && s.p[m.tj] ? m.tj : 0;   // 지금 노리는 영웅

// ---- 한 번 터지는 것 ----
function rocks(x, z, n, sp, up, size, life = 1.2) { for (let i = 0; i < n; i++) { const a = TAU * i / n + rnd() * .5, v = sp * (.6 + .6 * rnd()), vy = up * (.6 + .6 * rnd()), r = size * (.6 + .7 * rnd()), m = tn(rockG(), SOIL[i % 3], 0, 0, 0, .05); addFx(m, life, f => { const t = f.t, y = .2 + vy * t - 7 * t * t, w = v * Math.min(t, life * .7); m.position.set(x + Math.cos(a) * (.4 + w), Math.max(r * .4, y), z + Math.sin(a) * (.4 + w)); m.rotation.set(t * 6 + i, t * 4, 0); m.scale.setScalar(Math.max(.01, r * (1 - cl((t - life * .7) / (life * .3))))); }); } }
function crack(x, z, r, life) { const m = flat(crackG(), 0x3a2414, .9, .01, .05); m.position.x = x; m.position.z = z; m.rotation.z = rnd() * 6; addFx(m, life, (f, k) => { m.scale.setScalar(r * eo(cl(f.t / .12))); m.material.opacity = .9 * (1 - cl((k - .6) / .4)); }); }
function puffs(x, z, n, r, c) { for (let i = 0; i < n; i++) { const a = TAU * i / n, m = new T3.Mesh(ballG(), surface27(c, .85)); addFx(m, .55, (f, k) => { const q = r * (.35 + .8 * eo(k)); m.position.set(x + Math.cos(a) * q, .3 + k * .3, z + Math.sin(a) * q); m.scale.setScalar(.26 * (1 - k) + .001); }); } }
function threads(x, z, n) { for (let i = 0; i < n; i++) { const a = TAU * i / n + rnd(), m = new T3.Mesh(tubeG(), surface27(0xf4f1ff, .95)), l = .35 + .4 * rnd(), v = 2 + 2 * rnd(); m.rotation.y = a; addFx(m, .5, (f, k) => { m.position.set(x + Math.sin(a) * v * f.t, 1 + 1.2 * f.t - 5 * f.t * f.t, z + Math.cos(a) * v * f.t); m.scale.set(.035, .035, l * (1 - k) + .001); }); } }
function sx(e) {
  const x = X(e.x), z = Z(e.y);
  switch (e.w) {
    case 'lUpp': puffs(x, z, 10, 1.6, 0xfff3d0); snd('move'); return true;
    case 'lCast': case 'wThr': snd('ready'); return true;
    case 'lCall': shock(x, z, 3, 0xffcf4a, .5); snd('summon', { v: .6 }); return true;
    case 'lFan': snd('arrow'); return true;
    case 'lDive': shock(x, z, e.r / U * 1.35, 0xfff0c8, .4); crack(x, z, e.r / U, 1.6); rocks(x, z, 9, 3, 4, .2); emit(x, .3, z, 'earth', 12, 5, 4); shake = Math.max(shake, .26); snd('blast'); return true;
    case 'lTired': float(e.x, e.y, '지쳤어요!', 'gold', '', 3.2, false); snd('knock'); return true;
    case 'kDig': emit(x, .3, z, 'earth', 16, 4, 5); rocks(x, z, 6, 2, 3, .16, .9); snd('earth'); return true;
    case 'lUp': shock(x, z, e.r / U * 1.35, 0xe8c08a, .4); crack(x, z, e.r / U, 1.8); rocks(x, z, 10, 2.4, 6, .26, 1.3); emit(x, .3, z, 'earth', 16, 5, 6); shake = Math.max(shake, .28); snd('blast'); return true;
    case 'kTow': emit(x, .3, z, 'earth', 14, 4, 5); shake = Math.max(shake, .15); snd('earth'); return true;
    case 'kPull': rocks(x, z, 12, 3.4, 6, .28, 1.3); shock(x, z, 3.2, 0xfff0c8, .45); stars(x, 1.6, z, 14, [0xffe27a, WH], 5, 4, .5); shake = Math.max(shake, .3); snd('maul'); return true;
    case 'kHole': rocks(x, z, 7, 2, 3.6, .17, 1); emit(x, .2, z, 'earth', 10, 3, 4); snd('earth', { v: .5 }); return true;
    case 'kOut': emit(x, .3, z, 'earth', 6, 2, 3); return true;
    case 'wWeb': { shock(x, z, e.r / U * 1.15, 0xbfe0ff, .35); snd('hit0'); return true; }
    case 'wPad': threads(x, z, 9); snd('knock', { v: .6 }); return true;
    case 'wEgg': puffs(x, z, 6, .7, 0xefe6ff); return true;
    case 'wHatch': puffs(x, z, 8, .9, 0xd8c4f4); threads(x, z, 6); snd('dark', { v: .6 }); return true;
    case 'wCut': threads(x, z, 14); snd('slash'); return true;
    case 'wYank': shock(x, z, 1.4, 0xf4f1ff, .3); threads(x, z, 8); snd('hit2'); return true;
  }
  return false;
}
function hole() {   // 땅굴 구멍: 흙 고리와 검은 속
  const g = new T3.Group(); g.add(flat(G.disc, 0x1a100a, 1, .72, .05), flat(G.disc, 0x3a2414, .8, .98, .04)); for (let i = 0; i < 11; i++) { const a = TAU * i / 11, q = tn(rockG(), SOIL[i % 3], Math.cos(a) * .92, .1, Math.sin(a) * .92, .05); q.scale.setScalar(.22 + .07 * (i % 3)); q.rotation.set(i, i * 2, 0); g.add(q); } return g;
}
function clear() { for (const v of ZV.values()) drop(v.g); ZV.clear(); for (const b of BV.values()) { if (b.d) b.d.remove(); if (b.p) drop(b.p); } BV.clear(); }
return { sync(s, now, dt) { if (s.mode !== 'wave') return; syncZ(s, now); syncBody(s, now, dt); }, sx, clear, hole, ex: m => m.ty === 'Q' && m.la === 'tired' ? 'tired' : m.la === 'fan' || m.la === 'web' || m.la === 'hole' ? 'charge' : '',
  shot(k) { const g = new T3.Group(); if (k === 73) { const m = tn(ballG(), 0x9be24a, 0, -.1, 0, .05); m.scale.setScalar(.2); g.add(m); } else if (k === 72) { const m = tn(rockG(), SOIL[0], 0, -.35, 0, .05); m.scale.setScalar(.27); g.add(m); } else { const a = tn(keep('78st', () => new T3.ConeGeometry(.12, .62, 8).rotateX(PI / 2)), 0xffd23a, 0, -.1, .1, .05), b = tn(keep('78sb', () => new T3.SphereGeometry(.15, 8, 6)), 0x3a2a1a, 0, -.1, -.22, .05); g.add(a, b); } return g; } };
})();
const syncMsk78 = Fx78.sync || (() => {}), sxFx78 = Fx78.sx || (() => false), reset78 = Fx78.clear || (() => {}), ex78 = Fx78.ex || (() => '');
