// ---------- 받는 중 % 와 함께 준비 (시안 110 가나, 2026-12-28 사용자) ----------
// 첫 화면의 % 막대는 index.html의 Boot. 여기는 모드마다 필요한 모델만 받기(Load), 모두 준비될 때까지 기다리는 화면(Gate), 모드가 바뀌면 그림 메모리 비우기(Load.flush)
// 새 모델을 만들면 NEED에 넣어야 시작 전에 받는다. 빠뜨려도 게임은 되지만 싸우는 중에 늦게 나온다. 크기표 KB는 node tools/load-size.js 가 고친다. 시험은 node tools/load-play.js
const Load = (() => {
  const T = window.THREE, R = {}, ALL = [], URLS = new Map();   // ALL: 받은 일 모두, URLS: 주소마다 마지막 일 (둘이 한 파일을 쓰기도 한다)
  const KB = {'boss/arena-ice.glb':378, 'boss/arena-volc.glb':435, 'boss/crum.glb':106, 'boss/cub.glb':231, 'boss/floor-ice.webp':123, 'boss/floor-volc.webp':82, 'boss/ice-color.webp':216, 'boss/ice-glow.webp':187, 'boss/lava.webp':26, 'boss/marks.webp':28, 'boss/princess.glb':63, 'boss/rock-color.webp':147, 'boss/rock-glow.webp':92, 'boss/rock.glb':896, 'boss/runes.webp':104, 'boss/tide-color.webp':76, 'boss/tide-glow.webp':34, 'boss/tide.glb':123, 'boss/wall-color.webp':77, 'boss/wall-glow.webp':37, 'boss/wall.glb':51, 'dragon/abyss-color.webp':191, 'dragon/abyss-glow.webp':14, 'dragon/abyss.glb':632, 'dragon/fire-color.webp':223, 'dragon/fire-glow.webp':20, 'dragon/fire.glb':651, 'fx/dispel.glb':94, 'hero/hunter.glb':531, 'hero/lion.glb':561, 'hero/moves.glb':390, 'hero/nea.glb':741, 'hero/ori.glb':635, 'hero/star.glb':761, 'hero/tor.glb':853, 'map/arena.glb':802, 'map/canyon.glb':765, 'map/dark.glb':1758, 'map/floor-dark.webp':194, 'map/floor-lake.webp':164, 'map/floor-lane.webp':363, 'map/floor-star.webp':179, 'map/floor-wave.webp':428, 'map/lairs.glb':679, 'map/lake.glb':1015, 'map/lane.glb':866, 'map/star.glb':979, 'map/wave.glb':1074, 'mon/a.glb':167, 'mon/Boss.glb':676, 'mon/box.glb':792, 'mon/c.glb':162, 'mon/cham.glb':211, 'mon/crow.glb':654, 'mon/D.glb':417, 'mon/dok.glb':919, 'mon/drum.glb':218, 'mon/e.glb':579, 'mon/egg.glb':25, 'mon/F.glb':221, 'mon/G.glb':231, 'mon/ghost.glb':589, 'mon/H.glb':82, 'mon/hydra.glb':826, 'mon/j.glb':118, 'mon/jelly.glb':118, 'mon/jes.glb':808, 'mon/jfish.glb':238, 'mon/K.glb':492, 'mon/lord1.glb':646, 'mon/lord2.glb':647, 'mon/lord3.glb':691, 'mon/lord4.glb':651, 'mon/mam.glb':921, 'mon/minb.glb':76, 'mon/minm.glb':74, 'mon/minr.glb':77, 'mon/mirror.glb':735, 'mon/mole.glb':780, 'mon/o.glb':111, 'mon/oct.glb':892, 'mon/P.glb':214, 'mon/q.glb':196, 'mon/queen.glb':748, 'mon/rhino.glb':615, 'mon/rhino2.glb':280, 'mon/S.glb':223, 'mon/snail.glb':200, 'mon/spider.glb':792, 'mon/spiderling.glb':204, 'mon/T.glb':153, 'mon/toad.glb':205, 'mon/u.glb':146, 'mon/v.glb':126, 'mon/W.glb':216, 'mon/X.glb':150, 'mon/y.glb':142, 'mon/z.glb':170, 'set/avatar.glb':545, 'set/b-bastion.glb':165, 'set/b-gate.glb':139, 'set/b-lair1.glb':54, 'set/b-lair2.glb':59, 'set/b-lair3.glb':56, 'set/b-lair4.glb':53, 'set/b-shop.glb':151, 'set/b-tower.glb':203, 'set/bear.glb':543, 'set/floor-a.webp':64, 'set/floor-b.webp':66, 'set/hawk.glb':578, 'set/item-lane2.glb':143, 'set/item-wave.glb':431, 'set/item-wave2.glb':505, 'set/items.glb':129, 'set/lens.glb':57, 'set/leopard.glb':538, 'set/morph.glb':225, 'set/morph2.glb':258, 'set/nest.glb':144, 'set/rift.glb':147, 'set/shop.glb':135, 'set/sumfuse.glb':136, 'set/tower-lane.glb':100, 'set/tower-up.glb':127, 'set/tower-wave.glb':181};   // models/ 아래 파일의 크기 (KB, 막대의 비율)
  let cur = null, set = [];
  const mine = u => typeof u === 'string' && u.startsWith('models/'), wait = ms => new Promise(ok => setTimeout(ok, ms));
  function item(u) { const i = { u, kb: KB[u.slice(7).split('?')[0]] || 100, got: 0, end: 0, bad: 0, again: null, quit: null, keep: !!cur }; ALL.push(i); URLS.set(u, i); if (cur) cur.push(i); return i; }
  // 파일 하나: 받은 양을 세고, 15초 동안 아무것도 안 오면 끊고 다시 받는다
  async function once(i) {
    const c = new AbortController(); let tm = 0; const alive = () => { clearTimeout(tm); tm = setTimeout(() => c.abort(), 15000); }; alive(); i.got = 0;
    try {
      const r = await fetch(i.u, { signal: c.signal }); if (!r.ok) throw new Error(r.status + ' ' + i.u);
      if (!r.body || !r.body.getReader) return await r.arrayBuffer();
      const L = [], rd = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); L.push(value); n += value.length; i.got = n / 1024; }
      const a = new Uint8Array(n); let k = 0; for (const v of L) { a.set(v, k); k += v.length; } return a.buffer;
    } finally { clearTimeout(tm); }
  }
  async function pull(i) {
    for (;;) {
      let er; for (let n = 0; n < 3; n++) { if (n) await wait(n * 900); try { return await once(i); } catch (e) { er = e; } }
      if (!i.keep) throw er;
      await new Promise((ok, no) => { i.again = ok; i.quit = () => no(er); i.bad = 1; }); i.bad = 0;   // 시작 전에 필요한 파일: "이어서 받기"를 기다린다
    }
  }
  const all = f => { for (const i of ALL) if (i.bad) i[f](); };
  if (T && window.GLTF) {   // models/ 를 받는 도구 셋의 받는 부분만 바꾼다. 부르는 쪽(monsters.js·map89.js 등)은 그대로
    const F = T.FileLoader.prototype, IM = T.ImageLoader.prototype, GL = GLTF.GLTFLoader.prototype, f0 = F.load, i0 = IM.load, g0 = GL.load;
    F.load = function (u, ok, pr, no) { if (!mine(u) || this.responseType !== 'arraybuffer') return f0.call(this, u, ok, pr, no); pull(item(u)).then(ok, e => no && no(e)); };
    GL.load = function (u, ok, pr, no) { let i = null; const end = () => { if (i) i.end = 1; }; g0.call(this, u, g => { try { ok(g); } finally { end(); } }, pr, e => { end(); no && no(e); }); if (mine(u)) i = URLS.get(u); };
    IM.load = function (u, ok, pr, no) {
      if (!mine(u)) return i0.call(this, u, ok, pr, no); const i = item(u), bad = e => { i.end = 1; no && no(e); };
      pull(i).then(a => { const b = URL.createObjectURL(new Blob([a], { type: /\.webp/.test(u) ? 'image/webp' : '' })); i0.call(this, b, m => { URL.revokeObjectURL(b); try { ok && ok(m); } finally { i.end = 1; } }, undefined, e => { URL.revokeObjectURL(b); bad(e); }); }, bad);
    };
    addEventListener('online', () => all('again'));
  }
  // 모드마다 시작 전에 받을 것 [이름, 받는 함수]. 받는 함수는 여러 번 불러도 한 번만 받는다
  function NEED(mode, heroes) {
    const L = [['heroes', () => heroNeed('')], ...heroes.map(h => ['h:' + h, () => heroNeed(h)]), ['mon', () => mkToonMon.need('')], ['items', () => { Set104.load('items'); Lens.load(); MorphE.load(Game.s); }]], add = (n, f) => L.push([n, f]);
    if (mode === 'boss') { if (ICEB) add('ice', () => IceFx.load()); else { add('lion', () => Lion.load()); add('volc', () => BossMap.load()); } add('b71', () => Boss71.load()); return L; }
    add('map:' + mapKey(mode), () => needMap(mapKey(mode))); if (mode === 'arena') return L;
    add('mon:' + mode, () => mkToonMon.need(mode || 'lane'));
    if (mode === 'wave') { add('tw', () => { Set104.load('tower-wave'); Set104.load('tower-up'); }); add('bag', () => ItemE.load && ItemE.load()); if (!WMAP) add('hydra', () => HydraE.load()); if (WMAP) add('nest', () => Set104.load('nest')); }
    else { add('tl', () => Set104.load('tower-lane')); add('shop', () => ShopE.load && ShopE.load()); }
    return L;
  }
  function want(mode, heroes) {
    if (!rd) return; set = [];
    for (const [n, f] of NEED(mode || '', heroes || [])) { cur = R[n] || (R[n] = []); try { f(); } catch (e) { console.warn('받기 목록', n, e); } finally { set.push(cur); cur = null; } }
    all('again');
  }
  const items = () => set.flat(), left = () => items().filter(i => !i.end);
  const pct = () => { let a = 0, b = 0; for (const i of items()) { a += i.kb; b += i.kb * (i.end ? 1 : Math.min(.97, i.got / i.kb)); } return a ? b / a : 1; };
  // 그림 메모리 비우기: 그래픽 카드에 올린 모양과 그림을 모두 내린다. 아직 쓰는 것은 다음에 그릴 때 three.js가 스스로 다시 올린다
  const up = new Set(); let lim = 3000;
  if (T && window.WeakRef) {
    const P = T.EventDispatcher.prototype, a0 = P.addEventListener;
    P.addEventListener = function (t, f) { if (t === 'dispose' && (this.isBufferGeometry || this.isTexture && !this.isRenderTargetTexture && !this.isDepthTexture)) { up.add(new WeakRef(this)); if (up.size > lim) { for (const r of up) if (!r.deref()) up.delete(r); lim = Math.max(3000, up.size * 2); } } return a0.call(this, t, f); };
  }
  function flush() { const L = [...up]; up.clear(); for (const r of L) { const o = r.deref(); if (o) o.dispose(); } }
  return { want, pct, ready: () => !left().length, bad: () => left().some(i => i.bad), again: () => all('again'), quit: () => all('quit'), flush, left: () => left().map(i => i.u) };
})();

