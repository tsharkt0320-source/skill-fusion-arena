// 3D 화면 (그리기만, 판정 없음): three.js 장면, 캐릭터, 이펙트, 판정 결과를 화면 효과로.
// ---------- 3D 화면 (그리기만, 판정 없음) ----------
const T3 = window.THREE;
const U = 40, X = x => (x - W / 2) / U, Z = y => (y - H / 2) / U, PI = Math.PI, rnd = Math.random;
const TEAMC = [0x3d8bff, 0xff4d5e, 0x8fdc5a], TEAMS = ['#3d8bff', '#ff4d5e', '#8fdc5a'], teamCol = (t, mn) => { const s = Game.s, n = s ? s.p.length : 2; if (s && s.tv && t >= 0 && t < 4) return TEAMC[!mySide(t) ? 1 : mn || t === Game.me ? 0 : 2]; return TEAMC[s && s.co && t < n ? (t === Game.me ? 0 : 2) : t === 3 || (s && t === s.mt) ? 1 : t > 2 ? 2 : t]; };   // 협동: 나 파랑, 친구 초록, 웨이브 몬스터(3) 빨강.      // 파랑 팀, 빨강 팀, 숲 캠프
const ELC = { fire: 0xff6a3d, ice: 0x7fd8ff, earth: 0xc8924e, thunder: 0xffe14a, wind: 0x8ff0b0, poison: 0x9be34a, light: 0xfff3b0, dark: 0x9a63ff };
const hex = c => '#' + c.toString(16).padStart(6, '0');
const cv = $('cv'), labs = $('labs');
// 최신 three.js는 빛 세기 단위가 바뀌어서, 예전과 같은 밝기가 되도록 π배 한다
const LK = Math.PI * 1.03;
let VW = innerWidth, VH = innerHeight, rd = null, scene, cam, sun, flashL, shake = 0, camX = 0, camZ = 0, camL = 0, blobM, v3;
const G = {}, MC = {}, BC = {}, GC = {}, SC = {};
const mat = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return MC[k] || (MC[k] = new T3.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.75 }, o || {}))); };
const bas = c => BC[c] || (BC[c] = new T3.MeshBasicMaterial({ color: c }));
const glow = c => GC[c] || (GC[c] = new T3.MeshBasicMaterial({ color: c, transparent: true, blending: T3.AdditiveBlending, depthWrite: false }));
const smoke = c => SC[c] || (SC[c] = new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.62, depthWrite: false }));
const fmat = (c, op) => { const m = new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: op, side: T3.DoubleSide, depthWrite: false }); m.userData.own = 1; return m; };
const SIAN27 = new Set(['smash', 'hammer', 'whirl', 'ghost', 'hook', 'chain']);
const COLOR28 = { tBolt: 0xb273ff, tCurse: 0xb273ff, tStun: 0xaab9c9, tBurn: 0x348cff, tZap: 0x83deff, anti: 0xffdd78, dispel: 0x53f5dc };
const WHITE28 = 0xf4faff, TEAL28 = COLOR28.dispel, SKY28 = COLOR28.tZap;
const isSkill28 = id => Object.hasOwn(COLOR28, id);
const STEEL27 = 0xc9d1d9, MINT27 = 0x8ff0b0, ORANGE27 = 0xff883c;
const surface27 = (c, op) => { const m = fmat(c, op); m.forceSinglePass = true; return m; };
const light27 = (c, op) => { const m = surface27(c, op); m.blending = T3.AdditiveBlending; return m; };
function mesh(geo, m, cast = true) { const o = new T3.Mesh(geo, typeof m === 'number' ? mat(m) : m); o.castShadow = cast; return o; }
function box(w, h, d, c) { return mesh(new T3.BoxGeometry(w, h, d), c); }

function init3D() {
  rd = new T3.WebGLRenderer({ canvas: cv, antialias: true });
  rd.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  rd.outputColorSpace = T3.LinearSRGBColorSpace;   // 예전(r128)과 같은 색으로 내보낸다
  rd.shadowMap.enabled = true; rd.shadowMap.type = T3.PCFShadowMap;   // 최신 three.js에서는 이게 부드러운 그림자
  scene = new T3.Scene(); scene.background = new T3.Color(0x9fd3ff); scene.fog = new T3.Fog(0x9fd3ff, 38, 80);
  cam = new T3.PerspectiveCamera(42, 1, 0.1, 200);
  scene.add(new T3.HemisphereLight(0xe8f6ff, 0x58783a, 0.85 * LK));
  sun = new T3.DirectionalLight(0xfff0d0, 0.95 * LK); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 16, bottom: -16, near: 1, far: 60 }); scene.add(sun, sun.target);
  flashL = new T3.PointLight(0xffffff, 0, 14, 1); scene.add(flashL);
  v3 = new T3.Vector3();
  Object.assign(G, {
    part: new T3.BoxGeometry(.16, .16, .16), orb: new T3.IcosahedronGeometry(.28, 0), ring: new T3.RingGeometry(.86, 1, 48), thin: new T3.RingGeometry(.96, 1, 64),
    disc: new T3.CircleGeometry(1, 36), sector: new T3.CircleGeometry(1, 24, -1.1, 2.2), blob: new T3.CircleGeometry(.62, 16), seg: new T3.BoxGeometry(1, 1, 1), plane: new T3.PlaneGeometry(1, 1),
    arc: new T3.RingGeometry(1.1, 1.7, 18, 1, -1, 2), pillar: new T3.CylinderGeometry(1, 1, 6, 16, 1, true).translate(0, 3, 0),
    spike: new T3.ConeGeometry(.24, 1, 5).translate(0, .5, 0), crystal: new T3.ConeGeometry(.2, 1, 6).translate(0, .5, 0),
    oct: new T3.OctahedronGeometry(.26, 0), dod: new T3.DodecahedronGeometry(.3, 0), sph: new T3.SphereGeometry(.27, 10, 8), core: new T3.IcosahedronGeometry(.16, 0),
    mini: new T3.OctahedronGeometry(.09, 0), halo: new T3.TorusGeometry(.36, .05, 6, 18), meteor: new T3.DodecahedronGeometry(.75, 0), bubble: new T3.IcosahedronGeometry(1.15, 1),
    pupil: new T3.SphereGeometry(.06, 6, 5),
    mBody: new T3.BoxGeometry(.5, .55, .38), mHead: new T3.BoxGeometry(.36, .34, .34), mSword: new T3.BoxGeometry(.06, .5, .06), mLeg: new T3.BoxGeometry(.14, .3, .16),
    rBody: new T3.ConeGeometry(.36, .8, 8), rHead: new T3.SphereGeometry(.21, 10, 8), rStaff: new T3.CylinderGeometry(.035, .035, .9, 5),
    horn: new T3.ConeGeometry(.08, .3, 6)
  });
  blobM = new T3.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.22, depthWrite: false });
  buildWorld(''); initBloom(); initParticles(); initStars(); resize();
}

// ---------- 빛 번짐 (시안 10 "다") ----------
// 스킬 이펙트(더하기로 빛나는 재질)만 작은 화면에 따로 그려 번지게 하고, 보통 화면 위에 더한다. 색은 그대로.
// ?nobloom 이면 끈다. 화면이 계속 느리면(평균 45ms 넘음, 초당 22장 아래) 저절로 끈다.
let bloomOn = false, bloomC = null, bloomQ = null, bloomCam = null, blT = 0, blN = 0, blS = 0;
const BL_HID = [];
function initBloom() {
  const P = window.PP; if (!P || /nobloom/.test(location.search)) return;
  try {
    bloomC = new P.EffectComposer(rd); bloomC.renderToScreen = false; bloomC.setPixelRatio(0.5);
    bloomC.addPass(new P.RenderPass(scene, cam));
    bloomC.addPass(new P.UnrealBloomPass(new T3.Vector2(256, 256), 0.38, 0.4, 0.35));
    const m = new T3.MeshBasicMaterial({ map: bloomC.renderTarget2.texture, blending: T3.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
    bloomQ = new T3.Scene(); bloomQ.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), m)); bloomCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    bloomOn = true;
  } catch (e) { bloomOn = false; }
}
function bloomSize(w, h) { if (bloomC) bloomC.setSize(w, h); }
const notGlow = o =>   // 빛 번짐 그림에서 숨길 것 (빛나는 재질이 아닌 것)
  (o.isMesh || o.isSprite) && !(o.material && o.material.blending === T3.AdditiveBlending);
// 한 장면 그리기 (ui.js의 frame에서 부른다)
function drawFrame() {
  if (!bloomOn) { rd.render(scene, cam); return; }
  const now = performance.now(), gap = now - blT; blT = now;
  if (gap < 200) { blS += gap; if (++blN >= 180) { if (blS / blN > 45) bloomOn = false; blN = 0; blS = 0; } }
  const bg = scene.background, au = rd.shadowMap.autoUpdate;
  scene.background = null; rd.shadowMap.autoUpdate = false;
  scene.traverse(o => { if (o.visible && notGlow(o)) { o.visible = false; BL_HID.push(o); } });
  bloomC.render();
  for (const o of BL_HID) o.visible = true; BL_HID.length = 0;
  scene.background = bg; rd.shadowMap.autoUpdate = au;
  rd.render(scene, cam);
  const ac = rd.autoClear; rd.autoClear = false; rd.render(bloomQ, bloomCam); rd.autoClear = ac;
}

// 같은 숲이 두 화면에 똑같이 보이도록 정해진 난수를 쓴다
let seed = 7; const srnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const TV = [];
function canvasTex(w, h, fn, rx, ry) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rx, ry); return t; }
// 싸움터: 대전 = 넓은 한 길(가운데 길 + 위아래 숲 캠프 + 팀마다 타워 2개와 본진), 웨이브 = 가운데 타워 + 동서남북 몬스터 문
let world = null, worldMap = '', worldMode = null, worldW = 0, worldH = 0;   // worldW·worldH: 지을 때의 맵 크기 (다르면 다시 짓는다)
const TREE = {};
// 햇살 성채 맵 (시안 32): 맵마다 GLB 하나. 받는 중이면 나무 없는 간단한 땅, 못 받으면 예전 숲 맵이 나온다
const MAPG = {}, mapKey = mode => mode === 'arena' && AMAP ? 'lake' : mode === 'wave' && WMAP ? 'dark' : mode || 'lane';   // undefined = 받는 중, null = 못 받음
const ARS = { safeRadius: { value: 99 }, seconds: { value: 0 } };   // 아레나 바닥 셰이더: 안전한 반지름(칸), 시간
const mapGot = {};
function needMap(k) {   // 고른 모드의 맵만 한 번 받는다 (load.js)
  if (mapGot[k] || !NEW89.includes(k)) return; mapGot[k] = 1;
  if (!window.GLTF || /[?&]nomodel/.test(location.search)) { MAPG[k] = null; if (mapKey(worldMode) === k) buildWorld(worldMode); return; }
  const loader = new GLTF.GLTFLoader();
  const done = (k, v) => {
    MAPG[k] = v;
    if (mapKey(worldMode) === k) buildWorld(worldMode);
  };
  const old = k => loader.load('models/map/' + ({ lake: 'arena', dark: 'wave' }[k] || k) + '.glb?v=53', g => {
    try { done(k, readMap(k === 'dark' ? 'wave' : k, g.scene)); } catch (e) { console.warn('맵 모델이 이상해요', k, e); done(k, null); }
  }, undefined, e => { console.warn('맵 모델을 못 불러왔어요', k, e); done(k, null); });
  Map89.load(k).then(M => done(k, M)).catch(e => { console.warn('새 맵을 못 불러와 예전 맵을 써요', k, e); old(k); });   // 새 맵 (시안 89, map89.js)
}
const NEW89 = ['arena', 'lake', 'lane', 'wave', 'dark'];
// 땅이 줄면 안전한 반지름 바깥 바닥을 용암으로 칠한다 (그리기 횟수는 그대로). up: 바닥 판이 XY로 누워 있는 새 맵
const waterFloor = sh => {   // 얼음 호수: 안전한 얼음 밖은 짙은 물과 떠다니는 얼음 조각, 끝은 부서진 얼음 턱
  Object.assign(sh.uniforms, ARS); sh.vertexShader = 'varying vec2 vFl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = position.xy;');
  sh.fragmentShader = `varying vec2 vFl; uniform float safeRadius; uniform float seconds;
vec2 h11(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
` + sh.fragmentShader.replace('#include <opaque_fragment>', `
    { float R1 = min(safeRadius, ${(ARENA_R0 / U).toFixed(1)}), l = length(vFl), an = atan(vFl.y, vFl.x);
    if (l >= R1) {
      vec2 q = vFl * 1.15 + vec2(sin(seconds * .13), cos(seconds * .11)) * .35, c = floor(q); float best = 9., sz = 0., tn = 0.;
      for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 g = c + vec2(i, j), k = h11(g); vec2 d = q - g - .2 - .6 * k; float a = atan(d.y, d.x), r = length(d) * (1. + .16 * sin(a * 3. + k.x * 6.) + .1 * sin(a * 5. + k.y * 9.)); float s = k.x > .42 ? .16 + .2 * k.y : 0.; if (r - s < best) { best = r - s; sz = s; tn = k.y; } }
      float w = sin(vFl.x * 2.2 + sin(vFl.y * 2.6 + seconds * .7)) + cos(vFl.y * 2.4 + sin(vFl.x * 2. - seconds * .6));
      vec3 col = mix(vec3(.045, .17, .33), vec3(.10, .33, .50), smoothstep(-.4, 1.7, w)); col = mix(col, vec3(.55, .83, .92), (1. - smoothstep(.0, .07, abs(w - .9))) * .35);
      if (best < 0. && l > R1 + .3) col = mix(vec3(.78, .93, .97), vec3(.93, .98, 1.), tn) * (best > -.05 ? .86 : 1.); else if (best < .06 && l > R1 + .3) col *= .72;
      float e = l - R1, jag = .13 + .05 * sin(an * 41.) + .04 * sin(an * 67. + 1.); if (e < jag) col = mix(vec3(.93, .99, 1.), vec3(.42, .74, .86), smoothstep(0., jag, e)); else col *= 1. - .45 * (1. - smoothstep(jag, jag + .5, e));
      outgoingLight = col;
    } else if (R1 < 98.) { float e = R1 - l; outgoingLight = mix(outgoingLight, vec3(.94, .99, 1.), (1. - smoothstep(0., .5, e)) * .5); } }
    #include <opaque_fragment>`);
};
const lavaFloor = up => sh => {
  Object.assign(sh.uniforms, ARS);
  sh.vertexShader = 'varying vec2 vFl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = position.' + (up ? 'xy' : 'xz') + ';');
  sh.fragmentShader = 'varying vec2 vFl; uniform float safeRadius; uniform float seconds;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
    if (length(vFl) >= min(safeRadius, ${(ARENA_R0 / U).toFixed(1)})) {
      float wv = sin(vFl.x * 4. + sin(vFl.y * 6. + seconds) * .9) + cos(vFl.y * 4.2 + sin(vFl.x * 5. - seconds));
      float hot = 1. - smoothstep(.01, .17, abs(wv));
      outgoingLight = mix(vec3(.97, .067 + .026 * sin(2. * seconds + wv), .006), vec3(1., .75, .034), hot);
    }
    #include <opaque_fragment>`);
};
function readMap(k, root) {
  const M = { parts: [], towers: [] }, o = {};
  root.traverse(m => { if (m.isMesh) o[m.name] = m; });
  if (!o.floor || !o.ramparts || !o.sky) throw new Error('빠진 부분');
  for (const n in o) {
    o[n].receiveShadow = n === 'floor' || n === 'ramparts' || n === 'bastions' || n === 'tower';
    o[n].castShadow = n === 'ramparts' || n === 'bastions' || n === 'tower';
    if (!/^(bastions|tower|core_)/.test(n)) M.parts.push(o[n]);
  }
  o.floor.material.map.anisotropy = 4;   // 비스듬히 봐도 바닥 무늬가 덜 뭉개지게
  // 수정은 제자리에서 돌도록 가운데를 원점으로 옮기고, 뒤의 영웅을 덜 가리게 줄인다
  const core = (m, sc) => {
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, c = b.getCenter(new T3.Vector3()), h = (b.max.y - b.min.y) * sc, lo = b.min.y;
    m.geometry.translate(-c.x, -c.y, -c.z); m.scale.setScalar(sc); m.position.set(c.x, lo + h / 2, c.z);
    return { cr: m, top: lo + h / 2, labY: lo + h + .3 };
  };
  if (k === 'lane') {   // 두 본진 받침이 한 덩어리라 왼쪽(파랑)·오른쪽(빨강)으로 나눈다
    const G0 = o.bastions.geometry, I = G0.index.array, P = G0.attributes.position, half = [[], []];
    for (let i = 0; i < I.length; i += 3) half[P.getX(I[i]) < 0 ? 0 : 1].push(I[i], I[i + 1], I[i + 2]);
    half.forEach((ix, tm) => {
      const g = new T3.BufferGeometry(); for (const n in G0.attributes) g.setAttribute(n, G0.attributes[n]); g.setIndex(ix);
      const base = new T3.Mesh(g, o.bastions.material); base.receiveShadow = base.castShadow = true; base.frustumCulled = false;
      M.towers.push(Object.assign({ base }, core(tm ? o.core_red : o.core_blue, .7)));
    });
  } else if (k === 'wave') M.towers.push(Object.assign({ base: o.tower, sc: .8 }, core(o.core_blue, .85)));
  else {
    M.lava = o.lava; o.lava.material = o.lava.material.clone();
    o.floor.material.onBeforeCompile = lavaFloor(false);
  }
  return M;
}
// 웨이브 문 앞 바닥에 번지는 붉은 빛 (시안 57 나): 문은 똑바로 서 있고 소용돌이가 안으로 깊다
let gateTex = null, gateLit = [];   // gateLit: 문마다 바닥 빛 (동·서·북·남). 부서진 문은 exped.js가 끈다
function gateGlow() {
  gateTex = gateTex || canvasTex(128, 128, (c, w, h) => {
    const im = c.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = y / h, e = Math.max(0, 1 - Math.abs(x / w - .5) * 2 / (.55 + .45 * v)), q = (y * w + x) * 4;
      im.data[q] = 255; im.data[q + 1] = 60 + 90 * (1 - v); im.data[q + 2] = 40; im.data[q + 3] = 235 * Math.pow(1 - v, 1.6) * e * e * (3 - 2 * e);
    }
    c.putImageData(im, 0, 0);
  }, 1, 1);
  gateLit = []; const g = new T3.PlaneGeometry(5.2, 3.8), mt = new T3.MeshBasicMaterial({ map: gateTex, transparent: true, depthWrite: false, blending: T3.AdditiveBlending });
  for (const [x, z, a] of [[16.2, 0, -PI / 2], [-16.2, 0, PI / 2], [0, -16.2, 0], [0, 16.2, PI]]) {
    const m = new T3.Mesh(g, mt); m.rotation.set(-PI / 2, a, 0, 'YXZ'); m.position.set(x, .04, z); world.add(m); gateLit.push(m);
  }
}
function buildMapGlb(M, mode, bw) {
  for (const m of M.parts) world.add(m);
  if (M.m89 && mode === 'wave' && !DARKM) gateGlow();
  if (M.m89 && mode !== 'arena') return;   // 새 라인전·웨이브 맵은 가장자리까지 모델에 있다
  if (mode === 'arena') {
    ARN.lava = null; ARN.r = 0; ARN.glb = M;
    ARN.edge = flatM(new T3.RingGeometry(.97, 1, 96), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), .035);
    return;
  }
  // 걸을 수 있는 땅의 위아래 끝: 라인전은 낮은 경계석, 웨이브는 바닥의 금선
  const zs = [Z(LANE_T), Z(LANE_B)];
  if (mode === 'wave') { gateGlow(); for (const z of zs) flatM(new T3.PlaneGeometry(bw - 2, .14), new T3.MeshBasicMaterial({ color: 0xd9a84a }), .02).position.z = z; return; }
  const n = 36, im = new T3.InstancedMesh(G.dod, mat(0x9c8b70), n * 2), d = new T3.Object3D();
  for (let i = 0; i < n * 2; i++) {
    const s = .55 + srnd() * .4;
    d.position.set(-bw / 2 + bw * ((i >> 1) + .5 + (srnd() - .5) * .4) / n, s * .06, zs[i & 1] + (i & 1 ? .12 : -.12)); d.rotation.set(0, srnd() * 3, 0); d.scale.set(s * 1.3, s * .7, s); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
  }
  im.receiveShadow = true; im.frustumCulled = false; world.add(im);
}
function buildWorld(mode) {
  mode = mode || '';
  if (world) { scene.remove(world); for (const t of TV) t.lab.remove(); TV.length = 0; }
  world = new T3.Group(); scene.add(world); worldMode = mode; worldMap = mapKey(mode); worldW = W; worldH = H; seed = 7;
  BossFx.world(mode === 'boss', world);   // 화산 투기장 (boss.js)
  if (mode === 'boss') return;
  const wave = mode === 'wave', add = o => (world.add(o), o), M = MAPG[mapKey(mode)];
  ARN.glb = null;
  Map89.sky(mode);
  if (M) { buildMapGlb(M, mode, W / U); for (const T of mkTowers(mode)) TV.push(mkTower(T)); return; }
  if (!TREE.trunk) Object.assign(TREE, { trunk: new T3.CylinderGeometry(.18, .25, 1, 6), c0: new T3.ConeGeometry(1.3, 1.6, 7), c1: new T3.ConeGeometry(.95, 1.6, 7), bush: new T3.IcosahedronGeometry(.6, 0) });
  const gtex = canvasTex(256, 256, (x, w, h) => {
    x.fillStyle = '#6fae58'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { x.fillStyle = '#68a552'; x.fillRect(i * 64, j * 64, 64, 64); }
    for (let k = 0; k < 300; k++) { x.fillStyle = srnd() < .5 ? '#86c46c' : '#5a9446'; x.fillRect(srnd() * w, srnd() * h, 2, 5); }
  }, 40, 28);
  const ground = add(new T3.Mesh(new T3.PlaneGeometry(200, 140), new T3.MeshStandardMaterial({ map: gtex, roughness: 1 })));
  ground.rotation.x = -PI / 2; ground.receiveShadow = true;
  const bw = W / U, bh = (LANE_B - LANE_T) / U, zT = Z(LANE_T), zB = Z(LANE_B);
  // 걸을 수 있는 곳은 조금 밝은 풀밭
  const lawn = add(new T3.Mesh(new T3.PlaneGeometry(bw, bh), new T3.MeshStandardMaterial({ color: 0x8fd06a, roughness: 1, transparent: true, opacity: .35 })));
  lawn.rotation.x = -PI / 2; lawn.position.y = .01; lawn.visible = mode !== 'arena';
  const road = (w, h, x, z) => {
    const t = canvasTex(256, 128, (c, cw, ch) => { c.fillStyle = '#c9ae7c'; c.fillRect(0, 0, cw, ch); for (let k = 0; k < 500; k++) { c.fillStyle = ['#b89c6c', '#d6be8e', '#a88c5e'][k % 3]; c.fillRect(srnd() * cw, srnd() * ch, 3, 3); } }, Math.max(1, w / 6), Math.max(1, h / 6));
    const m = add(new T3.Mesh(new T3.PlaneGeometry(w, h), new T3.MeshStandardMaterial({ map: t, roughness: 1 }))); m.rotation.x = -PI / 2; m.position.set(x, .02, z); m.receiveShadow = true;
  };
  const disc = (x, z, r, c, op, y) => { const m = add(new T3.Mesh(G.disc, fmat(c, op))); m.rotation.x = -PI / 2; m.position.set(x, y || .03, z); m.scale.setScalar(r); return m; };
  const ring = (x, z, r, c, op) => { const m = add(new T3.Mesh(G.thin, fmat(c, op))); m.rotation.x = -PI / 2; m.position.set(x, .05, z); m.scale.setScalar(r); return m; };
  const gates = wave ? GATES.map(g => [X(Math.max(20, Math.min(W - 20, g[0]))), Z(Math.max(LANE_T - 10, Math.min(LANE_B + 10, g[1])))]) : [];
  if (wave) {
    road(bw + 2, 4, 0, 0); road(4, bh + 2, 0, 0);
    disc(0, 0, 5.5, 0xd8bd88, 1, .025); ring(0, 0, 5.5, 0xb89a68, .9);
    for (const [gx, gz] of gates) {   // 몬스터 문: 보라 소용돌이
      disc(gx, gz, 1.8, 0x2a0a4a, .55); ring(gx, gz, 1.9, 0xb04aff, .95); ring(gx, gz, 1.25, 0xff6aff, .7);
      const o = add(new T3.Mesh(G.orb, glow(0xb04aff))); o.position.set(gx, 1, gz); o.scale.setScalar(2.2);
    }
  } else if (mode === 'arena') buildArena();   // 아레나: 둥근 돌바닥 + 용암 (흙길·본진 없음)
  else {
    road(bw + 4, 325 / U, 0, 0);   // 흙길 8.1칸 (시안 13, 예전 6.5칸)
    for (let i = 0; i < 2; i++) { const pad = add(mesh(new T3.CylinderGeometry(2.6, 2.9, .2, 20), i ? 0x8a5a60 : 0x5a6a8a, false)); pad.position.set(X(TOWER_X[i]), .1, 0); pad.receiveShadow = true; }
  }
  // 숲 캠프 자리
  for (const [cx, cy, ty] of (mode === 'arena' ? [] : CAMPS[wave ? 'wave' : 'pvp'])) { const K = ty === 'K'; disc(X(cx), Z(cy), K ? 2.6 : 1.9, K ? 0x6a1a3a : 0x2a6a1a, .3); ring(X(cx), Z(cy), K ? 2.6 : 1.9, K ? 0xffd84a : 0xffffff, K ? .8 : .35); }
  if (M === undefined) { for (const T of mkTowers(mode)) TV.push(mkTower(T)); return; }   // 새 맵을 받는 중: 곧 바뀌니 숲은 안 심는다
  // 가장자리 돌 (웨이브는 문 자리를 비운다)
  const gap = (x, z) => mode === 'arena' || gates.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 2.6);
  const rock = (x, z) => { if (gap(x, z)) return; const s = .18 + srnd() * .2, m = add(mesh(G.dod, 0x9a958a, false)); m.scale.set(s * 3, s * 2, s * 3); m.position.set(x, s * .3, z); m.rotation.y = srnd() * 3; m.receiveShadow = true; };
  for (const zz of [zT - .3, zB + .3]) for (let x = -bw / 2 - .3; x < bw / 2 + .3; x += .9 + srnd() * .6) rock(x, zz + (srnd() - .5) * .3);
  for (const xx of [-bw / 2 - .3, bw / 2 + .3]) for (let z = zT; z < zB; z += .9 + srnd() * .6) rock(xx + (srnd() - .5) * .3, z);
  // 숲: 싸움터 바깥 (나무 모양은 같이 쓴다)
  const tree = (x, z, s) => {
    const t = add(mesh(TREE.trunk, 0x8b5a33)); t.scale.setScalar(s); t.position.set(x, .5 * s, z);
    for (let k = 0; k < 2; k++) { const c = add(mesh(k ? TREE.c1 : TREE.c0, k ? 0x4f9a48 : 0x3f8a3e)); c.scale.setScalar(s); c.position.set(x, (1.5 + k * .9) * s, z); }
  };
  for (let i = 0; i < 260; i++) {
    const x = (srnd() - .5) * (bw + 26), z = (srnd() - .5) * (bh + 22);
    if (Math.abs(x) < bw / 2 + 1.2 && Math.abs(z) < bh / 2 + 1.2) continue;
    if (wave && gates.some(([gx, gz]) => Math.abs(gx) > Math.abs(gz) ? Math.abs(z - gz) < 2.4 && Math.sign(x) === Math.sign(gx) : Math.abs(x - gx) < 2.4 && Math.sign(z) === Math.sign(gz))) continue;
    tree(x, z, .8 + srnd() * .9);
  }
  for (let i = 0; i < 40; i++) { const side = i % 2 ? 1 : -1, s = .3 + srnd() * .4, b = add(mesh(TREE.bush, 0x5c9e4a)); b.scale.set(s * 1.6, s, s * 1.6); const x = (srnd() - .5) * bw, z = side * (bh / 2 + .9 + srnd() * 1.5); if (gap(x, z)) { world.remove(b); continue; } b.position.set(x, s * .4, z); }
  for (const T of mkTowers(mode)) TV.push(mkTower(T));
}
// 아레나 (시안 14): 돌바닥, 처음 경기장 선, 바깥 용암. 땅이 줄면 용암이 안쪽으로 번지고 흰 선이 안전한 땅 끝을 보여 준다
const ARN = { lava: null, edge: null, mat: null, r: 0, glb: null };
const flatM = (geo, mat, y) => { const m = new T3.Mesh(geo, mat); m.rotation.x = -PI / 2; m.position.y = y; world.add(m); return m; };
function buildArena() {
  flatM(new T3.CircleGeometry(ARENA_OUT / U, 72), new T3.MeshStandardMaterial({ color: 0xcbb98f, roughness: 1 }), .015).receiveShadow = true;
  flatM(new T3.RingGeometry(ARENA_R0 / U - .12, ARENA_R0 / U, 72), new T3.MeshBasicMaterial({ color: 0x9c8a62 }), .02);
  for (let k = 0; k < 6; k++) flatM(new T3.RingGeometry(k * 1.8 + .9, k * 1.8 + 1, 64), new T3.MeshBasicMaterial({ color: 0xb8a67c, transparent: true, opacity: .5 }), .018);
  flatM(new T3.RingGeometry(ARENA_OUT / U, ARENA_OUT / U + .6, 72), new T3.MeshBasicMaterial({ color: 0x5a2a1a }), .02);
  ARN.mat = new T3.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: .95 }); ARN.lava = null; ARN.r = 0;
  ARN.edge = flatM(new T3.RingGeometry(.97, 1, 96), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85 }), .035);
}
function syncArena(s) {
  if (worldMode !== 'arena' || !ARN.edge) return;
  const sf = s && s.safe !== undefined ? s.safe : ARENA_R0;   // 0 = 용암이 가운데까지 덮음
  if (ARN.glb) {
    const t = performance.now() / 1000; ARS.safeRadius.value = sf >= ARENA_R0 ? 99 : sf / U; ARS.seconds.value = t % 628;
    ARN.edge.scale.setScalar(Math.max(.001, sf / U)); ARN.glb.lava.material.color.setScalar(.93 + Math.sin(t * 5) * .07);
    return;
  }
  if (!ARN.lava || Math.abs(sf - ARN.r) > 1) { ARN.r = sf; if (ARN.lava) { world.remove(ARN.lava); ARN.lava.geometry.dispose(); } ARN.lava = flatM(new T3.RingGeometry(sf / U, ARENA_OUT / U, 72), ARN.mat, .03); }
  ARN.edge.scale.setScalar(Math.max(.001, sf / U));
  const now = performance.now(); ARN.mat.color.setHSL(.04 + Math.sin(now / 300) * .01, 1, .5 + Math.sin(now / 200) * .05);   // 용암이 일렁인다
}
function mkTower(T) {
  const MT0 = MAPG[mapKey(worldMode)]?.towers[T.tm];   // 새 맵의 본진·탑 (맵 좌표로 만들어져 있어 자리만 되돌린다)
  const g = new T3.Group(), alive = new T3.Group(), ruin = new T3.Group(), c = TEAMC[T.tm], stone = 0xa9a397, nexus = T.k === 'n' && worldMode !== 'wave', sc = MT0 ? MT0.sc || 1 : worldMode === 'wave' ? 1.2 : 1;
  let cr, top, labY;
  if (MT0) {
    ({ cr, top, labY } = MT0); alive.add(MT0.base, cr); alive.position.set(-X(T.x), 0, -Z(T.y));
  } else if (nexus) {   // 본진: 받침 위의 큰 수정
    const b1 = mesh(new T3.CylinderGeometry(1.9, 2.2, .5, 10), 0xb8b0a0); b1.position.y = .25; alive.add(b1);
    const b2 = mesh(new T3.CylinderGeometry(1.25, 1.55, .5, 10), 0xd8d2c4); b2.position.y = .75; alive.add(b2);
    cr = mesh(new T3.OctahedronGeometry(.85, 0), mat(c, { emissive: c, emissiveIntensity: .6 })); cr.scale.set(1, 1.6, 1); cr.position.y = 2.4; alive.add(cr);
    const h = mesh(G.orb, new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: .25, blending: T3.AdditiveBlending, depthWrite: false }), false); h.position.y = 2.4; h.scale.setScalar(4.5); alive.add(h);
    top = 2.4;
  } else {
    const base = mesh(new T3.CylinderGeometry(1.05, 1.25, .5, 10), 0x8f897c); base.position.y = .25; alive.add(base);
    const body = mesh(new T3.CylinderGeometry(.72, .9, 2.6, 10), stone); body.position.y = 1.8; alive.add(body);
    const band = mesh(new T3.CylinderGeometry(.76, .76, .22, 10), c); band.position.y = 2.6; alive.add(band);
    const tp = mesh(new T3.CylinderGeometry(1.0, .85, .4, 10), 0x8f897c); tp.position.y = 3.2; alive.add(tp);
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2, b = box(.3, .32, .3, stone); b.position.set(Math.cos(a) * .82, 3.55, Math.sin(a) * .82); alive.add(b); }
    cr = mesh(new T3.OctahedronGeometry(.42, 0), mat(c, { emissive: c, emissiveIntensity: .7 })); cr.position.y = 4.15; alive.add(cr);
    top = 4.15;
  }
  for (let k = 0; k < 5; k++) { const r = mesh(G.dod, 0x8f897c); r.scale.setScalar(1.3 + srnd()); r.position.set((srnd() - .5) * 2, .25, (srnd() - .5) * 2); ruin.add(r); }
  const stump = mesh(new T3.CylinderGeometry(.6, .9, .9, 10), 0x7a756b); stump.position.y = .45; ruin.add(stump);
  ruin.visible = false; g.add(alive, ruin); g.scale.setScalar(sc);
  g.position.set(X(T.x), 0, Z(T.y)); world.add(g);
  const ring = new T3.Mesh(G.thin, fmat(0xff3b30, .55)); ring.rotation.x = -PI / 2; ring.position.set(X(T.x), .06, Z(T.y)); ring.scale.setScalar(TOWER_RANGE / U); ring.visible = false; world.add(ring);
  const lab = document.createElement('div'); lab.className = 'tlab' + (Game.s && !Game.s.co && !mySide(T.tm) ? ' foe' : ''); const n = document.createElement('span'); n.className = 'n'; const bar = document.createElement('span'); bar.className = 'bar'; const b = document.createElement('b'); bar.append(b); lab.append(n, bar); labs.append(lab);
  return { g, alive, ruin, cr, ring, lab, n, bar: b, last: '', x: T.x, y: T.y, tm: T.tm, mhp: T.mhp, top: top * sc, labY: (labY || top + 1) * sc };
}

