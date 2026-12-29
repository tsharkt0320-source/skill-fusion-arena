// 경로선·경로원 조준 화면 (시안 60·61, 사용자 결정 2026-12-24). 판정은 rules.js의 "경로선·경로원 조준"
// 버튼을 누르고 있으면 나만 보이는 경로선과 경로원이 나와 상대와 나 사이에서 시작하고, 끌거나 걸으면 원이 따라 움직인다. 손을 떼면 나간다
// 컴퓨터(마우스): 오른쪽 클릭 = 그 자리로 걷기, 스킬 글쇠(또는 버튼 클릭) = 경로선·경로원이 마우스를 따라다님, 글쇠를 떼면(또는 왼쪽 클릭) 발사, Esc = 취소 (떼면 나가는 것이 기본: 2026-12-28 사용자)
// 설정 "스킬 즉시시전"(AIMSET.cast, 처음에는 켜짐): 켜면 스킬 글쇠를 떼는 순간 마우스 자리로 나가고, 끄면 글쇠를 누른 뒤 클릭해야 나간다
// 쏜 순간부터는 둘 다 본다 ('cs' 알림의 tx·ty). 카드에 am이 없는 스킬은 예전처럼 누르면 바로 나간다
const AIMSET = { sens: 100, zoom: 125, cast: 1 };   // 끌기 민감도 %, 화면 확대 %, 컴퓨터 스킬 즉시시전
try { const o = JSON.parse(localStorage.getItem('sfa-aim') || '{}'); if (o.sens >= 50 && o.sens <= 200) AIMSET.sens = o.sens; if (o.zoom >= 100 && o.zoom <= 150) AIMSET.zoom = o.zoom; AIMSET.cast = o.cast === 0 ? 0 : 1; } catch (e) {}
const AIMC = { me: 0x0a7dff, ally: 0x1fae54, foe: 0xf0142d, off: 0x7b8494 }, AIM_DEAD = 9, AIM_PULL = 3.1;
let aimD = null, aimMouse = null, aimMine = null; const aimMarks = [];
const xb = document.createElement('div'); xb.id = 'xb'; xb.hidden = true; xb.textContent = '취소'; document.body.append(xb);

