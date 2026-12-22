// 화면 UI: 시간·레벨·카드·스킬 버튼, 매 프레임 그리기, 조작 연결, 시작.
// ---- 위 가운데: 시간, 레벨, 카드 / 오른쪽 아래: 스킬 버튼 ----

const SLOTS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], KEYS = ['Q', 'W', 'E', 'A', 'S', 'D', 'R', 'F'];
const PAD = [[185, 95], [123, 95], [61, 95], [154, 33], [92, 33], [30, 33], [92, 157], [30, 157]];
const BASE_SLOTS = [7, 6], BASE_KEYS = BASE_SLOTS.map(k => KEYS[k]), BASE_COLORS = ['#ffdd78', '#53f5dc'], baseButtons = [];
const BASE_HINT = { anti: '나에게', dispel: '앞으로 발사' };
let battlePortrait = innerWidth <= innerHeight, cameraPortrait = innerWidth < innerHeight;

function placePadSlot(button, k) {
  const [x, y] = PAD[k];
  button.style.setProperty('--pad-x', x + 'px');
  button.style.setProperty('--pad-y', y + 'px');
  button.setAttribute('aria-keyshortcuts', KEYS[k]);
}
SLOTS.forEach((id, k) => placePadSlot($(id), k));

function drawCooldown(button, cd, duration) {
  const overlay = button.querySelector('.cdv'), cooling = cd > 0.05;
  if (overlay.hidden === cooling) overlay.hidden = !cooling;
  if (!cooling) return;
  const t = cd < 1 ? cd.toFixed(1) : String(Math.ceil(cd));
  if (overlay.textContent !== t) overlay.textContent = t;
  const sweep = Math.min(100, Math.round(cd / duration * 100)) + '%';
  if (overlay.style.getPropertyValue('--skill-cd') !== sweep) overlay.style.setProperty('--skill-cd', sweep);
}
function pressBase(k) {
  const s = Game.s;
  if (!s || s.over) return;
  const p = s.p[Game.me], slot = p.bs?.[k];
  if (!slot) return;
  Game.basePress = k;
  if (slot.cd > 0.05) showPressFailure(baseButtons[k], '쿨타임 ' + (slot.cd < 1 ? slot.cd.toFixed(1) : Math.ceil(slot.cd)) + '초');
  else if (p.mp < SK[slot.id].mana) showPressFailure(baseButtons[k], '마나 부족');
}
function updateBaseButtons(v) {
  const slots = v.bs || [], pad = $('pad');
  if (slots.length !== baseButtons.length) {
    for (const b of baseButtons) b.remove();
    baseButtons.length = 0;
    slots.forEach(({ id }, k) => {
      const b = document.createElement('button'), D = SK[id];
      b.type = 'button'; b.className = 'sk base-skill'; b.style.borderColor = BASE_COLORS[k];
      placePadSlot(b, BASE_SLOTS[k]);
      b.innerHTML = '<span class="sk-name">' + D.n + '</span><span class="base-hint">' + BASE_HINT[id] +
        '</span><span class="lv base-mana">' + D.mana + '</span><em>' + BASE_KEYS[k] + '</em><span class="cdv" hidden></span>';
      b.addEventListener('pointerdown', e => { e.preventDefault(); pressBase(k); });
      b.addEventListener('click', e => { if (e.detail === 0) pressBase(k); });
      pad.append(b); baseButtons.push(b);
    });
  }
  slots.forEach(({ id, cd }, k) => {
    const b = baseButtons[k], D = SK[id];
    b.classList.toggle('nomp', v.mp < D.mana);
    drawCooldown(b, cd, D.cd);
    const label = D.n + ' · ' + BASE_HINT[id] + ' · 마나 ' + D.mana + (cd > 0 ? ' · 쿨타임 ' + Math.ceil(cd) + '초' : '');
    if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
  });
}
const ELI = { fire: '🔥', ice: '❄️', earth: '🪨', thunder: '⚡', wind: '💨', poison: '☠️', light: '✨', dark: '🌑' };   // 속성 아이콘
const CATC = { atk: '#ff8a5c', aura: '#ffd166', sum: '#b98cff', move: '#7fd8ff' };
const pct = v => Math.round(v * 100);   // 비율 → % 숫자 (카드 글자는 config.js 설정 표에서 읽는다)
function cardInfo(p, c) {
  if (c[0] === 'e') { const n = soN(p, c[1]); return { ty: '속성 소켓 · ' + (n ? n + 1 + '개째' : '새 속성'), n: ELN[c[1]], sub: SOD[c[1]][Math.min(2, n)], col: hex(ELC[c[1]]) }; }
  if (c[0] === 'p' || c[0] === 'f') {
    const sl = p.sk[c[1]]; if (!sl) return { ty: '강화', n: '?', sub: '', col: '#888' }; const D = SK[sl.id], aura = D.cat === 'aura';
    return { ty: c[0] === 'p' ? '강화 · 위력' : '강화 · 효율', n: D.n, sub: 'Lv' + sl.lv + ' → ' + (sl.lv + 1) + ' · ' + (c[0] === 'f' ? '마나 -' + pct(1 - CFG.level.efMana) + '% · 쿨 -' + pct(1 - CFG.level.efCd) + '%' : aura ? '효과 +' + pct(CFG.level.aura) + '%' : '피해·효과 +' + pct(CFG.level.pw) + '%'), col: c[0] === 'p' ? '#ffb347' : '#7fd8ff' };
  }
  if (c[0] === 'a') return { ty: '오라 · ' + (c[3] ? c[3] + '초' : '끝까지'), n: SK[c[1]].n + (c[2] > 1 ? ' ' + c[2] + '단계' : ''), sub: SK[c[1]].desc + (c[2] > 1 ? ' (효과 +' + pct(CFG.level.aura * (c[2] - 1)) + '%)' : ''), col: '#ffd34d' };
  return { ty: '체력', n: '최대 체력 +' + CFG.level.hpCard, sub: '모든 스킬이 최고 단계', col: '#6fdc7c' };
}
function updateUI(v, s, dt) {
  const left = Math.max(0, GAME_T - (s.time || 0)), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  let modeLabel = '라인전';
  if (s.mode === 'wave') {
    modeLabel = '';
    const n = s.m.filter(m => m.hp > 0 && m.tm === 1).length;
    setText('clock', '웨이브 ' + s.wave + '/' + WAVE_N + (s.wel && s.wel.length ? ' ' + s.wel.map(e => ELI[e]).join('') : ''));
    setText('wave', s.dead ? '다시 일어나기 ' + Math.ceil(s.rsp) + '초' : n ? '남은 적 ' + n : s.wave >= WAVE_N ? '' : '다음 웨이브 ' + Math.max(0, Math.ceil(s.next - s.time)) + '초');
  } else if (s.mode === 'arena') {   // 아레나: 라운드 시간, 이긴 판 수, 땅이 줄어드는지
    const rt = Math.floor(s.rt || 0);
    setText('clock', Math.floor(rt / 60) + ':' + String(rt % 60).padStart(2, '0'));
    modeLabel = s.rd + '라운드 · ' + s.rw[0] + ' : ' + s.rw[1];
    const status = s.hold > 0 ? '준비' : s.rt > ARENA_CLOSE_T ? '용암이 가운데까지 차오르는 중' : s.safe < ARENA_R0 ? '땅이 줄어드는 중' : Math.max(0, Math.ceil(ARENA_SHRINK_T - s.rt)) + '초 뒤 땅이 줄어듦';
    setText('wave', battlePortrait ? status : modeLabel + ' · ' + status);
    if (s.rdShown !== s.rd && !s.gp) { s.rdShown = s.rd; flashText(s.rd + '라운드!', '#ffd166', s.rw[0] + ' : ' + s.rw[1]); }   // 스탯 판이 닫힌 뒤에
  } else {
    setText('clock', mm + ':' + String(ss).padStart(2, '0'));
    setText('wave', (s.time || 0) < FIRST_WAVE ? '첫 웨이브 ' + Math.ceil(FIRST_WAVE - s.time) + '초' : '다음 웨이브 ' + Math.ceil(WAVE_T - ((s.time - FIRST_WAVE) % WAVE_T)) + '초');
  }
  if (battlePortrait) setText('portraitMode', modeLabel);
  setText('lvT', battlePortrait ? v.lv + '단계' : 'Lv ' + v.lv); $('lvrow').hidden = s.mode === 'arena';   // 아레나는 레벨 없음 (라운드 사이 스탯 점수)
  const hk = Math.max(0, v.hp) / v.mhp; $('hpB').style.width = (hk * 100).toFixed(1) + '%'; $('hpB').style.background = hk > .5 ? '#4ee06a' : hk > .25 ? '#ffd166' : '#ff5a5a';
  setText('hpT', Math.max(0, Math.ceil(v.hp)) + ' / ' + Math.round(v.mhp));
  $('mpB').style.width = (v.mp / v.mmp * 100).toFixed(1) + '%'; setText('mpT', Math.floor(v.mp) + ' / ' + v.mmp);
  // 왼쪽 위: 오라 이름·레벨은 세로로, 그 옆에 속성 아이콘 (넣은 개수만큼)
  const al = aurasOf(v).map(x => SK[x.id].n + (x.u === undefined ? '' : (x.lv > 1 ? ' ' + x.lv + '단계' : '') + (x.u ? ' ' + Math.max(0, Math.ceil(x.u - s.time)) + '초' : ' 끝까지'))), so = v.so;
  const icons = [...new Set(so)].map(e => ELI[e].repeat(soN(v, e))).join(''), at = al.join('|') + '#' + icons;
  if (Game.auraSig !== at) {
    Game.auraSig = at; const box = $('auras'); box.innerHTML = '';
    const col = document.createElement('div'); col.className = 'col';
    for (const t of al) { const e = document.createElement('span'); e.textContent = t; col.append(e); }
    box.append(col);
    if (icons) { const e = document.createElement('span'); e.className = 'soi'; e.textContent = icons; e.title = [...new Set(so)].map(x => ELN[x] + ' ' + soN(v, x)).join(', '); box.append(e); }
  }
  $('xpB').style.width = (v.lv >= MAX_LV ? 100 : (v.exp || 0) / EXP_NEED(v.lv) * 100).toFixed(1) + '%';
  Game.lvFlash = Math.max(0, Game.lvFlash - dt); $('lvrow').classList.toggle('flash', Game.lvFlash > 0);
  // 스킬 버튼 (묶여 있는 동안 어둡게)
  $('pad').classList.toggle('held', (v.lock || 0) > 0.05);
  for (let k = 0; k < 8; k++) {

    const b = $(SLOTS[k]), sl = v.sk[k], D = sl && SK[sl.id], spinning = sl && sl.id === 'whirl' && v.spin;
    const visible = !!D && !v.bs?.[BASE_SLOTS.indexOf(k)], aura = visible && D.cat === 'aura';
    const mana = visible && !aura && !D.n.includes(' ') && D.kind !== 'blink' && !spinning ? ' · ' + Math.round(manaOf(v, sl)) : '';
    const sig = visible ? [sl.id, sl.lv, mana, !!spinning].join('|') : '-';
    if (Game.slotSig[k] !== sig) {
      Game.slotSig[k] = sig;
      b.hidden = !visible;
      if (visible) {
        b.className = aura ? 'sk aura' : 'sk'; b.style.borderColor = spinning ? '#ffc343' : CATC[D.cat];
        b.innerHTML = '<span class="sk-name">' + D.n + '</span><span class="lv">' + sl.lv +
          (aura ? ' · 켜짐' : spinning ? ' · 켜짐' : mana) + '</span><em>' + (aura ? '늘' : KEYS[k]) + '</em><span class="cdv" hidden></span>';
      }
      if (visible && sl.id === 'whirl') b.setAttribute('aria-pressed', String(!!spinning)); else b.removeAttribute('aria-pressed');
    }
    if (!visible || aura) continue;   // 오라는 누르지 않아도 늘 켜져 있다
    b.classList.toggle('nomp', (v.mp || 0) < castMana(v, sl));
    drawCooldown(b, sl.cd, spinning ? 0.3 : skCd(v, sl));
  }
  updateBaseButtons(v);
  // 카드: 고른 뒤 방장 답이 오기 전에는 숨긴다 (1초 지나도 그대로면 다시 보여 준다)
  const cnt = pkCount(v), of = v.pk.of || [], sig = JSON.stringify(of) + cnt + '|' + v.pk.rr;
  if (Game.pickSig && (Game.pickSig !== sig || performance.now() - Game.pickAt > 1000)) Game.pickSig = '';
  const show = of.length > 0 && !Game.pickSig && !s.over;

  const box3 = $('cards');
  if (box3.hidden === show) box3.hidden = !show;
  if (show && Game.cardSig !== sig + v.sk.map(x => x.lv).join()) {
    Game.cardSig = sig + v.sk.map(x => x.lv).join(); box3.innerHTML = '';
    of.forEach((c, k) => {
      const ci = cardInfo(v, c), b = document.createElement('button'); b.className = 'card3'; b.style.borderColor = ci.col;
      b.innerHTML = '<em>' + (k + 1) + '</em><span class="ty"></span><b></b><span class="sub"></span>';
      b.querySelector('.ty').textContent = ci.ty; b.querySelector('b').textContent = ci.n; b.querySelector('.sub').textContent = ci.sub;
      bindCardChoice(b, () => choosePick(k + 1));
      box3.append(b);
    });
    const meta = document.createElement('div'); meta.className = 'cmeta';
    const n = document.createElement('span'); n.textContent = '카드 ' + cnt + '장'; meta.append(n);
    const reroll = document.createElement('button');
    reroll.textContent = '다시 뽑기 ' + v.pk.rr;
    if (v.pk.rr > 0) {
      reroll.setAttribute('aria-keyshortcuts', '4');
      reroll.insertAdjacentHTML('beforeend', '<span class="reroll-key" aria-hidden="true"> (4)</span>');
    }
    reroll.disabled = v.pk.rr <= 0;
    if (!reroll.disabled) bindCardChoice(reroll, chooseReroll);
    meta.append(reroll);
    box3.append(meta);
  }
}
const txtCache = {};
function setText(id, t) { if (txtCache[id] !== t) { txtCache[id] = t; $(id).textContent = t; } }

