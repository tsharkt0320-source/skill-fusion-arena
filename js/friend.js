// 친구와 하기 (시안 72, 2026-12-24 사용자: 이름 가 · 결과 화면 가 · 초대 다): 내 이름 창 · 두 영웅을 견주는 결과 화면 · 초대 링크와 QR.
// 이름은 이 기기에만 저장하고(game.js의 Game.myName) 방에 들어갈 때 서로 알려 준다. 기록(피해·묶기·피하기)은 rules.js의 s.st를 방장이 세어 끝날 때 손님에게도 보낸다
const NM_A = ['용감한', '졸린', '배고픈', '씩씩한', '느긋한', '반짝', '번개', '수줍은', '엉뚱한', '날쌘'], NM_B = ['사자', '토끼', '고래', '다람쥐', '별똥별', '고양이', '펭귄', '너구리', '여우', '수달'];
const randName = () => nameOk(pickOf(NM_A) + ' ' + pickOf(NM_B));
function setName(t) { Game.myName = nameOk(t) || Game.myName || randName(); try { localStorage.setItem('sfa-name', Game.myName); } catch (e) {} drawNick(); }
function drawNick() { $('lbNick').firstElementChild.textContent = Game.myName; }
function nameSheet(p) {   // lobby.js openSheet('name')
  p.classList.add('nm'); p.insertAdjacentHTML('beforeend', '<div class="nm-in"><input id="nmIn" autocomplete="off" enterkeyhint="done" aria-label="내 이름"><button id="nmDice">추천</button></div><p>여덟 글자까지. 이 기기에만 저장하고, 친구와 할 때 친구 화면에 보여요.</p><button class="lb-gold" id="nmOk">좋아요</button>');
  const i = $('nmIn'), ok = () => { setName(i.value); openSheet(''); }; i.value = Game.myName;
  i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) ok(); };
  $('nmDice').onclick = () => { i.value = randName(); }; $('nmOk').onclick = ok;
}
$('lbNick').onclick = () => openSheet('name');
if (!Game.myName) setName(''); else drawNick();

