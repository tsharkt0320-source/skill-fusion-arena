// 보스전 단계와 아레나 맵 고르기 (시안 111 가나가, 2026-12-28 사용자) · 이어 피하기의 모습 · 얼음 호수의 금과 물구멍
// 보스전은 앞 단계를 깨야 다음 단계가 열린다. 연 것은 그 기기에만 저장한다(sfa-stage, 예전에 별을 받은 것도 센다)
// 함께 할 때는 모두 연 단계만: 손님이 ask·hello에 st로 보내고 방장이 가장 낮은 것에 맞춘다 (game.js의 roomFit). 고른 번호는 방 소식의 bk로 간다. 아레나 맵은 잠그지 않는다
// 새 보스는 BOSS에 한 줄 더하고 rules.js의 bossKind를 늘린다. 새 아레나 맵은 ARENA에 한 줄과 rules.js의 arenaMap
const Stage = (() => {
  const css = `
#stg{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;color:#fff;font-family:Jua,"Malgun Gothic",sans-serif;background:linear-gradient(#0b1c38e6,#0b1c38f2);padding:max(14px,var(--safe-top)) 16px max(16px,var(--safe-bottom))}
#stg[hidden]{display:none}.sg-t{display:flex;align-items:center;gap:10px;font-size:25px;max-width:1040px;width:100%;margin:0 auto 12px}.sg-t small{font-size:16px;color:#b9cdec}.sg-t button{margin-left:auto;width:46px;height:46px;border-radius:14px;border:0;background:#ffffff26;color:#fff;font:inherit;font-size:22px;cursor:pointer}
.sg-l{flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;width:100%;max-width:1040px;margin:0 auto}
.sg-c{position:relative;flex:1 1 0;min-height:0;max-height:210px;border:0;padding:0;border-radius:22px;overflow:hidden;background:#142a52;color:#fff;font:inherit;text-align:left;box-shadow:0 0 0 3px #ffffff80,0 6px 14px #0009;cursor:pointer}
.sg-c.on{box-shadow:0 0 0 4px #ffd24a,0 0 20px #ffc93a}.sg-c .tx{position:absolute;left:0;right:0;bottom:0;padding:34px 16px 10px;background:linear-gradient(#0000,#0b1c38f0 60%);display:flex;align-items:center;gap:10px}
.sg-c b{font-weight:400;font-size:25px;line-height:1.15}.sg-c small{display:block;font-size:15px;color:#cfe0ff;word-break:keep-all}.sg-n{flex:none;min-width:58px;height:34px;border-radius:17px;display:grid;place-items:center;padding:0 10px;background:#ffd24a;color:#4a2b00;font-size:18px}
.sg-c .s98{margin-left:auto;display:flex;gap:2px}.sg-c .s98 i,.sg-c .s98 svg{width:22px;height:22px}
.sg-c.lk{box-shadow:0 0 0 3px #ffffff40;cursor:default}.sg-c .im{position:absolute;inset:0;background:50% 42%/cover}.sg-c.lk .im{filter:grayscale(1) brightness(.45)}.sg-c.lk .sg-n{background:#8d9db5;color:#152238}
.sg-k{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);width:64px;height:64px;border-radius:50%;background:#0b1c38cc;display:grid;place-items:center}.sg-k svg{width:32px;height:32px;fill:#fff}
@media (orientation:landscape){.sg-l{flex-direction:row}.sg-c{max-height:none}.sg-c b{font-size:22px}.sg-c .tx{flex-wrap:wrap;padding:40px 14px 10px}.sg-c .s98{margin-left:0;width:100%}.sg-t{margin-bottom:10px}}
.op111{margin:2px auto 10px;display:flex;align-items:center;gap:12px;max-width:380px;padding:8px 14px 8px 8px;border-radius:18px;background:#142a52;box-shadow:inset 0 0 0 3px #ffd24a;text-align:left}.op111 i{flex:none;width:86px;height:56px;border-radius:12px;background:50% 45%/cover}.op111 small{display:block;color:#ffe08a;font-size:15px}.op111 b{font-weight:400;font-size:20px}
.wr-st{display:flex;align-items:center;gap:12px;width:100%;max-width:1000px;margin:0 auto;height:58px;flex:none;border:0;border-radius:16px;overflow:hidden;padding:0 14px 0 0;color:#fff;font:400 20px/1.15 Jua,"Malgun Gothic",sans-serif;text-align:left;background:#142a52;box-shadow:inset 0 0 0 3px #ffffff30}button.wr-st{box-shadow:inset 0 0 0 3px #ffd24a;cursor:pointer}
#waitRoom .wr-st{padding:0 16px 0 0}.wr-st i{flex:none;width:92px;height:100%;background:50% 45%/cover}.wr-st small{display:block;font-size:14px;color:#cfe0ff}.wr-st u{margin-left:auto;text-decoration:none;font-size:16px;color:#ffe08a;white-space:nowrap}
@media (max-height:420px){.wr-st{height:44px;font-size:17px}.wr-st small{display:none}}`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 10V8a6 6 0 0 1 12 0v2h1a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a1 1 0 0 1 1-1zm3 0h6V8a3 3 0 0 0-6 0z"/></svg>';
  // n 이름 · img 카드 그림 · bg 스킬 책 배경 · t 표시 · d 설명. soon: 아직 없는 것
  const BOSS = [{ n: '용암괴수', img: 'fire2', bg: 'bg-fire', t: '1단계', d: '' }, { n: '얼음공주', img: 'ice', bg: 'bg-ice', t: '2단계', d: '용암괴수를 깨면 열려요' }, { n: '다음 보스', img: 'next', t: '3단계', d: '곧 나와요', soon: 1 }];
  const ARENA = [{ n: '별빛 천문대', img: 'arena', bg: 'bg', t: '맵 1', d: '별똥별이 떨어져요' }, { n: '얼음 호수', img: 'lake', bg: 'bg', t: '맵 2', d: '바닥이 미끄러워요' }];
  const WAVE = [{ n: '침략자', img: 'wave', bg: 'bg-wave', t: '맵 1', d: '네 문에서 몰려와요' }, { n: '어둠지하', img: 'dark', bg: 'bg-dark', t: '맵 2', d: '어둠 속 보스 여덟을 찾아요' }];   // 웨이브 둘 (v91)
  const LIST = { boss: BOSS, arena: ARENA, wave: WAVE }, MAX = BOSS.filter(b => !b.soon).length, KEY = 'sfa-stage', $s = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  let mem = 1;
  const clamp = v => Math.max(1, Math.min(MAX, v | 0));
  const opened = () => { let k = Math.max(mem, clamp($s(KEY))); while (k < MAX && Past81.sLoad(k - 1) > 0) k++; return clamp(k); };   // 몇 단계까지 열렸나 (1부터)
  const at = (mode, k) => (LIST[mode] || [])[k | 0] || null, now = mode => at(mode, mapNo(mode));
  // 깬 순간: 다음 단계를 연다. 새로 열렸으면 그 단계 (결과 화면에 한 번)
  function won(s) { if (s.op111 !== undefined) return s.op111; s.op111 = null; const k = s.bo.ice | 0, was = opened(); if (s.winner !== 0) return null; mem = Math.max(mem, clamp(k + 2)); $s(KEY, String(Math.max(mem, was))); return s.op111 = mem > was && opened() > was ? at('boss', k + 1) : null; }
  function card(s) { const b = won(s); if (!b) return null; const d = el72('div', 'op111'), i = el72('i'), t = el72('span'); i.style.backgroundImage = `url(img/${b.img}.jpg)`; t.append(el72('small', '', b.t + '가 열렸어요!'), el72('b', '', b.n)); d.append(i, t); return d; }
  // 처음 고르는 것: 지난번에 고른 것, 보스전은 열린 것 중에서
  const last = mode => { const v = $s('sfa-map-' + mode), k = v === null ? mode === 'boss' ? opened() - 1 : 0 : v | 0; return mode === 'boss' ? Math.max(0, Math.min(opened() - 1, k)) : Math.max(0, Math.min((LIST[mode] || ARENA).length - 1, k)); };
  const box = document.createElement('div'); box.id = 'stg'; box.hidden = true; box.setAttribute('role', 'dialog'); document.body.append(box);
  function close() { box.hidden = true; box.innerHTML = ''; }
  // lim: 함께 할 때 모두 연 단계 { k 몇 단계까지, who 가장 낮은 친구 }. go(번호)
  function open(mode, go, cur, lim) {
    const A = LIST[mode]; if (!A) return go(0); const boss = mode === 'boss', mine = opened(), can = boss ? Math.min(mine, lim ? lim.k : 9) : 9, on = cur === undefined ? Math.min(can - 1, last(mode)) : cur;
    box.innerHTML = ''; box.hidden = false; box.setAttribute('aria-label', boss ? '보스 단계 고르기' : mode === 'wave' ? '웨이브 고르기' : '아레나 맵 고르기');
    const top = el72('div', 'sg-t'), h = el72('span', '', boss ? '보스전 ' : mode === 'wave' ? '웨이브 ' : '아레나 '), x = el72('button', '', '✕'), l = el72('div', 'sg-l'); h.append(el72('small', '', boss ? '단계를 골라요' : '맵을 골라요')); x.setAttribute('aria-label', '닫기'); x.onclick = close; top.append(h, x);
    A.forEach((a, i) => {
      const lk = a.soon || i >= can, b = el72('button', 'sg-c' + (lk ? ' lk' : i === on ? ' on' : '')), im = el72('div', 'im'), tx = el72('div', 'tx'), nm = el72('span'); im.style.backgroundImage = `url(img/${a.img}.jpg)`; b.append(im); b.disabled = !!lk; b.dataset.k = i;
      if (lk) { const k = el72('div', 'sg-k'); k.innerHTML = LOCK; b.append(k); }
      nm.append(el72('b', '', a.n)); const d = lk && !a.soon && i < mine && lim ? (lim.who || '친구') + '님이 아직 못 열었어요' : lk || !boss ? a.d : ''; if (d) nm.append(el72('small', '', d));
      tx.append(el72('span', 'sg-n', a.t), nm); if (boss && !lk) tx.append(Past81.starRow(Past81.sLoad(i))); b.append(tx);
      b.onclick = () => { close(); $s('sfa-map-' + mode, String(i)); go(i); }; l.append(b);
    });
    box.append(top, l);
  }
  // 대기 방의 한 줄: 지금 고른 단계나 맵. 방장은 눌러서 바꾼다
  function row(mode, f) { const a = now(mode); if (!a) return null; const e = el72(f ? 'button' : 'div', 'wr-st'), i = el72('i'), t = el72('span'); i.style.backgroundImage = `url(img/${a.img}.jpg)`; t.append(el72('small', '', a.t), a.n); e.append(i, t); if (f) { e.append(el72('u', '', '바꾸기')); e.onclick = f; } return e; }
  return { open, close, opened, clamp, now, card, row, last };
})();