// ---- 캐릭터와 미니언 모양 ----
const MSC = { b: 1.45, c: 1.15, e: 1.75, B: 2.6, W: .8, G: 1.8, H: .6 }, MLY = { j: 1.3, K: 2.9, b: 2.0, c: 1.6, e: 2.3, B: 3.4, T: 2.3, A: 2.9, M: 3.6, S: 1.45, P: 1.45, W: 1.2, G: 2.8, H: 1.2, U: 1.7, O: 3.2, E: 3.5, N: 2.6 };   // 몬스터 크기, 이름표 높이
function mkMinion(m) {
  if (m.ty === 'O' && Game.s && Game.s.bo && Game.s.bo.ice) return IceFx.clone(m);   // 얼음 분신 (ice.js)
  if (m.ty === 'O' || m.ty === 'E' || m.ty === 'N') return Boss71.pup(m);   // 보스전 수정 기둥·알·새끼 괴수 (boss71.js)
  if (m.ty === 'M' || m.ty === 'A') return mkMach44(m);   // 미니타워·공성 전차 (fx44.js)
  if (m.ty === 'I') return FxLp.twin(m);   // 내 분신 (pow.js)
  if (typeof HydraE !== 'undefined') { const t = HydraE.mk(m); if (t) return t; }   // 늪가시 히드라 (hydra.js)
  if (typeof OuterE !== 'undefined') { const t = OuterE.mk(m); if (t) return t; }   // 외곽 보스의 새 모델과 새싹·가짜 (outer.js)
  if (typeof DarkE !== 'undefined' && DarkE.MK[m.ty]) return DarkE.MK[m.ty](m);   // 어둠지하의 보스 (dark.js)
  if (window.mkToonMon) { const t = mkToonMon(m); if (t) return t; }   // 툰 몬스터 (monsters.js)
  const g = new T3.Group(), c = m.ty === 'B' ? 0x6a2f8a : m.ty === 'e' ? 0xc0602a : m.ty === 'S' ? 0xe8e2cf : m.ty === 'P' ? 0xe8e2cf : m.ty === 'W' ? 0x8d96a0 : m.ty === 'G' ? 0x9a7448 : m.ty === 'H' ? 0x9fffd0 : teamCol(m.tm, !m.summon), dark = m.ty === 'B' ? 0x3a1450 : m.ty === 'S' ? 0x9a937f : m.ty === 'P' ? 0x9a937f : m.ty === 'W' ? 0x4a5058 : m.ty === 'G' ? 0x5a4028 : m.ty === 'H' ? 0x3aa080 : m.tm ? 0xa3303d : 0x2c5aa8;
  const blob = new T3.Mesh(G.blob, blobM); blob.rotation.x = -PI / 2; blob.position.y = .03; blob.scale.setScalar(.7); g.add(blob);
  if (m.ty === 'j' || m.ty === 'K') {   // 숲 캠프: 동글동글한 젤리, 두꺼비 왕
    const K = m.ty === 'K', body = mesh(G.sph, K ? 0x8a5ad8 : 0x6fdc6a); body.scale.set(2.4, 1.9, 2.4); body.position.y = .5; g.add(body);
    for (const s of [-1, 1]) { const e = mesh(G.sph, 0xffffff, false); e.scale.setScalar(.5); e.position.set(s * .2, .68, .5); g.add(e); const p = mesh(G.pupil, 0xd02020, false); p.position.set(s * .2, .68, .63); g.add(p); }
    if (K) for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2, sp = mesh(G.spike, 0xffd84a); sp.scale.set(.5, .35, .5); sp.position.set(Math.cos(a) * .22, .95, Math.sin(a) * .22); g.add(sp); }
    g.scale.setScalar(K ? 2.1 : 1.1); return g;
  }
  if (m.ty === 'T') {   // 마력 포탑 (소환)
    const base = mesh(new T3.CylinderGeometry(.42, .55, .5, 8), 0x7a7f8a); base.position.y = .25; g.add(base);
    const col = mesh(new T3.CylinderGeometry(.16, .22, 1.0, 6), 0x8a6bd0); col.position.y = 1.0; g.add(col);
    const cr = mesh(G.oct, glow(0xc9a8ff), false); cr.position.y = 1.7; cr.scale.setScalar(1.6); g.add(cr); g.userData.spin = cr;
    return g;
  }
  if (m.ty === 'r' || m.ty === 'a' || m.ty === 'P') {
    const b = mesh(G.rBody, c); b.position.y = .42; g.add(b);
    const h = mesh(G.rHead, 0xffe2c8); h.position.y = .95; g.add(h);
    const hood = mesh(new T3.ConeGeometry(.24, .32, 8), dark); hood.position.y = 1.18; g.add(hood);
    const st = mesh(G.rStaff, 0x8b5a33); st.position.set(.32, .6, .1); g.add(st);
    const o = mesh(G.core, glow(m.tm ? 0xffb0b8 : 0xbcd6ff), false); o.position.set(.32, 1.08, .1); g.add(o);
  } else {
    for (const s of [-1, 1]) { const l = mesh(G.mLeg, 0x3b3f4a); l.position.set(s * .13, .15, 0); g.add(l); }
    const b = mesh(G.mBody, c); b.position.y = .58; g.add(b);
    const h = mesh(G.mHead, dark); h.position.y = 1.03; g.add(h);
    const e = mesh(new T3.BoxGeometry(.26, .06, .02), 0xffffff, false); e.position.set(0, 1.05, .18); g.add(e);
    const sw = mesh(G.mSword, 0xc9d1d9); sw.position.set(.34, .62, .18); sw.rotation.x = .6; g.add(sw);
    if ('bceB'.includes(m.ty)) { for (const s of [-1, 1]) { const hn = mesh(G.horn, 0xf3ecd8); hn.position.set(s * .2, 1.27, 0); hn.rotation.z = -s * .5; g.add(hn); } g.scale.setScalar(MSC[m.ty]); }
  }
  return g;
}
function orbMesh(el, s) {
  const c = ELC[el] || 0xffffff, g = new T3.Group(); let m;
  switch (el) {
    case 'fire': m = mesh(G.orb, mat(c, { emissive: c, emissiveIntensity: 1 })); g.add(mesh(G.core, glow(0xffe14a), false)); break;
    case 'ice': m = mesh(G.oct, mat(0xcfefff, { emissive: 0x4fb0ff, emissiveIntensity: .35, roughness: .2 })); m.scale.set(.7, .7, 1.9); break;
    case 'thunder': m = mesh(G.oct, glow(0xfff3a0), false); g.add(mesh(G.core, glow(0xffffff), false)); break;
    case 'wind': m = new T3.Mesh(G.arc, glow(c)); m.rotation.x = -PI / 2; m.scale.setScalar(.32); break;
    default: m = mesh(G.dod, 0x9a7448);
  }
  g.add(m); g.userData.spin = m; g.userData.el = el; g.scale.setScalar(s || 1); return g;
}
function spinObj(o, dt) { const m = o.userData.spin; if (!m) return; if (o.userData.el === 'wind') m.rotation.z += dt * 20; else if (o.userData.el !== 'ice') { m.rotation.x += dt * 8; m.rotation.y += dt * 6; } }

