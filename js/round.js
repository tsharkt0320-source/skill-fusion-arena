// 아레나 라운드 사이 (시안 21 → v42): 쓰러뜨림 카메라 · 금 간 땅 · 스탯 판.
// 판정은 rules.js (s.gp: 1 카메라 · 3 스킬 바꾸기 · 2 스탯 판, s.gt 남은 시간, s.gw 이긴 쪽, statAct). 여기는 화면만 그린다. 방장·손님·봇 모두 같은 화면
// ui.js frame이 매 장면 roundFrame을, render.js onEv가 roundEv를 부른다. 수치는 rules.js ARENA_ST 한곳
const RD = { s: null, rd: -1 };
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b; };   // 받침 있으면 a
const rwMine = s => s.tv && Game.me & 1 ? [s.rw[1], s.rw[0]] : s.rw;   // 2대2는 우리 편 점수를 앞에
const heroName = i => HERO_INFO(Game.heroes[i]).n;

function roundFrame(s, dt, side) {
  if (s !== RD.s) { RD.s = s; RD.rd = -1; kcEnd(); KC.key = ''; stpClose(); swapClose(); scClear(); }
  if (!s || s.mode !== 'arena') return;
  if (s.rd !== RD.rd) { if (RD.rd !== -1) scClear(); RD.rd = s.rd; }   // 다음 라운드: 자국 지우기
  scStep(dt);
  // ① 쓰러뜨림 카메라: 라운드 끝(gp 1) 동안. 방장 시간이 끝나면(gp가 바뀌면) 같이 끝난다
  const key = s.rd + ':' + s.rw.join(':');
  if (s.gp === 1 && !KC.on && KC.key !== key) { KC.key = key; kcStart(s, s.gw === undefined ? -1 : s.gw); }
  if (KC.on) { if (s.gp !== 1) kcEnd(); else KC_CAM(dt, side); }
  // ② 스킬 바꾸기 (lobby.js의 스킬 책) → ③ 스탯 판
  if (s.gp === 3 && !s.over) swapFrame(s); else swapClose();
  if (s.gp === 2 && !s.over) stpFrame(s); else stpClose();
}
function roundEv(e) {
  const s = Game.s; if (!s || s.mode !== 'arena') return;
  if (e.k === 'zb' && e.z !== 3 && e.z !== 4 && e.r >= 50) scorchAt(e.x, e.y, Math.min(3.2, e.r / U * .8));   // 큰 바닥 기술 (휘두르기·돌기는 빼고)
  else if (e.k === 'boom' && e.big) scorchAt(e.x, e.y, .8);                                                   // 큰 탄이 맞은 자리
}