// ---------- 이어 피하기: 안 맞고 이어서 넘긴 횟수(rules.js의 s.bo.dv)가 5·10·20번이 되면 무기 끝의 빛, 발자국, 발소리가 바뀐다. 깜박이지 않고, 세지는 것은 없다 ----------
const Run111 = (() => {
  if (!T3) return { frame() {} };
  let tex = null, side = {}; const V = new T3.Vector3(), Q = new T3.Quaternion(), OFF = new T3.Vector3(0, 1, 0), foot = [], SP = [], geo = new T3.CircleGeometry(.17, 14);
  const mkTex = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, '#ffeeb0'); g.addColorStop(.2, '#ffd257'); g.addColorStop(.5, '#ffb53080'); g.addColorStop(1, '#ffa82000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); };
  const root = h => h.m && h.m.g || h.g;
  function tip(h) { if (h.tip111 && h.tip111.parent && h.rt111 === root(h)) return h.tip111; let b = null; h.rt111 = root(h); if (h.rt111) h.rt111.traverse(o => { if (!b && /^handslot\.?r$/i.test(o.name)) b = o; }); return h.tip111 = b; }
  function frame(s, dt) {
    const on = s && s.bo && s.bo.dv && !s.over;
    for (let i = 0; i < SEATS; i++) {
      const h = on && s.p[i] && s.p[i].hp > 0 ? HV[i] : null, lv = h ? runLv(s.bo.dv[i] || 0) : 0; let v = SP[i];
      if (!lv) { if (v) { v.sp.visible = false; v.lv = 0; } continue; }
      if (!v) { tex = tex || mkTex(); v = SP[i] = { sp: new T3.Sprite(new T3.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false })), lv: 0, k: 0, x: h.x, y: h.y, n: 1 }; scene.add(v.sp); }
      if (lv > v.lv && i === Game.me) snd('card', { v: .6, rate: 1 + lv * .1 }); v.lv = lv; const o = tip(h), k = [0, .5, .75, 1][lv]; v.k += (k - v.k) * Math.min(1, dt * 3); v.sp.visible = !!o;
      if (o) { V.set(0, 0, 0); o.localToWorld(V); o.getWorldQuaternion(Q); v.sp.position.copy(V); V.copy(OFF).applyQuaternion(Q); v.sp.position.add(V); v.sp.scale.setScalar(Math.max(.01, v.k)); v.sp.material.opacity = [0, .7, .85, .95][lv]; }
      const dx = h.x - v.x, dy = h.y - v.y, d = Math.hypot(dx, dy); if (d < 26) continue; v.x = h.x; v.y = h.y; v.n *= -1; if (d > 90) continue;   // 순간이동은 발자국이 없다
      if (i === Game.me) snd('step111', { v: [0, .45, .65, .85][lv], rate: [0, 1, 1.12, 1.25][lv], gap: 120 });
      if (lv < 2 || foot.length > 60) continue; const a = Math.atan2(dy, dx), m = new T3.Mesh(geo, new T3.MeshBasicMaterial({ color: lv > 2 ? 0xffc93c : 0xffe08a, transparent: true, opacity: .9, depthWrite: false })); m.rotation.x = -PI / 2; m.scale.y = 1.7; m.rotation.z = -a + PI / 2; m.position.set(X(h.x) - Math.sin(a) * .16 * v.n, .05, Z(h.y) + Math.cos(a) * .16 * v.n); m.life = lv > 2 ? 1.5 : .8; m.t = 0; scene.add(m); foot.push(m);
    }
    for (let i = foot.length; i--;) { const m = foot[i]; m.t += dt; m.material.opacity = .95 * Math.max(0, 1 - m.t / m.life); if (m.t > m.life || !on) { scene.remove(m); m.material.dispose(); foot.splice(i, 1); } }
  }
  return { frame };
})();