// ---- 입자와 효과 (속성마다 모양·색·움직임이 다르다) ----
const PS = {
  fire: { cols: [0xff5a2a, 0xff9a30, 0xffe14a], geo: 'tet', g: -7, drag: 1.6, mat: 'glow', life: .55, spin: 6 },
  ice: { cols: [0x8fdcff, 0xd8f6ff, 0xffffff], geo: 'shard', g: 13, drag: .4, mat: 'bas', life: .7, spin: 9 },
  thunder: { cols: [0xffe14a, 0xffffff, 0xfff3a0], geo: 'sliver', g: 0, drag: 5, mat: 'glow', life: .24, jit: .14, spin: 20 },
  wind: { cols: [0x8ff0b0, 0xeafff2, 0xb8f5d2], geo: 'sliver', g: -.5, drag: .6, mat: 'bas', life: .7, swirl: 1, align: 1 },
  earth: { cols: [0xb07a40, 0x8a6a45, 0x9c8a72], geo: 'rock', g: 22, drag: .2, mat: 'bas', life: .9, bounce: 1, spin: 5 },
  light: { cols: [0xfff3b0, 0xffffff, 0xffe070], geo: 'beam', g: -5, drag: 2.5, mat: 'glow', life: .7, up: 1 },
  dark: { cols: [0x3a2560, 0x7a58b8, 0x1d1428], geo: 'puff', g: -1.2, drag: 1.2, mat: 'smoke', life: .7, inward: 1, grow: 1 },
  poison: { cols: [0x9be34a, 0x6fbf3a, 0xc6ff7a], geo: 'puff', g: -1.5, drag: 1.5, mat: 'smoke', life: .8, grow: 1 },
  plain: { cols: [0xffffff], geo: 'cube', g: 11, drag: 0, mat: 'bas', life: .6, spin: 4 }
};
const PP = []; let PG, pi = 0;
function initParticles() {
  PG = { cube: G.part, tet: new T3.TetrahedronGeometry(.15, 0), shard: new T3.OctahedronGeometry(.13, 0).scale(.6, 1.9, .6), rock: new T3.DodecahedronGeometry(.17, 0),
    sliver: new T3.BoxGeometry(.05, .05, .42), beam: new T3.BoxGeometry(.07, .75, .07), puff: new T3.IcosahedronGeometry(.24, 0) };
  for (let i = 0; i < 360; i++) { const m = new T3.Mesh(G.part, bas(0xffffff)); m.visible = false; scene.add(m); PP.push({ m, life: 0 }); }
}
const MATF = { glow, bas, smoke };
function emit(x, y, z, el, n, sp = 5, up = 3, col) {
  if (!rd) return; const s = PS[el] || PS.plain;
  for (let i = 0; i < n; i++) {
    const p = PP[pi = (pi + 1) % PP.length], m = p.m, c = col || s.cols[i % s.cols.length];
    m.geometry = PG[s.geo]; m.material = MATF[s.mat](c); m.visible = true;
    const a = rnd() * PI * 2, v = sp * (.3 + rnd() * .7); p.s = s; p.cx = x; p.cz = z;
    if (s.inward) { const r = .4 + sp * .3; m.position.set(x + Math.cos(a) * r, y + rnd() * .8, z + Math.sin(a) * r); p.vx = -Math.cos(a) * v * 1.3; p.vz = -Math.sin(a) * v * 1.3; p.vy = up * .25; }
    else if (s.swirl) { m.position.set(x + Math.cos(a) * .5, y, z + Math.sin(a) * .5); p.vx = -Math.sin(a) * v + Math.cos(a) * v * .35; p.vz = Math.cos(a) * v + Math.sin(a) * v * .35; p.vy = up * (.3 + rnd() * .6); }
    else { m.position.set(x, y, z); p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = up * (.4 + rnd()); }
    p.life = p.l0 = s.life * (.6 + rnd() * .7); p.sz = .7 + rnd() * .8;
    if (s.up) m.rotation.set(0, a, 0); else m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
  }
}
function partStep(dt) {
  for (const p of PP) if (p.life > 0) {
    const s = p.s, m = p.m; p.life -= dt;
    if (s.swirl) { p.vx -= (m.position.x - p.cx) * 9 * dt; p.vz -= (m.position.z - p.cz) * 9 * dt; }
    const dr = Math.max(0, 1 - s.drag * dt); p.vx *= dr; p.vz *= dr; p.vy -= s.g * dt; if (s.g < 0) p.vy *= dr;
    m.position.x += p.vx * dt; m.position.y += p.vy * dt; m.position.z += p.vz * dt;
    if (m.position.y < .06) { m.position.y = .06; if (s.bounce && p.vy < -1) { p.vy *= -.38; p.vx *= .6; p.vz *= .6; } else p.vy = 0; }
    if (s.jit) { m.position.x += (rnd() - .5) * s.jit; m.position.z += (rnd() - .5) * s.jit; }
    if (s.spin) { m.rotation.x += s.spin * dt; m.rotation.y += s.spin * .7 * dt; }
    if (s.align) m.rotation.set(0, Math.atan2(p.vx, p.vz), 0);
    const k = 1 - p.life / p.l0; m.scale.setScalar(Math.max(.01, s.grow ? p.sz * (k < .6 ? .5 + k * 1.6 : (1 - k) / .4 * 1.46) : p.sz * (1 - k * k)));
    if (p.life <= 0) m.visible = false;
  }
}
function doFlash(x, z, c, i) { flashL.color.setHex(c); flashL.intensity = Math.max(flashL.intensity, (i || 2.5) * LK * 1.6); flashL.position.set(x, 2.2, z); }
const fx = [];
function addFx(o, life, up, end, delay) { if (o) scene.add(o); fx.push({ o, t: -(delay || 0), life, up, end }); }
function release27(o) {
  scene.remove(o);
  o.traverse(n => {
    if (n.isInstancedMesh) n.dispose();
    if (n.material && n.material.userData && n.material.userData.own) n.material.dispose();
  });
}
function killFx(f) { if (f.o) release27(f.o); }
function stepFx(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; if (f.t < 0) { if (f.o) f.o.visible = false; continue; }
    if (f.o) f.o.visible = true;
    const k = Math.min(1, f.t / f.life);
    if (f.up) f.up(f, k, dt);
    if (k >= 1) { if (f.end) f.end(); killFx(f); fx.splice(i, 1); }
  }
}
const later = (fn, delay) => addFx(null, .001, null, fn, delay);
function ringFx(x, z, r, c, life) { const m = new T3.Mesh(G.ring, fmat(c, .8)); m.rotation.x = -PI / 2; m.position.set(x, .08, z); addFx(m, life || .35, (f, k) => { m.scale.setScalar(.2 + r * k); m.material.opacity = .85 * (1 - k); }); }
function vring(x, y, z, face, c, r, life) { const m = new T3.Mesh(G.ring, fmat(c, .9)); m.position.set(x, y, z); m.rotation.y = face; addFx(m, life || .25, (f, k) => { m.scale.setScalar(.3 + (r || 1.4) * k); m.material.opacity = .9 * (1 - k); }); }
function decal(x, z, r, c, op, life) {
  const m = new T3.Mesh(G.disc, fmat(c, op)); m.rotation.x = -PI / 2; m.position.set(x, .05 + rnd() * .01, z); m.scale.setScalar(r);
  addFx(m, life, (f, k) => { m.material.opacity = op * (k < .1 ? k / .1 : 1 - Math.max(0, (k - .5) / .5)); });
}
function spikes(x, z, r, c, n, h, geo, life) {
  const g = new T3.Group(); g.position.set(x, 0, z); const m0 = typeof c === 'number' ? mat(c) : c;
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd() * .4, d = r * (.35 + rnd() * .6), m = mesh(geo, m0, false); m.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); m.rotation.set((rnd() - .5) * .6, rnd() * 3, (rnd() - .5) * .6); m.userData.h = h * (.6 + rnd() * .7); g.add(m); }
  addFx(g, life, (f, k) => { const e = k < .15 ? k / .15 : k > .7 ? Math.max(.01, (1 - k) / .3) : 1; g.children.forEach(m => m.scale.set(1, e * m.userData.h, 1)); });
}
function beam(x1, y1, z1, x2, y2, z2, c, w, life) {
  const a = new T3.Vector3(x1, y1, z1), b = new T3.Vector3(x2, y2, z2), L = a.distanceTo(b); if (L < .1) return;
  const m = new T3.Mesh(G.seg, fmat(c, .85)); m.material.blending = T3.AdditiveBlending; m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.set(w, w, L);
  addFx(m, life || .15, (f, k) => { m.material.opacity = .85 * (1 - k); });
}
function streak(x1, z1, x2, z2, c, w, life) {
  const L = Math.hypot(x2 - x1, z2 - z1); if (L < .2) return; const m = new T3.Mesh(G.seg, fmat(c, .6));
  m.position.set((x1 + x2) / 2, .08, (z1 + z2) / 2); m.lookAt(x2, .08, z2); m.scale.set(w, .03, L);
  addFx(m, life || .5, (f, k) => { m.material.opacity = .6 * (1 - k); m.scale.x = w * (1 - k * .6); });
}
function zig(a, b, c, n, amp, w) {
  const g = new T3.Group(); let prev = a.clone();
  for (let i = 1; i <= n; i++) {
    const q = a.clone().lerp(b, i / n); if (i < n) { q.x += (rnd() - .5) * amp; q.y += (rnd() - .5) * amp * .5; q.z += (rnd() - .5) * amp; }
    for (const [cc, ww] of [[c, w * 2.4], [0xffffff, w]]) { const s = new T3.Mesh(G.seg, glow(cc)); s.position.copy(prev).lerp(q, .5); s.lookAt(q); s.scale.set(ww, ww, prev.distanceTo(q) + .06); g.add(s); }
    prev = q;
  }
  return g;
}
function skyBolt(x, z, c) { const g = zig(new T3.Vector3(x + (rnd() - .5) * 3, 10, z + (rnd() - .5) * 3), new T3.Vector3(x, .1, z), c, 7, 1.4, .1); addFx(g, .24, () => { g.visible = rnd() < .7; }); doFlash(x, z, c, 3); emit(x, .3, z, 'thunder', 10, 6, 2); }
function arcTo(x1, z1, x2, z2) { const g = zig(new T3.Vector3(x1, 1, z1), new T3.Vector3(x2, 1, z2), ELC.thunder, 5, .7, .06); addFx(g, .18, () => { g.visible = rnd() < .75; }); }
function slashFx(x, z, face, tilt, c, sc) {
  const o = new T3.Group(), roll = new T3.Group(), yaw = new T3.Group(), a = new T3.Mesh(G.arc, fmat(c, .9)), w = new T3.Mesh(G.arc, fmat(0xffffff, .7));
  a.rotation.x = w.rotation.x = -PI / 2; w.scale.setScalar(.9); roll.rotation.z = tilt; yaw.add(a, w); roll.add(yaw); o.add(roll); o.position.set(x, 1.05, z); o.rotation.y = face; o.scale.setScalar(sc || 1);
  addFx(o, .2, (f, k) => { yaw.rotation.y = -PI / 2 + (k - .5) * 1.3; a.material.opacity = .9 * (1 - k); w.material.opacity = .7 * (1 - k); });
}
function spinFx(x, z, face, r, c) {
  const g = new T3.Group(), a1 = new T3.Mesh(G.arc, fmat(c, .85)), a2 = new T3.Mesh(G.arc, fmat(0xffffff, .6)), a3 = new T3.Mesh(G.arc, fmat(c, .5));
  a1.rotation.x = a2.rotation.x = a3.rotation.x = -PI / 2; a2.scale.setScalar(.85); a3.rotation.z = PI; g.add(a1, a2, a3); g.position.set(x, 1, z);
  addFx(g, .32, (f, k) => { g.rotation.y = face - k * PI * 3; g.scale.setScalar(r * .62); a1.material.opacity = .85 * (1 - k * k); a2.material.opacity = .6 * (1 - k); a3.material.opacity = .5 * (1 - k); });
}
const ICE = () => mat(0xcfefff, { emissive: 0x4fb0ff, emissiveIntensity: .35, roughness: .2 });
// 맞은 자리: 속성마다 바닥 모양이 다르다
function impact(x, z, r, el, big) {
  const c = ELC[el] || 0xffffff, n = big ? 22 : 12; ringFx(x, z, r, c, .4);
  switch (el) {
    case 'fire': decal(x, z, r * .9, 0x2a160c, .5, 2); emit(x, .3, z, 'fire', n + 6, r * 1.8, 4); doFlash(x, z, c, 1.8); break;
    case 'ice': decal(x, z, r, 0xdff6ff, .55, 2.2); spikes(x, z, r, ICE(), big ? 11 : 7, big ? 1.6 : 1, G.crystal, 1.4); emit(x, .4, z, 'ice', n, r * 1.6, 4); break;
    case 'thunder': for (let i = 0; i < (big ? 3 : 1); i++) { const ox = x + (rnd() - .5) * r, oz = z + (rnd() - .5) * r; later(() => skyBolt(ox, oz, c), i * .07); } break;
    case 'wind': { const g = new T3.Group(); for (let i = 0; i < 3; i++) { const a = new T3.Mesh(G.arc, fmat(c, .7)); a.rotation.x = -PI / 2; a.rotation.z = i * PI * 2 / 3; a.position.y = .1 + i * .25; g.add(a); }
      g.position.set(x, 0, z); addFx(g, .6, (f, k, dt) => { g.rotation.y += dt * 14; g.scale.setScalar(r * .55 * (.6 + k * .8)); g.children.forEach(a => a.material.opacity = .7 * (1 - k)); }); emit(x, .3, z, 'wind', n, r * 1.4, 1.5); break; }
    case 'poison': decal(x, z, r * .8, 0x4f7a1f, .45, 2); emit(x, .4, z, 'poison', n, r * 1.2, 2); break;
    case 'light': emit(x, .5, z, 'light', n, r * 1.4, 3); doFlash(x, z, c, 1.4); break;
    case 'dark': emit(x, .6, z, 'dark', n, r * 1.4, 1); break;
    case 'earth': spikes(x, z, r, 0x9a7448, big ? 13 : 8, big ? 1.5 : 1, G.spike, .9); emit(x, .3, z, 'earth', n, r * 1.2, 7); emit(x, .2, z, 'plain', 6, r, 1, 0xb9a88f); shake = Math.max(shake, .12); break;
    default: emit(x, .5, z, 'plain', n, r * 1.5, 3, 0xdddddd);
  }
}

