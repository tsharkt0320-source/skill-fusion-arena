// ---------- 크리티컬의 모습 (시안 127): 벼린 칼날 · 급소 표식 · 신난 손 · 끈질긴 눈 · 피 냄새 · 큰 한 방 · 맹수의 부적 ----------
// 규칙은 rules.js의 "크리티컬"(crOf·crM·crSp·crHit·tickCr). 여기는 그림만 그린다. 하얀 번쩍임과 깜박임은 쓰지 않는다. 밖에서 부르는 것: CritE.ev(사건) · CritE.frame(s, dt, now) · CritE.clear()
Object.assign(PSC, { pEye: '#ffb14a', pBlood: '#ff5f74', pBig: '#ff8a3d' });
Object.assign(PSUB, { pEye: '같은 적을 이어 때릴수록 크리티컬 확률 +5%씩, 30%까지', pBlood: '크리티컬이 터지면 최대 체력의 3% 회복', pBig: '크리티컬 피해 +1배, 기본 공격은 10% 느려짐' });
BSTI.push('aCr'); BSTC.push('#ffb14a'); BSTU.push('기본 공격이 가끔 2배로 아파요');
{ const K = 'stroke="#121a30" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"', P = (d, c) => `<path d="${d}" fill="${c}" ${K}/>`, BU = 'M24 2l5 12 12-5-5 12 11 5-12 4 3 13-11-7-9 9-1-13-13 1 8-10L2 15l13-1z';
  Object.assign(CHIP.A, {
    crit: ['#ffb14a', P(BU, '#ff7a2a') + P('M33 11L17 27l-3 7 7-3 16-16z', '#fff0b0')],
    pEye: ['#ffb14a', P('M2 24s8-15 22-15 22 15 22 15-8 15-22 15S2 24 2 24z', '#fff3da') + `<circle cx="24" cy="24" r="9" fill="#ff8a2a" ${K}/><circle cx="24" cy="24" r="3.6" fill="#121a30"/>`],
    pBlood: ['#ff5f74', P('M20 3c10 13 16 19 16 27a16 16 0 0 1-32 0C4 22 10 16 20 3z', '#e8304a') + P('M35 4h6v5h5v6h-5v5h-6v-5h-5V9h5z', '#6bf08a')],
    pBig: ['#ff8a3d', P(BU, '#ffc21a') + P('M20 13h9l-2 14h-5zM24.500 30a4 4 0 1 1 0 8 4 4 0 0 1 0-8z', '#d92b1a')] }); }
