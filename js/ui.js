// 화면 UI: 시간·레벨·카드·스킬 버튼, 매 프레임 그리기, 조작 연결, 시작.
// ---- 위 가운데: 시간, 레벨, 카드 / 오른쪽 아래: 스킬 버튼 ----
const SLOTS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], KEYS = ['Q', 'W', 'E', 'A', 'S', 'D', 'R', 'F'];   // 2층 QWE, 1층 ASD, 3층 R F (라인전·웨이브의 3층은 디스펠·안티)
const BASE_KEYS = ['F', 'R'], BASE_COLORS = ['#ffdd78', '#53f5dc'], baseButtons = [];
let battlePortrait = innerWidth <= innerHeight, cameraPortrait = innerWidth < innerHeight, portraitOfferSig = '';
function pressBase(k) {
  if (Game.s && !Game.s.over && Game.s.p[Game.me].bs?.[k]) Game.basePress = k;
}
function updateBaseButtons(v) {
  const slots = v.bs || [], pad = $('pad');
  if (slots.length !== baseButtons.length) {
    for (const b of baseButtons) b.remove();
    baseButtons.length = 0;
    pad.classList.toggle('with-base', slots.length > 0);
    $('mprow').classList.toggle('with-base', slots.length > 0);
    slots.forEach(({ id }, k) => {
      const b = document.createElement('button'), D = SK[id];
      b.type = 'button'; b.className = 'sk base-sk base-sk-' + k; b.style.gridArea = 'bs' + k;
      b.style.borderColor = BASE_COLORS[k];
      b.setAttribute('aria-keyshortcuts', BASE_KEYS[k]);
      b.innerHTML = '<span class="base-label">' + D.n + '</span><em>' + BASE_KEYS[k] + '</em><span class="base-cd" aria-hidden="true"></span>';
      b.addEventListener('pointerdown', e => { e.preventDefault(); pressBase(k); });
      b.addEventListener('click', e => { if (e.detail === 0) pressBase(k); });
      pad.append(b); baseButtons.push(b);
    });
  }
  slots.forEach(({ id, cd }, k) => {
    const b = baseButtons[k], D = SK[id];
    b.style.setProperty('--cd', Math.min(100, cd / D.cd * 100).toFixed(1) + '%');
    b.classList.toggle('nomp', v.mp < D.mana);
    const label = D.n + (cd > 0 ? ' · 쿨타임 ' + Math.ceil(cd) + '초' : ' · 마나 ' + D.mana);
    if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
  });
}
const baseStyle = document.createElement('style');
baseStyle.textContent = `
  #pad.with-base { grid-template-columns: repeat(5, auto); grid-template-areas: "k0 k1 k2 k3 bs0" "k4 k5 k6 k7 bs1"; }
  .base-sk .base-label { position: relative; z-index: 1; }
  .base-sk .base-cd { position: absolute; inset: 0; border-radius: 50%; pointer-events: none; background: conic-gradient(#000b var(--cd, 0%), transparent 0); }
`;
document.head.append(baseStyle);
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
const pct = v => Math.round(v * 100);   // 비율 → % 숫자 (카드 글자는 config.js 설정 표에서 읽는다)
function cardInfo(p, c) {
  if (c[0] === 'e') { const n = soN(p, c[1]); return { ty: '속성 소켓 · ' + (n ? n + 1 + '개째' : '새 속성'), n: ELN[c[1]], sub: SOD[c[1]][Math.min(2, n)], col: hex(ELC[c[1]]) }; }
  if (c[0] === 'p' || c[0] === 'f') {
    const sl = p.sk[c[1]]; if (!sl) return { ty: '강화', n: '?', sub: '', col: '#888' }; const D = SK[sl.id], aura = D.cat === 'aura';
    return { ty: c[0] === 'p' ? '강화 · 위력' : '강화 · 효율', n: D.n, sub: 'Lv' + sl.lv + ' → ' + (sl.lv + 1) + ' · ' + (c[0] === 'f' ? '마나 -' + pct(1 - CFG.level.efMana) + '% · 쿨 -' + pct(1 - CFG.level.efCd) + '%' : aura ? '효과 +' + pct(CFG.level.aura) + '%' : '피해·효과 +' + pct(CFG.level.pw) + '%'), col: c[0] === 'p' ? '#ffb347' : '#7fd8ff' };
  }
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
  const al = v.sk.filter(x => SK[x.id].cat === 'aura').map(x => SK[x.id].n + (battlePortrait ? ' ' + x.lv + '단계' : ' Lv.' + x.lv)), so = v.so;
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
    const sig = sl ? sl.id + sl.lv + (sl.ef || 0) + (spinning ? 'on' : '') : '-';
    if (Game.slotSig[k] !== sig) {
      Game.slotSig[k] = sig;
      b.hidden = !sl || D.cat === 'aura';   // 오라는 버튼 없음. 6개 모드의 7·8번 칸도 숨긴다
      if (sl) {
        const level = '<span class="landscape-battle-only">Lv</span>' + sl.lv + '<span class="portrait-battle-only">단계</span>';
        const detail = spinning ? '켜짐<span class="portrait-battle-only"> · ' + sl.lv + '단계</span><span class="skill-mana"> · 초당 −' + D.mps + '</span>' : level + '<span class="skill-mana"> · ' + Math.round(manaOf(v, sl)) + '</span>';
        b.className = 'sk'; b.style.borderColor = spinning ? '#ffc343' : CATC[D.cat];
        b.innerHTML = D.n + '<span class="lv">' + detail + '</span><em>' + KEYS[k] + '</em><span class="cdv" hidden></span>';
      }
      else { b.className = 'sk empty'; b.style.borderColor = ''; b.innerHTML = '빈 칸<em>' + KEYS[k] + '</em>'; }
      if (sl && sl.id === 'whirl') b.setAttribute('aria-pressed', String(!!spinning)); else b.removeAttribute('aria-pressed');
    }
    if (sl) b.classList.toggle('nomp', (v.mp || 0) < castMana(v, sl));
    const o = b.querySelector('.cdv');
    if (o && sl) {
      const cooling = sl.cd > 0.05;
      if (o.hidden === cooling) o.hidden = !cooling;
      if (cooling) {
        const t = sl.cd < 1 ? sl.cd.toFixed(1) : String(Math.ceil(sl.cd));
        if (o.textContent !== t) o.textContent = t;
        if (battlePortrait && !b.hidden) {
          const sweep = Math.min(100, Math.round(sl.cd / (spinning ? 0.3 : skCd(v, sl)) * 100)) + '%';
          if (o.style.getPropertyValue('--skill-cd') !== sweep) o.style.setProperty('--skill-cd', sweep);
        }
      }
    }
  }
  updateBaseButtons(v);
  // 카드: 고른 뒤 방장 답이 오기 전에는 숨긴다 (1초 지나도 그대로면 다시 보여 준다)
  const cnt = pkCount(v), of = v.pk.of || [], sig = JSON.stringify(of) + cnt + '|' + v.pk.rr;
  if (Game.pickSig && (Game.pickSig !== sig || performance.now() - Game.pickAt > 1000)) Game.pickSig = '';
  const show = of.length > 0 && !Game.pickSig && !s.over;
  const box3 = $('cards'), fold = $('cardFold');
  if (box3.hidden === show) box3.hidden = !show;
  if (fold.hidden === show) fold.hidden = !show;
  if (Game.cardSig === null || !of.length || s.over) {
    portraitOfferSig = '';
    if (box3.classList.contains('portrait-open')) setPortraitCards(false);
  }
  if (show && battlePortrait && portraitOfferSig !== sig) {
    portraitOfferSig = sig;
    setText('portraitCardCount', cnt + '장');
    fold.animate([{ boxShadow: '0 0 0 1px #ffd16644' }, { boxShadow: '0 0 12px 4px #ffd166cc', offset: .35 }, { boxShadow: 'none' }], 600);
  }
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
    reroll.textContent = v.pk.rr > 0 ? '다시 뽑기 ' + v.pk.rr + ' (4)' : '다시 뽑기 0';
    if (v.pk.rr > 0) bindCardChoice(reroll, chooseReroll);
    else { reroll.className = 'portrait-battle-only'; reroll.disabled = true; }
    meta.append(reroll);
    box3.append(meta);
  }
}
const txtCache = {};
function setText(id, t) { if (txtCache[id] !== t) { txtCache[id] = t; $(id).textContent = t; } }
function setPortraitCards(open) {
  $('cards').classList.toggle('portrait-open', open);
  $('cardFold').setAttribute('aria-expanded', String(open));
}
$('cardFold').addEventListener('click', () => setPortraitCards(!$('cards').classList.contains('portrait-open')));
function bindCardChoice(button, choose) {
  button.addEventListener('pointerdown', ev => { if (!battlePortrait) { ev.preventDefault(); ev.stopPropagation(); choose(); } });
  button.addEventListener('click', () => { if (battlePortrait) choose(); });
}
function pickBusy(v) { const sig = JSON.stringify(v.pk.of) + pkCount(v) + '|' + v.pk.rr; const busy = Game.pickSig === sig && performance.now() - Game.pickAt < 1000; return busy ? null : sig; }
function choosePick(k) { const s = Game.s; if (!s || s.over) return; const v = s.p[Game.me]; if (!v.pk.of || k > v.pk.of.length) return; const sig = pickBusy(v); if (!sig) return; Game.pkPress = k; Game.pickSig = sig; Game.pickAt = performance.now(); setPortraitCards(false); }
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
const cleanLoads = (L, n) => L.map(a => [...new Set((Array.isArray(a) ? a : []).filter(id => SK2.includes(id)))].slice(0, n));
try {
  const get = k => { const L = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(L) && L.length === 3 ? L : null; };
  const L8 = get('sfa-loads'), L6 = get('sfa-loads6') || L8;   // 처음에는 예전 8개 묶음의 앞 6개를 가져온다
  if (L8) Pick.all[8] = cleanLoads(L8, 8);
  if (L6) Pick.all[6] = cleanLoads(L6, 6);
  Pick.cur = Math.min(2, Math.max(0, +localStorage.getItem('sfa-loadi') || 0));
} catch (er) {}
for (const n of [6, 8]) if (!Pick.all[n].some(a => a.length)) Pick.all[n][0] = ['smash', 'whirl', 'mbolt', 'strike', 'tele', 'barrier', 'turret', 'aPow'].slice(0, n);
function savePick() { try { localStorage.setItem('sfa-loads', JSON.stringify(Pick.all[8])); localStorage.setItem('sfa-loads6', JSON.stringify(Pick.all[6])); localStorage.setItem('sfa-loadi', String(Pick.cur)); } catch (er) {} }
const PICKN = { wave: ['혼자 웨이브', '웨이브 시작'], bot: ['봇과 대전', '봇과 대전 시작'], host: ['방 만들기', '방 만들기'], botA: ['봇과 아레나', '봇과 아레나 시작'], hostA: ['아레나 방 만들기', '아레나 방 만들기'], join: ['방 들어가기', '방 들어가기'], joinA: ['아레나 방 들어가기', '방 들어가기'] };
function openPick(mode) { Pick.mode = mode; Pick.n = loadN(/A$/.test(mode) ? 'arena' : ''); $('pickT').textContent = '스킬 ' + Pick.n + '개를 고르세요.'; $('pickD').textContent = mode === 'wave' ? '적들의 웨이브를 막아 타워를 지키세요.' : /A$/.test(mode) ? '아레나: 둥근 땅에서 상대를 쓰러뜨리세요. 3판 2선승, 밖은 용암.' : mode === 'join' ? '방장이 고른 모드(라인전·아레나)로 들어가요.' : '상대 타워를 부수거나 상대를 쓰러뜨리세요.'; $('lobby').hidden = true; $('pickRoom').hidden = false; drawPick(); }
function skLine(D) {
  if (D.cat === 'aura') return '마나 없음 · 늘 켜짐';
  return '마나 ' + D.mana + ' · ' + D.cd + '초' + (D.d ? ' · 피해 ' + D.d + (D.cnt > 1 ? '×' + D.cnt : '') : '');
}
// 탭 (시안 12 "나"): 카드의 tab으로 나눈다. 고른 스킬은 오른쪽 판에 실제 버튼 자리(위 Q W E R, 아래 A S D F)대로 보인다
const PKTABS = [['atk', '⚔️ 공격'], ['def', '🛡 방어'], ['sum', '🐺 소환'], ['pas', '✨ 패시브'], ['uti', '🌀 유틸']];
const TABC = { atk: '#ff7a4d', def: '#5fb4ff', sum: '#b77cff', pas: '#ffd34d', uti: '#4fd6a0' };
const tabOf = id => SKILL_CARDS[id].tab;
if ($("bReset")) $("bReset").onclick = () => {   // 예전 시안 화면에는 이 버튼이 없다
 const b = $("bReset"); if (!b.classList.contains("cf")) { b.classList.add("cf"); b.textContent = "다 뺄까요?"; clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove("cf"); b.textContent = "초기화"; }, 2500); return; } clearTimeout(b._t); b.classList.remove("cf"); b.textContent = "초기화"; Pick.loads[Pick.cur].length = 0; savePick(); drawPick(); };
