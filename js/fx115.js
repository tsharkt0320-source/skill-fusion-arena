// 스킬 진화 3차의 모습 (시안 115 가가가, 2026-12-29 사용자): 깔기가 끝나며 솟구침, 묶기가 빛줄로 옮겨 감, 풀릴 때 조이던 고리가 깨짐.
// 판정은 rules.js의 stepEv3, 수치는 CFG.evo.lay·bind. 색은 원래 스킬 색이고 하얀 번쩍임과 깜박임은 없다. 손님은 태어난 자리만 받고 화면이 스스로 센다
const Fx115 = (() => {
if (!T3) return { hit() {}, sync() {}, sound() {}, clear() {} };
const { tn, SP, TR, eo, cl, keep, flameG } = Fx44.kit, V3 = T3.Vector3, C = { rain: 0xc98aff, spread: 0xff7a2a, ember: 0xff7a2a, wire: 0xd3dbe8, cloud: 0x7f9cff, fissure: 0xd0904a, tremor: 0xd9a25a, tide: 0x3fb4ff, lens: 0xffb03a,
  hook: 0xd8c48a, gravity: 0x9a5cff, chain: 0xc9d1d9, silence: 0xff8ad0, freeze: 0x8fe6ff, tCurse: 0xb273ff, tStun: 0xffd24a, tBurn: 0x4a8dff, frog: 0x7fe07a, revw: 0xff9ad8, heavy: 0xaab4c8, rope: 0xe0a860, icetag: 0x9ff0ff, trap: 0xff9a5a, cage: 0xffc04a, mire: 0x5fd8c0, shout: 0xffd98a }, FIRE = ['spread', 'ember', 'lens'];
const solid = (g, c, o = 1) => new T3.Mesh(g, fmat(c, o)), dark = (c, k) => new T3.Color(c).multiplyScalar(k).getHex(), pale = c => new T3.Color(c).lerp(new T3.Color(0xfff6e0), .55).getHex();
const spike = () => keep('e3sp', () => new T3.ConeGeometry(.26, 1.5, 5).translate(0, .75, 0)), shard = () => keep('e3sh', () => new T3.OctahedronGeometry(.3, 0).scale(.6, 1.5, .6)), rock = () => keep('e3rk', () => new T3.DodecahedronGeometry(.42, 0)), ball = () => SP(.5);
const flat = m => { m.rotation.x = -PI / 2; return m; }, KV = new Map(), JV = new Map();
const outFx = (x, y, z, c, n, r, up, size, life, geo) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd() * .4, m = tn(geo || shard(), i % 3 ? c : pale(c), x, y, z, .06); addFx(m, life * (.85 + rnd() * .3), (f, k) => { const e = eo(k); m.position.set(x + Math.cos(a) * r * e, y + Math.sin(k * PI) * up - y * k * k * .8, z + Math.sin(a) * r * e); m.rotation.set(k * 5, a, k * 6); m.scale.setScalar(size * (1 - k * k * k) + .001); }); } };
// 깔기가 끝날 때: 땅에서 솟구친다
function rise(x, z, r, c, fire) {
  const n = Math.max(7, Math.round(r * 4.2)); shock(x, z, r, c, .5); const d = flat(solid(G.disc, dark(c, .45), .5)); d.position.set(x, .06, z); addFx(d, .7, (f, k) => { d.scale.setScalar(r * .96 * eo(k * 3)); d.material.opacity = .5 * (1 - k * k); });
  for (let i = 0; i <= n; i++) { const mid = i === n, a = i / n * PI * 2 + (i % 2) * .12, q = mid ? 0 : r * (i % 2 ? .82 : .55), h = (mid ? 1.7 : i % 2 ? .95 : 1.3) * Math.min(1, .45 + r * .3), g = new T3.Group(), m = fire ? solid(flameG, i % 2 ? 0xffa02a : 0xff6426, .92) : tn(spike(), i % 2 ? c : pale(c), 0, 0, 0, .09); g.add(m);
    if (fire) { const w = solid(flameG, 0xffe09a, .95); w.scale.set(.5, .6, .5); m.add(w); m.scale.setScalar(.62); } g.position.set(x + Math.cos(a) * q, 0, z + Math.sin(a) * q); if (!mid) { g.rotation.set(Math.sin(a) * .38, 0, -Math.cos(a) * .38); }
    addFx(g, .62 + q / r * .12, (f, k) => { const u = k < .22 ? eo(k / .22) : 1 - Math.max(0, k - .5) / .5; g.scale.set(.55 + .5 * u, h * Math.max(.01, u), .55 + .5 * u); }); }
  outFx(x, .3, z, fire ? 0xff8a2a : c, 7, r * 1.05, 1.5, .5, .6, rock());
}
function hit(e) {
  const id = SKI[e.id], c = id === 'rain' ? lookOf(e.a).c : C[id] || 0xffc93a, x = X(e.x), z = Z(e.y), r = e.r / U;
  if (e.t === 'pop') rise(x, z, r, c, FIRE.includes(id)); else if (e.t === 'rel') { shock(x, z, r, c, .45); outFx(x, .8, z, c, r > 2 ? 14 : 10, r, 1.1, .8, .55); } else ringFx(x, z, 1.1, c, .3);
}
const sound = e => snd(...(e.t === 'pop' ? ['blast', { v: .5, gap: 90, x: e.x, y: e.y }] : e.t === 'rel' ? ['zap', { v: .5, gap: 90, x: e.x, y: e.y }] : ['move', { v: .4, gap: 90, x: e.x, y: e.y }]));
const drop = (M, on) => { for (const [id, v] of M) if (v.on !== on) { release27(v.g); M.delete(id); } };
const arcAt = (v, k, h, o) => o.set(v.x + (v.tx - v.x) * k, .8 + Math.sin(k * PI) * h, v.z + (v.tz - v.z) * k), P = new V3(), Q = new V3();
function sync(s, now, dt) {
  if (!s) return;
  for (const F of s.evJ || []) {   // 옮겨 가는 빛줄
    let v = JV.get(F.id); const c = C[F.sk]; if (!v && !F.tg) continue;
    if (!v) { const g = new T3.Group(); v = { g, x: X(F.x), z: Z(F.y), t: 0, L: [] }; for (let i = 0; i < 16; i++) { const m = solid(ball(), c, .95), w = solid(ball(), 0x1a1430, .55); w.scale.set(1.06, 1.5, 1.5); w.renderOrder = -1; m.add(w); g.add(m); v.L.push(m); } scene.add(g); JV.set(F.id, v); }
    v.on = now; if (F.tg) { v.tx = X(F.tg.x); v.tz = Z(F.tg.y); } v.t += dt; const e = eo(cl(v.t / CFG.evo.bind.fly) * 1.15), n = v.L.length;
    v.L.forEach((m, i) => { const a = i / n, b = (i + 1) / n, w = .15 + .06 * Math.sin(b * PI); m.visible = b <= e + .03; arcAt(v, a, .55, P); arcAt(v, b, .55, Q); m.position.copy(P).lerp(Q, .5); m.lookAt(Q); m.scale.set(w, w, P.distanceTo(Q) * 1.15); });
  }
  for (const [id, v] of JV) if (v.on !== now) { const g = v.g, L = v.L; JV.delete(id); addFx(g, .28, (f, k) => L.forEach((m, i) => { m.visible = i / L.length >= k; })); }   // 닿은 뒤 처음 쪽부터 사라진다
  for (const F of s.evK || []) {   // 묶인 표시: 3단계는 발밑의 가는 고리 하나, 5단계는 조여드는 고리(자리로 묶는 것은 조각이 둘러 모인다)
    let v = KV.get(F.id); const c = C[F.sk], big = F.spot, r = F.r / U;
    if (!v) { const g = new T3.Group(); v = { g, L: [], t: 0 };
      if (F.st < 2) { const o = flat(solid(G.ring, c, .9)); o.position.y = .12; o.scale.setScalar(.85); g.add(o); }
      else if (big) for (let i = 0; i < 14; i++) { const m = tn(shard(), i % 2 ? c : pale(c), 0, 0, 0, .06); g.add(m); v.L.push(m); }
      else for (const q of [-1, 1]) { const m = tn(TR(.8, .075, 7, 26), q > 0 ? c : pale(c), 0, .8, 0, .06); m.userData.q = q; m.rotation.order = 'YXZ'; g.add(m); v.L.push(m); }
      scene.add(g); KV.set(F.id, v); }
    v.on = now; v.t += dt; const k = cl(v.t / F.T), at = F.tg || F; v.g.position.set(X(at.x), 0, Z(at.y)); if (F.st < 2) continue;
    if (big) v.L.forEach((m, i) => { const a = i / v.L.length * PI * 2 + v.t * .5, q = r * (1 - .28 * k); m.position.set(Math.cos(a) * q, .45 + .12 * Math.sin(v.t * 2 + i), Math.sin(a) * q); m.rotation.set(0, a, .3); m.scale.setScalar(.8 * eo(cl(v.t / .25))); });
    else v.L.forEach(m => { const q = m.userData.q; m.scale.setScalar((1.25 - .45 * k) * eo(cl(v.t / .2))); m.rotation.set(PI / 2 + q * .42, q * v.t * 1.5, 0); });
  }
  drop(KV, now);
  for (let i = 0; i < s.p.length; i++) { const p = s.p[i]; if (p.lz === 2 && p.lzL > 50 && evLw(s, i, 'lens') > 1 && rnd() < .7) emit(X(p.x + Math.cos(p.lzA) * p.lzL * rnd()), 1, Z(p.y + Math.sin(p.lzA) * p.lzL * rnd()), 'plain', 1, .8, .6, C.lens); }
}
function clear() { for (const M of [KV, JV]) { for (const v of M.values()) release27(v.g); M.clear(); } }
return { hit, sync, sound, clear };
})();
