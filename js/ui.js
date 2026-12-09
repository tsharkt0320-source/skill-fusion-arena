// 화면 UI: 시간·레벨·카드·스킬 버튼, 매 프레임 그리기, 조작 연결, 시작.
// ---- 위 가운데: 시간, 레벨, 카드 / 오른쪽 아래: 스킬 버튼 ----
const SLOTS = ['s0', 's1', 's2', 's3'], KEYS = ['Q', 'W', 'E', 'R'];
function cardInfo(p, c) {
  if (c[0] === 'j') { const J = JOB[c[1]]; return { ty: '1차 전직', n: J.n, sub: SK[J.evo[0]].n + ' → ' + SK[J.evo[1]].n, col: c[1] === 'knight' ? '#c9d1d9' : '#b98cff' }; }
  if (c[0] === 'n') { const D = SK[c[1]]; return { ty: '새 스킬 · ' + ELN[c[2]], n: D.n, sub: D.desc, col: hex(ELC[c[2]]) }; }
  if (c[0] === 'u') { const sl = p.sk[c[1]]; if (!sl) return { ty: '강화', n: '?', sub: '', col: '#888' }; return { ty: '강화 · ' + ELN[sl.el], n: SK[sl.id].n, sub: 'Lv' + sl.lv + ' → ' + (sl.lv + 1) + ' · 피해 +18%', col: hex(ELC[sl.el]) }; }
  return { ty: '체력', n: '최대 체력 +30', sub: '모든 스킬이 최고 단계', col: '#6fdc7c' };
}
function updateUI(v, s, dt) {
  const left = Math.max(0, GAME_T - (s.time || 0)), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  if (s.mode === 'wave') {
    const n = s.m.filter(m => m.hp > 0).length;
    setText('clock', '웨이브 ' + s.wave + '/' + WAVE_N);
    setText('wave', s.dead ? '다시 일어나기 ' + Math.ceil(s.rsp) + '초' : n ? '남은 적 ' + n : s.wave >= WAVE_N ? '' : '다음 웨이브 ' + Math.max(0, Math.ceil(s.next - s.time)) + '초');
  } else {
  setText('clock', mm + ':' + String(ss).padStart(2, '0'));
  setText('wave', (s.time || 0) < FIRST_WAVE ? '첫 웨이브 ' + Math.ceil(FIRST_WAVE - s.time) + '초' : '다음 웨이브 ' + Math.ceil(WAVE_T - ((s.time - FIRST_WAVE) % WAVE_T)) + '초');
  }
  setText('lvT', 'Lv ' + v.lv); setText('jobT', JOB[v.job].n + (v.el ? ' · ' + ELN[v.el] : ''));
  $('xpB').style.width = (v.lv >= MAX_LV ? 100 : (v.exp || 0) / EXP_NEED(v.lv) * 100).toFixed(1) + '%';
  Game.lvFlash = Math.max(0, Game.lvFlash - dt); $('lvrow').classList.toggle('flash', Game.lvFlash > 0);
  // 스킬 버튼 (묶여 있는 동안 어둡게)
  $('pad').classList.toggle('held', (v.lock || 0) > 0.05);
  for (let k = 0; k < 4; k++) {
    const b = $(SLOTS[k]), sl = v.sk[k], sig = sl ? sl.id + sl.lv + sl.el : '-';
    if (Game.slotSig[k] !== sig) {
      Game.slotSig[k] = sig;
      if (sl) { b.className = 'sk'; b.style.borderColor = hex(ELC[sl.el]); b.innerHTML = SK[sl.id].n + '<span class="lv">Lv' + sl.lv + ' · ' + ELN[sl.el] + '</span><em>' + KEYS[k] + '</em><span class="cdv" hidden></span>'; }
      else { b.className = 'sk empty'; b.style.borderColor = ''; b.innerHTML = '빈 칸<em>' + KEYS[k] + '</em>'; }
    }
    const o = b.querySelector('.cdv'); if (o && sl) { if (sl.cd > 0.05) { o.hidden = false; const t = sl.cd < 1 ? sl.cd.toFixed(1) : String(Math.ceil(sl.cd)); if (o.textContent !== t) o.textContent = t; } else o.hidden = true; }
  }
  const ub = $('sU'), u = v.ult, usig = u ? u.id : (v.job === 'none' ? 'none' : 'lock');
  if (Game.slotSig[4] !== usig) {
    Game.slotSig[4] = usig;
    if (u) { ub.className = 'sk ult'; ub.innerHTML = SK[u.id].n + '<span class="lv">궁극기</span><em>Shift</em><span class="cdv" hidden></span>'; }
    else { ub.className = 'sk ult locked'; ub.innerHTML = '궁극기<span class="lv">Lv' + ULT_LV + '에 열림</span>'; }
  }
  const uo = ub.querySelector('.cdv'); if (uo && u) { if (u.cd > 0.05) { uo.hidden = false; const t = String(Math.ceil(u.cd)); if (uo.textContent !== t) uo.textContent = t; } else uo.hidden = true; }
  // 회피 버튼: 남은 횟수 점, 다음 1번이 차기까지 남은 시간
  const dn = Math.floor(v.dg === undefined ? DG_MAX : v.dg), dsig = dn + '|' + (dn < DG_MAX ? Math.ceil(v.dgT || 0) : 0) + '|' + ((v.pf || 0) > 0);
  if (Game.slotSig[5] !== dsig) {
    Game.slotSig[5] = dsig; const db = $('sD');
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
  if (rd) { rd.setSize(VW, VH, false); cam.aspect = VW / VH; cam.fov = VW < VH ? 62 : 42; cam.updateProjectionMatrix(); }
  checkRotate();
}
function checkRotate() { $('rotate').hidden = !(Game.s && matchMedia('(pointer:coarse)').matches && innerHeight > innerWidth); }
addEventListener('resize', resize);

let lastF = performance.now(), idleT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!rd) return;
  const dt = Math.min(0.05, (now - lastF) / 1000); lastF = now; idleT += dt;
  const s = Game.s; let focusX = Math.sin(idleT * 0.12) * 7, side = 1;
  if (s) {
    const views = getViews(), me = Game.me; side = me === 1 ? -1 : 1;
    for (let i = 0; i < (s.mode === 'wave' ? 1 : 2); i++) syncHero(i, views[i], dt);
    syncMinions(s, dt); syncTowers(s, views[me]); syncProj(s, now); syncZones(s, now, dt);
    focusX = X(HV[me].x);
    updateUI(views[me], s, dt);
    Game.offX *= 0.85; Game.offY *= 0.85;
  } else syncTowers(null, null);
  const tx = Math.max(-7.5, Math.min(7.5, focusX));
  camX += (tx - camX) * Math.min(1, dt * (s ? 5 : 1));
  shake = Math.max(0, shake - dt); const sh = shake * .7;
  cam.position.set(camX + (rnd() - .5) * sh, 14.5 + (rnd() - .5) * sh, side * 12);
  cam.lookAt(camX, 0, side * 1.1);
  sun.position.set(camX + 8, 22, 10); sun.target.position.set(camX, 0, 0);
  stepFx(dt); partStep(dt); flashL.intensity *= Math.pow(0.02, dt);
  rd.render(scene, cam);
  // 이름표 자리 (카메라를 옮긴 뒤 계산)
  if (s) {
    for (const h of HV) if (h) place(h.lab, X(h.x), h.labY, Z(h.y));
    for (const v of MV.values()) place(v.lab, v.wx, v.labY, v.wz);
  }
  TV.forEach((t, i) => { if (!s || !t.show) t.lab.style.display = 'none'; else place(t.lab, X(TOWER_X[i]), 5.0, 0); });
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt; f.y += dt * 1.3;
    if (f.t > .95) { f.d.remove(); floats.splice(i, 1); continue; }
    place(f.d, f.x, f.y, f.z, -50); f.d.style.opacity = f.t < .7 ? 1 : (1 - (f.t - .7) / .25);
  }
}

