// 스킬 진화 4차의 모습 (시안 130 가·가·나·가): 이동(잔상 베기·끄는 잔상), 방어(모아서 돌려주기), 몸 바꾸기(늘어난 시간). 판정은 rules.js의 stepEv4
// 색은 원래 스킬 색이고 하얀 번쩍임과 깜박임은 없다. 잔상은 영웅 몸을 복사하므로 한꺼번에 몇 개까지만(most) 그린다 (폰 속도)
const Fx130 = (() => {
if (!T3) return { hit() {}, sync() {}, sound() {}, clear() {} };
const { tn, SP, TR, CY, eo, bk, cl, keep, heroPos } = Fx44.kit, C = { tele: 0xa06bff, roll: 0xffc05a, blink2: 0x39b8ff, ghost: 0xb9a4ff, sprint: 0x7fe07a, leap: 0xd8c48a, swap: 0xff8ad0,
  barrier: 0x5ab4ff, guard: 0xffc24a, ward: 0x8ff0c0, mirror: 0xc79bff, drain: 0xff5a7a, rewind: 0x6fd8ff, hold: 0xff8a3a, pass: 0x9be04a, rooted: 0x6cc04a, gates: 0xe0a860, pal: 0xffa6c8, orb: 0x7ff0a0, veil: 0x8a6cff, wall: 0x9ff0ff, giant: 0xffb04a, maul: 0xffd24a, drum: 0xff7a4a, backst: 0xa06bff, shadow: 0x7a6cff, duel: 0xff6a4a };
const pale = c => new T3.Color(c).lerp(new T3.Color(0xfff6e0), .5).getHex(), dark = (c, k) => new T3.Color(c).multiplyScalar(k).getHex(), solid = (g, c, o = 1) => new T3.Mesh(g, fmat(c, o)), flat = m => { m.rotation.x = -PI / 2; return m; };
const shard = () => keep('e4sh', () => new T3.OctahedronGeometry(.24, 0).scale(.65, 1.45, .65)), rock = () => keep('e4rk', () => new T3.DodecahedronGeometry(.3, 0));
const moon = () => keep('e4mn', () => { const S = new T3.Shape(), a = 1.15; S.absarc(0, 0, 1, -a, a, false); S.quadraticCurveTo(1.02, 0, Math.cos(-a), Math.sin(-a)); return new T3.ShapeGeometry(S, 18).rotateX(-PI / 2); });
const most = () => NOKEY ? 8 : 14, CP4 = new Set();   // NOKEY는 뒤에 불러오는 lobby.js에 있어 그릴 때 읽는다
const TM = new Map(), BM = new Map(), HM = new Map();
const out = (x, y, z, c, n, r, up, size, life, geo) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd() * .3, m = tn(geo || shard(), i % 3 ? c : pale(c), x, y, z, .06); addFx(m, life * (.85 + rnd() * .3), (f, k) => { const e = eo(k); m.position.set(x + Math.cos(a) * r * e, y + Math.sin(k * PI) * up - y * k * k * .7, z + Math.sin(a) * r * e); m.rotation.set(k * 5, a, k * 6); m.scale.setScalar(size * (1 - k * k * k) + .001); }); } };
// 멈춘 내 모습 하나. 뼈대까지 따로 복사해야 본체를 안 따라간다
function copy(i, c, op) {
  const h = HV[i]; if (!h || !h.g || !window.GLTF || CP4.size >= most()) return null; const g = GLTF.SkU.clone(h.g), sk = [], m = new T3.MeshToonMaterial({ color: dark(c, .55), emissive: dark(c, .1), transparent: true, opacity: op }), ink = new T3.MeshBasicMaterial({ color: dark(c, .28), side: T3.BackSide, transparent: true, opacity: op }); m.userData.own = ink.userData.own = 1;
  g.traverse(o => { if (o.isMesh) { if (o.isSkinnedMesh) sk.push(o.skeleton); o.material = o.material && o.material.side === T3.BackSide ? ink : m; o.castShadow = false; } else if (o.isSprite) o.visible = false; }); g.visible = true;
  const q = { g, m, ink, end() { if (CP4.delete(q)) sk.forEach(b => b.dispose()); } }; CP4.add(q); return q;
}
function slash(x, z, a, c, r, d = 0) {   // 초승달 하나가 휙 돈다
  for (const [k0, col, y] of [[1.12, dark(c, .42), .84], [1, c, .9], [.8, pale(c), .95]]) { const m = solid(moon(), col, .95); m.position.set(x, y, z); m.scale.setScalar(.001); addFx(m, .3, (f, k) => { m.rotation.y = a - 1.5 + 3 * eo(k * 1.4); m.scale.set(r * k0, 1, r * k0 * (1 - k * k * .85)); m.material.opacity = .95 * (1 - k * k * k); }, null, d); }
}
function doll(c) {   // 빛 인형
  const g = new T3.Group(), b = tn(keep('e4bd', () => new T3.ConeGeometry(.42, .95, 9)), c, 0, .5, 0, .08), h = tn(SP(.34), pale(c), 0, 1.22, 0, .08); g.add(b, h);
  for (const s of [-1, 1]) { g.add(tn(SP(.055), 0x241a3a, s * .12, 1.25, .31, 0)); const w = tn(SP(.13), c, s * .46, .72, .05, .06); g.add(w); } const t = tn(keep('e4tp', () => new T3.ConeGeometry(.12, .3, 6)), c, 0, 1.66, 0, .06); g.add(t); return g;
}
const L4 = (a, b, k) => a + (b - a) * k;
function hit(e) {
  const id = SKI[e.id], c = C[id] || 0xffc93a, x = X(e.x), z = Z(e.y);
  if (e.t === 'cut') { const x2 = X(e.tx), z2 = Z(e.ty), a = -Math.atan2(z2 - z, x2 - x), n = Math.max(2, Math.min(4, Math.round(Math.hypot(x2 - x, z2 - z) / 1.2)));
    for (let i = 0; i < n; i++) slash(L4(x, x2, (i + .5) / n), L4(z, z2, (i + .5) / n), a + (i % 2 ? .5 : -.5), c, 1.15, i * .04);
    return; }
  if (e.t === 'pop') { const r = e.r / U; shock(x, z, r, c, .5); out(x, .9, z, c, r > 3 ? 20 : 12, r, 1.3, .95, .6); return; }
  if (e.t === 'quake') { const r = e.r / U; shock(x, z, r, c, .45); out(x, .2, z, dark(c, .75), 10, r * .95, 1.1, .8, .55, rock()); return; }
  if (e.t === 'back') {   // 끝나는 순간: 둘레를 밀친다. 모은 것이 있으면 함께 나간다
    const r = e.r / U, n = Math.min(6, Math.ceil(e.n / 5)); const o = flat(solid(G.ring, c, .85)); o.position.set(x, .12, z); addFx(o, .42, (f, k) => { o.scale.setScalar(.6 + (r - .6) * eo(k * 1.2)); o.material.opacity = .85 * (1 - k * k); });
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .2, m = tn(keep('e4wd', () => new T3.ConeGeometry(.2, .55, 4).rotateX(PI / 2)), i % 2 ? c : pale(c), x, .35, z, .05); m.rotation.y = PI / 2 - a; addFx(m, .42, (f, k) => { const q = .7 + (r - .9) * eo(k * 1.2); m.position.set(x + Math.cos(a) * q, .35, z + Math.sin(a) * q); m.scale.setScalar(.95 * (1 - k * k * k) + .001); }); }
    if (n) { { shock(x, z, r, c, .5); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, m = tn(keep('e4sp', () => new T3.ConeGeometry(.2, 1.1, 5).translate(0, .55, 0)), i % 2 ? c : pale(c), x + Math.cos(a) * r * .72, 0, z + Math.sin(a) * r * .72, .07); m.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); addFx(m, .5, (f, k) => { const u = k < .25 ? eo(k / .25) : 1 - Math.max(0, k - .5) / .5; m.scale.set(1, (.5 + n * .14) * u + .001, 1); }, null, .05); } } }
    return; }
  if (e.t === 'more') { const v = HM.get(e.a + id); if (v) v.pop = 1; ringFx(x, z, 1.1, c, .3); }
}
const sound = e => { const o = v => ({ v, gap: 90, x: e.x, y: e.y }); e.t === 'cut' ? snd('slash', o(.45)) : e.t === 'pop' || e.t === 'quake' ? snd('blast', o(.5)) : e.t === 'back' ? snd(e.n > 0 ? 'blast' : 'move', o(.5)) : snd('shield', o(.3)); };
const drop = (M, on, end) => { for (const [id, v] of M) if (v.on !== on) { M.delete(id); if (end) end(v); else release27(v.g); } };
const arc = () => keep('e4ar', () => { const P = []; for (let i = 0; i <= 40; i++) { const a = -i / 40 * PI * 2 + PI / 2; P.push(Math.cos(a) * .82, 0, Math.sin(a) * -.82, Math.cos(a), 0, -Math.sin(a)); } const g = new T3.BufferGeometry(), I = []; for (let i = 0; i < 40; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; });
const gauge = (c, r) => { const g = new T3.Group(), b = solid(arc(), dark(c, .3), .55), f = solid(arc().clone(), c, .95); b.scale.setScalar(r); f.scale.setScalar(r); b.position.y = .07; f.position.y = .09; g.add(b, f); g.userData.f = f.geometry; return g; }, fill = (g, k) => g.userData.f.setDrawRange(0, Math.round(cl(k) * 40) * 6);
const MAXT = { giant: ['gi', 8], drum: ['dr', 5], backst: ['bk', 6], shadow: ['shd', 4], maul: ['ham', 8] };
function sync(s, now, dt) {
  if (!s) return;
  for (const F of s.evT || []) {   // 곧 벨 길
    let v = TM.get(F.id); const c = C[F.sk];
    if (!v) { v = { g: new T3.Group(), L: [], t: 0 }; const x = X(F.x), z = Z(F.y), x2 = X(F.x2), z2 = Z(F.y2), D = Math.hypot(x2 - x, z2 - z), a = -Math.atan2(z2 - z, x2 - x);
      { const n = D > 4 && !NOKEY ? 3 : 2; for (let i = 0; i < n; i++) { const q = copy(F.o, c, .72); if (!q) break; q.g.position.set(L4(x, x2, i / n), 0, L4(z, z2, i / n)); q.g.rotation.y = PI / 2 + a; v.g.add(q.g); v.L.push(q); } }
      scene.add(v.g); TM.set(F.id, v); }
    v.on = now; v.t += dt;
  }
  drop(TM, now, v => { const L = v.L; addFx(v.g, .22, (f, k) => { for (const q of L) q.m.opacity = q.ink.opacity = .72 * (1 - k); }, () => L.forEach(q => q.end())); scene.add(v.g); });
  for (const F of s.evM || []) {   // 몬스터를 끄는 잔상
    let v = BM.get(F.id); const c = C[F.sk], T = CFG.evo.move.stay;
    if (!v) { v = { g: new T3.Group(), t: 0 }; v.g.position.set(X(F.x), 0, Z(F.y)); v.r = gauge(c, .95); v.g.add(v.r); v.b = new T3.Group(); v.g.add(v.b);
      v.q = copy(F.o, c, .92); if (v.q) { v.q.g.position.set(0, 0, 0); v.b.add(v.q.g); } if (!v.q) v.b.add(doll(c)); scene.add(v.g); BM.set(F.id, v); }
    v.on = now; v.t += dt; fill(v.r, 1 - v.t / T); const sw = Math.sin(v.t * 7); if (v.q) v.b.rotation.z = sw * .05; else { v.b.position.y = .12 + Math.abs(sw) * .16; v.b.rotation.y = Math.sin(v.t * 3) * .6 + Math.atan2(cam.position.x - v.g.position.x, cam.position.z - v.g.position.z); } v.b.scale.setScalar(bk(cl(v.t / .2)) || .001);
  }
  drop(BM, now, v => { release27(v.g); if (v.q) v.q.end(); });
  s.p.forEach((p, i) => {
    if (p.hp <= 0) return;
    for (const id in p.sv || {}) {   // 모은 공격
      const F = p.sv[id]; if (F.st < 2 || id === 'pass') continue; const c = C[id], key = i + id; let v = HM.get(key);
      if (!v) { v = { g: new T3.Group(), L: [], t: 0, n: 0 }; v.r = gauge(c, 1.4); v.g.add(v.r); scene.add(v.g); HM.set(key, v); }
      v.on = now; v.t += dt; const own = ['ward', 'veil', 'wall'].includes(id) && F.on, h = heroPos(i); v.g.position.set(own ? X(F.x) : h.x, 0, own ? Z(F.y) : h.z); v.n += (F.n - v.n) * Math.min(1, dt * 8); const M = CFG.evo.save.max;
      fill(v.r, v.n / M);
    }
    for (const id in p.bv || {}) {   // 남은 시간과 늘어난 시간
      const F = p.bv[id], [f, T] = MAXT[id], c = C[id], key = i + id, mx = T * CFG.evo.body.long; let v = HM.get(key); if (!(p[f] > 0)) continue;
      if (!v) { v = { g: new T3.Group(), L: [], t: 0, n: 0 }; v.r = gauge(c, 1.05); v.g.add(v.r); scene.add(v.g); HM.set(key, v); }
      v.on = now; v.t += dt; v.g.position.copy(heroPos(i)); v.g.position.y = 0; if (v.pop) { v.pop = 0; v.big = 1; } v.big = Math.max(0, (v.big || 0) - dt * 4);
      fill(v.r, p[f] / mx); v.r.scale.setScalar(1 + v.big * .22);
    }
  });
  drop(HM, now);
}
function clear() { for (const M of [TM, BM, HM]) { for (const v of M.values()) release27(v.g); M.clear(); } for (const q of [...CP4]) q.end(); }
return { hit, sync, sound, clear };
})();