// ---- 툰 이펙트 (시안 2): 빛 번짐, 굵은 충격파, 별 불꽃, 빛기둥, 잔상, 스킬 이름 ----
const TXS = {};
function fxTex() {
  const mk = draw => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d'), 64); return new T3.CanvasTexture(c); };
  TXS.soft = mk((x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
  TXS.star = mk((x, n) => { const c = n / 2; x.translate(c, c); const g = x.createRadialGradient(0, 0, 0, 0, 0, c); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
    x.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, r = i % 2 ? c * .2 : c; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); });
}
const SPR = []; let sprI = 0;
function initStars() {
  fxTex(); G.thick = new T3.RingGeometry(.7, 1, 48);
  for (let i = 0; i < 160; i++) { const m = new T3.SpriteMaterial({ map: TXS.star, transparent: true, depthWrite: false, blending: T3.AdditiveBlending }); const s = new T3.Sprite(m); s.visible = false; scene.add(s); SPR.push({ s, life: 0 }); }
}
// 별 불꽃: 사방으로 튀었다 떨어진다
function stars(x, y, z, n, c, sp, up, size) {
  if (!rd || !SPR.length) return;
  for (let i = 0; i < n; i++) {
    const p = SPR[sprI = (sprI + 1) % SPR.length], a = rnd() * PI * 2, v = (sp || 4) * (.35 + rnd() * .65);
    p.s.position.set(x, y, z); p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = (up === undefined ? 3 : up) * (.4 + rnd());
    p.life = p.l0 = .3 + rnd() * .3; p.sz = (size || .5) * (.6 + rnd() * .8); p.s.material.color.setHex(Array.isArray(c) ? c[i % c.length] : c); p.s.material.rotation = rnd() * 3; p.s.visible = true;
  }
}
function starStep(dt) {
  for (const p of SPR) if (p.life > 0) {
    const s = p.s; p.life -= dt; p.vy -= 9 * dt; const dr = 1 - Math.min(1, 2.5 * dt); p.vx *= dr; p.vz *= dr;
    s.position.x += p.vx * dt; s.position.y = Math.max(.08, s.position.y + p.vy * dt); s.position.z += p.vz * dt;
    const k = 1 - p.life / p.l0; s.scale.setScalar(.01 + p.sz * (k < .15 ? k / .15 : 1 - (k - .15) / .85)); s.material.rotation += dt * 5;
    if (p.life <= 0) s.visible = false;
  }
}
// 빛 번짐: 색 빛 + 하얀 속
function burst(x, y, z, c, size, life) {
  if (!rd) return; const g = new T3.Group(); g.position.set(x, y, z);
  const mk = (col, op) => { const m = new T3.SpriteMaterial({ map: TXS.soft, color: col, transparent: true, opacity: op, depthWrite: false, blending: T3.AdditiveBlending }); m.userData.own = 1; const s = new T3.Sprite(m); g.add(s); return s; };
  const a = mk(c, .9), b = mk(0xffffff, 1);
  addFx(g, life || .25, (f, k) => { const e = 1 - (1 - k) * (1 - k); a.scale.setScalar(size * (.45 + e * .8)); b.scale.setScalar(size * .42 * (.7 + e * .4)); a.material.opacity = .9 * (1 - k); b.material.opacity = 1 - k * k; });
}
// 굵은 충격파: 빨리 퍼지고 천천히 사라진다
function shock(x, z, r, c, life, y) {
  if (!rd) return; const m = new T3.Mesh(G.thick, fmat(c, .95)); m.rotation.x = -PI / 2; m.position.set(x, y || .1, z);
  addFx(m, life || .35, (f, k) => { const e = 1 - Math.pow(1 - k, 3); m.scale.setScalar(.15 + r * e); m.material.opacity = .95 * (1 - k); });
}
// 하늘에서 내리꽂는 빛기둥
function pillar(x, z, c, r, life) {
  if (!rd) return; const g = new T3.Group(); g.position.set(x, 0, z);
  const o = new T3.Mesh(G.pillar, fmat(c, .5)), i = new T3.Mesh(G.pillar, fmat(0xffffff, .9)); g.add(o, i);   // 보통 섞기: 더하기 빛이면 밝은 돌바닥 맵에서 화면이 하얗게 탄다
  addFx(g, life || .4, (f, k) => { const w = k < .12 ? k / .12 : 1 - (k - .12) / .88; o.scale.set(r * w + .01, 2, r * w + .01); i.scale.set(r * .35 * w + .01, 2, r * .35 * w + .01); o.material.opacity = .34 * w; i.material.opacity = .5 * w; });
}
// 영웅 잔상
function ghost(i, life) {
  const h = HV[i]; if (!h || !h.g || !h.g.visible) return;
  const c = h.g.clone(true), m = fmat(i === Game.me ? 0x9fd0ff : 0xffa8b4, .42);
  c.traverse(o => { if (o.isMesh) { if (o.material && o.material.side === T3.BackSide) o.visible = false; else o.material = m; o.castShadow = false; } else if (o.isSprite) o.visible = false; });
  addFx(c, life || .28, (f, k) => { m.opacity = .42 * (1 - k); });
}
const pose27 = new T3.Object3D();
function phaseHero(h, active, dt) {
  if (!active) {
    if (h.phaseBase) {
      for (const [o, material, shadow, visible] of h.phaseBase) {
        o.material = material; o.castShadow = shadow; o.visible = visible;
      }
      h.phaseBase = null; h.phaseLog = [];
      for (const trail of h.phaseTrail) trail.visible = false;
    }
    return;
  }
  if (!h.phaseBase) {
    if (!G.phaseMaterial) G.phaseMaterial = new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .58, depthWrite: false });
    h.phaseBase = []; h.phaseLog = []; h.phaseAge = 0;
    h.g.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      h.phaseBase.push([o, o.userData.m0 || o.material, o.castShadow, o.visible]); delete o.userData.m0;
      if (o.material.side === T3.BackSide || (o.material.transparent && o.position.y < .06 && o.rotation.x < -1)) o.visible = false;
      else o.material = G.phaseMaterial;
      o.castShadow = false;
    });
    if (!h.phaseTrail) h.phaseTrail = [.22, .15, .085].map(alpha => {
      const m = new T3.InstancedMesh(G.phaseBlob || (G.phaseBlob = new T3.SphereGeometry(1, 10, 7)), surface27(0xffffff, alpha), 6);
      m.frustumCulled = false; scene.add(m); return m;
    });
  }
  const a = h.phaseAge += dt, x = h.g.position.x, z = h.g.position.z, face = h.face;
  h.phaseLog.push({ a, x, z, face, walk: h.walk });
  while (h.phaseLog.length > 2 && h.phaseLog[1].a < a - .27) h.phaseLog.shift();
  const size = (h.top || 2.55) / 2.55, sin = Math.sin, cos = Math.cos;
  for (let i = 0; i < 3; i++) {
    const time = a - .086 * (i + 1), next = h.phaseLog.findIndex(p => p.a >= time);
    const p = h.phaseLog[Math.max(0, next - 1)], q = h.phaseLog[Math.max(0, next)];
    const f = q.a > p.a ? (time - p.a) / (q.a - p.a) : 0;
    const back = Math.max(0, p.a - time) * 2.4, swing = sin(p.walk) * .55, mesh = h.phaseTrail[i];
    mesh.visible = true; mesh.position.set(p.x + (q.x - p.x) * f - sin(p.face) * back, 0, p.z + (q.z - p.z) * f - cos(p.face) * back);
    mesh.rotation.y = p.face; mesh.scale.setScalar(size);
    const bits = [[0, 1.43, 0, .38, .39, .35, 0], [0, .92, 0, .29, .40, .22, .14],
      [-.17, .34, swing * .23, .105, .32, .105, swing], [.17, .34, -swing * .23, .105, .32, .105, -swing],
      [-.34, .91, -swing * .2, .09, .29, .09, -swing], [.34, .91, swing * .2, .09, .29, .09, swing]];
    bits.forEach(([x, y, z, sx, sy, sz, tilt], k) => {
      pose27.position.set(x, y, z); pose27.scale.set(sx, sy, sz); pose27.rotation.set(tilt, 0, 0);
      pose27.updateMatrix(); mesh.setMatrixAt(k, pose27.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
}
function band27(radius, width, sweep, col, op, lit) {
  const key = [radius, width, sweep].join('/');
  const geo = G[key] || (G[key] = new T3.RingGeometry(radius - width, radius, 40, 1, 0, sweep));
  const m = mesh(geo, lit ? light27(col, op) : surface27(col, op), false); m.rotation.x = -PI / 2; return m;
}
function syncHero27(h, p, now, dt) {
  const x = X(h.x), z = Z(h.y), visible = h.g.visible && p.hp > 0;
  phaseHero(h, visible && ghostInv(p) && !(p.mg > 0), dt);
  const whirl = visible && p.spin;
  if (whirl && !h.whirlFx) {
    const g = new T3.Group();
    for (const [r, w, a, c, y, tilt] of [[1,.19,5.55,ORANGE27,.58,.27], [.88,.085,5.7,0xffffff,.53,-.27], [1.03,.065,4.1,0xffc343,.28,.19], [1,.016,PI * 2,ORANGE27,.042,0]]) {
      const pivot = new T3.Group(), m = band27(r, w, a, c, .68, y > .1);
      pivot.rotation.z = tilt; pivot.position.y = y; pivot.add(m); g.add(pivot);
    }
    h.whirlFx = g; scene.add(g);
  }
  if (h.whirlFx) {
    h.whirlFx.visible = !!whirl;
    if (whirl) {
      const w = spinSl(p) || slotOf(p, 'whirl'), r = SK[w ? w.id : 'whirl'].rng * rgK(w) / U;
      h.whirlFx.position.set(x, 0, z); h.whirlFx.scale.set(r, 1, r);
      h.whirlFx.children.forEach((o, i) => { o.rotation.y = -(h.spinAngle || 0) + i * 1.6; });
    }
  }
  const guard = visible && (p.shield > 0 || p.bar > 0);
  if (guard && !h.guardHex) {
    const hex = G.guardHex || (G.guardHex = new T3.TorusGeometry(.21, .017, 4, 6));
    h.guardHex = new T3.InstancedMesh(hex, surface27(0x7dd7ff, .78), 12); h.guardHex.frustumCulled = false; scene.add(h.guardHex);
    for (let i = 0; i < 12; i++) {
      const row = Math.floor(i / 6), a = i * PI / 3 + row * .45;
      pose27.position.set(Math.sin(a) * .78, .67 + row * .61, Math.cos(a) * .78);
      pose27.rotation.set(row ? -.38 : .28, a, PI / 6, 'YXZ'); pose27.scale.setScalar(1);
      pose27.updateMatrix(); h.guardHex.setMatrixAt(i, pose27.matrix);
    }
    h.guardHex.instanceMatrix.needsUpdate = true;
  }
  if (h.guardHex) { h.guardHex.visible = !!guard; h.guardHex.position.set(x, 0, z); h.guardHex.rotation.y = now / 1200; }
  if (visible && p.lnk > 0 && !h.chainClock) {
    const g = new T3.Group(), back = band27(.31, .057, PI * 2, 0x48525b, .88, false), hand = mesh(SXB, fmat(0xffd166, 1), false);
    back.rotation.x = 0; hand.position.y = .105; hand.scale.set(.04, .21, .02);
    const pivot = new T3.Group(); pivot.add(hand); g.add(back, pivot); h.chainClock = g; scene.add(g);
  }
  if (h.chainClock) {
    h.chainClock.visible = visible && p.lnk > 0;
    h.chainClock.position.set(x, (h.top || 2.55) + .55, z); h.chainClock.quaternion.copy(cam.quaternion);
    h.chainClock.children[1].rotation.z = -2 * PI * Math.min(1, p.lnkT / SK.chain.stunAt);
  }
}
// ---- 화면 위 이름표, 떠오르는 숫자 ----
const landY = (x, z) => LANEM ? laneU(x, z) : 0;   // 라인전 땅 높이 (칸)
function scr(x, y, z) { v3.set(x, y + landY(x, z), z).project(cam); return [(v3.x + 1) / 2 * VW, (1 - v3.y) / 2 * VH, v3.z < 1 && Math.abs(v3.x) < 1.15 && Math.abs(v3.y) < 1.15]; }
function place(el, x, y, z, ay, sc) { const p = scr(x, y, z); if (!p[2]) { el.style.display = 'none'; return; } el.style.display = ''; el.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,' + (ay || -100) + '%)' + (sc ? ' scale(' + sc.toFixed(2) + ')' : ''); }
const floats = [];
function float(gx, gy, txt, cls, sub, h, jitter = true) {
  if (!rd || floats.length > 40) return; const d = document.createElement('div'); d.className = 'dmg ' + (cls || ''); d.textContent = txt;
  if (sub) { const s = document.createElement('small'); s.textContent = sub; d.append(s); } labs.append(d);
  floats.push({ d, x: X(gx) + (jitter ? (rnd() - .5) * .7 : 0), z: Z(gy), y: h || 2.5, t: 0, cr: /\b(cr|eff|gold)\b/.test(cls || '') });
}
function flashText(t, c, sub) { const f = $('flash'); f.textContent = t; f.style.color = c || '#fff'; if (sub) { const s = document.createElement('small'); s.textContent = sub; f.append(s); } f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

// ---- 화면 객체 관리 ----
const HV = seats(() => null), MV = new Map(), PV = new Map(), ZV = new Map();
function resetScene() {
  if (!rd) return;
  for (const h of HV) if (h) {
    phaseHero(h, false, 0);
    scene.remove(h.g, h.bubble, h.stars, h.lockR, h.tpR, h.soG);
    for (const m of [h.guardHex, h.chainClock, h.whirlFx, ...(h.phaseTrail || [])]) if (m) release27(m);
    h.lab.remove();
  }
  for (const link of tetherMeshes.values()) release27(link);
  tetherMeshes.clear();
  HV.fill(null);
  const mon = window.mkToonMon;
  for (const v of MV.values()) {
    if (v.g.monModel) mon.dispose(v.g); else scene.remove(v.g);
    if (v.elRing) v.elRing.material.dispose();
    v.lab.remove(); if (v.tl) v.tl.remove();
  }
  MV.clear();
  mon?.clearDeaths?.();
  if (minionStunStars) minionStunStars.count = 0;
  for (const v of PV.values()) { scene.remove(v.g); if (v.link) release27(v.link); } PV.clear();
  for (const v of ZV.values()) { scene.remove(v.g); if (v.met) scene.remove(v.met); } ZV.clear();
  for (const f of fx) killFx(f); fx.length = 0;
  events28.length = 0; paths28.clear();
  for (const m of Object.values(batches28 || {})) m.count = 0;
  reset34(); reset44(); reset46(); reset52(); reset56(); reset64(); reset65(); reset68(); reset69(); reset76(); reset78(); reset79(); Chief.clear(); OuterE.clear(); HydraE.clear(); CritE.clear(); SpiritE.clear(); MorphE.clear(), AvE.clear(); Fx80.clear(); Fx86.clear(); Fx115.clear(); Fx130.clear(); SumFx.clear(); aimClear();
  for (const f of floats) f.d.remove(); floats.length = 0;
  for (const p of PP) { p.life = 0; p.m.visible = false; } for (const p of SPR) { p.life = 0; p.s.visible = false; }
  TV.forEach(t => { t.lab.className = 'tlab' + (Game.s && !Game.s.co && !mySide(t.tm) ? ' foe' : ''); t.last = ''; });
  Game.cardSig = null; Game.slotSig = []; Game.auraSig = null;
}
function heroAt(i) { if (i === BOSS_B) return { x: W / 2, y: H / 2 }; const h = HV[i]; return h ? { x: h.x, y: h.y } : Game.s.p[i]; }
function stunStarGeo() {
  if (!G.stunStar) {
    const shape = new T3.Shape();
    for (let i = 0; i < 10; i++) {
      const a = PI / 2 + i * PI / 5, r = i % 2 ? .07 : .16;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    G.stunStar = new T3.ShapeGeometry(shape);
  }
  return G.stunStar;
}
function stunStarMat() {
  if (!G.stunStarMat) G.stunStarMat = new T3.MeshBasicMaterial({ color: 0xffe14a, side: T3.DoubleSide, depthWrite: false });
  return G.stunStarMat;
}
function mkStars() {
  const g = new T3.Group(), geo = stunStarGeo();
  for (let i = 0; i < 3; i++) {
    const a = i * PI * 2 / 3, s = mesh(geo, stunStarMat(), false);
    s.position.set(Math.sin(a) * .49, .035 * (i - 1), Math.cos(a) * .49); s.rotation.y = a; g.add(s);
  }
  g.visible = false; return g;
}
function oppView(i) {   // 손님이 보는 다른 영웅: 0.1초 앞의 두 상태 사이를 이어 부드럽게
  const s = Game.s;
  const t = performance.now() - 100, sn = Game.snaps;
  if (!sn.length || !sn[0].p[i]) return s.p[i];
  let a = sn[0], b = sn[sn.length - 1];
  for (let j = 0; j < sn.length - 1; j++) if (sn[j].at <= t && sn[j + 1].at >= t) { a = sn[j]; b = sn[j + 1]; break; }
  const k = b.at === a.at ? 1 : Math.max(0, Math.min(1, (t - a.at) / (b.at - a.at)));
  const A = a.p[i], B = b.p[i]; return Object.assign({}, s.p[i], { x: A[0] + (B[0] - A[0]) * k, y: A[1] + (B[1] - A[1]) * k });
}
function getViews() {
  const s = Game.s, me = Game.me;
  return s.p.map((_, i) => {
    if (i === me && Game.role === 'guest' && Game.pred) {
      const pr = Game.pred, sp = s.p[i];
      return Object.assign({}, sp, { x: pr.x + Game.offX, y: pr.y + Game.offY, fx: pr.fx, fy: pr.fy, dashT: pr.dashT, mv: pr.dashT > 0 ? pr.mv : sp.mv, lock: Math.max(sp.lock || 0, pr.lock || 0),
        sk: sp.sk.map((o, k) => Object.assign({}, o, { cd: Math.max(o.cd, pr.sk[k] && pr.sk[k].id === o.id ? pr.sk[k].cd : 0) })) });
    }
    if (i !== me && Game.role === 'guest') return oppView(i);
    return s.p[i];
  });
}
const FACE_T = .45;   // 걸으면서 때릴 때 맞는 쪽을 보고 있는 시간(초)
function faceEv(e) {   // 기본 공격은 맞는 쪽을 보고, 스킬을 쓰면 스킬 쪽을 본다
  const h = HV[e.a]; if (!h) return;
  if (e.k === 'sw') {   // 맞은 몬스터가 움직이면 따라 본다 (id)
    let id = 0, bd = 50; for (const m of Game.s.m) { const d = Math.hypot(m.x - e.tx, m.y - e.ty); if (d < bd) { bd = d; id = m.id; } }
    h.aim = { x: e.tx, y: e.ty, t: FACE_T, id };
  } else if (e.k === 'sx' && e.w === 'ham') h.aim = { x: e.x, y: e.y, t: .6 }; else if (e.k === 'cs') h.aim = null;
}
function faceSum(s, m, v) {   // 소환수·분신이 때리는 순간 가장 가까운 적을 본다
  let b = null, bd = 260; const near = t => { const d = Math.hypot(t.x - m.x, t.y - m.y); if (d < bd) { bd = d; b = t; } };
  for (const q of s.m) if (q.hp > 0 && foes(s, q.tm, m.tm) && spot(q)) near(q);
  if (!s.co && s.mode !== 'wave') { for (const o of foeHs(s, m.tm)) if (o && o.hp > 0) near(o); for (const t of s.t) if (t.hp > 0 && !same(s, t.tm, m.tm)) near(t); }
  if (b) { v.face = Math.atan2(b.x - m.x, b.y - m.y); v.fcT = FACE_T; }
}
const heroOf = i => (Game.heroes && Game.heroes[i]) || (i ? 'star' : 'lion');
function syncHero(i, v, dt) {
  const s = Game.s, me = Game.me, ec = (i === me || s.over) && v.el ? ELC[v.el] : 0x8a8f98, hrId = heroOf(i);
  const pal = i !== me && (s.co || same(s, i, me));   // 함께 하는 친구: 초록
  let h = HV[i];
  if (!h || h.ec !== ec || h.hero !== hrId) {
    const c = mkHero(hrId, s.tv ? teamCol(i) : TEAMC[pal ? 2 : s.co ? 0 : i], ec);
    if (h) { phaseHero(h, false, 0); scene.remove(h.g); emit(X(h.x), 1, Z(h.y), 'light', 24, 4, 4); ringFx(X(h.x), Z(h.y), 2.4, 0xffe070, .6); }
    else {
      h = { x: v.x, y: v.y, face: Math.atan2(v.fx, v.fy), walk: 0, fall: 0 };
      h.bubble = new T3.Mesh(G.bubble, fmat(0xcfeaff, .25)); h.bubble.visible = false;
      h.stars = mkStars();
      h.lockR = new T3.Mesh(G.ring, fmat(0xd9dee4, .8)); h.lockR.rotation.x = -PI / 2; h.lockR.visible = false; h.lockN = -1;
      h.tpR = new T3.Mesh(G.ring, fmat(0xb98cff, .85)); h.tpR.rotation.x = -PI / 2; h.tpR.visible = false; h.tp = v.tp || 0;
      scene.add(h.bubble, h.stars, h.lockR, h.tpR);
      const lab = document.createElement('div'); lab.className = 'lab' + (i === me ? ' me' : ''); const nm = document.createElement('span'); nm.className = 'nm';
      const bar = document.createElement('span'); bar.className = 'bar'; const b = document.createElement('b'); bar.append(b);
      const mbar = document.createElement('span'); mbar.className = 'bar mp'; const mb = document.createElement('b'); mbar.append(mb); lab.append(nm, bar, mbar); labs.append(lab);
      h.antiBadge = document.createElement('span'); h.antiBadge.className = 'anti-badge';
      h.antiBadge.hidden = true; lab.append(h.antiBadge);
      
      h.soG = new T3.Group(); h.soSig = ''; scene.add(h.soG);
      Object.assign(h, { lab, nm, bar: b, mbar, mb, lastNm: '' });
    }
    Object.assign(h, c, { ec, hero: hrId }); scene.add(h.g); HV[i] = h;
  }
  const px = h.x, py = h.y;
  if (Math.hypot(v.x - h.x, v.y - h.y) > 120) { h.x = v.x; h.y = v.y; } else { const k = Math.min(1, dt * 30); h.x += (v.x - h.x) * k; h.y += (v.y - h.y) * k; }
  const wx = X(h.x), wz = Z(h.y), sp = Math.hypot(h.x - px, h.y - py) / Math.max(dt, 1e-3) / U;
  h.g.position.set(wx, 0, wz);
  // 기본 공격을 하면 맞는 쪽을 본다 (faceEv). 걷는 중이면 잠깐, 서 있으면 다시 움직이거나 스킬을 쓸 때까지
  const A = h.aim; if (A) { const q = A.id && A.t > 0 && MV.get(A.id); if (q) { A.x = q.x; A.y = q.y; } if (A.fx === undefined) { A.fx = v.fx; A.fy = v.fy; } A.t -= dt; if (v.hp <= 0 || v.dashT > 0 || (A.t <= 0 && (sp > .6 || Math.abs(v.fx - A.fx) + Math.abs(v.fy - A.fy) > .1))) h.aim = null; }
  const tf = h.aim ? Math.atan2(A.x - h.x, A.y - h.y) : Math.atan2(v.fx, v.fy); let d = tf - h.face; d = Math.atan2(Math.sin(d), Math.cos(d)); h.face += d * Math.min(1, dt * (h.aim ? 40 : 14));
  h.g.rotation.y = h.face;
  h.walk += dt * Math.min(sp, 8) * 2.2; const sw = Math.sin(h.walk) * .6 * Math.min(1, sp / 4);
  h.legs[0].rotation.x = sw; h.legs[1].rotation.x = -sw; h.arms[0].rotation.x = -sw * .7; h.arms[1].rotation.x = sw * .7 - (h.swing > 0 ? 1.4 : 0);
  if (h.hips) {   // 치비 영웅: 달릴 때 통통 튀고 앞으로 숙이기, 서 있을 땐 숨쉬기, 공격할 땐 몸 비틀기
    const run = Math.min(1, sp / 4), tt = performance.now() / 1000, atk = h.swing > 0;
    h.hips.position.y = h.hipY0 + Math.abs(Math.cos(h.walk)) * .045 * run + Math.sin(tt * 2.4 + i) * .012 * (1 - run);
    h.torso.rotation.x = .16 * run + (atk ? .2 : 0); h.torso.rotation.y = atk ? -.45 : 0; h.head.rotation.x = -.08 * run;
  }
  h.swing = Math.max(0, (h.swing || 0) - dt);
  h.fall = v.hp <= 0 ? Math.min(1, h.fall + dt * 2.5) : 0; h.g.rotation.z = h.fall * PI / 2.2; h.g.position.y = h.fall * .3;
  if ((v.sprint || 0) > 0 && rnd() < dt * 18) emit(wx, .3, wz, 'wind', 1, .8, .6);
  if (v.dashT > 0 && v.mv !== 'hook' && rnd() < .7) emit(wx, .3, wz, bid(v.mv) === 'rush' ? 'earth' : 'plain', 1, 1, 1, v.mv === 'roll' ? 0x9fd8ff : 0xcfc6b0);
  const stomp = s.zn.find(z => z.o === i && z.k === 'slam');
  if (stomp && (!h.pose || h.pose.id !== 'hammer') && v.stun <= 0) h.pose = { id: 'hammer', kind: 'slam', t: Math.max(0, stomp.t0 - stomp.t), w: stomp.t0 };
  // 상태 표시: 방패·보호막·반사막, 기절, 둔화, 화상
  // 순간이동: 도착 자리에 보라 고리, 도착하면 연기
  h.tpR.visible = (v.teleT || 0) > 0;
  if (h.tpR.visible) { const tx = X(v.x + (v.tdx || 0) * SK.tele.dist), tz = Z(v.y + (v.tdy || 0) * SK.tele.dist); h.tpR.position.set(tx, .08, tz); h.tpR.scale.setScalar(.6 + .3 * Math.sin(performance.now() / 60)); }
  if ((v.tp || 0) !== h.tp) { h.tp = v.tp || 0; emit(wx, .8, wz, 'dark', 12, 2, 1); ringFx(wx, wz, 1.2, 0xb98cff, .3); }
  h.bubble.visible = v.hp > 0 && (v.shield > 0 || v.refl > 0);   // 보호막은 물방울 막으로 따로 (fx65.js)
  if (h.bubble.visible) { h.bubble.material.color.setHex(v.refl > 0 ? 0xffd166 : 0x7dd7ff); h.bubble.position.set(wx, 1.1, wz); h.bubble.rotation.y += dt; }
  h.stars.visible = v.stun > 0 && v.hp > 0; if (h.stars.visible) { h.stars.position.set(wx, (h.top || 2.45) + .16, wz); h.stars.rotation.y += dt * 7; }
  // 묶임(기술 준비·빈틈): 발밑 회색 고리가 남은 시간만큼 시계처럼 줄어든다
  const lk = v.lock || 0; h.lockR.visible = lk > 0.03 && v.hp > 0;
  if (h.lockR.visible) {
    if (lk > (h.lockLeft || 0) + 0.05) h.lock0 = lk;
    const n = Math.max(1, Math.round(lk / (h.lock0 || lk) * 24));
    if (n !== h.lockN) { if (h.lockN > 0) h.lockR.geometry.dispose(); h.lockR.geometry = new T3.RingGeometry(.62, .8, 32, 1, PI / 2, PI * 2 * n / 24); h.lockN = n; }
    h.lockR.position.set(wx, .09, wz);
  }
  h.lockLeft = lk;
  if (v.slow > 0 && rnd() < dt * 8) emit(wx + (rnd() - .5) * .8, .2, wz + (rnd() - .5) * .8, 'ice', 1, .4, 1);
  if (v.burn > 0 && rnd() < dt * 14) emit(wx + (rnd() - .5) * .6, .9, wz + (rnd() - .5) * .6, 'fire', 1, .5, 1.5);
  // 레벨과 체력·마나 막대
  const nm = s.mode === 'arena' ? '' : String(v.lv);   // 막대 앞에 레벨만 작게 (아레나는 레벨이 없다)
  if (nm !== h.lastNm) { h.nm.textContent = nm; h.lastNm = nm; }
  const hk = Math.max(0, v.hp) / (v.mhp || BASE_HP);
  h.mb.style.width = ((v.mp || 0) / (v.mmp || 100) * 100).toFixed(1) + '%';
  // 속성 소켓: 넣은 속성마다 빛나는 구슬이 몸 둘레를 돈다
  const so = v.so, ssig = so.join();
  if (ssig !== h.soSig) {
    h.soSig = ssig; for (const c of h.soG.children.slice()) h.soG.remove(c);
    so.forEach(e => { const o = mesh(G.core, glow(ELC[e] || 0xffffff), false); o.scale.setScalar(1.3); h.soG.add(o); });
  }
  h.soG.visible = so.length > 0 && v.hp > 0;
  if (h.soG.visible) {
    const tt = performance.now() / 1000; h.soG.position.set(wx, 0, wz);
    h.soG.children.forEach((o, n) => { const a = tt * 1.6 + n * PI * 2 / so.length; o.position.set(Math.cos(a) * .62, 1.35 + Math.sin(tt * 3 + n) * .08, Math.sin(a) * .62); });
    if (rnd() < dt * 2) { const e = pickOf(so); emit(wx, 1.3, wz, e === 'thunder' || e === 'ice' ? 'plain' : e, 1, .4, .6, ELC[e]); }
  }
  h.bar.style.width = (hk * 100).toFixed(1) + '%'; h.bar.style.background = hk > .5 ? '#4ee06a' : hk > .25 ? '#ffd166' : '#ff5a5a';
  h.labY = h.top || 2.55;
  // 은신: 상대 화면에서는 사라지고, 내 화면에서는 흐리게
  const hid = (v.hide || 0) > 0 && v.hp > 0, foeHid = (hid || v.uns > 0 && v.hp > 0) && i !== me && !pal && !s.over;
  h.g.visible = !foeHid; if (foeHid) { h.soG.visible = false; h.bubble.visible = false; }
  h.lab.classList.toggle('uns', i === me && v.uns > 0 && v.hp > 0);   // 라인전: 지금 상대가 나를 못 본다
  h.lab.style.opacity = foeHid ? 0 : hid ? .55 : '';
  if (hid && !foeHid && rnd() < dt * 12) emit(wx, 1, wz, 'dark', 1, .6, .8);
  // 구르기: 무적 동안 하늘빛, 완벽 회피 뒤 다음 스킬 +30% 동안 금빛
  if (v.hp > 0 && !foeHid) { if ((v.inv || 0) > 0 && rnd() < dt * 40) emit(wx, .9, wz, 'plain', 1, .7, .5, 0x9fd8ff); if ((v.pf > 0 || v.emp > 0) && rnd() < dt * 10) emit(wx, 1.2, wz, 'light', 1, .6, .7, 0xffb347); }
}
const AURAC = { aPow: 0xff8a3d, aHp: 0x6fdc7c, aSpd: 0x8ff0b0, aLeech: 0xff4d6a, aDef: 0xb8c4d0, aMana: 0x4fa8ff, aCd: 0xd08cff, aAtk: 0xffc21a, aThorn: 0xe0457a, aRes: 0x35d6c8 };   // 오라 색
let affAt = 0;   // 상성 글자를 너무 자주 띄우지 않게
let minionStunStars;
function syncMinions(s, dt) {
  let starCount = 0;
  const now = performance.now(), stunTurn = now / 145, me = Game.me, mon = window.mkToonMon;
  mon?.startFrame?.(cam, now);
  for (let m of s.m) {
    if (m.ty === 'l' || m.ty === 'L' || m.ty === 'C' || (m.ty === 'Y' && DragonFx.ok())) continue;   // 보스는 boss.js, 큰 용은 dragon.js
    if (m.ty === 'Y') m = Object.assign({}, m, { ty: 'D', big: 1, gnd: m.dph > 1 || m.tired > 0 ? 1 : 0 });   // 큰 용 모델이 없으면 꼬마용을 크게
    const ak = m.ak | 0;
    let v = MV.get(m.id);
    if (!v) {
      v = { id: m.id, g: mkMinion(m), x: m.x, y: m.y, face: m.tm ? -PI / 2 : PI / 2, bob: rnd() * 6, ak, hp: m.hp };
      const lab = document.createElement('div'); lab.className = 'mlab' + (foes(s, m.tm, me) ? ' foe' : ''); const bar = document.createElement('span'); bar.className = 'bar'; const b = document.createElement('b'); bar.append(b); lab.append(bar); labs.append(lab);
      if (m.summon) { v.tl = document.createElement('span'); v.tl.className = 'stm'; v.tlb = document.createElement('i'); v.tl.append(v.tlb); labs.append(v.tl); }   // 소환물 발밑: 남은 시간 게이지
      if (m.el) { const ic = document.createElement('i'); ic.className = 'mel'; ic.textContent = ELI[m.el]; lab.prepend(ic); const r = new T3.Mesh(G.thin, fmat(ELC[m.el], .75)); r.rotation.x = -PI / 2; r.position.y = .06; r.scale.setScalar(.6); v.g.add(r); v.elRing = r; }   // 몬스터 속성: 이름표 아이콘 + 발밑 색 고리
      v.lab = lab; v.bar = b; scene.add(v.g); MV.set(m.id, v);
    } else if (!v.g.monModel && mon?.hasModel?.(m.ty)) {
      scene.remove(v.g);
      v.g = mkMinion(m);
      if (v.elRing) v.g.add(v.elRing);
      scene.add(v.g);
    }
    v.seen = true;
    const px = v.x, py = v.y, k = Math.min(1, dt * 12); v.x += (m.x - v.x) * k; v.y += (m.y - v.y) * k;
    if (m.summon && ak !== v.ak && m.ty !== 'X' && m.ty !== 'A') faceSum(s, m, v); v.fcT = Math.max(0, (v.fcT || 0) - dt);
    const mv = Math.hypot(v.x - px, v.y - py); if (mv > .3 && !v.fcT) { const tf = Math.atan2(v.x - px, v.y - py); let d = tf - v.face; d = Math.atan2(Math.sin(d), Math.cos(d)); v.face += d * Math.min(1, dt * 8); }
    const f = m.f !== undefined ? m.f : (m.slow > 0 ? 1 : 0) | (m.stun > 0 ? 2 : 0) | (m.burn > 0 ? 4 : 0);
    const stunned = (f & 2) || m.stun > 0;
    const wx = X(v.x), wz = Z(v.y);
    if (v.g.monModel) {
      v.g.position.set(wx, 0, wz);
      mon.update(v.g, mv / (Math.max(.001, dt) * U), stunned, ak !== v.ak, m.hp < v.hp, m.dig ? 'dig' : m.gnd > 0 && m.ty === 'D' ? 'tired' : Chief.ex(m) || ex76(m) || ex78(m));
    } else {
      v.bob += dt * (mv > .3 ? 12 : 3);
      v.g.position.set(wx, Math.abs(Math.sin(v.bob)) * .06, wz);
    }
    if (v.g.userData.tick) v.g.userData.tick(v, m, mv, dt, now);
    if (m.ty === 'X') v.face = Math.atan2(cam.position.x - wx, cam.position.z - wz);   // 허수아비는 늘 화면을 본다
    if (m.ty === 'q' && m.fa !== undefined) v.face = PI / 2 - m.fa;   // 방패거북: 규칙이 정한 방패 쪽을 본다
    if (isCh(m) && m.fa !== undefined) { const q = PI / 2 - m.fa - v.face; v.face += Math.atan2(Math.sin(q), Math.cos(q)) * Math.min(1, dt * 9); }
    v.g.rotation.y = v.face;
    const alt = m.ty === 'H' ? 0.75 + Math.sin(now / 420 + m.id) * .12 : monHeight40(m, v, dt, now);   // 수호 정령은 어깨 옆에 떠 있다
    v.g.position.y += alt; if (v.g.monModel) v.g.monModel.ground.position.y = -alt; if (v.elRing) v.elRing.position.y = .06 - alt; if (m.big) v.g.scale.setScalar(1.4); if (m.sf || m.evo) SumFx.body(m, v);
    v.ak = ak; v.hp = m.hp;
    if (LANEM) { const no = !same(s, m.tm, me) && m.uns >> (me & 1) & 1 && !s.over; if (no || !v.g.monModel) v.g.visible = !no; v.lab.style.visibility = no ? 'hidden' : ''; }   // 시야 밖의 적
    v.bar.style.width = (Math.max(0, m.hp) / m.mhp * 100).toFixed(0) + '%';
    if (m.hp > 0 && (m.psn || 0) > 0 && rnd() < dt * (2 + m.psn)) emit(wx, .9, wz, 'poison', 1, .5, 1.2);   // 중독
    if (m.hp > 0 && (m.crs || 0) > 0 && rnd() < dt * 5) emit(wx, 1.2, wz, 'dark', 1, .6, .5);   // 저주
    if (v.tl && m.life !== undefined) { const k = Math.max(0, m.life) / (m.life0 || m.life || 1); v.tlb.style.width = (k * 100).toFixed(1) + '%'; v.tlb.style.background = k > .3 ? '#b98cff' : '#ff9a6b'; }
    v.labY = window.TOON_MLY?.[m.ty] || MLY[m.ty] || 1.45; v.labY = m.dig ? .9 : v.labY * (m.big ? 1.4 : m.sf || m.evo ? SumFx.size(m) : 1) + alt;
    if (v.g.userData.spin) v.g.userData.spin.rotation.y += dt * 3;
    v.wx = wx; v.wz = wz;
    if (f & 1 && rnd() < dt * 5) emit(wx, .2, wz, 'ice', 1, .3, 1);
    if (stunned && m.hp > 0 && starCount < 60) {
      if (!minionStunStars) {
        minionStunStars = new T3.InstancedMesh(stunStarGeo(), stunStarMat(), 60);
        minionStunStars.frustumCulled = false; scene.add(minionStunStars);
      }
      for (let i = 0; i < 3; i++) {
        const a = stunTurn + i * PI * 2 / 3;
        pose27.position.set(wx + Math.sin(a) * .34, v.labY + .13, wz + Math.cos(a) * .34);
        pose27.rotation.set(0, a, .12 * Math.sin(a)); pose27.scale.setScalar(.76); pose27.updateMatrix();
        minionStunStars.setMatrixAt(starCount++, pose27.matrix);
      }
    }
    if (f & 4 && rnd() < dt * 10) emit(wx, .6, wz, 'fire', 1, .4, 1.2);
  }
  for (const v of MV.values()) {
    if (v.seen) { v.seen = false; continue; }
    v.lab.remove(); if (v.tl) v.tl.remove();
    if (v.elRing) { v.elRing.removeFromParent(); v.elRing.material.dispose(); }
    if (v.g.monModel) mon.despawn(v.g); else scene.remove(v.g);
    MV.delete(v.id);
  }
  if (minionStunStars) { minionStunStars.count = starCount; minionStunStars.instanceMatrix.needsUpdate = true; }
}
function syncTowers(s, mv) {
  const mode = s ? s.mode || '' : worldMode;   // 로비에서는 방금 하던 맵을 그대로 둔다 (맵 크기 값도 그때 것이라, 바꾸면 자리가 어긋난다)
  if (s) needMap(mapKey(mode)); if (mode !== worldMode || s && mapKey(mode) !== worldMap || W !== worldW || H !== worldH) buildWorld(mode);   // 대전 ↔ 웨이브 ↔ 아레나: 싸움터를 새로 짓는다
  syncArena(s);
  TV.forEach((t, k) => {
    const hp = Math.max(0, s && s.t[k] ? s.t[k].hp : t.mhp), mhp = s && s.t[k] ? s.t[k].mhp : t.mhp;   // 최대 체력은 야영지에서 늘어난다
    t.alive.visible = hp > 0; t.ruin.visible = hp <= 0; t.cr.rotation.y += .02;
    const txt = String(Math.ceil(hp * CFG.num.hp)); if (txt !== t.last) { t.n.textContent = txt; t.bar.style.width = (hp / mhp * 100).toFixed(1) + '%'; t.last = txt; }
    t.show = hp > 0; Set104.tower(t, s, k); Tow.sync(t, s, k);
    t.ring.visible = !!(s && mv && !mySide(t.tm) && !s.co && hp > 0 && dist(mv, t) < TOWER_RANGE + 90);
  });
}
// 새 특수 탄 모양 (시안 16): 색 구슬 + 하얀 속. 얼음·봉인은 뿔, 마그마는 크게
const pcol = id => isMy(id) ? parseInt(SK[id].my.c.slice(1), 16) : PCOL[id];   // 내가 만든 스킬은 고른 색
const PCOL = { magma: 0xff6a1a, swap: 0xff8ad8, leap: 0xc9d1d9, gravity: 0x9b6bff, homing: 0x7dfcff, split: 0xffe066, bounce: 0x7dff8a, chain: 0xd8d8d8, silence: 0xb48cff, freeze: 0x9fe6ff };
function tetherTip(id) {
  if (id === 'chain') {
    const m = mesh(linkGeo27(), mat(STEEL27), false);
    m.scale.set(1.1, 1.3, 1.8); return m;
  }
  const h4 = Set104.make('hook'); if (h4) return h4;
  if (!G.hook27) {
    const path = [[0,0,-.35], [0,0,.12], [.09,0,.29], [.29,0,.29], [.38,0,.13], [.28,0,-.03]].map(p => new T3.Vector3(...p));
    G.hook27 = new T3.TubeGeometry(new T3.CatmullRomCurve3(path), 15, .064, 6, false);
  }
  return mesh(G.hook27, mat(STEEL27), false);
}
const linkGeo27 = () => G.link27 || (Set104.geo('link') && (G.link27 = Set104.geo('link').clone().scale(.72, .72, .72))) || (Set104.load ? new T3.TorusGeometry(.14, .031, 5, 12).rotateY(PI / 2) : G.link27 = new T3.TorusGeometry(.14, .031, 5, 12).rotateY(PI / 2));
function makeTether() {
  const m = new T3.InstancedMesh(linkGeo27(), mat(STEEL27), 20); m.frustumCulled = false; return m;
}
function drawTether(m, x, y, z, tx, ty, tz, now) {
  const dx = tx - x, dy = ty - y, dz = tz - z, l = Math.hypot(dx, dy, dz);
  const n = Math.min(20, Math.max(1, Math.ceil(l / .43))), end = new T3.Vector3();
  const sag = Math.min(.28, l * .2), drop = p => Math.sin(p * PI) * sag;
  for (let i = 0; i < n; i++) {
    const k = (i + .5) / n, p = (i + 1) / n;
    pose27.position.set(x + dx * k, y + dy * k - drop(k), z + dz * k);
    end.set(x + dx * p, y + dy * p - drop(p), z + dz * p);
    pose27.lookAt(end); pose27.rotateZ(i * PI / 2 + .24 + .18 * Math.sin(now / 90 - i * .55));
    pose27.scale.set(1, 1, Math.max(.6, l / n / .26)); pose27.updateMatrix(); m.setMatrixAt(i, pose27.matrix);
  }
  m.count = n; m.instanceMatrix.needsUpdate = true;
}
function projMesh(q) {
  const o = new T3.Group(), c = pcol(q.sk) || 0xffffff, m4 = q.sk === 'magma' ? Set104.make('magma') : q.sk === 'freeze' ? Set104.make('shard') : null;
  if (m4) { m4.scale.setScalar(q.sk === 'magma' ? .52 : 1); o.add(m4); o.scale.setScalar(q.sk === 'magma' ? 2 : 1.15); return o; }
  o.add(mesh(G.orb, glow(c), false)); o.add(mesh(G.core, glow(0xffffff), false));
  if (q.sk === 'freeze' || q.sk === 'silence') { const sp = mesh(G.spike, glow(c), false); sp.rotation.x = PI / 2; sp.scale.setScalar(.7); o.add(sp); }
  o.scale.setScalar(bid(q.sk) === 'magma' ? 2 : q.shard ? .55 : q.sk === 'gravity' ? 1.5 : 1.15); return o;
}
function basicShotMesh(kind) {
  if (kind === BASIC_FEATHER) { const g = new T3.Group(), q = MorphE.feather(); q.scale.setScalar(1.35); q.rotation.z = .5; g.add(q); return g; }
  if (kind === BASIC_SOUL) return Fx91.soul();
  const shot = new T3.Group();
  if (kind === BASIC_ARROW) {
    const shaft = mesh(G.seg, bas(0x9b6237), false);
    shaft.scale.set(.05, .05, .62); shaft.position.z = -.17;
    const point = mesh(G.spike, bas(0xffedb0), false);
    point.scale.set(.31, .26, .31); point.rotation.x = PI / 2; point.position.z = .08;
    shot.add(shaft, point);
    for (const a of [0, 2 * PI / 3, 4 * PI / 3]) {
      const fin = mesh(G.seg, bas(0xf5a44c), false);
      fin.scale.set(.03, .13, .18); fin.position.set(-Math.sin(a) * .055, Math.cos(a) * .055, -.42);
      fin.rotation.z = a; shot.add(fin);
    }
  } else {
    const shell = mesh(G.orb, glow(0xb46dff), false);
    shell.scale.set(.82, .82, 1.25);
    const core = mesh(G.core, bas(0xffe6ff), false);
    core.scale.set(.72, .72, 1.25);
    const tail = mesh(G.spike, glow(0x8c5aff), false);
    tail.scale.set(.53, .56, .53); tail.position.z = -.12; tail.rotation.x = -PI / 2;
    shot.add(shell, core, tail);
  }
  return shot;
}
function syncProj(s, now) {
  const seen = new Set();
  for (const q of s.cpr && s.cpr.length ? s.pr.concat(s.cpr) : s.pr) {
    if (isSkill28(q.sk)) continue;
    let v = PV.get(q.id);
    if (!v && q.shard > 70) { v = { g: q.shard > 91 ? HydraE.shot(q) : Fx78.shot(q.shard) }; scene.add(v.g); PV.set(q.id, v); }   // 우두머리의 독침·돌·독
    if (!v && q.autoKind) {
      v = { g: basicShotMesh(q.autoKind) };
      scene.add(v.g); PV.set(q.id, v);
    }
    if (!v && (q.sk === 'hook' || q.sk === 'chain')) {
      v = { g: tetherTip(q.sk), link: makeTether() }; scene.add(v.g, v.link); PV.set(q.id, v);
    }
    if (!v && (bid(q.sk) === 'arrows' || bid(q.sk) === 'buck')) { v = { g: wpnShot(q) }; scene.add(v.g); PV.set(q.id, v); }   // 영웅 무기 모습 (WPN_LOOK)
    if (!v && SK[q.sk] && SK[q.sk].kind === 'proj') { v = { g: projMesh(q), sp: 1 }; scene.add(v.g); PV.set(q.id, v); }
    if (!v) { const g = bid(q.sk) === 'boomer' ? (() => { const o = new T3.Group(), a = new T3.Mesh(G.arc, glow(0xffd166)); a.rotation.x = -PI / 2; a.scale.setScalar(.38); o.add(a); o.userData.spin = a; o.userData.el = 'wind'; return o; })() : q.sk === 'hook' ? (() => { const o = new T3.Group(), a = mesh(G.spike, 0xc9d1d9, false); a.rotation.x = PI / 2; a.scale.setScalar(.8); o.add(a); return o; })() : q.sk === 'spear' || q.sk === 'snipe' ? (() => { const o = new T3.Group(), a = mesh(G.seg, 0xc9d1d9, false); a.scale.set(.08, .08, 1.3); o.add(a); const tip = mesh(G.spike, 0xffffff, false); tip.rotation.x = PI / 2; tip.position.z = .65; tip.scale.setScalar(.6); o.add(tip); return o; })() : q.sk === 'buck' ? mesh(G.core, glow(0xffd28a), false) : q.sk === 'arrows' ? (() => { const o = new T3.Group(), a = mesh(G.seg, 0xe8d8b0, false); a.scale.set(.06, .06, .7); o.add(a); const tip = mesh(G.core, glow(0xffffff), false); tip.position.z = .35; tip.scale.setScalar(.5); o.add(tip); return o; })() : q.sk === 'mbolt' ? (() => { const o = new T3.Group(); o.add(mesh(G.orb, glow(0xb98cff), false)); o.add(mesh(G.core, glow(0xffffff), false)); return o; })() : (!q.sk || q.sk === 'auto') ? mesh(G.core, glow(q.mon ? 0xff6a4a : 0xd8c8ff), false) : orbMesh(q.el, 1.15); v = { g }; scene.add(g); PV.set(q.id, v); }
    seen.add(q.id);
    const age = q.at ? Math.min(.2, (now - q.at) / 1000) : 0, x = q.x + q.vx * age, y = q.y + q.vy * age;
    v.g.position.set(X(x), 1.1, Z(y)); v.g.rotation.y = Math.atan2(q.vx, q.vy); spinObj(v.g, .016);
    if (q.autoKind) continue;
    if (v.link) {
      const h = heroAt(q.o);
      drawTether(v.link, X(h.x), 1.3, Z(h.y), X(x), 1.1, Z(y), now);
      continue;
    }
    if (v.sp) { if (bid(q.sk) === 'magma') { if (rnd() < .9) emit(X(x), .4, Z(y), 'fire', 2, 1, 1.2); v.g.children[0].rotation.x += .2; } else if (bid(q.sk) === 'homing' && rnd() < .6) emit(X(x), 1.1, Z(y), 'plain', 1, .3, .3, 0x7dfcff); }
    if (rnd() < .5) { if (q.el) emit(X(x), 1.1, Z(y), q.el, 1, .4, .5); else emit(X(x), 1.1, Z(y), 'plain', 1, .3, .4, 0xd8c8ff); }
  }
  for (const [id, v] of PV) if (!seen.has(id)) { scene.remove(v.g); if (v.link) release27(v.link); PV.delete(id); }
  sync28(s, now);
}
// 시안 28의 이펙트: 한 프레임에 모든 조각을 모양·재질별로 묶어 그린다.
const LIMIT28 = 64, events28 = [], paths28 = new Map();
let batches28, pose28, tint28, up28, axis28, pieces28;
function init28() {
  pose28 = new T3.Object3D(); tint28 = new T3.Color();
  up28 = new T3.Vector3(0, 1, 0); axis28 = new T3.Vector3();
  const skull = new T3.Shape();
  skull.moveTo(-.86, .06); skull.quadraticCurveTo(-.86, .87, 0, .88);
  skull.quadraticCurveTo(.86, .87, .86, .06); skull.lineTo(.75, -.25);
  skull.lineTo(.37, -.73); skull.lineTo(-.37, -.73); skull.lineTo(-.75, -.25);
  skull.closePath();
  for (const side of [-1, 1]) {
    const eye = new T3.Path(); eye.absellipse(side * .34, .13, .20, .17, 0, 2 * PI, true); skull.holes.push(eye);
  }
  const nose = new T3.Path();
  nose.moveTo(-.11, -.33); nose.lineTo(0, -.13); nose.lineTo(.11, -.33); nose.closePath(); skull.holes.push(nose);
  const sphere = new T3.SphereGeometry(1, 14, 9), rock = new T3.DodecahedronGeometry(1, 0);
  const lit = light27(0xffffff, .86);
  const geometries = {
    box: [G.seg, lit], ball: [sphere, lit], rock: [rock, lit], ring: [G.halo, lit],
    rim: [G.thin, lit], skull: [new T3.ShapeGeometry(skull), lit], puff: [sphere, surface27(0xffffff, .32)]
  };
  batches28 = {};
  for (const [key, [geo, mat]] of Object.entries(geometries)) {
    const m = new T3.InstancedMesh(geo, mat, LIMIT28);
    m.count = 0; m.frustumCulled = false; scene.add(m); batches28[key] = m;
  }
}
function drawPiece28(kind, color, light) {
  if (pieces28 >= LIMIT28 || light <= .015) return;
  const m = batches28[kind];
  pose28.updateMatrix(); m.setMatrixAt(m.count, pose28.matrix);
  m.setColorAt(m.count++, tint28.setHex(color).multiplyScalar(light));
  pieces28++;
}
function shape28(kind, color, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, light = 1) {
  pose28.position.set(x, y, z); pose28.scale.set(sx, sy, sz);
  pose28.rotation.set(rx, ry, rz);
  drawPiece28(kind, color, light);
}
function link28(kind, color, a, b, width, light = 1, twist = 0) {
  const d = axis28.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).length();
  if (d < .005) return;
  pose28.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  pose28.quaternion.setFromUnitVectors(up28, axis28.multiplyScalar(1 / d));
  pose28.rotateY(twist); pose28.scale.set(width, d, width);
  drawPiece28(kind, color, light);
}
function bolt28(a, b, light, now, n = 5) {
  let from = a;
  for (let i = 1; i <= n; i++) {
    const f = i / n, j = i === n ? 0 : (i % 2 ? 1 : -1) * (.10 + .06 * Math.sin(now * .032 + i * 2.1));
    const to = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + j, a[2] + (b[2] - a[2]) * f + j * .64];
    link28('box', SKY28, from, to, .085, light * .65);
    link28('box', WHITE28, from, to, .037, light);
    from = to;
  }
}
function flight28(q, now) {
  const id = q.sk, color = COLOR28[id], dt = q.at ? Math.min(.08, (now - q.at) / 1000) : 0;
  const x = X(q.x + q.vx * dt), z = Z(q.y + q.vy * dt);
  let trail = paths28.get(q.id);
  if (!trail) { trail = []; paths28.set(q.id, trail); }
  const p = [x, 1.1, z], t = now / 1000;
  if (!trail.length || now - trail[0].at >= 44) {
    trail.unshift({ at: now, p });
    if (trail.length > 8) trail.pop();
  }
  if (id === 'tZap') {
    bolt28(trail[trail.length - 1].p, p, .96, now);
    shape28('rock', WHITE28, ...p, .127, .11, .125, t * 12, 0, t * 7);
    return;
  }
  if (id === 'tBolt') {
    shape28('ball', color, ...p, .205);
    shape28('ball', TEAL28, ...p, .142, .127, .127);
    for (let i = 0; i < 2; i++) shape28('ball', WHITE28, x, 1.10 + Math.cos(t * 12 + i * PI) * .20, z + Math.sin(t * 12 + i * PI) * .21, .047);
  } else if (id === 'tCurse') {
    shape28('skull', color, ...p, .235, .235, .235, cam.rotation.x, cam.rotation.y, Math.sin(t * 8) * .26);
    shape28('rock', 0x8e40f2, x - .15, 1.01, z, .09, .058, .078, t * 12, 0, 0, .63);
    shape28('rock', color, x + .02, 1.25, z, .07, .08, .05, 0, t * 12, 0, .72);
  } else if (id === 'tStun') {
    for (let i = 0; i < 4; i++) shape28('ring', i % 2 ? color : WHITE28, ...p, .54, .44, .50, t * 7 + i * .8, t * 5 + i, i * 1.2);
  } else {
    shape28('rock', color, ...p, .26, .168, .19, t * 9, -.3, -.13);
    shape28('ball', SKY28, ...p, .133, .093, .105);
  }
  let from = p;
  for (const [i, sample] of trail.entries()) {
    const light = 1 - (i + 1) / 9;
    if (id === 'tBurn' && i % 2 === 0) shape28('rock', i % 4 ? color : SKY28, sample.p[0], 1.2 + i * .029, sample.p[2], .08, .1, .07, t * 10, i, -.56, light);
    link28(id === 'tStun' ? 'ring' : 'box', id === 'tBolt' && i % 2 ? TEAL28 : color, from, sample.p,
      id === 'tStun' ? .42 : .026 + .037 * light, light * .75, i * PI / 2);
    from = sample.p;
  }
}
function queue28(e, id, life) {
  events28.push({ e, id, at: performance.now(), life });
}
function eventFx28(e) {
  if (e.w === 'antiAbsorb' || e.w === 'dispelHit' || e.w === 'dispelFade') { event34(e); return true; }
  const life = { targetHit: .86, targetFade: .58, targetReflect: .47 }[e.w];
  if (!life) return false;
  queue28(e, e.sk, life);
  const h = e.b === undefined ? null : heroAt(e.b);
  if (e.w === 'targetReflect') float(h.x, h.y, '반사 · 마나 +' + NM(e.mp), 'res');
  if (e.w === 'targetFade') float(e.x, e.y, '추적 탄 소멸 · ' + SK[e.sk].arLife + '초', 'res');
  if (e.w === 'targetHit' && e.sk === 'tBurn' && e.mp) float(h.x, h.y, '마나 −' + NM(e.mp), 'res', '', 3.4);
  return true;
}
function cast28(e, id, age, now) {
  const color = COLOR28[id], x = X(e.x), z = Z(e.y);
  const flare = Math.max(0, 1 - age / ((SK[id].wind || .1) + .09));
  const h = heroAt(e.a);
  shape28('ball', color, X(h.x) + e.dx * .46, 1.22, Z(h.y) + e.dy * .46, .11 + flare * .16, .15, .19, 0, 0, 0, flare);
  shape28('rim', color, x, .069, z, .69 + 2 * age, .69 + 2 * age, 1, -PI / 2, 0, 0, flare);
  if (e.b !== undefined) {
    const target = heroAt(e.b), tx = X(target.x), tz = Z(target.y), y = .052;
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
      const tip = [tx + dx * .68, y, tz + dz * .68], light = (1 - age / .42) * (.81 + .19 * Math.sin(now / 48));
      link28('box', 0xff647e, tip, [tip[0] - dx * .23, y, tip[2]], .043, light);
      link28('box', 0xff647e, tip, [tip[0], y, tip[2] - dz * .23], .043, light);
    }
  }
}
function impact28(e, id, age, now) {
  const x = X(e.x), z = Z(e.y), w = e.w;
  if (w === 'targetFade') {
    for (let i = 0; i < 10; i++) {
      const a = i * 2.399, r = age * (.37 + i % 3 * .23), size = .065 + age * .48;
      shape28('puff', i % 2 ? 0x667d9b : 0x92a0af, x + Math.cos(a) * r, 1.1 + age * (.49 + i % 4 * .38),
        z + Math.sin(a) * r, size, size * .73, size, 0, 0, 0, 1 - age / .58);
    }
    return;
  }
  const color = w === 'targetReflect' ? 0xe9caff
    : id === 'tBolt' ? 0xff8947 : id === 'tStun' ? 0xffe461 : COLOR28[id];
  const fade = Math.max(0, 1 - age / .33), count = id === 'tBurn' ? 13 : 8;
  shape28('rim', color, x, .048, z, .35 + age * 3.8, .35 + age * 3.8, 1, -PI / 2, 0, 0, fade);
  shape28('ball', WHITE28, x, .98, z, .24 + age * .55, .16, .23, 0, 0, 0, fade * fade);
  for (let i = 0; i < count; i++) {
    const a = i * 2.399, r = .23 + age * (1.1 + i % 3), size = .08 + i % 3 * .025;
    const light = Math.max(0, 1 - age / .45);
    shape28('rock', i % 4 ? color : id === 'tBurn' ? SKY28 : WHITE28,
      x + Math.cos(a) * r, Math.max(.04, .88 + (i % 4 - 1) * .13 + age * 1.4 - age * age * 4), z + Math.sin(a) * r,
      size * light, size * .58, size * 1.4, age * 8 + i, i, a, light);
  }
  if (w !== 'targetHit') return;
  const after = 1 - age / .86;
  if (id === 'tStun') {
    const duration = Game.s.mode === 'arena' ? SK.tStun.arT : SK.tStun.t;
    const p = Game.s.p[e.b], h = HV[e.b];
    if (h && h.g.visible && p.hp > 0 && p.stun > 0 && age < duration) {
      const curl = Math.max(0, 1 - age / .15), r = .46 + .30 * curl, tx = X(h.x), tz = Z(h.y);
      const point = i => [tx + Math.cos(i * PI / 5 + curl * 1.6) * r, .71 + i * .059, tz + Math.sin(i * PI / 5 + curl * 1.6) * r];
      for (let i = 0; i < 11; i++) link28('ring', COLOR28.tStun, point(i), point(i + 1), .34, .93, i * PI / 2);
    }
  }
  if (id === 'tCurse') shape28('skull', color, x, .05, z, .48, .48, .48, -PI / 2, 0, -.2, after * .6);
  else for (let i = 0; i < 6; i++) {
    const a = i * 2.399, r = .18 + i % 3 * .16;
    if (id === 'tBurn') shape28('rock', i % 2 ? color : SKY28, x + Math.cos(a) * r, .06 + age * .31, z + Math.sin(a) * r, .067, .065, .063, age * 8, i, 0, after * .58);
    else link28('box', color, [x + Math.cos(a) * r, .044, z + Math.sin(a) * r],
      [x + Math.cos(a) * (r + .32), .044, z + Math.sin(a) * (r + .32)], .04, after * .59);
  }
  for (const [i, [sx, sy, tx, ty]] of (e.links || []).entries()) {
    const jumpAge = age - .10 - i * .17;
    if (jumpAge >= 0 && jumpAge < .28) bolt28([X(sx), 1.07, Z(sy)], [X(tx), .72, Z(ty)], 1 - jumpAge / .28, now, 4 - i);
  }
}
function sync28(s, now) {
  if (!batches28) init28();
  pieces28 = 0;
  for (const m of Object.values(batches28)) m.count = 0;
  sync34(s, now);
  for (let i = events28.length - 1; i >= 0; i--) {
    const { e, id, at, life } = events28[i], age = Math.max(0, (now - at) / 1000);
    if (age >= life) { events28.splice(i, 1); continue; }
    if (e.k === 'cs') cast28(e, id, age, now);
    else impact28(e, id, age, now);
  }
  const seen = new Set();
  for (const q of s.pr) if (q.sk !== 'dispel' && isSkill28(q.sk)) { flight28(q, now); seen.add(q.id); }
  for (const id of paths28.keys()) if (!seen.has(id)) paths28.delete(id);
  for (const [i, p] of s.p.entries()) {
    const h = HV[i];
    if (!h || !h.g.visible || p.hp <= 0) continue;
    const x = X(h.x), z = Z(h.y), top = h.top || 2.45;
    if (p.curse > 0) shape28('skull', COLOR28.tCurse, x, top + .46, z, .23, .23, .23, cam.rotation.x, cam.rotation.y, -.1);
  }
  for (const m of Object.values(batches28)) if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}
// 안티·디스펠 전용 인스턴스. 시안 28의 이펙트 한도와 별개로 그린다.
const INK34 = 0x102b41, BRONZE34 = 0x57320d, GOLD34 = 0xffcc54, MINT34 = 0x7ff5e5;
const DISPEL_TRAIL34 = .45;
const TOP_PAD34 = .14, TALL34 = 2, RADIUS34 = .92, CONTACT_Y34 = .4, DENT34 = .036, RECOVER34 = .20, REBOUND34 = .35, RAYS34 = 6;
const casts34 = Array.from({ length: SEATS }, () => ({ at: -Infinity, ended: -Infinity, qid: null }));
const hits34 = Array.from({ length: SEATS * 2 }, () => ({ at: -Infinity }));
let batches34, pose34, tint34, contactRay34, contactA34, contactB34, contactC34, contactPoint34;

function geo34(draw) {
  const positions = [], colors = [], style = [], centers = [], normals = [], tint = new T3.Color();
  const tri = (a, b, c, color, alpha = 1, cell) => {
    tint.setHex(color, T3.LinearSRGBColorSpace);
    for (const v of [a, b, c]) {
      positions.push(v[0], v[1], v[2]);
      colors.push(tint.r, tint.g, tint.b);
      style.push(alpha, v[3] || 0);
      if (cell) {
        centers.push(...cell.center);
        normals.push(...cell.normal, cell.index);
      }
    }
  };
  const quad = (a, b, c, d, color, alpha, cell) => {
    tri(a, b, c, color, alpha, cell); tri(a, c, d, color, alpha, cell);
  };
  draw(tri, quad);
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T3.Float32BufferAttribute(colors, 3));
  g.setAttribute('fxStyle', new T3.Float32BufferAttribute(style, 2));
  if (centers.length) {
    g.setAttribute('cellCenter', new T3.Float32BufferAttribute(centers, 3));
    g.setAttribute('cellNormal', new T3.Float32BufferAttribute(normals, 4));
  }
  return g;
}
function stripGeo34() {   // 디스펠이 지나는 길: 무늬 없는 옅은 띠. 맞는 너비를 알려 준다 (시안 67)
  return geo34((tri, quad) => quad([0, 0, -1], [1, 0, -1], [1, 0, 1], [0, 0, 1], 0x1c7f86, .15));
}
function waveGeo34() {
  return geo34((tri, quad) => {
    const colors = [0x093740, 0xc0fff8, 0x22b7ad, 0x12676e, 0x093740];
    const profile = (a, row) => {
      const arch = Math.max(0, 1 - a * a);
      return [-.69 * a * a + a * .13 - .66 * arch * [0, .10, .22, .49, .91, 1][row],
        .12 + arch * [.91, 1.05, 1.03, .89, .49, .42][row] + .13 * (a + 1), a];
    };
    for (let i = 0; i < 18; i++) {
      const a = i / 9 - 1, b = (i + 1) / 9 - 1;
      for (let row = 0; row < colors.length; row++) {
        quad(profile(a, row), profile(b, row), profile(b, row + 1), profile(a, row + 1), colors[row]);
      }
    }
  });
}
function shellGeo34() {
  return geo34((tri, quad) => {
    const sides = 6, rows = 4, last = rows * 3 + 1;
    const offsets = [[0, 2], [.5, 1], [.5, -1], [0, -2], [-.5, -1], [-.5, 1]];
    const base = -.91, peak = .87, low = Math.sin(base), high = Math.sin(peak);
    // Staggered hexagons share edges. At the poles their outer edges meet a flat hexagonal cap.
    const point = (col, level) => {
      const a = col * 2 * PI / sides;
      const u = Math.min(1, Math.max(0, (level - 1) / (last - 2)));
      const lat = base + (peak - base) * u;
      const midEdge = level === 0 || level === last;
      const r = Math.cos(lat) * (midEdge ? Math.cos(PI / sides) : 1);
      return [Math.cos(a) * r, (Math.sin(lat) - low) / (high - low), Math.sin(a) * r];
    };
    let n = 0;
    const panel = (corners, normal) => {
      const center = corners.reduce((c, v) => c.map((x, i) => x + v[i] / 6), [0, 0, 0]);
      const len = Math.hypot(...normal);
      const cell = { center, normal: normal.map(x => x / len), index: n++ };
      const inset = f => corners.map(v => v.map((x, i) => center[i] + (x - center[i]) * f));
      const outer = inset(.955), inner = inset(.895);
      for (let k = 0; k < 6; k++) {
        const j = (k + 1) % 6;
        quad(corners[k], corners[j], outer[j], outer[k], BRONZE34, .87, cell);
        quad(outer[k], outer[j], inner[j], inner[k], k >= 4 ? 0xffe497 : GOLD34, .94, cell);
        tri(inner[k].concat(1), inner[j].concat(1), center.concat(1), 0x7ff09a, .17, cell);
      }
    };
    for (let row = 0; row < rows; row++) for (let col = 0; col < sides; col++) {
      const x = col + (row % 2) * .5, y = 2 + row * 3, a = x * 2 * PI / sides;
      const lat = base + (peak - base) * (y - 1) / (last - 2);
      panel(offsets.map(([dx, dy]) => point(x + dx, y + dy)), [Math.cos(a) * Math.cos(lat), Math.sin(lat), Math.sin(a) * Math.cos(lat)]);
    }
    panel(Array.from({ length: sides }, (_, i) => point(i + .5, 1)), [0, -1, 0]);
    panel(Array.from({ length: sides }, (_, i) => point(-i, last - 1)), [0, 1, 0]);
  });
}
function reboundGeo34() {
  return geo34((tri, quad) => {
    const edges = [-1, -.64, .64, 1], colors = [BRONZE34, 0xffffff, BRONZE34];
    const point = (t, edge, plane) => {
      const width = Math.sin(PI * t) ** .72 * edge, bend = .66 * t * t;
      return plane ? [t, bend + width, 0] : [t, bend, width];
    };
    for (let plane = 0; plane < 2; plane++) {
      for (let i = 0; i < 6; i++) {
        const a = i / 6, b = (i + 1) / 6;
        for (let j = 0; j < colors.length; j++) {
          quad(point(a, edges[j], plane), point(b, edges[j], plane),
            point(b, edges[j + 1], plane), point(a, edges[j + 1], plane), colors[j]);
        }
      }
    }
  });
}
function ringGeo34() {
  return geo34((tri, quad) => {
    const widths = [.73, .79, .87, .94, 1], colors = [0x424242, 0xffffff, 0xd7b365, 0x424242];
    const point = (i, r) => {
      const t = i / 40, a = t * 2 * PI;
      return [Math.sin(a) * r, 0, -Math.cos(a) * r, t];
    };
    for (let i = 0; i < 40; i++) for (let j = 0; j < colors.length; j++) {
      quad(point(i, widths[j]), point(i+1, widths[j]), point(i+1, widths[j+1]), point(i, widths[j+1]), colors[j]);
    }
  });
}
function shardGeo34() {
  return geo34((tri, quad) => {
    const corners = [[-.76,.62],[.73,1],[.52,-.18],[-.48,-1],[-.68,-.3]];
    const point = (i, f) => [corners[i][0] * f, corners[i][1] * f, .12 * (1 - f)];
    for (let i = 0; i < corners.length; i++) {
      const j = (i + 1) % corners.length;
      quad(point(i, 1), point(j, 1), point(j, .80), point(i, .80), 0x424242);
      quad(point(i, .80), point(j, .80), point(j, .63), point(i, .63), 0xffffff);
      tri(point(i, .63), point(j, .63), [0, 0, .12], i < 2 ? 0xffffff : 0xb2b2b2);
    }
  });
}
function flatMat34() {
  const material = surface27(0xffffff, 1);
  material.vertexColors = true; material.fog = false;
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 fxStyle, fxInstance;\nvarying vec4 vFx34;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFx34 = vec4(fxStyle, fxInstance);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vFx34;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vFx34.y > vFx34.w) discard;
        if (vFx34.w < .999 && vFx34.y > vFx34.w - .005) diffuseColor.rgb *= .35;
        diffuseColor.a *= vFx34.x * vFx34.z;`);
    LAND89(shader);
  };
  return material;
}
function guardMat34(side) {
  const m = new T3.MeshBasicMaterial({ side, transparent: true, depthWrite: false, vertexColors: true, fog: false });
  m.onBeforeCompile = shader => {
    LAND89(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 cellCenter;
        attribute vec4 cellNormal, fxGuard, fxContact;
        attribute vec2 fxStyle;
        varying vec4 vGuard, vContact;
        varying vec2 vGlass;
        vec3 spinCell(vec3 p, vec3 axis, float angle) {
          return p * cos(angle) + cross(axis, p) * sin(angle) + axis * dot(axis, p) * (1. - cos(angle));
        }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float age = fxGuard.y, pulse = fxGuard.z, broken = fxGuard.w;
        vec3 center = cellCenter, panelNormal = cellNormal.xyz;
        vec2 facing = fxContact.xy;
        vec3 contact = vec3(facing.x * fxContact.z, ${CONTACT_Y34}, facing.y * fxContact.z);
        vContact = vec4((position - contact) * vec3(1., 2.7, 1.), pulse);
        float alpha = fxGuard.x, gold = 0., green = 0.;
        if (broken >= 0.) {
          float seed = .5 + .5 * sin(cellNormal.w * 2.399);
          float distanceToHit = length(panelNormal - vec3(facing.x, .18, facing.y));
          float delay = distanceToHit * .026;
          gold = step(delay, broken) * (1. - smoothstep(delay, delay + .060, broken));
          float fall = max(0., broken - .08);
          vec3 axis = normalize(vec3(.47 + seed, .38 + panelNormal.z, panelNormal.x - .61));
          float angle = fall * (4.7 + seed * 5.9) * (seed < .5 ? -1. : 1.);
          center.xz += fall * (panelNormal.xz * (.51 + .63 * seed) - facing * (1.58 + 1.2 * seed));
          center.y = max(min(.045, center.y), center.y + fall * (.46 + .68 * seed) - fall * fall * 3.05);
          transformed = center + spinCell(position - cellCenter, axis, angle) * (1. - min(.14, fall * .23));
          panelNormal = spinCell(panelNormal, axis, angle);
          alpha *= 1. - smoothstep(.36, .75, broken);
        } else {
          float open = smoothstep(0., .10, age - cellCenter.y * .25);
          float sweep = mod(age - .35, 3.6) * .72 - .16;
          gold = (.15 * (1. - smoothstep(.03, .16, abs(center.y - sweep)))) * step(.35, age);
          if (pulse >= 0.) {
            green = (1. - step(.5, abs(cellNormal.w - fxContact.w))) * (1. - smoothstep(.027, .06, pulse));
            float recover = max(0., 1. - pulse / ${RECOVER34.toFixed(2)});
            float dent = ${DENT34} * fxContact.z * recover * recover * (1. - smoothstep(0., .62, length(vContact.xyz)));
            transformed.xz -= facing * dent;
          }
          alpha *= max(open, green);
        }
        vec3 scale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec3 worldNormal = normalize(mat3(instanceMatrix) * (panelNormal / (scale * scale)));
        vec3 worldCenter = (instanceMatrix * vec4(center, 1.)).xyz;
        float edge = 1. - abs(dot(worldNormal, normalize(cameraPosition - worldCenter)));
        #ifdef FLIP_SIDED
          alpha *= broken >= 0. ? .75 : .31;
        #endif
        vGuard = vec4(alpha, edge, gold, green);
        vGlass = fxStyle;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vGuard, vContact;\nvarying vec2 vGlass;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float glass = vGlass.y;
        float gold = vGuard.z, green = vGuard.w;
        diffuseColor.rgb *= mix(1., .78, vGuard.y * glass);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .94, .55), gold * .87);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.91, 1., .67), green * .96);
        float panelAlpha = vGlass.x + glass * (.065 * vGuard.y + .33 * gold + .68 * green);
        float pulse = vContact.w;
        if (pulse >= 0. && pulse < .27) {
          float r = .045 + 1.66 * pulse;
          float d = abs(length(vContact.xyz) - r);
          float rim = (1. - smoothstep(.023, .041, d)) * (1. - smoothstep(.10, .27, pulse));
          vec3 ripple = mix(vec3(.26, .12, .035), vec3(1., .78, .26), 1. - smoothstep(.011, .023, d));
          diffuseColor.rgb = mix(diffuseColor.rgb, ripple, rim);
          panelAlpha = max(panelAlpha, .94 * rim);
        }
        diffuseColor.a *= vGuard.x * min(1., panelAlpha);`);
  };
  return m;
}
function init34() {
  pose34 = new T3.Object3D(); tint34 = new T3.Color();
  contactRay34 = new T3.Ray(); contactRay34.origin.y = CONTACT_Y34;
  contactA34 = new T3.Vector3(); contactB34 = new T3.Vector3(); contactC34 = new T3.Vector3(); contactPoint34 = new T3.Vector3();
  const material = flatMat34(), shell = shellGeo34();
  // 보호막 물결은 셰이더에서, 두 영웅의 반사 빛줄기는 한 배치에서 그린다.
  const specs = [
    ['strip', stripGeo34(), material, 2], ['ring', ringGeo34(), material, 6],
    ['rear', shell, guardMat34(T3.BackSide), 4], ['guard', shell, guardMat34(T3.FrontSide), 4],
    ['wave', waveGeo34(), material, 2],
    ['shard', shardGeo34(), material, 26],   // 2 × (10 stripped + 3 fade)
    ['rebound', reboundGeo34(), material, 2 * RAYS34]
  ];
  shell.setAttribute('fxGuard', new T3.InstancedBufferAttribute(new Float32Array(4 * 4), 4).setUsage(T3.DynamicDrawUsage));
  shell.setAttribute('fxContact', new T3.InstancedBufferAttribute(new Float32Array(4 * 4), 4).setUsage(T3.DynamicDrawUsage));
  batches34 = {};
  let order = 1;
  for (const [key, g, mat, capacity] of specs) {
    const m = new T3.InstancedMesh(g, mat, capacity);
    m.instanceMatrix.setUsage(T3.DynamicDrawUsage);
    if (g !== shell) {
      g.setAttribute('fxInstance', new T3.InstancedBufferAttribute(new Float32Array(capacity * 2), 2).setUsage(T3.DynamicDrawUsage));
      m.setColorAt(0, tint34.setHex(0xffffff));
      m.instanceColor.setUsage(T3.DynamicDrawUsage);
    }
    m.count = 0; m.frustumCulled = false; m.renderOrder = order++;
    scene.add(m); batches34[key] = m;
  }
  batches34.rear.instanceMatrix = batches34.guard.instanceMatrix;
}
function piece34(kind, color, alpha, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, sweep = 1) {
  if (alpha <= 0) return;
  const m = batches34[kind], n = m.count++;
  pose34.position.set(x, y, z); pose34.scale.set(sx, sy, sz); pose34.rotation.set(rx, ry, rz);
  pose34.updateMatrix(); m.setMatrixAt(n, pose34.matrix);
  m.setColorAt(n, tint34.setHex(color, T3.LinearSRGBColorSpace));
  m.geometry.attributes.fxInstance.setXY(n, alpha, sweep);
}
function dome34(x, z, radius, height, alpha, age, pulse, broken, hit) {
  const m = batches34.guard, n = m.count++;
  pose34.position.set(x, 0, z); pose34.scale.set(radius, height, radius); pose34.rotation.set(0, 0, 0);
  pose34.updateMatrix(); m.setMatrixAt(n, pose34.matrix);
  m.geometry.attributes.fxGuard.setXYZW(n, alpha, age, pulse, broken);
  m.geometry.attributes.fxContact.setXYZW(n, hit.dx ?? 0, hit.dy ?? 0, hit.reach ?? 0, hit.panel ?? -1);
}