// ---------- 결과 화면 ----------
const mmss = t => (t >= 60 ? Math.floor(t / 60) + '분 ' : '') + Math.floor(t % 60) + '초';
const el72 = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
function showResult(s) {
  const me = Game.me, foe = s.tv ? foeL(s, me)[0] : s.p.length > 2 ? +!me : 1 - me, guest = Game.role === 'guest', wave = s.mode === 'wave', win = s.co || wave ? s.winner === 0 : same(s, s.winner, me), solo = wave && !(s.n > 1), t = s.time;
  const title = s.winner === -1 ? '무승부' : s.co && !solo ? win ? '함께 이겼다!' : '다시 도전해요' : win ? '승리!' : '패배';
  banner(title, [], 'over', '');
  const box = $('resBox'), st = s.st, T = [['준 피해', i => NH(st[i].d)]];
  let head, sub;
  if (wave) { head = '웨이브: ' + Stage.now('wave').n + ' ' + s.wave + '/' + WAVE_N; sub = s.why + ' · ' + mmss(t) + ' · 쓰러짐 ' + (s.deaths || 0) + '번' + (s.n > 1 ? ' · 서로 살림 ' + (s.saves || 0) + '번' : ''); }
  else if (s.co) { const b = bossOf(s); head = mmss(t); sub = (/친구|항복/.test(s.why) ? s.why + ' · ' : '') + '안티로 막음 ' + s.bo.n.block + '번 · 서로 살림 ' + s.bo.n.rev + '번' + (b && s.winner !== 0 ? ' · ' + (s.bo.ice ? '얼음공주' : '용암괴수') + ' 체력 ' + Math.ceil(b.hp / b.mhp * 100) + '% 남음' : ''); }
  else { const ar = s.mode === 'arena'; head = ar ? s.rw[me & 1] + ' : ' + s.rw[foe & 1] : s.tv ? '우리 편 : 상대 편' : 'VS'; sub = (ar && /3판 2선승/.test(s.why) ? '' : s.why + ' · ') + '걸린 시간 ' + mmss(t); T.push(['묶은 횟수', i => st[i].c]); }
  T.push(s.bo ? ['완벽한 순간', i => s.bo.pfn && Game.role !== 'guest' ? s.bo.pfn[i] : st[i].pf || 0] : ['피한 횟수', i => st[i].v]); if (s.mode !== 'arena' && !s.bo) T.push(['레벨', i => s.p[i].lv]);
  const vs = el72('div', 'rs-vs'), hero = i => { const d = el72('div', 'rs-h' + (!s.co && !solo && s.winner >= 0 && s.winner !== i ? ' out' : '')), im = el72('img'); im.src = heroImg(Game.heroes[i]); im.alt = ''; im.draggable = false; d.append(im, el72('b', '', nameOf(i))); return d; };
  const m = el72('div', 'rs-m'), tb = el72('table'); m.append(el72('strong', '', head), tb);
  for (const [n, f] of T) { const r = el72('tr'); r.append(el72('td', 'a', f(me)), el72(solo ? 'th' : 'td', 'n', n)); if (!solo) r.append(el72('td', '', f(foe))); tb.append(r); }
  if (s.p.length > 2 && !solo) {   // 셋부터: 표에 사람마다 한 칸 (내가 맨 앞)
    const P = [me, ...palsOf(s)], side = i => i === me ? 'a' : !s.tv ? '' : mySide(i) ? 'f' : 'e', h = el72('tr'); tb.innerHTML = ''; h.append(el72('td'));
    for (const i of P) { const c = el72('td', side(i)), im = el72('img'); im.src = heroImg(Game.heroes[i]); im.alt = ''; c.append(im, el72('b', '', nameOf(i))); h.append(c); } tb.append(h);
    for (const [n, f] of T) { const r = el72('tr'); r.append(el72('td', 'n', n)); for (const i of P) r.append(el72('td', side(i), f(i))); tb.append(r); }
    vs.classList.add('many'); vs.append(m);
  } else { vs.append(hero(me), m); if (!solo) vs.append(hero(foe)); }
  const op = s.bo ? Stage.card(s) : null;   // 새 단계가 열렸는지: 별을 저장하기 전에 본다 (stage.js)
  const cmp = s.bo ? Past81.card(s) : null;   // 지난번의 나와 비교 (past.js)
  const bt = el72('div', 'rs-b'), add = (n, c, f) => { const b = el72('button', c, n); b.onclick = f; bt.append(b); };
  if (!guest) add('한 판 더', 'lb-gold', restart); add('로비로', 'rs-g', () => showLobby());
  box.append(el72('h2', win ? '' : 'lose', title)); if (cmp) box.append(Past81.stars98(s)); if (op) box.append(op); box.append(el72('p', 'rs-s', sub), vs); { const e = wave && Ending.note(s); if (e) vs.before(el72('p', 'rs-s rs-e', e)); } box.classList.toggle('cmp', !!cmp); if (cmp) box.append(cmp); if (guest) box.append(el72('p', 'rs-s', '방장이 한 판 더를 누르면 함께 스킬을 골라요')); box.lastChild.id = guest ? 'rsNote' : ''; box.append(bt);
  const rv = MySk.reveal(s); if (rv) vs.after(rv);   // 상대가 만든 스킬은 끝난 뒤에 공개 (my.js)
  $('banner').classList.add('res');
}
// 결과를 보는 동안 방장이 나가면 결과는 두고 아래 글만 바꾼다
function resNote(t) { const e = $('rsNote'); if (!e || !$('banner').classList.contains('res')) return false; e.textContent = t; return true; }

Past81.lobby();   // 로비의 보스전 칸에 별 (past.js, el72가 생긴 뒤에)

