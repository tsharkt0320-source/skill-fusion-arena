// 화면 UI: 시간·레벨·카드·스킬 버튼, 매 프레임 그리기, 조작 연결, 시작.
// ---- 위 가운데: 시간, 레벨, 카드 / 오른쪽 아래: 스킬 버튼 ----
const SLOTS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F'];
// 오라 효과 글: 지금 레벨 기준 세기
function auraDesc(p, id) {
  const k = auraV(p, id);
  if (id === 'aPow') return '주는 피해 +' + Math.round(k * 100) + '%';
  if (id === 'aHp') return '초당 체력 +' + (k * lvScale(p.lv)).toFixed(1);
  if (id === 'aSpd') return '이동 속도 +' + Math.round(k * 100) + '%';
  if (id === 'aLeech') return '준 피해의 ' + Math.round(k * 100) + '% 회복';
  return '';
}
const ELI = { fire: '🔥', ice: '❄️', earth: '🪨', thunder: '⚡', wind: '💨', poison: '☠️', light: '✨', dark: '🌑' };   // 속성 아이콘
const CATN = { atk: '공격', aura: '오라', sum: '소환', move: '이동·방어' }, CATC = { atk: '#ff8a5c', aura: '#ffd166', sum: '#b98cff', move: '#7fd8ff' };
function cardInfo(p, c) {
  if (c[0] === 'j') { const J = JOB[c[1]]; return { ty: '1차 전직', n: J.n, sub: SK[J.evo[0]].n + ' → ' + SK[J.evo[1]].n, col: c[1] === 'knight' ? '#c9d1d9' : '#b98cff' }; }
  if (c[0] === 'e') { const n = soN(p, c[1]); return { ty: '속성 소켓 · ' + (n ? n + 1 + '개째' : '새 속성'), n: ELN[c[1]], sub: SOD[c[1]][Math.min(2, n)], col: hex(ELC[c[1]]) }; }
  if (c[0] === 'n') { const D = SK[c[1]]; return { ty: '새 스킬 · ' + ELN[c[2]], n: D.n, sub: D.desc, col: hex(ELC[c[2]]) }; }
  if (c[0] === 'u') { const sl = p.sk[c[1]]; if (!sl) return { ty: '강화', n: '?', sub: '', col: '#888' }; return { ty: '강화 · ' + ELN[sl.el], n: SK[sl.id].n, sub: 'Lv' + sl.lv + ' → ' + (sl.lv + 1) + ' · 피해 +18%', col: hex(ELC[sl.el]) }; }
  if (c[0] === 'p' || c[0] === 'f') {
    const sl = p.sk[c[1]]; if (!sl) return { ty: '강화', n: '?', sub: '', col: '#888' }; const D = SK[sl.id], aura = D.cat === 'aura';
    return { ty: c[0] === 'p' ? '강화 · 위력' : '강화 · 효율', n: D.n, sub: 'Lv' + sl.lv + ' → ' + (sl.lv + 1) + ' · ' + (c[0] === 'f' ? '마나 -10% · 쿨 -8%' : aura ? '효과 +20%' : '피해·효과 +15%'), col: c[0] === 'p' ? '#ffb347' : '#7fd8ff' };
  }
  return { ty: '체력', n: '최대 체력 +30', sub: '모든 스킬이 최고 단계', col: '#6fdc7c' };
}
function updateUI(v, s, dt) {
  const left = Math.max(0, GAME_T - (s.time || 0)), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  if (s.mode === 'wave') {
    const n = s.m.filter(m => m.hp > 0 && m.tm === 1).length;
    setText('clock', '웨이브 ' + s.wave + '/' + WAVE_N + (s.wel && s.wel.length ? ' ' + s.wel.map(e => ELI[e]).join('') : ''));
    setText('wave', s.dead ? '다시 일어나기 ' + Math.ceil(s.rsp) + '초' : n ? '남은 적 ' + n : s.wave >= WAVE_N ? '' : '다음 웨이브 ' + Math.max(0, Math.ceil(s.next - s.time)) + '초');
  } else {
  setText('clock', mm + ':' + String(ss).padStart(2, '0'));
  setText('wave', (s.time || 0) < FIRST_WAVE ? '첫 웨이브 ' + Math.ceil(FIRST_WAVE - s.time) + '초' : '다음 웨이브 ' + Math.ceil(WAVE_T - ((s.time - FIRST_WAVE) % WAVE_T)) + '초');
  }
  setText('lvT', 'Lv ' + v.lv); setText('jobT', v.v2 ? '' : JOB[v.job].n + (v.el ? ' · ' + ELN[v.el] : ''));
  $('mprow').hidden = !v.v2; $('auras').hidden = !v.v2;
  if (v.v2) {
    const hk = Math.max(0, v.hp) / v.mhp; $('hpB').style.width = (hk * 100).toFixed(1) + '%'; $('hpB').style.background = hk > .5 ? '#4ee06a' : hk > .25 ? '#ffd166' : '#ff5a5a';
    setText('hpT', Math.max(0, Math.ceil(v.hp)) + ' / ' + Math.round(v.mhp));
    $('mpB').style.width = (v.mp / v.mmp * 100).toFixed(1) + '%'; setText('mpT', Math.floor(v.mp) + ' / ' + v.mmp);
    // 왼쪽 위: 오라 이름·레벨은 세로로, 그 옆에 속성 아이콘 (넣은 개수만큼)
    const al = v.sk.filter(x => SK[x.id].cat === 'aura').map(x => SK[x.id].n + ' Lv.' + x.lv), so = v.so || [];
    const icons = [...new Set(so)].map(e => ELI[e].repeat(soN(v, e))).join(''), at = al.join('|') + '#' + icons;
    if (Game.auraSig !== at) {
      Game.auraSig = at; const box = $('auras'); box.innerHTML = '';
      const col = document.createElement('div'); col.className = 'col';
      for (const t of al) { const e = document.createElement('span'); e.textContent = t; col.append(e); }
      box.append(col);
      if (icons) { const e = document.createElement('span'); e.className = 'soi'; e.textContent = icons; e.title = [...new Set(so)].map(x => ELN[x] + ' ' + soN(v, x)).join(', '); box.append(e); }
    }
  }
  $('xpB').style.width = (v.lv >= MAX_LV ? 100 : (v.exp || 0) / EXP_NEED(v.lv) * 100).toFixed(1) + '%';
  Game.lvFlash = Math.max(0, Game.lvFlash - dt); $('lvrow').classList.toggle('flash', Game.lvFlash > 0);
  // 스킬 버튼 (묶여 있는 동안 어둡게)
  $('pad').classList.toggle('held', (v.lock || 0) > 0.05); $('pad').classList.toggle('v2', !!v.v2);
  for (let k = 0; k < 8; k++) {
    const b = $(SLOTS[k]), sl = v.sk[k], D = sl && SK[sl.id], sig = (v.v2 ? 'v' : '') + (sl ? sl.id + sl.lv + sl.el + (sl.ef || 0) : '-');
    if (Game.slotSig[k] !== sig) {
      Game.slotSig[k] = sig;
      b.hidden = v.v2 ? !sl || D.cat === 'aura' : k >= 4;   // 오라는 버튼 없음
      if (sl && v.v2) { b.className = 'sk'; b.style.borderColor = CATC[D.cat]; b.innerHTML = D.n + '<span class="lv">Lv' + sl.lv + ' · ' + Math.round(manaOf(v, sl)) + '</span><em>' + KEYS[k] + '</em><span class="cdv" hidden></span>'; }
      else if (sl) { b.className = 'sk'; b.style.borderColor = hex(ELC[sl.el]); b.innerHTML = SK[sl.id].n + '<span class="lv">Lv' + sl.lv + ' · ' + ELN[sl.el] + '</span><em>' + KEYS[k] + '</em><span class="cdv" hidden></span>'; }
      else { b.className = 'sk empty'; b.style.borderColor = ''; b.innerHTML = '빈 칸<em>' + KEYS[k] + '</em>'; }
    }
    if (v.v2 && sl) b.classList.toggle('nomp', (v.mp || 0) < manaOf(v, sl));
    const o = b.querySelector('.cdv'); if (o && sl) { if (sl.cd > 0.05) { o.hidden = false; const t = sl.cd < 1 ? sl.cd.toFixed(1) : String(Math.ceil(sl.cd)); if (o.textContent !== t) o.textContent = t; } else o.hidden = true; }
  }
  $('sU').hidden = !!v.v2 && !USE_ULT; $('sD').hidden = !!v.v2 && !USE_DODGE;
  const ub = $('sU'), u = v.ult, usig = u ? u.id : (v.job === 'none' && !v.v2 ? 'none' : 'lock');
  if (Game.slotSig.u !== usig) {
    Game.slotSig.u = usig;
    if (u) { ub.className = 'sk ult'; ub.innerHTML = SK[u.id].n + '<span class="lv">궁극기</span><em>Shift</em><span class="cdv" hidden></span>'; }
    else { ub.className = 'sk ult locked'; ub.innerHTML = '궁극기<span class="lv">Lv' + ULT_LV + '에 열림</span>'; }
  }
  const uo = ub.querySelector('.cdv'); if (uo && u) { if (u.cd > 0.05) { uo.hidden = false; const t = String(Math.ceil(u.cd)); if (uo.textContent !== t) uo.textContent = t; } else uo.hidden = true; }
  // 회피 버튼: 남은 횟수 점, 다음 1번이 차기까지 남은 시간
  const dn = Math.floor(v.dg === undefined ? DG_MAX : v.dg), dsig = dn + '|' + (dn < DG_MAX ? Math.ceil(v.dgT || 0) : 0) + '|' + ((v.pf || 0) > 0);
  if (Game.slotSig.dg !== dsig) {
    Game.slotSig.dg = dsig; const db = $('sD');
    db.className = 'sk dodge' + (dn < 1 ? ' empty0' : '') + ((v.pf || 0) > 0 ? ' perf' : '');
    db.innerHTML = '회피<span class="lv">' + '●'.repeat(dn) + '○'.repeat(Math.max(0, DG_MAX - dn)) + (dn < DG_MAX ? ' ' + Math.ceil(v.dgT || 0) + '초' : '') + '</span><em>Space</em>';
  }
  // 카드: 고른 뒤 방장 답이 오기 전에는 숨긴다 (1초 지나도 그대로면 다시 보여 준다)
  const cnt = pkCount(v), of = v.pk.of || [], sig = JSON.stringify(of) + cnt + '|' + v.pk.rr;
  if (Game.pickSig && (Game.pickSig !== sig || performance.now() - Game.pickAt > 1000)) Game.pickSig = '';
  const show = of.length > 0 && !Game.pickSig && !s.over;
  const box3 = $('cards'); box3.hidden = !show;
  if (show && Game.cardSig !== sig + v.sk.map(x => x.lv).join()) {
    Game.cardSig = sig + v.sk.map(x => x.lv).join(); box3.innerHTML = '';
    of.forEach((c, k) => {
      const ci = cardInfo(v, c), b = document.createElement('button'); b.className = 'card3'; b.style.borderColor = ci.col;
      b.innerHTML = '<em>' + (k + 1) + '</em><span class="ty"></span><b></b><span class="sub"></span>';
      b.querySelector('.ty').textContent = ci.ty; b.querySelector('b').textContent = ci.n; b.querySelector('.sub').textContent = ci.sub;
      b.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); choosePick(k + 1); });
      box3.append(b);
    });
    const meta = document.createElement('div'); meta.className = 'cmeta';
    const n = document.createElement('span'); n.textContent = '카드 ' + cnt + '장'; meta.append(n);
    if (pkFirst(v) !== 'job' && v.pk.rr > 0) { const r = document.createElement('button'); r.textContent = '다시 뽑기 ' + v.pk.rr + ' (4)'; r.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); chooseReroll(); }); meta.append(r); }
    box3.append(meta);
  }
}
const txtCache = {};
function setText(id, t) { if (txtCache[id] !== t) { txtCache[id] = t; $(id).textContent = t; } }
function pickBusy(v) { const sig = JSON.stringify(v.pk.of) + pkCount(v) + '|' + v.pk.rr; const busy = Game.pickSig === sig && performance.now() - Game.pickAt < 1000; return busy ? null : sig; }
function choosePick(k) { const s = Game.s; if (!s || s.over) return; const v = s.p[Game.me]; if (!v.pk.of || k > v.pk.of.length) return; const sig = pickBusy(v); if (!sig) return; Game.pkPress = k; Game.pickSig = sig; Game.pickAt = performance.now(); }
function chooseReroll() { const s = Game.s; if (!s || s.over) return; const v = s.p[Game.me]; if (!v.pk.of || !v.pk.of.length || v.pk.rr <= 0 || pkFirst(v) === 'job') return; const sig = pickBusy(v); if (!sig) return; Game.rrPress = true; Game.pickSig = sig; Game.pickAt = performance.now(); }

