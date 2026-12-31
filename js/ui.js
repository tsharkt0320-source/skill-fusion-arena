// 화면 UI: 시간·레벨·카드·스킬 버튼, 매 프레임 그리기, 조작 연결, 시작.
// ---- 위 가운데: 시간, 레벨, 카드 / 오른쪽 아래: 스킬 버튼 ----

const SLOTS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'], KEYS = ['Q', 'W', 'E', 'A', 'S', 'D', 'R', 'F'];   // 앞 여섯 글쇠와 버튼 자리는 pad.js가 스킬 종류에 맞춰 바꾼다
const BASE_SLOTS = [7, 6], BASE_KEYS = BASE_SLOTS.map(k => KEYS[k]), BASE_COLORS = ['#ffdd78', '#53f5dc'], baseButtons = [];
// cameraPortrait: 세로 화면에서 카메라를 옆으로 90도 돌려 보는가. 웨이브와 보스전은 어느 기기에서나 위가 북쪽, 왼쪽이 서쪽이라 돌리지 않는다 (2026-12-26 사용자)
let battlePortrait = innerWidth <= innerHeight, cameraPortrait = innerWidth < innerHeight;
const northUp = s => !!s && (s.mode === 'wave' || !!s.bo), viewTurned = () => innerWidth < innerHeight && !northUp(Game.s);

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
      b.setAttribute('aria-keyshortcuts', BASE_KEYS[k]);
      b.innerHTML = '<span class="sk-name">' + D.n + '</span><span class="lv base-mana">' + NM(D.mana) + '</span><em>' + BASE_KEYS[k] + '</em><span class="cdv" hidden></span>';
      b.addEventListener('pointerdown', e => { e.preventDefault(); pressBase(k); });
      b.addEventListener('click', e => { if (e.detail === 0) pressBase(k); });
      pad.append(b); baseButtons.push(b);
    });
  }
  slots.forEach(({ id, cd, st }, k) => {
    const b = baseButtons[k], D = SK[id];
    lpAnti(b, id, v, cd, st);   // 모아 둔 안티 개수 (pow.js)
    b.classList.toggle('nomp', v.mp < D.mana);
    drawCooldown(b, cd, D.cd);
    const label = D.n + ' · 마나 ' + NM(D.mana) + (cd > 0 ? ' · 쿨타임 ' + Math.ceil(cd) + '초' : '');
    if (b.getAttribute('aria-label') !== label) b.setAttribute('aria-label', label);
  });
}
const ELI = { fire: '🔥', ice: '❄️', earth: '🪨', thunder: '⚡', wind: '💨', poison: '☠️', light: '✨', dark: '🌑' };   // 속성 아이콘
const CATC = { atk: '#ff8a5c', aura: '#ffd166', sum: '#b98cff', move: '#7fd8ff' };
const PSC = { pThird: '#ffb52e', pRun: '#ffe23a', pMana: '#58b8ff', pHeart: '#4fdc72', pLegacy: '#7fe9ff', pPair: '#ffd166' };   // 패시브 카드 색
// 패시브의 지금 상태: 몇 번째 · 다 찼음 · 잡은 수 · 방패 수
const PSUB = { pThird: '같은 적을 세 번째 때리면 피해 +' + NH(SK.pThird.val), pRun: '12칸 걸으면 다음 공격이 셋에게 +' + NH(SK.pRun.val), pMana: '마나가 많을수록 스킬 피해, 최대 +20%', pHeart: '큰 몬스터를 잡으면 최대 체력 +' + NH(SK.pHeart.val), pLegacy: '소환수가 지면 피해 ' + NH(SK.pLegacy.val) + ' 막는 방패', pPair: '옆 칸을 이어 쓰면 쿨타임 -20%' };   // 카드에 두 줄로 들어가는 짧은 설명
const pct = v => Math.round(v * 100);   // 비율 → % 숫자 (카드 글자는 config.js 설정 표에서 읽는다)
const BSTI = ['aHp', 'aPow', 'aSpd', 'aMana'], BSTC = ['#6fdc7c', '#ff8a5c', '#7fd8ff', '#58b8ff'], BSTU = ['그만큼 보스 공격을 더 버텨요', '기본 공격과 모든 스킬', '더 빨리 걸어요', '마나가 더 빨리 차요'];   // 스탯 카드
const statList = v => v.bc ? v.bc.map((n, k) => n ? [BSTI[k], BSTC[k], '+' + pct(CFG.boss.stat[BST[k]] * n) + '%'] : 0).filter(Boolean) : [];
function cardInfo(p, c) {
  if (c[0] === 'e') { const n = soN(p, c[1]); return { ty: '속성 소켓 · ' + (n ? n + 1 + '개째' : '새 속성'), n: ELN[c[1]], sub: SOD[c[1]][Math.min(2, n)], col: hex(ELC[c[1]]) }; }
  if (c[0] === 'u') return { ty: '한 번뿐인 카드', n: '스킬 융합', sub: CFG.fuse.lv + '레벨 스킬 둘을 하나로 합쳐요', col: '#ff9df0', svg: FUSVG };
  if (c[0] === 'n') { const D = SK[c[1]], t = PKTABS.find(x => x[0] === tabOf(c[1])); return { ty: (c[2] !== undefined ? '빈 칸에 · ' : '새 ') + (t ? t[1] : '스킬') + (isGnd(c[1]) ? ' · 땅' : ''), n: skName(c[1], p.cls, Game.myHero), sub: SKILL_CARDS[c[1]].act, col: CATC[D.cat], ic: c[1] }; }
  if (c[0] === 'p' || c[0] === 'f') {
    const sl = p.sk[c[1]]; if (!sl) return { ty: '강화', n: '?', sub: '', col: '#888' }; const D = SK[sl.id], aura = D.cat === 'aura';
    if (Game.s.mode === 'wave' && !aura) return { ty: '강화', n: slName(sl), sub: 'Lv' + sl.lv + ' → ' + (sl.lv + 1) + ' · ' + upTxt(), col: '#7be38f' };
    return { ty: c[0] === 'p' ? '강화 · 위력' : '강화 · 효율', n: slName(sl), sub: 'Lv' + sl.lv + ' → ' + (sl.lv + 1) + ' · ' + (c[0] === 'f' ? '마나 -' + pct(1 - CFG.level.efMana) + '% · 쿨 -' + pct(1 - CFG.level.efCd) + '%' : aura ? '효과 +' + pct(CFG.level.aura) + '%' : (lvT(sl.id) ? PWN[pwType(sl.id)] || '효과 +' : '피해·효과 +') + pct(D.crt ? CFG.wave.ba.crUp[1] : CFG.level.pw) + '%'), col: c[0] === 'p' ? '#ffb347' : '#7fd8ff' };
  }
  if (c[0] === 's') { const k = c[1], n = p.bc ? p.bc[k] : 0, u = pct(CFG.boss.stat[BST[k]]); return { ty: '스탯' + (n ? ' · ' + (n + 1) + '번째' : ''), n: BSTN[k] + ' +' + u + '%', sub: BSTU[k], col: BSTC[k], ic: BSTI[k] }; }   // 보스전 쉬는 시간
  if (c[0] === 'v') return { ty: '패시브', n: SK[c[1]].n, sub: PSUB[c[1]] || SK[c[1]].desc, col: PSC[c[1]] || '#ffd166', ic: c[1] };
  if (c[0] === 'a') return { ty: '오라 · ' + (c[3] ? c[3] + '초' : '끝까지'), n: SK[c[1]].n + (c[2] > 1 ? ' ' + c[2] + '단계' : ''), sub: SK[c[1]].desc + (c[2] > 1 ? ' (효과 +' + pct(CFG.level.aura * (c[2] - 1)) + '%)' : ''), col: '#ffd34d' };
  return { ty: '체력', n: '최대 체력 +' + NH(CFG.level.hpCard), sub: '모든 스킬이 최고 단계', col: '#6fdc7c' };
}
function updateUI(v, s, dt) {
  const left = Math.max(0, GAME_T - (s.time || 0)), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  let modeLabel = '라인전';
  if (s.mode === 'wave' && (s.dl || s.rf)) { modeLabel = ''; Exped.top(s); }   // 거울 그림자 · 틈 안 결전
  else if (s.mode === 'wave') {
    modeLabel = '';
    const n = s.m.filter(m => m.hp > 0 && m.tm === s.mt).length, w = s.wp[Game.me];
    setText('clock', (innerWidth < 380 ? '' : '웨이브 ') + s.wave + '/' + WAVE_N + (s.wel && s.wel.length ? ' ' + s.wel.map(e => ELI[e]).join('') : ''));
    if (!w.dead) Chip.wave(n ? 'foe' : s.wave >= WAVE_N ? '' : s.due ? 'camp' : 'clock', n ? n : s.wave >= WAVE_N || s.due ? '' : Math.max(0, Math.ceil(s.next - s.time))); else Chip.wave('', w.dead ? (s.n > 1 ? w.rv > .05 ? '친구가 살리는 중 ' + Math.min(99, Math.floor(w.rv / CFG.wave.co.rev * 100)) + '%' : Math.ceil(w.rsp) + '초 뒤 일어나요' : '다시 일어나기 ' + Math.ceil(w.rsp) + '초') : n ? '남은 적 ' + n : s.wave >= WAVE_N ? '' : s.due ? '곧 강화 타임' : '다음 웨이브 ' + Math.max(0, Math.ceil(s.next - s.time)) + '초');
  } else if (s.mode === 'arena') {   // 아레나: 라운드 시간, 이긴 판 수, 땅이 줄어드는지
    const rt = Math.floor(s.rt || 0);
    
    const rw = rwMine(s); modeLabel = s.rd + '라운드 · ' + rw[0] + ' : ' + rw[1];
    const status = s.hold > 0 ? '준비' : s.rt > ARENA_CLOSE_T ? LAKEM ? '얼음이 다 녹는 중' : '용암이 가운데까지 차오르는 중' : s.safe < ARENA_R0 ? '땅이 줄어드는 중' : Math.max(0, Math.ceil(ARENA_SHRINK_T - s.rt)) + '초 뒤 땅이 줄어듦';
    Chip.wave(s.hold > 0 ? '' : LAKEM ? 'melt' : 'lava', (s.hold > 0 || s.rt >= ARENA_SHRINK_T ? '' : Math.max(0, Math.ceil(ARENA_SHRINK_T - s.rt)))); setText('clock', Math.floor(rt / 60) + ':' + String(rt % 60).padStart(2, '0') + ' · ' + rw[0] + ' : ' + rw[1]);
    if (s.rdShown !== s.rd && !s.gp) { s.rdShown = s.rd; flashText(s.rd + '라운드!', '#ffd166', (s.tv ? '우리 편 ' : '') + rw[0] + ' : ' + rw[1] + (s.tv ? ' 상대 편' : '')); }   // 스탯 판이 닫힌 뒤에
  } else if (s.mode === 'boss') {   // 보스 협동전: 걸린 시간 (체력 막대는 boss.js)
    const t = Math.floor(s.time || 0); modeLabel = '보스전';
    setText('clock', Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'));
    Chip.wave(s.over || v.hp <= 0 || !(s.bo.rest > 0) ? '' : 'clock', s.over ? '' : v.hp <= 0 ? '쓰러졌어요 · 친구가 옆에 서면 일어나요' : s.bo.rest > 0 ? Math.ceil(s.bo.rest) + (pkCount(v) ? ' · 카드 고르기 ' + pkCount(v) + '번 남음' : ' · 준비 끝') : '');
  } else {
    setText('clock', mm + ':' + String(ss).padStart(2, '0'));
    Chip.wave('clock', (s.time || 0) < FIRST_WAVE ? Math.ceil(FIRST_WAVE - s.time) : Math.ceil(WAVE_T - ((s.time - FIRST_WAVE) % WAVE_T)));
  }
  if (battlePortrait) setText('portraitMode', modeLabel);
  setText('lvT', ('' + v.lv) + (s.mode === 'wave' && v.spt ? ' · 강화 ' + v.spt : '')); $('lvrow').hidden = s.mode === 'arena' || s.mode === 'boss';   // 아레나는 레벨 없음 (라운드 사이 스탯 점수)
  const hk = Math.max(0, v.hp) / v.mhp; $('hpB').style.width = (hk * 100).toFixed(1) + '%'; $('hpB').style.background = hk > .5 ? '#4ee06a' : hk > .25 ? '#ffd166' : '#ff5a5a';
  setText('hpT', '' + Math.min(NH(v.mhp), Math.max(0, Math.ceil(v.hp * CFG.num.hp))));
  $('mpB').style.width = (v.mp / v.mmp * 100).toFixed(1) + '%'; setText('mpT', '' + Math.floor(v.mp * CFG.num.mp));
  Chip.draw(v, s);   // 왼쪽 위: 오라·패시브 아이콘 (chip.js)
  $('xpB').style.width = (v.lv >= MAX_LV ? 100 : (v.exp || 0) / EXP_NEED(v.lv) * 100).toFixed(1) + '%';
  Game.lvFlash = Math.max(0, Game.lvFlash - dt); $('lvrow').classList.toggle('flash', Game.lvFlash > 0);
  // 스킬 버튼 (묶여 있는 동안 어둡게)
  PadE.sync(v); $('pad').classList.toggle('held', (v.lock || 0) > 0.05);
  for (let k = 0; k < 8; k++) {

    const b = $(SLOTS[k]), sl = v.sk[k], D = sl && SK[sl.id], spinning = sl && (spinOn(v, sl.id) || (sl.id === 'rebuild' && v.brk) || again46(v, sl.id) || (sl.id === 'lens' && v.lz > 0));   // 한 번 더 누르는 상태
    const back = sl && sl.id === 'tele' && v.tb > 0, lab = !sl ? '' : back ? '돌아가기' : sl.fu ? slName(sl) : skName(sl.id, v.cls, Game.myHero);   // 순간이동은 떠난 자리로 돌아갈 수 있는 동안 이름이 바뀐다
    const visible = !!D && !v.bs?.[BASE_SLOTS.indexOf(k)], aura = visible && D.cat === 'aura';
    const mana = visible && !aura ? sl.id === 'lens' ? NM(lensMp(sl)) + '/초' : NM(castMana(v, sl)) : '';   // 버튼 글자는 이름과 마나만 (단계는 카드에 나온다)
    const sig = visible ? [sl.id, isMy(sl.id) ? sl.fu + SK[sl.id].n : sl.fu || '', mana, !!spinning, evStage(s, sl)].join('|') : '-';   // 빈칸은 안 보인다
    if (Game.slotSig[k] !== sig) {
      Game.slotSig[k] = sig;
      b.hidden = !visible;
      if (visible) {
        b.className = aura ? 'sk aura' : spinning && bid(sl.id) === 'whirl' ? 'sk turning' : 'sk'; if (!spinning && aimed(sl.id)) b.classList.add('aimk'); b.style.borderColor = spinning ? '#ffc343' : CATC[D.cat];
        b.innerHTML = '<span class="sk-name' + PadE.sm(lab) + '">' + lab + '</span>' + (sl.fu ? '<i class="fu-b" style="background:' + (isMy(sl.id) ? FU[fuE(sl)].c : fuCol(sl.fu)) + '">' + (isMy(sl.id) ? MySk.eic(SK[sl.id].my.e) : icon(sl.fu)) + '</i>' : '') + (aura ? '' : '<span class="lv base-mana">' + mana + '</span>') + (aura ? '' : '<em>' + KEYS[k] + '</em>')  + '<span class="cdv" hidden></span>';
      }
      b.classList.toggle('ev1', visible && evStage(s, sl) === 1); b.classList.toggle('ev2', visible && evStage(s, sl) === 2);   // 스킬 진화: 별 하나·둘
      if (visible && bid(sl.id) === 'whirl') b.setAttribute('aria-pressed', String(!!spinning)); else b.removeAttribute('aria-pressed');
    }
    if (!visible || aura) continue;   // 오라는 누르지 않아도 늘 켜져 있다
    b.classList.toggle('nomp', (v.mp || 0) < castMana(v, sl));
    drawCooldown(b, sl.id === 'tele' && v.tb > 0 ? 0 : sl.cd, spinning ? 0.3 : skCd(v, sl));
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
      if (ci.ic || ci.svg) { b.classList.add('new'); b.insertAdjacentHTML('afterbegin', '<i class="c-ic" style="background:' + ci.col + '">' + (ci.svg || icon(ci.ic)) + '</i>'); }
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
function choosePick(k) { const s = Game.s; if (!s || s.over) return; const v = s.p[Game.me]; if (!v.pk.of || k > v.pk.of.length || FuseUI.on) return; if (v.pk.of[k - 1][0] === 'u') return FuseUI.open(); const sig = pickBusy(v); if (!sig) return; Game.pkPress = k; Game.pickSig = sig; Game.pickAt = performance.now(); }
function chooseReroll() { const s = Game.s; if (!s || s.over) return; const v = s.p[Game.me]; if (!v.pk.of || !v.pk.of.length || v.pk.rr <= 0) return; const sig = pickBusy(v); if (!sig) return; Game.rrPress = true; Game.pickSig = sig; Game.pickAt = performance.now(); }

function resize() {
  VW = innerWidth; VH = innerHeight;
  battlePortrait = VW <= VH;
  cameraPortrait = viewTurned();
  if (rd) { rd.setSize(VW, VH, false); bloomSize(VW, VH); cam.aspect = VW / VH; cam.fov = VW < VH ? 66 : 42; cam.updateProjectionMatrix(); }   // 세로 화면도 된다 (카메라가 길을 따라 본다)
}
addEventListener('resize', resize);

let lastF = performance.now(), idleT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (!rd) return;
  const dt = Math.min(0.05, (now - lastF) / 1000); lastF = now; idleT += dt;
  const s = Game.s; let focusX = Math.sin(idleT * 0.12) * 7, focusZ = 0, side = 1; cameraPortrait = viewTurned();
  if (s) {
    const views = getViews(), me = Game.me; side = me & 1 && !s.co ? -1 : 1;
    for (let i = 0; i < heroN(s); i++) { if (feelFrozen(i)) continue; syncHero(i, views[i], dt); heroAnim(i, views[i], dt); feelHero(i, views[i], dt); }   // 히트 스톱 동안은 영웅 그림을 멈춘다
    sync79(s, dt); syncMinions(s, dt); syncTowers(s, views[me]); syncProj(s, now); Fx80.sync(s, now, dt); syncLp(s, now, dt); Chief.sync(s, dt, now); Fx86.sync(s, now, dt); Fx115.sync(s, now, dt); Fx130.sync(s, now, dt); SumFx.sync(s); syncZones(s, now, dt); syncSpecial(s, now, dt); syncField40(s, now, dt); syncBody40(s, now, dt); syncField44(s, now, dt); syncBody44(s, now, dt); syncField46(s, now, dt); syncBody46(s, now, dt); syncField52(s, now, dt); syncField64(s, now, dt); syncBody52(s, now, dt); syncBody65(s, now, dt); syncBody68(s, now, dt); syncBody69(s, now, dt); syncMsk56(s, now, dt); syncMsk76(s, now, dt); syncMsk78(s, now, dt);
    { const f = s.tv && s.p[me].hp <= 0 && s.p[palTv(me)].hp > 0 ? palTv(me) : me; focusX = X(HV[f].x) + DragonFx.cx; focusZ = Z(HV[f].y) + DragonFx.cz; }   // 2대2에서 쓰러져 있는 동안은 친구를 지켜본다
    updateUI(views[me], s, dt); FuseUI.frame(s); PowUI.frame(s);
    Game.offX *= 0.85; Game.offY *= 0.85;
  } else { syncTowers(null, null); syncSpecial(null); syncField40(null, 0, 0); syncBody40(null, 0, 0); syncField44(null, 0, 0); syncBody44(null, 0, 0); syncField46(null, 0, 0); syncBody46(null, 0, 0); syncField52(null, 0, 0); syncField64(null, 0, 0); syncBody52(null, 0, 0); syncBody65(null, 0, 0); syncBody68(null, 0, 0); syncBody69(null, 0, 0); }
  arenaCd(s); aimFrame(s, dt); Tutor.frame(now); MySk.frame(now);   // 경로선·경로원, 화면 확대 (aim.js)
  // 넓은 싸움터: 좌우·위아래 모두 나를 따라간다
  const por = cameraPortrait, tall = !por && VW < VH, xm = W / U / 2, wv = worldMode === 'wave', wx = DARKM && wv ? xm - 4.5 : wv ? 13.5 : 12, wl = DARKM && wv ? 8 : wv ? 7 : 12, tx = tall ? Math.max(-wx, Math.min(wx, focusX)) : por ? Math.max(-xm + 3, Math.min(xm - 3, focusX)) : Math.max(-xm + wl, Math.min(xm - wl, focusX)), zc = worldMode === 'wave' ? DARKM ? [38, 38] : [14, 14] : LANEM ? [8, 8] : [6.5, 5], tz = tall ? Math.max(-(wv ? DARKM ? 38 : 16 : xm - 3), Math.min(wv ? DARKM ? 38 : 16 : xm - 3, focusZ)) : por ? Math.max(-zc[0], Math.min(zc[0], focusZ)) : Math.max(-zc[1] - (wv ? 2.5 : 0), Math.min(zc[1], focusZ));
  camX += (tx - camX) * Math.min(1, dt * (s ? 5 : 1)); camZ += (tz - camZ) * Math.min(1, dt * (s ? 5 : 1));
  shake = Math.max(0, shake - dt); const sh = shake * .7;
  // 가로: 옆에서 본다 (길이 좌우). 세로: 내 타워 쪽 뒤에서 본다 (길이 아래→위)
  camL += (landY(X(HV[Game.me] ? HV[Game.me].x : W / 2), Z(HV[Game.me] ? HV[Game.me].y : H / 2)) * .6 - camL) * Math.min(1, dt * 4);   // 언덕·골짜기를 따라 조금 오르내린다
  if (por) { cam.position.set(camX - side * 12 * DragonFx.zoom + (rnd() - .5) * sh, 19 * DragonFx.zoom + camL + (rnd() - .5) * sh, camZ + (rnd() - .5) * sh); cam.lookAt(camX + side * 4.5, camL, camZ); }
  else if (tall) { cam.position.set(camX + (rnd() - .5) * sh, 19 * DragonFx.zoom + camL + (rnd() - .5) * sh, camZ + 12 * DragonFx.zoom); cam.lookAt(camX, camL, camZ - 4.5); }   // 세로 화면의 웨이브: 남쪽에서 북쪽을 본다
  else { cam.position.set(camX + (rnd() - .5) * sh, 18 * DragonFx.zoom + camL + (rnd() - .5) * sh, camZ + side * 15.5 * DragonFx.zoom); cam.lookAt(camX, camL, camZ + side * 1.4); }
  BossFx.frame(s, dt, now);   // 보스 협동전: 용암괴수·예고·카메라 (boss.js)
  roundFrame(s, dt, side);   // 아레나 라운드 사이: 쓰러뜨림 카메라(게임 카메라를 덮어씀)·금 간 땅·스탯 판 (round.js)
  duoFrame(s, dt, now);   // 함께 하는 웨이브: 작은 지도·친구 칸·방향 표시·살리기 고리 (duo.js)
  Past81.frame(s, dt); Run111.frame(s, dt); Lake111.frame(s, dt);   // 보스전 완벽한 순간 (past.js)
  DragonFx.frame(s, dt, now);   // 웨이브 30 큰 용 (dragon.js)
  Ending.frame(s, dt, now);   // 검은 용의 어둠과 구멍, 결말 장면 (ending.js)
  if (typeof ItemE !== 'undefined') ItemE.frame(s, dt, now);   // 보물 상자·전환 버튼 (item.js)
  if (typeof ShopE !== 'undefined') ShopE.frame(s, dt);   // 라인전 돈·상점 (shop.js)
  Exped.frame(s, dt, now);   // 원정 웨이브: 둥지·틈 안 경기장·귀환 (exped.js)
  DarkE.frame(s, dt, now); OuterE.frame(s, dt, now); HydraE.frame(s, dt, now); if (typeof CritE !== 'undefined') CritE.frame(s, dt, now), SpiritE.frame(s, dt, now); if (typeof MorphE !== 'undefined') MorphE.frame(s, dt, now), AvE.frame(s, dt, now);   // 웨이브: 어둠지하 (dark.js)
  Map89.frame(s, dt, now);   // 새 맵: 별똥별·시야·소굴 (map89.js)
  supFrame(s, dt);   // 깜짝 규칙: 뜨거운 감자·선물 상자 (sup.js)
  campFrame(s, dt);   // 웨이브 야영지 정비 (camp.js)
  sun.position.set(camX + 8, 22, camZ + 10); sun.target.position.set(camX, 0, camZ);
  const fdt = dt * feelFx(); stepFx(fdt); partStep(fdt); starStep(fdt); flashL.intensity *= Math.pow(0.02, dt);
  drawFrame(); Gate.frame(); feelPost(); feelFrame(dt);
  // 이름표 자리 (카메라를 옮긴 뒤 계산)
  if (s) {
    for (const h of HV) if (h) place(h.lab, X(h.x), h.labY, Z(h.y));
    for (const v of MV.values()) { place(v.lab, v.wx, v.labY, v.wz); if (v.tl) place(v.tl, v.wx, 0, v.wz, 10); }
  }
  TV.forEach(t => { if (!s || !t.show) t.lab.style.display = 'none'; else place(t.lab, X(t.x), t.labY, Z(t.y)); });
  place44(); Past81.words(s, dt);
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
    if (cl > 0 && cl <= CD_LEAD) { const k = Math.ceil(cl); key = 'c' + k; html = '<b>' + k + '</b>초 뒤 ' + (LAKEM ? '얼음이 다 녹아요' : '용암이 다 덮어요'); }
    else if (cl <= 0 && cl > -2) { key = 'cm'; html = LAKEM ? '얼음이 가운데까지 녹아요!' : '용암이 가운데까지 차올라요!'; }
  }
  const el = $('cdown');
  if (!key) { if (!el.hidden) el.hidden = true; cdKey = ''; return; }
  if (key !== cdKey) { cdKey = key; el.innerHTML = CHIP.ui(LAKEM ? 'melt' : 'lava') + (html.match(/<b>.*<\/b>/) || [''])[0]; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  if (el.hidden) el.hidden = false;
}

// ---------- 조작 연결 ----------
const KEYMAP = { KeyQ: 0, KeyW: 1, KeyE: 2, KeyA: 3, KeyS: 4, KeyD: 5, KeyR: 6, KeyF: 7 };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.key.startsWith('Arrow')) { Game.keys[e.key] = true; e.preventDefault(); }
  if (e.repeat || !Game.s) return;
  const base = baseButtons.length ? BASE_KEYS.findIndex(k => e.code === 'Key' + k) : -1;   // 기본기(안티 F · 디스펠 R)가 있는 모드
  if (base >= 0) pressBase(base);
  else if (KEYMAP[e.code] !== undefined) { Game.skPress = KEYMAP[e.code]; Game.skKey = true; }
  else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') choosePick(+e.code.slice(5));
  else if (e.code === 'Digit4') chooseReroll();
});
addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) Game.keys[e.key] = false; });
addEventListener('blur', () => { Game.keys = {}; });
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;   // 마우스는 오른쪽 클릭으로 걷는다 (aim.js)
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
SLOTS.forEach((id, k) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); Game.skPress = k; Game.skKey = false; }));
$('fakeLag').onchange = e => { Net.lag = +e.target.value; };
// 항복·나가기를 누르면 바로 끝내지 않고 "다시 게임으로"도 고르게 한다 (2026-12-26 사용자). 혼자 하는 판은 창이 떠 있는 동안 멈춘다
const quitBox = document.createElement('div'); quitBox.id = 'quit'; quitBox.className = 'lb-dim'; quitBox.hidden = true; quitBox.setAttribute('role', 'dialog'); document.body.append(quitBox);
function quitClose() { quitBox.hidden = true; Game.hold = 0; }
$('btnGiveUp').onclick = () => {
  if (!Game.s || Game.s.over || !quitBox.hidden) return;
  const bot = Game.role === 'bot', word = $('btnGiveUp').dataset.t || $('btnGiveUp').textContent, sh = document.createElement('div'), h = document.createElement('h3'), add = (n, c, f) => { const b = document.createElement('button'); b.textContent = n; b.className = c; b.onclick = () => { quitClose(); f && f(); }; sh.append(b); return b; };
  sh.className = 'lb-sheet'; h.textContent = bot ? '잠깐 멈췄어요' : word === '항복' ? '항복할까요?' : '나갈까요?'; quitBox.setAttribute('aria-label', h.textContent); sh.append(h); Game.hold = bot ? 1 : 0; Game.keys = {};
  const back = add('다시 게임으로', 'lb-gold'); if (bot) { add('한 판 더', 'rs-g', restart); add('로비로', 'rs-g', () => showLobby()); } else add(word, 'rs-g', giveUp);
  quitBox.replaceChildren(sh); quitBox.hidden = false; back.focus({ preventScroll: true });
};
addEventListener('keydown', e => { if (e.key === 'Escape' && !quitBox.hidden) quitClose(); });
const giveUp = () => {
  if (!Game.s || Game.s.over) return;
  if (Game.s.mode === 'wave' && Game.role !== 'bot') { Net.send({ t: Game.role === 'guest' ? 'give' : 'bye' }); Net.onClose = null; Game.role = ''; setTimeout(() => showLobby('웨이브에서 나왔어요. 친구는 이어서 해요'), 300); return; }
  if (Game.s.bo && Game.role === 'guest' && Game.s.p.length > 2) { Net.send({ t: 'give' }); Net.onClose = null; Game.role = ''; setTimeout(() => showLobby('보스전에서 나왔어요. 친구들은 이어서 해요'), 300); return; }
  if (Game.s.tv && Game.role === 'guest') { Net.send({ t: 'give' }); Net.onClose = null; Game.role = ''; setTimeout(() => showLobby('2대2에서 나왔어요. 남은 사람들은 봇과 이어서 해요'), 300); return; }
  if (Game.role === 'guest') Net.send({ t: 'give' }); else endGame(1, Game.role === 'bot' ? '항복' : '방장 항복');
};
// 시험용: 주소 끝에 ?debug 를 붙이면 콘솔에서 경험치를 줄 수 있다 (SFA.exp(0, 100)). SFA.ko(1) = 상대 쓰러뜨리기 (방장·봇)
if (/[?&]debug/.test(location.search)) window.SFA = { Game, ko: i => { if (Game.s && !Game.s.gp) Game.s.p[i].hp = 0; }, exp: (i, n) => { const ev = []; gainExp(Game.s, i, n, ev); ev.forEach(onEv); if (Game.role === 'host') sendSnap(ev); } };
if (!T3) { lobbyOff('all'); $('lobbyMsg').textContent = '3D 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'; }
else {
  try { init3D(); requestAnimationFrame(frame); }
  catch (er) { rd = null; lobbyOff('all'); $('lobbyMsg').textContent = '이 기기에서 3D 화면을 켜지 못했어요 (WebGL).'; }
  if (typeof Peer === 'undefined') { lobbyOff('net'); if (!$('lobbyMsg').textContent) $('lobbyMsg').textContent = '연결 도구를 불러오지 못했어요. 봇 연습과 웨이브만 할 수 있어요.'; }
  else if (rd) joinByLink();   // 친구가 보낸 링크로 열었을 때 (friend.js)
}
