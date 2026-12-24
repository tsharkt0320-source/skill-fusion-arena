// 보스 협동전 화면 (시안 39 "나", 두 발 용암괴수): 화산 투기장 · 용암괴수 · 공격 예고 · 위쪽 체력 막대 · 카메라.
// 판정은 rules.js의 stepBoss (s.bo). 여기는 그리기만 한다. render.js buildWorld가 BossFx.world를, ui.js frame이 BossFx.frame을, render.js onEv가 BossFx.ev를 부른다
const BossFx = (() => {
  const T = window.THREE, TAU = Math.PI * 2, RED = 0xff2a1c, YEL = 0xffc62e, TEAL = 0x3fe8d0, VIO = 0xb768ff, BLU = 0x5cb0ff, WHT = 0xe8f6ff, ROCK = 0x4a3c48, ROCK2 = 0x382c38, GOLD = 0xd9912f, HOT = 0xff6a1c;
  let grad = null, erT = null, lavaT = null, late = null, lateR = -1, B = null, cur = null, ra = PI / 2, cx = 0, cz = 0, fresh = true, hitT = 0, hitA = '', sayT = 0, introN = -1, restN = 0;
  const numT = [], RV = [], TC = {}, ZG = new Map(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- 모양 도우미 (시안 39에서 옮김) ----
  const toon = c => TC[c] || (TC[c] = new T.MeshToonMaterial({ color: c, gradientMap: grad })), OUT = new T.MeshBasicMaterial({ color: 0x1a0f14, side: T.BackSide });
  function pt(par, geo, col, pos, rot, sc, kind) {   // kind: glow 빛나는 색 그대로 · no 외곽선 없음
    const m = new T.Mesh(geo, kind === 'glow' ? new T.MeshBasicMaterial({ color: col }) : toon(col));
    if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (sc) m.scale.set(...sc);
    if (kind !== 'glow') { m.castShadow = true; if (kind !== 'no') { geo.computeBoundingSphere(); const o = new T.Mesh(geo, OUT); o.scale.setScalar(1 + .05 / geo.boundingSphere.radius); m.add(o); } }
    par.add(m); return m;
  }
  // 움직이지 않는 조각을 한 덩어리로 합친다 (그리는 횟수 줄이기). 툰 재질은 색을 점마다 넣어 모두 하나로, 나머지는 색별로. 합치기 도구를 못 불러왔으면 그대로 둔다
  let toonV = null;
  function bake(g, keep = [], noOut) {
    const merge = window.GLTF && GLTF.merge; if (!merge) return g.children.filter(m => m.isMesh);
    const L = {}, add = (m, mt, geo, sh) => {
      const tn = mt.isMeshToonMaterial, k = tn ? 'toon' : mt.color.getHex() + '|' + mt.side, q = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m);
      if (tn) { if (!q.attributes.color) { const n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) mt.color.toArray(a, i * 3); q.setAttribute('color', new T.BufferAttribute(a, 3)); } toonV = toonV || new T.MeshToonMaterial({ vertexColors: true, gradientMap: grad }); }
      (L[k] = L[k] || { mt: tn ? toonV : mt, gs: [], sh }).gs.push(q);
    };
    for (const m of g.children.slice()) {
      if (!m.isMesh || m.isInstancedMesh || keep.includes(m) || m.material.map || m.material.transparent) continue;
      m.updateMatrix(); add(m.matrix, m.material, m.geometry, m.castShadow);
      for (const o of m.children) if (!noOut) { o.updateMatrix(); add(m.matrix.clone().multiply(o.matrix), o.material, o.geometry, false); }
      g.remove(m);
    }
    return Object.values(L).map(l => { const m = new T.Mesh(merge(l.gs), l.mt); m.castShadow = l.sh; g.add(m); return m; });
  }
  // 투기장 장식처럼 통째로 안 움직이는 묶음: 안쪽 조각까지 모두 꺼내 합친다
  function bakeAll(g) {
    g.updateMatrixWorld(true); const all = []; g.traverse(m => { if (m.isMesh) all.push([m, m.matrixWorld.clone()]); }); g.clear();
    for (const [m, w] of all) { m.clear(); w.decompose(m.position, m.quaternion, m.scale); g.add(m); }
    bake(g);
  }
  const sph = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), rock = r => new T.IcosahedronGeometry(r, 1), cone = (r, h, n = 6) => new T.ConeGeometry(r, h, n), bx = (a, b, c) => new T.BoxGeometry(a, b, c), cyl = (a, b, h, n = 10) => new T.CylinderGeometry(a, b, h, n);
  const grp = (par, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); par.add(g); return g; };
  let sd = 5; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  function tex(s, fn, rep) { const c = document.createElement('canvas'); c.width = c.height = s; fn(c.getContext('2d'), s); const t = new T.CanvasTexture(c); t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } return t; }

  // ---- 사자 얼굴 (석상과 보스가 같이 쓴다) ----
  function lion(g, gold, mane1, mane2, eye, mane3) {
    const h = { mane: [], eyes: [] };
    for (const [n, r, len, w, c, z] of [[15, 1.02, 1.5, .44, mane3 || mane2, -.62], [14, .98, 1.12, .4, mane1, -.3], [12, .84, .74, .32, mane2, .02]]) {
      const lay = grp(g);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + (z > 0 ? .26 : z < -.5 ? .2 : 0), k = Math.sin(a) < -.6 ? .8 : 1, m = pt(lay, cone(w, len * k, 5), c, [Math.cos(a) * (r + len * .18), Math.sin(a) * (r + len * .18), z], [0, 0, a - PI / 2], [1, 1, .7]);
        if (mane3 && z < 0) m.material = new T.MeshBasicMaterial({ color: c });
      }
      h.mane.push({ g: lay, c: mane3 && z < 0 ? c : 0, m: bake(lay, [], !mane3)[0] });
    }
    pt(g, rock(.98), mane2, [0, 0, -.28]);
    pt(g, sph(.8, 12, 9), gold, [0, .05, .2], null, [1, 1, .8]);
    for (const s of [-1, 1]) {
      pt(g, sph(.26, 8, 6), gold, [s * .72, .8, .12]);
      pt(g, bx(.5, .13, .16), gold, [s * .34, .42, .72], [0, 0, s * .36]);
      pt(g, sph(.2, 8, 6), 0x241418, [s * .33, .15, .74], null, [1.35, .85, .6], 'no'); h.eyes.push(pt(g, sph(.12, 8, 6), eye, [s * .33, .15, .87], [0, 0, s * .3], [1.5, .85, .5], 'glow'));
      pt(g, sph(.29, 10, 8), 0xf0c070, [s * .2, -.26, .93]);
    }
    pt(g, bx(.3, .66, .4), gold, [0, .08, .86], [-.25, 0, 0]);
    pt(g, sph(.17, 8, 6), 0x2a1a1c, [0, -.1, 1.2], null, [1.4, .8, .8]);
    h.jaw = grp(g, 0, -.36, .5); pt(h.jaw, bx(.56, .2, .55), gold, [0, -.12, .16]); pt(h.jaw, cone(.17, .42, 5), mane2, [0, -.36, .3], [PI, 0, 0]);
    const mo = h.mouth = pt(g, bx(.46, .1, .4), HOT, [0, -.4, .66], null, null, 'glow');
    for (const s of [-1, 1]) pt(g, cone(.06, .2, 5), 0xfff3dc, [s * .17, -.46, 1.0], [PI, 0, 0]);
    bake(h.jaw, [], !mane3); bake(g, [...h.eyes, mo], !mane3);
    return h;
  }
  // ---- 두 발 용암괴수: 앞 = +z ----
  const cracks = (g, l) => l.forEach(([p, r, s]) => pt(g, bx(.07, .5, .05), 0xff8a2a, p, r, s, 'glow'));
  function paw(par, x, y, z, up, sc) {   // 어깨에서 돌리는 앞발
    const a = grp(par, x, y, z);
    pt(a, rock(.62 * sc), ROCK, [0, 0, 0]); pt(a, cyl(.4 * sc, .5 * sc, up, 8), ROCK, [0, -up / 2, .12]); pt(a, new T.TorusGeometry(.48 * sc, .1, 6, 14), GOLD, [0, -up * .72, .12], [PI / 2, 0, 0]);
    pt(a, rock(.62 * sc), ROCK2, [0, -up, .35], null, [1.1, .75, 1.25]);
    for (const k of [-1, 0, 1]) pt(a, cone(.12 * sc, .42 * sc, 5), GOLD, [k * .32 * sc, -up - .12, 1.05 * sc], [PI / 2 + .25, 0, 0]);
    cracks(a, [[[.12, -up * .4, .55 * sc], [0, 0, .5]], [[-.12, -up * .55, .57 * sc], [0, 0, -.6], [1, .6, 1]]]);
    bake(a); return a;
  }
  function mkBoss() {
    const g = new T.Group(), b = grp(g), o = { g, b };
    for (const s of [-1, 1]) { pt(b, cyl(.45, .55, 1.3, 8), ROCK2, [s * .62, .7, 0]); pt(b, rock(.6), ROCK, [s * .65, .22, .25], null, [1, .6, 1.4]); pt(b, cone(.42, .8, 6), GOLD, [s * 1.45, 3.45, -.05], [0, 0, -s * .7]); }
    pt(b, cyl(1.25, .82, 1.9, 9), ROCK, [0, 2.25, 0], null, [1, 1, .75]); pt(b, new T.TorusGeometry(.86, .16, 6, 18), GOLD, [0, 1.42, 0], [PI / 2, 0, 0], [1, .8, 1]); pt(b, sph(.3, 8, 6), HOT, [0, 1.42, .72], null, null, 'glow');
    pt(b, cyl(.95, 1.75, 3, 12), 0x8a1f26, [0, 1.75, -.62], [.16, 0, 0], [1, 1, .22]);
    cracks(b, [[[.4, 2.5, .88], [0, 0, .5]], [[-.35, 2.2, .82], [0, 0, -.6]], [[.1, 2, .78], [0, 0, 1.1]]]);
    o.L = paw(b, 1.55, 3, .05, 1.6, 1.12); o.R = paw(b, -1.55, 3, .05, 1.6, 1.12);
    o.head = grp(b, 0, 3.85, .3); o.head.scale.setScalar(.98);
    const c = grp(o.head, 0, 1.15, .05); pt(c, cyl(.62, .56, .32, 10), 0xffcf4a); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pt(c, cone(.15, .5, 4), 0xffcf4a, [Math.cos(a) * .54, .34, Math.sin(a) * .54]); } pt(c, sph(.13, 8, 6), 0xff3a3a, [0, .02, .6], null, null, 'glow'); bake(c);
    o.f = lion(o.head, GOLD, 0xff9a2a, ROCK2, 0xfff6a0, 0xe0481a); o.hy = o.head.position.y;
    bake(b);
    // 불갑옷: 몸 둘레를 도는 청록 조각과 얇은 막 (디스펠로 벗긴다)
    const ar = o.armor = grp(g, 0, 2.2, 0), am = new T.MeshBasicMaterial({ color: TEAL }), ag = new T.OctahedronGeometry(.42, 0);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, m = new T.Mesh(ag, am); m.position.set(Math.cos(a) * 2.7, Math.sin(a * 3) * .4, Math.sin(a) * 2.7); m.scale.set(.8, 1.5, .3); m.rotation.y = -a + PI / 2; ar.add(m); }
    bake(ar); const dome = new T.Mesh(sph(2.75, 20, 12), new T.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: .2, depthWrite: false })); ar.add(dome); ar.visible = false; o.armS = 0;
    return o;
  }

  // ---- 화산 투기장 (buildWorld가 부른다) ----
  let sky0 = null, hemi = null;
  function sky(on) {   // 하늘·안개·빛 색: 보스전에서만 붉은 저녁으로
    hemi = hemi || scene.children.find(o => o.isHemisphereLight);
    if (!sky0) sky0 = [scene.background.getHex(), scene.fog.near, scene.fog.far, hemi.color.getHex(), hemi.groundColor.getHex(), hemi.intensity, sun.color.getHex(), sun.intensity];
    const v = on ? [0x35171c, 34, 62, 0xffe6d8, 0x6a2c24, .62 * LK, 0xffdcb4, .74 * LK] : sky0;
    scene.background.setHex(v[0]); scene.fog.color.setHex(v[0]); scene.fog.near = v[1]; scene.fog.far = v[2];
    hemi.color.setHex(v[3]); hemi.groundColor.setHex(v[4]); hemi.intensity = v[5]; sun.color.setHex(v[6]); sun.intensity = v[7];
  }
  let arena = null;   // 한 번 지으면 다시 쓴다
  function build() {
    grad = new T.DataTexture(new Uint8Array([122, 122, 122, 255, 196, 196, 196, 255, 255, 255, 255, 255]), 3, 1); grad.needsUpdate = true;
    const g0 = new T.Group(), g = grp(g0), RA = CFG.boss.r / U; sd = 5;   // g = 예전 경기장 (새 모델을 다 받으면 뺀다)
    lavaT = tex(256, (x, s) => {
      x.fillStyle = '#e8420f'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? '#c22a0a88' : '#ff7a1a88'; const px = rn() * s, py = rn() * s, r = 12 + rn() * 26; for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { x.beginPath(); x.ellipse(px + ox, py + oy, r, r * .6, 1, 0, TAU); x.fill(); } }
      x.strokeStyle = '#ffd24a'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { let px = rn() * s, py = rn() * s; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) x.lineTo(px += rn() * 50 - 25, py += rn() * 50 - 25); x.stroke(); }
    }, 9);
    const fl = tex(1024, (x, s) => {
      const c = s / 2; x.fillStyle = '#7d6468'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 9; i++) { const r0 = i * c / 9, n = 6 + i * 6; for (let k = 0; k < n; k++) { const a = (k + (i % 2) * .5) / n * TAU, v = 112 + rn() * 20 | 0; x.fillStyle = `rgb(${v},${v - 14},${v - 6})`; x.beginPath(); x.arc(c, c, r0 + c / 9, a, a + TAU / n); x.arc(c, c, r0, a + TAU / n, a, true); x.fill(); x.strokeStyle = '#4c383e'; x.lineWidth = 2; x.stroke(); } }
      for (const k of [.24, .5, .75, .97]) { x.strokeStyle = '#5a3a26'; x.lineWidth = 11; x.beginPath(); x.arc(c, c, c * k, 0, TAU); x.stroke(); x.strokeStyle = '#c98f45'; x.lineWidth = 6; x.stroke(); }
    });
    const f = new T.Mesh(new T.CircleGeometry(RA + .5, 72), new T.MeshLambertMaterial({ map: fl, color: 0xd6cbd6 })); f.rotation.x = -PI / 2; f.receiveShadow = true; g.add(f);
    const lv = new T.Mesh(new T.CircleGeometry(48, 48), new T.MeshBasicMaterial({ map: lavaT })); lv.rotation.x = -PI / 2; lv.position.y = -.35; g.add(lv);
    const RW = RA + 2.1, n = 44, wall = new T.InstancedMesh(bx(1.75, .95, .9), toon(0x4a3f4c), n), cap = new T.InstancedMesh(bx(.62, 1.25, 1.05), toon(0xb87f38), n / 2), M = new T.Object3D();
    for (let i = 0; i < n; i++) { const a = i / n * TAU; M.position.set(Math.cos(a) * RW, .1, Math.sin(a) * RW); M.rotation.y = PI / 2 - a; M.updateMatrix(); wall.setMatrixAt(i, M.matrix); if (i % 2) cap.setMatrixAt(i >> 1, M.matrix); }
    const rk = new T.InstancedMesh(new T.CylinderGeometry(.7, 1.1, 2.4, 6), toon(0x3a2d38), 90);
    for (let i = 0; i < 90; i++) { const a = rn() * TAU, r = RW + 3 + rn() * 15; M.position.set(Math.cos(a) * r, rn() * .9 - .5, Math.sin(a) * r); M.rotation.set(0, rn() * 6, 0); M.scale.setScalar(.7 + rn() * 1.2); M.updateMatrix(); rk.setMatrixAt(i, M.matrix); }
    wall.castShadow = true; for (const m of [wall, cap, rk]) { m.frustumCulled = false; g.add(m); }
    const deco = new T.Group();
    for (const a of [-2.25, -.9, .9, 2.25]) { const b = grp(deco, Math.cos(a) * RW, 0, Math.sin(a) * RW); b.rotation.y = -PI / 2 - a; for (const s of [-1, 1]) pt(b, cyl(.16, .2, 3.4, 6), 0xb87f38, [s, 1.4, 0]); pt(b, bx(1.7, 1.9, .06), 0xb8242a, [0, 1.9, 0]); pt(b, sph(.36, 10, 6), 0xffc04a, [0, 2, .06], null, [1, 1, .2]); }
    for (const a of [0, PI / 2, PI, -PI / 2]) { const b = grp(deco, Math.cos(a) * RW, .9, Math.sin(a) * RW); b.rotation.y = -PI / 2 - a; b.scale.setScalar(.62); lion(b, 0xb87f38, 0x8a5a26, 0x8a5a26, 0xffd98a); }
    bakeAll(deco); g.add(deco);
    let ar = null; BossMap.ready(() => { g0.remove(g); if (ar) g0.remove(ar); g0.add(ar = BossMap.arena()); });
    return rest(g0);
  }
  function rest(g) {
    B = mkBoss(); g.add(B.g); Lion.attach(B);
    // 10분 뒤 안쪽으로 차오르는 용암
    late = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ map: lavaT })); late.rotation.x = -PI / 2; late.position.y = .03; late.visible = false; g.add(late);
    // 쓰러진 친구 둘레의 살리기 고리 (서 있을 자리 + 차오르는 진행)
    for (let i = 0; i < 2; i++) { const q = grp(g), base = new T.Mesh(new T.RingGeometry(CFG.boss.rev.r / U - .1, CFG.boss.rev.r / U, 40), new T.MeshBasicMaterial({ color: 0xd8ffd0, transparent: true, opacity: .8, depthWrite: false })), arc = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0x7dfc6a, transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide })); base.rotation.x = arc.rotation.x = -PI / 2; base.position.y = .09; arc.position.y = .1; q.add(base, arc); q.visible = false; RV.push({ g: q, arc, k: -1 }); }
    B.g.traverse(o => { if (o.isMesh && o.material !== OUT && !o.material.isMeshToonMaterial) o.castShadow = false; });   // 빛나는 조각은 그림자를 안 만든다
    return g;
  }
  function world(on, par) { if (on || sky0) sky(on); if (on) { arena = arena || build(); par.add(arena); } }

  // ---- 바닥 예고: 흰 테두리 + 색 + 안에서 차오름. 빨강 = 피한다(꽉 찬 바닥), 노랑 = 막는다(두꺼운 테두리 + 방패) ----
  function flat(z, geo, c, o, y) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = y * 100; z.g.add(m); return m; }
  const shieldG = () => { const sh = new T.Shape(); sh.moveTo(0, .55); sh.lineTo(.45, .36); sh.lineTo(.42, -.12); sh.quadraticCurveTo(.3, -.42, 0, -.6); sh.quadraticCurveTo(-.3, -.42, -.42, -.12); sh.lineTo(-.45, .36); return new T.ShapeGeometry(sh); };
  const glow = (g, geo, c, o = 1) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, side: T.DoubleSide, depthWrite: o === 1 })); g.add(m); return m; };
  // 시안 43의 공격 그림. 보라 = 이동기로 넘긴다, 흰색 = 멈춘다
  function addZone2(z, v, r) {
    const L0 = CFG.boss.r / U, a0 = Math.atan2(z.dy, z.dx), alive = [0, 1].filter(i => Game.s.p[i].hp > 0);
    if (z.k === 'bRoar') {
      const a = -a0 - PI / 2; flat(v, new T.CircleGeometry(L0, 48, a, PI), RED, .42, .06); v.fill = flat(v, new T.CircleGeometry(L0, 48, a, PI), 0xff1408, .5, .07);
      flat(v, new T.RingGeometry(L0 - .1, L0 + .05, 48, 1, a, PI), 0xffffff, 1, .08); flat(v, new T.PlaneGeometry(L0 * 2, .18), 0xffffff, 1, .08).rotation.z = a;
    } else if (z.k === 'bSafe') {   // 원 두 개를 뺀 바닥 전체
      const cs = [[z.x, z.y], [z.dx, z.dy]].filter((c, i, l) => !i || c[0] !== l[0][0] || c[1] !== l[0][1]).map(c => [X(c[0]), Z(c[1])]), sh = new T.Shape(); sh.absarc(0, 0, L0 + .3, 0, TAU);
      for (const c of cs) { const h = new T.Path(); h.absarc(c[0], -c[1], r, 0, TAU, true); sh.holes.push(h); }
      flat(v, new T.ShapeGeometry(sh, 40), RED, .4, .06); v.sea = flat(v, new T.ShapeGeometry(sh, 40), 0xff3a08, 0, .07); v.bm = [];
      for (const c of cs) { const q = { g: grp(v.g, c[0], 0, c[1]) }; flat(q, new T.CircleGeometry(r, 40), YEL, .3, .06); flat(q, new T.RingGeometry(r - .24, r + .08, 48), YEL, 1, .08); flat(q, new T.RingGeometry(r + .08, r + .18, 48), 0x3a2408, .9, .075); const b = glow(q.g, new T.CylinderGeometry(r, r, 2.2, 40, 1, true), YEL, .16); b.position.y = 1.1; v.bm.push(b); }
    } else if (z.k === 'bOut') {   // 안팎 치기의 바깥: 안쪽 원만 안전
      flat(v, new T.RingGeometry(r, L0 + .1, 64), RED, .42, .06); v.sea = flat(v, new T.RingGeometry(r, L0 + .1, 64), 0xff1408, 0, .07); v.bm = []; flat(v, new T.RingGeometry(r - .07, r + .08, 64), 0xffffff, 1, .08);
    } else if (z.k === 'bQuake') {
      v.pre = [.28, .52, .76, 1].map(k => flat(v, new T.RingGeometry(L0 * k - .1, L0 * k + .1, 64), VIO, .8, .08)); flat(v, new T.CircleGeometry(L0, 48), VIO, .2, .06);
      v.q = [glow(v.g, new T.CylinderGeometry(1, 1, 1, 72, 1, true), VIO, .8), glow(v.g, new T.CylinderGeometry(1, 1, 1, 72, 1, true), 0xf3dcff, .95)];
    } else if (z.k === 'bSpin') {
      v.arm = grp(v.g); v.fire = []; const dir = z.w & 1 ? 1 : -1, wd = CFG.boss.spin.w / U;
      for (const s of z.w & 2 ? [0] : [0, PI]) { const h = { g: grp(v.arm) }; h.g.rotation.y = s; flat(h, new T.PlaneGeometry(L0, wd).translate(L0 / 2, 0, 0), RED, .5, .06); for (const e of [-1, 1]) flat(h, new T.PlaneGeometry(L0, .12).translate(L0 / 2, e * wd / 2, 0), 0xffffff, 1, .08);
        if (BossMap.on) { const m = BossMap.wall(); h.g.add(m); (v.wv = v.wv || []).push({ m, dir }); } else { const f = glow(h.g, bx(L0 - 1.2, .9, wd * .7), HOT), g = glow(h.g, bx(L0 - 1.2, .45, wd * .78), 0xffd45a); f.position.set(L0 / 2 + .6, .6, 0); g.position.copy(f.position); v.fire.push(f, g); }
        for (const R1 of [4.2, 7.4]) { flat(h, new T.RingGeometry(R1 - .16, R1 + .16, 24, 1, dir > 0 ? -1.05 : .25, .8), 0xffffff, .95, .09); const e = -1.05 * dir, t = flat(h, new T.CircleGeometry(.5, 3), 0xffffff, .95, .09); t.position.set(Math.cos(e) * R1, .09, -Math.sin(e) * R1); t.rotation.z = e - dir * PI / 2; } }   // 도는 쪽 화살표
    } else if (z.k === 'bFreeze') {
      v.eye = grp(v.g, 0, 2.5, 3.1); const o = glow(v.eye, new T.CircleGeometry(1.25, 32), 0x1c2a3a), w = v.lid = glow(v.eye, new T.CircleGeometry(1.08, 32), 0xffffff), p = v.pu = glow(v.eye, new T.CircleGeometry(.42, 24), 0x1a7be0); o.scale.y = .72; w.position.z = .06; p.position.z = .12;
      v.dk = flat(v, new T.CircleGeometry(L0, 48), 0xbfe6ff, .12, .06); v.pc = alive.map(i => ({ i, g: grp(v.g) })); for (const q of v.pc) q.ring = flat(q, new T.RingGeometry(.92, 1.08, 40), WHT, 1, .1);
    } else if (z.k === 'bAsh') {   // 잿빛 폭풍: 바깥에서 보스 쪽으로 재를 빨아들인 뒤 한꺼번에 내뿜는다
      flat(v, new T.CircleGeometry(L0, 48), BLU, .16, .06); v.ash = [0, .33, .66].map(k => ({ k, m: flat(v, new T.RingGeometry(.93, 1, 64), BLU, .9, .08) }));
      flat(v, new T.RingGeometry(L0 - .12, L0 + .06, 64), 0xffffff, .9, .08); v.cl = []; for (let i = 0; i < 26; i++) { const c = new T.Mesh(new T.IcosahedronGeometry(.2 + (i % 4) * .07, 0), new T.MeshBasicMaterial({ color: [0x3b424e, 0x59606e, 0x8d97a8, 0x4a515e][i % 4] })); v.g.add(c); v.cl.push({ c, a: i * 2.4, h: .4 + (i * .37) % 3.4 }); }
    } else if (z.k === 'bPull') {   // 끌어당기는 용암: 보스 둘레가 끓어오르고, 바깥에서 안으로 빨려 드는 줄무늬
      const r1 = CFG.boss.pull.r / U; v.pl = { ring: flat(v, new T.RingGeometry(r1 - .1, r1 + .12, 56), 0xffffff, 1, .09), base: flat(v, new T.CircleGeometry(r1, 48), RED, .42, .06), fill: flat(v, new T.CircleGeometry(r1, 48), 0xff5a0a, .1, .075), bub: [], ar: [] };
      for (let i = 0; i < 22; i++) { const a = i * 2.4, q = 1.7 + (i * .61 % 1) * (r1 - 2), m = glow(v.g, sph(.34, 8, 6), i % 3 ? 0xff7a1c : 0xffd45a, .95); m.position.set(Math.cos(a) * q, 0, Math.sin(a) * q); v.pl.bub.push({ m, p: i * .37 }); }
      for (let i = 0; i < 24; i++) { const h = grp(v.g); h.rotation.y = i * TAU / 12 + (i > 11 ? TAU / 24 : 0); const sh = new T.Shape(); sh.moveTo(-.55, 0); sh.lineTo(.35, .5); sh.lineTo(.05, 0); sh.lineTo(.35, -.5); const m = flat({ g: h }, new T.ShapeGeometry(sh), 0xffb060, .9, .085); v.pl.ar.push({ m, k: (i > 11 ? .5 : 0) }); }
    } else if (z.k === 'bErupt') {   // 영웅 발밑의 작은 용암: 부글거리다 솟는다
      erT = erT || tex(128, (x, s) => { const c = s / 2; x.fillStyle = 'rgba(255,42,20,.6)'; x.beginPath(); x.arc(c, c, c - 3, 0, TAU); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(c, c, c - 5, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,170,60,.9)'; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = c * (.15 + i * .075); x.beginPath(); x.arc(c + Math.cos(a) * q, c + Math.sin(a) * q, 4 + i % 3 * 2, 0, TAU); x.fill(); } });
      const e = flat(v, new T.PlaneGeometry(r * 2.12, r * 2.12), 0xffffff, 1, .1); e.material.map = erT; v.fill = flat(v, new T.CircleGeometry(r * .95, 24), 0xff7a1a, .75, .11);   // 한꺼번에 스무 개까지 나와서 그림 두 장으로 끝낸다
    } else if (z.k === 'bDisp') {   // 보스의 디스펠: 안티를 켠 사람 쪽으로 넓은 청록 물결
      v.dz = grp(v.g); v.dz.rotation.y = -a0; const h = { g: v.dz }, wd = CFG.boss.disp.w / U; flat(h, new T.PlaneGeometry(L0, wd).translate(L0 / 2, 0, 0), TEAL, .3, .065); v.df = flat(h, new T.PlaneGeometry(L0, wd).translate(L0 / 2, 0, 0), TEAL, .4, .07);
      for (const e of [-1, 1]) flat(h, new T.PlaneGeometry(L0, .12).translate(L0 / 2, e * wd / 2, 0), 0xffffff, 1, .08); v.dw = glow(v.dz, new T.TorusGeometry(.8, .13, 6, 24), 0xc8fff6, .95); v.dw.rotation.y = PI / 2; v.dw.scale.set(wd / 1.7, 1.5, 1); v.dw.position.y = .5; v.dw2 = v.dw.clone(); v.dw2.material = v.dw.material.clone(); v.dw2.material.color.set(TEAL); v.dw2.scale.y = 1; v.dz.add(v.dw2);
    } else if (z.k === 'bChain') {   // 용암 사슬: 발밑 고리가 조여 온다
      flat(v, new T.CircleGeometry(L0, 48), BLU, .1, .055); v.pc = alive.map(i => ({ i, g: grp(v.g) }));
      for (const q of v.pc) { flat(q, new T.CircleGeometry(1.2, 32), BLU, .35, .07); q.ring = flat(q, new T.RingGeometry(.9, 1.12, 40), BLU, 1, .1); flat(q, new T.RingGeometry(1.2, 1.32, 40), 0xffffff, 1, .09); q.st = [0, 1, 2, 3].map(k => { const a = k * PI / 2 + PI / 4, m = glow(q.g, new T.ConeGeometry(.2, .9, 5), 0xffb060); m.position.set(Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5); return m; }); }
    } else if (z.k === 'bTide') {   // 용암 해일: 빈틈 길을 먼저 보여 주고, 벽 두 토막이 끝에서 끝까지 밀려온다
      v.td = grp(v.g); v.td.rotation.y = -a0; const h = { g: v.td }, w = z.w / U; flat(v, new T.CircleGeometry(L0, 48), RED, .26, .055);
      const len = 2 * Math.sqrt(Math.max(1, L0 * L0 - w * w)); flat(h, new T.PlaneGeometry(len, r * 2), 0x2b1c22, .72, .06).position.z = w; for (const e of [-1, 1]) flat(h, new T.PlaneGeometry(len, .2), YEL, 1, .08).position.z = w + e * r;
      v.ta = []; for (let i = 0; i < 9; i++) { const sh = new T.Shape(); sh.moveTo(.6, 0); sh.lineTo(-.35, .6); sh.lineTo(-.05, 0); sh.lineTo(-.35, -.6); const m = flat(h, new T.ShapeGeometry(sh), 0xffd9a0, .9, .085); m.position.z = [-6, 0, 6][i % 3]; v.ta.push({ m, k: (i / 3 | 0) / 3 }); }
      v.tw = [-1, 1].map(e => { const q = grp(v.td); q.rotation.y = -e * PI / 2; let m; if (BossMap.on) m = BossMap.tide(); else { m = glow(q, bx(10, 1.4, .8), HOT); m.position.set(5, .7, 0); } const s = grp(q); s.add(m); return { e, q, s }; });
    } else if (z.k === 'bSeed') {   // 불씨: 노란 원 안의 작은 불덩이. 밟으면 꺼진다
      flat(v, new T.CircleGeometry(r, 32), YEL, .3, .06); flat(v, new T.RingGeometry(r - .2, r + .06, 40), YEL, 1, .08); flat(v, new T.RingGeometry(r + .06, r + .16, 40), 0x3a2408, .9, .075); v.sr = flat(v, new T.RingGeometry(.94, 1, 40), 0xffffff, .95, .085);
      const b = glow(v.g, new T.CylinderGeometry(r * .8, r * .8, 3.2, 28, 1, true), YEL, .15); b.position.y = 1.6; v.sb = glow(v.g, new T.IcosahedronGeometry(.42, 0), 0xff5a14); v.sc = glow(v.g, new T.IcosahedronGeometry(.27, 0), 0xffe07a); v.sb.position.y = v.sc.position.y = .7;
    } else if (z.k === 'bCover') {   // 바위 뒤에 숨기: 바위 두 개가 떨어지고, 그 뒤 그늘만 안전하다
      const D = CFG.boss.cover, w = D.w / U, cs = [[z.x, z.y], [z.dx, z.dy]].filter((c, i, l) => !i || c[0] !== l[0][0] || c[1] !== l[0][1]).map(c => [X(c[0]), Z(c[1])]), sh = new T.Shape(); sh.absarc(0, 0, L0 + .1, 0, TAU);
      for (const [cx0, cz0] of cs) { const n = Math.hypot(cx0, cz0) + D.rr / U * .6, ux = Math.cos(Math.atan2(cz0, cx0)), uz = Math.sin(Math.atan2(cz0, cx0)), far = Math.sqrt(L0 * L0 - w * w) - .05, P = (d, e) => [ux * d - uz * e * w, -(uz * d + ux * e * w)], h = new T.Path(), q = [P(n, -1), P(n, 1), P(far, 1), P(far, -1)]; h.moveTo(...q[0]); for (const c of q.slice(1)) h.lineTo(...c); h.closePath(); sh.holes.push(h);
        const g = grp(v.g); g.rotation.y = -Math.atan2(cz0, cx0); const o = { g }, L1 = far - n; flat(o, new T.PlaneGeometry(L1, w * 2), 0x1d2440, .5, .06).position.x = n + L1 / 2; for (const e of [-1, 1]) flat(o, new T.PlaneGeometry(L1, .16), YEL, 1, .085).position.set(n + L1 / 2, .085, e * w);
      }
      flat(v, new T.ShapeGeometry(sh, 40), RED, .38, .055); v.sea = flat(v, new T.ShapeGeometry(sh, 40), 0xff3a08, 0, .07); v.bm = [];
    } else if (z.k === 'bRock') {   // 떨어지는 바위: 빨간 원으로 자리를 알리고, 떨어지면 길을 막는 바위로 남는다
      v.wn = [flat(v, new T.CircleGeometry(r, 36), RED, .34, .06), flat(v, new T.RingGeometry(r - .14, r + .05, 40), RED, 1, .08), flat(v, new T.CircleGeometry(z.w / U, 32), 0x14090c, .3, .07)]; v.sr = flat(v, new T.RingGeometry(.94, 1, 40), 0xffffff, .95, .085); v.sr.userData.k = 1;
      const k = v.rk = grp(v.g), q = z.w / U / 1.45; k.scale.setScalar(q); k.rotation.y = z.id * 1.7; for (const [a, b, c, s] of [[0, 1, 0, 1.3], [.78, .5, .42, .8], [-.78, .55, -.35, .85], [.1, 2.05, .1, .75], [-.35, .45, .8, .7], [.4, .5, -.8, .72]]) pt(k, new T.DodecahedronGeometry(s, 0), c ? 0x5b4b55 : 0x6f5d68, [a, b, c], [a * 2, c * 5, b]); for (const [a, b, c, s] of [[.5, 1.1, 1.12, .5], [-.35, .9, 1.25, -.6], [.1, 1.9, .8, .2]]) glow(k, bx(.09, .85, .12), HOT).position.set(a, b, c), k.children[k.children.length - 1].rotation.z = s;
    } else if (z.k === 'bMemo') {   // 순서 외우기: 세 조각이 차례로 번쩍인다. 숫자는 번쩍일 때만 보인다
      const no = n => numT[n] = numT[n] || tex(128, (x, s) => { x.clearRect(0, 0, s, s); x.font = '900 104px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#3a0d08'; x.strokeText(n + 1, s / 2, s / 2 + 6); x.fillStyle = '#fff'; x.fillText(n + 1, s / 2, s / 2 + 6); }), Q = TAU / 8; for (let n = 0; n < CFG.boss.memo.n; n++) no(n);
      v.mm = [...Array(8).keys()].map(i => { const a = -a0 - (i + 1) * Q, m = a + Q / 2, f = flat(v, new T.CircleGeometry(L0, 12, a, Q), RED, .1, .06), t = flat(v, new T.PlaneGeometry(2.3, 2.3), 0xffffff, 1, .1); t.material.map = numT[0]; t.position.set(Math.cos(m) * 6, .1, -Math.sin(m) * 6); t.material.depthTest = false; t.renderOrder = 22; flat(v, new T.PlaneGeometry(L0, .13).translate(L0 / 2, 0, 0), 0xffffff, .9, .08).rotation.z = a; return { f, t, i }; });
    } else if (z.k === 'bCord') {   // 불 사슬: 보스와 묶인 사람을 잇는 불타는 줄. 친구가 지나가면 끊긴다
      v.cd = grp(v.g); const h = { g: v.cd }; v.cb = flat(h, new T.PlaneGeometry(1, 1.5).translate(.5, 0, 0), YEL, .5, .07); v.ce = [-1, 1].map(e => { const m = flat(h, new T.PlaneGeometry(1, .12).translate(.5, 0, 0), 0xffffff, .95, .08); m.position.z = e * .75; return m; });
      const lk = new T.TorusGeometry(.3, .1, 5, 10); v.cl2 = []; for (let i = 0; i < 16; i++) v.cl2.push(glow(v.cd, lk, i % 2 ? 0xff8a2a : 0xffd45a)); v.pc = [{ i: z.w, g: grp(v.g) }]; flat(v.pc[0], new T.RingGeometry(1.05, 1.25, 40), YEL, 1, .09);
    } else {   // 흩어지기 · 심판의 불: 영웅을 따라다닌다
      v.pc = alive.map(i => ({ i, g: grp(v.g) }));
      for (const q of v.pc) if (z.k === 'bSpread') {
        flat(q, new T.CircleGeometry(r, 40), RED, .34, .06); q.fill = flat(q, new T.CircleGeometry(r, 40), 0xff1408, .45, .07); flat(q, new T.RingGeometry(r - .08, r + .07, 48), 0xffffff, 1, .08);
        for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, t = flat(q, new T.CircleGeometry(.42, 3), 0xffffff, .95, .09); t.position.set(Math.cos(a) * r * .72, .09, -Math.sin(a) * r * .72); t.rotation.z = a; }
        glow(q.g, sph(.34, 10, 8), 0x2a1a1c).position.y = 4.2; q.b = glow(q.g, sph(.15, 8, 6), 0xffd45a); q.b.position.set(.1, 4.6, 0);
      } else {
        flat(q, new T.RingGeometry(.74, 1.06, 48), YEL, 1, .08); flat(q, new T.RingGeometry(1.06, 1.16, 48), 0x3a2408, .9, .075); q.ic = grp(q.g, 0, 4.7, 0); const G0 = shieldG(), o = new T.Mesh(G0, new T.MeshBasicMaterial({ color: 0x3a2408, depthTest: false })), i = new T.Mesh(G0, new T.MeshBasicMaterial({ color: YEL, depthTest: false })); o.scale.setScalar(1.25); o.position.z = -.02; o.renderOrder = 20; i.renderOrder = 21; q.ic.add(o, i);
        q.m = glow(q.g, rock(.62), 0xffb020);
      }
    }
  }
  // left: 남은 시간(음수면 시작된 뒤), fk: 예고가 찬 정도
  function drawZone2(z, v, left, fk, now) {
    const L0B = CFG.boss.r / U;
    const on = left <= 0, t = now / 1000;
    if (v.td) {
      const sp = clamp((fk - .55) / .45, 0, 1), s = tideS({ t: left }) / U, w = z.w / U, hg = z.r / U, half = Math.sqrt(Math.max(0, L0B * L0B - s * s)); for (const q of v.ta) { const u = (t * .55 + q.k) % 1; q.m.position.x = (u * 2 - 1) * 8.5; q.m.material.opacity = (on ? .35 : .95) * Math.sin(u * PI); q.m.visible = Math.hypot(q.m.position.x, q.m.position.z) < L0B - .6; }
      for (const q of v.tw) { const a = w + q.e * hg, n = half - q.e * a; q.q.visible = n > .3 && s < L0B && (on || sp > .02); q.q.position.set(Math.max(s, -L0B + .35), 0, a); q.s.scale.set(BossMap.on ? 1 : Math.max(.03, n / 10), on ? 1.02 + .06 * Math.sin(t * 5 + q.e) : Math.max(.03, sp * .62), -q.e); if (BossMap.on) q.s.position.z = q.e * 1.1; }
      if (on && s < L0B) { const c = Math.cos(-v.td.rotation.y), n = Math.sin(-v.td.rotation.y); for (let i = 0; i < 2; i++) { const e = rnd() * 2 - 1, d = s + (i ? .5 : -.4); if (Math.abs(e * half - w) > hg) emit(d * c - e * half * n, i ? .25 : 1.9, d * n + e * half * c, 'fire', 2, i ? 2.4 : 1.4, i ? 1.6 : 4, rnd() < .5 ? HOT : 0xffc04a); } shake = Math.max(shake, .12); }
    }
    if (v.sb) { v.sr.scale.setScalar(Math.max(.01, z.r / U * (1 - fk))); const k = 1 + fk * .7 + .12 * Math.sin(t * (7 + fk * 20)); v.sb.scale.setScalar(k); v.sc.scale.setScalar(k * 1.05); v.sb.rotation.y = t * 2; v.sc.position.y = .95 + .08 * Math.sin(t * 11); if (rnd() < .12) emit(X(z.x), .8, Z(z.y), 'fire', 1, 1, 3, 0xffb02e); }
    if (v.rk) { const u = clamp(1 - left / .45, 0, 1); v.rk.position.y = 13 * (1 - u * u); v.rk.visible = left < .45; for (const m of v.wn) m.visible = left > 0; v.wn[2].scale.setScalar(.35 + .65 * fk); v.sr.visible = left > 0; v.sr.scale.setScalar(Math.max(.01, z.r / U * (1 - fk))); if (left < -.1 && rnd() < .05) emit(X(z.x), 1.6, Z(z.y), 'fire', 1, .8, 2, 0xffb02e); }
    if (v.mm) { const M = CFG.boss.memo, e = z.t0 - left, gp = M.gap * CFG.boss.tempo, sn = on ? -1 : Math.floor(e / M.show), u = e / M.show - sn, sh = sn >= 0 && sn < M.n && u < .86 ? sn : -1, bn = on ? Math.min(M.n - 1, Math.floor(-left / gp)) : -1, bt = on ? -left - bn * gp : 9;
      for (const q of v.mm) { const fl = sh >= 0 && memoM(z, sh) >> q.i & 1, hot = bn >= 0 && memoM(z, bn) >> q.i & 1 && bt < .5; q.t.visible = !!fl; if (fl) { q.t.material.map = numT[sh]; q.t.scale.setScalar(1 + .2 * Math.sin(u * PI)); } q.f.material.color.setHex(hot && bt < .2 ? 0xffc04a : 0xff2a1c); q.f.material.opacity = fl ? .72 : hot ? Math.max(.06, .85 - bt * 1.6) : .06; } }
    if (v.cd) { const h = HV[z.w]; if (h) { const px = X(h.x), pz = Z(h.y), n = Math.hypot(px, pz); v.cd.rotation.y = -Math.atan2(pz, px); v.cb.scale.x = n; v.cb.material.opacity = on ? .35 + .2 * Math.sin(t * 9) : .18; for (const m of v.ce) m.scale.x = n; const m = on ? 1 : fk; v.cl2.forEach((c, i) => { const u = (i + .5) / 16; c.visible = u <= m; c.position.set(1.4 + (n - 1.4) * u, 1.7 - u * .5 + .16 * Math.sin(t * 6 + i), 0); c.rotation.set(i % 2 ? PI / 2 : 0, 0, 0); c.scale.setScalar(clamp(n / 6, .7, 1.4)); }); if (on && rnd() < .5) { const u = rnd(); emit(px * u, 1.5, pz * u, 'fire', 1, 1, 2, 0xffb02e); } } }
    if (v.sea) { v.sea.material.opacity = fk * fk * .55; for (const b of v.bm) b.material.opacity = .14 + .08 * Math.sin(t * 9); }
    if (v.eb) v.eb.forEach((m, i) => { const u = (t * 2.2 + i * .37) % 1; m.position.y = .1 + u * .8 * fk; m.scale.setScalar(Math.sin(u * PI) * (.5 + fk) + .01); });
    if (v.pl) { const q = v.pl, r1 = CFG.boss.pull.r / U, sp = on ? 1.1 : .45, e = on ? clamp((CFG.boss.pull.on + left) * 3, 0, 1) : fk; q.fill.material.opacity = on ? .5 + .12 * Math.sin(t * 11) : .1 + .3 * fk; q.base.material.opacity = on ? .7 : .42;
      for (const b of q.bub) { const u = (t * 1.5 + b.p) % 1; b.m.visible = on || fk > .35; b.m.position.y = .1 + u * (on ? 1.1 : .4); b.m.scale.setScalar(Math.sin(u * PI) * (on ? 1.35 : .7) * e + .01); }
      for (const a of q.ar) { const u = (t * sp + a.k) % 1; a.m.position.x = L0B - .6 - u * (L0B - .6 - r1); a.m.material.opacity = Math.sin(u * PI) * (on ? .95 : .7); } if (on && rnd() < .5) { const a = rnd() * TAU, d = 1.8 + rnd() * (r1 - 2); emit(Math.cos(a) * d, .3, Math.sin(a) * d, 'fire', 2, 1.2, 4, rnd() < .5 ? HOT : 0xffb02e); } }
    if (v.df) { v.df.scale.x = fk; v.dw.position.x = 1.6 + (L0B - 1.6) * Math.max(0, fk - .7) / .3; v.dw2.position.x = Math.max(1.2, v.dw.position.x - 1.1); }   // 끝나기 직전에 물결이 훑고 간다
    if (v.ash) { const e = left < 0 ? 0 : 1; for (const q of v.ash) { const u = 1 - (t * .9 + q.k) % 1; q.m.scale.setScalar(Math.max(.05, u * CFG.boss.r / U)); q.m.material.opacity = .85 * (1 - u) + .15; q.m.visible = !!e; } for (const q of v.cl) { const a = q.a + t * (2 + fk * 3), d = 7.5 - 5 * fk + q.h * .4; q.c.position.set(Math.cos(a) * d, q.h, Math.sin(a) * d); q.c.rotation.set(t * 3 + q.a, t * 2, 0); q.c.scale.setScalar(.8 + fk * .8); } }
    if (v.pc) for (const q of v.pc) {
      const h = HV[q.i]; q.g.visible = !!h && Game.s.p[q.i].hp > 0; if (!q.g.visible) continue; q.g.position.set(X(h.x), 0, Z(h.y)); if (q.fill) q.fill.scale.setScalar(fk); if (q.b) q.b.scale.setScalar(1 + .5 * Math.sin(t * (8 + fk * 22)));
      if (q.ic) { q.ic.quaternion.copy(cam.quaternion); q.ic.scale.setScalar(1 + .15 * Math.sin(now / 70)); q.m.position.y = 13 - 11.5 * fk * fk; q.m.rotation.set(t * 3, t * 2, 0); }
      if (q.ring) { q.ring.scale.setScalar(on ? 1.15 : 1.15 + 2.6 * (1 - fk)); q.ring.material.color.setHex(q.st ? BLU : on ? 0xffffff : 0x9fdcff); }
      if (q.st) for (const m of q.st) m.position.y = -.5 + .95 * fk * fk;
    }
    if (v.q) { const R1 = quakeR({ t: left }) / U; if (R1 * U > CFG.boss.r + 10) { v.g.visible = false; return; } v.pre.forEach((m, i) => { m.material.opacity = on ? .25 : .35 + .55 * Math.max(0, Math.sin(t * 9 - i * 1.3)); }); v.q[0].visible = v.q[1].visible = on; v.q[0].scale.set(R1, 1.3, R1); v.q[0].position.y = .65; v.q[1].scale.set(R1 + .06, .3, R1 + .06); v.q[1].position.y = 1.3; }
    if (v.wv) {   // 마그마 벽: 예고가 끝날 때 바닥에서 솟고, 방향을 바꿀 때 주저앉았다 반대로 일어선다
      const on1 = CFG.boss.spin.on, e = -left, rise = clamp((fk - .72) / .28, 0, 1), h = on1 / 2, tn = z.w & 4 && e > h - .15 ? clamp((e - h + .15) / .65, 0, 1) : 0, dip = tn > 0 && tn < 1 ? .25 + .75 * Math.abs(1 - tn * 2) : 1, sg = tn > .5 ? -1 : 1, end = clamp((on1 + left) * 4, 0, 1);
      for (const q of v.wv) { q.m.visible = rise > .01; q.m.scale.set(1, Math.max(.02, rise * rise * dip * end * (1.06 + .05 * Math.sin(t * 7))), q.dir * sg * (.55 + .45 * rise)); q.m.position.y = -.02; }
      if (on && rnd() < .8) { const d = 1.5 + rnd() * 9, a = spinA({ dx: z.dx, dy: z.dy, w: z.w, t: left }) + (v.wv.length > 1 && rnd() < .5 ? PI : 0); emit(Math.cos(a) * d, 1.1, Math.sin(a) * d, 'fire', 1, 1.6, 3.4, rnd() < .5 ? HOT : 0xffc04a); }
    }
    if (v.arm) { v.arm.rotation.y = -spinA({ dx: z.dx, dy: z.dy, w: z.w, t: Math.max(left, -CFG.boss.spin.on) }); v.fire.forEach((f, i) => { f.visible = on; f.scale.y = 1 + .18 * Math.sin(t * 26 + i * 2); }); }
    if (v.eye) { v.eye.quaternion.copy(cam.quaternion); v.eye.scale.setScalar(on ? 1.35 : 1); v.lid.scale.y = on ? .66 : .07; v.pu.visible = on; v.dk.material.opacity = on ? .3 : .1; }
  }
  function addZone(z) {
    const v = { g: new T.Group() }, r = z.r / U;
    if (ZK.indexOf(z.k) >= ZK.indexOf('bRoar')) addZone2(z, v, r);
    else if (z.k === 'bSlam') { flat(v, new T.CircleGeometry(r, 40), RED, .42, .06); v.fill = flat(v, new T.CircleGeometry(r, 40), 0xff1408, .5, .07); flat(v, new T.RingGeometry(r - .08, r + .07, 48), 0xffffff, 1, .08); }
    else if (z.k === 'bSweep') {
      const w = CFG.boss.sweep.ang, a = -Math.atan2(z.dy, z.dx) - w;
      flat(v, new T.CircleGeometry(r, 40, a, w * 2), RED, .42, .06); v.fill = flat(v, new T.CircleGeometry(r, 40, a, w * 2), 0xff1408, .5, .07); flat(v, new T.RingGeometry(r - .08, r + .07, 40, 1, a, w * 2), 0xffffff, 1, .08);
      for (const s of [0, 1]) flat(v, new T.PlaneGeometry(r, .14).translate(r / 2, 0, 0), 0xffffff, 1, .08).rotation.z = a + s * w * 2;
    } else if (z.k === 'bLine') {
      const L = CFG.boss.line, w = L.w / U; v.fl = [];
      for (let i = 0; i < L.n; i++) { const h = { g: grp(v.g) }; h.g.rotation.y = -(Math.atan2(z.dy, z.dx) + i * TAU / L.n); const pl = (a, b, y) => new T.PlaneGeometry(a, b).translate(a / 2, y, 0);
        flat(h, pl(r, w, 0), RED, .42, .06); v.fl.push(flat(h, pl(r, w, 0), 0xff1408, .5, .07)); for (const s of [-1, 1]) flat(h, pl(r, .12, s * w / 2), 0xffffff, 1, .08); }
    } else if (z.k === 'bRing') {   // 막힌 곳마다 불의 벽 + 바닥 띠. 크기는 매번 계산한다
      const R = CFG.boss.ring; v.w = [];
      for (let i = 0; i < R.n; i++) { const a = Math.atan2(z.dy, z.dx) + i * TAU / R.n, bend = BossMap.on ? new T.Vector4(1, a, R.half, 1) : null, m = bend ? BossMap.wall(bend) : new T.Mesh(new T.CylinderGeometry(1, 1, 1, 26, 1, true, PI / 2 - a - R.half, R.half * 2), new T.MeshBasicMaterial({ color: HOT, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false })); v.g.add(m);
        const f = flat(v, new T.RingGeometry(.86, 1.14, 26, 1, -a - R.half, R.half * 2), 0xffffff, .6, .08); const e = flat(v, new T.RingGeometry(1.14, 1.19, 26, 1, -a - R.half, R.half * 2), 0xffffff, 1, .085); v.w.push({ m, f, e, a, bend }); }
    } else {
      if (z.k === 'bShare') { flat(v, new T.CircleGeometry(r, 40), YEL, .3, .06); v.fill = flat(v, new T.CircleGeometry(r, 40), YEL, .35, .07); }
      flat(v, new T.RingGeometry(r - .26, r + .06, 48), YEL, 1, .08); flat(v, new T.RingGeometry(r + .06, r + .16, 48), 0x3a2408, .9, .075);
      const G0 = shieldG(), ic = v.ic = grp(v.g, 0, z.k === 'bShare' ? 4 : 4.7, 0), o = new T.Mesh(G0, new T.MeshBasicMaterial({ color: 0x3a2408, depthTest: false })), i = new T.Mesh(G0, new T.MeshBasicMaterial({ color: YEL, depthTest: false }));
      o.scale.setScalar(1.25); o.position.z = -.02; o.renderOrder = 20; i.renderOrder = 21; ic.add(o, i);
    }
    scene.add(v.g); ZG.set(z.id, v); return v;
  }
  function rmZone(id) { const v = ZG.get(id); scene.remove(v.g); v.g.traverse(o => { if (o.geometry && !o.userData.keep) { o.geometry.dispose(); o.material.dispose(); } }); ZG.delete(id); }
  function zones(s, now) {
    const seen = new Set();
    for (const z of s ? s.zn : []) {
      if (z.o !== 2) continue; seen.add(z.id);
      const v = ZG.get(z.id) || addZone(z), h = z.k === 'bMark' && HV[z.w];
      if (z.k !== 'bSafe' && z.k !== 'bCover') v.g.position.set(X(h ? h.x : z.x), 0, Z(h ? h.y : z.y));
      const left = z.at ? z.t - (now - z.at) / 1000 : z.t, fk = clamp(1 - left / z.t0, .001, 1); drawZone2(z, v, left, fk, now);
      if (v.fill) v.fill.scale.setScalar(fk); if (v.fl) for (const f of v.fl) f.scale.x = fk;
      if (v.w) { const r = ringR({ t: left }) / U, on = left <= 0; if (r * U > CFG.boss.r + 10) { v.g.visible = false; continue; }
        for (const q of v.w) { const h = on ? 1.1 + .15 * Math.sin(now / 50 + q.a) : .15; if (q.bend) { q.bend.x = r; q.bend.w = Math.min(1, r / 3); q.m.scale.y = on ? .95 + .06 * Math.sin(now / 60 + q.a) : .12 + .3 * fk * fk; } else { q.m.scale.set(r, h, r); q.m.position.y = h / 2; } q.f.scale.setScalar(r); q.e.scale.setScalar(r); q.f.material.color.setHex(on ? RED : 0xffffff); q.f.material.opacity = on ? .7 : .75; } }
      if (v.ic) { v.ic.quaternion.copy(cam.quaternion); v.ic.scale.setScalar(1 + .15 * Math.sin(now / 70)); }
    }
    for (const id of [...ZG.keys()]) if (!seen.has(id)) rmZone(id);
  }

  // ---- 느려짐·묶임이 걸린 동안: 발밑 재 웅덩이 · 땅에 박힌 사슬 네 줄 ----
  const TIE = []; let keepT = 0;   // keepT: 묶였다는 안내를 바로 뒤의 빨강 안내가 덮지 않게
  function ties(s, now) {
    for (let i = 0; i < 2; i++) {
      const p = s && s.bo && s.p[i], h = HV[i], v = TIE[i] || (TIE[i] = {}), live = !!(p && h && p.hp > 0 && !s.over), t = now / 1000;
      if (!v.g) {
        v.g = new T.Group(); scene.add(v.g); v.sl = grp(v.g); const q = { g: v.sl }; flat(q, new T.CircleGeometry(1.25, 28), 0x3d4658, .6, .05); v.rg = flat(q, new T.RingGeometry(1.18, 1.36, 36), BLU, .95, .06); v.pf = [0, 1, 2, 3, 4].map(k => { const m = glow(v.sl, sph(.3, 8, 6), k % 2 ? 0x8d97a8 : 0x59606e, .75); return m; });
        v.ch = grp(v.g); const lk = new T.TorusGeometry(.17, .06, 5, 9), lm = new T.MeshBasicMaterial({ color: 0x4a3a40 }), hm = new T.MeshBasicMaterial({ color: 0xff9a3c }); v.ln = [];
        for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, st = new T.Mesh(new T.ConeGeometry(.24, .9, 5), hm); st.position.set(Math.cos(a) * 1.55, .35, Math.sin(a) * 1.55); v.ch.add(st); for (let n = 0; n < 6; n++) { const m = new T.Mesh(lk, n % 2 ? hm : lm), f = (n + .5) / 6; m.position.set(Math.cos(a) * 1.5 * (1 - f * .8), .5 + f * .7, Math.sin(a) * 1.5 * (1 - f * .8)); m.rotation.set(n % 2 ? PI / 2 : 0, -a, .5); v.ch.add(m); v.ln.push(m); } }
        const w = new T.Mesh(new T.TorusGeometry(.5, .09, 6, 18), hm); w.rotation.x = PI / 2; w.position.y = 1.15; v.ch.add(w); flat({ g: v.ch }, new T.RingGeometry(1.5, 1.66, 36), BLU, 1, .06);
      }
      v.sl.visible = live && p.slow > 0; v.ch.visible = live && p.root > 0; if (!v.sl.visible && !v.ch.visible) continue;
      v.g.position.set(X(h.x), 0, Z(h.y)); v.rg.scale.setScalar(1 + .06 * Math.sin(t * 6)); v.pf.forEach((m, k) => { const a = k * TAU / 5 + t * 1.3; m.position.set(Math.cos(a) * .95, .25 + .12 * Math.sin(t * 3 + k), Math.sin(a) * .95); }); v.ln.forEach((m, k) => { m.position.y += Math.sin(t * 30 + k) * .002; });
    }
    const me = s && s.bo && s.p[Game.me]; dz.classList.toggle('on', !!(me && me.hp > 0 && !s.over && (me.slow > 0 || me.root > 0)));
  }
  const dz = document.createElement('div'); dz.id = 'bslow'; dz.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0;transition:opacity .2s;box-shadow:inset 0 0 80px 22px #2f6fc0cc'; { const c = document.createElement('style'); c.textContent = '#bslow.on{opacity:1!important}'; document.head.append(c); } document.body.append(dz);

  // ---- 용암괴수 자세 ----
  function pose(s, dt) {
    const o = s && s.bo, t = performance.now() / 1000, sleep = !o || o.t > 1, low = sleep || o.tired > 0 || o.rest > 0 || (s.over && s.winner === 0), k = Math.min(1, dt * (sleep ? 3 : 10));
    ra += angD((o ? o.a : PI / 2) - ra) * Math.min(1, dt * 18); B.g.rotation.y = PI / 2 - ra; hitT = Math.max(0, hitT - dt);
    B.b.position.y += ((low ? -.12 : Math.sin(t * 2) * .04) - B.b.position.y) * k;
    let hx = low ? .35 : -.42 + Math.sin(t * 1.3) * .05, hy = low ? -.55 : 0, l = 0, r = 0, lz = 0, jaw = low ? .3 : .08;
    const wind = !!(o && o.act), imp = !wind && hitT > 0, act = wind ? o.act : imp ? hitA : '';
    if (o && o.t > 0 && o.t <= 1) { hx = -.75; jaw = .8; l = r = -.7; }   // 깨어나며 울부짖기
    if (act === 'slam') { r = wind ? -2.3 : -.55; jaw = .4; } if (act === 'sweep') { l = wind ? -1.2 : -1; lz = wind ? 1.1 : -1; }
    if (act === 'line') { l = r = wind ? -2.1 : -.3; jaw = .6; } if (act === 'ring' || act === 'armor') { hx = -.75; hy = .25; jaw = .75; }
    if (act === 'roar') { hx = wind ? -1 : .1; hy = wind ? .3 : .1; l = r = wind ? -.7 : .5; jaw = wind ? .35 : 1; } if (act === 'safe') { l = r = wind ? -2.6 : -.2; jaw = .8; hx = -.8; } if (act === 'judge') { l = r = -2.7; hx = -.9; jaw = .6; }
    if (act === 'quake') { l = r = wind ? -2.5 : -.1; jaw = .5; } if (act === 'spread') { l = r = wind ? -1.6 : -.6; lz = .4; jaw = .5; } if (act === 'spin') { hx = -.1; jaw = 1; l = r = -.9; lz = .9; } if (act === 'freeze') { hx = .15; jaw = .05; }
    if (act === 'share') { l = r = wind ? -2.4 : -.3; hx = -.65; jaw = .7; }
    B.armS += ((o && o.arm ? 1 : 0) - B.armS) * Math.min(1, dt * 9); B.armor.visible = B.armS > .03; B.armor.scale.setScalar(o && o.arm ? B.armS : 1.5 - B.armS * .5); B.armor.rotation.y += dt * 1.2;
    if (act === 'mark') { hx = -.3; jaw = wind ? .25 : .8; r = wind ? -1.5 : -.9; } if (act === 'bite') { r = -.9; jaw = .5; }
    const eyc = act === 'mark' || act === 'share' || act === 'judge' || act === 'safe' || act === 'seed' || act === 'cord' ? YEL : act === 'quake' ? VIO : act === 'freeze' ? 0xffffff : act === 'ash' || act === 'chain' ? BLU : o && o.arm ? TEAL : 0xffd24a;
    Lion.update({ s, act, wind, imp, low, sleep, wake: !!(o && o.t > 0 && o.t <= 1), ph: o ? o.ph : 1, arm: !!(o && o.arm), eye: eyc }, dt); if (Lion.on) return;
    const q = imp ? Math.min(1, dt * 28) : k, to = (ob, key, v) => { ob[key] += (v - ob[key]) * q; };
    to(B.R.rotation, 'x', r); to(B.L.rotation, 'x', l); to(B.L.rotation, 'z', lz); to(B.head.rotation, 'x', hx); to(B.head.position, 'y', B.hy + hy); to(B.f.jaw.rotation, 'x', jaw); B.f.mouth.scale.y = 1 + B.f.jaw.rotation.x * 5;
    B.f.mane.forEach((m, i) => { m.g.scale.setScalar(1 + Math.sin(t * 6 + i * 1.7) * .035); if (m.c) m.g.children.forEach(c => { if (c.material.isMeshBasicMaterial && c.material !== OUT) c.material.color.setHex(low ? 0x84412f : m.c); }); });
    B.f.eyes.forEach(e => e.material.color.setHex(low ? 0x7a5a3a : act === 'mark' || act === 'share' || act === 'judge' || act === 'safe' ? YEL : act === 'quake' ? VIO : act === 'freeze' ? 0xffffff : o && o.arm ? TEAL : 0xfff06a));
  }

  // ---- 위쪽 체력 막대 · 친구 · 안내 글 ----
  const el = document.createElement('div'); el.id = 'boss'; el.hidden = true;
  el.innerHTML = '<div class="bnm"><b>용암괴수</b><span>1단계</span></div><div class="bbar bosshp"><i></i><u style="left:50%"></u><u style="left:80%"></u></div><div class="bbar stag"><i></i></div>';
  const fr = document.createElement('div'); fr.id = 'bmate'; fr.hidden = true; fr.innerHTML = '<img alt=""><div><span>친구</span><em></em><div class="bbar"><i></i></div></div>';
  const sy = document.createElement('div'); sy.id = 'bsay';
  const fz = document.createElement('div'); fz.id = 'bfrz'; let fzOn = false;   // 사냥꾼의 눈: 움직이면 안 되는 동안 화면 둘레가 하얗다
  $('battleHead').append(el, fr); document.body.append(sy, fz);
  const [hpI, stI] = el.querySelectorAll('i'), phT = el.querySelector('.bnm span'), frT = fr.querySelector('span'), frA = fr.querySelector('em'), put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, frI = fr.querySelector('i'), sx = (e, v) => { const t = 'scaleX(' + clamp(v, 0, 1).toFixed(3) + ')'; if (e.style.transform !== t) e.style.transform = t; };
  function say(t, c, d) { sy.innerHTML = '<span></span>'; sy.firstChild.textContent = t; sy.firstChild.style.borderColor = c; sy.classList.add('on'); sayT = d || 1.4; }
  function hud(s, dt) {
    const on = !!(s && s.bo); if (!barOn && el.hidden === on) { el.hidden = fr.hidden = !on; document.body.classList.toggle('bossOn', on); }
    if (sayT > 0 && ((sayT -= dt) <= 0 || !(on || DragonFx.on))) { sayT = 0; sy.classList.remove('on'); }
    const now = performance.now(), lf = z => z.at ? z.t - (now - z.at) / 1000 : z.t, ey = on && !s.over && s.zn.find(z => z.k === 'bFreeze' && lf(z) <= .05 && lf(z) > -CFG.boss.freeze.on);
    if (!!ey !== fzOn) { fzOn = !!ey; fz.classList.toggle('on', fzOn); if (fzOn) say('멈춰!', '#ffffff', 1.5); }
    if (!on) return;
    const o = s.bo, b = bossOf(s), f = s.p[1 - Game.me], im = fr.querySelector('img'), src = heroImg(Game.heroes[1 - Game.me]);
    sx(hpI, b ? b.hp / b.mhp : 0); sx(stI, o.tired > 0 ? o.tired / CFG.boss.tired : o.sg / o.sgN); el.classList.toggle('tired', o.tired > 0);
    if (im.getAttribute('src') !== src) im.src = src; sx(frI, f.hp / f.mhp); fr.classList.toggle('down', f.hp <= 0);
    put(phT, o.rest > 0 ? '쉬는 시간' : o.ph + '단계'); el.classList.toggle('arm', !!o.arm);
    // 쓰러진 친구 쪽을 가리키는 화살표와 살리는 정도
    const fj = 1 - Game.me, dn = f.hp <= 0 && !s.over, mv = HV[Game.me], fv = HV[fj]; put(frT, dn ? (o.rp[fj] > .02 ? '살리는 중 ' + Math.round(o.rp[fj] * 100) + '%' : '옆에 서서 살리기') : '친구');
    put(frA, dn ? '➤' : ''); if (dn && mv && fv) frA.style.transform = 'rotate(' + Math.round(Math.atan2(fv.y - mv.y, fv.x - mv.x) * 180 / PI) + 'deg)';
    const rn = Math.ceil(o.rest); if (rn !== restN) { restN = rn; if (rn > 0 && rn <= 3 && !s.over) say((o.ph + 1) + '단계까지 ' + rn, '#ffcf6b', 1.2); }
    const n = Math.ceil(o.t); if (n !== introN) { introN = n; if (n > 0 && !s.over) say('용암괴수가 깨어나요 ' + n, '#ffcf6b', 1.2); }
    const me = s.p[Game.me], mk = !s.over && s.zn.some(z => (z.k === 'bMark' && z.w === Game.me) || z.k === 'bJudge') && me.hp > 0 && me.bs[0] && me.bs[0].cd <= 0 && !(me.anti > 0);
    // 땅울림이 다가오면 이동 스킬 버튼이 반짝인다
    const dq = mv ? Math.hypot(mv.x - W / 2, mv.y - H / 2) : 0, qk = !s.over && me.hp > 0 && s.zn.find(z => z.k === 'bQuake'), qr = qk ? dq - quakeR({ t: lf(qk) }) : -1, qon = !!qk && lf(qk) <= 0 && qr > 0 && qr < CFG.boss.quake.v * .45;
    me.sk.forEach((x, k) => { const b = $(SLOT_IDS[k]); if (b) b.classList.toggle('bmove', qon && isMove(x.id) && (x.ch > 0 || x.cd <= 0)); });
    if (baseButtons[0]) baseButtons[0].classList.toggle('need', !!mk);
    if (baseButtons[1]) baseButtons[1].classList.toggle('strip', !!((o.arm || (me.root > 0 || me.slow > 0 || (f.hp > 0 && (f.root > 0 || f.slow > 0)))) && !s.over && me.hp > 0 && me.bs[1] && me.bs[1].cd <= 0));
  }

  // 웨이브 30 큰 용도 같은 막대를 쓴다 (dragon.js). null이면 용암괴수 모양으로 되돌린다
  let barOn = false; const nmT = el.querySelector('.bnm b'), mkU = [...el.querySelectorAll('u')], stB = el.querySelector('.stag');
  function bar(o) {
    if (!o === barOn) { barOn = !!o; el.hidden = !o; stB.hidden = !!o; document.body.classList.toggle('bossOn', !!o); document.body.classList.toggle('dragonOn', !!o); put(nmT, o ? o.name : '용암괴수'); mkU.forEach((u, i) => { u.style.left = (o ? o.marks[1 - i] : [.5, .8][i]) * 100 + '%'; }); if (!o) { el.classList.remove('tired'); if (baseButtons[0]) baseButtons[0].classList.remove('need'); } }
    if (!o) return; sx(hpI, o.hp); put(phT, o.ph); el.classList.toggle('tired', o.tired); if (baseButtons[0]) baseButtons[0].classList.toggle('need', !!o.need);
  }
  const told = new Map(), CN = { out: ['안팎 치기! 번갈아 피하기', 1.6], rain: ['용암 비! 원 사이로', 1.6], chase: ['쫓아온다! 멈추지 말고 걷기', 1.8], rage: ['마지막 연타!', 1.8] };   // told: 이번 판에 알려 준 횟수 (빨강은 한 번, 나머지는 두 번까지만 글로 알려 준다)
  const NEWS = { bTide: ['빨강! 해일의 빈틈으로', '#ff5a4a', 2], bSeed: ['노랑! 불씨를 밟아 끄기', '#ffc62e', 2.6], bCover: ['바위 뒤로 숨기!', '#ffc62e', 2.8], bMemo: ['터지는 순서를 외워요 (4번)', '#ff5a4a', 2.8], bRock: ['바위가 떨어져요! 피하기', '#ff5a4a', 1.5], bRoar: ['빨강! 용암괴수 뒤로', '#ff5a4a', 2.4], bSafe: ['노란 원 안으로!', '#ffc62e', 2.8], bQuake: ['보라! 닿을 때 이동 스킬', '#b768ff', 1.8], bSpread: ['빨강! 친구와 떨어지기', '#ff5a4a', 2.6], bJudge: ['노랑! 모두 안티', '#ffc62e', 2.2], bSpin: ['빨강! 안쪽에서 같이 돌기', '#ff5a4a', 2], bFreeze: ['흰색! 눈을 뜨면 멈추기', '#e8f6ff', 1.7], bPull: ['끌려가요! 바깥으로 달리기', '#ff5a4a', 2.6], bAsh: ['파랑! 곧 모두 느려져요', '#5cb0ff', 1.6], bChain: ['파랑! 곧 모두 묶여요', '#5cb0ff', 1.6] };
  // ---- 판정 결과 → 화면·소리 (render.js onEv 끝에서) ----
  function ev(e) {
    if (e.k !== 'bo' || !B) return;
    const me = Game.me, k = ZK[e.z], x = X(e.x || 0), z = Z(e.y || 0);
    if (e.w === 'go') { say('시작!', '#ffcf6b', 1); shake = Math.max(shake, .6); shock(0, 0, 7, HOT, .6); sfx('explosion', .8); }
    else if (e.w === 'cast') {
      sfx('charge-up', e.n ? .5 : .8);
      const nm = BACT[e.c] || k, red = /^(slam|sweep|line|ring|roar|out|rain|chase|spin|spread|tide)$/.test(nm), seen = told.get(nm) || 0; if (e.n) return; told.set(nm, seen + 1);
      if (nm === 'rage') { say(CN.rage[0], '#ff5a4a', CN.rage[1]); shake = Math.max(shake, .5); return; } if (k !== 'bDisp' && seen >= (red ? 1 : 2)) return;
      if (CN[nm]) { say(CN[nm][0], '#ff5a4a', CN[nm][1]); return; }
      if (k === 'bDisp') { if (e.b === me) say('청록! 옆으로 크게 비키기', '#3fe8d0', 1.1); } else if (performance.now() < keepT) {} else if (k === 'bSlam') say('빨강! 원 밖으로', '#ff5a4a', 1.2); else if (k === 'bSweep') say('빨강! 보스 뒤로', '#ff5a4a', 1.2);
      else if (k === 'bLine') say('빨강! 줄 사이로', '#ff5a4a', 1.1); else if (k === 'bRing') say('빨강! 불길 틈으로', '#ff5a4a', 1.4); else if (k === 'bShare') say('노랑! 둘이 원에 모이기', '#ffc62e', 2.6);
      else if (k === 'bPull') say('끌려가요! 작은 원도 피하기', '#ff5a4a', 1.6);
      else if (k === 'bCord') say(e.b === me ? '불 사슬에 묶였다! 친구가 끊어 줘요' : '친구의 불 사슬을 지나가 끊기!', '#ffc62e', 2.6);
      else if (NEWS[k]) say(NEWS[k][0], NEWS[k][1], NEWS[k][2]);
      else say(e.b === me ? '노랑! 안티로 막기' : '노랑! 친구가 막을 차례', '#ffc62e', 1.8);
    } else if (e.w === 'hit') {
      hitT = .35; sfx('hit-heavy', 1); shake = Math.max(shake, .45);
      if (k === 'bRoar') { hitA = 'roar'; const a = Math.atan2(e.dy, e.dx); for (let i = -4; i <= 4; i++) for (let q = 3; q < 11; q += 2.6) { const t = a + i / 4.4 * PI / 2; emit(Math.cos(t) * q, .6, Math.sin(t) * q, 'fire', 2, 4, 2, q % 2 > 1 ? HOT : 0xffd9a0); } shock(0, 0, CFG.boss.r / U, 0xffd9a0, .45); sfx('explosion', .8); }
      else if (k === 'bSafe') { hitA = 'safe'; for (let i = 0; i < 46; i++) { const a = rnd() * TAU, q = 80 + rnd() * 340, px = W / 2 + Math.cos(a) * q, py = H / 2 + Math.sin(a) * q; if (!inSafe({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, r: e.r }, px, py, 18)) emit(X(px), .3, Z(py), 'fire', 2, 1.4, 6, i % 2 ? HOT : 0xffb02e); } sfx('explosion', .8); }
      else if (k === 'bQuake') { hitA = 'quake'; shock(0, 0, 3.4, VIO, .4); }
      else if (k === 'bSpread' || k === 'bJudge') { hitA = k === 'bJudge' ? 'judge' : 'spread'; for (let i = 0; i < 2; i++) if (Game.s.p[i].hp > 0 && HV[i]) { const px = X(HV[i].x), pz = Z(HV[i].y); shock(px, pz, k === 'bJudge' ? 2.6 : 3.2, k === 'bJudge' ? 0xffd166 : HOT, .4); emit(px, .5, pz, 'fire', 10, 4, 4, k === 'bJudge' ? 0xffd166 : 0xffb02e); if (k === 'bJudge') pillar(px, pz, 0xffd166, .9, .4); } sfx('explosion', .8); }
      else if (k === 'bDisp') { hitT = .2; hitA = 'bite'; shake = Math.max(0, shake - .35); const a = Math.atan2(e.dy, e.dx); const hw = CFG.boss.disp.w / U / 2; for (let q = 2; q < CFG.boss.r / U; q += 1.5) for (let y = -hw + .4; y <= hw; y += 1.2) emit(Math.cos(a) * q - Math.sin(a) * y, .8, Math.sin(a) * q + Math.cos(a) * y, 'plain', 1, 1.5, 2, (q + y) % 2 > 1 ? TEAL : 0xffffff); }
      else if (k === 'bOut') { hitA = 'quake'; for (let i = 0; i < 40; i++) { const a = rnd() * TAU, q = e.r / U + .4 + rnd() * (CFG.boss.r / U - e.r / U - .4); emit(Math.cos(a) * q, .3, Math.sin(a) * q, 'fire', 2, 1.4, 6, i % 2 ? HOT : 0xffb02e); } shock(0, 0, CFG.boss.r / U, HOT, .4); }
      else if (k === 'bErupt') { hitT = 0; shake = Math.max(0, shake - .38); shock(x, z, e.r / U, HOT, .3); pillar(x, z, HOT, .8, .35); emit(x, .4, z, 'fire', 7, 3, 6, 0xffb02e); }
      else if (k === 'bTide') { hitT = 0; sfx('explosion', .5); }
      else if (k === 'bSeed') { hitT = 0; pillar(x, z, HOT, 1.1, .5); shock(x, z, 5, HOT, .45); emit(x, .5, z, 'fire', 16, 5, 6, 0xffb02e); sfx('explosion', .7); }
      else if (k === 'bCover') { hitA = 'roar'; for (let i = 0; i < 60; i++) { const a = rnd() * TAU, q = 70 + rnd() * 350, px = W / 2 + Math.cos(a) * q, py = H / 2 + Math.sin(a) * q; if (!inCover({ x: e.x, y: e.y, dx: e.dx, dy: e.dy }, W / 2, H / 2, px, py, 12)) emit(X(px), .6, Z(py), 'fire', 2, 3, 3, i % 2 ? HOT : 0xffb02e); } shock(0, 0, CFG.boss.r / U, HOT, .5); sfx('explosion', .9); }
      else if (k === 'bRock') { hitT = 0; shock(x, z, 2.6, 0xffd9a0, .35); emit(x, .3, z, 'plain', 12, 4, 4, 0x8a7078); emit(x, .3, z, 'fire', 6, 3, 4, HOT); shake = Math.max(shake, .35); sfx('explosion', .6); }
      else if (k === 'bMemo') { hitA = 'judge'; const a = Math.atan2(e.dy, e.dx); for (let i = 0; i < 40; i++) { const w = Math.floor(rnd() * 8); if (!(e.a >> w & 1)) continue; const t = a + (w + rnd()) * TAU / 8, q = 2.2 + rnd() * 8.4; emit(Math.cos(t) * q, .3, Math.sin(t) * q, 'fire', 2, 1.4, 6, i % 2 ? HOT : 0xffb02e); } sfx('explosion', .7); }
      else if (k === 'bCord') { hitT = .2; hitA = 'pull'; shake = Math.max(0, shake - .3); }
      else if (k === 'bPull') { hitT = 0; shock(0, 0, CFG.boss.pull.r / U, HOT, .5); sfx('explosion', .6); }
      else if (k === 'bAsh') { hitA = 'roar'; shock(0, 0, CFG.boss.r / U, 0xaab6c8, .55); shock(0, 0, CFG.boss.r / U * .7, BLU, .45); for (let i = 0; i < 40; i++) { const a = rnd() * TAU, q = 2.5 + rnd() * 8; emit(Math.cos(a) * q, .8, Math.sin(a) * q, 'plain', 2, 2.5, 2.5, i % 3 ? 0x7d8798 : 0xb9c6da); } sfx('explosion', .6); }
      else if (k === 'bChain') { hitA = 'quake'; for (let i = 0; i < 2; i++) if (Game.s.p[i].hp > 0 && HV[i]) { const px = X(HV[i].x), pz = Z(HV[i].y); shock(px, pz, 2, BLU, .35); emit(px, .4, pz, 'fire', 10, 3, 3, 0xffb060); } }
      else if (k === 'bSpin' || k === 'bFreeze') { hitT = 0; shake = Math.max(0, shake - .3); }
      else if (k === 'bSlam') { hitA = 'slam'; hitRock(x, z, e.r / U); }
      else if (k === 'bLine') { hitA = 'line'; const L = CFG.boss.line, a = Math.atan2(e.dy, e.dx); for (let i = 0; i < L.n; i++) for (let q = 2.4; q < CFG.boss.r / U; q += 2.1) { const t = a + i * TAU / L.n; emit(Math.cos(t) * q, .3, Math.sin(t) * q, 'fire', 3, 1.6, 5, q % 2 > 1 ? HOT : 0xffb02e); } }
      else { hitA = 'sweep'; const a = Math.atan2(e.dy, e.dx), w = CFG.boss.sweep.ang; for (let i = -3; i <= 3; i++) { const q = a + i / 3.4 * w, r = e.r / U * .72; emit(x + Math.cos(q) * r, .3, z + Math.sin(q) * r, 'fire', 5, 3, 3, i % 2 ? HOT : 0xffb02e); } shock(x, z, e.r / U, HOT, .3); }
    } else if (e.w === 'mark') {
      hitT = .35; hitA = 'mark'; sfx(e.ok ? 'sword-hit' : 'explosion', 1); shake = Math.max(shake, e.ok ? .3 : .6);
      pillar(x, z, e.ok ? 0xffd166 : HOT, .9, .4); shock(x, z, 2.6, e.ok ? 0xffd166 : HOT, .4);
    } else if (e.w === 'block') { const h = heroAt(e.b); float(h.x, h.y, '막았다!', 'gold', '', 4.4); stars(X(h.x), 1.1, Z(h.y), 12, [0xffd166, 0xffffff], 4, 3, .5); }
    else if (e.w === 'tired') { say('지쳤다! 지금 때리기', '#8ffff0', 2); sfx('confirm', 1); stars(0, 4.4, 0, 14, [0xffe14a, 0xffffff], 3, 2, .6); }
    else if (e.w === 'armor') { say('청록! 디스펠로 벗기기', '#3fe8d0', 2.2); sfx('charge-up', 1); shock(0, 0, 3.4, TEAL, .5); }
    else if (e.w === 'strip') { say(e.b === me ? '갑옷을 벗겼다!' : '친구가 갑옷을 벗겼다!', '#8ffff0', 1.4); sfx('confirm', 1); shock(0, 0, 4.4, TEAL, .5); stars(0, 2.6, 0, 18, [TEAL, 0xffffff], 5, 3, .6); }
    else if (e.w === 'share') { hitT = .35; hitA = 'share'; sfx(e.ok ? 'sword-hit' : 'explosion', 1); shake = Math.max(shake, e.ok ? .35 : .6); pillar(x, z, e.ok ? 0xffd166 : HOT, 1.6, .5); shock(x, z, CFG.boss.share.r / U, e.ok ? 0xffd166 : HOT, .4); if (e.ok) float(e.x, e.y, '함께 막았다!', 'gold', '', 3); }
    else if (e.w === 'cut') { say(e.b === me ? '친구가 사슬을 끊어 줬어요!' : '사슬을 끊었다!', '#ffe3a0', 1.6); sfx('confirm', 1); shock(x, z, 2.6, YEL, .4); stars(x, 1.2, z, 18, [YEL, 0xffffff], 5, 3, .6); float(e.x, e.y, '끊었다!', 'gold', '', 3.4); }
    else if (e.w === 'rest') { say('용암괴수가 숨을 고른다 · 카드를 골라요', '#ffe3a0', 2.6); sfx('confirm', 1); shock(0, 0, 6, 0xffe3a0, .6); }
    else if (e.w === 'phase') { say(e.y + '단계 · ' + (e.y === 2 ? '보라색은 이동 스킬로' : '눈을 뜨면 멈추기'), '#ffcf6b', 2.4); shake = Math.max(shake, .6); shock(0, 0, 8, HOT, .7); emit(0, 3.4, 0, 'fire', 26, 6, 5, 0xffb02e); sfx('explosion', .8); }
    else if (e.w === 'rev') { say(e.b === me ? '친구가 살려 줬어요!' : e.a === me ? '친구를 살렸다!' : '일어났다!', '#a9ff9a', 1.6); sfx('confirm', 1); pillar(x, z, 0x9dff8a, .9, .6); stars(x, 1, z, 14, [0x9dff8a, 0xffffff], 4, 3, .6); }
    else if (e.w === 'unanti') { const h = heroAt(e.b); float(h.x, h.y, '안티 벗겨짐', '', '', 4.4); if (e.b === me) say('안티가 벗겨졌다!', '#3fe8d0', 1.4); shock(X(h.x), Z(h.y), 2, TEAL, .4); stars(X(h.x), 1.1, Z(h.y), 12, [TEAL, 0xffffff], 4, 3, .5); }
    else if (e.w === 'free') { say(e.b === me ? (e.a === me ? '풀렸다!' : '친구가 풀어 줬어요!') : e.a === me ? '친구도 풀어 줬다!' : '친구가 풀렸다!', '#8ffff0', 1.5); sfx('confirm', 1); shock(x, z, 2.4, TEAL, .4); stars(x, 1, z, 14, [TEAL, 0xffffff], 4, 3, .5); }
    else if (e.w === 'res' && (k === 'bAsh' || k === 'bChain')) { const h = heroAt(e.b); float(h.x, h.y, e.ok ? '안 걸렸다!' : k === 'bAsh' ? '느려짐' : '묶임', e.ok ? 'gold' : '', '', 4.4); if (e.b === me) say(e.ok ? '안티로 넘겼다!' : k === 'bAsh' ? '느려졌다! 디스펠이나 안티로 풀기' : '묶였다! 디스펠이나 안티로 풀기', e.ok ? '#ffe3a0' : '#5cb0ff', 2.2); if (e.b === me && !e.ok) keepT = performance.now() + 200; }
    else if (e.w === 'res') { if (e.ok && k !== 'bJudge') { const h = heroAt(e.b); float(h.x, h.y, '성공!', 'gold', '', 4.4); if (e.b === me) sfx('confirm', .7); } }
    else if (e.w === 'bite') { hitT = .25; hitA = 'bite'; emit(x, .8, z, 'fire', 6, 2.5, 2, HOT); }
    else if (e.w === 'dead') { sfx('explosion', 1); shake = Math.max(shake, .9); for (let i = 0; i < 3; i++) shock(0, 0, 5 + i * 3, i % 2 ? 0xffd166 : HOT, .5 + i * .2); burst(0, 2.4, 0, HOT, 7, .5); emit(0, 2.5, 0, 'fire', 40, 7, 6, 0xffb02e); say('용암괴수를 쓰러뜨렸다!', '#ffcf6b', 1.6); }
  }
  function hitRock(x, z, r) { shock(x, z, r, HOT, .35); decal(x, z, r * .9, 0x2a1210, .5, 1.6); spikes(x, z, r * .9, 0x5a4550, 9, 1.1, G.spike, .5); emit(x, .4, z, 'fire', 18, 5, 5, 0xffb02e); }

  // ---- 카메라: 세로·가로 모두 아래쪽에서 보스를 바라본다 (손님도 같은 방향) ----
  function camera(s, dt) {
    const h = HV[Game.me], por = cameraPortrait, d = por ? 29 : 21, k = fresh ? 1 : Math.min(1, dt * 5); fresh = false;
    cx += (X(h.x) * (por ? .62 : .45) - cx) * k; cz += (Z(h.y) * (por ? .5 : .3) - cz) * k; camX = cx; camZ = cz;
    const q = shake * .7, j = () => (rnd() - .5) * q;
    cam.position.set(cx + j(), d * .8 + j(), cz + d * .62 + (por ? 1.2 : .6)); cam.lookAt(cx, 0, cz + (por ? 1.6 : -1.1));
  }
  // 살리기 고리와 차오르는 용암
  function ground(s) {
    for (let i = 0; i < 2; i++) {
      const q = RV[i], dn = !!(s && !s.over && s.p[i].hp <= 0 && !(s.bo.rest > 0)), h = HV[i]; q.g.visible = dn && !!h; if (!q.g.visible) continue;
      q.g.position.set(X(h.x), 0, Z(h.y)); const k = Math.round(clamp(s.bo.rp[i], 0, 1) * 40);
      if (k !== q.k) { q.k = k; q.arc.geometry.dispose(); const r = CFG.boss.rev.r / U; q.arc.geometry = new T.RingGeometry(r - .42, r - .14, 40, 1, PI / 2, -TAU * Math.max(k, .01) / 40); }
    }
    const sf = s ? Math.round(bossSafe(s)) : CFG.boss.r; late.visible = sf < CFG.boss.r;
    if (late.visible && sf !== lateR) { lateR = sf; late.geometry.dispose(); const g = late.geometry = new T.RingGeometry(sf / U, CFG.boss.r / U + .6, 72, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 96 + .5, p.getY(i) / 96 + .5); if (sf > CFG.boss.r - 8) say('용암이 차올라요! 가운데로', '#ff5a4a', 2.4); }
  }
  function frame(s, dt, now) {
    BossMap.step(dt);
    if (s !== cur) { cur = s; told.clear(); fresh = true; hitT = 0; introN = -1; }
    const on = !!(s && s.bo), fov = cameraPortrait && !on ? 66 : 42;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    hud(s, dt);
    if (worldMode !== 'boss' || !B) return ties(null, now), zones(null, now);
    lavaT.offset.x += dt * .012; lavaT.offset.y += dt * .007; pose(on ? s : null, dt);
    if (on) camera(s, dt);
    ground(on ? s : null);
    ties(on ? s : null, now); zones(on ? s : null, now);   // 방패 그림이 카메라를 보게 카메라 다음에
  }
  return { world, frame, ev, bar, say, info: () => B };
})();
