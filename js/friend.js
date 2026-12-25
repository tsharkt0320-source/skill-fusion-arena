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
  const me = Game.me, foe = 1 - me, guest = Game.role === 'guest', wave = s.mode === 'wave', win = s.winner === (s.co || wave ? 0 : me), solo = wave && !(s.n > 1), t = s.time;
  const title = s.winner === -1 ? '무승부' : s.co && !solo ? win ? '함께 이겼다!' : '다시 도전해요' : win ? '승리!' : '패배';
  banner(title, [], 'over', '');
  const box = $('resBox'), st = s.st, T = [['준 피해', i => NH(st[i].d)]];
  let head, sub;
  if (wave) { head = '웨이브 ' + s.wave + '/' + WAVE_N; sub = s.why + ' · ' + mmss(t) + ' · 쓰러짐 ' + (s.deaths || 0) + '번' + (s.n > 1 ? ' · 서로 살림 ' + (s.saves || 0) + '번' : ''); }
  else if (s.co) { const b = bossOf(s); head = mmss(t); sub = (/친구|항복/.test(s.why) ? s.why + ' · ' : '') + '안티로 막음 ' + s.bo.n.block + '번 · 서로 살림 ' + s.bo.n.rev + '번' + (b && s.winner !== 0 ? ' · ' + (s.bo.ice ? '얼음공주' : '용암괴수') + ' 체력 ' + Math.ceil(b.hp / b.mhp * 100) + '% 남음' : ''); }
  else { const ar = s.mode === 'arena'; head = ar ? s.rw[me] + ' : ' + s.rw[foe] : 'VS'; sub = (ar && /3판 2선승/.test(s.why) ? '' : s.why + ' · ') + '걸린 시간 ' + mmss(t); T.push(['묶은 횟수', i => st[i].c]); }
  T.push(s.bo ? ['완벽한 순간', i => s.bo.pfn && Game.role !== 'guest' ? s.bo.pfn[i] : st[i].pf || 0] : ['피한 횟수', i => st[i].v]); if (s.mode !== 'arena' && !s.bo) T.push(['레벨', i => s.p[i].lv]);
  const vs = el72('div', 'rs-vs'), hero = i => { const d = el72('div', 'rs-h' + (!s.co && !solo && s.winner >= 0 && s.winner !== i ? ' out' : '')), im = el72('img'); im.src = heroImg(Game.heroes[i]); im.alt = ''; im.draggable = false; d.append(im, el72('b', '', nameOf(i))); return d; };
  const m = el72('div', 'rs-m'), tb = el72('table'); m.append(el72('strong', '', head), tb);
  for (const [n, f] of T) { const r = el72('tr'); r.append(el72('td', 'a', f(me)), el72(solo ? 'th' : 'td', 'n', n)); if (!solo) r.append(el72('td', '', f(foe))); tb.append(r); }
  vs.append(hero(me), m); if (!solo) vs.append(hero(foe));
  const cmp = s.bo ? Past81.card(s) : null;   // 지난번의 나와 비교 (past.js)
  const bt = el72('div', 'rs-b'), add = (n, c, f) => { const b = el72('button', c, n); b.onclick = f; bt.append(b); };
  if (!guest) add('한 판 더', 'lb-gold', restart); add('로비로', 'rs-g', () => showLobby());
  box.append(el72('h2', win ? '' : 'lose', title), el72('p', 'rs-s', sub), vs); box.classList.toggle('cmp', !!cmp); if (cmp) box.append(cmp); if (guest) box.append(el72('p', 'rs-s', '방장이 다시 시작하면 이어져요')); box.lastChild.id = guest ? 'rsNote' : ''; box.append(bt);
  $('banner').classList.add('res');
}
// 결과를 보는 동안 방장이 나가면 결과는 두고 아래 글만 바꾼다
function resNote(t) { const e = $('rsNote'); if (!e || !$('banner').classList.contains('res')) return false; e.textContent = t; return true; }

// ---------- 초대 링크와 QR ----------
const roomLink = code => location.origin + location.pathname.replace(/index\.html$/, '') + '?room=' + code;
function drawInvite(code) {   // game.js startHost: 방 번호가 정해지면
  $('codeOut').textContent = code; $('invBox').hidden = false; const q = qrMake(roomLink(code)), n = q.length; let d = '';
  q.forEach((r, y) => r.forEach((v, x) => { if (v) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }));
  $('invQr').innerHTML = '<svg viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="방으로 들어오는 QR"><path fill="#fff" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path fill="#000" d="' + d + '"/></svg>';
}
$('invGo').onclick = async () => {
  const url = roomLink(Game.code), say = t => { $('invMsg').textContent = t; };
  if (navigator.share) { try { await navigator.share({ title: '스킬 퓨전 아레나', text: Game.myName + '의 방으로 들어와!', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }   // 폰: 공유 창 (카톡 등)
  try { await navigator.clipboard.writeText(url); say('링크를 복사했어요. 친구에게 붙여 넣어 보내세요'); } catch (e) { say(url); }
};
// 친구가 보낸 링크(?room=1234)로 열었으면 바로 그 방으로 (ui.js가 다 불러온 뒤에 부른다)
function joinByLink() {
  const q = new URLSearchParams(location.search), c = q.get('room'); if (c === null) return;
  q.delete('room'); const r = q.toString(); try { history.replaceState(null, '', location.pathname + (r ? '?' + r : '')); } catch (e) {}
  startJoin(c, 1);
}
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
