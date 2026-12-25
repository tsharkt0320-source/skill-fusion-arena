// ---------- 시안 76: 새 웨이브 몬스터 6마리의 이펙트 (사용자 선택 가·나·가·가·가·가) ----------
// 북치는 게 d 땅에 퍼지는 주황 물결 · 갈라지는 젤리 J 부풀어 펑 · 치유 해파리 f 초록 빛줄기 · 끈끈이 달팽이 s 이어진 파란 길 · 투석 두꺼비 t 큰 바위 · 숨는 카멜레온 h 빛나는 발자국
// 규칙은 rules.js의 STEP6·splitJelly·stepTrail·zone6, 수치는 CFG.wave.six. 달팽이 길은 화면의 달팽이가 지나간 자리로 그린다(따로 안 보낸다)
// 밖에서 부르는 것: syncMsk76(칸마다, syncMsk56 뒤) · sxFx76 · reset76 · ex76(몬스터) = 힘을 모으는 자세
const Fx76 = (() => {
if (!T3) return {};
const { eo, bk, cl, keep, heroPos } = Fx44.kit, { lane, flow, circle, fill } = Fx56.kit, TAU = PI * 2;
const OR = 0xffa21f, GR = 0x3df08a, RED = 0xff3b30, C6 = () => CFG.wave.six;
const flat = (geo, c, op, r, y) => { const m = new T3.Mesh(geo, surface27(c, op)); m.rotation.x = -PI / 2; m.position.y = y; m.scale.setScalar(r); return m; };
const rockG = () => keep('76rock', () => new T3.IcosahedronGeometry(1, 0)), ballG = () => keep('76ball', () => new T3.IcosahedronGeometry(1, 1)), boxG = () => keep('76box', () => new T3.BoxGeometry(1, 1, 1));
const solid = c => mat(c, { roughness: .9 });
const plusG = () => keep('76plus', () => { const s = new T3.Shape(), a = .34, b = 1; [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.closePath(); return new T3.ShapeGeometry(s); });
const chevG = () => keep('76chev', () => { const s = new T3.Shape(); [[-.5, -.6], [.05, 0], [-.5, .6], [-.05, .6], [.5, 0], [-.05, -.6]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.closePath(); return new T3.ShapeGeometry(s); });
const toeG = () => keep('76toe', () => { const s = new T3.Shape(); for (let i = 0; i <= 24; i++) { const a = TAU * i / 24, r = .13 + .10 * Math.max(0, Math.cos(a * 3)) ** 2 * (Math.cos(a) > -.4 ? 1 : .2); s[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } return new T3.ShapeGeometry(s); });
const drop = g => { scene.remove(g); release27(g); };
let CHG = new Set();   // 지금 힘을 모으는 몬스터 (볼을 부풀리는 두꺼비, 혀를 뽑기 직전의 카멜레온)

// ---- 바닥 예고: 바위가 떨어질 타워 둘레(빨강), 혀가 나갈 줄(빨강) ----
const ZV = new Map();
function syncZ(s, now, dt) {
  const on = new Set(); CHG = new Set();
  for (const z of s.zn) {
    if (z.k !== 'mRock' && z.k !== 'mLick') continue; on.add(z.id); if (z.src) CHG.add(z.src);
    const t = z.at ? z.t - (now - z.at) / 1000 : z.t; let v = ZV.get(z.id);
    if (!v) { v = z.k === 'mLick' ? lane(z, RED) : circle(z, RED); scene.add(v.g); ZV.set(z.id, v); }
    const k = cl(1 - t / z.t0);
    if (z.k === 'mLick') { flow(v, k, now); const m = MV.get(z.src); if (m) m.g.rotation.y = m.face = Math.atan2(z.dx, z.dy); continue; }
    fill(v, k, now); const A = C6().t.air, m = MV.get(z.src);
    if (t > A) { if (m) { m.g.rotation.y = m.face = Math.atan2(-z.dx, -z.dy); if (rnd() < dt * 8) emit(m.g.position.x, .2, m.g.position.z, 'earth', 1, 1, 1); } continue; }
    if (!v.b) { v.b = new T3.Mesh(rockG(), solid(0x8f8a80)); v.b.castShadow = true; v.s = flat(G.disc, 0x1a2412, .35, .5, .05); v.g.add(v.b, v.s); v.d = 0; }
    const q = cl(1 - t / A), L = Math.hypot(z.dx, z.dy) || 1, a = 1 - .9 * 40 / L, e = Math.min(.7 * 40 / L, a), w = (a + (e - a) * q) / U;   // 타워 앞면에 부딪힌다
    v.b.position.set(z.dx * w, .85 + .65 * q + Math.sin(q * PI) * 1.6, z.dy * w); v.b.scale.setScalar(.5 * Math.min(1, .5 + q * 5)); v.b.rotation.set(now / 170, now / 330, -now / 145);
    v.s.position.set(z.dx * w, .05, z.dy * w); v.s.scale.setScalar(.5 * (1 - .4 * Math.sin(q * PI)));
    if ((v.d -= dt) <= 0) { v.d = .06; puff(v.g.position.x + v.b.position.x, v.b.position.y, v.g.position.z + v.b.position.z, .22, 0xcbbfa6); }
  }
  for (const [id, v] of ZV) if (!on.has(id)) { drop(v.g); ZV.delete(id); }
}
function puff(x, y, z, r, c) { const m = new T3.Mesh(ballG(), surface27(c, .8)); m.position.set(x, y, z); addFx(m, .5, (f, k) => { m.scale.setScalar(Math.max(.01, r * (1 - k))); m.position.y = y + k * .1; }); }

// ---- 북소리로 빨라진 몬스터: 바닥 화살촉과 뒤로 흐르는 주황 줄 ----
const DV = new Map(); let said = 0;
function syncDrum(s, now) {
  for (const m of s.m) {
    const v = MV.get(m.id); if (!v || !(m.dhs > s.time) || m.hp <= 0 || m.hid) continue; let d = DV.get(m.id);
    if (!d) {
      d = { g: new T3.Group(), c: [], l: [] }; for (let i = 0; i < 2; i++) { const q = flat(chevG(), 0xffb52e, .9, .34, .075); q.rotation.z = -PI / 2; d.c.push(q); d.g.add(q); }
      for (let i = 0; i < 4; i++) { const q = new T3.Mesh(boxG(), surface27(0xffc04a, .9)); d.l.push(q); d.g.add(q); } scene.add(d.g); DV.set(m.id, d);
      if (now - said > 1100) { said = now; float(m.x, m.y, '빨라짐', 'gold', '', (v.labY || 1.4) + .5, false); }
    }
    d.on = now; d.g.position.set(v.g.position.x, 0, v.g.position.z); d.g.rotation.y = v.face;
    d.c.forEach((q, i) => { const e = (now / 620 + i * .5) % 1; q.position.z = -.35 + e * .9; q.material.opacity = Math.sin(e * PI) * .95; });
    d.l.forEach((q, i) => { const e = (now / 430 + i / 4) % 1; q.position.set(((i * .37) % 1 - .5) * .8, .25 + .18 * i, -.5 - e * 1.1); q.scale.set(.05, .05, .5 * (1 - e) + .04); });
  }
  for (const [id, d] of DV) if (d.on !== now) { drop(d.g); DV.delete(id); }
}

// ---- 해파리의 빛줄기: 한 번 고칠 때마다 1.15초 이어진다 ----
const HV6 = new Map(), H0 = 1.55, H1 = .6, arch = u => H0 + (H1 - H0) * u + Math.sin(u * PI) * .75;
const beamG = r => keep('76beam' + r, () => { class C extends T3.Curve { getPoint(u, o = new T3.Vector3()) { return o.set(0, arch(u), u); } } return new T3.TubeGeometry(new C(), 24, r, 6); });
function syncHeal(s, now) {
  for (const [id, h] of HV6) {
    const a = MV.get(id), b = MV.get(h.t), left = (h.end - now) / 1000;
    if (!a || !b || left <= 0) { if (h.g) drop(h.g); HV6.delete(id); continue; }
    if (!h.g) {
      h.g = new T3.Group(); h.b = [new T3.Mesh(beamG(.105), surface27(GR, .5)), new T3.Mesh(beamG(.04), surface27(0xe6fff0, .9))]; h.d = Array.from({ length: 6 }, () => new T3.Mesh(ballG(), surface27(0xc9ffdf, .95)));
      h.r = [flat(G.ring, GR, .85, .75, .06), flat(G.disc, GR, .28, .75, .045)]; h.p = Array.from({ length: 5 }, () => new T3.Mesh(plusG(), surface27(GR, .95))); h.y = new T3.Group(); h.y.add(...h.b, ...h.d); h.g.add(h.y, ...h.r, ...h.p); scene.add(h.g);
    }
    const ax = a.g.position.x, az = a.g.position.z, bx = b.g.position.x, bz = b.g.position.z, L = Math.max(.2, Math.hypot(bx - ax, bz - az)), o = Math.min(1, left / .2, (now - h.t0) / 120), alt = b.alt || 0;
    h.y.position.set(ax, 0, az); h.y.rotation.y = Math.atan2(bx - ax, bz - az); h.b.forEach((m, i) => { m.scale.set(1, 1, L); m.material.opacity = (i ? .9 : .5) * o * (.85 + .15 * Math.sin(now / 33)); });
    h.d.forEach((m, i) => { const u = (now / 770 + i / 6) % 1; m.position.set(0, arch(u), u * L); m.scale.setScalar(.1 * o + .001); });
    h.r.forEach((m, i) => { m.position.x = bx; m.position.z = bz; m.scale.setScalar(i ? .75 : .75 + .08 * Math.sin(now / 125)); m.material.opacity = (i ? .28 : .85) * o; });
    h.p.forEach((m, i) => { const u = (now / 1100 + i / 5) % 1, q = i * 2.4; m.position.set(bx + Math.cos(q) * .6, .25 + u * 1.5 + alt, bz + Math.sin(q) * .5); m.quaternion.copy(cam.quaternion); m.scale.setScalar(.15 * Math.sin(u * PI) * o + .001); });
  }
}

// ---- 달팽이의 길: 지나온 점을 이어 만든 띠 세 겹 ----
const TV6 = new Map(), TN = 44, LAY = [[.63, .035, 0x1f6fd8, .85], [.54, .045, 0x46b4ff, .9], [.17, .055, 0xc4f2ff, .55]], wet = seats(() => 0);
function strip([w, y, c, o]) {
  const g = new T3.BufferGeometry(), ix = []; g.setAttribute('position', new T3.BufferAttribute(new Float32Array(TN * 6), 3)); g.setAttribute('color', new T3.BufferAttribute(new Float32Array(TN * 8), 4));
  for (let i = 0; i < TN - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
  const mt = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T3.DoubleSide }); mt.userData.own = 1; const m = new T3.Mesh(g, mt); m.frustumCulled = false; m.userData = { w, y, c: new T3.Color(c), o }; return m;
}
function syncTrail(s, now, dt) {
  const ON = C6().s.on;
  for (const m of s.m) if (m.ty === 's' && m.hp > 0) {
    const v = MV.get(m.id); if (!v) continue; let t = TV6.get(m.id); if (!t) { t = { p: [], g: new T3.Group(), n: 0 }; t.l = LAY.map(strip); t.g.add(...t.l); scene.add(t.g); TV6.set(m.id, t); }
    const x = v.x / U - W / 2 / U, z = v.y / U - H / 2 / U, q = t.p[t.p.length - 1], d = q ? Math.hypot(x - q.x, z - q.z) : 9;
    if (d > .28) { if (q && d > 2.5) { t.p.push({ x: q.x, z: q.z, t: -1e9, n: t.n }, { x, z, t: -1e9, n: t.n }); } t.p.push({ x, z, t: now, n: t.n++ }); if (t.p.length > TN - 1) t.p.splice(0, t.p.length - TN + 1); }
    t.h = { x, z, t: now, n: t.n };
    if (rnd() < dt * 5 && t.p.length > 2) { const b = t.p[Math.floor(rnd() * t.p.length)]; if (now - b.t < ON * 800) puff(b.x + (rnd() - .5) * .7, .1, b.z + (rnd() - .5) * .7, .09, 0xbdeeff); }
  }
  for (const [id, t] of TV6) {
    const live = MV.has(id); if (!live) t.h = null; while (t.p.length && now - t.p[0].t > ON * 1000 && (t.p.length < 2 || now - t.p[1].t > ON * 1000)) t.p.shift();
    if (!live && !t.p.length) { t.l.forEach(m => m.geometry.dispose()); drop(t.g); TV6.delete(id); continue; }
    const P = t.h ? t.p.concat(t.h) : t.p, n = P.length;
    for (const m of t.l) {
      const { w, y, c, o } = m.userData, A = m.geometry.attributes.position, B = m.geometry.attributes.color;
      for (let i = 0; i < n; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], q = P[i], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, old = (now - q.t) / 1000, k = w * (1 + .16 * Math.sin(q.n * .87) + .1 * Math.sin(q.n * 2.05 + 1)), al = q.t < 0 ? 0 : o * cl(1 - (old - ON * .8) / (ON * .2)) * (i === 0 ? .25 : 1);
        A.setXYZ(i * 2, q.x + nx * k, y, q.z + nz * k); A.setXYZ(i * 2 + 1, q.x - nx * k, y, q.z - nz * k); for (const e of [0, 1]) B.setXYZW(i * 2 + e, c.r, c.g, c.b, al);
      }
      A.needsUpdate = B.needsUpdate = true; m.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    }
  }
  for (let i = 0; i < heroN(s); i++) {   // 밟은 영웅: 처음 밟을 때만 글자, 밟는 동안 물방울
    const p = s.p[i], h = HV[i]; if (!p || !(p.hp > 0) || !h || !h.g.visible) { wet[i] = 0; continue; } const c = heroPos(i);
    let on = false; for (const t of TV6.values()) if (t.p.some(q => now - q.t < ON * 1000 && Math.hypot(q.x - c.x, q.z - c.z) < (C6().s.w + R * .6) / U)) { on = true; break; }
    if (on && now - wet[i] > 1500) float(h.x, h.y, '느려짐', 'res', '', 3.1, false); if (on) { wet[i] = now; if (rnd() < dt * 14) emit(c.x, .15, c.z, 'plain', 1, 1.4, 2, 0x58c8ff); }
  }
}

// ---- 몸에 붙는 것: 숨는 카멜레온, 솟는 작은 젤리 ----
function syncBody(s, now, dt) {
  for (const m of s.m) {
    if (m.ty !== 'h' && m.ty !== 'i') continue; const v = MV.get(m.id); if (!v || !v.g.monModel) { if (v && m.ty === 'h') v.g.visible = !m.hid; continue; } const d = v.g.monModel;
    if (m.ty === 'i') {
      if (!v.j6) { v.j6 = []; d.model.traverse(o => { if (/gem[12]$/.test(o.name)) v.j6.push(o); }); v.t6 = m.hp < m.mhp ? 9 : 0; } v.t6 += dt; v.j6.forEach((o, i) => { if (i !== m.id % 2) o.scale.setScalar(.001); });
      const k = cl((v.t6 - .28) / .32), q = bk(k); if (v.t6 < .9) { v.g.scale.set(Math.min(1.35, 2 - q) * (k ? 1 : .01), Math.max(.01, q), Math.min(1.35, 2 - q) * (k ? 1 : .01)); v.lab.style.visibility = k < 1 ? 'hidden' : ''; } else if (!v.z6) { v.z6 = 1; v.g.scale.setScalar(1); v.lab.style.visibility = ''; }
      continue;
    }
    if (!v.m6) { v.m6 = []; v.a6 = m.hid ? 0 : 1; d.model.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.userData.own = 1; o.material.transparent = true; v.m6.push(o); } }); }
    const was = v.a6; v.a6 = cl(v.a6 + (m.hid ? -dt / .35 : dt / .12)); if (was === 1 && v.a6 < 1) poof(v.g.position.x, v.g.position.z);
    d.model.visible = v.a6 > .02; for (const o of v.m6) { o.material.opacity = v.a6; o.material.depthWrite = v.a6 > .6; } d.ground.visible = v.a6 > .5; if (v.elRing) v.elRing.visible = v.a6 > .5; v.lab.style.visibility = v.a6 > .5 ? '' : 'hidden';
    const x = v.g.position.x, z = v.g.position.z; if (!v.f6) v.f6 = { x, z, n: 0 }; const f = v.f6, L = Math.hypot(x - f.x, z - f.z);
    if (L > .38) { if (m.hid && L < 2) { foot(x, z, Math.atan2(x - f.x, z - f.z), f.n++ % 2 ? 1 : -1); puff(x, .08, z, .1, 0xd6c39a); } f.x = x; f.z = z; }
  }
}
function foot(x, z, face, sd) {   // 갓 찍힌 발자국은 청록으로 빛나고, 갈색으로 남았다가 사라진다
  const g = new T3.Group(), a = flat(toeG(), 0x2f2412, .75, 1.25, .045), b = flat(toeG(), 0x8ff5d0, .95, 1.25, .05); g.add(a, b); g.position.set(x + Math.cos(face) * .27 * sd, 0, z - Math.sin(face) * .27 * sd); g.rotation.y = face - PI / 2;
  addFx(g, 2.2, f => { const t = f.t; a.scale.setScalar(1.25 * (1 + .5 * (1 - cl(t / .15)))); a.material.opacity = .75 * (1 - cl((t - 1.3) / .9)); b.scale.setScalar(1.25 * (1 + .6 * (1 - cl(t / .18)))); b.material.opacity = .95 * (1 - cl((t - .1) / .6)); });
}
function poof(x, z) { for (let i = 0; i < 10; i++) { const a = TAU * i / 10, m = new T3.Mesh(ballG(), surface27(0x8de0a0, .9)); addFx(m, .5, (f, k) => { const r = .4 + k * .85; m.position.set(x + Math.cos(a) * r, .55 + .35 * Math.sin(i * 2) + k * .2, z + Math.sin(a) * r); m.scale.setScalar(.15 * (1 - k) + .001); }); } }

