// 스킬 진화 화면 (시안 86 나·가·가·나, 2026-12-25 사용자): 웨이브에서 스킬이 3·5단계가 되면 덧붙는 것의 이펙트와, 야영지에서 진화하는 순간의 장면.
// 판정은 rules.js의 "스킬 진화"(EVF·stepEvo), 수치는 CFG.evo. 색은 원래 이펙트를 이어받고 하얀 번쩍임과 깜박임은 쓰지 않는다. 덧붙은 탄의 움직임은 태어난 자리에서 화면이 스스로 센다 (두 폰이 같다)
const Fx86 = (() => {
if (!T3) return { hit() {}, sync() {}, sound() {}, clear() {}, body() {}, size() { return 1; } };
const { tn, BX, CY, eo, cl, keep, flameG } = Fx44.kit, C = { mbolt: 0xa77bff, arrows: 0xffc94a, snipe: 0xff7a5a, boomer: 0xffc04a, smash: 0xffa63a, whirl: 0x5fd0ff, finish: 0xff6a6a, drop: 0xff7a2a, strike: 0xffd83a, hammer: 0xd9a25a,
  homing: 0x7dfcff, split: 0xffe066, buck: 0xffd28a, tZap: 0x83deff, recoil: 0xffd890, fstar: 0xffe9a0, iorb: 0x9a5cff, magma: 0xff6a1a, rush: 0xffcf8a, stab: 0xc98aff, thrust: 0xa8e0ff, flip: 0xffd27a, counter: 0xffb86a,
  bolt: 0x83deff, stars: 0x8f4dff, pillar: 0xc9a46a, tnt: 0xff7a3a, ball: 0x7b6bff, fwork: 0xff8a3a, twist: 0x9fe8d8 };
const solid = (g, c, o = 1) => new T3.Mesh(g, fmat(c, o)), PV = new Map(), LV = new Map(), FV = new Map(), CR = new Map();
const moon = () => keep('evMoon', () => { const s = new T3.Shape(); s.absarc(0, 0, 1, .25, PI - .25, false); s.absarc(0, -.42, 1.02, PI - .62, .62, true); s.closePath(); return new T3.ShapeGeometry(s, 18); });   // 초승달: 칼바람과 넓어진 베기
const dart = () => keep('evDart', () => new T3.ConeGeometry(.2, 1, 6).rotateX(PI / 2)), rock = () => keep('evRock', () => new T3.DodecahedronGeometry(.5, 0));
const zig = () => keep('evZig', () => { const s = new T3.Shape(); [[-.1, 3.2], [.42, 3.2], [.12, 1.9], [.5, 1.9], [-.12, 0], [.06, 1.45], [-.34, 1.45]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new T3.ShapeGeometry(s); });
const bits = (x, z, c, n, r, up, size, life) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd() * .5, m = tn(rock(), Array.isArray(c) ? c[i % c.length] : c, 0, 0, 0, .06); addFx(m, life * (.85 + rnd() * .3), (f, k) => { const e = eo(k); m.position.set(x + Math.cos(a) * r * e, .3 + Math.sin(k * PI) * up, z + Math.sin(a) * r * e); m.rotation.set(k * 6, a, k * 4); m.scale.setScalar(size * (1 - k * k * k) + .001); }); } };
function sweep(x, z, f, r, g, c, life) {   // 바닥을 쓸고 지나가는 초승달
  const o = new T3.Group(), m = solid(moon(), c, .9), n = solid(moon(), 0xfff3d6, .75); m.rotation.x = n.rotation.x = PI / 2; n.scale.setScalar(.88); n.position.y = .03; o.add(m, n); o.position.set(x, .85, z); const w = g || PI;
  addFx(o, life, (q, k) => { const e = eo(k); o.rotation.y = f - w * (1 - 2 * e) * .8; o.scale.setScalar(r * .95); m.material.opacity = .9 * (1 - k * k); n.material.opacity = .7 * (1 - k); });
}
function hit(e) {
  const x = X(e.x), z = Z(e.y), r = e.r / U, f = Math.atan2(e.dx, e.dy);
  if (e.t === 'wide') { const c = C[SKI[e.id]]; sweep(x, z, f, r, e.g, c, .3); if (!e.g) ringFx(x, z, r, c, .32); }
  else if (e.t === 'swing' && e.far) { ringFx(x, z, r, 0xffc04a, .3); bits(x, z, 0xffc04a, 4, r * .8, .7, .2, .35); }   // 멀리서 쏘는 대장: 맞은 자리에서 둘레로
  else if (e.t === 'pop') { shock(x, z, r, 0xffa63a, .45); bits(x, z, [0xd9b56a, 0x8a6238], 9, r, 1.6, .4, .6); }   // 허수아비가 쓰러지며 터짐
  else if (e.t === 'swing') sweep(x, z, f, r, 1.7, 0xffc04a, .32);
}
const sound = e => e.t === 'pop' ? snd('blast', { v: .55, gap: 90, x: e.x, y: e.y }) : snd('move', { v: e.t === 'wide' ? .4 : .5, gap: 90, x: e.x, y: e.y });
function land(F, x, z) {   // 작은 것이 떨어진 순간
  const r = F.r / U, c = C[F.sk]; shock(x, z, r, c, .4); snd('blast', { v: .45, gap: 90, x: F.x, y: F.y });
  if (F.sk === 'strike' || F.sk === 'bolt') { const b = F.sk === 'bolt', m = solid(zig(), b ? 0xcdf3ff : 0xffe676), n = solid(zig(), b ? 0x4aa8ff : 0xffb92e), g = new T3.Group(); n.scale.set(1.35, 1.03, 1); n.position.z = -.03; g.add(n, m); g.position.set(x, 0, z); g.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); addFx(g, .3, (f, k) => { m.material.opacity = n.material.opacity = 1 - k * k; }); }
  bits(x, z, F.sk === 'hammer' || F.sk === 'pillar' ? [0xb98a55, 0x7d6147] : ['stars', 'bolt', 'twist', 'ball'].includes(F.sk) ? c : [c, 0x5a4038], 6, r, 1.3, .36, .5);
}
const drop = (M, on) => { for (const [id, v] of M) if (v.on !== on) { release27(v.g); M.delete(id); } };
function sync(s, now, dt) {
  if (!s) return;
  for (const q of s.evP || []) {   // 뚫고 가는 탄·갈라진 조각·칼바람
    let v = PV.get(q.id); const c = C[q.sk], w = q.k === 'wind', E = CFG.evo, r = w ? E.cut.r : E.shot.r[q.k === 'thru' ? 0 : 1], len = w ? E.cut.len : E.shot.len[q.k === 'thru' ? 0 : 1], dx = Math.cos(q.g), dy = Math.sin(q.g);
    if (!v) {
      const g = new T3.Group();
      if (w) { const a = solid(moon(), c, .92), b = solid(moon(), 0xfff3d6, .8), d = solid(moon(), c, .4); for (const m of [a, b, d]) { m.rotation.x = PI / 2; g.add(m); } b.scale.setScalar(.86); b.position.y = .04; d.position.z = -.55; d.scale.setScalar(.85); g.scale.setScalar(r / U * 1.25); }
      else { const a = tn(dart(), c, 0, 0, 0, .08), t = solid(dart(), c, .45); t.scale.set(.8, .8, 1.7); t.position.z = -1.1; t.rotation.y = PI; g.add(a, t); g.scale.setScalar(q.k === 'thru' ? 1.25 : 1); }
      g.rotation.y = Math.atan2(dx, dy); scene.add(g); PV.set(q.id, v = { g, u: 0, got: [] }); if (q.k === 'thru') { vring(X(q.x), 1.05, Z(q.y), g.rotation.y, c, 1.3, .3); snd('zap', { v: .4, gap: 90, x: q.x, y: q.y }); }
    }
    v.on = now; v.u = Math.min(len, v.u + EV_V[q.k] * dt); const x = q.x + dx * v.u, y = q.y + dy * v.u; v.g.visible = v.u < len; v.g.position.set(X(x), w ? .75 : 1, Z(y)); if (rnd() < .5) emit(X(x), .6, Z(y), 'plain', 1, .7, .7, c);
    if (!w && v.got.length < 3) for (const m of s.m) if (m.tm === s.mt && !v.got.includes(m.id) && dist(m, { x, y }) < r + 16) { v.got.push(m.id); ringFx(X(m.x), Z(m.y), .8, c, .28); if (v.got.length > 2) break; }
  }
  for (const F of s.evL || []) {   // 곧 떨어질 작은 것: 자리 원과 내려오는 모양
    let v = LV.get(F.id); const c = C[F.sk], r = F.r / U, T = CFG.evo.drop.t;
    if (!v) { const g = new T3.Group(), o = solid(G.ring, c, .85), d = solid(G.disc, c, .2); for (const m of [o, d]) { m.rotation.x = -PI / 2; m.position.y = .09; m.scale.setScalar(r); g.add(m); } let b = null; if (F.sk === 'drop') { b = new T3.Group(); b.add(tn(rock(), 0x6b4436, 0, 0, 0, .09)); const f = solid(flameG, 0xff8a2a, .9); f.scale.set(.75, .95, .75); f.position.y = .3; b.add(f); g.add(b); } if (F.sk === 'hammer') { b = tn(BX(.55, .55, .8), 0x8f7a68, 0, 0, 0, .08); g.add(b); } g.position.set(X(F.x), 0, Z(F.y)); scene.add(g); LV.set(F.id, v = { g, b, d, F, t: T }); }
    v.on = now; v.t -= dt; const k = cl(v.t / T); v.d.scale.setScalar(r * (1 - k * .8)); if (v.b) { v.b.position.y = .4 + k * (F.sk === 'drop' ? 9 : 3.2); if (F.sk === 'drop') v.b.position.x = -k * 3; else v.b.rotation.x = k * 2; }
  }
  for (const v of LV.values()) if (v.on !== now && !s.camp) land(v.F, X(v.F.x), Z(v.F.y));
  for (const F of s.evF || []) {   // 불바닥
    let v = FV.get(F.id); const r = F.r / U; if (!v) { const g = new T3.Group(), d = solid(G.disc, 0xff7a2a, .38), o = solid(G.ring, 0xffb86a, .8), L = []; d.rotation.x = o.rotation.x = -PI / 2; d.position.y = .06; o.position.y = .09; d.scale.setScalar(r); o.scale.setScalar(r); g.add(d, o); for (let i = 0; i < 9; i++) { const a = i / 8 * PI * 2, q = i === 8 ? 0 : r * .66, m = solid(flameG, i % 2 ? 0xffb03a : 0xff6a2a, .85), n = solid(flameG, 0xffe9a0, .9); n.scale.set(.5, .55, .5); n.position.y = .02; m.add(n); m.position.set(Math.cos(a) * q, .02, Math.sin(a) * q); g.add(m); L.push(m); } g.position.set(X(F.x), 0, Z(F.y)); scene.add(g); FV.set(F.id, v = { g, L, d, o, t: 0 }); snd('fire', { v: .6, gap: 200, x: F.x, y: F.y }); }
    v.on = now; v.t += dt; const e = Math.max(.05, Math.min(1, v.t / .25, (CFG.evo.drop.s - v.t) / .5)); v.L.forEach((m, i) => { m.scale.set(.62 * e, (.46 + .08 * Math.sin(now / 160 + i * 2.1)) * e, .62 * e); m.rotation.y = now / 600 + i; }); v.d.material.opacity = .38 * e; v.o.material.opacity = .8 * e;
  }
  drop(PV, now); drop(LV, now); drop(FV, now);
  if (CR.size) { const live = new Set(s.m.map(m => m.id)); for (const id of CR.keys()) if (!live.has(id)) CR.delete(id); }
}
// 진화한 소환수: 큰 몸, 대장은 왕관과 발밑 테두리 하나
const size = m => m.ty === 'F' ? m.evo > 1 ? 1.2 : 1.1 : m.evo > 1 ? 1.5 : 1.3;   // 매는 날개가 넓어 조금만 커진다 (화면을 가리지 않게)
function body(m, v) {
  v.g.scale.setScalar(size(m)); if (m.evo < 2) return; let g = CR.get(m.id); if (g && g.parent === v.g) return;
  g = new T3.Group(); const h = m.ty === 'M' ? MLY.M - .75 : m.ty === 'X' ? 2.35 : (window.TOON_MLY || {})[m.ty] || MLY[m.ty] || 1.45, c = new T3.Group(); c.add(tn(CY(.27, .24, .17, 10), 0xffc93a, 0, 0, 0, .05)); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; c.add(tn(keep('evTip', () => new T3.ConeGeometry(.085, .22, 5)), 0xffd95a, Math.cos(a) * .22, .18, Math.sin(a) * .22, .035)); } c.position.y = h * .93; if (m.ty === 'F') { c.position.set(0, h * .93, .5); c.scale.setScalar(.8); }
  const o = solid(G.ring, 0xffc93a, .8); o.rotation.x = -PI / 2; o.position.y = .07; o.scale.setScalar(.75); g.add(c); if (m.ty !== 'F') g.add(o); v.g.add(g); CR.set(m.id, g);
}
function clear() { for (const M of [PV, LV, FV]) { for (const v of M.values()) release27(v.g); M.clear(); } CR.clear(); }
return { hit, sync, sound, clear, body, size };
})();