// ---- 어디를 노리나 ----
const aimMe = () => { const s = Game.s, v = s && s.p[Game.me], h = HV[Game.me]; return v ? Object.assign({}, v, h ? { x: h.x, y: h.y } : null) : null; };
function aimFoe(s, p, D) {   // 가운데를 잴 상대: 보이는 상대 영웅 먼저, 없으면 가까운 몬스터·미니언·타워
  const max = aimMax(D) * 2, me = Game.me;
  if (!s.co && s.mode !== 'wave') { const j = foeI(s, me, p), o = s.p[j]; if (o && o.hp > 0 && !hid(o) && dist(p, o) <= max) { const h = HV[j]; return h ? { x: h.x, y: h.y } : o; } }
  let b = null, bd = max; for (const m of s.m) if (foes(s, m.tm, me) && m.hp > 0 && spotI(m, me) && m.ty !== 'F' && dist(p, m) < bd) { bd = dist(p, m); b = m; }
  const T = !s.co && s.mode !== 'wave' && foeTower(s, me); if (T && T.hp > 0 && dist(p, T) < bd) b = T;
  return b;
}
function aimMid(p, D) {
  const o = aimFoe(Game.s, p, D); if (o) return [(o.x - p.x) / 2, (o.y - p.y) / 2];
  const d = faceDir(p), n = aimMax(D) * .55; return [d[0] * n, d[1] * n];
}
function aimWorld(dx, dy) {   // 화면에서 끈 쪽 → 땅의 쪽 (localInput의 걷기와 같은 규칙)
  const s = Game.s; if (viewTurned()) [dx, dy] = [-dy, dx];
  return Game.me & 1 && !s.co ? [-dx, -dy] : [dx, dy];
}
const aimEdge = v => Math.max(1, Math.min(3.5, 85 / Math.max(12, v)));   // 화면 끝에 가까운 버튼은 조금만 끌어도 멀리 간다
const aimRay = T3 ? new T3.Raycaster() : null, aimPl = T3 ? new T3.Plane(new T3.Vector3(0, 1, 0), 0) : null, aimHp = T3 ? new T3.Vector3() : null;
function aimAtMouse() {
  if (!aimMouse || !aimRay) return null; const r = cv.getBoundingClientRect();
  aimRay.setFromCamera(new T3.Vector2((aimMouse.x - r.left) / r.width * 2 - 1, 1 - (aimMouse.y - r.top) / r.height * 2), cam);
  aimPl.constant = 0; if (LANEM) for (let k = 0; k < 4 && aimRay.ray.intersectPlane(aimPl, aimHp); k++) aimPl.constant = -(aimPl.constant * -.3 + landY(aimHp.x, aimHp.z) * .7);   // 언덕·골짜기: 가리키는 땅의 높이에 맞춘다
  return aimRay.ray.intersectPlane(aimPl, aimHp) ? { x: aimHp.x * U + W / 2, y: aimHp.z * U + H / 2 } : null;
}
function aimNow() {   // 지금 경로원의 자리 { x, y, dx, dy, n }
  const p = aimMe(), D = aimD && SK[aimD.id]; if (!p || !D) return null;
  if (aimD.key) { const m = aimAtMouse(), b = m ? null : aimMid(p, D); return aimTo(p, m ? m.x : p.x + b[0], m ? m.y : p.y + b[1], D); }
  if (!aimD.moved) { aimD.base = aimMid(p, D); return aimTo(p, p.x + aimD.base[0], p.y + aimD.base[1], D); }
  const k = AIMSET.sens / 100 * AIM_PULL / camZoom(Game.s), dx = aimD.x - aimD.ox, dy = aimD.y - aimD.oy;
  const v = aimWorld(dx * k * aimEdge(dx > 0 ? innerWidth - 8 - aimD.ox : aimD.ox - 8), dy * k * aimEdge(dy > 0 ? innerHeight - 8 - aimD.oy : aimD.oy - 8));
  return aimTo(p, p.x + aimD.base[0] + v[0], p.y + aimD.base[1] + v[1], D);
}
const aimOverX = () => { if (!aimD || aimD.key) return false; const r = xb.getBoundingClientRect(); return Math.hypot(aimD.x - r.x - r.width / 2, aimD.y - r.y - r.height / 2) < r.width / 2 + 10; };