// ---- 한 번 터지는 것 ----
function beat(x, z, r) {
  const a = flat(G.ring, OR, .95, .3, .06), b = flat(G.thin, 0xffe27a, .9, .2, .07), c = flat(G.disc, OR, .22, .3, .045), g = new T3.Group(); g.add(a, b, c); g.position.set(x, 0, z);
  addFx(g, .85, f => { const k = cl(f.t / .75), q = cl((f.t - .1) / .75); a.scale.setScalar(.3 + eo(k) * r); a.material.opacity = .95 * (1 - k); c.scale.setScalar(.3 + eo(k) * r); c.material.opacity = .22 * (1 - k); b.scale.setScalar(.2 + eo(q) * r * .8); b.material.opacity = f.t > .1 ? .9 * (1 - q) : 0; });
}
function pop(x, z) {   // 부풀기(.2초, monsters.js)가 끝나면 터진다
  const g = new T3.Group(), pud = flat(G.disc, 0x8a35c4, .75, .01, .03), fl = flat(G.ring, 0xf0b0ff, .9, .5, .06), D = Array.from({ length: 18 }, (_, i) => { const m = new T3.Mesh(ballG(), solid(0xb551e6)); m.userData.v = [TAU * i / 18 + rnd(), 2.6 * (.55 + .6 * rnd()), 4.6 * (.6 + .5 * rnd()), .06 + .09 * rnd()]; return m; }), Y = [0, 1].map(() => new T3.Mesh(rockG(), bas(0xffc62e)));
  g.add(pud, fl, ...D, ...Y); g.position.set(x, 0, z);
  addFx(g, 2.2, f => {
    const u = f.t, w = Math.min(u, 1.1); pud.scale.setScalar(.01 + 1.35 * eo(cl(u / .25))); pud.material.opacity = .75 * (1 - cl((u - 1) / 1.1)); const q = cl(u / .35); fl.scale.setScalar(.5 + 1.7 * eo(q)); fl.material.opacity = .9 * (1 - q);
    for (const m of D) { const [a, v, vy, s] = m.userData.v; m.position.set(Math.cos(a) * v * w, Math.max(0, .45 + vy * u - 6.5 * u * u) + .04, Math.sin(a) * v * w); m.scale.setScalar(s * (1 - cl((u - .8) / .6)) + .001); }
    Y.forEach((m, i) => { const k = cl(u / .5); m.position.set((i ? -1 : 1) * .7 * k, .5 + Math.sin(k * PI) * 1.4 - .2 * k, .2 * k); m.scale.setScalar(k < 1 ? i ? .13 : .19 : .001); m.rotation.set(u * 7, u * 5, 0); });
  });
}
function sx(e) {
  const x = X(e.x), z = Z(e.y), v = e.b !== undefined ? MV.get(e.b) : null;
  switch (e.w) {
    case 'dBeat': beat(x, z, e.r / U); return true;
    case 'jPop': later(() => { pop(x, z); shake = Math.max(shake, .08); }, .2); return true;
    case 'fHeal': { const now = performance.now(), h = HV6.get(e.b); if (h && h.t === e.t) h.end = now + 1150; else { if (h && h.g) drop(h.g); HV6.set(e.b, { t: e.t, t0: now, end: now + 1150 }); } return true; }
    case 'hShow': poof(v ? v.g.position.x : x, v ? v.g.position.z : z); float(e.x, e.y, '나타남!', 'gold', '', 2.1, false); return true;
    case 'mLick': { sxFx56({ w: 'mTong', x: e.x, y: e.y, dx: e.dx, dy: e.dy, len: e.len * .9, n: 0 }); if (!e.n) return true; const L = e.len / U * .85, a = x + e.dx * L, b = z + e.dy * L; shock(a, b, 1.1, 0xff7f9a, .3); stars(a, .95, b, 8, [0xffd0da, 0xffffff], 4, 3, .42); return true; }
    case 'mRock': { shock(x, z, 2.5, 0xfff0c8, .4); shake = Math.max(shake, .22); emit(x, .3, z, 'earth', 10, 4, 3); for (let i = 0; i < 9; i++) { const a = rnd() * TAU, s = 1.3 + 1.5 * rnd(), vy = 1.5 + 2.2 * rnd(), q = .12 + .1 * rnd(), m = new T3.Mesh(rockG(), solid(0x8f8a80)); addFx(m, 1.4, f => { const u = f.t, w = .7 + s * Math.min(u, .9); m.position.set(x + Math.cos(a) * w, Math.max(.06, 1.4 + vy * u - 6 * u * u), z + Math.sin(a) * w); m.scale.setScalar(q * (1 - cl((u - .9) / .5)) + .001); m.rotation.set(u * 6, i, 0); }); } return true; }
  }
  return false;
}
function clear() {
  for (const v of ZV.values()) drop(v.g); ZV.clear(); for (const d of DV.values()) drop(d.g); DV.clear(); for (const h of HV6.values()) if (h.g) drop(h.g); HV6.clear(); for (const t of TV6.values()) { t.l.forEach(m => m.geometry.dispose()); drop(t.g); } TV6.clear(); wet.fill(0); CHG.clear();
}
return { sync(s, now, dt) { if (s.mode !== 'wave') return; syncZ(s, now, dt); syncDrum(s, now); syncHeal(s, now); syncTrail(s, now, dt); syncBody(s, now, dt); }, sx, clear, ex: m => CHG.has(m.id) ? 'charge' : '' };
})();
const syncMsk76 = Fx76.sync || (() => {}), sxFx76 = Fx76.sx || (() => false), reset76 = Fx76.clear || (() => {}), ex76 = Fx76.ex || (() => '');
