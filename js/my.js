// 내가 만드는 스킬 (시안 82 나 "차례대로 만들기", 2026-12-25 사용자): 저장 세 칸 · 모양 → 끝 효과 → 점수 → 이름 네 장 · 뒤에서 영웅이 바로 쏘는 자리 · 쏴 보기 · 라운드 시작에 상대의 스킬 알리기
// 규칙과 수치는 rules.js의 "내가 만드는 스킬"(mySet·myRead·myTake)과 CFG.my. 불리는 곳: input.js tick(bot·world), ui.js frame, lobby.js(로비 단추·스킬 책), game.js(hello·start). 저장은 이 기기에만(sfa-my)
const MySk = (() => {
  const KEY = 'sfa-my', DEMO = 'myB1';   // DEMO: 만드는 동안 잠깐 쓰는 번호. 친구 방에서 함께 고르는 중에도 만들 수 있다 (아래 room)
  let SV = [null, null, null]; try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(v)) SV = [0, 1, 2].map(i => Array.isArray(v[i]) ? myRead(v[i][0], v[i][1], 1) : null); } catch (e) {}
  const reg = () => MY_ID.forEach((id, i) => mySet(id, SV[i] || null));
  function store() { try { localStorage.setItem(KEY, JSON.stringify(SV.map(m => m && [myCode(m), m.n]))); } catch (e) {} reg(); dropMy(); }
  reg();
  const el = (id, cls) => { const e = document.createElement('div'); e.id = id; e.className = 'my ' + (cls || ''); e.hidden = true; document.body.append(e); return e; };
  const HM = el('myH'), M = el('myM'), B = el('myB'), E = el('myE'), R = el('myR');
  const cp = m => ({ ...m, p: { ...m.p } }), nw = () => ({ s: 'back', e: 'pull', p: { pw: 0, sz: 0, cd: 0, rg: 0 }, c: MY_C[3], n: '' });
  const eic = e => icon(e === 'slow' ? 'freeze' : MY_E[e][0]);
  const ic = m => `<span class="my-i" style="--c:${m.c}">${icon(MY_S[m.s].b)}<u style="background:${FU[m.e].c}">${eic(m.e)}</u></span>`;
  const sub = m => MY_S[m.s].n + ' + ' + FU[m.e].n;
  // on: '' · 'demo' 뒤에서 저절로 쏘기 · 'play' 내가 쏘기. back: 다 하면 돌아갈 곳 ('' 로비 · 스킬 책의 시작 종류)
  let m = nw(), slot = 0, step = 0, on = '', back = '', load0 = null, tabs = ['', ''], home = [], walk = 0, p0 = 0, dir = 1, t = 0, vw = '';

  // ---- 친구 방 안에서 만들기 (2026-12-28 사용자) ----
  // busy: 방에 있는 채로 만드는 중. held: 뒤에서 쏘는 동안(Game이 혼자 연습 판) 맡아 둔 방의 상태. 그동안 온 소식은 room()이 방의 상태로 바꿔 놓고 처리한 뒤 되돌린다
  const RK = ['role', 'me', 'code', 'load', 'load1', 'heroes', 'ph', 'rl', 'rme', 'room', 's'], grab = () => Object.fromEntries(RK.map(k => [k, Game[k]])); let busy = 0, held = null;
  const off3 = () => { for (const id of ['pickRoom', 'waitRoom']) $(id).hidden = true; };
  function drop() { busy = 0; held = null; if (on) { on = ''; vw = ''; cam.clearViewOffset(); document.body.classList.remove('myOn', 'myDemo'); if (!Game.s || Game.role === 'bot') mySet(DEMO, null); load0 = null; } for (const q of [HM, M, B, E]) q.hidden = true; }   // 방이 닫혔거나 판이 시작됐다: 만들던 것을 치운다
  function room(f) {
    if (!busy) return f();
    if (!held) { f(); if (busy) Game.s || !Game.role ? drop() : off3(); return; }
    const now = grab(); Object.assign(Game, held); try { f(); } finally { if (busy && held) { if (Game.s || !Game.role) drop(); else { held = grab(); Object.assign(Game, now); off3(); } } }
  }
  // ---- 저장 칸 ----
  function drawHome() {
    HM.innerHTML = `<div class="w"><div class="st"><span>융합 스킬 만들기</span><button class="x" data-x="1" aria-label="닫기">✕</button></div><p>모양과 끝 효과를 고르고 점수 ${CFG.my.pt}점을 나눠요. 아레나와 보스전 스킬 책의 "융합"에서 골라 한 칸에 넣어요. 친구에게는 저절로 전해지고, 아레나 상대는 경기가 끝나면 무슨 스킬인지 알게 돼요.</p>
    <div class="o">${SV.map((x, i) => x ? `<button data-v="${i}">${ic(x)}<div><b>${myName(x)}</b><span>${sub(x)}</span></div></button>` : `<button data-v="${i}" class="em"><i>+</i><div><b>새로 만들기</b><span>${i + 1}번 칸이 비었어요</span></div></button>`).join('')}</div>
    </div>`; HM.hidden = false;
  }
  function open(from) { if (Lobby.noGame) return; back = from || ''; busy = Game.ph && Game.role && /^(host|join)/.test(back) ? 1 : 0; if (busy && Game.load) { Game.load = null; pickSay(); } $('pickRoom').hidden = true; openSheet(''); drawHome(); }
  function shut() { HM.hidden = true; if (busy) { busy = 0; if (!Game.ph) { roomBackIn(); return; } } if (back) openPick(back); else { $('lobby').hidden = false; drawLobby(); } }
  HM.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; snd('btn');
    if (d.x) shut(); else if (d.v) { slot = +d.v; if (SV[slot]) { m = cp(SV[slot]); HM.hidden = true; card(); } else edit(nw()); }
  };
  // ---- 차례대로 네 장 ----
  const STEP = ['어떤 모양으로 쏠까요?', '맞으면 어떻게 될까요?', '점수를 나눠 주세요', '이름과 색을 정해요'];
  const pct = (k, s) => s + Math.round(CFG.my.k[k] * 100) + '%', WHAT = { pw: () => '피해 ' + pct('pw', '+'), sz: () => '범위 ' + pct('sz', '+'), cd: () => '쿨타임 ' + pct('cd', '-'), rg: () => '닿는 거리 ' + pct('rg', '+') };
  const nums = x => { const v = { ...SK[MY_S[x.s].b], ...myNum(x) }, far = x.s === 'dash' ? v.v * v.t : v.len || v.rng; return `<div class="sum"><b>${sub(x)}</b> · ${myFx(x)}<div><span>피해 ${NH(v.d)}${{ back: ' × 2번', three: ' × 3발', tri: ' × 3발', stab: ' × 3번', spin: ' (0.5초마다)', rain: ' (0.5초마다)', cloud: ' (1초마다)' }[x.s] || ''}</span><span>쿨타임 ${v.cd}초</span><span>${x.s === 'tri3' ? '크기 놓는 대로' : (x.s === 'wave' || x.s === 'spin' ? '둘레 ' : '거리 ') + (far / 40).toFixed(1) + '칸'}</span><span>마나 ${NM(v.mana)}</span></div></div>`; };
  const inTab = (T, k) => Object.keys(T).find(t => T[t].split(' ').includes(k));
  const tabBar = (i, T, k) => { if (!tabs[i]) tabs[i] = inTab(T, k); return `<div class="tb" role="tablist">${Object.keys(T).map(t => `<button data-g="${t}" role="tab" aria-selected="${t === tabs[i]}">${t}${T[t].split(' ').includes(k) ? '<i></i>' : ''}</button>`).join('')}</div>`; };
  const PAGE = [
    () => tabBar(0, MY_ST, m.s) + `<div class="g">${MY_ST[tabs[0]].split(' ').map(k => [k, MY_S[k]]).map(([k, S]) => `<button data-s="${k}" aria-pressed="${m.s === k}">${icon(S.b)}<div>${S.n}<small>${S.t}</small></div></button>`).join('')}</div>`,
    () => tabBar(1, MY_ET, m.e) + `<div class="g">${MY_ET[tabs[1]].split(' ').map(k => { const no = myNo(m.s, k); return `<button data-e="${k}" aria-pressed="${m.e === k}"${no ? ' disabled' : ''} style="color:${FU[k].c}">${eic(k)}<div>${FU[k].n}<small>${no || fuT(k)}</small></div>${no ? '' : `<em>${CFG.my.e[k]}점</em>`}</button>`; }).join('')}</div>`,
    () => `<h3>남은 점수 <b class="lf">${myLeft(m)}</b><button class="au" data-a="1"${myLeft(m) ? '' : ' disabled'}>추천</button></h3><div class="pt">${MY_KEYS.map(k => `<div>${MY_KN[k]}<small>${WHAT[k]()}</small></div>` + (myCan(m, k) ? `<button data-d="${k}" aria-label="${MY_KN[k]} 빼기"${m.p[k] ? '' : ' disabled'}>−</button><div class="ds" role="img" aria-label="${MY_KN[k]} ${m.p[k]}점">${Array.from({ length: CFG.my.max }, (_, i) => `<i class="${i < m.p[k] ? 'f' : ''}"></i>`).join('')}</div><button data-u="${k}" aria-label="${MY_KN[k]} 넣기"${m.p[k] < CFG.my.max && myLeft(m) > 0 ? '' : ' disabled'}>+</button>` : `<div class="no">${MY_S[m.s].no}</div>`)).join('')}</div>`,
    () => `<div class="hd">${ic(m)}<div class="nb"><input id="myN" maxlength="8" value="${myTxt(myName(m))}" aria-label="스킬 이름 (8글자까지)" autocomplete="off"><button data-n="1">이름 추천</button></div></div><div class="cl">${MY_C.map((c, i) => `<button data-c="${c}" aria-label="색 ${i + 1}" aria-pressed="${m.c === c}" style="--c:${c}"><i></i></button>`).join('')}</div>`
  ];
  function draw() {
    const o = M.querySelector('.bd'), top = o && M.dataset.k === String(step) ? o.scrollTop : 0; M.dataset.k = step;
    M.innerHTML = `<div class="st"><span>${STEP[step]}</span>${STEP.map((_, i) => `<i class="${i <= step ? 'f' : ''}"></i>`).join('')}</div><div class="bd">${PAGE[step]()}</div>${step > 1 ? nums(m) : ''}<div class="ft"><button data-b="1">${step ? '이전' : '그만두기'}</button><button class="go" data-t="1">${step < 3 ? '다음' : '다 됐어요'}</button></div>`;
    M.hidden = false; M.querySelector('.bd').scrollTop = top;
  }
  function put() { myFix(m); mySet(DEMO, m); if (on === 'demo') { Game.s.p[0].sk[0] = newSlot(DEMO); t = 0; } }
  function edit(x) { m = cp(x); if (MY_S[m.s].w.some(w => m.n === myTxt(MY_E[m.e][1] + ' ' + w))) m.n = ''; step = 0; tabs = ['', '']; for (const q of [HM, E, B]) q.hidden = true; start('demo'); draw(); }
  M.addEventListener('input', e => { if (e.target.id === 'myN') m.n = myTxt(e.target.value); });
  for (const q of [HM, M]) q.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.id === 'myN' && !e.isComposing) e.target.blur(); });   // 이름을 쓰는 글자가 스킬 키로 안 가게
  M.onclick = e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset; snd('btn');
    if (d.g) { tabs[step] = d.g; M.dataset.k = ''; return draw(); }
    if (d.s) m.s = d.s; else if (d.e) m.e = d.e; else if (d.u) m.p[d.u]++; else if (d.d) m.p[d.d]--; else if (d.a) myAuto(m); else if (d.c) m.c = d.c;
    else if (d.n) { const L = MY_S[m.s].w.map(w => MY_E[m.e][1] + ' ' + w).filter(q => q.length <= 8); m.n = L.find(q => q !== $('myN').value) || L[0]; }
    else if (d.b) { if (!step) { stop(); return drawHome(); } step--; }
    else if (d.t) { if (step < 2) tabs[1] = ''; if (step === 3) { m.n = myTxt(myName(m)); SV[slot] = cp(m); store(); M.hidden = true; stop(); return card(1); } step++; if (step === 2 && !MY_KEYS.some(k => m.p[k])) myAuto(m); }   // 점수 장을 처음 열면 추천대로 채워 둔다
    put(); draw();
  };
  // ---- 만든 스킬 카드 ----
  function card(done) {
    const left = myLeft(m); E.innerHTML = `<div class="s"><h3>${done ? '완성했어요!' : slot + 1 + '번 칸'}</h3><div class="r">${ic(m)}<div><b>${myName(m)}</b></div></div>${nums(m)}${left ? `<p>점수가 ${left}점 남았어요. 고치기에서 더 넣을 수 있어요.</p>` : ''}<div class="cs"><button data-k="del">비우기</button><button data-k="edit">고치기</button><button data-k="play">쏴 보기</button></div><div class="cs"><button class="go" data-k="ok">좋아요</button></div></div>`; E.hidden = false;
  }
  E.onclick = e => {
    const b = e.target.closest('button'), k = b ? b.dataset.k : ''; if (!k) return; snd('btn');
    if (k === 'del' && !b.classList.contains('cf')) { b.classList.add('cf'); b.textContent = '정말 비울까요?'; return; }
    E.hidden = true; if (k === 'del') { SV[slot] = null; store(); } if (k === 'edit') edit(m); else if (k === 'play') { mySet(DEMO, m); start('play'); } else drawHome();
  };
  // ---- 뒤에서 쏘는 자리 ----
  const AT = { ball: 210, tri: 150, back: 200, cut: 80, line: 190, drop: 220, dash: 150, wave: 80, three: 200, homing: 220, burst: 190, orb: 190, rock: 180, stab: 85, spin: 75, kick: 150, jump: 230, pil: 190, tide: 190, twist: 190, rain: 200, cloud: 190, loon: 190, tri3: 150 };
  const LS = { orb: 3.6, spin: 3.6, rain: 4.4, cloud: 5, tri3: 4, tide: 3.2 }, LE = { minion: 5.2, fire: 4.4, weak: 3.4, psn: 5, seal: 4.2, rev: 3, lift: 3.2, bomb: 4, echo: 3.2, hide: 4.4, post: 4.4, load: 2.6, dark: 3.4 };   // 상대와의 거리
  function start(kind) {
    if (busy && !held) held = grab(); if (!load0) load0 = [Game.load, Game.load1]; loadBotCfg(); supSet(''); hideBanner(); mySet(DEMO, m);
    Game.heroes = [Game.myHero, otherHero(Game.myHero)]; Game.role = 'bot'; Game.me = 0; Game.code = ''; Game.load = Game.load1 = ['mbolt', 'roll'];
    const s = Game.s = newState('', Game.load, Game.load1, Game.heroes); Game.botT = 0; s.cp = []; s.next = 1e9; s.lit = 1; s.p[0].sk = kind === 'play' ? [newSlot(DEMO), newSlot('roll')] : [newSlot(DEMO)]; on = kind; enterGame(); t = 0;
    document.body.classList.toggle('myDemo', kind === 'demo'); document.body.classList.add('myOn');
    for (const ty of ['m', 'm', 'r']) s.m.push({ id: s.nid++, tm: 1, ty, x: 0, y: 0, hp: 400, mhp: 400, dmg: 0, exp: 0, cd: 1e9, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
    p0 = 0; home = [s.p[1], ...s.m].map(o => ({ o, x: 0, y: 0, w: 0 })); place(); if (kind === 'play') bar(); else B.hidden = true;
  }
  function stop() { on = ''; vw = ''; cam.clearViewOffset(); document.body.classList.remove('myOn', 'myDemo'); M.hidden = B.hidden = true; mySet(DEMO, null); if (held) { const h = held; held = null; load0 = null; leaveGame(); Object.assign(Game, h); return; } if (load0) [Game.load, Game.load1] = load0; load0 = null; showLobby(); $('lobby').hidden = !!back; }
  function place() {
    const s = Game.s, p = s.p[0], demo = on === 'demo', a = demo ? AT[m.s] : 190, near = demo && a < 100, cx = W / 2 - 40, cy = H / 2, L = [[a / 2, 0], [a / 2 + (near ? 18 : 62), near ? 62 : -62], [a / 2 + (near ? 18 : 70), near ? -62 : 66], [a / 2 + 120, near ? 0 : 6]];
    Object.assign(p, { x: cx - a / 2, y: cy, fx: 1, fy: 0, kt: 0, dashT: 0, lock: 0, pend: null, mp: p.mmp, bar: 0, fuH: 0, hide: 0, spin: 0, ioN: 0, stN: 0, rev: 0, sil: 0, dk: 0 }); s.fo = []; s.fl = []; s.cq = []; s.tt = []; if (demo) p.hp = p.mhp * .6;
    home.forEach((h, k) => { const o = h.o; h.x = cx + L[k][0]; h.y = cy + L[k][1]; h.w = 0; Object.assign(o, { x: h.x, y: h.y, hp: o.mhp, kt: 0, stun: 0, slow: 0, burn: 0 }); if (o.ty) { if (!s.m.includes(o)) s.m.push(o); } else Object.assign(o, { root: 0, sil: 0, rev: 0, psn: 0, dk: 0, slow: 0, mp: o.mmp }); if (o.ty) o.psn = 0; }); s.p[1].fx = -1; s.p[1].fy = 0;
  }
  function bot() {   // 쏴 보기의 상대: 서 있거나 위아래로 걷는다 (input.js)
    const o = { mx: 0, my: 0 }, h = home[0], q = h.o; if (on === 'demo') return o;
    if (walk) { if (q.y > h.y + 95) dir = -1; if (q.y < h.y - 95) dir = 1; o.my = dir * .55; if (Math.abs(q.x - h.x) > 14) o.mx = Math.sign(h.x - q.x) * .5; }
    else if (h.w <= 0) { const d = Math.hypot(h.x - q.x, h.y - q.y); if (d > 10) { o.mx = (h.x - q.x) / d * .7; o.my = (h.y - q.y) / d * .7; } }
    return o;
  }
  // 한 번 더 눌러야 하는 모양: 느린 구슬(그 자리로) · 돌기(멈추기) · 점 세 개(걸어가 놓기) · 풍선(기본 공격으로 터뜨리기)
  function extra(s, p, n, ev) {
    const again = () => { p.sk[0].cd = 0; const q = { mx: 0, my: 0, sk: 0, ax: AT[m.s], ay: 0 }; stepMove(p, q, DT); useSkill(s, 0, q, ev); }, go = (x, y) => { const d = Math.hypot(x - p.x, y - p.y), v = Math.min(d, 12); if (d > 1) stepMove(p, { mx: (x - p.x) / d * Math.min(1, v / 6), my: (y - p.y) / d * Math.min(1, v / 6) }, DT * 2); };
    if (m.s === 'orb' && n === 62 && p.ioN > 0) again();
    if (m.s === 'spin' && n === 74 && p.spin) again();
    if (m.s === 'loon' && n === 34) { const F = s.fo.find(F => F.k === 'ball' && F.t > 0); if (F) shootBall(s, 0, F, ev); }
    if (m.s === 'tri3' && n > 14 && n <= 74) { const b = home[0], V = [[b.x + 40, b.y - 105], [b.x + 95, b.y + 90]]; if (n < 44) go(...V[0]); else if (n === 44) again(); else if (n < 74) go(...V[1]); else again(); }
  }
  function world(s, ev) {   // input.js tick이 stepWorld 대신 부른다
    const p = s.p[0], b = s.p[1]; s.next = 1e9; for (const q of s.t) { q.cd = 1e9; q.hp = q.mhp; } p.atk = on === 'play' && s.fo.some(F => F.k === 'ball' && F.t > 0) ? Math.min(p.atk, .05) : 1e9; b.atk = 1e9; if (b.hp < 1) b.hp = 1; if (s.time > 60) s.time = 1;
    if (on === 'demo') {   // 0.45초 뒤에 쏘고, 끝 효과까지 보여 준 다음 다시 자리로
      t += DT; const n = Math.round(t / DT); if (n === 1) { s.m = s.m.filter(x => !x.summon); s.pr = []; s.zn = []; s.cpr = []; s.fz = []; s.ac = []; p.sk[0].cd = 0; place(); }
      if (n === 14) { p.sk[0].cd = 0; const q = { mx: 0, my: 0, sk: 0, ax: AT[m.s], ay: 0 }; stepMove(p, q, DT); useSkill(s, 0, q, ev); }
      extra(s, p, n, ev); if (t > Math.max(2.9, LS[m.s] || 0, LE[m.e] || 0)) t = 0;
    }
    const was = home.map(h => [h.o.x, h.o.y]); stepWorld(s, ev);
    for (const q of s.p) { q.pk.q = []; q.pk.of = []; q.exp = 0; } if (on === 'play') { p.hp = Math.max(p.hp, p.mhp * .55); p.mp = p.mmp; if (walk && home[0].o.mp < 20) home[0].o.mp = home[0].o.mmp; for (const x of [...p.sk, ...p.bs]) x.cd = Math.min(x.cd, 1.6); }
    home.forEach((h, k) => {
      const o = h.o; if (o.ty) { if (!s.m.includes(o)) { o.hp = o.mhp; s.m.push(o); } if (!(o.kt > 0) && Math.hypot(o.x - was[k][0], o.y - was[k][1]) < 12) [o.x, o.y] = was[k]; }
      if (o.kt > 0 || o.stun > 0 || o.root > 0) h.w = 1.4; else h.w -= DT;
      if (on === 'play' && o.ty && h.w <= 0) { const d = Math.hypot(h.x - o.x, h.y - o.y), v = Math.min(d, 95 * DT * (o.slow > 0 ? 1 - o.slowK : 1)); if (d > 1) { o.x += (h.x - o.x) / d * v; o.y += (h.y - o.y) / d * v; } }
      if (o.hp < o.mhp * .35) o.hp = o.mhp;
    });
  }
  function bar() { B.hidden = false; B.innerHTML = `<div class="n">${myName(m)}<small>${sub(m)}</small></div><button data-k="walk">${walk ? '상대 세우기' : '상대 걷게'}</button>${m.e === 'dark' ? '<button data-k="feel">내가 맞아 보기</button>' : ''}<button data-k="edit">고치기</button><button data-k="ok">그만 쏘기</button>`; }
  B.onclick = e => { const b = e.target.closest('button'); if (!b) return; snd('btn'); const k = b.dataset.k; if (k === 'walk') { walk ^= 1; bar(); } else if (k === 'feel') feel(); else if (k === 'edit') edit(m); else { stop(); card(); } };

  // ---- 매 장면 (ui.js frame): 만드는 판에 안 가리게 화면을 밀고, 라운드가 시작할 때 상대의 스킬을 알린다 ----
  let said = '', off = 0;
  const feel = () => { if (Game.s) Game.s.p[0].dk = FU.dark.s; };
  // 정전: 맞은 사람 화면만 천천히 어두워졌다 밝아진다. 자기 둘레와 스킬 단추는 보인다 (깜박이지 않는다)
  const DK = document.createElement('div'); DK.id = 'dk84'; document.body.append(DK); let dkA = 0, dkT = 0;
  function dark(now) {
    const p = Game.s && Game.s.p[Game.me], on = p && p.dk > 0 && p.hp > 0, dt = Math.min(.05, (now - dkT) / 1000); dkT = now; if (!on && !dkA) return;
    dkA = p ? Math.max(0, Math.min(1, dkA + (on ? dt / .18 : -dt / .3))) : 0; document.body.classList.toggle('dk84', dkA > 0); DK.style.opacity = dkA;
    if (dkA) { const h = heroAt(Game.me), q = scr(X(h.x), 1, Z(h.y)), r = Math.min(innerWidth, innerHeight) * .15; DK.style.background = `radial-gradient(circle at ${q[0]}px ${q[1]}px,#05040c00 ${r}px,#05040cf5 ${r * 1.9}px)`; }
  }
  function frame(now) {
    dark(now);
    if (on === 'demo' && !M.hidden) { const v = cameraPortrait ? [0, Math.round(VH * .56 - (VH - M.offsetHeight) * .5)] : [Math.round(M.offsetWidth / 2 + VW * .07), Math.round(-VH * .02)], g = [VW, VH, ...v].join(); if (g !== vw) { vw = g; cam.setViewOffset(VW, VH, v[0], v[1], VW, VH); } }
    else if (vw) { vw = ''; cam.clearViewOffset(); }
    const s = Game.s; if (!s || s.mode !== 'arena' || s.over) { if (!R.hidden) R.hidden = true; said = ''; return; }
    const L = foeL(s, Game.me).map(j => s.p[j].sk.find(q => isMy(q.id))).filter(Boolean), k = s.rd + L.map(x => x.id).join();
    if (L.length && !s.gp && k !== said) { said = k; off = now + 5000; R.innerHTML = `<i class="q">?</i><div><small>${L.length > 1 ? '상대 두 명이' : '상대가'}</small><b>융합 스킬을 가져왔어요</b><span>무슨 스킬인지는 경기가 끝나면 알려 줘요</span></div>`; R.hidden = false; }   // 경기 중에는 있다는 것만 (2026-12-28 사용자)
    if (!R.hidden && (now > off || s.gp)) R.hidden = true;
  }
  // 결과 화면(friend.js): 이번 경기에 가져온 내 스킬을 모두에게 공개한다. 앞 라운드에 쓴 것은 p.usd에 남아 있다
  function reveal(s) {
    if (!myMd(s.mode)) return null; const box = el72('div', 'rs-my');
    for (const i of s.bo ? palsOf(s) : [...foeL(s, Game.me), ...s.p.map((_, j) => j).filter(j => j !== Game.me && same(s, j, Game.me))])
      for (const id of [...new Set([...(s.p[i].usd || []), ...s.p[i].sk.map(x => x.id)])].filter(isMy)) {
        const q = SK[id].my, d = el72('div'), w = el72('div'); d.innerHTML = ic(q); w.append(el72('small', '', (s.p.length > 2 ? nameOf(i) + '의' : s.bo ? '친구의' : '상대의') + ' 융합 스킬'), el72('b', '', SK[id].n), el72('span', '', MY_S[q.s].n + ' · ' + myFx(q))); d.append(w); box.append(d);
      }
    return box.childNodes.length ? box : null;
  }
  $('lbMy').onclick = () => open('');
  // 스킬 책과 버튼에 붙이는 것: 고른 색과 끝 효과 배지
  const css = id => isMy(id) ? ` style="--a:${SK[id].my.c};--b:${SK[id].my.c}"` : '', badge = id => isMy(id) ? `<i class="fu-b" style="background:${FU[SK[id].my.e].c}">${eic(SK[id].my.e)}</i>` : '';
  return { open, room, drop, reveal, css, badge, eic, bot, world, frame, reg, get on() { return on; }, get busy() { return busy; }, get sv() { return SV; }, pack: () => SV.map(x => x && [myCode(x), x.n]) };
})();
