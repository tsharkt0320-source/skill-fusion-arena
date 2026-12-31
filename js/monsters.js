// 몬스터 모양 (툰): 미니언·웨이브 몬스터·숲 캠프. 시안 4의 툰 몬스터를 게임용으로 가볍게 줄였다.
// render.js 다음에 불러온다. 전역으로 내보내는 것은 mkToonMon, TOON_MLY 둘뿐.
// 종류마다 한 번 만들어 두고 복제해서 쓴다 (모양·재질을 같이 써서 가볍다).
(() => {
  const T = window.THREE; if (!T) return;
  const PI = Math.PI;
  const SPH = (r, a, b, ...x) => new T.SphereGeometry(r, a || 16, b || 12, ...x), CYL = (t, b, h, n, ...x) => new T.CylinderGeometry(t, b, h, n || 12, ...x),
    CONE = (r, h, n, ...x) => new T.ConeGeometry(r, h, n || 10, ...x), BOX = (w, h, d) => new T.BoxGeometry(w, h, d), TOR = (r, t) => new T.TorusGeometry(r, t, 8, 20);
  const grad = (() => { const c = document.createElement('canvas'); c.width = 3; c.height = 1; const x = c.getContext('2d'); ['#7a7a7a', '#c4c4c4', '#ffffff'].forEach((col, i) => { x.fillStyle = col; x.fillRect(i, 0, 1, 1); }); const t = new T.CanvasTexture(c); t.minFilter = t.magFilter = T.NearestFilter; return t; })();
  const OUTM = new T.MeshBasicMaterial({ color: 0x181424, side: T.BackSide }), MC = {};
  const toon = (c, em) => MC['t' + c + '_' + (em || 0)] || (MC['t' + c + '_' + (em || 0)] = new T.MeshToonMaterial({ color: c, gradientMap: grad, emissive: em || 0 }));
  const basic = c => MC['b' + c] || (MC['b' + c] = new T.MeshBasicMaterial({ color: c }));
  const blobM = new T.MeshBasicMaterial({ color: 0x14280e, transparent: true, opacity: .26, depthWrite: false });
  // 굵은 외곽선 (작은 조각은 외곽선 없이: 그리는 양을 줄인다)
  function outline(m, e) {
    const g = m.geometry; g.computeBoundingBox(); const s = new T.Vector3(), c = new T.Vector3(); g.boundingBox.getSize(s); g.boundingBox.getCenter(c);
    const f = new T.Vector3((s.x + e) / Math.max(s.x, .01), (s.y + e) / Math.max(s.y, .01), (s.z + e) / Math.max(s.z, .01)), ol = new T.Mesh(g, OUTM);
    ol.scale.copy(f); ol.position.set(c.x * (1 - f.x), c.y * (1 - f.y), c.z * (1 - f.z)); m.add(ol); return m;
  }
  const tm = (geo, col, e, em) => { const m = new T.Mesh(geo, toon(col, em)); if ((e || .1) >= .06) { outline(m, e || .1); m.castShadow = true; } return m; };
  const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const rot = (o, x, y, z) => { o.rotation.set(x, y, z); return o; };
  const scl = (o, x, y, z) => { o.scale.set(x, y === undefined ? x : y, z === undefined ? x : z); return o; };
  function blob(r) { const b = new T.Mesh(new T.CircleGeometry(1, 20), blobM); b.rotation.x = -PI / 2; b.position.y = .02; b.scale.setScalar(r); return b; }
  function base(r) { const g = new T.Group(); g.add(blob(r)); return g; }
  // 성난 눈: 빨간 눈 + 기울어진 눈썹
  function angry(p, y, z, w, s, col, pup) {
    s = s || 1; col = col || 0xff2a2a;
    for (const sx of [-1, 1]) {
      p.add(at(new T.Mesh(SPH(.075 * s, 10, 8), toon(col, col)), sx * w, y, z));
      if (pup !== false) p.add(at(new T.Mesh(SPH(.032 * s, 6, 5), basic(0x1a0a0a)), sx * w, y, z + .06 * s));
      const b = at(new T.Mesh(BOX(.17 * s, .045 * s, .05), basic(0x181424)), sx * w * 1.05, y + .09 * s, z + .01); b.rotation.z = sx * .5; p.add(b);
    }
  }
  window.L19K = { SPH, CYL, CONE, BOX, TOR, tm, at, rot, scl, base, grad, OUTM };   // dark.js가 같은 붓으로 그린다
  const M = {
    // 해골 병사 (대전 근접 미니언: 투구·방패가 팀 색)
    skel(c) { const g = base(.5), dk = 0x3a3e4a, bone = 0xe8e4d8;
      for (const sx of [-1, 1]) g.add(at(tm(CYL(.07, .07, .4, 8), bone, .06), sx * .12, .2, 0));
      g.add(at(scl(tm(SPH(.3), dk), 1, 1, .8), 0, .58, 0));
      const hd = at(new T.Group(), 0, 1.02, 0); g.add(hd); hd.add(scl(tm(SPH(.32), bone), 1, 1, .95)); hd.add(at(tm(SPH(.34, 16, 10, 0, PI * 2, 0, PI / 2.4), c), 0, .04, -.03));
      for (const sx of [-1, 1]) hd.add(at(scl(new T.Mesh(SPH(.08, 8, 6), basic(0x1a1a2a)), 1, 1.2, .5), sx * .11, -.02, .27));
      angry(hd, -.02, .3, .11, .9, 0x6ad8ff, false);
      const sw = at(rot(new T.Group(), .3, 0, -.3), .38, .55, .15); g.add(sw); sw.add(at(tm(BOX(.08, .7, .03), 0xc8ccd4, .06), 0, .35, 0)); sw.add(at(tm(BOX(.22, .05, .07), 0x8a6a3a, .04), 0, 0, 0));
      g.add(at(rot(tm(CYL(.26, .26, .06, 14), c, .06), PI / 2, 0, 0), -.36, .55, .12)); return g; },
    // 부엉이 (대전 원거리 미니언: 몸이 팀 색)
    owl(c, belly) { const g = base(.45), b = at(new T.Group(), 0, .55, 0); g.add(b);
      b.add(scl(tm(SPH(.42), c), 1, 1.05, .9)); b.add(at(scl(tm(SPH(.26), belly, .06), 1, 1, .5), 0, -.08, .26));
      for (const sx of [-1, 1]) { b.add(at(rot(scl(tm(SPH(.2), c), .45, 1, .8), 0, 0, sx * .35), sx * .42, -.02, 0)); b.add(at(rot(tm(CONE(.1, .26, 8), c, .06), 0, 0, sx * -.5), sx * .26, .42, 0)); b.add(at(tm(BOX(.08, .1, .14), 0xffa020, .05), sx * .12, -.44, .08)); }
      b.add(at(rot(tm(CONE(.06, .14, 8), 0xffa020, .05), PI / 2 + .3, 0, 0), 0, .02, .4)); angry(b, .12, .35, .15, 1.1); return g; },
    // 오크 전사 (대전 큰 미니언: 투구가 팀 색)
    orc(c, helm) { const g = base(.6);
      for (const sx of [-1, 1]) g.add(at(scl(tm(SPH(.15), 0x5a4a3a), 1, 1.4, 1.1), sx * .18, .2, 0));
      g.add(at(scl(tm(SPH(.42), 0x8a6a4a), 1.1, .9, .9), 0, .62, 0));
      const hd = at(new T.Group(), 0, 1.05, .05); g.add(hd); hd.add(scl(tm(SPH(.3), c), 1.1, .95, 1)); hd.add(at(scl(tm(SPH(.32, 16, 10, 0, PI * 2, 0, PI / 2.2), helm), 1.05, 1, 1.05), 0, .06, -.02));
      for (const sx of [-1, 1]) { hd.add(at(tm(CONE(.04, .12, 6), 0xfff6e0, .03), sx * .1, -.08, .27)); hd.add(at(rot(tm(CONE(.07, .2, 6), c, .06), 0, 0, sx * -1.3), sx * .34, .02, 0)); g.add(at(scl(tm(SPH(.14), c), 1, 1.3, 1), sx * .5, .62, .05)); }
      angry(hd, .03, .26, .11, .9, 0xffe14a);
      const cl = at(rot(new T.Group(), .5, 0, -.4), .55, .45, .2); g.add(cl); cl.add(at(tm(CYL(.05, .1, .7, 8), 0x8a5a2a), 0, .3, 0)); for (let k = 0; k < 3; k++) cl.add(at(rot(tm(CONE(.04, .12, 5), 0xd8d8e0, .03), 0, 0, PI / 2), .1, .45 + k * .1, 0));
      return g; },
    // 돌게 (웨이브 근접 졸개)
    crab() { const g = base(.6), c = 0x6a6878;
      g.add(at(scl(tm(SPH(.38), c), 1.15, .7, .9), 0, .38, 0));
      for (const sx of [-1, 1]) { const cw = at(new T.Group(), sx * .55, .7, .1); g.add(cw); cw.add(scl(tm(SPH(.3), 0xc85a4a), 1, .9, 1)); cw.add(at(rot(tm(CONE(.1, .25, 6), 0xc85a4a, .06), .4, 0, sx * -.5), sx * .08, .28, .1));
        for (let k = 0; k < 3; k++) g.add(at(rot(tm(CYL(.03, .025, .4, 5), 0x3a3848, .04), 0, 0, sx * -.9), sx * .45, .18, -.15 + k * .17));
        g.add(at(tm(CYL(.025, .025, .2, 5), c, .04), sx * .12, .72, .2)); }
      angry(g, .84, .22, .12, .9); return g; },
    // 가시 복어 (웨이브 궁수)
    puffer() { const g = base(.45), b = at(new T.Group(), 0, .62, 0); g.add(b); const c = 0xffb030, sp = 0xff6a20;
      b.add(tm(SPH(.42), c)); b.add(at(scl(tm(SPH(.3), 0xfff0c0, .06), 1, .8, .5), 0, -.12, .22));
      const up = new T.Vector3(0, 1, 0);
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, e = (i % 2) * .5 - .1; const s_ = tm(CONE(.07, .24, 5), sp, .04); const d = new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) + .2, Math.sin(a) * Math.cos(e) * .6 - .3).normalize(); s_.position.copy(d.clone().multiplyScalar(.44)); s_.quaternion.setFromUnitVectors(up, d); b.add(s_); }
      for (const sx of [-1, 1]) b.add(at(rot(scl(tm(CONE(.12, .25, 4), sp, .06), 1, 1, .3), 0, 0, sx * 1.9), sx * .44, -.05, 0));
      b.add(at(tm(TOR(.06, .03), 0xff5a6a, .04), 0, -.05, .42)); angry(b, .12, .38, .15); return g; },
    // 그림자 늑대 (웨이브 돌격병). horn = 뿔 짐승 (웨이브 정예)
    wolf(c, li, eye, horn) { const g = base(.65);
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) g.add(at(tm(CYL(.07, .06, .45, 6), c, .06), sx * .17, .22, sz * .3));
      g.add(at(scl(tm(SPH(.34), c), .9, .8, 1.45), 0, .62, 0)); g.add(at(scl(tm(SPH(.22), li, .06), 1, .9, 1.2), 0, .55, .18));
      for (let i = 0; i < 4; i++) g.add(at(rot(tm(CONE(.08, .3, 5), c, .04), -.6 - i * .08, 0, (i % 2 - .5) * .5), (i % 2 - .5) * .15, .86, .3 - i * .18));
      const hd = at(new T.Group(), 0, .86, .52); g.add(hd); hd.add(scl(tm(SPH(.24), c), 1, .9, 1.05)); hd.add(at(tm(BOX(.2, .15, .28), li, .06), 0, -.06, .22)); hd.add(at(tm(SPH(.05, 6, 5), 0x1a1a1a, .02), 0, -.01, .37));
      for (const sx of [-1, 1]) hd.add(at(rot(tm(CONE(.08, .22, 4), c, .06), 0, 0, sx * -.3), sx * .14, .22, -.04));
      angry(hd, .06, .2, .1, .8, eye, false);
      g.add(at(rot(tm(CONE(.12, .45, 6), c, .06), -2.2, 0, 0), 0, .72, -.62));
      if (horn) { g.add(at(scl(tm(SPH(.36), 0x5a5a68), 1.3, .6, 1.2), 0, .95, -.05));
        for (const sx of [-1, 1]) { g.add(at(rot(tm(CONE(.08, .5, 8), 0xe8e2d0, .06), -.5, 0, sx * -.7), sx * .26, 1.22, .45)); g.add(at(rot(tm(CONE(.1, .4, 6), 0xe8e2d0, .06), 0, 0, sx * -.4), sx * .35, 1.15, -.15)); } }
      return g; },
    // 이끼 골렘 (웨이브 보스)
    golem() { const g = base(.8), c = 0x8a8a92, gl = 0x6ff0ff;
      for (const sx of [-1, 1]) g.add(at(scl(tm(new T.DodecahedronGeometry(.22), c), 1, 1.2, 1), sx * .24, .22, 0));
      g.add(at(scl(tm(new T.DodecahedronGeometry(.5), c), 1.1, .9, .85), 0, .8, 0)); g.add(at(scl(tm(new T.DodecahedronGeometry(.18), c), 1, .9, 1), 0, 1.3, .12));
      for (const sx of [-1, 1]) { g.add(at(tm(new T.DodecahedronGeometry(.25), c), sx * .62, .95, .05)); g.add(at(scl(tm(new T.DodecahedronGeometry(.28), c), 1, 1.2, 1), sx * .72, .5, .12)); }
      for (let i = 0; i < 4; i++) g.add(at(rot(new T.Mesh(BOX(.04, .22, .02), basic(gl)), 0, 0, [.3, -.2, .1, -.4][i]), [-.2, .15, -.05, .22][i], .75 + [.1, -.1, .15, 0][i], .42));
      angry({ add: m => { m.position.y += 1.3; m.position.z += .25; g.add(m); } }, 0, 0, .07, .8, gl, false);
      for (let i = 0; i < 5; i++) g.add(at(rot(tm(CONE(.06, .2, 5), 0x5ad84a, .04), 0, 0, [.3, -.2, .1, -.4, .2][i]), [-.25, -.1, .05, .2, .3][i], 1.2, -.1));
      return g; },
    // 젤리 (숲 캠프)
    jelly(c, rim) { const g = base(.4), b = at(new T.Group(), 0, 1.0, 0); g.add(b);
      b.add(scl(tm(SPH(.42, 18, 10, 0, PI * 2, 0, PI / 2), c), 1, 1.05, 1)); b.add(at(scl(tm(SPH(.1, 8, 6), 0xffffff, .03), 1, .7, .5), -.18, .25, .28));
      b.add(at(rot(tm(TOR(.38, .06), rim, .06), PI / 2, 0, 0), 0, 0, 0));
      for (let i = 0; i < 3; i++) b.add(at(rot(tm(CONE(.05, .6, 5), rim, .04), PI, 0, (i - 1) * .2), (i - 1) * .2, -.32, 0));
      angry(b, .14, .37, .13); return g; },
    // 두꺼비 왕 (대전 보스 캠프)
    frog(c) { const g = base(.75);
      g.add(at(scl(tm(SPH(.5), c), 1.2, .75, 1), 0, .4, 0)); g.add(at(scl(tm(SPH(.38), 0xe8f0b0, .06), 1.1, .7, .6), 0, .3, .2));
      for (const sx of [-1, 1]) { g.add(at(tm(SPH(.17), c), sx * .26, .78, .12)); g.add(at(scl(tm(SPH(.2), c), 1.2, .5, 1.4), sx * .5, .12, .2)); }
      g.add(at(new T.Mesh(BOX(.5, .04, .04), basic(0x3a1a1a)), 0, .42, .5));
      angry({ add: m => { m.position.y += .82; m.position.z += .25; g.add(m); } }, 0, 0, .26, .9, 0xffd040);
      const cr = at(new T.Group(), 0, .78, -.02); g.add(cr); cr.add(tm(CYL(.2, .22, .12, 10), 0xffc83a, .06)); for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; cr.add(at(tm(CONE(.05, .16, 6), 0xffc83a, .04), Math.cos(a) * .17, .12, Math.sin(a) * .17)); }
      cr.add(at(tm(new T.OctahedronGeometry(.05), 0xff3a6a, .03), 0, .03, .22));
      return g; }
  };
  const TEAM = [0x3d8bff, 0xff4d5e, 0x8fdc5a], BELLY = [0xc8e0ff, 0xffd0d6];
  // 게임 종류 → [만들기, 크기]. 대전 미니언은 팀마다 따로 만든다
  const DEF = {
    m: tm_ => [M.skel(TEAM[tm_]), 1.27], r: tm_ => [M.owl(TEAM[tm_], BELLY[tm_]), 1.13], b: tm_ => [M.orc(0x7ab040, TEAM[tm_]), 1.67], R: tm_ => [M.skel(TEAM[tm_]), 2.4],   // 미니언 40 (시안 13, 예전 30)
    z: () => [M.crab(), .85], a: () => [M.puffer(), .85], c: () => [M.wolf(0x4a4c58, 0x8a8c98, 0xffffff), 1.0],
    e: () => [M.wolf(0x3a3a44, 0x5a5a66, 0xffe14a, 1), 1.45], B: () => [M.golem(), 2.1],
    J: () => [M.jelly(0xb551e6, 0x7a2fb0), 1.1], i: () => [M.jelly(0xb551e6, 0x7a2fb0), .62], f: () => [M.jelly(0x8fd8ff, 0x3df08a), 1.0], d: () => [M.crab(), 1.1], s: () => [M.crab(), 1.0], t: () => [M.frog(0x7a8a4a), 1.1], h: () => [M.frog(0x4fae6a), .9],   // 모델을 못 받았을 때
    Q: () => [M.wolf(0xf2b632, 0x3a2a1a, 0xffffff), 1.7], k: () => [M.golem(), 1.9], w: () => [M.crab(), 2.4], x: () => [M.crab(), .6], n: () => [M.jelly(0xe8dcff, 0xb9a4e8), .8], g: () => [Fx78.hole(), 1],   // 모델을 못 받았을 때 (구멍은 늘 이 모양)
    j: () => [M.jelly(0x6fdc6a, 0x3aa83a), 1.0], K: () => [M.frog(0x8a5ad8), 1.7]
  };
  // 이름표 높이
  window.TOON_MLY = { m: 2.13, r: 1.73, b: 2.67, z: 1.1, a: 1.3, c: 1.5, e: 2.4, B: 3.3, j: 1.65, K: 2.0 };
  const CACHE = {};

  // 파일명, 게임에서의 키, 걷기 한 주기의 초·이동 거리(키 1 기준), 공격 타격 시각.
  const MODELS = {
    z: ['z', .95, .8, .58, .08],
    a: ['a', 1.15, .78, .53, .08],
    c: ['c', 1.3, .72, .68, .08],
    e: ['e', 2.2, .88, .74, .10],
    B: ['Boss', 3.1, 1.16, .58, .10],
    j: ['j', 1.35, .76, .56, .10],
    K: ['K', 1.9, .96, .62, .10],
    T: ['T', 2.0, 1, 0, .06],
    S: ['S', 1.5, .8, .5, .08],
    P: ['P', 1.5, .84, .47, .08],
    G: ['G', 2.4, 1, .53, .10],
    H: ['H', 2.0, .76, .61, .08],
    W: ['W', 1.0, .68, .79, .08],
    // 시안 40: 하늘·땅 몬스터 6종과 소환물 2종
    v: ['v', 1.09, .3, .85, .08],
    y: ['y', 1.24, .32, .94, .10],
    o: ['o', 1.57, 1.42, .51, .10],
    D: ['D', 2.16, .6, .89, .10],
    u: ['u', 1.34, .66, .46, .09],
    q: ['q', 1.87, 1.02, .43, .10],
    X: ['X', 2.05, 1.2, 0, .09],
    F: ['F', 1.3, .88, 1.02, .09],
    // 시안 75: 웨이브에 들어갈 때만 받는다 (LATE)
    d: ['drum', 1.55, .7, .46, .12],
    J: ['jelly', 1.3, .7, .55, .14],
    i: ['jelly', .72, .7, .55, .14],
    f: ['jfish', 1.85, 1.5, .5, .2],
    s: ['snail', 1.75, 1.6, .28, .14],
    t: ['toad', 1.75, .9, .55, .22],
    h: ['cham', 1.45, .9, .6, .14],
    // 시안 78: 우두머리 셋과 알·새끼 거미
    Q: ['queen', 2.75, .4, .8, .16], k: ['mole', 2.9, 1.1, .4, .18], w: ['spider', 2.7, .8, .75, .16], x: ['spiderling', .85, .8, .75, .16], n: ['egg', 1.15, 1.2, 0, .08],
    // 시안 106: 라인전 꼬마 기사 셋(LANE, 라인전에서만 받는다. 빨강 편은 그림의 파랑만 바꾼다)과 소굴의 주인 넷
    m: ['minm', 1.95, .6, .36, .10], r: ['minr', 1.85, .6, .36, .10], b: ['minb', 2.6, .6, .36, .10],
    1: ['lord1', 3.1, 1.333, .40, 1.1], 2: ['lord2', 2.5, .867, .68, 1.07], 3: ['lord3', 2.8, 1.133, .41, 1.1], 4: ['lord4', 2.6, .667, .44, 1.03],
    // 시안 88 중간 보스 다섯
    5: ['dok', 3, 1.067, .4, .73], 6: ['mam', 3.1, 1.2, .4, .7], 7: ['jes', 3.6, 1, .5, .9], 8: ['box', 3.5, 1, .45, .8], 9: ['oct', 3.1, 1, .45, .76],
    // 시안 123 어둠지하 보스 넷 (δ = 둘째 뿔소, 어둠지하에서만 받는다)
    0: ['ghost', 3.5, 1.6, 0, 1.1], 'α': ['crow', 2.9, .9, .4, 1], 'β': ['mirror', 3.6, 1.2, .4, 1.05], 'γ': ['rhino', 2.35, 1, .6, 1.15], 'δ': ['rhino', 2.35, 1, .6, 1.15]
  };
  const CHF = '123456789', LANE = 'mrb', CAVE = '0αβγδ';
  const WAV = 'zacqvyou', LATE = 'dJifsthQkwxneBD' + CHF, SLIM = 'vyoDuqXFRφ' + CAVE + LANE + LATE;
  const assets = Object.create(null);
  const bodyMat = new T.MeshLambertMaterial({ color: 0xd0d0d0, vertexColors: true, side: T.DoubleSide, shadowSide: T.FrontSide });
  const glowMat = new T.MeshBasicMaterial({ vertexColors: true });
  const clearMat = new T.MeshLambertMaterial({ color: 0xe4e4e4, vertexColors: true, transparent: true });   // 비치는 겉 (투명도는 정점 색)
  const shadowGeo = new T.CircleGeometry(1, 20).rotateX(-PI / 2);
  const teamGeo = new T.RingGeometry(.94, 1, 28).rotateX(-PI / 2);
  const teamMat = TEAM.map(color => basic(color));
  const gltf = window.GLTF;
  let lane = null, common = null, cave = null;
  // 빨강 편: 그림에서 파란 천만 빨갛게 (은색 쇠와 금색은 그대로)
  const redMap = t => {
    const c = document.createElement('canvas'), w = c.width = t.image.width, h = c.height = t.image.height, x = c.getContext('2d'); x.drawImage(t.image, 0, 0); const d = x.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) { const r = p[i], g = p[i + 1], b = p[i + 2]; if (b > 50 && b - r > b * .3) { p[i] = Math.min(255, b * 1.02); p[i + 1] = g * .52; p[i + 2] = r * .8 + b * .16; } }
    x.putImageData(d, 0, 0); const o = new T.CanvasTexture(c); for (const k of ['flipY', 'wrapS', 'wrapT', 'minFilter', 'magFilter', 'anisotropy', 'colorSpace']) o[k] = t[k]; return o;
  };
  let late = null;   // 웨이브에서만 나오는 몬스터를 받는 함수 (한 번만)
  if (gltf && !/[?&]nomodel/.test(location.search)) {
    const loader = new gltf.GLTFLoader();
    const get = ty => {
      const [file, height, walk, stride, contact] = MODELS[ty];
      const warn = error => console.warn('몬스터 모델을 못 불러왔어요', file, error);
      loader.load('models/mon/' + file + '.glb?v=' + ('vyouJijf'.includes(ty) ? 103 : 'zacqdsth'.includes(ty) ? 102 : 'GWFSPKD'.includes(ty) ? 101 : CAVE.includes(ty) ? 100 : '1234eB'.includes(ty) ? 99 : (ty > '4' && CHF.includes(ty)) ? 95 : 'Qkw'.includes(ty) ? 95 : 'mrb'.includes(ty) ? 83 : LATE.includes(ty) ? 60 : 49), result => {
        const clips = Object.fromEntries(result.animations.map(clip => [clip.name, clip]));
        const body = result.scene.getObjectByName('body'); if (ty === 'n') for (const k of ['walk', 'attack', 'hit', 'death']) clips[k] ||= clips.idle;   // 알은 가만히 있는 동작뿐
        if (!body?.isSkinnedMesh || !clips.idle || !clips.walk || !clips.attack || !clips.hit || !clips.death) {
          warn('body 또는 동작 누락');
          return;
        }
        if (ty === 'δ') result.scene.traverse(o => { const a = o.isMesh && o !== body && o.geometry.attributes.color; if (!a) return; const q = o.geometry.attributes.color = a.clone(); for (let i = 0; i < a.count; i++) { q.setX(i, a.getZ(i)); q.setZ(i, a.getX(i)); } });   // 아우: 뿔과 빛의 주황을 파랑으로 맞바꾼다
        // COLOR_0의 화면 색을 그대로 쓴다. 몸 폭은 앞을 보는 자세에서 좌우(X)로 잰다.
        if (!body.geometry.boundingBox) body.geometry.computeBoundingBox();
        const bounds = body.geometry.boundingBox;
        result.scene.traverse(o => {
          if (!o.isMesh) return;
          if (o === body && o.material.map) { const t = o.material.map; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; o.material = new T.MeshLambertMaterial({ color: 0xe4e4e4, map: t, side: T.DoubleSide, shadowSide: T.FrontSide }); }
          else o.material = o === body ? bodyMat : o.name === 'clear' ? clearMat : glowMat;
          o.castShadow = o === body && ('eBKGDqQkw' + CHF + CAVE).includes(ty);
          o.frustumCulled = false;   // 움직이는 뼈를 포함한 범위는 모델 전체로 검사한다
        });
        assets[ty] = { scene: result.scene, clips, height, walk, stride, contact, width: bounds.max.x - bounds.min.x };
        if (LANE.includes(ty)) { const sc = gltf.SkU.clone(result.scene), q = sc.getObjectByName('body'); q.material = q.material.clone(); q.material.map = redMap(q.material.map); assets[ty + 1] = { ...assets[ty], scene: sc }; if (ty === 'm') for (const k of ['', 1]) assets['R' + k] = { ...assets['m' + k], height: 3.7 }; }   // R: 대장 기사(시안 117)는 근접 기사를 두 배쯤 크게
      }, undefined, warn);
    };
    common = () => { common = null; for (const ty in MODELS) if (!WAV.includes(ty) && !LATE.includes(ty) && !LANE.includes(ty) && !CAVE.includes(ty)) get(ty); };
    cave = () => { cave = null; for (const ty of CAVE) get(ty); };   // 어느 모드에서나 쓰는 것 (소환수·숲 몬스터). 판에 들어갈 때 받는다
    lane = () => { lane = null; for (const ty of LANE) get(ty); };
    late = () => { late = null; for (const ty of WAV + LATE) get(ty); };
  }

  const frustum = new T.Frustum(), viewMatrix = new T.Matrix4(), sphere = new T.Sphere();
  const corpses = [];
  let now = 0;

  function makeModel(m, asset) {
    const g = new T.Group(), ground = new T.Group(), model = gltf.SkU.clone(asset.scene);
    const radius = CFG.mon[m.ty].r / 40;
    const height = SLIM.includes(m.ty) ? asset.height : Math.min(asset.height, radius * 4.8 / asset.width);   // 날개·팔이 긴 것은 폭으로 줄이지 않는다
    model.scale.setScalar(height);  // GLB의 바닥부터 꼭대기까지 1. H의 떠 있는 여백도 포함
    g.add(ground, model);
    const shadow = new T.Mesh(shadowGeo, blobM);
    shadow.scale.setScalar(Math.max(.35, radius * 1.25)); shadow.position.y = .025; ground.add(shadow);
    if ('TSPGHWXF'.includes(m.ty)) {
      const ring = new T.Mesh(teamGeo, teamMat[Game.s && Game.s.co ? (m.tm === Game.me ? 0 : m.tm === Game.s.mt ? 1 : 2) : Game.s && Game.s.tv ? (m.tm === Game.me ? 0 : mySide(m.tm) ? 2 : 1) : m.tm === 1 ? 1 : 0]);
      ring.scale.setScalar(m.ty === 'T' ? height * .42 : Math.max(.43, radius * 1.55));
      ring.position.y = .045; ground.add(ring);
    }

    if (m.ty === 'R') { const f = typeof ShopE !== 'undefined' && ShopE.flag && ShopE.flag(m.tm & 1); if (f) { f.scale.setScalar(2.2); f.position.set(-.3, .5, -.75); f.rotation.y = PI / 4; g.add(f); } }   // 대장 깃발
    window.TOON_MLY[m.ty] = height + .3;
    const mixer = new T.AnimationMixer(model), clips = asset.clips;
    const idle = mixer.clipAction(clips.idle);
    g.monModel = {
      ground, model, mixer, idle, walk: mixer.clipAction(clips.walk),
      attack: mixer.clipAction(clips.attack), hit: mixer.clipAction(clips.hit), death: mixer.clipAction(clips.death),
      ty: m.ty, pop: m.ty === 'J', contact: asset.contact, walkRate: asset.stride ? asset.walk / (asset.stride * height) : 0,
      cullRadius: height * 1.5 + .5, at: now, base: idle, baseTime: 0, current: null,
      once: null, onceAt: 0, lastHit: -Infinity, deathAt: 0, y0: 0, ex: '', exAt: 0,
      more: Object.fromEntries(['tired', 'dig', 'up', 'skill1', 'skill2', 'roar', 'special', 'sleep', 'fly', 'perch', 'block', 'crash', 'down', 'rise'].filter(k => clips[k]).map(k => [k, mixer.clipAction(clips[k])]))
    };
    return g;
  }

  function drawPose(g, action, time) {
    const d = g.monModel, p = g.position;
    sphere.center.set(p.x, p.y + .5, p.z);
    sphere.radius = d.cullRadius;
    g.visible = frustum.intersectsSphere(sphere);
    if (!g.visible) return;
    if (d.current !== action) {
      if (d.current) d.current.stop();
      d.current = action.reset().play();
    }
    // 시간만 추적하다 화면 안에서 필요한 포즈를 샘플링한다. 공격 시작 프레임은 정확히 contact다.
    action.time = time;
    d.mixer.update(0);
  }

  function updateModel(g, speed, stopped, attack, hit, ex = '') {
    const d = g.monModel;
    // 따로 있는 동작: tired(지침, 되풀이) · dig(땅으로, 끝자세 유지) · up(튀어나오기)
    if (d.ex === 'c:down' && ex !== 'c:down' && d.more.rise) { d.once = d.more.rise; d.onceAt = now; }
    if (d.ex === 'dig' && !ex && d.more.up) { d.once = d.more.up; d.onceAt = now; attack = false; }
    if (ex !== d.ex) { d.ex = ex; d.exAt = now; }
    if (ex.startsWith('c:')) {   // 소굴의 주인·중간 보스: 규칙이 정한 때에 맞춰 동작을 돌린다
      const k = ex.slice(2), t = now - d.exAt, A = CFG.chief[d.ty][k]; d.once = null; d.at = now; const Q = typeof OuterE !== 'undefined' && OuterE.pose(d, k, t); if (Q) return drawPose(g, Q[0], Q[1]);
      if (k === 'sleep') return drawPose(g, d.idle, now * .45 % d.idle.getClip().duration);
      if (k === 'roar') { const a = d.more.roar || d.attack, l = a.getClip().duration; return drawPose(g, a, d.more.roar ? Math.min(t * l / 1.1, l - .001) : Math.min(t, l - .001)); }
      if (k === 'tired') return drawPose(g, d.more.tired || d.idle, (t * (d.more.tired ? 1 : .4)) % (d.more.tired || d.idle).getClip().duration);
      if (A) { const a = k === 'attack' ? d.attack : d.more[k] || d.attack, l = a.getClip().duration; return drawPose(g, a, Math.min(t * l / A.t, l - .001)); }
    }
    if (ex === 'charge') {   // 힘을 모으는 자세: 때리는 동작을 때리기 직전까지만
      d.once = null; d.at = now; drawPose(g, d.attack, d.contact * .9 * Math.min(1, (now - d.exAt) / .4)); return;
    }
    if (ex && d.more[ex]) {
      const a = d.more[ex], len = a.getClip().duration, t = now - d.exAt;
      d.once = null; d.at = now; drawPose(g, a, ex === 'tired' ? t % len : Math.min(t, len - .001)); return;
    }
    const walking = !stopped && d.walkRate > 0 && speed > .15;
    const base = walking ? d.walk : d.idle;
    const rate = walking ? Math.max(.5, Math.min(2.5, speed * d.walkRate)) : stopped ? .08 : 1;
    d.baseTime = base === d.base ? (d.baseTime + (now - d.at) * rate) % base.getClip().duration : 0;
    d.base = base; d.at = now;

    let time = d.once ? now - d.onceAt + (d.once === d.attack ? d.contact : 0) : 0;
    if (d.once && time >= d.once.getClip().duration) d.once = null;
    if (attack) {
      d.once = d.attack; d.onceAt = now; time = d.contact;
    } else if (hit && d.once !== d.attack && now - d.lastHit >= .3) {
      d.once = d.hit; d.onceAt = d.lastHit = now; time = 0;
    }
    drawPose(g, d.once || base, d.once ? time : d.baseTime);
  }

  function dispose(g) {
    const d = g.monModel;
    if (d) { d.mixer.stopAllAction(); d.mixer.uncacheRoot(d.model); d.model.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }   // 뼈 자료(boneTexture)는 마리마다 따로라 바로 지운다
    g.removeFromParent();
  }

  function despawn(g) {
    if (corpses.length === 10) dispose(corpses.shift());
    const d = g.monModel;
    d.ground.removeFromParent();
    d.deathAt = now; d.y0 = g.position.y;
    corpses.push(g);
    drawPose(g, d.death, 0);
  }

  function startFrame(cam, ms) {
    now = ms / 1000; if (common && Game.s) common(); if (late && Game.s && Game.s.mode === 'wave') late(); if (cave && DARKM && Game.s && Game.s.mode === 'wave') cave(); if (lane && Game.s && !['wave', 'boss', 'arena'].includes(Game.s.mode)) lane();
    // syncMinions는 카메라가 움직이기 전에 호출되므로 여유 있는 구로 검사한다.
    viewMatrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewMatrix, cam.coordinateSystem);
    while (corpses.length && now - corpses[0].monModel.deathAt >= .8) dispose(corpses.shift());
    for (let i = 0; i < corpses.length; i++) {
      const g = corpses[i], d = g.monModel, age = now - d.deathAt;
      if (d.pop) { const k = age / .2; if (k >= 1) g.scale.setScalar(.001); else g.scale.set(1 + .34 * k + .05 * Math.sin(age * 50) * k, 1 + .22 * k, 1 + .34 * k); drawPose(g, d.idle, 0); continue; }   // 갈라지는 젤리: 부풀다가 터진다 (fx76.js)
      g.scale.setScalar(Math.min(1, (.8 - age) / .2)); g.position.y = d.y0 * Math.max(0, 1 - (age / .4) ** 2);   // 하늘 몬스터는 떨어지면서 쓰러진다
      drawPose(g, d.death, Math.min(age, d.death.getClip().duration));
    }
  }

  function mkToonMon(m) {
    const asset = (m.ty === 'R' || LANE.includes(m.ty)) && (m.tm === 1 || m.tm === 3) && assets[m.ty + 1] || (m.ty === 'γ' && m.tw2 && assets['δ']) || assets[m.ty === 'φ' ? '0' : m.ty];
    if (asset) return makeModel(m, asset);
    const f = DEF[m.ty]; if (!f) return null;
    const key = m.ty + (/[mrbR]/.test(m.ty) ? m.tm : '');
    if (!CACHE[key]) { const [g, s] = f(m.tm === 1 || m.tm === 3 || m.tm === 9 ? 1 : 0); g.scale.setScalar(s); CACHE[key] = g; }
    return CACHE[key].clone();
  }
  mkToonMon.hasModel = ty => !!assets[ty]; mkToonMon.asset = ty => assets[ty];   // 떼(fx79.js)가 자세를 구울 때
  mkToonMon.startFrame = startFrame;
  mkToonMon.update = updateModel;
  mkToonMon.despawn = despawn;
  mkToonMon.dispose = dispose;
  mkToonMon.clearDeaths = () => { while (corpses.length) dispose(corpses.pop()); };
  mkToonMon.need = k => { if (k === 'wave' && DARKM && cave) cave(); const f = k === 'wave' ? late : k === 'lane' ? lane : k ? null : common; if (f) f(); };   // 시작 전에 받기 (load.js)
  window.mkToonMon = mkToonMon;
})();
