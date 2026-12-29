// ---------- 웨이브 아이템 화면 (시안 105 가나가가, 2026-12-27 사용자): 보물 상자 · 전환 버튼(디스펠 위, 컴퓨터는 G) · 아이템 칸 여섯 · 쓰는 이펙트 ----------
// 규칙은 rules.js의 "웨이브 아이템"(stepItem·itemUse·stepBar), 수치는 CFG.wave.item. 누르면 바로 쓰고, 꾹 누르면 설명이 나온다. 하나 쓰면 스킬 화면으로 돌아온다
// 모델은 models/set/item-wave.glb, 그림은 img/it/*.webp (만드는 스크립트는 시안공유/시안105-아이템/만들기). 못 받으면 간단한 상자가 나온다. 자리는 pad.js의 아홉째 버튼
const ItemE = (() => {
  const C = CFG.wave.item, pc = v => Math.round(v * 100) + '%', NM = { hp: '회복 물약', mp: '마나 물약', fix: '수리 상자', home: '귀환 두루마리', bar: '임시 빗장', time: '멈춤 모래시계', wing: '불사조 깃털', key: '수정 열쇠', seed: '성장 씨앗', vamp: '흡혈 사탕', pig: '돼지 저금통', ring: '태엽 반지', frost: '서리 화살촉', flare: '지원 신호탄', twin: '쌍둥이 문' };
  const TX = { hp: () => '체력 ' + pc(C.hp) + ' 회복', mp: () => '마나 ' + pc(C.mp) + ' 회복', fix: () => '타워 체력을 고쳐요', home: () => '타워 옆으로 바로 돌아가요', bar: () => '가까운 길을 ' + C.bar.t + '초 막아요. 우두머리는 못 막아요', time: () => '둘레 몬스터가 ' + C.time.t + '초 멈춰요. 우두머리는 느려지기만 해요', wing: () => '쓰러지면 저절로 다시 일어나요', key: () => (DARKM ? '가까운 둥지를 ' : '가까운 보라 문을 ') + C.key.t + '초 동안 부술 수 있어요',
    seed: () => '타워 옆에 심고 웨이브 ' + C.seed.n + '번을 막으면 강화 1번', vamp: () => C.vamp.t + '초 동안 준 피해의 ' + pc(C.vamp.k) + '만큼 회복', pig: () => C.pig.t + '초마다 누르면 모두 경험치를 받아요. 없어지지 않아요', ring: () => '갖고 있으면 스킬 쿨타임 -' + pc(CFG.shop.it.ring[0]) + '. 셋까지 모여요', frost: () => C.frost.t + '초 동안 기본 공격이 가끔 느려지게 해요', flare: () => C.flare.t + '초 동안 타워 대포가 멀리서도 함께 쏴요', twin: () => '두 곳에 놓으면 문으로 오갈 수 있어요' };
  const NO = { hp: '체력이 가득해요', mp: '마나가 가득해요', fix: '타워가 멀쩡해요', home: '이미 타워 옆이에요', bar: '막을 몬스터가 없어요', time: '가까운 몬스터가 없어요', wing: '쓰러지면 저절로 써요', key: '지금은 못 열어요', seed: '타워 옆에 심어야 해요', pig: '아직 동전이 안 모였어요', ring: '갖고만 있으면 돼요', flare: '지금은 쏠 몬스터가 없어요', twin: '더 멀리 놓아야 해요' }, RF = ['fix', 'home', 'bar', 'key', 'seed', 'flare', 'twin'];
  const COL = { hp: 0xff5a6a, mp: 0x5aa8ff, fix: 0xffd166, home: 0x7fd8ff, bar: 0xffb35a, time: 0xffe08a, wing: 0xff9a3c, key: 0xff5fd2, seed: 0x9ae06a, vamp: 0xff4a5e, pig: 0xff9ec0, ring: 0xffd166, frost: 0x9fe4ff, flare: 0xffb04a, twin: 0x7fc4ff }, TAU = PI * 2, KEY6 = 'QWEASD', ic = k => `<img src="img/it/${k}.webp?v=${window.GAMEV || 0}" alt="" draggable="false">`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#itPad{position:fixed;right:var(--safe-right);bottom:var(--safe-bottom);width:0;height:0;z-index:23;pointer-events:none}#itPad[hidden]{display:none}
body.itOn #s0,body.itOn #s1,body.itOn #s2,body.itOn #s3,body.itOn #s4,body.itOn #s5{visibility:hidden!important}
#itPad button{position:absolute;width:var(--d);height:var(--d);padding:0;border-radius:50%;border:2px solid #ffd98a;background:radial-gradient(circle at 35% 28%,#5a4a86,#201a3c);display:grid;place-items:center;box-shadow:0 3px 8px #0008;font-family:Jua,sans-serif;color:#fff;pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:pointer}
#itPad button[hidden]{display:none}#itPad img{width:80%;height:80%;pointer-events:none;filter:drop-shadow(0 2px 2px #0009)}#itPad .nil{border:2px dashed #ffffff50;background:#141c3399;box-shadow:none;cursor:default}#itPad .dim img{opacity:.35;filter:grayscale(1)}
#itPad b{position:absolute;right:-2px;bottom:-3px;min-width:18px;font:400 14px/18px Jua,sans-serif;text-align:center;color:#3a2400;background:#ffd98a;border-radius:9px;padding:0 4px;box-sizing:border-box}
#itPad em{position:absolute;top:-6px;right:-5px;font:400 12px/1.2 Jua,sans-serif;background:#0b1510;border:1px solid #ffffff55;border-radius:8px;padding:0 4px}body.noKey #itPad em{display:none}
#itPad .sw{border-color:#fff;background:radial-gradient(circle at 35% 28%,#e0a83c,#7a4a12)}#itPad .sw.on{background:radial-gradient(circle at 35% 28%,#4a6fae,#1a2d55)}#itPad .sw svg{width:62%;pointer-events:none}#itPad button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#itPad .sw.new{animation:itNew .5s ease-in-out 5 alternate}@keyframes itNew{to{box-shadow:0 0 0 6px #ffe08aa0,0 0 18px 6px #ffb21f}}#itPad .no{animation:itNo .3s}#itPad .cd{position:absolute;inset:0;display:grid;place-items:center;font:400 19px/1 Jua,sans-serif;font-style:normal;text-shadow:0 0 4px #000,0 1px 3px #000;pointer-events:none}#itPad .rdy{border-color:#fff;box-shadow:0 0 0 3px #ff9ec0}
@keyframes itNo{25%{translate:-4px 0}75%{translate:4px 0}}
#itTip{position:fixed;z-index:44;display:flex;align-items:center;gap:8px;max-width:min(250px,calc(100vw - 16px));padding:6px 12px 7px 7px;border-radius:14px;background:#0d1a33f2;box-shadow:0 0 0 2px #ffd98a,0 6px 18px #0008;color:#ffe49a;font:400 17px/1.2 Jua,"Noto Sans KR",sans-serif;word-break:keep-all;pointer-events:none}#itTip[hidden]{display:none}#itTip img{width:40px;height:40px;flex:none}#itTip small{display:block;margin-top:2px;font-size:13.5px;line-height:1.3;color:#fff}
@media (prefers-reduced-motion:reduce){#itPad .sw.new,#itPad .no{animation:none}#itPad .sw.new{box-shadow:0 0 0 5px #ffe08a}}` }));
  const BAG = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M8 7V6a4 4 0 0 1 8 0v1M5 7h14l1.4 11a2.5 2.5 0 0 1-2.5 3H6.1a2.5 2.5 0 0 1-2.5-3z" fill="#fff3"/><path d="M9 13h6"/></svg>', SWD = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.5 4.5 9 15M4.5 4.5 15 15M6.5 13.5l4 4M17.5 13.5l-4 4M8 16l-3.5 3.5M16 16l3.5 3.5"/></svg>';
  const box = document.createElement('div'), tip = document.createElement('div'), sw = document.createElement('button'), B = []; box.id = 'itPad'; box.hidden = true; tip.id = 'itTip'; tip.hidden = true; tip.setAttribute('role', 'status'); sw.className = 'sw'; sw.type = 'button';
  for (let k = 0; k < 6; k++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; B.push(b); box.append(b); } box.append(sw); document.body.append(box, tip);
  let on = 0, sig = '', tipT = 0, hold = 0, held = 0, at = '';
  const me = () => Game.s && Game.s.p[Game.me], live = () => { const s = Game.s, w = s && s.wp && s.wp[Game.me]; return !!s && s.mode === 'wave' && C.on > 0 && !s.dl && !s.over && !s.camp && !(w && w.gone); };
  const dimOf = (s, p, id) => (s.rf && RF.includes(id)) || (id === 'hp' && p.hp >= p.mhp - .5) || (id === 'mp' && p.mp >= p.mmp - .5) || (id === 'fix' && s.t[0].hp >= s.t[0].mhp) || (id === 'key' && (s.no > 0 || s.wave < C.key.from)) || (id === 'pig' && s.time < (p.pg || 0)) || (id === 'seed' && (seedB(s) > C.seed.to || dist(p, s.t[0]) > C.seed.r)) || (id === 'flare' && !!s.clr);
  const left = (s, p, id) => id === 'pig' ? Math.max(0, Math.ceil((p.pg || 0) - s.time)) : 0, half = (s, p) => (s.tn || []).some(q => q.o === Game.me && !q.w);   // half: 쌍둥이 문을 하나만 놓은 상태
  function set(v) { on = v && live() ? 1 : 0; document.body.classList.toggle('itOn', !!on); sig = ''; if (on) { aimStop(false); sw.classList.remove('new'); } draw(); }
  function say(id, tx, sec, top) { tip.innerHTML = ic(id); const d = document.createElement('div'), t = document.createElement('small'); d.textContent = NM[id]; t.textContent = tx; d.append(t); tip.append(d); tip.hidden = false; tipT = performance.now() + sec * 1000; const r = sw.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, y = Math.max(8, Math.min(r.top, ...(on ? B.map(b => b.getBoundingClientRect().top) : [])) - h - 10); Object.assign(tip.style, { left: Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px', top: y + 'px' }); }
  function use(k) { const p = me(), q = p && p.bg && p.bg[k]; if (!q || !live()) return; Game.itPress = k + 1; }
  function no(id, tx) { const p = me(), k = p.bg.findIndex(q => q && ITK[q[0]] === id), b = B[k]; if (b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } say(id, tx, 1.4); snd('no'); }
  function draw() {
    const show = live(); if (box.hidden === show) box.hidden = !show; if (!show) { if (on) { on = 0; document.body.classList.remove('itOn'); } if (!tip.hidden) tip.hidden = true; sig = ''; return; }
    const s = Game.s, p = me(), P = PadE.P, pos = P.d + P.b.join(); if (pos !== at) { at = pos; box.style.setProperty('--d', P.d + 'px'); [...B, sw].forEach((b, i) => { const q = P.b[i > 5 ? 8 : i]; b.style.right = q[0] - P.d / 2 + 'px'; b.style.bottom = q[1] - P.d / 2 + 'px'; }); }
    box.style.visibility = PadE.on ? 'hidden' : '';
    const g = [on, p.bg.map(q => q ? q[0] * 4 + q[1] + (dimOf(s, p, ITK[q[0]]) ? 100 : 0) + left(s, p, ITK[q[0]]) * 1000 : 0), half(s, p)].join(); if (g === sig) return; sig = g;
    B.forEach((b, k) => { const q = p.bg[k]; b.hidden = !on; const id = q && ITK[q[0]], cd = q ? left(s, p, id) : 0; b.className = q ? dimOf(s, p, id) ? 'dim' : id === 'pig' || (id === 'twin' && half(s, p)) ? 'rdy' : '' : 'nil'; b.innerHTML = (q ? ic(ITK[q[0]]) + (q[1] > 1 ? `<b>${q[1]}</b>` : '') + (cd ? `<i class="cd">${cd}</i>` : '') : '') + `<em>${KEY6[k]}</em>`; b.setAttribute('aria-label', q ? NM[ITK[q[0]]] + ' ' + q[1] + '개' : '빈칸'); });
    const n = p.bg.reduce((a, q) => a + (q ? q[1] : 0), 0); sw.classList.toggle('on', !!on); sw.innerHTML = (on ? SWD : BAG) + (!on && n ? `<b>${n}</b>` : '') + '<em>G</em>'; { const k = bagAt(p, 'pig'), r = !on && k >= 0 && !left(s, p, 'pig'); sw.classList.toggle('rdy', r); } sw.setAttribute('aria-label', on ? '스킬로 돌아가기' : '아이템 ' + n + '개');
  }
  // 누르면(떼는 순간) 쓰고, 꾹 누르면 설명만
  const kOf = e => { const b = e.target.closest('#itPad button'); return b ? b === sw ? 6 : +b.dataset.k : -1; };
  box.addEventListener('pointerdown', e => { const k = kOf(e); if (k < 0 || e.button) return; e.preventDefault(); e.stopPropagation(); if (k === 6) { snd('btn'); return set(!on); } held = 0; clearTimeout(hold); try { e.target.closest('button').setPointerCapture(e.pointerId); } catch (er) {} const q = me().bg[k]; hold = setTimeout(() => { held = 1; if (q) say(ITK[q[0]], TX[ITK[q[0]]](), 3); }, 380); B[k].dataset.dn = 1; });
  box.addEventListener('pointerup', e => { const k = kOf(e); if (k < 0 || k > 5 || !B[k].dataset.dn) return; delete B[k].dataset.dn; clearTimeout(hold); if (!held) use(k); });
  box.addEventListener('pointercancel', () => { clearTimeout(hold); B.forEach(b => delete b.dataset.dn); });
  box.addEventListener('click', e => { if (e.detail) return; const k = kOf(e); k === 6 ? set(!on) : k >= 0 && use(k); });   // 화면 읽어 주기·엔터
  box.addEventListener('contextmenu', e => e.preventDefault());
  function key(e) {   // aim.js가 스킬보다 먼저 묻는다. 받았으면 true
    if (!live() || e.ctrlKey || e.metaKey || e.altKey) return false; if (e.code === 'KeyG') { if (!e.repeat) { snd('btn'); set(!on); } return true; }
    if (!on) return false; if (e.code === 'Escape') { set(0); return true; } const k = KEY6.indexOf((e.code || '').replace('Key', '')); if (k < 0 || !/^Key[A-Z]$/.test(e.code)) return false; if (!e.repeat) use(k); return true;
  }
  if (!T3) return { frame: draw, ev() { }, key, map() { }, get on() { return !!on; } };

  // ---- 땅 위의 상자와 빗장 ----
  const T = T3, M = {}, LIT = new T.MeshLambertMaterial({ color: 0xd2d2d2, vertexColors: true, flatShading: true, side: T.DoubleSide }), FLAT = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), root = new T.Group(), V = new Map(), bars = [], pops = []; let asked = 0, ready = 0, last = null, ht = null;
  function load() {
    if (asked || !window.GLTF || /[?&]nomodel/.test(location.search)) return; asked = 1;
    new GLTF.GLTFLoader().loadAsync('models/set/item-wave.glb?v=' + (window.GAMEV || 0)).then(g => {
      g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (!m.isMesh) return; const s = m.geometry, p = s.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3(), q = new T.BufferGeometry(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3); q.setAttribute('position', new T.BufferAttribute(a, 3)); q.setAttribute('color', s.attributes.color); q.setIndex(s.index); q.computeVertexNormals(); M[m.name] = q; }); ready = 1;
      for (const g of V.values()) root.remove(g); V.clear(); bars.splice(0).forEach(b => b && root.remove(b));   // 간단한 모양을 바꿔 그린다
    }).catch(e => console.warn('아이템 모델을 못 불러왔어요', e));
    new GLTF.GLTFLoader().loadAsync('models/set/item-wave2.glb?v=' + (window.GAMEV || 0)).then(g => { geos(g, M); for (const g of SD.values()) root.remove(g); SD.clear(); for (const g of DR.values()) root.remove(g); DR.clear(); }).catch(e => console.warn('새 아이템 모델을 못 불러왔어요', e));   // 시안 117
  }
  const SD = new Map(), DR = new Map(), MNM = { pig: 'l_pig', frost: 'l_frost' };
  const geos = (g, M) => { g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (!m.isMesh) return; const s = m.geometry, p = s.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3(), q = new T.BufferGeometry(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3); q.setAttribute('position', new T.BufferAttribute(a, 3)); q.setAttribute('color', s.attributes.color); q.setIndex(s.index); q.computeVertexNormals(); M[m.name] = q; }); };
  const one = n => { const o = new T.Mesh(M[n], /glow$/.test(n) ? FLAT : LIT); o.castShadow = !/glow$/.test(n); return o; }, old = {}, plain = (k, f, c) => new T.Mesh(old[k] || (old[k] = f()), new T.MeshLambertMaterial({ color: c, flatShading: true }));
  function thing(id) { const g = new T.Group(); const nm = MNM[id] || 'w_' + id; if (!M[nm]) { g.add(plain('b', () => new T.OctahedronGeometry(.42).translate(0, .5, 0), COL[id])); return g; } g.add(one(nm)); if (M[nm + 'glow']) g.add(one(nm + 'glow')); return g; }
  // ---- 심은 씨앗과 쌍둥이 문 (시안 117) ----
  const put = n => { const g = new T.Group(); if (M[n]) { g.add(one(n)); if (M[n + 'glow']) g.add(one(n + 'glow')); } else g.add(plain('b', () => new T.OctahedronGeometry(.42).translate(0, .5, 0), n[2] === 's' ? 0x62b84a : n === 'g_da' ? 0x5ab8ff : 0xff9a3a)); return g; };
  function plants(s, dt, now) {
    const L = s.sd || []; for (const [id, g] of SD) if (!L.some(q => q.id === id)) { root.remove(g); SD.delete(id); }
    for (const q of L) {
      const n = seedN(s, q), rp = n >= C.seed.n; let g = SD.get(q.id); if (!g || g.userData.n !== n) { const o = g; if (g) root.remove(g); g = new T.Group(); const b = put('g_s' + Math.min(3, n)); g.add(b); if (rp) { const r = new T.Mesh(RG, RM), h = halo(0xffe08a, 3); h.position.y = 1.5; r.position.y = .05; g.add(r, h); } g.position.set(X(q.x), 0, Z(q.y)); g.userData = { n, b, t: 0 }; root.add(g); SD.set(q.id, g); if (o && rd) stars(X(q.x), .8, Z(q.y), rp ? 24 : 12, [0x9ae06a, 0xffe08a, 0xffffff], 4, 5, .7); }
      const u = g.userData; u.t += dt; const e = Math.min(1, u.t / .4), sk = !rp && q.h > 0 && s.m.some(m => m.tm === s.mt && dist(m, q) < C.seed.near + 25); u.b.scale.setScalar(1.25 * (.6 + .4 * e + .25 * Math.sin(e * PI))); u.b.rotation.z = sk ? Math.sin(now / 45) * .14 : Math.sin(now / 700 + q.id) * .04; u.b.position.y = rp ? Math.abs(Math.sin(now / 500)) * .08 : 0;
      const w = rp ? 0 : q.h / C.seed.hp; if (u.w !== Math.round(w * 6)) { u.w = Math.round(w * 6); u.b.traverse(m => { if (m.isMesh && m.material !== FLAT) m.material = w > .08 ? (DRY[u.w] || (DRY[u.w] = new T.MeshLambertMaterial({ color: new T.Color(0xd2d2d2).lerp(new T.Color(0x8a6a4a), w), vertexColors: true, flatShading: true, side: T.DoubleSide }))) : LIT; }); }   // 밟힐수록 시든 색
    }
  }
  const DRY = {};
  function doors(s, dt, now) {
    const L = []; for (const q of s.tn || []) { L.push([q.o + 'a' + q.x + '_' + q.y, 'g_da', q.x, q.y, q.w]); if (q.w) L.push([q.o + 'b' + q.u + '_' + q.v, 'g_db', q.u, q.v, 1]); }
    for (const [k, g] of DR) if (!L.some(q => q[0] === k)) { if (rd) emit(g.position.x, 1, g.position.z, 'light', 12, 4, 4); root.remove(g); DR.delete(k); }
    for (const [k, n, x, y, w] of L) { let g = DR.get(k); if (!g) { g = put(n); g.position.set(X(x), 0, Z(y)); g.userData.t = 0; root.add(g); DR.set(k, g); } g.userData.t += dt; const e = Math.min(1, g.userData.t / .35); g.scale.set(1.15, 1.15 * (1 + 1.7 * (e - 1) ** 3 + .7 * (e - 1) ** 2), 1.15); g.rotation.y = Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z) * .6; const m = g.children[1]; if (m) { m.visible = !!w || Math.sin(now / 260) > -.2; } }
  }
  function chest() {
    const g = new T.Group(), l = new T.Group(); if (ready) { const m = one('lid'); m.position.set(0, -.5, .35); l.add(m); g.add(one('chest')); } else { const m = plain('l', () => new T.BoxGeometry(1.1, .3, .75).translate(0, .15, .35), 0xd89a3c); l.add(m); g.add(plain('c', () => new T.BoxGeometry(1.1, .5, .75).translate(0, .25, 0), 0x9a5a2a)); }
    l.position.set(0, .5, -.35); g.add(l); g.userData.lid = l; if (ready) { const w = one('chestglow'); w.visible = false; g.add(w); g.userData.glow = w; } return g;
  }
  const halo = (c, s) => { ht = ht || canvasTex(64, 64, (x, w) => { const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.45, '#fff6'); q.addColorStop(1, '#fff0'); x.fillStyle = q; x.fillRect(0, 0, w, w); }, 1, 1); const p = new T.Sprite(new T.SpriteMaterial({ map: ht, color: c, transparent: true, opacity: .26, blending: T.AdditiveBlending, depthWrite: false })); p.scale.setScalar(s); return p; };
  const RG = new T.RingGeometry(.86, .98, 40).rotateX(-PI / 2), RM = new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: .9, depthWrite: false });
  function bar(k) {   // 길목을 막은 빗장: 가운데 큰 빗장과 길 폭을 가로지르는 통나무
    const g = new T.Group(), side = k < 2, a = barAt(k), d = gDir(k); if (ready) { const o = one('w_bar'); o.scale.setScalar(3.4); g.add(o); }
    for (const [y, z] of [[.45, .1], [1.15, -.1]]) { const l = plain('g', () => new T.CylinderGeometry(.19, .19, 8.4, 8).rotateZ(PI / 2), y > 1 ? 0xa86a34 : 0x8a5428); l.position.set(0, y, z); l.castShadow = true; g.add(l); } for (const x of [-3.9, -1.9, 1.9, 3.9]) { const q = plain('p', () => new T.CylinderGeometry(.2, .26, 1.9, 7).translate(0, .95, 0), 0x6d7280); q.position.x = x; q.castShadow = true; g.add(q); }
    g.position.set(X(W / 2 + d[0] * a), 0, Z(H / 2 + d[1] * a)); g.rotation.y = DARKM ? Math.atan2(d[0], d[1]) : side ? PI / 2 : 0; return g;
  }
  function frame(s, dt, now) {
    draw(); if (tipT && performance.now() > tipT) { tipT = 0; tip.hidden = true; }
    if (!s || s.mode !== 'wave') { last = null; if (root.parent) { scene.remove(root); clear(); } return; } load(); if (root.parent !== scene) scene.add(root); if (last !== s) { if (!last || last.mode !== 'wave' || !Game.main) clear(); last = s; }
    const L = s.bx || []; for (const b of L) if (!V.has(b.id)) { const g = new T.Group(), c = chest(), r = new T.Mesh(RG, RM), h = halo(0xffd070, 2.6); h.position.y = .7; r.position.y = .05; g.add(c, r, h); g.position.set(X(b.x), 0, Z(b.y)); g.userData = { c, r, t: 0 }; root.add(g); V.set(b.id, g); }
    for (const [id, g] of V) { if (!L.some(b => b.id === id)) { root.remove(g); V.delete(id); continue; } const u = g.userData; u.t += dt; const k = Math.min(1, u.t / .5), e = 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; u.c.scale.setScalar(Math.max(.01, e)); u.c.position.y = k < 1 ? Math.sin(k * PI) * 1.2 : Math.abs(Math.sin(now / 900)) * .07; u.r.scale.setScalar(1 + .06 * Math.sin(now / 420)); }
    plants(s, dt, now); doors(s, dt, now); buffs(s, dt, now);
    for (let k = 0; k < 4; k++) { const v = s.br && s.br[k] > 0 ? s.br[k] : 0; if (v && !bars[k]) { bars[k] = bar(k); bars[k].userData.t = 0; root.add(bars[k]); } else if (!v && bars[k]) { emit(bars[k].position.x, .8, bars[k].position.z, 'earth', 16, 5, 4); root.remove(bars[k]); bars[k] = null; } if (bars[k]) { const u = bars[k].userData; u.t += dt; bars[k].position.y = -2 * (1 - Math.min(1, u.t / .25)) ** 2; bars[k].position.x += 0; bars[k].children.forEach(c => { c.rotation.z = v < 2 ? Math.sin(now / 45) * .012 : 0; }); } }
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i]; o.t += dt; if (o.t > o.life) { root.remove(o.g); pops.splice(i, 1); continue; } o.f(o, o.t / o.life); }
  }
  // 흡혈 사탕·서리 화살촉·지원 신호탄이 켜져 있는 동안: 영웅 머리 위에 작은 그림이 떠 있다
  const BF = new Map();
  function buffs(s, dt, now) {
    s.p.forEach((p, i) => { ['vamp', 'frost', 'flare'].forEach((id, k) => {
      const t = id === 'vamp' ? p.vp : id === 'frost' ? p.fw : s.fr && s.fr[1] === i ? s.fr[0] : 0, on = p.hp > 0 && itT(s, t), key = i + id; let g = BF.get(key); if (!on) { if (g) { root.remove(g); BF.delete(key); } return; }
      if (!g) { g = thing(id); g.scale.setScalar(.42); root.add(g); BF.set(key, g); } const h = heroAt(i), a = now / 520 + k * TAU / 3; g.visible = t - s.time > 3 || Math.sin(now / 90) > -.3; g.position.set(X(h.x) + Math.cos(a) * .95, .95 + Math.sin(now / 300 + k) * .1, Z(h.y) + Math.sin(a) * .95); g.rotation.y = -a;
    }); });
  }
  function clear() { for (const m of [SD, DR, BF]) { for (const g of m.values()) root.remove(g); m.clear(); } for (const g of V.values()) root.remove(g); V.clear(); bars.forEach(b => b && root.remove(b)); bars.length = 0; pops.splice(0).forEach(o => root.remove(o.g)); }
  const pop = (g, life, f) => { root.add(g); pops.push({ g, life, t: 0, f }); };
  function ev(e) {
    if (e.k !== 'it') return;
    if (e.w === 'frost') { emit(X(e.x), .9, Z(e.y), 'ice', 6, 3, 3, 0x9fe4ff); return; }
    if (e.w === 'pick') { stars(X(e.x), 1.4, Z(e.y), 28, [0xffd84a, 0xffffff, 0x9ae06a], 5, 8, .9); pillar(X(e.x), Z(e.y), 0xffe08a, .9, .7); snd(e.b === Game.me ? 'lv' : 'card', { x: e.x, y: e.y }); if (e.b === Game.me) { flashText('강화 +1', '#ffe08a'); buzz(20); } return; }
    if (e.w === 'die') { emit(X(e.x), .4, Z(e.y), 'earth', 14, 4, 3); snd('earth', { x: e.x, y: e.y }); return; }
    if (e.w === 'tp') { for (const [a, b, c] of [[e.x, e.y, 0x5ab8ff], [e.tx, e.ty, 0xff9a3a]]) { ringFx(X(a), Z(b), 1.6, c, .4); emit(X(a), 1, Z(b), 'light', 12, 4, 4, c); } snd('tele', { x: e.tx, y: e.ty }); return; } const mine = e.b === Game.me, x = X(e.x), z = Z(e.y), id = ITK[e.i], c = COL[id];
    if (e.w === 'box') { stars(x, .8, z, 14, [0xffd166, 0xfff0b0], 4, 6, .7); snd('card', { x: e.x, y: e.y }); }
    else if (e.w === 'full') { if (mine) { flashText('가방이 가득 찼어요', '#ffd98a'); sw.classList.remove('new'); void sw.offsetWidth; sw.classList.add('new'); } }
    else if (e.w === 'no') { if (mine) no(id, Game.s.rf && RF.includes(id) ? '여기서는 못 써요' : NO[id]); }
    else if (e.w === 'get') {   // 상자가 열리고 아이템이 떠올라 주인에게 간다
      const q = chest(); q.position.set(x, 0, z); if (q.userData.glow) q.userData.glow.visible = true; pop(q, .9, (o, k) => { q.userData.lid.rotation.x = -1.75 * Math.min(1, k * 4); q.scale.setScalar(k > .75 ? Math.max(.01, (1 - k) * 4) : 1); });
      const t = thing(id); pop(t, .95, (o, k) => { const h = heroAt(e.b), m = Math.max(0, k - .5) * 2; t.position.set(x + (X(h.x) - x) * m, .4 + Math.sin(Math.min(1, k * 1.6) * PI * .5) * 1.7 - m * .9, z + (Z(h.y) - z) * m); t.rotation.y = k * 6; t.scale.setScalar(1.15 * (1 - m * .7)); });
      stars(x, 1, z, 22, [0xffd166, 0xffffff, c], 5, 7, .8); snd(mine ? 'lv' : 'card', { x: e.x, y: e.y }); if (mine) { say(id, TX[id](), 2.8); if (!on) { sw.classList.remove('new'); void sw.offsetWidth; sw.classList.add('new'); } buzz(12); }
    } else if (e.w === 'use') {
      if (mine) { if (id !== 'wing') set(0); buzz(15); }
      const h = heroAt(e.b), hx = id === 'bar' ? x : X(h.x), hz = id === 'bar' ? z : Z(h.y);
      if (id === 'hp' || id === 'mp') { pillar(x, z, c, .8, .6); emit(x, 1, z, id === 'hp' ? 'light' : 'ice', 16, 3, 5, c); snd('shield', { x: e.x, y: e.y }); }
      else if (id === 'fix') { const t = Game.s.t[0], a = X(t.x), b = Z(t.y); pillar(a, b, 0xffd166, 1.6, .7); stars(a, 2.5, b, 26, [0xffd166, 0x9ae06a, 0xffffff], 5, 6, .8); snd('shield', { x: t.x, y: t.y }); }
      else if (id === 'home') { pillar(x, z, c, .9, .6); ringFx(x, z, 2.2, c, .5); const p = Game.s.p[e.b]; pillar(X(p.x), Z(p.y), c, .9, .6); snd('tele', { x: e.x, y: e.y }); }
      else if (id === 'bar') { emit(hx, .6, hz, 'earth', 24, 6, 5); shake = Math.max(shake, .22); snd('earth', { x: e.x, y: e.y }); }
      else if (id === 'time') { const r = Math.abs(X(e.x + C.time.r) - x); shock(x, z, r, c, .6); ringFx(x, z, r, c, 1.1); const t = thing('time'); t.scale.setScalar(1.8); pop(t, 1.2, (o, k) => { t.position.set(x, 1.9 + k * .5, z); t.rotation.z = Math.min(1, k * 2.5) * PI; t.scale.setScalar(1.8 * (k > .8 ? (1 - k) * 5 : 1)); }); snd('ice', { x: e.x, y: e.y }); }
      else if (id === 'wing') { pillar(x, z, 0xffa040, 1.2, .9); shock(x, z, 3.2, 0xff8a3c, .5); stars(x, 1, z, 34, [0xff8a3c, 0xffd166, 0xfff0c0], 6, 9, 1); emit(x, 1, z, 'fire', 20, 5, 6); snd('fire', { x: e.x, y: e.y }); if (mine) flashText('다시 일어났어요', '#ffb05a'); }
      else if (id === 'key') { const n = nestAt(e.g); pillar(X(n.x), Z(n.y), c, 1.6, .9); shock(X(n.x), Z(n.y), 4, c, .6); }
      else if (id === 'seed') { emit(x, .3, z, 'earth', 12, 3, 3); stars(x, .6, z, 10, [c, 0xffffff], 3, 4, .6); snd('earth', { x: e.x, y: e.y }); }
      else if (id === 'pig') { stars(x, 1.3, z, 18, [0xffd166, 0xfff0b0, c], 4, 6, .8); const t = thing('pig'); pop(t, .9, (o, k) => { const h = heroAt(e.b); t.position.set(X(h.x), 1.9 + Math.abs(Math.sin(k * PI * 2)) * .4, Z(h.y)); t.rotation.z = Math.sin(k * 26) * .25 * (1 - k); t.scale.setScalar(.8 * (k > .8 ? (1 - k) * 5 : 1)); }); snd('card', { x: e.x, y: e.y }); flashText('경험치 +' + e.v, '#ffb0cc'); }
      else if (id === 'vamp') { pillar(x, z, c, .8, .6); ringFx(x, z, 1.7, c, .5); snd('dark', { x: e.x, y: e.y }); }
      else if (id === 'frost') { emit(x, 1, z, 'ice', 18, 4, 5, c); ringFx(x, z, 1.7, c, .5); snd('ice', { x: e.x, y: e.y }); }
      else if (id === 'flare') { const t = thing('flare'); pop(t, 1.1, (o, k) => { t.position.set(x, 1 + k * k * 15, z); t.rotation.z = .55; t.scale.setScalar(1.3); if (Math.random() < .6) emit(x, t.position.y, z, 'fire', 2, 1.5, 1.5); }); const T0 = Game.s.t[0]; pillar(X(T0.x), Z(T0.y), c, 1.4, .8); snd('fire', { x: e.x, y: e.y }); }
      else if (id === 'twin') { const q = e.g === 2 ? 0xff9a3a : 0x5ab8ff; ringFx(x, z, 1.8, q, .5); emit(x, 1, z, 'light', 14, 4, 5, q); snd('tele', { x: e.x, y: e.y }); if (mine && e.g === 1) say('twin', '다른 곳에서 한 번 더 누르세요', 2.4); }
    }
  }
  const map = (c, s, cn) => { for (const q of s.sd || []) { const [x, y] = cn(q.x, q.y); c.fillStyle = seedN(s, q) >= C.seed.n ? '#ffe04a' : '#7fe05a'; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); } for (const q of s.tn || []) for (const [a, b, f] of q.w ? [[q.x, q.y, '#5ab8ff'], [q.u, q.v, '#ff9a3a']] : [[q.x, q.y, '#5ab8ff']]) { const [x, y] = cn(a, b); c.fillStyle = f; c.fillRect(x - 6, y - 9, 12, 18); } for (const b of s.bx || []) { const [x, y] = cn(b.x, b.y); c.fillStyle = '#0e1a33'; c.fillRect(x - 9, y - 8, 18, 16); c.fillStyle = '#ffd24a'; c.fillRect(x - 7, y - 6, 14, 12); c.fillStyle = '#7a4a12'; c.fillRect(x - 7, y - 1, 14, 2); } (s.br || []).forEach((v, k) => { if (!(v > 0)) return; const d = [[1, 0], [-1, 0], [0, -1], [0, 1]][k], a = barAt(k), [x, y] = cn(W / 2 + d[0] * a, H / 2 + d[1] * a); c.fillStyle = '#ffb35a'; k < 2 ? c.fillRect(x - 3, y - 18, 6, 36) : c.fillRect(x - 18, y - 3, 36, 6); }); };
  return { load, frame, ev, key, map, set, get on() { return !!on; } };
})();
