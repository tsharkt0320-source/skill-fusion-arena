// 웨이브의 결말 (시안 118: 모습 가 · 공격 1과 2 · 결말 가 · 힌트 다, 2026-12-29 사용자)
// 어떤 결말인지는 rules.js의 waveEnds(이긴 판만). 여기는 화면만: 검은 용의 어둠과 구멍(Night), 그 자리에서 움직이는 결말 장면, 로비의 결말 책, 강화 타임의 수수께끼 한 줄
// 장면을 트는 동안 Game.s는 장면용 새 판이고 진짜 판은 Game.endS에 둔다(mainS가 읽음). 규칙은 이미 끝나 멈춰 있고, 사람마다 자기 화면에서 따로 보고 건너뛴다. 본 결말은 그 기기에만 저장한다(sfa-end)
const Ending = (() => {
  const T = window.THREE, TAU = Math.PI * 2, KS = ['red', 'black', 'dawn', 'both'], no = () => { };
  // n 이름 · T 길이(초) · h 조건 · r 못 봤을 때 책과 강화 타임에 나오는 수수께끼 · tx [초, 글]
  const SC = {
    red: { n: '붉은 불용', T: 8.5, h: '마지막 용을 쓰러뜨렸어요', r: '틈 끝에서 붉은 숨이 기다린다.', tx: [[.6, '붉은 불용이 쓰러졌다.'], [4.2, '틈은 다시 잠들었다. 하지만 아주 닫히지는 않았다.']] },
    black: { n: '밤의 손님', T: 13.5, h: '타워를 한 번도 고치지 않고 마지막까지', r: '상처를 꿰매지 않은 탑에는 다른 손님이 온다.', tx: [[.8, '검은 용은 쓰러지지 않았다. 고개를 숙였다.'], [4.6, '“상처 난 탑을 끝까지 지킨 자여.”'], [8.2, '용은 조각 하나를 두고 밤으로 돌아갔다.']] },
    dawn: { n: '새벽', T: 13, h: '네 문을 모두 부수기', r: '네 문이 모두 잠들면, 밤도 잠든다.', tx: [[.5, '마지막 문이 무너졌다.'], [4.6, '숲에 처음으로 새벽이 왔다.'], [8.8, '이제 틈은 없다.']] },
    both: { n: '나란히', T: 11.5, h: '함께 하면서 한 번도 쓰러지지 않기', r: '한 번도 무릎 꿇지 않은 둘에게는 할 말이 남는다.', tx: [[.6, '둘 다 끝까지 서 있었다.']] }
  };
  const SAY = { lion: '이번에도 내가 앞이었지?', star: '아니, 나란히였어.', hunter: '다음에도 같이 가 줄게.', nea: '등은 맡겨도 되겠더라.', tor: '성문보다 든든했네.', ori: '하나도 안 무서웠어요. 조금만요.' };
  // ---- 저장과 결말 책 ----
  let seen = []; try { const v = JSON.parse(localStorage.getItem('sfa-end') || '[]'); if (Array.isArray(v)) seen = KS.filter(k => v.includes(k)); } catch (e) {}
  const has = k => seen.includes(k), pic = k => 'img/end-' + k + '.webp', cnt = () => seen.length + '/' + KS.length;
  function add(L) { const N = L.filter(k => !has(k)); if (N.length) { seen = KS.filter(k => has(k) || N.includes(k)); try { localStorage.setItem('sfa-end', JSON.stringify(seen)); } catch (e) {} } return N; }
  function book(p) {   // lobby.js openSheet('ends')
    p.classList.add('end-b'); const g = document.createElement('div'); g.className = 'end-g'; p.append(g);
    for (const k of KS) { const o = has(k), b = document.createElement('button'); b.className = o ? '' : 'no'; b.disabled = !o; b.innerHTML = '<span' + (o ? ' style="background-image:url(' + pic(k) + ')"' : '') + '>' + (o ? '' : '“' + SC[k].r + '”') + '</span><b>' + (o ? SC[k].n : '아직 못 본 결말') + '</b>' + (o ? '<small>' + SC[k].h + '</small>' : ''); b.onclick = () => openSheet('end:' + k); g.append(b); }
  }
  function page(p, k) { p.classList.add('end-b'); p.insertAdjacentHTML('beforeend', '<div class="end-p"><div style="background-image:url(' + pic(k) + ')"></div><p>' + SC[k].tx.map(x => x[1]).join('<br>') + '</p></div><button class="end-o">책으로</button>'); p.querySelector('.end-o').onclick = () => openSheet('ends'); }
  // 강화 타임의 한 줄: 아직 못 봤고 이번 판에 아직 될 수 있는 결말의 수수께끼. 강화 타임마다 하나씩 돌아간다
  function hint(s) {
    const can = { black: !s.fxd, dawn: s.ns && s.ns.filter(v => v !== 2).length <= [10, 15, 20, 25].filter(w => w > (s.nk || 0)).length, both: s.co && s.n > 1 && !(s.deaths > 0) }, L = ['black', 'dawn', 'both'].filter(k => can[k] && !has(k));
    return L.length ? '<div class="cp-hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l6.500 9L12 21l-6.500-9z"/><path d="M5.500 12h13"/></svg>' + SC[L[Math.floor(s.wave / 5) % L.length]].r + '</div>' : '';
  }
  const note = s => { const L = waveEnds(s); if (!L.length) return ''; const N = L.filter(k => (s.endNew || []).includes(k)), nm = q => q.map(k => '“' + SC[k].n + '”').join(' '); return (N.length ? '새 결말 ' + nm(N) : '결말 ' + nm(L)) + ' · 결말 책 ' + cnt(); };
  const E = { on: false, lost: 0, SC, KS, has, cnt, book, page, hint, note, go: () => false, quit: no, frame: no }; if (!T) return E;

  // ---- 쓸 때만 꺼내는 그림 조각 ----
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = v => { v = cl(v, 0, 1); return v * v * (3 - 2 * v); }, VI = 0xb464ff, V = new T.Vector3(), V2 = new T.Vector3();
  const disc = new T.CircleGeometry(1, 48), ring = new T.RingGeometry(.955, 1, 64), root = new T.Group(), PL = {}, CN = {}; let up = 0; const init = () => { if (!up) { up = 1; scene.add(root, dark, sky, stars); } };   // 장면(scene)은 js를 다 받은 뒤에 생긴다
  function get(k, mk) { const a = PL[k] || (PL[k] = []), i = CN[k] = (CN[k] || 0) + 1; let m = a[i - 1]; if (!m) { m = mk(); a.push(m); root.add(m); } m.visible = true; return m; }
  const flat = (k, geo, x, z, r, c, op, h, glow) => { const m = get(k, () => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: glow ? T.AdditiveBlending : T.NormalBlending })); m.rotation.x = -Math.PI / 2; return m; }); m.material.color.set(c); m.material.opacity = op; m.scale.setScalar(Math.max(.01, r)); m.position.set(x, h, z); };
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return new T.CanvasTexture(c); };
  const soft = canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.3, '#ffffffb0'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  function glow(c, s, op, x, y, z, ro = 5) { const m = get('g', () => new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))); m.material.color.set(c); m.material.opacity = op; m.material.depthTest = ro < 900; m.renderOrder = ro; m.scale.set(s, s, 1); m.position.set(x, y, z); }

  // ---- 검은 용: 눈 감은 밤(dNight·dEye)과 밤의 입(dMaw·dStar). 바닥의 빨간 예고는 dragon.js가 그린다 ----
  // 어둠: 화면 전체를 덮고 영웅 둘레만 남긴다. 영웅 둘레에는 바닥의 빨간 예고가 그대로 보인다
  const DU = { a: { value: 0 }, h: { value: [0, 1, 2, 3].map(() => new T.Vector3(9, 9, 0)) }, asp: { value: 1 } };
  const dark = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), new T.ShaderMaterial({ uniforms: DU, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 v; uniform float a, asp; uniform vec3 h[4]; void main(){ float k = 1.; for (int i = 0; i < 4; i++) { if (h[i].z <= 0.) continue; float d = length((v - h[i].xy) * vec2(asp, 1.)) / h[i].z; k = min(k, smoothstep(.72, 1.18, d)); } gl_FragColor = vec4(.018, .01, .05, a * k); }' }));
  dark.frustumCulled = false; dark.renderOrder = 950; dark.visible = false; let da = 0, wasN = false;
  function night(s, dt, on) {
    if (on !== wasN) document.body.classList.toggle('nt118', wasN = on);
    da += ((on ? .965 : 0) - da) * Math.min(1, dt * 5); dark.visible = da > .01; if (!dark.visible) return; DU.a.value = da; DU.asp.value = cam.aspect; cam.updateMatrixWorld();
    for (let i = 0; i < 4; i++) { const h = HV[i], q = DU.h.value[i]; if (!h || !s || i >= heroN(s)) { q.z = 0; continue; } const x = X(h.x), z = Z(h.y); V2.set(1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(4.1); V2.x += x; V2.y += .7; V2.z += z; V2.project(cam); V.set(x, .7, z).project(cam); q.set(V.x, V.y, Math.hypot((V2.x - V.x) * cam.aspect, V2.y - V.y)); }
  }
  // 용의 눈: 번쩍이지 않는 또렷한 두 눈. 화면 밖이면 같은 방향의 화면 끝에 보인다
  const eyeT = canvas(128, 80, g => { const al = s => { g.beginPath(); g.moveTo(64 - 58 * s, 40 - 8 * s); g.quadraticCurveTo(64, 40 - 42 * s, 64 + 56 * s, 40 + 14 * s); g.quadraticCurveTo(60, 40 + 44 * s, 64 - 58 * s, 40 - 8 * s); g.fill(); }; g.fillStyle = '#12061f'; al(1); g.fillStyle = '#b464ff'; al(.84); g.fillStyle = '#f3dcff'; al(.5); g.fillStyle = '#12061f'; g.beginPath(); g.ellipse(66, 41, 5, 21, 0, 0, 7); g.fill(); });
  function eyes(z, u, op) {
    const h = HV[Game.me]; if (!h || op <= 0) return; const ax = X(z.x), az = Z(z.y), bx = X(h.x), bz = Z(h.y), tall = VW < VH; let k = 0; for (; k < .8; k += .03) { V.set(ax + (bx - ax) * k, 1.6, az + (bz - az) * k).project(cam); if (Math.abs(V.x) < (tall ? .72 : .88) && V.y < (tall ? .42 : .74) && V.y > (tall ? -.4 : -.72)) break; }
    const x = ax + (bx - ax) * k, y = az + (bz - az) * k, s = 1 + Math.min(.35, u * .2); V2.set(1, 0, 0).applyQuaternion(cam.quaternion);
    for (const g of [-1, 1]) { const m = get('e', () => new T.Sprite(new T.SpriteMaterial({ map: eyeT, transparent: true, depthTest: false, depthWrite: false }))); m.material.opacity = op; m.renderOrder = 960; m.scale.set(g * 1.9 * s, 1.2 * s * Math.min(1, op * 1.1), 1); m.position.set(x + V2.x * g * 1.25 * s, 1.6, y + V2.z * g * 1.25 * s); glow(VI, 3.2 * s, op * .28, m.position.x, 1.6, m.position.z, 959); }
  }
  const spir = Array.from({ length: 46 }, () => [Math.random(), Math.random() * TAU, Math.random()]);
  function hole(z, t) {
    const x = X(z.x), y = Z(z.y), o = sm(t / .9), r = 1.85 * o * (t > z.t0 ? 1 - sm((t - z.t0) / .5) : 1);
    if (r > .03) { flat('c', disc, x, y, r * 1.25, 0x4c1ca6, .7, .13); flat('c', disc, x, y, r, 0x05020c, 1, .14); for (let i = 0; i < 3; i++) flat('r', ring, x, y, r * (1.05 + i * .24 + .05 * Math.sin(t * 4 + i)), VI, .8 - i * .2, .15, 1); }
    if (t < z.t0) for (const q of spir) { const k = (q[0] + t * (.35 + q[2] * .25)) % 1, d = 10.5 * (1 - k) ** 1.15 + .6, a = q[1] + k * 4.6; glow(VI, .34 + q[2] * .3, o * Math.min(1, k * 5) * .9, x + Math.cos(a) * d, .35 + q[2] * .6 * (1 - k), y + Math.sin(a) * d); }
  }
  const left = (z, now) => z.at ? z.t - (now - z.at) / 1000 : z.t;
  function fight(s, dt, now) {
    let on = false; const C = CFG.wave.dragon;
    if (s && s.rf && s.rf.bk && !s.over) for (const z of s.zn) {
      if (z.k === 'dNight') on = on || left(z, now) > -C.night.on + .45;
      else if (z.k === 'dEye') { const u = z.t0 - left(z, now), e = z.t0 + C.eye.go; eyes(z, u, sm(u / .3) * (u > e ? 1 - sm((u - e) / .2) : 1)); }
      else if (z.k === 'dMaw') hole(z, z.t0 - left(z, now));
      else if (z.k === 'dStar') { const t = left(z, now); if (t > 0 && t < .5) { glow(VI, 1.8, .9, X(z.x) + t * 5, .5 + t * 16, Z(z.y)); glow(0xffffff, .8, .7, X(z.x) + t * 5, .5 + t * 16, Z(z.y)); } }
    }
    night(s, dt, on);
  }

  // ---- 결말 장면의 하늘 ----
  const sky = new T.Mesh(new T.SphereGeometry(95, 32, 20), new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -20; sky.visible = false; sky.frustumCulled = false;
  const SKY = { night: [0x0b0820, 0x1d1038, 0x34205e], dawn: [0x3b6fb8, 0xf2a07a, 0xffd9a0], dusk: [0x1c2350, 0x7a4a86, 0xe58a6a], blood: [0x1a0a22, 0x5a1c34, 0xb8482c] }, cA = new T.Color(), cB = new T.Color(), cC = new T.Color();
  sky.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(sky.geometry.attributes.position.count * 3), 3)); let pk = '';
  function paint(a, b, k) {
    const P = sky.geometry.attributes.position, C = sky.geometry.attributes.color, S = [0, 1, 2].map(i => cA.setHex(SKY[a][i]).lerp(cB.setHex(SKY[b][i]), k).clone()); scene.background.copy(S[2]); scene.fog.color.copy(S[2]);
    const sg = a + b + Math.round(k * 200); if (sg === pk) return; pk = sg;
    for (let i = 0; i < P.count; i++) { const h = cl(P.getY(i) / 95, -1, 1); if (h > .1) cC.copy(S[1]).lerp(S[0], cl((h - .1) / .32, 0, 1)); else cC.copy(S[2]).lerp(S[1], cl(h / .1, 0, 1)); C.setXYZ(i, cC.r, cC.g, cC.b); } C.needsUpdate = true;
  }
  const stars = (() => { const g = new T.BufferGeometry(), a = []; for (let i = 0; i < 260; i++) { const t = Math.random() * TAU, h = .12 + Math.random() * .85, r = Math.sqrt(1 - h * h); a.push(Math.cos(t) * r * 88, h * 88, Math.sin(t) * r * 88); } g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); const p = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: .9, map: soft, transparent: true, depthWrite: false, fog: false })); p.visible = false; p.renderOrder = -19; p.frustumCulled = false; return p; })();

  // ---- 결말 장면 ----
  const box = document.createElement('div'); box.id = 'endBox'; box.hidden = true; box.innerHTML = '<i></i><i></i><p aria-live="polite"></p><button>건너뛰기</button>'; document.body.append(box);
  const words = [0, 1, 2, 3].map(() => { const d = document.createElement('div'); d.className = 'endSay'; d.hidden = true; document.body.append(d); return d; });
  let Q = null, real = null, queue = [], keep = null, CX = 0, CY = 0;
  // 자리: 나는 정해진 곳에, 친구들은 옆에 [x, y] (가운데에서)
  const AT = { red: [[-52, 95], [-114, 118], [12, 124], [72, 130]], black: [[46, 95], [108, 110], [-112, 122], [166, 128]], dawn: [[0, -170], [-64, -156], [64, -156], [-120, -140]], dawn2: [[100, 150], [36, 166], [164, 166], [-22, 152]] };
  const seats = s => [Game.me, ...s.p.map((p, i) => i).filter(i => i !== Game.me && i < heroN(s))];
  function stand(s, L, fx, fy) { seats(s).forEach((i, k) => { const p = s.p[i]; [p.x, p.y] = [CX + L[k][0], CY + L[k][1]]; p.fx = fx; p.fy = fy; p.tp = (p.tp || 0) + 1; }); }
  function play(k) {
    const n = real.n || 1, s = newState('wave', null, null, Game.heroes, n > 1 ? n : 0); CX = W / 2; CY = H / 2; Game.s = s; s.camp = 0; s.dn = 9; s.wave = 29; s.u = real.u; stepNest(s, []); riftOpen(s, []); s.rf.k = 4; s.over = false; s.m = []; s.zn = []; Object.assign(s.rf, { bk: k === 'black' ? 1 : 0 }); s.time = 100;
    s.p.forEach((q, i) => { const o = real.p[i]; q.inv = 0; if (o && i < heroN(s)) { q.lv = o.lv; q.mhp = o.mhp; q.hp = q.mhp; } }); const a = real.t[0], b = s.t[0]; Object.assign(b, { mhp: a.mhp, gun: a.gun, wl: a.wl, ex: a.ex }); b.hp = b.mhp;
    Game.pred = null; Game.hist = []; Game.snaps = []; Game.offX = Game.offY = 0; Game.skBuf = Game.baseBuf = -1; Game.goTo = null; Game.joy.id = null; $('joy').hidden = true; resetScene();
    Q = { k, t: 0, st: 0, line: -1, tx: k === 'both' && n > 2 ? [[.6, '모두 끝까지 서 있었다.']] : SC[k].tx }; DragonFx.force = null;
    if (k === 'red' || k === 'black') { stand(s, AT[k], 0, -1); wvMon(s, 'Y', CX, CY - (k === 'red' ? 150 : 195), 100, 0, { rb: 1, old: 1, el: 'fire' }); const m = s.m[s.m.length - 1]; Object.assign(m, { dph: 2, px: m.x, py: m.y }); }
    if (k === 'dawn') { s.ns = [2, 2, 0, 2]; stand(s, AT.dawn, 0, -1); }
    if (k === 'both') { forest(s); const L = seats(s).sort((a, b) => a - b); L.forEach((i, j) => { const p = s.p[i]; p.x = CX + (j - (L.length - 1) / 2) * 60; p.y = CY + 190; p.fx = 0; p.fy = 1; }); }
    keep = keep || { bg: scene.background.getHex(), fog: scene.fog.color.getHex(), n: scene.fog.near, f: scene.fog.far, sc: sun.color.getHex(), si: sun.intensity }; scene.fog.near = 40; scene.fog.far = 95; sky.visible = true; pk = '';
    document.body.classList.add('on118'); box.hidden = false; box.classList.remove('up'); void box.offsetWidth; box.classList.add('up'); const P = box.querySelector('p'); P.textContent = ''; P.className = '';
  }
  function forest(s) { s.rf = null; s.ns = [2, 2, 2, 2]; s.wave = WAVE_N; for (const p of s.p) p.ar = 0; }
  function clear() { if (!Q) return; Q = null; DragonFx.force = null; for (const d of words) d.hidden = true; sky.visible = stars.visible = false; if (keep) { scene.background.setHex(keep.bg); scene.fog.color.setHex(keep.fog); scene.fog.near = keep.n; scene.fog.far = keep.f; sun.color.setHex(keep.sc); sun.intensity = keep.si; keep = null; } cam.zoom = 1; cam.updateProjectionMatrix(); box.hidden = true; document.body.classList.remove('on118'); }
  function back() { clear(); E.on = false; Game.s = real; Game.endS = real = null; queue = []; Game.hist = []; Game.snaps = []; Game.pred = null; resetScene(); }
  function next() { if (!Q) return; clear(); if (queue.length) return play(queue.shift()); const lost = E.lost; back(); showOver(); if (lost) guestLost(); }
  box.querySelector('button').onclick = next;
  // 판이 끝나 결과를 띄우기 직전 (input.js showOver). 장면을 틀었으면 true
  E.go = s => {
    if (E.on) return true; if (!rd || s.endOk) return false; const L = waveEnds(s); if (!L.length) return false; s.endOk = 1; s.endNew = add(L);
    queue = [L[0]]; if (L.includes('both')) queue.push('both'); quitClose(); hideBanner(); real = Game.endS = s; E.on = true; E.lost = 0;
    try { play(queue.shift()); } catch (e) { console.warn('결말 장면을 못 틀었어요', e); back(); return false; } return true;
  };
  E.quit = () => { if (E.on) back(); };   // 로비로 가거나 방장이 한 판 더를 눌렀을 때 (game.js leaveGame)
  // [초, 카메라 x y z, 보는 곳 x y z]
  const CAMS = {
    red: [[0, 4.5, 3.2, 9.2, 0, 2.2, -2.5], [8.5, 1.5, 3.8, 11, 0, 1.6, -2.5]],
    black: [[0, -4.4, 2.6, 8.6, 0, 3, -3], [4.2, -2.6, 2.1, 7.4, 0, 2.2, -2.5], [8, -2.2, 1.9, 7.6, 0, 2.4, -2.5], [11, -1.4, 1.5, 9, 0, 8, -8], [13.5, -1.2, 1.4, 9.4, 0, 10.5, -10]],
    dawn: [[0, 1.8, 2.5, 1.5, 0, 1.7, -11], [3.7, 1.2, 2.5, .4, 0, 1.8, -11], [3.71, 4.6, 2.2, 9.6, 1.9, 2.1, 0], [13, 3.4, 3.2, 13.5, 1.9, 3, 0]],
    both: [[0, .6, 1.9, 12, 0, 1.4, 4.7], [4, .3, 1.9, 11, 0, 1.4, 4.7], [11.5, 0, 2.6, 13.5, 0, 2.2, 2]]
  }, CM = [0, 0, 0], LA = [0, 0, 0];
  function camAt(K, t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], f = sm((t - a[0]) / (b[0] - a[0])); for (let q = 0; q < 6; q++) (q < 3 ? CM : LA)[q % 3] = a[1 + q] + (b[1 + q] - a[1 + q]) * f; }
  function show(s, dt) {
    const t = Q.t += dt, k = Q.k, dr = DragonFx.D(), tall = VW < VH, P = box.querySelector('p'), n = Q.tx.filter(x => t > x[0]).length - 1; if (n !== Q.line) { Q.line = n; P.classList.remove('v'); void P.offsetWidth; P.textContent = Q.tx[n][1]; P.classList.add('v'); }
    s.time += dt;
    if (k === 'red') {
      paint('blood', 'night', sm((t - 3.5) / 4)); stars.visible = t > 5; stars.material.opacity = sm((t - 5) / 3); DragonFx.force = ['tired', [0, 100]];
      if (dr && t > 2.2) { dr.g.position.y = -sm((t - 2.2) / 3.4) * 4.6; if (rnd() < dt * 26 && t < 5.6) DragonFx.puff((rnd() - .5) * 5, .4, -3.7 + (rnd() - .5) * 4, 0, 2.2, 0, .4, .7); } if (dr && t > 5.6) dr.g.visible = false; if (t > 2.2 && !Q.st) { Q.st = 1; snd('blast', { x: CX, y: CY }); }
    } else if (k === 'black') {
      paint('night', 'night', 0); stars.visible = true; stars.material.opacity = .5 + .5 * sm((t - 7) / 4); DragonFx.force = [t < 1.6 ? 'land' : t < 7.4 ? 'roar0' : t < 8.4 ? 'gust0' : 'dive0', [0, 100]];
      if (dr) { const up = sm((t - 8.3) / 4.4); dr.g.position.y = up * 19; dr.g.position.z -= up * 15; if (t > 8.2 && !Q.st) { Q.st = 1; snd('wv', { v: 1.2 }); shock(0, Z(CY - 150), 4, 0xb464ff, .6); } }
      const a = sm((t - 5.2) / 1.2), b = sm((t - 8.8) / 1.5); if (a > 0) { const g = get('k', () => new T.Mesh(new T.OctahedronGeometry(.34, 0), new T.MeshLambertMaterial({ color: 0xc89aff, emissive: 0x6a30c8, flatShading: true }))), z = .5 + b, y = .9 + a * .7 + b * .3 + Math.sin(t * 2) * .08; g.position.set(-.5, y, z); g.scale.set(a, a * 1.6, a); g.rotation.y = t * 1.3; glow(VI, 2 * a, .4, -.5, y, z); if (!Q.s2) { Q.s2 = 1; snd('ready'); } }
    } else if (k === 'dawn') {
      if (t < 3.7) { paint('night', 'dawn', sm((t - 1.8) / 4) * .25); stars.visible = true; stars.material.opacity = 1; if (t > 1.5 && !Q.st) { Q.st = 1; s.ns = [2, 2, 2, 2]; shock(0, -11, 3.4, 0xb464ff, .7); snd('blast', { x: CX, y: CY }); } }
      else { if (Q.st < 2) { Q.st = 2; forest(s); stand(s, AT.dawn2, 0, -1); snd('wv', { v: .8 }); } const q = .35 + .65 * sm((t - 3.7) / 6); paint('night', 'dawn', q); stars.material.opacity = 1 - q; sun.color.setHex(0xffc890); sun.intensity = keep.si * (.6 + .55 * q); glow(0xff9a50, 40, .4 * q, 16, -3 + 12 * q, -80, -10); glow(0xffd890, 11, .75 * q, 16, -3 + 12 * q, -80, -9); }
    } else {
      paint('dusk', 'dusk', 0); stars.visible = true; stars.material.opacity = .35; sun.color.setHex(0xffb08a); sun.intensity = keep.si * .9;
      const L = seats(s).sort((a, b) => a - b), N = L.length, d = 8.6 / N; L.forEach((i, j) => { const q = s.p[i], w = words[j], on = t > 2.2 + j * d && t < 2 + (j + 1) * d, g = (N - 1) / 2 - j; q.fx = t < 1.4 ? 0 : Math.sign(g) * .75; q.fy = t < 1.4 ? 1 : .66; w.hidden = !on; if (on) { w.textContent = SAY[Game.heroes[i]] || SAY.star; w.at = [X(q.x) - Math.sign(g) * (tall ? -.3 : N > 2 ? .5 : 2.4), tall ? 2.75 : N > 2 ? 2.1 : 1.35, Z(q.y)]; } });
    }
    camAt(CAMS[k], t); const f = (tall ? 1.55 : 1) * (k === 'both' && real.n > 2 ? 1.2 : 1); cam.position.set(LA[0] + (CM[0] - LA[0]) * f, Math.max(1.2, LA[1] + (CM[1] - LA[1]) * f), LA[2] + (CM[2] - LA[2]) * f);
    { const z = Game.s.rf ? 10.2 : 14.2, d = cam.position.z - LA[2], q = cam.position.z > z ? (z - LA[2]) / d : 1; if (q < 1) { cam.position.x = LA[0] + (cam.position.x - LA[0]) * q; cam.position.z = z; } if (cam.zoom !== q) { cam.zoom = q; cam.updateProjectionMatrix(); } }   // 남쪽 문 뒤로 물러나지 않게: 덜 물러나고 그만큼 넓게 본다
    if (!tall && !(k === 'black' && t > 8)) LA[1] -= .75; cam.lookAt(LA[0], LA[1], LA[2]); cam.updateMatrixWorld(); for (const w of words) if (!w.hidden) place(w, ...w.at); sky.position.copy(cam.position); stars.position.copy(cam.position);
    if (t > SC[k].T) next();
  }
  E.frame = (s, dt, now) => {   // ui.js frame: 큰 용(DragonFx.frame) 바로 뒤
    init(); for (const k in CN) CN[k] = 0;
    if (Q && s === Game.s) { night(s, dt, false); show(s, dt); } else fight(s && s.mode === 'wave' ? s : null, dt, now);
    for (const k in PL) for (let i = CN[k]; i < PL[k].length; i++) PL[k][i].visible = false;
  };
  return E;
})();
