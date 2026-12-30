// ---------- 소굴의 주인 넷(시안 89 나)과 중간 보스 다섯(시안 88)의 화면: 예고 · 맞는 순간 · 자세 · 자는 표시 · 혜택 ----------
// 규칙은 rules.js의 stepChief·stepLair·chiefZone, 수치는 CFG.chief·CFG.wave.lair. 예고는 깜박이지 않고, 피하는 방법을 글로 띄우지 않는다
// 밖에서 부르는 것: Chief.sync(ui.js 매 장면) · Chief.sx·Chief.ev(render.js) · Chief.clear · Chief.ex(몬스터) = 자세 · lairList(왼쪽 위 목록)
const LAIR = [['이끼 골렘', '타워 최대 체력', 'tow', '#a9d86a'], ['불갈기 늑대', '내 피해', 'pow', '#ff9a5a'], ['수정 거북', '마나 차는 빠르기', 'mana', '#7ad0ff'], ['늪가시 히드라', '스킬 기다리는 시간', 'cd', '#9be36a'],
  ['안개 유령', '이동 속도', 'fog', '#d5e2f0'], ['보물 도둑 까마귀', '보물 상자', 'crow', '#ffd95a'], ['거울 기사', '받는 피해 줄기', 'mirr', '#8ff0dc'], ['쌍둥이 뿔소', '기본 공격 속도', 'twin', '#ff8fa8']];   // 뒤의 넷은 어둠지하
