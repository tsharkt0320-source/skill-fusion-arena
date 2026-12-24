// ---------- 시안 69: 나만 받는 패시브 6개의 모습 (2026-12-24 사용자). 규칙은 rules.js "패시브" ----------
// 상태(p.t3·rn·lg·pl)와 알림(sx: p3 터짐 · prun 번짐 · phe 체력증진 · plg 유산 방패 생김 · plx 깨짐)만 보고 그린다. 두 영웅 모두, 두 폰에 똑같이. 가득 찬 마나는 표시 없음
// 밖에서 부르는 것: syncBody69 · sxFx69 · pairUI · reset69
const Fx69 = (() => {
if (!T3) return {};
const { tn, SP, TR, eo, bk, cl, keep } = Fx44.kit, TAU = PI * 2, sin = Math.sin, cos = Math.cos, V3 = T3.Vector3, GR = () => new T3.Group();
const glass = (g, c, o) => new T3.Mesh(g, surface27(c, o)), hand = new V3();
const extr = (k, f, d) => keep('69' + k, () => { const s = new T3.Shape(); f(s); const g = new T3.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g; });
const star = s => { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + PI / 2, r = k % 2 ? .13 : .28; k ? s.lineTo(cos(a) * r, sin(a) * r) : s.moveTo(cos(a) * r, sin(a) * r); } s.closePath(); };
const cross = s => { const a = .13, b = .38; [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.closePath(); };
const ghost = () => keep('69ghost', () => new T3.LatheGeometry([[.02, -.42], [.1, -.34], [.17, -.18], [.24, .02], [.25, .18], [.19, .32], [.09, .4], [0, .42]].map(q => new T3.Vector2(...q)), 14));
const sh0 = k => s => { s.moveTo(-.34 * k, .36 * k); s.quadraticCurveTo(0, .5 * k, .34 * k, .36 * k); s.quadraticCurveTo(.4 * k, -.12 * k, 0, -.5 * k); s.quadraticCurveTo(-.4 * k, -.12 * k, -.34 * k, .36 * k); };
const plain = g => { g.traverse(n => { n.castShadow = false; }); return g; };
function mShield() { const g = GR(); g.add(tn(extr('sh1', sh0(1), .1), 0xffcf5a, 0, 0, 0, .055, 0x3a2400), tn(extr('sh2', sh0(.78), .15), 0x3f8fe8, 0, 0, 0, 0), tn(extr('star', star, .1), 0xfff0b8, 0, .02, .06, 0), glass(extr('sh3', sh0(1.16), .06), 0x8fdcff, .2)); g.children[2].scale.setScalar(.7); return g; }
function mGhost() { const g = GR(); g.add(tn(ghost(), 0xbfeaff, 0, 0, 0, .055, 0x1a4a72), glass(SP(.5), 0x59c6ff, .22)); for (const s of [-1, 1]) g.add(tn(SP(.055), 0x16324a, s * .1, .16, .2, 0)); return g; }
function mCross() { const g = GR(); g.add(tn(extr('cross', cross, .24), 0x4fdc72, 0, 0, 0, .075, 0x0c4a1c), glass(extr('cross', cross, .24), 0xe8ffe0, .75), glass(SP(.62), 0x7dff9a, .22)); g.children[1].scale.set(.55, .55, 1.05); return g; }
function mArc() { const g = GR(); for (let i = 0; i < 3; i++) { const h = GR(); h.add(tn(keep('69arc', () => new T3.TorusGeometry(1, .09, 8, 18, TAU / 3 - .35)), 0xffa21f, 0, 0, 0, .05, 0x5a2600)); h.children[0].rotation.x = PI / 2; h.rotation.y = i / 3 * TAU; g.add(h); } return g; }
const puff = (p, c, r) => { const m = glass(SP(r), c, .7); m.position.copy(p); addFx(m, .38, (f, k) => { m.scale.setScalar(1 - k + .01); m.material.opacity = .7 * (1 - k); }); };
const B = [{ fly: [] }, { fly: [] }];
// 쌓이는 적의 자리와 크기
function spot(s, i, key) {
  if (key === -1) { const h = HV[1 - i], p = s.p[1 - i]; return h && p && p.hp > 0 && h.g.visible ? [X(h.x), Z(h.y), 1, .9] : null; }
  if (key <= -10) { const T = s.t[-10 - key]; return T && T.hp > 0 ? [X(T.x), Z(T.y), 2.3, 1.1] : null; }
  const w = MV.get(key), m = s.m.find(m => m.id === key); return w && m && m.hp > 0 ? [w.g.position.x, w.g.position.z, Math.max(.75, MT[m.ty].r / 18), w.g.position.y + .8] : null;
}
function sync(s, now, dt) {
  const t = now / 1000;
  for (let i = 0; i < 2; i++) {
    const p = s && s.p[i], h = HV[i], v = B[i], live = !!(p && h && p.hp > 0 && h.g.visible), x = h ? X(h.x) : 0, z = h ? Z(h.y) : 0, yaw = h ? h.g.rotation.y : 0;
    const need = (k, on, mk) => { if (!on) { if (v[k]) { release27(v[k]); v[k] = null; } return null; } if (!v[k]) scene.add(v[k] = plain(mk())); return v[k]; };
    // 세 번째 한 방: 맞을 때마다 고리 조각이 하나씩 붙으며 조여 온다
    const sp = live && p.t3 && p.t3n > 0 ? spot(s, i, p.t3) : null, key = sp ? p.t3 + ',' + p.t3n : ''; if (key !== v.tk) { v.tk = key; v.ta = 0; }
    let g = need('arc', sp, mArc);
    if (g) { v.ta += dt; const q = eo(cl(v.ta / .22)), r = sp[2] * (p.t3n > 1 ? 1.25 - .2 * q : 1.6 - .3 * q); g.position.set(sp[0], sp[3], sp[1]); g.rotation.y = t * .6; g.scale.set(r, 1, r); g.children.forEach((m, k) => { m.visible = k < p.t3n; }); }
    // 달리기 충전: 발에서 번개가 차고, 가득 차면 손에 번개 구슬
    const rn = live ? p.rn || 0 : 0, full = rn >= 1;
    if (rn > .05) { v.sp = (v.sp || 0) + dt; if (v.sp > .22 - .08 * rn) { v.sp = 0; const a = rnd() * TAU, r = .55; addFx(zig(new V3(x + cos(a) * r, .12, z + sin(a) * r), new V3(x + cos(a + 1.3) * r, .3 + .9 * rn * rnd(), z + sin(a + 1.3) * r), 0xe8b400, 4, .3, .02 + .012 * rn), .14); } }
    g = need('ball', full, () => { const g = GR(); g.add(tn(SP(.17), 0xffd21f, 0, 0, 0, .05, 0x7a5200), glass(SP(.3), 0xffd21f, .4)); return g; });
    if (g) { const w = h.handR || (h.body && h.body.handR); if (w) w.getWorldPosition(hand); else hand.set(x + cos(yaw) * .5, .9, z - sin(yaw) * .5); g.position.copy(hand); g.scale.setScalar(1 + .15 * sin(t * 22)); if (rnd() < dt * 6) addFx(zig(hand.clone(), hand.clone().add(new V3((rnd() - .5) * 1.4, rnd() * .9, (rnd() - .5) * 1.4)), 0xe8b400, 3, .25, .022), .14); }
    // 날아오는 것: 체력증진 초록 십자(c), 유산 넋(s)
    for (const o of v.fly) {
      o.t += dt; const c = o.k === 'c', u = cl(o.t / .32), q = cl((o.t - .32) / .6), e = c ? q * q * q : q * q, G = o.g, h0 = c ? 1 + .9 * eo(u) : .3 + .9 * eo(u);
      G.position.set(o.x + (x - o.x) * e, h0 + .45 * sin(q * PI) + (1.2 - h0) * e, o.z + (z - o.z) * e); if (c) G.quaternion.copy(cam.quaternion); else G.rotation.y = q > 0 ? Math.atan2(x - o.x, z - o.z) : 0;
      G.scale.setScalar(Math.max(.01, 1.22 * bk(u) * (1 - .45 * e))); o.tr = (o.tr || 0) + dt; if (q > 0 && o.tr > .04) { o.tr = 0; puff(G.position, c ? 0x7dff9a : 0x8fdcff, .16); }
      if (q >= 1 || !live) { o.done = 1; release27(G); if (live) c ? heal(i, x, z, o.d) : emit(x, 1.2, z, 'light', 8, 2, 2, 0x8fdcff); }
    }
    if (v.fly.some(o => o.done)) v.fly = v.fly.filter(o => !o.done);
    // 소환수 유산: 남은 방패가 앞을 둘러선다 (아직 날아오는 넋은 빼고)
    const n = live ? Math.max(0, (p.lg || []).length - v.fly.filter(o => o.k === 's').length) : 0;
    g = need('sh', n, () => { v.sa = []; const g = GR(); for (let k = 0; k < SK.pLegacy.cnt; k++) g.add(mShield()); return g; });
    if (g) g.children.forEach((m, k) => {
      m.visible = k < n; let o = v.sa[k]; if (k >= n) { v.sa[k] = null; return; } const a = yaw + (k - (n - 1) / 2) * .82; if (!o) o = v.sa[k] = { t: 0, a };
      o.t += dt; o.a += Math.atan2(sin(a - o.a), cos(a - o.a)) * Math.min(1, dt * 8); m.position.set(x + sin(o.a) * 1.15, 1 + .05 * sin(t * 2 + k), z + cos(o.a) * 1.15); m.rotation.y = o.a + (1 - cl(o.t / .3)) * PI; m.scale.setScalar(Math.max(.01, .95 * bk(cl(o.t / .3)))); m.children[3].material.opacity = .16 + .08 * sin(t * 2.2 + k);
    });
  }
}
function heal(i, x, z, d) {   // 초록 십자가 닿음: 작은 십자들이 몸을 감고 오른다
  shock(x, z, 1.7, 0x7dff9a, .4); ringFx(x, z, 1.5, 0x7dff9a, .5); emit(x, .5, z, 'light', 12, 1.6, 2.2, 0x9affb0); float(HV[i].x, HV[i].y, '최대 체력 +' + d, 'gold');
  for (let k = 0; k < 6; k++) { const m = plain(tn(extr('cross', cross, .24), k % 2 ? 0x8ff0a0 : 0x4fdc72, 0, 0, 0, .075, 0x0c4a1c)), a = k / 6 * TAU; m.scale.setScalar(.01); addFx(m, .95, (f, q) => { const w = a + q * 2.4, h = HV[i]; m.position.set(X(h.x) + cos(w) * .85, .2 + 2.1 * q, Z(h.y) + sin(w) * .85); m.quaternion.copy(cam.quaternion); m.scale.setScalar(.5 * sin(Math.min(1, q * 1.05) * PI) + .001); }, null, k * .05); }
}
function sx(e) {
  const x = X(e.x), z = Z(e.y), v = B[e.a], h = HV[e.a];
  if (e.w === 'p3') {   // 고리가 꽉 조인 뒤 터진다
    const g = plain(mArc()); g.position.set(x, .95, z); addFx(g, .16, (f, k) => { const r = 1.1 - .75 * k; g.scale.set(r, 1, r); g.rotation.y = k * 3; });
    later(() => { stars(x, 1.2, z, 14, [0xffc830, 0xffffff, 0xff7a1f], 5, 4, .5); shock(x, z, 2.2, 0xffa21f, .35); const m = glass(SP(1), 0xffd860, .7); m.position.set(x, 1, z); addFx(m, .26, (f, q) => { m.scale.setScalar(.4 + 1.2 * eo(q)); m.material.opacity = .7 * (1 - q); }); }, .13);
    snd('hit2', { x: e.x, y: e.y, v: .8, gap: 80 });
  } else if (e.w === 'prun') {
    const P = [new V3(h ? X(h.x) : 0, 1.2, h ? Z(h.y) : 0), ...e.l.map(q => new V3(X(q[0]), .9, Z(q[1])))];
    for (let k = 1; k < P.length; k++) addFx(zig(P[k - 1], P[k], 0xe8b400, 7, .7, .045), .32); for (const p of P.slice(1)) stars(p.x, p.y, p.z, 7, [0xffe23a, 0xffffff], 3.4, 3, .4);
    snd('zap', { x: e.l[0][0], y: e.l[0][1], v: .7, gap: 80 });
  } else if (e.w === 'phe' || e.w === 'plg') {
    const c = e.w === 'phe', g = plain(c ? mCross() : mGhost()); g.scale.setScalar(.01); scene.add(g); v.fly.push({ k: c ? 'c' : 's', x, z, t: 0, d: e.d, g });
    if (c) snd('lv', { x: e.x, y: e.y, v: .45 }); else snd('shield', { x: e.x, y: e.y, v: .5, gap: 150 });
  } else if (e.w === 'plx') {
    const o = v.sh && v.sh.children[Math.max(0, Math.min(3, e.n))], q = o ? o.position : new V3(h ? X(h.x) : 0, 1, h ? Z(h.y) : 0);
    stars(q.x, q.y, q.z, 9, [0x3f8fe8, 0xffcf5a, 0xffffff], 4, 3, .5); shock(q.x, q.z, 1.2, 0x8fdcff, .3); if (h) snd('blk', { x: h.x, y: h.y, v: .6, gap: 80 });
  } else return false;
  return true;
}
// ---- 짝꿍 버튼: 진짜 스킬 버튼 위에 금빛 사슬. 쓴 버튼과 옆 버튼 사이가 옅게 이어졌다가, 이어 쓰면 또렷해진다 ----
const U = { el: null, pl: -1, plT: 0, link: null, html: '' };
function chainSvg(P, Q, o) {
  const dx = Q[0] - P[0], dy = Q[1] - P[1], n = Math.hypot(dx, dy) || 1, an = Math.atan2(dy, dx) * 180 / PI, a0 = P[2] * .7, len = Math.max(8, n - a0 - Q[2] * .7), m = Math.max(3, Math.round(len / 13)); let g = '';
  for (let i = 0; i < m; i++) { const u = (a0 + len * (i + .5) / m) / n, w = i % 2 ? 6 : 12, r = `<rect x="-10" y="${-w / 2}" width="20" height="${w}" rx="${w / 2}"`; g += `<g transform="translate(${(P[0] + dx * u).toFixed(1)} ${(P[1] + dy * u).toFixed(1)}) rotate(${an.toFixed(1)})">${r} fill="${i % 2 ? '#ffd166' : 'none'}" stroke="#3a2500" stroke-width="7"/>${r} fill="none" stroke="#ffd166" stroke-width="3.5"/></g>`; }
  return `<g opacity="${o.toFixed(2)}">${g}</g>`;
}
function pairUI(p, dt) {
  const on = !!p && p.hp > 0 && psvV(p, 'pPair') > 0; let h = '';
  if (on) {
    if (p.pl !== U.pl || p.plT > U.plT + .3) { if (p.plT > 0 && p.pj >= 0) { U.link = { a: p.pj, b: p.pl, t: 1.2 }; snd('card', { v: .5 }); } } U.pl = p.pl; U.plT = p.plT;
    if (U.link && (U.link.t -= dt) <= 0) U.link = null;
    const R = k => { const e = $(SLOTS[k]); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2, r.width / 2] : null; };
    const put = (a, b, o) => { const A = R(a), Q = R(b); if (A && Q) h += chainSvg(A, Q, o); };
    if (p.plT > 0) for (const k of [p.pl - 1, p.pl + 1]) if (nextTo(p.pl, k) && !(U.link && (k === U.link.a))) put(p.pl, k, .45 * Math.min(1, p.plT * 3));
    if (U.link) put(U.link.a, U.link.b, Math.min(1, U.link.t * 3));
  } else { U.pl = -1; U.plT = 0; U.link = null; }
  if (!U.el) { if (!h) return; const e = U.el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.id = 'psPair'; e.setAttribute('aria-hidden', 'true'); e.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:6'; document.body.append(e); }
  if (h !== U.html) U.el.innerHTML = U.html = h;
}
function clear() { for (const v of B) { for (const k of ['arc', 'ball', 'sh']) if (v[k]) release27(v[k]); for (const o of v.fly) release27(o.g); for (const k in v) delete v[k]; v.fly = []; } pairUI(null, 0); }
return { sync, sx, pairUI, clear };
})();
const syncBody69 = Fx69.sync, sxFx69 = Fx69.sx, pairUI = Fx69.pairUI, reset69 = Fx69.clear;
