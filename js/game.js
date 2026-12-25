// 게임 진행: 방 만들기·들어가기·봇 연습, 방장 판정 루프, 스냅샷 주고받기.
// ---------- 게임 진행 ----------
const $ = id => document.getElementById(id);
const HEROS = ['star', 'lion', 'hunter', 'nea', 'tor', 'ori'], heroOk = h => HEROS.includes(h) ? h : 'star', otherHero = h => pickOf(HEROS.filter(x => x !== h));
const modeOk = m => m === 'arena' || m === 'boss' || m === 'wave' ? m : '', coMode = m => m === 'boss' || m === 'wave';   // 방으로 하는 모드 ('' = 라인전)
const mate = () => coMode(Game.s ? Game.s.mode : Game.mode) ? '친구' : '상대';   // 보스전·웨이브에서는 상대가 아니라 친구
// 이름: 여덟 글자까지, 안 보이는 글자는 뺀다. 화면에는 늘 textContent로만 넣는다 (친구가 보낸 글자이므로)
const nameOk = t => [...String(t || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 8).join('').trim();
const nameOf = i => i === Game.me ? Game.myName || '나' : Game.role === 'bot' ? '봇' : nameOk(Game.names[i]) || mate();
const Game = {
  myName: (() => { try { return nameOk(localStorage.getItem('sfa-name')); } catch (er) { return ''; } })(), names: ['', ''],
  role: '', mode: '', me: 0, s: null, waiting: false, waitLeft: 0, drops: 0, code: '',
  guestQ: [], keys: {}, joy: { id: null, ox: 0, oy: 0, x: 0, y: 0 }, skPress: -1, pkPress: 0, rrPress: false,
  skBuf: -1, skAt: 0,
  seq: 0, hist: [], pred: null, offX: 0, offY: 0, snaps: [],
  askId: '', rtt: 0, oppRtt: 0, recv: 0, recvRate: 0, lastMsg: 0, corr: 0, link: '', reconnTimer: null,
  gid: Math.random().toString(36).slice(2, 10), guestId: '', lvFlash: 0,
  lastQ: 0, out: new SnapOut(), in: new SnapIn(), pickSig: '', pickAt: 0, botT: 0,
  myHero: (() => { try { const e = localStorage.getItem('sfa-hero'); return HEROS.includes(e) ? e : 'lion'; } catch (er) { return 'lion'; } })(),
  heroes: ['lion', 'star']
};

function showLobby(msg) {
  supSet(''); supHide(); if (botCfgActive) { cfgSet(); botCfgActive = false; }
  Net.stop(); Game.role = ''; Game.s = null; MySk.reg(); resetScene();
  $('lobby').hidden = false; $('waitRoom').hidden = true; $('pickRoom').hidden = true; for (const id of ['net', 'tr', 'topc', 'pad', 'hud']) $(id).hidden = true; $('banner').hidden = true;
  $('lobbyMsg').textContent = msg || ''; drawLobby();
}
function roomName() {
  const md = Game.s && Game.s.mode;
  $('hRoom').textContent = Game.role === 'bot' ? (md === 'wave' ? '혼자 웨이브' : md === 'arena' ? '아레나 연습' : md === 'boss' ? '보스전 연습' : '혼자 연습') : '방 ' + Game.code + (md === 'arena' ? ' · 아레나' : md === 'boss' ? ' · 보스전' : md === 'wave' ? ' · 웨이브' : '') + (Game.role === 'host' ? ' (방장)' : '');
  $('btnGiveUp').textContent = md === 'wave' && Game.role !== 'bot' ? '나가기' : '항복';
}
function enterGame() {
  $('lobby').hidden = true; $('waitRoom').hidden = true; for (const id of ['net', 'tr', 'topc', 'pad', 'hud']) $(id).hidden = false;
  $('net').hidden = Game.role === 'bot';   // 혼자 웨이브·봇 연습에서는 연결 상태를 안 보인다
  roomName();
  $('fakeLag').hidden = Game.role !== 'guest'; $('btnGiveUp').hidden = false;
  PadE.reset(); resetScene();
}

function startHost(load, mode) {
  if (load) Game.load = load;
  if (mode !== undefined) Game.mode = modeOk(mode);   // 방장이 고른 모드 (다시 연결할 때는 그대로)
  Game.role = 'host'; Game.me = 0; Game.guestId = ''; Game.askId = '';
  const code = String(1000 + Math.floor(Math.random() * 9000)); Game.code = code;
  $('lobby').hidden = true; $('waitRoom').hidden = false; $('codeOut').textContent = '····'; $('waitMsg').textContent = '연결 서버에 접속 중…';
  let up = false; $('invBox').hidden = true; $('invMsg').textContent = '';
  Net.onError = e => { if (e.type === 'unavailable-id' && !up) { Net.stop(); startHost(); } else if (Game.role === 'host' && !Game.s) { if (up) $('waitMsg').textContent = '연결을 다시 잇는 중…'; else showLobby('연결 실패: ' + e.type); } };
  Net.host(code, err => {
    if (err) return;
    up = true; if (Game.s || Game.askId) return; drawInvite(code); $('waitMsg').textContent = mate() + '를 기다리는 중…';
  });
  Net.onOpen = () => { Game.lastMsg = performance.now(); };
  Net.onData = d => { Game.lastMsg = performance.now(); Game.recv++; hostRecv(d); };
  Net.onClose = () => hostLost();
  // 새 연결: 빈 방이면 받고, 게임 중에는 끊긴 상대가 돌아온 것(같은 기기 id)만 받는다
  Net.onIncoming = c => {
    if (!Net.conn || !Net.conn.open || Game.waiting) return Net.bind(c);
    let done = false;
    c.on('data', d => {
      if (done) return; done = true;
      if ((d.t === 'hello' || d.t === 'ask') && d.gid && (d.gid === Game.guestId || d.gid === Game.askId)) { Net.bind(c); Net.openFast(c); hostRecv(d); }
      else { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }
    });
  };
}
// 손님이 스킬을 고르기 전에 방 종류를 묻는다 (라인전 6개 · 아레나 8개). back: 하던 판으로 돌아온 손님이라 다시 고르지 않는다
function hostAsk(d) {
  if (Game.s && d.gid !== Game.guestId) { Net.send({ t: 'full' }); return; }
  if (!Game.s) { Game.askId = d.gid; $('waitMsg').textContent = mate() + '가 스킬을 고르는 중…'; }
  Net.send({ t: 'mode', mode: Game.s ? Game.s.mode || '' : Game.mode, back: Game.s ? 1 : 0, hero: Game.myHero, bk: Game.s && Game.s.bo ? Game.s.bo.ice : ICEB });   // bk: 보스전의 보스
}
function hostAccept(d) {
  Game.lastMsg = performance.now();
  if (Game.s && Game.guestId && d.gid !== Game.guestId) { Net.send({ t: 'full' }); return; }
  if (d.gid !== Game.guestId) { Game.lastQ = 0; Game.guestQ = []; }   // 새 손님은 입력 번호가 1부터다
  Game.out.reset();
  Game.guestId = d.gid;
  if (!Game.s || !Game.s.co) { const h = heroOk(d.hero); Game.heroes = [Game.myHero, coMode(Game.mode) && h === Game.myHero ? otherHero(h) : h]; }   // 보스전·웨이브는 같은 영웅이 겹치지 않게 (방장이 먼저)
  if (!Game.s) { myTake(d.my, 3, 3); Game.guestLoad = cleanLoad(myMove(d.load, 3), Game.mode, 1); supPick(Game.mode); Game.s = newState(Game.mode, Game.load, Game.guestLoad, Game.heroes, Game.mode === 'wave'); Game.guestQ = []; enterGame(); supGo(Game.s); }
  if (Game.waiting) { Game.waiting = false; hideBanner(); }
  Game.names = [Game.myName, nameOk(d.nm)];
  Net.send({ t: 'start', you: 1, code: Game.code, nm: Game.names, hr: Game.heroes, mode: Game.s.mode || '', bk: Game.s.bo ? Game.s.bo.ice : 0, my: myPack(0, 6) });   // 손님은 방장이 고른 모드(라인전·아레나)로 들어간다
}
function hostRecv(d) {
  if (d.t === 'i') {
    if (d.a !== undefined) Game.out.ack(d.a);
    for (const i of d.l) if (i.seq > Game.lastQ) { Game.lastQ = i.seq; if (Game.guestQ.length < 30) Game.guestQ.push(i); }
  }
  else if (d.t === 'ask') hostAsk(d);
  else if (d.t === 'hello') hostAccept(d);
  else if (d.t === 'ping') Net.send({ t: 'pong', c: d.c });
  else if (d.t === 'rtt') Game.oppRtt = d.v;
  else if (d.t === 'give' && Game.s && Game.s.mode === 'wave') friendGone();
  else if (d.t === 'cp' && Game.s) campAct(Game.s, d.a, 1);   // 손님의 야영지 선택 (방장이 판정)
  else if (d.t === 'give') Game.s && Game.s.co ? endGame(1, '친구가 그만뒀어요') : endGame(0, '상대 항복');
  else if (d.t === 'st' && Game.s) statAct(Game.s, 1, d.a);   // 손님의 스탯 판 선택 (방장이 판정)
}
function hostLost() {
  if (Game.role === 'host' && !Game.s && Game.askId) { Game.askId = ''; $('waitMsg').textContent = mate() + '를 기다리는 중…'; }
  if (!Game.s || Game.s.over || Game.waiting) return;
  Game.waiting = true; Game.waitLeft = 30; Game.drops++;
  banner(mate() + ' 연결 끊김 · 30초 기다리는 중', Game.s.mode === 'wave' ? [['혼자 이어 하기', friendGone]] : []);
}
// 함께 하는 웨이브 (시안 51): 한 명이 나가면 남은 사람이 혼자 이어서 한다. 방장은 하던 판 그대로, 손님은 받아 둔 상태로 새 판을 만들어서
function friendGone() {
  const s = Game.s; if (!s || s.mode !== 'wave' || Game.role !== 'host') return;
  friendLeft(s, 1); Net.stop(); Game.role = 'bot'; Game.waiting = false; hideBanner(); aloneNow(s);
}
function takeOver() {
  const g = Game.s; if (!g || g.mode !== 'wave' || Game.role !== 'guest') return;
  clearInterval(Game.reconnTimer); Game.reconnTimer = null; hideBanner(); Net.stop();
  Game.heroes = [Game.heroes[1], Game.heroes[0]]; Game.s = soloFrom(g, 1); Game.role = 'bot'; Game.me = 0; Game.pred = null; Game.hist = []; Game.snaps = []; Game.offX = Game.offY = 0; Game.load = Game.s.p[0].sk.map(x => x.id);
  enterGame(); aloneNow(Game.s);
}
function aloneNow(s) { roomName(); $('net').hidden = true; if (s.over) return; flashText('친구가 나갔어요', '#ffd166', '혼자 이어서 해요' + (s.wave < WAVE_N ? ' · 다음 웨이브부터 몬스터도 1인분' : '')); }
// 방 들어가기: 연결 → 방 종류 묻기(ask) → 스킬 고르기 → joinLoad로 들어가기(hello)
function sendHello() { Net.send({ t: 'hello', gid: Game.gid, load: Game.load, hero: Game.coHero || Game.myHero, nm: Game.myName, my: MySk.pack() }); }
function joinLoad(load) {
  Game.load = load; $('lobbyMsg').textContent = '연결 중…';
  if (Net.conn && Net.conn.open) sendHello(); else Net.join(Game.code);   // 고르는 사이 끊겼으면 다시 연결
}
function startJoin(code, link) {   // link: 친구가 보낸 링크로 들어옴. 방장이 카톡에 가 있으면 잠깐 끊겨 있을 수 있어 30초쯤 기다린다
  if (!/^\d{4}$/.test(code)) { $('lobbyMsg').textContent = '방 번호 4자리를 눌러 주세요'; return; }
  Game.role = 'guest'; Game.me = 1; Game.code = code; Game.load = null; Game.coHero = '';
  $('lobbyMsg').textContent = '연결 중…';
  Net.onError = e => {
    if (e.type === 'peer-unavailable') {
      if (Game.s) return;
      if (link && link++ < 11) { $('lobbyMsg').textContent = '방장을 기다리는 중… 친구가 게임 화면을 열어 두어야 해요'; setTimeout(() => { if (Game.role === 'guest' && Game.code === code && !Game.s && !Game.load) Net.join(code); }, 3000); return; }
      if (link) { showLobby('방을 찾을 수 없어요. 친구에게 링크를 다시 받아 주세요'); return; }
      showLobby('방 ' + code + '을(를) 찾을 수 없어요'); }
    else if (!Game.s) showLobby('연결 실패: ' + e.type);
  };
  Net.onOpen = () => { Game.lastMsg = performance.now(); if (Game.load || Game.s) sendHello(); else Net.send({ t: 'ask', gid: Game.gid }); };
  Net.onData = d => { Game.lastMsg = performance.now(); Game.recv++; guestRecv(d); };
  Net.onClose = () => guestLost();
  Net.join(code);
}
function guestRecv(d) {
  if (d.t === 'start') {
    Game.in.reset();
    clearInterval(Game.reconnTimer); Game.reconnTimer = null; hideBanner();
    Game.heroes = Array.isArray(d.hr) ? d.hr.map(heroOk) : ['lion', Game.myHero]; Game.names = Array.isArray(d.nm) ? d.nm.map(nameOk) : ['', ''];
    myTake(d.my, 0, 6);   // 두 사람이 만든 스킬 (앞 셋 방장, 뒤 셋 나)
    if (d.mode === 'boss') bossKind(d.bk);
    if (!Game.s) { Game.s = newState(modeOk(d.mode), null, null, Game.heroes, d.mode === 'wave'); Game.pred = null; Game.hist = []; Game.snaps = []; enterGame(); }
  } else if (d.t === 'mode') {
    if (Game.s || Game.load) return;
    if (d.back) sendHello(); else { Game.mode = modeOk(d.mode); bossKind(d.bk); if (coMode(Game.mode) && heroOk(d.hero) === Game.myHero) Game.coHero = otherHero(Game.myHero); openPick(Game.mode === 'arena' ? 'joinA' : Game.mode === 'boss' ? 'joinB' : Game.mode === 'wave' ? 'joinW' : 'join'); }
  } else if (d.t === 'full') { showLobby('이미 다른 사람이 들어간 방이에요'); }
  else if (d.t === 'bye') { if (Game.s && !Game.s.over) takeOver(); }   // 웨이브: 방장이 나감
  else if (d.t === 's') guestSnap(d);
  else if (d.t === 'pong') { Game.rtt = Math.round(performance.now() - d.c); Net.send({ t: 'rtt', v: Game.rtt }); }
}
function guestSnap(raw) {
  const s = Game.s; if (!s) return;
  const got = Game.in.take(raw); if (!got) return; const d = got.st;
  supGot(s, d.u || 0);   // 방장이 뽑은 깜짝 규칙 (예측이 어긋나지 않게 상태를 읽기 전에)
  const now = performance.now();
  const mine = unpack(d.p[1]), other = unpack(d.p[0]);
  s.p[0] = other; s.p[1] = mine; mine.fn = other.fn = CFG.fuse.n[s.mode || 'lane'] || 0;
  s.pr = d.pr.map(a => ({ id: a[0], o: a[1], x: a[2], y: a[3], vx: a[4], vy: a[5], el: ELS[a[6]], sk: SKI[a[7]], shard: a[8] || 0, autoKind: a[9] || 0, at: now }));
  s.zn = d.z.map(a => ({ id: a[0], k: ZK[a[1]], x: a[2], y: a[3], dx: a[4], dy: a[5], t: a[6], t0: a[7], r: a[8], w: a[9], el: ELS[a[10]], o: a[11], src: a[12] || 0, at: now }));
  const u = d.su || [0]; s.hot = u[0] === 1 ? { i: u[1], t: u[2] } : null; s.gift = u[0] === 2 ? { id: u[1], x: u[2], y: u[3], t: u[4] } : null; s.sw = u[0] === 3 ? { t: u[1], on: u[2] } : null;
  if (d.a) { s.rw = [d.a[0], d.a[1]]; s.rd = d.a[2]; s.safe = d.a[3]; s.hold = d.a[4]; s.rt = d.a[5]; s.gp = d.a[6] || 0; s.gt = d.a[7] || 0; s.gw = d.a[8]; s.str = unpackStar(d.a[9]); }   // gp: 라운드 사이 (1 카메라 · 2 스탯 판), gt: 남은 시간, gw: 이긴 쪽
  if (d.rs) s.st = d.rs.map(a => ({ d: a[0], c: a[1], v: a[2], b: 0, pf: a[3] || 0, rec: a[4] || [] }));   // 결과 화면 기록
  s.over = d.over; s.winner = d.w; s.why = d.why; s.time = d.tm; s.t = mkTowers(s.mode).map((t, k) => Object.assign(t, { hp: d.t2[k] }));
  s.m = d.m.map(a => ({ id: a[0], tm: a[1], ty: a[2], x: a[3], y: a[4], hp: a[5], mhp: a[6], f: a[7] & 7, psn: a[7] & 8 ? 1 : 0, crs: a[7] & 16 ? 1 : 0, ak: a[7] & 32 ? 1 : 0, dph: a[7] >> 6 & 3, tired: a[7] & 256 ? 1 : 0, evo: a[7] >> 9 & 3, summon: a[8] >= 0 ? 1 : 0, life: a[8], life0: 100, ...unpackMsk(s, a[9]) }));
  if (LANEM) { s.p[0].uns = d.vs & 1; s.p[1].uns = d.vs >> 1 & 1; if (sightOn(s)) markUns(s, 1); }
  if (d.wv && s.wp) unpackWv(s, d.wv);
  unpackSx(s, d.sx); if (d.bo && s.bo) unpackBo(s.bo, d.bo);
  Game.snaps.push({ at: now, x: other.x, y: other.y }); if (Game.snaps.length > 30) Game.snaps.shift();
  for (const e of got.ev) onEv(e);
  heroPs(s);   // 영웅 패시브 (rules.js)
  // 내 캐릭터 보정: 방장 결과에서 다시 시작해 아직 확인 안 된 입력을 다시 돌린다
  const before = Game.pred ? { x: Game.pred.x, y: Game.pred.y } : null;
  const p = Object.assign(newPlayer(1), mine); p.sk = mine.sk.map(o => Object.assign({}, o)); p.bs = (mine.bs || []).map(o => Object.assign({}, o));
  Game.hist = Game.hist.filter(h => h.seq > mine.seq);
  for (const h of Game.hist) { tickTimers(p, DT); stepMove(p, h, DT); }
  if (before) {
    const ex = before.x - p.x, ey = before.y - p.y, e = Math.hypot(ex, ey);
    if (e > 120) { Game.offX = 0; Game.offY = 0; } else { Game.offX += ex; Game.offY += ey; }
    Game.corr = Game.corr * 0.9 + e * 0.1;
  }
  Game.pred = p;
  if (s.over) overSoon(s);
  else if (!$('banner').hidden && $('bannerText').dataset.k === 'over') hideBanner();
}
function guestLost() {
  if (!Game.s || Game.reconnTimer) return;
  if (Game.s.over) { if (resNote('방장이 나갔어요')) return; banner('방장과 연결이 끊겼어요', [['로비로', () => showLobby()]]); return; }
  let left = 30; const wave = Game.s.mode === 'wave';
  banner('연결 끊김 · 다시 연결 중 (30초)', wave ? [['혼자 이어 하기', takeOver]] : []);
  Game.reconnTimer = setInterval(() => {
    left -= 2;
    if (left <= 0 && wave) return takeOver();
    if (left <= 0) { clearInterval(Game.reconnTimer); Game.reconnTimer = null; banner('다시 연결하지 못했어요', [['로비로', () => showLobby()]]); return; }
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