// ---- 누르기 · 끌기 · 떼기 ----
function aimCan(k) { const s = Game.s, v = s && !s.over && s.p[Game.me], sl = v && v.sk[k]; return !!(sl && v.hp > 0 && aimed(sl.id) && !again46(v, sl.id)); }
function aimBegin(o) {
  const v = Game.s.p[Game.me], sl = v.sk[o.k]; if (sl.cd > .8 || v.sil > .8 || (v.mp || 0) < castMana(v, sl)) { tryPress(o.k); return; }
  aimD = Object.assign(o, { id: sl.id, b: $(SLOTS[o.k]) }); aimD.b.classList.add('aiming'); if (o.key) cv.style.cursor = 'crosshair'; else xb.hidden = false; buzz(8);
}
function aimStop(go) {
  if (!aimD) return; const over = aimOverX() || (!go && !!aimD.key), still = go && !aimD.key && !aimD.moved;
  const k = aimD.k, L = go && !aimOverX() ? aimNow() : null, p = L && aimMe();
  aimD.b.classList.remove('aiming'); aimD = null; cv.style.cursor = ''; xb.hidden = true; xb.classList.remove('on');
  if (L) { Game.aimAt = [Math.round(L.x - p.x), Math.round(L.y - p.y)]; Game.skPress = k; tryPress(k); }
  if (Tutor.on) Tutor.aim(over, still);
}
$('pad').addEventListener('pointerdown', e => {
  const b = e.target.closest('.sk'), k = b ? SLOTS.indexOf(b.id) : -1; if (k < 0 || !aimCan(k)) return;
  e.stopPropagation(); e.preventDefault();
  if (e.pointerType === 'mouse') { const same = aimD && aimD.k === k; aimStop(false); if (!same) aimBegin({ k, key: 'mouse' }); return; }
  if (aimD) return;
  aimBegin({ k, pid: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, moved: false });
  if (aimD) try { b.setPointerCapture(e.pointerId); } catch (er) {}
}, true);
addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') aimMouse = { x: e.clientX, y: e.clientY };
  if (!aimD || aimD.key || e.pointerId !== aimD.pid) return; aimD.x = e.clientX; aimD.y = e.clientY;
  const d = Math.hypot(aimD.x - aimD.ox, aimD.y - aimD.oy);
  if (!aimD.moved && d >= AIM_DEAD) { aimNow(); aimD.moved = true; aimD.ox += (aimD.x - aimD.ox) / d * AIM_DEAD; aimD.oy += (aimD.y - aimD.oy) / d * AIM_DEAD; }   // 떨림은 무시하고, 원이 튀지 않게 거기서부터 잰다
  xb.classList.toggle('on', aimOverX());
}, true);
addEventListener('pointerup', e => { if (aimD && !aimD.key && e.pointerId === aimD.pid) aimStop(true); }, true);
addEventListener('pointercancel', e => { if (aimD && !aimD.key && e.pointerId === aimD.pid) aimStop(false); }, true);
addEventListener('blur', () => aimStop(false));
// ---- 컴퓨터 ----
const pcOn = () => { const s = Game.s; return !!s && !s.over && !s.camp && !(s.gp > 0) && !$('pad').hidden; }, PC_UI = 'button,input,select,label,a,.card3,.sk,#sndBox';
let pcRun = false;   // 오른쪽 단추를 누른 채 끄는 중
function pcGo(mark) {   // 마우스가 가리키는 땅으로 걷기
  const m = aimAtMouse(), p = aimMe(); if (!m || !p || p.hp <= 0) return;
  const x = Math.max(R + 40, Math.min(W - R - 40, m.x)), y = Math.max(LANE_T + R, Math.min(LANE_B - R, m.y));
  Game.goTo = { x, y, best: 1e9, t: 0 }; if (mark) ringFx(X(x), Z(y), .55, 0x7dff9a, .35);
}
addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || !pcOn()) return; const ui = e.target.closest && e.target.closest(PC_UI);
  aimMouse = { x: e.clientX, y: e.clientY };
  if (e.button === 2) { e.preventDefault(); e.stopImmediatePropagation(); if (!ui) { pcRun = true; pcGo(true); } }
  else if (e.button === 0 && aimD && aimD.key && !ui) { e.preventDefault(); e.stopImmediatePropagation(); aimStop(true); }
}, true);
// 마우스는 단추 하나를 누른 채 다른 단추를 누르면 pointerdown이 안 온다: 오른쪽을 누른 채 왼쪽 클릭으로 쏘기, 왼쪽을 누른 채 오른쪽 클릭으로 걷기
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return; aimMouse = { x: e.clientX, y: e.clientY };
  if (!(e.buttons & 2) || !pcOn()) pcRun = false; if (!pcOn()) return;
  const ui = e.target.closest && e.target.closest(PC_UI);
  if (e.button === 0 && (e.buttons & 1) && !ui && aimD && aimD.key) aimStop(true);
  if (e.button === 2 && (e.buttons & 2) && !ui) { pcRun = true; pcGo(true); } else if (pcRun) pcGo(false);
}, true);
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') pcRun = false; }, true);
addEventListener('contextmenu', e => { if (Game.s && e.target.tagName !== 'INPUT') e.preventDefault(); });
// 스킬 글쇠: 누르면 경로원이 마우스를 따라다닌다. 즉시시전을 켰으면 떼는 순간 나가고, 껐으면 떼도 그대로 있다가 왼쪽 클릭(또는 같은 글쇠 한 번 더)에 나간다. Esc면 취소, 다른 스킬이면 그 스킬로 바꾼다
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !Game.s) return;
  if (typeof ItemE !== 'undefined' && (DarkE.key(e) || ItemE.key(e) || (typeof ShopE !== 'undefined' && ShopE.key(e)))) { e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (e.code === 'Escape' && Lens.key(e)) { e.stopImmediatePropagation(); return; }
  if (e.code === 'Escape' && aimD) { aimStop(false); e.stopImmediatePropagation(); return; }
  const k = typeof KEYMAP === 'undefined' ? undefined : KEYMAP[e.code]; if (k === undefined || (baseButtons.length && BASE_SLOTS.includes(k))) return;
  if (Lens.key(e, k)) { aimStop(false); return; }
  if (!aimCan(k)) { if (!e.repeat) aimStop(false); return; }
  e.stopImmediatePropagation(); if (e.repeat) return; if (aimD && aimD.k === k) { aimStop(true); return; }
  aimStop(false); aimBegin({ k, key: e.code });
}, true);
addEventListener('keyup', e => { if (AIMSET.cast && aimD && aimD.key === e.code) aimStop(true); }, true);

