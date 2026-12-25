// ---------- 시안 87: 기본 공격 키우기 화면 (여럿 때리기 이펙트 · 야영지 "기본 공격" 칸) ----------
// 판정과 수치는 rules.js "기본 공격 키우기"(buSpread·buAtk·buCd)와 CFG.wave.ba. 여기는 그리기만 한다
// 밖에서 부르는 것: sxBa(render.js) · baBody(camp.js). ba0 보통, ba1·ba2 큰 한 방(첫째·둘째 단계)
const BA_NM = { war: ['기사', '앞을 넓게 베어요', '회오리 베기', '내 둘레를 한 바퀴 크게 베어요'], mage: ['마녀', '구슬이 터져 둘레까지 맞아요', '큰 별 터짐', '별이 훨씬 크게 터져요'], arch: ['사냥꾼', '화살이 뒤까지 뚫고 가요', '세 갈래 화살', '화살 세 발이 부채처럼 뚫고 가요'],
  nea: ['암살자', '두 번 빠르게 베어요', '그림자 칼춤', '내 둘레를 두 번 돌며 베어요'], tor: ['수호자', '망치로 앞을 크게 쳐요', '땅 울리기', '내 둘레 땅을 모두 울려요'], ori: ['소환사', '혼이 오가며 뚫고 가요', '혼 셋 보내기', '혼 셋이 부채처럼 오가요'] };
