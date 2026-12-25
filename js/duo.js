// 함께 하는 웨이브 화면 (시안 51, 2026-12-23 사용자): 작은 지도 · 친구 칸 · 화면 밖 방향 표시 · 살리기 고리.
// 판정은 rules.js (s.co + s.wp: stepFall 쓰러짐·살리기, campAct 야영지 준비, friendLeft 친구가 나감). 여기는 그리기만 한다
const DU = { on: false, s: null, map: 0, hp: 0, hurt: 0, ring: [] };
const duMate = document.createElement('div'), duMap = document.createElement('canvas'), duEdge = document.createElement('div');
duMate.id = 'duoMate'; duMate.hidden = true; duMate.innerHTML = '<img alt=""><span></span><i><b></b></i>';
duMap.id = 'duoMap'; duMap.hidden = true; duMap.width = duMap.height = 216; duMap.setAttribute('aria-hidden', 'true');
duEdge.id = 'duoEdge'; duEdge.innerHTML = '<div class="fr" hidden><u></u><img alt=""><em></em></div><div class="tw" hidden><u></u><b>!</b><em>타워 위험!</em></div>';
$('battleHead').append(duMate, duMap); document.body.append(duEdge);
const duPut = (e, t) => { if (e.textContent !== t) e.textContent = t; }, duImg = (e, src) => { if (e.getAttribute('src') !== src) e.src = src; };

