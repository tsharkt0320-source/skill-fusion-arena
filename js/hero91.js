// ---------- 영웅 대표 패시브의 이름과 왼쪽 위 목록, 오린의 오가는 혼 (시안 91). 웨이브 특기 셋은 2026-12-26 사용자 요청으로 뺐다 ----------
// 패시브 판정은 rules.js의 heroPs·heroV, 두 번에 나눠 맞는 기본 공격은 baseHit·stepBase2, 모델은 models/hero/*.glb (hero.js가 불러온다)
// 밖에서 부르는 것: Fx91.soul(기본 공격 혼) · Fx91.back(혼이 돌아옴) · heroPsTxt(로비 이야기 창) · heroPsList(왼쪽 위 목록)
// 영웅 패시브 여섯 (2026-12-26 사용자): 수치는 CFG.heroPs, 판정은 rules.js의 heroPs·heroV
const HPS = { mage: ['aCd', '#8ec5ff', '쿨타임', '나와 친구의 스킬 쿨타임이', '줄어요', -1], war: ['aPow', '#ff9d6e', '공격력', '나와 친구가 주는 피해가', '늘어요', 1], arch: ['aAtk', '#ffe06e', '공격 속도', '나와 친구의 기본 공격이', '빨라져요', 1], nea: ['aSpd', '#b9f06e', '이동 속도', '나와 친구의 걷는 속도가', '빨라져요', 1], tor: ['aDef', '#c8d2e0', '받는 피해', '나와 친구가 받는 피해가', '줄어요', -1], ori: ['skel', '#8ff0dc', '소환 시간', '나와 친구가 소환한 것이', '오래 남아요', 1] };
const heroPsTxt = id => { const c = HERO_CLS[id], T = HPS[c], D = CFG.heroPs[c], pc = v => Math.round(v * 100) + '%'; return T[3] + ' ' + pc(D.v) + ' ' + T[4] + '. 1대1 아레나에서는 나만 받는 대신 ' + pc(D.ar) + '예요'; };
function heroPsList(s, p) {   // 왼쪽 위 목록: 내 것과 친구 것
  return [p].concat(s.co || s.tv ? s.p.filter(q => q !== p && q.cls !== p.cls && (s.co || same(s, s.p.indexOf(q), Game.me))) : []).filter(q => { const D = CFG.heroPs[q.cls]; return D && heroV(p, D.id) > 0; }).map(q => { const T = HPS[q.cls], v = heroV(p, CFG.heroPs[q.cls].id); return [T[0], T[1], T[2] + ' ' + (T[5] < 0 ? '-' : '+') + Math.round(v * 100) + '%' + (q === p ? '' : ' · 친구')]; });
}
const Fx91 = (() => {
  if (!T3) return { soul: () => null, back() {} };
  const TEAL = 0x8ff0dc;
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
  return { soul, back };
})();
