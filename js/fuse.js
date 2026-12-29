// 스킬 융합 화면 (시안 80 "가 두 칸에 놓기", 2026-12-25 사용자): 앞 칸(쏘는 모양)과 뒤 칸(맞는 순간의 효과)에 3레벨 스킬을 하나씩 놓고 결과를 보며 합친다.
// 라인전은 레벨 카드의 "스킬 융합"(ui.js choosePick)에서 창으로 열고, 웨이브는 강화 타임의 "융합" 탭(camp.js, 2026-12-28 사용자)에 같은 것을 그린다(tab·put·tap). 판정은 rules.js의 fuse·fuPairs, 고른 둘은 라인전 inp.fu · 웨이브 campAct ['u', 앞, 뒤]로 간다. 이펙트는 fx80.js
const FUSVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2.6"><circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6"/></svg>';   // 겹친 원 둘
const FuseUI = (() => {
  const box = document.createElement('div'); box.id = 'fuse'; box.hidden = true; document.body.append(box);
  let A = -1, B = -1, act = 0, kind = '', sig = '';   // A 앞 칸, B 뒤 칸 (스킬 칸 번호), act 지금 채우는 칸, kind 'two' 둘 고르기 · 'new' 빈 칸에 넣을 새 스킬
  const me = () => Game.s && Game.s.p[Game.me], camp = () => !!(Game.s && Game.s.camp);
  const ic = (id, b) => '<span class="fz-i bk-' + tabOf(id) + '">' + icon(id) + (b ? '<u style="background:' + fuCol(b) + '">' + icon(b) + '</u>' : '') + '</span>';
  const nm = id => skName(id, me().cls, Game.myHero);
  function open() { const p = me(); if (!p || !fuPairs(p).length) return; A = B = -1; act = 0; kind = 'two'; sig = ''; draw(); snd('open'); }
  function close() { if (box.hidden) return; box.hidden = true; box.innerHTML = ''; kind = ''; }
  function res(p) {
    const x = p.sk[A], y = p.sk[B]; if (!x || !y) return '<div class="fz-r"><div><b>' + (x ? '뒤에 놓을 스킬을 고르세요' : '앞에 놓을 스킬을 고르세요') + '</b><span>' + (x ? (SF_A.includes(x.id) ? '이 소환수에게 줄 힘이에요' : MV_F.includes(x.id) ? '도착한 자리에 나는 효과가 돼요' : '맞는 순간의 효과가 돼요') : '쏘는 모양이나 소환수의 몸이 돼요') + '</span></div></div>';
    const T = Object.assign({}, x, y.lv > x.lv ? { lv: y.lv, pw: y.pw, ef: y.ef } : {}, { fu: y.id });   // 합친 뒤의 칸 (rules.js fuse와 같게)
    return '<div class="fz-r">' + ic(x.id, y.id) + '<div><b>' + fuName(x.id, y.id) + '</b><span>' + fuTxt(y.id, x.id) + '</span><i>Lv' + T.lv + ' · 마나 ' + NM(manaOf(p, T)) + ' · 쿨타임 ' + +skCd(p, T).toFixed(1) + '초</i></div></div>';
  }
  const why = (x, k) => x.fu ? '이미 합쳤어요' : x.lv < CFG.fuse.lv ? CFG.fuse.lv + '레벨부터' : act ? (k === A ? '앞에 놓았어요' : pw(x, k)) : k === B ? '뒤에 놓았어요' : !fuCan(x) ? (fuCan(x, 1) ? '뒤에만' : '못 합쳐요') : B >= 0 && k !== B && !fuOk(x.id, me().sk[B].id) ? '이 뒤와는 못 합쳐요' : '앞에 놓기';
  const pw = (x, k) => { const a = A >= 0 && k !== A ? me().sk[A].id : ''; if (!fuCan(x, 1)) return '뒤에 못 놓아요'; if (a && !fuOk(a, x.id)) return SF_A.includes(a) ? '소환 스킬만 돼요' : MV_ALL.includes(a) && MV_ALL.includes(x.id) ? '이동끼리는 못 합쳐요' : '못 합쳐요'; return SF_A.includes(a) || !FU_OF[x.id] ? SF_T[x.id][0] : FU[FU_OF[x.id]].n; };
  const okK = (p, k) => act ? fuCan(p.sk[k], 1) && k !== A && (A < 0 || fuOk(p.sk[A].id, p.sk[k].id)) : fuCan(p.sk[k]) && k !== B && (B < 0 || fuOk(p.sk[k].id, p.sk[B].id));
  function parts(p) {   // 두 칸과 스킬 줄 (창과 강화 타임 탭이 같이 쓴다)
    const can = (k, back) => fuCan(p.sk[k], back);
    const slot = (k, n) => '<button class="fz-s' + (act === n ? ' on' : '') + '" data-s="' + n + '">' + (p.sk[k] ? ic(p.sk[k].id) : '<span class="q">?</span>') + '<div><small>' + (n ? (A < 0 ? '뒤 · 효과' : SF_A.includes(p.sk[A].id) ? '뒤 · 힘' : MV_F.includes(p.sk[A].id) ? '뒤 · 도착한 순간' : '뒤 · 맞는 순간') : A < 0 ? '앞 · 모양' : SF_A.includes(p.sk[A].id) ? '앞 · 소환수' : MV_F.includes(p.sk[A].id) ? '앞 · 움직임' : '앞 · 쏘는 모양') + '</small><b>' + (p.sk[k] ? nm(p.sk[k].id) : '비었어요') + '</b></div></button>';
    const L = p.sk.map((x, k) => {
      return '<button data-i="' + k + '" class="' + (k === A || k === B ? 'sel' : '') + '"' + (okK(p, k) || k === A || k === B ? '' : ' disabled') + '>' + ic(x.id, x.fu) + '<div>' + (x.fu ? fuName(x.id, x.fu) : nm(x.id)) + '<small>Lv' + x.lv + ' · ' + why(x, k) + '</small></div></button>';
    }).join('');
    return ['<div class="fz-2">' + slot(A, 0) + '<button class="fz-w" data-r aria-label="앞뒤 바꾸기"' + (A >= 0 && B >= 0 && can(B) && can(A, 1) && fuOk(p.sk[B].id, p.sk[A].id) ? '' : ' disabled') + '>⇄</button>' + slot(B, 1) + '</div>', '<div class="fz-g">' + L + '</div>'];
  }
  // 강화 타임의 탭: tab 그리기 · put 아래 스킬 버튼으로 놓기(못 놓으면 까닭을 돌려준다) · tap 탭 안의 단추 (합칠 둘이 정해지면 그 둘을 돌려준다)
  function tab(p, no) {
    if (A >= 0 && !fuCan(p.sk[A])) A = -1; if (B >= 0 && (B === A || !fuCan(p.sk[B], 1))) B = -1;
    const [S2, L] = parts(p); return S2 + '<div class="fz-l">' + res(p) + '<button class="fz-ok" data-ok' + (A >= 0 && B >= 0 && !no ? '' : ' disabled') + '>합치기</button></div>' + L;
  }
  function put(p, k) { if (k === A) { A = -1; act = 0; return ''; } if (k === B) { B = -1; act = 1; return ''; } if (!okK(p, k)) return why(p.sk[k], k); if (act) B = k; else { A = k; if (B < 0) act = 1; } return ''; }
  function tap(p, d) { if (d.s !== undefined) act = +d.s; else if (d.r !== undefined) [A, B] = [B, A]; else if (d.i !== undefined) put(p, +d.i); else if (d.ok !== undefined) { const q = [A, B]; A = B = -1; act = 0; return q; } return null; }
  const clear = () => { A = B = -1; act = 0; };
  function draw() {
    const p = me(), old = box.querySelector('.fz-g'), top = old ? old.scrollTop : 0, [S2, L] = parts(p);
    box.className = 'fight';
    box.innerHTML = '<div class="fz-p" role="dialog" aria-label="스킬 융합"><div class="fz-t"><h3>어떤 둘을 합칠까요?</h3><button class="fz-x" data-x>닫기</button></div>' + S2 + L + '<div class="fz-l">' + res(p) + '<button class="fz-ok"' + (A >= 0 && B >= 0 ? '' : ' disabled') + '>합치기</button></div></div>';
    box.hidden = false; box.querySelector('.fz-g').scrollTop = top;
  }
  // 웨이브: 합친 뒤 빈 칸에 넣을 새 스킬 (s.wp[나].fn = [칸, 스킬, 스킬, 스킬])
  function fresh(fn) {
    if (!fn) { if (kind === 'new') close(); return; }
    const g = fn.join(); if (kind === 'new' && sig === g) return; kind = 'new'; sig = g; box.className = '';
    const f = me().sk.filter(x => x.fu).pop();
    box.innerHTML = '<div class="fz-p" role="dialog" aria-label="새 스킬 고르기"><div class="fz-t"><h3>빈 칸에 넣을 새 스킬 (Lv' + CFG.fuse.nw.wave + ')</h3><button class="fz-x" data-u>되돌리기</button></div>' + (f ? '<p>' + fuName(f.id, f.fu) + ' 완성!</p>' : '') + '<div class="fz-3">' + fn.slice(1).map(id => '<button data-n="' + id + '" style="--c:' + CATC[SK[id].cat] + '">' + ic(id) + '<b>' + nm(id) + '</b><span>' + SKILL_CARDS[id].act + '</span></button>').join('') + '</div></div>'; box.hidden = false;
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || !me()) return; const d = b.dataset;
    if (d.x !== undefined) return close();
    if (d.u !== undefined) return campDo(['un']);
    if (d.n) return campDo(['nw', d.n]);
    if (d.s !== undefined) act = +d.s;
    else if (d.r !== undefined) [A, B] = [B, A];
    else if (d.i !== undefined) put(me(), +d.i);
    else if (b.className === 'fz-ok') { const a = A, c = B; close(); const v = me(), g = pickBusy(v); if (!g) return; Game.fuPress = [a, c]; Game.pickSig = g; Game.pickAt = performance.now(); return; }
    snd('btn'); draw();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && kind === 'two') close(); });
  // 매 장면 (ui.js frame): 카드가 바뀌었거나 판이 끝났으면 닫는다. 싸우는 중에 레벨이 오르면 다시 그린다
  function frame(s) {
    if (box.hidden) return; const p = s && s.p[Game.me]; if (!s || s.over || (kind === 'new' && !s.camp)) return close(); if (kind !== 'two') return;
    if (!fuPairs(p).length || (!s.camp && !(p.pk.of && p.pk.of[0] && p.pk.of[0][0] === 'u'))) return close();
    const g = p.sk.map(x => x.id + x.lv + x.pw + x.ef + (x.fu || '')).join(); if (g !== sig) { sig = g; draw(); }
  }
  return { open, close, fresh, frame, tab, put, tap, clear, get on() { return !box.hidden; } };
})();