function bindCardChoice(button, choose) {
  button.addEventListener('pointerdown', ev => { if (!battlePortrait) { ev.preventDefault(); choose(); } });
  button.addEventListener('click', ev => { if (battlePortrait || ev.detail === 0) choose(); });
}
function pickBusy(v) { const sig = JSON.stringify(v.pk.of) + pkCount(v) + '|' + v.pk.rr; const busy = Game.pickSig === sig && performance.now() - Game.pickAt < 1000; return busy ? null : sig; }
function choosePick(k) { const s = Game.s; if (!s || s.over) return; const v = s.p[Game.me]; if (!v.pk.of || k > v.pk.of.length) return; const sig = pickBusy(v); if (!sig) return; Game.pkPress = k; Game.pickSig = sig; Game.pickAt = performance.now(); }
function chooseReroll() { const s = Game.s; if (!s || s.over) return; const v = s.p[Game.me]; if (!v.pk.of || !v.pk.of.length || v.pk.rr <= 0) return; const sig = pickBusy(v); if (!sig) return; Game.rrPress = true; Game.pickSig = sig; Game.pickAt = performance.now(); }

function resize() {
  VW = innerWidth; VH = innerHeight;
  battlePortrait = VW <= VH;
  cameraPortrait = VW < VH;
  if (rd) { rd.setSize(VW, VH, false); bloomSize(VW, VH); cam.aspect = VW / VH; cam.fov = cameraPortrait ? 66 : 42; cam.updateProjectionMatrix(); }   // 세로 화면도 된다 (카메라가 길을 따라 본다)
}
addEventListener('resize', resize);

