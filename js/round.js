// 아레나 라운드 사이 (시안 21 → v42): 쓰러뜨림 카메라 · 금 간 땅 · 스탯 판 "다 · 한눈에 표".
// 판정은 rules.js (s.gp: 1 카메라 · 2 스탯 판, s.gt 남은 시간, s.gw 이긴 쪽, statAct). 여기는 화면만 그린다. 방장·손님·봇 모두 같은 화면
// ui.js frame이 매 장면 roundFrame을, render.js onEv가 roundEv를 부른다. 수치는 rules.js ARENA_ST 한곳
const RD = { s: null, rd: -1 };
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; };   // 받침 있으면 a
const heroName = i => HERO_INFO(Game.heroes[i]).n;

function roundFrame(s, dt, side) {
  if (s !== RD.s) { RD.s = s; RD.rd = -1; kcEnd(); KC.key = ''; stpClose(); scClear(); }
  if (!s || s.mode !== 'arena') return;
  if (s.rd !== RD.rd) { if (RD.rd !== -1) scClear(); RD.rd = s.rd; }   // 다음 라운드: 자국 지우기
  scStep(dt);
  // ① 쓰러뜨림 카메라: 라운드 끝(gp 1) 동안. 방장 시간이 끝나면(gp가 바뀌면) 같이 끝난다
  const key = s.rd + ':' + s.rw.join(':');
  if (s.gp === 1 && !KC.on && KC.key !== key) { KC.key = key; kcStart(s, s.gw === undefined ? -1 : s.gw); }
  if (KC.on) { if (s.gp !== 1) kcEnd(); else KC_CAM(dt, side); }
  // ② 스탯 판
  if (s.gp === 2 && !s.over) stpFrame(s); else stpClose();
}
function roundEv(e) {
  const s = Game.s; if (!s || s.mode !== 'arena') return;
  if (e.k === 'zb' && e.z !== 3 && e.z !== 4 && e.r >= 50) scorchAt(e.x, e.y, Math.min(3.2, e.r / U * .8));   // 큰 바닥 기술 (휘두르기·돌기는 빼고)
  else if (e.k === 'boom' && e.big) scorchAt(e.x, e.y, .8);                                                   // 큰 탄이 맞은 자리
}

