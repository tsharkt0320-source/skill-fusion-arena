// ---------- 외곽 보스 여덟의 특수 공격 화면 (시안 123) : 불길 · 거미줄 · 새싹과 가짜 · 자세 · 분노 · 새 모델 넷의 표시 ----------
// 규칙은 rules.js의 outStep·outPup·outCrow, 수치는 CFG.wave.out과 CFG.chief[종류].special. 피하는 방법을 글로 띄우지 않고, 예고는 깜박이지 않는다
// 밖에서 부르는 것: OuterE.mk(render.js mkMinion) · pose(monsters.js) · frame(ui.js, DarkE.frame 다음) · ev(render.js onEv) · clear
const OuterE = (() => {
  const no = () => { }; if (!T3) return { mk: () => null, pose: () => null, frame: no, ev: no, clear: no };
  const T = T3, { tn, cl, keep } = Fx44.kit, TAU = PI * 2, TY = '12340αβγλ', NEW = '0αβγ', CC = [0xff7a2a, 0x3a9cff];
  const flat = (geo, c, o, y) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = 3; return m; };
  const drop = g => { scene.remove(g); g.traverse(o => { if (o.isMesh && o.material && !o.material.userData.keep) o.material.dispose?.(); }); };
  const ZM = new Map(), XM = new Map(), HOLD = new Map(), CR = new Map(), FELL = new Map(), BLK = new Map(), SW = new Map(), sec = () => performance.now() / 1000, zt = (z, now) => z.at ? z.t - (now - z.at) / 1000 : z.t;
  const cone = () => keep('ou1', () => new T.ConeGeometry(.5, 1, 7).translate(0, .5, 0)), ball = () => keep('ou2', () => new T.SphereGeometry(1, 14, 10)), webG = () => keep('ou3', () => { const p = []; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, b = (i + 1) * TAU / 8; p.push(0, 0, 0, Math.cos(a), 0, Math.sin(a)); for (const r of [.35, .62, .88]) p.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(b) * r, 0, Math.sin(b) * r); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); return g; });

  // ---- 남는 바닥 ----
  function mkZ(z, s) {
    const g = new T.Group(), r = z.r / U, b = s.m.find(m => m.id === z.src), fog = b && b.ty === '0'; g.position.set(X(z.x), 0, Z(z.y)); g.rotation.y = z.id * 2.4;
    if (z.k === 'cFire') { const d = flat(G.disc, 0xd8431a, .5, .05); d.scale.setScalar(r * 1.05); g.add(d); for (let i = 0; i < 3; i++) { const a = i * TAU / 3, m = tn(cone(), [0xff7a22, 0xffb43a, 0xff5a1a][i], Math.cos(a) * r * .42, 0, Math.sin(a) * r * .42, .05); m.userData.f = i; g.add(m); } }
    else if (fog) for (let i = 0; i < 6; i++) { const a = i * TAU / 6, m = flat(G.disc, 0xcfe4f4, .3, .06 + i * .006); m.scale.setScalar(r * .55); m.position.x = Math.cos(a) * r * .5; m.position.z = Math.sin(a) * r * .5; g.add(m); }
    else { const d = flat(G.disc, 0x6b55a8, .34, .05); d.scale.setScalar(r); const w = new T.LineSegments(webG(), new T.LineBasicMaterial({ color: 0xf0e8ff, transparent: true, opacity: .9 })); w.scale.setScalar(r); w.position.y = .08; g.add(d, w); }
    g.traverse(o => { if (o.material && o.material.transparent) o.userData.op = o.material.opacity; }); scene.add(g); return g;
  }
  function zones(s, now) {
    const on = new Set(); for (const z of s.zn) if (z.k === 'cFire' || z.k === 'cWeb') { on.add(z.id); let g = ZM.get(z.id); if (!g) ZM.set(z.id, g = mkZ(z, s)); const t = zt(z, now), a = cl((z.t0 - t) / .2) * cl(t / .5); g.children.forEach(o => { if (o.userData.op) o.material.opacity = o.userData.op * a; if (o.userData.f !== undefined) o.scale.set(.42 * a + .001, (.75 + .16 * Math.sin(now / 130 + o.userData.f * 2 + z.id)) * a + .001, .42 * a + .001); }); }
    for (const [id, g] of ZM) if (!on.has(id)) { drop(g); ZM.delete(id); }
  }

  // ---- 새싹 · 가짜 · 새 모델 ----
  function sprout() {
    const g = new T.Group(), b = new T.Group(); g.add(b); const pot = tn(ball(), 0x7a5636, 0, .12, 0, .05); pot.scale.set(.46, .24, .46); const body = tn(ball(), 0x9ad25a, 0, .52, 0, .06); body.scale.set(.34, .4, .34); b.add(pot, body);
    for (const q of [-1, 1]) { const l = tn(ball(), 0x5fae3a, q * .27, 1.02, 0, .05); l.scale.set(.3, .1, .18); l.rotation.z = q * .5; b.add(l); const e = new T.Mesh(ball(), new T.MeshBasicMaterial({ color: 0x23351a })); e.scale.set(.045, .075, .04); e.position.set(q * .12, .58, .32); b.add(e); }
    const st = tn(keep('ou4', () => new T.CylinderGeometry(.05, .06, .3, 6)), 0x5fae3a, 0, .92, 0, .04); b.add(st); let t0 = 0; g.userData.tick = (v, m, mv, dt) => { t0 += dt; const k = Math.min(1, t0 / .3), w = 1 + .05 * Math.sin(t0 * 4); b.scale.set(1.35 * k / w + .001, 1.35 * k * w + .001, 1.35 * k / w + .001); }; return g;
  }
  function mk(m) {
    if (m.ty === 'σ') return sprout(); if (!(NEW + 'φ').includes(m.ty)) return null; const g = window.mkToonMon && mkToonMon.hasModel(m.ty === 'φ' ? '0' : m.ty) ? mkToonMon(m) : null;
    if (!g) return m.ty === 'φ' && DarkE.MK[0] ? DarkE.MK[0](m) : null; const d = g.monModel; d.mid = m.id;
    if (m.ty === 'φ') { d.model.traverse(o => { if (o.name === 'glow') o.visible = false; }); return g; }   // 가짜는 등불과 눈이 꺼져 있다
    if (m.ty === 'α') {   // 앉아 있는 동안 남은 시간 고리, 등불 유물이 있으면 숨은 모습이 비친다
      const ring = flat(keep('ou5', () => new T.RingGeometry(1.08, 1.24, 48)), 0xffd24a, .9, .06), gh = new T.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: .4, depthTest: false }); d.ground.add(ring); let rk = -1; const own = []; d.model.traverse(o => { if (o.isMesh) own.push([o, o.material]); });
      g.userData.tick = (v, m) => { const hid = m.la === 'hide', see = hid && DARKM && dkGot(mainS(), 4), C = m.c; for (const [o, mt] of own) o.material = see ? gh : mt; d.model.visible = !hid || see; d.ground.visible = !hid; v.hidK = hid && !see ? 1 : 0; const k = C && /^(fly|perch|stun|attack|special)$/.test(m.la || '') ? cl(C.t / CFG.wave.dark.crow.flee) : 0, n = Math.round(k * 48); ring.visible = n > 0; if (n && n !== rk) { rk = n; ring.geometry = new T.RingGeometry(1.08, 1.24, 48, 1, PI / 2, TAU * k); } ring.rotation.z = -(v.face || 0); };
    }
    if (m.ty === 'γ') { const c = CC[m.tw2 ? 1 : 0], bk = flat(keep('ou6', () => new T.RingGeometry(1.62, 1.86, 56)), 0x120d20, .55, .05), ring = flat(new T.RingGeometry(1.66, 1.82, 56, 1, 0, .01), c, .95, .07); d.ground.add(bk, ring); let rk = -1; g.userData.tick = (v, m) => { const dn = m.la === 'down', k = dn ? cl(m.hp / m.mhp * 2) : 0, n = Math.round(k * 56); bk.visible = ring.visible = dn; if (dn && n !== rk) { rk = n; ring.geometry.dispose(); ring.geometry = new T.RingGeometry(1.66, 1.82, 56, 1, PI / 2, -TAU * Math.max(.01, k)); } }; }
    return g;
  }

  // ---- 자세: [동작, 초]. 없으면 monsters.js가 하던 대로 ----
  function pose(d, k, t) {
    if (k === 'gore') { const w = SW.get(d.mid), f = w ? sec() - w.t : 9, W = CFG.chief[d.ty].gore; if (t < W.open) return [d.attack, d.contact * .45 * cl(t / .3)]; if (f < W.wind + .22) return [d.attack, Math.max(0, d.contact - W.wind + f)]; const l = d.walk.getClip().duration; return [d.walk, t * 2.8 % l]; }
    const M = d.more, A = CFG.chief[d.ty], L = a => a.getClip().duration, loop = (a, v = 1) => a ? [a, t * v % L(a)] : null, once = (a, q = t) => a ? [a, Math.max(0, Math.min(q, L(a) - .001))] : null;
    if (NEW.includes(d.ty)) {
      if (k === 'sleep' || k === 'fly' || k === 'perch' || k === 'down') return loop(M[k] || d.idle); if (k === 'stun') return loop(M.tired); if (k === 'hide') return loop(M.sleep || d.idle);
      if (k === 'tired' && d.ty === 'γ' && M.crash && sec() - (CR.get(d.mid) || -9) < 1) return once(M.crash, sec() - CR.get(d.mid));
      if (k === 'special' && M.special) return d.ty === '0' ? (t < 2.2 ? once(M.special) : loop(d.idle)) : d.ty === 'β' ? once(M.special, t > 2.1 ? t - 1.5 : t) : d.ty === 'γ' ? once(M.special, t * .84) : once(M.special); return null;
    }
    if (k === 'claw') { const w = SW.get(d.mid), f = w ? sec() - w.t : 9, W = A.claw; if (t < W.open) return once(M.roar || d.attack, Math.min(t * 1.3, .6)); if (w && w.c && f < W.biteW + .3) return once(M.skill1 || d.attack, 1.1 - W.biteW + f); if (w && !w.c && f < W.clawW + .24) return once(d.attack, d.contact - W.clawW + f); return loop(d.walk, 2.3); }
    if (k !== 'special' || !A) return null; const ro = M.roar || d.attack;
    if (d.ty === '1') return t < .55 ? once(ro) : once(ro, .55 + .05 * Math.sin(t * 2.2));
    if (d.ty === '2') { const r = .5 + A.special.run; return t < .5 ? once(ro, t * 1.2) : t < r ? loop(d.walk, 2.6) : once(d.attack, t - r - .85 + d.contact); }
    if (d.ty === '3') return [d.idle, .2]; const f = sec() - (FELL.get(d.mid) || -9); return f < 1.4 ? once(d.attack, d.contact + f) : once(d.attack, t * .9);
  }

  // ---- 예고 없는 공격의 준비 몸짓: 몸 전체를 뒤로 젖히며 커졌다가(u 0~1) 때리는 순간 앞으로 숙인다. A = [젖히는 각, 커지는 폭, 물러나는 거리, 숙이는 각] ----
  const WU = new Map(), BIG = { open: [.62, .2, .15, .1], claw: [.34, .08, .3, .34], bite: [-.24, .1, 1.7, .5], gore: [.5, .1, .65, .4], club: [.3, .12, .3, .3], crit: [.5, .34, .55, .45] }, wind = (id, k, d) => WU.set(id, { k, t: sec(), d });
  function lean(m, v) {
    const w = WU.get(m.id); if (!w) return; const f = sec() - w.t, A = BIG[w.k], g = v.g, gd = g.monModel && g.monModel.ground; let pit = 0, big = 0, back = 0;
    if (f < w.d) { const k = Math.sin(cl(f / (w.d * .72)) * PI / 2); pit = -A[0] * k; big = A[1] * k; back = A[2] * k; } else { const q = f - w.d, k = cl(q / .07), r = 1 - cl((q - .1) / .22); pit = (-A[0] + (A[0] + A[3]) * k) * r; big = A[1] * (1 - k); back = (A[2] - (A[2] + (w.k === 'bite' ? .8 : .35)) * k) * r; }
    const end = f > w.d + .32 || !(m.hp > 0); if (end) { WU.delete(m.id); pit = big = back = 0; } const b = v.face || 0; g.rotation.order = 'YXZ'; g.rotation.x = pit; g.scale.setScalar(1 + big); g.position.x -= Math.sin(b) * back; g.position.z -= Math.cos(b) * back; if (gd) { gd.rotation.x = -pit; gd.scale.setScalar(1 / (1 + big)); }
  }
  // 도깨비 대장: 방망이마다 치켜드는 때는 동작이 시작된 때부터 센다
  function clubWind(m, t) {
    const C = CFG.chief[m.ty], A = C[m.la]; let w = SW.get(m.id); if (!A || !A.phy) { if (w) SW.delete(m.id); return 9; } if (!w || w.k !== m.la) SW.set(m.id, w = { k: m.la, t, n: 0 }); const f = t - w.t, h = A.H[w.n]; if (!h) return 9;
    const d = h[1] ? 1 : .6, left = h[0] - f; if (left <= d) { w.n++; w.c = h[1]; w.e = w.t + h[0]; wind(m.id, h[1] ? 'crit' : 'club', Math.max(.1, left)); } return w.c && w.e > t ? w.e - t : 9;
  }

  // ---- 매 장면 ----
  let MO = null, CT = 0; const mote = () => { if (!MO) MO = Array.from({ length: 12 }, () => { const m = new T.Mesh(ball(), new T.MeshBasicMaterial({ color: 0xb6f07a })); m.scale.setScalar(.1); m.visible = false; scene.add(m); return m; }); return MO; };
  function ex(m) { let e = XM.get(m.id); if (!e) { e = { g: new T.Group() }; const r = (CFG.mon[m.ty].r || 40) / U; e.mad = flat(G.ring, 0xff4a2a, .75, .045); e.mad.scale.setScalar(r * 1.35); e.mad.visible = false; e.g.add(e.mad); if (m.ty === '1') { e.rt = new T.Group(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9, q = tn(cone(), i % 2 ? 0x6d4a2c : 0x86603a, Math.cos(a) * .9, .02, Math.sin(a) * .9, .05); q.rotation.set(0, -a, 0); q.rotateZ(-1.35); q.userData.i = i; e.rt.add(q); } e.g.add(e.rt); } scene.add(e.g); XM.set(m.id, e); } return e; }
  function frame(s, dt, now) {
    if (!s || s.mode !== 'wave') { if (XM.size || ZM.size) clear(); return; } zones(s, now); const on = new Set(), t = now / 1000; let mi = 0; const P = s.p.filter((p, i) => i < Game.heroes && p.hp > 0);
    for (const m of s.m) {
      const v = MV.get(m.id); if (!v || !(m.hp > 0)) continue;
      if (m.ty === 'σ' || m.ty === 'φ') { const o = P.slice().sort((a, b) => dist(a, m) - dist(b, m))[0]; if (o) { v.face = Math.atan2(X(o.x) - X(v.x), Z(o.y) - Z(v.y)); v.g.rotation.y = v.face; } if (m.ty === 'σ') { const g = s.m.find(q => q.ty === '1' && q.la === 'special' && q.hp > 0), gv = g && MV.get(g.id); if (gv) for (let i = 0; i < 4 && mi < 12; i++) { const q = mote()[mi++], k = (i / 4 + t * .7) % 1; q.visible = true; q.position.set(X(v.x) + (X(gv.x) - X(v.x)) * k, .8 + Math.sin(k * PI) * 1.1, Z(v.y) + (Z(gv.y) - Z(v.y)) * k); } } continue; }
      if (m.ty === '5') { const q = clubWind(m, t); if (q < 9 && rnd() < dt * 40) emit(X(v.x) + (rnd() - .5) * .8, 3.4 + rnd() * .6, Z(v.y) + (rnd() - .5) * .8, 'fire', 1, 1, 1.4); lean(m, v); }   // 세 번째 방망이: 치켜든 끝이 달아오른다
      if (!TY.includes(m.ty)) continue; on.add(m.id); const e = ex(m), sp = m.la === 'special', wx = X(v.x), wz = Z(v.y); e.g.position.set(wx, 0, wz); let show = v.g.visible; lean(m, v);
      e.k = cl((e.k || 0) + (sp ? dt : -dt) * 4);
      if (m.ty === '1') { v.g.position.y -= .22 * e.k; e.rt.children.forEach(q => q.scale.set(.3 * e.k + .001, (1.25 + .2 * (q.userData.i % 3)) * e.k + .001, .3 * e.k + .001)); }
      if (m.ty === '3') { e.a = (e.a || 0) + dt * 19 * e.k; if (e.k > .02) v.g.rotation.y = v.face + (sp ? e.a : 0); v.g.scale.y = 1 - .2 * e.k; if (sp && rnd() < dt * 14) emit(wx, .3, wz, 'ice', 2, 3, 2); }
      if (m.ty === '2') { const w = SW.get(m.id), f = w && w.c && m.la === 'claw' ? t - w.t : 9, B = CFG.chief[2].claw.biteW; e.c = cl((e.c || 0) + (f < B - .06 ? dt * 7 : -dt * 14)); if (e.c > .01 || !WU.has(m.id)) v.g.scale.y = 1 - .42 * e.c; if (e.c > .3 && rnd() < dt * 26) emit(wx + Math.sin(v.face || 0) * .9, .7, wz + Math.cos(v.face || 0) * .9, 'fire', 1, 1.2, 1.6); }   // 물기 전에 뒤로 웅크린다
      if (m.ty === '4') { let hid = sp && !!m.hid; if (hid) { const z = s.zn.find(z => z.k === 'cSpot' && z.src === m.id), k = z ? zt(z, now) : 9; if (k < .28) { hid = false; v.g.position.set(X(z.x), k * 26, Z(z.y)); } } if (hid) v.g.visible = show = false; v.lab.style.visibility = hid || m.la === 'sleep' ? 'hidden' : ''; }
      if (m.ty === '0' && m.la === 'skill2' && v.g.monModel) { const q = v.g.monModel.current, k = q ? q.time : 9; if (k > .15 && k < .75 && !(DARKM && dkGot(mainS(), 3))) v.g.visible = show = false; }
      const gore = m.la === 'gore'; if (gore && rnd() < dt * 14) emit(wx + Math.sin(v.face || 0) * .9, 1.2, wz + Math.cos(v.face || 0) * .9, 'plain', 1, 1.2, 1.6, 0xffffff); const mad = (gore || m.hp < m.mhp * CFG.wave.out.mad.at) && m.la !== 'sleep' && m.la !== 'down' && m.la !== 'hide' && show; e.mad.visible = mad; if (mad) { e.mad.material.opacity = .6 + .12 * Math.sin(t * 2.4); if (rnd() < dt * 5) emit(wx, .4, wz, 'fire', 1, 1.6, 3); }
      const h = HOLD.get(m.id); if (h) { if (!h.g) { h.g = tn(keep('ou7', () => new T.OctahedronGeometry(.3)), 0x6fe4ff, 0, 0, 0, .06); scene.add(h.g); } h.g.position.set(wx, (v.labY || 2.6) + .7 + .1 * Math.sin(t * 3), wz); h.g.rotation.y = t * 2; if ((h.t -= dt) <= 0) unhold(m.id); }
    }
    if (MO) for (let i = mi; i < 12; i++) MO[i].visible = false;
    for (const [id, e] of XM) if (!on.has(id)) { drop(e.g); XM.delete(id); unhold(id); }
  }
  function unhold(id) { const h = HOLD.get(id); if (h) { if (h.g) drop(h.g); HOLD.delete(id); } }

  // ---- 사건 ----
  const mirG = () => keep('ou8', () => new T.CircleGeometry(.62, 6)), rimG = () => keep('ou9', () => new T.TorusGeometry(.66, .09, 6, 6));
  function ev(e) {
    if (e.k === 'sx' && e.w === 'chHit' && e.a === 'special' && e.ty === 'β') { const x = X(e.x), z = Z(e.y), l = e.r / U; beam(x, 1, z, x + e.dx * l, 1, z + e.dy * l, 0xbffff2, .34, .4); return; }
    if (e.k !== 'dk') return; const x = X(e.x), z = Z(e.y), w = e.w, at = { x: e.x, y: e.y };
    if (w === 'club') {   // 방망이가 땅을 친다. 크리티컬은 크고 붉다
      const c = e.c, r = c ? 2.6 : 1.7; shock(x, z, r, c ? 0xff6a2a : 0xe8c890, c ? .5 : .32); emit(x, .3, z, 'earth', c ? 26 : 12, c ? 6 : 4, c ? 5 : 3.4); if (c) { stars(x, 1.1, z, 16, [0xffd75a, 0xff7a3a, 0xffffff], 6, 5, .55); emit(x, .5, z, 'fire', 14, 5, 4); }
      const g = new T.Group(); g.position.set(x, .06, z); for (let i = 0; i < (c ? 9 : 6); i++) { const a = i * TAU / (c ? 9 : 6) + rnd() * .5, m = new T.Mesh(keep('ou12', () => { const s = new T.Shape(); s.moveTo(.12, 0); s.lineTo(.3, .07); s.lineTo(1, 0); s.lineTo(.3, -.07); s.closePath(); return new T.ShapeGeometry(s).rotateX(-PI / 2); }), new T.MeshBasicMaterial({ color: 0x3a2218, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide })); m.rotation.y = a; m.scale.set(r * (.7 + rnd() * .5), 1, r); g.add(m); } addFx(g, c ? 1 : .6, (f, k) => g.children.forEach(m => { m.material.opacity = .85 * (1 - k * k); }));
      shake = Math.max(shake, c ? .5 : .16); snd(c ? 'blast' : 'earth', { v: c ? 1 : .7, ...at });
    }
    else if (w === 'rear') { wind(e.b, 'open', e.t); SW.delete(e.b); emit(x, .3, z, 'fire', 12, 4, 3); snd('last', { v: .7, ...at }); }
    else if (w === 'rage') { wind(e.b, 'open', e.t); SW.delete(e.b); shock(x, z, 3.2, 0xff4a2a, .5); emit(x, 1, z, 'fire', 18, 4, 4); shake = Math.max(shake, .2); snd('summon', { v: .9, ...at }); }
    else if (w === 'gore') { SW.set(e.b, { t: sec(), c: 0 }); wind(e.b, 'gore', CFG.chief['γ'].gore.wind); emit(x, .2, z, 'plain', 5, 2.4, 1.4, 0xcbb89a); }
    else if (w === 'butt') { const v = MV.get(e.b), bx = v ? X(v.x) : x, bz = v ? Z(v.y) : z; if (e.h) { shock(x, z, 1.4, 0xffb08a, .28); stars((x + bx) / 2, 1, (z + bz) / 2, 6, [0xffffff, 0xffc27a], 4, 3, .32); shake = Math.max(shake, .14); } snd('knock', { v: e.h ? .8 : .4, ...at }); }
    else if (w === 'sp') { shock(x, z, 3, { 1: 0x9ad25a, 2: 0xff8a3a, 3: 0x7ad0ff, 4: 0xb98cff, 0: 0xcfe4f4, 'α': 0xffd24a, 'β': 0x9ff5e6, 'γ': 0xff8a7a }[e.t] || 0xffffff, .55); snd('summon', { v: .7, ...at }); }
    else if (w === 'bonk') { shock(x, z, 2.4, 0x7ad0ff, .35); emit(x, .5, z, 'ice', 12, 5, 4); shake = Math.max(shake, .2); snd('earth', at); }
    else if (w === 'claw') { SW.set(e.b, { t: sec(), c: e.c }); wind(e.b, e.c ? 'bite' : 'claw', CFG.chief[2].claw[e.c ? 'biteW' : 'clawW']); if (e.c) snd('last', { v: .5, ...at }); }
    else if (w === 'rip') {   // 할퀸 자국 셋, 무는 것은 위아래로 맞물리는 큰 자국 둘
      const fc = Math.PI / 2 - e.f, c = e.c ? 0xff5a2a : 0xffc27a, g = new T.Group(); g.position.set(x, 1, z); g.rotation.y = fc; const own = [];
      const mark = (u, h, tilt, l, wd) => { const q = new T.Mesh(keep('ou10', () => { const s = new T.Shape(); s.moveTo(-1, 0); s.quadraticCurveTo(0, .34, 1, 0); s.quadraticCurveTo(0, .1, -1, 0); return new T.ShapeGeometry(s, 10); }), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .95, side: T.DoubleSide, depthTest: false })); q.position.set(u, h, .35); q.rotation.z = tilt; q.scale.set(l, wd, 1); q.renderOrder = 6; g.add(q); own.push([q, l]); };
      if (e.c) { mark(0, .55, 0, 1.15, 2.2); mark(0, -.25, PI, 1.15, 2.2); } else for (let i = -1; i < 2; i++) mark(i * .26, .12 * i, (e.n % 2 ? 1 : -1) * 1, 1.2, 1.7);
      addFx(g, e.c ? .42 : .26, (f, k) => { for (const [q, l] of own) { q.scale.x = l * Math.min(1, .35 + k * 2.4); q.material.opacity = (e.h ? .95 : .35) * (1 - k * k); } if (e.c) { own[0][0].position.y = .75 - .5 * Math.min(1, k * 3); own[1][0].position.y = -.45 + .5 * Math.min(1, k * 3); } });
      if (e.h) emit(x, 1, z, 'fire', e.c ? 12 : 4, e.c ? 5 : 3, 3); if (e.c && e.h) shake = Math.max(shake, .3); snd(e.c ? 'maul' : 'slash', { v: e.c ? .9 : .5, ...at });
    }
    else if (w === 'up') { emit(x, 1, z, 'dark', 14, 3, 7); snd('tele', { v: .6, ...at }); }
    else if (w === 'drop') { FELL.set(e.id ?? e.b, sec()); shake = Math.max(shake, .2); }
    else if (w === 'three') { for (let i = 0; i < 3; i++) emit(x, .8, z, 'light', 8, 6, 2, 0xd5e2f0); shock(x, z, 4, 0xd5e2f0, .5); snd('tele', { v: .7, ...at }); }
    else if (w === 'wisp') { const m = new T.Mesh(ball(), new T.MeshBasicMaterial({ color: 0x8ff2ff })), u = X(e.u), v = Z(e.v); m.scale.setScalar(.2); addFx(m, 1.08, f => { const k = cl(f.t / 1.08); m.position.set(x + (u - x) * k, 1.8 + Math.sin(k * PI) * 2.2 - 1.6 * k, z + (v - z) * k); }); }
    else if (w === 'pop') { emit(x, .8, z, 'light', 16, 4, 3, 0xd5e2f0); snd('tele', { v: .5, ...at }); }
    else if (w === 'mirr') { for (const [a, b] of e.p) { const g = new T.Group(), f = new T.Mesh(mirG(), new T.MeshBasicMaterial({ color: 0xaef2ee, side: T.DoubleSide })), r = tn(rimG(), 0xe8b84a, 0, 0, 0, .04); g.add(f, r); g.position.set(X(a), 0, Z(b)); g.rotation.y = Math.atan2(cam.position.x - X(a), cam.position.z - Z(b)); addFx(g, 1.6, q => { const k = Math.min(1, q.t / .22) * (1 - cl((q.t - 1.35) / .25)); g.scale.setScalar(Math.max(.001, k)); g.position.y = 1.05 * k; }); } snd('blk', { v: .6, ...at }); }
    else if (w === 'crash') { const s = Game.s, n = sec(); for (const m of s ? s.m : []) if (m.ty === 'γ') CR.set(m.id, n); shock(x, z, 4, 0xffe27a, .5); stars(x, 1.4, z, 22, [0xffd75a, 0xffffff], 6, 6, .8); shake = Math.max(shake, .34); snd('blast', at); }
    else if (w === 'steal') { const c = Game.s && Game.s.m.find(m => m.ty === 'α' && m.hp > 0); if (c) { unhold(c.id); HOLD.set(c.id, { t: CFG.chief['α'].special.sec }); } stars(x, 1.6, z, 14, [0x6fe4ff, 0xffd24a], 4, 6, .6); snd('card', { v: .6, ...at }); }
    else if (w === 'give') { for (const id of [...HOLD.keys()]) unhold(id); stars(x, 1.6, z, 16, [0x6fe4ff, 0xffffff], 4, 6, .6); snd('card', { v: .7, ...at }); }
    else if (w === 'blk') { const v = MV.get(e.b), d = v && v.g.monModel; if (d && d.more.block && sec() - (BLK.get(e.b) || -9) > .45) { BLK.set(e.b, sec()); d.once = d.more.block; d.onceAt = sec(); } }
  }
  function clear() { for (const g of ZM.values()) drop(g); ZM.clear(); for (const e of XM.values()) drop(e.g); XM.clear(); for (const id of [...HOLD.keys()]) unhold(id); CR.clear(); FELL.clear(); SW.clear(); WU.clear(); if (MO) for (const m of MO) m.visible = false; }
  return { mk, pose, frame, ev, clear };
})();