let lastF = performance.now(), idleT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!rd) return;
  const dt = Math.min(0.05, (now - lastF) / 1000); lastF = now; idleT += dt;
  const s = Game.s; let focusX = Math.sin(idleT * 0.12) * 7, focusZ = 0, side = 1;
  if (s) {
    const views = getViews(), me = Game.me; side = me === 1 ? -1 : 1;
    for (let i = 0; i < (s.mode === 'wave' ? 1 : 2); i++) { if (feelFrozen(i)) continue; syncHero(i, views[i], dt); heroAnim(i, views[i], dt); feelHero(i, views[i], dt); }   // 히트 스톱 동안은 영웅 그림을 멈춘다
    syncMinions(s, dt); syncTowers(s, views[me]); syncProj(s, now); syncZones(s, now, dt); syncSpecial(s, now, dt);
    focusX = X(HV[me].x); focusZ = Z(HV[me].y);
    updateUI(views[me], s, dt);
    Game.offX *= 0.85; Game.offY *= 0.85;
  } else { syncTowers(null, null); syncSpecial(null); }
  arenaCd(s);
  // 넓은 싸움터: 좌우·위아래 모두 나를 따라간다
  const por = cameraPortrait, xm = W / U / 2, tx = por ? Math.max(-xm + 3, Math.min(xm - 3, focusX)) : Math.max(-xm + 12, Math.min(xm - 12, focusX)), zc = worldMode === 'wave' ? [12, 12] : [6.5, 5], tz = por ? Math.max(-zc[0], Math.min(zc[0], focusZ)) : Math.max(-zc[1], Math.min(zc[1], focusZ));
  camX += (tx - camX) * Math.min(1, dt * (s ? 5 : 1)); camZ += (tz - camZ) * Math.min(1, dt * (s ? 5 : 1));
  shake = Math.max(0, shake - dt); const sh = shake * .7;
  // 가로: 옆에서 본다 (길이 좌우). 세로: 내 타워 쪽 뒤에서 본다 (길이 아래→위)
  if (por) { cam.position.set(camX - side * 12 + (rnd() - .5) * sh, 19 + (rnd() - .5) * sh, camZ + (rnd() - .5) * sh); cam.lookAt(camX + side * 4.5, 0, camZ); }
  else { cam.position.set(camX + (rnd() - .5) * sh, 18 + (rnd() - .5) * sh, camZ + side * 15.5); cam.lookAt(camX, 0, camZ + side * 1.4); }
  roundFrame(s, dt, side);   // 아레나 라운드 사이: 쓰러뜨림 카메라(게임 카메라를 덮어씀)·금 간 땅·스탯 판 (round.js)
  sun.position.set(camX + 8, 22, camZ + 10); sun.target.position.set(camX, 0, camZ);
  const fdt = dt * feelFx(); stepFx(fdt); partStep(fdt); starStep(fdt); flashL.intensity *= Math.pow(0.02, dt);
  drawFrame(); feelPost(); feelFrame(dt);
  // 이름표 자리 (카메라를 옮긴 뒤 계산)
  if (s) {
    for (const h of HV) if (h) place(h.lab, X(h.x), h.labY, Z(h.y));
    for (const v of MV.values()) { place(v.lab, v.wx, v.labY, v.wz); if (v.tl) place(v.tl, v.wx, 0, v.wz, 10); }
  }
  TV.forEach(t => { if (!s || !t.show) t.lab.style.display = 'none'; else place(t.lab, X(t.x), t.labY, Z(t.y)); });
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt; f.y += dt * (f.t < .2 ? 4 : .9); if (f.vx) f.x += f.vx * dt * Math.max(0, 1 - f.t * 1.4);   // 튀어오르는 숫자는 옆으로도
    if (f.t > .95) { f.d.remove(); floats.splice(i, 1); continue; }
    place(f.d, f.x, f.y, f.z, -50, f.t < .07 ? .5 + f.t / .07 * (f.cr ? 1.1 : .75) : Math.max(1, (f.cr ? 1.6 : 1.25) - (f.t - .07) * 3)); f.d.style.opacity = f.t < .7 ? 1 : (1 - (f.t - .7) / .25);
  }
}

