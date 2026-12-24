// 입력과 시계: 키보드·조이스틱 입력 모으기, 1/30초 타이머, 연결 상태 표시.
// ---------- 입력 ----------
// 컴퓨터: 오른쪽 클릭한 자리(Game.goTo, 맵 좌표)까지 걷는다. 화살표나 조이스틱을 쓰면 그만둔다
function goWalk() {
  const s = Game.s, g = Game.goTo, p = s && (Game.role === 'guest' && Game.pred || s.p[Game.me]); if (!g || !p) return null;
  if (p.hp <= 0 || s.over || s.camp || s.gp > 0) { Game.goTo = null; return null; }
  const dx = g.x - p.x, dy = g.y - p.y, d = Math.hypot(dx, dy), step = Math.max(1, spd(p) * DT);
  if (d < 3) { Game.goTo = null; return null; }
  if (d < g.best - 1 || p.stun > 0 || p.root > 0 || p.lock > 0) { g.best = Math.min(g.best, d); g.t = 0; } else if ((g.t += DT) > 1) { Game.goTo = null; return null; }   // 벽에 막혀 1초 동안 못 다가가면 멈춘다
  const k = Math.min(1, d / step) / d; return [dx * k, dy * k];
}
// 컴퓨터: 글쇠로 누른 이동 스킬(구르기·돌진 베기·순간이동·연속 도약)은 마우스 쪽으로 나간다 (나가는 그 순간의 걷는 방향만 바꾼다)
function rollMouse() {
  if (Game.skPress >= 0) Game.skKeyed = Game.skKey; const k = Game.skPress >= 0 ? Game.skPress : Game.skBuf, s = Game.s; if (k < 0 || !Game.skKeyed || (Game.skPress < 0 && performance.now() - Game.skAt >= 250)) return null;
  const p = s && (Game.role === 'guest' && Game.pred || s.p[Game.me]), sl = p && p.sk[k]; const D = sl && SK[sl.id]; if (!D || !['dash', 'tele', 'blink'].includes(D.kind) || (D.kind === 'blink' ? !(sl.ch > 0) : sl.cd > 0) || p.lock > 0 || p.stun > 0 || p.mp < castMana(p, sl)) return null;
  const m = aimAtMouse(); if (!m) return null; const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (d < 5) return null;
  const g = Game.goTo; if (g && ((g.x - p.x) * dx + (g.y - p.y) * dy <= 0 || dist(g, p) < (D.dist || D.v * D.t) + 30)) Game.goTo = null;   // 가던 곳과 다른 쪽으로 가면 되돌아가지 않는다
  return [dx / d, dy / d];
}
// 내 걸음. 연속 도약은 한 번 누르면 한 번만 (누름을 0.25초 쳐 주는 동안 모아 둔 두 번이 다 나가던 것)
function moveMine(p, inp) { p.used = undefined; stepMove(p, inp, DT); const sl = p.sk[inp.sk]; if (sl && p.used === inp.sk && SK[sl.id].kind === 'blink') Game.skBuf = -1; }
function localInput() {
  const k = Game.keys; let mx = 0, my = 0;
  if (k.ArrowLeft) mx -= 1; if (k.ArrowRight) mx += 1; if (k.ArrowUp) my -= 1; if (k.ArrowDown) my += 1;
  if (Game.joy.id !== null) {
    const dx = Game.joy.x - Game.joy.ox, dy = Game.joy.y - Game.joy.oy, d = Math.hypot(dx, dy), max = 60;
    if (d > 8) { mx = dx / Math.max(d, max); my = dy / Math.max(d, max); }
  }
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  const co = Game.s && Game.s.co;   // 협동(보스전·웨이브)은 손님도 같은 쪽에서 본다. 보스전은 세로 화면에서도 카메라를 안 돌린다 (boss.js)
  if (innerWidth < innerHeight && !(co && Game.s.bo)) { const t = mx; mx = -my; my = t; }   // 세로 화면: 화면 위쪽 = 길 앞쪽
  if (Game.me === 1 && !co) { mx = -mx; my = -my; }       // 손님은 화면을 180도 돌려서 본다
  if (mx || my) Game.goTo = null; else { const g = goWalk(); if (g) [mx, my] = g; }
  { const r = rollMouse(); if (r) [mx, my] = r; }
  const inp = { mx: +mx.toFixed(3), my: +my.toFixed(3) };
  // 기술은 0.25초 동안 눌린 걸로 쳐 준다 (빈틈 중에 눌러도 끝나는 순간 나가게). 받아 준 뒤에는 쿨타임이라 다시 안 나간다
  const now = performance.now();
  if (Game.skPress >= 0) { Game.skBuf = Game.skPress; Game.skAt = now; Game.aimBuf = Game.aimAt; Game.aimAt = null; }
  if (Game.skBuf >= 0 && now - Game.skAt < 250) { inp.sk = Game.skBuf; if (Game.aimBuf) { inp.ax = Game.aimBuf[0]; inp.ay = Game.aimBuf[1]; } } else Game.skBuf = -1;
  if (Game.basePress >= 0) { Game.baseBuf = Game.basePress; Game.baseAt = now; Game.basePress = -1; }
  if (Game.baseBuf >= 0 && now - Game.baseAt < 250) inp.bs = Game.baseBuf; else Game.baseBuf = -1;
  if (Game.pkPress) inp.pk = Game.pkPress;
  if (Game.rrPress) inp.rr = 1;
  Game.skPress = -1; Game.pkPress = 0; Game.rrPress = false;
  return inp;
}
// 봇: 자기 미니언 조금 뒤에서 막타를 치고, 체력이 많으면 싸우러 온다. 카드는 아무거나 고른다
function botInput() {
  const s = Game.s, b = s.p[1], me = s.p[0]; Game.botT += DT;
  if (s.co) return bossBot(s, 1);
  if (s.mode === 'arena') return arenaBot(s, b, me, 1);
  const own = s.m.filter(m => m.tm === 1);
  const home = frontTower(s, 1) || { x: TOWER_X[1], y: H / 2 }, mine = frontTower(s, 0) || { x: TOWER_X[0], y: H / 2 };
  const front = own.length ? Math.min(...own.map(m => m.x)) : home.x - 220;
  let tx = front + 80, ty = H / 2 + Math.sin(Game.botT * 0.9) * 60;
  const d = dist(b, me), hpk = b.hp / b.mhp;
  // 내 체력 비율이 봇보다 확실히 낮을 때만 싸우러 온다 (연습용으로 순하게)
  const engage = me.aggro > 0 || (hpk > 0.6 && me.hp / me.mhp < hpk - 0.15);
  s.peace = [false, !engage];   // 연습 봇은 내가 먼저 때리거나 내가 많이 약할 때만 나를 친다
  if (engage && hpk > 0.4 && d < 260 && dist(me, mine) > TOWER_RANGE + 20) { tx = me.x + 90; ty = me.y; }
  if (hpk < 0.3) tx = home.x + 60;
  if (Math.abs(tx - mine.x) < TOWER_RANGE + 30 && !s.m.some(m => m.tm === 1 && dist(m, mine) < 260)) tx = mine.x + TOWER_RANGE + 40;
  const dx = tx - b.x, dy = ty - b.y, dd = Math.hypot(dx, dy);
  const inp = { mx: dd > 12 ? dx / dd : 0, my: dd > 12 ? dy / dd : 0 };
  if (b.pk.of.length && Math.random() < 0.03) inp.pk = 1 + Math.floor(Math.random() * b.pk.of.length);
  if (!(b.stun > 0)) {
    const ready = b.sk.map((x, k) => (x.cd <= 0 && x.id !== 'tele' && !SK[x.id].inv && SK[x.id].cat !== 'aura' && b.mp >= manaOf(b, x)) ? k : -1).filter(k => k >= 0);
    const nearM = s.m.some(m => m.tm === 0 && dist(b, m) < 170);
    if (ready.length && ((engage && d < 300 && Math.random() < 0.035) || (nearM && Math.random() < 0.012))) inp.sk = pickOf(ready);
  }
  // 날아오는 탄·바닥 예고를 보면 비켜선다
  const th = threatDir(s, 1);
  if (th) { inp.mx = th[0]; inp.my = th[1]; const rk = !(b.lock > 0) && !(b.stun > 0) ? rollSlot(b) : -1; if (rk >= 0) inp.sk = rk; }   // 구르기가 있으면 굴러서 피한다
  return botSpin(s, 1, inp);
}
// 아레나 봇 (시안 14): 상대보다 가운데 쪽에 서서 바깥으로 밀어낸다. 안전한 땅 끝에 가까우면 가운데로 돌아온다
function arenaBot(s, b, me, idx) {
  const c = { x: W / 2, y: H / 2 }, dc = dist(b, c), d = dist(b, me), a = dirTo(c, me);
  let tx = me.x - a[0] * 100, ty = me.y - a[1] * 100;
  if (dc > s.safe - 70) { tx = c.x; ty = c.y; }
  const dx = tx - b.x, dy = ty - b.y, dd = Math.hypot(dx, dy);
  const inp = { mx: dd > 12 ? dx / dd : 0, my: dd > 12 ? dy / dd : 0 };
  s.peace = [false, false];
  if (b.pk.of.length && Math.random() < 0.03) inp.pk = 1 + Math.floor(Math.random() * b.pk.of.length);
  if (!(b.stun > 0)) {
    const ready = b.sk.map((x, k) => (x.cd <= 0 && !SK[x.id].inv && SK[x.id].cat !== 'aura' && b.mp >= manaOf(b, x)) ? k : -1).filter(k => k >= 0);
    if (ready.length && d < 240 && Math.random() < 0.06) inp.sk = pickOf(ready);
  }
  const th = threatDir(s, idx);
  if (th && dist({ x: b.x + th[0] * 120, y: b.y + th[1] * 120 }, c) < s.safe - 30) { inp.mx = th[0]; inp.my = th[1]; const rk = !(b.lock > 0) && !(b.stun > 0) ? rollSlot(b) : -1; if (rk >= 0) inp.sk = rk; }
  return botSpin(s, idx, inp);
}

