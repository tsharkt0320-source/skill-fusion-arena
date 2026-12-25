// 보스전의 나 (시안 81, 2026-12-25 사용자): 완벽한 순간의 장면과, 결과 화면의 "지난번의 나와 비교".
// 판정과 세는 것은 rules.js의 bossPerf·recTag·recOn·recHit, 손님에게는 끝날 때 상태의 rs로 간다. 기록은 이 기기에만 남는다 (sfa-boss)
// 깜박이지 않고 하얀 번쩍임도 없다. 게임 시간은 건드리지 않는다: 두 폰의 시간이 어긋나지 않게 카메라와 소리로만 순간을 늘린다
window.Past81 = (() => {
  const GOLD = 0xffc53d, KEY0 = 'sfa-boss', key = () => KEY0 + (ICEB ? '-ice' : '');
  // ---------- 장면 ----------
  const G = [null, null]; let zoom = 0;
  function halo(i) {   // 허리 높이의 금빛 고리: 세진 시간이 남은 만큼 이어진 호
    if (G[i]) return G[i]; const g = new T3.Group(), m = c => new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false, side: T3.DoubleSide });
    const arc = new T3.Mesh(new T3.RingGeometry(.62, .74, 48, 1), m(GOLD)); arc.rotation.x = -PI / 2; g.add(arc); g.arc = arc; g.last = -1; g.visible = false; scene.add(g); return G[i] = g;
  }
  const WD = [null, null];   // 구르는 동안에도 영웅 머리 위를 따라다니는 글자
  function word(i, t, sub) {
    const w = WD[i] ||= { d: el72('div', 'w81'), t: 9 }; w.d.textContent = t; if (sub) w.d.append(el72('small', '', sub)); w.d.classList.toggle('fr', i !== Game.me); labs.append(w.d); w.t = 0;
  }
  function perf(e) {
    const h = heroAt(e.b), x = X(h.x), z = Z(h.y), mine = e.b === Game.me;
    word(e.b, e.w ? '완벽 방어!' : '완벽 회피!', mine ? '다음 스킬 +30%' : '');
    ringFx(x, z, mine ? 2.6 : 1.8, GOLD, .5); stars(x, 1, z, mine ? 14 : 7, [GOLD, 0xffe9b0], 4.5, 3.2, .55); emit(x, .9, z, 'light', mine ? 12 : 5, 3, 2.6);
    snd('dodge', { v: mine ? 1 : .5, gap: 90, x: h.x, y: h.y }); if (mine) { zoom = 1; snd('blk', { v: .55, gap: 90, x: h.x, y: h.y }); }
  }
  function use(e) {   // 세진 스킬을 쓰는 순간
    const h = heroAt(e.b), x = X(h.x), z = Z(h.y), mine = e.b === Game.me; ringFx(x, z, 1.5, 0xff9a3c, .3); stars(x, 1.1, z, 9, [GOLD, 0xff9a3c], 5.5, 2, .4); if (mine) snd('hit2', { v: .7, gap: 90, x: h.x, y: h.y });
  }
  function frame(s, dt) {
    for (let i = 0; i < 2; i++) {
      const v = s && s.bo && s.p[i], k = v && v.hp > 0 && v.pf > 0 ? Math.min(1, v.pf / CFG.hero.pfT) : 0; if (!k) { if (G[i]) G[i].visible = false; continue; }
      const g = halo(i), n = Math.ceil(k * 24); g.visible = true; g.position.set(X(HV[i].x), .75, Z(HV[i].y)); if (n !== g.last) { g.last = n; g.arc.geometry.dispose(); g.arc.geometry = new T3.RingGeometry(.62, .74, 48, 1, PI / 2, PI * 2 * n / 24); }
    }
    if (zoom > 0 && s && s.bo) { zoom = Math.max(0, zoom - dt / .55); const k = Math.sin(Math.PI * Math.min(1, (1 - zoom) * 1.15 + .02)); if (k > 0) { const h = HV[Game.me]; cam.position.lerp(V9.set(X(h.x), 1, Z(h.y)), .09 * k); } } else zoom = 0;   // 살짝 다가갔다가 돌아온다
  }
  function words(s, dt) {   // 카메라를 옮긴 뒤 자리를 잡는다 (ui.js의 place44 다음)
    for (let i = 0; i < 2; i++) { const w = WD[i], h = HV[i]; if (!w || w.t > 1.1) continue; w.t += dt; if (w.t > 1.1 || !h || !s || !s.bo) { w.d.remove(); w.t = 9; continue; } place(w.d, X(h.x), h.labY + .55 + w.t * .25, Z(h.y), -100, w.t < .1 ? .6 + w.t * 4 : 1); w.d.style.opacity = w.t < .8 ? 1 : (1.1 - w.t) / .3; }
  }
  const V9 = new T3.Vector3();
  // ---------- 기록 ----------
  const NAME = { spear: '얼음창', spike: '고드름 줄', hole: '얼음 구멍', snow: '눈보라', slam: '내려치기', sweep: '휩쓸기', mark: '강한 한 방', line: '용암 줄기', ring: '불꽃 고리', share: '함께 막기', roar: '포효', safe: '용암 바다', quake: '땅울림', spread: '흩어지기', judge: '심판의 불', spin: '도는 마그마 벽', freeze: '사냥꾼의 눈', ash: '잿빛 폭풍', chain: '용암 사슬', pull: '끌어당기는 용암', out: '안팎 치기', rain: '용암 비', chase: '쫓는 용암', rage: '마지막 연타', tide: '용암 해일', seed: '불씨 밟기', cover: '바위 뒤에 숨기', memo: '순서 외우기', cord: '불 사슬', flip: '거꾸로 저주', crum: '무너지는 바닥', glyph: '같은 무늬로', shade: '그림자 술래', gaze: '돌이 되는 눈빛', link: '함께 묶인 줄', egg: '갇힌 친구', spell: '주문 끊기', thorn: '안티 갑옷', cub: '새끼 괴수', blow: '밀어내기', claw: '앞발', ball: '불덩이' };
  let mem = null;   // 저장이 막힌 창에서는 켜 둔 동안만 기억한다
  function load() { try { const t = localStorage.getItem(key()); if (t) return JSON.parse(t); } catch (e) {} return mem; }
  function save(d) { mem = d; try { localStorage.setItem(key(), JSON.stringify(d)); } catch (e) {} }
  function clear() { mem = null; try { localStorage.removeItem(key()); } catch (e) {} }
  function mine(s) {   // 이번 판의 내 기록
    const i = Game.me, r = {}; let pf;
    if (Game.role === 'guest') { const t = s.st[i] || {}, a = t.rec || []; pf = t.pf || 0; for (let n = 0; n + 2 < a.length; n += 3) if (BKEY[a[n]]) r[BKEY[a[n]]] = [a[n + 1], a[n + 2]]; }
    else { pf = s.bo.pfn[i]; for (const k in s.bo.rec[i]) r[k] = s.bo.rec[i][k].slice(); }
    const a = Object.keys(r).filter(k => !/^(claw|ball|shard)$/.test(k)).reduce((v, k) => [v[0] + r[k][0], v[1] + r[k][1]], [0, 0]);   // 자주 나오는 기본 공격은 모두 합친 비율에서 뺀다
    return { r, a, pf };
  }
  const pct = a => a[0] ? Math.round((a[0] - a[1]) / a[0] * 100) : 0, rate = a => a[1] / a[0];
  // 이번 판 → 화면에 보일 것. old: 지난 기록 (없으면 첫 판)
  function weigh(now, old) {
    const L = Object.keys(now.r).filter(k => NAME[k] && now.r[k][0] > 0).map(k => ({ k, n: now.r[k], o: old && old.r && old.r[k] || null }));
    for (const x of L) x.up = x.o ? rate(x.o) - rate(x.n) : 0;
    return { L, best: L.filter(x => x.up > .001).sort((a, b) => b.up * Math.min(4, b.n[0]) - a.up * Math.min(4, a.n[0])).slice(0, 3), aim: L.filter(x => x.n[1] > 0 && !/^(claw|ball|shard)$/.test(x.k)).sort((a, b) => rate(b.n) * Math.min(3, b.n[0]) - rate(a.n) * Math.min(3, a.n[0]))[0] || null };
  }
  function keep(now, old) { if (now.a[0] < 8) return; save({ v: 1, r: { ...(old && old.r || {}), ...now.r }, a: now.a, pf: now.pf }); }   // 바로 나간 판은 안 남긴다. 이번에 안 나온 공격은 예전 기록을 그대로 둔다
  const F = a => `${a[0]}번 중 ${a[1]}번`;
  const li = x => { const e = el72('li'), r = el72('span'); r.append(x.o ? '지난번 ' + F(x.o) + ' → ' : '', el72('em', x.up > .001 ? 'up' : '', x.o ? '이번 ' + F(x.n) : F(x.n))); e.append(el72('div', '', NAME[x.k]), r); return e; };
  function card(s) {
    if (s.my81 === undefined) { const now = mine(s), old = load(); s.my81 = now.a[0] ? { now, old } : null; if (s.my81) keep(now, old); }   // 한 판에 한 번만 저장한다
    if (!s.my81) return null; const { now, old } = s.my81, W = weigh(now, old), c = el72('div', 'p81'), big = el72('div', 'p8b'), ul = el72('ul');
    const box = (n, v, o, u) => { const d = el72('div'); d.append(n, el72('b', o !== null && v > o ? 'up' : '', v + u), o === null ? '' : '지난번 ' + o + u); return d; };
    big.append(box('넘긴 공격', pct(now.a), old ? pct(old.a) : null, '%'), box('완벽한 순간', now.pf, old ? old.pf : null, '번'));
    c.append(el72('h3', '', old ? '지난번의 나와 비교' : '이번 기록'), big);
    if (old) { if (W.best.length) { c.append(el72('p', 'none', '맞은 횟수가 줄었어요'), ul); W.best.forEach(x => ul.append(li(x))); } else c.append(el72('p', 'none', '이번에는 맞은 횟수가 줄어든 공격이 없어요')); }
    else c.append(el72('p', 'none', '다음 판부터 지난번과 비교해 드려요'));
    if (W.aim) c.append(el72('div', 'p8a', '다음에 노릴 것: ' + NAME[W.aim.k] + ' (' + F(W.aim.n) + ' 맞음)'));
    const all = el72('div'), au = el72('ul'), b = el72('button', '', '공격 모두 보기'); all.append(el72('p', 'none', '공격마다 맞은 횟수'), au); all.hidden = true; W.L.sort((x, y) => rate(y.n) - rate(x.n) || y.n[0] - x.n[0]).forEach(x => au.append(li(x))); b.onclick = () => { all.hidden = !all.hidden; b.textContent = all.hidden ? '공격 모두 보기' : '접기'; }; c.append(b, all);
    return c;
  }
  return { perf, use, frame, words, card, clear, load, save, weigh, mine, NAME };
})();