const lairN = (i, v) => i === 5 ? '하나 더' : (i === 3 || i === 6 ? '-' : '+') + +(v * 100).toFixed(1) + '%';
const lairList = (s, p) => s.mode === 'wave' && p.lb ? LAIR.map((l, i) => lairK(p, i) ? ['lb' + i, l[3], l[1] + ' ' + lairN(i, lairB(p, i))] : 0).filter(Boolean) : [];
const Chief = (() => {
  if (!T3) return { sync() { }, sx: () => false, ev() { }, clear() { }, ex: () => '' };
  const { tn, eo, cl, keep } = Fx44.kit, RED = 0xff3b30, BLU = 0x2f8dff, TAU = PI * 2, ZM = new Map(), ZZ = [];
  const flat = (geo, c, op, y) => { const m = new T3.Mesh(geo, surface27(c, 0)); m.rotation.x = -PI / 2; m.position.y = y; m.userData.op = op; m.renderOrder = 3; return m; }, drop = g => { scene.remove(g); release27(g); };
  const cone = w => keep('ch' + w, () => new T3.CircleGeometry(1, 36, -w * PI / 180, w * PI / 90)), arc = w => keep('ca' + w, () => new T3.RingGeometry(.975, 1, 36, 1, -w * PI / 180, w * PI / 90));
  const box = () => keep('chb', () => new T3.PlaneGeometry(1, 1).translate(.5, 0, 0));
  function mk(z) {   // 옅은 바탕 + 차오르는 바탕 + 진한 테두리. 느리게 하는 공격은 파랑
    const g = new T3.Group(), slow = blue(z), c = slow ? BLU : RED, r = z.r / U, v = { g, k: z.k, r }; g.position.set(X(z.x), 0, Z(z.y)); g.rotation.y = Math.atan2(-z.dy, z.dx);
    if (z.k === 'cSpot' || z.k === 'cInk') { const a = flat(G.disc, z.k === 'cInk' ? 0x2a2150 : c, z.k === 'cInk' ? .72 : .2, .05); a.scale.setScalar(r); g.add(a); if (z.k === 'cSpot') { v.f = flat(G.disc, c, .3, .06); const e = flat(G.ring, c, .95, .07); e.scale.setScalar(r); g.add(v.f, e); } else for (let i = 0; i < 5; i++) { const q = flat(G.disc, 0x2a2150, .72, .052), n = TAU * i / 5 + z.id; q.scale.setScalar(r * (.28 + .06 * (i % 3))); q.position.x = Math.cos(n) * r * .88; q.position.z = Math.sin(n) * r * .88; g.add(q); } }
    else if (z.k === 'cCone') { const a = flat(cone(z.w), c, .2, .05), e = flat(arc(z.w), c, .95, .07); a.scale.setScalar(r); e.scale.setScalar(r); v.f = flat(cone(z.w), c, .3, .06); g.add(a, e, v.f); for (const s of [-1, 1]) { const l = flat(box(), c, .95, .07); l.scale.set(r, .07, 1); l.rotation.z = s * z.w * PI / 180; g.add(l); } }
    else { const w = z.w / U * 2, a = flat(box(), c, .2, .05); a.scale.set(r, w, 1); v.f = flat(box(), c, .3, .06); v.w = w; g.add(a, v.f); for (const s of [-1, 1]) { const l = flat(box(), c, .95, .07); l.scale.set(r, .07, 1); l.position.z = s * w / 2; g.add(l); } const l = flat(box(), c, .95, .07); l.scale.set(.07, w, 1); l.position.x = r - .07; g.add(l); }
    scene.add(g); return v;
  }
  const act = z => { const m = Game.s && Game.s.m.find(m => m.id === z.src), C = m && CFG.chief[m.ty]; return C && m.la ? C[m.la] : null; }, blue = z => { const A = act(z); return !!(A && A.slow); };
  function zones(s, now) {
    const on = new Set();
    for (const z of s.zn) {
      if (!/^c[SLCI]/.test(z.k) || z.done) continue; on.add(z.id); let v = ZM.get(z.id); if (!v) ZM.set(z.id, v = mk(z)); const t = z.at ? z.t - (now - z.at) / 1000 : z.t, k = cl(1 - t / z.t0), a = cl((z.t0 - t) / .2) * (z.k === 'cInk' ? cl(t / .5) : 1);
      v.g.traverse(o => { if (o.isMesh) o.material.opacity = o.userData.op * a; }); if (v.f) v.k === 'cLine' ? v.f.scale.set(Math.max(.01, v.r * k), v.w, 1) : v.f.scale.setScalar(Math.max(.01, v.r * k));
    }
    for (const [id, v] of ZM) if (!on.has(id)) { drop(v.g); ZM.delete(id); }
  }
  // 자는 우두머리 위의 z
  function sleep(s, now) {
    s.m.forEach(m => { if (!m.la || m.la !== 'sleep' || m.hp <= 0) return; const v = MV.get(m.id); if (!v) return; v.lab.style.visibility = 'hidden'; let d = ZZ.find(q => q.id === m.id); if (!d) { d = { id: m.id, d: document.createElement('div') }; d.d.className = 'zz89'; d.d.innerHTML = '<i>z</i><i>z</i><i>z</i>'; labs.append(d.d); ZZ.push(d); } d.on = now; place(d.d, X(v.x), (v.labY || 2.6) * .8, Z(v.y)); });
    for (let i = ZZ.length; i--;) if (ZZ[i].on !== now) { const v = MV.get(ZZ[i].id); if (v) v.lab.style.visibility = ''; ZZ[i].d.remove(); ZZ.splice(i, 1); }
  }
  // 맞는 순간: 종류마다 색과 조각이 다르다
  const COL = { 'λ': [0x9be36a, 0x5a7a2a, 'poison'], 0: [0xc4d6ea, 0x8fa6c4, 'plain'], 'α': [0xffd24a, 0x3a2c58, 'dark'], 'β': [0x9ff5e6, 0xffffff, 'ice'], 'γ': [0xff8a7a, 0x7ab8ff, 'earth'], 1: [0x9ad06a, 0x7d8a5a, 'earth'], 2: [0xff8a3a, 0xffc24a, 'fire'], 3: [0x7ad0ff, 0xd8f4ff, 'ice'], 4: [0xb98cff, 0x5a3a8a, 'dark'], 5: [0x5a9cff, 0xbfe0ff, 'ice'], 6: [0xcfeaff, 0xffffff, 'ice'], 7: [0xff6aa0, 0xffd24a, 'plain'], 8: [0xffc83a, 0xfff0a0, 'earth'], 9: [0x8a6ad8, 0x2a2150, 'dark'] };
  const bit = () => keep('chbit', () => new T3.DodecahedronGeometry(1, 0)), shard = () => keep('chsh', () => new T3.ConeGeometry(.5, 2, 5).translate(0, 1, 0)), tube = () => keep('chtu', () => new T3.CylinderGeometry(1, 1, 1, 10, 1, true).rotateZ(PI / 2).translate(.5, 0, 0));
  function bits(x, z, n, c, sp, up, sz) { for (let i = 0; i < n; i++) { const a = TAU * i / n + rnd() * .6, v = sp * (.6 + .6 * rnd()), vy = up * (.6 + .6 * rnd()), r = sz * (.6 + .7 * rnd()), m = tn(bit(), c[i % 2], 0, 0, 0, .04); addFx(m, .8, f => { const t = f.t; m.position.set(x + Math.cos(a) * v * t, Math.max(r * .4, .3 + vy * t - 8 * t * t), z + Math.sin(a) * v * t); m.rotation.set(t * 7 + i, t * 5, 0); m.scale.setScalar(Math.max(.01, r * (1 - cl((t - .5) / .3)))); }); } }
  function spikes(x, z, n, r, c, h) { for (let i = 0; i < n; i++) { const a = TAU * i / n + rnd() * .4, q = r * (.35 + .55 * rnd()), m = tn(shard(), c, 0, 0, 0, .04); m.position.set(x + Math.cos(a) * q, 0, z + Math.sin(a) * q); m.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); addFx(m, .75, f => { const t = f.t; m.scale.set(.34, h * Math.min(1, t / .09) * (1 - cl((t - .5) / .25)) + .001, .34); }); } }
  function flameLine(e, c) { const x = X(e.x), z = Z(e.y), L = e.r / U; for (let i = 0; i < 9; i++) { const d = L * (i + .7) / 9.4, m = tn(shard(), c[i % 2], 0, 0, 0, .04), px = x + e.dx * d, pz = z + e.dy * d; m.position.set(px, 0, pz); m.visible = false; addFx(m, .7 + i * .025, f => { const t = f.t - i * .025; m.visible = t > 0; if (t > 0) m.scale.set(.5 * (e.l / U), 1.05 * Math.min(1, t / .08) * (1 - cl((t - .4) / .3)) + .001, .5 * (e.l / U)); }); } }
  function sx(e) {
    if (e.w !== 'chHit') return false; const C = COL[e.ty], x = X(e.x), z = Z(e.y), r = e.r / U, near = heroAt(Game.me), hit = dist(near, e) < e.r + 260;
    if (e.z === 'cSpot') { shock(x, z, r * 1.15, C[0], .4); bits(x, z, Math.min(10, 5 + r * 2 | 0), C, 2 + r, 4, .17); if ('369β'.includes(e.ty)) spikes(x, z, 6, r, C[0], .75); if (e.ty === '4') spikes(x, z, 7, r, 0x5a3a8a, .5); emit(x, .3, z, C[2], 8, 4, 3); if (e.ty === '7') stars(x, .6, z, 10, [0xff6aa0, 0xffd24a, 0x7ad0ff], 4, 5, .5); if (e.ty === '8') stars(x, .5, z, 8, [0xffd24a, 0xfff2b0], 3, 5, .5); }
    else if (e.z === 'cLine') { if (e.ty === '7' || e.ty === '2') for (let i = 0; i < 5; i++) { const d = r * i / 5; emit(x + e.dx * d, .3, z + e.dy * d, 'earth', 4, 2, 3); } else if (e.ty === '9') { const m = tn(tube(), 0x8a6ad8, x, .35, z, .05); m.rotation.y = Math.atan2(-e.dy, e.dx); addFx(m, .4, f => { const k = Math.min(1, f.t / .08) * (1 - cl((f.t - .22) / .18)); m.scale.set(Math.max(.01, r * k), .3, .3); }); } else flameLine(e, C); }
    else { const a0 = Math.atan2(e.dy, e.dx), w = e.l * PI / 180; for (let i = 0; i < 3; i++) for (let j = 0; j < 3 + i; j++) { const a = a0 - w + 2 * w * (j + .5) / (3 + i), d = r * (.35 + .27 * i), m = tn(shard(), C[(i + j) % 2], 0, 0, 0, .04); m.position.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d); m.visible = false; addFx(m, .75, f => { const t = f.t - i * .05; m.visible = t > 0; if (t > 0) m.scale.set(.42, (.5 + .15 * i) * Math.min(1, t / .08) * (1 - cl((t - .4) / .25)) + .001, .42); }); } emit(x + Math.cos(a0) * r * .5, .4, z + Math.sin(a0) * r * .5, C[2], 12, 5, 2); }
    if (hit) shake = Math.max(shake, r > 2 ? .26 : .16); snd(r > 2 ? 'blast' : 'maul', { v: .7, gap: 60, x: e.x, y: e.y }); return true;
  }
  let card = null, cardT = 0;
  function ev(e) {
    if (e.k !== 'lair') return; const x = X(e.x), z = Z(e.y), L = LAIR[e.i];
    if (e.w === 'wake') { shock(x, z, 3, 0xfff0c8, .5); shake = Math.max(shake, .2); snd('earth', { x: e.x, y: e.y }); return; }
    if (e.w === 'back') { shock(x, z, 3.4, 0xd8c8ff, .6); snd('earth', { v: .6, x: e.x, y: e.y }); note(e.i, '더 세져서 돌아왔어요', L[0]); return; }
    const C = lairC(); stars(x, 1.6, z, 34, [0xffd75a, 0xfff2b0, 0xff9a3a], 6, 8, 1); shock(x, z, 4, 0xffe27a, .6); snd('card'); if (DARKM) return DarkE.card(e.i, e.n);
    note(e.i, L[0] + (e.i % 2 ? '를' : '을') + ' 이겼어요', e.n > C.most ? '경험치만 받아요' : L[1] + ' ' + lairN(e.i, C[L[2]] * (e.n > 1 ? C.again : 1)));
  }
  function note(i, a, b) {
    if (!card) { card = document.createElement('div'); card.className = 'lb89'; card.setAttribute('role', 'status'); document.body.append(card); }
    card.style.setProperty('--c', LAIR[i][3]); card.innerHTML = '<i>' + icon('lb' + i) + '</i><span><small></small><b></b></span>'; card.querySelector('small').textContent = a; card.querySelector('b').textContent = b; card.hidden = false; cardT = 3.6;
  }
  function sync(s, dt, now) { if (cardT > 0 && (cardT -= dt) <= 0 && card) card.hidden = true; if (s.mode !== 'wave') return; zones(s, now); sleep(s, now); }
  function clear() { for (const v of ZM.values()) drop(v.g); ZM.clear(); for (const q of ZZ) q.d.remove(); ZZ.length = 0; if (card) card.hidden = true; cardT = 0; }
  const ex = m => '1234567890αβγλ'.includes(m.ty) && m.la ? 'c:' + m.la : '';
  return { sync, sx, ev, clear, ex, note };
})();