function resize() {
  VW = innerWidth; VH = innerHeight;
  if (rd) { rd.setSize(VW, VH, false); cam.aspect = VW / VH; cam.fov = VW < VH ? 66 : 42; cam.updateProjectionMatrix(); }
  checkRotate();
}
function checkRotate() { $('rotate').hidden = true; }   // 세로 화면도 된다 (카메라가 길을 따라 본다)
addEventListener('resize', resize);

let lastF = performance.now(), idleT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!rd) return;
  const dt = Math.min(0.05, (now - lastF) / 1000); lastF = now; idleT += dt;
  const s = Game.s; let focusX = Math.sin(idleT * 0.12) * 7, focusZ = 0, side = 1;
  if (s) {
    const views = getViews(), me = Game.me; side = me === 1 ? -1 : 1;
    for (let i = 0; i < (s.mode === 'wave' ? 1 : 2); i++) syncHero(i, views[i], dt);
    syncMinions(s, dt); syncTowers(s, views[me]); syncProj(s, now); syncZones(s, now, dt);
    focusX = X(HV[me].x); focusZ = Z(HV[me].y);
    updateUI(views[me], s, dt);
    Game.offX *= 0.85; Game.offY *= 0.85;
  } else syncTowers(null, null);
  // 넓은 싸움터: 좌우·위아래 모두 나를 따라간다
  const por = VW < VH, xm = W / U / 2, tx = por ? Math.max(-xm + 3, Math.min(xm - 3, focusX)) : Math.max(-xm + 12, Math.min(xm - 12, focusX)), tz = por ? Math.max(-4.5, Math.min(4.5, focusZ)) : Math.max(-3, Math.min(3, focusZ));
  camX += (tx - camX) * Math.min(1, dt * (s ? 5 : 1)); camZ += (tz - camZ) * Math.min(1, dt * (s ? 5 : 1));
  shake = Math.max(0, shake - dt); const sh = shake * .7;
  // 가로: 옆에서 본다 (길이 좌우). 세로: 내 타워 쪽 뒤에서 본다 (길이 아래→위)
  if (por) { cam.position.set(camX - side * 12 + (rnd() - .5) * sh, 19 + (rnd() - .5) * sh, camZ + (rnd() - .5) * sh); cam.lookAt(camX + side * 4.5, 0, camZ); }
  else { cam.position.set(camX + (rnd() - .5) * sh, 18 + (rnd() - .5) * sh, camZ + side * 15.5); cam.lookAt(camX, 0, camZ + side * 1.4); }
  sun.position.set(camX + 8, 22, camZ + 10); sun.target.position.set(camX, 0, camZ);
  stepFx(dt); partStep(dt); starStep(dt); flashL.intensity *= Math.pow(0.02, dt);
  rd.render(scene, cam);
  // 이름표 자리 (카메라를 옮긴 뒤 계산)
  if (s) {
    for (const h of HV) if (h) place(h.lab, X(h.x), h.labY, Z(h.y));
    for (const v of MV.values()) { place(v.lab, v.wx, v.labY, v.wz); if (v.tl) place(v.tl, v.wx, 0, v.wz, 10); }
  }
  TV.forEach(t => { if (!s || !t.show) t.lab.style.display = 'none'; else place(t.lab, X(t.x), t.labY, Z(t.y)); });
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt; f.y += dt * (f.t < .2 ? 4 : .9);
    if (f.t > .95) { f.d.remove(); floats.splice(i, 1); continue; }
    place(f.d, f.x, f.y, f.z, -50, f.t < .07 ? .5 + f.t / .07 * (f.cr ? 1.1 : .75) : Math.max(1, (f.cr ? 1.6 : 1.25) - (f.t - .07) * 3)); f.d.style.opacity = f.t < .7 ? 1 : (1 - (f.t - .7) / .25);
  }
}