// ---- 바닥 그림: 경로선(띠) + 경로원(고리). 내 것은 파랑, 친구는 초록, 상대는 빨강 ----
const aimMt = (c, o) => new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide });
const aimGeo = {}, aimG = (k, f) => aimGeo[k] || (aimGeo[k] = f().rotateX(-PI / 2));
function aimDraw(c) {
  const g = new T3.Group(), add = (geo, col, o) => { const m = new T3.Mesh(geo, aimMt(col, o)); m.renderOrder = 2; g.add(m); return m; }, q = { g, strips: [], dots: [] };
  for (let k = 0; k < 5; k++) q.strips.push(add(aimG('p', () => new T3.PlaneGeometry(1, 1).translate(0, .5, 0).rotateZ(PI)), c, .5));
  for (let k = 0; k < 9; k++) q.dots.push(add(aimG('d', () => new T3.CircleGeometry(.24, 14)), c, .95));
  q.ring = add(aimG('r', () => new T3.RingGeometry(.9, 1, 48)), c, 1); q.disc = add(aimG('c', () => new T3.CircleGeometry(1, 48)), c, .28); q.edge = add(aimG('e', () => new T3.RingGeometry(1, 1.06, 48)), 0xffffff, .95); q.fill = add(aimG('c'), c, .3);
  q.col = [...q.strips, ...q.dots, q.ring, q.disc, q.fill]; g.position.y = .09; scene.add(g); return q;
}
const aimKill = q => { scene.remove(q.g); q.g.children.forEach(m => m.material.dispose()); };
function aimLay(q, x, y, L, id, r, fill) {
  const D = SK[id], am = D.am, n = L.n / U, ru = am === 'E' ? 0 : r / U, long = am === 'E' ? aimMax(D) / U : Math.max(.05, n - ru), wide = D.kind === 'wave' ? 2 * (D.w || 60) / 2 / U : D.w ? D.w / U : Math.max(am === 'C' ? 1.05 : .75, 2 * (D.r || 0) / U);
  const fan = am === 'E' && D.fan ? Math.max(2, Math.min(5, D.cnt || 3)) : 1;
  q.g.position.set(X(x), .09, Z(y)); q.g.rotation.y = Math.atan2(L.dx, L.dy);
  q.strips.forEach((m, k) => { m.visible = am !== 'B' && k < fan; m.scale.set(fan > 1 ? .5 : wide, 1, long); m.rotation.y = fan > 1 ? (k / (fan - 1) - .5) * D.fan * 2 : 0; });
  if (D.kind === 'wall') q.strips.forEach((m, k) => {   // 얼음 결계: 나를 중심으로 한 원의 접선 방향으로 놓인 벽 (띠 하나 + 앞뒤 테두리)
    const w = D.half * 2 / U, th = D.th / U; m.visible = k < 3; m.rotation.y = 0; m.scale.set(w, 1, k ? .09 : th * 2); m.position.z = n + (k === 1 ? -th - .09 : k === 2 ? th : -th);
  }); else for (const m of q.strips) m.position.z = 0;
  q.dots.forEach((m, k) => { m.visible = am === 'B'; m.position.z = (k + 1) * long / 10; });
  for (const m of [q.ring, q.disc, q.edge, q.fill]) { m.visible = ru > 0; m.position.z = n; m.scale.set(ru, 1, ru); }
  q.fill.visible = ru > 0 && fill > 0; q.fill.scale.set(ru * fill || .01, 1, ru * fill || .01);
}
const aimPaint = (q, c) => { if (q.c !== c) { q.c = c; for (const m of q.col) m.material.color.setHex(c); } };
const aimColor = a => a === Game.me ? AIMC.me : Game.s && (Game.s.co || mySide(a)) ? AIMC.ally : AIMC.foe;
function aimMark(e) {   // 'cs' 알림: 쏜 순간부터 터질 때까지 둘 다 본다
  const id = SKI[e.id], D = SK[id], s = Game.s; if (!D || !D.am || e.tx === undefined || !scene) return false;
  const n = Math.max(1, Math.hypot(e.tx - e.x, e.ty - e.y)), L = { x: e.tx, y: e.ty, dx: (e.tx - e.x) / n, dy: (e.ty - e.y) / n, n }, w = D.wind || D.delay || 0, dur = w + (D.v ? (D.am === 'E' ? aimMax(D) : n) / D.v : 0) + ((D.cnt || 1) - 1) * (D.gap || 0);
  const q = aimDraw(aimColor(e.a)), r = aimR(slotOf(s.p[e.a], id), D); aimLay(q, e.x, e.y, L, id, r, .01);
  aimMarks.push({ q, a: e.a, id, x: e.x, y: e.y, L, r, t: 0, dur: Math.max(.15, D.am === 'E' ? w + .25 : dur), left: D.cnt && D.am !== 'E' ? D.cnt : 1 }); return true;
}
function aimSx(e) {   // 'sx' 알림 aim: 터짐 (r이 0이면 하나를 잡음)
  if (e.w !== 'aim') return false; const id = SKI[e.id], D = SK[id], x = X(e.x), z = Z(e.y), col = pcol(id) || hexN(CATC[D.cat] || '#7fd8ff');
  const i = aimMarks.findIndex(m => m.a === e.a && m.id === id); if (i >= 0 && --aimMarks[i].left <= 0) { aimKill(aimMarks[i].q); aimMarks.splice(i, 1); }
  if (!e.r) { burst(x, .8, z, col, 1.2, .22); return true; }
  const u = e.r / U; if (['gravity', 'spread'].includes(id)) return true;
  ringFx(x, z, u, D.am === 'D' ? 0xc9d1d9 : col, .35); if (D.am === 'D') return true;
  ringFx(x, z, u * .65, 0xffffff, .25); burst(x, .5, z, col, u * 1.5, .3); if (D.am !== 'B') snd('blast', { v: .5, gap: 70, x: e.x, y: e.y });
  const m = new T3.Mesh(aimG('c', () => new T3.CircleGeometry(1, 48)), aimMt(col, .5)); m.position.set(x, .1, z); m.scale.set(u, 1, u); scene.add(m); aimFade.push({ m, t: 0 }); return true;
}
const aimFade = [];
function aimClear() { aimStop(false); Game.goTo = null; pcRun = false; for (const m of aimMarks) aimKill(m.q); aimMarks.length = 0; for (const f of aimFade) { scene.remove(f.m); f.m.material.dispose(); } aimFade.length = 0; if (aimMine) aimMine.g.visible = false; }