// 봇 연습: 스탯 판이 열리면 2~5초 고민하는 척하다 추천대로 찍고 준비 끝 (시안 21)
function botStat(s) {
  const b = s.p[1]; if ((s.gp !== 2 && s.gp !== 3) || b.rdy) { Game.botStAt = 0; return; }
  const now = performance.now(); if (!Game.botStAt) Game.botStAt = now + 2000 + Math.random() * 3000;
  if (now >= Game.botStAt) { if (s.gp === 2) statAct(s, 1, ['auto']); statAct(s, 1, ['go']); Game.botStAt = 0; }
}
// 한 칸(1/30초)마다: 방장은 판정, 손님은 입력 보내기 + 예측
function tick() {
  const s = Game.s; if (!s) return;
  if (Game.role === 'host' || Game.role === 'bot') {
    if (Game.role === 'host') {
      if (!Game.waiting && performance.now() - Game.lastMsg > 3000) hostLost();
      if (Game.waiting) {
        Game.waitLeft -= DT; $('bannerText').textContent = mate() + ' 연결 끊김 · ' + Math.max(0, Math.ceil(Game.waitLeft)) + '초 기다리는 중';
        if (Game.waitLeft <= 0) { Game.waiting = false; s.mode === 'wave' ? friendGone() : s.co ? endGame(1, '친구 연결이 끊겼어요') : endGame(0, '상대 연결 끊김'); }
        return;
      }
    }
    if (s.over) { sendSnap([]); return; }
    const ev = [];
    const gap = !!s.camp || (s.mode === 'arena' && s.gp > 0);   // 웨이브 야영지 정비, 아레나 라운드 사이 (쓰러뜨림 카메라·스탯 판): 아무도 안 움직인다
    const mine = localInput(), me = s.p[0];
    if (!gap) { moveMine(me, mine); useSkill(s, 0, mine, ev); }
    if (Game.role === 'bot' && s.mode !== 'wave') { if (gap) botStat(s); else { const bi = Tutor.on ? Tutor.bot() : botInput(); stepMove(s.p[1], bi, DT); useSkill(s, 1, bi, ev); } }
    else if (Game.role === 'host') {
      const g = s.p[1]; let n = 0;
      while (Game.guestQ.length && n < 4) { const i = Game.guestQ.shift(); if (!gap) { stepMove(g, i, DT); useSkill(s, 1, i, ev); } g.seq = i.seq; n++; }
    }
    if (Tutor.on) Tutor.world(s, ev); else stepWorld(s, ev);   // 스킬 연습 (tutor.js)
    for (const e of ev) onEv(e);
    sendSnap(ev);
    if (s.over) overSoon(s);
  } else if (Game.role === 'guest') {
    if (performance.now() - Game.lastMsg > 3000 && !Game.reconnTimer && Game.s && !Game.s.over) guestLost();
    if (Game.reconnTimer) return;
    if (s.over) { Net.sendFast({ t: 'i', l: [], a: Game.in.a }); return; }   // 받은 번호는 계속 알려 준다
    if (s.camp || (s.mode === 'arena' && s.gp > 0)) { localInput(); Net.sendFast({ t: 'i', l: [], a: Game.in.a }); return; }   // 라운드 사이: 누른 것은 버리고 받은 번호만 보낸다
    const inp = localInput(); inp.seq = ++Game.seq;
    if (Game.pred) { tickTimers(Game.pred, DT); moveMine(Game.pred, inp); }
    Game.hist.push(inp); if (Game.hist.length > 120) Game.hist.shift();
    Net.sendFast({ t: 'i', l: Game.hist.slice(-4), a: Game.in.a });
  }
}
function sendSnap(ev) {
  if (Game.role !== 'host' || !Net.conn || !Net.conn.open) return;
  Net.sendFast(Game.out.push(snapOf(Game.s), ev));   // 바뀐 것만 (net.js)
}
function endGame(w, why) { const s = Game.s; if (!s || s.over) return; s.over = true; s.winner = w; s.why = why; sendSnap([]); showOver(); }
function restart() {
  if (Game.role === 'guest') return;
  const gs = Game.s ? Game.s.p[1].seq : 0;
  const mode = Game.s && Game.s.mode || '', duo = mode === 'wave' && Game.role === 'host', wave = mode === 'wave' && !duo;
  if (Game.role === 'bot') {
    loadBotCfg();
    if (!wave) Game.load1 = randLoad(mode);
  }
  supPick(mode);
  Game.s = newState(mode, Game.load, wave ? null : Game.role === 'bot' ? Game.load1 : Game.guestLoad, Game.heroes, duo); Game.s.p[1].seq = gs; Game.guestQ = []; hideBanner(); resetScene(); supGo(Game.s);
}
// 보스전은 쓰러지는 모습을 1.5초 보고 나서 결과를 띄운다 (손님은 끝난 상태를 계속 받으니 한 번만 예약)
function overSoon(s) {
  if (!s.co) return showOver();
  if (!s.overT) s.overT = setTimeout(() => { s.overT = 0; if (Game.s === s && s.over) showOver(); }, 1500);
}
function showOver() {
  const s = Game.s; if (!$('banner').hidden && $('bannerText').dataset.k === 'over') return;
  const me = Game.me, txt = s.winner === -1 ? '무승부' : s.winner === me ? '승리!' : '패배';
  if (s.mode === 'wave') { banner((s.winner === 0 ? s.n > 1 ? '함께 이겼다! · ' : '승리! · ' : '패배 · ') + s.why, Game.role === 'guest' ? [['로비로', () => showLobby()]] : [['다시 하기', restart], ['로비로', () => showLobby()]], 'over', '웨이브 ' + s.wave + '/' + WAVE_N + ' · Lv' + s.p[me].lv + ' · 쓰러짐 ' + (s.deaths || 0) + '번' + (s.n > 1 ? ' · 서로 살림 ' + (s.saves || 0) + '번' : '') + (Game.role === 'guest' ? ' · 방장이 다시 시작하면 이어져요' : '')); return; }
  if (s.co) {
    const b = bossOf(s), t = Math.floor(s.time);
    banner(s.winner === 0 ? '함께 이겼다!' : '다시 도전해요', Game.role === 'guest' ? [['로비로', () => showLobby()]] : [['다시 하기', restart], ['로비로', () => showLobby()]], 'over', (/친구|항복/.test(s.why) ? s.why + ' · ' : '') + '걸린 시간 ' + Math.floor(t / 60) + '분 ' + t % 60 + '초 · 안티로 막은 횟수 ' + s.bo.n.block + ' · 친구를 살린 횟수 ' + s.bo.n.rev + (b ? ' · 용암괴수 체력 ' + Math.ceil(b.hp / b.mhp * 100) + '% 남음' : '') + (Game.role === 'guest' ? ' · 방장이 다시 시작하면 이어져요' : '')); return;
  }
  const o = s.p[1 - me], btns = Game.role === 'guest' ? [['로비로', () => showLobby()]] : [['다시 하기', restart], ['로비로', () => showLobby()]];
  const sub = '상대 Lv' + o.lv + ' · ' + (o.so.length ? '속성 ' + [...new Set(o.so)].map(e => ELN[e] + soN(o, e)).join('·') : '속성 없음') + ' · ' + o.sk.map(x => SK[x.id].n).join(', ') + (Game.role === 'guest' ? ' · 방장이 다시 시작하면 이어져요' : '');
  banner(txt + ' · ' + s.why, btns, 'over', sub);
}
function banner(t, btns, k, sub) {
  $('banner').hidden = false; $('bannerText').textContent = t; $('bannerText').dataset.k = k || ''; $('bannerSub').textContent = sub || '';
  const b = $('bannerBtns'); b.innerHTML = '';
  for (const [label, fn] of btns) { const e = document.createElement('button'); e.className = 'big'; e.textContent = label; e.onclick = fn; b.appendChild(e); }
}
function hideBanner() { $('banner').hidden = true; $('bannerText').dataset.k = ''; }

