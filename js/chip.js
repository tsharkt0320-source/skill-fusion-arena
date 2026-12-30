// ---------- 효과 아이콘 목록 (시안 102): 오라·패시브·힘·속성을 아이콘 하나씩으로. 같은 효과는 합치고, 누르면 설명이 나온다. 글자였던 화면 표시도 아이콘으로 ----------
// 그림은 chipart.js의 CHIP. 밖에서 부르는 것: Chip.draw(나, s) 매 장면(ui.js) · Chip.wave(그림, 글) 위쪽 표시 · Chip.tip
const Chip = (() => {
  const OF = { aPow: 'pow', aHp: 'heal', aSpd: 'spd', aLeech: 'leech', aDef: 'def', aMana: 'mana', aCd: 'cd', aAtk: 'atk', aThorn: 'thorn', aRes: 'res', skel: 'sumt', pThird: 'third', pRun: 'run', pMana: 'full', pHeart: 'hpup', pLegacy: 'legacy', pPair: 'pair', pEye: 'pEye', pBlood: 'pBlood', pBig: 'pBig' };
  // [이름, 설명]. v = 지금 모두 합친 세기
  const p = v => Math.round(v * 100) + '%', TX = {
    aPow: ['공격력', v => '주는 피해 +' + p(v)], aHp: ['체력 회복', v => '1초마다 체력 ' + NH(v) + ' 회복'], aSpd: ['이동 속도', v => '걷는 속도 +' + p(v)], aLeech: ['흡혈', v => '준 피해의 ' + p(v) + '만큼 회복'], aDef: ['방어', v => '받는 피해 -' + p(v)], aMana: ['마나', v => '마나가 ' + p(v) + ' 빨리 참'],
    aCd: ['쿨타임', v => '스킬 쿨타임 -' + p(v)], aAtk: ['공격 속도', v => '기본 공격이 ' + p(v) + ' 빨라짐'], aThorn: ['가시', v => '나를 때리면 피해의 ' + p(v) + '를 되돌려 줌'], aRes: ['저항', v => '느려짐·기절·화상 시간 -' + p(v)], skel: ['소환 시간', v => '소환한 것이 ' + p(v) + ' 오래 남음'] };
  let S = null, V = null, L = [], sig = '', open = '', tm = 0, max = {};
  const tip = document.createElement('div'); tip.id = 'chipTip'; tip.hidden = true; tip.setAttribute('role', 'status'); document.body.append(tip);
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
.auras .ch2{position:relative;width:32px;height:32px;padding:0!important;border:0!important;border-radius:50%;background:#0d1628e0;flex:none;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.auras .ch2::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--c) var(--g,360deg),#ffffff2e 0);-webkit-mask:radial-gradient(closest-side,#0000 calc(100% - 3px),#000 calc(100% - 2.4px));mask:radial-gradient(closest-side,#0000 calc(100% - 3px),#000 calc(100% - 2.4px))}
.auras .ch2::after{content:"";position:absolute;inset:-3px;border-radius:50%}.auras .ch2 svg{position:absolute;inset:3px;width:26px;height:26px}.auras .ch2.fr{opacity:.82}
.auras .ch2.on{box-shadow:0 0 0 3px #fff}.auras .ch2.full{box-shadow:0 0 0 2px #0d1628,0 0 9px 4px var(--c)}
.auras .ch2 u{position:absolute;left:50%;bottom:-3px;translate:-50% 0;display:flex;gap:2px;text-decoration:none}.auras .ch2 u i{width:5px;height:5px;border-radius:50%;background:var(--c);box-shadow:0 0 0 1.5px #0d1628}
#hud #auras{display:grid!important;grid-template-columns:repeat(var(--n,6),32px);gap:6px 5px;max-width:none;min-width:0;width:max-content;pointer-events:none}
#chipTip{position:fixed;z-index:45;width:max-content;max-width:min(250px,calc(100vw - 16px));padding:8px 12px 9px;border-radius:14px;background:#0d1a33f2;box-shadow:0 0 0 2px var(--c),0 6px 18px #0008;color:#fff;font:400 14px/1.35 Jua,"Noto Sans KR",sans-serif;word-break:keep-all;pointer-events:none}
#chipTip b{display:block;font-size:17px;font-weight:400;color:var(--c)}#chipTip small{display:block;margin-top:3px;font-size:12.5px;color:#b9cbe8}#chipTip[hidden]{display:none}
#fakeLag{display:none}#net{background:none!important;padding:0!important;width:26px!important;max-width:none!important;pointer-events:auto!important;cursor:pointer}#net>div{display:none}#net .ni svg{display:block;width:26px;height:26px}
.ci{display:inline-flex;align-items:center;gap:3px;vertical-align:middle}.ci svg{width:18px;height:18px}
#tr .small.ib{width:38px;height:38px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;border-radius:50%}#tr .small.ib svg{width:22px;height:22px}
#mprow .sl{width:16px!important}#mprow .sl svg{display:block;width:16px;height:16px}#pals{pointer-events:auto!important}#pals>div:not(.dn):not(.aw) span{display:none}
#cdown{display:flex;align-items:center;gap:5px;font-size:0!important;-webkit-text-stroke:0!important}#cdown[hidden]{display:none}#cdown svg{width:30px;height:30px}#cdown b{font-size:32px!important;margin:0!important}
.cbar b svg{width:22px;height:22px;display:block;fill:#fff;color:#fff;filter:drop-shadow(0 0 2px #000) drop-shadow(0 1px 1px #000)}
#portraitMove span{font-size:0}#portraitMode{display:none!important}
@media (orientation:landscape){.auras{top:max(8px,var(--safe-top))!important}.duoOn .auras{top:calc(max(8px,var(--safe-top)) + 116px)!important;--n:3}body:not(.duoOn) .auras{--n:5}.bossOn #cards{top:calc(max(8px,var(--safe-top)) + 78px)!important}.duoOn #net,.tvOn #net,.bossOn #net{top:max(14px,var(--safe-top))!important;right:calc(max(8px,var(--safe-right)) + 92px)!important;left:auto!important}#cdown{top:calc(max(4px,var(--safe-top)) + 34px)!important}#pals{bottom:max(8px,var(--safe-bottom))!important;left:calc(max(8px,var(--safe-left)) + 160px)!important;gap:4px!important}#pals>:not(.foe)+.foe{margin-left:8px!important}}
@media (orientation:landscape){#mprow .hpb,#mprow .mpb{width:clamp(60px,12vw,128px)}.duoOn #lvrow,.tvOn #lvrow{left:max(calc(50% - 70px),calc(max(8px,var(--safe-left)) + 334px));transform:none}.duoOn #lvrow .xp,.tvOn #lvrow .xp{width:96px}}@media (orientation:landscape) and (max-width:740px){.duoOn #lvrow .xp,.tvOn #lvrow .xp{display:none}}
@media (orientation:portrait){#hud #auras{--n:6}.bossOn #hud #auras{--n:5;justify-self:start;grid-area:5/1/6/3!important;max-width:none!important}#cdown{grid-area:3/2!important;justify-self:end!important;margin:0!important;padding:2px 9px!important}
#battleHead #tr{display:flex;align-items:center;gap:5px;grid-area:1/2!important}#battleHead #tr[hidden]{display:none}#tr .small.ib,#tr #btnFull{width:36px;height:36px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;border-radius:50%}#tr #btnFull[hidden]{display:none}#tr #net,#tr #wave{position:static;flex:none;margin:0!important}#tr #wave{font-size:14px;line-height:20px;padding:4px 8px}#battleHead .battle-time{grid-area:1/1!important;align-self:center;white-space:nowrap}.bossOn #boss{grid-area:2/1/3/3!important}
.duoOn:not(.bossOn) #duoMap{grid-area:2/2/7/3!important}}` }));
  const src = (id, v, s) => {   // 어디서 받은 것인지
    const o = [], q = aurasOf(v).find(x => x.id === id), D = CFG.heroPs, L = heroPsList(s, v).find(x => x[0] === id);
    if (q) o.push('내 오라' + (q.u ? ' (' + Math.max(0, Math.ceil(q.u - s.time)) + '초 남음)' : '')); if ((v.sh || []).some(x => x.id === id)) o.push('친구 오라');
    if (L) o.push(/친구/.test(L[2]) ? '친구 영웅' : '내 영웅'); if (EQ_AU[id] !== undefined && eqV(v, EQ_AU[id])) o.push('장비'); if (id !== 'aHp' && statList(v).some(x => x[0] === id)) o.push('스탯 카드'); const k = { aPow: 1, aMana: 2, aCd: 3 }[id]; if (k && lairList(s, v).some(x => x[0] === 'lb' + k)) o.push('소굴'); return o; };
  function build(v, s) {
    const R = [], add = (k, o) => R.push(Object.assign({ k, g: 1, n: 0 }, o)), ids = new Set();
    for (const x of aurasOf(v)) ids.add(x.id); for (const x of v.sh || []) ids.add(x.id); for (const x of heroPsList(s, v)) ids.add(x[0]); for (const x of statList(v)) if (x[0] !== 'aHp') ids.add(x[0]); for (const x of lairList(s, v)) { const a = { lb1: 'aPow', lb2: 'aMana', lb3: 'aCd' }[x[0]]; if (a) ids.add(a); }
    for (const id of [...ids].sort((a, b) => Object.keys(TX).indexOf(a) - Object.keys(TX).indexOf(b))) {
      if (!TX[id]) continue; const w = src(id, v, s), q = aurasOf(v).find(x => x.id === id && x.u), val = id === 'skel' ? heroV(v, CFG.heroPs.ori.id) : auraV(v, id); let g = 1; if (q && w.length === 1) { const m = max[id] = Math.max(max[id] || 1, q.u - s.time); g = (q.u - s.time) / m; }
      add(OF[id], { g, fr: w.length && w.every(x => /친구/.test(x)), t: [TX[id][0], TX[id][1](val), w.join(' + ')] }); }
    for (const id of psvOf(v)) { const D = SK[id].desc.replace(/ · 나만 받음.*/, ''), g = id === 'pThird' ? (v.t3n || 0) / 3 : id === 'pRun' ? Math.min(1, v.rn || 0) : id === 'pHeart' ? (v.hN || 0) / SK.pHeart.max : id === 'pLegacy' ? Math.min(1, v.lg.length / 4) : id === 'pMana' ? v.mp / v.mmp : id === 'pEye' ? (v.eyT > 0 ? v.eyN : 0) / SK.pEye.max : 1; add(OF[id], { g, full: id === 'pRun' && v.rn >= 1, t: [SK[id].n, D, id === 'pHeart' ? '지금 ' + (v.hN || 0) + '번' : '나만 받는 패시브'] }); }
    for (const [id] of statList(v)) if (id === 'aHp') add('hpup', { t: ['최대 체력', '최대 체력 +' + p(CFG.boss.stat.hp * v.bc[0]), '스탯 카드'] });
    { const S = CFG.hero.st[v.cls] || {}, tag = v.mqT > 0 ? v.mq : v.eyT > 0 ? v.ey : undefined, c = crOf(v, tag); if (c > (S.cr || 0) + .001 || v.kn > 0) add('crit', { full: v.kn > 0, g: Math.min(1, c / CFG.hero.crMax), t: ['크리티컬 ' + p(c), '기본 공격이 ' + (v.kn > 0 ? '다음 ' + v.kn + '번은 반드시 ' : '가끔 ') + (Math.round(crM(v) * 10) / 10) + '배로 아파요. ' + p(CFG.hero.crMax) + '까지', '스킬에는 안 붙어요'] }); }
    if (s.mode === 'wave') for (const id of v.lp || []) add({ twin: 'twin', anti: 'anti2', pois: 'pois', slow: 'slow', stun: 'stun' }[id], { g: id === 'twin' && v.lpD > 0 ? 1 - Math.min(1, v.lpD / 12) : 1, t: [PW[id][0], PW[id][1](CFG.wave.pow), '우두머리의 힘'] });
    if (lairList(s, v).some(x => x[0] === 'lb0')) add('tower', { t: ['타워 체력', lairList(s, v).find(x => x[0] === 'lb0')[2], '소굴'] });
    for (const e of [...new Set(v.so)]) { const n = soN(v, e); add(e, { n, t: [ELN[e] + (n > 1 ? ' ' + n + '개' : ''), SOD[e][Math.min(2, n - 1)], '속성'] }); }
    return R; }
  const show = (box, col, t) => { const r = box.getBoundingClientRect(); tip.style.setProperty('--c', col); tip.innerHTML = '<b></b><span></span><small></small>'; [...tip.children].forEach((e, i) => { e.textContent = t[i] || ''; }); tip.hidden = false; const w = tip.offsetWidth, h = tip.offsetHeight, y = r.bottom + 8 + h > innerHeight ? r.top - h - 8 : r.bottom + 8; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = Math.max(8, y) + 'px'; clearTimeout(tm); tm = setTimeout(hide, 5000); };
  function hide() { tip.hidden = true; open = ''; document.querySelectorAll('.ch2.on').forEach(e => e.classList.remove('on')); }
  const tap = (el, key, get) => el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); if (open === key) return hide(); hide(); open = key; const [c, t] = get(); el.classList.add('on'); show(el, c, t); });
  addEventListener('pointerdown', e => { if (open && !(e.target.closest && e.target.closest('.ch2,#net,#pals'))) hide(); }, true);
  function draw(v, s) {
    S = s; V = v; L = build(v, s); const g = L.map(o => o.k + o.n + (o.fr ? 'f' : '')).join() + SUP, box = $('auras');
    if (g !== sig) { sig = g; hide(); box.innerHTML = '';
      if (SUP) { const e = document.createElement('button'); e.className = 'ch2'; e.style.setProperty('--c', SUPS[SUP].c); e.style.color = SUPS[SUP].c; e.innerHTML = supSvg(SUP); e.setAttribute('aria-label', SUPS[SUP].n); tap(e, 'sup', () => [SUPS[SUP].c, [SUPS[SUP].n, SUPS[SUP].d, '깜짝 규칙']]); box.append(e); }
      L.forEach((o, i) => { const e = document.createElement('button'); e.type = 'button'; e.className = 'ch2' + (o.fr ? ' fr' : ''); e.style.setProperty('--c', CHIP.col(o.k)); e.innerHTML = CHIP.svg(o.k) + (o.n > 1 ? '<u>' + '<i></i>'.repeat(o.n) + '</u>' : ''); e.setAttribute('aria-label', o.t[0]); tap(e, o.k, () => [CHIP.col(o.k), L[i].t]); box.append(e); L[i].e = e; }); els = [...box.querySelectorAll('.ch2')].slice(SUP ? 1 : 0); }
    L.forEach((o, i) => { const e = els[i], d = Math.round(o.g * 36) * 10 + 'deg'; if (e.dg !== d) { e.dg = d; e.style.setProperty('--g', d); } if (e.fl !== !!o.full) { e.fl = !!o.full; e.classList.toggle('full', e.fl); } });
    side(s); }
  let els = [], ns = -1; const net = $('net'), ni = document.createElement('span'); ni.className = 'ni'; net.append(ni);
  tap(net, 'net', () => { const q = Game.role === 'guest' ? Game.rtt : Game.oppRtt; return [['#ff7b7b', '#ffd166', '#6bf08a'][ns] || '#fff', ['연결 ' + (['나쁨', '보통', '좋음'][ns] || ''), '방 번호 ' + Game.code + ' · 핑 ' + (q || '-'), Game.link === 'relay' ? '돌아가는 길로 연결됨' : '바로 연결됨']]; });
  [...$('pals').children].forEach((e, k) => tap(e, 'pal' + k, () => { const i = palsOf(S)[k], f = S.p[i]; return [S.tv && !mySide(i) ? '#ff8a96' : '#7ff0a0', [palName(i), '체력 ' + NH(Math.max(0, f.hp)) + ' / ' + NH(f.mhp), S.tv && !mySide(i) ? '상대' : '친구']]; }));
  const ib = (b, pic) => { const t = b.textContent.trim(); if (!t && b.dataset.t) return; b.dataset.t = t; b.setAttribute('aria-label', t); b.innerHTML = CHIP.ui(pic(t)); b.classList.add('ib'); };
  function side() { const q = Game.role === 'guest' ? Game.rtt : Game.oppRtt, c = !q ? 1 : q < 80 ? 2 : q < 150 ? 1 : 0; if (c !== ns) { ns = c; ni.innerHTML = CHIP.ui('net', c); } ib($('btnSnd'), () => 'gear'); ib($('btnGiveUp'), t => t === '나가기' ? 'door' : 'flag'); }
  document.querySelectorAll('#mprow .sl').forEach((e, i) => { e.setAttribute('aria-label', e.textContent); e.innerHTML = CHIP.ui(i ? 'mp' : 'hp'); });
  // 세로 화면: 연결·남은 적·설정·나가기를 맨 위 한 줄로. 긴 글은 원래 자리에 둔다
  const tr = $('tr'), wv = $('wave'), home = [net, wv].map(e => [e, e.parentNode, e.nextSibling]); let row = '';
  function line(short) { const up = innerWidth <= innerHeight, k = up + '|' + (up && short); if (k === row) return; row = k; if (up) tr.prepend(net); else home[0][1].insertBefore(net, home[0][2]); if (up && short) net.after(wv); else home[1][1].insertBefore(wv, home[1][2]); }
  let wk = ''; const wave = (pic, t) => { line(!!pic && String(t).length < 5); const k = pic + '|' + t; if (k === wk) return; wk = k; $('wave').innerHTML = t === '' && !pic ? '' : '<span class="ci">' + (pic ? CHIP.ui(pic) : '') + '<b></b></span>'; if (t !== '' || pic) $('wave').querySelector('b').textContent = t; };
  return { draw, wave, hide, show, tap, list: () => L.map((o, i) => { const r = els[i].getBoundingClientRect(); return { r: [r.left, r.top, r.width, r.height].map(Math.round), c: CHIP.col(o.k), t: o.t }; }) };
})();
