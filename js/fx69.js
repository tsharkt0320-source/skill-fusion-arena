// ---------- 시안 69: 나만 받는 패시브의 모습. 색 구슬이 몸 둘레를 천천히 돈다 (2026-12-24 사용자: 간단하게, 스킬 이펙트와 헷갈리지 않게) ----------
// 규칙은 rules.js "패시브". 이름과 지금 상태(몇 번째, 방패 수 …)는 왼쪽 위 목록(ui.js)에 적는다
// 밖에서 부르는 것: syncBody69 · sxFx69 · reset69 · psvOf
const psvOf = p => (p.pv || []).concat(p.sk.map(x => x.id).filter(isPsv));
const Fx69 = (() => {
if (!T3) return {};
const { tn, SP } = Fx44.kit, TAU = PI * 2, B = seats(() => null);
function mk(ids) { const g = new T3.Group(); for (const id of ids) g.add(tn(SP(.1), parseInt((PSC[id] || '#ffd166').slice(1), 16), 0, 0, 0, .03, 0x2a1c10)); g.traverse(n => { n.castShadow = false; }); return g; }
function sync(s, now) {
  for (let i = 0; i < SEATS; i++) {
    const p = s && s.p[i], h = HV[i], ids = p && h && p.hp > 0 && h.g.visible ? psvOf(p) : [], sig = ids.join(); let o = B[i];
    if (o && o.sig !== sig) { release27(o.g); o = B[i] = null; } if (!ids.length) continue;
    if (!o) { o = B[i] = { g: mk(ids), sig }; scene.add(o.g); }
    const r = .68 * (h.g.userData.s46 ? h.g.scale.x / h.g.userData.s46 : 1) * (SUP === 'giant' ? 1.5 : 1); o.g.position.set(X(h.x), 0, Z(h.y));
    o.g.children.forEach((m, k) => { const a = now / 1000 * 1.1 + k / ids.length * TAU; m.position.set(Math.cos(a) * r, 1, Math.sin(a) * r); });
  }
}
function sx(e) {   // 터지는 순간에는 소리만 난다. 피해는 숫자로, 체력증진은 글자로 보인다
  const h = HV[e.a], at = h ? { x: h.x, y: h.y } : {};
  if (e.w === 'p3') snd('hit2', { x: e.x, y: e.y, v: .7, gap: 80 });
  else if (e.w === 'prun') snd('zap', { x: e.l[0][0], y: e.l[0][1], v: .5, gap: 80 });
  else if (e.w === 'phe') { if (h) float(h.x, h.y, '최대 체력 +' + NH(e.d), 'gold'); snd('lv', { ...at, v: .4 }); }
  else if (e.w === 'plg') snd('shield', { ...at, v: .4, gap: 150 });
  else if (e.w === 'plx') snd('blk', { ...at, v: .5, gap: 80 });
  else return false;
  return true;
}
function clear() { B.forEach((o, i) => { if (o) release27(o.g); B[i] = null; }); }
return { sync, sx, clear };
})();
const syncBody69 = Fx69.sync, sxFx69 = Fx69.sx, reset69 = Fx69.clear;