// ---------- 조작 연결 ----------
const KEYMAP = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyR: 3, ShiftLeft: 4, ShiftRight: 4 };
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
  if (!Game.s || e.clientX > innerWidth * 0.55 || Game.joy.id !== null) return;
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
$('sU').addEventListener('pointerdown', e => { e.preventDefault(); Game.skPress = 4; });
$('sD').addEventListener('pointerdown', e => { e.preventDefault(); Game.dgPress = true; });
$('bHost').onclick = startHost;
$('bBot').onclick = startBot;
$('bWave').onclick = startWave;
$('bJoin').onclick = () => startJoin($('codeIn').value.trim());
$('bCancel').onclick = () => showLobby();
$('fakeLag').onchange = e => { Net.lag = +e.target.value; };
$('btnGiveUp').onclick = () => {
  if (!Game.s || Game.s.over) return;
  if (Game.role === 'guest') Net.send({ t: 'give' }); else endGame(1, Game.role === 'bot' ? '항복' : '방장 항복');
};
// 로비: 주속성 고르기
function drawEls() {
  const box5 = $('els'); box5.innerHTML = '';
  for (const el of ELS) {
    const b = document.createElement('button'); if (el === Game.myEl) b.className = 'on';
    const dot = document.createElement('i'); dot.style.background = hex(ELC[el]); b.append(dot, ELN[el]);
    b.onclick = () => { Game.myEl = el; try { localStorage.setItem('sfa-el', el); } catch (er) {} drawEls(); };
    box5.append(b);
  }
  $('elInfo').textContent = ELN[Game.myEl] + ': ' + ELP[Game.myEl] + ' · ' + ELST[Game.myEl] + ' · ' + ELN[BEATS[Game.myEl]] + '에 강하고 ' + ELN[Object.keys(BEATS).find(k => BEATS[k] === Game.myEl)] + '에 약함';
}
drawEls();
// 시험용: 주소 끝에 ?debug 를 붙이면 콘솔에서 경험치를 줄 수 있다 (SFA.exp(0, 100))
if (/[?&]debug/.test(location.search)) window.SFA = { Game, exp: (i, n) => { const ev = []; gainExp(Game.s, i, n, ev); ev.forEach(onEv); if (Game.role === 'host') sendSnap(ev); } };
if (!T3) { $('bHost').disabled = $('bJoin').disabled = $('bBot').disabled = $('bWave').disabled = true; $('lobbyMsg').textContent = '3D 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'; }
else {
  try { init3D(); requestAnimationFrame(frame); }
  catch (er) { rd = null; $('bHost').disabled = $('bJoin').disabled = $('bBot').disabled = $('bWave').disabled = true; $('lobbyMsg').textContent = '이 기기에서 3D 화면을 켜지 못했어요 (WebGL).'; }
  if (typeof Peer === 'undefined') { $('bHost').disabled = true; $('bJoin').disabled = true; $('lobbyMsg').textContent = '연결 도구를 불러오지 못했어요. 혼자 연습만 할 수 있어요.'; }
}
