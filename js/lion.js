// 용암괴수 모델 (Blender에서 만든 바위 용암괴수, 시안 45). boss.js가 부른다. 못 불러오면 boss.js의 예전 모양이 그대로 나온다.
const Lion = (() => {
  const T = window.THREE, JN = ['root', 'chest', 'head', 'jaw', 'mane', 'tail', 'cape', 'skirt', 'armL', 'foreL', 'handL', 'legL', 'armR', 'foreR', 'handR', 'legR'], eye = [];
  let st = 0, M = null, host = null, glow = .2, emT = 0;   // st: 0 아직 · 1 받는 중 · 2 다 받음 · 3 못 받음
  // 보스전 스킬 책을 열 때 미리 받는다. 그림 두 장까지 다 와야 보여 준다 (까맣게 보이는 순간이 없게)
  function load() {
    if (st || !window.GLTF || /[?&]nomodel/.test(location.search)) return; st = 1;
    const F = 'models/boss/rock', q = '?v=49', tx = n => new T.TextureLoader().loadAsync(F + '-' + n + '.webp' + q).then(t => { t.flipY = false; t.anisotropy = 4; return t; });
    Promise.all([new GLTF.GLTFLoader().loadAsync(F + '.glb' + q), tx('color'), tx('glow')]).then(([g, color, lit]) => {
      const m = g.scene.getObjectByName('body'), b = {}, rim = new T.Color(0), amb = { value: .15 }, mat = new T.MeshLambertMaterial({ color: 0xaca6ae, map: color, emissive: 0xffffff, emissiveMap: lit });
      mat.onBeforeCompile = s => { s.uniforms.rim = { value: rim }; s.uniforms.amb = amb; s.fragmentShader = 'uniform vec3 rim; uniform float amb;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * amb + rim * pow(1. - abs(dot(normalize(vViewPosition), normalize(normal))), 3.);\n#include <opaque_fragment>'); };
      m.material = mat; m.castShadow = true; m.frustumCulled = false; for (const n of JN) { b[n] = g.scene.getObjectByName(n); b[n].userData.p = b[n].position.clone(); }
      eyes(); b.head.add(...eye); M = { g: g.scene, b, mat, rim, amb }; st = 2; if (host) host.g.add(M.g);
    }).catch(e => { st = 3; console.warn('용암괴수 모델을 못 불러왔어요', e); });
  }
  function eyes() {   // 눈빛: 공격 종류에 따라 색이 바뀐다
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const spr = new T.CanvasTexture(c);
    for (const s of [-1, 1]) { const m = new T.Sprite(new T.SpriteMaterial({ map: spr, color: 0xfff06a, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); m.position.set(s * .41, .5, 1.42); m.scale.set(.6, .34, 1); eye.push(m); }
  }
  // 자세 표: [준비, 때리는 순간]. c 허리 · L/R 팔 · l/r 팔뚝 · h 머리 · j 턱 · y 높이 · z 앞으로 · m 갈기 크기. 팔 z는 바깥쪽이 +
  const up = a => ({ c: [-.32, 0, 0], L: [-2.75, 0, .3], R: [-2.75, 0, .3], l: -.5, r: -.5, h: [-.45, 0, 0], j: .5, y: .08, m: 1.08, ...a }), down = a => ({ c: [.62, 0, 0], L: [-1.25, 0, .12], R: [-1.25, 0, .12], l: -.1, r: -.1, h: [-.35, 0, 0], j: .75, y: -.28, z: .3, m: 1.05, ...a });
  const P = {
    slam: [{ c: [-.2, -.5, 0], R: [-2.7, 0, .35], r: -.8, L: [-.2, 0, .45], l: -.7, h: [-.1, .4, 0], j: .35 }, { c: [.6, .4, 0], R: [-1.2, 0, 0], r: -.05, L: [.45, 0, .5], l: -.6, h: [-.3, -.3, 0], j: .7, y: -.25, z: .35 }],
    sweep: [{ c: [.05, .85, 0], L: [-1.25, 0, 1.35], l: -.4, R: [-.1, 0, .35], r: -.8, h: [0, -.6, 0], j: .3 }, { c: [.2, -.95, 0], L: [-1.4, 0, -.45], l: -.1, R: [.5, 0, .5], r: -.6, h: [0, .5, 0], j: .7, z: .2 }],
    mark: [{ c: [-.12, -.65, 0], R: [-1.7, 0, 1.0], r: -1.5, L: [-1.2, 0, .1], l: -.3, h: [0, .55, 0], j: .3, m: 1.08 }, { c: [.45, .6, 0], R: [-1.6, 0, -.2], r: 0, L: [.5, 0, .5], l: -.7, h: [-.2, -.4, 0], j: .95, z: .6, y: -.15 }],
    bite: [{ c: [-.05, -.4, 0], R: [-2.0, 0, .55], r: -1.0, L: [-.1, 0, .3], l: -.6, h: [-.05, .3, 0], j: .3 }, { c: [.42, .25, 0], R: [-1.35, 0, .1], r: -.2, L: [.2, 0, .4], l: -.6, h: [-.1, -.1, 0], j: .8, z: .25 }],
    line: [up(), down()], share: [up({ j: .7 }), down()], safe: [up({ L: [-2.6, 0, .7], R: [-2.6, 0, .7] }), down({ y: -.35 })], judge: [up({ L: [-2.9, 0, .15], R: [-2.9, 0, .15], h: [-.7, 0, 0], j: .7 }), down({ c: [.3, 0, 0] })], quake: [up({ y: .5, l: -.9, r: -.9 }), down({ y: -.42 })],
    ring: [{ c: [-.25, 0, 0], L: [-.5, 0, 1.15], R: [-.5, 0, 1.15], l: -1, r: -1, h: [-.5, 0, 0], j: .8, m: 1.16 }, { c: [.25, 0, 0], L: [-.4, 0, 1.4], R: [-.4, 0, 1.4], l: -.1, r: -.1, h: [-.4, 0, 0], j: 1, m: 1.25 }],
    roar: [{ c: [-.42, 0, 0], L: [.35, 0, .65], R: [.35, 0, .65], l: -1.1, r: -1.1, h: [-.35, 0, 0], j: .25, z: -.25, m: 1.12 }, { c: [.4, 0, 0], L: [.25, 0, 1.15], R: [.25, 0, 1.15], l: -.4, r: -.4, h: [-.42, 0, 0], j: 1.1, z: .45, m: 1.32 }],
    spread: [{ c: [.1, 0, 0], L: [-1.5, 0, -.35], R: [-1.5, 0, -.35], l: -.9, r: -.9, h: [.1, 0, 0], j: .3 }, { c: [-.2, 0, 0], L: [-1.0, 0, 1.4], R: [-1.0, 0, 1.4], l: 0, r: 0, h: [-.35, 0, 0], j: .9, m: 1.15 }],
    spin: [{ c: [-.15, 0, 0], L: [-.3, 0, 1.5], R: [-.3, 0, 1.5], l: -.15, r: -.15, h: [-.3, 0, 0], j: 1, m: 1.2 }],
    freeze: [{ c: [.28, 0, 0], L: [-1.0, 0, .35], R: [-1.0, 0, .35], l: -1.3, r: -1.3, h: [-.05, 0, 0], j: .05, y: -.15 }]
  }; P.armor = [P.ring[0], P.ring[1]]; P.out = P.quake; P.rain = P.safe; P.chase = P.line; P.rage = P.roar; P.tide = P.sweep; P.seed = P.line; P.cover = P.roar; P.flip = P.judge; P.crum = P.quake; P.glyph = P.safe; P.gaze = P.freeze; P.link = P.line; P.egg = P.slam; P.spell = P.judge; P.thorn = P.ring; P.feed = P.roar; P.blow = P.roar; P.clock = P.safe; P.cub = P.quake; P.ouch = [P.roar[0], { c: [-.5, .15, 0], R: [-.7, 0, .9], r: -.5, L: [-.7, 0, .9], l: -.5, h: [-.55, 0, .2], j: .7 }]; P.memo = P.judge; P.ash = P.roar; P.chain = P.quake; P.pull = [P.line[0], { c: [-.2, 0, 0], L: [-1.5, 0, 1.1], R: [-1.5, 0, 1.1], l: -1.2, r: -1.2, h: [-.3, 0, 0], j: 1.1, m: 1.25 }]; P.cord = P.pull;
  const IDLE = { c: [.04, 0, 0], L: [-.12, 0, .1], R: [-.12, 0, .1], l: -.35, r: -.35, h: [-.12, 0, 0], j: .06, y: 0, z: 0, m: 1 }, LOW = { c: [.62, 0, .06], L: [-.72, 0, .16], R: [-.62, 0, .1], l: -.25, r: -.3, h: [.28, .12, 0], j: .3, y: -.42, z: 0, m: .93 };
  function update(a, dt) {   // a: { s, act, wind, imp, low, sleep, wake, eye }
    host.b.visible = !M && !(st === 1 && a.sleep); if (!M) return;   // 받는 중이면 깨어나기 전까지는 예전 모양도 숨긴다
    const t = performance.now() / 1000, B = M.b, act = P[a.act], q = a.low ? LOW : a.wake ? P.roar[1] : act ? (a.wind ? act[0] : act[1] || act[0]) || IDLE : IDLE, g = k => q[k] === undefined ? IDLE[k] : q[k], sp = Math.min(1, dt * (a.sleep ? 3 : a.imp ? 26 : 9)), br = Math.sin(t * (a.low ? 3.4 : 1.9));
    const r3 = (o, v, sg = 1, add = 0) => { o.rotation.x += (v[0] + add - o.rotation.x) * sp; o.rotation.y += (v[1] * sg - o.rotation.y) * sp; o.rotation.z += (v[2] * sg - o.rotation.z) * sp; }, x1 = (o, v) => { o.rotation.x += (v - o.rotation.x) * sp; };
    const shake = a.wind ? Math.sin(t * 46) * .012 : 0;   // 힘을 모으며 부르르
    r3(B.chest, g('c'), 1, br * .025 + shake); r3(B.armL, g('L'), 1, br * -.03); r3(B.armR, g('R'), -1, br * -.03); x1(B.foreL, g('l')); x1(B.foreR, g('r')); x1(B.handL, a.wind ? -.35 : .1); x1(B.handR, a.wind ? -.35 : .1);
    r3(B.head, g('h'), 1, -br * .03); B.head.rotation.x = Math.max(-1.1, B.head.rotation.x); x1(B.jaw, g('j')); const cp = B.chest.userData.p; B.chest.position.y += (cp.y + g('y') + br * .025 - B.chest.position.y) * sp; B.chest.position.z += (cp.z + g('z') * .6 - B.chest.position.z) * sp;
    const lb = Math.max(0, cp.y - B.chest.position.y); B.legL.rotation.z = lb * .35; B.legR.rotation.z = -lb * .35; B.legL.position.y = B.legL.userData.p.y - lb * .12; B.legR.position.y = B.legR.userData.p.y - lb * .12;
    const ms = g('m') + Math.sin(t * 7) * .018; B.mane.scale.x += (ms - B.mane.scale.x) * sp; B.mane.scale.y = B.mane.scale.x + Math.sin(t * 9.3) * .012; B.mane.scale.z = B.mane.scale.x; B.mane.rotation.z = Math.sin(t * 2.3) * .03;
    B.tail.rotation.y = Math.sin(t * 1.6) * .22; B.cape.rotation.x = .06 + Math.sin(t * 1.7) * .05 - B.chest.rotation.x * .7; B.cape.rotation.z = Math.sin(t * 1.1) * .03; B.skirt.rotation.x = -B.chest.rotation.x * .8 + Math.sin(t * 2.1) * .04;
    // 달아오름: 잠들면 꺼지고, 단계가 오를수록·힘을 모을수록 밝다
    const heat = a.sleep ? .12 : a.low ? .3 : [0, .78, .92, 1.1][a.ph] + (a.wind ? .25 : 0) + Math.sin(t * 1.6) * .05; glow += (heat - glow) * Math.min(1, dt * (glow > 1.8 ? 1.6 : 4)); M.mat.emissiveIntensity = glow; M.amb.value += ((a.sleep ? .05 : a.low ? .05 : .15) - M.amb.value) * Math.min(1, dt * 4); const rk = Math.min(1, glow) * (a.arm ? .8 : .36); a.arm ? M.rim.setRGB(.1 * rk, .9 * rk, .8 * rk) : M.rim.setRGB(rk, rk * .42, rk * .12);
    for (const e of eye) { e.material.color.setHex(a.eye === 0xffd24a ? 0xff8a24 : a.eye); e.material.opacity = a.sleep ? 0 : a.low ? .25 : a.wind ? .95 : .5; const z = a.wind ? 1.25 : 1; e.scale.set(.6 * z, .34 * z, 1); }
    if (!a.low && (emT += dt * [0, 3, 6, 11][a.ph]) > 1) { emT = 0; const q2 = Math.random() * 6.283; emit(Math.cos(q2) * .9, 4.4 + Math.random(), Math.sin(q2) * .9, 'fire', 1, .7, 1.6, 0xffa030); }
  }
  return { load, attach(B) { host = B; load(); if (M) B.g.add(M.g); }, update, get on() { return !!M; }, get mat() { return M && M.mat; }, P };
})();
