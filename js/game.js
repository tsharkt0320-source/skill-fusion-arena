// 게임 진행: 방 만들기·들어가기·봇 연습, 방장 판정 루프, 스냅샷 주고받기.
// ---------- 게임 진행 ----------
const $ = id => document.getElementById(id);
const HEROS = ['star', 'lion', 'hunter', 'nea', 'tor', 'ori'], heroOk = h => HEROS.includes(h) ? h : 'star', otherHero = h => pickOf(HEROS.filter(x => x !== h));
const modeOk = m => m === 'arena' || m === 'boss' || m === 'wave' ? m : '', coMode = m => m === 'boss' || m === 'wave';   // 방으로 하는 모드 ('' = 라인전)
const mySide = t => !!Game.s && same(Game.s, t, Game.me);   // 우리 편인가 (1대1은 나뿐, 2대2는 친구까지)
const mate = () => coMode(Game.s ? Game.s.mode : Game.mode) ? '친구' : '상대';   // 보스전·웨이브에서는 상대가 아니라 친구
// 이름: 여덟 글자까지, 안 보이는 글자는 뺀다. 화면에는 늘 textContent로만 넣는다 (친구가 보낸 글자이므로)
const nameOk = t => [...String(t || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 8).join('').trim();
const nameOf = i => Game.main ? i ? '그림자' : Duel.nm : i === Game.me ? Game.myName || '나' : Game.role === 'bot' ? '봇' : nameOk(Game.names[i]) || mate();
const SEATS = 4, seats = f => Array.from({ length: SEATS }, (_, i) => f(i));   // 한 판에 네 명까지. seats(f): 영웅마다 하나씩
const Game = {
  myName: (() => { try { return nameOk(localStorage.getItem('sfa-name')); } catch (er) { return ''; } })(), names: ['', ''],
  seats: [], evx: [], nw: 0,   // 방장의 손님 자리, 다음 칸에 보낼 알림, 몇 번째 판
  role: '', mode: '', me: 0, s: null, waiting: false, waitLeft: 0, drops: 0, code: '',
  keys: {}, joy: { id: null, ox: 0, oy: 0, x: 0, y: 0 }, skPress: -1, pkPress: 0, rrPress: false,
  skBuf: -1, skAt: 0,
  seq: 0, hist: [], pred: null, offX: 0, offY: 0, snaps: [],
  rtt: 0, oppRtt: 0, recv: 0, recvRate: 0, lastMsg: 0, corr: 0, link: '', reconnTimer: null,
  gid: Math.random().toString(36).slice(2, 10), lvFlash: 0,
  in: new SnapIn(), pickSig: '', pickAt: 0, botT: 0,
  myHero: (() => { try { const e = localStorage.getItem('sfa-hero'); return HEROS.includes(e) ? e : 'lion'; } catch (er) { return 'lion'; } })(),
  heroes: ['lion', 'star']
};

const mainS = () => Game.main || Game.endS || Game.s;   // 거울 그림자 동안 Game.s는 내 작은 판이고, 본판은 Game.main (exped.js의 Duel). 결말 장면 동안은 Game.endS (ending.js)
function leaveGame() {   // 하던 판의 화면을 치운다 (로비로 갈 때, 한 판 더로 함께 고르러 갈 때)
  Duel.off(); Ending.quit();
  if (typeof quitBox !== 'undefined') quitClose();
  supSet(''); supHide(); if (typeof PowUI !== 'undefined') PowUI.close(); if (botCfgActive) { cfgSet(); botCfgActive = false; }
  Gate.drop(); Game.waiting = false; Game.s = null; MySk.reg(); resetScene(); Game.ph = 0; Game.load = null; for (const id of ['net', 'tr', 'topc', 'pad', 'hud']) $(id).hidden = true; hideBanner();
}
function showLobby(msg) {
  MySk.drop(); clearInterval(Game.reconnTimer); Game.reconnTimer = null;
  Duel.off(); const ld = Game.load; Net.stop(); Game.seats = []; Game.role = ''; leaveGame(); Game.load = ld;
  Game.rl = null; Game.room = 0; $('lobby').hidden = false; $('waitRoom').hidden = true; $('pickRoom').hidden = true;
  $('lobbyMsg').textContent = msg || ''; drawLobby();
}
function roomName() {
  const md = Game.s && Game.s.mode;
  $('hRoom').textContent = Game.role === 'bot' ? (md === 'wave' ? '웨이브: ' + Stage.now('wave').n : md === 'arena' ? '아레나 연습' : md === 'boss' ? '보스전 연습' : '혼자 연습') : '방 ' + Game.code + (md === 'arena' ? ' · 아레나' : md === 'boss' ? ' · 보스전' : md === 'wave' ? ' · 웨이브' : '') + (Game.role === 'host' ? ' (방장)' : '');
  $('btnGiveUp').textContent = Game.role !== 'bot' && (md === 'wave' || (Game.role === 'guest' && Game.s.p.length > 2)) ? '나가기' : '항복';
}
function enterGame() {
  Game.ph = 0; Game.rl = null; Game.room = 0; if (Pick.mode !== 'swap') $('pickRoom').hidden = true; $('lobby').hidden = true; $('waitRoom').hidden = true; for (const id of ['net', 'tr', 'topc', 'pad', 'hud']) $(id).hidden = false;
  $('net').hidden = Game.role === 'bot';   // 혼자 웨이브·봇 연습에서는 연결 상태를 안 보인다
  roomName();
  $('fakeLag').hidden = Game.role !== 'guest'; $('btnGiveUp').hidden = false;
  PadE.reset(); resetScene(); Set104.begin(); Gate.open();   // 덜 받은 것이 있으면 다 받을 때까지 기다린다 (load.js)
}

// ---- 방장 ----
// Game.seats: 손님 한 명에 한 자리. { gid 기기 번호, i 영웅 번호(시작할 때 정함), pos 라인전·아레나 방의 자리(2 파랑 편, 1·3 빨강 편. 방장은 늘 0), L 연결, last 마지막 소식, nm 이름, hr 영웅, raw 고른 그대로의 스킬, my 만든 스킬, load 시작할 때 다듬은 스킬, rdy 준비, lastQ·q 입력, out 보낼 상태, rtt, lost 끊김, out2 스스로 나감 }
// 세 명까지 모아 방장이 시작을 누른다 (시안 97). 라인전·아레나는 둘이면 1대1, 셋이나 넷이면 2대2이고 빈자리에는 봇이 들어간다 (시안 99)
const seatMax = () => SEATS - 1, seatOf = gid => Game.seats.find(q => q.gid === gid);
const newSeat = gid => { const q = { gid, i: 0, pos: [1, 2, 3].find(k => !Game.seats.some(x => x.pos === k)), L: null, last: performance.now(), nm: '', hr: '', raw: null, my: null, load: null, rdy: 0, lastQ: 0, q: [], out: new SnapOut(), rtt: 0, lost: 0, left: 0 }; Game.seats.push(q); return q; };
function seatLink(q, L) { if (q.L && q.L !== L) { q.L.close(); Net.links = Net.links.filter(x => x !== q.L); } q.L = L; L.seat = q; q.last = performance.now(); if (!Net.links.includes(L)) Net.links.push(L); }
function turnAway(L) { L.send({ t: 'full' }); setTimeout(() => L.close(), 300); }
function heroFree(h, me) {   // 보스전·웨이브는 같은 영웅이 겹치지 않게 (방장이 먼저, 그다음은 들어온 순서)
  const T = [Game.myHero, ...Game.seats.filter(q => q !== me).map(q => q.hr)]; return !coMode(Game.mode) || !T.includes(h) ? h : pickOf(HEROS.filter(x => !T.includes(x)));
}
function startHost(load, mode) {
  Game.load = load; Game.ph = 0;   // 스킬은 방에 모인 뒤에 고른다
  setTimeout(() => { if (Game.role === 'host' && !Game.s) Load.want(Game.mode, [Game.myHero]); }, 0);   // 친구를 기다리는 동안 미리 받는다
  if (mode !== undefined) Game.mode = modeOk(mode);   // 방장이 고른 모드 (다시 연결할 때는 그대로)
  Game.role = 'host'; Game.me = 0; Game.seats = []; Game.evx = [];
  const code = String(1000 + Math.floor(Math.random() * 9000)); Game.code = code;
  $('lobby').hidden = true; $('waitRoom').hidden = false; let up = Game.up = false; roomReset(); drawRoom();
  Net.onError = e => { if (e.type === 'unavailable-id' && !up) { Net.stop(); startHost(null); } else if (Game.role === 'host' && !Game.s) { if (!up) showLobby('연결 실패: ' + e.type); } };
  Net.host(code, err => {
    if (err) return;
    up = Game.up = true; if (!Game.s) drawRoom();
  });
  Net.onIncoming = L => { L.onData = (d, l) => MySk.room(() => hostRecv(d, l)); L.onClose = l => MySk.room(() => hostClose(l)); };   // room: 방 안에서 스킬을 만드는 중에도 받는다 (my.js)
}
// 손님이 스킬을 고르기 전에 방 종류를 묻는다 (라인전 6개 · 아레나 8개). back: 하던 판으로 돌아온 손님이라 다시 고르지 않는다
const opOk = v => Stage.clamp(v), sMap = s => s.bo ? s.bo.ice : s.mp || 0;
// 보스전은 방에 있는 모두가 연 단계만 (시안 111 나). 아직 못 연 친구가 들어오면 그 친구에게 맞춰 내린다
function roomLim() { let k = Stage.opened(), who = ''; for (const q of Game.seats) { const n = q.op || 1; if (n < k) { k = n; who = q.nm; } } return { k, who }; }
function roomFit() { if (Game.mode !== 'boss' || mainS()) return; const L = roomLim(); if (ICEB < L.k) return; bossKind(L.k - 1); Load.want(Game.mode, [Game.myHero]); roomSay((L.who || '친구') + '님이 아직 못 연 단계라 ' + Stage.now('boss').t + '로 바꿨어요'); if (Game.ph) drawPick(); }
function roomMap(k) { if (mainS() || Game.role !== 'host') return; mapSet(Game.mode, k); roomFit(); Load.want(Game.mode, [Game.myHero]); drawRoom(); }   // 방장이 방에서 단계나 맵을 바꿨다
function hostAsk(L, d) {
  let q = seatOf(d.gid); if (mainS() ? !q || q.left : !q && Game.seats.length >= seatMax()) return turnAway(L);
  if (!mainS()) { if (!q) q = newSeat(d.gid); q.nm = nameOk(d.nm); q.hr = heroFree(heroOk(d.hero), q); seatLink(q, L); }
  if (!mainS()) { q.op = opOk(d.st); roomFit(); }
  L.send({ t: 'mode', mode: mainS() ? mainS().mode || '' : Game.mode, back: mainS() ? 1 : 0, you: q.hr, bk: mainS() ? sMap(mainS()) : mapNo(Game.mode) }); if (!mainS()) drawRoom();   // bk: 보스전의 단계 · 아레나의 맵 (rules.js의 mapSet)
}
function hostHello(L, d) {
  let q = seatOf(d.gid);
  if (mainS()) {   // 끊겼던 손님이 돌아왔다
    if (!q || q.left) return turnAway(L);
    seatLink(q, L); q.out.reset(); seatBack(q); return sendStart(q);
  }
  if (!q) { if (Game.seats.length >= seatMax()) return turnAway(L); q = newSeat(d.gid); }
  seatLink(q, L); q.nm = nameOk(d.nm); q.hr = heroFree(heroOk(d.hero), q); q.raw = d.load; q.my = d.my; q.rdy = 1; if (d.st) q.op = opOk(d.st); roomFit(); if (Array.isArray(d.load)) q.pk = d.load.slice(0, 8); drawRoom(); goIfReady();
}
function begin(G) {   // 자리에 있는 사람들과 새 판
  const n = G.length + 1; for (const q of Game.seats) if (!G.includes(q) && q.L) turnAway(q.L);
  const tv = !coMode(Game.mode) && n > 2, N = tv ? SEATS : n;   // 2대2는 방에서 정한 자리가 영웅 번호(짝수 파랑, 홀수 빨강), 빈자리는 봇
  Game.seats = G; Net.links = G.map(q => q.L); G.forEach((q, k) => {
    q.i = tv ? q.pos : k + 1; q.q = []; q.out.reset(); q.lost = 0;
    if (myMd(Game.mode)) myTake(q.my, q.i * 3, 3); q.load = cleanLoad(myMove(q.raw, q.i * 3), Game.mode, q.i);
  });
  const P = Array.from({ length: N - 1 }, (_, k) => G.find(q => q.i === k + 1)), used = [Game.myHero, ...G.map(q => q.hr)], L = P.map(q => q ? q.load : randLoad(Game.mode));
  Game.heroes = [Game.myHero, ...P.map(q => q ? q.hr : pickOf(HEROS.filter(h => !used.includes(h))))]; Game.names = [Game.myName, ...P.map(q => q ? q.nm : '봇')]; Game.waiting = false; Game.evx = []; Game.nw = (Game.nw || 0) + 1;
  if (n > 2) supSet(''); else supPick(Game.mode);   // 깜짝 규칙은 두 명까지
  Game.s = newState(Game.mode, Game.load, L[0], Game.heroes, N, L.slice(1)); G.forEach(q => { Game.s.p[q.i].seq = q.lastQ; }); hideBanner(); enterGame(); if (n < 3) supGo(Game.s);
  G.forEach(sendStart);
}
const sendStart = q => q.L.send({ t: 'start', you: q.i, nw: Game.nw, code: Game.code, nm: Duel.keep('names'), hr: Duel.keep('heroes'), mode: mainS().mode || '', bk: sMap(mainS()), my: myPack(0, MY_ID.length) });   // 손님은 방장이 고른 모드(라인전·아레나)로 들어간다
function hostRecv(d, L) {
  if (Game.role !== 'host') return; Game.recv++;
  if (d.t === 'ask') return hostAsk(L, d); if (d.t === 'hello') return hostHello(L, d);
  const q = L.seat, s = mainS(); if (!q || q.L !== L) return; q.last = performance.now();
  if (d.t === 'ping') return L.send({ t: 'pong', c: d.c });
  if (d.t === 'ld') return Gate.got(q.i, d.v);   // 손님이 몇 % 받았는지 (load.js)
  if (d.t === 'pk') { if (!mainS() && Array.isArray(d.l)) { q.pk = d.l.slice(0, 8).map(x => typeof x === 'string' ? x : null); q.rdy = 0; q.raw = null; drawRoom(); } return; }   // 고르는 중인 스킬 (바꾸면 레디가 풀린다)
  if (d.t === 'rtt') { q.rtt = d.v; Game.oppRtt = Math.max(...Game.seats.map(x => x.rtt)); return; }
  if (!s) return;
  if (d.t === 'i') {
    if (q.lost) seatBack(q);   // 잠깐 멈췄다가 같은 연결로 다시 온 경우
    if (d.a !== undefined) q.out.ack(d.a);
    for (const i of d.l) if (i.seq > q.lastQ) { q.lastQ = i.seq; if (q.q.length < 30) q.q.push(i); }
  }
  else if (d.t === 'cp') campAct(s, d.a, q.i);   // 손님의 야영지 선택 (방장이 판정)
  else if (d.t === 'st') statAct(s, q.i, d.a);   // 손님의 스탯 판 선택 (방장이 판정)
  else if (d.t === 'give') seatLeft(q);
}
function hostClose(L) {
  const q = L.seat; Net.links = Net.links.filter(x => x !== L); if (!q || q.L !== L) return;
  if (!mainS()) { Game.seats = Game.seats.filter(x => x !== q); if (Game.role === 'host') roomLeft(); } else seatLost(q);
}
// 둘이 하는 판은 30초까지 멈추고 기다린다. 셋부터는 나머지가 계속 싸운다 (시안 97 가)
function seatLost(q) {
  const s = mainS(); if (!s || q.lost || q.left || Game.role !== 'host') return; if (s.p.length < 3 && (s.over || Game.waiting)) return;
  q.lost = 1; Game.drops++; if (s.over) return;
  if (s.p.length > 2) return friendAway(s, q.i, Game.evx);
  Game.waiting = true; Game.waitLeft = 30;
  banner(mate() + ' 연결 끊김 · 30초 기다리는 중', s.mode === 'wave' ? [['혼자 이어 하기', friendGone]] : []);
}
function seatBack(q) {
  q.lost = 0; q.last = performance.now(); if (Game.waiting) { Game.waiting = false; hideBanner(); }
  if (mainS().aw[q.i]) friendBack(mainS(), q.i, Game.evx);
}
function seatLeft(q) {   // 스스로 나감
  const s = mainS(); if (q.left) return;
  if (s.p.length < 3) return s.mode === 'wave' ? friendGone() : s.co ? endGame(1, '친구가 그만뒀어요') : endGame(0, '상대 항복');
  q.left = 1; friendLeft(s, q.i, Game.evx); setTimeout(() => q.L.close(), 400);
}
// 매 칸: 소식이 끊긴 손님, 모두 나간 방. 기다리느라 멈춰야 하면 true
function seatWatch(s) {
  const now = performance.now();
  if (!Game.waiting) for (const q of Game.seats) if (!q.lost && !q.left && now - q.last > (Gate.on ? 10000 : 3000)) seatLost(q);
  if (Game.waiting) {
    Game.waitLeft -= DT; $('bannerText').textContent = mate() + ' 연결 끊김 · ' + Math.max(0, Math.ceil(Game.waitLeft)) + '초 기다리는 중';
    if (Game.waitLeft <= 0) { Game.waiting = false; s.mode === 'wave' ? friendGone() : s.co ? endGame(1, '친구 연결이 끊겼어요') : endGame(0, '상대 연결 끊김'); }
    return true;
  }
  if (!s.over && s.p.length > 2 && Game.seats.every(q => s.aw[q.i] < 0)) { if (s.mode === 'wave') { friendGone(); return true; } endGame(s.tv ? 0 : 1, '친구가 모두 나갔어요'); }
  return false;
}
// 함께 하는 웨이브 (시안 51): 한 명이 나가면 남은 사람이 혼자 이어서 한다. 방장은 하던 판 그대로, 손님은 받아 둔 상태로 새 판을 만들어서
function friendGone() {
  Duel.off();   const s = mainS(); if (!s || s.mode !== 'wave' || Game.role !== 'host') return;
  for (let i = 1; i < s.p.length; i++) friendLeft(s, i); Net.stop(); Game.seats = []; Game.role = 'bot'; Game.waiting = false; hideBanner(); aloneNow(s);
}
function takeOver() {
  Duel.off();   const g = Game.s; if (!g || g.mode !== 'wave' || Game.role !== 'guest') return;
  clearInterval(Game.reconnTimer); Game.reconnTimer = null; hideBanner(); Net.stop();
  const me = Game.me; Game.heroes = [Game.heroes[me], Game.heroes[0]]; Game.s = soloFrom(g, me); Game.role = 'bot'; Game.me = 0; Game.pred = null; Game.hist = []; Game.snaps = []; Game.offX = Game.offY = 0; Game.load = Game.s.p[0].sk.map(x => x.id);
  enterGame(); aloneNow(Game.s);
}
function aloneNow(s) { roomName(); $('net').hidden = true; if (s.over) return; flashText('친구가 나갔어요', '#ffd166', '혼자 이어서 해요' + (s.wave < WAVE_N ? ' · 다음 웨이브부터 몬스터도 1인분' : '')); }
// 방 들어가기: 연결 → 방 종류 묻기(ask) → 스킬 고르기 → joinLoad로 들어가기(hello)
function sendHello() { Net.send({ t: 'hello', gid: Game.gid, load: Game.load, hero: Game.coHero || Game.myHero, nm: Game.myName, my: MySk.pack(), st: Stage.opened() }); }
function joinLoad(load) {
  Game.load = load; $('lobbyMsg').textContent = '연결 중…';
  if (Net.conn && Net.conn.open) sendHello(); else Net.join(Game.code);   // 고르는 사이 끊겼으면 다시 연결
}
// 친구 방에 들어가기 (번호·링크). 방장이 카톡에 가 있으면 방이 잠깐 끊기므로 1분쯤 다시 두드린다 (v82 전에는 번호로 오면 바로 포기했다)
const JOIN = { gap: 3000, max: 20, wait: 20000 };
function startJoin(code) {
  if (!/^\d{4}$/.test(code)) { $('lobbyMsg').textContent = '방 번호 4자리를 눌러 주세요'; return; }
  Game.role = 'guest'; Game.me = 1; Game.code = code; Game.load = null; Game.coHero = ''; Game.nw = 0;
  const me = Game.joinN = (Game.joinN || 0) + 1, mine = () => me === Game.joinN && Game.role === 'guest' && Game.code === code && !Game.s; let n = 0, tm = 0;
  const watch = () => { clearTimeout(tm); tm = setTimeout(() => { if (!MySk.busy && mine() && !(Net.conn && Net.conn.open)) showLobby('방은 찾았는데 두 폰의 인터넷이 이어지지 않아요. 둘 다 같은 와이파이를 쓰거나, 한 명이 핫스팟을 켜고 다시 해 보세요'); }, JOIN.wait); };
  $('lobbyMsg').textContent = '연결 중…'; watch();
  Net.onError = e => MySk.room(() => {
    if (e.type === 'peer-unavailable') {
      if (Game.s || !mine()) return; clearTimeout(tm);
      if (!n) newVer().then(v => { if (v && mine()) goVer(v, code); });
      if (++n >= JOIN.max) { showLobby('방 ' + code + '을(를) 찾을 수 없어요. 번호가 맞는지 보고, 둘 다 새로고침한 뒤 다시 해 보세요'); return; }
      $('lobbyMsg').textContent = '방장을 기다리는 중… 친구가 게임 화면을 열어 두어야 해요';
      setTimeout(() => MySk.room(() => { if (mine()) { watch(); Net.join(code); } }), JOIN.gap); }
    else if (!Game.s) showLobby('연결 실패: ' + e.type);
  });
  Net.onOpen = () => MySk.room(() => { n = 0; clearTimeout(tm); Game.lastMsg = performance.now(); if (Game.load || Game.s) sendHello(); else Net.send({ t: 'ask', gid: Game.gid, nm: Game.myName, hero: Game.myHero, st: Stage.opened() }); });
  Net.onData = d => { Game.lastMsg = performance.now(); Game.recv++; MySk.room(() => guestRecv(d)); };
  Net.onClose = () => MySk.room(guestLost);
  Net.join(code);
}
function guestRecv(d) {
  if (d.t === 'start') {
    Duel.off(); Game.in.reset();
    clearInterval(Game.reconnTimer); Game.reconnTimer = null; hideBanner();
    Game.me = d.you || 1; Game.heroes = Array.isArray(d.hr) ? d.hr.map(heroOk) : ['lion', Game.myHero]; Game.names = Array.isArray(d.nm) ? d.nm.map(nameOk) : ['', ''];
    myTake(d.my, 0, MY_ID.length);   // 모두가 만든 스킬 (영웅 번호마다 셋)
    mapSet(d.mode, d.bk);
    if (!Game.s || Game.nw !== d.nw) { Game.nw = d.nw; Game.s = newState(modeOk(d.mode), null, null, Game.heroes, Game.heroes.length); Game.offX = Game.offY = 0; Game.pred = null; Game.hist = []; Game.snaps = []; enterGame(); }
  } else if (d.t === 'mode') {
    if (Game.s || Game.load) return;
    if (d.back) sendHello(); else { Game.mode = modeOk(d.mode); mapSet(d.mode, d.bk); Load.want(Game.mode, [Game.myHero]); if (coMode(Game.mode)) Game.coHero = heroOk(d.you) === Game.myHero ? '' : heroOk(d.you); if (Game.ph) pickSay(); }
  } else if (d.t === 'lds') Gate.lds(d.l, d.go);   // 모두 몇 % 받았는지
  else if (d.t === 'room') roomGot(d);   // 방장이 시작하기를 기다리는 방
  else if (d.t === 'full') { showLobby('이미 시작했거나 자리가 찬 방이에요'); }
  else if (d.t === 'bye') { if (mainS() && !mainS().over) takeOver(); }   // 웨이브: 방장이 나감
  else if (d.t === 's') guestSnap(d);
  else if (d.t === 'pong') { Game.rtt = Math.round(performance.now() - d.c); Net.send({ t: 'rtt', v: Game.rtt }); }
}
function guestSnap(raw) {
  if (!Game.s) return;
  const got = Game.in.take(raw); if (!got || Ending.on) return; Gate.close();   // 결말 장면을 보는 동안은 받기만 한다 (판은 이미 끝났다)
  const d = got.st; if (d.dl) Duel.guest(d.dl); else Duel.off(); const s = Game.s;
  supGot(s, d.u || 0);   // 방장이 뽑은 깜짝 규칙 (예측이 어긋나지 않게 상태를 읽기 전에)
  const now = performance.now();
  const me = Game.me; s.p = d.p.map(unpack); const mine = s.p[me]; for (const q of s.p) q.fn = CFG.fuse.n[s.mode || 'lane'] || 0; if (d.aw && !s.dl) s.aw = d.aw; if (d.tv) s.rs = d.tv;
  s.pr = d.pr.map(a => ({ id: a[0], o: a[1], x: a[2], y: a[3], vx: a[4], vy: a[5], el: ELS[a[6]], sk: SKI[a[7]], shard: a[8] || 0, autoKind: a[9] || 0, at: now }));
  s.zn = d.z.map(a => ({ id: a[0], k: ZK[a[1]], x: a[2], y: a[3], dx: a[4], dy: a[5], t: a[6], t0: a[7], r: a[8], w: a[9], el: ELS[a[10]], o: a[11], src: a[12] || 0, at: now }));
  const u = d.su || [0]; s.hot = u[0] === 1 ? { i: u[1], t: u[2] } : null; s.gift = u[0] === 2 ? { id: u[1], x: u[2], y: u[3], t: u[4] } : null; s.sw = u[0] === 3 ? { t: u[1], on: u[2] } : null;
  if (d.a) { s.rw = [d.a[0], d.a[1]]; s.rd = d.a[2]; s.safe = d.a[3]; s.hold = d.a[4]; s.rt = d.a[5]; s.gp = d.a[6] || 0; s.gt = d.a[7] || 0; s.gw = d.a[8]; s.str = unpackStar(d.a[9]); s.ik = unpackIce(d.a[10]); }   // gp: 라운드 사이 (1 카메라 · 2 스탯 판), gt: 남은 시간, gw: 이긴 쪽
  if (d.rs) s.st = d.rs.map(a => ({ d: a[0], c: a[1], v: a[2], b: 0, pf: a[3] || 0, rec: a[4] || [], dn: a[5] || 0, dv: a[6] || 0 }));   // 결과 화면 기록
  s.over = d.over; s.winner = d.w; s.why = d.why; s.time = d.tm; s.t = mkTowers(s.mode).map((t, k) => Object.assign(t, { hp: d.t2[k] }));
  s.m = d.m.map(a => ({ id: a[0], tm: a[1], ty: a[2], x: a[3], y: a[4], hp: a[5], mhp: a[6], f: a[7] & 7, psn: a[7] & 8 ? 1 : 0, crs: a[7] & 16 ? 1 : 0, ak: a[7] & 32 ? 1 : 0, dph: a[7] >> 6 & 3, tired: a[7] & 256 ? 1 : 0, evo: a[7] >> 9 & 3, sf: a[7] >> 11 & 15, summon: a[8] >= 0 ? 1 : 0, life: a[8], life0: 100, ...unpackMsk(s, a[9]) }));
  if (DARKM && !s.rf) for (const m of s.m) if (!m.summon) { const k = lairC().ty.indexOf(m.ty); if (k >= 0) m.lair = k + 1; }   // 어둠지하: 보스 방 번호는 종류로 안다 (막·껍질·지도가 읽는다)
  if (LANEM) { s.p.forEach((q, i) => { q.uns = d.vs >> i & 1; }); if (sightOn(s)) markUns(s, me); }
  if (d.wv && s.wp && !s.dl) { unpackWv(s, d.wv); shareMaw(s); } if (s.dl) for (const q of s.p) q.ar = CFG.wave.duel.r;
  unpackSx(s, d.sx); if (d.bo && s.bo) { unpackBo(s.bo, d.bo); shareIce(s); }
  Game.snaps.push({ at: now, p: s.p.map(q => [q.x, q.y]) }); if (Game.snaps.length > 30) Game.snaps.shift();
  for (const e of got.ev) onEv(e);
  heroPs(s);   // 영웅 패시브 (rules.js)
  // 내 캐릭터 보정: 방장 결과에서 다시 시작해 아직 확인 안 된 입력을 다시 돌린다
  const before = Game.pred ? { x: Game.pred.x, y: Game.pred.y } : null;
  const p = Object.assign(newPlayer(me), mine); p.sk = mine.sk.map(o => Object.assign({}, o)); p.bs = (mine.bs || []).map(o => Object.assign({}, o));
  Game.hist = Game.hist.filter(h => h.seq > mine.seq);
  for (const h of Game.hist) { tickTimers(p, DT); stepMove(p, h, DT); }
  if (before) {
    const ex = before.x - p.x, ey = before.y - p.y, e = Math.hypot(ex, ey);
    if (e > 120) { Game.offX = 0; Game.offY = 0; } else { Game.offX += ex; Game.offY += ey; }
    Game.corr = Game.corr * 0.9 + e * 0.1;
  }
  Game.pred = s.dl && s.dl.w ? null : p; if (s.dl && s.dl.w) Game.hist = [];   // 구경 중에는 예측하지 않는다
  if (s.over) overSoon(s);
  else if (!$('banner').hidden && $('bannerText').dataset.k === 'over') hideBanner();
}
function guestLost() {
  if (!Game.s && Game.room && Game.role === 'guest') { const e = $('coRoom').querySelector('.wr-m'); if (e) e.textContent = '방장과 다시 연결하는 중…'; Game.rl = []; mateRow(); setTimeout(() => MySk.room(() => { if (Game.role === 'guest' && !Game.s && !(Net.conn && Net.conn.open)) Net.join(Game.code); }), 1200); return; }   // 시작을 기다리다 끊김
  if (!Game.s || Game.reconnTimer) return;
  if (Ending.on) { Ending.lost = 1; return; }   // 결말을 다 본 뒤에 알린다
  if (Game.s.over) { if (resNote('방장이 나갔어요')) return; banner('방장과 연결이 끊겼어요', [['로비로', () => showLobby()]]); return; }
  let left = 30; const wave = Game.s.mode === 'wave';
  banner('연결 끊김 · 다시 연결 중 (30초)', wave ? [['혼자 이어 하기', takeOver]] : []);
  Game.reconnTimer = setInterval(() => {
    left -= 2;
    if (left <= 0 && wave) return takeOver();
    if (left <= 0) { clearInterval(Game.reconnTimer); Game.reconnTimer = -1; banner('다시 연결하지 못했어요', [['로비로', () => showLobby()]]); return; }   // -1: 그만 센다 (null이면 tick이 곧바로 30초를 다시 센다)
    $('bannerText').textContent = '연결 끊김 · 다시 연결 중 (' + left + '초)';
    try { Net.join(Game.code); } catch (e) {}
  }, 2000);
}
let botCfgActive = false;
function loadBotCfg() {
  supSet('');   // 깜짝 규칙이 바꾼 값을 되돌린 뒤 설정을 읽는다
  let patch = {};
  try { patch = cfgClean(JSON.parse(localStorage.getItem(CFG_BOT_KEY) || '{}')); } catch (e) {}
  if (Object.keys(patch).length) {
    cfgSet(cfgMerge(JSON.parse(JSON.stringify(CFG_DEF)), patch));
    botCfgActive = true;
  } else if (botCfgActive) {
    cfgSet();
    botCfgActive = false;
  }
}
function startWave(load) {
  loadBotCfg();
  Game.heroes = [Game.myHero, otherHero(Game.myHero)];
  Game.load = load || null; Game.role = 'bot'; Game.me = 0; Game.code = ''; supPick('wave'); Game.s = newState('wave', Game.load, null, Game.heroes); Game.botT = 0; enterGame(); supGo(Game.s);
}
function startBoss(load) {   // 보스 협동전 (만드는 중): 봇 친구와 함께
  loadBotCfg();
  if (load) Game.load = load; Game.load1 = randLoad('boss');
  Game.heroes = [Game.myHero, otherHero(Game.myHero)];   // 친구는 늘 다른 영웅
  Game.role = 'bot'; Game.me = 0; Game.code = ''; Game.s = newState('boss', Game.load, Game.load1, Game.heroes); Game.botT = 0; enterGame();
}
function startBot(load, mode) {
  loadBotCfg();
  if (load) Game.load = load; Game.load1 = randLoad(mode);
  Game.heroes = [Game.myHero, otherHero(Game.myHero)];
  Game.role = 'bot'; Game.me = 0; Game.code = ''; supPick(mode); Game.s = newState(mode === 'arena' ? 'arena' : '', Game.load, Game.load1, Game.heroes); Game.botT = 0; enterGame(); supGo(Game.s);
}
