// ---------- 시안 65: 밀어치기·보호막·질주·연속 도약과 공속·가시·저항 오라의 화면 효과 ----------
// 규칙은 안 건드리고, 두 폰에 똑같이 오는 상태(p.bar·p.sprint·오라·체력·둔화)와 스킬 쓴 알림(castFx)만 보고 그린다. fx64.js 다음에 불러온다
// 밖에서 부르는 것: syncBody65 · cast65 · reset65
const Fx65 = (() => {
if (!T3) return {};
const af = (o, life, up, end, delay) => addFx(o, life, up && ((f, k) => up(o, k)), end, delay);
const V3 = T3.Vector3, { tn, SP, CY, BX, TR, eo, bk, cl, keep } = Fx44.kit, TAU = PI * 2;
const CO = (r, h, n = 8) => keep('65co' + [r, h, n], () => new T3.ConeGeometry(r, h, n)), glass = (g, c, o) => new T3.Mesh(g, surface27(c, o));
const lay = m => { m.rotation.x = -PI / 2; return m; };
const flat = g => { g.traverse(o => { o.castShadow = false; }); return g; };   // 몸에 붙는 것은 그림자를 안 만든다 (폰에서 가볍게)
function mFist() {   // 바람 주먹 (앞 = +z)
  const g = new T3.Group(), c = 0xdff3ff, k = 0x3f8fd0; const p = tn(SP(.5), c, 0, 0, 0, .1, 0x1c3a50); p.scale.set(1.12, 1, .95); g.add(p);
  for (let i = 0; i < 4; i++) { const f = tn(SP(.2), c, -.36 + i * .24, .12, .42, .07, 0x1c3a50); f.scale.set(.95, 1.5, 1.05); g.add(f); }
  const t = tn(SP(.18), c, .5, -.12, .3, .07, 0x1c3a50); t.scale.set(1, .9, 1.6); t.rotation.y = -.6; g.add(t);
  const b = tn(CY(.4, .46, .3, 16), k, 0, 0, -.52, .08); b.rotation.x = PI / 2; const r = tn(TR(.44, .07, 8, 20), 0xffd15a, 0, 0, -.68, .05, 0x4a3000); g.add(b, r); return g;
}
const wingG = () => keep('65wing', () => { const s = new T3.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.12, .55, .72, .72); s.quadraticCurveTo(.62, .52, .5, .47); s.quadraticCurveTo(.62, .42, .6, .32); s.quadraticCurveTo(.46, .3, .38, .24); s.quadraticCurveTo(.44, .16, .4, .08); s.quadraticCurveTo(.2, .1, 0, 0); return new T3.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }); });
function mWing(sd) { const h = new T3.Group(), w = tn(wingG(), 0xffffff, 0, 0, 0, .05, 0x3a4a48); h.add(w); h.scale.set(sd * 1.05, 1.05, 1.05); return h; }
function chev() { return keep('65chev', () => { const s = new T3.Shape(); s.moveTo(-.2, -.24); s.lineTo(.12, 0); s.lineTo(-.2, .24); s.lineTo(-.02, .24); s.lineTo(.32, 0); s.lineTo(-.02, -.24); s.closePath(); return new T3.ShapeGeometry(s); }); }
const petal = () => keep('65pet', () => { const s = new T3.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.34, .32, 0, .92); s.quadraticCurveTo(-.34, .32, 0, 0); return new T3.ShapeGeometry(s, 10); });
const vineG = () => keep('65vine', () => { const P = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; P.push(new V3(Math.cos(a) * (1.02 + .09 * Math.sin(a * 6)), .1 + .06 * Math.sin(a * 9), Math.sin(a) * (1.02 + .09 * Math.sin(a * 6)))); } return new T3.TubeGeometry(new T3.CatmullRomCurve3(P, true), 90, .055, 6, true); });
function mBar() { const g = new T3.Group(); g.add(glass(SP(1), 0x59c6ff, .34), glass(TR(1, .035, 8, 48), 0xeafaff, .95), glass(SP(.2), 0xffffff, .9), glass(SP(.1), 0xffffff, .9)); for (let k = 0; k < 5; k++) g.add(glass(SP(.1), 0xc9f0ff, .85)); return g; }
function mSprint() { const g = new T3.Group(); g.userData.w = [-1, 1].map(q => { const w = mWing(q); w.position.set(q * .34, .22, -.12); g.add(w); return w; }); return g; }
function mAtk() { const g = new T3.Group(); for (let k = 0; k < 6; k++) g.add(lay(glass(chev(), k % 2 ? 0xffe27a : 0xffb400, .95))); return g; }
function mThorn() {
  const g = new T3.Group(); g.userData.c = []; g.add(tn(vineG(), 0x4f9a3c, 0, 0, 0, 0, 0x0c2408));
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, q = new T3.Group(); q.add(tn(CO(.1, .4, 5), 0xe0457a, 0, .2, 0, .05, 0x3a0a1c)); q.position.set(Math.cos(a) * 1.03, .1, Math.sin(a) * 1.03); q.userData.a = a; q.rotation.order = 'YXZ'; q.rotation.set(.55, -a + PI / 2, 0); g.add(q); g.userData.c.push(q); }
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .5; g.add(tn(SP(.13), 0xff7aa8, Math.cos(a) * 1.05, .2, Math.sin(a) * 1.05, .05, 0x3a1020)); } return g;
}
function mRes() { const g = new T3.Group(); for (let k = 0; k < 8; k++) { const q = new T3.Group(), a = k / 8 * TAU; q.rotation.order = 'YXZ'; q.rotation.y = -a + PI / 2; q.position.set(Math.cos(a) * .62, .06, Math.sin(a) * .62); q.add(glass(petal(), k % 2 ? 0x2cc4b8 : 0x8ff5ea, .8)); g.add(q); } return g; }
const B = [{}, {}], KEYS = ['fist', 'bar', 'spr', 'aAtk', 'aThorn', 'aRes'];
function sync(s, now, dt) {
  for (let i = 0; i < 2; i++) {
    const p = s && s.p[i], h = HV[i], v = B[i], live = !!(p && h && p.hp > 0 && h.g.visible), x = h ? X(h.x) : 0, z = h ? Z(h.y) : 0;
    const need = (k, on, mk) => { if (!on) { if (v[k]) { release27(v[k]); v[k] = null; } return null; } if (!v[k]) { scene.add(v[k] = flat(mk())); v[k].userData.age = 0; } v[k].userData.age += dt; return v[k]; };
    const big = live ? (h.g.userData.s46 ? h.g.scale.x / h.g.userData.s46 : 1) * (SUP === 'giant' ? 1.5 : 1) : 1;   // 거인이면 같이 커진다
    const lost = live && v.hp !== undefined && p.hp < v.hp - .5, bad = live ? (p.slow > 0 ? 1 : 0) + (p.stun > 0 ? 2 : 0) : 0;
    v.hit = lost ? 1 : Math.max(0, (v.hit || 0) - dt * 3); v.res = bad > (v.bad || 0) ? 1 : Math.max(0, (v.res || 0) - dt * 1.6); v.bad = bad; v.hp = live ? p.hp : undefined;
    // 밀어치기: 모으는 동안 등 뒤에서 주먹이 커지고, 다 모으면 날아간다. 도중에 기절하면 사라진다
    if (v.wt >= 0) v.wt = !live || p.stun > 0 ? -1 : (now - v.at0) / 1000;   // 느린 폰에서도 맞는 순간과 어긋나지 않게 시계로 잰다
    const th = need('fist', v.wt >= 0, mFist);
    if (th) {
      const T = SK.thrust.wind - .06, k = cl(v.wt / T), [dx, dy] = v.dir, b = .95 + .35 * k;
      th.position.set(x - dx * b, 1.45 + Math.sin(now / 28) * .05 * k, z - dy * b); th.rotation.y = Math.atan2(dx, dy); th.scale.setScalar(.3 + 1.05 * eo(k));
      const a = rnd() * TAU; if (rnd() < dt * 40) emit(x - dx * 1.2 + Math.cos(a) * 1.3, .6 + rnd() * 1.6, z - dy * 1.2 + Math.sin(a) * 1.3, 'plain', 1, .5, .6, 0xbfe8ff);
      if (v.wt >= T) { v.wt = -1; need('fist', false); blow(x, z, dx, dy); }
    }
    // 보호막: 물방울 막. 맞으면 출렁이고, 남은 만큼만 방울이 떠다닌다
    const ba = need('bar', live && p.bar > 0, () => { v.b0 = p.bar; v.b1 = p.bar; return mBar(); });
    if (ba) {
      v.b0 = Math.max(v.b0, p.bar); if (p.bar < v.b1 - .3) { v.bh = 1; emit(x, 1.2, z, 'plain', 9, 3, 2.4, 0x7dd7ff); shock(x, z, 1.4, 0x7dd7ff, .3); } else v.bh = Math.max(0, (v.bh || 0) - dt * 3.5);
      v.b1 = p.bar; const k = cl(p.bar / v.b0), C = ba.children, a = Math.sin(now / (v.bh > .1 ? 45 : 210)) * (.05 + .14 * v.bh);
      ba.position.set(x, 0, z); ba.scale.setScalar(Math.max(.01, bk(ba.userData.age / .3)) * big);
      C[0].position.y = C[1].position.y = 1.2; C[0].scale.set(1.06 + a, 1.34 - a, 1.06 + a); C[0].material.opacity = .2 + .2 * k + .25 * v.bh; C[1].quaternion.copy(cam.quaternion); C[1].scale.set(1.07 + a, 1.33 - a, 1);
      const sd = Math.sign(camSide()); C[2].position.set(-.42 * sd, 1.95, .55 * sd); C[2].scale.set(1.3, .7, .5); C[3].position.set(-.68 * sd, 1.62, .55 * sd);
      for (let q = 0; q < 5; q++) { const t = (now / 1500 + q * .23) % 1, an = q * 2.4 + now / 1800, m = C[4 + q]; m.visible = q < Math.ceil(k * 5); m.position.set(Math.cos(an) * .72, .25 + t * 1.9, Math.sin(an) * .72); m.scale.setScalar(.6 + .7 * Math.sin(t * PI)); }
      v.bx = 1;
    } else if (v.bx) { v.bx = 0; v.bh = 0; if (live) { shock(x, z, 1.9, 0x7dd7ff, .35); emit(x, 1.2, z, 'plain', 20, 3.4, 3.4, 0x9fe2ff); } }   // 터짐
    // 질주: 발에 달린 흰 날개, 걸으면 깃털이 떨어진다
    const mv = live && v.ox !== undefined ? Math.hypot(x - v.ox, z - v.oz) : 0, sp = need('spr', live && p.sprint > 0, () => { stars(x, .4, z, 10, [0xffffff, 0xffe27a], 3, 2.6, .45); return mSprint(); });
    if (sp) {
      const fl = Math.sin(now / 55); sp.position.set(x, 0, z); sp.rotation.y = h.g.rotation.y; sp.scale.setScalar(Math.max(.01, 1.15 * bk(sp.userData.age / .25) * cl(p.sprint * 3) * big)); v.st = (v.st || 0) + dt;
      sp.userData.w.forEach((w, q) => { w.rotation.y = (q ? 1 : -1) * .55; w.rotation.z = (q ? 1 : -1) * (fl * .42 - .05); });
      if (mv > .01 && v.st > .11) { v.st = 0; const f = flat(tn(petal(), 0xffffff, x + (rnd() - .5) * .5, .35, z + (rnd() - .5) * .5, 0, 0x606a68)), a0 = rnd() * 6; f.scale.setScalar(.42); af(f, .7, (o, q) => { o.position.y = .35 + .5 * Math.sin(q * PI); o.rotation.set(q * 3, a0 + q * 4, .6); o.scale.setScalar(.42 * (1 - q * q) + .001); }); }
    }
    v.ox = live ? x : undefined; v.oz = z;
    // 오라 3개: 발밑 둘레 (켠 오라가 하나일 때만. 여럿이면 fx68.js의 작은 아이콘)
    const au = live ? AU68(p) : [], put = m => { m.position.set(x, 0, z); m.scale.setScalar(big); };
    const aa = need('aAtk', au.includes('aAtk'), mAtk);
    if (aa) { put(aa); v.aq = h.swing > 0 ? 1 : Math.max(0, (v.aq || 0) - dt * 2.4); v.aa = (v.aa || 0) + dt * (.8 + 1.5 * v.aq); aa.children.forEach((m, k) => { const a = v.aa + k / 6 * TAU; m.position.set(Math.cos(a) * 1.12, .08, -Math.sin(a) * 1.12); m.rotation.z = a + PI / 2; m.scale.setScalar(1.05 + .35 * v.aq); m.material.opacity = .55 + .45 * v.aq; }); }
    const at = need('aThorn', au.includes('aThorn'), mThorn);
    if (at) { put(at); const j = v.hit * v.hit, r = 1.03 + .15 * j; at.userData.c.forEach(q => { q.position.x = Math.cos(q.userData.a) * r; q.position.z = Math.sin(q.userData.a) * r; q.scale.setScalar(1 + 1.7 * j); }); if (lost) { ringFx(x, z, 2.1, 0xe0457a, .28); stars(x, .7, z, 6, [0xe0457a, 0xffc0d6], 4, 2, .35); } }
    const ar = need('aRes', au.includes('aRes'), mRes);
    if (ar) { put(ar); const u = v.res; ar.children.forEach((q, k) => { q.rotation.x = 1.12 + .06 * Math.sin(now / 420 + k) - u; q.scale.setScalar(.95 + .85 * u); q.children[0].material.opacity = .72 + .25 * u; }); if (u === 1) { ringFx(x, z, 1.7, 0x35d6c8, .35); stars(x, 1, z, 8, [0x35d6c8, 0xffffff], 3, 3, .45); } }
  }
}
const camSide = () => Game.me === 1 && !(Game.s && Game.s.co) ? -1 : 1;   // 손님은 반대쪽에서 본다
function blow(x, z, dx, dy) {   // 밀어치기가 나가는 순간
  const f = Math.atan2(dx, dy); shake = Math.max(shake, .22);
  af(flat(mFist()), .5, (o, k) => { const d = -.6 + 4.3 * eo(k * 1.9); o.position.set(x + dx * d, 1.35, z + dy * d); o.rotation.y = f; o.scale.setScalar(1.75 * (1 - cl((k - .6) / .4)) + .001); });
  for (let i = 0; i < 3; i++) later(() => vring(x + dx * (1.1 + i * 1.1), 1.3, z + dy * (1.1 + i * 1.1), f, 0xeaf8ff, 1.1 + i * .35, .3), .04 + i * .05);
  burst(x + dx * 2, 1.2, z + dy * 2, 0xbfe8ff, 2.6, .2); emit(x + dx * 1.4, .4, z + dy * 1.4, 'plain', 14, 4, 2, 0xd8f0ff);
}
function after(n, x, z, life) {   // 길 위에 남는 잔상. 뼈대까지 따로 복사해야 본체를 안 따라간다
  const h = HV[n]; if (!h || !h.g || !h.g.visible || !window.GLTF) return; const c = GLTF.SkU.clone(h.g), m = fmat(0x5cbcff, .34), sk = [];
  c.traverse(o => { if (o.isMesh) { if (o.isSkinnedMesh) sk.push(o.skeleton); if (o.material && o.material.side === T3.BackSide) o.visible = false; else o.material = m; o.castShadow = false; } else if (o.isSprite) o.visible = false; });
  c.position.set(x, h.g.position.y, z); af(c, life, (o, k) => { m.opacity = .34 * (1 - k); }, () => sk.forEach(q => q.dispose()));
}
function cast(e, id) {   // 카드 이펙트(FX_PIECES)의 'fx65' 조각이 부른다
  const x = X(e.x), z = Z(e.y), h = HV[e.a], v = B[e.a];
  if (id === 'thrust') { v.wt = 0; v.at0 = performance.now(); v.dir = [e.dx, e.dy]; }
  if (id === 'blink2') {   // e.dx는 겨눈 쪽이라 간 길은 떠난 자리와 지금 자리로 잰다
    if (h && Game.s) h.tp = Game.s.p[e.a].tp || 0; const ax = X(e.ox), az = Z(e.oy), dx = x - ax, dz = z - az;
    for (let i = 0; i < 3; i++) after(e.a, ax + dx * i / 3, az + dz * i / 3, .42 + i * .12);
    const m = glass(BX(1, 1, 1), 0x39b8ff, .75), L = Math.hypot(dx, dz) + .01; m.position.set(ax + dx / 2, .12, az + dz / 2); m.rotation.y = Math.atan2(dx, dz); m.scale.set(.75, .03, L);
    af(m, .4, (o, k) => { o.scale.x = .75 * (1 - k) + .001; o.material.opacity = .75 * (1 - k); }); burst(ax, 1, az, 0x39b8ff, 1.6, .2); later(() => ringFx(x, z, 1.3, 0x39b8ff, .3), .2);
  }
}
function clear() { for (const v of B) { for (const k of KEYS) if (v[k]) release27(v[k]); for (const k in v) delete v[k]; } }
return { sync, cast, clear };
})();
const syncBody65 = Fx65.sync, cast65 = Fx65.cast, reset65 = Fx65.clear;