function contact34(hit) {
  // 육각 칸의 평평한 모서리까지 맞추기 위해 실제 막 삼각형과 교차시킨다.
  const { position, cellNormal } = batches34.guard.geometry.attributes;
  contactRay34.direction.set(hit.dx, 0, hit.dy);
  hit.reach = 1.05; hit.panel = -1;
  for (let i = 0; i < position.count; i += 3) {
    contactA34.fromBufferAttribute(position, i);
    contactB34.fromBufferAttribute(position, i + 1);
    contactC34.fromBufferAttribute(position, i + 2);
    if (!contactRay34.intersectTriangle(contactA34, contactB34, contactC34, false, contactPoint34)) continue;
    const reach = contactRay34.direction.dot(contactPoint34);
    if (reach < hit.reach) { hit.reach = reach; hit.panel = cellNormal.getW(i); }
  }
}

function reset34() {
  for (const cast of casts34) { cast.at = -Infinity; cast.ended = -Infinity; cast.qid = null; }
  for (const hit of hits34) hit.at = -Infinity;
  if (batches34) for (const key in batches34) batches34[key].count = 0;
  FX67.begin(0);
}
function startDispel34(e) {
  const cast = casts34[e.a], len = Math.hypot(e.dx, e.dy);
  if (!len) return;
  cast.at = performance.now(); cast.ended = -Infinity;
  cast.x = e.x; cast.y = e.y; cast.dx = e.dx / len; cast.dy = e.dy / len;
  cast.qid = null; cast.progress = 0; cast.hit = false; cast.guessed = false;
}
function endDispel34(e, now) {
  const D = SK.dispel;
  // 종료 이벤트에는 시전자 번호가 없으므로 진행 방향과 사거리 끝점으로 파동을 찾는다.
  let match = null, best = 5;
  for (const cast of casts34) {
    if (cast.ended !== -Infinity || now - cast.at > 1500 || cast.dx * e.dx + cast.dy * e.dy < .998) continue;
    const x = e.x - cast.x, y = e.y - cast.y;
    const d = cast.guessed ? 2 + Math.abs(x * cast.dy - y * cast.dx) : Math.hypot(x - cast.dx * D.rng, y - cast.dy * D.rng);
    if (d < best) { match = cast; best = d; }
  }
  if (!match) return;
  match.ended = now;
  if (match.guessed) { match.x = e.x - e.dx * D.rng; match.y = e.y - e.dy * D.rng; }
  match.endX = X(e.x); match.endZ = Z(e.y);
}
// 누가 쏜 것인가: 2대2는 상대 둘 가운데 방금 디스펠을 쓴 영웅(안티는 가까운 상대). 넷이 하는 협동에서도 늘 있는 번호를 준다
function src34(s, e, absorb) {
  if (!s.tv) return e.b ? 0 : 1; const L = foeL(s, e.b), j = absorb ? -1 : L.slice().sort((a, b) => casts34[b].at - casts34[a].at)[0];
  return j >= 0 && casts34[j].at > performance.now() - 3000 ? j : foeI(s, e.b, e);
}
function event34(e) {
  const now = performance.now();
  if (e.w === 'dispelFade') { endDispel34(e, now); return; }
  const s = Game.s, absorb = e.w === 'antiAbsorb', source = src34(s, e, absorb), gold = !absorb && !!e.gold;
  const hit = hits34[e.b + (absorb ? SEATS : 0)], h = HV[e.b];
  if (!absorb) casts34[source].hit = true;
  const x = h?.x ?? e.x, y = h?.y ?? e.y;
  hit.at = now; hit.x = X(x); hit.z = Z(y);
  hit.gold = gold; hit.stripped = !absorb && !!e.stripped;
  hit.color = gold ? GOLD34 : e.stripped ? 0x8cddff : MINT34;
  if (gold) hit.tall = h?.tall || TALL34;
  if (absorb) {
    const D = SK[e.sk], category = CATC[D?.cat];
    hit.color = ELC[D?.el ?? SKC[e.sk]?.el] ?? COLOR28[e.sk] ?? (category ? hexN(category) : 0xffb52e);
    hit.reach = 0;
  }
  if (absorb || gold) {
    // 방장과 손님 모두 주변 투사체나 시전 기록을 쓰고, 정보가 없으면 공격자 쪽으로 튕긴다.
    const cast = casts34[source], sk = gold ? 'dispel' : e.sk;
    let dx = s.p[source].x - e.x, dy = s.p[source].y - e.y, nearest = Infinity;
    if (absorb && !sk && s.mode === 'wave') {
      for (const m of s.m) if (m.hp > 0 && m.tm !== e.b) {
        const d = Math.hypot(m.x - e.x, m.y - e.y);
        if (d < nearest) { nearest = d; dx = m.x - e.x; dy = m.y - e.y; }
      }
    }
    if (gold && now - cast.at < (SK.dispel.rng / SK.dispel.v + .20) * 1000) {
      dx = -cast.dx; dy = -cast.dy;
    }
    if (sk) {
      nearest = absorb ? 2 * U : Infinity;
      for (const q of s.pr) if (q.sk === sk && q.o !== e.b && (q.vx || q.vy)) {
        const d = Math.hypot(q.x - e.x, q.y - e.y);
        if (d < nearest) { nearest = d; dx = -q.vx; dy = -q.vy; }
      }
    }
    const len = Math.hypot(dx, dy);
    hit.dx = len ? dx / len : 1; hit.dy = len ? dy / len : 0;
  }
}
function rebound34(hit, x, z, radius, height, pulse) {
  const t = pulse / REBOUND34, alpha = 1 - Math.max(0, (t - .16) / .84) ** 1.05;
  const recover = Math.max(0, 1 - pulse / RECOVER34);
  const reach = radius * hit.reach * (1 - DENT34 * recover * recover);
  const x0 = x + hit.dx * reach, y0 = height * CONTACT_Y34, z0 = z + hit.dy * reach;
  const angle = Math.atan2(hit.dy, hit.dx);
  for (let i = 0; i < RAYS34; i++) {
    const lane = 2 * i / (RAYS34 - 1) - 1, a = angle + lane * (.31 + .30 * t);
    const distance = (1.30 + .18 * (i % 3)) * t * (1.52 - .52 * t);
    const rise = ((i * 5) % RAYS34) * .145 - .12;
    const length = (.56 + .08 * (i % 3)) * (1 - .42 * t), width = .095 * (1 - .48 * t);
    piece34('rebound', hit.color, alpha, x0 + Math.cos(a) * distance, y0 + rise * t * (.55 + .45 * t),
      z0 + Math.sin(a) * distance, length, width, width, 0, -a, rise * (.35 + .52 * t));
  }
}
function anti34(p, h, hit, now) {
  if (!h) return;
  const active = h.g.visible && p.hp > 0 && p.anti > 0, tall = h.tall || TALL34;
  h.antiBadge.hidden = !active;
  if (!active) return;
  const x = X(h.x), z = Z(h.y), full = Game.s.bo ? CFG.boss.antiT : SK.anti.t, left = Math.min(1, p.anti / full);
  const age = Math.max(0, full - p.anti);
  const sinceHit = Math.max(0, (now - hit.at) / 1000), pulse = sinceHit < REBOUND34 ? sinceHit : -1;
  const radius = RADIUS34, height = tall + TOP_PAD34, ring = radius * .86;
  const blink = p.anti > 3 || Game.s.bo ? 1 : .33 + .67 * (.5 + .5 * Math.cos((3 - p.anti) * 2 * PI * 2.5));
  h.antiBadge.style.opacity = blink;
  if (pulse >= 0 && !hit.reach) contact34(hit);
  piece34('ring', GOLD34, blink, x, .137, z, ring, 1, ring, 0, 0, 0, left);
  dome34(x, z, radius, height, blink, age, pulse, -1, hit);
  if (pulse >= 0) rebound34(hit, x, z, radius, height, pulse);
}
function wave34(i, x, z, dx, dy, distance, guessed) {   // 칼날 (fx67.js의 모델, 못 받았으면 예전 모양)
  if (FX67.on) return FX67.draw(i, x, z, dx, dy, distance);
  piece34('wave', 0xffffff, 1, x, .10, z, guessed ? 1 : Math.min(1, .26 + distance), 1, SK.dispel.w / (2 * U), 0, Math.atan2(-dy, dx));
}
function syncDispel34(s, now) {
  const D = SK.dispel, duration = D.rng / D.v;
  FX67.begin(now);
  for (const cast of casts34) cast.live = false;
  for (const q of s.pr) {
    if (q.sk !== 'dispel') continue;
    const cast = casts34[q.o], speed = Math.hypot(q.vx, q.vy);
    if (!speed || (cast.qid === q.id && cast.ended !== -Infinity)) continue;
    const dx = q.vx / speed, dy = q.vy / speed;
    if (cast.qid !== q.id) {
      const known = cast.qid === null && cast.ended === -Infinity && now - cast.at < 1000;
      // 시전 이벤트가 없는 손님 스냅샷에는 수명이 없으므로 시전자 위치에서 시작점을 추정한다.
      const origin = known ? cast : s.p[q.o];
      const along = (q.x - origin.x) * dx + (q.y - origin.y) * dy;
      const d = Math.max(0, Math.min(D.rng, q.life === undefined ? along : D.rng - q.life * D.v));
      if (!known) {
        cast.at = now - 1000 * d / D.v; cast.ended = -Infinity;
        cast.progress = 0;
        // 손님은 스냅샷을 받은 뒤 이벤트를 처리하므로 방금 수신한 명중을 보존한다.
        cast.hit = (s.tv ? foeL(s, q.o) : [q.o ? 0 : 1]).some(j => now - hits34[j].at < 100);
      }
      cast.guessed = !known && q.life === undefined;
      cast.x = q.x - dx * d; cast.y = q.y - dy * d;
      cast.dx = dx; cast.dy = dy; cast.qid = q.id;
    }
    const t = q.at === undefined ? 0 : Math.max(0, Math.min(.08, (now - q.at) / 1000));
    const d = (q.x - cast.x) * dx + (q.y - cast.y) * dy + D.v * t;
    cast.progress = Math.min(D.rng, Math.max(cast.progress, d));
    cast.live = cast.progress < D.rng && now - cast.at < (duration + .12) * 1000 && !s.over;
  }
  for (const cast of casts34) {
    const age = Math.max(0, (now - cast.at) / 1000);
    const tail = cast.ended === -Infinity ? (cast.live ? 0 : Math.max(0, age - duration)) : Math.max(0, (now - cast.ended) / 1000);
    if (tail >= DISPEL_TRAIL34) continue;
    const x = X(cast.x), z = Z(cast.y), yaw = Math.atan2(-cast.dy, cast.dx);
    piece34('strip', 0xffffff, (1 - tail / DISPEL_TRAIL34) ** 1.1, x, .111, z, D.rng / U, 1, D.w / (2 * U), 0, yaw);
    if (cast.ended === -Infinity && (cast.live || (cast.qid === null && age < duration))) {
      const d = (cast.qid === null ? Math.min(D.rng, age * D.v) : cast.progress) / U;
      wave34(casts34.indexOf(cast), x + cast.dx * d, z + cast.dy * d, cast.dx, cast.dy, d, cast.guessed);
    } else if (cast.ended !== -Infinity && !cast.hit && tail < .22) {
      const f = 1 - tail / .22;
      for (let i = -1; i <= 1; i++) {
        const side = i * (.34 + tail * 2), forward = tail * (2 - Math.abs(i));
        piece34('shard', MINT34, f, cast.endX + cast.dx * forward - cast.dy * side, .20 + f * .16,
          cast.endZ + cast.dy * forward + cast.dx * side, .12 * f, .16 * f, .12, -.48, yaw, i + tail * 8);
      }
    }
  }
}
function hit34(hit, now) {
  const age = Math.max(0, (now - hit.at) / 1000);
  if (hit.gold) {
    if (age >= .75) return;
    const radius = RADIUS34;
    dome34(hit.x, hit.z, radius, hit.tall + TOP_PAD34, 1, 0, -1, age, hit);
    if (age >= .08 && age < .38) {
      const t = (age - .08) / .30, r = radius * (.62 + t * .99);
      piece34('ring', GOLD34, .82 * (1 - t) ** 1.3, hit.x, .146, hit.z, r, 1, r);
    }
    return;
  }
  const t = age / (hit.stripped ? .51 : .32);
  if (t >= 1) return;
  const r = hit.stripped ? .67 + t * 1.7 : .35 + t * .72;
  piece34('ring', hit.color, (1 - t) ** 1.4, hit.x, .144, hit.z, r, 1, r);
  if (!hit.stripped) {
    const ripple = .26 + t * .55;
    piece34('ring', hit.color, (1 - t) * .48, hit.x, .149, hit.z, ripple, 1, ripple);
    return;
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 2.399, r = .58 + age * (2 + i % 4 * .46);
    const size = (.15 + i % 3 * .034) * (1 - t * .77);
    const y = Math.max(.11, .58 + i % 4 * .15 + age * (1.25 + i % 3 * .37) - age * age * 4);
    piece34('shard', hit.color, 1 - t * t, hit.x + Math.cos(a) * r, y, hit.z + Math.sin(a) * r,
      size, size * 1.48, size, .4 + age * 7 + i, a + age * 5, a + age * 8);
  }
}
function sync34(s, now) {
  if (!batches34) init34();
  for (const key in batches34) batches34[key].count = 0;
  for (let i = 0; i < s.p.length; i++) anti34(s.p[i], HV[i], hits34[i + SEATS], now);
  syncDispel34(s, now);
  for (let i = 0; i < SEATS; i++) hit34(hits34[i], now);
  batches34.rear.count = batches34.guard.count;
  for (const key in batches34) {
    const m = batches34[key];
    if (!m.count || key === 'rear') continue;
    m.instanceMatrix.needsUpdate = true;
    const attrs = m.geometry.attributes;
    if (key === 'guard') {
      attrs.fxGuard.needsUpdate = true; attrs.fxContact.needsUpdate = true;
    } else {
      m.instanceColor.needsUpdate = true; attrs.fxInstance.needsUpdate = true;
    }
  }
}