// ---------- 얼음 호수: 금 간 자리와 물구멍 (rules.js의 s.ik), 물에 빠지는 물보라 ----------
const Lake111 = (() => {
  if (!T3) return { frame() {}, ev() {} };
  const L = new Map(), TX = []; let geo = null;
  function tex(hole) {
    if (TX[hole]) return TX[hole];
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); let sd = hole ? 9 : 4; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; x.translate(256, 256);
    const ray = (a, l, w) => { let px = 0, py = 0, q = a; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i < 6; i++) { q = a + (r() - .5) * .9; px += Math.cos(q) * l / 6; py += Math.sin(q) * l / 6; x.lineTo(px, py); if (i > 1 && r() < .5) { const b = q + (r() < .5 ? 1 : -1) * .8; x.lineTo(px + Math.cos(b) * l * .16, py + Math.sin(b) * l * .16); x.moveTo(px, py); } } x.lineWidth = w; x.stroke(); };
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#2f7f9c90'; for (let i = 0; i < 11; i++) ray(i * .571, 225, 9); sd = hole ? 9 : 4; x.strokeStyle = '#f4feff'; for (let i = 0; i < 11; i++) ray(i * .571, 225, 5);
    if (hole) {
      const P = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, q = 168 * (1 + (r() - .5) * .22); P.push([Math.cos(a) * q, Math.sin(a) * q]); }
      const pa = (k, f) => { x.beginPath(); P.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u * k, v * k)); x.closePath(); x.fillStyle = f; x.fill(); }; pa(1.12, '#f2fcff'); pa(1, '#74bcd2'); pa(.9, '#123a63'); x.save(); x.clip(); x.fillStyle = '#1d5583'; for (const [u, v, q] of [[-20, -10, 74], [50, 60, 44]]) { x.beginPath(); x.arc(u, v, q, 0, 7); x.fill(); }
      x.fillStyle = '#dff5fb'; for (const [u, v, q] of [[-70, 40, 26], [60, -60, 32], [40, 80, 18]]) { x.beginPath(); for (let i = 0; i < 6; i++) { const k = q * (.8 + r() * .4); x[i ? 'lineTo' : 'moveTo'](u + Math.cos(i * 1.05) * k, v + Math.sin(i * 1.05) * k); } x.closePath(); x.fill(); } x.restore();
    } else { x.fillStyle = '#ffffff38'; x.beginPath(); x.arc(0, 0, 110, 0, 7); x.fill(); }
    const t = new T3.CanvasTexture(c); t.anisotropy = 4; return TX[hole] = t;
  }
  // 그림의 물 반지름 168/512 → 판정 반지름 r에 맞춘다
  function frame(s, dt) {
    const seen = new Set(); if (s && LAKEM && s.ik && !(s.hold > 0)) for (const b of s.ik) {
      seen.add(b.id); let v = L.get(b.id); if (!v) { geo = geo || new T3.PlaneGeometry(1, 1); const m = new T3.Mesh(geo, new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 })); m.rotation.x = -PI / 2; m.position.set(X(b.x), .022, Z(b.y)); m.scale.setScalar(b.r / U * 512 / 168); scene.add(m); L.set(b.id, v = { m, o: -1 }); }
      if (v.o !== b.o) { v.o = b.o; v.m.material.map = tex(b.o); v.m.material.needsUpdate = true; } v.off = 0; v.m.material.opacity = Math.min(1, v.m.material.opacity + dt * 6);
    }
    for (const [id, v] of L) if (!seen.has(id) && (v.m.material.opacity -= dt * 2.5) <= 0) { scene.remove(v.m); v.m.material.dispose(); L.delete(id); }
  }
  function ev(e) {
    if (e.k !== 'lake') return;
    if (e.w === 'dip') { const h = heroAt(e.b), x = X(h.x), z = Z(h.y); ringFx(x, z, .9, 0xdff5ff, .45); emit(x, .3, z, 'ice', 14, 2.4, 3.4, 0xcdeefc); snd('splash111', { v: e.b === Game.me ? 1 : .6, gap: 120, x: h.x, y: h.y }); return; }
    const x = X(e.x), z = Z(e.y), hole = e.w === 'hole'; ringFx(x, z, e.r / U, 0xeafcff, .4); emit(x, .3, z, 'ice', hole ? 26 : 12, e.r / U * 1.6, hole ? 5 : 3, 0xe6f8ff); if (dist(heroAt(Game.me), e) < 260) shake = Math.max(shake, hole ? .22 : .1); snd('ice', { v: hole ? 1 : .7, gap: 60, x: e.x, y: e.y }); if (hole) snd('splash111', { v: .9, gap: 60, x: e.x, y: e.y });
  }
  return { frame, ev };
})();
