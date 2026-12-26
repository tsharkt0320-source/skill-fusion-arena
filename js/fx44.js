// ---------- 시안 44: 타워 스킬 7개의 화면 효과 ----------
// 규칙(rules.js)의 s.fo bomb·jam·fire·wave, 소환물 M(미니타워)·A(전차), 몸에 붙는 망치·벽돌을 그린다. fx40.js 다음, lobby.js보다 먼저 불러온다
// 밖에서 부르는 것: syncField44 · syncBody44 · sxFx44 · mkMach44 · towerHurt44 · place44 · askMsg44
const FV44 = new Map(), HX44 = [], TG44 = new Set(), MACH44 = new Map();
const Fx44 = (() => {
if (!T3) return {};
const V3 = T3.Vector3, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), eo = k => 1 - (1 - cl(k)) ** 3, bk = k => { k = cl(k) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };
const camS = () => Game.me & 1 && !(Game.s && Game.s.co) ? -1 : 1;   // 손님은 반대쪽에서 본다
const grad = (() => { const c = document.createElement('canvas'); c.width = 3; c.height = 1; const x = c.getContext('2d'); ['#808080', '#c8c8c8', '#fff'].forEach((q, i) => { x.fillStyle = q; x.fillRect(i, 0, 1, 1); }); const t = new T3.CanvasTexture(c); t.minFilter = t.magFilter = T3.NearestFilter; return t; })();
const INK = new T3.MeshBasicMaterial({ color: 0x181424, side: T3.BackSide }), tM = {}, toon = (c, em = 0) => tM[c + '_' + em] || (tM[c + '_' + em] = new T3.MeshToonMaterial({ color: new T3.Color(c).multiplyScalar(.6), gradientMap: grad, emissive: em }));
function tn(geo, c, x = 0, y = 0, z = 0, e = .07, em = 0) {
  const m = new T3.Mesh(geo, toon(c, em)); m.castShadow = true; m.position.set(x, y, z);
  if (e) { geo.computeBoundingBox(); const s = new V3(), q = new V3(); geo.boundingBox.getSize(s); geo.boundingBox.getCenter(q); const o = new T3.Mesh(geo, INK), f = [s.x, s.y, s.z].map(v => (v + e) / Math.max(v, .01)); o.scale.set(...f); o.position.set(q.x * (1 - f[0]), q.y * (1 - f[1]), q.z * (1 - f[2])); m.add(o); }
  return m;
}
const GC = {}, keep = (k, f) => GC[k] || (GC[k] = f());   // 모양은 한 번 만들어 같이 쓴다 (폰에서 가볍게)
const BX = (w, h, d) => keep('b' + [w, h, d], () => new T3.BoxGeometry(w, h, d)), CY = (a, b, h, n = 14) => keep('c' + [a, b, h, n], () => new T3.CylinderGeometry(a, b, h, n)), SP = r => keep('s' + r, () => new T3.SphereGeometry(r, 18, 14)), TR = (...a) => keep('t' + a, () => new T3.TorusGeometry(...a)), GR = (...a) => { const g = new T3.Group(); if (a.length) g.add(...a); return g; };
function mBomb() {
  const m4 = Set104.make('bomb'); if (m4) { m4.userData.hot = new T3.Mesh(SP(.5), light27(0xff3b20, 0)); m4.add(m4.userData.hot); return m4; }
  const g = GR(tn(SP(.46), 0x3a3f63, 0, 0, 0, .09), tn(CY(.17, .2, .18), 0xd9a441, 0, .47, 0)), f = tn(keep('fuse', () => new T3.TubeGeometry(new T3.CatmullRomCurve3([new V3(0, .5, 0), new V3(.06, .72, .02), new V3(.24, .84, 0)]), 10, .045, 6)), 0xe9d9b0, 0, 0, 0, .05);
  const hi = new T3.Mesh(SP(.1), fmat(0xffffff, .75)); hi.position.set(-.2, .2, .36); hi.scale.set(1.3, .8, .5); g.add(f, hi);
  const st = new T3.Mesh(CY(.62, .62, .07, 6), toon(0x7fe07a)); st.rotation.x = PI / 2; st.position.z = -.4; g.add(st);   // 끈끈이
  g.userData.hot = new T3.Mesh(SP(.5), light27(0xff3b20, 0)); g.add(g.userData.hot); return g;
}
function mMaul() {
  const m4 = Set104.make('maul'); if (m4) return m4;
  const h = new T3.Group(), cy = (a, b, l, c, z, e = .06, em = 0) => { const m = tn(CY(a, b, l, 18), c, 0, 0, z, e, em); m.rotation.x = PI / 2; return m; };
  h.add(cy(.3, .3, .72, 0x9fb0c8, 0, .08), cy(.36, .36, .15, 0xffc24a, .4), cy(.36, .36, .15, 0xffc24a, -.4), cy(.24, .24, .06, 0xfff0c0, .5, .03, 0x553300), cy(.315, .315, .1, 0xffe08a, 0, .03, 0x442800)); h.position.y = 1.3;
  return GR(tn(CY(.065, .075, 1.45, 8), 0x9a6238, 0, .5, 0, .06), tn(SP(.11), 0xffc24a, 0, -.25, 0, .06), h);
}
function mMagnet() {
  const g = GR(tn(TR(.42, .16, 10, 20, PI), 0xe8404c, 0, 0, 0, .08)); for (const s of [-1, 1]) { g.add(tn(CY(.16, .16, .3), 0xe8404c, s * .42, -.15, 0, .08), tn(CY(.165, .165, .24), 0xf1f4fa, s * .42, -.41, 0, .08)); } return g;
}
function mTank(tm) {
  const m4 = Set104.make('tank', teamCol(tm)); if (m4) return m4;
  const g = new T3.Group(), W = 0xa8703f, D = 0x6d4526, B = teamCol(tm);
  g.add(tn(BX(1.05, .28, 1.7), D, 0, .48, 0), tn(BX(.95, .5, 1.35), W, 0, .85, -.05)); for (const s of [-1, 1]) { const r = tn(BX(.74, .1, 1.72), B, s * .29, 1.38, -.05); r.rotation.z = -s * .62; g.add(r); }
  const ram = GR(tn(CY(.2, .2, 1.7), W, 0, 0, 0), tn(SP(.34), 0xffc24a, 0, .95, 0, .09)); for (const s of [-1, 1]) { const k = tn(TR(.19, .075, 8, 14, PI * 1.5), 0xfff0c8, s * .36, .9, 0, .05); k.rotation.set(0, PI / 2, s * .4); ram.add(k); } ram.rotation.x = PI / 2; ram.position.set(0, .86, .55); g.add(ram); g.userData.ram = ram;
  g.userData.w = []; for (const s of [-1, 1]) for (const z of [-.6, .55]) { const w = GR(); const c = tn(CY(.36, .36, .18, 12), D, 0, 0, 0, .08); c.rotation.z = PI / 2; const sp = tn(BX(.22, .6, .1), 0xe0b070, 0, 0, 0, 0), s2 = tn(BX(.22, .1, .6), 0xe0b070, 0, 0, 0, 0); w.add(c, sp, s2); w.position.set(s * .62, .36, z); g.add(w); g.userData.w.push(w); }
  const fl = tn(BX(.03, .34, .5), B, 0, 2.05, -.75, .04), po = tn(CY(.03, .03, .8, 6), D, 0, 1.85, -.5, .04); g.add(po, fl); return g;
}
const flameG = (() => { const P = []; for (let i = 0; i <= 12; i++) { const k = i / 12; P.push(new T3.Vector2(.02 + Math.sin(Math.min(1, k * 1.12) * PI) ** .8 * .62 * (1 - k * .55), k * 2.7)); } const g = new T3.LatheGeometry(P, 9), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), t = y * .9, x = a.getX(i), z = a.getZ(i), w = 1 + .22 * Math.sin(Math.atan2(z, x) * 3 + y * 2); a.setXYZ(i, (x * Math.cos(t) - z * Math.sin(t)) * w, y, (x * Math.sin(t) + z * Math.cos(t)) * w); } return g; })();
function mFlame() { const g = new T3.Group(); [[0xff4a1c, .78, 1], [0xff9a2a, .85, .74], [0xffe88a, .95, .46]].forEach(([c, o, s]) => { const m = new T3.Mesh(flameG, surface27(c, o)); m.scale.set(s, s * .55 + .45, s); g.add(m); }); const d = new T3.Mesh(G.disc, fmat(0x3a1408, .5)); d.rotation.x = -PI / 2; d.position.y = .05; d.scale.setScalar(1.05); g.add(d); return g; }
function mWave() {   // 말린 물결: 앞(+z)으로 넘어가는 단면을 넓게 뽑는다
  const g = new T3.Group(), w = 180 / U, sh = pts => { const s = new T3.Shape(); s.moveTo(-1.5, 0); s.bezierCurveTo(-.9, .25, -.55, 1.35, .1, 1.95 * pts); s.bezierCurveTo(.55, 2.2 * pts, 1.05, 1.9 * pts, 1.12, 1.35 * pts); s.bezierCurveTo(.8, 1.62 * pts, .35, 1.45 * pts, .28, .95 * pts); s.bezierCurveTo(.25, .5, .5, .15, .95, 0); return s; };
  const geo = (p, W) => keep('wave' + p, () => { const q = new T3.ExtrudeGeometry(sh(p), { depth: W, steps: 18, bevelEnabled: false, curveSegments: 9 }).translate(0, 0, -W / 2).rotateY(-PI / 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / W * 2, e = 1 - Math.pow(Math.abs(u), 3) * .62, w = 1 + .1 * Math.sin(u * 7 + p * 5); a.setXYZ(i, a.getX(i), a.getY(i) * e * w, a.getZ(i) - u * u * .75); } q.computeVertexNormals(); return q; });
  const a = new T3.Mesh(geo(1, w), new T3.MeshToonMaterial({ color: 0x0e4c8c, emissive: 0x06264a, gradientMap: grad, transparent: true, opacity: .9, side: T3.DoubleSide })), b = new T3.Mesh(geo(.62, w * 1.12), new T3.MeshToonMaterial({ color: 0x2b769c, emissive: 0x0c3048, gradientMap: grad, transparent: true, opacity: .85, side: T3.DoubleSide })); a.material.userData.own = b.material.userData.own = 1; b.position.z = .55; g.add(a, b);
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4.6, e = 1 - Math.pow(Math.abs(u), 3) * .62, z = -u * u * .75, c = new T3.CatmullRomCurve3([new V3(u * w / 2, .22, -1.28 + z), new V3(u * w / 2 + .05, .85 * e, -.62 + z), new V3(u * w / 2 - .04, (1.45 + (i % 3) * .14) * e, -.16 + z)]); g.add(new T3.Mesh(keep('foam' + i, () => new T3.TubeGeometry(c, 10, .035 + (i % 2) * .025, 5)), surface27(0xbfeaff, .8))); }
  const f = new T3.InstancedMesh(SP(.24), toon(0xdcefff, 0x223344), 44); f.frustumCulled = false; g.add(f); g.userData.f = f; g.userData.w = w; return g;
}
const mBrick = () => GR(tn(BX(.46, .24, .28), [0xb9c4d6, 0xa9b4c8, 0xd0d8e6][rnd() * 3 | 0], 0, 0, 0, .06));
function mMini(tm) { const m4 = Set104.make('mini', teamCol(tm)); if (m4) return m4;   // 지금 맵의 그 팀 본진을 작게 줄인 모양 + 비계
  const t = TV.find(q => q.tm === tm) || TV[0], g = new T3.Group(), w = new T3.Group(); if (t) { const m = t.alive.clone(true); m.visible = true; w.add(m); } g.userData.k = .6 * (t ? t.g.scale.x : 1); g.userData.top = (t ? t.top : 4) * .6; w.scale.setScalar(g.userData.k); g.add(w); g.userData.body = w;
  const c = new T3.Group(); for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) c.add(tn(CY(.05, .05, 2, 6), 0xb98046, x, 1, z, .05)); for (const y of [.75, 1.6]) for (const r of [0, 1]) for (const s of [-1, 1]) { const b = tn(BX(2.55, .08, .08), 0xd29a58, r ? s * 1.2 : 0, y, r ? 0 : s * 1.2, .05); b.rotation.y = r ? PI / 2 : 0; c.add(b); } g.add(c); g.userData.cage = c; return g;
}
// ---------- 도구 ----------
const arc = (o, a, b, k, h) => { o.position.lerpVectors(a, b, cl(k)); o.position.y += Math.sin(cl(k) * PI) * h; };
const boom = (x, y, z, r) => { burst(x, y, z, 0xff9a3a, r * 1.5, .2); burst(x, y, z, 0xc83a10, r * 1.1, .34); shock(x, z, r * 1.25, 0xff8a3a, .5); shock(x, z, r * .8, 0xffe9b0, .32); emit(x, y, z, 'fire', 26, 8, 5); emit(x, y, z, 'dark', 9, 3, 3); scatter27(G.oct, x, y * .5, z, 18, 0xffb45a, r * 1.2, .7); doFlash(x, z, 0xff7a2a, .8); shake = Math.max(shake, .42); };
const zap = (a, b, c = 0x9ff0ff, w = .05) => { const g = zig(a, b, c, 5, .35, w); addFx(g, .12, () => { g.visible = rnd() < .8; }); };
function tag(cls) { const d = document.createElement('div'); d.className = 't44 ' + cls; labs.append(d); const t = { d, x: 0, y: 0, z: 0, set(x, y, z, h) { t.x = x; t.y = y; t.z = z; if (h !== undefined && h !== t.h) d.innerHTML = t.h = h; } }; TG44.add(t); return t; }
const untag = t => { if (t) { t.d.remove(); TG44.delete(t); } };
const heroPos = (i, y = 0) => { const h = heroAt(i); return new V3(X(h.x), y, Z(h.y)); }, towerAt = (x, y) => TV.find(t => Math.hypot(t.x - x, t.y - y) < 4);
function ringOver(v, x, y, z, k, c) {   // 남은 시간 고리
  let r = v.ro; if (!r) { r = v.ro = new T3.Group(); scene.add(r); const a = new T3.Mesh(G.ring, fmat(0x1a1430, .6)); a.scale.setScalar(.95); r.add(a); r.userData.d = []; const mm = fmat(c, 1); for (let i = 0; i < 24; i++) { const m = new T3.Mesh(G.plane, mm), q = PI / 2 - i / 24 * PI * 2; m.scale.set(.13, .2, 1); m.position.set(Math.cos(q) * .88, Math.sin(q) * .88, .02); m.rotation.z = q - PI / 2; r.add(m); r.userData.d.push(m); } r.scale.setScalar(.72); }
  r.position.set(x, y, z); r.quaternion.copy(cam.quaternion); r.userData.d.forEach((m, i) => { m.visible = i / 24 < k; });
}
// ---------- 땅·타워에 놓이는 것 ----------
function mk(F) {
  const v = { k: F.k, o: F.o, x: F.x, y: F.y, born: 0, lv: F.hp || 0, a: heroPos(F.o, 1.4) };
  if (F.k === 'bomb') { v.g = mBomb(); v.s = .6; v.pop = 0; v.sd = Math.sign(v.a.x - X(F.x)) || -1; v.tg = tag('big'); }
  else if (F.k === 'jam') v.g = mMagnet();
  else if (F.k === 'fire') { v.g = new T3.Group(); v.big = F.hp; v.on = 0; v.c = []; const d = new T3.Mesh(G.disc, fmat(0x3a1408, .5)); d.rotation.x = -PI / 2; d.position.y = .05; d.scale.setScalar(v.big ? 1.5 : .67); v.g.add(d); for (let i = 0; i < 6; i++) { const q = mFlame(); q.children[3].visible = false; v.g.add(q); v.c.push(q); } v.g.visible = false; v.g.position.set(X(F.x), 0, Z(F.y)); }
  else { v.g = new T3.Group(); v.w = mWave(); v.w.visible = false; v.fw = F.r / 90; v.d = new T3.Mesh(G.plane, fmat(F.o === Game.me ? 0x5ab8ff : mySide(F.o) ? 0x8fdc5a : 0xff6a5a, .22)); v.d.rotation.set(-PI / 2, 0, PI / 2); const L = SK[fsk(F)].len / U; v.d.scale.set(L, F.r * 2 / U, 1); v.d.position.set(0, .06, L / 2); v.g.add(v.d); v.g.rotation.y = Math.atan2(F.dx, F.dy); v.g.position.set(X(F.x), 0, Z(F.y)); v.g.add(v.w); v.go = 0; }
  scene.add(v.g); return v;
}
const DRAW = {
  bomb(F, v, dt, now) {
    const b = v.g, T = SK.tnt, tw = F.dx > 0, k = v.born / T.fly; if (F.hp > v.lv) { v.lv = F.hp; v.pop = .25; const q = b.position; burst(q.x, q.y, q.z, 0xffb04a, 1.6 + v.lv * .3, .2); vring(q.x, q.y, q.z, PI / 2, 0xffd27a, 1 + v.lv * .2, .25); stars(q.x, q.y, q.z, 7, [0xffd27a, 0xff7a3a], 5, 3, .45); }
    const mz = !tw && F.dy > 0 && MV.get(F.dy), h = !tw && F.dy < 0 && HV[-F.dy - 1], X0 = h ? X(h.x) : mz ? mz.wx : X(F.x), Z0 = h ? Z(h.y) : mz ? mz.wz : Z(F.y), z = tw ? 1 : .62, bigM = !tw && !h && !mz;
    const to = tw ? new V3(X0 + v.sd * 1.55, 1.7, Z0 - .35) : new V3(X0 + v.sd * (bigM ? 1.6 : .5), bigM ? 2.4 : 1.75, Z0 - .2);
    v.pop = Math.max(0, v.pop - dt); v.s += ((.95 + v.lv * .27) * z - v.s) * Math.min(1, dt * 12); const left = Math.max(0, F.t), bt = Math.abs(Math.sin(now / 1000 * PI * (left < 1.2 ? 7 : left < 2.4 ? 3.4 : 1.8)));
    if (k < 1) { arc(b, v.a, to, k, 1.6); b.rotation.set(k * 8, 0, k * 5); } else { if (!v.st) { v.st = 1; stars(to.x, to.y, to.z, 8, [0x8fe07a, 0xffffff], 4, 3, .4); } b.position.copy(to); b.rotation.set(0, v.sd * PI / 2, 0); }
    b.scale.setScalar(v.s * (1 + v.pop * 1.3 + bt * .07)); b.userData.hot.material.opacity = k < 1 ? 0 : bt * (.18 + v.lv * .14); b.updateMatrixWorld();
    const f = new V3(.24, .86, 0).applyMatrix4(b.matrixWorld); if (rnd() < dt * 40) emit(f.x, f.y, f.z, 'fire', 1, 1.2, 1.6); if (rnd() < dt * 12) stars(f.x, f.y, f.z, 1, [0xfff0a0], 1.5, 1.5, .4);
    v.tg.set(b.position.x, b.position.y + .9 * v.s + .3, b.position.z, k < 1 ? '' : '<b>' + Math.ceil(left) + '</b><i>' + '●'.repeat(v.lv) + '○'.repeat(Math.max(0, T.grow - v.lv)) + '</i>');
  },
  jam(F, v, dt, now) {
    const g = v.g, t = towerAt(F.x, F.y), tp = t ? t.top : 4, top = new V3(X(F.x), tp + .55, Z(F.y)), k = v.born / SK.jam.fly;
    if (k < 1) { arc(g, v.a, top, k, 1.5); g.rotation.set(0, k * 12, k * 6); g.scale.setScalar(.9 + k * .7); return; }
    if (!v.st) { v.st = 1; v.t0 = Math.max(.1, F.t); burst(top.x, top.y, top.z, 0x9ff0ff, 3, .3); shock(top.x, top.z, 3.2, 0x7fe6ff, .5); shake = Math.max(shake, .2); v.tg = tag('blue'); }
    g.position.copy(top); g.position.x += Math.sin(now / 28) * .04; g.rotation.set(0, PI / 2 + Math.sin(now / 90) * .1, 0); g.scale.setScalar(1.6);
    if (rnd() < dt * 22) { const a = rnd() * 6.3, y = rnd() * tp; zap(new V3(top.x + Math.cos(a) * .9, y + .3, top.z + Math.sin(a) * .9), new V3(top.x + Math.cos(a + 1.2) * 1.1, y + 1.1, top.z + Math.sin(a + 1.2) * 1.1)); }
    if (rnd() < dt * 7) emit(top.x, tp * .6, top.z, 'dark', 1, 1, 2);
    const c = camS(), x = top.x + (cameraPortrait ? 0 : 1) * c, z = top.z + (cameraPortrait ? 1.95 : 2) * c, y = cameraPortrait ? 2.5 : 1; ringOver(v, x, y, z, F.t / v.t0, 0x7fe6ff); v.tg.set(x, y, z, '<b>' + Math.max(1, Math.ceil(F.t)) + '</b>');
  },
  fire(F, v, dt, now) {
    if (F.w > 0) return; const x = X(F.x), z = Z(F.y), g = v.g;
    if (!v.on) { v.on = 1e-6; g.visible = true; if (v.big) { burst(x, 1.5, z, 0xff8a3a, 5, .4); shake = Math.max(shake, .3); } else { burst(x, .3, z, 0xff9a3a, 1, .22); shock(x, z, .95, 0xff7a2a, .35); emit(x, .2, z, 'fire', 7, 2.4, 3); } }
    v.on += dt; const k = Math.max(.01, bk(v.on / .35) * cl(F.t / .3 + .25)), R = v.big ? 1.55 : .6, c = camS();
    v.c.forEach((q, i) => { const a = i / 6 * 6.283 + (v.big ? .3 : .5), bx = Math.cos(a), bz = Math.sin(a), near = cameraPortrait ? -bx * c : bz * c; q.position.set(bx * R, .04, bz * R);   // 카메라 쪽 불꽃은 낮게: 미니언 얼굴이 보인다
      if (v.big) q.scale.set(.9 * k, 1.45 * k * (.72 + .2 * Math.sin(now / 130 + i * 1.9)), 1.16 * k); else q.scale.set(.34 * k, (near > .3 ? .2 : near > -.3 ? .36 : .52) * k * (1 + .2 * Math.sin(now / 85 + i * 2.1)), .34 * k);
      q.children.forEach((m, j) => { if (j < 3) m.rotation.y += dt * [3, -4, 6][j]; }); });
    if (v.big) { if (rnd() < dt * 30) { const a = rnd() * 6.3; emit(x + Math.cos(a) * 1.3, rnd() * 3, z + Math.sin(a) * 1.3, 'fire', 1, 1, 3); } } else if (rnd() < dt * 9) emit(x + (cameraPortrait ? .4 * c : 0), .5, z, 'fire', 1, .8, 2.6);
  },
  wave(F, v, dt, now) {
    if (F.w > 0) { v.d.material.opacity = .15 + .12 * Math.abs(Math.sin(now / 80)); return; }
    if (!v.go) { v.w.visible = true; shake = Math.max(shake, .2); } v.go += dt; v.x += F.dx * SK[fsk(F)].v * dt; v.y += F.dy * SK[fsk(F)].v * dt; v.x += (F.x - v.x) * Math.min(1, dt * 8); v.y += (F.y - v.y) * Math.min(1, dt * 8);
    const s = Math.max(.01, eo(v.go / .27) * cl(F.t / .12 + .35)), g = v.w, ax = X(v.x) - v.g.position.x, az = Z(v.y) - v.g.position.z, W = g.userData.w; g.position.z = Math.hypot(ax, az); g.scale.set(v.fw, s, .6 + .4 * s); v.d.material.opacity = .2 * cl(F.t / .3);
    const f = g.userData.f; for (let i = 0; i < 44; i++) { const r = i / 43 - .5, b = i % 2; inst40(f, i, r * W * (b ? 1.1 : 1), (b ? .12 : 2 * (1 - Math.pow(Math.abs(r * 2), 3) * .62)) + Math.sin(now / 90 + i * 1.7) * .1, (b ? 1.25 + Math.sin(i * 2.3) * .2 : .5 + Math.sin(i * 3.1) * .22) - r * r * 3, 0, 0, 0, .75 + .45 * Math.abs(Math.sin(i * 1.3 + now / 140))); } f.instanceMatrix.needsUpdate = true;
    const side = () => (rnd() - .5) * W * v.fw, px = X(v.x), pz = Z(v.y); if (rnd() < dt * 60) { const q = side(); emit(px + F.dx * .8 - F.dy * q, .4 + rnd() * 1.6, pz + F.dy * .8 + F.dx * q, 'plain', 1, 2.5, 3.5, rnd() < .5 ? 0xffffff : 0x9fe0ff); } if (rnd() < dt * 20) { const q = side() * .9; decal(px - F.dx * .6 - F.dy * q, pz - F.dy * .6 + F.dx * q, .5, 0x8fd0f0, .35, 1.4); }
  }
};
function gone(v, live) {   // 끝난 것 치우기
  untag(v.tg); if (v.ro) release27(v.ro);
  if (live && v.k === 'jam' && v.st) { const g = v.g, p = g.position.clone(); stars(p.x, p.y, p.z, 8, [0x9ff0ff, 0xffffff], 4, 3, .4); addFx(g, .5, (f, q) => { g.position.set(p.x - q * 1.8, p.y - q * q * (p.y - .3), p.z + .8 * q); g.rotation.z = q * 5; g.scale.setScalar(1.6 * (1 - Math.max(0, q - .7) * 3.3)); }); return; }
  if (live && v.k === 'wave' && v.go) { const w = v.w; addFx(v.g, .35, (f, q) => { w.scale.y = Math.max(.01, .35 * (1 - q)); v.d.material.opacity = 0; }); return; }
  if (live && v.k === 'fire' && v.on) { addFx(v.g, .3, (f, q) => { v.c.forEach(c => { c.scale.multiplyScalar(.86); }); }); return; }
  release27(v.g);
}
function syncField(s, now, dt) {
  const seen = new Set();
  for (const F of (s && s.fo) || []) if (DRAW[F.k]) { seen.add(F.id); let v = FV44.get(F.id); if (!v) FV44.set(F.id, v = mk(F)); v.born += dt; DRAW[F.k](F, v, dt, now); }
  for (const [id, v] of FV44) if (!seen.has(id)) { FV44.delete(id); gone(v, !!s); }
  for (const [id, q] of MACH44) if (!s || !s.m.some(m => m.id === id)) { MACH44.delete(id); if (s && q.ty === 'M') { shock(q.x, q.z, 1.8, 0xbcd6ff, .45); emit(q.x, 1, q.z, 'earth', 16, 4, 3); scatter27(G.oct, q.x, .8, q.z, 14, 0xb9c4d6, 1.8, .6); } }
}
// ---------- 미니타워·전차 (syncMinions가 mkMinion 대신 부른다) ----------
function mach(m) {
  const tank = m.ty === 'A', g = tank ? mTank(m.tm) : mMini(m.tm); let t = 0, n = null; if (!tank) MLY.M = g.userData.top + .9;
  g.userData.tick = (v, m, mv, dt, now) => {
    t += dt; MACH44.set(m.id, { ty: m.ty, x: v.g.position.x, z: v.g.position.z });
    if (!n) { v.lab.classList.add('mach'); n = document.createElement('span'); n.className = 'n'; v.lab.prepend(n); } const hp = String(Math.max(0, Math.ceil(m.hp))); if (n.textContent !== hp) n.textContent = hp;
    if (tank) { const a = 1.25 * bk(t / .35); g.scale.setScalar(a); g.position.y = mv > .3 ? Math.abs(Math.sin(now / 55)) * .06 : 0; g.userData.w.forEach(w => { w.rotation.x += mv / U / .45; }); if (mv > .3) { const f = v.face, bx = v.g.position.x - Math.sin(f) * 1.1, bz = v.g.position.z - Math.cos(f) * 1.1; if (rnd() < dt * 26) emit(bx, .15, bz, 'earth', 1, 1.6, 1.8); if (rnd() < dt * 9) decal(bx + Math.cos(f) * .75 * (rnd() < .5 ? -1 : 1), bz, .16, 0x5a4326, .5, 2.5); } return; }
    v.face = 0; g.position.y = 0; const k = cl((t - .3) / 1.05), q = g.userData.k; g.userData.body.scale.set(q, q * Math.max(.01, k < 1 ? k : 1 + .1 * Math.max(0, 1 - (t - 1.35) * 5)), q); g.userData.cage.visible = t > .15 && t < 1.8; g.userData.cage.position.y = k < 1 ? 0 : -(t - 1.35) * 5; if (k < 1 && rnd() < dt * 26) emit(v.g.position.x + (rnd() - .5) * 1.6, k * 1.8, v.g.position.z + (rnd() - .5) * 1.6, 'earth', 1, 1.5, 1.5);
  };
  return g;
}
// ---------- 몸에 붙는 것: 망치 · 벽돌 ----------
function syncBody(s, now, dt) {
  for (let i = 0; i < SEATS; i++) {
    const p = s && s.p[i], h = HV[i], v = HX44[i] || (HX44[i] = { q: 9, np: 0, show: 0, b: [] }), live = !!(p && h && p.hp > 0 && h.g.visible), on = live && p.ham > 0;
    v.q += dt; v.np = Math.max(0, v.np - dt); v.show = Math.max(0, v.show - dt); if (on && !v.on) v.up = 0; v.on = on; v.up = (v.up || 0) + dt; const vis = live && (on || v.q < .48);
    if (vis && !v.h) scene.add(v.h = mMaul()); if (!live && v.h) { release27(v.h); v.h = null; } if (v.h) v.h.visible = vis;
    const n = p ? p.hamN || 0 : 0, lab = live && (on || v.show > 0); if (lab && !v.tg) v.tg = tag('gold'); if (!lab && v.tg) { untag(v.tg); v.tg = null; }
    if (v.tg) { const c = camS(); v.tg.set(X(h.x) - (cameraPortrait ? 0 : 1.9) * c, 1, Z(h.y) - (cameraPortrait ? 1.9 : 0) * c, '망치 <b>+' + n + '</b>'); v.tg.d.style.fontSize = 13 + v.np * 10 + 'px'; }
    if (vis) {
      const x = X(h.x), z = Z(h.y), f = h.g.rotation.y, q = v.q, act = q < .48, UP = -.75, BACK = -1.75, DOWN = v.wall ? .98 : 1.52, k = act ? q > .36 ? 1 - (q - .36) / .12 : 1 : bk(v.up / .3), m = v.h;   // q: 땅에 닿은 순간이 0
      const a = !act ? UP : q < -.07 ? UP + (BACK - UP) * eo((q + .17) / .1) : q < 0 ? BACK + (DOWN - BACK) * ((q + .07) / .07) ** 2 : DOWN - Math.sin(cl(q / .16) * PI) * .16, lunge = !act || q < -.07 || v.wall ? .1 : .5, y = act && q > -.07 ? v.wall ? .85 : .5 : .95;   // 뒤로 젖혔다가 → 찍고 → 살짝 튄다
      m.position.set(x + Math.sin(f) * lunge - Math.cos(f) * .62, y, z + Math.cos(f) * lunge + Math.sin(f) * .62); m.rotation.set(0, f + (act ? .3 : 0), 0); m.scale.setScalar(Math.max(.01, .8 * k * (1 + Math.min(20, n) * .02))); m.rotateX(a); m.updateMatrixWorld();
      if (!act && rnd() < dt * 12) { const t = new V3(0, 1.3, .3).applyMatrix4(m.matrixWorld); emit(t.x, t.y, t.z, 'plain', 1, 1, 1.4, 0xffe08a); }
    }
    // 재건축: 머리 위를 도는 벽돌
    const car = live && p.brk > 0; if (car && !v.b.length) for (let k = 0; k < 9; k++) { const g = mBrick(), c = v.from || heroPos(i, 1), a = k * 2.4; g.position.set(c.x + Math.cos(a) * 1.3, 1 + (k % 4) * .7, c.z + Math.sin(a) * 1.3); scene.add(g); v.b.push({ g, a: g.position.clone(), t: -k * .05 }); }
    if (!car && v.b.length) { const to = v.site; v.b.forEach((b, k) => { if (!to || !live) { release27(b.g); return; } const a = k * 2.1, e = new V3(to.x + Math.cos(a) * .75, .2 + k / 9 * 1.7, to.z + Math.sin(a) * .75), st = b.g.position.clone(); addFx(b.g, 1 + k * .03, (f, q) => { const w = (f.t - k * .06) / .55; arc(b.g, st, e, eo(w), 1.8); b.g.rotation.y += .1 * (1 - cl(w)); if (w >= 1 && !f.d) { f.d = 1; emit(e.x, e.y, e.z, 'earth', 3, 2, 1.5); } }); }); if (!to && p && h) scatter27(G.oct, X(h.x), 1, Z(h.y), 9, 0xb9c4d6, 1.2, .5); v.b = []; v.site = v.from = null; }
    if (car) { const c = heroPos(i); v.b.forEach((b, k) => { b.t += dt; const a = now / 520 + k / 9 * 6.283, to = new V3(c.x + Math.cos(a) * .95, 2.75 + Math.sin(now / 300 + k) * .08 + (k % 3) * .14, c.z + Math.sin(a) * .95), w = b.t / .55; if (w < 1) arc(b.g, b.a, to, eo(w), 1.2); else b.g.position.copy(to); b.g.rotation.y = -a; }); }
    if (!s) v.show = 0;
  }
}
// ---------- 한 번 터지는 사건 ----------
function sx(e) {
  const x = X(e.x), z = Z(e.y), v = HX44[e.a];
  switch (e.w) {
    case 'grow': return true;
    case 'bang': { const q = FV44.get(e.b), p = q ? q.g.position : new V3(x, 1.6, z); boom(p.x, p.y, p.z, (e.tw ? 2 : 1.5) + e.n * .22); return true; }
    case 'ham': { const h = HV[e.a]; if (!h || !v) return true; v.q = -SK.maul.hitT; v.wall = e.tw; v.show = 1.2; h.face = Math.atan2(x - X(h.x), z - Z(h.y)); h.swing = .22;
      later(() => { const c = heroAt(e.a), tx = e.tw ? x + Math.sign(X(c.x) - x) * 1.45 : x, tz = e.tw ? Z(c.y) : z; decal(tx, tz, .75, 0x4a3520, .5, 2.2); for (let i = 0; i < 18; i++) { const a = (i % 6) * 1.05 + .3 + (i > 5 ? .12 : 0), d = .55 + (i / 6 | 0) * .3; decal(tx + Math.cos(a) * d, tz + Math.sin(a) * d, .15 - (i / 6 | 0) * .03, 0x3a2410, .7, 1.8); } emit(tx, .15, tz, 'earth', 10, 3.5, 3); shock(tx, tz, 1.35, 0xffb03a, .35); scatter27(G.oct, tx, .2, tz, 10, 0xe9c07a, 1.5, .5); shake = Math.max(shake, .3); if (typeof snd === 'function') snd('maul', { x: e.x, y: e.y }); }, SK.maul.hitT); return true; }
    case 'hamUp': { if (v) { v.np = .5; v.show = 1.4; } const c = heroAt(e.a), k = camS(); float(c.x - (cameraPortrait ? 0 : 50) * k, c.y - (cameraPortrait ? 50 : 0) * k, '+1', 'gold', '', 2.6, false); return true; }
    case 'hop': { const a = new V3(x, 1.2, z), t = e.big && towerAt(e.tx, e.ty), b = new V3(X(e.tx) + (t ? Math.sign(x - X(e.tx)) * 1.35 : 0), t ? .8 : .4, Z(e.ty)), o = GR(new T3.Mesh(SP(.2), surface27(0xffe88a, 1)), new T3.Mesh(SP(.32), light27(0xff6a1a, .55))); addFx(o, .4, (f, k, dt) => { arc(o, a, b, k, 1.7); emit(o.position.x, o.position.y, o.position.z, 'fire', 1, .8, 1); }); return true; }
    case 'brk': if (v) v.from = new V3(x, 0, z); burst(x, 1.8, z, 0xd8e4ff, 2.6, .3); emit(x, 2, z, 'earth', 16, 4, 3); shake = Math.max(shake, .2); hurtNum(e.x, e.y, '-' + NH(e.d), ''); return true;
    case 'bld': if (v) v.site = new V3(x, 0, z); { const r = new T3.Mesh(G.thin, fmat(teamCol(e.a), .5)); r.rotation.x = -PI / 2; r.position.set(x, .07, z); addFx(r, 2.2, (f, k) => { r.scale.setScalar(MT.M.rng / U * eo(k * 5)); r.material.opacity = .5 * (1 - k); }); } later(() => { shock(x, z, 2, 0xbcd6ff, .5); emit(x, .3, z, 'earth', 14, 4, 2); stars(x, 2.2, z, 12, [0xbcd6ff, 0xffffff], 5, 4, .5); }, 1.35); return true;
    case 'mini': { const t = MV.get(e.b), y = t ? t.g.userData.top || 2 : 2; beam(x, y, z, X(e.tx), .8, Z(e.ty), teamCol(e.a), .12, .24); burst(x, y, z, 0x9fc8ff, 1.2, .18); emit(X(e.tx), .8, Z(e.ty), 'plain', 5, 2, 2, teamCol(e.a)); return true; }
    case 'bump': burst(x, .8, z, 0xffe0a0, 1.6, .2); shake = Math.max(shake, .12); return true;
    case 'ram': {
      const f = Math.atan2(e.dx, e.dy), g = mTank(0), end = () => { emit(g.position.x, .8, g.position.z, 'dark', 8, 3, 2); scatter27(G.seg, g.position.x, .5, g.position.z, 16, 0x8a5a30, 1.8, .7); }; g.scale.setScalar(1.25); g.rotation.y = f; g.position.set(x, 0, z);
      if (e.tw) { const qx = x + e.dx * .95, qz = z + e.dy * .95; burst(qx, 1.2, qz, 0xffe0a0, 4.4, .32); shock(qx, qz, 2.6, 0xffc24a, .5); stompFx27(qx, qz, 1.8); scatter27(G.seg, qx, .7, qz, 22, 0xb98046, 2.6, .9); emit(qx, 1.4, qz, 'earth', 26, 7, 5); doFlash(qx, qz, 0xffd27a, 2); shake = Math.max(shake, .55); }
      addFx(g, e.tw ? .54 : .2, fx => { const k = fx.t / .16, b = (fx.t - .16) / .5, d = e.tw ? k < 1 ? k * .35 : .35 - eo(b) * 1.1 : 0; g.position.set(x + e.dx * d, k < 1 ? 0 : Math.sin(cl(b) * PI) * .5, z + e.dy * d); g.rotation.x = k < 1 ? .1 * k : .1 - eo(b) * .5; }, end); return true; }
    case 'splash': { const t = 1.4; shock(x, z, 2.6, 0x9fe0ff, .45); emit(x, 1, z, 'plain', 22, 5, 7, 0xdff4ff); burst(x, t, z, 0x9fdcff, 3, .3); shake = Math.max(shake, .25); return true; }
  }
  return false;
}
function hurtNum(gx, gy, txt, cls) { const c = camS(), t = towerAt(gx, gy); if (t) float(gx + (cameraPortrait ? 0 : Math.sign(gx - W / 2) * 132), gy + (cameraPortrait ? 118 : 0) * c, txt, cls, '', 3.7, false); else float(gx, gy, txt, cls, '', 4.6); }   // 타워 체력 숫자를 안 가리게 옆으로
function clear() { for (const v of FV44.values()) { if (v.ro) release27(v.ro); release27(v.g); } FV44.clear(); MACH44.clear(); for (const v of HX44) if (v) { if (v.h) release27(v.h); v.b.forEach(b => release27(b.g)); } HX44[0] = HX44[1] = null; for (const t of TG44) t.d.remove(); TG44.clear(); }
return { syncField, syncBody, sx, mach, hurtNum, clear, kit: { tn, toon, BX, CY, SP, TR, GR, heroPos, camS, arc, eo, bk, cl, keep, flameG } };
})();
const syncField44 = Fx44.syncField, syncBody44 = Fx44.syncBody, sxFx44 = Fx44.sx, mkMach44 = Fx44.mach, reset44 = Fx44.clear, towerHurt44 = e => Fx44.hurtNum(e.x, e.y, '-' + NH(e.d), e.s && e.d >= 40 ? 'cr' : '');
const place44 = () => { for (const t of TG44) place(t.d, t.x, t.y, t.z, -50); };
// 눌렀는데 쓸 대상이 없을 때 까닭 (feel.js tryPress)
function askMsg44(s, v, id) {
  const D = SK[id]; if (!D.ask || askAim(s, Game.me, D)) return '';
  if (ASK46.includes(D.kind)) return askMsg46(s, v, id);
  return id === 'rebuild' ? (myTower(s, Game.me).hp > D.cost + 1 ? '우리 타워 옆에서 눌러요' : '타워 체력 부족') : id === 'jam' ? '상대 타워 가까이에서' : '가까이에 붙일 곳이 없어요';
}
