// ---------- 시안 40: 새 스킬 9개의 화면 효과 + 하늘 몬스터 높이 ----------
// 규칙(rules.js s.fo)의 회오리·화살비·얼음 결계·덫을 그리고, 몸에 붙는 상태(버티기·반격·분신·묶임)를 그린다
const FV40 = new Map(), AIR40 = new Map(), HX40 = [];
const MINT40 = 0x9ff5dc, ICE40 = 0x8fdcff;
const SKYH = { f: .75, v: 1.15, y: 1.25, o: 1.35, Q: 1.15, D: 1.9, F: 2.3 };   // 떠 있는 높이 (보이기만, 판정은 땅과 같다)
const geo40 = {};
// 무기 모양 (WPN_LOOK.shot): 앞(+z)을 보는 칼날·별·화살. 한 번 만들어 같이 쓴다
function wpnGeo(shot) {
  if (geo40[shot]) return geo40[shot];
  const M = window.GLTF && GLTF.merge, join = a => M ? M(a.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })) : a[0];
  let g;
  if (shot === 'blade') g = join([new T3.BoxGeometry(.15, .035, .62).translate(0, 0, .02), new T3.ConeGeometry(.106, .3, 4).rotateY(PI / 4).scale(1, 1, .24).rotateX(PI / 2).translate(0, 0, .48), new T3.BoxGeometry(.34, .06, .07).translate(0, 0, -.3), new T3.BoxGeometry(.06, .06, .2).translate(0, 0, -.42)]);
  else if (shot === 'star') { const s = new T3.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, r = i % 2 ? .14 : .34; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } g = new T3.ExtrudeGeometry(s, { depth: .1, bevelEnabled: false }).translate(0, 0, -.05).rotateX(PI / 2); }
  else g = join([new T3.CylinderGeometry(.028, .028, .8, 6).rotateX(PI / 2), new T3.ConeGeometry(.085, .24, 5).rotateX(PI / 2).translate(0, 0, .5), new T3.BoxGeometry(.2, .012, .2).translate(0, 0, -.36), new T3.BoxGeometry(.012, .2, .2).translate(0, 0, -.36)]);
  return geo40[shot] = g;
}
const lookOf = i => { const p = Game.s && Game.s.p[i]; return wpnLook(p && p.cls, HV[i] && HV[i].hero); };
function wpnShot(q) {   // 3연발·산탄: 영웅 무기가 날아간다
  const L = lookOf(q.o), o = new T3.Group(), m = mesh(wpnGeo(L.shot), mat(L.c, { emissive: L.c, emissiveIntensity: .35 }), false), t = mesh(G.seg, glow(L.c), false);
  if (L.shot === 'star') o.userData.spin = m; t.scale.set(.07, .07, .8); t.position.z = -.55; o.add(m, t); o.scale.setScalar(bid(q.sk) === 'buck' ? .72 : 1.05); return o;
}
function helix40() {
  if (geo40.helix) return geo40.helix; const P = [];
  for (let i = 0; i <= 44; i++) { const k = i / 44, a = k * PI * 4.6, r = .2 + .95 * Math.pow(k, 1.25); P.push(new T3.Vector3(Math.cos(a) * r, .05 + k * 3.1, Math.sin(a) * r)); }
  return geo40.helix = new T3.TubeGeometry(new T3.CatmullRomCurve3(P), 88, .07, 5, false);
}
function mkField40(F) {
  const g = new T3.Group(), v = { g, k: F.k, o: F.o, x: F.x, y: F.y, born: 0, hp: F.hp, r: F.r / U };
  if (F.k === 'twist') {
    for (let i = 0; i < 3; i++) { const m = mesh(helix40(), surface27([MINT40, 0xf4fffb, 0x3fbfa6][i], [.9, .85, .85][i]), false); m.rotation.y = i * PI * 2 / 3; g.add(m); }
    if (!geo40.funnel) geo40.funnel = new T3.CylinderGeometry(1.15, .2, 3.1, 18, 1, true).translate(0, 1.6, 0);
    g.add(mesh(geo40.funnel, surface27(0x9fe8d6, .26), false)); v.sh = new T3.Mesh(G.disc, fmat(0x1d5a50, .3)); v.sh.rotation.x = -PI / 2; v.sh.position.y = .05; v.sh.scale.setScalar(1.15); g.add(v.sh); g.scale.setScalar(.01);
  } else if (F.k === 'rain') {
    const L = lookOf(F.o), foe = F.o !== Game.me; v.L = L; v.n = 24;
    v.disc = new T3.Mesh(G.disc, fmat(foe ? 0xff4a3a : L.c, .2)); v.ring = new T3.Mesh(G.ring, fmat(foe ? 0xff6a5a : L.c, .9)); for (const m of [v.disc, v.ring]) { m.rotation.x = -PI / 2; m.scale.setScalar(v.r); g.add(m); } v.disc.position.y = .05; v.ring.position.y = .07;
    v.im = new T3.InstancedMesh(wpnGeo(L.shot), mat(L.c, { emissive: L.c, emissiveIntensity: .3 }), v.n); v.tm = new T3.InstancedMesh(G.seg, light27(L.c, .3), v.n);
    for (const m of [v.im, v.tm]) { m.frustumCulled = false; g.add(m); } v.q = Array.from({ length: v.n }, (_, i) => ({ k: i / v.n, x: 0, z: 0, n: -1 }));
  } else if (F.k === 'wall') {
    v.c = []; const n = 7, w = F.r * 2 / U;
    if (!geo40.ice) { const a = new T3.CylinderGeometry(.2, .27, 1, 6).translate(0, .5, 0), b = new T3.ConeGeometry(.2, .45, 6).translate(0, 1.22, 0); const M = window.GLTF && GLTF.merge; geo40.ice = M ? M([a, b]) : a; }
    const i4 = Set104.geo('ice'); v.m = new T3.MeshStandardMaterial({ color: i4 ? 0xe8f6ff : ICE40, vertexColors: !!i4, side: T3.DoubleSide, emissive: i4 ? 0x1c5c8c : 0x2a7fb0, emissiveIntensity: .55, roughness: .15, flatShading: true, transparent: true, opacity: .9 }); v.m.userData.own = 1;
    for (let i = 0; i < n; i++) { const m = new T3.Mesh(i4 || geo40.ice, v.m), k = i / (n - 1) - .5; m.position.set(k * w * .94, 0, (i % 2 - .5) * .16); m.rotation.set((i % 3 - 1) * .06, i * .7, -k * .22); m.userData.h = 1.05 + .45 * Math.cos(k * 2.4) + (i % 2) * .28; m.castShadow = true; m.scale.set(1.25, .01, 1.25); g.add(m); v.c.push(m); }
    const base = new T3.Mesh(G.disc, fmat(0xdff6ff, .5)); base.rotation.x = -PI / 2; base.position.y = .05; base.scale.set(w * .56, .62, 1); g.add(base);
    g.rotation.y = Math.atan2(F.dx, F.dy);
  } else {   // 덫: 상대에게는 흐릿하게
    const mine = F.o === Game.me || (Game.s && Game.s.co) || mySide(F.o), op = mine ? 1 : .2; v.mine = mine; v.c = []; const j4 = Set104.geo('jaw'); v.m = new T3.MeshStandardMaterial({ vertexColors: !!j4, side: T3.DoubleSide, color: j4 ? mine ? 0xffffff : 0x9aa4ae : mine ? 0x6d7a88 : 0x59636e, roughness: .5, flatShading: true, transparent: true, opacity: op }); v.m.userData.own = 1;
    if (!geo40.jaw) { const a = [new T3.TorusGeometry(.5, .07, 5, 14, PI).rotateX(PI / 2)]; for (let i = 0; i < 6; i++) { const t = (i + .5) / 6 * PI; a.push(new T3.ConeGeometry(.075, .3, 4).translate(Math.cos(t) * .5, .1, Math.sin(t) * .5)); } const M = window.GLTF && GLTF.merge; geo40.jaw = M ? M(a.map(q => q.toNonIndexed())) : a[0]; }
    for (const s of [0, 1]) { const m = new T3.Mesh(j4 || geo40.jaw, v.m); m.rotation.y = s * PI; m.position.y = .06; m.scale.setScalar(1.35); g.add(m); v.c.push(m); }
    const p = new T3.Mesh(G.disc, fmat(0xff9a3a, mine ? .75 : .12)); p.rotation.x = -PI / 2; p.scale.setScalar(.26); p.position.y = .07; g.add(p);
    if (mine) { const r = new T3.Mesh(G.thin, fmat(0xffd79a, .45)); r.rotation.x = -PI / 2; r.position.y = .05; r.scale.setScalar(F.r / U); g.add(r); }
  }
  g.position.set(X(F.x), 0, Z(F.y)); scene.add(g); return v;
}
const inst40 = (m, i, x, y, z, rx, ry, rz, sx, sy = sx, sz = sx) => { pose27.position.set(x, y, z); pose27.rotation.set(rx, ry, rz); pose27.scale.set(sx, sy, sz); pose27.updateMatrix(); m.setMatrixAt(i, pose27.matrix); };
function syncField40(s, now, dt) {
  const seen = new Set();
  for (const F of (s && s.fo) || []) {
    if (FK44.includes(F.k) || FK46.includes(F.k)) continue;   // fx44.js · fx46.js
    seen.add(F.id); let v = FV40.get(F.id); if (!v) FV40.set(F.id, v = mkField40(F)); v.born += dt; v.t = F.t;
    if (F.k === 'twist') {
      if (Math.hypot(F.x - v.x, F.y - v.y) > 120) { v.x = F.x; v.y = F.y; } if (!(F.w > 0)) { v.x += F.dx * SK[fsk(F)].v * dt; v.y += F.dy * SK[fsk(F)].v * dt; }
      v.x += (F.x - v.x) * Math.min(1, dt * 8); v.y += (F.y - v.y) * Math.min(1, dt * 8); const x = X(v.x), z = Z(v.y);
      v.g.position.set(x, 0, z); v.g.scale.set(v.r * Math.min(1, v.born * 5), Math.min(1, v.born * 4) * Math.min(1, .3 + F.t * 3), v.r * Math.min(1, v.born * 5));
      v.g.children.forEach((m, i) => { if (i < 3) m.rotation.y -= dt * (13 + i * 2.5); }); v.g.rotation.x = Math.sin(now / 130) * .06; v.g.rotation.z = Math.cos(now / 110) * .07;
      if (rnd() < dt * 26) emit(x, .15, z, 'plain', 1, 2.6, 4.6, rnd() < .5 ? 0xe9fff8 : 0xb9a888);
    } else if (F.k === 'rain') {
      const on = !(F.w > 0), x = v.g.position.x, z = v.g.position.z; v.ring.scale.setScalar(v.r * (on ? 1 : Math.min(1, v.born * 5))); v.disc.material.opacity = .15 + .09 * Math.sin(now / 90); v.ring.material.opacity = Math.min(.9, F.t * 2);
      v.q.forEach((q, i) => {
        const T = now / 1000 * 2.1 + q.k, n = Math.floor(T), k = T - n;
        if (n !== q.n) { if (q.n >= 0 && on && i % 3 === 0) { emit(x + q.x, .15, z + q.z, 'plain', 2, 2, 2.2, v.L.c); } q.n = n; const a = rnd() * PI * 2, r = Math.sqrt(rnd()) * v.r * .92; q.x = Math.cos(a) * r; q.z = Math.sin(a) * r; }
        const fall = Math.min(1, k / .62), y = (1 - fall) * 6.4 + .3, show = on && F.t > .12 ? 1 : 0, sink = k > .62 ? Math.max(0, 1 - (k - .62) / .38) : 1, sz = show * 1.45 * sink;
        if (v.L.shot === 'star') inst40(v.im, i, q.x + (1 - fall) * .9, y, q.z, k * 9, q.k * 9, 0, sz); else inst40(v.im, i, q.x + (1 - fall) * .9, y + .1, q.z, PI / 2, 0, -.14, sz);
        inst40(v.tm, i, q.x + (1 - fall) * .9 + .12, y + 1, q.z, PI / 2, 0, -.14, show * (fall < 1 ? .06 : .001), show * (fall < 1 ? .06 : .001), 1.5);
      });
      v.im.instanceMatrix.needsUpdate = v.tm.instanceMatrix.needsUpdate = true;
    } else if (F.k === 'wall') {
      const up = Math.min(1, v.born * 5.5), pop = up < 1 ? up : 1 + .08 * Math.max(0, 1 - (v.born - .18) * 5); if (F.hp < v.hp) { v.sk = .22; v.hp = F.hp; } v.sk = Math.max(0, (v.sk || 0) - dt);
      const hk = Math.max(0, F.hp) / SK.wall.hits; v.m.emissiveIntensity = .3 + .35 * hk + v.sk * 3; v.m.opacity = .62 + .3 * hk;
      v.c.forEach((m, i) => { m.scale.y = m.userData.h * Math.max(.01, pop * (i % 2 ? 1 : Math.min(1, v.born * 7))); m.position.y = v.sk ? Math.sin(now / 14 + i) * .05 : 0; });
      if (rnd() < dt * 5) emit(X(F.x) + (rnd() - .5) * 2, 1.2, Z(F.y) + (rnd() - .5), 'ice', 1, .3, .6);
    } else { const k = Math.min(1, v.born * 4); v.g.scale.setScalar(k); v.c.forEach(m => { m.rotation.x = 0; }); }
  }
  for (const [id, v] of FV40) if (!seen.has(id)) {
    const p = v.g.position; if (s && v.k === 'twist') { shock(p.x, p.z, 1.7, MINT40, .35); emit(p.x, .8, p.z, 'plain', 10, 3.4, 3, 0xe9fff8); }
    if (s && v.k === 'wall') shatter40(p.x, p.z, v.g.rotation.y);
    release27(v.g); if (v.im) { v.im.dispose(); v.tm.dispose(); } FV40.delete(id);
  }
}
function shatter40(x, z, ry) { for (const k of [-1.4, 0, 1.4]) scatter27(G.oct, x + Math.cos(ry) * k, .7, z - Math.sin(ry) * k, 9, 0xbfeeff, 1.9, .5, 'glass'); shock(x, z, 2.2, ICE40, .35); }
// 몸에 붙는 상태
function shade40(h) {   // 분신: 지금 자세 그대로 보랏빛 그림자
  if (!window.GLTF || !GLTF.SkU) return null; const c = GLTF.SkU.clone(h.g), m = new T3.MeshLambertMaterial({ color: 0x6b3fd6, emissive: 0x1c0a52, transparent: true, opacity: .84 }); m.userData.own = 1;
  c.traverse(o => { if (o.isSprite) o.visible = false; if (!o.isMesh) return; if (o.material && o.material.side === T3.BackSide) { o.visible = false; return; } o.material = m; o.castShadow = false; o.frustumCulled = false; }); return c;
}
function syncBody40(s, now, dt) {
  for (let i = 0; i < SEATS; i++) {
    const p = s && s.p[i], h = HV[i], v = HX40[i] || (HX40[i] = {}), live = !!(p && h && p.hp > 0 && h.g.visible);
    const need = (k, on, mk) => { if (on && !v[k]) scene.add(v[k] = mk()); if (!on && v[k]) { release27(v[k]); v[k] = null; } return v[k]; };
    const x = h ? X(h.x) : 0, z = h ? Z(h.y) : 0;
    // 버티기: 발밑 불고리 + 심장처럼 뛰는 붉은 막대 불꽃
    const hd = need('hold', live && p.hold > 0, () => { const g = new T3.Group(); for (const [c, r] of [[0xff5a3a, 1.15], [0xffc05a, .92]]) { const m = new T3.Mesh(G.ring, surface27(c, .85)); m.rotation.x = -PI / 2; m.scale.setScalar(r); g.add(m); } for (let k = 0; k < 6; k++) { const m = new T3.Mesh(G.spike, surface27(k % 2 ? 0xff5a2a : 0xffa030, .85)); m.userData.a = k / 6 * PI * 2; g.add(m); } return g; });
    if (hd) { const low = p.hp <= 1.5, b = Math.pow(Math.abs(Math.sin(now / (low ? 90 : 190))), 3), end = Math.min(1, p.hold * 3); hd.position.set(x, .08, z); hd.children.forEach((m, k) => { if (k < 2) { m.rotation.z += dt * (k ? -2 : 2.6); m.scale.setScalar(([1.15, .92][k] + b * .16) * end); } else { const a = m.userData.a + now / 700; m.position.set(Math.cos(a) * 1.02, .35, Math.sin(a) * 1.02); m.scale.set(.75 * end, (1.1 + .5 * Math.sin(now / 70 + k * 2) + b * .5) * end, .75 * end); } }); if (rnd() < dt * (low ? 14 : 5)) emit(x, .4, z, 'fire', 1, 1.4, 3.2); }
    // 반격 자세: 앞을 가른 금빛 칼날 두 줄, 가운데 번쩍
    const ct = need('ctr', live && p.ctr > 0, () => { const g = new T3.Group(); for (const s of [-1, 1]) { const m = mesh(wpnGeo('blade'), surface27(s < 0 ? 0xffb52e : 0xffe08a, .97), false); m.scale.set(2.1, 2.1, 2.1); m.position.set(s * .1, .1, 1); m.rotation.set(-PI / 2, 0, 0); const q = new T3.Group(); q.rotation.z = s * .72; q.add(m); g.add(q); } return g; });
    if (ct) { const k = p.ctr / SK.counter.win; ct.position.set(x, 1, z); ct.quaternion.copy(cam.quaternion);   // 화면을 보고 선 금빛 가위표
      ct.scale.setScalar(1 + .25 * k * k); const o = .7 + .3 * Math.abs(Math.sin(now / 45)); for (const q of ct.children) q.children[0].material.opacity = o; if (rnd() < dt * 12) emit(x, 1.4, z, 'plain', 1, 1.5, 1.5, 0xffd166); }
    // 덫에 묶임: 발목의 쇠 이빨
    const rt = need('root', live && p.root > 0 && !s.bo && !look46(i), () => jaws40()); if (rt) rt.position.set(x, .05, z);
    // 그림자 분신
    const sd = need('shd', live && p.shd > 0, () => shade40(h) || new T3.Group());
    if (sd) { const q = shadowAt({ x: h.x, y: h.y }); v.kick = Math.max(0, (v.kick || 0) - dt * 4); sd.position.set(X(q.x) + Math.sin(h.g.rotation.y) * v.kick * .5, Math.sin(now / 260) * .05, Z(q.y) + Math.cos(h.g.rotation.y) * v.kick * .5); sd.rotation.y = h.g.rotation.y; if (rnd() < dt * 4) emit(sd.position.x, .3, sd.position.z, 'dark', 1, .8, 1.4); }
    // 띄워진 높이
    if (h) { const a = AIR40.get(-(i + 1)); if (a) { const k = (now - a.t0) / a.d; if (k >= 1 || !p) AIR40.delete(-(i + 1)); else { h.g.position.y += Math.sin(PI * k) * 1.7; h.g.rotation.y += k * PI * 4; } } }
  }
}
function jaws40() { mkJaw40(); const g = new T3.Group(), m = mat(0xc4cfd9, { emissive: 0x2a3038 }); for (const s of [0, 1]) { const j = new T3.Mesh(geo40.jaw, m); j.rotation.order = 'YXZ'; j.rotation.y = s * PI; j.rotation.x = -.85; j.scale.setScalar(1.05); g.add(j); } const r = new T3.Mesh(G.ring, light27(0xffa04a, .7)); r.rotation.x = -PI / 2; r.scale.setScalar(.8); r.position.y = .04; g.add(r); return g; }
function mkJaw40() { const j4 = Set104.geo('jaw'); if (j4) { geo40.jaw = j4; return; } if (!geo40.jaw) release27(mkField40({ id: 0, k: 'trap', o: Game.me, x: -9e4, y: 0, r: 30 }).g); }
// 미니언·몬스터 높이: 하늘 몬스터는 떠 있고, 띄워지면 올라간다 (syncMinions가 부른다)
function monHeight40(m, v, dt, now) {
  let y = 0; const base = SKYH[m.ty];
  if (base) { let to = m.gnd > 0 ? 0 : base * (m.big ? 1.25 : 1); if (m.ty === 'F') { const o = HV[m.tm]; to = o && Math.hypot(o.x - m.x, o.y - m.y) > 110 ? 1 : base; } v.alt = v.alt === undefined ? to : v.alt + (to - v.alt) * Math.min(1, dt * (m.gnd > 0 ? 7 : 4)); y = v.alt; if (!(m.gnd > 0) && v.alt > .4) y += Math.sin(now / 260 + m.id) * .09; }
  if (m.dig) {   // 두더지: 땅속에서는 움직이는 흙더미만 보인다
    if (!v.mound) { v.mound = new T3.Group(); for (const [px, pz, r] of [[0, 0, .5], [.32, .12, .3], [-.3, .16, .34], [.05, -.32, .28]]) { const q = mesh(G.sph, mat(r > .4 ? 0x9a6a3c : 0x7d5430)); q.scale.set(r / .27, r / .27 * .62, r / .27); q.position.set(px, .02, pz); v.mound.add(q); } v.g.add(v.mound); }
    v.mound.scale.setScalar(1 + .07 * Math.sin(now / 80)); if (rnd() < dt * 12) emit(X(v.x), .25, Z(v.y), 'earth', 1, 1.6, 2.2);
  }
  if (v.mound) v.mound.visible = !!m.dig;
  const a = AIR40.get(m.id); if (a) { const k = (now - a.t0) / a.d; if (k >= 1) AIR40.delete(m.id); else { y += Math.sin(PI * k) * 1.6; v.g.rotation.y += k * PI * 4; } }
  return y;
}
function sxFx40(e) {   // 사건 → 한 번 터지는 효과. 처리했으면 true
  const x = X(e.x), z = Z(e.y);
  switch (e.w) {
    case 'air': AIR40.set(e.b, { t0: performance.now(), d: e.t * 1000 }); shock(x, z, 1.2, MINT40, .3); return true;
    case 'fall': shock(x, z, 1.5, 0xd8c8a0, .35); emit(x, .3, z, 'earth', 9, 3, 2.5); return true;
    case 'wallHit': scatter27(G.oct, x, 1, z, 5, 0xdff6ff, .8, .3, 'glass'); return true;
    case 'wallOff': return true;
    case 'trap': { mkJaw40(); const g = new T3.Group(), m = mat(0xc4cfd9, { emissive: 0x2a3038 }), J = [0, 1].map(s => { const j = new T3.Mesh(geo40.jaw, m); j.rotation.order = 'YXZ'; j.rotation.y = s * PI; j.scale.setScalar(1.15); g.add(j); return j; }); g.position.set(x, .06, z); addFx(g, e.b < 0 ? .3 : e.t || 1.2, (f, k) => { const q = Math.min(1, f.t / .09); for (const j of J) j.rotation.x = -q * .95; if (k > .85) g.scale.setScalar((1 - k) / .15); }); burst(x, .5, z, 0xffb05a, 1.7, .18); stars(x, .5, z, 8, [0xffd79a, 0xffffff], 4, 3, .35); return true; }
    case 'shd': { const v = HX40[e.a]; if (v) v.kick = 1; const id = SKI[e.id], c = SKILL_CARDS[id]; burst(x, 1.1, z, 0x9a63ff, 1.8, .22); vring(x, 1.1, z, Math.atan2(e.dx, e.dy), 0x9a63ff, 1.2, .25); if (c && !SIAN27.has(bid(id)) && !isSkill28(id)) runFx(e, { x, z, face: Math.atan2(e.dx, e.dy), h: null, S: SK[id] }, c.fx.filter(q => !['banner', 'ghosts', 'swing', 'leave', 'trail', 'buff', 'stabs'].includes(q[0]))); return true; }
    case 'ctr': { const tx = X(e.tx), tz = Z(e.ty), ex = X(e.ex), ez = Z(e.ey), f = Math.atan2(ex - tx, ez - tz); ghost(e.a, .4); streak(x, z, tx, tz, 0xfff0b0, .5, .35); beam(x, 1.1, z, tx, 1.1, tz, 0xffd166, .14, .22); later(() => { const h = HV[e.a]; if (h) h.swing = .22; slashFx(tx, tz, f, .5, 0xffe9a0, 1.6); slashFx(tx, tz, f, -.5, 0xffffff, 1.35); burst(ex, 1.1, ez, 0xffd166, 1.5, .18); stars(ex, 1.1, ez, 14, [0xffd166, 0xffffff], 6, 3, .4); }, .05); shake = Math.max(shake, .22); return true; }
    case 'tblk': vring(x, .8, z, cam ? Math.atan2(cam.position.x - x, cam.position.z - z) : 0, 0x6fe8ff, .9, .2); stars(x, .9, z, 5, [0x6fe8ff, 0xffffff], 4, 2, .3); return true;
    case 'pop': { const b = e.big ? 1.5 : 1, y = SKYH.o; burst(x, y, z, 0xff6a3a, 2 * b, .24); burst(x, y, z, 0xffe08a, 1.1 * b, .16); shock(x, z, 2.75 * b, 0xff8a4a, .4); emit(x, y, z, 'fire', 14, 6, 4); scatter27(G.oct, x, y * .6, z, 10, 0xe8334a, 2.2, .5); doFlash(x, z, 0xff8a4a, .9); if (e.big) shake = Math.max(shake, .4); return true; }
    case 'tired': shock(x, z, 2.4, 0xd8c8a0, .45); emit(x, .3, z, 'earth', 14, 4, 2.5); shake = Math.max(shake, .3); return true;
  }
  return false;
}
