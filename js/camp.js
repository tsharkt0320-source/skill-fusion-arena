// 웨이브 야영지 정비 (시안 49 "다", 2026-12-23 사용자): 다섯 웨이브마다 싸움을 멈추고 점수를 스킬·타워·영웅에 나눠 쓴다.
// 판정은 rules.js campOpen·campAct (s.camp 열림, p.spt 남은 점수, s.wp[나].gem 고를 속성 수, els 속성 후보). 여기는 화면만 그린다. 둘이 하는 웨이브면 친구 줄(duo.js duoCamp)과 준비 단추가 나오고, 손님은 고른 것을 방장에게 보낸다
const CP_MON = { z: ['집게 졸개', '파란 원으로 발을 물어요. 원 밖으로 나가세요'], a: ['가시 궁수', '걷는 앞길에 가시를 쏟아요. 옆으로 꺾으세요'], c: ['돌격병', '줄로 돌진한 뒤 되돌아와요'], e: ['정예', '늑대를 불러요. 보라 막대를 때려서 끊으세요'], B: ['성채골렘 (보스)', '돌 갑옷을 두르면 디스펠로 깨세요'],
  v: ['꼬마박쥐', '매달려 피를 빨고 가끔 공포를 걸어요. 이동 스킬로 떼세요'], u: ['두더지', '땅속으로 와서 튀어나와요'], o: ['펑펑풍선', '타워에 닿으면 터져요. 먼저 터뜨리세요'], y: ['쏜살벌', '겨눈 뒤 돌진해요. 빗나가면 1초 멈춰요'],
  q: ['방패거북', '앞은 단단해요. 구르다 뒤집히면 배를 때리세요'],
  d: ['북치는 게', '북을 쳐 둘레 몬스터를 빠르게 해요. 가장 먼저 잡으세요'], J: ['갈라지는 젤리', '쓰러지면 둘로 나뉘어요. 넓은 스킬로 한꺼번에'], f: ['치유 해파리', '다친 몬스터를 고쳐요. 하늘에 닿는 스킬로 먼저'], s: ['끈끈이 달팽이', '파란 길을 밟으면 느려져요. 돌아가세요'],
  t: ['투석 두꺼비', '멀리서 타워에 바위를 뱉어요. 잡으러 가세요'], h: ['숨는 카멜레온', '발자국만 보여요. 발자국에 넓은 스킬을 쓰세요'], Q: ['여왕벌 (보스)', '급강하가 빗나가면 땅에 박혀요. 그때 때리세요'], k: ['땅굴 왕 (보스)', '타워 밑을 팔 때 때리면 뒤집혀요. 구멍은 부수세요'], w: ['거미 여왕 (보스)', '알을 모두 깨면 주저앉아요. 실은 달아나거나 굴러서 끊으세요'],
  5: ['도깨비 대장 (중간 보스)', '방망이를 세 번 내리치고 파란 불을 세 갈래로 보내요'], 6: ['서리 매머드 (중간 보스)', '차가운 콧김을 맞으면 느려져요. 뒤로 돌아가세요'], 7: ['공 타는 광대 (중간 보스)', '공을 던지고 줄로 굴러와요. 옆으로 피하세요'], 8: ['먹보 보물상자 (중간 보스)', '뛰어오를 때마다 원이 넓어져요. 점점 멀어지세요'], 9: ['문어 선장 (중간 보스)', '먹물 자리에 서면 느려져요. 돌아가세요'],
  D: ['꼬마용 (보스)', '불을 뿜고 나면 내려앉아 지쳐요'], Y: ['큰 용 (마지막 보스)', '하늘에서 불을 뿜다가 땅에 내려와 싸워요. 노란 공격은 안티로 막아요'] };
const CP_BIG = { 5: 'e', 10: 'B', 15: 'Q', 20: 'k', 25: 'w', 30: 'Y', ...CFG.wave.mid };   // rules.js spawnMonsters의 정예·보스 웨이브
const CP_IMG = { d: 'drum', J: 'jelly', f: 'jfish', s: 'snail', t: 'toad', h: 'cham', Q: 'bossQ', k: 'bossK', w: 'bossW', 5: 'mid5', 6: 'mid6', 7: 'mid7', 8: 'mid8', 9: 'mid9' };   // 새 몬스터 그림은 낱말 이름
const cpImg = t => 'img/mon/' + (t === 'B' ? 'bossB' : t === 'D' ? 'bossD' : t === 'Y' ? 'bossY' : CP_IMG[t] || t) + '.webp', cpNum = n => Math.round(n).toLocaleString('ko');
const CP = { on: false, tab: 'sk', k: 0, view: '', tip: 0, up: 0, w: 0, h: 0 }, UP2 = 110;   // up: 폰 세로에서 영웅이 보이는 자리를 올린 px, UP2 = 스킬 버튼 두 칸
const cpBox = document.createElement('div'); cpBox.id = 'camp'; cpBox.hidden = true; document.body.append(cpBox);

