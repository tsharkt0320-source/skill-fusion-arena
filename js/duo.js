// 함께 하는 웨이브 화면 (시안 51, 2026-12-23 사용자): 작은 지도 · 친구 칸 · 화면 밖 방향 표시 · 살리기 고리.
// 판정은 rules.js (s.co + s.wp: stepFall 쓰러짐·살리기, campAct 야영지 준비, friendLeft 친구가 나감). 여기는 그리기만 한다
const DU = { on: false, s: null, map: 0, hp: 0, hurt: 0, ring: [] };
const duMate = document.createElement('div'), duMap = document.createElement('canvas'), duEdge = document.createElement('div');
duMate.id = 'duoMate'; duMate.hidden = true; duMate.innerHTML = '<img alt=""><span></span><i><b></b></i>';
duMap.id = 'duoMap'; duMap.hidden = true; duMap.width = duMap.height = 216; duMap.setAttribute('aria-hidden', 'true');
duEdge.id = 'duoEdge'; duEdge.innerHTML = '<div class="fr" hidden><u></u><img alt=""><em></em></div>'.repeat(SEATS - 1) + '<div class="tw" hidden><u></u><b>!</b><em>타워 위험!</em></div>';
$('battleHead').append(duMate, duMap); document.body.append(duEdge);
const duPut = (e, t) => { if (e.textContent !== t) e.textContent = t; }, duImg = (e, src) => { if (e.getAttribute('src') !== src) e.src = src; };