// ---------- 초대 링크와 QR ----------
const roomLink = code => location.origin + location.pathname.replace(/index\.html$/, '') + '?room=' + code;
function qrSvg(code) {
  const q = qrMake(roomLink(code)), n = q.length; let d = '';
  q.forEach((r, y) => r.forEach((v, x) => { if (v) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }));
  return '<svg viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="방으로 들어오는 QR"><path fill="#fff" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path fill="#000" d="' + d + '"/></svg>';
}
async function invite(say) {
  const url = roomLink(Game.code);
  if (navigator.share) { try { await navigator.share({ title: '스킬 퓨전 아레나', text: Game.myName + '의 방으로 들어와!', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }   // 폰: 공유 창 (카톡 등)
  try { await navigator.clipboard.writeText(url); say('링크를 복사했어요. 친구에게 붙여 넣어 보내세요'); } catch (e) { say(url); }
}
// ---------- 네 명 대기 방 (시안 97 가, 2026-12-26 사용자): 영웅 카드 네 장. 방장이 시작을 누른다 ----------
// 라인전·아레나는 파랑 편과 빨강 편 두 칸씩 (시안 99 가): 방장이 카드를 누르고 옮길 자리를 누르면 편이 바뀐다. 둘뿐이면 1대1
// 방장은 Game.seats로, 손님은 방장이 보낸 room = { l: [[이름, 영웅, 준비, 자리]] }로 그린다. 자리 = 영웅 번호 (0·2 파랑, 1·3 빨강)
let roomMsg = '', roomSel = 0;
function roomSay(t) { roomMsg = t; if (Game.ph) flashText(t, '#ffd166'); }   // 방 안내 한 줄. 고르는 중이면 화면 가운데에 잠깐
function roomReset() { roomMsg = ''; roomSel = 0; }
function roomMove(k) {
  const at = p => Game.seats.find(q => q.pos === p), a = at(roomSel), b = at(k);
  if (!a) roomSel = b ? k : 0; else { if (k !== roomSel) { a.pos = k; if (b) b.pos = roomSel; } roomSel = 0; }
  drawRoom();
}
function drawRoom(d) {
  const co = coMode(Game.mode), host = Game.role === 'host';
  if (host) {
    const np = a => (a || []).filter(Boolean).length, l = [[Game.myName, Game.myHero, Game.load ? 1 : 0, 0, np(Game.ph ? Pick.sel : 0), co && Game.ph ? Pick.sel : 0], ...Game.seats.map((q, k) => [q.nm, q.hr, q.rdy, co ? k + 1 : q.pos, np(q.pk), co ? q.pk || 0 : 0])]; d = { l };   // [이름, 영웅, 레디, 자리, 고른 개수, 고른 스킬(협동만)]
    for (const q of Game.seats) if (q.L) q.L.send({ t: 'room', l, ph: Game.ph, bk: mapNo(Game.mode), me: l.length > 1 ? co ? Game.seats.indexOf(q) + 1 : q.pos : 0 });
    Game.rl = l; Game.rme = 0; if (Game.ph) { mateRow(); return; }
  } else { $('lobby').hidden = true; $('lobbyMsg').textContent = ''; $('waitRoom').hidden = false; }
  const box = $('coRoom'), L = (Array.isArray(d.l) ? d.l : []).slice(0, SEATS), n = L.length, at = k => L.find(q => q[3] === k), free = seats(k => k).find(k => !at(k)); box.innerHTML = ''; if (!at(roomSel)) roomSel = 0;
  const top = el72('div', 'wr-t'), back = el72('button', '', '✕'), cards = el72('div', 'wr-c' + (co ? '' : ' tm')), bt = el72('div', 'wr-b'), msg = el72('p', 'wr-m', roomMsg || (host && !co && n > 1 ? '카드를 누르고 옮길 자리를 누르면 편이 바뀌어요' : '')); back.setAttribute('aria-label', '방에서 나가기'); back.onclick = () => showLobby(); msg.setAttribute('role', 'status');
  top.append(back, el72('span', '', { boss: '보스전', wave: '웨이브: ' + Stage.now('wave').n, arena: '아레나' }[Game.mode] || '라인전'), el72('small', '', !co && n > 2 ? '2대2' : n + '명'), el72('em', '', !host || Game.up ? Game.code : '····'));
  const card = k => {
    const q = at(k), mv = host && !co && k > 0 && (q || roomSel), c = el72(mv ? 'button' : 'div', 'wr-cd' + (q ? ' ok' : ' em') + (roomSel && k === roomSel ? ' on' : '')); if (mv) { c.onclick = () => roomMove(k); if (q) c.setAttribute('aria-pressed', k === roomSel); }
    if (q) { const im = el72('img'); im.src = heroImg(heroOk(q[1])); im.alt = ''; im.draggable = false; c.append(im, el72('b', '', (nameOk(q[0]) || '친구') + (k ? '' : ' (방장)')), el72('i', '', k === (host ? 0 : Game.rme) ? '나' : '들어왔어요')); return c; }
    if (host && k === free && Game.up && !roomSel) c.innerHTML = qrSvg(Game.code); else c.append(el72('u', '', '+'));
    c.append(el72('span', '', roomSel ? '여기로 옮기기' : !co && n === 3 ? '봇이 들어가요' : '친구를 기다리는 중')); return c;
  };
  if (co) for (let k = 0; k < SEATS; k++) cards.append(card(k));
  else [['b', '파랑 편', 0, 2], ['d', '빨강 편', 1, 3]].forEach(([c, t, a, b], k) => { const e = el72('div', 'wr-tm ' + c), two = el72('div', 'wr-2'); two.append(card(a), card(b)); e.append(el72('strong', '', t), two); if (k) cards.append(el72('div', 'wr-vs', 'VS')); cards.append(e); });
  if (host) {
    const iv = el72('button', '', '링크 보내기'), go = el72('button', 'go', n < 2 ? '친구를 기다려요' : '스킬 고르러 가기'); iv.disabled = !Game.up; iv.onclick = () => invite(t => { roomMsg = t; msg.textContent = t; });
    if (n > 1) go.append(el72('small', '', n >= SEATS ? '모두 모였어요' : co ? n + '명 · 친구가 더 와도 돼요' : n < 3 ? '친구가 더 오면 2대2로 해요' : '빈자리는 봇이 맡아요')); go.disabled = n < 2; go.onclick = roomPick; bt.append(iv, go);
  } else { bt.style.gridTemplateColumns = '1fr'; const go = el72('button', 'go', '방장이 누르면 함께 스킬을 골라요'); go.disabled = true; bt.append(go); }
  const st = Stage.row(Game.mode, host ? () => Stage.open(Game.mode, roomMap, mapNo(Game.mode), roomLim()) : null);   // 고른 단계·맵 (시안 111)
  box.append(top, ...(st ? [st] : []), cards, msg, bt);
}
// 시작 전에 8초 동안 소식이 없는 손님은 자리를 비운다 (돌아오면 다시 앉는다). 그래야 한 명 때문에 시작을 못 하는 일이 없다
function roomWatch() { const now = performance.now(), n = Game.seats.length; Game.seats = Game.seats.filter(q => { if (now - q.last < 8000) return true; Net.links = Net.links.filter(L => L !== q.L); q.L.close(); return false; }); if (Game.seats.length !== n) roomLeft(); }
// ---------- 함께 스킬 고르기 (시안 107): 방 → 방장이 "스킬 고르러 가기" → 저마다 고르고 레디 → 모두 레디면 바로 시작 ----------
// Game.ph 1 = 고르는 중 (두 폰 모두). Game.load가 있으면 나는 레디. 고른 스킬은 협동(웨이브·보스전)에서만 친구에게 보인다
const PKM = { '': '', arena: 'A', boss: 'B', wave: 'W' };
function roomPick() { if (Game.role !== 'host' || Game.s || !Game.seats.length || Game.ph) return; Game.ph = 1; Game.load = null; for (const q of Game.seats) { q.rdy = 0; q.raw = null; q.pk = null; } $('waitRoom').hidden = true; openPick('host' + PKM[Game.mode || '']); drawRoom(); }
function roomAgain() {   // 한 판 더 (시안 107 나): 방은 그대로 두고 남아 있는 사람끼리 다시 함께 고른다
  const G = Game.seats.filter(q => !q.left && !q.lost && q.L && q.L.open); if (!G.length) return showLobby('친구가 모두 나갔어요');
  leaveGame(); Game.seats = G; Net.links = G.map(q => q.L); for (const q of G) { q.q = []; q.last = performance.now(); } roomPick();
}
function roomBack(t) { Game.ph = 0; Game.load = null; for (const q of Game.seats) q.rdy = 0; roomMsg = t || ''; $('pickRoom').hidden = true; $('waitRoom').hidden = false; drawRoom(); }   // 방장이 방으로 되돌린다
const roomBackIn = () => { if (Game.role === 'guest') drawRoom({ l: Game.rl }); else drawRoom(); };   // 스킬을 만들고 나왔더니 방장이 방으로 되돌려 놓았을 때 (my.js)
function roomLeft() { if (Game.ph) Game.load = null; drawRoom(); if (Game.ph) drawPick(); }   // 고르는 중에 친구가 끊기면 그대로 기다리고, 방장의 레디를 풀어 한 명을 두고 시작하지 않게 한다
function goIfReady() { if (Game.role === 'host' && Game.ph && !Game.s && Game.load && Game.seats.length && Game.seats.every(q => q.rdy && q.L && q.L.open)) begin(Game.seats.slice()); }
function pickSay() { if (Game.role === 'host') { if (Game.ph) drawRoom(); } else Net.send({ t: 'pk', l: Pick.sel }); }   // 고를 때마다 친구에게
function pickReady(l) {
  if (Game.load) { Game.load = null; pickSay(); return drawPick(); }   // 레디 취소
  Game.load = l; if (Game.role === 'host') { drawRoom(); drawPick(); goIfReady(); } else { drawPick(); joinLoad(l); }
}
function roomGot(d) {   // 손님: 방장이 보낸 방 소식
  if (!Array.isArray(d.l)) return; if (Game.s) { clearInterval(Game.reconnTimer); Game.reconnTimer = null; Game.pred = null; Game.hist = []; Game.snaps = []; leaveGame(); }   // 방장이 "한 판 더": 끝난 판을 치우고 함께 고르러 간다
  Game.room = 1; if (mapNo(Game.mode) !== (d.bk | 0)) { mapSet(Game.mode, d.bk | 0); Load.want(Game.mode, [Game.myHero]); if (Game.ph) drawPick(); } Game.rl = d.l; Game.rme = d.me | 0; const ph = d.ph ? 1 : 0;
  if (ph && !Game.ph) { Game.ph = 1; Game.load = null; $('waitRoom').hidden = true; openPick('join' + PKM[Game.mode || '']); pickSay(); }
  else if (!ph) { if (Game.ph) { Game.ph = 0; Game.load = null; $('pickRoom').hidden = true; } drawRoom(d); }
  else mateRow();
}
const pkMates = () => Game.ph && Game.rl ? Game.rl.filter(q => q[3] !== Game.rme) : [];
const mateTag = id => { if (isMy(id)) return ''; const L = pkMates().filter(q => Array.isArray(q[5]) && q[5].includes(id)); return L.length ? '<s class="mt">' + L.map(q => `<img src="${heroImg(heroOk(q[1]))}" alt="">`).join('') + '</s>' : ''; };   // 친구도 고른 스킬
let mateSig = '';
function mateRow() {
  const b = $('pkMates'), on = !!Game.ph && Pick.mode !== 'swap'; b.hidden = !on; if (!on) { mateSig = ''; return; }
  const co = coMode(Game.mode), M = pkMates(), sg = JSON.stringify(M.map(q => q[5])); b.innerHTML = '';
  for (const q of M) { const e = el72('div', 'm' + (q[2] ? ' ok' : '') + (co ? '' : (q[3] & 1) === (Game.rme & 1) ? ' al' : ' foe')), im = el72('img'), t = el72('span'); im.src = heroImg(heroOk(q[1])); im.alt = ''; t.append(el72('b', '', nameOk(q[0]) || '친구'), el72('small', '', q[2] ? '레디' : (M.length > 2 && innerWidth < 900 ? '' : '고르는 중 ') + (q[4] | 0) + ' / ' + Pick.n)); e.append(im, t); b.append(e); }
  if (!M.length) b.append(el72('div', 'm', Game.role === 'host' ? '친구를 기다리는 중…' : '방장과 다시 연결하는 중…'));
  if (mateSig !== sg) { const f = mateSig; mateSig = sg; if (f && co) drawPick(); }   // 친구가 고른 스킬 표시를 고친다
}

// 친구가 보낸 링크(?room=1234)로 열었으면 바로 그 방으로 (ui.js가 다 불러온 뒤에 부른다)
function joinByLink() {
  const q = new URLSearchParams(location.search), c = q.get('room'); if (c === null) return;
  q.delete('room'); const r = q.toString(); try { history.replaceState(null, '', location.pathname + (r ? '?' + r : '')); } catch (e) {}
  startJoin(c);
}
// 새 버전 확인: 버전이 다르면 서로 방을 못 찾는다. 로비에 있을 때 새 버전이 올라와 있으면 스스로 새로고침한다 (한 버전에 한 번만)
async function newVer() { try { const t = await (await fetch(location.pathname + '?t=' + Date.now(), { cache: 'no-store' })).text(), m = /GAMEV = (\d+)/.exec(t); return m && +m[1] > GAMEV ? +m[1] : 0; } catch (e) { return 0; } }
function goVer(v, room) {
  try { if (sessionStorage.getItem('sfa-ver') === String(v)) return; sessionStorage.setItem('sfa-ver', v); } catch (e) { return; }
  $('lobbyMsg').textContent = '새 버전이 나와서 다시 여는 중…'; const q = new URLSearchParams(location.search); q.set('v', v); if (room) q.set('room', room); location.replace(location.pathname + '?' + q);
}
const inLobby = () => !$('lobby').hidden && !Game.s && !Game.role && !document.hidden && $('pickRoom').hidden && ![...document.querySelectorAll('[role=dialog]')].some(e => e.getClientRects().length);   // 창을 열어 뭘 하는 중이면 건드리지 않는다
let verAt = 0; function verLook() { if (!inLobby() || performance.now() - verAt < 20000 && verAt) return; verAt = performance.now(); newVer().then(v => { if (v && inLobby()) goVer(v); }); }
document.addEventListener('visibilitychange', verLook); setTimeout(verLook, 1500);
// QR 만들기 (글자를 바이트로, 오류 복구 L, 1~5판 = 106글자까지). 바깥 도구를 쓰지 않는다
function qrMake(text, fix) {
  const by = [...new TextEncoder().encode(text)], D = [19, 34, 55, 80, 108], E = [7, 10, 15, 20, 26], v = D.findIndex(d => by.length <= d - 2); if (v < 0) return [];
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(by.length, 8); by.forEach(b => put(b, 8)); put(0, 4);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let k = 0; cw.length < D[v]; k ^= 1) cw.push(k ? 0x11 : 0xEC);
  const mul = (a, b) => { let r = 0; for (let i = 7; i >= 0; i--) { r = r << 1 ^ (r >> 7) * 0x11D; r ^= (b >> i & 1) * a; } return r; };
  let g = [1], root = 1; for (let i = 0; i < E[v]; i++) { const h = g.concat(0); g.forEach((c, j) => { h[j + 1] ^= mul(c, root); }); g = h; root = mul(root, 2); }
  const ec = Array(E[v]).fill(0); for (const b of cw) { const f = b ^ ec.shift(); ec.push(0); for (let j = 0; j < E[v]; j++) ec[j] ^= mul(g[j + 1], f); }
  const all = cw.concat(ec), n = 21 + 4 * v, M = Array.from({ length: n }, () => Array(n).fill(0)), F = M.map(r => r.slice()), set = (x, y, b) => { if (x >= 0 && y >= 0 && x < n && y < n) { M[y][x] = b ? 1 : 0; F[y][x] = 1; } };
  for (let i = 0; i < n; i++) { set(6, i, !(i % 2)); set(i, 6, !(i % 2)); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const r = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, r !== 2 && r !== 4); }
  if (v) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(n - 7 + x, n - 7 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  const fmt = k => {
    const a = 8 | k; let r = a; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const b = (a << 10 | r) ^ 0x5412, at = i => b >> i & 1;
    for (let i = 0; i < 6; i++) set(8, i, at(i)); set(8, 7, at(6)); set(8, 8, at(7)); set(7, 8, at(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, at(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, at(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, at(i)); set(8, n - 8, 1);
  };
  fmt(0); let i = 0;
  for (let r = n - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? n - 1 - k : k; if (!F[y][x] && i < all.length * 8) { M[y][x] = all[i >> 3] >> (7 - (i & 7)) & 1; i++; } } }
  const MK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && !MK[k](x, y)) M[y][x] ^= 1; };
  const bad = () => { let p = 0; for (let a = 0; a < n; a++) for (const at of [b => M[a][b], b => M[b][a]]) { let run = 1; for (let b = 1; b <= n; b++) if (b < n && at(b) === at(b - 1)) run++; else { if (run >= 5) p += run - 2; run = 1; } } for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3; return p; };
  let best = 0, low = 1e9; if (fix !== undefined) best = fix; else for (let k = 0; k < 8; k++) { flip(k); const p = bad(); flip(k); if (p < low) { low = p; best = k; } }
  flip(best); fmt(best); return M;
}
// 카톡에 다녀오면 폰이 연결을 끊어 둔다: 화면이 다시 보이면 같은 방 번호로 바로 잇는다
document.addEventListener('visibilitychange', () => { if (!document.hidden && Net.peer && Net.wake) Net.wake(); });