// ---------- 조작 연결 ----------
const KEYMAP = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyR: 3, KeyA: 4, KeyS: 5, KeyD: 6, KeyF: 7, ShiftLeft: ULT_K, ShiftRight: ULT_K };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') startJoin($('codeIn').value.trim()); return; }
  if (e.key.startsWith('Arrow')) { Game.keys[e.key] = true; e.preventDefault(); }
  if (e.code === 'Space') e.preventDefault();
  if (e.repeat || !Game.s) return;
  if (e.code === 'Space') Game.dgPress = true;
  else if (KEYMAP[e.code] !== undefined) Game.skPress = KEYMAP[e.code];
  else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') choosePick(+e.code.slice(5));
  else if (e.code === 'Digit4') chooseReroll();
});
addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) Game.keys[e.key] = false; });
addEventListener('blur', () => { Game.keys = {}; });
cv.addEventListener('pointerdown', e => {
  if (!Game.s || (innerWidth > innerHeight && e.clientX > innerWidth * 0.55) || Game.joy.id !== null) return;   // 세로 화면은 어디서든 조이스틱
  Game.joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  const j = $('joy'); j.hidden = false; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; $('knob').style.transform = '';
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== Game.joy.id) return; Game.joy.x = e.clientX; Game.joy.y = e.clientY;
  const dx = e.clientX - Game.joy.ox, dy = e.clientY - Game.joy.oy, d = Math.hypot(dx, dy), k = d > 60 ? 60 / d : 1;
  $('knob').style.transform = 'translate(' + (dx * k) + 'px,' + (dy * k) + 'px)';
});
const joyEnd = e => { if (e.pointerId === Game.joy.id) { Game.joy.id = null; $('joy').hidden = true; } };
cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
SLOTS.forEach((id, k) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); Game.skPress = k; }));
$('sU').addEventListener('pointerdown', e => { e.preventDefault(); Game.skPress = ULT_K; });
$('sD').addEventListener('pointerdown', e => { e.preventDefault(); Game.dgPress = true; });
$('bHost').onclick = () => openPick('host');
$('bBot').onclick = () => openPick('bot');
$('bWave').onclick = () => openPick('wave');
// ---- 로비: 스킬 8개 고르기 (묶음 3개를 기기에 저장) ----
const Pick = { loads: [[], [], []], cur: 0 };
try { const L = JSON.parse(localStorage.getItem('sfa-loads') || 'null'); if (Array.isArray(L) && L.length === 3) Pick.loads = L.map(a => (Array.isArray(a) ? a : []).filter(id => SK2.includes(id)).slice(0, LOAD_N)); Pick.cur = Math.min(2, Math.max(0, +localStorage.getItem('sfa-loadi') || 0)); } catch (er) {}
if (!Pick.loads.some(a => a.length)) Pick.loads[0] = ['smash', 'whirl', 'mbolt', 'strike', 'tele', 'barrier', 'turret', 'aPow'];
function savePick() { try { localStorage.setItem('sfa-loads', JSON.stringify(Pick.loads)); localStorage.setItem('sfa-loadi', String(Pick.cur)); } catch (er) {} }
const PICKN = { wave: ['혼자 웨이브', '웨이브 시작'], bot: ['봇과 대전', '봇과 대전 시작'], host: ['방 만들기', '방 만들기'], join: ['방 들어가기', '방 들어가기'] };
function openPick(mode) { Pick.mode = mode; $('pickT').textContent = '스킬 8개를 고르세요.'; $('pickD').textContent = mode === 'wave' ? '적들의 웨이브를 막아 타워를 지키세요.' : '상대 타워를 부수거나 상대를 쓰러뜨리세요.'; $('lobby').hidden = true; $('pickRoom').hidden = false; drawPick(); }
function skLine(D) {
  if (D.cat === 'aura') return '마나 없음 · 늘 켜짐';
  return '마나 ' + D.mana + ' · ' + D.cd + '초' + (D.d ? ' · 피해 ' + D.d + (D.cnt > 1 ? '×' + D.cnt : '') : '');
}
function drawPick() {
  const sel = Pick.loads[Pick.cur], box = $('loads'); box.innerHTML = '';
  Pick.loads.forEach((a, k) => { const b = document.createElement('button'); b.textContent = '묶음 ' + (k + 1) + ' (' + a.length + ')'; if (k === Pick.cur) b.className = 'on'; b.onclick = () => { Pick.cur = k; savePick(); drawPick(); }; box.append(b); });
  const g = $('skgrid'); g.innerHTML = '';
  for (const id of SK2) {
    const D = SK[id], at = sel.indexOf(id), b = document.createElement('button'); b.className = 'skc' + (at >= 0 ? ' on' : ''); b.style.borderColor = at >= 0 ? CATC[D.cat] : '';
    b.innerHTML = '<span class="cat"></span><b></b><span class="st"></span><span class="ds"></span>' + (at >= 0 ? '<em>' + (D.cat === 'aura' ? '오라' : KEYS[sel.slice(0, at).filter(x => SK[x].cat !== 'aura').length]) + '</em>' : '');
    b.querySelector('.cat').textContent = CATN[D.cat]; b.querySelector('.cat').style.color = CATC[D.cat];
    b.querySelector('b').textContent = D.n; b.querySelector('.st').textContent = skLine(D); b.querySelector('.ds').textContent = D.desc;
    b.onclick = () => { const i = sel.indexOf(id); if (i >= 0) sel.splice(i, 1); else if (sel.length < LOAD_N) sel.push(id); savePick(); drawPick(); };
    g.append(b);
  }
  $('bGo').textContent = sel.length === LOAD_N ? '이 8개로 ' + PICKN[Pick.mode || 'wave'][1] : '8개를 골라 주세요 (' + sel.length + '/' + LOAD_N + ')'; $('bGo').disabled = sel.length !== LOAD_N;
}
$('bGo').onclick = () => { const sel = Pick.loads[Pick.cur]; if (sel.length !== LOAD_N) return; $('pickRoom').hidden = true; const l = sel.slice(), m = Pick.mode || 'wave';
  if (m === 'wave') startWave(l); else if (m === 'bot') startBot(l); else if (m === 'host') startHost(l); else { $('lobby').hidden = false; startJoin(Pick.code, l); } };
