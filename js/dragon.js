// 큰 용 (웨이브 30 마지막 보스, 시안 54 나 붉은 불용). 판정은 rules.js의 stepDragon, 수치는 CFG.wave.dragon. 여기는 그리기만 한다
// Dragon = 모델과 자세 (Blender에서 만듦, 만드는 스크립트는 시안공유/시안54-큰용/만들기). DragonFx = 예고·불·체력 막대. ui.js frame이 DragonFx.frame을, render.js onEv가 DragonFx.ev를 부른다
// 모델은 웨이브 20부터 미리 받고, 못 받으면 render.js syncMinions가 꼬마용 모양을 크게 그린다
const Dragon = (() => {
  const T = window.THREE, S2 = ['L', 'R'], cache = {};
  // 자세: y 높이 · p 몸 숙임(+앞) · r 몸 돌기(yaw) · z 앞으로 · N 목 4마디 숙임 · ny 목 옆 · h 머리 · j 턱 · f 날개 접기 0~1 · w 날개 든 각도 · a 퍼덕임 크기 · v 퍼덕임 빠르기 · t 꼬리 옆 · tu 꼬리 위 · l 다리 접기 0~1
  const FLY = { y: 3.2, p: -.18, r: 0, z: 0, N: [.12, .1, .1, .05], ny: 0, h: .2, j: .12, f: 0, w: .1, a: .55, v: 4.6, t: 0, tu: -.08, l: 1, sq: 0 }, LAND = { ...FLY, y: 0, p: 0, N: [.04, .02, .06, .05], h: .12, f: .9, w: .18, a: .03, v: 1.6, tu: .02, l: 0 };
  const P = {
    fly: FLY, land: LAND,
    breath0: { ...FLY, p: -.42, z: -.5, N: [-.32, -.3, -.2, -.1], h: .75, j: .1, w: .35, a: .3 }, breath1: { ...FLY, p: .16, z: .7, N: [.34, .22, -.02, -.15], h: -.12, j: .95, w: .3, a: .22, v: 8 },
    dive0: { ...FLY, y: 5.2, p: -.35, w: .75, a: .3, h: .5 }, dive1: { ...FLY, y: 1.5, p: .3, N: [.36, .26, -.02, -.25], h: -.35, j: .75, w: .32, a: .05, f: .22, tu: .1 },
    tail0: { ...LAND, r: .95, t: .3, ny: -.4, f: .75, w: .35, p: .06 }, tail1: { ...LAND, r: -5.4, t: -.34, ny: .3, f: .6, w: .5, p: .1 },
    ball0: { ...LAND, p: -.38, N: [-.35, -.3, -.2, -.1], h: .7, j: .5, f: .25, w: .55, y: .1 }, ball1: { ...LAND, p: .14, N: [.36, .24, -.04, -.15], h: -.15, j: 1, f: .45, w: .4, z: .4 },
    gust0: { ...LAND, p: -.3, f: 0, w: .95, a: .04, h: .3, N: [-.1, -.1, 0, 0] }, gust1: { ...LAND, p: .1, f: 0, w: -.05, a: .75, v: 11, h: .1, j: .5, N: [.3, .2, .1, 0] },
    roar0: { ...LAND, p: .1, N: [.5, .4, .3, .1], h: .3, f: .6, w: .1 }, roar1: { ...LAND, p: -.3, N: [-.25, -.2, -.1, -.05], h: -.05, j: 1.05, f: 0, w: .7, a: .1, v: 9, y: .05 },
    tired: { ...LAND, y: -.75, p: .1, N: [.62, .55, .12, -.2], h: -.15, j: .35, f: .15, w: -.42, a: .02, v: 1.2, sq: 1, ny: .25, t: .12 }
  };
  function load(n) {
    return cache[n] || (cache[n] = (() => { const F = 'models/dragon/' + n, tx = k => new T.TextureLoader().loadAsync(`${F}-${k}.webp?v=50`).then(t => { t.flipY = false; t.anisotropy = 4; return t; });
      return Promise.all([new GLTF.GLTFLoader().loadAsync(F + '.glb?v=50'), tx('color'), tx('glow')]); })());
  }
  async function make(n, rimC) {
    const [g, color, lit] = await load(n), b = {}; let m; g.scene.traverse(o => { if (o.isSkinnedMesh) m = o; }); const rim = new T.Color(rimC).multiplyScalar(.5), mat = new T.MeshLambertMaterial({ color: 0xb0a8a8, map: color, emissive: 0xffffff, emissiveMap: lit, side: T.DoubleSide });
    mat.onBeforeCompile = s => { s.uniforms.rim = { value: rim }; s.fragmentShader = 'uniform vec3 rim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * .2 + rim * pow(1. - abs(dot(normalize(vViewPosition), normalize(normal))), 3.);\n#include <opaque_fragment>'); };
    m.material = mat; m.castShadow = true; m.frustumCulled = false; g.scene.traverse(o => { if (o.isBone) { b[o.name.replace(/_\d+$/, '')] = o; o.userData.p = o.position.clone(); } });
    const D = { g: g.scene, b, mat, name: 'fly', ph: 0, imp: 0, heat: 1, cur: JSON.parse(JSON.stringify(FLY)), snap: 0, set(k, fast) { D.name = k; if (fast) D.imp = .3; }, mouth(v = new T.Vector3()) { return b.jaw.localToWorld(v.set(0, .1, 1.5)); }, update(dt) { step(D, dt); } };
    return D;
  }
  function step(D, dt) {
    const q = P[D.name], c = D.cur, b = D.b; D.imp = Math.max(0, D.imp - dt); const sp = 1 - Math.exp(-dt * (D.imp > 0 ? 13 : 5)), L = k => { c[k] += (q[k] - c[k]) * sp; };
    for (const k of ['y', 'p', 'z', 'ny', 'h', 'j', 'f', 'w', 'a', 'v', 't', 'tu', 'l', 'sq']) L(k); c.r += (q.r - c.r) * (1 - Math.exp(-dt * (D.name === 'tail1' ? 7 : 5))); for (let i = 0; i < 4; i++) c.N[i] += (q.N[i] - c.N[i]) * sp;
    if (Math.abs(c.r) > 5.2 && D.name !== 'tail1') c.r += 6.2832 * -Math.sign(c.r);   // 한 바퀴 돈 뒤에는 되감지 않는다
    D.ph += dt * c.v; D.tm = (D.tm || 0) + dt; const t = D.tm, s = Math.sin(D.ph), bob = -s * c.a * .55, br = Math.sin(t * 1.7);
    b.root.position.set(0, 0, 0); b.root.rotation.y = c.r; const B = b.body, bp = B.userData.p; B.position.set(bp.x, bp.y + c.y + bob + br * .03, bp.z + c.z); B.rotation.set(c.p + br * .012, 0, Math.sin(t * .9) * .03 * c.l);
    ['n1', 'n2', 'n3', 'n4'].forEach((k, i) => { b[k].rotation.set(c.N[i] + Math.sin(t * 1.5 - i * .6) * .03, c.ny * .3 + Math.sin(t * .8 - i * .5) * .05, 0); });
    b.head.rotation.set(c.h - c.p * .5 + Math.sin(t * 1.5 - 2.6) * .03, c.ny * .3, 0); b.jaw.rotation.x = c.j * .72 + .02;
    for (let i = 1; i < 6; i++) b['t' + i].rotation.set(-c.tu + Math.sin(D.ph * .5 - i * .7) * .06 * c.l - (i > 3 ? .06 : 0), c.t + Math.sin(t * 1.4 - i * .75) * .12, 0);
    for (const n of S2) {
      const g = n === 'L' ? 1 : -1, f = c.f, s1 = Math.sin(D.ph - .7), s2 = Math.sin(D.ph - 1.25);
      b['wa' + n].rotation.set(0, g * (f * .55), g * (c.w + s * c.a + f * .3)); b['wb' + n].rotation.set(0, g * (-f * 1.05), g * (s1 * c.a * .55 - f * .5)); b['wc' + n].rotation.set(0, g * (f * 1.75), g * (s2 * c.a * .5 - f * .25));
      for (let k = 1; k < 4; k++) b['f' + k + n].rotation.set(0, g * f * [0, .75, .32, -.02][k], g * (s2 * c.a * .3));
      const l = c.l, q2 = c.sq, sw = Math.sin(t * 1.9 + g) * .06 * l; b['leg' + n].rotation.set(.75 * l + sw - q2 * .7, 0, g * q2 * .5); b['shin' + n].rotation.set(.35 * l + q2 * .9, 0, 0); b['arm' + n].rotation.set(.95 * l - sw - q2 * 1.1, 0, g * q2 * .45); b['fore' + n].rotation.set(-1.15 * l + q2 * .2, 0, 0);
      if (!l || l < .5) { const lift = (c.p + 0) * -1; b['leg' + n].rotation.x += lift; b['arm' + n].rotation.x += lift * 1.2; }
    }
    const heat = D.name === 'tired' ? .3 : /0$/.test(D.name) ? 1.5 : 1; D.heat += (heat - D.heat) * Math.min(1, dt * 4); D.mat.emissiveIntensity = D.heat * (.92 + Math.sin(t * 3) * .08);
  }
  return { make, P };
})();
// ---- 게임 화면 ----
const DragonFx = (() => {
  const T = window.THREE, SC = .72, RED = 0xff3b30, YEL = 0xffc62e, FIRE = [0xfff0b0, 0xff9a2a, 0xe03a10], F = { on: false, ok: () => !!D, D: () => D, force: null, zoom: 1, cx: 0, cz: 0 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let D = null, nm = '큰 용', cur = null, act = '', actT = 0, dead = 0, hp = 0, hot = 0, face = 0, px = 0, pz = 0, warn = 0;
  const V = new T.Vector3(), Zs = new Map(), puffs = [], plane = new T.PlaneGeometry(1, 1), disc = new T.CircleGeometry(1, 48), ring = new T.RingGeometry(.955, 1, 56); let pI = 0, ball = null;
  // 붉은 불용과 검은 용(숨은 결말, 시안 118 가): 이번 판에 나올 용만 받아서 갈아 끼운다. 검은 용을 못 받으면 붉은 용, 그것도 못 받으면 예전 모양
  const LOOK = { fire: ['큰 용', 0xff7a30, [0xfff0b0, 0xff9a2a, 0xe03a10]], abyss: ['검은 용', 0xa070ff, [0xf4dcff, 0xb464ff, 0x4c1ca6]] }, DS = {}, ask = {}; let look = 'fire';
  const lookOf = s => (s.rf ? s.rf.bk : !s.fxd) ? 'abyss' : 'fire';
  function load(n) {
    if (ask[n] || !window.GLTF || /[?&]nomodel/.test(location.search)) return; ask[n] = 1;
    Dragon.make(n, LOOK[n][1]).then(d => { d.g.scale.setScalar(SC); d.g.visible = false; scene.add(d.g); DS[n] = d; }).catch(e => { console.warn('큰 용 모델을 못 불러왔어요', e); if (n !== 'fire') load('fire'); });
  }
  function use(n) {
    const d = DS[n] || (n !== 'fire' && DS.fire) || null; if (d !== D) { if (D) D.g.visible = false; D = d; } if (n === look) return; look = n; nm = LOOK[n][0]; edge.querySelector('em').textContent = nm;
    LOOK[n][2].forEach((v, i) => { FIRE[i] = v; }); for (const p of puffs) { scene.remove(p.m); p.m.material.dispose(); } puffs.length = 0; if (ball) { scene.remove(ball); ball = null; }   // 불꽃 색도 바꾼다
  }
  // 만화 불꽃: 진한 테두리·중간·밝은 속 세 겹
  function flame() { const c = document.createElement('canvas'), hex = v => '#' + v.toString(16).padStart(6, '0'); c.width = c.height = 128; const g = c.getContext('2d'); for (const [r, col, oy] of [[56, FIRE[2], 0], [42, FIRE[1], 6], [22, FIRE[0], 14]]) { g.fillStyle = hex(col); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 2, up = Math.max(0, -Math.sin(a)), q = r * (.82 + .05 * Math.sin(a * 3 + r) + .045 * Math.sin(a * 7 + r * 2) + .3 * Math.pow(up, 6)); g.lineTo(64 + Math.cos(a) * q, 66 + oy + Math.sin(a) * q); } g.fill(); } return new T.CanvasTexture(c); }
  function puff(x, y, z, vx, vy, vz, r, l, grow = 1.6) {
    if (!puffs.length) { const map = flame(); for (let i = 0; i < 80; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 5; scene.add(m); puffs.push({ m, t: 9, l: 1 }); } }
    const p = puffs[pI = (pI + 1) % puffs.length]; Object.assign(p, { x, y, z, vx, vy, vz, r: r * 2.3, l, grow, t: 0 }); p.m.visible = true; p.m.material.rotation = (rnd() - .5) * 1.1;
  }
  function stepPuffs(dt) { for (const p of puffs) { if (!p.m.visible) continue; p.t += dt; const k = p.t / p.l; if (k >= 1) { p.m.visible = false; continue; } p.x += p.vx * dt; p.y = Math.max(.25, p.y + p.vy * dt); p.z += p.vz * dt; p.m.position.set(p.x, p.y, p.z); p.m.scale.setScalar(p.r * (1 + p.grow * k) * (k > .55 ? (1 - k) / .45 : 1) + .01); p.m.material.opacity = k > .8 ? (1 - k) / .2 : 1; } }
  const left = (z, now) => z.at ? z.t - (now - z.at) / 1000 : z.t, isLine = z => z.k === 'dLine' || z.k === 'dGate' || z.k === 'dEye', KY = { dLine: 'line', dDive: 'dive', dTail: 'tail', dBall: 'ball', dGate: 'gate', dNight: 'night', dEye: 'eye', dMaw: 'maw', dStar: 'star' }, onOf = z => CFG.wave.dragon[KY[z.k]].on; F.puff = puff;
  function zones(s, now, dt) {
    for (const z of s ? s.zn : []) {
      if (!isDrZ(z) || z.k === 'dNight') continue;   // 어둠과 구멍은 ending.js
      let v = Zs.get(z.id); const t = left(z, now), k = clamp(1 - t / z.t0, 0, 1), r = z.r / U, c = z.k === 'dBall' ? YEL : RED;
      if (!v) {
        const g = new T.Group(), geo = isLine(z) ? plane : disc, a = new T.Mesh(geo, fmat(c, .24)), b = new T.Mesh(geo, fmat(c, .34)), e = isLine(z) ? new T.LineSegments(new T.EdgesGeometry(plane), new T.LineBasicMaterial({ color: c, transparent: true, opacity: .95 })) : new T.Mesh(ring, fmat(c, .95));
        b.position.z = .01; e.position.z = .02; g.add(a, b, e); g.rotation.x = -PI / 2; v = { g, a, b, e };
        if (isLine(z)) { g.rotation.z = Math.atan2(-z.dy, z.dx) - PI / 2; g.scale.set(z.w / U, r, 1); g.position.set(X(z.x + z.dx * z.r / 2), .09, Z(z.y + z.dy * z.r / 2)); } else g.scale.set(r, r, 1);
        scene.add(g); Zs.set(z.id, v); if (z.k === 'dEye') snd('ready');
      }
      v.seen = true; if (z.k === 'dEye') { const L = v.g; L.rotation.z = Math.atan2(-z.dy, z.dx) - PI / 2; L.position.set(X(z.x + z.dx * z.r / 2), .09, Z(z.y + z.dy * z.r / 2)); }   // 처음 잠깐은 나를 따라 돈다
      if (!isLine(z)) { const h = z.k === 'dBall' && HV[z.w]; v.g.position.set(h ? X(h.x) : X(z.x), .09, h ? Z(h.y) : Z(z.y)); }
      if (t > 0) { if (isLine(z)) { v.b.scale.y = k + .001; v.b.position.y = (k - 1) / 2; } else v.b.scale.setScalar(k + .001); }
      const lit = z.k === 'dGate' && t <= 0 && t > -onOf(z); v.g.visible = t > 0 || lit; if (lit) { v.a.material.opacity = .3; v.b.material.opacity = .25; v.b.material.color.set(FIRE[2]); v.e.material.opacity = .6 + .3 * Math.sin(now / 90); }
      if (t <= 0 && t > -onOf(z) && !s.over) {
        const n = (z.k === 'dGate' ? 70 : z.k === 'dLine' ? 90 : 0) * dt, cnt = Math.floor(n) + (rnd() < n % 1 ? 1 : 0);
        for (let i = 0; i < cnt; i++) {
          const sd = (rnd() - .5) * z.w * .85 / U;
          if (z.k === 'dGate' || !D || i % 3 === 2) { const q = rnd() * z.r / U; puff(X(z.x) + z.dx * q - z.dy * sd, .25, Z(z.y) + z.dy * q + z.dx * sd, 0, 2.6 + rnd() * 1.6, 0, .4 + rnd() * .25, .75, .5); }
          else { D.mouth(V); const q = Math.min(1, -t / .4), d = 3 + rnd() * 3 + q * 10, l = .5; puff(V.x, V.y, V.z, (X(z.x) + z.dx * d - z.dy * sd - V.x) / l, (.4 - V.y) / l, (Z(z.y) + z.dy * d + z.dx * sd - V.z) / l, .38, .68, 2.4); }
        }
        if (z.k === 'dEye' && D && t > -CFG.wave.dragon.eye.go) for (let i = 0; i < 2; i++) puff(px + (rnd() - .5) * 2, 1 + rnd(), pz + (rnd() - .5) * 2, 0, 1, 0, .5, .5);
        if (z.k === 'dLine') shake = Math.max(shake, .08);
      }
      if (z.k === 'dBall') bigBall(z, t, dt);
    }
    for (const [id, v] of Zs) { if (v.seen) { v.seen = false; continue; } scene.remove(v.g); for (const m of v.g.children) m.material.dispose(); if (v.e.isLineSegments) v.e.geometry.dispose(); Zs.delete(id); }
  }
  function bigBall(z, t, dt) {   // 입에서 커지다가 마지막 0.8초에 날아온다
    if (!ball) { ball = new T.Group(); ball.add(new T.Mesh(new T.IcosahedronGeometry(1, 2), fmat(FIRE[0], 1)), new T.Mesh(new T.IcosahedronGeometry(1.3, 2), fmat(FIRE[1], .5))); scene.add(ball); }
    const h = HV[z.w]; ball.seen = 1; ball.visible = t > 0 && t < z.t0 - .2 && !!h; if (!ball.visible) return;
    if (t > .8) { if (D) D.mouth(V); else V.set(px, 3, pz); ball.position.copy(V); ball.from = V.clone(); ball.scale.setScalar(.1 + (1 - (t - .8) / (z.t0 - .8)) * .6); }
    else { const k = 1 - t / .8, f = ball.from || V.set(px, 3, pz), x = X(h.x), y = Z(h.y); ball.position.set(f.x + (x - f.x) * k, f.y + (1 - f.y) * k + Math.sin(k * PI) * 1.6, f.z + (y - f.z) * k); ball.scale.setScalar(.8); puff(ball.position.x, ball.position.y, ball.position.z, 0, .4, 0, .42, .45, .6); }
    ball.rotation.y += dt * 5;
  }
  const edge = document.createElement('div'); edge.className = 'tw'; edge.hidden = true; edge.innerHTML = '<u></u><b>!</b><em>큰 용</em>'; duEdge.append(edge);
  const say = (t, c, d) => BossFx.say(t, c, d);
  F.frame = (s, dt, now) => {
    if (s !== cur) { cur = s; dead = 0; act = ''; actT = 0; hp = 0; if (D) D.g.visible = false; }
    const wv = s && s.mode === 'wave'; if (wv && s.wave >= WAVE_N - 10) { const n = lookOf(s); load(n); use(n); }
    const m = wv && s.m.find(o => o.ty === 'Y' && o.hp > 0) || null; if (ball) ball.seen = 0;
    zones(wv ? s : null, now, dt); stepPuffs(dt); if (ball && !ball.seen) ball.visible = false;
    if (m && !s.over !== F.on) F.on = !F.on; else if (!m && F.on) F.on = false;
    const me = s && s.p[Game.me], bz = F.on && s.zn.some(z => z.k === 'dBall' && z.w === Game.me && left(z, now) > 0);
    BossFx.bar(F.on ? { name: nm, marks: CFG.wave.dragon.ph, hp: m.hp / m.mhp, ph: m.tired > 0 ? '지침' : ['하늘', '땅', '분노'][(m.dph || 1) - 1], tired: m.tired > 0, need: bz && me.hp > 0 && me.bs[0] && me.bs[0].cd <= 0 && !(me.anti > 0) } : null);
    // 용이 화면 밖으로 나가지 않게: 카메라를 조금 물리고 용 쪽으로 옮긴다 (ui.js frame이 쓴다). 그래도 밖이면 가장자리에 표시
    { const h = HV[Game.me], k = Math.min(1, dt * 2.5), u = F.on && h ? [clamp((X(m.x) - X(h.x)) * .4, -4, 4), clamp((Z(m.y) - Z(h.y)) * .4, -4, 4)] : [0, 0]; F.zoom += ((F.on ? 1.22 : 1) - F.zoom) * k; F.cx += (u[0] - F.cx) * k; F.cz += (u[1] - F.cz) * k; }
    if (F.on || !edge.hidden) duoEdge(edge, F.on ? [X(m.x), Z(m.y)] : null);
    if (!D) return; actT = Math.max(0, actT - dt);
    if (!m) { if (dead > 0 && s && s.rf) { D.set(s.rf.bk ? 'land' : 'tired'); D.g.visible = true; D.update(dt); }   // 이어서 결말 장면 (ending.js)
      else if (dead > 0) { dead -= dt; D.set('tired'); D.g.position.y = -Math.max(0, 1.2 - dead) * 1.6; D.update(dt); if (rnd() < dt * 20) puff(px + (rnd() - .5) * 3, .5, pz + (rnd() - .5) * 3, 0, 2.5, 0, .4, .6); if (dead <= 0) D.g.visible = false; } else D.g.visible = false; return; }
    if (!D.g.visible) { px = X(m.x); pz = Z(m.y); D.g.visible = true; D.g.position.y = 0; hp = m.hp; }
    const q = Math.min(1, dt * 12); px += (X(m.x) - px) * q; pz += (Z(m.y) - pz) * q;
    const zs = s.zn.filter(z => isDrZ(z) && z.k !== 'dStar' && left(z, now) > (z.k === 'dGate' ? -1 : -onOf(z))), z = zs.find(z => z.k === 'dEye') || zs[0], t = z ? left(z, now) : 0; let pose = (m.dph || 1) > 1 ? 'land' : 'fly', to = null;
    if (m.tired > 0) pose = 'tired';
    else if (z) { pose = { dLine: t > .12 ? 'breath0' : 'breath1', dDive: t > .3 ? 'dive0' : 'dive1', dTail: t > 0 ? 'tail0' : 'tail1', dBall: t > .85 ? 'ball0' : 'ball1', dGate: t > .15 ? 'gust0' : 'gust1', dNight: 'roar1', dEye: t > 0 ? 'dive0' : 'dive1', dMaw: t > 3.6 || t < .1 ? 'roar1' : 'gust1' }[z.k]; if (z.k === 'dLine' || z.k === 'dEye') to = [z.dx * 99, z.dy * 99]; else if (z.k === 'dGate') to = [z.x + z.dx * z.r / 2 - m.x, z.y + z.dy * z.r / 2 - m.y]; else if (z.k !== 'dTail' && z.k !== 'dNight') to = [z.x - m.x, z.y - m.y]; }
    else if (actT > 0) pose = act === 'call' && actT > 1.1 ? 'roar0' : 'roar1';
    if (F.force) [pose, to] = F.force;   // 결말 장면
    if (!to && !(z && z.k === 'dTail') && !(m.tired > 0)) { let b = 1e9; for (let i = 0; i < heroN(s); i++) { const p = s.p[i], d = Math.hypot(p.x - m.x, p.y - m.y); if (p.hp > 0 && d < b) { b = d; to = [p.x - m.x, p.y - m.y]; } } if (b === 1e9) to = [W / 2 - m.x, H / 2 - m.y]; }
    if (to && Math.hypot(to[0], to[1]) > 20) { const a = Math.atan2(to[0], to[1]) - face; face += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 5); }
    if (D.name !== pose) D.set(pose, /1$/.test(pose));
    D.g.position.set(px, 0, pz); D.g.rotation.y = face; if (m.hp < hp - 1) hot = .1; hp = m.hp; D.update(dt); hot = Math.max(0, hot - dt); if (hot > 0) D.mat.emissiveIntensity += 1.2;
  };
  const bam = (x, z, r) => { shock(x, z, r, FIRE[1], .45); decal(x, z, r * .8, 0x1a0c12, .5, 1.6); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; puff(x, .5, z, Math.cos(a) * r * 1.7, 2 + rnd() * 3, Math.sin(a) * r * 1.7, .4, .6); } shake = Math.max(shake, .35); };
  F.ev = e => {
    if (e.k !== 'dr') return; const k = ZK[e.z], x = X(e.x || 0), z = Z(e.y || 0), at = { x: e.x, y: e.y };
    if (e.w === 'cast') snd('ready');   // 공격마다 방법을 글로 띄우지 않는다 (2026-12-24 사용자)
    else if (e.w === 'hit') {
      if (k === 'dDive') { bam(x, z, e.r / U); snd('blast', at); }
      else if (k === 'dTail') { shock(x, z, e.r / U, FIRE[1], .5); shake = Math.max(shake, .3); snd('maul', at); }
      else if (k === 'dLine') { for (let i = 1; i < 7; i++) decal(x + e.dx * i * 2.4, z + e.dy * i * 2.4, 1.5, 0x1a0c12, .4, 3); snd('fire', at); }
      else if (k === 'dGate') snd('fire', at);
      else if (k === 'dEye') { snd('wv', { v: 1 }); shake = Math.max(shake, .25); }
      else if (k === 'dMaw') { bam(x, z, e.r / U); snd('blast', at); }
      else if (k === 'dStar') { shock(x, z, e.r / U, FIRE[1], .4); snd('hit2', at); }
    } else if (e.w === 'ball') { const c = e.ok ? YEL : FIRE[1]; shock(x, z, 2.6, c, .4); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; puff(x + Math.cos(a), 1, z + Math.sin(a), Math.cos(a) * 6, 2, Math.sin(a) * 6, .35, .5); } snd(e.ok ? 'blk' : 'blast', at); shake = Math.max(shake, .25); }
    else if (e.w === 'dead') { dead = 2.6; actT = 0; const bk = Game.s.rf && Game.s.rf.bk; if (bk) shock(x, z, 5, FIRE[1], .6); else bam(x, z, 5); snd('blast', at); say(bk ? '검은 용이 멈췄어요' : nm + '을 쓰러뜨렸어요!', '#ffcf6b', 2.5); }
    else if (e.w === 'tired') say('지쳤어요!', '#7cf09a', 2.2);
    else { act = e.w; actT = e.w === 'call' ? 1.6 : 1.5; for (let i = 0; i < 3; i++) later(() => shock(x, z, 5, FIRE[1], .5, 2.4), i * .3); shake = Math.max(shake, .3); snd('wv', { v: 1.4 }); say(...(e.w === 'call' ? ['꼬마용 둘이 날아와요', '#ffcf6b'] : e.w === 'land' ? [nm + '이 땅에 내려왔어요', '#ffcf6b'] : [nm + '이 분노했어요', '#ff5a4a']), 2); }
  };
  return F;
})();