// 아레나: 땅이 줄기 5초 전부터 크게 초시계 (시안 19). 라운드 시간(s.rt)만 보고 그려서 몇 라운드든, 손님 화면에서도 같다
const CD_LEAD = 5; let cdKey = '';
function arenaCd(s) {
  let key = '', html = '';
  if (s && s.mode === 'arena' && !s.over && s.hold <= 0) {
    const left = ARENA_SHRINK_T - (s.rt || 0);
    if (left > 0 && left <= CD_LEAD) { const k = Math.ceil(left); key = 'n' + k; html = '<b>' + k + '</b>초 뒤 땅이 줄어요'; }
    else if (left <= 0 && left > -2) { key = 'm'; html = '땅이 줄어들어요!'; }
    const cl = ARENA_CLOSE_T - (s.rt || 0);   // 긴 라운드: 용암이 가운데까지
    if (cl > 0 && cl <= CD_LEAD) { const k = Math.ceil(cl); key = 'c' + k; html = '<b>' + k + '</b>초 뒤 용암이 다 덮어요'; }
    else if (cl <= 0 && cl > -2) { key = 'cm'; html = '용암이 가운데까지 차올라요!'; }
  }
  const el = $('cdown');
  if (!key) { if (!el.hidden) el.hidden = true; cdKey = ''; return; }
  if (key !== cdKey) { cdKey = key; el.innerHTML = html; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  if (el.hidden) el.hidden = false;
}

// ---------- 조작 연결 ----------
const KEYMAP = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5, KeyR: 6, KeyF: 7 };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') startJoin($('codeIn').value.trim()); return; }
  if (e.key.startsWith('Arrow')) { Game.keys[e.key] = true; e.preventDefault(); }
  if (e.repeat || !Game.s) return;
  const base = baseButtons.length ? BASE_KEYS.findIndex(k => e.code === 'Key' + k) : -1;   // 기본기(안티 F · 디스펠 R)가 있는 모드
  if (base >= 0) pressBase(base);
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
$('bHost').onclick = () => openPick('host');
$('bBot').onclick = () => openPick('bot');
$('bWave').onclick = () => openPick('wave');
$('bHostA').onclick = () => openPick('hostA');   // 아레나 방 만들기
$('bBotA').onclick = () => openPick('botA');     // 봇과 아레나
// ---- 로비: 스킬 고르기. 아레나 8개, 라인전·웨이브 6개를 따로 기억한다 (묶음 3개씩, 기기에 저장) ----
const Pick = { all: { 6: [[], [], []], 8: [[], [], []] }, n: 6, cur: 0, get loads() { return this.all[this.n]; } };
const cleanLoads = (L, n) => L.map(a => {
  const seen = new Set(), ok = (Array.isArray(a) ? a : []).map(id => SK2.includes(id) && !seen.has(id) ? (seen.add(id), id) : null);
  return sortLoad(ok, n);
});
// 누르는 스킬은 앞 6칸, 오라는 아레나의 맨 위 두 칸(7·8번째)에만 들어간다. 예전에 저장한 묶음도 여기서 맞춘다
const slotFor = (id, k) => isAura(id) === k >= PRESS_N;
function sortLoad(a, n) {
  const out = Array(n).fill(null), rest = [];
  a.forEach((id, k) => { if (!id) return; if (k < n && slotFor(id, k)) out[k] = id; else rest.push(id); });
  for (const id of rest) { const k = out.findIndex((x, j) => !x && slotFor(id, j)); if (k >= 0) out[k] = id; }
  return out;
}
try {
  const get = k => { const L = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(L) && L.length === 3 ? L : null; };
  const L8 = get('sfa-loads'), L6 = get('sfa-loads6') || L8;   // 처음에는 예전 8개 묶음의 앞 6개를 가져온다
  if (L8) Pick.all[8] = cleanLoads(L8, 8);
  if (L6) Pick.all[6] = cleanLoads(L6, 6);
  Pick.cur = Math.min(2, Math.max(0, +localStorage.getItem('sfa-loadi') || 0));
} catch (er) {}
for (const n of [6, 8]) if (!Pick.all[n].some(a => a.some(Boolean))) Pick.all[n][0] = ['smash', 'whirl', 'mbolt', 'strike', 'tele', 'barrier', 'aPow', 'aHp'].slice(0, n);
function savePick() { try { localStorage.setItem('sfa-loads', JSON.stringify(Pick.all[8])); localStorage.setItem('sfa-loads6', JSON.stringify(Pick.all[6])); localStorage.setItem('sfa-loadi', String(Pick.cur)); } catch (er) {} }
const PICKN = { wave: '웨이브 시작', bot: '봇과 대전 시작', host: '방 만들기', botA: '봇과 아레나 시작', hostA: '아레나 방 만들기', join: '방 들어가기', joinA: '방 들어가기' };
function openPick(mode) { Pick.mode = mode; Pick.n = loadN(/A$/.test(mode) ? 'arena' : ''); Pick.detail = null; $('pickD').textContent = mode === 'wave' ? '적들의 웨이브를 막아 타워를 지키세요.' : /A$/.test(mode) ? '아레나: 둥근 땅에서 상대를 쓰러뜨리세요. 3판 2선승, 밖은 용암.' : mode === 'join' ? '방장이 고른 모드(라인전·아레나)로 들어가요.' : '상대 타워를 부수거나 상대를 쓰러뜨리세요.'; $('lobby').hidden = true; $('pickRoom').hidden = false; drawPick(); }
function skLine(D) {
  if (D.cat === 'aura') return '마나 없음 · 늘 켜짐';
  return '마나 ' + D.mana + ' · ' + D.cd + '초' + (D.d ? ' · 피해 ' + D.d + (D.cnt > 1 ? '×' + D.cnt : '') : '');
}