// 1/30초마다 흐르는 시계: 숨은 탭에서도 멈추지 않게 Worker 타이머를 쓴다
// 봇전만: 손맛(feel.js)이 게임 전체를 잠깐 멈추거나(stop 초) 느리게(ts 배) 할 수 있다. 방 연결에서는 방장 시간을 건드리지 않는다
const Clock = { ts: 1, stop: 0, acc: 0 };
function clockTick() {
  if (Game.role !== 'bot' || (Clock.ts >= 1 && Clock.stop <= 0)) { Clock.acc = 0; return tick(); }
  if (Clock.stop > 0) return;
  Clock.acc += Clock.ts; while (Clock.acc >= 1) { Clock.acc -= 1; tick(); }
}
let worker;
try { worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),' + Math.round(DT * 1000) + ')'], { type: 'text/javascript' }))); worker.onmessage = clockTick; worker.onerror = () => { worker.terminate(); setInterval(clockTick, DT * 1000); }; }
catch (e) { setInterval(clockTick, DT * 1000); }
setInterval(() => {
  if (Game.role === 'guest' && Net.conn && Net.conn.open) Net.send({ t: 'ping', c: performance.now() });
  Game.recvRate = Game.recv; Game.recv = 0;
  if (Game.role === 'host' || Game.role === 'guest') Net.linkType().then(t => Game.link = t);
  updateNet();
}, 1000);
function updateNet() {
  if (!Game.s) return;
  const ping = Game.role === 'guest' ? Game.rtt : Game.oppRtt;
  const pc = ping ? (ping < 80 ? 'ok' : ping < 150 ? 'warn' : 'bad') : '';
  $('hPing').innerHTML = Game.role === 'bot' ? '봇과 연습' : '핑 <b class="' + pc + '">' + (ping || '-') + 'ms</b>' + (Net.lag ? ' (가짜 +' + Net.lag + ')' : '');
  const lk = Game.link === 'relay' ? '<b class="warn">TURN 중계</b>' : Game.link ? '<b class="ok">직접 연결</b> (' + Game.link + ')' : '-';
  $('hLink').innerHTML = Game.role === 'bot' ? '연결 없음' : lk;
  $('hRate').textContent = Game.role === 'bot' ? (Game.s && Game.s.mode === 'wave' ? '' : '봇 스킬 무작위') : '받음 ' + Game.recvRate + '/초' + (Game.role === 'guest' ? ' · 보정 ' + Game.corr.toFixed(1) : '') + (Net.fastOn() ? ' · 빠른 통로' : ' · 기본 통로') + (Game.drops ? ' · 끊김 ' + Game.drops + '번' : '');
}
