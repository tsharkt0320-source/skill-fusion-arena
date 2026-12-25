// ---------- 새 영웅 셋의 특기와 기본 공격 모습 (시안 91 나가나): 그림자 네아 · 바위심장 브로크 · 뼈피리 오린 ----------
// 판정은 rules.js "새 영웅의 특기"(baseHit·stepBase2·stoneOn), 수치는 CFG.wave.trait와 CFG.wave.ba.st, 모델은 models/hero/*.glb (hero.js가 불러온다)
// 밖에서 부르는 것: sxH91(render.js) · Fx91.sync(ui.js 매 장면) · Fx91.soul(기본 공격 혼) · Fx91.back(혼이 돌아옴) · Fx91.pal(유령) · traitList(왼쪽 위 목록) · traitTxt(로비 이야기 창)
{ const q = (d, x = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>` + x;
Object.assign(SKICON, { nhnea: q('M14 3l7-1-1 7-9 9-5-5zM4 15l5 5M3 21l3.500-3.500') + '<path d="M2 5h7M1 9h5" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".6"/>', nhtor: q('M12 21C5 16 2 12.500 2 8.500 2 5 4.500 3 7 3c2 0 4 1.200 5 3 1-1.800 3-3 5-3 2.500 0 5 2 5 5.500 0 4-3 7.500-10 12.500zM12 7l-2 4 4 2-2 4'), nhori: q('M5 21V10a7 7 0 0 1 14 0v11l-3-2.500-2 2.500-2-2.500L10 21l-2-2.500z', '<circle cx="9.500" cy="10.500" r="1.500"/><circle cx="14.500" cy="10.500" r="1.500"/>') }); }
const TRAIT = {   // [이름, 색, 설명]
  nea: ['그림자 걸음', '#b58cff', C => '이동 스킬을 쓰고 ' + C.shade.t + '초 안에 때리면 그 한 번이 ' + Math.round(C.shade.k * 100) + '% 더 아파요'],
  tor: ['돌 심장', '#7fd4ff', C => C.stone.t + '초 동안 안 맞으면 다음 한 번은 ' + (C.stone.k === .5 ? '절반' : Math.round(C.stone.k * 100) + '%') + '만 아파요'],
  ori: ['묘지 친구', '#8ff0dc', C => '기본 공격을 ' + C.pal.n + '번 맞히면 작은 유령이 ' + C.pal.t + '초 동안 같이 싸워요']
};
// 영웅 패시브 여섯 (2026-12-26 사용자): 수치는 CFG.heroPs, 판정은 rules.js의 heroPs·heroV
const HPS = { mage: ['aCd', '#8ec5ff', '쿨타임', '나와 친구의 스킬 쿨타임이', '줄어요', -1], war: ['aPow', '#ff9d6e', '공격력', '나와 친구가 주는 피해가', '늘어요', 1], arch: ['aAtk', '#ffe06e', '공격 속도', '나와 친구의 기본 공격이', '빨라져요', 1], nea: ['aSpd', '#b9f06e', '이동 속도', '나와 친구의 걷는 속도가', '빨라져요', 1], tor: ['aDef', '#c8d2e0', '받는 피해', '나와 친구가 받는 피해가', '줄어요', -1], ori: ['skel', '#8ff0dc', '소환 시간', '나와 친구가 소환한 것이', '오래 남아요', 1] };
const heroPsTxt = id => { const c = HERO_CLS[id], T = HPS[c], D = CFG.heroPs[c], pc = v => Math.round(v * 100) + '%'; return T[3] + ' ' + pc(D.v) + ' ' + T[4] + '. 아레나에서는 나만 받는 대신 ' + pc(D.ar) + '예요'; };
function heroPsList(s, p) {   // 왼쪽 위 목록: 내 것과 친구 것
  return [p].concat(s.co ? s.p.filter(q => q !== p && q.cls !== p.cls) : []).filter(q => { const D = CFG.heroPs[q.cls]; return D && heroV(p, D.id) > 0; }).map(q => { const T = HPS[q.cls], v = heroV(p, CFG.heroPs[q.cls].id); return [T[0], T[1], T[2] + ' ' + (T[5] < 0 ? '-' : '+') + Math.round(v * 100) + '%' + (q === p ? '' : ' · 친구')]; });
}
const ghostOf = (s, i) => s.m.find(m => m.ty === 'U' && m.tm === i && m.hp > 0);
const traitTxt = id => TRAIT[id] ? TRAIT[id][0] + ': ' + TRAIT[id][2](CFG.wave.trait) : '';
function traitList(s, p) {
  const T = s.mode === 'wave' && TRAIT[p.cls]; if (!T) return []; const i = s.p.indexOf(p);
  return [['nh' + p.cls, T[1], T[0] + (p.cls === 'nea' ? p.nsT > 0 ? ' · 지금!' : '' : p.cls === 'tor' ? stoneOn(s, p) ? ' · 준비됨' : '' : ghostOf(s, i) ? ' · 싸우는 중' : ' ' + (p.plN || 0) + '/' + CFG.wave.trait.pal.n)]];
}
const Fx91 = (() => {
  if (!T3) return { sync() {}, clear() {}, sx: () => false, soul: () => null, back() {}, pal: () => null };
  const TEAL = 0x8ff0dc, VIO = 0x7a4fd0, BLUE = 0x7fd4ff, HOLD = [null, null];
  // 꼬마 유령: 둥근 머리 + 물결치는 자락 + 까만 눈
  const BODY = new T3.LatheGeometry([[.02, -.42], [.20, -.46], [.30, -.36], [.33, -.10], [.33, .10], [.26, .28], [.13, .38], [0, .41]].map(a => new T3.Vector2(a[0], a[1])), 16);
  const EYE = new T3.SphereGeometry(.05, 8, 8), INK = new T3.MeshBasicMaterial({ color: 0x14283a });
  const gm = {}; const ghostM = c => gm[c] || (gm[c] = new T3.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: .45, transparent: true, opacity: .9 }));
  function ghost(c, k = 1) { const g = new T3.Group(), b = new T3.Mesh(BODY, ghostM(c)); g.add(b); for (const s of [-1, 1]) { const e = new T3.Mesh(EYE, INK), a = new T3.Mesh(EYE, ghostM(c)); e.scale.set(1, 1.5, .7); e.position.set(s * .12, .08, .30); a.scale.set(1.6, 1.1, 1.6); a.position.set(s * .36, -.06, .06); g.add(e, a); } g.scale.setScalar(k); return g; }
  const soul = () => ghost(TEAL, .62);
  function back(e) {   // 맞힌 자리에서 주인에게 돌아온다 (둘째 번의 피해는 규칙이 센다)
    const h = heroAt(e.a), o = soul(), x = X(e.x), z = Z(e.y); if (!h) return; let px = x, pz = z;
    addFx(o, .34, (f, k) => { const q = heroAt(e.a) || h, tx = X(q.x), tz = Z(q.y), side = Math.sin(k * PI) * .5, dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz) || 1, nx = x + dx * k - dz / d * side, nz = z + dz * k + dx / d * side; o.position.set(nx, 1.1 + side * .3, nz); o.rotation.y = Math.atan2(nx - px, nz - pz); px = nx; pz = nz; o.scale.setScalar(.62 * (1 - k * .35)); });
  }
  function pal(m) {   // 묘지 친구
    const g = new T3.Group(), b = ghost(0xb9a2ff, 1.15), sh = new T3.Mesh(G.blob, blobM); sh.rotation.x = -PI / 2; sh.position.y = .03; sh.scale.setScalar(.5); g.add(b, sh); let ak = m.ak | 0, hit = 0;
    g.userData.tick = (v, m, mv, dt, now) => { if ((m.ak | 0) !== ak) { ak = m.ak | 0; hit = 1; } hit = Math.max(0, hit - dt * 4); const a = Math.sin(hit * PI); b.position.set(0, .82 + Math.sin(now / 260 + m.id) * .1, a * .5); b.rotation.x = a * .5; };
    return g;
  }
  function sx(e) {
    if (!e.w || e.w.slice(0, 2) !== 'nh') return false; const x = X(e.x), z = Z(e.y), at = { x: e.x, y: e.y }, mine = e.a === Game.me;
    if (e.w === 'nhShade') { const h = heroAt(e.a), a = Math.atan2(x - X(h.x), z - Z(h.y)); streak(X(h.x), Z(h.y), x, z, VIO, .5, .3); for (const r of [-.5, .5]) slashFx(X(h.x), Z(h.y), a + r, .7, 0x66e0d0, 1.25); stars(x, 1, z, 9, [0xb58cff, 0x66e0d0], 4, 2.5, .4); snd('hit2', { ...at, v: mine ? .8 : .45 }); }
    else if (e.w === 'nhStone') { const h = heroAt(e.a), hx = X(h.x), hz = Z(h.y); vring(hx, 1, hz, 0, BLUE, 1.3, .3); emit(hx, 1, hz, 'plain', 12, 3, 3, 0xb8b0a4); stars(hx, 1, hz, 8, [BLUE, 0xffffff], 3.5, 2.5, .4); snd('blk', { ...at, v: mine ? .8 : .4 }); }
    else if (e.w === 'nhPal') { ringFx(x, z, 1, 0xb9a2ff, .4); stars(x, .8, z, 8, [0xb9a2ff, 0xffffff], 2.5, 3, .4); snd('summon', { ...at, v: mine ? .55 : .3 }); }
    return true;
  }
  const heart = () => { const g = new T3.Group(); for (const [r, o] of [[.09, .95], [.2, .3]]) g.add(new T3.Mesh(new T3.SphereGeometry(r, 12, 10), fmat(BLUE, o))); return g; };
  function sync(s, now, dt) {   // 준비된 동안의 모습: 네아는 발밑의 그림자 연기, 브로크는 가슴의 돌빛
    for (let i = 0; i < 2; i++) {
      const p = s.p[i], h = HV[i], live = p && h && p.hp > 0 && h.g.visible && s.mode === 'wave', st = live && p.cls === 'tor' && stoneOn(s, p);
      if (live && p.cls === 'nea' && p.nsT > 0 && rnd() < dt * 26) emit(X(h.x), .35 + rnd() * .9, Z(h.y), 'plain', 1, .7, .8, rnd() < .5 ? VIO : 0x66e0d0);
      if (!st) { if (HOLD[i]) { release27(HOLD[i]); HOLD[i] = null; } continue; }
      if (!HOLD[i]) { HOLD[i] = heart(); scene.add(HOLD[i]); } const a = h.face || 0; HOLD[i].position.set(X(h.x) + Math.sin(a) * .42, .78, Z(h.y) + Math.cos(a) * .42); HOLD[i].scale.setScalar(1 + Math.sin(now / 420) * .1);
    }
  }
  function clear() { HOLD.forEach((o, i) => { if (o) release27(o); HOLD[i] = null; }); }
  return { sync, clear, sx, soul, back, pal };
})();
const sxH91 = e => Fx91.sx(e);