const BA_IC = {
  pow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 2l-1 5-9 9-3-3 9-9zM6.500 12.500l5 5-1.800 1.800-1.700-1.700L5 20.600 3.400 19l3-3-1.700-1.700z"/></svg>',
  spd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 1L4 14h6l-1 9 10-14h-7z"/></svg>',
  wide: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4C6.500 4 2 8 1 14c3-4 7-6 11-6s8 2 11 6C22 8 17.500 4 12 4zm0 8c-2.800 0-5 1.500-6.500 4.500 2-1.500 4-2.200 6.500-2.200s4.500.7 6.500 2.200C17 13.500 14.800 12 12 12z"/></svg>' };
function baBody(p, n, off) {
  const C = CFG.wave.ba, S = buSt(p); if (!S) return '<div class="cp-bd"></div>';
  const N = BA_NM[p.cls], t = buN(p), lv = buBig(p), next = C.big.at[lv], pc = v => Math.round(v * 100), dmg = Math.round(NH(CFG.hero.atkDmg * lvScale(p.lv) * buAtk(p))), ps = (1 / buCd(p)).toFixed(2);
  const row = (j, k, name, now, add) => '<div class="cp-row"><i>' + BA_IC[k] + '</i><div><b>' + name + ' <em>' + p.bu[j] + '/' + C.cap + '</em></b><span>' + now + '</span></div><button data-a="b,' + j + '"' + off(n < 1 || p.bu[j] >= C.cap) + '>' + (p.bu[j] >= C.cap ? '최고' : add) + '</button></div>';
  return '<div class="cp-bd cp-ba"><div class="ba-big' + (lv ? ' on' : '') + '"><b>' + N[2] + (lv === 2 ? ' 2단계' : '') + '</b><span>' + (lv ? C.big.every[lv - 1] + '번째 공격마다 ' + N[3] : t + '/' + C.big.at[0] + '점을 모으면 ' + C.big.every[0] + '번째 공격마다 ' + N[3]) + (lv === 1 ? '. ' + C.big.at[1] + '점이면 ' + C.big.every[1] + '번째마다, 더 넓게' : '') + '</span><i style="--v:' + Math.min(100, t / C.big.at[1] * 100) + '%;--m:' + C.big.at[0] / C.big.at[1] * 100 + '%"></i></div>' +
    row(0, 'pow', '힘', '한 방 피해 ' + dmg, '+' + pc(C.pow) + '%') + row(1, 'spd', '빠르기', '1초에 ' + ps + '번', '+' + pc(C.spd) + '%') + row(2, 'wide', '넓이', N[1], '+' + pc(C.wide) + '%') + '</div>';
}
{ const css = document.createElement('style'); css.textContent = `.cp-ba .cp-row em{font-style:normal;color:#ffe08a;font-size:14px;margin-left:4px}#camp nav button{white-space:nowrap}
  .ba-big{background:#0a173099;border-radius:16px;padding:9px 14px 12px;display:grid;gap:3px}.ba-big b{font-weight:400;font-size:18px;color:#cfe0ff}.ba-big.on b{color:#ffd166}.ba-big span{font-size:14.5px;line-height:1.35;color:#dbe7ff;word-break:keep-all}
  .ba-big i{height:9px;margin-top:5px;border-radius:5px;background:linear-gradient(#ffd166,#ffd166) 0/var(--v) 100% no-repeat,#0a1730;position:relative}.ba-big i:after{content:"";position:absolute;left:var(--m);top:-3px;width:3px;height:15px;border-radius:2px;background:#fff}
  @media (max-width:380px){#camp nav button{font-size:16px}}@media (orientation:landscape) and (max-height:520px){.ba-big{padding:6px 12px 8px}.ba-big span{font-size:13.5px}}`; document.head.append(css); }

const sxBa = (() => {
  if (!T3) return () => false;
  const BLADE = new T3.RingGeometry(1.36, 1.6, 30, 1, -1.05, 2.1), EDGE = new T3.RingGeometry(1.54, 1.6, 30, 1, -1.05, 2.1);
  const COL = { war: 0xbfe0ff, mage: 0xc48bff, arch: 0xffce6a, nea: 0x66e0d0, tor: 0xffc27a, ori: 0x8ff0dc }, TURN = seats(() => 0);
  // 앞을 넓게 베는 칼자국: 반달 하나가 옆으로 쓸고 지나간다 (번쩍임 없이 옅어진다)
  function fan(x, z, face, r, c, turn, life) {
    const o = new T3.Group(), yaw = new T3.Group(), a = new T3.Mesh(BLADE, fmat(c, .6)), b = new T3.Mesh(EDGE, fmat(0xffffff, .85)); a.rotation.x = b.rotation.x = -PI / 2; yaw.add(a, b); o.add(yaw); o.position.set(x, .95, z); o.rotation.y = face; o.scale.setScalar(r * .62);
    addFx(o, life, (f, k) => { yaw.rotation.y = -PI / 2 + (turn ? -k * PI * 2 : (k - .5) * 1.7); a.material.opacity = .6 * (1 - k * k); b.material.opacity = .85 * (1 - k * k); });
  }
  const line = (x, z, a, L, c, w) => { const x2 = x + Math.sin(a) * L, z2 = z + Math.cos(a) * L; streak(x, z, x2, z2, c, w, .28); beam(x, 1, z, x2, 1, z2, c, w * .35, .2); };
  return e => {
    if (!e.w || e.w.length !== 3 || e.w.slice(0, 2) !== 'ba' || !'012'.includes(e.w[2])) return false;
    const big = +e.w[2], s = Game.s, p = s.p[e.a], h = heroAt(e.a), cls = p && p.cls, c = COL[cls] || 0xffffff, x = X(e.x), z = Z(e.y), hx = X(h.x), hz = Z(h.y), face = Math.atan2(e.dx, e.dy), r = e.r / U, mine = e.a === Game.me;
    const S = p && buSt(p) || CFG.wave.ba.st.arch, t = TURN[e.a] ^= 1;
    if (S.cos !== undefined) {
      if (HV[e.a]) HV[e.a].swing = .15; fan(hx, hz, face, cls === 'nea' && t ? r * .85 : r, cls === 'nea' && t ? 0xb58cff : c, big, big ? .34 : .2); if (cls === 'tor') { ringFx(x, z, .9, c, .28); emit(x, .15, z, 'plain', 5, 2, 1.5, 0xb8b0a4); }
      if (big) { fan(hx, hz, face + PI, r, c, 1, .34); fan(hx, hz, face + PI / 2, r * .7, 0xffd166, 1, .3); ringFx(hx, hz, r, 0xffc24a, .4); emit(hx, .3, hz, 'plain', 10, r * 1.6, 2, 0xd8c39a); }
    } else if (!S.w) {
      ringFx(x, z, r, c, big ? .42 : .26); burst(x, .9, z, c, big ? 1.5 : 1.1, big ? .26 : .18); stars(x, .9, z, big ? 12 : 4, [c, 0xffe6ff], big ? 4.5 : 2.6, 2.5, .4);
      if (big) { decal(x, z, r, 0x9a5cff, .32, .5); ringFx(x, z, r * .6, 0xffe08a, .34); }
    } else {
      const L = Math.hypot(e.x - h.x, e.y - h.y) / U + r; if (big) { for (const a of [-S.sp, 0, S.sp]) line(hx, hz, face - a, L, c, .26); } else line(x, z, face, r, c, .16);
    }
    if (big) { snd(cls === 'mage' || cls === 'tor' ? 'blast' : cls === 'arch' ? 'arrow' : cls === 'ori' ? 'bolt' : 'slash', { v: mine ? .8 : .45, gap: 60, x: e.x, y: e.y }); if (mine) shake = Math.max(shake, .14); }
    return true;
  };
})();
