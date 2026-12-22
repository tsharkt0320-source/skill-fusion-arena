// 보스 협동전 화면 (시안 39 "나", 두 발 사자왕): 화산 투기장 · 사자왕 · 공격 예고 · 위쪽 체력 막대 · 카메라.
// 판정은 rules.js의 stepBoss (s.bo). 여기는 그리기만 한다. render.js buildWorld가 BossFx.world를, ui.js frame이 BossFx.frame을, render.js onEv가 BossFx.ev를 부른다
const BossFx = (() => {
  const T = window.THREE, TAU = Math.PI * 2, RED = 0xff2a1c, YEL = 0xffc62e, ROCK = 0x4a3c48, ROCK2 = 0x382c38, GOLD = 0xd9912f, HOT = 0xff6a1c;
  let grad = null, lavaT = null, B = null, cur = null, ra = PI / 2, cx = 0, cz = 0, fresh = true, hitT = 0, hitA = '', sayT = 0, introN = -1;
  const TC = {}, ZG = new Map(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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
  // ---- 두 발 사자왕: 앞 = +z ----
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
    bake(b); return o;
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
    const g = new T.Group(), RA = CFG.boss.r / U; sd = 5;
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
    B = mkBoss(); g.add(B.g);
    B.g.traverse(o => { if (o.isMesh && o.material !== OUT && !o.material.isMeshToonMaterial) o.castShadow = false; });   // 빛나는 조각은 그림자를 안 만든다
    return g;
  }
  function world(on, par) { if (on || sky0) sky(on); if (on) { arena = arena || build(); par.add(arena); } }

  // ---- 바닥 예고: 흰 테두리 + 색 + 안에서 차오름. 빨강 = 피한다(꽉 찬 바닥), 노랑 = 막는다(두꺼운 테두리 + 방패) ----
  function flat(z, geo, c, o, y) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = y * 100; z.g.add(m); return m; }
  function addZone(z) {
    const v = { g: new T.Group() }, r = z.r / U;
    if (z.k === 'bSlam') { flat(v, new T.CircleGeometry(r, 40), RED, .42, .06); v.fill = flat(v, new T.CircleGeometry(r, 40), 0xff1408, .5, .07); flat(v, new T.RingGeometry(r - .08, r + .07, 48), 0xffffff, 1, .08); }
    else if (z.k === 'bSweep') {
      const w = CFG.boss.sweep.ang, a = -Math.atan2(z.dy, z.dx) - w;
      flat(v, new T.CircleGeometry(r, 40, a, w * 2), RED, .42, .06); v.fill = flat(v, new T.CircleGeometry(r, 40, a, w * 2), 0xff1408, .5, .07); flat(v, new T.RingGeometry(r - .08, r + .07, 40, 1, a, w * 2), 0xffffff, 1, .08);
      for (const s of [0, 1]) flat(v, new T.PlaneGeometry(r, .14).translate(r / 2, 0, 0), 0xffffff, 1, .08).rotation.z = a + s * w * 2;
    } else {
      flat(v, new T.RingGeometry(r - .26, r + .06, 48), YEL, 1, .08); flat(v, new T.RingGeometry(r + .06, r + .16, 48), 0x3a2408, .9, .075);
      const sh = new T.Shape(); sh.moveTo(0, .55); sh.lineTo(.45, .36); sh.lineTo(.42, -.12); sh.quadraticCurveTo(.3, -.42, 0, -.6); sh.quadraticCurveTo(-.3, -.42, -.42, -.12); sh.lineTo(-.45, .36);
      const G0 = new T.ShapeGeometry(sh), ic = v.ic = grp(v.g, 0, 4.7, 0), o = new T.Mesh(G0, new T.MeshBasicMaterial({ color: 0x3a2408, depthTest: false })), i = new T.Mesh(G0, new T.MeshBasicMaterial({ color: YEL, depthTest: false }));
      o.scale.setScalar(1.25); o.position.z = -.02; o.renderOrder = 20; i.renderOrder = 21; ic.add(o, i);
    }
    scene.add(v.g); ZG.set(z.id, v); return v;
  }
  function rmZone(id) { const v = ZG.get(id); scene.remove(v.g); v.g.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); ZG.delete(id); }
  function zones(s, now) {
    const seen = new Set();
    for (const z of s ? s.zn : []) {
      if (z.o !== 2) continue; seen.add(z.id);
      const v = ZG.get(z.id) || addZone(z), h = z.k === 'bMark' && HV[z.w];
      v.g.position.set(X(h ? h.x : z.x), 0, Z(h ? h.y : z.y));
      if (v.fill) v.fill.scale.setScalar(clamp(1 - (z.at ? z.t - (now - z.at) / 1000 : z.t) / z.t0, .001, 1));
      if (v.ic) { v.ic.quaternion.copy(cam.quaternion); v.ic.scale.setScalar(1 + .15 * Math.sin(now / 70)); }
    }
    for (const id of [...ZG.keys()]) if (!seen.has(id)) rmZone(id);
  }

  // ---- 사자왕 자세 ----
  function pose(s, dt) {
    const o = s && s.bo, t = performance.now() / 1000, sleep = !o || o.t > 1, low = sleep || o.tired > 0 || (s.over && s.winner === 0), k = Math.min(1, dt * (sleep ? 3 : 10));
    ra += angD((o ? o.a : PI / 2) - ra) * Math.min(1, dt * 18); B.g.rotation.y = PI / 2 - ra; hitT = Math.max(0, hitT - dt);
    B.b.position.y += ((low ? -.12 : Math.sin(t * 2) * .04) - B.b.position.y) * k;
    let hx = low ? .35 : -.42 + Math.sin(t * 1.3) * .05, hy = low ? -.55 : 0, l = 0, r = 0, lz = 0, jaw = low ? .3 : .08;
    const wind = !!(o && o.act), imp = !wind && hitT > 0, act = wind ? o.act : imp ? hitA : '';
    if (o && o.t > 0 && o.t <= 1) { hx = -.75; jaw = .8; l = r = -.7; }   // 깨어나며 울부짖기
    if (act === 'slam') { r = wind ? -2.3 : -.55; jaw = .4; } if (act === 'sweep') { l = wind ? -1.2 : -1; lz = wind ? 1.1 : -1; }
    if (act === 'mark') { hx = -.3; jaw = wind ? .25 : .8; r = wind ? -1.5 : -.9; } if (act === 'bite') { r = -.9; jaw = .5; }
    const q = imp ? Math.min(1, dt * 28) : k, to = (ob, key, v) => { ob[key] += (v - ob[key]) * q; };
    to(B.R.rotation, 'x', r); to(B.L.rotation, 'x', l); to(B.L.rotation, 'z', lz); to(B.head.rotation, 'x', hx); to(B.head.position, 'y', B.hy + hy); to(B.f.jaw.rotation, 'x', jaw); B.f.mouth.scale.y = 1 + B.f.jaw.rotation.x * 5;
    B.f.mane.forEach((m, i) => { m.g.scale.setScalar(1 + Math.sin(t * 6 + i * 1.7) * .035); if (m.c) m.g.children.forEach(c => { if (c.material.isMeshBasicMaterial && c.material !== OUT) c.material.color.setHex(low ? 0x84412f : m.c); }); });
    B.f.eyes.forEach(e => e.material.color.setHex(low ? 0x7a5a3a : act === 'mark' ? YEL : 0xfff06a));
  }

  // ---- 위쪽 체력 막대 · 친구 · 안내 글 ----
  const el = document.createElement('div'); el.id = 'boss'; el.hidden = true;
  el.innerHTML = '<div class="bnm"><b>재의 사자왕</b><span>1단계</span></div><div class="bbar"><i></i></div><div class="bbar stag"><i></i></div>';
  const fr = document.createElement('div'); fr.id = 'bmate'; fr.hidden = true; fr.innerHTML = '<img alt=""><div><span>친구</span><div class="bbar"><i></i></div></div>';
  const sy = document.createElement('div'); sy.id = 'bsay';
  $('battleHead').append(el, fr); document.body.append(sy);
  const [hpI, stI] = el.querySelectorAll('i'), frI = fr.querySelector('i'), sx = (e, v) => { const t = 'scaleX(' + clamp(v, 0, 1).toFixed(3) + ')'; if (e.style.transform !== t) e.style.transform = t; };
  function say(t, c, d) { sy.innerHTML = '<span></span>'; sy.firstChild.textContent = t; sy.firstChild.style.borderColor = c; sy.classList.add('on'); sayT = d || 1.4; }
  function hud(s, dt) {
    const on = !!(s && s.bo); if (el.hidden === on) { el.hidden = fr.hidden = !on; document.body.classList.toggle('bossOn', on); }
    if (sayT > 0 && ((sayT -= dt) <= 0 || !on)) { sayT = 0; sy.classList.remove('on'); }
    if (!on) return;
    const o = s.bo, b = bossOf(s), f = s.p[1 - Game.me], im = fr.querySelector('img'), src = heroImg(Game.heroes[1 - Game.me]);
    sx(hpI, b ? b.hp / b.mhp : 0); sx(stI, o.tired > 0 ? o.tired / CFG.boss.tired : o.sg / o.sgN); el.classList.toggle('tired', o.tired > 0);
    if (im.getAttribute('src') !== src) im.src = src; sx(frI, f.hp / f.mhp); fr.classList.toggle('down', f.hp <= 0);
    const n = Math.ceil(o.t); if (n !== introN) { introN = n; if (n > 0 && !s.over) say('사자왕이 깨어나요 ' + n, '#ffcf6b', 1.2); }
    const me = s.p[Game.me], mk = !s.over && s.zn.some(z => z.k === 'bMark' && z.w === Game.me) && me.bs[0] && me.bs[0].cd <= 0 && !(me.anti > 0);
    if (baseButtons[0]) baseButtons[0].classList.toggle('need', !!mk);
  }

  // ---- 판정 결과 → 화면·소리 (render.js onEv 끝에서) ----
  function ev(e) {
    if (e.k !== 'bo' || !B) return;
    const me = Game.me, k = ZK[e.z], x = X(e.x || 0), z = Z(e.y || 0);
    if (e.w === 'go') { say('시작!', '#ffcf6b', 1); shake = Math.max(shake, .6); shock(0, 0, 7, HOT, .6); sfx('explosion', .8); }
    else if (e.w === 'cast') {
      sfx('charge-up', .8);
      if (k === 'bSlam') say('빨강! 원 밖으로', '#ff5a4a', 1.2); else if (k === 'bSweep') say('빨강! 보스 뒤로', '#ff5a4a', 1.2);
      else say(e.b === me ? '노랑! 안티로 막기' : '노랑! 친구가 막을 차례', '#ffc62e', 1.8);
    } else if (e.w === 'hit') {
      hitT = .35; sfx('hit-heavy', 1); shake = Math.max(shake, .45);
      if (k === 'bSlam') { hitA = 'slam'; hitRock(x, z, e.r / U); }
      else { hitA = 'sweep'; const a = Math.atan2(e.dy, e.dx), w = CFG.boss.sweep.ang; for (let i = -3; i <= 3; i++) { const q = a + i / 3.4 * w, r = e.r / U * .72; emit(x + Math.cos(q) * r, .3, z + Math.sin(q) * r, 'fire', 5, 3, 3, i % 2 ? HOT : 0xffb02e); } shock(x, z, e.r / U, HOT, .3); }
    } else if (e.w === 'mark') {
      hitT = .35; hitA = 'mark'; sfx(e.ok ? 'sword-hit' : 'explosion', 1); shake = Math.max(shake, e.ok ? .3 : .6);
      pillar(x, z, e.ok ? 0xffd166 : HOT, .9, .4); shock(x, z, 2.6, e.ok ? 0xffd166 : HOT, .4);
    } else if (e.w === 'block') { const h = heroAt(e.b); float(h.x, h.y, '막았다!', 'gold', '', 4.4); stars(X(h.x), 1.1, Z(h.y), 12, [0xffd166, 0xffffff], 4, 3, .5); }
    else if (e.w === 'tired') { say('지쳤다! 지금 때리기', '#8ffff0', 2); sfx('confirm', 1); stars(0, 4.4, 0, 14, [0xffe14a, 0xffffff], 3, 2, .6); }
    else if (e.w === 'bite') { hitT = .25; hitA = 'bite'; emit(x, .8, z, 'fire', 6, 2.5, 2, HOT); }
    else if (e.w === 'dead') { sfx('explosion', 1); shake = Math.max(shake, .9); for (let i = 0; i < 3; i++) shock(0, 0, 5 + i * 3, i % 2 ? 0xffd166 : HOT, .5 + i * .2); burst(0, 2.4, 0, HOT, 7, .5); emit(0, 2.5, 0, 'fire', 40, 7, 6, 0xffb02e); say('사자왕을 쓰러뜨렸다!', '#ffcf6b', 1.6); }
  }
  function hitRock(x, z, r) { shock(x, z, r, HOT, .35); decal(x, z, r * .9, 0x2a1210, .5, 1.6); spikes(x, z, r * .9, 0x5a4550, 9, 1.1, G.spike, .5); emit(x, .4, z, 'fire', 18, 5, 5, 0xffb02e); }

  // ---- 카메라: 세로·가로 모두 아래쪽에서 보스를 바라본다 (손님도 같은 방향) ----
  function camera(s, dt) {
    const h = HV[Game.me], por = cameraPortrait, d = por ? 29 : 21, k = fresh ? 1 : Math.min(1, dt * 5); fresh = false;
    cx += (X(h.x) * (por ? .62 : .45) - cx) * k; cz += (Z(h.y) * (por ? .5 : .3) - cz) * k; camX = cx; camZ = cz;
    const q = shake * .7, j = () => (rnd() - .5) * q;
    cam.position.set(cx + j(), d * .8 + j(), cz + d * .62 + (por ? 1.2 : .6)); cam.lookAt(cx, 0, cz + (por ? 1.6 : -1.1));
  }
  function frame(s, dt, now) {
    if (s !== cur) { cur = s; fresh = true; hitT = 0; introN = -1; }
    const on = !!(s && s.bo), fov = cameraPortrait && !on ? 66 : 42;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    hud(s, dt);
    if (worldMode !== 'boss' || !B) return zones(null, now);
    lavaT.offset.x += dt * .012; lavaT.offset.y += dt * .007; pose(on ? s : null, dt);
    if (on) camera(s, dt);
    zones(on ? s : null, now);   // 방패 그림이 카메라를 보게 카메라 다음에
  }
  return { world, frame, ev, info: () => B };
})();
