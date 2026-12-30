// ---------- 스킬 버튼 배치 (시안 93) + 버튼 자리 바꾸기 (시안 92). 옮긴 자리는 세로와 가로를 따로, 그 기기에만 저장 (sfa-pad) ----------
// 칸 8개 (시안 102, v82): 0~2 윗줄, 3~5 아랫줄, 6 디스펠, 7 안티 (아레나는 6·7에 오라). 끌어 쓰는 스킬(카드의 am)은 왼쪽 네 칸(0·3·1·4)부터, 누르면 바로 나가는 스킬은 오른쪽(5·2)부터
// 스킬 번호(p.sk 순서)는 안 바꾸고 화면 자리와 글쇠만 정한다. 그래서 규칙과 통신은 그대로다. 싸우는 동안 한번 놓인 스킬은 자리가 안 바뀐다
// 자리 = [오른쪽 끝에서, 아래 끝에서] 버튼 가운데까지의 px
// 밖에서 부르는 것: PadE.sync(나) 매 장면(ui.js) · reset() 새 판(game.js) · plan·spare·book 스킬 책(lobby.js) · open() 설정 창
const PadE = (() => {
  const KEY = 'sfa-pad', SIZE = [44, 53, 60], DEF = NOKEY ? 53 : 44, GAP = 2, XB = 56, pad = $('pad'), mv = $('portraitMove'), probe = document.createElement('div'), css = document.createElement('style');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;inset:var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left)'; document.body.append(probe); document.head.append(css);
  let all = {}, ed = null; try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const upr = () => innerWidth <= innerHeight, area = () => { const r = probe.getBoundingClientRect(); return { W: r.width, H: r.height }; }, topOf = () => upr() ? 170 : 112;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), inb = ([x, y], d) => { const { W, H } = area(), m = d / 2 + 2; return [lim(x, m, W - m), lim(y, m, Math.max(m, H - topOf() - d / 2))]; };
  // 겹치지 않는 가장 가까운 자리
  function free(at, d, others, gap = d + GAP - .5) {
    const ok = q => others.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) >= gap), p0 = inb(at, d); if (ok(p0)) return p0;
    for (let r = 4; r < 900; r += 4) for (let a = 0; a < 32; a++) { const q = [at[0] + Math.cos(a / 16 * Math.PI) * r, at[1] + Math.sin(a / 16 * Math.PI) * r], c = inb(q, d); if (Math.hypot(c[0] - q[0], c[1] - q[1]) < 1 && ok(q)) return q; }
    return p0;
  }
  // ---- 스킬마다 칸과 글쇠 ----
  const CELL = { a: [0, 3, 1, 4, 2, 5], n: [5, 2, 4, 1, 3, 0] }, KEY6 = 'QWEASD';   // 붙는 순서. 둘이 서로 거꾸로라 여섯 개까지 겹치지 않는다. 글쇠는 칸 자리 그대로 (윗줄 QWE, 아랫줄 ASD)
  document.body.classList.toggle('noKey', NOKEY);   // 글쇠 글자는 컴퓨터에서만
  let at = [], sig = '';
  const kindOf = id => id && SK[id] ? aimed(id) ? 'a' : 'n' : '';
  function plan(ids, old = []) {   // 스킬 여섯 개까지 → 칸 c와 글쇠 q. old에 있던 같은 종류는 그 자리 그대로
    const now = ids.slice(0, 6).map(kindOf), L = now.map((t, k) => t && old[k] && old[k].t === t ? old[k] : null);
    now.forEach((t, k) => { if (!t) return; if (!L[k]) L[k] = { t, c: CELL[t].find(c => !L.some(o => o && o.c === c)) }; L[k].q = KEY6[L[k].c]; });   // 빈칸은 null 그대로 (스킬 책에서 뺀 칸)
    return L;
  }
  const spare = (L, n) => [0, 3, 1, 4, 2, 5].filter(c => !L.some(o => o && o.c === c)).slice(0, n);   // 스킬 책에서 빈칸을 보여 줄 칸
  function sync(v) {
    const ids = v.sk.slice(0, 6).map(x => x && x.id); if (v.mf > 0) for (const k of mfKeys(v)) ids[k] = ids[k] || 'sprint'; const g = ids.map(kindOf).join() + v.sk.length; if (g === sig) return; sig = g; at = plan(ids, at);
    for (const c of KEY6) delete KEYMAP['Key' + c];
    at.forEach((o, k) => { Game.slotSig[k] = ''; if (!o) return; KEYS[k] = o.q; KEYMAP['Key' + o.q] = k; $(SLOTS[k]).setAttribute('aria-keyshortcuts', o.q); }); lay();
  }
  const settle = (L, d) => L.reduce((o, q) => (o.push(free(q, d, o)), o), []);
  const enc = ([x, y]) => { const { W, H } = area(), l = x > W / 2, t = y > H * .62; return [+l, Math.round(l ? W - x : x), +t, Math.round(t ? H - y : y)]; };
  const dec = ([l, x, t, y]) => { const { W, H } = area(); return [l ? W - x : x, t ? H - y : y]; };
  // 처음 자리: 안티와 디스펠을 기준으로 줄을 맞춰 붙인다. 폰은 맨 아래 한 칸을 비운다 (2026-12-28 사용자)
  function preset(d) { const s = d + GAP, x = Math.max(d / 2 + 6, upr() ? 50 : 62), y = d / 2 + 13 + (NOKEY ? s : 0); return [0, 1, 2, 3, 4, 5].map(k => [x + s * (3 - k % 3), y + s * (k < 3 ? 1 : 0)]).concat([[x, y + s], [x, y], [x, y + s * 2]]); }
  const nine = (b, d) => b.length > 8 ? b : b.concat([free([b[6][0], b[6][1] + d + GAP], d, b)]);   // 아홉째 = 아이템 전환 버튼 (웨이브에서만 보임, item.js). 예전에 저장한 자리에는 디스펠 위로 붙인다
  const vis = P => Game.s && Game.s.mode === 'wave' ? P.b : P.b.slice(0, 8);
  const grow = (L, k, d) => settle(L.map(([l, x, t, y]) => dec([l, x * k, t, t ? y : y * k])), d);
  // 53으로 키우기 전(2026-12-26)에 옮겨 둔 자리는 모양 그대로 키운다. PC는 44 그대로
  function now() { const c = all[upr() ? 'p' : 'l']; if (c && Array.isArray(c.b) && (c.b.length === 8 || c.b.length === 9)) { if (SIZE.includes(c.d) && (c.v || !NOKEY)) return { d: c.d, b: nine(settle(c.b.map(dec), c.d), c.d) }; const d = c.d < 53 ? DEF : 60; return { d, b: nine(grow(c.b, d / c.d, d), d) }; } return { d: DEF, b: settle(preset(DEF), DEF) }; }
  // 버튼이 옮겨 오면 레벨업 카드, 취소 버튼, 이동 표시가 비켜 준다
  function others(P) {
    const { W, H } = area(), D = P.d, side = P.b.slice(0, 6).filter(q => q[0] > W / 2).length > 3, hit = (x0, x1, y0, y1) => vis(P).some(([x, y]) => x + D / 2 > x0 && x - D / 2 < x1 && y + D / 2 > y0 && y - D / 2 < y1);
    const x = free([side ? W - 44 : 44, 240], XB, vis(P), (D + XB) / 2 + 8); let t = `#xb{right:calc(var(--safe-right) + ${x[0] - XB / 2}px);bottom:calc(var(--safe-bottom) + ${x[1] - XB / 2}px)}`;
    if (upr()) {
      const spots = [314, 400, 480, 230].flatMap(y => [[0, y], [1, y]]).filter(([, y]) => y + 100 < H - 130), c = spots.find(([r, y]) => r ? !hit(7, 131, y - 95, y + 95) : !hit(W - 131, W - 7, y - 95, y + 95)) || spots[0];
      if (c) t += `body:not(.bossOn) #cards{left:${c[0] ? 'auto' : 'calc(var(--safe-left) + 7px)'};right:${c[0] ? 'calc(var(--safe-right) + 7px)' : 'auto'};bottom:calc(var(--safe-bottom) + ${c[1]}px)}`;
      const jy = NOKEY ? 148 : 93; if (NOKEY) t += `#portraitMove{bottom:calc(var(--safe-bottom) + ${jy}px - var(--pad-d)/2)!important}body:not(.bossOn) #flash{top:calc(max(6px,var(--safe-top)) + max(165px,21dvh))!important}`;   // 폰은 조이스틱 표시도 한 칸 위, 알림 글자도 영웅 위로
      if (hit(W - 118, W - 58, jy - 30, jy + 30)) t += '#portraitMove{visibility:hidden}';
    }
    css.textContent = t;
  }
  let was0 = null;
  // 화면의 (x, y)에 놓일 반지름 r짜리 표시가 버튼을 가리면 위나 왼쪽 가운데 가까운 쪽으로 비킨다
  function off(x, y, r) {
    const P = was0; if (!P) return [x, y]; const hit = (u, v) => vis(P).some(([a, b]) => Math.hypot(innerWidth - a - u, innerHeight - b - v) < P.d / 2 + r);
    for (let k = 0; k < 400; k += 6) { if (!hit(x, y - k)) return [x, y - k]; if (!hit(x - k, y)) return [x - k, y]; } return [x, y];
  }
  function lay() {
    const P = was0 = now(), put = (b, k) => { b.style.setProperty('--pad-x', P.b[k][0] + 'px'); b.style.setProperty('--pad-y', P.b[k][1] + 'px'); };
    pad.style.setProperty('--pad-d', P.d + 'px'); SLOTS.forEach((id, k) => put($(id), k > 5 ? k : at[k] ? at[k].c : k)); baseButtons.forEach((b, i) => put(b, 7 - i)); others(P);
  }
  // ---- 옮기는 화면 ----
  const box = document.createElement('div'); box.id = 'padEd'; box.hidden = true; document.body.append(box);
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#padEd{position:fixed;inset:0;z-index:60;background:#071226b8;touch-action:none;user-select:none;-webkit-user-select:none;color:#fff;font-family:Jua,sans-serif}
#padEd .pe-bar{position:absolute;left:50%;translate:-50% 0;top:calc(max(6px,var(--safe-top)));width:min(374px,calc(100% - 12px));background:#17305cf5;border:2px solid #ffffff40;border-radius:16px;padding:8px 10px;display:grid;gap:7px}
#padEd .pe-bar p{margin:0;font-size:16px;line-height:1.25;text-align:center}#padEd .row{display:flex;gap:6px}
#padEd .pe-bar button{flex:1;min-height:40px;padding:2px 6px;border:0;border-radius:10px;background:#ffffff26;color:#fff;font:400 15px/1.15 Jua,sans-serif;cursor:pointer;white-space:nowrap}
#padEd .pe-bar button[aria-pressed=true]{background:#dfeaf6;color:#14233f}#padEd .pe-bar .go{background:linear-gradient(#ffe07a,#ffb21f);color:#4a2c00}
#padEd .pe-bar button:focus-visible,#padEd .pb:focus-visible{outline:3px solid #fff;outline-offset:2px}
#padEd .pb{position:absolute;border-radius:50%;border:2px solid #fff;background:radial-gradient(circle at 35% 30%,#4a6fae,#1a2d55);color:#fff;font:400 13px/1.1 Jua,sans-serif;display:grid;place-items:center;text-align:center;padding:2px;cursor:grab;touch-action:none;word-break:keep-all}
#padEd .pb.fix{border-color:#53f5dc;background:radial-gradient(circle at 35% 30%,#2f7d74,#123b3a)}#padEd .pb.anti{border-color:#ffdd78;background:radial-gradient(circle at 35% 30%,#8a6a24,#3d2e10)}
#padEd .pb.a{border-color:#ffb08a}#padEd .pb.m{border-color:#c9a3ff}#padEd .pb.n{border-color:#8fe08a}#padEd .pb.nil{opacity:.6;border-style:dashed;background:#1a2d55}
#padEd .pb.on{z-index:3;scale:1.14;cursor:grabbing;box-shadow:0 10px 20px #000a}#padEd .pb.swap{box-shadow:0 0 0 5px #ffd166}
#padEd .gl{position:absolute;background:#ffd166;opacity:.85;pointer-events:none}
@media (orientation:landscape){#padEd .pe-bar{width:max-content;max-width:calc(100% - 12px);display:flex;align-items:center;gap:12px;padding:8px 12px}#padEd .pe-bar button{flex:none;padding:2px 12px}}
@media (orientation:landscape) and (max-width:780px){#padEd .pe-bar p{display:none}}` }));
  const kind = c => c > 5 ? '' : c % 3 === 2 ? 'm' : 'a';
  const nameOf = c => { if (c === 8) return '아이템'; const v = Game.s && Game.s.p[Game.me], k = c > 5 ? c : at.findIndex(o => o && o.c === c), sl = v && v.sk[k]; return c > 5 && !(v && !(v.bs || []).length) ? SK[BASE_SK[7 - c]].n : sl ? slName(sl) : c > 5 ? '오라' : { n: '바로', m: '공용', a: '끌기' }[kind(c)]; };
  function draw() {
    const { W, H } = area(), r = probe.getBoundingClientRect(), P = ed.P, U = upr();
    if (!box.firstChild || ed.U !== U) {
      ed.U = U; box.innerHTML = `<div class="pe-bar"><p>버튼을 끌어서 옮기세요</p><div class="row" data-g="size" role="group" aria-label="버튼 크기">${['작게', '보통', '크게'].map((n, i) => `<button data-d="${SIZE[i]}">${n}</button>`).join('')}</div><div class="row"><button data-p="now">처음 자리</button><button data-x="0">취소</button><button data-x="1" class="go">저장</button></div></div>`;
      P.b.forEach((_, k) => { const b = document.createElement('button'); b.className = 'pb' + (k === 6 ? ' fix' : k > 6 ? ' anti' : ' ' + kind(k)) + (k < 6 && !at.some(o => o && o.c === k) ? ' nil' : ''); b.dataset.k = k; b.textContent = nameOf(k); b.setAttribute('aria-label', nameOf(k) + ' 버튼. 화살표 키로도 옮길 수 있어요'); box.append(b); });
    }
    box.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.d === P.d)));
    box.querySelectorAll('.pb').forEach(b => { const q = ed.drag && ed.drag.k === +b.dataset.k ? ed.drag.at : P.b[b.dataset.k]; Object.assign(b.style, { width: P.d + 'px', height: P.d + 'px', left: r.left + W - q[0] - P.d / 2 + 'px', top: r.top + H - q[1] - P.d / 2 + 'px' }); b.classList.toggle('on', !!ed.drag && ed.drag.k === +b.dataset.k); b.classList.toggle('swap', !!ed.drag && ed.drag.sw === +b.dataset.k); });
    box.querySelectorAll('.gl').forEach(g => g.remove());
    if (ed.drag) for (const [ax, v] of ed.drag.gl) { const g = document.createElement('div'); g.className = 'gl'; g.style.cssText = ax ? `left:0;right:0;height:2px;top:${r.top + H - v - 1}px` : `top:0;bottom:0;width:2px;left:${r.left + W - v - 1}px`; box.append(g); }
  }
  // 끄는 동안: 다른 버튼과 줄이 맞으면 달라붙고, 다른 버튼 위에 놓으면 둘이 자리를 바꾼다
  function drag(q) {
    const g = ed.drag, P = ed.P, d = P.d, O = P.b.filter((_, i) => i !== g.k); q = inb(q, d); g.gl = [];
    g.sw = P.b.findIndex((o, i) => i !== g.k && Math.hypot(o[0] - q[0], o[1] - q[1]) < d * .45);
    if (g.sw < 0) for (const ax of [0, 1]) { const L = O.map(o => o[ax]), n = L.concat(O.filter(o => Math.abs(o[1 - ax] - q[1 - ax]) < 9).flatMap(o => [o[ax] + d + GAP, o[ax] - d - GAP])), s = n.reduce((a, v) => Math.abs(v - q[ax]) < Math.abs(a - q[ax]) ? v : a, 1e9); if (Math.abs(s - q[ax]) < 7) { q[ax] = s; if (L.includes(s)) g.gl.push([ax, s]); } }
    g.at = q;
  }
  function drop() { const g = ed.drag, P = ed.P; ed.drag = null; if (g.sw >= 0) { P.b[g.k] = P.b[g.sw]; P.b[g.sw] = g.from; } else P.b[g.k] = free(g.at, P.d, P.b.filter((_, i) => i !== g.k)); draw(); }
  const xy = e => { const r = probe.getBoundingClientRect(); return [r.right - e.clientX, r.bottom - e.clientY]; };
  box.addEventListener('pointerdown', e => { const b = e.target.closest('.pb'); if (!b || ed.drag || e.button) return; e.preventDefault(); const k = +b.dataset.k, p = xy(e), c = ed.P.b[k]; ed.drag = { k, id: e.pointerId, from: c, off: [c[0] - p[0], c[1] - p[1]], at: c, gl: [], sw: -1 }; try { b.setPointerCapture(e.pointerId); } catch (er) {} draw(); });
  box.addEventListener('pointermove', e => { const g = ed && ed.drag; if (!g || g.id !== e.pointerId) return; const p = xy(e); drag([p[0] + g.off[0], p[1] + g.off[1]]); draw(); });
  for (const n of ['pointerup', 'pointercancel']) box.addEventListener(n, e => { if (ed && ed.drag && ed.drag.id === e.pointerId) drop(); });
  box.addEventListener('click', e => {
    const b = e.target.closest(".pe-bar button"); if (!b || !ed) return; const q = b.dataset, P = ed.P;
    if (q.d) { const k = +q.d / P.d; P.b = grow(P.b.map(enc), k, +q.d); P.d = +q.d; draw(); }
    else if (q.p) { P.b = settle(preset(P.d), P.d); draw(); }
    else if (q.x) { if (q.x === '1') { all[upr() ? 'p' : 'l'] = { v: 2, d: P.d, b: P.b.map(enc) }; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (er) {} } shut(); }
  });
  addEventListener('keydown', e => {
    if (!ed) return; e.stopPropagation(); if (e.key === 'Escape') return shut(); const a = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], b = document.activeElement.closest('.pb'); if (!a || !b) return; e.preventDefault();
    const k = +b.dataset.k, P = ed.P, n = inb([P.b[k][0] + a[0] * 6, P.b[k][1] + a[1] * 6], P.d); if (P.b.every((o, i) => i === k || Math.hypot(o[0] - n[0], o[1] - n[1]) >= P.d + GAP - .5)) { P.b[k] = n; draw(); }
  }, true);
  function open() { ed = { P: now(), drag: null }; box.innerHTML = ''; box.hidden = false; pad.style.visibility = 'hidden'; draw(); }
  function shut() { ed = null; box.hidden = true; pad.style.visibility = ''; lay(); }
  let was = upr(); addEventListener('resize', () => setTimeout(() => { if (ed) { if (was !== upr()) ed = { P: now(), drag: null }; else ed.P.b = settle(ed.P.b, ed.P.d); draw(); } was = upr(); lay(); }, 60));
  new MutationObserver(lay).observe(pad, { childList: true }); lay();
  document.head.append(Object.assign(document.createElement('style'), { textContent: '.pad .sk{padding:4px 1px 1px;letter-spacing:-.4px}.pad .base-skill{padding:2px 0 0}#pad .sk-name.sm{font-size:9.5px;letter-spacing:-.7px}body.noKey #pad .sk{font-size:12.5px}body.noKey #pad .sk-name.sm{font-size:11px}#pad .sk em{top:-6px;right:-5px}body.noKey #pad .sk em{display:none}' }));
  // 설정 창의 단추 (sound.js의 창)
  const go = document.createElement('button'); go.id = 'padGo'; go.textContent = '버튼 자리 바꾸기'; go.onclick = () => { openSnd(false); open(); }; $('sndBtns').append(go);
  const book = c => { const r = c > 5 ? 7 - c : c < 3 ? 1 : 0, x = c > 5 ? 0 : 3 - c % 3; return [30 + x * 56, 31 + r * 56]; };   // 스킬 책의 자리 (늘 처음 배치)
  return { open, off, lay, sync, plan, spare, book, reset: () => { at = []; sig = ''; }, sm: n => / /.test(n) && /\S{4}/.test(n) || n.length > 9 ? ' sm' : '', cells: () => at, get on() { return !!ed; }, get P() { return ed ? ed.P : now(); } };
})();
