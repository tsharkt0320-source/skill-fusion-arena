// 깜짝 규칙 화면 (시안 63): 판을 시작할 때 카드 한 장이 뒤집혀 평범한 판(80%)인지 깜짝 규칙(20%)인지 보여 준다. 규칙과 판정은 rules.js의 SUPS·supSet·stepSup, 확률은 CFG.sup.p
// 방장이 뽑고, 상태의 u(판 번호 × 32 + 규칙 번호)로 손님에게 간다. 누를 것이 없고 게임을 멈추지 않는다
const SUP_ICON = {
  '': '<path d="M9 5l22 22-4 4L7 11zM39 5L17 27l4 4L41 11z"/><path d="M11 27l10 10-3 3-3-3-6 6-4-4 6-6-3-3zM37 27L27 37l3 3 3-3 6 6 4-4-6-6 3-3z"/>',
  giant: '<path d="M24 6a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM12 23h24v13h-5v7H17v-7h-5z"/><path d="M4 14l4-6 4 6zM36 14l4-6 4 6z"/>',
  hands: '<path d="M27 3L11 27h11l-3 18 18-26H25z"/>',
  glass: '<path d="M10 5h28L27 25v13h8v5H13v-5h8V25z"/><path d="M23 8l-4 6 6 3-3 7" fill="none" stroke="#141c2e" stroke-width="2.5"/>',
  shoes: '<path d="M16 12h11v13l14 6c3 1 4 4 4 8H16z"/><path d="M3 16h9v3H3zM6 23h6v3H6zM1 30h11v3H1z"/>',
  push: '<path d="M20 17h10V9l15 15-15 15v-8H20z"/><path d="M4 12h5v24H4zM12 15h4v18h-4z"/>',
  lava: '<path d="M24 3c3 9 14 14 14 26a14 14 0 0 1-28 0c0-6 4-9 6-14 2 4 3 5 5 6 2-6 1-11 3-18z"/>',
  feast: '<circle cx="14" cy="16" r="7"/><circle cx="34" cy="16" r="7"/><path d="M3 40c0-10 5-14 11-14s11 4 11 14zM27 40c0-6-1-9-3-12 2-1 6-2 10-2 6 0 11 4 11 14z"/>',
  feet: '<ellipse cx="16" cy="32" rx="7" ry="11"/><ellipse cx="33" cy="18" rx="7" ry="11"/><path d="M33 47c-4 0-6-3-6-6 0-4 4-5 5-10 4 3 7 6 7 10 0 3-2 6-6 6z"/>',
  stars: '<path d="M31 17l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/><path d="M3 5l15 12-2 2zM16 2l10 9-2 2z"/>',
  flip: '<path d="M20 20H12v-8L1 24l11 12v-8h8zM28 20h8v-8l11 12-11 12v-8h-8z" transform="translate(48 0) scale(-1 1)"/>',
  echo: '<circle cx="13" cy="24" r="7"/><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M25 14a14 14 0 0 1 0 20M32 8a22 22 0 0 1 0 32M39 3a30 30 0 0 1 0 42"/></g>',
  potato: '<circle cx="21" cy="29" r="15"/><path d="M29 14l5-6 5 3" fill="none" stroke="currentColor" stroke-width="4"/><path d="M42 3l1 5 5 1-5 2-1 5-2-5-4-2 4-1z"/>',
  diet: '<circle cx="24" cy="8" r="6"/><path d="M20 16h8l-1 13 2 16h-4l-1-12-1 12h-4l2-16z"/><path d="M3 24l9-7v14zM45 24l-9-7v14z"/>',
  gift: '<path d="M5 20h16v24H5zM27 20h16v24H27zM3 12h18v6H3zM27 12h18v6H27z"/><path d="M24 11c-4-9-13-9-12-3 1 4 7 4 12 3zM24 11c4-9 13-9 12-3-1 4-7 4-12 3z"/>',
  eye: '<path d="M24 10C12 10 4 24 4 24s8 14 20 14 20-14 20-14S36 10 24 10zm0 5a9 9 0 1 1 0 18 9 9 0 0 1 0-18z" fill-rule="evenodd"/><circle cx="24" cy="24" r="5"/><path d="M10 9l3 4M24 3v4M38 9l-3 4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  clock: '<path d="M13 6l-9 8 9 8v-5h22v-6H13zM35 26l9 8-9 8v-5H13v-6h22z"/>',
  trade: '<path d="M4 6h17v17H4zM27 25h17v17H27z"/><path d="M27 8h9a5 5 0 0 1 5 5v7M21 40h-9a5 5 0 0 1-5-5v-7" fill="none" stroke="currentColor" stroke-width="4"/><path d="M36 18h10l-5 6zM2 30h10l-5-6z"/>'
};
const supSvg = k => '<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">' + SUP_ICON[k] + '</svg>';
let supN = Math.floor(Math.random() * 1000), supTm = 0;
function supPick(mode) { const q = /[?&]debug/.test(location.search) && /[?&]sup=(\w*)/.exec(location.search); supSet(''); supSet(q && (supOf(mode).includes(q[1]) || q[1] === 'none') ? q[1] : supRoll(mode)); }   // ?debug&sup=giant → 그 규칙으로 (시험용), sup=none → 평범한 판
function supGo(s) { if (s.mode === 'boss') return; s.u = ++supN * 32 + SUPN.indexOf(SUP) + 1; if (s.mode === 'arena') s.hold += 1; Gate.then(() => supShow(SUP)); }   // 아레나 첫 라운드는 카드를 볼 시간 1초를 더 준다
function supGot(s, u) { if (u === s.u) return; s.u = u; supSet(SUPN[u % 32 - 1] || ''); if (u) supShow(SUP); }
function supHide() { clearTimeout(supTm); $('supCard').hidden = true; }
function supShow(k) {
  const U = SUPS[k] || { n: '평범한 판', d: '늘 하던 대로 해요', c: '#dfe6f2' }, e = $('supCard'); supHide();
  e.style.setProperty('--c', U.c); e.innerHTML = '<div class="supIn"><div class="supBk">?</div><div class="supFr">' + supSvg(k) + '<b>' + U.n + '</b><span>' + U.d + '</span></div></div>';
  e.style.animationDelay = k ? '2.7s' : '1.6s'; e.hidden = false; supTm = setTimeout(supHide, k ? 3000 : 1900);
}