function duoFrame(s, dt, now) {
  const on = !!(s && s.co && s.wp && s.n > 1 && !s.over);   // 끝나면 결과 글을 가리지 않게 지운다
  if (on !== DU.on) { DU.on = on; duMate.hidden = duMap.hidden = !on; document.body.classList.toggle('duoOn', on); }
  if (s !== DU.s) { DU.s = s; DU.hp = 0; DU.hurt = 0; }
  duoRing(on && !s.camp && !s.over ? s : null);
  if (!on) { for (const e of duEdge.children) e.hidden = true; return; }
  const fi = 1 - Game.me, f = s.p[fi], w = s.wp[fi], C = CFG.wave.co, T = s.t[0], src = heroImg(Game.heroes[fi]), down = f.hp <= 0;
  duImg(duMate.querySelector('img'), src); duMate.classList.toggle('dn', down);
  duPut(duMate.querySelector('span'), !down ? (Game.role === 'bot' ? '친구' : nameOf(fi)) + ' Lv' + f.lv : w.rv > .05 ? '살리는 중 ' + Math.min(99, Math.floor(w.rv / C.rev * 100)) + '%' : Math.ceil(w.rsp) + '초 뒤 일어남');
  duMate.querySelector('b').style.width = Math.max(0, Math.min(100, (down ? w.rv > .05 ? w.rv / C.rev : 1 - w.rsp / C.rsp : f.hp / f.mhp) * 100)).toFixed(1) + '%';
  if (DU.hp && T.hp < DU.hp - .5) DU.hurt = 2; DU.hp = T.hp; DU.hurt = Math.max(0, DU.hurt - dt);
  const hide = s.camp || s.over, h = HV[fi], [ef, et] = duEdge.children;
  duoEdge(ef, !hide && h ? [X(h.x), Z(h.y)] : null); ef.classList.toggle('dn', down); duImg(ef.querySelector('img'), src); duPut(ef.querySelector('em'), down ? '쓰러짐' : '');
  duoEdge(et, !hide && DU.hurt > 0 && T.hp > 0 ? [X(T.x), Z(T.y)] : null);
  if (now - DU.map > 90 && !s.camp) { DU.map = now; duoMap(s, now); }
}
// 화면 밖에 있으면 그쪽 가장자리에 표시
function duoEdge(e, at) {
  if (at) {
    let [x, y, ok] = scr(at[0], .8, at[1]); if (!ok) { x = VW - x; y = VH - y; }
    if (ok && x > 0 && x < VW && y > 0 && y < VH) at = null;
    else {
      const cx = VW / 2, cy = VH / 2, a = Math.atan2(y - cy, x - cx), b = cameraPortrait ? [38, VW - 38, 214, VH - 232] : [156, VW - 64, 58, VH - 72], tw = e.className === 'tw';
      const k = Math.min(Math.abs(cx / (Math.cos(a) || 1e-6)), Math.abs(cy / (Math.sin(a) || 1e-6)));
      const px = Math.max(b[0], Math.min(b[1], cx + Math.cos(a) * k)) + (tw ? x > cx ? -62 : 62 : 0), py = Math.max(b[2], Math.min(b[3], cy + Math.sin(a) * k));
      e.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px)'; e.firstChild.style.transform = 'rotate(' + a.toFixed(2) + 'rad)';
    }
  }
  if (e.hidden === !!at) e.hidden = !at;
}
// 작은 지도: 화면과 같은 방향 (세로 화면은 동쪽이 위)
function duoMap(s, now) {
  const c = duMap.getContext('2d'), k = 206 / (Math.max(W, H) + 80), cn = (x, y) => { const a = (x - W / 2) * k, b = (y - H / 2) * k; return cameraPortrait ? [108 + b, 108 - a] : [108 + a, 108 + b]; };
  const dot = (o, r, col, ln) => { const p = cn(o.x, o.y); c.beginPath(); c.arc(Math.max(8, Math.min(208, p[0])), Math.max(8, Math.min(208, p[1])), r, 0, 7); c.fillStyle = col; c.fill(); if (ln) { c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); } };
  c.fillStyle = '#17294d'; c.fillRect(0, 0, 216, 216); c.fillStyle = '#2a4272'; c.fillRect(96, 0, 24, 216); c.fillRect(0, 96, 216, 24);
  GATES.forEach((g, j) => { const p = cn(g[0], g[1]), v = Math.abs(p[0] - 108) < 20, x = Math.max(5, Math.min(211, p[0])), y = Math.max(5, Math.min(211, p[1])); c.fillStyle = s.gates && s.gates.includes(j) ? '#ff6a3d' : '#5b6f98'; c.fillRect(x - (v ? 16 : 5), y - (v ? 5 : 16), v ? 32 : 10, v ? 10 : 32); });
  if (s.lr) CFG.wave.lair.at.forEach(([x, y], i) => { if (s.lr[i] >= 2) return dot({ x, y }, 5, '#0e1a33', 0); dot({ x, y }, 12, s.lr[i] ? '#ff7a6a' : '#0e1a33', 0); dot({ x, y }, 8, LAIR[i][3], 0); });   // 네 소굴
  for (const m of s.m) if (m.hp > 0 && m.tm === s.mt && !m.dig && !m.hid) dot(m, m.ty === 'Y' ? 14 : 'BDQkw56789'.includes(m.ty) ? 10 : 5, '#ff7a6a');
  const T = s.t[0], q = cn(T.x, T.y); c.fillStyle = DU.hurt > 0 && now % 500 < 250 ? '#ff5a4a' : '#7fd8ff'; c.fillRect(q[0] - 14, q[1] - 14, 28, 28);
  const f = s.p[1 - Game.me], me = s.p[Game.me], dn = f.hp <= 0; dot(f, dn && now % 600 < 300 ? 13 : 10, dn ? '#ff8a6a' : '#6ee08a', 1); dot(me, 10, '#ffd24a', 1);
}
// 쓰러진 영웅 둘레: 이 안에 서 있으면 초록 고리가 차오른다
function duoRing(s) {
  if (!T3 || !rd) return;
  for (let i = 0; i < 2; i++) {
    let q = DU.ring[i]; const h = HV[i], dn = !!(s && h && CFG.wave.co.rev > 0 && s.p[i].hp <= 0 && !s.wp[i].gone);
    if (!q) { if (!dn) continue; q = DU.ring[i] = { g: new T3.Group(), k: -1 }; const m = (o, op) => { const e = new T3.Mesh(new T3.BufferGeometry(), new T3.MeshBasicMaterial({ color: o, transparent: true, opacity: op, depthWrite: false, side: T3.DoubleSide })); e.rotation.x = -PI / 2; q.g.add(e); return e; }; q.base = m(0xffffff, .4); q.arc = m(0x8dffad, .95); q.arc.position.y = .02; }
    if (!dn) { if (q.g.parent) scene.remove(q.g); continue; }
    if (!q.g.parent) scene.add(q.g); q.g.position.set(X(h.x), .08, Z(h.y));
    const r = CFG.wave.co.r / U, k = Math.round(Math.min(1, s.wp[i].rv / CFG.wave.co.rev) * 40);
    if (q.k < 0) q.base.geometry = new T3.RingGeometry(r - .3, r - .1, 48);
    if (k !== q.k) { q.k = k; q.arc.geometry.dispose(); q.arc.geometry = new T3.RingGeometry(r - .4, r, 40, 1, PI / 2, -PI * 2 * Math.max(k, .01) / 40); }
  }
}
// 야영지의 친구 줄 (camp.js cpDraw): 남은 점수, 방금 한 일, 준비했는지
function duoCamp(s) {
  if (!s.co || s.n < 2) return '';
  const fi = 1 - Game.me, f = s.p[fi], a = String(s.wp[fi].act || '').split(','), sl = f.sk[+a[1]], n = sl ? skName(sl.id, f.cls, Game.heroes[fi]) : '';
  const t = f.rdy ? '준비를 마쳤어요' : { fix: '타워를 고쳤어요', wall: '타워 벽을 올렸어요', gun: '타워 대포를 올렸어요', p: n + ' 위력을 올렸어요', f: n + ' 효율을 올렸어요', h: '튼튼한 몸을 올렸어요', e: (ELN[a[1]] || '') + ' 속성을 골랐어요', un: '하나 되돌렸어요' }[a[0]] || '무엇을 올릴까 보는 중';
  return '<div class="cp-fr"><img src="' + heroImg(Game.heroes[fi]) + '" alt=""><span><b>친구 ' + f.spt + '점</b>' + t + '</span><em class="' + (f.rdy ? 'ok' : '') + '">' + (f.rdy ? '준비 끝' : '고르는 중') + '</em></div>';
}
const duoWait = s => s.cgo > 0 ? Math.ceil(s.cgo) + '초 뒤 시작해요' : '';
