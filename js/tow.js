// ---------- 타워 강화 셋과 마지막 함성의 모습 (시안 112 가가가나, v88) ----------
// 판정은 rules.js의 twBoom·twCry·hurtTower·stepTowers, 수치는 CFG.wave.camp.tw·cry. 모델은 models/set/tower-up.glb: boomA 청동 박격포 · thornA 빨간 가시 · flagA 큰 깃대 (저마다 1~3단계) · bell 큰 종. 다른 모습과 만드는 스크립트는 시안공유/시안112-타워강화/만들기/
const Tow = (() => {
  if (!T3) return { sync() { }, sx: () => false };
  const F = 'tower-up', NM = ['boomA', 'thornA', 'flagA'], T = T3, POLE = [[-2.3, -1.15, 5.7, 1], [2.3, -1.15, 5.7, 1], [0, -2.35, 7.3, 1.25]], ease = b => 1 + 2.7 * (b - 1) ** 3 + 1.7 * (b - 1) ** 2;
  const waveG = new T.RingGeometry(.9, 1, 64).rotateX(-Math.PI / 2);
  let clothM = null, ringM = null, last = 0, U = null, mote = 0;
  function cloth(k) {   // 펄럭이는 천: 파란 바탕에 금 테두리와 사자 발톱 무늬
    clothM = clothM || new T.MeshBasicMaterial({ side: T.DoubleSide, alphaTest: .5, map: canvasTex(128, 176, (x) => {
      x.clearRect(0, 0, 128, 176); const P = d => { x.beginPath(); x.moveTo(d, 0); x.lineTo(128 - d, 0); x.lineTo(128 - d, 172 - d * 1.6); x.lineTo(64, 136 - d * .7); x.lineTo(d, 172 - d * 1.6); x.closePath(); };
      P(0); x.fillStyle = '#f0bd4e'; x.fill(); P(9); x.fillStyle = '#2f62b8'; x.fill(); P(15); x.fillStyle = '#3f7ad2'; x.fill(); x.fillStyle = '#ffe08a'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 14 : 33; x.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); } x.fill();
    }, 1, 1) });
    const m = new T.Mesh(new T.PlaneGeometry(1.5 * k, 2.05 * k, 7, 6), clothM); m.castShadow = true; m.userData.o = m.geometry.attributes.position.array.slice(); return m;
  }
  function sync(t, s, k) {
    if (worldMode !== 'wave' || !s || !s.t[k]) { if (t.tow) t.tow.g.visible = false; return; } const q = s.t[k], ex = q.ex || [0, 0, 0]; let u = t.tow; if (s.wave >= 5 || ex.some(v => v)) Set104.load(F);
    if (!u) { u = t.tow = { g: new T.Group(), p: {}, hit: 0, rec: 0 }; t.alive.add(u.g); } U = u; u.g.visible = true; const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; u.hit = Math.max(0, u.hit - dt * 4); u.rec = Math.max(0, u.rec - dt * 4);
    for (const [n, o] of Object.entries(u.p)) o.g.visible = false;
    NM.forEach((nm, j) => { for (let i = 1; i <= Math.min(3, ex[j]); i++) {
      const n = nm + i; let o = u.p[n];
      if (!o) { const m = Set104.part(F, n); if (!m) continue; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, c = j === 1 ? new T.Vector3() : b.getCenter(new T.Vector3()); c.y = b.min.y; const g = new T.Group(); m.position.copy(c).negate(); g.position.copy(c); g.add(m); o = u.p[n] = { g, b: 0, c };
        if (n.startsWith('flagA')) { const P = POLE[i - 1], w = o.w = cloth(P[3]); w.position.set(P[0] + .88 * P[3] - c.x, P[2] - .2 - 1.02 * P[3] - c.y, P[1] - c.z); g.add(w); } u.g.add(g); }
      if (!o.g.visible && !o.on) o.b = 0; o.on = 1; o.g.visible = true; o.b = Math.min(1, o.b + dt * 2.2); let e = Math.max(.01, ease(o.b)); const x = j === 1 ? e * (1 + .1 * u.hit) : e; o.g.scale.set(x, e * (j === 0 ? 1 - .14 * u.rec : 1), x);
      if (o.w) { const p = o.w.geometry.attributes.position, a = p.array, O = o.w.userData.o, z = now / 520 + i; for (let v = 0; v < p.count; v++) { const d = (O[1] - O[v * 3 + 1]) / 2.05; a[v * 3 + 2] = Math.sin(O[v * 3] * 2.4 + z * 2 + d * 1.5) * .13 * (.25 + d); a[v * 3] = O[v * 3] + Math.sin(z + d * 2) * .06 * d; } p.needsUpdate = true; }
    } });
    for (const n in u.p) if (!u.p[n].g.visible) u.p[n].on = 0;
    if (ex[2]) {   // 깃발이 닿는 곳: 움직이지 않는 옅은 선 하나, 안에 있는 영웅에게 작은 파란 빛
      const r = CFG.wave.camp.tw.fl.r / 40; if (!u.ring) { ringM = ringM || new T.MeshBasicMaterial({ color: 0x8fd4ff, transparent: true, opacity: .34, depthWrite: false }); u.ring = new T.Mesh(new T.RingGeometry(r - .07, r + .03, 72).rotateX(-Math.PI / 2), ringM); u.ring.position.y = .06; u.g.add(u.ring); }
      if (now - mote > 420) { mote = now; s.p.forEach((p, i) => { const h = HV[i]; if (h && p.hp > 0 && p.mp < p.mmp - 1 && dist(h, t) <= r * 40) emit(X(h.x) + (rnd() - .5) * .8, .3, Z(h.y) + (rnd() - .5) * .8, 'plain', 1, .2, 1.5, 0x6fc4ff); }); }
    }
    if (u.ring) u.ring.visible = !!ex[2];
  }
  const cl = m => { const c = m.material.clone(); c.transparent = true; c.userData.own = 1; c.color.set(0xffffff); m.material = c; m.castShadow = false; return m; };
  function cry(e) {   // 마지막 함성: 큰 종이 울린다. 번쩍이지 않고 커졌다가 사라진다
    const x = X(e.x), z = Z(e.y), g = new T.Group(), m = Set104.part(F, 'bell'); if (m) { const w = new T.Group(); w.add(cl(m)); g.add(w); g.position.set(x, 5.5, z + 1.5); g.scale.setScalar(.01);
      addFx(g, 1.9, (q, k) => { const o = q.o, a = Math.min(1, k / .14), out = Math.max(0, (k - .8) / .2); o.lookAt(cam.position); o.scale.setScalar(1.25 * Math.max(.01, ease(a)) * (1 + .25 * out)); w.rotation.z = Math.sin(k * 26) * .42 * (1 - k); m.material.opacity = 1 - out; }); }
    const c = 0xffe39a; for (let i = 0; i < 4; i++) { const m = new T.Mesh(waveG, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); m.material.userData.own = 1; m.position.set(x, .12 + i * .02, z); addFx(m, .75, (q, k) => { const o = q.o; o.scale.setScalar(1.5 + (e.r / 40 - 1.5) * (1 - (1 - k) ** 2)); o.material.opacity = .75 * (1 - k); }, null, .2 + i * .17); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; emit(x + Math.cos(a) * 2.6, .3, z + Math.sin(a) * 2.6, 'earth', 1, 5, 1.6); }
    shake = Math.max(shake, .28);   // 글자는 띄우지 않는다 (싸움 화면에는 글자를 최소한으로)
  }
  function sx(e) {
    if (e.w === 'tbhit') { const x = X(e.x), z = Z(e.y), r = e.r / 40; if (U) U.rec = 1; burst(x, .6, z, 0xff8a34, 1.7, .24); ringFx(x, z, r, 0xffa84a, .32); emit(x, .5, z, 'fire', 7, 3.4, 2.4); emit(x, .5, z, 'dark', 3, 1.6, 2); return true; }
    if (e.w === 'tthit') { const t = Game.s && Game.s.t[0]; if (!t) return true; if (U) U.hit = 1; const d = Math.hypot(e.x - t.x, e.y - t.y) || 1, x = X(e.x), z = Z(e.y), a = X(t.x + (e.x - t.x) / d * 88), b = Z(t.y + (e.y - t.y) / d * 88); streak(a, b, x, z, 0xff5a3a, .26, .2); stars(x, .8, z, 4, [0xffc23a, 0xff5a3a], 3, 2, .36); return true; }
    if (e.w === 'tCry') { cry(e); return true; }
    return false;
  }
  return { sync, sx };
})();