const CritE = (() => {
  const no = () => { }; if (!T3) return { ev: no, frame: no, clear: no };
  const T = T3, { tn, cl, eo, bk, keep } = Fx44.kit, TAU = PI * 2, GOLD = 0xffb52e, RED = 0xff4a3d, HOT = 0xff7a2a;
  const flat = (geo, c, o) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -PI / 2; return m; };
  const drop = g => { if (!g) return; scene.remove(g); g.traverse(o => { if (o.isMesh && o.material && !o.material.userData.keep) o.material.dispose?.(); }); };
  const wedge = () => keep('cr1', () => { const s = new T.Shape(); s.moveTo(0, .2); s.quadraticCurveTo(.13, .55, 0, 1); s.quadraticCurveTo(-.13, .55, 0, .2); return new T.ShapeGeometry(s, 6); });   // 끝이 뾰족한 조각
  const claw = () => keep('cr2', () => { const s = new T.Shape(); s.moveTo(0, 1); s.quadraticCurveTo(.26, 0, 0, -1); s.quadraticCurveTo(.02, 0, 0, 1); return new T.ShapeGeometry(s, 10); });
  const blade = () => keep('cr3', () => { const s = new T.Shape(); s.moveTo(-.1, 0); s.lineTo(.1, 0); s.lineTo(.1, .62); s.lineTo(0, .85); s.lineTo(-.1, .62); s.closePath(); return new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }); });
  const box = (w, h, d) => keep('cr4' + [w, h, d], () => new T.BoxGeometry(w, h, d)), arc = (a, b, l) => keep('cr5' + [a, b, l], () => new T.RingGeometry(a, b, 18, 1, -l / 2, l)), fang = () => keep('cr6', () => { const s = new T.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(0, -.46); s.closePath(); return new T.ShapeGeometry(s); });
  const HX = seats(() => ({ kn: 0, n: 0 })), SL = [];   // 자리마다 붙은 것 · 떠 있는 조각
  const at = id => { if (id < 0) { const h = HV[-id - 1]; return h ? { x: X(h.x), z: Z(h.y), top: h.top || 2.45, r: .72 } : null; } const v = MV.get(id); return v ? { x: v.g.position.x, z: v.g.position.z, top: v.labY || 1.4, r: Math.max(.62, (v.labY || 1.4) * .42) } : null; };
  // ---- 한 번 터지는 것 ----
  function burst2(x, y, z, big, c = GOLD) {   // 크리티컬: 카메라를 보는 뾰족한 별 조각과 비스듬한 벤 자국
    if (SL.length > 40) return; const g = new T.Group(), n = big ? 9 : 6, a0 = rnd() * TAU, L = big ? .34 : .26; g.position.set(x, y, z); g.quaternion.copy(cam.quaternion);
    for (let i = 0; i < n; i++) { const w = new T.Mesh(wedge(), new T.MeshBasicMaterial({ color: i % 2 ? c : HOT, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide })); w.rotation.z = a0 + i / n * TAU; w.userData.k = i % 2 ? 1 : .72; w.renderOrder = 16; g.add(w); }
    const s = new T.Mesh(claw(), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide })); s.rotation.z = -.8 + rnd() * .5; s.renderOrder = 17; g.add(s); scene.add(g);
    SL.push({ g, t: 0, L, up: k => { const e = eo(cl(k * 1.8)), S = (big ? 2 : 1.35) * (.45 + .55 * e); g.children.forEach((m, i) => { if (i < n) { m.scale.set(1.5 - .9 * k, S * m.userData.k, 1); m.material.opacity = 1 - k * k; } else { m.scale.set(1.2 * (1 - k), S * 1.15, 1); m.material.opacity = 1 - k; } }); } });
  }
  function suck(a, i) {   // 피 냄새: 맞은 곳에서 붉은 방울이 나에게 온다
    for (let k = 0; k < 4; k++) { const m = tn(keep('cr7', () => new T.SphereGeometry(.11, 8, 6)), 0xf0364f, 0, 0, 0, .03), p = [a.x + (rnd() - .5) * .8, 1 + rnd() * .8, a.z + (rnd() - .5) * .8]; scene.add(m); SL.push({ g: m, t: -k * .05, L: .42, up: u => { const h = HV[i]; if (!h) return; const e = u * u, x = X(h.x), z = Z(h.y); m.position.set(p[0] + (x - p[0]) * e, p[1] + (1.1 - p[1]) * e + Math.sin(u * PI) * .7, p[2] + (z - p[2]) * e); m.scale.setScalar(1.15 - .5 * u); } }); }
  }
  let lastHit = null;
  function ev(e) {
    if (e.k !== 'sx' || !rd) return; const x = X(e.x), z = Z(e.y), P = Game.s && Game.s.p[e.a];
    if (e.w === 'crx') { const q = at(e.b), big = P && psvOf(P).includes('pBig'); lastHit = { x, z }; burst2(x, (q ? q.top * .55 : 1), z, big); if (big && e.a === Game.me) shake = Math.max(shake, .12); snd('hit2', { v: e.a === Game.me ? .55 : .3, gap: 70, x: e.x, y: e.y }); }
    else if (e.w === 'crb') { if (lastHit) suck(lastHit, e.a); }
    else if (e.w === 'crk') { ringFx(x, z, 1.5, RED, .4); emit(x, 1, z, 'fire', 8, 3, 3, RED); snd('summon', { v: .6, x: e.x, y: e.y }); }   // 표식 붙은 적이 쓰러져 다시 쓸 수 있음
    else if (e.w === 'vital') { snd('arrow', { x: e.x, y: e.y }); }
  }
  // ---- 붙어 있는 것 ----
  const mkBlades = () => { const g = new T.Group(); for (let i = 0; i < 3; i++) { const b = new T.Group(), m = tn(blade(), 0xffd05a, 0, 0, -.025, .035, 0x3a2200), h = tn(box(.34, .07, .12), 0x8a4a22, 0, -.02, 0, .03), s = tn(box(.08, .24, .08), 0x5a2f16, 0, -.16, 0, .03); b.add(m, h, s); g.add(b); } return g; };
  const mkMark = () => { const g = new T.Group(), f = new T.Group(), u = new T.Group(); for (let i = 0; i < 4; i++) { const a = flat(arc(.86, 1, 1.05), RED, .9), t = flat(fang(), RED, .95); a.rotation.z = i * PI / 2; t.rotation.z = i * PI / 2; f.add(a, t); t.userData.i = i; } f.position.y = .07;
    for (let i = 0; i < 3; i++) { const c = new T.Mesh(claw(), new T.MeshBasicMaterial({ color: i === 1 ? 0xffc24a : RED, transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide })); c.position.set((i - 1) * .2, 0, 0); c.scale.set(.75, .34 - Math.abs(i - 1) * .06, 1); c.rotation.z = -.35; c.renderOrder = 22; u.add(c); } g.add(f, u); g.userData = { f, u }; return g; };
  const mkZeal = () => { const g = new T.Group(); for (let i = 0; i < SK.zeal.max; i++) { const a = flat(arc(.9, 1.08, .85), i % 2 ? HOT : GOLD, .9); a.rotation.z = i * TAU / SK.zeal.max; g.add(a); } return g; };
  const mkEye = () => { const g = new T.Group(); for (let i = 0; i < SK.pEye.max; i++) { const a = flat(arc(1.1, 1.2, .8), 0xffb14a, .9); a.rotation.z = i * TAU / SK.pEye.max + PI / 2; g.add(a); } return g; };
  const mkAmu = () => { const g = new T.Group(); g.add(flat(keep('cr8', () => new T.RingGeometry(.93, 1, 40)), RED, .8)); for (let i = 0; i < 3; i++) { const c = new T.Mesh(claw(), new T.MeshBasicMaterial({ color: RED, transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide })); g.add(c); } return g; };
  function frame(s, dt, now) {
    for (let i = SL.length; i--;) { const q = SL[i]; q.t += dt; const k = q.t / q.L; q.g.visible = k >= 0; if (k >= 1) { drop(q.g); SL.splice(i, 1); } else if (k >= 0) q.up(k); }
    for (let i = 0; i < SEATS; i++) {
      const p = s && s.p[i], h = HV[i], v = HX[i], live = !!(p && h && p.hp > 0 && h.g.visible), x = h ? X(h.x) : 0, z = h ? Z(h.y) : 0, me = i === Game.me, face = h ? h.g.rotation.y : 0;
      const need = (k, on, mk) => { if (on && !v[k]) { scene.add(v[k] = mk()); v[k].userData.b = 0; v[k].userData.n = 1; } if (!on && v[k]) { drop(v[k]); v[k] = null; } if (v[k]) v[k].userData.b += dt; return v[k] || null; };
      // 벼린 칼날: 남은 수만큼 뒤에 금빛 칼이 부채처럼 떠 있다가(늘 넓은 면이 보이게), 터질 때마다 하나씩 앞으로 날아간다
      const kn = live ? p.kn || 0 : 0; if (kn > v.kn) { ringFx(x, z, 1.3, GOLD, .4); snd('slash', { v: .7, x: p.x, y: p.y }); }
      if (kn < v.kn && live) for (let k = kn; k < v.kn; k++) { const m = tn(blade(), 0xffd05a, 0, 0, 0, .035, 0x3a2200), dx = Math.sin(face), dz = Math.cos(face); m.rotation.order = 'YXZ'; m.rotation.set(PI / 2, face, 0); scene.add(m); SL.push({ g: m, t: 0, L: .16, up: u => m.position.set(x + dx * (.4 + 1.9 * u), 1.1, z + dz * (.4 + 1.9 * u)) }); }
      v.kn = kn; const kb = need('kb', kn > 0, mkBlades); if (kb) { const k = bk(cl(kb.userData.b / .3)); kb.position.set(x, 0, z); kb.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z); kb.children.forEach((b, j) => { b.visible = j < kn; const q = j - 1; b.position.set(q * .78, 1.55 + (q ? 0 : .42) + Math.sin(now / 320 + j) * .05, -.7); b.rotation.z = -q * .38; b.scale.setScalar(1.15 * Math.max(.01, k)); }); }
      // 신난 손: 쌓일 때마다 허리의 고리 조각이 하나씩 켜지고, 고리가 점점 빨리 돈다
      const zl = need('zl', live && p.kf > 0, () => { ringFx(x, z, 1.4, HOT, .4); return mkZeal(); }); if (zl) { const n = p.kfN || 0, U = zl.userData; U.a = (U.a || 0) + dt * (1.5 + 2.2 * n); if (n > (U.k || 0)) { U.p = 1; emit(x, 1, z, 'fire', 4, 2.5, 2.5, HOT); } U.k = n; U.p = Math.max(0, (U.p || 0) - dt * 5); zl.position.set(x, .95, z); zl.rotation.y = U.a; zl.scale.setScalar(bk(cl(U.b / .25)) * (1 + .16 * U.p) + .001); zl.children.forEach((m, j) => { m.material.opacity = (j < n ? .95 : .22) * Math.min(1, p.kf / .6); }); }
      // 급소 표식: 바닥의 네 송곳니가 남은 시간만큼 좁혀 들고, 머리 위에 할퀸 자국이 뜬다
      const mq = live && p.mqT > 0 ? at(p.mq) : null, mk = need('mk', !!mq, mkMark); if (mk) { const U = mk.userData, k = cl(p.mqT / SK.vital.t), b = cl(U.b / .22), R = mq.r * 1.5 * (1 + 1.4 * (1 - eo(b))); mk.position.set(mq.x, 0, mq.z); U.f.scale.set(R, 1, R); U.f.rotation.y += dt * .6; U.f.children.forEach(m => { if (m.userData.i !== undefined) { const a = m.userData.i * PI / 2, q = .78 - .34 * (1 - k); m.position.set(-Math.sin(a) * q, 0, -Math.cos(a) * q); } m.material.opacity = me ? .95 : .55; }); U.u.position.set(0, mq.top + .55 + .05 * Math.sin(now / 260), 0); U.u.quaternion.copy(cam.quaternion); U.u.scale.setScalar(bk(b)); }
      // 끈질긴 눈: 때리는 적의 발밑에 고리 조각이 차오른다 (내 화면에만)
      const eq = live && me && p.eyT > 0 && p.eyN > 0 ? at(p.ey) : null, ey = need('ey', !!eq, mkEye); if (ey) { ey.position.set(eq.x, .06, eq.z); ey.scale.set(eq.r * 1.25, 1, eq.r * 1.25); ey.children.forEach((m, j) => { m.material.opacity = (j < p.eyN ? .95 : .14) * Math.min(1, p.eyT / .8); }); }
      // 맹수의 부적: 발밑의 붉은 고리와 몸 둘레를 도는 할퀸 자국 셋
      const am = need('am', live && p.amu > 0, () => { ringFx(x, z, 1.8, RED, .5); emit(x, 1, z, 'fire', 14, 3.5, 3.5, RED); return mkAmu(); }); if (am) { const k = bk(cl(am.userData.b / .3)) * cl(p.amu * 2); am.position.set(x, 0, z); am.children.forEach((m, j) => { if (!j) { m.position.y = .06; m.scale.setScalar(1.15 * k + .001); return; } const a = now / 700 + j * TAU / 3; m.position.set(Math.sin(a) * .95, 1.05, Math.cos(a) * .95); m.rotation.set(0, a, .35); m.scale.set(.7 * k + .001, .5 * k + .001, 1); }); }
    }
  }
  function clear() { for (const v of HX) for (const k of ['kb', 'zl', 'mk', 'ey', 'am']) { drop(v[k]); v[k] = null; v.kn = 0; } for (const q of SL.splice(0)) drop(q.g); lastHit = null; }
  return { ev, frame, clear };
})();