// 뜨거운 감자(머리 위 폭탄과 남은 초)와 선물 상자. 자리와 시간은 방장의 s.hot·s.gift를 그대로 그린다
let supBomb = null, supBox = null, supNum = null, supT0 = 0;
const SUPW = { eye: '곧 눈을 떠요', clock: '곧 자리가 바뀌어요', trade: '곧 스킬이 바뀌어요' };
function supTick(s, dt) {   // 시계로 도는 규칙 3개: 위쪽 가운데에 아이콘과 남은 초. 무궁화 꽃은 눈을 뜬 동안 화면 테두리가 분홍
  const w = s && !s.over && !s.gp && SUPW[SUP] && s.sw, e = $('supTick'); e.hidden = !w; $('supEdge').hidden = !(w && w.on); if (!w) { supT0 = 9; return; }
  const n = Math.ceil(w.t), sig = SUP + (w.on ? 'on' : n); if (e.dataset.s === sig) return; e.dataset.s = sig; e.style.setProperty('--c', SUPS[SUP].c); e.classList.toggle('on', !!w.on);
  e.innerHTML = supSvg(SUP) + '<b>' + (w.on ? '멈춰!' : SUPW[SUP] + (n > 0 ? ' ' + n : '')) + '</b>'; if (!w.on && n < supT0) { supT0 = n; snd('cd', { v: .9, gap: 200 }); }
}
function supFrame(s, dt) {
  supTick(s, dt);
  const B = s && !s.over && s.hot, g = s && !s.over && s.gift;
  if (B && !supBomb) {
    supBomb = new T3.Group(); const b = mesh(new T3.SphereGeometry(.55, 14, 10), mat(0x2a2f3d, { emissive: 0xff3a1a, emissiveIntensity: 0 }).clone()), f = mesh(new T3.CylinderGeometry(.05, .05, .3, 6), 0xd8b070); f.position.y = .65; supBomb.add(b, f); supBomb.ball = b; scene.add(supBomb);
    supNum = document.createElement('div'); supNum.id = 'supNum'; document.body.append(supNum);
  }
  if (supBomb) {
    supBomb.visible = !!B; supNum.hidden = !B;
    if (B) {
      const h = HV[B.i], n = Math.max(0, Math.ceil(B.t)), x = X(h.x), z = Z(h.y), y = (h.top || 2.55) + 2.3, hot = n <= 5, q = hot ? .5 + .5 * Math.sin(idleT * 14) : 0;
      supBomb.position.set(x, y, z); supBomb.scale.setScalar(1 + .25 * q); supBomb.ball.material.emissiveIntensity = q; if (rnd() < .5) emit(x, y + .7, z, 'fire', 1, .6, .8);
      const p = scr(x, y, z); supNum.textContent = n; supNum.style.color = hot ? '#ff6a4a' : '#fff'; supNum.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) translate(-50%,-50%)';
    }
  }
  if (g && !supBox) {
    supBox = new T3.Group(); const b = mesh(new T3.BoxGeometry(.9, .8, .9), 0xff7fae), r1 = mesh(new T3.BoxGeometry(.94, .84, .2), 0xfff2b0), r2 = mesh(new T3.BoxGeometry(.2, .84, .94), 0xfff2b0), k = mesh(new T3.SphereGeometry(.18, 8, 6), 0xfff2b0); k.position.y = .5;
    const e = new T3.Mesh(G.ring, fmat(0xff9ac0, .8)); e.rotation.x = -PI / 2; supBox.in = new T3.Group(); supBox.in.add(b, r1, r2, k); supBox.add(supBox.in, e); supBox.ring = e; scene.add(supBox);
  }
  if (supBox) {
    supBox.visible = !!g; if (!g) { supBox.id0 = 0; return; }
    if (supBox.id0 !== g.id) { supBox.id0 = g.id; supBox.t = g.t; }
    supBox.t = Math.min(g.t, supBox.t - dt); const t = Math.max(0, supBox.t);   // 손님은 받은 시간 사이를 부드럽게
    supBox.position.set(X(g.x), .06, Z(g.y)); supBox.in.position.y = .55 + t * 9 + (t ? 0 : .12 * Math.sin(idleT * 4)); supBox.in.rotation.y = idleT * 1.5; supBox.ring.scale.setScalar(CFG.sup.gift.r / U * (1 + .06 * Math.sin(idleT * 5)));
  }
}
function supEv(e) {
  if (e.k !== 'sup') return; const h = heroAt(e.b), x = X(h.x), z = Z(h.y);
  if (e.w === 'eye') snd('wv', { v: .8 });
  else if (e.w === 'seen') { float(h.x, h.y, '들켰다!', 'burn', '', 3.6); if (e.b === Game.me) shake = Math.max(shake, .15); }
  else if (e.w === 'clock') { for (const i of [0, 1]) { const q = Game.s.p[i]; float(q.x, q.y, '자리 바뀜!', 'gold', '', 3.6); } }
  else if (e.w === 'trade') {   // l: [방장이 받은 스킬, 손님이 받은 스킬]
    if (typeof aimStop === 'function') aimStop(false); snd('card', { v: .8 });
    for (const i of [0, 1]) { const q = heroAt(i), D = SK[SKI[e.l[i]]]; float(q.x, q.y, D.n + ' 받음!', 'gold', '', 3.6); }
    const b = $(SLOTS[e.n]); if (b) { b.classList.remove('supGot'); void b.offsetWidth; b.classList.add('supGot'); }
  }
  else if (e.w === 'pass') { float(h.x, h.y, '폭탄 받음!', 'burn', '', 3.6); ringFx(x, z, 1.8, 0xff9a4a, .35); snd('ready', { x: h.x, y: h.y }); }
  else if (e.w === 'bomb') { burst(x, 1, z, 0xff7a2a, 4, .4); ringFx(x, z, 3, 0xffb04a, .5); emit(x, 1, z, 'fire', 24, 6, 4); shake = Math.max(shake, .3); snd('blast', { x: h.x, y: h.y }); }
  else { const c = [0x5aa8ff, 0xffe06a, 0x9fe8ff, 0x6af08a][e.n]; float(h.x, h.y, GIFTS[e.n] + '!', 'gold', '', 3.4); ringFx(X(e.x), Z(e.y), 2, c, .5); stars(x, 1, z, 14, [c, 0xffffff], 3, 4, .5); snd('card', { x: h.x, y: h.y }); }
}