const isDrZ = z => /^d[A-Z]/.test(z.k);   // 큰 용의 예고
function syncZones(s, now, dt) {
  const seen = new Set();
  for (const z of s.zn) {
    if (z.o === Game.s.nt || isDrZ(z) || /^[mlwc][A-Z]/.test(z.k)) continue;   // 보스의 예고는 boss.js, 큰 용은 dragon.js
    const mint = z.k === 'slam' || (z.k === 'arc' && Math.abs(z.t0 - SK.smash.wind) < .001);
    const left = z.at ? z.t - (now - z.at) / 1000 : z.t, k = Math.max(0, Math.min(1, 1 - left / z.t0)), c = mint ? MINT27 : z.k === 'echo' ? 0x8fd0ff : ELC[z.el] || 0xff3b30;
    let v = ZV.get(z.id);
    if (!v) {
      const g = new T3.Group();
      if (z.k === 'line') {
        const base = new T3.Mesh(G.plane, fmat(0xff3b30, .25)), fill = new T3.Mesh(G.plane, fmat(c, .45));
        for (const m of [base, fill]) { m.rotation.x = -PI / 2; g.add(m); }
        base.scale.set(z.r / U, z.w / U, 1); base.position.x = z.r / U / 2;
        g.position.set(X(z.x), .07, Z(z.y)); g.rotation.y = Math.atan2(-z.dy, z.dx); v = { g, fill, len: z.r / U };
      } else if (z.k === 'arc') {
        const ang = z.ang || (mint ? SK.smash.ang : 0);
        const sg = ang ? (G['sec' + ang] || (G['sec' + ang] = new T3.CircleGeometry(1, 20, -ang, ang * 2))) : G.sector;
        const base = new T3.Mesh(sg, fmat(mint ? c : 0xff3b30, .25)), fill = new T3.Mesh(sg, fmat(c, .45));
        for (const m of [base, fill]) { m.rotation.x = -PI / 2; g.add(m); }
        base.scale.setScalar(z.r / U); fill.position.y = .01;
        g.position.set(X(z.x), .07, Z(z.y)); g.rotation.y = Math.atan2(-z.dy, z.dx); v = { g, fill, r: z.r / U };
      } else {
        const base = new T3.Mesh(G.disc, fmat(mint ? c : 0xff3b30, .2)), edge = new T3.Mesh(G.ring, fmat(mint ? c : 0xff3b30, .8)), fill = new T3.Mesh(G.disc, fmat(c, .35));
        for (const m of [base, edge, fill]) { m.rotation.x = -PI / 2; g.add(m); }
        base.scale.setScalar(z.r / U); edge.scale.setScalar(z.r / U); fill.position.y = .01;
        g.position.set(X(z.x), .07, Z(z.y)); v = { g, fill, edge, r: z.r / U };
      }
      scene.add(g); ZV.set(z.id, v);
    }
    seen.add(z.id);
    if (z.k === 'line') { v.fill.scale.set(v.len * k, z.w / U, 1); v.fill.position.x = v.len * k / 2; }
    else { v.fill.scale.setScalar(Math.max(.01, v.r * k)); if (v.edge) v.edge.material.opacity = .5 + .4 * Math.sin(now / 50); }
    if (z.k === 'met' && left < .5) {
      if (!v.met) { v.met = Set104.make('meteor') || mesh(G.meteor, mat(0x5a3020, { emissive: 0xff5a2a, emissiveIntensity: .8 })); scene.add(v.met); }
      const h = Math.max(0, left) / .5; v.met.position.set(X(z.x) - h * 3, .6 + h * 11, Z(z.y)); (v.met.userData.rock || v.met).rotation.x += dt * 6;
      if (rnd() < .8) emit(v.met.position.x, v.met.position.y, v.met.position.z, 'fire', 1, .5, 0);
    }
  }
  for (const [id, v] of ZV) if (!seen.has(id)) { scene.remove(v.g); if (v.met) scene.remove(v.met); ZV.delete(id); }
}