const PKTABS = [['atk', '⚔️ 공격'], ['def', '🛡 방어'], ['sum', '🐺 소환'], ['pas', '✨ 오라'], ['uti', '🌀 유틸']];
const TABC = { atk: '#ff7a4d', def: '#5fb4ff', sum: '#b77cff', pas: '#ffd34d', uti: '#4fd6a0' };
const tabOf = id => SKILL_CARDS[id].tab;
$('bReset').onclick = () => {
  const b = $('bReset'), armed = b.classList.contains('cf');
  const disarm = () => { b.classList.remove('cf'); b.textContent = '초기화'; };
  clearTimeout(b._t);
  if (!armed) {
    b.classList.add('cf'); b.textContent = '다 뺄까요?';
    b._t = setTimeout(disarm, 2500);
    return;
  }
  disarm(); Pick.loads[Pick.cur].fill(null); Pick.detail = null; savePick(); drawPick();
};
$('bRandom').onclick = () => {
  const sel = Pick.loads[Pick.cur], pool = shuffle(SK2.filter(id => !sel.includes(id)));
  for (let k = 0; k < Pick.n; k++) if (!sel[k]) { const j = pool.findIndex(id => slotFor(id, k)); if (j >= 0) [sel[k]] = pool.splice(j, 1); }
  savePick(); drawPick();
};
function pickSel(id) {
  const sel = Pick.loads[Pick.cur], i = sel.indexOf(id);
  if (i >= 0) sel[i] = null; else { const k = sel.findIndex((x, j) => !x && slotFor(id, j)); if (k >= 0) sel[k] = id; }   // 빼면 그 자리만 비고, 담으면 첫 빈칸에
  Pick.detail = id; savePick(); drawPick();
}
// 내 스킬 자리: 끌어서 다른 칸에 놓으면 서로 바꾼다. 살짝 누르면(끌지 않으면) 뺀다
function bindPadDrag(b, k, id) {
  let sx = 0, sy = 0, drag = false, to = -1, down = false;
  const cells = () => [...$('pkPad').children].slice(0, Pick.n);
  const mark = n => { to = n; cells().forEach((c, j) => c.classList.toggle('drop', j === n && n !== k)); };
  const end = () => { down = drag = false; b.classList.remove('drag'); b.style.translate = ''; mark(-1); };
  b.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); down = true; drag = false; sx = e.clientX; sy = e.clientY; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!drag && Math.hypot(dx, dy) < 9) return;
    drag = true; b.classList.add('drag'); b.style.translate = dx + 'px ' + dy + 'px';
    let best = -1, bd = 44;   // 손가락에서 가장 가까운 칸 (44px 안)
    cells().forEach((c, j) => {
      if (j === k || !slotFor(id, j)) return;   // 오라와 누르는 스킬은 서로 칸을 못 바꾼다
      const r = c.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (d < bd) { bd = d; best = j; }
    });
    mark(best);
  });
  b.addEventListener('pointerup', () => {
    if (!down) return;
    const was = drag, t = to; end();
    if (!was) return pickSel(id);
    if (t < 0) return;
    const sel = Pick.loads[Pick.cur]; [sel[k], sel[t]] = [sel[t], sel[k]];
    Pick.detail = id; savePick(); drawPick();
  });
  b.addEventListener('pointercancel', end);
  b.addEventListener('click', e => { if (e.detail === 0) pickSel(id); });   // 키보드로 누를 때
}
function drawPickDetail() {
  const detail = $('pkDetail'), id = Pick.detail;
  detail.innerHTML = '';
  if (id) {
    const D = SK[id], name = document.createElement('b'), info = document.createElement('span');
    const short = id === 'dispel' ? '앞으로 쏘는 논타겟. 맞은 상대의 안티·보호막·강화를 벗겨요' : id === 'anti' ? D.t + '초 동안 스킬·상태 이상 면역. 이동저하·평타·포탑은 맞아요' : '';
    name.textContent = D.n;
    info.textContent = short || SKILL_CARDS[id].act + ' · ' + skLine(D) + ' · ' + D.desc;
    detail.append(name, info);
  } else {
    detail.textContent = Pick.n > PRESS_N ? '누르는 스킬 6개와 오라 2개를 골라요. 동그란 버튼은 끌어서 자리를 바꿔요.' : '스킬을 누르면 담거나 빼요. 아래 동그란 버튼은 끌어서 자리를 바꿔요.';
  }
  detail.scrollTop = 0;
}
function drawPick() {
  const sel = Pick.loads[Pick.cur], box = $('loads'); box.innerHTML = '';
  Pick.loads.forEach((a, k) => {
    const b = document.createElement('button'); b.textContent = '묶음 ' + (k + 1) + ' (' + a.filter(Boolean).length + ')';
    b.setAttribute('aria-pressed', String(k === Pick.cur));
    b.onclick = () => { Pick.cur = k; Pick.detail = null; savePick(); drawPick(); }; box.append(b);
  });
  const tabs = PKTABS.filter(([k]) => k !== 'pas' || Pick.n > PRESS_N), full = [0, 1].map(a => !sel.some((x, k) => !x && (k >= PRESS_N) === !!a));
  const cur = tabs.some(([k]) => k === Pick.tab) ? Pick.tab : 'atk', remaining = sel.filter(id => !id).length;
  $('pickRoom').style.setProperty('--c', TABC[cur]);
  const tb = $('pkTabs'); tb.innerHTML = '';
  tb.style.gridTemplateColumns = 'repeat(' + tabs.length + ',1fr)';
  for (const [k, n] of tabs) {
    const entries = SK2.filter(id => tabOf(id) === k), got = sel.filter(id => id && tabOf(id) === k).length;
    const nn = entries.filter(id => SKILL_CARDS[id].nw).length, b = document.createElement('button');
    b.className = 'pktab'; b.style.setProperty('--c', TABC[k]);
    b.setAttribute('aria-pressed', String(k === cur));
    b.innerHTML = n + (got ? '<i>' + got + '</i>' : '') + '<small>' + entries.length + '장' + (nn ? ' · <span class="nwt">새 ' + nn + '</span>' : '') + '</small>';
    b.onclick = () => { Pick.tab = k; drawPick(); $('skgrid').scrollTop = 0; }; tb.append(b);
  }
  const g = $('skgrid'), scroll = g.scrollTop, tabName = PKTABS.find(([k]) => k === cur)[1];
  g.innerHTML = '';
  for (const id of SK2) {
    if (tabOf(id) !== cur) continue;
    const D = SK[id], on = sel.includes(id), isNew = SKILL_CARDS[id].nw, b = document.createElement('button');
    b.className = 'skc' + (isNew ? ' nw' : '') + (on ? ' on' : full[+isAura(id)] ? ' full' : '');
    b.setAttribute('aria-pressed', String(on));
    b.innerHTML = '<b></b><span class="skc-meta"><span></span>' + (on ? '<em>' + (D.cat === 'aura' ? '늘' : KEYS[sel.indexOf(id)]) + '</em>' : '') + '</span>';
    b.querySelector('b').textContent = D.n;
    if (isNew) b.querySelector('b').insertAdjacentHTML('beforeend', ' <i class="nw">새로</i>');
    b.querySelector('.skc-meta span').textContent = tabName;
    b.title = D.desc;
    b.onclick = () => pickSel(id); g.append(b);
  }
  g.scrollTop = scroll;

  drawPickDetail();

  const pd = $('pkPad'); pd.innerHTML = '';
  PAD.forEach((_, k) => {
    const base = k >= Pick.n ? BASE_SLOTS.indexOf(k) : -1;
    const id = base >= 0 ? BASE_SK[base] : sel[k], b = document.createElement('button');
    const aura = id && SK[id].cat === 'aura';
    b.type = 'button'; b.className = 'sk' + (aura || !id ? ' dashed' : '') + (id ? '' : ' empty');
    b.disabled = !id;
    placePadSlot(b, k);
    const name = document.createElement('span'); name.className = 'sk-name'; name.textContent = id ? SK[id].n : k >= PRESS_N ? '오라' : '빈칸';
    b.append(name);
    b.insertAdjacentHTML('beforeend', '<em>' + (aura || (Pick.n > PRESS_N && k >= PRESS_N) ? '늘' : KEYS[k]) + '</em>');
    if (aura) {
      b.removeAttribute('aria-keyshortcuts');
      b.insertAdjacentHTML('beforeend', '<span class="lv">늘 켜짐</span>');
    }
    if (base >= 0) {
      b.insertAdjacentHTML('afterbegin', '<span class="lv" aria-label="고정">🔒</span>');
      b.style.borderColor = BASE_COLORS[base];
      b.removeAttribute('aria-keyshortcuts');
      b.setAttribute('aria-label', SK[id].n + ' · 고정 스킬 설명');
      b.onclick = () => { Pick.detail = id; drawPickDetail(); };
    } else if (id) {
      b.style.borderColor = TABC[tabOf(id)];
      bindPadDrag(b, k, id);
    }
    pd.append(b);
  });
  $('pkN').textContent = remaining ? remaining + '개 더 골라요' : sel.length + '개 골랐어요 · 끌어서 자리 바꾸기';
  $('bRandom').disabled = !remaining;
  $('bGo').textContent = PICKN[Pick.mode || 'wave'];
  $('bGo').disabled = !!remaining;
}
$('bGo').onclick = () => { const sel = Pick.loads[Pick.cur]; if (sel.includes(null)) return; $('pickRoom').hidden = true; const l = sel.slice(), m = Pick.mode || 'wave';
  if (m === 'wave') startWave(l); else if (m === 'bot' || m === 'botA') startBot(l, m === 'botA' ? 'arena' : ''); else if (m === 'host' || m === 'hostA') startHost(l, m === 'hostA' ? 'arena' : ''); else { $('lobby').hidden = false; joinLoad(l); } };
