// ---------- 시안 68: 오라 모습. 발아래 색 원 하나로만 나타낸다 (2026-12-24 사용자: 스킬 이펙트와 헷갈리지 않게) ----------
// 내 오라와 친구에게서 받는 오라(p.sh)를 합쳐, 원 하나를 오라 색으로 나눈다. 돌거나 깜빡이지 않는다. 무슨 오라인지는 왼쪽 위 목록(ui.js)에 적는다
// 밖에서 부르는 것: syncBody68 · reset68
const Fx68 = (() => {
if (!T3) return {};
const { keep } = Fx44.kit, TAU = PI * 2, NOSUM = ['aMana', 'aCd'];
const flat = (c, o) => { const m = new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide }); m.userData.own = 1; return m; };
const part = (r0, r1, n, k) => keep('68p' + [r0, r1, n, k], () => new T3.RingGeometry(r0, r1, Math.ceil(40 / n), 1, PI / 2 + k / n * TAU, TAU / n));
function mk(ids) {
  const g = new T3.Group(), n = ids.length;
  ids.forEach((id, k) => { const c = AURAC[id] || 0xffffff; g.add(new T3.Mesh(part(.02, .8, n, k), flat(c, .3)), new T3.Mesh(part(.8, .94, n, k), flat(c, .85))); });
  g.children.forEach(m => { m.rotation.x = -PI / 2; m.position.y = .05; m.castShadow = false; }); return g;
}
const B = seats(() => null), RG = new Map();   // { g, sig }
function put(o, ids, x, z, r) {
  const sig = ids.join(); if (o && o.sig !== sig) { release27(o.g); o = null; } if (!ids.length) return null;
  if (!o) { o = { g: mk(ids), sig }; scene.add(o.g); } o.g.position.set(x, 0, z); o.g.scale.set(r, 1, r); return o;
}
function sync(s) {
  for (let i = 0; i < SEATS; i++) {
    const p = s && s.p[i], h = HV[i], live = !!(p && h && p.hp > 0 && h.g.visible), big = live ? (h.g.userData.s46 ? h.g.scale.x / h.g.userData.s46 : 1) * (SUP === 'giant' ? 1.5 : 1) : 1;
    B[i] = put(B[i], live ? [...new Set(aurasOf(p).concat(p.sh || []).map(a => a.id))] : [], h ? X(h.x) : 0, h ? Z(h.y) : 0, big);
  }
  const seen = new Set();
  if (s) for (const m of s.m) {   // 소환수: 6칸 안에 있을 때만
    if (!m.summon || m.hp <= 0) continue; const w = MV.get(m.id); if (!w) continue; const ids = [];
    for (let i = 0; i < SEATS; i++) { const p = s.p[i], h = HV[i]; if (!p || !h || p.hp <= 0 || !(s.co ? !(s.wp && s.wp[i] && s.wp[i].gone) : same(s, i, m.tm))) continue; if (Math.hypot(h.x - w.x, h.y - w.y) <= CFG.aura.r) for (const a of aurasOf(p)) if (!NOSUM.includes(a.id) && !(m.ty === 'M' && a.id === 'aPow') && !ids.includes(a.id)) ids.push(a.id); }
    if (!ids.length) continue; seen.add(m.id); RG.set(m.id, put(RG.get(m.id), ids, w.g.position.x, w.g.position.z, 'GMAX'.includes(m.ty) ? 1 : .62));
  }
  for (const [id, o] of RG) if (!seen.has(id)) { release27(o.g); RG.delete(id); }
}
function clear() { for (const o of RG.values()) release27(o.g); RG.clear(); B.forEach((o, i) => { if (o) release27(o.g); B[i] = null; }); }
return { sync, clear };
})();
const syncBody68 = Fx68.sync, reset68 = Fx68.clear;
