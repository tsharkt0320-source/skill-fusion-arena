// 웨이브 야영지 = "강화 타임" (시안 49 다 → 시안 109 나, 2026-12-28 사용자): 다섯 웨이브마다 싸움을 멈추고 강화 횟수를 스킬·영웅·타워에 나눠 쓴다. 모양은 로비 스킬 책(lobby.js)과 같고, 아래 스킬 버튼은 싸울 때 자리 그대로다
// 스킬 버튼이나 책의 UP을 누르면 바로 오른다 (위력과 효율이 함께, rules.js upBoth). 다음 웨이브 몬스터는 보여 주지 않는다 (사용자)
// 판정은 rules.js campOpen·campAct (s.camp 열림, p.spt 남은 횟수. 속성도 횟수 1번, 여덟 가지 가운데 세 번까지). 여기는 화면만 그린다. 둘이 하는 웨이브면 친구 줄(duo.js duoCamp)과 준비 단추가 나오고, 손님은 고른 것을 방장에게 보낸다
const cpNum = n => Math.round(n).toLocaleString('ko');
const CP = { on: false, tab: 'sk', view: '', tip: 0, up: 0, hit: -1 }, UP2 = 110;   // up: 폰 세로에서 영웅이 보이는 자리를 올린 px, UP2 = 스킬 버튼 두 칸. hit: 방금 올린 스킬 칸
const cpBox = document.createElement('div'); cpBox.id = 'camp'; cpBox.hidden = true; document.body.append(cpBox);
const upTxt = () => { const [a, b] = CFG.wave.camp.up, L = CFG.level; return '위력 +' + pct(L.pw * a) + '% · 쿨 −' + pct(1 - L.efCd ** b) + '% · 마나 −' + pct(1 - L.efMana ** b) + '%'; };   // UP 한 번에 오르는 것
const cpSvg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
const CP_IC = { hero: cpSvg('M12 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM3 22c0-6 4-9 9-9s9 3 9 9z'), gem: cpSvg('M6 3h12l4 6-10 12L2 9z'), tower: cpSvg('M5 2h3v3h2V2h4v3h2V2h3v7l-2 2v8h2v3H5v-3h2v-8L5 9z'), heart: cpSvg('M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z'),
  fix: cpSvg('M22 6a6 6 0 0 1-8 6l-8 9-3-3 9-8a6 6 0 0 1 7-8l-3 4 2 2z'), wall: cpSvg('M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z'), gun: cpSvg('M2 9l14-5 3 8-14 4zM6 17a4 4 0 1 1 8 0 4 4 0 0 1-8 0z') };
