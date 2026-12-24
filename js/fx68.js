// ---------- 시안 68: 오라 모습 (2026-12-24 사용자). 상태만 보고 그린다. fx65.js 다음 ----------
// 내 오라가 하나면 자기 모양, 둘 이상이면 발밑에서 작은 아이콘이 하나씩 돈다. 공격·체력·흡혈·집중은 하나여도 작은 아이콘
// 남에게서 받는 아군(친구 p.sh, 소환수)은 발밑에 오라 색 원이 한 겹씩 깔린다. 공속·가시·저항 모양은 fx65.js(AU68이 하나일 때만 켠다)
// 밖에서 부르는 것: syncBody68 · reset68 · AU68
const AU68 = p => { const a = aurasOf(p); return a.length === 1 ? [a[0].id] : []; };
const Fx68 = (() => {
if (!T3) return {};
const { tn, SP, CY, BX, TR, eo, bk, cl, keep } = Fx44.kit, TAU = PI * 2, sin = Math.sin, cos = Math.cos, GR = () => new T3.Group();
const CO = (r, h, n) => keep('68co' + [r, h, n], () => new T3.ConeGeometry(r, h, n)), glass = (g, c, o) => new T3.Mesh(g, surface27(c, o)), lay = m => { m.rotation.x = -PI / 2; return m; };
const colOf = id => AURAC[id] || 0xffffff, NOSUM = ['aMana', 'aCd'];
const thick = (k, f, d = .1) => keep('68e' + k, () => { const s = new T3.Shape(); f(s); const g = new T3.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g; });
const poly = P => s => { P.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); };
const foot = s => { s.absellipse(0, .1, .16, .25, 0, TAU); }, footG = () => keep('68foot', () => { const s = new T3.Shape(); foot(s); return new T3.ShapeGeometry(s, 10); });
const hex = () => keep('68hex', () => new T3.CylinderGeometry(.36, .36, .07, 6));
// ---- 작은 아이콘 (높이 0.6쯤, 카메라를 본다) ----
const ICON = {
  aPow: () => { const g = GR(); g.add(tn(thick('sw', poly([[0, .42], [.09, .28], [.09, -.12], [-.09, -.12], [-.09, .28]]), .07), 0xffd98a, 0, 0, 0, .045, 0x5a2000), tn(BX(.36, .09, .11), 0xff6a1f, 0, -.16, 0, .04, 0x5a2000), tn(CY(.045, .045, .17, 8), 0x7a3a18, 0, -.28, 0, .035, 0x2a0e00)); return g; },
  aHp: () => { const a = .1, b = .3, g = GR(); g.add(tn(thick('cr', poly([[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]), .14), 0x4fdc72, 0, 0, 0, .05, 0x0c4a1c)); return g; },
  aLeech: () => { const g = GR(); g.add(tn(thick('dr', s => { s.moveTo(0, .4); s.bezierCurveTo(.08, .2, .27, .06, .27, -.12); s.bezierCurveTo(.27, -.42, -.27, -.42, -.27, -.12); s.bezierCurveTo(-.27, .06, -.08, .2, 0, .4); }, .16), 0xc0143c, 0, 0, 0, .05, 0x33000e)); for (const s of [-1, 1]) { const f = tn(CO(.055, .17, 6), 0xffffff, s * .1, -.2, .12, .025, 0x33000e); f.rotation.x = PI; g.add(f); } return g; },
  aCd: () => { const g = GR(); for (const s of [1, -1]) { const c = tn(CO(.19, .26, 12), 0xead6ff, 0, s * .13, 0, .04, 0x2a1440); c.rotation.x = s > 0 ? PI : 0; g.add(c); g.add(tn(CY(.22, .22, .07, 12), 0x9a5be0, 0, s * .29, 0, .04)); } const q = glass(CO(.14, .17, 10), 0xffc94a, 1); q.position.y = -.17; g.add(q); return g; },
  aSpd: () => { const g = GR(); g.add(tn(thick('bt', poly([[-.12, .32], [.1, .32], [.1, 0], [.32, -.12], [.32, -.28], [-.12, -.28]]), .16), 0x2fdc7a, 0, 0, 0, .05, 0x0a4a24), tn(BX(.5, .07, .2), 0x0f7a40, .1, -.3, 0, .03)); return g; },
  aDef: () => { const g = GR(), sh = k => s => { s.moveTo(-.27 * k, .3 * k); s.quadraticCurveTo(0, .4 * k, .27 * k, .3 * k); s.quadraticCurveTo(.32 * k, -.12 * k, 0, -.38 * k); s.quadraticCurveTo(-.32 * k, -.12 * k, -.27 * k, .3 * k); }; g.add(tn(thick('sh1', sh(1), .09), 0xe8eef4, 0, 0, 0, .045, 0x10161c), tn(thick('sh2', sh(.62), .13), 0x8494a4, 0, 0, 0, 0)); return g; },
  aMana: () => { const g = GR(), m = tn(keep('68oct', () => new T3.OctahedronGeometry(.25)), 0x4fa8ff, 0, 0, 0, .05, 0x0d2a66); m.scale.set(.85, 1.35, .85); g.add(m); return g; },
  aAtk: () => { const g = GR(); for (const x of [-.13, .13]) g.add(tn(thick('ch', poly([[-.12, -.26], [.12, 0], [-.12, .26], [.03, .26], [.27, 0], [.03, -.26]]), .1), 0xffc21a, x - .06, 0, 0, .04, 0x5a3a00)); return g; },
  aThorn: () => { const g = GR(); g.add(tn(SP(.17), 0x4f9a3c, 0, 0, 0, .045, 0x0c2408)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, m = tn(CO(.07, .2, 5), 0xe0457a, -sin(a) * .23, cos(a) * .23, 0, .035, 0x3a0a1c); m.rotation.z = a; g.add(m); } return g; },
  aRes: () => { const g = GR(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU, m = tn(SP(.13), k % 2 ? 0x2cc4b8 : 0x8ff5ea, -sin(a) * .19, cos(a) * .19, 0, .035, 0x0a3a36); m.scale.set(.85, 1.15, .6); m.rotation.z = a; g.add(m); } g.add(tn(SP(.09), 0xffe27a, 0, 0, .08, 0)); return g; }
};
// 한 가지 오라일 때 같은 아이콘을 몇 개 돌릴지. 흡혈은 발밑 한쪽에 가만히, 집중은 하나
const SOLO = { aPow: 3, aHp: 3, aLeech: 1, aCd: 1 };
// ---- 하나일 때의 자기 모양 (방어·마나충전·이속) ----
let c68, f68;
function circle68() { if (c68) return c68; const e = document.createElement('canvas'), U = 170; e.width = e.height = 512; const g = e.getContext('2d'); g.translate(256, 256); const ring = (r, w, c) => { g.beginPath(); g.arc(0, 0, r * U, 0, TAU); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }; g.fillStyle = '#2f7dff55'; g.beginPath(); g.arc(0, 0, 1.4 * U, 0, TAU); g.fill(); g.lineJoin = 'round';
  for (const [r, w] of [[1.4, 13], [1.18, 6], [.62, 6]]) { ring(r, w + 8, '#0d2a66'); ring(r, w, '#6fc0ff'); } for (const s of [0, PI / 4]) { g.beginPath(); for (let k = 0; k < 4; k++) g.lineTo(cos(s + k * PI / 2) * 1.16 * U, sin(s + k * PI / 2) * 1.16 * U); g.closePath(); g.strokeStyle = '#0d2a66'; g.lineWidth = 17; g.stroke(); g.strokeStyle = '#a5dcff'; g.lineWidth = 8; g.stroke(); }
  for (let k = 0; k < 12; k++) { g.save(); g.rotate(k / 12 * TAU); g.fillStyle = '#eaf7ff'; g.beginPath(); g.arc(0, -1.29 * U, k % 3 ? 5 : 10, 0, TAU); g.fill(); g.restore(); } return c68 = new T3.CanvasTexture(e); }
function fade68() { if (f68) return f68; const e = document.createElement('canvas'); e.width = 4; e.height = 64; const g = e.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#000'); q.addColorStop(1, '#fff'); g.fillStyle = q; g.fillRect(0, 0, 4, 64); return f68 = new T3.CanvasTexture(e); }
const own = m => { m.userData.own = 1; return m; };
const D = {
  aSpd: { mk: () => { const g = GR(); for (const s of [-1, 1]) { const m = lay(glass(footG(), 0x2fdc7a, .95)); m.scale.setScalar(1.7); m.position.set(s * .34, .07, 0); g.add(m); } return g; },
    up: (g, c) => { g.rotation.y = c.yaw + PI; g.children.forEach((m, k) => { m.material.opacity = .55 + .35 * sin(c.t * 6 + k * PI); }); c.v.fs = (c.v.fs || 0) + c.dt; if (c.mv > .1 && c.v.fs > .13) { c.v.fs = 0; c.v.sd = -(c.v.sd || 1); const m = lay(glass(footG(), 0x2fdc7a, .95)), h = GR(); h.add(m); m.scale.setScalar(1.9); h.position.set(c.x + cos(c.yaw) * .3 * c.v.sd, .06, c.z - sin(c.yaw) * .3 * c.v.sd); h.rotation.y = c.yaw + PI; addFx(h, 1.1, (f, q) => { m.material.opacity = .95 * (1 - q); }); } } },
  aDef: { mk: () => { const g = GR(); for (let k = 0; k < 7; k++) { const a = k / 6 * TAU, r = k === 6 ? 0 : .68, m = GR(); m.add(tn(hex(), 0xb8c4d0, 0, 0, 0, .04, 0x10161c), glass(hex(), 0xffffff, .01)); m.children[1].scale.set(.9, 1.3, .9); m.position.set(cos(a) * r, .1, sin(a) * r); g.add(m); } return g; },
    up: (g, c) => g.children.forEach((m, k) => { m.children[1].material.opacity = .05 + .14 * Math.max(0, sin(c.t * 1.4 - k)); }) },
  aMana: { mk: () => { const g = GR(), m = new T3.Mesh(keep('68mc', () => new T3.PlaneGeometry(3.05, 3.05)), own(new T3.MeshBasicMaterial({ map: circle68(), transparent: true, depthWrite: false }))); m.rotation.x = -PI / 2; m.position.y = .07; const w = new T3.Mesh(keep('68wall', () => new T3.CylinderGeometry(1.42, 1.42, .42, 40, 1, true)), own(new T3.MeshBasicMaterial({ map: fade68(), color: 0x3f9dff, transparent: true, opacity: .7, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending }))); w.position.y = .27; g.add(m, w); return g; },
    up: (g, c) => { g.children[0].rotation.z = c.t * .12; g.children[1].material.opacity = .55 + .15 * sin(c.t * 1.5); } }
};
// ---- 받는 아군: 발밑 색 원. 오라마다 한 겹씩 바깥으로 ----
const flatM = (c, o) => own(new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide }));
const band = k => keep('68bd' + k, () => new T3.RingGeometry(.74 + k * .24, .94 + k * .24, 40)), disc = () => keep('68dc', () => new T3.CircleGeometry(.74, 32));
function mLayer(ids) { const g = GR(); g.add(lay(new T3.Mesh(disc(), flatM(colOf(ids[0]), .28)))); ids.slice(0, 5).forEach((id, k) => { const m = lay(new T3.Mesh(band(k), flatM(colOf(id), .85))); g.add(m); }); g.children.forEach((m, k) => { m.position.y = .055 + k * .004; m.renderOrder = 2; }); return g; }
function layer(o, ids, x, y, z, r, dt, now) {   // o: 지난번 것 { g, sig, age }
  const sig = ids.join(); if (o && o.sig !== sig) { release27(o.g); o = null; } if (!ids.length) return null;
  if (!o) { o = { g: mLayer(ids), sig, age: 0 }; scene.add(o.g); }
  o.age += dt; o.g.position.set(x, y, z); o.g.scale.setScalar(Math.max(.01, bk(cl(o.age / .3))) * r); o.g.children.forEach((m, k) => { if (k) m.material.opacity = .72 + .16 * sin(now / 420 - k * .9); }); return o;
}
const B = [{}, {}], RG = new Map();
function sync(s, now, dt) {
  for (let i = 0; i < 2; i++) {
    const p = s && s.p[i], o = s && s.p[1 - i], h = HV[i], v = B[i], live = !!(p && h && p.hp > 0 && h.g.visible), x = h ? X(h.x) : 0, z = h ? Z(h.y) : 0, ids = live ? aurasOf(p).map(q => q.id) : [];
    const cds = live ? p.sk.reduce((a, q) => a + q.cd, 0) : 0, cast = live && v.cds !== undefined && cds > v.cds + .5, sw = live && h.swing > 0 && !(v.sw > 0), d = v.x === undefined ? 0 : Math.hypot(x - v.x, z - v.z);
    v.atk = sw || cast ? 1 : Math.max(0, (v.atk || 0) - dt * 2.6); if (sw || cast) v.fl = (v.fl || 0) + 1; v.fa = (v.fa || 0) + ((v.fl || 0) - (v.fa || 0)) * Math.min(1, dt * 9);   // fa: 모래시계가 뒤집힌 횟수를 부드럽게 따라감
    v.mv = Math.max(0, Math.min(1, (v.mv || 0) + (d > .015 ? dt : -dt) * 6)); v.cds = live ? cds : undefined; v.sw = live ? h.swing : 0; v.x = live ? x : undefined; v.z = z;
    const big = live ? (h.g.userData.s46 ? h.g.scale.x / h.g.userData.s46 : 1) * (SUP === 'giant' ? 1.5 : 1) : 1, one = ids.length === 1 ? ids[0] : '';
    for (const id in D) {   // 하나일 때의 자기 모양
      let q = v[id]; if (id !== one) { if (q) { release27(q.g); v[id] = null; } continue; }
      if (!q) { const g = D[id].mk(); g.traverse(n => { n.castShadow = false; }); scene.add(g); q = v[id] = { g, v: {}, age: 0 }; }
      q.age += dt; q.g.position.set(x, 0, z); q.g.scale.setScalar(Math.max(.01, bk(cl(q.age / .3))) * big); D[id].up(q.g, { now, dt, t: now / 1000, x, z, mv: v.mv, yaw: h.g.rotation.y, v: q.v });
    }
    // 작은 아이콘: 하나면 정해진 개수, 여러 개면 하나씩
    const L = one ? Array(SOLO[one] || 0).fill(one) : ids, sig = L.join();
    if (sig !== (v.is || '')) { v.is = sig; if (v.ig) { release27(v.ig); v.ig = null; } if (L.length) { v.ig = GR(); for (const id of L) { const m = GR(); m.add((ICON[id] || ICON.aMana)()); m.userData.id = id; v.ig.add(m); } v.ig.traverse(n => { n.castShadow = false; }); v.ig.userData.age = 0; scene.add(v.ig); } }
    if (v.ig) {
      const pop = Math.max(.01, bk(cl((v.ig.userData.age += dt) / .3))) * big, t = now / 1000, still = one === 'aLeech' || one === 'aCd', side = Game.me === 1 && !s.co ? PI : 0;
      v.ig.children.forEach((m, k) => {
        const id = m.userData.id, a = still ? 2.25 + side : t * .8 + k / L.length * TAU, r = 1.12 * big, tw = id === 'aLeech' ? sin(v.atk * PI * 5) * v.atk : 0;
        m.position.set(x + cos(a) * r, .48 + (still ? 0 : .04 * sin(t * 2 + k * 2)), z + sin(a) * r); m.quaternion.copy(cam.quaternion); m.scale.setScalar(pop * (still ? 1.25 : 1));
        const q = m.children[0]; if (id === 'aLeech') { q.rotation.z = .32 * tw; q.scale.set(1 + .35 * v.atk, 1 - .25 * v.atk, 1); } if (id === 'aCd') q.rotation.z = v.fa * PI;
      });
    }
    // 친구에게서 받는 오라
    const sh = live ? (p.sh || []).map(a => a.id) : [], was = v.ly ? v.ly.sig.split(',') : [];
    for (const id of sh) if (!was.includes(id)) { ringFx(x, z, 1.7, colOf(id), .45); if (o && HV[1 - i]) streak(X(HV[1 - i].x), Z(HV[1 - i].y), x, z, colOf(id), .22, .4); }   // 막 받기 시작: 주는 쪽에서 빛줄기
    v.ly = layer(v.ly, sh, x, 0, z, big, dt, now);
  }
  const seen = new Set();
  if (s) for (const m of s.m) {
    if (!m.summon || m.hp <= 0) continue; const w = MV.get(m.id); if (!w) continue; const ids = [];
    for (let i = 0; i < 2; i++) { const p = s.p[i], h = HV[i]; if (!p || !h || p.hp <= 0 || !(s.co ? !(s.wp && s.wp[i] && s.wp[i].gone) : i === m.tm)) continue; if (Math.hypot(h.x - w.x, h.y - w.y) <= CFG.aura.r) for (const a of aurasOf(p)) if (!NOSUM.includes(a.id) && !(m.ty === 'M' && a.id === 'aPow') && !ids.includes(a.id)) ids.push(a.id); }
    if (!ids.length) continue; seen.add(m.id); RG.set(m.id, layer(RG.get(m.id), ids, w.g.position.x, 0, w.g.position.z, 'GMAX'.includes(m.ty) ? 1 : .62, dt, now));
  }
  for (const [id, o] of RG) if (!seen.has(id)) { release27(o.g); RG.delete(id); }
}
function clear() { for (const o of RG.values()) release27(o.g); RG.clear(); for (const v of B) { for (const id in D) if (v[id]) release27(v[id].g); if (v.ig) release27(v.ig); if (v.ly) release27(v.ly.g); for (const k in v) delete v[k]; } }
return { sync, clear, ICON };
})();
const syncBody68 = Fx68.sync, reset68 = Fx68.clear;
