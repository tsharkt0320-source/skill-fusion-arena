// ---------- 시안 79: 몰려오는 떼와 쓸어버리는 장면 ----------
// 규칙은 rules.js의 "몰려오는 떼", 수치는 CFG.wave.mob. 떼(종류 l)는 수십 마리라서 한 덩어리(InstancedMesh)로 그린다: 모양 하나에 걷는 자세 여섯 장을 미리 구워 둔다
// 처치 장면: 맞은 반대쪽으로 날아가며 구르고, 연달아 쓰러뜨린 수가 커지고, 소리가 한 음씩 올라간다. 하얀 번쩍임과 깜박임은 쓰지 않는다
// 체력이 닳은 녀석은 작은 막대가 뜨고, 맞으면 움찔한다. 밖에서 부르는 것: sync79(칸마다) · mk79(보통 몬스터 처치 알림) · sx79(떼 알림) · crowd79 · reset79
const Fx79 = (() => {
if (!T3) return {};
const MAX = 110, FR = 6, LOOK = [['z', .68, 'walk'], ['i', .62, 'walk'], ['x', .66, 'walk']], lookOf = w => w === 25 || w <= 10 ? 0 : w <= 20 ? 1 : 2, hd = { visible: false };
const mat = new T3.MeshLambertMaterial({ color: 0xe6e6e6, vertexColors: true, side: T3.DoubleSide }), shM = new T3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .26, depthWrite: false }), shG = new T3.CircleGeometry(1, 14).rotateX(-PI / 2);
const baked = [], M4 = new T3.Object3D(), C = new T3.Color(); const barG = new T3.PlaneGeometry(1, 1), barM = new T3.MeshBasicMaterial({ transparent: true, depthTest: false }); let set = null, shadow = null, bars = null, look = -1;
// 가까운 꼭짓점을 한 점으로 모으고 납작해진 삼각형을 버린다. 여섯 자세가 같은 짝을 쓴다
function pickT(P, g) {
  const M = new Map(), rep = [], out = []; for (let i = 0; i < P.length / 3; i++) { const key = [0, 1, 2].map(j => Math.round(P[i * 3 + j] / g)).join(); if (!M.has(key)) M.set(key, i); rep.push(M.get(key)); }
  for (let i = 0; i < rep.length; i += 3) { const [a, b, c] = [rep[i], rep[i + 1], rep[i + 2]]; if (a !== b && b !== c && a !== c) out.push([a, i], [b, i + 1], [c, i + 2]); } return out;
}
function thin(P, N, K, L) { const p = P.slice(), n = N.slice(), k = K.slice(); P.length = N.length = K.length = 0; for (const [a, o] of L) for (let j = 0; j < 3; j++) { P.push(p[a * 3 + j]); N.push(n[o * 3 + j]); K.push(k[o * 3 + j]); } }
// 색이 그림에 있는 모델은 세모마다 그림에서 색을 읽는다
const PIC = new Map(); function pic(t) { let q = PIC.get(t); if (!q) { const i = t.image, c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); PIC.set(t, q = { cs: t.colorSpace === T3.SRGBColorSpace ? T3.SRGBColorSpace : T3.LinearSRGBColorSpace, w: i.width, h: i.height, d: x.getImageData(0, 0, i.width, i.height).data }); } return q; }
function tone(q, uv, a, b, c, out) {   // 세모의 세 꼭짓점 색: 이음매가 섞이지 않게 가운데 쪽으로 조금 당겨 읽는다
  const u = (uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3, v = (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3;
  for (const j of [a, b, c]) { const x = Math.min(q.w - 1, Math.max(0, (uv.getX(j) * .6 + u * .4) * q.w | 0)), y = Math.min(q.h - 1, Math.max(0, (uv.getY(j) * .6 + v * .4) * q.h | 0)), i = (y * q.w + x) * 4; C.setRGB(q.d[i] / 255, q.d[i + 1] / 255, q.d[i + 2] / 255, q.cs); out.push(C.r, C.g, C.b); }
}
function bake(k) {   // 걷는 자세 여섯 장
  if (baked[k]) return baked[k]; const [ty, H] = LOOK[k], A = window.mkToonMon?.asset?.(ty); if (!A) return null;
  const root = window.GLTF.SkU.clone(A.scene), mx = new T3.AnimationMixer(root), clip = A.clips.walk, out = []; mx.clipAction(clip).play(); let keepT = null; const a = new T3.Vector3(), b = new T3.Vector3();
  for (let f = 0; f < FR; f++) {
    mx.setTime(clip.duration * f / FR); root.updateMatrixWorld(true); const P = [], N = [], K = [];
    root.traverse(o => {
      if (!o.isMesh || o.name === 'clear' && k !== 1) return; const g = o.geometry, ps = g.attributes.position, ns = g.attributes.normal, cs = g.attributes.color, ix = g.index, n = ix ? ix.count : ps.count, tx = !cs && g.attributes.uv && (o.material.map || o.material.emissiveMap), q = tx?.image?.width ? pic(tx) : null, at = i => ix ? ix.getX(i) : i;
      for (let i = 0; i < n; i++) {
        const j = ix ? ix.getX(i) : i; a.fromBufferAttribute(ps, j); (ns ? b.fromBufferAttribute(ns, j) : b.set(0, 1, 0)).add(a); if (o.isSkinnedMesh) { o.applyBoneTransform(j, a); o.applyBoneTransform(j, b); } a.applyMatrix4(o.matrixWorld); b.applyMatrix4(o.matrixWorld).sub(a).normalize();
        P.push(a.x * H, a.y * H, a.z * H); N.push(b.x, b.y, b.z); if (!q) K.push(cs ? cs.getX(j) : 1, cs ? cs.getY(j) : 1, cs ? cs.getZ(j) : 1); else if (i % 3 === 0) tone(q, g.attributes.uv, j, at(i + 1), at(i + 2), K);
      }
    });
    if (P.length > 9 * 2200) thin(P, N, K, keepT ||= pickT(P, H * .075));   // 삼각형이 많은 모델(새끼 거미 6,566개)은 성기게 줄인다
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); out.push(g);
  }
  return baked[k] = out;
}
function drop() { if (set) for (const m of set) { scene.remove(m); m.dispose(); } for (const m of [shadow, bars]) if (m) { scene.remove(m); m.dispose(); } set = shadow = bars = null; look = -1; }
function ready(k) {
  if (look === k) return true; const G9 = bake(k); if (!G9) return false; drop(); look = k;
  set = G9.map(g => { const m = new T3.InstancedMesh(g, mat, MAX); m.frustumCulled = false; m.count = 0; m.setColorAt(0, C.setHex(0xffffff)); scene.add(m); return m; });
  shadow = new T3.InstancedMesh(shG, shM, MAX); shadow.frustumCulled = false; shadow.count = 0; scene.add(shadow);
  bars = new T3.InstancedMesh(barG, barM, MAX * 2); bars.frustumCulled = false; bars.count = 0; bars.renderOrder = 6; bars.setColorAt(0, C.setHex(0xffffff)); scene.add(bars); return true;
}
// ---- 떼 그리기 ----
const DEAD = [], NOLAB = () => document.createElement('i');
function sync(s, dt) {
  dt = Math.max(0, dt); if (s.mode !== 'wave') { if (set) drop(); return; }
  let any = DEAD.length; for (const m of s.m) if (m.ty === 'l') { any = 1; break; } if (!any && !set) { ui(s, dt); return; }
  const ok = ready(lookOf(s.wave)), n = new Array(FR).fill(0); let sh = 0, nb = 0; const now = performance.now() / 1000;
  const me = HV[Game.me], bar = (x, y, z, w, h, c) => { M4.position.set(x, y, z); M4.quaternion.copy(cam.quaternion); M4.scale.set(w, h, 1); M4.updateMatrix(); bars.setMatrixAt(nb, M4.matrix); bars.setColorAt(nb++, C.setHex(c)); };
  const put = (f, x, y, z, rx, ry, rz, k, c, hot) => { if (!ok || n[f] >= MAX) return; M4.position.set(x, y, z); M4.rotation.set(rx, ry, rz, 'YXZ'); M4.scale.setScalar(k); M4.updateMatrix(); set[f].setMatrixAt(n[f], M4.matrix); set[f].setColorAt(n[f]++, hot ? C.setRGB(c * (1 + .35 * hot), c * (1 - .3 * hot), c * (1 - .35 * hot)) : C.setScalar(c)); };
  for (const m of s.m) {
    if (m.ty !== 'l') continue; let v = MV.get(m.id);
    if (!v) { v = { id: m.id, mob: 1, g: new T3.Group(), lab: NOLAB(), x: m.x, y: m.y, face: 0, u: rnd() * FR, ak: m.ak | 0, hp: m.hp, born: now, c: .86 + rnd() * .22, hop: 0 }; v.g.visible = false; MV.set(m.id, v); }
    v.seen = true; const px = v.x, py = v.y, k = Math.min(1, dt * 12); v.x += (m.x - v.x) * k; v.y += (m.y - v.y) * k; const mv = Math.hypot(v.x - px, v.y - py);
    if (mv > .2) { let d = Math.atan2(v.x - px, v.y - py) - v.face; d = Math.atan2(Math.sin(d), Math.cos(d)); v.face += d * Math.min(1, dt * 9); }
    const ak = m.ak | 0; if (ak !== v.ak) { v.ak = ak; v.hop = 1; } v.hop = Math.max(0, v.hop - dt * 4);
    if (m.hp < v.hp - .5) { v.ht = 1; const dx = me ? v.x - me.x : 0, dy = me ? v.y - me.y : 0, l = Math.hypot(dx, dy) || 1; v.hx = dx / l; v.hz = dy / l; if (l < 260) snd('hit0', { v: .8, gap: 90, x: v.x, y: v.y }); } v.ht = Math.max(0, (v.ht || 0) - dt * 4.5);   // 맞으면 움찔
    v.u = (v.u + mv / U * 5.2 + dt * 1.2) % FR; v.hp = m.hp; v.wx = X(v.x) + (v.hx || 0) * .3 * v.ht; v.wz = Z(v.y) + (v.hz || 0) * .3 * v.ht; v.labY = .9; v.g.position.set(v.wx, 0, v.wz);
    const j = Math.sin(v.hop * PI) * .28, st = m.stun > 0 || (m.f || 0) & 2; put(st ? 0 : v.u | 0, v.wx + Math.sin(v.face) * j, j * .7 + (st ? 0 : Math.abs(Math.sin(v.u / FR * PI * 2)) * .05), v.wz + Math.cos(v.face) * j, 0, v.face, 0, Math.min(1, .3 + (now - v.born) * 4), v.c, v.ht);
    if (ok && m.hp < m.mhp - .5 && nb < MAX * 2 - 1) { const k = Math.max(.04, m.hp / m.mhp), w = .5, rx = cam.matrixWorld.elements; bar(v.wx, .86, v.wz, w + .06, .12, 0x1b1430); bar(v.wx - rx[0] * w * (1 - k) / 2, .86 - rx[1] * w * (1 - k) / 2, v.wz - rx[2] * w * (1 - k) / 2, w * k, .07, 0xff6b5a); }
    if (ok && sh < MAX) { M4.position.set(v.wx, .03, v.wz); M4.rotation.set(0, 0, 0); M4.scale.setScalar(.3); M4.updateMatrix(); shadow.setMatrixAt(sh++, M4.matrix); }
  }
  for (let i = DEAD.length - 1; i >= 0; i--) {   // 날아가며 구른다
    const d = DEAD[i]; d.t += dt; if (d.t > d.T) { DEAD.splice(i, 1); continue; } d.vy -= 17 * dt; d.y += d.vy * dt; if (d.y < .1 && d.vy < 0) { d.y = .1; d.vy *= -.38; d.vx *= .55; d.vz *= .55; d.w *= .6; } d.x += d.vx * dt; d.z += d.vz * dt; d.r += d.w * dt;
    put(d.f, d.x, d.y, d.z, -d.r, d.a, 0, Math.min(1, (d.T - d.t) / .16), .8);
  }
  if (ok) { for (let f = 0; f < FR; f++) { set[f].count = n[f]; set[f].instanceMatrix.needsUpdate = true; if (set[f].instanceColor) set[f].instanceColor.needsUpdate = true; } shadow.count = sh; shadow.instanceMatrix.needsUpdate = true; bars.count = nb; bars.instanceMatrix.needsUpdate = true; bars.instanceColor.needsUpdate = true; }
  ui(s, dt);
}
// ---- 처치: 날려 보내기 + 이어서 센 수 ----
const NOTE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], TIER = [5, 10, 20, 30, 50], TC = ['#fff', '#ffe27a', '#ffc53d', '#ff9a3c', '#ff7a4a', '#ff6a8a'];
let cn = 0, cAt = -9, best = 0, q = [], el = null, tierD = 0; const GAP = 1.3;
// 한꺼번에 수십 마리가 맞으면 대상마다 그리는 빛이 겹쳐 하얗게 탄다: 0.09초에 몇 개까지만 그린다
const FEW = {}; function few(k, n) { const t = performance.now(), f = FEW[k] ||= { t: -1e9, n: 0 }; if (t - f.t > 90 || t < f.t) { f.t = t; f.n = 0; } return ++f.n <= n; }
const crowd = e => Game.s?.mode === 'wave' && (e.k === 'boom' || e.k === 'hm' || e.k === 'sx' && /hit/i.test(e.w || '')) && !few(e.k + (e.w || ''), 3);
function fly(x, z, b) {   // 떼 한 마리가 날아간다
  const h = b >= 0 && HV[b], dx = h ? x - X(h.x) : rnd() - .5, dz = h ? z - Z(h.y) : rnd() - .5, l = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + (rnd() - .5) * .9, v = 5 + rnd() * 4.5;
  if (DEAD.length < 60) DEAD.push({ t: 0, T: .62 + rnd() * .22, x, y: .25, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 4.4 + rnd() * 3.2, a, r: 0, w: 11 + rnd() * 9, f: rnd() * FR | 0 });
  if (few('mk', 4)) stars(x, .5, z, 2, [0xffd166, 0xff9a3c], 4, 3, .4); if (few('mp', 9)) emit(x, .4, z, 'plain', 3, 3.4, 2.6, 0xd98a3a);
}
function mk(e) { if (e.lh && e.b === Game.me) count(X(e.x), Z(e.y)); }
function count(x, z) {   // 내가 이어서 쓰러뜨린 수
  const s = Game.s, now = performance.now() / 1000;
  if (s && s.mode === 'wave') {
    cn = now - cAt > GAP ? 1 : cn + 1; if (cn === 1) tierD = 0; cAt = now; best = Math.max(best, cn); q.push([now, x, z]); while (q.length && q[0][0] < now - .45) q.shift();
    snd('last', { v: 1.5, gap: 34, rate: Math.pow(2, NOTE[Math.min(NOTE.length - 1, (cn - 1) / 2 | 0)] / 12) * .92 });
    if (TIER[tierD] <= cn) {   // 5·10·20·30·50마리: 발밑에서 퍼지는 고리와 묵직한 울림
      tierD++; let mx = 0, mz = 0; for (const p of q) { mx += p[1] / q.length; mz += p[2] / q.length; } shock(mx, mz, 1.6 + tierD * .7, 0xffa13d, .45); shake = Math.max(shake, .16 + tierD * .07); snd('hit2', { v: .5 + tierD * .1, gap: 120 }); if (q.length >= 8) slowMo(.4, .16);
    }
  }
}
function ui(s, dt) {
  if (!el) { el = document.createElement('div'); el.id = 'mk79'; el.innerHTML = '<b></b><i>마리</i>'; labs.after(el); }
  const live = performance.now() / 1000 - cAt < GAP && cn >= 3; if (el.n !== cn && live) { el.n = cn; el.firstChild.textContent = cn; el.style.color = TC[tierD]; el.k = 1.28; }
  el.k = 1 + ((el.k || 1) - 1) * Math.exp(-dt * 11); el.style.transform = `scale(${(el.k * (1 + Math.min(.45, tierD * .1))).toFixed(3)})`; el.classList.toggle('on', live);
}
function ev(e) {
  if (e.k === 'mob') { const s = Game.s; if (e.n) flashText('떼가 몰려와요!', '#ffc53d', (DARKM ? ['북동', '남서'][e.g & 1] : GATE_N[e.g]) + '쪽에서 ' + e.n + '마리'); return true; }
  if (e.k === 'mks') { for (let i = 0; i < e.l.length; i += 2) { const x = X(e.l[i]), z = Z(e.l[i + 1]); fly(x, z, e.b); if (e.b === Game.me) count(x, z); } return true; }
  return false;
}
function reset() { drop(); DEAD.length = 0; cn = 0; cAt = -9; best = 0; q = []; if (el) { el.remove(); el = null; } }
return { sync, mk, ev, crowd, reset, get tri() { return set ? set[0].geometry.attributes.position.count / 3 : 0; }, get n() { return [cn, best, DEAD.length]; } };
})();
const sync79 = Fx79.sync || (() => {}), mk79 = Fx79.mk || (() => {}), sx79 = Fx79.ev || (() => false), reset79 = Fx79.reset || (() => {}), crowd79 = Fx79.crowd || (() => false);
