// ---------- 시안 85: 우두머리의 힘 화면 (받은 카드 · 왼쪽 위 목록 · 안티 개수 · 분신) ----------
// 우두머리마다 힘이 하나씩 정해져 있다 (rules.js의 LP_W). 야영지가 열리면 받은 힘이 카드 한 장으로 나온다. 수치는 CFG.wave.pow
// 밖에서 부르는 것: sxLp(render.js) · syncLp(ui.js 매 장면) · lpList(왼쪽 위 목록) · lpAnti(안티 버튼) · PowUI(ui.js) · FxLp.twin(render.js mkMinion)
{ const PA = (d, w = 2.3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, FI = d => `<path d="${d}" fill-rule="evenodd"/>`, CI = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
Object.assign(SKICON, {
  lptwin: CI(8.500, 7, 4) + FI('M1.500 21c0-6 3-8.500 7-8.500s7 2.500 7 8.500z') + `<g opacity=".55">${CI(17, 8, 3.200) + FI('M16.500 21h6c0-5-2-7.300-5.500-7.300-.8 0-1.500.1-2 .4 1 1.700 1.500 4 1.500 6.900z')}</g>`,
  lpanti: FI('M9 1l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V4z') + PA('M20 5v5c0 6-3 10-8 12.500', 2.400),
  lppois: FI('M12 1c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13zM9 12a1.600 1.600 0 1 0 0 3.200A1.600 1.600 0 0 0 9 12zM15 12a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200z'),
  lpslow: PA('M3 5h11a3 3 0 1 0-3-3M3 11h16a3 3 0 1 1-3 3M3 17h8a3 3 0 1 1-3 3', 2.200),
  lpstun: FI('M12 1l2.600 6 6.400.500-4.900 4.200L17.700 18 12 14.600 6.300 18l1.600-6.300L3 7.500 9.400 7z') + PA('M5 21.500h14', 2.200) });
}
// 소굴 혜택 아이콘 (chief.js)
{ const q = (d, x = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` + x;
Object.assign(SKICON, { lb0: q('M4 22h16M6 22V9h12v13M4 9V4h3v2h3V4h4v2h3V4h3v5z'), lb1: q('M5 19L18 6M18 6h-5M18 6v5M4 15l5 5'), lb2: q('M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13zM9 16c.5 1.500 1.500 2.300 3 2.500'), lb3: q('M12 7v5l3.500 2.500M21 12a9 9 0 1 1-3-6.700M21 2v4.500h-4.500') }); }
const PW_BOSS = { 5: ['늑대 대장', 'e', '#ffb35a'], 10: ['성채 골렘', 'bossB', '#c9d3df'], 15: ['여왕벌', 'bossQ', '#ffd23a'], 20: ['땅굴 왕', 'bossK', '#e0a86a'], 25: ['거미 여왕', 'bossW', '#cdb4ff'] };
const pwP = v => Math.round(v * 100) + '%';
const PW = {   // [이름, 카드 글]. 글은 함수: 수치는 CFG.wave.pow에서 읽는다
  twin: ['분신', C => '나와 똑같이 생긴 분신이 곁에서 싸워요. 체력과 공격은 내 ' + pwP(C.twin.k) + '예요'],
  anti: ['안티 두 개', C => '안티를 ' + C.anti.n + '개까지 모아 둬요'],
  pois: ['독', C => '공격이 맞으면 ' + pwP(C.pois.p) + ' 확률로 독에 걸려요'],
  slow: ['느려짐', C => '공격이 맞으면 ' + pwP(C.slow.p) + ' 확률로 느려져요'],
  stun: ['기절', C => '공격이 맞으면 ' + pwP(C.stun.p) + ' 확률로 기절해요'] };
const pwCol = id => PW_BOSS[Object.keys(LP_W).find(w => LP_W[w] === id)][2];
const lpList = (s, p) => s.mode === 'wave' ? (p.lp || []).map(id => ['lp' + id, pwCol(id), PW[id][0] + (id === 'twin' && p.lpD > 0 ? ' · ' + Math.ceil(p.lpD) + '초' : '')]) : [];
// 안티 버튼: 지금 쓸 수 있는 개수를 모서리에 적고, 다음 것이 차는 만큼 테두리가 찬다
function lpAnti(b, id, v, cd, st) {
  const on = id === 'anti' && v.lp && v.lp.includes('anti'); let q = b.querySelector('.anN'); if (!on) { if (q) q.remove(); return; }
  if (!q) { q = document.createElement('span'); q.className = 'anN'; b.append(q); } const t = String((cd > .05 ? 0 : 1) + (st || 0)); if (q.textContent !== t) q.textContent = t;
}

// ---- 받은 힘 카드 (야영지) ----
const PowUI = (() => {
  const css = document.createElement('style'); css.textContent = `
  .pad .sk .anN{position:absolute;z-index:2;left:2px;top:-13px;min-width:25px;height:25px;border-radius:13px;background:#ffd166;color:#2a1a0c;font:700 17px/25px Jua,sans-serif;text-align:center;box-shadow:0 0 0 2px #14223c;pointer-events:none}
  #pow{position:fixed;inset:0;z-index:47;display:grid;place-items:center;background:#08101fe6;color:#fff;font-family:Jua,"Malgun Gothic",sans-serif;line-height:1.35;padding:max(12px,var(--safe-top)) max(14px,var(--safe-right)) max(14px,var(--safe-bottom)) max(14px,var(--safe-left));overflow:auto;touch-action:manipulation}#pow[hidden]{display:none}
  #pow .pw-p{width:min(100%,370px);display:grid;justify-items:center;text-align:center;gap:14px;padding:22px 20px 20px;border-radius:26px;background:linear-gradient(#2b5290,#18325f);box-shadow:inset 0 0 0 4px var(--c),0 7px 0 #0b1a36;animation:cpUp .25s ease-out}
  .pw-p img{width:128px;height:128px;object-fit:contain}.pw-p h3{margin:0;font-weight:400;font-size:17px;color:#cfe0ff}.pw-n{display:flex;align-items:center;gap:12px;font-size:30px}.pw-n i{width:54px;height:54px;border-radius:16px;background:var(--c);color:#2a1a0c;display:grid;place-items:center}.pw-n svg{width:34px;height:34px;fill:currentColor}
  .pw-p p{margin:0;font-size:18px;word-break:keep-all;color:#eaf1ff}#pow button{border:0;width:100%;min-height:54px;border-radius:16px;background:#ffd166;color:#2a1a0c;font:400 20px Jua,sans-serif;box-shadow:0 4px 0 #a9782a;cursor:pointer}#pow button:focus-visible{outline:3px solid #fff;outline-offset:3px}
  @media (orientation:landscape) and (max-height:520px){#pow .pw-p{width:min(100%,560px);grid-template-columns:150px 1fr;justify-items:start;text-align:left;gap:8px 18px;padding:18px 22px}.pw-p img{grid-row:1/5;align-self:center;width:150px;height:150px}}`; document.head.append(css);
  const box = document.createElement('div'); box.id = 'pow'; box.hidden = true; document.body.append(box); let sig = '';
  function open(w) {
    const id = LP_W[w], [n, im, c] = PW_BOSS[w]; box.style.setProperty('--c', c);
    box.innerHTML = '<div class="pw-p" role="dialog" aria-label="우두머리의 힘"><img src="' + 'img/mon/' + im + '.webp' + '" alt=""><h3>' + n + '의 힘을 얻었어요</h3><div class="pw-n"><i>' + icon('lp' + id) + '</i>' + PW[id][0] + '</div><p>' + PW[id][1](CFG.wave.pow) + '</p><button type="button">좋아요</button></div>'; box.hidden = false; snd('open');
  }
  const close = () => { box.hidden = true; box.innerHTML = ''; }; box.addEventListener('click', e => { if (e.target.closest('button') || e.target === box) close(); });
  function frame(s) { const id = s && s.camp && !s.over && LP_W[s.wave], p = id && s.p[Game.me], g = p && p.lp && p.lp.includes(id) ? String(s.wave) : ''; if (g !== sig) { sig = g; if (g) open(+g); else if (!box.hidden) close(); } }   // 야영지가 열리면 한 번 나온다
  return { open, close, frame, get on() { return !box.hidden; } };
})();

// ---- 분신과 이펙트 ----
const FxLp = (() => {
if (!T3) return { twin: () => null };
const BLUE = new T3.Color(0x8ec9ff);
function twin(m) {   // 내 영웅 모델을 푸른빛으로 조금 작게
  const c = mkHero(heroOf(m.tm), TEAMC[0], 0x8a8f98), g = new T3.Group(), seen = new Map(); g.add(c.g); g.scale.setScalar(.88);
  c.g.traverse(o => { if (!o.isMesh || !o.material || Array.isArray(o.material)) return; let q = seen.get(o.material); if (!q) { q = o.material.clone(); if (q.color) q.color.lerp(BLUE, .55); if (q.emissive) q.emissive.set(0x1c4a86); q.transparent = true; q.opacity = Math.min(q.opacity, .82); seen.set(o.material, q); } o.material = q; });
  const H = { g: c.g, kn: c.kn, x: m.x, y: m.y, far: basicRange(Game.s.p[m.tm]) > 120 }; let ak = m.ak | 0; g.userData.H = H;
  g.userData.tick = (v, m, mv, dt) => {
    if (v.tl) { v.tl.remove(); v.tl = null; } H.x = v.x; H.y = v.y;
    if ((m.ak | 0) !== ak) { ak = m.ak | 0; const t = near(m); if (t) v.face = Math.atan2(t.x - v.x, t.y - v.y); twinAct(H); if (t && !H.far) slashFx(v.wx ?? X(v.x), v.wz ?? Z(v.y), v.face, .4, 0x8ec9ff, .7); }
    heroAnim(H, m, dt);
  };
  return g;
}
function near(m) { let b = null, bd = 260; for (const t of Game.s.m) if (t.hp > 0 && foes(Game.s, m.tm, t.tm)) { const d = Math.hypot(t.x - m.x, t.y - m.y); if (d < bd) { bd = d; b = t; } } return b; }
function sx(e) {
  if (!e.w || e.w.slice(0, 2) !== 'lp') return false; const x = X(e.x), z = Z(e.y);
  if (e.w === 'lpTwin') { vring(x, 1, z, 0, 0x8ec9ff, 1.5, .4); stars(x, 1, z, 10, [0x8ec9ff, 0xffffff], 3, 3, .45); snd('summon', { x: e.x, y: e.y, v: .6 }); return true; }
  if (e.w === 'lpCast') {
    const m = Game.s.m.find(q => q.ty === 'I' && q.tm === e.a), v = m && MV.get(m.id), id = SKI[e.id], c = SKILL_CARDS[id], face = Math.atan2(e.dx, e.dy); if (v) { v.face = face; twinAct(v.g.userData.H, e.id, e.a); }
    if (c && !SIAN27.has(bid(id)) && !isSkill28(id)) runFx(e, { x, z, face, h: null, S: SK[id] }, c.fx.filter(q => !['banner', 'ghosts', 'swing', 'leave', 'trail', 'buff', 'stabs'].includes(q[0]))); return true;
  }
  return false;
}
// 떼(한꺼번에 그리는 꼬마들)는 render.js가 상태를 안 그린다: 독·느려짐·기절을 작은 알갱이로 보여 준다
function sync(s, now, dt) {
  if (s.mode !== 'wave' || !Game.s.p[Game.me].lp?.length) return;
  for (const m of s.m) if (m.ty === 'l' && m.hp > 0) { const f = m.f || 0; if ((m.psn || 0) > 0 && rnd() < dt * 3) emit(X(m.x), .7, Z(m.y), 'poison', 1, .5, 1.2); if ((m.slow > 0 || f & 1) && rnd() < dt * 2) emit(X(m.x), .3, Z(m.y), 'ice', 1, .3, 1); if ((m.stun > 0 || f & 2) && rnd() < dt * 5) emit(X(m.x), 1, Z(m.y), 'light', 1, .8, .6); }
}
return { twin, sx, sync };
})();
const sxLp = FxLp.sx || (() => false), syncLp = FxLp.sync || (() => {});
