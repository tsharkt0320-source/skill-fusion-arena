// 스킬 연습 (시안 66 다): 로비의 "스킬 연습" → 마력탄·구르기·안티·디스펠을 봇 하나와 7단계로 배우고, 끝나면 자유 연습장이 열린다
// 규칙과 조준은 진짜 게임 그대로이고 여기서는 안내와 연습 상대만 정한다. 불리는 곳: input.js tick(bot·step), aim.js aimStop(aim)
// 화면은 index.html의 #tu(안내 카드)·#tuPick(고르기 창)·#tuHand(손 모양)
const Tutor = (() => {
  const GAP = 280, DONE = 'sfa-tutor';
  let on = false, steps = [], step = -1, got = 0, busy = false, free = '', run = 0, load0 = null, touch = matchMedia('(pointer:coarse)').matches;
  const T = { t: 0, cd: 0, dir: 1, shot: null, my: null, back: false, strip: 0, ring: 0 };
  const me = () => Game.s.p[0], foe = () => Game.s.p[1], wait = ms => new Promise(r => setTimeout(r, ms));
  addEventListener('pointerdown', e => { const t = e.pointerType !== 'mouse'; if (t !== touch) { touch = t; if (on) card(); } }, true);
  // use: 이 단계에서 쓰는 버튼 (0 마력탄 · 1 구르기 · a 안티 · d 디스펠), n: 몇 번 하면 통과, bot: 상대가 하는 일, hand: 손 모양
  const STEPS = [
    { k: '끌어서 쏘기', n: 2, use: ['0'], bot: 'stand', hand: 'drag', t: () => touch ? '마력탄을 누른 채 상대 쪽으로 끌어요. 파란 길이 상대에게 닿으면 손을 떼세요.' : AIMSET.quick ? '마우스로 상대를 가리키고 마력탄(Q)을 누르세요.' : '마력탄(Q)을 누르고, 마우스로 상대를 가리킨 뒤 왼쪽 클릭하거나 Q를 한 번 더 누르세요.' },
    { k: '쏘려다 멈추기', n: 1, use: ['0'], bot: 'stand', hand: 'cancel', t: () => touch ? '마력탄을 누른 채 빨간 취소 단추까지 끌고 가서 떼세요. 스킬이 안 나가요.' : '마력탄(Q)을 누른 뒤 Esc를 누르세요. 스킬이 안 나가요.' },
    { k: '움직이는 상대 맞히기', n: 2, use: ['0'], bot: 'walk', t: () => '탄이 날아가는 동안 상대도 걸어요. 상대가 가는 쪽 조금 앞을 노리세요.' },
    { k: '구르기로 피하기', n: 2, use: ['1'], bot: 'shoot', hand: '1', t: () => touch ? '상대가 빨간 길로 쏴요. 왼쪽 화면을 끌어 옆으로 걸으면서 구르기를 누르세요.' : '상대가 빨간 길로 쏴요. 마우스를 옆으로 두고 구르기(' + KEYS[1] + ')를 누르세요.' },
    { k: '안티로 막기', n: 1, use: ['a'], bot: 'stun', hand: 'a', t: () => '쇠사슬은 끝까지 따라와서 걸어서는 못 피해요. 닿기 전에 ' + (touch ? '안티를' : '안티(F)를') + ' 누르세요.' },
    { k: '디스펠로 벗기기', n: 1, use: ['d', '0'], bot: 'shield', hand: 'd', t: () => !(foe().anti > 0) ? '막이 벗겨졌어요! 이제 마력탄을 맞히세요.' : '상대가 안티를 켜서 마력탄이 안 통해요. ' + (touch ? '상대 쪽으로 걸으면서 디스펠을 누르세요.' : '상대 쪽 땅을 오른쪽 클릭해 걸으면서 디스펠(R)을 누르세요.') },
    { k: '봇과 겨루기', n: 5, use: ['0', '1', 'a', 'd'], bot: 'fight', t: () => '이제 상대도 움직이고 쏘고 막아요. 배운 것으로 봇을 5번 맞히세요.' },
  ];
  const ACTS = [['stand', '가만히', '마력탄을 끌어서 맞혀 보세요.'], ['walk', '걷기', '상대가 가는 쪽 조금 앞을 노리세요.'], ['shoot', '마력탄', '날아올 때 옆으로 구르세요.'], ['stun', '쇠사슬', '닿기 직전에 구르기나 안티를 쓰세요.'], ['shield', '안티', '상대 쪽으로 디스펠을 쓰고 마력탄을 맞히세요.'], ['fight', '모두', '상대가 모든 스킬을 써요.']];
  const cur = () => steps[step], act = () => free || (cur() || {}).bot || 'stand', canceling = () => !free && !!cur() && cur().hand === 'cancel';
  const btn = u => u === 'a' ? baseButtons[0] : u === 'd' ? baseButtons[1] : $(SLOTS[+u]);
  function say(m, c = 'tip', ms = 2200) { const e = $('tuS'); e.textContent = m; e.className = 'on ' + c; clearTimeout(say.t); say.t = setTimeout(() => { e.className = ''; }, ms); }

  // ---- 안내 카드와 고르기 창 ----
  function card() {
    const c = $('tuC');
    if (free) {
      c.innerHTML = `<div class="r"><b>자유 연습장 · 상대가 할 일</b><button data-x="out">나가기</button></div><p>${ACTS.find(a => a[0] === free)[2]}</p><div id="tuF">${ACTS.map(([k, n]) => `<button data-f="${k}" aria-pressed="${k === free}">${n}</button>`).join('')}</div>`;
      c.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => { free = b.dataset.f; fresh(); card(); }; });
    } else {
      const S = cur();
      c.innerHTML = `<div class="r"><b>${S.k}</b><button data-x="skip">건너뛰기</button><button data-x="out">나가기</button></div><p>${S.t()}</p><div class="g">${Array.from({ length: S.n }, (_, k) => `<i class="${k < got ? 'on' : ''}"></i>`).join('')}<span>${step + 1} / ${steps.length}</span></div>`;
      c.querySelector('[data-x=skip]').onclick = next;
    }
    c.querySelector('[data-x=out]').onclick = leave;
  }
  function sheet(title, text, L) {   // L: [이름, 설명, 하는 일, 추천]
    $('tuPick').innerHTML = `<div><h2>${title}</h2><p>${text}</p><div class="l">${L.map(([n, d, , k]) => `<button class="o${k ? ' k' : ''}">${n}<small>${d}</small></button>`).join('')}</div></div>`;
    $('tuPick').hidden = false; $('tuPick').querySelectorAll('.o').forEach((b, k) => { b.onclick = () => { $('tuPick').hidden = true; L[k][2](); }; });
  }
  function open() {   // 로비 단추. 한 번 마쳤으면 바로 자유 연습장으로 갈 수 있다
    if (Lobby.noGame) return; let done = ''; try { done = localStorage.getItem(DONE); } catch (er) {}
    if (!done) return begin(false);
    sheet('스킬 연습', '무엇을 해 볼까요?', [['자유 연습장', '상대가 할 일을 골라 마음대로 연습해요.', () => begin(true), 1], ['처음부터 배우기', '차례대로 다시 따라 해요.', () => begin(false)], ['닫기', '로비로 돌아가요.', () => {}]]);
  }
  function finish() {
    step = steps.length - 1; busy = true; try { localStorage.setItem(DONE, '1'); } catch (er) {}
    sheet('스킬 연습을 마쳤어요!', '끌어서 쏘기, 구르기, 안티, 디스펠을 모두 배웠어요.', [['자유 연습장으로', '상대가 할 일을 골라 더 연습해요.', () => begin(true), 1], ['처음부터 다시', '차례대로 다시 따라 해요.', () => begin(false)], ['로비로', '이제 진짜로 겨뤄 봐요.', leave]]);
  }

  // ---- 시작 · 다음 · 나가기 ----
  function begin(toFree) {
    run++; if (!on) load0 = [Game.load, Game.load1]; $('tuPick').hidden = true; loadBotCfg(); supSet(''); hideBanner();
    Game.heroes = [Game.myHero, otherHero(Game.myHero)]; Game.role = 'bot'; Game.me = 0; Game.code = ''; Game.load = ['mbolt', 'roll']; Game.load1 = ['mbolt', 'tStun'];
    const s = Game.s = newState('', Game.load, Game.load1, Game.heroes); Game.botT = 0; s.cp = []; s.next = 1e9; s.lit = 1; s.p[0].sk = Game.load.map(newSlot); s.p[1].sk = Game.load1.map(newSlot);
    enterGame(); on = true; document.body.classList.add('tuOn'); $('tu').hidden = false; got = 0; busy = false; step = -1; free = toFree ? 'stand' : '';
    steps = STEPS.filter(S => S.hand !== 'cancel' || touch || !AIMSET.quick);   // 바로 쓰기를 켠 컴퓨터는 취소할 틈이 없다
    if (toFree) { fresh(); card(); } else next();
  }
  function fresh() {   // 단계마다 자리와 상태를 새로
    const s = Game.s; for (const k of ['pr', 'cpr', 'cq', 'zn', 'fo', 'ac', 'tt']) s[k] = [];
    s.p.forEach((p, i) => { p.hp = p.mhp; p.mp = p.mmp; p.anti = p.stun = p.inv = p.lock = 0; p.pend = null; p.x = W / 2 + (i ? GAP / 2 : -GAP / 2); p.y = H / 2; p.fx = i ? -1 : 1; p.fy = 0; for (const x of [...p.sk, ...p.bs]) x.cd = 0; });
    Object.assign(T, { t: 0, cd: 2.8, shot: null, my: null, back: false, strip: 0 }); Game.skBuf = Game.baseBuf = -1; Game.goTo = null; aimStop(false);
  }
  function next() { step++; got = 0; busy = true; if (step >= steps.length) return finish(); fresh(); busy = false; card(); $('tuS').className = ''; }
  async function win(m) {
    if (free) return say(m, 'good', 1100); if (busy) return; got++; card(); if (got < cur().n) return say(m, 'good', 1200);
    busy = true; say(step === steps.length - 1 ? '봇을 이겼어요!' : '잘했어요!', 'good', 1300); const r = run, k = step; await wait(1400); if (r === run && busy && k === step) next();
  }
  function leave() {
    run++; on = false; free = ''; step = -1; document.body.classList.remove('tuOn'); $('tu').hidden = $('tuPick').hidden = true; $('tuHand').setAttribute('hidden', ''); $('joy').hidden = true; Game.joy.id = null;
    if (load0) [Game.load, Game.load1] = load0; showLobby();
  }

  // ---- 연습 상대 (input.js tick이 botInput 대신 부른다) ----
  function bot() {
    const s = Game.s, b = foe(), p = me(), a = act(), o = { mx: 0, my: 0 }; s.peace = [false, false]; T.cd -= DT; if (busy) return o;
    const home = { x: Math.min(W / 2 + 330, p.x + GAP), y: Math.max(H / 2 - 160, Math.min(H / 2 + 160, p.y)) };   // 내가 어디로 가든 쏠 수 있는 거리로 따라온다
    if (a === 'walk' || a === 'fight') { if (b.y > home.y + 95) T.dir = -1; if (b.y < home.y - 95) T.dir = 1; o.my = T.dir * (a === 'walk' ? .6 : .75); if (Math.abs(home.x - b.x) > 25) o.mx = Math.sign(home.x - b.x) * .5; }
    else if (dist(b, home) > 60 || T.back) { T.back = dist(b, home) > 14; [o.mx, o.my] = dirTo(b, home); }
    if (T.cd > 0 || b.stun > 0 || dist(b, p) > 440) return o;
    const bolt = () => { b.sk[0].cd = 0; o.sk = 0; o.ax = p.x - b.x; o.ay = p.y - b.y; }, chain = () => { b.sk[1].cd = 0; o.sk = 1; };
    const shield = t => { beginAnti(b); if (t) b.anti = t; T.strip = 0; say('상대가 안티를 켰어요. 디스펠!'); if (!free) card(); };
    if (a === 'shoot') { bolt(); T.cd = 3; } else if (a === 'stun') { chain(); T.cd = 4.2; }
    else if (a === 'shield') { if (!(b.anti > 0) && (free || !T.strip)) shield(); T.cd = 4; }
    else if (a === 'fight') { const r = Math.random(); if (r < .6) bolt(); else if (r < .82) chain(); else if (!(b.anti > 0)) shield(5); T.cd = 2.3 + Math.random(); }
    return o;
  }
  // ---- 한 칸 (input.js tick이 stepWorld 대신 부른다): 판정은 그대로 하고, 무엇이 됐는지 보고 안내한다 ----
  function world(s, ev) {
    const p = me(), b = foe(), a = act(), n0 = ev.length; s.next = 1e9; s.m = []; if (s.time > 60) s.time = 1;
    for (const t of s.t) t.cd = 1e9; for (const q of s.p) { q.atk = 1e9; q.pk.q = []; q.pk.of = []; }
    const h0 = p.hp, h1 = b.hp, an1 = b.anti > 0, roll0 = p.inv > 0; stepWorld(s, ev); const hurt = b.hp < h1 - .5;
    for (const q of s.pr) if (q.sk === 'mbolt' && !q.tuS) {
      q.tuS = 1; if (q.o === 0) { T.my = { q, hit: false }; continue; }
      if (a === 'shoot') { q.vx *= .62; q.vy *= .62; q.lt /= .62; q.tt /= .62; } T.shot = { q, roll: false, hurt: false };   // 구르기 단계의 탄은 조금 느리다
    }
    if (T.my) {
      if (hurt || an1) T.my.hit = true;
      if (!s.pr.includes(T.my.q)) { if (!T.my.hit && !busy && a !== 'shoot') say(a === 'walk' || a === 'fight' ? '빗나갔어요. 상대가 걸어가는 쪽 앞을 노려요.' : '빗나갔어요. 파란 길 끝의 원에 상대가 들어오게 맞춰요.', 'bad', 2600); T.my = null; }
    }
    if (T.shot) {
      const S = T.shot; if (roll0 || p.inv > 0) S.roll = true; if (p.hp < h0 - .5) S.hurt = true;
      if (!s.pr.includes(S.q)) { if (a === 'shoot') { if (S.hurt) say('맞았어요. 빨간 길이 보이면 바로 옆으로!', 'bad'); else if (S.roll) win('피했어요!'); else say('걸어서 피했네요. 이번엔 구르기로 피해 보세요.'); } T.shot = null; }
    }
    for (const e of ev.slice(n0)) if (e.k === 'sx') {
      if (e.w === 'antiAbsorb' && e.b === 0 && a === 'stun') win('막았어요!'); if (e.w === 'antiAbsorb' && e.b === 1) say('막에 막혔어요. 먼저 디스펠로 벗기세요.', 'bad');
      if (e.w === 'targetHit' && e.b === 0) say('묶였어요. 노란 사슬이 닿기 전에 눌러 보세요.', 'bad');
      if (e.w === 'dispelHit' && e.b === 1 && e.gold) { T.strip = 1; T.cd = 5; say('막을 벗겼어요!', 'good'); if (!free) card(); }
    }
    if (hurt && !canceling()) { if (['stand', 'walk', 'fight'].includes(a)) win('맞혔어요!'); else if (a === 'shield' && !an1) { win('맞혔어요!'); T.strip = 0; } }
    if (p.anti > 5) p.anti = 5; if (a === 'stun' && p.stun > .9) p.stun = .9;   // 금방 다시 해 볼 수 있게
    for (const q of s.p) { q.mp = q.mmp; if (q.hp < q.mhp) q.hp = Math.min(q.mhp, Math.max(q.mhp * .3, q.hp + q.mhp * DT * .25)); }
    for (const x of [...p.sk, ...p.bs]) x.cd = Math.min(x.cd, .8);
  }
  function aim(over, still) {   // 조준이 끝났다: over 취소함, still 끌지 않고 뗌
    if (over) { if (canceling()) win('취소했어요!'); else say('취소했어요', 'tip', 1000); }
    else if (still && !free) say(canceling() ? '취소 단추까지 끌고 가서 떼세요.' : '누르기만 하면 중간에서 터져요. 상대 쪽으로 끌어 보세요.', 'bad', 2800);
  }

  // ---- 매 장면: 쓸 버튼 반짝임, 손 모양 (ui.js frame) ----
  const scr = p => { const v = new T3.Vector3(X(p.x), .6 + landY(X(p.x), Z(p.y)), Z(p.y)).project(cam), r = cv.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
  const ease = (k, a, b) => { const m = Math.max(0, Math.min(1, (k - a) / b)); return m * m * (3 - 2 * m); };
  function frame(now) {
    if (!on || !Game.s) return; const S = cur(), h = $('tuHand'), use = free ? ['0', '1', 'a', 'd'] : S.use, hand = !free && !busy && S.hand || '', shut = hand === 'd' && !(foe().anti > 0);
    const target = hand === 'drag' || hand === 'cancel' ? '0' : shut ? '' : hand;
    for (const u of ['0', '1', 'a', 'd']) { const e = btn(u); if (!e) continue; e.classList.toggle('tuOff', !use.includes(u)); e.classList.toggle('tuHot', u === target && !aimD); }
    if (!free && !busy && hand !== 'cancel' && ['stand', 'walk'].includes(S.bot) && now - T.ring > 900) { T.ring = now; const b = HV[1]; if (b) ringFx(X(b.x), Z(b.y), 1.1, 0xffd24a, .6); }
    const show = touch && target && !aimD && $('tuPick').hidden && !(hand.length > 1 && got > 0);
    if (!aimD) xb.hidden = !(show && hand === 'cancel');
    h.toggleAttribute('hidden', !show); if (!show) return;
    const r = btn(target).getBoundingClientRect(), k = now % 2200 / 2200; let x = r.x + r.width / 2, y = r.y + r.height / 2, o = 1, sc = 1;
    if (hand === 'drag') { const a = scr(me()), b = scr(foe()), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, g = ease(k, .2, .45) * 58; x += (b[0] - a[0]) / n * g; y += (b[1] - a[1]) / n * g; sc = k < .12 ? 1.25 - k * 2 : k > .8 ? 1.25 : 1; o = k > .9 ? 0 : 1; }
    else if (hand === 'cancel') { const c = xb.getBoundingClientRect(), g = ease(k, .2, .5); x += (c.x + c.width / 2 - x) * g; y += (c.y + c.height / 2 - y) * g; o = k > .92 ? 0 : 1; }
    else { x += 8; y += 16; sc = 1 + .22 * Math.abs(Math.sin(now / 260)); }
    h.style.left = x + 'px'; h.style.top = y + 'px'; h.style.opacity = o; h.style.scale = sc;
  }
  $('lbTu').onclick = open;
  return { open, begin, next, leave, bot, world, aim, frame, get on() { return on; }, get st() { return { step, n: steps.length, got, busy, free, act: on && act(), touch, name: cur() && cur().k }; }, T };
})();