$('bBack').onclick = () => { if (/^join/.test(Pick.mode)) return showLobby(); $('pickRoom').hidden = true; $('lobby').hidden = false; };
$('bJoin').onclick = () => startJoin($('codeIn').value.trim());
$('bCancel').onclick = () => showLobby();
$('fakeLag').onchange = e => { Net.lag = +e.target.value; };
$('btnGiveUp').onclick = () => {
  if (!Game.s || Game.s.over) return;
  if (Game.role === 'guest') Net.send({ t: 'give' }); else endGame(1, Game.role === 'bot' ? '항복' : '방장 항복');
};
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
// 시험용: 주소 끝에 ?debug 를 붙이면 콘솔에서 경험치를 줄 수 있다 (SFA.exp(0, 100)). SFA.ko(1) = 상대 쓰러뜨리기 (방장·봇)
if (/[?&]debug/.test(location.search)) window.SFA = { Game, ko: i => { if (Game.s && !Game.s.gp) Game.s.p[i].hp = 0; }, exp: (i, n) => { const ev = []; gainExp(Game.s, i, n, ev); ev.forEach(onEv); if (Game.role === 'host') sendSnap(ev); } };
if (!T3) { $('bHost').disabled = $('bJoin').disabled = $('bBot').disabled = $('bWave').disabled = $('bHostA').disabled = $('bBotA').disabled = true; $('lobbyMsg').textContent = '3D 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'; }
else {
  try { init3D(); requestAnimationFrame(frame); }
  catch (er) { rd = null; $('bHost').disabled = $('bJoin').disabled = $('bBot').disabled = $('bWave').disabled = $('bHostA').disabled = $('bBotA').disabled = true; $('lobbyMsg').textContent = '이 기기에서 3D 화면을 켜지 못했어요 (WebGL).'; }
  if (typeof Peer === 'undefined') { $('bHost').disabled = $('bHostA').disabled = true; $('bJoin').disabled = true; $('lobbyMsg').textContent = '연결 도구를 불러오지 못했어요. 혼자 연습만 할 수 있어요.'; }
}