// ===================== 쓰러뜨림 카메라 (다 · 이긴 쪽 → 둘) + 이긴 쪽 포즈 (영웅마다) =====================
const KC = { on: false, t: 0, w: -1, posed: false, p0: null, l0: null, key: '', i: [0, 1] };   // i: 카메라가 잡는 두 영웅 (파랑 쪽, 빨강 쪽)
const KC_POSE = { lion: ['1H_Melee_Attack_Slice_Horizontal', false], star: ['Spellcast_Long', false], hunter: ['2H_Ranged_Shoot', false], nea: ['own_win', false], tor: ['own_win', false], ori: ['own_win', false] };
const smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function kcStart(s, w) {
  const me = Game.me, near = (L, at) => L.slice().sort((a, b) => dist(s.p[a], at) - dist(s.p[b], at))[0]; let I = [0, 1];
  if (s.tv && w >= 0) { const a = near([w, w + 2].filter(j => s.p[j].hp > 0).concat(w).slice(0, 2), { x: W / 2, y: H / 2 }), b = near([1 - w, 3 - w], s.p[a]); I = w ? [b, a] : [a, b]; }   // 2대2: 서 있는 이긴 영웅과 그 곁에 쓰러진 상대
  Object.assign(KC, { on: true, t: 0, w, i: I, posed: false, p0: [cam.position.x, cam.position.y, cam.position.z], l0: null });
  for (const h of HV) if (h) h.kcR = undefined;
  const end = s.rw[0] >= ARENA_WINS || s.rw[1] >= ARENA_WINS;
  if (w < 0) { $('kcW').textContent = '무승부'; $('kcSub').textContent = (s.tv ? '모두 쓰러졌어요' : '둘 다 쓰러졌어요') + (end ? ' · 경기 끝' : ' · 다음은 ' + (s.rd + 1) + '라운드'); }
  else if (s.tv) {
    const we = same(s, w, me); $('kcW').innerHTML = '<em class="' + (we ? 'me' : 'foe') + '">' + (we ? '우리 편' : '상대 편') + '</em>승리!';
    $('kcSub').textContent = (we ? '상대 둘을 모두 쓰러뜨렸어요' : '우리 편이 모두 쓰러졌어요') + (end ? ' · 경기 끝' : ' · 다음은 ' + (s.rd + 1) + '라운드');
  } else {
    const wn = heroName(w), ln = heroName(1 - w);
    $('kcW').innerHTML = '<em class="' + (w === me ? 'me' : 'foe') + '">' + (w === me ? '나' : '상대') + '</em>'; $('kcW').append(wn + ' 승리!');
    $('kcSub').textContent = (w === me ? '상대 ' : '내 ') + ln + josa(ln, '을', '를') + ' 쓰러뜨렸어요' + (end ? ' · 경기 끝' : ' · 다음은 ' + (s.rd + 1) + '라운드');
  }
  const rw = [s.rw[me & 1], s.rw[1 - (me & 1)]]; $('kcSc').innerHTML = (s.tv ? '우리 편' : '나') + ' <i class="a">' + rw[0] + '</i>:<i class="c">' + rw[1] + '</i> ' + (s.tv ? '상대 편' : '상대');
  $('kcKO').textContent = w < 0 ? 'DRAW' : 'KO!';
  const el = $('kc'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); document.body.classList.add('kcOn');
}
function kcEnd() {
  if (!KC.on) return;
  KC.on = false;
  if (KC.w >= 0 && window.heroPose) heroPose(KC.i[KC.w], null);
  $('kc').classList.remove('on'); document.body.classList.remove('kcOn');
}
// 게임 카메라를 정한 바로 뒤에 덮어쓴다: 이긴 쪽 얼굴 가까이 1초 → 옆으로 물러나며 둘을 한 화면에
function KC_CAM(dt, side) {
  if (!HV[KC.i[0]] || !HV[KC.i[1]]) { kcEnd(); return; }
  const t = KC.t += dt, A = HV[KC.i[0]].g.position, B = HV[KC.i[1]].g.position, len = ARENA_ST.CAM;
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
    const wi = KC.i[KC.w], h = HV[wi], want = Math.atan2(cam.position.x - W.x, cam.position.z - W.z);
    if (h.kcR === undefined) h.kcR = h.g.rotation.y;
    let da = want - h.kcR; da = Math.atan2(Math.sin(da), Math.cos(da)); h.kcR += da * Math.min(1, dt * 7); h.g.rotation.y = h.kcR;
    if (!KC.posed && t > .4) { KC.posed = true; const [n, loop] = KC_POSE[Game.heroes[wi]] || ['Cheer', true]; if (window.heroPose) heroPose(wi, n, loop); }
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

// ===================== 스탯 판 (시안 55 다: 스킬 카드 여덟 장) =====================
// 칸 [0 밀치기, 1 스턴, 2 범위, 3 세기, 4 쿨] (rules.js stCells). [−]는 이번 판에 찍은 것만. 방장·봇은 바로 statAct, 손님은 방장에게 보낸다
const STC = [['밀치기', '#d9541e', '맞은 상대가 더 멀리 날아가요'], ['스턴', '#8a4fd0', '맞은 상대가 더 오래 못 움직여요'], ['범위', '#17876a', '스킬이 닿는 곳이 넓어져요'], ['세기', '#b06c00', '스킬 효과가 커져요'], ['쿨', '#2b74c9', '스킬을 더 자주 써요']];
const PWN = { dist: '거리 +', amt: '흡수 +', life: '시간 +', t: '시간 +', heal: '회복 +', push: '밀치기 +', inv: '무적 +', mp: '태우는 마나 +', d: '피해 +', ba: '기본 공격 +' };
const PN = { open: false, base: null, sig: '', tm: null, bar: null, sec: '', fill: '', tip: '' };
function auraTxt(id, n) {   // 레벨이 없으니 기본값 기준
  const v = SK[id].val * (1 + ARENA_ST.AURA * n), P = x => Math.round(x * 100);
  return ({ aPow: '피해 +' + P(v) + '%', aHp: '초당 +' + NH(v), aSpd: '이동 +' + P(v) + '%', aLeech: '흡혈 ' + P(v) + '%', aDef: '받는 피해 -' + P(v) + '%', aMana: '마나 +' + P(v) + '%',
    aCd: '쿨 -' + P(v) + '%', aAtk: '공속 +' + P(v) + '%', aThorn: '되돌림 ' + P(v) + '%', aRes: '저항 ' + P(v) + '%', pThird: '피해 +' + NH(v), pRun: '피해 +' + NH(v), pMana: '최대 +' + P(v) + '%', pLegacy: '방패 ' + NH(v), pPair: '쿨 -' + P(v) + '%', pEye: '한 대마다 +' + (Math.round(v * 1000) / 10) + '%', pBlood: '회복 ' + (Math.round(v * 1000) / 10) + '%', pBig: '배수 +' + Math.round(v * 10) / 10 })[id] || '+' + P(ARENA_ST.AURA * n) + '%';
}
function cellTxt(id, j, n) {
  const S = ARENA_ST; if (!n) return '';
  if (j === 0) return '+' + Math.round(n * S.KB * 100) + '% 멀리';
  if (j === 1) return '+' + (n * S.STG).toFixed(2) + '초';
  if (j === 2) return '+' + Math.round(n * S.RNG * 100) + '% 넓게';
  if (j === 4) return '-' + Math.round(n * S.CD * 100) + '%';
  const t = pwType(id); return t === 'aura' ? auraTxt(id, n) : (PWN[t] || '+') + Math.round(n * (t === 'ba' ? CFG.wave.ba.crUp[2] : S.PW) * 100) + '%';
}
// 카드 안에 이름과 나란히 적는 짧은 값
const cellVal = (j, n) => { const S = ARENA_ST; return !n ? '' : j === 0 ? '+' + Math.round(n * S.KB * 100) + '%' : j === 1 ? '+' + (n * S.STG).toFixed(2) + '초' : j === 2 ? '+' + Math.round(n * S.RNG * 100) + '%' : j === 4 ? '-' + Math.round(n * S.CD * 100) + '%' : ''; };
// 속성 설명 한 줄 (아레나는 하나만 넣으니 첫 값. 수치는 config.js el.so)
function elSay(e) {
  const o = SOX[e], P = x => Math.round(x * 100) + '%';
  return e === 'fire' ? '맞은 적이 ' + o.t[0] + '초 동안 불타요 (초당 ' + NH(o.d[0]) + ')' : e === 'ice' ? '맞은 적이 ' + o.t[0] + '초 동안 ' + P(o.k[0]) + ' 느려져요' : e === 'thunder' ? P(o.c[0]) + ' 확률로 근처 적에게 번개 피해 ' + NH(o.d[0]) :
    e === 'wind' ? '맞은 적을 조금 밀고, 나는 ' + P(o.sp[0]) + ' 빨라져요' : e === 'earth' ? P(o.c[0]) + ' 확률로 ' + o.t[0] + '초 기절시켜요' : e === 'poison' ? '맞힐수록 독이 쌓여요 (' + o.max[0] + '번까지)' :
    e === 'light' ? '준 피해의 ' + P(o.k[0]) + '만큼 회복해요' : '맞은 적이 3초 동안 ' + P(o.k[0]) + ' 더 아파요';
}
// 속성 상성 한 줄: 무엇에 강하고 약한지
function elVs(e) { const a = ELS.filter(x => elMult(e, x) > 1).map(x => ELN[x]), b = ELS.filter(x => elMult(e, x) < .8).map(x => ELN[x]); return (a.length ? a.join('·') + '에 강함' : '') + (b.length ? ' · ' + b.join('·') + '에 약함' : ''); }
function stDo(a) {
  const s = Game.s; if (!s || (s.gp !== 2 && s.gp !== 3)) return;
  if (Game.role === 'guest') Net.send({ t: 'st', a }); else statAct(s, Game.me, a);
}
function stpClose() { if (!PN.open) return; PN.open = false; PN.base = null; PN.sig = ''; $('stp').hidden = true; }
function stpFrame(s) {
  const p = s.p[Game.me];
  if (!PN.open) {   // 판을 연 때의 내 점수 = [−] 한계·남은 점수 막대 길이 (방장은 rules.js st0와 같다)
    PN.open = true; PN.sig = ''; PN.tip = ''; $('stp').hidden = false;
    PN.base = p.st0 || { acr: p.acr || 0, spt: p.spt, pt: p.sk.map(x => x.pt.slice()), so: p.so.slice() };
  }
  const o = s.tv ? { rdy: s.p.every((q, i) => i === Game.me || q.rdy || s.aw[i]) ? 1 : 0, sk: [], so: [] } : s.p[1 - Game.me], sig = JSON.stringify([p.sk.map(x => x.pt), p.spt, p.so, p.rdy, s.tv && s.p.map(q => q.rdy), o.rdy, o.rdy ? o.sk.map(x => x.pt) : 0, o.so, s.rw]);
  if (sig !== PN.sig) { PN.sig = sig; stpDraw(s, p, o); }
  const left = Math.max(0, s.gt || 0), sec = Math.ceil(left) + '초 남음', fill = (left / ARENA_ST.TIME * 100).toFixed(1) + '%';
  if (PN.tm && PN.sec !== sec) { PN.sec = sec; PN.tm.textContent = sec; }
  if (PN.bar && PN.fill !== fill) { PN.fill = fill; PN.bar.style.width = fill; }
}
function stpDraw(s, p, o) {
  const S = ARENA_ST, B = PN.base, L = p.spt, me = Game.me, lock = !!p.rdy, w = s.gw, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const wt = w === undefined || w < 0 ? '무승부' : same(s, w, me) ? '이겼어요' : '졌어요';
  const disabled = lock ? ' disabled' : '', el = p.so[0], pick = !B.so.length, need = pick && !el;
  const flag = (n, c) => [0, 1].map(i => '<i class="' + c + (i < n ? ' on' : '') + '"></i>').join('');
  let h = '<div class="hd"><div class="tt"><h1>' + (s.rd - 1) + '라운드 ' + wt + '</h1><span class="sc" role="img" aria-label="나 ' + s.rw[me & 1] + ' 대 ' + s.rw[1 - (me & 1)] + ' 상대">' + flag(s.rw[me & 1], 'me') + '<b>:</b>' + flag(s.rw[1 - (me & 1)], 'ri') + (pick ? '' : '<span class="myel">' + ELI[el] + ' ' + ELN[el] + ' 속성</span>') + '</span></div>' +
    '<span class="left' + (L ? '' : ' zero') + '">남은 스탯 <b>' + L + '</b></span><span class="time"><span class="tm"></span><span class="tb"><i></i></span></span></div>';
  if (pick)   // 속성: 처음 스탯 판에서 하나. 안 고르면 [준비 끝]이 안 눌리고, 시간이 다 되면 아무거나
    h += '<div class="stel' + (need ? ' need' : '') + '"><h2>' + (need ? '속성을 하나 고르세요!' : ELI[el] + ' ' + ELN[el] + ' 속성') + '</h2><div class="els">' +
      ELS.map((e, k) => '<button class="el' + (e === el ? ' on' : '') + '" aria-pressed="' + (e === el) + '" data-e="' + k + '" style="--ec:' + hex(ELC[e]) + '"' + disabled + '><i>' + ELI[e] + '</i>' + ELN[e] + '</button>').join('') + '</div>' +
      '<p class="ed">' + (el ? '<b>' + elSay(el) + '</b><small>' + elVs(el) + '</small>' : '<b>내 모든 공격에 붙는 힘이에요</b><small>누르면 설명이 나오고, 다시 바꿀 수 있어요</small>') + '</p></div>';
  h += '<div class="rows">';
  { const n = p.acr || 0, canM = !lock && n > (B.acr || 0), canP = !lock && L > 0 && n < S.MAX, d = ' data-k="cr" data-j="3"', c = Math.round(crOf(p) * 100);
    h += '<div class="cd bk-atk crh"><div class="cap"><span class="ic">' + icon('aCr') + '</span><b>내 영웅</b></div><div class="in"><div class="cell" style="--tc:#c2451c"><button class="pm m"' + d + ' data-d="-" aria-label="크리티컬 1점 빼기"' + (canM ? '' : ' disabled') + '>−</button><button class="lb"' + d + ' data-d="?" aria-label="크리티컬 확률 ' + c + '%, 뜻 보기"><span>크리티컬 <small>' + c + '%</small></span><span class="pp">' + Array.from({ length: S.MAX }, (_, i) => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</span></button><button class="pm"' + d + ' data-d="+" aria-label="크리티컬 1점 더하기"' + (canP ? '' : ' disabled') + '>+</button></div></div></div>'; }
  p.sk.forEach((sl, k) => {
    const D = SK[sl.id];
    h += '<div class="cd bk-' + SKILL_CARDS[sl.id].tab + '"><div class="cap"><span class="ic">' + icon(sl.id) + '</span><b>' + esc(D.n) + '</b></div><div class="in">';
    for (const j of stCells(sl.id)) {
      const n = sl.pt[j], b0 = (B.pt[k] && B.pt[k][j]) || 0, canM = !lock && n > b0, canP = !lock && L > 0 && n < S.MAX;
      const [name, color] = STC[j], label = esc(D.n) + ' ' + name, data = ' data-k="' + k + '" data-j="' + j + '"';
      h += '<div class="cell" style="--tc:' + color + '"><button class="pm m"' + data + ' data-d="-" aria-label="' + label + ' 1점 빼기"' + (canM ? '' : ' disabled') + '>−</button>' +
        '<button class="lb"' + data + ' data-d="?" aria-label="' + label + ' ' + n + '점, 뜻 보기"><span>' + name + ' <small>' + (j === 3 && n ? cellTxt(sl.id, j, n).replace(/^[^+\-\d]*/, '') : cellVal(j, n)) + '</small></span><span class="pp">' + Array.from({ length: S.MAX }, (_, i) => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</span></button>' +
        '<button class="pm"' + data + ' data-d="+" aria-label="' + label + ' 1점 더하기"' + (canP ? '' : ' disabled') + '>+</button></div>';
    }
    h += '</div></div>';
  });
  let foe = '상대가 고르는 중…';
  if (s.tv) foe = palsOf(s).map(i => esc(palName(i)) + (s.p[i].rdy || s.aw[i] ? ' <b>준비 끝</b>' : ' 고르는 중')).join(' · ');
  else if (o.rdy) {
    const tot = [0, 0, 0, 0, 0]; for (const sl of o.sk) for (let j = 0; j < 5; j++) tot[j] += (sl.pt && sl.pt[j]) || 0;
    foe = '<b>상대 준비 끝</b> ' + (tot.map((n, j) => n ? STC[j][0] + ' ' + n : '').filter(Boolean).join(' · ') || '안 찍음') + (o.so[0] ? ' · ' + ELN[o.so[0]] : '');
  }
  h += '</div><div class="ft"><span class="fo" role="status">' + (PN.tip || foe) + '</span>' +
    '<button class="ud" data-a="undo" aria-label="처음으로"' + disabled + '><svg viewBox="0 0 24 24"><path d="M12 5V1L6 6.5 12 12V8a5 5 0 1 1-5 5H4a8 8 0 1 0 8-8z"/></svg></button>' +
    '<button class="auto" data-a="auto"' + disabled + '>추천</button><button class="go' + (L === 0 && !lock && !need ? ' pulse' : '') + (lock ? ' wait' : '') + (need ? ' need' : '') + '" data-a="go"' + disabled + '>' +
    (lock ? (o.rdy ? s.rd + '라운드 시작!' : (s.tv ? '모두 기다리는 중…' : '상대 기다리는 중…')) : need ? '속성을 골라 주세요' : '준비 끝') + '</button></div>';
  const panel = $('stpIn'), scroll = panel.querySelector('.rows')?.scrollTop || 0;
  panel.innerHTML = h;
  if (scroll) panel.querySelector('.rows').scrollTop = scroll;
  PN.tm = panel.querySelector('.tm'); PN.bar = panel.querySelector('.tb i'); PN.sec = ''; PN.fill = '';
}
$('stpIn').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const s = Game.s, p = s && s.p[Game.me]; if (!p) return;
  if (b.dataset.a === 'go' && !PN.base.so.length && !p.so.length) {   // 속성부터 고르게: 속성 칸을 흔들어 보여 준다
    const q = $('stpIn').querySelector('.stel'); q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake'); return;
  }
  PN.tip = b.dataset.k === 'cr' ? '<b>크리티컬</b> 1점에 +' + pct(CFG.hero.crAr) + '%. 기본 공격이 가끔 ' + CFG.hero.crK + '배로 아파요' : b.dataset.k !== undefined ? '<b>' + STC[+b.dataset.j][0] + '</b> ' + STC[+b.dataset.j][2] : '';
  if (b.dataset.d === '?') { PN.sig = ''; return; }
  if (b.dataset.a) stDo([b.dataset.a]);
  else if (b.dataset.e !== undefined) stDo(['e', +b.dataset.e]);
  else if (b.dataset.k === 'cr') stDo([b.dataset.d, 'cr']);
  else if (b.dataset.k !== undefined) stDo([b.dataset.d, +b.dataset.k, +b.dataset.j]);
  PN.sig = '';   // 방장·봇은 다음 장면에 바로 다시 그림
});