// 야영지: 스킬 칸 아래에 무엇으로 진화하는지 적고, 3·5단계가 되는 순간 2초 동안 알린다 (누르는 것을 막지 않는다)
const Evo = (() => {
  const box = document.createElement('div'); box.id = 'evo'; box.hidden = true; document.body.append(box); let was = null, tm = 0;
  const row = (sl, one) => { const f = EVF[sl.id], L = CFG.evo.lv; if (f && one) { const k = sl.lv < L[0] ? 0 : 1, on = sl.lv >= L[1]; return '<span class="cp-ev"><em class="' + (on ? 'y2' : '') + '">' + (on ? '★ ' : L[k] + '단계: ') + evTxt(sl.id, k) + '</em></span>'; } return f ? '<span class="cp-ev">' + [0, 1].map(k => [evTxt(sl.id, k), k]).map(([t, k]) => sl.lv >= L[k] ? '<em class="' + (k ? 'y2' : 'y') + '">★ ' + t + '</em>' : k && sl.lv < L[0] ? '' : '<i>' + L[k] + '단계: ' + t + '</i>').filter(Boolean).join('<br>') + '</span>' : ''; };
  function show(sl, st) {
    box.style.setProperty('--g', st > 1 ? '#ffc93a' : '#7fd4ff'); box.innerHTML = '<div><div class="i bk-' + tabOf(sl.id) + '">' + icon(sl.id) + '</div><div><b>' + slName(sl) + ' ' + CFG.evo.lv[st - 1] + '단계 진화!</b><span>' + evTxt(sl.id, st - 1) + '</span></div></div>'; box.hidden = false; clearTimeout(tm); tm = setTimeout(() => { box.hidden = true; }, 2000);
    const p = Game.s.p[Game.me]; snd('card'); if (T3) shock(X(p.x), Z(p.y), 1.9, st > 1 ? 0xffc93a : 0x7fd4ff, .6);
  }
  function watch(s, on) {   // 매 장면. 손님은 방장의 답이 온 뒤에 알게 된다
    if (!on) { if (was) { was = null; box.hidden = true; clearTimeout(tm); } return; }
    const L = s.p[Game.me].sk, now = L.map(x => [x.id, evStage(s, x)]); if (was) L.forEach((x, k) => { const o = was[k]; if (o && o[0] === x.id && now[k][1] > o[1]) show(x, now[k][1]); }); was = now;
  }
  return { row, watch };
})();