function pickSel(id) { const sel = Pick.loads[Pick.cur], i = sel.indexOf(id); if (i >= 0) sel.splice(i, 1); else if (sel.length < Pick.n) sel.push(id); savePick(); drawPick(); }
function drawPick() {
  const sel = Pick.loads[Pick.cur], box = $('loads'); box.innerHTML = '';
  Pick.loads.forEach((a, k) => { const b = document.createElement('button'); b.textContent = '묶음 ' + (k + 1) + ' (' + a.length + ')'; if (k === Pick.cur) b.className = 'on'; b.onclick = () => { Pick.cur = k; savePick(); drawPick(); }; box.append(b); });
  const cur = Pick.tab || 'atk', act = sel.filter(id => SK[id].cat !== 'aura'), aur = sel.filter(id => SK[id].cat === 'aura');
  $('pickRoom').style.setProperty('--c', TABC[cur]);
  // 탭
  const tb = $('pkTabs'); tb.innerHTML = '';
  for (const [k, n] of PKTABS) {
    const all = SK2.filter(id => tabOf(id) === k).length, got = sel.filter(id => tabOf(id) === k).length, b = document.createElement('button');
    b.className = 'pktab' + (k === cur ? ' on' : ''); b.style.setProperty('--c', TABC[k]);
    const nn = SK2.filter(id => tabOf(id) === k && SKILL_CARDS[id].nw).length;
    b.innerHTML = n + (got ? '<i>' + got + '</i>' : '') + '<small>' + all + '장' + (nn ? ' · <span class="nwt">새 ' + nn + '</span>' : '') + '</small>';
    b.onclick = () => { Pick.tab = k; drawPick(); $('skgrid').scrollTop = 0; }; tb.append(b);
  }
  // 카드: 굵은 줄 = 이 스킬만 하는 일 (act)
  const g = $('skgrid'); g.innerHTML = '';
  for (const id of SK2) {
    if (tabOf(id) !== cur) continue;
    const D = SK[id], on = sel.includes(id), b = document.createElement('button');
    b.className = 'skc' + (on ? ' on' : '') + (!on && sel.length >= Pick.n ? ' full' : '');
    b.innerHTML = '<b></b><span class="act"></span><span class="st"></span><span class="ds"></span>' + (on ? '<em>' + (D.cat === 'aura' ? '오라' : KEYS[act.indexOf(id)]) + '</em>' : '');
    b.querySelector('b').textContent = D.n; if (SKILL_CARDS[id].nw) { b.classList.add('nw'); b.querySelector('b').insertAdjacentHTML('beforeend', ' <i class="nw">새로</i>'); }   // 시안 16 새 카드
    b.querySelector('.act').textContent = SKILL_CARDS[id].act; b.querySelector('.st').textContent = skLine(D); b.querySelector('.ds').textContent = D.desc;
    b.onclick = () => pickSel(id); g.append(b);
  }
  // 오른쪽 판: 오라 + 버튼 8자리 (오라가 차지한 만큼 뒤 칸은 없음, 게임 화면과 같음)
  $('pkN').textContent = '내 버튼 ' + sel.length + '/' + Pick.n;
  const ab = $('pkAur'); ab.innerHTML = aur.length ? '' : '<span class="none">패시브(오라)는 버튼 없이 늘 켜져요</span>';
  for (const id of aur) { const b = document.createElement('button'); b.textContent = SK[id].n; b.onclick = () => pickSel(id); ab.append(b); }
  const pd = $('pkPad'); pd.innerHTML = '';
  for (let k = 0; k < Pick.n; k++) {
    const id = act[k], b = document.createElement('div');
    if (id) { b.className = 'sl'; b.style.setProperty('--c', TABC[tabOf(id)]); b.textContent = SK[id].n; b.onclick = () => pickSel(id); }
    else b.className = 'sl ' + (k < Pick.n - aur.length ? 'e' : 'x');
    b.insertAdjacentHTML('beforeend', '<em>' + KEYS[k] + '</em>'); pd.append(b);
  }
  $('bGo').textContent = sel.length === Pick.n ? '이 ' + Pick.n + '개로 ' + PICKN[Pick.mode || 'wave'][1] + ' ▶' : Pick.n + '개를 골라 주세요 (' + sel.length + '/' + Pick.n + ')'; $('bGo').disabled = sel.length !== Pick.n;
}
$('bGo').onclick = () => { const sel = Pick.loads[Pick.cur]; if (sel.length !== Pick.n) return; $('pickRoom').hidden = true; const l = sel.slice(), m = Pick.mode || 'wave';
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