const cpRow = (c, ic, name, sub, bt, cls = '') => '<div class="cp-row' + cls + '"><span class="bk-ic bk-' + c + '">' + ic + '</span><div><b>' + name + '</b><span>' + sub + '</span></div>' + bt + '</div>';
function cpVal(p, sl) {   // 지금 이 스킬의 수치 한 줄
  const D = SK[sl.id], K = lvScale(p.lv) * (1 + CFG.level.pw * sl.pw); if (isAura(sl.id)) return '효과 +' + pct(CFG.level.aura * (sl.lv - 1)) + '%';
  const a = D.d > 0 ? (tabOf(sl.id) === 'sum' ? '공격 ' : '피해 ') + cpNum(NH(dmg2(p, sl))) : D.amt > 0 ? '막기 ' + cpNum(NH(D.amt * K)) : D.heal > 0 ? '회복 ' + cpNum(NH(D.heal * K)) : '';
  return (a ? '<s>' + a + '</s> · ' : '') + '<s>' + skCd(p, sl).toFixed(1) + '초 · 마나 ' + NM(manaOf(p, sl)) + '</s>';
}
function cpDraw() {
  const s = Game.s, p = s.p[Game.me], g = s.wp[Game.me], duo = s.co && s.n > 1, rd = duo && p.rdy, T = s.t[0], D = CFG.wave.camp, L = CFG.level, n = p.spt, old = cpBox.querySelector('.cp-bd'), top = old && CP.drawn === CP.tab ? old.scrollTop : 0; CP.drawn = CP.tab;
  const up = (a, no, l = 'UP') => '<button class="cp-up" data-a="' + a + '"' + (no || rd || n < 1 ? ' disabled' : '') + '>' + l + '</button>', max = sl => sl.lv >= SK_MAX;
  let body, note = '';
  if (CP.tab === 'sk') { note = 'UP 한 번에 ' + upTxt(); body = p.sk.map((sl, k) => cpRow(tabOf(sl.id) + (aimed(sl.id) ? ' aimk' : ''), icon(sl.id) + (sl.fu ? '<u class="fu-b" style="background:' + FU[FU_OF[sl.fu]].c + '">' + icon(sl.fu) + '</u>' : ''), slName(sl) + ' <small>Lv ' + sl.lv + '/' + SK_MAX + '</small>', cpVal(p, sl) + Evo.row(sl, 1), up('p,' + k, max(sl), max(sl) ? '최고' : 'UP'), CP.hit === k ? ' hit' : '')).join(''); }
  else if (CP.tab === 'me') body = baBody(p, up) + cpRow('atk', CP_IC.heart, '튼튼한 몸', '최대 체력 ' + cpNum(NH(p.mhp)) + ' (+' + NH(L.hpCard) + ')', up('h'));
  else if (CP.tab === 'el') {   // 여덟 가지를 모두 늘어놓는다: 찍은 것은 지금과 다음, 안 찍은 것은 첫 단계와 끝까지 찍었을 때
    const M = SO_LV.length, full = !soOpen(p); note = full ? '이번 판의 속성 ' + M + '번을 다 찍었어요' : '같은 속성을 또 찍으면 더 세져요 · 속성은 ' + (M - p.so.length) + '번 더';
    body = ELS.map(e => { const v = soN(p, e), D = SOD[e], big = '<em class="ev3">'; return cpRow('sum', ELI[e], ELN[e] + ' 속성 <small>Lv ' + v + '/' + M + '</small>', (v ? '지금 ' + D[v - 1] : 'Lv 1 ' + D[0]) + (v >= M ? '' : big + (v ? '다음 ' + D[v] : 'Lv ' + M + ' ' + D[M - 1]) + '</em>'), up('e,' + e, full, v >= M ? '최고' : 'UP'), v ? ' on' : ''); }).join('');
  }
  else body = cpRow('uti', CP_IC.fix, '타워 고치기', cpNum(NH(T.hp)) + ' / ' + cpNum(NH(T.mhp)) + ' · 체력 +' + cpNum(NH(D.fix)), up('fix', T.hp >= T.mhp, T.hp >= T.mhp ? '가득' : 'UP')) + cpRow('uti', CP_IC.wall, '단단한 벽' + (T.wl ? ' <small>' + T.wl + '번</small>' : ''), '최대 체력 +' + NH(D.wall) + ', 체력도 +' + NH(D.wall), up('wall')) + cpRow('uti', CP_IC.gun, '빠른 대포' + (T.gun ? ' <small>' + T.gun + '번</small>' : ''), '타워가 ' + pct(D.gun) + '% 더 자주 쏴요', up('gun'));
  const head = n ? '강화 <b>' + n + '번</b> 남았어요' : '강화를 다 썼어요', cell = PadE.cells().length >= p.sk.length ? PadE.cells() : PadE.plan(p.sk.map(x => x.id));
  const at = c => { const [x, y] = PadE.book(c); return 'right:calc(var(--safe-right) + ' + (x - 25) + 'px);bottom:calc(var(--safe-bottom) + ' + (y - 25) + 'px)'; };
  const pad = p.sk.map((sl, k) => '<button class="cp-k bk-' + tabOf(sl.id) + (aimed(sl.id) ? ' aimk' : '') + (CP.hit === k ? ' hit' : '') + '" data-k="' + k + '" style="' + at(cell[k].c) + '" aria-label="' + slName(sl) + ' ' + sl.lv + '단계' + (n && !max(sl) ? ', 눌러서 강화' : '') + '">' + icon(sl.id) + '<em>' + (max(sl) ? '최고' : 'Lv' + sl.lv) + '</em>' + (n && !rd && !max(sl) ? '<i>+</i>' : '') + '</button>').join('') + BASE_SK.map((id, j) => '<span class="cp-k fix bk-fix" style="' + at(BASE_SLOTS[j]) + '">' + icon(id) + '</span>').join('');
  cpBox.classList.toggle('duo', !!duo);
  cpBox.innerHTML = '<div class="cp-top"><b>강화 타임!</b><span>레벨 ' + (g.lv0 < p.lv ? g.lv0 + ' → ' : '') + '<em>' + p.lv + '</em></span><button data-snd aria-label="설정">' + sym('gear') + '</button></div>' + duoCamp(s) +
    '<section class="bk-book cp-pan"><div class="cp-lf' + (n ? '' : ' no') + '"><span>' + head + '</span>' + (note ? '<small>' + note + '</small>' : '<small>스킬·영웅·속성·타워에 나눠 써요</small>') + '</div><div class="cp-bd">' + body + '</div></section>' +
    '<nav class="bk-tabs">' + [['sk', '스킬', 'atk', icon('smash')], ['me', '영웅', 'def', CP_IC.hero], ['el', '속성', 'sum', CP_IC.gem], ['tw', '타워', 'uti', CP_IC.tower]].map(([t, l, c, ic]) => '<button class="bk-' + c + '" data-tab="' + t + '" aria-pressed="' + (CP.tab === t) + '">' + ic + l + '</button>').join('') + '</nav>' +
    '<div class="cp-tr"><button class="fu" data-fu>' + FUSVG + '융합</button><button data-a="un"' + (rd || !g.undo.length ? ' disabled' : '') + '>되돌리기</button></div><img class="bk-hero" src="' + heroImg(Game.myHero) + '" alt="" draggable="false">' + pad +
    '<button class="cp-go' + (rd ? ' w' : '') + '" data-a="go">' + (duo ? (rd ? '준비했어요' : '준비') + '<small class="cp-wt"></small>' : '웨이브 ' + (s.wave + 1) + ' 시작') + '</button>';
  cpBox.querySelector('.cp-bd').scrollTop = top; CP.hit = -1;
  FuseUI.fresh(g.fn);   // 합친 뒤에는 새 스킬부터
}
function cpSay(h) { const old = cpBox.querySelector('.cp-tip'); if (old) old.remove(); const e = document.createElement('div'); e.className = 'cp-tip'; e.innerHTML = h; cpBox.append(e); clearTimeout(CP.tip); CP.tip = setTimeout(() => e.remove(), h.length > 40 ? 6000 : 1600); }
cpBox.addEventListener('click', ev => {
  const b = ev.target.closest('button'), s = Game.s; if (!b) { const t = ev.target.closest('.cp-tip'); if (t) t.remove(); return; } if (!s || !s.camp) return; const d = b.dataset, p = s.p[Game.me], rd = s.co && s.n > 1 && p.rdy;
  if (d.snd !== undefined) return openSnd(true);
  if (d.fu !== undefined) {   // 융합: 아직 못 하면 무엇인지와 언제 되는지 알려 준다
    const fl = CFG.fuse.n.wave - p.sk.filter(x => x.fu).length; if (!rd && p.spt > 0 && fuPairs(p).length) return FuseUI.open();
    return cpSay('<b>스킬 융합</b>스킬 둘을 하나로 합쳐요. 앞 스킬이 맞으면 뒤 스킬의 효과가 함께 터지고, 빈 칸에는 새 스킬을 골라 넣어요.<em>' + (rd ? '준비를 취소하면 할 수 있어요' : fl < 1 ? '이번 판에는 다 썼어요' : !fuPairs(p).length ? CFG.fuse.lv + '레벨 스킬이 둘 있으면 할 수 있어요' : '강화 1번이 필요해요') + '</em>');
  }
  if (d.tab) { CP.tab = d.tab; return cpDraw(); }
  if (d.k !== undefined) {   // 아래 스킬 버튼: 누르면 바로 강화
    if (CP.tab !== 'sk') { CP.tab = 'sk'; cpDraw(); }
    return rd ? cpSay('준비를 취소하면 고칠 수 있어요') : p.sk[+d.k].lv >= SK_MAX ? cpSay('최고 단계예요') : p.spt < 1 ? cpSay('강화를 다 썼어요') : campDo(['p', +d.k]);
  }
  if (!d.a) return;
  const a = d.a.split(','); if (a[0] === 'p' || a[0] === 'b') a[1] = +a[1];
  campDo(a);
});
function campDo(a) {   // 고른 것 하나 (fuse.js도 부른다)
  const s = Game.s, me = Game.me; if (!s.camp) return;
  if (Game.role === 'guest') Net.send({ t: 'cp', a }); else if (!campAct(s, a, me)) return;   // 손님은 방장의 답이 오면 화면이 바뀐다
  if (a[0] === 'go') return campFrame(s, 0);
  if (a[0] !== 'un') snd(['fix', 'wall', 'gun'].includes(a[0]) ? 'shield' : 'card'); if (a[0] === 'p') CP.hit = a[1];
  cpDraw();
}
const cpSig = s => s.co ? JSON.stringify([s.n, s.t[0].hp, s.t[0].mhp, s.t[0].gun, s.p.map((p, i) => [p.spt, p.rdy, p.mhp, p.so, p.bu, p.sk.map(x => [x.pw, x.ef, x.id, x.fu]), s.wp[i].fn, s.wp[i].undo.length, s.wp[i].act])]) : '';
// 매 장면 (ui.js frame): 열고 닫기, 폰 세로에서 영웅이 보이는 자리
function campFrame(s, dt) {
  const on = !!(s && s.camp && !s.over); Evo.watch(s, on);
  if (on !== CP.on) { CP.on = on; cpBox.hidden = !on; document.body.classList.toggle('camp', on); Game.joy.id = null; if (on) { CP.tab = 'sk'; CP.sig = cpSig(s); cpDraw(); cpBox.querySelector('.cp-pan').classList.add('in'); } else { cpBox.innerHTML = ''; if (s && s.co && s.n > 1 && !s.over) flashText('출발!', '#ffd166', '곧 웨이브 ' + (s.wave + 1) + '이 와요'); } }
  if (on && s.co) {   // 친구가 무엇을 하거나 방장의 답이 오면 다시 그린다
    const g = cpSig(s); if (g !== CP.sig) { CP.sig = g; cpDraw(); }
    const e = cpBox.querySelector('.cp-wt'), u = duoWait(s) || (s.p[Game.me].rdy ? '누르면 취소' : '모두 준비하면 시작'); if (e && e.textContent !== u) e.textContent = u;
  }
  if (document.body.classList.contains('myDemo')) { CP.view = ''; return; }   // 내 스킬 보여 주기는 화면 자리를 스스로 정한다 (my.js)
  // 폰 세로: 버튼이 한 칸 올라온 만큼 영웅이 보이는 자리를 두 칸 올린다 (2026-12-28 사용자). 쓰러뜨림 카메라 동안은 가운데. 보스전은 보스 머리가 체력 막대에 가리지 않게 한 칸까지만, 스킬 연습은 짧은 폰에서 상대가 안내 카드에 가리지 않게 덜 올린다
  const up = s && NOKEY && VW < VH && !KC.on ? s.bo ? Math.max(0, Math.min(55, (VH - 560) * .2)) : document.body.classList.contains('tuOn') ? Math.max(0, Math.min(UP2, (VH - 600) * .5)) : UP2 : 0; CP.up = Math.abs(up - CP.up) < 1 ? up : CP.up + (up - CP.up) * Math.min(1, dt * 6);
  if (!CP.up) { if (CP.view) { CP.view = ''; cam.clearViewOffset(); } return; }
  const oy = CP.up, key = [VW, VH, oy | 0].join();
  if (key !== CP.view) { CP.view = key; cam.setViewOffset(VW, VH, 0, oy | 0, VW, VH); }
}