// ---- 판정 결과(이벤트)를 화면 효과로 ----
// 손맛(feel.js)이 흔들림 세기·소리·타격감을 덧붙인다 (그 전 흔들림 값과 띄운 숫자 개수를 넘겨 준다)
function onEv(e) {
  const sh0 = shake, nf = floats.length;
  onEvFx(e);
  if (Game.s && rd) { faceEv(e); heroAnimEv(e); feelEv(e, sh0, nf); roundEv(e); supEv(e); Map89.ev(e); Lake111.ev(e); Chief.ev(e); Exped.ev(e); DarkE.ev(e); OuterE.ev(e); HydraE.ev(e); CritE.ev(e); SpiritE.ev(e); MorphE.ev(e), AvE.ev(e); ItemE.ev(e); ShopE.ev(e); BossFx.ev(e); DragonFx.ev(e); }   // roundEv: 아레나 금 간 땅 (round.js)
}
function onEvFx(e) {
  const s = Game.s; if (!s || !rd) return;
  const me = Game.me; if (crowd79(e)) return;   // 떼가 한꺼번에 맞을 때 빛이 겹치지 않게 (fx79.js)
  switch (e.k) {
    case 'atk': {
      const h = heroAt(e.b), el = ELS[e.el];
      if (e.c) float(h.x, h.y, NH(e.d) + '!', 'cr crit' + (e.b === me ? ' me' : ''), '', 2.8);   // 크리티컬
      else if (e.burn) float(h.x, h.y, NH(e.d), 'burn');
      else if (e.mb) { if (e.d > 1) float(h.x, h.y, NH(e.d), 'burn'); }   // 떼가 문 것을 모은 값
      else if (e.e === 1) float(h.x, h.y, NH(e.d), 'eff', '효과적!');
      else if (e.e === -1) float(h.x, h.y, NH(e.d), 'res', '저항');
      else if (!(s.mode === 'wave' && e.d <= 2)) float(h.x, h.y, NH(e.d), e.b === me ? 'hurt' : '');   // 떼가 살짝 문 것은 숫자를 띄우지 않는다
      if (!e.burn && !e.skillFx) { if (el) emit(X(h.x), 1, Z(h.y), el, 6, 3, 2); stars(X(h.x), 1.1, Z(h.y), 4, [el ? ELC[el] : 0xffffff, 0xffffff], 3, 2, .4); }
      break;
    }
    case 'lv': { const h = heroAt(e.b); float(h.x, h.y, '레벨 업! Lv ' + e.lv, 'gold', '', 3.2); ringFx(X(h.x), Z(h.y), 2, 0xffd166, .5); pillar(X(h.x), Z(h.y), 0xffd166, .9, .6); stars(X(h.x), .8, Z(h.y), 14, [0xffd166, 0xffffff], 3, 5, .5); emit(X(h.x), .3, Z(h.y), 'light', 12, 2, 4); if (e.b === me) Game.lvFlash = 1.2; break; }
    case 'mk': mk79(e); emit(X(e.x), .5, Z(e.y), 'plain', 8, 3, 3, teamCol(e.tm, 1)); burst(X(e.x), .7, Z(e.y), teamCol(e.tm, 1), 1.8, .2); stars(X(e.x), .7, Z(e.y), 6, [teamCol(e.tm, 1), 0xffffff], 3.5, 3, .45); break;   // 경험치 글자는 띄우지 않는다 (아래 경험치 줄로 본다)
    case 'sw': {
      if (e.autoKind || s.p[e.a] && s.p[e.a].mf > 0) break;
      const h = heroAt(e.a), x1 = X(h.x), z1 = Z(h.y), x2 = X(e.tx), z2 = Z(e.ty), face = Math.atan2(x2 - x1, z2 - z1);
      if (HV[e.a]) HV[e.a].swing = .15;
      if (s.mode !== 'wave' || !buSt(s.p[e.a])) slashFx(x1, z1, face, .4, (s.tv ? mySide(e.a) : e.a === 0) ? 0x9cc4ff : 0xffb0b8, .7);   // 웨이브는 atk.js가 넓게 그린다
      break;
    }
    case 'tw': { const tv = TV.find(t => t.x === e.x && t.y === e.y); beam(X(e.x), tv ? tv.top : 4.1, Z(e.y), X(e.tx), .9, Z(e.ty), s.tv ? teamCol(e.tm, 1) : TEAMC[e.tm], .16, .22); emit(X(e.tx), .8, Z(e.ty), 'plain', 5, 2, 2, s.tv ? teamCol(e.tm, 1) : TEAMC[e.tm]); break; }
    case 'sh': beam(X(e.x), .9, Z(e.y), X(e.tx), .7, Z(e.ty), e.tm ? 0xffc4ca : 0xbcd6ff, .05, .1); break;
    case 'td': towerHurt44(e); break;
    case 'dm': if (e.b === me) float(e.x, e.y, NH(e.d) + (e.c ? '!' : ''), e.c ? 'cr crit' : e.d >= 20 ? 'cr' : 'hit', '', s.bo && Math.hypot(e.x - W / 2, e.y - H / 2) < 1 ? 3.8 : 1.6); break;   // 내가 몬스터에게 준 피해
    case 'tx': emit(X(e.x), 2, Z(e.y), 'plain', 30, 4, 3, 0xbfb6a6); shake = Math.max(shake, .6); if (!e.n) flashText(mySide(e.tm) || s.co ? '우리 타워가 부서졌어요' : '상대 타워 파괴!', mySide(e.tm) || s.co ? '#ff8a8a' : '#7be38f', s.co ? '' : mySide(e.tm) ? '다음 타워를 지켜요' : '다음 타워로!'); break;
    case 'cp': emit(X(e.x), .6, Z(e.y), 'plain', e.b ? 24 : 10, 2, 2, e.b ? 0xffd84a : 0x8fdc5a); break;
    case 'boom': if (e.el < 0) { if (e.autoKind === BASIC_SOUL && e.a >= 0) Fx91.back(e); const c = e.autoKind === BASIC_SOUL ? 0x8ff0dc : e.autoKind === BASIC_ARROW || e.autoKind === BASIC_FEATHER ? 0xffd280 : e.autoKind === BASIC_BOLT ? 0xd79bff : 0xe8dcff; emit(X(e.x), 1, Z(e.y), 'plain', 5, 1.5, 1, c); stars(X(e.x), 1, Z(e.y), 3, c, 2.5, 1.5, .35); } else { impact(X(e.x), Z(e.y), e.big ? 1.1 : .7, ELS[e.el], 0); burst(X(e.x), 1, Z(e.y), ELC[ELS[e.el]], e.big ? 2.6 : 1.8, .2); stars(X(e.x), 1, Z(e.y), 6, [ELC[ELS[e.el]], 0xffffff], 4, 2.5, .45); } break;
    case 'hm': emit(X(e.x), .7, Z(e.y), ELS[e.el] || 'plain', 5, 2, 2); stars(X(e.x), .9, Z(e.y), 3, [ELC[ELS[e.el]] || 0xffffff, 0xffffff], 2.5, 2, .38); if (e.w && performance.now() - affAt > 400) { affAt = performance.now(); float(e.x, e.y, e.w > 0 ? '효과 좋음!' : '효과 약함', e.w > 0 ? 'eff' : 'xp'); } break;
    case 'clash': {   // 탄끼리 부딪힘: 비기면 하얀 불꽃 '상쇄', 상성으로 이기면 이긴 속성 색 '상성 승리'
      const x = X(e.x), z = Z(e.y);
      if (e.w < 0) { emit(x, 1.1, z, 'plain', 10, 3, 2, 0xffffff); ringFx(x, z, .9, 0xffffff, .25); float(e.x, e.y, '상쇄', 'res'); }
      else { impact(x, z, .6, ELS[e.el], 0); float(e.x, e.y, '상성 승리', 'eff'); }
      break;
    }
    case 'zap': arcTo(X(e.x), Z(e.y), X(e.tx), Z(e.ty)); break;
    case 'pfu': Past81.use(e); break;
    case 'dg': { const h = heroAt(e.b); if (e.pf) Past81.perf(e); else { float(h.x, h.y, '회피', 'res'); ringFx(X(h.x), Z(h.y), 1.4, 0xcfeaff, .3); } break; }
    case 'blk': { const h = heroAt(e.b); ringFx(X(h.x), Z(h.y), 1.6, 0xffffff, .3); emit(X(h.x), 1.1, Z(h.y), 'plain', 6, 3, 2, 0xffffff); float(h.x, h.y, e.sh ? '보호막' : '막음', 'res'); break; }
    case 'cx': float(e.x, e.y, '끊음!', 'eff', '', 2.4); break;   // 기절로 몬스터의 바닥 예고를 끊음
    case 'mob': case 'mks': sx79(e); break;
    case 'wv': if (e.big === 4) { flashText('웨이브 ' + e.w + ' · 쓸어버려요!', '#ffc53d', '전에 만난 몬스터가 약해져서 떼로 몰려와요'); break; } flashText('웨이브 ' + e.w + (e.w === WAVE_N ? ' (마지막)' : ''), e.big > 1 ? '#d08cff' : e.big ? '#ffb347' : '#fff', (e.els || []).map(k => ELI[ELS[k]] + ' ' + ELN[ELS[k]]).join(' · ') + ' 몬스터' + (e.big === 3 ? ' · 큰 용 등장!' : e.big === 2 ? ' · 보스 등장!' : e.big ? ' · 정예 등장' : '') + (e.g ? ' · ' + e.g.map(k => GATE_N[k]).join('·') + '쪽 문에서 와요' : '')); break;
    case 'wc': flashText('웨이브 ' + e.w + ' 막음', '#7be38f', e.w < WAVE_N ? e.w % CFG.wave.camp.every ? '잠깐 쉬어요 · ' + (CFG.wave.camp.every - e.w % CFG.wave.camp.every) + '웨이브 더 막으면 강화 타임' : '강화 타임이에요' : ''); break;
    case 'die': if (s.tv) { if (e.b !== me) flashText(palName(e.b) + (mySide(e.b) ? josa(palName(e.b), '이', '가') + ' 쓰러졌어요' : ' 쓰러뜨림!'), mySide(e.b) ? '#ffb08a' : '#8dffad', mySide(e.b) ? e.t + '초 동안 혼자 버텨요' : e.t + '초 안에 남은 한 명도 쓰러뜨리면 이겨요'); break; }   // 나는 화면 가운데 안내 (duo.js tvFrame)
      if (e.b === undefined || e.b === me) flashText('쓰러짐', '#ff7b7b', e.t + '초 뒤 타워 앞에서 다시 일어나요' + (e.b !== undefined && CFG.wave.co.rev ? ' · 친구가 옆에 서면 바로' : '')); else flashText(palName(e.b, '이') + ' 쓰러졌어요', '#ffb08a', CFG.wave.co.rev ? '옆에 ' + CFG.wave.co.rev + '초 서 있으면 일어나요' : e.t + '초 뒤 다시 일어나요'); break;
    case 'rev': { const h = heroAt(e.b); ringFx(X(h.x), Z(h.y), 2.4, 0x8dffad, .6); pillar(X(h.x), Z(h.y), 0x8dffad, .9, .6); stars(X(h.x), .8, Z(h.y), 14, [0x8dffad, 0xffffff], 3, 5, .5); flashText(e.b === me ? palName(e.a, '이') + ' 살려 줬어요!' : e.a === me || s.p.length < 3 ? '친구를 살렸어요!' : palName(e.b, '이') + ' 일어났어요', '#8dffad'); break; }
    case 'aw': duoAway(e); break;   // 친구가 끊김 · 돌아옴 · 나감 (duo.js)
    case 'rs': { const h = heroAt(e.b || 0); ringFx(X(h.x), Z(h.y), 2, 0xffe070, .5); emit(X(h.x), .3, Z(h.y), 'light', 16, 2, 4); break; }
    case 'cs': castFx(e); Fx80.cast(e); break;
    case 'fs': Fx80.fused(e); break;   // 스킬 융합
    case 'zb': zoneFx(e); break;
    case 'so': { const h = heroAt(e.b), el = ELS[e.el]; impact(X(h.x), Z(h.y), 1.6, el, 1); ringFx(X(h.x), Z(h.y), 2.4, ELC[el], .6); if (e.b === me) flashText(ELN[el] + ' 속성!', hex(ELC[el]), '모든 공격에 ' + ELN[el] + ' 효과가 실려요'); break; }
    case 'hook': { const hh = heroAt(e.a); beam(X(hh.x), 1.1, Z(hh.y), X(e.x), 1, Z(e.y), 0xc9d1d9, .06, .25); emit(X(e.x), 1, Z(e.y), 'plain', 6, 1.5, 1, 0xc9d1d9); break; }
    case 'wh': { const hh = heroAt(e.a); beam(X(e.x), 1, Z(e.y), X(hh.x), 1.2, Z(hh.y), 0x9fffd0, .05, .3); emit(X(hh.x), 1.2, Z(hh.y), 'plain', 4, 1, 1.5, 0x9fffd0); break; }
    case 'frz': spikes(X(e.x), Z(e.y), .7, ICE(), 6, .8, G.crystal, 1); float(e.x, e.y, '빙결', 'eff'); break;
    case 'au': { const h = heroAt(e.b), c = e.big ? 0xffb03a : 0xffe9a0; ringFx(X(h.x), Z(h.y), e.big ? 2.6 : 1.9, c, .6); stars(X(h.x), .8, Z(h.y), e.big ? 16 : 9, [c, 0xffffff], 3, 4, .5); if (e.b === me) flashText(e.big ? '강한 오라!' : '오라 획득!', '#ffd166', pkCount(Game.s.p[e.b]) > 1 ? '먼저 온 카드를 고르면 오라 카드가 나와요' : '카드 3장 중 1장을 고르세요'); break; }
    case 'pk': if (e.b === me) { const h = heroAt(e.b); float(h.x, h.y, (e.auto ? '(자동) ' : '') + '+ ' + e.n, 'gold', '', 3.4); } break;
    case 'sx': sxFx(e); break;
    case 'mb': aimMana(e); break;
  }
}
// 새 스킬 사건 (시안 16): 되감기·자리 바꾸기·봉인·얼음·흡수·튕김·갈라짐
function sxFx(e) {
  if (e.w === 'fu') return Fx80.hit(e);
  if (e.w === 'ev3') return Fx115.hit(e);
  if (e.w === 'ev4') return Fx130.hit(e);
  if (e.w === 'ev') return Fx86.hit(e);
  if (Tow.sx(e) || SumFx.sx(e)) return;
  if (eventFx28(e)) return;
  if (skillHit27(e)) return;
  if (aimSx(e) || sxFx40(e) || sxFx44(e) || sxFx46(e) || sxFx52(e) || sxFx56(e) || sxFx64(e) || sxFx69(e) || sxFx76(e) || sxFx78(e) || Chief.sx(e) || sxLp(e) || sxBa(e)) return;
  if (e.w === 'rw') { streak(X(e.x), Z(e.y), X(e.tx), Z(e.ty), 0x8affd0, .3, .4); burst(X(e.tx), 1, Z(e.ty), 0x8affd0, 2.2, .3); ringFx(X(e.x), Z(e.y), 1.6, 0x8affd0, .4); }
  else if (e.w === 'swap') { streak(X(e.x), Z(e.y), X(e.tx), Z(e.ty), 0xff8ad8, .3, .35); burst(X(e.x), 1, Z(e.y), 0xff8ad8, 2, .25); burst(X(e.tx), 1, Z(e.ty), 0xff8ad8, 2, .25); }
  else if (e.w === 'sil') { const h = heroAt(e.b); float(h.x, h.y, '봉인!', 'res', '', 3.4); }
  else if (e.w === 'frz') { const h = heroAt(e.b); float(h.x, h.y, '얼음!', 'res', '', 3.4); emit(X(h.x), 1, Z(h.y), 'ice', 12, 2, 2); }
  else if (e.w === 'drn') { const a = heroAt(e.a); streak(X(e.x), Z(e.y), X(a.x), Z(a.y), 0xff3355, .2, .3); emit(X(a.x), 1.1, Z(a.y), 'plain', 7, 1.6, 1.8, 0xff4a66); }
  else if (e.w === 'bn') burst(X(e.x), 1, Z(e.y), 0x7dff8a, 1.2, .15);
  else if (e.w === 'spl') burst(X(e.x), 1, Z(e.y), 0xffe066, 1.6, .2);
}
function scatter27(geo, x, y, z, n, col, reach, life, mode) {
  const m = new T3.InstancedMesh(geo, surface27(col, 1), n), directions = Array.from({ length: n }, (_, i) => i * 2.399 + rnd() * .2);
  m.position.set(x, y, z); m.frustumCulled = false;
  addFx(m, life, (f, k) => {
    const spread = 1 - (1 - k) ** 2, loft = Math.sin(PI * k), dust = mode === 'dust', glass = mode === 'glass';
    m.material.opacity = (1 - k) * (dust ? .42 : .92);
    directions.forEach((a, i) => {
      const r = reach * ((mode === 'stomp' || dust ? .55 : .04) + (.37 + .12 * (i % 4)) * spread);
      pose27.position.set(Math.cos(a) * r, .08 + loft * (.2 + (i % 5) * .12) + (dust ? k * .24 : 0), Math.sin(a) * r);
      const size = (.085 + .025 * (i % 3)) * (dust ? 1.2 + k * 2.4 : 1);
      pose27.scale.set(size, size * (glass ? 1.8 : dust ? .66 : 1.14), size * (glass ? .22 : 1));
      pose27.rotation.set(i + k * 5, a + k * 6, glass ? a : k * 2); pose27.updateMatrix(); m.setMatrixAt(i, pose27.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
}
function stompFx27(x, z, r) {
  if (!G.crack27) {
    const points = [];
    for (let i = 0; i < 14; i++) {
      const a = i * PI * 2 / 14, b = (i + 1) * PI * 2 / 14, inner = .82 + .07 * (i % 2), outer = .89 + .05 * ((i + 1) % 2);
      const cx = Math.cos(a) * inner, cz = Math.sin(a) * inner;
      points.push(cx, 0, cz, Math.cos(b) * outer, 0, Math.sin(b) * outer);
      if (i % 3 === 0) points.push(cx, 0, cz, cx + .20 * Math.cos(a + .43), 0, cz + .20 * Math.sin(a + .43));
    }
    G.crack27 = new T3.BufferGeometry(); G.crack27.setAttribute('position', new T3.Float32BufferAttribute(points, 3));
  }
  const material = new T3.LineBasicMaterial({ color: 0xa36b47, transparent: true, opacity: 1, depthWrite: false }); material.userData.own = 1;
  const crack = new T3.LineSegments(G.crack27, material);
  crack.position.set(x, .105, z); crack.scale.setScalar(r);
  addFx(crack, 1.08, (f, k) => { material.opacity = .95 * (1 - k); });
  scatter27(G.oct, x, .07, z, 15, 0xe9a679, r, .74, 'stomp');
  scatter27(G.phaseBlob || (G.phaseBlob = new T3.SphereGeometry(1, 10, 7)), x, .06, z, 8, 0xb98a6b, r, .83, 'dust');
  shock(x, z, r, ORANGE27, .31); burst(x, .26, z, 0xffc574, 2.8, .22);
}
function skillHit27(e) {
  const x = X(e.x), z = Z(e.y), now = performance.now();
  if (e.w === 'smashHit' || e.w === 'smashFin') {
    const fin = e.w === 'smashFin', color = fin ? 0xffc343 : ORANGE27;
    burst(x, .94, z, color, fin ? 4.5 : 2.1, fin ? .27 : .17);
    if (fin) { burst(x, .94, z, 0xfff0ba, 2.1, .16); shock(x, z, 1.85, color, .33); }
    scatter27(G.oct, x, .79, z, fin ? 13 : 8, color, fin ? 1.9 : 1.2, .35);
  } else if (e.w === 'whirlHit') {
    burst(x, .89, z, ORANGE27, 1.65, .16);
    scatter27(G.oct, x, .73, z, 5, 0xffb35f, .96, .23);
  } else if (e.w === 'whirlOff') {
    const h = heroAt(e.a), g = new T3.Group(), r = SK.whirl.rng / U;
    for (let i = 0; i < 4; i++) {
      const m = band27(1, .06, 1.2, i % 2 ? 0xffffff : ORANGE27, .8, true);
      m.position.y = .30 + .15 * i; m.rotateZ(i * 1.6); g.add(m);
    }
    g.position.set(X(h.x), 0, Z(h.y));
    addFx(g, .38, (f, k) => { g.scale.set(r * (1 + .27 * k), 1, r * (1 + .27 * k)); g.rotation.y = k * 2; for (const m of g.children) m.material.opacity = .72 * (1 - k); });
  } else if (e.w === 'hookBreak') {
    const c = e.gold ? 0xffd166 : 0x7dd7ff;
    scatter27(G.oct, x, .91, z, 16, c, 2.2, .6, 'glass');
    vring(x, .95, z, 0, c, 1.48, .32);
  } else if (e.w === 'hookWall' || e.w === 'hookHit') {
    const link = makeTether(), wall = e.w === 'hookWall';
    addFx(link, .24, (f, k) => {
      const h = heroAt(e.a), t = e.b < 0 ? heroAt(-e.b - 1) : MV.get(e.b);
      const tx = wall ? x : t ? (t.wx ?? X(t.x)) : x, tz = wall ? z : t ? (t.wz ?? Z(t.y)) : z;
      drawTether(link, X(h.x), 1.25, Z(h.y), tx, wall ? .27 : .93, tz, now + k * 240);
    });
    scatter27(G.oct, x, wall ? .25 : .8, z, 6, STEEL27, 1, .28);
  } else if (e.w === 'heatTouch') {
    burst(x, .37, z, ORANGE27, 1.3, .16);
    scatter27(G.oct, x, .20, z, 5, 0xff9b53, .75, .44);
  } else if (e.w === 'chainHit' || e.w === 'chainSnap' || e.w === 'chainStun') {
    if (e.w === 'chainStun') burst(x, 1.02, z, 0xffd166, 2.4, .22);
    if (e.w === 'chainHit') scatter27(G.oct, x, .66, z, 6, STEEL27, .91, .28);
    else {
      const h = heroAt(e.a), sx = X(h.x), sz = Z(h.y);
      const dx = x - sx, dz = z - sz;
      for (const q of [.25, .5, .75]) scatter27(linkGeo27(), sx + dx * q, .85, sz + dz * q, 4, STEEL27, 1.6, .46);
    }
  } else return false;
  return true;
}
// 새 스킬 상태 그리기 (매 장면): 사슬·흡수 줄, 중력 자리, 얼음 상자, 봉인·유령 알갱이, 되감기 자리, 연속 도약 남은 횟수
const SXB = new T3.BoxGeometry(1, 1, 1), beams = [], fields = new Map(), iceM = [], rwM = [];
const tetherMeshes = new Map();
const inScene = o => { if (o.parent !== scene) scene.add(o); return o; };
function beamAt(k, x1, z1, x2, z2, col, w) {
  const b = inScene(beams[k] || (beams[k] = new T3.Mesh(SXB, new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: .85, depthWrite: false }))));
  const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || .01;
  b.material.color.setHex(col); b.visible = true; b.position.set((x1 + x2) / 2, 1, (z1 + z2) / 2); b.rotation.set(0, Math.atan2(dx, dz), 0); b.scale.set(w, w, l);
}
const posOf = t => { if (!t.ty) { const h = HV[Game.s.p.indexOf(t)]; if (h) return [X(h.x), Z(h.y)]; } return [X(t.x), Z(t.y)]; };
function syncSpecial(s, now, dt) {
  let n = 0;
  if (!s) { for (const b of beams) b.visible = false; for (const m of iceM.concat(rwM)) if (m) m.visible = false; for (const [, v] of fields) scene.remove(v.g); fields.clear(); for (const m of tetherMeshes.values()) release27(m); tetherMeshes.clear(); return; }
  const links = new Set();
  for (const T of s.tt || []) {
    const a = posOf(s.p[T.o]);
    const heat = T.k === 'heat', key = heat ? 'h' + T.id : 'c' + T.o;
    let link = tetherMeshes.get(key);
    if (!link) {
      if (heat) {
        link = new T3.Group();
        link.add(mesh(SXB, fmat(0x942e28, .78), false), mesh(SXB, light27(0xff411f, .86), false), mesh(SXB, light27(0xffad60, .85), false));
        const embers = new T3.InstancedMesh(G.oct, light27(0xff7744, .8), 8); embers.frustumCulled = false; link.add(embers);
      } else link = makeTether();
      tetherMeshes.set(key, link); scene.add(link);
    }
    links.add(key);
    if (heat) {
      const dx = X(T.x) - a[0], dz = Z(T.y) - a[1], l = Math.hypot(dx, dz), alpha = Math.min(1, T.life * 3);
      link.position.set(a[0] + dx / 2, 0, a[1] + dz / 2); link.rotation.y = Math.atan2(dx, dz);
      link.children.forEach((m, i) => {
        if (m.isInstancedMesh) {
          for (let j = 0; j < m.count; j++) {
            const k = (now / 640 + j * .41) % 1;
            pose27.position.set(Math.sin(j) * k * .24, .14 + k * .52, l * (j / 7 - .5));
            pose27.rotation.set(k * 6, j, k * 7); pose27.scale.set(.04, .08, .044).multiplyScalar(1 - k);
            pose27.updateMatrix(); m.setMatrixAt(j, pose27.matrix);
          }
          m.material.opacity = .85 * alpha; m.instanceMatrix.needsUpdate = true; return;
        }
        m.position.y = [.075, .22, .28][i]; m.scale.set([SK.chain.r * 2 / U, .105, .043][i], [.028, .12, .032][i], l);
        m.material.opacity = alpha * (.78 + .13 * Math.sin(now / 47 + i));
      });
    } else {
      const b = posOf(T.t); drawTether(link, a[0], 1.27, a[1], b[0], 1.04, b[1], now);
    }
  }
  for (const [k, m] of tetherMeshes) if (!links.has(k)) {
    release27(m); tetherMeshes.delete(k);
  }
  for (let k = n; k < beams.length; k++) beams[k].visible = false;
  const seen = new Set();
  for (const F of s.gf || []) {
    seen.add(F.id); let v = fields.get(F.id);
    if (!v) {
      const g = new T3.Group(), disc = new T3.Mesh(G.disc, fmat(0x5a2aa8, .3)), rg = new T3.Mesh(G.ring, fmat(0xb48cff, .8)), core = mesh(G.orb, glow(0x9b6bff), false);
      disc.rotation.x = rg.rotation.x = -PI / 2; disc.scale.setScalar(F.r / U); rg.scale.setScalar(F.r / U); core.position.y = 1; core.scale.setScalar(1.6); g.add(disc, rg, core); g.position.set(X(F.x), .08, Z(F.y)); scene.add(g); v = { g, rg, core }; fields.set(F.id, v);
    }
    v.rg.scale.setScalar(F.r / U * (.55 + .45 * ((now / 600) % 1))); v.core.rotation.y += dt * 6;
    if (rnd() < .8) { const a = rnd() * PI * 2, r = F.r / U; emit(X(F.x) + Math.cos(a) * r, .4, Z(F.y) + Math.sin(a) * r, 'plain', 1, .2, .4, 0xb48cff); }
  }
  for (const [id, v] of fields) if (!seen.has(id)) { scene.remove(v.g); fields.delete(id); }
  for (let i = 0; i < s.p.length; i++) {
    const p = s.p[i], h = HV[i];
    const ice = inScene(iceM[i] || (iceM[i] = new T3.Mesh(SXB, new T3.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: .45, depthWrite: false }))));
    ice.visible = !!(h && p && p.frz > 0); if (ice.visible) { ice.position.set(X(h.x), .9, Z(h.y)); ice.scale.set(1.3, 1.9, 1.3); }
    if (!h || !p) continue;
    if (p.sil > 0 && rnd() < .5) emit(X(h.x), 2.3, Z(h.y), 'plain', 1, .3, .5, 0xb48cff);
    syncHero27(h, p, now, dt); Lens.draw(i, h, p, now, dt);
    const rw = inScene(rwM[i] || (rwM[i] = (() => { const m = new T3.Mesh(G.ring, fmat(0x8affd0, .8)); m.rotation.x = -PI / 2; return m; })()));
    rw.visible = !!p.rw; if (p.rw) { rw.position.set(X(p.rw.x), .1, Z(p.rw.y)); rw.scale.setScalar(.6 + .4 * Math.max(0, p.rw.t) / SK.rewind.t); if (rnd() < .3) emit(X(p.rw.x), .5, Z(p.rw.y), 'plain', 1, .3, .8, 0x8affd0); }
  }
}
function zoneFx(e) {
  const k = ZK[e.z], el = ELS[e.el] || 'earth', c = ELC[el], x = X(e.x), z = Z(e.y), face = Math.atan2(e.dx, e.dy), r = e.r / U;
  if ((k === 'arc' || k === 'spin' || k === 'nova') && e.a !== undefined && HV[e.a]) HV[e.a].swing = .22;
  if (k === 'slam') {
    const h = HV[e.a]; if (h) h.pose = { id: 'hammer', kind: 'slam', t: SK.hammer.wind, w: SK.hammer.wind };
    stompFx27(x, z, r); shake = Math.max(shake, .32); return;
  }
  if (e.sk === 'finish') return;   // 큰 낫(scythe46)이 대신 그린다
  if (bid(e.sk) === 'smash') { const A = SK[e.sk].ang;
    slashFx(x + e.dx * .34, z + e.dy * .34, face, -.55, ORANGE27, r * .82);
    const mark = band27(1, .12, A * 2, ORANGE27, .73, false);
    mark.rotateZ(-A); mark.scale.setScalar(r * .88);
    const g = new T3.Group(); g.rotation.y = Math.atan2(-e.dy, e.dx); g.position.set(x, 0, z);
    mark.position.set(0, .085, 0); g.add(mark); addFx(g, .56, (f, k) => { mark.material.opacity = .69 * (1 - k); }); return;
  }
  if (k === 'strike') {   // 번개치기: 빛기둥 + 번개 + 별 불꽃
    pillar(x, z, ELC.thunder, r * .7, .42); skyBolt(x, z, ELC.thunder); impact(x, z, r, 'thunder', 0);
    burst(x, 1, z, ELC.thunder, 4, .3); shock(x, z, r * 1.25, 0xffffff, .3); stars(x, .8, z, 14, [0xffe14a, 0xffffff], 6, 4, .55); shake = Math.max(shake, .2); return;
  }
  if (k === 'arc') {   // 강타·흡혈 베기: 큰 칼자국 두 겹 + 앞쪽 번쩍
    const fx_ = x + e.dx * 1.6, fz = z + e.dy * 1.6;
    slashFx(x, z, face, .3, c, 1.5); later(() => slashFx(x, z, face, -.25, 0xffffff, 1.2), .05);
    burst(fx_, 1, fz, c, 3, .22); stars(fx_, 1, fz, 10, [c, 0xffffff], 5, 3, .5); emit(fx_, 1, fz, el, 8, 3, 1.5); shake = Math.max(shake, .12);
  } else if (k === 'spin') {   // 회전베기: 칼날 고리 + 하얀 충격파
    spinFx(x, z, face, r, c); later(() => spinFx(x, z, face + 1.5, r * 1.1, 0xffffff), .06);
    shock(x, z, r * 1.15, 0xffffff, .3); shock(x, z, r * .85, c, .42); burst(x, 1, z, c, 3.2, .22);
    stars(x, 1, z, 16, [c, 0xffffff], 7, 2.5, .5); emit(x, 1, z, el, 12, 6, 1.2); shake = Math.max(shake, .16);
  } else if (k === 'nova') {   // 파동: 고리 세 겹
    for (let i = 0; i < 3; i++) later(() => shock(x, z, r * (.55 + i * .28), i ? c : 0xffffff, .4), i * .08);
    impact(x, z, r * .7, el, 1); burst(x, .6, z, c, 3, .25); stars(x, .5, z, 12, [c, 0xffffff], 5, 3, .5); shake = Math.max(shake, .1);
  } else if (k === 'line') {   // 땅 가르기: 앞으로 차례로 솟는 가시 + 번쩍
    const L = r, n = 6, ice = el === 'ice';
    burst(x + e.dx * .6, .6, z + e.dy * .6, c, 2.4, .2);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n * L, px = x + e.dx * t, pz = z + e.dy * t; later(() => { spikes(px, pz, e.w / U * .8, ice ? ICE() : c, 5, 1.2, ice ? G.crystal : G.spike, .7); emit(px, .3, pz, el, 5, 3, 4); stars(px, .5, pz, 3, [c, 0xffffff], 3, 3, .45); if (i % 2) shock(px, pz, e.w / U * 1.2, 0xffffff, .25); }, i * .035); }
    shake = Math.max(shake, .14);
  } else if (k === 'quake') {   // 대지 붕괴 (정예·보스의 내려찍기)
    impact(x, z, r * .8, 'earth', 1); spikes(x, z, r, 0x9a7448, 18, 1.8, G.spike, 1.1); decal(x, z, r, 0x3a2a18, .55, 2.5);
    burst(x, .8, z, 0xffb347, r * 2.4, .32); shock(x, z, r * 1.2, 0xffffff, .38); later(() => shock(x, z, r, 0xffb347, .5), .08);
    stars(x, .6, z, 18, [0xffd166, 0xffffff, 0xc8924e], 7, 5, .6); shake = Math.max(shake, .38); doFlash(x, z, c, 3);
  } else {   // 유성 낙하: 큰 폭발
    impact(x, z, r, 'fire', 1); decal(x, z, r * .95, 0x2a160c, .62, 3);
    burst(x, 1, z, 0xff8a1a, r * 3.2, .32); burst(x, 1.4, z, 0xffffff, r * 1.4, .14);
    shock(x, z, r * 1.45, 0xffffff, .35); later(() => shock(x, z, r * 1.15, 0xff8a1a, .5), .05);
    stars(x, 1, z, 22, [0xff8a1a, 0xffc430, 0xffffff], 7, 5, .65);
    later(() => emit(x, .8, z, 'dark', 10, 2, 1.5, 0x5a4a48), .12); shake = Math.max(shake, .45); doFlash(x, z, 0xff8a1a, 3.5);
  }
}
// 스킬 쓸 때 이펙트: 카드(skills.js)의 fx 단계를 차례로 돈다. 단계 = ['조각 이름', 값...]
// 자리 o: null = 쓴 자리, 숫자 = 쓴 자리에서 앞으로 o, 'hero' = 지금 영웅 자리. 'rng' 같은 글자 = 그 스킬의 수치(SK)
function fxAt(e, c, o) { if (o == null) return [c.x, c.z]; if (o === 'hero') { const hh = heroAt(e.a); return [X(hh.x), Z(hh.y)]; } return [c.x + e.dx * o, c.z + e.dy * o]; }
function runFx(e, c, steps) { for (const s of steps) { const f = FX_PIECES[s[0]]; if (f) f(e, c, s.slice(1)); } }
const FX_PIECES = {
  swing: (e, c, [v]) => { if (c.h) c.h.swing = v; },   // 영웅 휘두르기 자세 (기본 .22)
  shake: (e, c, [v]) => { shake = Math.max(shake, v); },   // 화면 흔들림
  banner: () => {},   // 스킬 이름을 크게 띄우던 자리 (시안 102에서 뺌. 카드의 조각 이름만 남김)
  emit: (e, c, [o, y, ...r]) => { const [px, pz] = fxAt(e, c, o); emit(px, y, pz, ...r); },   // 알갱이 뿌리기
  ring: (e, c, [o, ...r]) => { const [px, pz] = fxAt(e, c, o); ringFx(px, pz, ...r); },   // 바닥 고리
  vring: (e, c, [o, y, ...r]) => { const [px, pz] = fxAt(e, c, o); vring(px, y, pz, c.face, ...r); },   // 앞을 향한 세운 고리 (쏘는 손)
  slash: (e, c, [o, ...r]) => { const [px, pz] = fxAt(e, c, o); slashFx(px, pz, c.face, ...r); },   // 칼자국
  later: (e, c, [t, steps]) => { later(() => runFx(e, c, steps), typeof t === 'string' ? c.S[t] : t); },   // 조금 뒤에 단계들
  muzzle: (e, c, [col, size, n]) => { const hx = c.x + e.dx * .9, hz = c.z + e.dy * .9; burst(hx, 1.15, hz, col, size, .16); stars(hx, 1.15, hz, n, [col, 0xffffff], 3, 1.5, .35); },   // 쏘는 손 번쩍
  summon: (e, c, [o, col]) => { const [sx, sz] = fxAt(e, c, o); pillar(sx, sz, col, .9, .45); shock(sx, sz, 1.8, 0xffffff, .35); stars(sx, .6, sz, 12, [col, 0xffffff], 4, 4, .5); },   // 소환 빛기둥
  buff: (e, c, [col, r]) => { shock(c.x, c.z, typeof r === 'string' ? c.S[r] / U : r, col, .38); burst(c.x, 1, c.z, col, 2.4, .25); stars(c.x, 1, c.z, 8, [col, 0xffffff], 3, 3, .45); },   // 내 몸 둘레 번쩍
  ghosts: (e, c, [n, life, gap]) => { for (let i = 0; i < n; i++) later(() => ghost(e.a, life), i * gap); },   // 잔상 여러 개
  fx65: (e, c) => cast65(e, SKI[e.id]),   // 밀어치기의 바람 주먹, 연속 도약의 푸른 잔상 (fx65.js)
  scythe: e => scythe46(e),   // 마무리 베기의 큰 낫 (fx46.js)
  leave: (e, c, [col, size, life, n, col2]) => { const ox = X(e.ox) || c.x, oz = Z(e.oy) || c.z; burst(ox, 1, oz, col, size, life); stars(ox, 1, oz, n, [col2, 0xffffff], 4, 3, .5); },   // 떠난 자리 번쩍 (순간이동)
  trail: (e, c, [col, w, life]) => { streak(X(e.ox), Z(e.oy), X(e.ox) + e.dx * c.S.v * c.S.t / U, Z(e.oy) + e.dy * c.S.v * c.S.t / U, col, w, life); },   // 돌진 길 (SK v·t)
  stabs: (e, c, [n, len, col, w, life]) => { for (let i = 0; i < n; i++) later(() => { const hh = heroAt(e.a); streak(X(hh.x), Z(hh.y), X(hh.x) + e.dx * len, Z(hh.y) + e.dy * len, col, w, life); }, c.S.wind + i * c.S.gap); },   // 찌르기 줄 (SK wind·gap)
  rings: (e, c, [n, gap, base, step, col, life]) => { for (let i = 0; i < n; i++) later(() => ringFx(c.x, c.z, c.S.rng / U * (base + i * step), col, life), i * gap); }   // 퍼지는 고리 여러 겹 (SK rng)
};
function castFx(e) {
  const id = SKI[e.id], h = HV[e.a];
  if (isSkill28(id)) {
    if (id === 'dispel') startDispel34(e);
    else if (id !== 'anti') queue28(e, id, .42);
    return;
  }
  if (SIAN27.has(bid(id))) {
    const x = X(e.x), z = Z(e.y), face = Math.atan2(e.dx, e.dy), D = SK[id];
    if (id === 'ghost') { ringFx(x, z, 1.95, MINT27, .24); burst(x, .94, z, 0xffffff, 1.7, .19); }
    else if (bid(id) === 'whirl') { ringFx(x, z, D.rng / U, MINT27, .28); burst(x, 1.0, z, 0xffffff, 1.55, .18); }
    else later(() => {
      const hx = x + e.dx * .39, hz = z + e.dy * .39;
      if (id === 'hook' || id === 'chain') vring(hx, 1.14, hz, face, STEEL27, .63, .16);
      else burst(hx, bid(id) === 'hammer' ? .53 : 1.28, hz, ORANGE27, 1.05, .13);
    }, D.wind);
    return;
  }
  if (h) h.swing = .22;
  const S = SK[id], card = S && SKILL_CARDS[id]; if (!card) return;
  runFx(e, { x: X(e.x), z: Z(e.y), face: Math.atan2(e.dx, e.dy), h, S }, card.fx);
}