$('bBack').onclick = () => { $('pickRoom').hidden = true; $('lobby').hidden = false; };
$('bJoin').onclick = () => { const c = $('codeIn').value.trim(); if (!/^\d{4}$/.test(c)) { $('lobbyMsg').textContent = '4자리 숫자 코드를 넣어 주세요'; return; } Pick.code = c; openPick('join'); };
$('bCancel').onclick = () => showLobby();
$('fakeLag').onchange = e => { Net.lag = +e.target.value; };
$('btnGiveUp').onclick = () => {
  if (!Game.s || Game.s.over) return;
  if (Game.role === 'guest') Net.send({ t: 'give' }); else endGame(1, Game.role === 'bot' ? '항복' : '방장 항복');
};
// 로비: 주속성 고르기
function drawEls() {
  const box5 = $('els'); box5.innerHTML = '';
  for (const el of EL5) {
    const b = document.createElement('button'); if (el === Game.myEl) b.className = 'on';
    const dot = document.createElement('i'); dot.style.background = hex(ELC[el]); b.append(dot, ELN[el]);
    b.onclick = () => { Game.myEl = el; try { localStorage.setItem('sfa-el', el); } catch (er) {} drawEls(); };
    box5.append(b);
  }
  $('elInfo').textContent = ELN[Game.myEl] + ': ' + ELP[Game.myEl] + ' · ' + ELST[Game.myEl] + ' · ' + ELN[BEATS[Game.myEl]] + '에 강하고 ' + ELN[Object.keys(BEATS).find(k => BEATS[k] === Game.myEl)] + '에 약함';
}
function drawHeroes() {
  const box = $('heroPick'); if (!box || !window.HERO_IDS) return; box.innerHTML = '';
  for (const id of HERO_IDS) {
    const b = document.createElement('button'); if (id === Game.myHero) b.className = 'on';
    b.textContent = HERO_INFO(id).ico + ' ' + HERO_INFO(id).n;
    b.onclick = () => { Game.myHero = id; try { localStorage.setItem('sfa-hero', id); } catch (er) {} drawHeroes(); };
    box.append(b);
  }
}
drawHeroes();
// 시험용: 주소 끝에 ?debug 를 붙이면 콘솔에서 경험치를 줄 수 있다 (SFA.exp(0, 100))
if (/[?&]debug/.test(location.search)) window.SFA = { Game, exp: (i, n) => { const ev = []; gainExp(Game.s, i, n, ev); ev.forEach(onEv); if (Game.role === 'host') sendSnap(ev); } };
if (!T3) { $('bHost').disabled = $('bJoin').disabled = $('bBot').disabled = $('bWave').disabled = true; $('lobbyMsg').textContent = '3D 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'; }
else {
  try { init3D(); requestAnimationFrame(frame); }
  catch (er) { rd = null; $('bHost').disabled = $('bJoin').disabled = $('bBot').disabled = $('bWave').disabled = true; $('lobbyMsg').textContent = '이 기기에서 3D 화면을 켜지 못했어요 (WebGL).'; }
  if (typeof Peer === 'undefined') { $('bHost').disabled = true; $('bJoin').disabled = true; $('lobbyMsg').textContent = '연결 도구를 불러오지 못했어요. 혼자 연습만 할 수 있어요.'; }
}
