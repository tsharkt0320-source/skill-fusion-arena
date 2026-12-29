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
    const dx = Game.joy.x - Game.joy.ox, dy = Game.joy.y - Game.joy.oy, d = Math.hypot(dx, dy);
    if (d > 8) { mx = dx / d; my = dy / d; }   // 끌면 바로 최고 속도 (2026-12-26 사용자. 전에는 60px을 끌어야 최고였다)
  }
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  const co = Game.s && Game.s.co;   // 협동(보스전·웨이브)은 손님도 같은 쪽에서 본다
  if (viewTurned()) { const t = mx; mx = -my; my = t; }   // 세로 화면: 화면 위쪽 = 길 앞쪽
  if (Game.me & 1 && !co) { mx = -mx; my = -my; }       // 손님은 화면을 180도 돌려서 본다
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
  if (Game.itPress) { inp.it = Game.itPress; Game.itPress = 0; }   // 아이템 칸 (item.js)
  if (Game.byPress) { inp.by = Game.byPress; Game.byPress = 0; }   // 상점에서 산 장비 (shop.js)
  if (Game.fuPress) { inp.fu = Game.fuPress; Game.fuPress = null; }   // 융합 화면에서 고른 [앞 칸, 뒤 칸] (fuse.js)
  Game.skPress = -1; Game.pkPress = 0; Game.rrPress = false;
  Lens.input(inp);   // 돋보기 광선: 누르고 있는 동안 노리는 곳 (lens.js)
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
  const engage = !hid(me) && (me.aggro > 0 || (hpk > 0.6 && me.hp / me.mhp < hpk - 0.15));
  s.peace = [false, !engage];   // 연습 봇은 내가 먼저 때리거나 내가 많이 약할 때만 나를 친다
  if (engage && hpk > 0.4 && d < 260 && dist(me, mine) > TOWER_RANGE + 20) { tx = me.x + 90; ty = me.y; }
  if (hpk < 0.3) tx = home.x + 60;
  if (Math.abs(tx - mine.x) < TOWER_RANGE + 30 && !s.m.some(m => m.tm === 1 && dist(m, mine) < 260)) tx = mine.x + TOWER_RANGE + 40;
  const g = shopGo(s, 1); if (g) { tx = g.x; ty = g.y; }   // 돈이 모이면 사러 간다
  const dx = tx - b.x, dy = ty - b.y, dd = Math.hypot(dx, dy);
  const inp = { mx: dd > 12 ? dx / dd : 0, my: dd > 12 ? dy / dd : 0, by: shopPick(s, 1) };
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
// 2대2 (시안 99): 빈자리와 끊긴 친구는 방장 쪽에서 봇이 대신 싸운다. 라운드 사이에는 2~5초 고민하는 척하다 추천대로 찍는다 (잠깐 끊긴 친구 것은 찍지 않고 남겨 둔다)
function teamBots(s, gap, ev) {
  for (let i = 1; i < s.p.length; i++) {
    const own = Game.seats.some(q => q.i === i), p = s.p[i]; if (own && !s.aw[i]) continue;
    if (!gap) { p.bst = 0; const inp = teamBot(s, i); stepMove(p, inp, DT); useSkill(s, i, inp, ev); continue; }
    if (s.gp < 2 || p.rdy || s.aw[i] > 0) continue;
    p.bst = p.bst || performance.now() + 2000 + Math.random() * 3000; if (performance.now() < p.bst) continue;
    p.bst = 0; if (s.gp === 2) statAct(s, i, ['auto']); statAct(s, i, ['go']);
  }
}
// 한 칸(1/30초)마다: 방장은 판정, 손님은 입력 보내기 + 예측
function tick() {
  const s = Game.role === 'guest' ? Game.s : mainS(); if (!s) return;
  if (Ending.on) { if (Game.role === 'guest') Net.sendFast({ t: 'i', l: [], a: Game.in.a }); else sendSnap([]); return; }   // 결말 장면 (ending.js): 끝난 판은 그대로 두고 연결만 이어 둔다
  if (Gate.on && !s.over) {   // 함께 준비 (load.js): 모두 다 받을 때까지 규칙은 멈춘다
    if (Game.role === 'host' && seatWatch(s)) return;
    if (Game.role === 'guest') { if (performance.now() - Game.lastMsg > 10000 && !Game.reconnTimer) guestLost(); if (Game.reconnTimer) return; }
    return Gate.step(s);
  }
  if (Game.role === 'host' || Game.role === 'bot') {
    if (Game.role === 'host' && seatWatch(s)) return;   // 끊긴 손님 (game.js)
    if (s.du && !s.over) return tickDuel(s);
    if (s.over) { sendSnap([]); return; }
    const ev = Game.evx.splice(0);
    const gap = !!s.camp || (s.mode === 'arena' && s.gp > 0);   // 웨이브 야영지 정비, 아레나 라운드 사이 (쓰러뜨림 카메라·스탯 판): 아무도 안 움직인다
    const mine = localInput(), me = s.p[0];
    if (!gap) { moveMine(me, mine); useSkill(s, 0, mine, ev); }
    if (Game.role === 'bot' && s.mode !== 'wave') { if (gap) botStat(s); else { const bi = Tutor.on ? Tutor.bot() : MySk.on ? MySk.bot() : botInput(); stepMove(s.p[1], bi, DT); useSkill(s, 1, bi, ev); } }
    else if (Game.role === 'host') {
      if (s.p.length > 2) s.lgs = s.lgs || s.p.map(() => 0);
      for (const q of Game.seats) {
        const g = s.p[q.i], lg = Math.min(.3, (q.rtt || 0) / 1000); let n = 0; if (s.lgs) s.lgs[q.i] = lg; else s.lg = lg;   // 손님은 이만큼 늦은 화면을 보고 눌렀다: 완벽한 순간은 손님이 누른 때로 센다 (시안 81)
        while (q.q.length && n < 4) { const i = q.q.shift(); if (!gap && !s.aw[q.i]) { stepMove(g, i, DT); useSkill(s, q.i, i, ev); } g.seq = i.seq; n++; }
      }
      if (s.tv) teamBots(s, gap, ev);
    }
    if (Tutor.on) Tutor.world(s, ev); else if (MySk.on) MySk.world(s, ev); else stepWorld(s, ev);   // 스킬 연습 (tutor.js)
    for (const e of ev) onEv(e);
    sendSnap(ev);
    if (s.over) overSoon(s);
  } else if (Game.role === 'guest') {
    if (performance.now() - Game.lastMsg > 3000 && !Game.reconnTimer && Game.s && !Game.s.over) guestLost();
    if (Game.reconnTimer) return;
    if (s.over) { Net.sendFast({ t: 'i', l: [], a: Game.in.a }); return; }   // 받은 번호는 계속 알려 준다
    if (s.camp || (s.mode === 'arena' && s.gp > 0)) { localInput(); Net.sendFast({ t: 'i', l: [], a: Game.in.a }); return; }   // 라운드 사이: 누른 것은 버리고 받은 번호만 보낸다
    const inp = localInput(); inp.seq = ++Game.seq;
    if (Game.pred && !(s.dl && (s.dl.hold > 0 || s.dl.fin))) { tickTimers(Game.pred, DT); moveMine(Game.pred, inp); }
    Game.hist.push(inp); if (Game.hist.length > 120) Game.hist.shift();
    Net.sendFast({ t: 'i', l: Game.hist.slice(-4), a: Game.in.a });
  }
}
// 거울 그림자: 본판은 멈추고, 사람마다 자기 작은 판에서 싸운다 (규칙은 rules.js의 stepDuel, 화면 바꾸기는 exped.js의 Duel)
function tickDuel(s) {
  const D = s.du, g = D.L[0], mine = localInput(); if (g) { const p = g.p[0]; p.used = undefined; duelIn(s, 0, mine); const sl = p.sk[mine.sk]; if (sl && p.used === mine.sk && SK[sl.id].kind === 'blink') Game.skBuf = -1; }
  if (Game.role === 'host') for (const q of Game.seats) { let n = 0; while (q.q.length && n < 4) { const i = q.q.shift(); if (!s.aw[q.i]) duelIn(s, q.i, i); s.p[q.i].seq = i.seq; n++; } }
  const ev = []; stepWorld(s, ev);
  if (!s.du) { Duel.off(); ev.unshift(...Game.evx.splice(0)); for (const e of ev) onEv(e); return sendSnap(ev); }
  const E = D.L.map(x => x ? x.ev.splice(0) : []), k = duelView(s, 0); Duel.show(k, D.L[k]); for (const e of E[k]) onEv(e);
  if (Game.role === 'host') for (const q of Game.seats) if (q.L && q.L.open && !q.left) { const st = snapDuel(s, q.i); q.L.sendFast(q.out.push(st, E[st.dl[0]])); }
}
function sendSnap(ev) {
  if (Game.role !== 'host') return; let st = null;
  for (const q of Game.seats) if (q.L && q.L.open && !q.left) { st = st || JSON.parse(JSON.stringify(snapOf(mainS()))); q.L.sendFast(q.out.push(st, ev, 1)); }   // 바뀐 것만, 손님마다 받은 데까지가 달라 따로 (net.js)
}
function endGame(w, why) { Duel.off(); const s = Game.s; if (!s || s.over) return; s.over = true; s.winner = w; s.why = why; Gate.drop(); sendSnap([]); showOver(); }
function restart() {
  if (Game.role === 'guest') return; Duel.off();
  if (Game.role === 'host') return roomAgain();   // 친구와 하던 판은 다시 함께 스킬을 고른다 (friend.js)
  const gs = Game.s ? Game.s.p[1].seq : 0;
  const mode = Game.s && Game.s.mode || '', wave = mode === 'wave';
  loadBotCfg(); if (!wave) Game.load1 = randLoad(mode);
  supPick(mode);
  Game.s = newState(mode, Game.load, wave ? null : Game.load1, Game.heroes, false); Game.s.p[1].seq = gs; hideBanner(); resetScene(); supGo(Game.s);
}
// 보스전은 쓰러지는 모습을 1.5초 보고 나서 결과를 띄운다 (손님은 끝난 상태를 계속 받으니 한 번만 예약)
function overSoon(s) {
  if (!s.co && !(s.rf && s.winner === 0)) return showOver();   // 웨이브의 마지막 용도 잠깐 보고 나서 결말로
  if (!s.overT) s.overT = setTimeout(() => { s.overT = 0; if (Game.s === s && s.over) showOver(); }, 1500);
}
function showOver() {   // 그리기는 friend.js (시안 72 가)
  const s = Game.s; if (!$('banner').hidden && $('bannerText').dataset.k === 'over') return; if (Ending.go(s)) return; quitClose();
  showResult(s);
}
function banner(t, btns, k, sub) {
  $('banner').classList.remove('res'); $('resBox').innerHTML = ''; $('banner').hidden = false; $('bannerText').textContent = t; $('bannerText').dataset.k = k || ''; $('bannerSub').textContent = sub || '';
  const b = $('bannerBtns'); b.innerHTML = '';
  for (const [label, fn] of btns) { const e = document.createElement('button'); e.className = 'big'; e.textContent = label; e.onclick = fn; b.appendChild(e); }
}
function hideBanner() { $('banner').hidden = true; $('bannerText').dataset.k = ''; }

