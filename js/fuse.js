// 스킬 융합 화면 (시안 80 "가 두 칸에 놓기", 2026-12-25 사용자): 앞 칸(쏘는 모양)과 뒤 칸(맞는 순간의 효과)에 3레벨 스킬을 하나씩 놓고 결과를 보며 합친다.
// 라인전은 레벨 카드의 "스킬 융합"(ui.js choosePick), 웨이브는 야영지 스킬 탭(camp.js)에서 연다. 판정은 rules.js의 fuse·fuPairs, 고른 둘은 라인전 inp.fu · 웨이브 campAct ['u', 앞, 뒤]로 간다. 이펙트는 fx80.js
const FUSVG = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2.6"><circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6"/></svg>';   // 겹친 원 둘
const FuseUI = (() => {
  const box = document.createElement('div'); box.id = 'fuse'; box.hidden = true; document.body.append(box);
  let A = -1, B = -1, act = 0, kind = '', sig = '';   // A 앞 칸, B 뒤 칸 (스킬 칸 번호), act 지금 채우는 칸, kind 'two' 둘 고르기 · 'new' 빈 칸에 넣을 새 스킬
  const me = () => Game.s && Game.s.p[Game.me], camp = () => !!(Game.s && Game.s.camp), eff = id => FU[FU_OF[id]];
  const ic = (id, b) => '<span class="fz-i bk-' + tabOf(id) + '">' + icon(id) + (b ? '<u style="background:' + eff(b).c + '">' + icon(b) + '</u>' : '') + '</span>';
  const nm = id => skName(id, me().cls, Game.myHero);
  function open() { const p = me(); if (!p || !fuPairs(p).length) return; A = B = -1; act = 0; kind = 'two'; sig = ''; draw(); snd('open'); }
  function close() { if (box.hidden) return; box.hidden = true; box.innerHTML = ''; kind = ''; }
  function res(p) {
    const x = p.sk[A], y = p.sk[B]; if (!x || !y) return '<div class="fz-r"><div><b>' + (x ? '뒤에 놓을 스킬을 고르세요' : '앞에 놓을 스킬을 고르세요') + '</b><span>' + (x ? '맞는 순간의 효과가 돼요' : '쏘는 모양이 돼요') + '</span></div></div>';
    const T = Object.assign({}, x, y.lv > x.lv ? { lv: y.lv, pw: y.pw, ef: y.ef } : {}, { fu: y.id });   // 합친 뒤의 칸 (rules.js fuse와 같게)
    return '<div class="fz-r">' + ic(x.id, y.id) + '<div><b>' + fuName(x.id, y.id) + '</b><span>' + fuTxt(y.id) + '</span><i>Lv' + T.lv + ' · 마나 ' + NM(manaOf(p, T)) + ' · 쿨타임 ' + +skCd(p, T).toFixed(1) + '초</i></div></div>';
  }
  function draw() {
    const p = me(), old = box.querySelector('.fz-g'), top = old ? old.scrollTop : 0, can = (k, back) => fuCan(p.sk[k], back);
    const slot = (k, n) => '<button class="fz-s' + (act === n ? ' on' : '') + '" data-s="' + n + '">' + (p.sk[k] ? ic(p.sk[k].id) : '<span class="q">?</span>') + '<div><small>' + (n ? '뒤 · 맞는 순간' : '앞 · 쏘는 모양') + '</small><b>' + (p.sk[k] ? nm(p.sk[k].id) : '비었어요') + '</b></div></button>';
    const L = p.sk.map((x, k) => {
      const ok = act ? can(k, 1) && k !== A : can(k) && k !== B, why = x.fu ? '이미 합쳤어요' : x.lv < CFG.fuse.lv ? CFG.fuse.lv + '레벨부터' : act ? (can(k, 1) ? eff(x.id).n : '뒤에 못 놓아요') : can(k) ? '앞에 놓기' : can(k, 1) ? '뒤에만' : '못 합쳐요';
      return '<button data-i="' + k + '" class="' + (k === A || k === B ? 'sel' : '') + '"' + (ok ? '' : ' disabled') + '>' + ic(x.id, x.fu) + '<div>' + (x.fu ? fuName(x.id, x.fu) : nm(x.id)) + '<small>Lv' + x.lv + ' · ' + why + '</small></div></button>';
    }).join('');
    box.className = camp() ? '' : 'fight';
    box.innerHTML = '<div class="fz-p" role="dialog" aria-label="스킬 융합"><div class="fz-t"><h3>어떤 둘을 합칠까요?</h3><button class="fz-x" data-x>닫기</button></div>' + (camp() ? '<p>앞 스킬이 맞으면 뒤 스킬의 효과가 함께 터져요. 빈 칸에는 새 스킬을 넣어요. (강화 1번)</p>' : '') + '<div class="fz-2">' + slot(A, 0) + '<button class="fz-w" data-r aria-label="앞뒤 바꾸기"' + (A >= 0 && B >= 0 && can(B) && can(A, 1) ? '' : ' disabled') + '>⇄</button>' + slot(B, 1) + '</div><div class="fz-g">' + L + '</div><div class="fz-l">' + res(p) + '<button class="fz-ok"' + (A >= 0 && B >= 0 ? '' : ' disabled') + '>합치기</button></div></div>';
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
    else if (d.i !== undefined) { if (act) B = +d.i; else { A = +d.i; if (B < 0) act = 1; } }
    else if (b.className === 'fz-ok') { const a = A, c = B; close(); if (camp()) return campDo(['u', a, c]); const v = me(), g = pickBusy(v); if (!g) return; Game.fuPress = [a, c]; Game.pickSig = g; Game.pickAt = performance.now(); return; }
    snd('btn'); draw();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && kind === 'two') close(); });
  // 매 장면 (ui.js frame): 카드가 바뀌었거나 판이 끝났으면 닫는다. 싸우는 중에 레벨이 오르면 다시 그린다
  function frame(s) {
    if (box.hidden) return; const p = s && s.p[Game.me]; if (!s || s.over || (kind === 'new' && !s.camp)) return close(); if (kind !== 'two') return;
    if (!fuPairs(p).length || (!s.camp && !(p.pk.of && p.pk.of[0] && p.pk.of[0][0] === 'u'))) return close();
    const g = p.sk.map(x => x.id + x.lv + x.pw + x.ef + (x.fu || '')).join(); if (g !== sig) { sig = g; draw(); }
  }
  return { open, close, fresh, frame, get on() { return !box.hidden; } };
})();