function duoFrame(s, dt, now) {
  palFrame(s);
  const solo = !!(s && s.wp && s.n === 1 && (s.no > 0 || DARKM) && !s.dl && !s.rf), on = !!(s && s.wp && !s.over && ((s.co && s.n > 1) || solo));   // 혼자는 문을 부술 수 있는 동안만 지도가 나온다.   // 끝나면 결과 글을 가리지 않게 지운다
  if (on !== DU.on) { DU.on = on; duMate.hidden = duMap.hidden = !on; document.body.classList.toggle('duoOn', on); }
  if (s !== DU.s) { DU.s = s; DU.hp = 0; DU.hurt = 0; }
  duoRing(on && !solo && !s.camp && !s.over ? s : null);
  if (!on) { for (const e of duEdge.children) e.hidden = true; return; }
  const C = CFG.wave.co, T = s.t[0], two = s.p.length < 3, hide = s.camp || s.over; duMate.hidden = !two || solo;
  if (two && !solo) {
    const fi = 1 - Game.me, f = s.p[fi], w = s.wp[fi], down = f.hp <= 0;
    duImg(duMate.querySelector('img'), heroImg(Game.heroes[fi])); duMate.classList.toggle('dn', down);
    duPut(duMate.querySelector('span'), !down ? (Game.role === 'bot' ? '친구' : nameOf(fi)) + ' Lv' + f.lv : w.rv > .05 ? '살리는 중 ' + Math.min(99, Math.floor(w.rv / C.rev * 100)) + '%' : s.rf ? '쓰러짐' : Math.ceil(w.rsp) + '초 뒤 일어남');
    duMate.querySelector('b').style.width = Math.max(0, Math.min(100, (down ? w.rv > .05 || s.rf ? w.rv / C.rev : 1 - w.rsp / C.rsp : f.hp / f.mhp) * 100)).toFixed(1) + '%';
  }
  if (DU.hp && T.hp < DU.hp - .5) DU.hurt = 2; DU.hp = T.hp; DU.hurt = Math.max(0, DU.hurt - dt);
  const F = solo ? [] : palsOf(s), et = duEdge.lastChild;
  for (let k = 0; k < SEATS - 1; k++) {
    const e = duEdge.children[k], i = F[k], h = i === undefined ? null : HV[i], down = h && s.p[i].hp <= 0;
    duoEdge(e, !hide && h && !s.wp[i].gone ? [X(h.x), Z(h.y)] : null); if (e.hidden) continue; e.classList.toggle('dn', !!down); duImg(e.querySelector('img'), heroImg(Game.heroes[i])); duPut(e.querySelector('em'), down ? '쓰러짐' : '');
  }
  duoEdge(et, !hide && DU.hurt > 0 && T.hp > 0 ? [X(T.x), Z(T.y)] : null);
  if (now - DU.map > 90 && !s.camp) { DU.map = now; duoMap(s, now); }
}
// ---------- 셋·넷이 할 때 친구 칸 (시안 97 나): 동그란 얼굴과 체력 고리. 웨이브·보스전 둘 다 ----------
const palsOf = s => s.tv ? [palTv(Game.me), ...foeL(s, Game.me)] : s.p.map((_, i) => i).filter(i => i !== Game.me);   // 2대2는 친구 먼저, 그다음 상대 둘
const palName = (i, j) => { const s = Game.s, n = s && s.p.length > 2 ? nameOf(i) : '친구'; return n + (j ? josa(n, '이', '가') : ''); };   // 둘이면 "친구가", 셋부터는 이름으로
const duPals = document.createElement('div'), duAw = document.createElement('div'); duPals.id = 'pals'; duAw.id = 'palAw'; duAw.setAttribute('role', 'status'); duPals.hidden = duAw.hidden = true;
for (let k = 0; k < SEATS - 1; k++) duPals.insertAdjacentHTML('beforeend', '<div><u></u><img alt=""><em></em><span></span></div>');
$('battleHead').append(duPals); document.body.append(duAw);
function palFrame(s) {
  tvFrame(s); const on = !!(s && (s.co || (s.tv && !s.gp)) && s.p.length > 2 && !s.over && !s.camp); if (duPals.hidden === on) duPals.hidden = !on;
  const lost = on && Game.role !== 'bot' ? palsOf(s).find(i => s.aw[i] > 0) : undefined; if (duAw.hidden === (lost !== undefined)) duAw.hidden = lost === undefined;
  if (lost !== undefined) duPut(duAw, palName(lost) + ' 연결 끊김 · ' + Math.ceil(s.aw[lost]) + '초\n' + (s.tv ? '그동안 봇이 대신 싸워요' : '나머지는 계속 싸워요'));
  if (!on) return; const F = palsOf(s), mv = HV[Game.me];
  for (let k = 0; k < SEATS - 1; k++) {
    const e = duPals.children[k], i = F[k], f = s.p[i]; if (e.hidden === !!f) e.hidden = !f; if (!f) continue;
    if (s.tv) { tvPal(s, e, i, f); continue; } if (e.className.includes('foe')) e.classList.remove('foe');
    const [ring, im, ar, nm] = e.children, w = s.wp && s.wp[i], out = s.aw[i] || (w && w.gone), down = !out && f.hp <= 0, rv = s.bo ? s.bo.rp[i] : w ? w.rv / CFG.wave.co.rev : 0, h = HV[i];
    const v = out ? 0 : down ? s.bo || s.rf || rv > .02 ? rv : 1 - w.rsp / CFG.wave.co.rsp : f.hp / f.mhp, deg = Math.round(Math.max(0, Math.min(1, v)) * 72) * 5, bg = 'conic-gradient(' + (down ? '#ffb03a' : '#6ee08a') + ' ' + deg + 'deg,#26364f 0)';
    if (e.dg !== bg) { e.dg = bg; ring.style.background = bg; } duImg(im, heroImg(Game.heroes[i])); e.classList.toggle('dn', down); e.classList.toggle('aw', !!out);
    duPut(nm, out ? s.aw[i] < 0 || !s.aw[i] ? '나감' : '끊김' : down ? rv > .02 ? '살리는 중' : s.bo || s.rf ? '쓰러짐' : Math.ceil(w.rsp) + '초' : palName(i));
    duPut(ar, down && h && mv ? '➤' : ''); if (down && h && mv) ar.style.transform = 'rotate(' + Math.round((Math.atan2(h.y - mv.y, h.x - mv.x) + (viewTurned() ? -PI / 2 : 0)) * 180 / PI) + 'deg)';
  }
}
// 2대2의 얼굴 하나: 친구는 초록, 상대는 빨강 고리. 시야 밖의 상대는 마지막으로 본 체력 그대로 (시안 99)
function tvPal(s, e, i, f) {
  const [ring, im, ar, nm] = e.children, foe = !mySide(i), dn = f.hp <= 0; e.classList.toggle('foe', foe); e.classList.toggle('dn', dn); e.classList.toggle('aw', !!s.aw[i]);
  if (e.who !== i + ':' + s.rd || dn || !(foe && (f.uns > 0 || hid(f)))) { e.who = i + ':' + s.rd; e.v = Math.max(0, Math.min(1, f.hp / f.mhp)); }
  const v = dn && s.rs ? 1 - s.rs[i] / CFG.lane.tv.rsp : e.v, bg = 'conic-gradient(' + (dn ? '#ffb03a' : foe ? '#ff6a78' : '#6ee08a') + ' ' + Math.round(v * 72) * 5 + 'deg,#26364f 0)'; if (e.dg !== bg) { e.dg = bg; ring.style.background = bg; }
  duImg(im, heroImg(Game.heroes[i])); duPut(ar, ''); duPut(nm, dn ? s.rs ? Math.ceil(s.rs[i]) + '초' : '쓰러짐' : s.aw[i] > 0 ? '끊김' : s.aw[i] < 0 ? '봇' : palName(i));
}
// 2대2에서 내가 쓰러져 있는 동안: 화면이 흐려지고 가운데에 안내. 라인전은 일어날 때까지 남은 초, 아레나는 잠깐 보인 뒤 위로 비켜난다
const duDown = document.createElement('div'); duDown.id = 'tvDown'; duDown.hidden = true; duDown.setAttribute('role', 'status'); duDown.innerHTML = '<b></b><small></small>'; document.body.append(duDown);
function tvFrame(s) {
  const tv = !!(s && s.tv); if (DU.tv !== tv) { DU.tv = tv; document.body.classList.toggle('tvOn', tv); }
  const on = !!(s && s.tv && !s.over && !s.gp && s.p[Game.me].hp <= 0); if (duDown.hidden === on) { duDown.hidden = !on; document.body.classList.toggle('tvDn', on); DU.dn = performance.now(); }
  if (!on) return; const f = palTv(Game.me), up = s.p[f].hp > 0, n = palName(f); duDown.classList.toggle('sm', !s.rs && performance.now() - DU.dn > 2500);
  duPut(duDown.firstChild, s.rs ? Math.max(1, Math.ceil(s.rs[Game.me])) + '초 뒤 일어나요' : '쓰러졌어요');
  duPut(duDown.lastChild, !up ? '' : n + josa(n, '이', '가') + (s.rs ? ' 버티는 중이에요' : ' 이기면 이번 라운드는 우리 편이 이겨요'));
}
// 친구가 끊김(0) · 돌아옴(1) · 나감(2) 알림
function duoAway(e) { if (e.b === Game.me) return; if (e.w) flashText(palName(e.b, '이') + (e.w === 1 ? ' 돌아왔어요' : ' 나갔어요'), e.w === 1 ? '#8dffad' : '#ffe08a', e.w === 2 ? Game.s.tv ? '봇이 대신 싸워요' : '남은 사람 수에 맞춰 쉬워져요' : ''); }
// 화면 밖에 있으면 그쪽 가장자리에 표시
function duoEdge(e, at) {
  if (at) {
    const [x, y, ok] = scr(at[0], .8, at[1]);
    if (ok && x > 0 && x < VW && y > 0 && y < VH) at = null;
    else {   // 방향은 내 영웅에서 상대 쪽으로 조금 간 자리를 화면에 비춰서 정한다. 멀거나 카메라 뒤에 있어도 뒤집히지 않는다 (걸어갈 방향과 같다)
      const h = HV[Game.me], o = h ? [X(h.x), Z(h.y)] : [0, 0], d = Math.hypot(at[0] - o[0], at[1] - o[1]) || 1, p = scr(o[0], .8, o[1]), q = scr(o[0] + (at[0] - o[0]) / d, .8, o[1] + (at[1] - o[1]) / d);
      const see = p[2] && p[0] > 0 && p[0] < VW && p[1] > 0 && p[1] < VH, cx = see ? p[0] : VW / 2, cy = see ? p[1] : VH / 2, a = Math.atan2(q[1] - p[1], q[0] - p[0]), C = Math.cos(a) || 1e-6, S = Math.sin(a) || 1e-6;
      const b = VW < VH ? [38, VW - 38, 214, VH - 232] : [156, VW - 64, 58, VH - 72], tw = e.className === 'tw', k = Math.max(0, Math.min(((C > 0 ? b[1] : b[0]) - cx) / C, ((S > 0 ? b[3] : b[2]) - cy) / S));
      let px = Math.max(b[0], Math.min(b[1], cx + C * k)) + (tw ? C > 0 ? -62 : 62 : 0), py = Math.max(b[2], Math.min(b[3], cy + S * k));
      [px, py] = PadE.off(px, py, 24);   // 스킬 버튼을 가리지 않게
      e.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)'; e.firstChild.style.transform = 'rotate(' + a.toFixed(2) + 'rad)';
    }
  }
  if (e.hidden === !!at) e.hidden = !at;
}
// 작은 지도: 어느 기기에서나 위가 북쪽 (화면과 같은 방향)
function duoMap(s, now) {
  const c = duMap.getContext('2d'), k = 206 / (Math.max(W, H) + 80), cn = (x, y) => { const a = (x - W / 2) * k, b = (y - H / 2) * k; return [108 + a, 108 + b]; };
  const dot = (o, r, col, ln) => { const p = cn(o.x, o.y); c.beginPath(); c.arc(Math.max(8, Math.min(208, p[0])), Math.max(8, Math.min(208, p[1])), r, 0, 7); c.fillStyle = col; c.fill(); if (ln) { c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); } };
  if (DARKM) { c.fillStyle = '#120d20'; c.fillRect(0, 0, 216, 216); if (!s.rf) DarkE.ground(c, cn); } else { c.fillStyle = '#17294d'; c.fillRect(0, 0, 216, 216); c.fillStyle = '#2a4272'; c.fillRect(96, 0, 24, 216); c.fillRect(0, 96, 216, 24); }
  if (!DARKM) GATES.forEach((g, j) => { const p = cn(g[0], g[1]), v = Math.abs(p[0] - 108) < 20, x = Math.max(5, Math.min(211, p[0])), y = Math.max(5, Math.min(211, p[1])); if (s.ns && s.ns[j] === 2 && !s.rf) return; c.fillStyle = s.gates && s.gates.includes(j) ? '#ff6a3d' : '#5b6f98'; c.fillRect(x - (v ? 16 : 5), y - (v ? 5 : 16), v ? 32 : 10, v ? 10 : 32); });
  Exped.map(c, s, cn, k); ItemE.map(c, s, cn);
  if (DARKM) { if (!s.rf) DarkE.mini(c, s, cn, dot); } else if (s.lr && !s.rf) CFG.wave.lair.at.forEach(([x, y], i) => { if (s.lr[i] >= 2) return dot({ x, y }, 5, '#0e1a33', 0); dot({ x, y }, 12, s.lr[i] ? '#ff7a6a' : '#0e1a33', 0); dot({ x, y }, 8, LAIR[i][3], 0); });   // 네 소굴
  for (const m of s.m) if (m.hp > 0 && m.tm === s.mt && !m.dig && !m.hid) dot(m, m.ty === 'Y' ? 14 : 'BDQkw56789'.includes(m.ty) && !m.lair ? 10 : 5, '#ff7a6a');
  const T = s.t[0], q = cn(T.x, T.y); if (!s.rf) c.fillStyle = DU.hurt > 0 && now % 500 < 250 ? '#ff5a4a' : '#7fd8ff'; if (!s.rf) c.fillRect(q[0] - 14, q[1] - 14, 28, 28);
  if (s.n > 1) for (const i of palsOf(s)) if (!s.wp[i].gone) { const f = s.p[i], dn = f.hp <= 0; dot(f, dn && now % 600 < 300 ? 13 : 10, dn ? '#ff8a6a' : '#6ee08a', 1); }
  const me = s.p[Game.me]; c.fillStyle = '#ffffffd0'; c.font = '700 22px sans-serif'; c.textAlign = 'center'; c.fillText('북', 108, 34);   // 모두 같은 동서남북
  dot(me, 10, '#ffd24a', 1);
}
// 쓰러진 영웅 둘레: 이 안에 서 있으면 초록 고리가 차오른다
function duoRing(s) {
  if (!T3 || !rd) return;
  for (let i = 0; i < SEATS; i++) {
    let q = DU.ring[i]; const h = HV[i], dn = !!(s && h && CFG.wave.co.rev > 0 && s.p[i].hp <= 0 && !s.wp[i].gone);
    if (!q) { if (!dn) continue; q = DU.ring[i] = { g: new T3.Group(), k: -1 }; const m = (o, op) => { const e = new T3.Mesh(new T3.BufferGeometry(), new T3.MeshBasicMaterial({ color: o, transparent: true, opacity: op, depthWrite: false, side: T3.DoubleSide })); e.rotation.x = -PI / 2; q.g.add(e); return e; }; q.base = m(0xffffff, .4); q.arc = m(0x8dffad, .95); q.arc.position.y = .02; }
    if (!dn) { if (q.g.parent) scene.remove(q.g); continue; }
    if (!q.g.parent) scene.add(q.g); q.g.position.set(X(h.x), .08, Z(h.y));
    const r = CFG.wave.co.r / U, k = Math.round(Math.min(1, s.wp[i].rv / CFG.wave.co.rev) * 40);
    if (q.k < 0) q.base.geometry = new T3.RingGeometry(r - .3, r - .1, 48);
    if (k !== q.k) { q.k = k; q.arc.geometry.dispose(); q.arc.geometry = new T3.RingGeometry(r - .4, r, 40, 1, PI / 2, -PI * 2 * Math.max(k, .01) / 40); }
  }
}
// 강화 시간의 친구 줄 (camp.js cpDraw): 남은 강화 횟수, 방금 한 일, 준비했는지. 모양은 스킬 고르기의 친구 줄(.pk-mt)과 같다
function duoCamp(s) {
  if (!s.co || s.n < 2) return '';
  const L = palsOf(s).filter(fi => s.aw[fi] >= 0 && (s.aw[fi] || !s.wp[fi].gone));
  return '<div class="pk-mt cp-frs">' + L.map(fi => {
    const f = s.p[fi], a = String(s.wp[fi].act || '').split(','), sl = f.sk[+a[1]], n = sl ? skName(sl.id, f.cls, Game.heroes[fi]) : '', left = f.spt ? '강화 ' + f.spt + '번 남음' : '고르는 중';
    const did = L.length < 2 && { fix: '타워를 고쳤어요', wall: '타워 벽을 올렸어요', gun: '타워 대포를 올렸어요', p: n + ' UP', f: n + ' UP', b: '기본 공격 UP', h: '튼튼한 몸 UP', e: (ELN[a[1]] || '') + ' 속성을 골랐어요', u: '스킬을 합쳤어요', un: '하나 되돌렸어요' }[a[0]];
    return '<div class="m al' + (f.rdy ? ' ok' : '') + '"><img src="' + heroImg(Game.heroes[fi]) + '" alt=""><span><b>' + palName(fi) + '</b><small>' + (s.aw[fi] > 0 ? '끊김' : f.rdy ? '준비 끝' : left + (did ? ' · ' + did : '')) + '</small></span></div>';
  }).join('') + '</div>';
}
const duoWait = s => s.cgo > 0 ? Math.ceil(s.cgo) + '초 뒤 시작' : '';