// ---- 화면 확대 ---- 높이는 그대로 두고 크게 본다. 보스전은 패턴이 다 보여야 해서 그대로
const camZoom = s => !s || s.bo ? 1 : AIMSET.zoom / 100;
function aimFrame(s, dt) {   // 매 장면 (ui.js frame, 카메라를 놓기 전)
  const zm = camZoom(s); if (cam.zoom !== zm) { cam.zoom = zm; cam.updateProjectionMatrix(); }
  if (!s) { if (aimMarks.length || aimD) aimClear(); return; }
  const v = s.p[Game.me]; if (aimD && (s.over || s.gp || !v || v.hp <= 0 || !v.sk[aimD.k] || v.sk[aimD.k].id !== aimD.id || $('pad').hidden)) aimStop(false);
  const L = aimNow(); if (L && !aimMine) aimMine = aimDraw(AIMC.me); if (aimMine) aimMine.g.visible = !!L;
  if (L) { const p = aimMe(); aimLay(aimMine, p.x, p.y, L, aimD.id, aimR(v.sk[aimD.k], SK[aimD.id]), 0); aimPaint(aimMine, aimOverX() ? AIMC.off : AIMC.me); }
  for (let k = aimMarks.length - 1; k >= 0; k--) {
    const m = aimMarks[k]; m.t += dt; if (m.t > m.dur + .3) { aimKill(m.q); aimMarks.splice(k, 1); continue; }
    aimLay(m.q, m.x, m.y, m.L, m.id, m.r, Math.min(1, m.t / m.dur));
  }
  for (const z of s.zn) if (z.o < s.p.length) { const u = ZV.get(z.id); if (u && aimMarks.some(m => m.a === z.o && (z.k === 'line' ? Math.hypot(m.x - z.x, m.y - z.y) < 8 : Math.hypot(m.L.x - z.x, m.L.y - z.y) < 8))) u.g.visible = false; }   // 예전 빨간 예고는 경로원이 대신한다 (떨어지는 유성은 그대로)
  for (let k = aimFade.length - 1; k >= 0; k--) { const f = aimFade[k]; f.t += dt; if (f.t > .4) { scene.remove(f.m); f.m.material.dispose(); aimFade.splice(k, 1); } else f.m.material.opacity = .5 * (1 - f.t / .4); }
}
function aimMana(e) { if (e.b !== Game.me) return; const b = $('mpB'); if (!b) return; b.classList.remove('back'); void b.offsetWidth; b.classList.add('back'); }   // 맞혀서 마나를 돌려받음: 마나 막대가 반짝