// 다음 정비까지 나올 수 있는 몬스터: 정예·보스 → 새로 나오는 것 → 나머지, 다섯 가지까지
function cpNext(s) {
  const a = s.wave + 1, b = Math.min(WAVE_N, s.wave + CFG.wave.camp.every), from = { z: 1, a: 2, c: 3, ...CFG.wave.from }, L = [];
  for (let w = a; w <= b; w++) if (CP_BIG[w]) L.push([CP_BIG[w], w, 'bs']);
  const ts = Object.keys(from).filter(t => from[t] <= b);
  for (const t of ts.filter(t => from[t] >= a)) L.push([t, 0, 'nw']);
  for (const t of ts.filter(t => from[t] < a).reverse()) L.push([t, 0, '']);
  const g = gateN(a), h = gateN(b);
  return '<div class="cp-next"><span><b>다음 ' + a + '~' + b + '</b>문 ' + (g === h ? g : g + '→' + h) + '곳</span><div>' +
    L.slice(0, 5).map(([t, w, c]) => '<button data-m="' + t + '" data-w="' + w + '" class="' + c + '" aria-label="' + CP_MON[t][0] + '"><img src="' + cpImg(t) + '" alt=""></button>').join('') + '</div></div>';
}
function cpDraw() {
  const s = Game.s, p = s.p[Game.me], g = s.wp[Game.me], duo = s.co && s.n > 1, rd = duo && p.rdy, T = s.t[0], D = CFG.wave.camp, L = CFG.level, n = p.spt, off = x => x || rd ? ' disabled' : '', old = cpBox.querySelector('.cp-bd'), top = old && CP.drawn === CP.tab ? old.scrollTop : 0; CP.drawn = CP.tab;
  const row = (ic, name, sub, act, label, dis) => '<div class="cp-row"><i>' + ic + '</i><div><b>' + name + '</b><span>' + sub + '</span></div><button data-a="' + act + '"' + off(dis) + '>' + label + '</button></div>';
  const svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  let body = '';
  const fl = CFG.fuse.n.wave - p.sk.filter(x => x.fu).length, fo = fuPairs(p).length > 0;   // 남은 융합 횟수, 지금 합칠 수 있는지
  if (CP.tab === 'sk') body = '<div class="cp-bd cp-sk"><button class="cp-fu" data-fu' + off(n < 1 || !fo) + '>' + FUSVG + '<span>스킬 융합<small>' + (fl < 1 ? '이번 판에는 다 썼어요' : fo ? '스킬 둘을 하나로 · 점수 1 · ' + fl + '번 남음' : CFG.fuse.lv + '레벨 스킬이 둘 있으면 합칠 수 있어요') + '</small></span></button>' + p.sk.map((sl, k) => {
    const x = n < 1 || sl.lv >= SK_MAX;
    return '<div><span class="cp-ic bk-' + tabOf(sl.id) + '">' + icon(sl.id) + '</span><b>' + slName(sl) + ' <small>Lv' + sl.lv + '</small></b><button class="pw" data-a="p,' + k + '"' + off(x) + '>위력 ' + sl.pw + '<small>+' + pct(L.pw) + '%</small></button><button data-a="f,' + k + '"' + off(x) + '>효율 ' + sl.ef + '<small>쿨 −' + pct(1 - L.efCd) + '%</small></button>' + Evo.row(sl) + '</div>';
  }).join('') + '</div>';
  else if (CP.tab === 'ba') body = baBody(p, n, off);
  else if (CP.tab === 'tw') body = '<div class="cp-bd">' +
    row(svg('M22 6a6 6 0 0 1-8 6l-8 9-3-3 9-8a6 6 0 0 1 7-8l-3 4 2 2z'), '타워 고치기', '체력 +' + cpNum(NH(D.fix)) + ' (지금 ' + cpNum(NH(T.hp)) + ' / ' + cpNum(NH(T.mhp)) + ')', 'fix', T.hp >= T.mhp ? '가득' : '점수 1', n < 1 || T.hp >= T.mhp) +
    row(svg('M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z'), '단단한 벽', '최대 체력 +' + NH(D.wall) + ', 체력도 +' + NH(D.wall), 'wall', '점수 1', n < 1) +
    row(svg('M2 9l14-5 3 8-14 4zM6 17a4 4 0 1 1 8 0 4 4 0 0 1-8 0z'), '빠른 대포' + (T.gun ? ' ' + T.gun + '번' : ''), '타워가 ' + pct(D.gun) + '% 더 자주 쏴요', 'gun', '점수 1', n < 1) + '</div>';
  else body = '<div class="cp-bd">' + row('❤️', '튼튼한 몸', '최대 체력 +' + NH(L.hpCard) + ' (지금 ' + cpNum(NH(p.mhp)) + ')', 'h', '점수 1', n < 1) +
    (g.gem ? g.els.map(e => row(ELI[e], ELN[e] + ' 속성', SOD[e][Math.min(2, soN(p, e))], 'e,' + e, '고르기', false)).join('')
      : '<p class="cp-none">속성은 ' + SO_LV.join('·') + '레벨에 하나씩 골라요' + (p.so.length ? '<br>지금: ' + p.so.map(e => ELI[e] + ' ' + ELN[e]).join(', ') : '') + '</p>') + '</div>';
  const left = n || g.gem;
  cpBox.innerHTML = '<div class="cp-top"><b>웨이브 ' + s.wave + ' 막음!</b><span>레벨 ' + (g.lv0 < p.lv ? g.lv0 + ' → ' : '') + '<em>' + p.lv + '</em></span><button data-snd aria-label="소리 크기">🔊</button></div>' + cpNext(s) + duoCamp(s) +
    '<section class="cp-pan"><nav>' + [['sk', '스킬'], ['ba', '기본 공격'], ['tw', '타워'], ['me', '영웅']].map(([t, l]) => '<button data-tab="' + t + '" aria-pressed="' + (CP.tab === t) + '">' + l + (t === 'me' && g.gem ? '<i aria-label="속성 고르기"></i>' : '') + '</button>').join('') + '<span><b>' + n + '</b>점</span></nav>' + body +
    '<div class="cp-ft"><button class="cp-un" data-a="un"' + off(!g.undo.length) + '>되돌리기</button><button class="cp-go' + (rd ? ' w' : '') + '" data-a="go">' + (duo ? (rd ? '준비했어요' : '준비') + '<small class="cp-wt"></small>' : '웨이브 ' + (s.wave + 1) + ' 시작') + (left && !duo ? '<small>' + (n ? '남은 점수는' : '속성은') + ' 다음에 써도 돼요</small>' : '') + '</button></div></section>';
  FuseUI.fresh(g.fn);   // 합친 뒤에는 새 스킬부터
}
cpBox.addEventListener('click', ev => {
  const b = ev.target.closest('button'), s = Game.s; if (!b || !s || !s.camp) return; const d = b.dataset;
  if (d.snd !== undefined) return openSnd(true);
  if (d.fu !== undefined) return FuseUI.open();
  if (d.tab) { CP.tab = d.tab; return cpDraw(); }
  if (d.m) {
    const old = cpBox.querySelector('.cp-tip'); if (old) old.remove();
    const m = CP_MON[d.m], e = document.createElement('div'), r = cpBox.querySelector('.cp-next').getBoundingClientRect(); e.className = 'cp-tip'; e.innerHTML = '<b>' + (+d.w ? d.w + '웨이브 · ' : '') + m[0] + '</b>' + m[1];
    cpBox.append(e); e.style.left = r.x + r.width / 2 + 'px'; e.style.top = Math.max(6, r.top - e.offsetHeight - 10) + 'px'; clearTimeout(CP.tip); CP.tip = setTimeout(() => e.remove(), 2600); return;
  }
  if (!d.a) return;
  const a = d.a.split(','); if (a[0] === 'p' || a[0] === 'f' || a[0] === 'b') a[1] = +a[1];
  campDo(a);
});
function campDo(a) {   // 고른 것 하나 (fuse.js도 부른다)
  const s = Game.s, T = s.t[0], me = Game.me; if (!s.camp) return;
  if (Game.role === 'guest') Net.send({ t: 'cp', a }); else if (!campAct(s, a, me)) return;   // 손님은 방장의 답이 오면 화면이 바뀐다
  if (a[0] === 'go') return campFrame(s, 0);
  if (a[0] !== 'un') {
    const tw = a[0] === 'fix' || a[0] === 'wall' || a[0] === 'gun'; snd(tw ? 'shield' : 'card');
    if (tw) { ringFx(X(T.x), Z(T.y), 2.4, 0x8dffad, .5); stars(X(T.x), 2, Z(T.y), 10, [0x8dffad, 0xffffff], 3, 4, .5); }
    else ringFx(X(s.p[me].x), Z(s.p[me].y), 1.6, 0xffd166, .5);
  }
  cpDraw();
}
const cpSig = s => s.co ? JSON.stringify([s.n, s.t[0].hp, s.t[0].mhp, s.t[0].gun, s.p.map((p, i) => [p.spt, p.rdy, p.mhp, p.so, p.bu, p.sk.map(x => [x.pw, x.ef, x.id, x.fu]), s.wp[i].fn, s.wp[i].gem, s.wp[i].undo.length, s.wp[i].act])]) : '';
// 매 장면 (ui.js frame): 열고 닫기, 타워와 영웅이 판에 안 가리게 화면을 민다
function campFrame(s, dt) {
  const on = !!(s && s.camp && !s.over); Evo.watch(s, on);
  if (on !== CP.on) { CP.on = on; cpBox.hidden = !on; document.body.classList.toggle('camp', on); Game.joy.id = null; if (on) { CP.tab = 'sk'; CP.sig = cpSig(s); cpDraw(); cpBox.querySelector('.cp-pan').classList.add('in'); } else { cpBox.innerHTML = ''; if (s && s.co && s.n > 1 && !s.over) flashText('출발!', '#ffd166', '곧 웨이브 ' + (s.wave + 1) + '이 와요'); } }
  if (on && s.co) {   // 친구가 무엇을 하거나 방장의 답이 오면 다시 그린다
    const g = cpSig(s); if (g !== CP.sig) { CP.sig = g; cpDraw(); }
    const e = cpBox.querySelector('.cp-wt'), t = duoWait(s) || (s.p[Game.me].rdy ? '친구를 기다려요' : (s.p.length > 2 ? '모두' : '둘 다') + ' 누르면 웨이브 ' + (s.wave + 1) + ' 시작'), u = t + (s.p[Game.me].rdy ? ' · 누르면 취소' : ''); if (e && e.textContent !== u) e.textContent = u;
  }
  CP.k = on ? Math.min(1, CP.k + dt * 3) : Math.max(0, CP.k - dt * 4);
  if (document.body.classList.contains('myDemo')) { CP.view = ''; return; }   // 내 스킬 보여 주기는 화면 자리를 스스로 정한다 (my.js)
  // 폰 세로: 버튼이 한 칸 올라온 만큼 영웅이 보이는 자리를 두 칸 올린다 (2026-12-28 사용자). 쓰러뜨림 카메라 동안은 가운데. 보스전은 보스 머리가 체력 막대에 가리지 않게 한 칸까지만, 스킬 연습은 짧은 폰에서 상대가 안내 카드에 가리지 않게 덜 올린다
  const up = s && NOKEY && VW < VH && !KC.on ? s.bo ? Math.max(0, Math.min(55, (VH - 560) * .2)) : document.body.classList.contains('tuOn') ? Math.max(0, Math.min(UP2, (VH - 600) * .5)) : UP2 : 0; CP.up = Math.abs(up - CP.up) < 1 ? up : CP.up + (up - CP.up) * Math.min(1, dt * 6);
  if (!CP.k && !CP.up) { if (CP.view) { CP.view = ''; cam.clearViewOffset(); } return; }
  const pan = cpBox.querySelector('.cp-pan'), k = CP.k * CP.k * (3 - 2 * CP.k); if (pan) { CP.w = pan.offsetWidth; CP.h = pan.offsetHeight; }
  const tall = VW < VH, ox = tall ? 0 : k * (CP.w / 2 - VW * .06), oy = (tall ? k * (VH * .66 - (VH - CP.h) * .5) : -k * 48) + (1 - k) * CP.up, key = [VW, VH, ox | 0, oy | 0].join();
  if (key !== CP.view) { CP.view = key; cam.setViewOffset(VW, VH, ox | 0, oy | 0, VW, VH); }
}