// 함께 준비: 판을 만들고(enterGame) 모두 다 받을 때까지 규칙을 멈추고 저마다 몇 %인지 보여 준다. 방장이 모두 100%인 것을 보고 시작하고, 손님은 시작(go)이나 첫 상태를 받으면 시작한다
// 통신: 손님 → 방장 { t: 'ld', v: 0~100 }, 방장 → 모두 { t: 'lds', l: [영웅마다 0~100], go: 1 (시작할 때만) } (0.25초마다, 연결이 살아 있다는 표시도 겸한다)
const Gate = (() => {
  const box = document.createElement('div'); box.id = 'gate'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '준비 중'); document.body.append(box);
  const CAP = 60000, MODE = { '': 'lane', arena: 'arena', wave: 'wave', boss: 'boss' }, num = v => Math.max(0, Math.min(100, Math.floor(+v) || 0));
  let on = false, pc = [], row = [], hi = 0, sent = 0, look = 0, okAt = 0, tries = 0, last = '', cbs = [], tm = 0, seen = '', drawn = 0, rdyAt = 0; const SEEN = new Set();   // SEEN: 한 번 그려 본 모드와 영웅, drawn: 다 받은 뒤 그려 본 장 수
  // 다 받은 뒤 화면 뒤에서 네 장을 먼저 그려 본다: 처음 그릴 때 그래픽 카드가 준비하느라 1초쯤 멈추는 것을 싸움 시작 전에 끝낸다. 화면이 꺼져 있어 못 그리면 5초만 기다린다
  const fit = now => { if (!Load.ready()) { rdyAt = drawn = 0; return false; } rdyAt = rdyAt || now; return drawn > 3 || now - rdyAt > 5000; };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const top = v => document.body.classList.toggle('gtOn', v);   // 끊김 안내(#banner)를 준비 화면 위에 보이게
  function open() {
    const s = Game.s, mode = s.mode || '', key = mode + mapNo(mode); drop();
    if (last && last !== key) Load.flush(); last = key;
    const n = heroN(s), bot = Game.role === 'bot', H = Game.heroes.slice(0, n); Load.want(mode, H); seen = key + H.join(); drawn = rdyAt = 0;
    if (MySk.on === 'demo' || bot && Load.ready() && SEEN.has(seen)) return;   // 스킬 만들기의 미리 보기는 뒤에서 받는다
    on = true; hi = sent = look = okAt = tries = 0; pc = H.map((_, i) => i !== Game.me && (bot || Game.role === 'host' && !Game.seats.some(q => q.i === i)) ? 100 : 0); row = [];
    draw(s, mode, n); clearTimeout(tm); box.className = Load.ready() ? 'soon' : ''; box.hidden = false; top(true); step(s);
  }
  function card(i) {
    const c = el('div', 'gt-c ' + (i === Game.me ? 'me' : mySide(i) || coMode(Game.s.mode) ? 'al' : 'foe')), f = el('span', 'gt-f'), im = el('img'), F = LB_HERO[Game.heroes[i]].face, m = el('div', 'gt-m'), b = el('div', 'ld-bar'), u = el('u'), e = el('em');
    im.src = heroImg(Game.heroes[i]); im.alt = ''; im.style.cssText = 'left:' + F[0] + '%;top:' + F[1] + '%;height:' + F[2] + '%'; f.append(im); b.append(u); m.append(el('b', '', nameOf(i)), b); c.append(f, m, e); row[i] = { u, e, v: -1 }; return c;
  }
  function draw(s, mode, n) {
    const M = { ...LB_MODES.find(x => x.id === MODE[mode]), ...(Stage.now(mode) || {}) }, vs = !coMode(mode), h = el('h2', '', M.n), L = el('div', 'gt-l' + (vs ? ' vs' : '')), x = el('button', 'gt-x', '✕'), I = [...Array(n).keys()];
    h.append(el('small', '', vs ? n > 2 ? '2대2' : '1대1' : ['', '혼자', '둘', '셋', '네 명'][n])); const bg = new Image(); bg.fetchPriority = 'high'; const bu = new URL(bgSrc(M), location.href); box.style.removeProperty('--gbg'); bg.onload = () => box.style.setProperty('--gbg', 'url(' + bu + ')'); bg.src = bu; x.setAttribute('aria-label', '나가기'); x.onclick = () => $('btnGiveUp').click();
    if (vs) { const a = el('div', 'gt-s'), b = el('div', 'gt-s'); I.sort((p, q) => (q === Game.me) - (p === Game.me)).forEach(i => (mySide(i) ? a : b).append(card(i))); L.append(b, el('strong', '', 'VS'), a); } else L.append(...I.map(card));
    box.replaceChildren(h, L, el('p', '', Game.role === 'bot' ? '다 받으면 바로 시작해요' : '모두 준비되면 함께 시작해요'), x);
  }
  function paint() { row.forEach((r, i) => { const v = pc[i]; if (!r || r.v === v) return; r.v = v; r.u.style.width = 'calc((100% - 6px)*' + v / 100 + ')'; r.e.textContent = v >= 100 ? '준비' : v + '%'; r.e.className = v >= 100 ? 'ok' : ''; }); }
  function fail() {   // 파일을 못 받음: 이어서 받기. 다시 해도 안 되면 간단한 모습으로 시작할 수도 있다
    if (box.querySelector('.ld-cut')) return; const c = el('div', 'ld-cut'), d = el('div'), b = el('button', '', '이어서 받기'); b.onclick = () => { tries++; c.remove(); Load.again(); };
    d.append(el('b', '', '인터넷이 끊겼어요'), '받은 데까지는 그대로 있어요.', b); if (tries) { const q = el('button', 'g', '그냥 시작하기'); q.onclick = () => { c.remove(); Load.quit(); }; d.append(q); } c.append(d); box.append(c);
  }
  // 규칙 한 칸마다 (input.js의 tick). 다 되면 close
  function step(s) {
    const now = performance.now(); if (now - look < 90) return; look = now;
    const ok = fit(now); hi = Math.max(hi, Math.min(99, Math.floor(Load.pct() * 100))); pc[Game.me] = ok ? 100 : hi; if (Load.bad()) fail(); else box.querySelector('.ld-cut')?.remove();
    paint(); if (ok && !okAt) okAt = now; const tell = now - sent > 250; if (tell) sent = now;
    if (Game.role === 'bot') { if (ok) close(); }
    else if (Game.role === 'guest') { if (tell) Net.send({ t: 'ld', v: pc[Game.me] }); }
    else { if (tell) Net.send({ t: 'lds', l: pc }); if (ok && (now - okAt > CAP || Game.seats.every(q => q.left || q.lost || pc[q.i] >= 100))) { Net.send({ t: 'lds', l: pc, go: 1 }); close(); } }
  }
  function got(i, v) { if (on && pc[i] !== undefined) pc[i] = num(v); }
  function lds(l, go) { if (on && Array.isArray(l)) pc = pc.map((v, i) => i === Game.me ? v : num(l[i])); if (go) close(); }
  function close() { if (!on) return; on = false; SEEN.add(seen); top(false); const L = cbs; cbs = []; Game.skPress = Game.skBuf = Game.baseBuf = -1; Game.keys = {}; box.className = 'off'; tm = setTimeout(() => { box.hidden = true; }, 220); for (const f of L) f(); }
  function drop() { on = false; top(false); cbs = []; clearTimeout(tm); box.hidden = true; }
  return { open, step, close, frame() { if (on && Load.ready()) drawn++; }, drop, got, lds, then(f) { if (on) cbs.push(f); else f(); }, get on() { return on; }, get pc() { return pc.slice(); } };
})();