// ---- 설정 창에 두 줄 더하기 (sound.js의 창) ----
{
  const mk = (k, n, a, b) => { const l = document.createElement('label'); l.className = 'aim-set'; l.innerHTML = n + '<input type="range" min="' + a + '" max="' + b + '" step="5" data-a="' + k + '"><b></b>'; return l; };
  const save = () => { try { localStorage.setItem('sfa-aim', JSON.stringify(AIMSET)); } catch (er) {} };
  const q = document.createElement('div'); q.className = 'aim-q'; q.innerHTML = '<span>스킬 즉시시전<small></small></span><div id="aimQ" role="group" aria-label="스킬 즉시시전"><button data-c="1">켜기</button><button data-c="0">끄기</button></div>';   // 컴퓨터에서만 보인다 (index.html)
  const at = $('sndBtns'); at.after(mk('sens', '끌기 민감도', 50, 200), mk('zoom', '화면 확대', 100, 150), q); const cast = () => { q.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.c === AIMSET.cast))); q.querySelector('small').textContent = AIMSET.cast ? '키를 눌러 조준하고, 떼면 바로 나가요' : '키를 누른 뒤 마우스를 클릭하면 나가요'; }; cast();
  $('aimQ').onclick = e => { const b = e.target.closest('button'); if (!b) return; AIMSET.cast = +b.dataset.c; b.blur(); cast(); save(); };
  const show = () => sndBox.querySelectorAll('input[data-a]').forEach(i => { i.value = AIMSET[i.dataset.a]; i.nextElementSibling.textContent = AIMSET[i.dataset.a]; }); show();
  sndBox.addEventListener('input', e => { const k = e.target.dataset.a; if (!k) return; AIMSET[k] = +e.target.value; show(); save(); });
}