// ===================== 쓰러뜨림 카메라 (다 · 이긴 쪽 → 둘) + 이긴 쪽 포즈 (영웅마다) =====================
const KC = { on: false, t: 0, w: -1, posed: false, p0: null, l0: null, key: '' };
const KC_POSE = { lion: ['1H_Melee_Attack_Slice_Horizontal', false], star: ['Spellcast_Long', false], hunter: ['2H_Ranged_Shoot', false] };
const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function kcStart(s, w) {
  const me = Game.me;
  Object.assign(KC, { on: true, t: 0, w, posed: false, p0: [cam.position.x, cam.position.y, cam.position.z], l0: null });
  for (const h of HV) if (h) h.kcR = undefined;
  const end = s.rw[0] >= ARENA_WINS || s.rw[1] >= ARENA_WINS;
  if (w < 0) { $('kcW').textContent = '무승부'; $('kcSub').textContent = '둘 다 쓰러졌어요' + (end ? ' · 경기 끝' : ' · 다음은 ' + (s.rd + 1) + '라운드'); }
  else {
    const wn = heroName(w), ln = heroName(1 - w);
    $('kcW').innerHTML = '<em class="' + (w === me ? 'me' : 'foe') + '">' + (w === me ? '나' : '상대') + '</em>'; $('kcW').append(wn + ' 승리!');
    $('kcSub').textContent = (w === me ? '상대 ' : '내 ') + ln + josa(ln, '을', '를') + ' 쓰러뜨렸어요' + (end ? ' · 경기 끝' : ' · 다음은 ' + (s.rd + 1) + '라운드');
  }
  $('kcSc').innerHTML = '나 <i class="a">' + s.rw[me] + '</i>:<i class="c">' + s.rw[1 - me] + '</i> 상대';
  $('kcKO').textContent = w < 0 ? 'DRAW' : 'KO!';
  const el = $('kc'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); document.body.classList.add('kcOn');
}
function kcEnd() {
  if (!KC.on) return;
  KC.on = false;
  if (KC.w >= 0 && window.heroPose) heroPose(KC.w, null);
  $('kc').classList.remove('on'); document.body.classList.remove('kcOn');
}
// 게임 카메라를 정한 바로 뒤에 덮어쓴다: 이긴 쪽 얼굴 가까이 1초 → 옆으로 물러나며 둘을 한 화면에
function KC_CAM(dt, side) {
  if (!HV[0] || !HV[1]) { kcEnd(); return; }
  const t = KC.t += dt, A = HV[0].g.position, B = HV[1].g.position, len = ARENA_ST.CAM;
  const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; let ux = B.x - A.x, uz = B.z - A.z; const d = Math.hypot(ux, uz) || .01; ux /= d; uz /= d;
  let px = -uz, pz = ux; if (pz * side < 0) { px = -px; pz = -pz; }   // 게임 카메라와 같은 쪽에서
  if (Math.abs(pz) < .25) { pz = .25 * side; const l = Math.hypot(px, pz); px /= l; pz /= l; }
  const th = Math.tan(cam.fov * Math.PI / 360), asp = Math.min(cam.aspect, 2.1);
  const D = Math.max(5.5, (d / 2 + 1.9) / (th * asp), 3.2 / th), push = 1 - .07 * smooth(t / len);
  const far = [[mx + px * D * push, 1.3 + D * .2, mz + pz * D * push], [mx, .9, mz]];
  const W = KC.w === 0 ? A : KC.w === 1 ? B : null;
  let pos, look;
  if (W) { const e = smooth((t - 1.0) / 1.0); pos = mix3([W.x + px * 4.3, 1.7, W.z + pz * 4.3], far[0], e); look = mix3([W.x, 1.05, W.z], far[1], e); }
  else [pos, look] = far;
  if (!KC.l0) KC.l0 = [camX, 0, camZ + side * 1.4];
  const e0 = smooth(t / .5); pos = mix3(KC.p0, pos, e0); look = mix3(KC.l0, look, e0);   // 게임 카메라에서 부드럽게
  cam.position.set(pos[0], pos[1], pos[2]); cam.lookAt(look[0], look[1], look[2]);
  if (W) {   // 이긴 쪽: 카메라 쪽으로 돌아서 포즈
    const h = HV[KC.w], want = Math.atan2(cam.position.x - W.x, cam.position.z - W.z);
    if (h.kcR === undefined) h.kcR = h.g.rotation.y;
    let da = want - h.kcR; da = Math.atan2(Math.sin(da), Math.cos(da)); h.kcR += da * Math.min(1, dt * 7); h.g.rotation.y = h.kcR;
    if (!KC.posed && t > .4) { KC.posed = true; const [n, loop] = KC_POSE[Game.heroes[KC.w]] || ['Cheer', true]; if (window.heroPose) heroPose(KC.w, n, loop); }
  }
  if (t >= len + .6) kcEnd();   // 방장 쪽이 늦어도 너무 오래 붙잡지 않는다
}