// 1/30초마다 흐르는 시계: 숨은 탭에서도 멈추지 않게 Worker 타이머를 쓴다
// 봇전만: 손맛(feel.js)이 게임 전체를 잠깐 멈추거나(stop 초) 느리게(ts 배) 할 수 있다. 방 연결에서는 방장 시간을 건드리지 않는다
const Clock = { ts: 1, stop: 0, acc: 0 };
function clockTick() {
  if (Game.hold && Game.role === 'bot') return;   // 항복 창이 떠 있는 동안 (ui.js)
  if (Game.role !== 'bot' || (Clock.ts >= 1 && Clock.stop <= 0)) { Clock.acc = 0; return tick(); }
  if (Clock.stop > 0) return;
  Clock.acc += Clock.ts; while (Clock.acc >= 1) { Clock.acc -= 1; tick(); }
}
let worker;
try { worker = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),' + Math.round(DT * 1000) + ')'], { type: 'text/javascript' }))); worker.onmessage = clockTick; worker.onerror = () => { worker.terminate(); setInterval(clockTick, DT * 1000); }; }
catch (e) { setInterval(clockTick, DT * 1000); }
setInterval(() => {
  MySk.room(() => { if (Game.role === 'guest' && Net.conn && Net.conn.open) Net.send({ t: 'ping', c: performance.now() });
  if (Game.role === 'host' && !Game.s) roomWatch(); });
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
