// ---------- 수호 정령의 모습 (시안 139, v106) ----------
// 규칙은 rules.js의 "수호 정령". 여기는 그림만: 발밑의 닿는 원, 채울 때 퍼지는 물결, 우리 편에게 날아가는 초록(체력)·파랑(마나) 물방울. 밖에서 부르는 것: SpiritE.ev · frame · clear
const SpiritE = (() => {
  const no = () => { }; if (!T3) return { ev: no, frame: no, clear: no };
  const T = T3, { tn, cl, eo, keep } = Fx44.kit, HP = 0x3fd67a, MP = 0x4aa8ff, RG = new Map(), SL = [], TAU = PI * 2;
  const flat = (geo, c, o) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -PI / 2; return m; };
  const drop = g => { scene.remove(g); g.traverse(o => { if (o.isMesh && !o.material.userData.keep) o.material.dispose?.(); }); };
  const leaf = () => keep('sp1', () => { const s = new T.Shape(); s.moveTo(0, .16); s.quadraticCurveTo(.09, 0, 0, -.16); s.quadraticCurveTo(-.09, 0, 0, .16); return new T.ShapeGeometry(s, 6); }), rim = () => keep('sp2', () => new T.RingGeometry(.975, 1, 72)), wave = () => keep('sp3', () => new T.RingGeometry(.86, 1, 64)), tear = () => keep('sp4', () => new T.SphereGeometry(.15, 10, 8));
  const cross = () => keep('sp5', () => { const s = new T.Shape(), a = .1, b = .3; [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return new T.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }); });
  function mk(m) { const g = new T.Group(), c = m.tm === Game.me || mates(Game.s, Game.me, m.tm) ? 0x3fd67a : 0xff7a6a; g.add(flat(rim(), c, .55)); const l = new T.Group(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, f = flat(leaf(), c, .75); f.position.set(Math.cos(a) * .94, 0, Math.sin(a) * .94); f.rotation.z = -a; f.userData.k = 1; l.add(f); } g.add(l); g.userData = { l, t: 0 }; scene.add(g); return g; }
  function ev(e) {
    if (e.k !== 'sx' || e.w !== 'spirit' || !rd) return; const x = X(e.x), z = Z(e.y), R0 = e.r / U, big = e.n, s = Game.s; if (!s) return;
    for (const [c, d] of [[HP, 0], [MP, .12]]) { const g = flat(wave(), c, .6); g.position.set(x, .09 + d * .1, z); scene.add(g); SL.push({ g, t: -d, L: big ? .8 : .6, up: k => { g.scale.setScalar(.3 + (R0 - .3) * eo(k)); g.material.opacity = .6 * (1 - k); } }); }
    for (const j of e.l) { const n = big ? 4 : 2; for (let i = 0; i < n * 2; i++) {
      const hp = i % 2 === 0, m = tn(tear(), hp ? HP : MP, 0, 0, 0, .035), a = rnd() * TAU, u = .5 + rnd() * .5; scene.add(m);
      SL.push({ g: m, t: -i * .05, L: .5, up: k => { const h = heroAt(j), q = eo(k), hx = X(h.x), hz = Z(h.y); m.position.set(x + (hx - x) * q + Math.cos(a) * u * Math.sin(PI * k), 1.5 - .4 * q + 1.1 * Math.sin(PI * k), z + (hz - z) * q + Math.sin(a) * u * Math.sin(PI * k)); m.scale.setScalar(1 - .35 * k); } }); }
      for (const [c, o, dy] of [[HP, -.34, 0], [MP, .34, .1]]) { const m = tn(cross(), c, 0, 0, 0, .03); scene.add(m); SL.push({ g: m, t: -.42 - dy, L: .75, up: k => { const h = heroAt(j); m.position.set(X(h.x) + o, 2.2 + 1 * eo(k), Z(h.y)); m.quaternion.copy(cam.quaternion); m.scale.setScalar((big ? 1.35 : 1) * Math.min(1, k * 6) * (k > .7 ? 1 - (k - .7) / .3 : 1) + .001); } }); }
    }
    snd('shield', { v: e.l.includes(Game.me) ? .4 : .2, gap: 200, x: e.x, y: e.y });
  }
  function frame(s, dt) {
    for (let i = SL.length; i--;) { const q = SL[i]; q.t += dt; const k = q.t / q.L; q.g.visible = k >= 0; if (k >= 1) { drop(q.g); SL.splice(i, 1); } else if (k >= 0) q.up(k); }
    const live = new Set(); if (s) for (const m of s.m) {
      if (m.ty !== 'H' || m.hp <= 0) continue; live.add(m.id); const v = MV.get(m.id); if (!v) continue; let g = RG.get(m.id); if (!g) RG.set(m.id, g = mk(m)); const o = g.userData; o.t += dt;
      const r = spiritR(m) / U * eo(cl(o.t / .4)); g.position.set(X(v.x), .07, Z(v.y)); g.scale.set(r, 1, r); o.l.rotation.y += dt * .35; g.visible = v.g.visible;
    }
    for (const [id, g] of RG) if (!live.has(id)) { drop(g); RG.delete(id); }
  }
  function clear() { for (const q of SL) drop(q.g); SL.length = 0; for (const g of RG.values()) drop(g); RG.clear(); }
  return { ev, frame, clear, RG };
})();