// ===================== 금 간 땅 (다): 갈라진 금 + 틈이 주황으로 1.6초 빛나다 식음 + 연한 그을음 + 돌 조각 =====================
const CRK = [], CRK_LIFE = 5.5, CRK_MAX = 24, CRK_TX = {};
let CRK_PLANE = null;
function scTex(k) {
  if (CRK_TX[k]) return CRK_TX[k];
  let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const c = document.createElement('canvas'), n = k === 'crack' ? 256 : 128, h = n / 2; c.width = c.height = n; const x = c.getContext('2d');
  const rad = (cx, cy, rr, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); for (const [o, cl] of stops) g.addColorStop(o, cl); x.fillStyle = g; x.fillRect(0, 0, n, n); };
  if (k === 'soot') {   // 얼룩진 연한 그을음
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * h * .45; rad(h + Math.cos(a) * d, h + Math.sin(a) * d, h * (.25 + r() * .35), [[0, 'rgba(40,26,16,.22)'], [1, 'rgba(40,26,16,0)']]); }
    rad(h, h, h, [[0, 'rgba(30,20,12,.55)'], [.5, 'rgba(45,30,18,.28)'], [1, 'rgba(60,40,24,0)']]);
  } else {   // 가운데서 뻗는 금
    x.strokeStyle = '#fff'; x.lineCap = x.lineJoin = 'round';
    const go = (cx, cy, a, len, w, dep) => {
      let px = cx, py = cy; for (let s = 0; s < len; s++) {
        a += (r() - .5) * .7; const nx = px + Math.cos(a) * 13, ny = py + Math.sin(a) * 13;
        x.lineWidth = Math.max(1, w * (1 - s / len)); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny;
        if (Math.hypot(px - h, py - h) > h * .92) break;
        if (dep < 2 && r() < .22) go(px, py, a + (r() < .5 ? -1 : 1) * (.5 + r() * .5), len * .5, w * .6, dep + 1);
      }
    };
    for (let i = 0; i < 8; i++) go(h + (r() - .5) * 8, h + (r() - .5) * 8, i / 8 * 6.28 + r() * .5, 7 + Math.floor(r() * 3), 6, 0);
    rad(h, h, h * .25, [[0, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]);
  }
  return (CRK_TX[k] = new THREE.CanvasTexture(c));
}
const scFade = k => k < .6 ? 1 : Math.max(0, (1 - k) / .4);   // 60%까지 그대로, 끝에서 흐려짐
function scorchAt(px, py, r) {
  if (!scene || !rd) return;
  if (!CRK_PLANE) CRK_PLANE = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const x = X(px), z = Z(py), g = new THREE.Group(), parts = [];
  g.position.set(x, .045 + (CRK.length % 8) * .002, z); g.rotation.y = Math.random() * 6.28;
  const add = (tk, col, op, sz, life, glow, fn) => {
    const m = new THREE.MeshBasicMaterial({ map: scTex(tk), color: col, transparent: true, opacity: op, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
    const me = new THREE.Mesh(CRK_PLANE, m); me.scale.set(sz, 1, sz); g.add(me); parts.push({ m, me, op, life, fn, sz });
  };
  const hot = new THREE.Color(0xffd49a), cool = new THREE.Color(0xff6a1a);
  add('soot', 0xffffff, .3, 2 * r * .8, CRK_LIFE);
  add('crack', 0x3a2818, .5, 2 * r * 1.1, CRK_LIFE);
  add('crack', 0xff7a2a, 1, 2 * r * 1.1, 1.6, true, (pt, k) => { pt.m.color.lerpColors(hot, cool, Math.min(1, k * 3)); pt.m.opacity = pt.op * Math.pow(1 - k, 1.6); });
  emit(x, .2, z, 'earth', 5, 2.4, 3);
  scene.add(g); CRK.push({ g, parts, age: 0 });
  while (CRK.length > CRK_MAX) scDrop(CRK.shift());
}
function scDrop(o) { if (scene) scene.remove(o.g); for (const p of o.parts) p.m.dispose(); }
function scStep(dt) {
  for (let i = CRK.length - 1; i >= 0; i--) {
    const o = CRK[i]; o.age += dt; let alive = false;
    for (const pt of o.parts) {
      const k = Math.min(1, o.age / pt.life); if (k < 1) alive = true;
      pt.me.visible = k < 1; if (k >= 1) continue;
      if (pt.fn) pt.fn(pt, k); else pt.m.opacity = pt.op * scFade(k);
    }
    if (!alive) { scDrop(o); CRK.splice(i, 1); }
  }
}
function scClear() { while (CRK.length) scDrop(CRK.pop()); }

// ===================== 스탯 판 (다 · 한눈에 표, game/sian21-panel.html ①) =====================
// 칸 [0 밀기, 1 휘청, 2 범위, 3 세기, 4 쿨] (rules.js stCells). [−]는 이번 판에 찍은 것만. 방장·봇은 바로 statAct, 손님은 방장에게 보낸다
const STC = [['밀기', '#ff8a3c', '더 멀리 날아감'], ['휘청', '#c69cff', '더 오래 못 움직임'], ['범위', '#5ddcb0', '맞는 곳이 넓어짐'], ['세기', '#ffe08a', '효과가 커짐'], ['쿨', '#7fb8ff', '더 자주 씀']];
const PWN = { dist: '거리 +', amt: '흡수 +', life: '시간 +', t: '시간 +', heal: '회복 +', push: '밀기 +', inv: '무적 +', d: '피해 +' };
const PN = { open: false, base: null, sig: '', tm: null, bar: null, sec: '', fill: '' };
function auraTxt(id, n) {   // 레벨이 없으니 기본값 기준
  const v = SK[id].val * (1 + ARENA_ST.AURA * n), P = x => Math.round(x * 100);
  return ({ aPow: '피해 +' + P(v) + '%', aHp: '초당 +' + v.toFixed(1), aSpd: '이동 +' + P(v) + '%', aLeech: '흡혈 ' + P(v) + '%', aDef: '받는 피해 -' + P(v) + '%', aMana: '마나 +' + P(v) + '%',
    aCd: '쿨 -' + P(v) + '%', aAtk: '공속 +' + P(v) + '%', aThorn: '되돌림 ' + P(v) + '%', aRes: '저항 ' + P(v) + '%' })[id] || '+' + P(ARENA_ST.AURA * n) + '%';
}
function cellTxt(id, j, n) {
  const S = ARENA_ST; if (!n) return '';
  if (j === 0) return '+' + Math.round(n * S.KB * 100) + '% 멀리';
  if (j === 1) return '+' + (n * S.STG).toFixed(2) + '초';
  if (j === 2) return '+' + Math.round(n * S.RNG * 100) + '% 넓게';
  if (j === 4) return '-' + Math.round(n * S.CD * 100) + '%';
  const t = pwType(id); return t === 'aura' ? auraTxt(id, n) : (PWN[t] || '+') + Math.round(n * S.PW * 100) + '%';
}
function stDo(a) {
  const s = Game.s; if (!s || s.gp !== 2) return;
  if (Game.role === 'guest') Net.send({ t: 'st', a }); else statAct(s, Game.me, a);
}
function stpClose() { if (!PN.open) return; PN.open = false; PN.base = null; PN.sig = ''; $('stp').hidden = true; }
function stpFrame(s) {
  const p = s.p[Game.me];
  if (!PN.open) {   // 판을 연 때의 내 점수 = [−] 한계·남은 점수 막대 길이 (방장은 rules.js st0와 같다)
    PN.open = true; PN.sig = ''; $('stp').hidden = false;
    PN.base = { spt: p.spt, pt: p.sk.map(x => x.pt.slice()), so: p.so.slice() };
  }
  const o = s.p[1 - Game.me], sig = JSON.stringify([p.sk.map(x => x.pt), p.spt, p.so, p.rdy, o.rdy, o.rdy ? o.sk.map(x => x.pt) : 0, o.so, s.rw]);
  if (sig !== PN.sig) { PN.sig = sig; stpDraw(s, p, o); }
  const left = Math.max(0, s.gt || 0), sec = Math.ceil(left) + '초', fill = (left / ARENA_ST.TIME * 100).toFixed(1) + '%';
  if (PN.tm && PN.sec !== sec) { PN.sec = sec; PN.tm.textContent = sec; }
  if (PN.bar && PN.fill !== fill) { PN.fill = fill; PN.bar.style.width = fill; }
}
function stpDraw(s, p, o) {
  const S = ARENA_ST, B = PN.base, L = p.spt, me = Game.me, lock = !!p.rdy, w = s.gw, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const barN = Math.max(S.PTS, B.spt), wt = w === undefined || w < 0 ? '무승부' : w === me ? '내가 이겼어요' : '상대가 이겼어요';
  const disabled = lock ? ' disabled' : '';
  const auto = (extra = '') => '<button class="auto' + extra + '" data-a="auto"' + disabled + '>추천대로 찍기</button>';
  let h = '<div class="hd"><span class="t">' + (s.rd - 1) + '라운드 끝 · ' + wt + '</span><span class="s">나 ' + s.rw[me] + ' : ' + s.rw[1 - me] + ' 상대 · 다음 ' + s.rd + '라운드</span>' +
    '<span class="pts">남은 점수 <big>' + L + '</big><span class="bar10">' + Array.from({ length: barN }, (_, i) => '<i class="' + (i < L ? '' : 'u') + '"></i>').join('') + '</span></span></div>';
  h += '<div class="help"><span class="guide landscape-battle-only">' + (lock ? '준비 끝! 상대를 기다려요' : L > 0 ? '[+]를 눌러 점수 ' + L + '개를 넣으세요' + (B.spt > S.PTS ? ' (지난 판 남은 점수 포함)' : '') : '다 넣었어요! "준비 끝"을 누르세요') + '</span>' +
    '<span class="guide portrait-battle-only">' + (lock ? '준비 끝! 상대를 기다려요' : '+를 누르면 1점을 쓰고, 숫자를 누르면 1점이 돌아와요.') + '</span>' +
    STC.map(c => '<span><b style="color:' + c[1] + '">' + c[0] + '</b> ' + c[2] + '</span>').join('') + auto() + '</div>';
  if (!B.so.length) {   // 속성: 처음 스탯 판에서 하나 (안 고르면 판이 닫힐 때 아무거나)
    const el = p.so[0];
    h += '<div class="stel"><span class="lb">속성 하나 고르기</span>' + ELS.map((e, k) => '<button class="el' + (e === el ? ' on' : '') + '" data-e="' + k + '" style="--ec:' + hex(ELC[e]) + '"' + (lock ? ' disabled' : '') + '>' + ELI[e] + ' ' + ELN[e] + '</button>').join('') +
      '<span class="ed">' + (el ? esc(SOD[el][0]) : '모든 공격에 속성 효과가 실려요') + '</span></div>';
  }
  h += '<div class="rows">';
  p.sk.forEach((sl, k) => {
    const D = SK[sl.id], cs = stCells(sl.id), cat = D.cat;
    h += '<div class="rw" style="--c:' + CATC[cat] + '"><span class="nm">' + esc(D.n) + (cat !== 'aura' ? ' <span class="ky">' + KEYS[k] + '</span>' : '') + '<small>' + esc(cat === 'aura' ? '오라 · ' + D.desc : cs[0] === 0 ? '미는 공격' : '밀지 않는 스킬') + '</small></span>';
    for (let c = 0; c < 3; c++) {
      const j = cs[c];
      if (j === undefined) { h += '<div class="cell none">' + (cat === 'aura' && c === 1 ? '오라는 세기만 있어요' : '') + '</div>'; continue; }
      const n = sl.pt[j], b0 = (B.pt[k] && B.pt[k][j]) || 0, canM = !lock && n > b0, canP = !lock && L > 0 && n < S.MAX;
      h += '<div class="cell" style="--tc:' + STC[j][1] + '"><span class="lb">' + STC[j][0] + '</span><span class="pips">' + Array.from({ length: S.MAX }, (_, i) => '<i class="pip' + (i < n ? (i < b0 ? ' f o' : ' f') : '') + '"></i>').join('') + '</span>' +
        '<button class="portrait-battle-only portrait-stat-value" data-k="' + k + '" data-j="' + j + '" data-d="-" aria-label="' + esc(D.n) + ' ' + STC[j][0] + ' ' + n + '/' + S.MAX + ', 1점 빼기"' + (canM ? '' : ' disabled') + '><small>' + STC[j][0] + '</small>' + n + '/' + S.MAX + '</button>' +
        '<button class="pm m' + (canM ? '' : ' off') + '" data-k="' + k + '" data-j="' + j + '" data-d="-">−</button><button class="pm' + (canP ? '' : ' off') + '" data-k="' + k + '" data-j="' + j + '" data-d="+">+</button><span class="v">' + esc(cellTxt(sl.id, j, n)) + '</span></div>';
    }
    h += '</div>';
  });
  let foe = '상대 고르는 중…';
  if (o.rdy) {
    const tot = [0, 0, 0, 0, 0]; for (const sl of o.sk) for (let j = 0; j < 5; j++) tot[j] += (sl.pt && sl.pt[j]) || 0;
    foe = '<b>상대 준비 끝</b> · ' + (tot.map((n, j) => n ? STC[j][0] + ' ' + n : '').filter(Boolean).join(', ') || '안 찍음') + (o.so[0] ? ' · ' + ELN[o.so[0]] + ' 속성' : '');
  }
  h += '</div><div class="ft"><span class="fo">' + foe + '</span><span class="tm" id="stpTm"></span><span class="tb"><i id="stpBar"></i></span>' +
    auto(' portrait-battle-only') +
    '<button class="ud" data-a="undo"' + disabled + '>처음으로</button><button class="go' + (L === 0 && !lock ? ' pulse' : '') + (lock ? ' wait' : '') + '" data-a="go">' + (lock ? (o.rdy ? s.rd + '라운드 시작!' : '상대 기다리는 중…') : '<span class="landscape-battle-only">준비 끝 ▶</span><span class="portrait-battle-only">준비 끝</span>') + '</button></div>';
  const panel = $('stpIn'), prevRows = panel.querySelector('.rows');
  const scroll = battlePortrait && prevRows ? prevRows.scrollTop : 0;
  panel.innerHTML = h;
  if (scroll) panel.querySelector('.rows').scrollTop = scroll;
  PN.tm = $('stpTm'); PN.bar = $('stpBar'); PN.sec = ''; PN.fill = '';
}
$('stpIn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || b.classList.contains('off')) return;
  if (b.dataset.a) stDo([b.dataset.a]);
  else if (b.dataset.e !== undefined) stDo(['e', +b.dataset.e]);
  else if (b.dataset.k !== undefined) stDo([b.dataset.d, +b.dataset.k, +b.dataset.j]);
  PN.sig = '';   // 방장·봇은 다음 장면에 바로 다시 그림
});
