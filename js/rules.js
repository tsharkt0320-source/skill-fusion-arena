// 게임 규칙 (판정): 화면과 분리. 방장만 판정하고, 손님은 이동만 미리 계산한다.
// 브라우저와 node(봇 시뮬레이션 tools/sim.js) 양쪽에서 쓴다. window·document를 쓰지 않는다.
// ---------- 공통 규칙 (판정 코드: 화면과 분리. 방장만 판정하고, 손님은 이동만 미리 계산한다) ----------
// 맵 크기는 모드마다 다르다: 대전 1670×1000 (시안 22: 시안 13의 2500을 2/3로, 진영 사이를 줄임), 웨이브 1360×1540 (네 문 모두 가운데 타워에서 18칸)
// newState가 setMap(mode)로 바꾼다. 다른 파일은 W·H·LANE_T·LANE_B·TOWER_X·GATES를 실행 중에만 읽는다
// 아레나 1:1 (시안 14, C3·M2): 1200×1200, 가운데 둥근 경기장
// 수치는 config.js의 설정 표(CFG)에서 읽는다 (v43, 설정 페이지 ①). 아래 이름들은 맨 끝 useCfg()가 채운다 (불러올 때 + cfgSet 뒤)
const { CFG: CF, CFG_DEF: CF0, cfgMerge: cfMerge } = typeof CFG !== 'undefined' ? { CFG, CFG_DEF, cfgMerge } : require('./config.js');
const DKMAP = typeof DARKMAP !== 'undefined' ? DARKMAP : require('./darkmap.js');   // 어둠지하의 땅
let MAPS;
let W = 0, H = 0, LANE_T = 0, LANE_B = 0, WAVEM = false, BOSSM = false, ARENA = false, LANEM = false, WALLM = '', ICEB = 0, AMAP = 0, LAKEM = false, WMAP = 0, DARKM = false;   // AMAP: 고른 아레나 맵 (0 별빛 천문대 · 1 얼음 호수, arenaMap이 정한다). LAKEM: 지금 판이 얼음 호수인지. WMAP: 고른 웨이브 (0 침략자 · 1 어둠지하), DARKM: 지금 판이 어둠지하인지.
// ICEB: 보스전의 보스 (0 용암괴수 · 1 얼음공주, bossKind가 정한다). ARENA: 지금 판이 아레나인지 (setMap이 정한다)
const DT = 1 / 30; let SPEED, R;
let ATK_CD, ATK_DMG, ATK_RNG, BASE_HP, HP_PER_LV, MAX_LV, ATK0, START_X, WAVE_START, CALM_T, CALM_HEAL, HIDE_SPD;
let VS_MINION, VS_TOWER, MINION_VS_P;   // 플레이어가 미니언·타워에 주는 피해 배수, 미니언이 영웅에게
let GAME_T, FIRST_WAVE, WAVE_T;
const TOWER_X = [0, 0]; let TW_X, TOWER_RANGE, TOWER_CD, TOWER_R, TW_HERO, TW_MINION, TW_ESCORT, TW_NOESC;
// 대전 타워: 팀마다 본진 하나 (시안 13 "라", 예전 바깥 800 → 안쪽 900 → 본진 1100) [x, 체력, 종류]. 본진이 부서지면 진다. 웨이브는 가운데 타워 하나
let MP_LV, WAVE_TOWER_HP, WAVE_TOWER_DMG;   // 웨이브 가운데 타워: 사방에서 오니 대전 타워보다 튼튼하게
let TW_PVP;
function mkTowers(mode) {
  if (mode === 'arena' || mode === 'boss') return [];
  if (mode === 'wave') return [{ tm: 0, x: W / 2, y: H / 2, hp: WAVE_TOWER_HP, mhp: WAVE_TOWER_HP, cd: 0, k: 'n' }];   // 사방에서 오니 예전(1200)보다 튼튼하게
  const out = [];
  for (let tm = 0; tm < 2; tm++) for (const [x, hp, k] of TW_PVP) out.push({ tm, x: tm ? W - x : x, y: H / 2, hp, mhp: hp, cd: 0, k });
  return out;
}
// ---- 편 (보스 협동전 준비, 2026-12-22) ----
// 보통은 두 영웅(0·1)이 서로 적이다. 협동(s.co)이면 두 영웅과 그 소환수가 한 편이고, 적은 tm 2뿐이다
const NOFOE = Object.freeze({ hp: 0, mhp: 1, x: 1e6, y: 1e6, sk: [], so: [] });   // 협동에는 상대 영웅이 없다: 쓰러진 채 아주 먼 곳에 있는 것으로 친다
const isHero = (s, a) => a >= 0 && a < s.p.length;                 // 영웅 번호인가. 셋 이상이면 몬스터 편은 s.mt = 9, 숲·보스 편은 s.nt = 8이라 영웅 번호(0~3)와 안 겹친다 (둘까지는 예전 그대로 3·2)
// 2대2(s.tv, 시안 99): 영웅 번호가 짝수(0·2)면 파랑 편, 홀수(1·3)면 빨강 편. 미니언과 타워의 tm 0·1도 같은 편 번호라 그대로 맞는다
const sameTv = (s, a, b) => !!s.tv && a >= 0 && b >= 0 && a < 4 && b < 4 && !((a ^ b) & 1);
const same = (s, a, b) => a === b || sameTv(s, a, b);             // 같은 편인가 (내 미니언, 친구의 소환수까지)
const mates = (s, i, j) => i !== j && isHero(s, i) && isHero(s, j) && (!!s.co || sameTv(s, i, j));   // 두 영웅이 친구인가
const foeL = (s, i) => s.co ? [] : s.tv ? [0, 1, 2, 3].filter(j => (j ^ i) & 1) : [1 - i];   // 상대 영웅 번호들
const foeI = (s, i, at) => { const L = foeL(s, i); if (L.length < 2) return L[0]; at = at || s.p[i]; const v = j => { const o = s.p[j]; return (o.hp > 0 ? 0 : 4e6) + (o.hide > 0 || o.uns > 0 ? 2e6 : 0) + Math.hypot(o.x - at.x, o.y - at.y); }; return v(L[1]) < v(L[0]) ? L[1] : L[0]; };   // 그중 at에서 가까운 한 명 (쓰러지거나 숨은 사람은 나중에)
const hby = (s, j, i) => { if (s.tv) s.p[j].hby = i; };            // j를 마지막으로 때린 영웅 (결과 화면의 준 피해)
const foes = (s, a, b) => a !== b && !(s.co && a < s.p.length && b < s.p.length) && !sameTv(s, a, b);   // a편과 b편이 적인가 (영웅 번호, 몬스터 tm, 탄·예고 주인 o)
const foeOf = (s, i, at) => s.co ? NOFOE : s.p[s.tv ? foeI(s, i, at) : 1 - i];   // 영웅 i의 상대 영웅 (둘이면 at에서 가까운 쪽)
const sumFoe = (s, t, tm) => foes(s, t.tm, tm) && (t.tm !== s.nt || !!s.bo || t.ag === tm);   // 소환수가 노릴 적: 숲 캠프는 주인과 싸우는 중일 때만, 보스전의 적은 늘
const foeHs = (s, i) => s.co && i === s.mt ? s.p : s.tv ? foeL(s, i).map(j => s.p[j]) : [foeOf(s, i)];   // 노릴 영웅들: 함께 하는 웨이브의 몬스터는 두 영웅 모두
const bodyOf = (s, i) => s.p[i] || s.mb;                          // 때린 쪽의 몸. 함께 하는 웨이브의 몬스터 편(s.mt = 3)은 영웅 자리가 아니라 s.mb
const heroN = s => s.mode === 'wave' && !s.co && !s.dl ? 1 : s.p.length;   // 이 판에서 움직이는 영웅 수
// 가장 가까운 서 있는 친구의 번호 (둘이면 늘 다른 한 명)
const palI = (s, i) => { if (s.p.length < 3) return 1 - i; let b = -1, d = 1e9; s.p.forEach((f, j) => { if (j !== i && f.hp > 0) { const v = dist(f, s.p[i]); if (v < d) { d = v; b = j; } } }); return b < 0 ? (i ? 0 : 1) : b; };
const lagOf = (s, i) => i ? (s.lgs ? s.lgs[i] : s.lg) || 0 : 0;   // 손님 화면이 늦은 시간(초). 셋 이상이면 사람마다 s.lgs
const startAt = i => [[1, 0], [-1, 0], [0, 1], [0, -1]][i].map((v, k) => (k ? H : W) / 2 + v * WAVE_START);   // 웨이브에서 서는 자리: 타워의 오른쪽·왼쪽·아래·위
const bossOf = s => s.co ? s.m.find(m => m.ty === 'L' && m.hp > 0) || null : null;   // 보스 협동전의 보스 (js 아래쪽 stepBoss)
const gapR = t => t.ty === 'L' ? MT.L.r - R : 0;   // 보스는 몸이 커서, 사거리를 잴 때 몸 크기만큼 가깝게 친다
const BOSS_B = -3;   // 사건에서 '맞은 사람' 자리에 보스를 적을 때
const frontTower = (s, tm) => s.t.find(t => t.tm === tm && t.hp > 0) || null;
const foeTower = (s, i) => s.co ? null : frontTower(s, 1 - (s.tv ? i & 1 : i)), myTower = (s, i) => frontTower(s, s.co ? 0 : s.tv ? i & 1 : i);   // 협동: 상대 타워는 없고, 타워 하나를 둘이 함께 지킨다
// 숲 캠프 (중립 몬스터, tm 2): 잡은 영웅이 경험치를 받는다. 다 잡으면 다시 나온다 [x, y, 종류, 마리 수, 다시 나오는 초]
let CAMPS;
let CAMP_FIRST, CAMP_LEASH, CAMP_WK, CAMP_TK;   // 처음 나오는 시간, 캠프에서 이만큼 멀어지면 쫓기를 멈추고 돌아간다, 세지는 정도
// 혼자 웨이브 몬스터 문: 동, 서, 북, 남
const GATES = [[W + 40, H / 2], [-40, H / 2], [W / 2, LANE_T - 50], [W / 2, LANE_B + 50]], GATE_N = ['동', '서', '북', '남'], GN = () => DARKM ? 2 : 4;   // GN: 부술 수 있는 문(어둠지하는 둥지) 수
const arenaMap = v => { AMAP = v ? 1 : 0; }, mapNo = m => m === 'boss' ? ICEB : m === 'arena' ? AMAP : m === 'wave' ? WMAP : 0, mapSet = (m, v) => { if (m === 'boss') bossKind(+v === 1); else if (m === 'arena') arenaMap(+v === 1); else if (m === 'wave') WMAP = +v === 1 ? 1 : 0; };   // 모드마다 고른 보스·맵 번호 (시안 111). 방 소식의 bk로 간다
const bossKind = v => { ICEB = v ? 1 : 0; };   // 판을 만들기(newState) 전에 부른다. 손님은 방장이 보낸 값으로
function setMap(mode) {   // 배열은 그 자리에서 바꾼다 (node 도구가 받아 둔 것도 같이 바뀌게)
  DARKM = mode === 'wave' && WMAP === 1; [W, H, LANE_T, LANE_B] = MAPS[DARKM ? 'dark' : MAPS[mode] ? mode : 'pvp'];
  ARENA = mode === 'arena'; LAKEM = ARENA && AMAP === 1; BOSSM = mode === 'boss'; WAVEM = mode === 'wave'; LANEM = !ARENA && !BOSSM && mode !== 'wave'; WALLM = LANEM ? 'lane' : DARKM ? 'dark' : mode === 'wave' && CF.wave.lair.on ? 'wave' : '';   // WALLM: 벽이 있는 맵
  TOWER_X[0] = TW_X; TOWER_X[1] = W - TW_X;
  if (DARKM) GATES.splice(0, 4, ...[0, 1, 0, 1].map(k => DKMAP.nest[k].slice())); else GATES.splice(0, 4, [W + 40, H / 2], [-40, H / 2], [W / 2, LANE_T - 50], [W / 2, LANE_B + 50]);
}
// ---- 라인전 갈림길 협곡 (시안 89 나): 위는 언덕, 가운데는 길, 아래는 골짜기. 높이는 모델(models/map/canyon.glb)과 같은 식이다 ----
const cl01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
function laneU(x, z) {   // 칸으로 잰 자리(가운데가 0) → 땅 높이 (칸). 화면의 그림자 프로그램(map89.js LAND)도 같은 식을 쓴다
  const a = Math.abs(x), w = .32 * Math.cos(a * 1.35) + .2 * Math.cos(a * 2.7 + 1); let h, r;
  if (z < 0) {
    h = 1.7 * cl01((-5.5 + w - z) / .38) * cl01((10.6 + .3 * Math.cos(z * 1.7) - a) / .38);
    if (z > -11.3 && z < -7.6 && a > 9.8) h = Math.max(h, 1.7 * cl01((14.4 - a) / 3.9) * cl01((z + 11.3) / .3) * cl01((-7.6 - z) / .3));
    if (a < 2.2) { r = 1.7 * cl01((-4.4 - z) / 3.1); h = r + (h - r) * cl01((a - 1.85) / .3); }
    return h;
  }
  h = -1.6 * cl01((z - 5.5 + w) / .38) * cl01((11.4 + .3 * Math.cos(z * 1.7) - a) / .38);
  if (z > 7.4 && z < 11.1 && a > 10.6) h = Math.min(h, -1.6 * cl01((15.4 - a) / 4.1) * cl01((z - 7.4) / .3) * cl01((11.1 - z) / .3));
  if (a < 2.2) { r = -1.6 * cl01((z - 4.4) / 3.1); h = r + (h - r) * cl01((a - 1.85) / .3); }
  return h;
}
const laneH = (x, y) => LANEM ? laneU((x - W / 2) / 40, (y - H / 2) / 40) : 0, laneLv = (x, y) => { const h = laneH(x, y); return h > .95 ? 1 : h < -.95 ? -1 : 0; };
// 걸을 수 있는 자리: 절벽에서 반 칸은 떨어져 있어야 한다. 5픽셀 칸으로 한 번만 만들어 둔다 (방장과 손님이 똑같이 쓴다)
let LOKW = 0; const LOKS = {};
// 어둠지하의 벽까지 거리 (칸). 0보다 작으면 걸을 수 있는 땅
const SD20 = (() => { const b = atob(DKMAP.sd), a = new Int16Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i) - 128; return a; })();
function sd20(x, y) { const n = DKMAP.nw, u = Math.max(0, Math.min(n - 1.001, x / 20)), v = Math.max(0, Math.min(DKMAP.nh - 1.001, y / 20)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return ((SD20[k] * (1 - a) + SD20[k + 1] * a) * (1 - b) + (SD20[k + n] * (1 - a) + SD20[k + n + 1] * a) * b) / 24; }
function lairOk(x, y) {   // 네 소굴의 바위벽: 가운데 쪽만 열려 있다
  const C = CF.wave.lair; for (const [a, b] of C.at) { const d = Math.hypot(x - a, y - b); if (d > C.wall[0] && d < C.wall[1] && Math.abs(angD(Math.atan2(y - b, x - a) - Math.atan2(b - H / 2, a - W / 2))) < C.wall[2]) return 0; } return 1;
}
function laneOk(x, y) {
  let LOK = LOKS[WALLM]; LOKW = Math.ceil(W / 5) + 1;
  if (!LOK && WALLM !== 'lane') { const n = Math.ceil(H / 5) + 1; LOK = LOKS[WALLM] = new Uint8Array(LOKW * n); for (let j = 0; j < n; j++) for (let i = 0; i < LOKW; i++) LOK[j * LOKW + i] = DARKM ? sd20(i * 5, j * 5) < -.22 ? 1 : 0 : lairOk(i * 5, j * 5); }
  if (!LOK) {
    const n = Math.ceil(H / 5) + 1, L = new Uint8Array(LOKW * n), A = [0, 1, 2, 3, 4, 5, 6, 7].map(k => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
    for (let j = 0; j < n; j++) for (let i = 0; i < LOKW; i++) { const u = (i * 5 - W / 2) / 40, v = (j * 5 - H / 2) / 40, h = laneU(u, v); L[j * LOKW + i] = A.every(a => Math.abs(laneU(u + a[0] * .22, v + a[1] * .22) - h) < .4 && Math.abs(laneU(u + a[0] * .45, v + a[1] * .45) - h) < .6) ? 1 : 0; }
    LOK = LOKS.lane = L;
  }
  return LOK[Math.round(y / 5) * LOKW + Math.round(x / 5)] !== 0;
}
const LTURN = [0, .45, -.45, .9, -.9, 1.3, -1.3];
function laneWalk(p, x0, y0) {   // (x0, y0)에서 지금 자리까지 걸어온다. 절벽에 닿으면 절벽을 따라 미끄러진다
  let dx = p.x - x0, dy = p.y - y0, d = Math.hypot(dx, dy); if (d < 1e-6 || !laneOk(x0, y0)) return laneOut(p);
  const n = Math.ceil(d / 6), st = d / n; dx /= d; dy /= d; let x = x0, y = y0;
  for (let k = 0; k < n; k++) {
    let go = 0; for (const t of LTURN) { const c = Math.cos(t), q = Math.sin(t), nx = x + (dx * c - dy * q) * st * c, ny = y + (dx * q + dy * c) * st * c; if (laneOk(nx, ny)) { x = nx; y = ny; go = 1; break; } }
    if (!go) break;
  }
  p.x = x; p.y = y;
}
function laneOut(p) {   // 순간이동·자리 바꾸기로 절벽에 걸리면 가장 가까운 설 자리로 나온다
  if (laneOk(p.x, p.y)) return;
  for (let r = 5; r < 160; r += 5) for (let k = 0; k < 16; k++) { const x = p.x + Math.cos(k * Math.PI / 8) * r, y = p.y + Math.sin(k * Math.PI / 8) * r; if (x > R + 40 && x < W - R - 40 && y > LANE_T + R && y < LANE_B - R && laneOk(x, y)) { p.x = x; p.y = y; return; } }
}
// 시야: (ax, ay)에서 (bx, by)가 보이나. 위는 아래에서 안 보이고, 골짜기 속은 가까이 가야 보인다. rng 보이는 거리 (없으면 높이에 따라)
function sees(ax, ay, bx, by, rng, k = 1) {   // k: 망원경 (높이마다 보는 거리에 곱한다)
  const C = CF.lane.sight, d = Math.hypot(ax - bx, ay - by); if (d < C.near) return true;
  const a = laneLv(ax, ay), m = rng || (a > 0 ? C.up : a < 0 ? C.low : C.mid) * k; if (d > m) return false;
  const b = laneLv(bx, by); return !(b > a) && !(b < 0 && a > b && d > C.into);
}
function sightOf(s, i) {   // i번 편이 밝히는 자리들 [x, y, 거리, 망원경 배수]
  if (s.tv) i &= 1; const C = CF.lane.sight, L = []; s.p.forEach((p, j) => { if (p.hp > 0 && same(s, j, i)) L.push([p.x, p.y, 0, 1 + eqV(p, 7)]); });
  for (const t of s.t) if (t.tm === i && t.hp > 0) L.push([t.x, t.y, C.tow]);
  for (const m of s.m) if (same(s, m.tm, i) && m.hp > 0 && m.ty !== 'F') L.push([m.x, m.y, C.min]);
  s.p.forEach((p, j) => { if (p.ow && p.ow[2] > s.time && same(s, j, i)) L.push([p.ow[0], p.ow[1], eqV(p, 11)]); });   // 앉혀 둔 부엉이
  return L;
}
const sightOn = s => LANEM && !s.mode && !!CF.lane.sight.on && !s.lit && !s.over;   // s.lit: 스킬 연습처럼 모두 보이는 판
function markUns(s, i) {   // i번 편이 못 보는 몬스터·미니언을 표시하고, 보이는지 묻는 함수를 돌려준다 (손님 폰도 쓴다)
  if (s.tv) i &= 1; const L = sightOf(s, i), see = t => L.some(q => sees(q[0], q[1], t.x, t.y, q[2], q[3]));
  for (const m of s.m) if (!same(s, m.tm, i)) m.uns = see(m) ? m.uns & ~(1 << i) : m.uns | 1 << i;
  return see;
}
function stepSight(s) {   // 영웅과 숲 몬스터가 상대에게 보이나. p.uns = 1이면 상대가 못 본다, m.uns 비트 = 못 보는 편
  if (!sightOn(s)) { if (s.p.some(p => p.uns)) for (const p of s.p) p.uns = 0; return; }
  for (let i = 0; i < 2; i++) { const q = markUns(s, i); for (const j of foeL(s, i)) { const o = s.p[j]; o.uns = o.shw > 0 || q(o) ? 0 : 1; } }
  for (const p of s.p) p.shw = Math.max(0, (p.shw || 0) - DT);
}
const spotI = (m, i) => spot(m) && m.la !== 'sleep' && !(m.uns >> (i & 1) & 1);   // i번 편이 저절로 노릴 수 있는 몬스터
const hid = p => p.hide > 0 || p.uns > 0;   // 상대가 저절로 노릴 수 없는가: 은신했거나 시야 밖
let MT;   // 미니언·몬스터·소환수 종류 (config.js mon)
let WAVE_HP2;   // 웨이브 몬스터 체력 배수
let WAVE_N, WAVE_GAP, WAVE_MAX, WAVE_FIRST, WAVE_CNT0, WAVE_CNTK, WAVE_CNTM, WAVE_HPK, WAVE_DMGK, WAVE_EXPK, RSP0, RSPK, LANE_K;
let EXP_A, EXP_B; const EXP_NEED = lv => EXP_A + EXP_B * lv;   // lv → lv+1에 필요한 경험치
const lvScale = lv => 1 + (lv - 1) * HP_PER_LV / BASE_HP;
// 화면 숫자 (시안 85): 규칙 속 체력·피해 → NH, 마나 → NM. 글에 적힌 숫자는 numTxt
const NH = v => Math.round(v * CF.num.hp), NM = v => Math.round(v * CF.num.mp);
// 레벨마다 세지는 정도가 25% → 10%로 줄어든 만큼 상대도 낮춘다 (그 레벨에서 새 힘 / 예전 힘)
const lvEase = lv => lvScale(lv) / (1 + (lv - 1) * CF.num.old), wvEase = w => lvEase(Math.min(MAX_LV, 1 + w * CF.wave.lvK));
const PREFIX = 'sfa64-';                            // 버전이 다른 화면끼리는 서로 못 찾게 한다

// 속성 8개. 상성: 불 → 얼음 → 대지 → 번개 → 바람 → 불 순환, 빛과 어둠은 서로에게 강하다
const ELS = ['fire', 'ice', 'earth', 'thunder', 'wind', 'poison', 'light', 'dark'];
const ELN = { fire: '불', ice: '얼음', earth: '대지', thunder: '번개', wind: '바람', poison: '독', light: '빛', dark: '어둠' };
const BEATS = { fire: 'ice', ice: 'earth', earth: 'thunder', thunder: 'wind', wind: 'fire' };
let EL_WIN, EL_LOSE, EL_SAME;
function elMult(a, d) { if (!a || !d) return 1; if ((a === 'light' && d === 'dark') || (a === 'dark' && d === 'light')) return EL_WIN; if (BEATS[a] === d) return EL_WIN; if (BEATS[d] === a) return EL_LOSE; return a === d ? EL_SAME : 1; }

// 속성 소켓: Lv5·10·15에 하나씩. 넣은 속성의 효과가 모든 공격에 실린다. 숫자는 [1개, 2개, 3개]
let SO_LV;
let SOX;
const SOD = {
  fire: ['화상 3초, 초당 2', '화상 4초, 초당 3', '화상 4초, 초당 4, 화상 중인 적은 회복 -50%'],
  ice: ['둔화 20%, 1초', '둔화 35%, 1.5초', '둔화 50%, 2초, 3번 연속 맞히면 빙결 0.5초'],
  thunder: ['25% 확률로 근처 적 1명에게 번개 4', '40% 확률, 2명', '55% 확률, 3명, 번개 6'],
  wind: ['맞힌 적 20 밀침, 내 이동 속도 +5%', '30 밀침, 이동 +10%', '40 밀침, 이동 +15%, 자동 공격 +15%'],
  earth: ['15% 확률로 기절 0.3초', '25% 확률, 0.4초', '35% 확률, 0.5초, 받는 피해 -8%'],
  poison: ['맞힐 때마다 중독 1중첩 (중첩당 초당 0.5, 최대 6)', '최대 10, 중첩당 초당 0.7', '최대 15, 중첩당 초당 1'],
  light: ['준 피해의 5% 회복', '준 피해의 9% 회복', '13% 회복, 체력이 가득이면 넘친 만큼 보호막 (최대 20)'],
  dark: ['맞힌 적 저주 3초 (받는 피해 +8%)', '저주 받는 피해 +14%', '+20%, 저주 걸린 적을 쓰러뜨리면 마나 20'] };
const soN = (p, el) => p.so ? p.so.filter(e => e === el).length : 0;
// 몸(방어) 속성: 가장 많이 넣은 속성, 같으면 먼저 넣은 속성
function bodyEl(p) { let b = '', bn = 0; for (const e of p.so) { const n = soN(p, e); if (n > bn) { b = e; bn = n; } } return b; }
// 공격 상성: 넣은 속성 중 상대에게 가장 유리한 하나
function atkEl(p, t) { let b = '', bm = -1; for (const e of p.so || []) { const m = elMult(e, t.el); if (m > bm) { bm = m; b = e; } } return b; }
// 회복 (불 소켓 3개짜리 화상에 걸려 있으면 절반)
function healP(p, h) { if (p.burn > 0 && p.burnH) h *= 0.5; p.hp = Math.min(p.mhp, p.hp + h); }
// 안티 (2026-12-22 사용자): 15초 동안 모든 스킬 피해와 상태 이상에 면역. 이동저하·평타·미니언·포탑은 그대로 맞고, 디스펠로만 벗겨진다
const immune = t => !t.ty && (t.anti > 0 || t.av > 0);   // av 화신: 스킬 피해와 상태 이상이 안 통한다. 물리는 맞는다
function immuneFx(s, t, ev, sk) {   // '면역' 표시. 계속 닿는 스킬은 0.6초에 한 번만
  if (s.pm && !t.ty && pmHit(s, s.p.indexOf(t), 1)) pmGive(s, s.p.indexOf(t), ev, 1);
  if (!sk && s.time - t.immAt < 0.6 && s.time >= t.immAt) return;
  t.immAt = s.time;
  ev.push({ k: 'sx', w: 'antiAbsorb', sk, b: s.p.indexOf(t), x: Math.round(t.x), y: Math.round(t.y) });
}
function beginAnti(p) {   // 켜는 순간 걸려 있던 상태 이상도 사라진다 (이동저하는 남는다)
  p.anti = SK.anti.t;
  p.stun = p.frz = p.sil = p.fear = p.curse = p.burn = p.burnAcc = p.psn = p.psnAcc = p.crs = p.iceN = p.hv = p.rev = p.frog = p.dk = 0;
}
// 소켓 효과를 맞은 대상에게 싣는다. i = 때린 플레이어, t = 맞은 대상(영웅·미니언·몬스터), d = 준 피해
function soFx(s, i, t, d, ev) {
  const a = s.p[i]; if (!a || !a.so.length || !t || t.hp <= 0 || t.tower !== undefined || ghostInv(t)) return;
  const m = elMult(atkEl(a, t), t.el), k = m > 1.05 ? 1.5 : m < 0.8 ? 0.5 : 1, L = lvScale(a.lv), ok = !immune(t); let n;   // ok: 안티 중에는 얼음 이동저하만 걸린다
  if (ok && (n = soN(a, 'fire'))) { t.burn = Math.max(t.burn || 0, SOX.fire.t[n - 1] * k); t.burnD = SOX.fire.d[n - 1] * L; t.burnBy = i; t.burnH = n >= 3 ? 1 : 0; }
  if ((n = soN(a, 'ice'))) {
    if (!(t.slow > 0)) { t.iceN = 0; t.slowK = 0; }
    t.slowK = Math.max(t.slowK || 0, SOX.ice.k[n - 1]); t.slow = Math.max(t.slow || 0, SOX.ice.t[n - 1] * k);
    if (n >= 3 && ok && ++t.iceN >= 3) { t.iceN = 0; t.stun = Math.max(t.stun || 0, 0.5 * k); ev.push({ k: 'frz', x: Math.round(t.x), y: Math.round(t.y) }); }
  }
  if (ok && (n = soN(a, 'earth')) && Math.random() < SOX.earth.c[n - 1]) { t.stun = Math.max(t.stun || 0, SOX.earth.t[n - 1] * k); ev.push({ k: 'hm', x: Math.round(t.x), y: Math.round(t.y), el: 2 }); }
  if (ok && (n = soN(a, 'wind'))) { const dr = dirTo(a, t), v = SOX.wind.push[n - 1] * k / 0.1; t.kx = dr[0] * v; t.ky = dr[1] * v; t.kt = 0.1; }
  if (ok && (n = soN(a, 'poison'))) { t.psn = Math.min(SOX.poison.max[n - 1], (t.psn || 0) + 1); t.psnT = 4; t.psnD = SOX.poison.d[n - 1] * L; t.psnBy = i; }
  if (ok && (n = soN(a, 'dark'))) { t.crs = 3 * k; t.crsK = SOX.dark.k[n - 1]; t.crsBy = i; }
  if ((n = soN(a, 'light')) && a.hp > 0) {
    const h = d * SOX.light.k[n - 1], over = a.hp + h - a.mhp; healP(a, h);
    if (n >= 3 && over > 0) { a.bar = Math.min(20, (a.bar || 0) + over); a.barT = Math.max(a.barT || 0, 5); }
  }
  if ((n = soN(a, 'thunder')) && Math.random() < SOX.thunder.c[n - 1]) {
    let c = 0;
    for (const o of foesIn(s, i, t.x, t.y, 170)) {
      if (o === t || c >= SOX.thunder.n[n - 1]) continue; c++;
      ev.push({ k: 'zap', x: Math.round(t.x), y: Math.round(t.y), tx: Math.round(o.x), ty: Math.round(o.y) });
      hit(s, i, o, SOX.thunder.d[n - 1] * L, '', ev, { quiet: 1, noSo: 1 });
    }
  }
}
// 중독·저주 시간 (미니언·몬스터·영웅 공통). 중독 피해를 돌려준다
function dotTick(t) { let d = 0; if (t.psn > 0) { t.psnT -= DT; d = t.psn * t.psnD * DT; if (t.psnT <= 0) t.psn = 0; } if (t.crs > 0) t.crs -= DT; return d; }

// 스킬 (시험값). d = 기본 피해, cd = 쿨타임(초)
// 액션 전투: wind/delay = 준비 시간(바닥 예고, 그동안 제자리), rec = 쓴 뒤 빈틈(못 움직임), miss = 상대를 노렸는데 빗나가면 더 생기는 빈틈
// 스킬 표는 skills.js의 카드에서 만든다 (브라우저: 먼저 불러온 SKILL_CARDS / node: require). 카드의 tab → cat (atk 공격 · aura 오라 · sum 소환 · move 이동·방어)
const { SKILL_CARDS: SKC, TAB_CAT: SKT } = typeof SKILL_CARDS !== 'undefined' ? { SKILL_CARDS, TAB_CAT } : require('./skills.js');
const MY_ID = ['myA1', 'myA2', 'myA3', 'myB1', 'myB2', 'myB3', 'myC1', 'myC2', 'myC3', 'myD1', 'myD2', 'myD3'];   // 내가 만드는 스킬의 번호: 영웅 번호마다 셋 (아래 mySet이 채운다)
for (const id of MY_ID) SKC[id] = { ...SKC.mbolt, n: '융합 스킬', md: ['arena', 'boss'], off: 1, wpn: 0 };
const SK = {};
for (const id in SKC) { const { n, tab, act, fx, ult, nw, melee, far, off, ...f } = SKC[id]; SK[id] = { n, cat: SKT[tab], ...f }; }
const SK2 = Object.keys(SKC).filter(id => !SKC[id].off);   // 지금 고를 수 있는 스킬 (off = 뺀 카드: 관통 창)
// 모드마다 고를 수 있는 것 (카드 md: 되는 모드만 적는다. 없으면 어디서나). 타워가 있어야 하는 스킬은 아레나에 안 나온다 (시안 44)
// 스킬은 직업과 상관없이 모두 고른다 (2026-12-23 사용자: "일단 직업관계없이 다"). CLS_ONLY를 1로 바꾸면 카드 melee는 근접 영웅(NEAR_CLS)만, 카드 far는 먼 거리 영웅만 고르고 카드로도 나온다. 직업을 모르면(봇 시험) 거르지 않는다
const CLS_ONLY = 0;
const NEAR_CLS = ['war', 'nea', 'tor'], isNear = cls => NEAR_CLS.includes(cls);
const okIn = (id, mode, cls) => (!SKC[id].md || SKC[id].md.includes(mode || 'pvp')) && (!CLS_ONLY || !cls || (isNear(cls) ? !SKC[id].far : !SKC[id].melee)), poolOf = (mode, cls) => SK2.filter(id => okIn(id, mode, cls));
// 시작할 때 고르는 개수: 아레나 8 · 웨이브·보스 6 · 라인전 START_N(2, 나머지는 레벨업 카드로)
let START_N;
const LOAD_N = 8, PRESS_N = 6, loadN = mode => mode === 'arena' ? 8 : mode === 'wave' || mode === 'boss' ? 6 : START_N;   // 누르는 스킬은 어디서나 6개까지. 맨 위 두 칸은 라인전·웨이브 = 안티·디스펠, 아레나 = 오라 2개
let MP_MAX, MP_REG;   // 마나
// 기술을 쓰면 이만큼 제자리에 묶인다 (돌진은 돌진 시간 + 빈틈)
const lockOf = D => (D.kind === 'dash' ? D.t : 0) + (D.wind || D.delay || 0) + (D.rec || 0) + (D.cnt > 1 ? (D.cnt - 1) * (D.gap || 0) : 0);
const SKI = Object.keys(SK);
const ZK = ['line', 'quake', 'met', 'arc', 'spin', 'nova', 'strike', 'slam', 'bSlam', 'bSweep', 'bMark', 'bLine', 'bRing', 'bShare', 'bRoar', 'bSafe', 'bQuake', 'bSpread', 'bJudge', 'bSpin', 'bFreeze', 'bAsh', 'bChain', 'bDisp', 'bPull', 'bErupt', 'dLine', 'dDive', 'dTail', 'dBall', 'dGate', 'mBite', 'mRain', 'mBack', 'mLatch', 'mRoll', 'mHowl', 'mArm', 'mHop', 'mTong', 'mSlam', 'mGoo', 'bOut', 'echo', 'bTide', 'bSeed', 'bCover', 'bMemo', 'bCord', 'bRock', 'bClaw', 'bBall', 'bFlip', 'bCrum', 'bHole', 'bGlyph', 'bShade', 'bGaze', 'bLink', 'bEgg', 'bSpell', 'bThorn', 'bFeed', 'bClock', 'bTick', 'bCub', 'mRock', 'mLick', 'bBlow', 'lDive', 'lFan', 'lUp', 'wWeb', 'wPad', 'wThr', 'cSpot', 'cLine', 'cCone', 'cInk', 'iSpear', 'iSpike', 'iHole', 'iSnow', 'iSkate', 'iVan', 'iTwin', 'iShot', 'iJail', 'iBall', 'iMirror', 'iSlash', 'iDance', 'dNight', 'dEye', 'dMaw', 'dStar', 'cFire', 'cWeb'];   // 바닥 예고 종류. arc·spin·nova = 근접 기술 선딜레이(바닥 예고 뒤 판정)
let PICK_MAX, REROLLS, SK_MAX, CARD_N, LV_PW, LV_EFCD, LV_EFMP, LV_AURA, HP_CARD, EXP_SHARE;

// 캐릭터: 고른 8칸(sk), 속성 소켓(so), 마나. 몸 속성(el)은 소켓에서 정해진다
function newPlayer(i) {
  return { x: i ? W - START_X : START_X, y: H / 2, fx: i ? -1 : 1, fy: 0, hp: BASE_HP, mhp: BASE_HP, lv: 1, exp: 0, atk: ATK0,
    dashT: 0, dx: 0, dy: 0, dv: 0, mv: '', seq: 0, aggro: 0, calm: 0, el: '', lock: 0, sk: [], so: [],
    mp: MP_MAX, mmp: MP_MAX, bar: 0, barT: 0, teleT: 0, tp: 0, pend: null,
    slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, burnAcc: 0, kt: 0, kx: 0, ky: 0,
    shield: 0, chD: 0, hits: [], ox: 0, oy: 0, inv: 0, dgAge: 9, dgHit: 0, pf: 0, sil: 0, frz: 0, ghost: 0, rw: null, kT: 0,
    au: [], sh: [], fear: 0, anti: 0, emp: 0, lnk: 0, lnkT: 0, spin: 0, curse: 0, cls: '', bs: [], hold: 0, ctr: 0, root: 0, shd: 0, ham: 0, hamN: 0, hq: null, brk: 0, pv: [], hN: 0, ...zeroPs(), lp: [], lpD: 0, bu: [0, 0, 0, 0, 0, 0], bn: 0, bg: [0, 0, 0, 0, 0, 0], gd: 0, eq: EQK.map(() => 0), hs: 1, hpK: 1, ...zero46(),   // ham: 막타 망치를 든 시간, hamN: 쌓은 수, hq: 내려찍는 중, brk: 재건축 벽돌을 듦   // bs: 라인전 기본기 칸 [{ id, cd }] (8칸 밖 따로 버튼)   // 12-21 개편: 공포·안티·다음 스킬 강화·사슬 남은 시간·묶인 시간·회전베기 켜짐·저주 낙인
    pk: { q: [], of: [], rr: REROLLS }, spt: 0, rdy: 0, usd: [], nx: null };   // usd: 아레나에서 이미 쓴 스킬(다시 못 씀), nx: 스킬 바꾸기 판에서 고르는 중인 8칸, spt: 아레나 스탯 점수 남은 것, rdy: 스탯 판 준비 끝
}
// 고른 칸 넣기 (n개까지): 고른 차례 그대로가 버튼 자리(Q부터)다. 오라도 자기 칸을 차지한다. 강화 카드로 pw(위력) 또는 ef(효율)이 오른다
const bid = id => SK[id] && SK[id].bs || id;   // 내가 만든 스킬이면 모양이 되는 스킬의 이름 (움직임·그림·소리를 고를 때)
const newSlot = id => ({ id, lv: 1, pw: 0, ef: 0, cd: 0, ch: 2, pt: [0, 0, 0, 0, 0], ...(isMy(id) ? { fu: SK[id].fu } : {}) });
function setLoadout(p, ids, n = LOAD_N) {
  const ok = ids.filter(id => SK[id] && SK[id].cat).slice(0, n);
  p.sk = ok.map(newSlot);   // ch: 연속 도약 모아 둔 횟수, pt: 아레나 스탯 점수 [밀기, 휘청, 범위, 세기, 쿨]
}
// 앞에서부터 n개. 모두 같은 종류면 마지막 하나는 다른 종류로 바꾼다
function twoCats(L, n) {
  const out = L.slice(0, n);
  if (n > 1 && out.length === n && out.every(id => SK[id].cat === SK[out[0]].cat)) { const o = L.slice(n).find(id => SK[id].cat !== SK[out[0]].cat); if (o) out[n - 1] = o; }
  return out;
}
// 봇용 무작위: 누르는 스킬 6개 = 공격 3, 소환 1, 이동·방어 2. 아레나는 맨 위 두 칸(7·8번째)에 오라 2개
function randLoad(mode) {
  if (mode !== 'arena' && loadN(mode) < PRESS_N) return twoCats(shuffle(poolOf(mode).filter(id => !isAura(id))), loadN(mode));   // 라인전: 2개로 시작
  const by = c => shuffle(poolOf(mode).filter(id => SK[id].cat === c));
  const atk = by('atk').slice(0, 3), sum = by('sum').slice(0, 1), aura = by('aura').slice(0, loadN(mode) - PRESS_N), mv = by('move');
  if (mode === 'boss' && !atk.concat(mv.slice(0, 2)).some(isMove)) mv.unshift(mv.find(isMove));
  return atk.concat(sum, mv.slice(0, 2), aura);
}
// 받은 스킬이 이 모드의 개수와 맞는지 확인 (틀리면 무작위)
// 이동기: 보스의 땅울림을 넘길 수 있는 스킬. 보스전은 6칸 가운데 하나가 꼭 이동기여야 한다
const isMove = id => ['dash', 'tele', 'blink', 'ghost'].includes(SK[id].kind), loadOk = (l, mode) => mode !== 'boss' || l.some(id => id && isMove(id));
function cleanLoad(l, mode, i) { const a = Array.isArray(l) ? [...new Set(l.filter((id, k) => myOk(id, mode, i) ? l.findIndex(x => myOk(x, mode, i)) === k : SK2.includes(id) && okIn(id, mode)))] : []; if (a.length === loadN(mode) && !loadOk(a, mode)) a[a.length - 1] = 'roll'; return a.length === loadN(mode) && a.every((id, k) => isAura(id) === k >= PRESS_N) ? a : randLoad(mode); }
// 캐릭터 종류 (12-21 개편): 영웅 모양 → 직업. 무기 스킬(wpn)의 끝자리 효과 등이 직업마다 다르다
const HERO_CLS = { lion: 'war', star: 'mage', hunter: 'arch', nea: 'nea', tor: 'tor', ori: 'ori' }, CLS = ['', 'war', 'mage', 'arch', 'nea', 'tor', 'ori'];   // 새 영웅은 맨 뒤에만 (통신 번호)
const BASE_SK = Object.keys(SKC).filter(id => SKC[id].base);   // 라인전 기본기 (카드 base: 안티·디스펠)
function newState(mode, load, load1, hr, duo, more) {   // duo: 웨이브를 함께 할 때 사람 수 (1이나 true는 둘, 3·4는 셋·넷. 보스전도 3·4). more: 셋째부터의 스킬 묶음
  setMap(mode); const co = mode === 'wave' || mode === 'boss', tv = !co && duo > 2, cnt = tv ? 4 : duo > 2 ? Math.min(4, duo) : 2, ids = Array.from({ length: cnt }, (_, i) => i);
  const s = { tick: 0, time: 0, wave: 0, next: FIRST_WAVE, nt: cnt > 2 ? 8 : 2, p: ids.map(i => newPlayer(i)), pr: [], zn: [], m: [], cq: [], cpr: [], tt: [], gf: [], fo: [], sq: [], cg: [], ac: [], t: mkTowers(mode), nid: 1, over: false, winner: -1, why: '', st: ids.map(() => ({ d: 0, c: 0, v: 0, b: 0 })), aw: ids.map(() => 0) };   // aw: 끊긴 친구 (0 있음 · 1~30 기다리는 초 · -1 나감, 시안 97 가), st: 결과 화면 기록 (d 준 피해, c 묶은 횟수, v 피한 횟수, b 지금 묶임)
  if (tv) { s.tv = 1; if (mode !== 'arena') { s.rs = [0, 0, 0, 0]; s.p.forEach((p, i) => Object.assign(p, laneAt(i))); } }   // 라인전·아레나 2대2. rs: 쓰러진 영웅이 일어날 때까지 남은 초
  if (Array.isArray(hr)) s.p.forEach((p, i) => { p.cls = HERO_CLS[hr[i]] || ''; });
  s.p.forEach(p => { p.fn = CF.fuse.n[mode || 'lane'] || 0; });   // 융합할 수 있는 횟수
  if (mode === 'wave') {   // 혼자 웨이브: 상대 영웅·상대 타워 없음. 내 타워를 지킨다
    s.mode = 'wave'; s.mp = WMAP; s.next = WAVE_FIRST; s.clr = 1; s.n = duo ? cnt : 1; s.mt = cnt > 2 ? 9 : duo ? 3 : 1;   // n: 사람 수 (난이도), mt: 몬스터 편 번호
    s.camp = 0; s.due = 0; s.cgo = 0; s.wp = ids.map(() => ({ undo: [], lv0: 1, dead: 0, rsp: 0, rv: 0, gone: 0, act: '', fn: 0 }));   // 야영지 정비: camp 열림, due 다 잡으면 열릴 차례, cgo 한 명만 준비했을 때 남은 초. wp 영웅마다: undo 되돌리기, lv0 지난 정비 때 레벨, dead 쓰러짐, rsp 살아날 때까지, rv 친구가 살린 시간, gone 나감, act 야영지에서 방금 한 일 (남은 점수는 p.spt)
    // 상대 자리(p[1])는 쓰러진 채 맵 밖에 둔다 = 몬스터 편. 몬스터 바닥 예고 공격의 속성 효과(addStatus)는 이 자리의 속성(불) 기준
    if (duo) { s.co = 1; s.p[1].x = W / 2 - WAVE_START; for (const i of ids.slice(2)) [s.p[i].x, s.p[i].y] = startAt(i); s.mb = Object.assign(newPlayer(1), { hp: 0, x: W + 600, el: 'fire' }); }   // 둘이면 두 영웅이 한 편이고, 몬스터 편의 몸은 따로 둔다
    else Object.assign(s.p[1], { hp: 0, x: W + 600, el: 'fire' });
    s.p[0].x = W / 2 + WAVE_START;
  }
  if (mode !== 'arena') s.p.forEach(p => { p.bs = BASE_SK.map(id => ({ id, cd: 0 })); });   // 라인전·웨이브는 안티·디스펠 2칸. 아레나엔 없음
  if (mode === 'arena') { s.mode = 'arena'; s.mp = AMAP; s.next = 1e9; s.rw = [0, 0]; s.rd = 1; s.p.forEach(p => { p.mhp *= ARENA_HPK; }); arenaReset(s); }
  if (mode === 'boss') {   // 보스 협동전 (v53부터 로비에서 열림): 두 영웅이 한 편. 타워·미니언·숲 캠프 없음
    s.mode = 'boss'; s.co = 1; s.next = 1e9; bossInit(s);
  }
  s.cp = (mode === 'arena' || mode === 'boss' || DARKM ? [] : CAMPS[mode === 'wave' ? 'wave' : 'pvp']).map(c => ({ c, t: CAMP_FIRST, ids: [] }));
  if (load) setLoadout(s.p[0], load, loadN(mode));
  if (load1) setLoadout(s.p[1], load1, loadN(mode));
  if (more) ids.slice(2).forEach(i => { if (more[i - 2]) setLoadout(s.p[i], more[i - 2], loadN(mode)); });
  for (const p of s.p) for (const x of p.sk) if (!okIn(x.id, mode, p.cls)) x.id = shuffle(poolOf(mode, p.cls).filter(id => SK[id].cat === SK[x.id].cat && !p.sk.some(y => y.id === id)))[0] || x.id;   // 먼 거리 영웅이 든 근접 스킬은 같은 종류로 바꾼다
  heroStat(s); heroPs(s); if (mode !== 'boss' && CF.perf.on) s.pm = pmInit(s);
  return s;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const laneAt = i => ({ x: i & 1 ? W - START_X : START_X, y: H / 2 + (i < 2 ? -40 : 40), fx: i & 1 ? -1 : 1, fy: 0 });   // 라인전 2대2에서 서는 자리: 우리 본진 앞에 나란히
const seen = m => m.hp > 0 && !m.dig && m.la !== 'sky' && !(m.born > 0);                              // 때릴 수 있는가 (땅속 두더지는 안 됨)
const spot = m => seen(m) && !m.hid;                              // 저절로 노릴 수 있는가 (숨은 카멜레온은 안 됨. 넓은 스킬과 날아가는 탄에는 맞는다)
const flies = t => !!t.ty && !!MT[t.ty].fly && !(t.gnd > 0);       // 지금 하늘에 떠 있는가 (gnd: 땅에 떨어진 시간)
const isGnd = id => !!(id && SK[id] && SK[id].gnd);                // 땅 스킬: 하늘 몬스터에게 안 맞는다
function dirTo(a, b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
const towerPos = i => ({ x: TOWER_X[i], y: H / 2 });
// 웨이브 가운데 타워: 몸이 겹치면 밖으로 밀고, 걷던 쪽(fx, fy)으로 조금 미끄러뜨린다. 순간이동은 넘어간다
function twOut(p, m, fx, fy, cx = W / 2, cy = H / 2) {
  let x = p.x - cx, y = p.y - cy, d = Math.hypot(x, y); if (d >= m) return; if (d < .01) { x = 1; y = 0; d = 1; }
  const nx = x / d, ny = y / d, g = m - d, k = g < 20 ? g * CF.tower.slide * (fx * -ny + fy * nx < 0 ? -1 : 1) : 0, ax = nx * m - ny * k, ay = ny * m + nx * k, q = m / Math.hypot(ax, ay); p.x = cx + ax * q; p.y = cy + ay * q;
}
// 땅으로 걷는 몬스터와 소환수. 땅속·하늘·구르는 중·매달린 중·큰 기술 중에는 지나간다. 타워를 때리는 거리보다 멀리 밀지는 않는다
function monTw(s) {
  if (s.rf || s.dl) return;
  for (const m of s.m) {
    const T = MT[m.ty]; if (m.hp > 0 && T.spd && !m.dig && !flies(m) && m.ty !== 'Y' && !m.rl && !m.stk && !(m.la && m.la !== 'tired' && m.la !== 'sleep')) twOut(m, Math.min(CF.tower.waveR + T.r, TOWER_R + T.rng - 3), m.x - (m.qx ?? m.x), m.y - (m.qy ?? m.y));
    m.qx = m.x; m.qy = m.y;
  }
}
function clampP(p) { const air = p.mg > 0; if (!air) { if (p.roc) for (const F of p.roc) rockOut(F, p, R); if (p.fo) for (const F of p.fo) wallPush(F, p, R); if (p.rg) for (const F of p.rg) ringIn(F, p, R); } if (p.ro) for (const F of p.ro) duelOut(F, p, R); p.x = Math.max(R + 40, Math.min(W - R - 40, p.x)); p.y = Math.max(LANE_T + R, Math.min(LANE_B - R, p.y));
  if (WAVEM && p.ar) { p.cx = undefined; const dx = p.x - W / 2, dy = p.y - H / 2, d = Math.hypot(dx, dy), m = p.ar - R; if (d > m) { p.x = W / 2 + dx / d * m; p.y = H / 2 + dy / d * m; } return; }   // 틈 안과 겨루기: 둥근 경기장. 타워도 바위벽도 없다
  if (air) p.cx = undefined; else if (WALLM) { if (p.cx !== undefined) { laneWalk(p, p.cx, p.cy); p.cx = undefined; } else laneOut(p); }
  if (WAVEM && !air) { twOut(p, CF.tower.waveR + R, p.fx || 0, p.fy || 0); if (CF.wave.nest.on) for (let k = 0; k < GN(); k++) { const a = nestAt(k); twOut(p, CF.wave.nest.r + R, p.fx || 0, p.fy || 0, a.x, a.y); } }   // 보라 문 안으로는 못 들어간다
  if (ARENA) { const dx = p.x - W / 2, dy = p.y - H / 2, d = Math.hypot(dx, dy), m = ARENA_OUT - R; if (d > m) { p.x = W / 2 + dx / d * m; p.y = H / 2 + dy / d * m; } }
  if (BOSSM) { const dx = p.x - W / 2, dy = p.y - H / 2, d = Math.hypot(dx, dy) || 0.01, m = Math.max(ICEB ? 0 : MT.L.r + R, Math.min(Math.max(CF.boss.r - R / 2, Math.min(CF.boss.lava.out, p.ld || 0)), d)); if (m !== d) { p.x = W / 2 + dx / d * m; p.y = H / 2 + dy / d * m; } if (ICEB && p.ib) iceBody(p); } }   // 보스전: 보스 몸 바깥 ~ 싸움터 끝(밀려나 용암에 있으면 p.ld = 지금 거리까지, 안쪽으로만 걸어 돌아온다).  아레나: 바깥 벽(용암 끝)까지만
// 유령 질주: 기존 스냅샷 칸에 남은 가속 시간을 보낸다. 중도 해제하면 음수로 보낸다.
const ghostInv = p => p.ghost > SK.ghost.t - SK.ghost.inv + 1e-6 || p.mg > 0;   // mg: 매가 하늘에 있다
const spd = p => SPEED * (CF.hero.st[p.cls] ? CF.hero.st[p.cls].sp : 1) * (SUP === 'diet' ? 1 + CF.sup.diet * (1 - Math.max(0, Math.min(1, p.hp / p.mhp))) : 1) * (p.spin ? 0.7 : 1) * (p.slow > 0 && !(p.gi > 0) ? 1 - p.slowK : 1) * spd46(p) * (1 + auraV(p, 'aSpd') + (p.fuH > 0 ? FU.haste.v : 0) + (p.sprint > 0 ? SK.sprint.val : 0) + (p.hide > 0 ? p.bk > 0 ? SK.backst.spd : p.vl > 0 ? 0 : HIDE_SPD : 0) + (p.dr > 0 ? SK.drum.val : 0) + (Math.abs(p.ghost || 0) > 0 ? SK.ghost.val : 0) + (soN(p, 'wind') ? SOX.wind.sp[soN(p, 'wind') - 1] : 0));
const ringV = p => eqV(p, 4) + (p.bg ? p.bg.reduce((a, q) => a + (q && ITK[q[0]] === 'ring' ? q[1] : 0), 0) * CF.shop.it.ring[0] : 0);   // 태엽 반지: 라인전에서는 산 횟수, 웨이브에서는 가방에 든 개수만큼 (한 개의 값은 두 모드가 같다)
const skCd = (p, sl) => (sl.fu && !isMy(sl.id) ? Math.max(SK[sl.id].cd, fuCd(sl.fu)) : SK[sl.id].cd) * Math.pow(LV_EFCD, sl.ef || 0) * (1 - auraV(p, 'aCd')) * (1 - ringV(p)) * (1 - ARENA_ST.CD * ptOf(sl, 4));
const manaOf = (p, sl) => sl ? (sl.fu && !isMy(sl.id) ? CF.fuse.mana : 1) * (SK[sl.id].mana || 0) * Math.pow(LV_EFMP, sl.ef || 0) : 0;
// 같은 모양을 기본 스킬과 내가 만든 스킬로 둘 다 들 수 있어서 상태를 따로 센다: spin 1 기본·2 내 것, ioN 비트 1·2, stN 기본은 한 자리·내 것은 열 자리
const mine1 = id => isMy(id) ? 1 : 0, spinOn = (p, id) => bid(id) === 'whirl' && p.spin === 1 + mine1(id), spinSl = p => p.spin && p.sk.find(x => spinOn(p, x.id)) || null;
const castMana = (p, sl) => spinOn(p, sl.id) || (sl.id === 'rebuild' && p.brk) || again46(p, sl.id) ? 0 : manaOf(p, sl);
function endWhirl(p, sl) {
  p.spin = 0; p.spinT = 0;
  if (sl) sl.cd = endCd(p, sl);
}
// 돋보기 광선 (2026-12-28 사용자): 화면을 누르고 있는 동안 inp.bm = [내 자리에서 노리는 곳까지]가 계속 온다. 떼거나(값이 없음) 다른 스킬을 누르거나 마나가 떨어지면 멈춘다
// p.lz 1 준비·2 쏘는 중, lzA 지금 쪽(각), lzL 광선 길이, lzH 같은 적을 이어 맞힌 초 (여기까지 손님에게 감) · lzx·lzy 노리는 곳, lzT 준비 시간, lzI 입력이 끊긴 칸, lzD 초당 피해, lzTg 맞고 있는 적, lzM 못 맞힌 초
const bmOk = b => Array.isArray(b) && Number.isFinite(b[0]) && Number.isFinite(b[1]) && Math.hypot(b[0], b[1]) > 1, lensMp = sl => SK.lens.mps * Math.pow(LV_EFMP, sl && sl.ef || 0);
function endLens(p) { const sl = p.sk.find(x => x.id === 'lens'); if (sl) sl.cd = p.lz === 1 ? 1 : endCd(p, sl); p.lz = p.lzH = p.lzL = 0; }   // 한 번도 못 쏘고 떼면 1초 뒤에 다시
function lensIn(p, inp) {
  const o = p.sk[inp.sk]; if (!bmOk(inp.bm) || whirlStopped(p) || (o && o.id !== 'lens') || inp.bs !== undefined) return endLens(p);
  p.lzI = 0; p.lzx = inp.bm[0]; p.lzy = inp.bm[1];
}
const asks = D => D.kind === 'tgt' || !!D.ask;   // 방장이 대상을 확인한 뒤에만 마나·쿨타임을 쓰는 스킬 (대상이 없으면 안 나간다)
const whirlStopped = p => p.hp <= 0 || p.stun > 0 || p.sil > 0 || p.frz > 0 || p.fear > 0;
function beginGhost(p) {
  p.ghost = SK.ghost.t * pwK(p, 'ghost');   // 길어진 만큼 무적도 길다 (ghostInv)
  p.slow = p.stun = p.frz = p.kt = p.burn = p.burnAcc = p.psn = p.psnAcc = p.crs = p.iceN = 0;
}
// 오라 세기: 강화 1단계마다 +20%
// 오라는 두 군데에서 온다: 아레나는 고른 칸(p.sk), 라인전·웨이브는 몬스터를 잡아 얻은 것(p.au = [{ id, lv, u: 꺼지는 시각, 0 = 끝까지 }])
const isAura = id => !!SK[id] && SK[id].cat === 'aura';
const isPsv = id => !!SK[id] && !!SK[id].psv;   // 나만 받는 패시브 (아래 "패시브"). 카드 묶음은 오라와 같아서 아레나 오라 칸에 들어간다
const aurasOf = p => p.sk.filter(x => isAura(x.id) && !isPsv(x.id)).concat(p.au || []);
// 나눠 받기 (2026-12-24 사용자): CFG.aura.r(6칸) 안의 친구와 소환수도 받는다. 겹치면 센 쪽 하나만. 친구에게서 받는 것은 p.sh = [{ id, v }] (내 것보다 셀 때만 들어 있다)
const auraGone = (s, i) => !s.p[i] || s.p[i].hp <= 0 || !!(s.co && s.wp && s.wp[i] && s.wp[i].gone);
function shareAuras(s) {
  for (let i = 0; i < s.p.length; i++) { const p = s.p[i], had = p.sh && p.sh.length; p.sh = []; if (!(s.co || s.tv) || auraGone(s, i)) continue;
    for (let j = 0; j < s.p.length; j++) { const o = s.p[j]; if (!mates(s, i, j) || auraGone(s, j) || dist(p, o) > CF.aura.r + (had ? 12 : 0)) continue;   // 끝에서 켜졌다 꺼졌다 하지 않게 나갈 때는 조금 더 멀리
      for (const a of aurasOf(o)) { const v = auraOwn(o, a.id), q = p.sh.find(x => x.id === a.id); if (q) q.v = Math.max(q.v, v); else if (v > auraOwn(p, a.id)) p.sh.push({ id: a.id, v }); } } }
}
// 소환수가 받는 세기: 주인(함께 하는 판은 친구도)이 살아서 6칸 안에 있어야 한다
function auraM(s, m, id) { let v = 0; for (let i = 0; i < s.p.length; i++) if ((s.co || s.p[i] === ownerOf(s, m) || sameTv(s, i, m.tm)) && !auraGone(s, i) && dist(s.p[i], m) <= CF.aura.r) v = Math.max(v, auraOwn(s.p[i], id)); return v + heroV(ownerOf(s, m), id) + (id === 'aDef' ? 0 : statV(ownerOf(s, m), id)) + (id === 'aPow' ? eqV(ownerOf(s, m), 0) : 0); }
function auraV(p, id) { const v = auraOwn(p, id), q = p.sh && p.sh.length && p.sh.find(x => x.id === id); return (q && q.v > v ? q.v : v) + (p.lb ? lairV(p, id) : 0) + heroV(p, id) + statV(p, id) + (EQ_AU[id] === undefined ? 0 : eqV(p, EQ_AU[id])); }
// 라인전 장비 (시안 105·117): p.eq = 장비마다 산 횟수(EQK 차례, 새 장비는 맨 뒤에만), p.gd = 돈. 공격력·방어·공격 속도·이동은 오라와 더하고, 쿨타임은 따로 곱하고, 체력·마나는 살 때 늘리고, 망원경은 sightOf가 읽는다
const EQK = ['sword', 'armor', 'heart', 'glove', 'ring', 'orb', 'boots', 'scope', 'glass', 'pig', 'flag', 'owl', 'frost', 'whet', 'fang'], EQ_AU = { aPow: 0, aDef: 1, aAtk: 3, aSpd: 6 }, eqV = (p, k) => p && p.eq && p.eq[k] ? CF.shop.it[EQK[k]][0] * p.eq[k] : 0, eqN = p => p.eq.reduce((a, n) => a + n, 0);
// 영웅 패시브: p.hpv = { 오라 이름: 세기 }. 통신으로 보내지 않고 두 폰이 직업(p.cls)으로 똑같이 센다 (방장은 매 칸, 손님은 상태를 받을 때)
const heroV = (p, id) => p && p.hpv ? p.hpv[id] || 0 : 0;
// 보스전 스탯 카드 (2026-12-26 사용자): p.bc = 고른 장수 [체력, 공격력, 이동 속도, 마나 회복]. 보스 공격은 최대 체력의 비율로 아프므로, 체력 카드는 늘어난 만큼 덜 아프게 해서 정말 더 버티게 한다
const BST = ['hp', 'pow', 'spd', 'mana', 'cr'], BST_AU = { aPow: 1, aSpd: 2, aMana: 3 };
function statV(p, id) { if (!p || !p.bc) return 0; const S = CF.boss.stat, k = BST_AU[id]; return id === 'aDef' ? 1 - 1 / (1 + S.hp * p.bc[0]) : k ? S[BST[k]] * p.bc[k] : 0; }
function offerSt(p) {   // 스킬 카드 두 장 + 스탯 카드 한 장. 올릴 스킬이 모자라면 스탯 카드가 채운다
  const out = offer2(p).filter(c => c[0] === 'p' || c[0] === 'f').slice(0, CARD_N - 1); for (const k of shuffle(BST.map((_, n) => n))) if (out.length < CARD_N) out.push(['s', k]);
  return shuffle(out);
}
function heroPs(s) {
  const T = CF.heroPs, out = i => !!(s.wp && s.wp[i] && s.wp[i].gone), one = p => { const D = p && T[p.cls]; return D ? { [D.id]: s.mode === 'arena' && !s.tv ? D.ar : D.v } : {}; };
  if (s.co) { const h = Object.assign({}, ...s.p.map((p, i) => out(i) ? {} : one(p))); for (const p of s.p) p.hpv = h; } else if (s.tv) for (let i = 0; i < 2; i++) s.p[i].hpv = s.p[i + 2].hpv = Object.assign({}, one(s.p[i]), one(s.p[i + 2])); else for (const p of s.p) p.hpv = one(p);
}
let DKL = null; const lairC = () => DARKM ? DKL : CF.wave.lair;   // 지금 맵의 소굴 표
const LBK = ['tow', 'pow', 'mana', 'cd', 'fog', 'crow', 'mirr', 'twin'], lairK = (p, k) => (p.lb || 0) >> 3 * k & 7;   // k번 소굴을 몇 번 이겼나 (p.lb: 소굴마다 세 칸씩, 7번까지 센다)
const lairB = (p, k) => { const L = lairC(), n = lairK(p, k); return n ? L[LBK[k]] * (1 + L.again * (Math.min(n, L.most) - 1)) : 0; };   // 지금 받는 소굴 혜택
const lairV = (p, id) => id === 'aPow' ? lairB(p, 1) : id === 'aMana' ? lairB(p, 2) : id === 'aCd' ? lairB(p, 3) : id === 'aSpd' ? lairB(p, 4) : id === 'aDef' ? lairB(p, 6) : id === 'aAtk' ? lairB(p, 7) : 0;
function auraOwn(p, id) { const g = p.au && p.au.find(x => x.id === id); if (g) return SK[id].val * (1 + LV_AURA * (g.lv - 1)); const sl = p.sk.find(x => x.id === id); return sl ? SK[id].val * (1 + LV_AURA * (sl.lv - 1) + ARENA_ST.AURA * ptOf(sl, 3)) : 0; }
const dmg2 = (p, sl) => (SK[sl.id].d || 0) * (1 + LV_PW * (sl.pw || 0)) * lvScale(p.lv) * (1 + auraV(p, 'aPow')) * manaK(p) * (pwType(sl.id) === 'd' ? 1 + ARENA_ST.PW * ptOf(sl, 3) : 1);
const pickOf = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// ---- 패시브 (시안 69, 2026-12-24 사용자): 나만 받고, 늘 켜져 있지 않고 조건이 있다 ----
// 라인전·웨이브는 카드로 얻어 p.pv(이름 목록)에, 아레나는 오라 칸(p.sk)에 넣는다. 수치는 카드(skills.js)
// t3 세 번째 한 방을 쌓는 적(-1 상대 영웅 · -10-번호 타워 · 몬스터 id), t3n 쌓은 수, t3t 남은 시간 · rn 달리기 충전 0~1 · hN 체력증진 횟수 · lg 유산 방패 [[남은 양, 남은 시간]] · pl 마지막에 쓴 칸, plT 이어 쓸 수 있는 시간, pj 방금 이어진 앞 칸(-1 없음)
const zeroPs = () => ({ t3: 0, t3n: 0, t3t: 0, rn: 0, lg: [], pl: -1, plT: 0, pj: -1 });
function psvV(p, id) { if (p.pv && p.pv.includes(id)) return 1; const sl = p.sk.find(x => x.id === id); return sl ? 1 + ARENA_ST.AURA * ptOf(sl, 3) : 0; }   // 0 = 없음
const manaK = p => { const k = psvV(p, 'pMana'); return k ? 1 + SK.pMana.val * k * Math.max(0, Math.min(1, p.mp / p.mmp)) : 1; };
function tickPs(p, dt) {
  if (p.t3t > 0 && (p.t3t -= dt) <= 0) p.t3 = p.t3n = 0;
  if (p.plT > 0) p.plT = Math.max(0, p.plT - dt);
  if (p.lg.length) { for (const q of p.lg) q[1] -= dt; if (p.lg.some(q => q[1] <= 0)) p.lg = p.lg.filter(q => q[1] > 0); }
}
function walkCharge(p, d) { if (p.rn < 1 && psvV(p, 'pRun')) p.rn = Math.min(1, p.rn + d / SK.pRun.run); }
// 짝꿍 버튼: 같은 줄의 바로 옆 칸(Q-W-E, A-S-D)을 이어 쓰면 뒤 스킬의 쿨타임이 준다. 한 번 더 눌러 끝내는 것은 새로 쓴 것으로 안 친다
const nextTo = (a, b) => a >= 0 && b >= 0 && Math.floor(a / 3) === Math.floor(b / 3) && Math.abs(a - b) === 1;
const firstUse = (p, sl) => !(spinOn(p, sl.id) || (sl.id === 'rebuild' && p.brk) || again46(p, sl.id));
function pairUse(p, k) {
  const v = psvV(p, 'pPair'), sl = p.sk[k]; sl.lk = 1; if (!v) return;
  const on = p.plT > 0 && nextTo(p.pl, k); if (on) { sl.lk = 1 - SK.pPair.val * v; if (sl.cd > 0.31) sl.cd *= sl.lk; }
  p.pj = on ? p.pl : -1; p.pl = k; p.plT = SK.pPair.t;
}
const endCd = (p, sl) => { const v = Math.max(0, skCd(p, sl) * (sl.lk || 1) - (sl.rl || 0)); sl.rl = 0; return v; };   // 끝난 뒤에 쿨타임이 도는 스킬 (회전베기·별 놓기 …): 처음 쓸 때 이어졌으면 여기서 준다
// 기본 공격이 맞은 뒤: 세 번째 한 방, 달리기 충전
function psvHit(s, i, g, ev) {
  const p = s.p[i], T = g.tower || g, L = lvScale(p.lv), k3 = psvV(p, 'pThird'), kr = psvV(p, 'pRun'); if (!k3 && !kr) return;
  const at = (t, d) => { if (t === g.tower) { const n = hurtTower(s, t, d, i, ev); if (n) ev.push({ k: 'td', x: Math.round(t.x), y: Math.round(t.y), d: Math.round(n) }); } else if (t.ty) hurtMinion(s, t, d * VS_MINION, i, ev); else { const j = s.p.indexOf(t); hby(s, j, i); hurtPlayer(s, j, d, ev); } };
  if (k3) {
    const key = g.tower ? -10 - s.t.indexOf(T) : T.ty ? T.id : s.tv ? tag46(s, T) : -1; if (p.t3 !== key) { p.t3 = key; p.t3n = 0; } p.t3n++; p.t3t = SK.pThird.t;
    if (p.t3n >= 3) { p.t3 = p.t3n = p.t3t = 0; ev.push({ k: 'sx', w: 'p3', a: i, x: Math.round(T.x), y: Math.round(T.y) }); if (T.hp > 0) at(T, (g.tower ? SK.pThird.tw : SK.pThird.val) * k3 * L); }
    else if (T.hp <= 0) p.t3 = p.t3n = p.t3t = 0;
  }
  if (kr && p.rn >= 1 && !g.tower) {
    p.rn = 0; const D = SK.pRun, near = foesIn(s, i, T.x, T.y, D.r).filter(t => t !== T && !hid(t)).sort((a, b) => dist(a, T) - dist(b, T)).slice(0, D.cnt - 1), all = [T, ...near];
    ev.push({ k: 'sx', w: 'prun', a: i, l: all.map(t => [Math.round(t.x), Math.round(t.y)]) });
    for (const t of all) if (t.hp > 0) at(t, D.val * kr * L);
  }
}
// 체력증진: 숲 몬스터와 웨이브의 정예·보스·꼬마용·두꺼비왕. 함께 하는 웨이브는 누가 잡아도 둘 다 (경험치와 같다)
function psvKill(s, m, by, ev) {
  if (m.summon || bossPup(m) || !(m.tm === s.nt || 'eBDKQkw1234567890αβγλ'.includes(m.ty))) return;
  for (const i of s.co && s.wp ? shareOf(s, 0) : isHero(s, by) ? [by] : []) {
    const p = s.p[i], D = SK.pHeart; if (p.hp <= 0 || p.hN >= D.max || !psvV(p, 'pHeart')) continue;
    p.hN++; p.mhp += D.val; p.hp += D.val; ev.push({ k: 'sx', w: 'phe', a: i, x: Math.round(m.x), y: Math.round(m.y), d: D.val });
  }
}
// 소환수 유산
function lgAdd(s, m, ev) {
  const p = ownerOf(s, m); if (!p || p.hp <= 0) return; const v = psvV(p, 'pLegacy'), D = SK.pLegacy; if (!v) return;
  p.lg.push([D.val * v * lvScale(p.lv), D.t]); if (p.lg.length > D.cnt) p.lg.shift();
  ev.push({ k: 'sx', w: 'plg', a: s.p.indexOf(p), x: Math.round(m.x), y: Math.round(m.y), d: Math.round(D.val * v * lvScale(p.lv)) });
}
function lgBlock(s, i, d, ev) { const p = s.p[i]; while (d > 0 && p.lg.length) { const q = p.lg[p.lg.length - 1], a = Math.min(q[0], d); q[0] -= a; d -= a; if (q[0] > 0.01) break; p.lg.pop(); ev.push({ k: 'sx', w: 'plx', a: i, n: p.lg.length }); } return d; }
// 패시브 카드 3장: 이 모드에서 되는 것 가운데 아직 없는 것
function offerPs(p) { const L = shuffle(poolOf('', p.cls).filter(id => isPsv(id) && !p.pv.includes(id))), q = p.sk.some(x => isCrt(x.id)) ? L.findIndex(id => SK[id].crt) : -1; if (q > 2) [L[0], L[q]] = [L[q], L[0]];   // 기본 공격 스킬을 들었으면 셋 중 하나는 기본 공격 패시브
  return L.slice(0, 3).map(id => ['v', id]); }
const packPs = p => p.pv.length || p.sk.some(x => isPsv(x.id)) ? [p.pv.map(id => SKI.indexOf(id)), p.t3, p.t3n, r2(p.rn), p.hN, p.lg.map(q => [r1(q[0]), r1(q[1])]), p.pl, r2(p.plT), p.pj] : 0;
const unpackPs = a => a ? { pv: a[0].map(k => SKI[k]), t3: a[1], t3n: a[2], t3t: 0, rn: a[3], hN: a[4], lg: a[5].map(q => q.slice()), pl: a[6], plT: a[7], pj: a[8] } : { pv: [], hN: 0, ...zeroPs() };

// 이동, 기술 쓰기 접수: 방장과 손님 폰(예측)이 똑같이 쓴다.
// 기술은 여기서 쿨타임·묶임(lock)을 정하고 p.used에 적어 두면, 방장의 useSkill이 피해를 준다
const ringOut = p => { if (p.rg) p.rg = p.rg.filter(F => F.k === 'duel'); };   // 순간이동: 조여드는 결계는 빠져나가고 결투장은 못 나간다
// 얼음 위 걷기 (얼음공주·얼음 호수): 빠르기 p.glx·gly가 누른 쪽으로 천천히 따라붙는다. 두 폰이 같게 여기서만 셈하고 상태로도 보낸다
const SNOWP = [[0, 268], [-255, 83], [-158, -217], [158, -217], [255, 83]], onSnow = (x, y) => Math.hypot(x - W / 2, y - H / 2) > CF.boss.ice.edge || SNOWP.some(([a, b]) => Math.hypot(x - W / 2 - a, y - H / 2 - b) < CF.boss.ice.sr);
function glide(p, tx, ty, dt) {
  const G = LAKEM ? CF.arena.lake : CF.boss.ice, sl = LAKEM || !onSnow(p.x, p.y), k = 1 - Math.exp(-dt * (sl ? Math.hypot(tx, ty) > 1 ? G.go : G.stop : 16)), v = sl ? G.v : 1;
  if (!(p.hp > 0) || p.root > 0 || LAKEM && (p.rt > 0 || p.frz > 0)) { p.glx = p.gly = 0; return; }
  p.glx += (tx * v - p.glx) * k; p.gly += (ty * v - p.gly) * k; if (Math.abs(p.glx) + Math.abs(p.gly) < 2) p.glx = p.gly = 0;
  p.x += p.glx * dt; p.y += p.gly * dt;
}
function glideEnd(p) {   // 벽이나 보스에 닿으면 그쪽 빠르기는 없앤다
  const dx = p.x - W / 2, dy = p.y - H / 2, d = Math.hypot(dx, dy) || 1, q = (p.glx * dx + p.gly * dy) / d;
  if (LAKEM) { if (q > 0 && d >= ARENA_OUT - R - .5) { p.glx -= dx / d * q; p.gly -= dy / d * q; } return; }
  if ((q > 0 && d >= CF.boss.r - R / 2 - 0.5) || (!ICEB && q < 0 && d <= MT.L.r + R + 0.5)) { p.glx -= dx / d * q; p.gly -= dy / d * q; }
  if (ICEB && p.ib) for (const F of p.ib) { const X = p.x - F.x, Y = p.y - F.y, e = Math.hypot(X, Y) || 1, v = (p.glx * X + p.gly * Y) / e; if (v < 0 && e <= F.w + R + 0.5) { p.glx -= X / e * v; p.gly -= Y / e * v; } }
}
function stepMove(p, inp, dt) {
  if (BOSSM) p.ld = Math.hypot(p.x - W / 2, p.y - H / 2);
  if (WALLM) { p.cx = p.x; p.cy = p.y; }   // 절벽: 여기서부터 걸어간 만큼만 나아간다 (순간이동은 뛰어넘는다)
  if (p.lz) lensIn(p, inp);
  p.usedBase = readyBase(p, inp.bs) ? inp.bs : undefined;
  if (p.teleT > 0) { p.teleT -= dt; if (p.teleT <= 0) { p.ox = p.x; p.oy = p.y; const td = SK.tele.dist * pwK(p, 'tele'); ringOut(p); p.tbx = p.x; p.tby = p.y; p.tb = SK.tele.back; p.x += p.tdx * td; p.y += p.tdy * td; p.cx = undefined; clampP(p); if (WALLM) { p.cx = p.x; p.cy = p.y; } p.tp = (p.tp || 0) + 1; } }   // 순간이동 도착
  if (p.dashT > 0) {
    const moveT = p.mv === 'hook' ? Math.min(dt, p.dashT) : dt;
    p.x += p.dx * p.dv * moveT; p.y += p.dy * p.dv * moveT; p.dashT -= dt;
    if (p.mv === 'hook' && p.dashT < 1e-6) p.dashT = 0;
    if (BOSSM && ICEB || LAKEM) { p.glx = p.dx * SPEED; p.gly = p.dy * SPEED; }   // 구르고 나면 그쪽으로 조금 미끄러진다
  } else {
    let mx = inp.mx || 0, my = inp.my || 0; const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    if (p.rev > 0) { mx = -mx; my = -my; }   // 거꾸로 걷기
    if (p.fear > 0) { mx = Math.cos(p.fa || 0) * CF.msk.v.fv; my = Math.sin(p.fa || 0) * CF.msk.v.fv; }   // 공포: 달아난다
    const free = p.hp > 0 && !(p.stun > 0) && !(p.lock > 0);
    let dx = mx, dy = my, d = Math.hypot(dx, dy);
    if (d < 0.2) { dx = p.fx; dy = p.fy; d = Math.hypot(dx, dy) || 1; }
    dx /= d; dy /= d;
    if (!free || p.root > 0 || p.rt > 0 || p.lz || p.mw > 0) { mx = 0; my = 0; }   // root: 덫에 걸림 (스킬은 됨)
    const an = p.mf > 0 && inp.sk >= 0 ? mfKeys(p).indexOf(inp.sk) + 1 : 0; if (an === 1 && p.mg > 0) p.usedP = 1; else if (an && !(p.mg > 0) && !(p['mc' + an] > 0) && free && !(p.mw > 0) && !(p.mh > 0) && !(p.sil > 0) && !(p.fear > 0) && !(p.frz > 0) && !(p.frog > 0) && !(p.root > 0 && an === 1)) { p['mc' + an] = mfD(p).sk[an - 1].cd; p.usedP = an; }   // 동물 스킬
    const k = p.mf > 0 && mfLock(p, inp.sk) || avLock(p, inp.sk) ? -1 : (p.sil > 0 || p.fear > 0) && !(p.sk[inp.sk] && p.sk[inp.sk].id === 'pass') ? -1 : inp.sk, sl = k >= 0 && k < LOAD_N ? p.sk[k] : null, D = sl ? SK[sl.id] : null;   // 봉인 중에는 스킬을 못 누른다
    const blink = D && D.kind === 'blink';   // 연속 도약: 쿨타임과 따로 2번까지 모아 둔다
    const whirl = sl && bid(sl.id) === 'whirl', toggleOff = whirl && spinOn(p, sl.id);
    const tb = D && D.kind === 'tele' && p.tb > 0 && p.tb < D.back - .3;   // 순간이동: 한 번 더 누르면 떠난 자리로 돌아간다. 한 번 누른 것이 0.25초 동안 이어져 들어오므로(input.js) 0.3초 뒤부터 받는다
    const ready = (free || (toggleOff && !whirlStopped(p))) && D && D.kind !== 'aura' && (blink ? sl.ch > 0 : tb || sl.cd <= 0) && p.mp >= castMana(p, sl) && (D.kind !== 'beam' || (!p.lz && bmOk(inp.bm) && p.mp >= 1));
    // 표적기는 방장이 영웅 사거리를 확인한 뒤에만 마나·쿨타임을 쓴다.
    if (ready && asks(D) && !(p.frz > 0)) p.used = k;
    if (ready && !asks(D)) {
      const nw = firstUse(p, sl); p.mp -= castMana(p, sl);
      p.used = k;
      if (!whirl) p.lock = lockOf(D);
      if (sl.id === 'ghost') beginGhost(p);
      else if (ghostInv(p)) p.ghost = -p.ghost;
      if (blink) { sl.ch--; if (sl.cd <= 0) sl.cd = skCd(p, sl); p.ox = p.x; p.oy = p.y; const bd = D.dist * pwK(p, sl.id); ringOut(p); p.x += dx * bd; p.y += dy * bd; p.cx = undefined; p.kt = 0; p.fx = dx; p.fy = dy; p.tp = (p.tp || 0) + 1; }
      else if (tb) { p.ox = p.x; p.oy = p.y; ringOut(p); p.x = p.tbx; p.y = p.tby; p.tb = 0; p.tbk = 1; p.cx = undefined; p.kt = 0; clampP(p); if (WALLM) { p.cx = p.x; p.cy = p.y; } p.tp = (p.tp || 0) + 1; }
      else if (whirl) sl.cd = toggleOff ? skCd(p, sl) : 0.3;
      else if (D.kind === 'beam') { sl.cd = 0; p.lz = 1; p.lzT = -D.wind; p.lzI = p.lzM = p.lzC = p.lzH = p.lzL = 0; p.lzTg = null; [p.lzx, p.lzy] = inp.bm; p.lzA = Math.atan2(p.lzy, p.lzx); }
      else sl.cd = skCd(p, sl);
      if (nw) pairUse(p, k);
      if (D.kind === 'tele' && !tb) { p.fx = dx; p.fy = dy; p.tdx = dx; p.tdy = dy; p.teleT = D.wind; }
      if (D.kind === 'dash') { p.fx = dx; p.fy = dy; p.ox = p.x; p.oy = p.y; p.dx = dx; p.dy = dy; p.dashT = D.t; p.dv = D.v; p.mv = sl.id; }
      if (D.inv && sl.id !== 'ghost') { p.inv = D.inv * pwK(p, sl.id); p.dgAge = 0; p.dgHit = 0; }   // 구르기: 무적 시작
    } else {
      const v = spd(p) * (BOSSM && p.ld > CF.boss.r + 4 ? CF.boss.lava.slow : 1); if (BOSSM && ICEB || LAKEM) glide(p, mx * v, my * v, dt); else { p.x += mx * v * dt; p.y += my * v * dt; }
      const f = Math.hypot(mx, my); if (f > 0.2) { walkCharge(p, v * f * dt); p.fx = mx / f; p.fy = my / f; }   // 묶여서 0이 된 입력으로 나누지 않게
    }
  }
  if (p.mw && p.hp > 0 && !(p.dashT > 0) && !(p.anti > 0)) { const ux = p.mw.x - p.x, uy = p.mw.y - p.y, d = Math.hypot(ux, uy); if (d > 12) { p.x += ux / d * CF.wave.dragon.maw.pull * dt; p.y += uy / d * CF.wave.dragon.maw.pull * dt; } }   // 밤의 입
  clampP(p); if (BOSSM && ICEB || LAKEM) glideEnd(p);
}
// 쿨타임·묶임 시간 줄이기 (손님 폰의 예측도 같은 걸 쓴다)
function tickTimers(p, dt) {
  tickPs(p, dt);
  if (p.bs) for (const b of p.bs) { b.cd = Math.max(0, b.cd - dt); if (b.id === 'anti' && p.lp.includes('anti') && b.cd <= 0 && (b.st || 0) < CF.wave.pow.anti.n - 1 && (b.rc = (b.rc || 0) + dt) >= SK.anti.cd) { b.rc = 0; b.st = (b.st || 0) + 1; } }   // 기본기 쿨타임. st 더 모아 둔 안티, rc 다음 것이 차는 시간
  for (const sl of p.sk) { sl.cd = Math.max(0, sl.cd - dt); if (sl.cd <= 0 && sl.ch < 2 && SK[sl.id].kind === 'blink') { sl.ch++; if (sl.ch < 2) sl.cd = skCd(p, sl); } }   // 연속 도약 한 번씩 다시 참
  for (const f of ['sil', 'fear', 'frz', 'anti', 'curse', 'hold', 'ctr', 'root', 'shd', 'ham', 'fuH', ...T46]) if (p[f] > 0) p[f] = Math.max(0, p[f] - dt);
  if (p.ghost) {
    const left = Math.abs(p.ghost) - dt;
    p.ghost = left > 1e-6 ? Math.sign(p.ghost) * left : 0;
  }
  p.lock = Math.max(0, (p.lock || 0) - dt);
  p.mp = Math.min(p.mmp, p.mp + MP_REG * (1 + auraV(p, 'aMana')) * dt);
  if (p.barT > 0) { p.barT = Math.max(0, p.barT - dt); if (p.barT <= 0) p.bar = 0; }
  p.sprint = Math.max(0, (p.sprint || 0) - dt); p.hide = Math.max(0, (p.hide || 0) - dt); p.refl = Math.max(0, (p.refl || 0) - dt);
  p.inv = Math.max(0, (p.inv || 0) - dt); p.dgAge = (p.dgAge || 0) + dt; p.pf = Math.max(0, (p.pf || 0) - dt);
}
// 범위 안의 적 (상대 영웅 + 상대 미니언)
function foesIn(s, i, x, y, r, g) {   // g: 땅 스킬 (하늘 몬스터 빼기)
  const out = [];
  for (const o of foeHs(s, i)) if (o.hp > 0 && !(s.peace && s.peace[i]) && Math.hypot(o.x - x, o.y - y) <= r + R + big46(o)) out.push(o);
  for (const m of s.m) if (foes(s, m.tm, i) && !(m.tm === s.nt && s.mode === 'wave' && i === s.mt) && seen(m) && !(g && flies(m)) && Math.hypot(m.x - x, m.y - y) <= r + MT[m.ty].r) out.push(m);
  return out;
}
// 자동 조준: 사거리 안 상대 영웅 → 가까운 미니언 → 보는 방향
function autoTg(s, i, rng) {   // 저절로 노리는 적: 상대 영웅 먼저, 없으면 가장 가까운 적
  const p = s.p[i], o = foeOf(s, i);
  if (o.hp > 0 && !hid(o) && dist(p, o) <= rng + 60 && !(s.peace && s.peace[i])) return o;   // 은신한 상대는 노리지 않는다
  let best = null, bd = rng + 40;
  for (const m of s.m) if (foes(s, m.tm, i) && spotI(m, i) && m.ty !== 'F') { const d = dist(p, m) - (iceTw(s, m) ? MT.L.r : gapR(m)) - (bossPup(m) && !iceTw(s, m) && dist(p, m) <= rng + 40 ? 1000 : 0); if (d < bd) { bd = d; best = m; } }
  return best;
}
function autoAim(s, i, rng) {
  const p = s.p[i], t = autoTg(s, i, rng); if (t) return dirTo(p, t);
  const f = Math.hypot(p.fx, p.fy) || 1; return [p.fx / f, p.fy / f];
}

// ---- 성장: 경험치, 카드 (강화 카드, Lv5·10·15는 속성 카드) ----
function gainExp(s, i, e, ev) {
  const p = s.p[i];
  if (p.lv >= MAX_LV) { if (s.mode === 'wave') for (p.exp += e; p.exp >= EXP_NEED(MAX_LV); p.exp -= EXP_NEED(MAX_LV)) p.spt++; return; }   // 웨이브: 최고 레벨 뒤에도 야영지 점수는 쌓인다
  p.exp += e;
  while (p.lv < MAX_LV && p.exp >= EXP_NEED(p.lv)) {
    p.exp -= EXP_NEED(p.lv); p.lv++; { const hk = (ARENA ? ARENA_HPK : 1) * p.hpK; p.mhp += HP_PER_LV * hk; p.hp += HP_PER_LV * hk; p.mmp += MP_LV; p.mp += MP_LV; }
    ev.push({ k: 'lv', b: i, lv: p.lv });
    if (CF.level.psLv.includes(p.lv)) addPick(s, i, 'ps', ev);   // 패시브 카드 (라인전·웨이브)
    else if (s.mode === 'wave') p.spt++;   // 웨이브: 카드 대신 강화 타임에 쓸 횟수. 속성도 이 횟수로 고른다 (2026-12-28 사용자)
    else addPick(s, i, SO_LV.includes(p.lv) ? 'so' : 'up', ev);
  }
  if (p.lv >= MAX_LV) p.exp = 0;
}
// 카드는 최대 3장까지 쌓인다. 넘치면 가장 오래된 카드에서 아무거나 자동으로 고른다
function addPick(s, i, kind, ev) {
  const p = s.p[i], P = p.pk;
  if (P.q.length >= PICK_MAX) { ensureOffer(p); let k = Math.floor(Math.random() * P.of.length); if (P.of[k][0] === 'u') k = (k + 1) % P.of.length; takeCard(s, i, k, ev, 1); }   // 융합은 저절로 고르지 않는다
  P.q.push(kind); ensureOffer(p);
}
function ensureOffer(p) { if (p.pk.q.length && !p.pk.of.length) p.pk.of = genOffer(p, p.pk.q[0]); }
const genOffer = (p, kind) => kind[0] === 'n' ? offerFn(p, '').map(id => ['n', id, +kind[1]]) : kind === 'so' ? offerSo(p) : kind === 'ps' ? offerPs(p) : kind === 'st' ? offerSt(p) : kind === 'mr' ? offerMr(p) : kind === 'au' || kind === 'aB' || kind[0] === 'w' ? offerAu(p, kind) : p.sk.length && p.sk.length < PRESS_N ? offerNew(p) : offer2(p);
// 새 스킬 카드 3장 (라인전, 시안 40 가): 빈칸이 있는 동안 레벨이 오르면 나온다. 이미 가진 것은 안 나오고, 두 종류 이상 섞인다
function offerNew(p) { return twoCats(shuffle(poolOf('', p.cls).filter(id => !isAura(id) && !p.sk.some(x => x.id === id))), CARD_N).map(id => ['n', id]); }
// 오라 카드 3장 (서로 다른 오라). 이미 켜진 오라를 또 고르면 시간이 새로 차고 한 단계 오른다. aB 두꺼비왕 · wB·wQ·wk·ww 웨이브 우두머리(끝까지). 25 거미 여왕은 끝까지 가는 오라 중 아직 없는 것부터 보여 준다
function offerAu(p, kind) {
  const L = shuffle(SK2.filter(id => isAura(id) && !isPsv(id))), has = id => p.au.some(x => x.id === id && !x.u) ? 1 : 0; if (kind === 'ww') L.sort((a, b) => has(a) - has(b));
  return L.slice(0, 3).map(id => ['a', id, auraLv(p, id, kind), kind[0] === 'w' ? 0 : CF.aura.t]);
}
function auraLv(p, id, kind) { const g = p.au.find(x => x.id === id), lv = kind[0] === 'w' ? CF.aura.wv[kind[1]] : kind === 'au' ? 1 : CF.aura.big; return g ? Math.min(CF.aura.max, Math.max(lv, g.lv + 1)) : lv; }
// 웨이브 우두머리의 오라 (혼자든 둘이든 같다): 단계는 CF.aura.wv, 모두 끝까지 간다
function waveAura(s, i, m, ev) { if (CF.aura.wv[m.ty] && !m.old && s.wave < WAVE_N) giveAura(s, i, 'w' + m.ty, ev); }
function giveAura(s, i, kind, ev) { if (s.p[i].hp <= 0 && s.mode !== 'wave') return; ev.push({ k: 'au', b: i, big: kind === 'au' ? 0 : 1 }); addPick(s, i, kind, ev); }
// 강화 카드: 8칸 중 하나 강화. p = 위력 +15% (오라는 효과 +20%), f = 마나 -10%·쿨타임 -8%. 서로 다른 칸 3장
function offer2(p) {
  const all = [];
  p.sk.forEach((x, k) => { if (x.lv < SK_MAX) { all.push(['p', k]); if (SK[x.id].cat !== 'aura') all.push(['f', k]); } });
  const out = [], used = new Set();
  for (const c of shuffle(all)) if (out.length < CARD_N && !used.has(c[1])) { out.push(c); used.add(c[1]); }
  if (out.length && out.length < CARD_N) out.push(['h']);   // 칸이 모자라면 같은 칸 카드 대신 체력 카드
  for (const c of all) if (out.length < CARD_N && !out.includes(c)) out.push(c);
  if (!out.length) out.push(['h']);
  return fuPairs(p).length ? [['u'], ...out.slice(0, CARD_N - 1)] : out;   // 3레벨 스킬이 둘이면 융합 카드가 앞에
}
// 속성 카드 3장: 8개 중 무작위, 이미 넣은 속성이 있으면 그중 1장은 꼭
function offerSo(p) {
  const out = [], have = [...new Set(p.so)];
  if (have.length) out.push(pickOf(have));
  for (const e of shuffle(ELS.slice())) if (out.length < CARD_N && !out.includes(e)) out.push(e);
  return shuffle(out).map(e => ['e', e]);
}
function takeCard(s, i, k, ev, auto) {
  const p = s.p[i], P = p.pk, c = P.of[k]; if (!c) return;
  P.q.shift(); P.of = [];
  applyCard(s, i, c, ev, auto); ensureOffer(p);
}
const BSTN = ['최대 체력', '공격력', '이동 속도', '마나 회복', '크리티컬 확률'];
// 웨이브의 강화: 한 번에 위력과 효율이 함께 조금씩 오른다 (시안 109, 2026-12-28 사용자). CFG.wave.camp.up = [위력, 효율], 한 번이 예전 카드의 반쯤이다. 라인전 카드는 따로 오른다
function upBoth(sl) { const [a, b] = CF.wave.camp.up; sl.lv++; sl.pw = r2(sl.pw + a); sl.ef = r2(sl.ef + b); }
function applyCard(s, i, c, ev, auto) {
  const p = s.p[i]; let n = '';
  if (c[0] === 'u') {   // 융합: 사람은 화면에서 고른 둘(inp.fu), 봇은 아무 둘
    const q = c.length > 2 ? c.slice(1) : pickOf(fuPairs(p)); if (!q || !fuse(s, i, q[0], q[1], ev)) return;
    p.pk.q.unshift('n' + q[1]); n = slName(p.sk[q[0]]) + ' 완성';
  } else if (c[0] === 'n' && c[2] !== undefined) { if (slotSwap(p, c[2], c[1], CF.fuse.nw.lane)) n = SK[c[1]].n + ' 배움'; }
  else if (c[0] === 'n') {
    if (p.sk.length < PRESS_N && !p.sk.some(x => x.id === c[1])) { p.sk.push(newSlot(c[1])); n = SK[c[1]].n + ' 배움'; }
  } else if (c[0] === 'p' || c[0] === 'f') {
    const sl = p.sk[c[1]]; if (sl && sl.lv < SK_MAX && s.mode === 'wave') { upBoth(sl); n = slName(sl) + ' Lv' + sl.lv; }
    else if (sl && sl.lv < SK_MAX) { sl.lv++; if (c[0] === 'p') sl.pw++; else sl.ef++; n = slName(sl) + ' Lv' + sl.lv + (c[0] === 'p' ? ' (위력)' : ' (효율)'); }
  } else if (c[0] === 'v') {
    if (!p.pv.includes(c[1])) p.pv.push(c[1]); n = SK[c[1]].n + ' (패시브)';
  } else if (c[0] === 'e') {
    p.so.push(c[1]); p.el = bodyEl(p); n = ELN[c[1]] + ' 속성 (' + soN(p, c[1]) + '개)';
    ev.push({ k: 'so', b: i, el: ELS.indexOf(c[1]) });
  } else if (c[0] === 'a') {
    const g = p.au.find(x => x.id === c[1]), u = c[3] ? s.time + c[3] : 0;
    if (g) { g.lv = Math.max(g.lv, c[2]); g.u = g.u && u ? Math.max(g.u, u) : 0; } else p.au.push({ id: c[1], lv: c[2], u });
    n = SK[c[1]].n + ' ' + c[2] + '단계' + (c[3] ? ' · ' + c[3] + '초' : ' · 끝까지');
  } else if (c[0] === 's') {
    const S = CF.boss.stat, k = c[1]; if (!p.bc) p.bc = [0, 0, 0, 0, 0]; if (k === 0) { const u = p.mhp / (1 + S.hp * p.bc[0]) * S.hp; p.mhp += u; p.hp += u; } p.bc[k]++; n = BSTN[k] + ' +' + Math.round(S[BST[k]] * 100) + '%';
  } else { p.mhp += HP_CARD; p.hp += HP_CARD; n = '최대 체력 +' + NH(HP_CARD); }
  ev.push({ k: 'pk', b: i, n, auto: auto ? 1 : 0 });
}

// ---- 피해와 상태이상 ----
// ---------- 완벽한 순간: 보스전 밖 (시안 95, 2026-12-26 사용자: 나 모드마다 다르게). 보스전은 bossPerf ----------
// 라인전·아레나는 상대 영웅의 스킬만 CF.perf.vs초, 웨이브는 예고가 있는 공격만 CF.perf.wave초 전부터 센다. 이동기·안티 한 번에 한 번, 쌓이지 않는다
// s.pm: ms 이동기를 쓴 때와 떠난 자리 · at 안티를 켠 때 · pu 이미 상을 준 때 · n 횟수 · lh 스킬마다 닿은 때(t 마지막, f 처음)
let TEL = 0, PML = 0, PMF = null;   // TEL 예고 공격 판정 중 · PML 봐준 시간(큰 용) · PMF 지금 보는 놓인 스킬
const PMP = new WeakMap(), pmInit = s => { const e = f => s.p.map(f); return { ms: e(() => ({ t: -9, x: 0, y: 0 })), mv: [], mva: e(() => -9), tp: e(() => 0), at: e(() => -9), pu: [e(() => -9), e(() => -9)], n: e(() => 0), lh: e(() => ({})) }; };
const pmLag = (s, j) => j ? (s.lgs ? s.lgs[j] : s.lg) || 0 : 0;   // 손님이 누른 때로 센다
const pmW = s => s.mode === 'wave' ? CF.perf.wave : CF.perf.vs;
function pmGive(s, j, ev, w) {   // 때가 맞으면 상을 주고 true
  const q = s.pm, p = s.p[j]; if (!q || !p || p.hp <= 0) return false; const at = w ? q.at[j] : q.ms[j].t;
  if (s.time - at > pmW(s) + PML + 1e-6 || q.pu[w][j] === at) return false;
  q.pu[w][j] = at; p.pf = PF_T; p.dgHit = 1; q.n[j]++; if (s.st) s.st[j].v++; ev.push({ k: 'dg', b: j, pf: 1, w }); return true;
}
function pmHit(s, j, w) {   // 지금 닿은 것이 세는 공격인가
  if (s.mode === 'wave') return !!TEL; if (!SRC || SRC === 'auto') return false;
  const o = s.pm.lh[j][SRC]; if (o && s.time - o.t <= CF.perf.lap && o.f !== s.time) return false;   // 계속 닿는 장판 안에서 구르는 것은 안 센다
  if (!w && PMF && PMF.r > 0 && !(PMP.get(PMF) || {}).go && dist(PMF, s.pm.ms[j]) > (PMF.ar || PMF.r) + R + 20) return false;   // 가만히 있는 장판·덫으로 굴러 들어가는 것도 안 센다
  return true;
}
function pmMark(s, j) { if (!s.pm || !SRC || j < 0) return; const L = s.pm.lh[j], o = L[SRC]; if (!o || s.time - o.t > CF.perf.lap) L[SRC] = { t: s.time, f: s.time }; else o.t = s.time; }
function pmField(F) { PMF = F; const o = PMP.get(F); PMP.set(F, { x: F.x, y: F.y, go: !!o && (o.x !== F.x || o.y !== F.y) }); }
function pmOut(s, ev, IN, J = s.p.map((p, j) => j)) {   // 맞을 자리에 있다가 직전에 쓴 이동기로 벗어났는가
  if (s.pm) for (const j of J) { const p = s.p[j], m = s.pm.ms[j], o = SRC && s.mode !== 'wave' ? s.pm.lh[j][SRC] : 0; if (o && s.time - o.t <= CF.perf.lap) continue; if (p && p.hp > 0 && j < heroN(s) && !IN(p.x, p.y) && IN(m.x, m.y)) pmGive(s, j, ev, 0); }
}
const pmFly = (s, F, ev, IN) => { if (s.mode !== 'wave' && (F.o < 2 || s.tv)) { const L = foeL(s, F.o).filter(j => !F.hit.includes(s.p[j])); if (L.length) pmOut(s, ev, IN, L); } };   // 지나가는 회오리·해일·기둥
function pmZone(s, z, ts, f, ev) {   // 바닥 예고가 터질 때: 떠난 자리에 그대로 있었으면 맞았는가
  if (!s.pm || !(z.dmg > 0) || (s.mode === 'wave' ? !z.mon : !z.sk)) return;
  for (const j of s.mode === 'wave' ? s.p.map((p, i) => i) : foeL(s, z.o)) { const p = s.p[j], m = s.pm.ms[j]; if (!p || p.hp <= 0 || ts.includes(p) || s.time - m.t > pmW(s) + 1e-6) continue; const x = p.x, y = p.y; p.x = m.x; p.y = m.y; const h = f().includes(p); p.x = x; p.y = y; if (h) pmGive(s, j, ev, 0); }
}
const pcM = (s, j) => s.tv ? -1 - j : -1;   // 뚫고 가는 탄이 이미 맞힌 영웅 표시
function pmStep(s, ev) {
  const q = s.pm; if (!q) return; const vs = s.mode !== 'wave';
  s.p.forEach((p, j) => {
    if (p.dashT > 0 || p.teleT > 0 || ghostInv(p) || (p.inv > 0 && p.dgAge < .3) || (p.tp || 0) !== q.tp[j]) { if (s.time - q.mva[j] > DT * 1.5 || (p.tp || 0) !== q.tp[j]) q.ms[j] = { t: s.time - pmLag(s, j), ...(q.mv[j] || { x: p.x, y: p.y }) }; q.mva[j] = s.time; }
    q.tp[j] = p.tp || 0; q.mv[j] = { x: p.x, y: p.y }; const m = q.ms[j];
    if (!vs || p.hp <= 0 || q.pu[0][j] === m.t || s.time - m.t > pmW(s) + 1e-6) return;
    for (const b of s.pr.concat(s.cpr)) {   // 떠난 자리를 상대 탄이 지나간다 (그대로 있었으면 맞았다)
      if (!foeL(s, j).includes(b.o) || b.mon || (b.hitL && b.hitL.includes(p)) || (b.pierce && b.pierce.includes(pcM(s, j))) || !SK[b.sk] || b.sk === 'dispel' || b.autoKind || b.tg || b.target || b.back || b.am === 'B' || bid(b.sk) === 'homing') continue;
      const V = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / V, uy = b.vy / V, rr = R + (b.r || 0), at = o => [(o.x - b.x) * ux + (o.y - b.y) * uy, Math.abs((o.y - b.y) * ux - (o.x - b.x) * uy)], [a, c] = at(m), [a2, c2] = at(p);
      if (c <= rr && a >= -rr && a <= V * DT + rr && a <= V * b.life + rr && !(c2 <= rr && a2 > -rr && a2 <= V * b.life + rr)) { pmGive(s, j, ev, 0); break; }   // 아직 맞을 길에 있으면 안 센다
    }
  });
}
// 구르기 무적: 피해가 몸을 지나간다. 구른 뒤 PERF_T 안에 처음 닿으면 완벽 회피 (PF_T 동안 다음 스킬 피해 ×PF_K). 화상·중독 틱은 그대로 닳는다
let PERF_T, PF_T, PF_K, TGT_T;
function glass(s, j, ev) {   // 유리 방패(라인전 장비): 상대 스킬 한 번을 저절로 막고, 같은 스킬의 나머지도 지나가게 잠깐 무적이 된다
  const t = s.p[j]; if (!t.eq[8] || !shopOn(s) || !(t.hp > 0) || s.time < (t.gl || 0)) return false;
  t.gl = s.time + eqV(t, 8); t.inv = .3; t.dgHit = 1; ev.push({ k: 'gd', w: 'glass', b: j, x: Math.round(t.x), y: Math.round(t.y) }); return true;
}
function evade(s, j, ev, no) {   // no: 완벽한 순간으로 안 센다
  const t = s.p[j]; if (ghostInv(t)) { if (!no && s.pm && pmHit(s, j)) pmGive(s, j, ev, 0); return true; }
  if (!(t.inv > 0)) return !no && glass(s, j, ev);
  if (s.pm) { if ((no || !pmHit(s, j) || !pmGive(s, j, ev, 0)) && !t.dgHit) { t.dgHit = 1; ev.push({ k: 'dg', b: j, pf: 0 }); if (s.st) s.st[j].v++; } return true; }
  if (!t.dgHit) { t.dgHit = 1; if (s.bo && t.dgAge <= CF.boss.perf + 1e-6) { bossPerf(s, j, ev, 0); return true; } const perf = t.dgAge <= PERF_T + 1e-6; if (perf) t.pf = PF_T; ev.push({ k: 'dg', b: j, pf: perf ? 1 : 0 }); if (s.st) s.st[j].v++; }
  return true;
}
// 따라오는 탄(타겟 스킬)을 맞는 순간에 회피했는지. 닿기 CFG.hero.tgtT초 전부터 닿을 때까지 구르기·유령 질주를 시작하거나 순간 이동하면 탄이 놓친다. 너무 일찍 쓰면 다시 따라온다
function slip(s, q, t, v, ev) {
  if (t.ty) return false;
  const on = t.inv > 0 || ghostInv(t) || t.teleT > 0, a = q.sl, b = q.sl = { t, tp: t.tp || 0, on, x: t.x, y: t.y };
  if (!a || a.t !== t || (a.tp === b.tp && !(on && !a.on))) return false;
  const gap = Math.hypot(q.x - a.x, q.y - a.y) - R - (q.r || 0); if (gap > v * TGT_T) return false;
  if (s.pm && s.mode !== 'wave' && SK[q.sk] && !q.mon && gap <= v * pmW(s) && pmGive(s, s.p.indexOf(t), ev, 0)) return true;
  if (!s.pm && t.inv > 0 && gap <= v * PERF_T) evade(s, s.p.indexOf(t), ev); else { ev.push({ k: 'dg', b: s.p.indexOf(t), pf: 0 }); if (s.st) s.st[s.p.indexOf(t)].v++; }
  return true;
}
// 봇: 쓸 수 있는 구르기 칸 (없으면 -1)
function rollSlot(p) { return p.sk.findIndex(x => SK[x.id].inv && x.cd <= 0 && p.mp >= manaOf(p, x)); }
// 봇 라인전 기본기 (12-21 개편 2묶음): 싸울 거리면 안티를 켜고, 상대가 안티·보호막을 두르면 디스펠로 벗긴다
function botBase(s, i, inp) {
  const p = s.p[i], o = foeOf(s, i);
  if (!p.bs || !p.bs.length || !o || o.hp <= 0 || p.hp <= 0 || p.stun > 0) return inp;
  if (o.anti > 0 && inp.sk !== undefined && p.sk[inp.sk]) {   // 면역인 상대에게 공격 스킬을 버리지 않는다 (옆에 미니언이 있으면 쓴다)
    const D = SK[p.sk[inp.sk].id];
    if (D.d && D.cat === 'atk' && !s.m.some(m => foes(s, m.tm, i) && m.hp > 0 && dist(p, m) < (D.rng || 200))) delete inp.sk;
  }
  if (inp.sk !== undefined) return inp;
  const d = dist(p, o), ok = (k, id) => p.bs[k] && p.bs[k].id === id && p.bs[k].cd <= 0 && p.mp >= SK[id].mana;
  if (ok(0, 'anti') && !(p.anti > 0) && d < 450 && o.sk.some(x => SK[x.id].d && x.cd <= 0) && Math.random() < 0.05) { inp.bs = 0; return inp; }
  const strip = o.anti > 0 || o.bar > 0 || o.barT > 0;
  if (ok(1, 'dispel') && strip && d < SK.dispel.rng - 30 && Math.random() < 0.08) {
    const a = dirTo(p, o); inp.mx = a[0]; inp.my = a[1]; inp.bs = 1;   // 파동은 바라보는 쪽으로 나가니 상대 쪽으로 돈다
  }
  return inp;
}
// 봇 회전베기 (12-21 개편, 켜고 끄기): 가까이 적이 없으면 켜지 않고, 켜져 있으면 끈다. 적이 있으면 켜 둔 채 둔다
function lanePath(p, inp) {   // 봇: 언덕 위나 골짜기 속에서 길로 돌아갈 때는 비탈을 찾아간다
  const x = (p.x - W / 2) / 40, z = (p.y - H / 2) / 40, q = z < 0 ? -1 : 1, h = Math.abs(laneU(x, z)), e = Math.abs(x) - (z < 0 ? 14 : 15);
  if (h < .16 && e > -.4 && e < 2.4 && Math.abs(z) > 6.9 && Math.abs(z) < 11.5 && inp.my * q < .35) { inp.mx = x < 0 ? -.45 : .45; inp.my = -q * .89; return; }   // 비탈 끝: 도로 들어가지 않고 길 쪽으로
  if (h < .12 || inp.my * q > .35 || !(Math.abs(inp.mx) + Math.abs(inp.my) > .1)) return;
  const a = Math.abs(x), g = x < 0 ? -1 : 1, S = z < 0 ? 8.75 : 9; let tx, tz;
  if (a < 1.5) { tx = 0; tz = 0; } else if (a > (z < 0 ? 9.6 : 10.6) && Math.abs(Math.abs(z) - S) < 1.2) { tx = Math.abs(Math.abs(z) - S) > .5 && a < 14 ? x : g * 20; tz = q * S; }
  else if (a > 5.5 && inp.mx * g > -.2) { tx = g * (z < 0 ? 9.9 : 10.9); tz = q * S; } else { tx = 0; tz = q * 8.4; if (a < 1.6) tz = 0; }
  const d = Math.hypot(tx - x, tz - z) || 1; inp.mx = (tx - x) / d; inp.my = (tz - z) / d;
}
function botSpin(s, i, inp) {
  if (LANEM) lanePath(s.p[i], inp);
  botTower(s, i, inp); bot46(s, i, inp); botBase(s, i, inp);
  const p = s.p[i], o = foeOf(s, i); for (let k = 0; k < p.sk.length; k++) { const id = p.sk[k].id; if (bid(id) !== 'whirl') continue;
  const r = SK[id].rng * 1.6;
  const near = (o && o.hp > 0 && dist(p, o) < r) || s.m.some(m => foes(s, m.tm, i) && m.hp > 0 && dist(p, m) < r);
  if (spinOn(p, id)) { if (!near) inp.sk = k; else if (inp.sk === k) delete inp.sk; }
  else if (inp.sk === k && !near) delete inp.sk; }
  if (LAKEM) lakeBot(s, i, inp);
  botLens(s, i, inp);
  return inp;
}
// 결과 화면 기록 (시안 72): 대전에서는 상대 영웅이 나 때문에 잃은 체력, 협동에서는 몬스터에게 준 피해. 미니언·타워·숲 몬스터가 준 피해(ENV)는 뺀다. 판정에는 안 쓴다
let ENV = 0;
const vsMode = s => !s.co && s.mode !== 'wave';
const hbOf = (s, j) => s.p[j].hby ?? foeL(s, j)[0];
function tally(s, j, d) { if (!ENV && d > 0 && s.st && vsMode(s)) s.st[s.tv ? hbOf(s, j) : 1 - j].d += d; }
function envHurt(s, j, d, ev) { ENV = 1; hurtPlayer(s, j, d, ev); ENV = 0; }
function tallyCc(s) {   // 묶은 횟수: 기절·얼림·발 묶기·개구리·공포에 새로 걸릴 때 (0.3초보다 짧은 휘청과 밧줄을 건 자신은 뺀다)
  if (!s.st || !vsMode(s)) return;
  s.p.forEach((p, j) => { const own = p.root > 0 && s.fo.some(F => F.k === 'rope' && F.o === j), t = Math.max(p.stun || 0, p.frz || 0, p.frog || 0, p.fear || 0, own ? 0 : p.root > 0 ? Math.max(p.root, s.fo.some(F => F.k === 'rope') ? 1 : 0) : 0), S = s.st[j]; if (!S.b && t >= .3) { S.b = 1; s.st[s.tv ? hbOf(s, j) : 1 - j].c++; } else if (S.b && !(t > 0)) S.b = 0; });
}
function hurtPlayer(s, i, d, ev, e, el, shDone, quiet, skillFx) {
  ev4Take(s, i, d);
  if (evade(s, i, ev, !TEL) || (!quiet && counterHit(s, i, -1, ev)) || guard46(s, i, ev, quiet)) return;
  if (s.rl && rlWard(s, i, 0, ev)) return;   // 유물
  const P = s.p[i], h0 = P.hp; if (P.rt > 0) d *= 1 - SK.rooted.def; d *= ev4Duel(s, i); if (P.mf === 2) d *= 1 - SK.bear.def; else if (P.mf === 3) d *= 1 - SK.eagle.def;
  d *= (1 - auraV(P, 'aDef')) * (hSt(P) ? 1 - hSt(P).df : 1); if (P.shield > 0 && !shDone) { d *= 0.3; ev.push({ k: 'blk', b: i }); }
  if (soN(P, 'earth') >= 3) d *= 0.92;
  if (P.crs > 0) d *= 1 + P.crsK;
  d *= curseDamage(P);
  if (P.bar > 0) { const a = Math.min(P.bar, d); P.bar -= a; d -= a; if (d <= 0.01) { if (!quiet) ev.push({ k: 'blk', b: i, sh: 1 }); return; } }
  if (P.lg.length) { d = lgBlock(s, i, d, ev); if (d <= 0.01) { if (!quiet) ev.push({ k: 'blk', b: i, sh: 1 }); return; } }   // 소환수 유산 방패
  s.p[i].hp -= d; s.p[i].calm = 0; holdHp(P); tally(s, i, h0 - Math.max(0, P.hp));
  if (!quiet) ev.push({ k: 'atk', b: i, d: Math.max(1, r1(d)), e: e || 0, el: el ? ELS.indexOf(el) : -1, skillFx, ...(CRT === i + 1 ? { c: 1 } : {}) });
  if (CUR) leechSum(s, Math.max(0, h0 - P.hp)); }
// 미니언 피해. by = 때린 플레이어 번호(없으면 -1). 막타 100%, 근처 50%
let BAS = 0;   // 영웅의 기본 공격이 맞는 중 (안티 갑옷은 이것만 통한다)
function hurtMinion(s, m, d, by, ev, raw) {
  if (m.hp <= 0 || inWard(s, m)) return;
  if (m.sh46 > 0) { if (s.time > m.shT) m.sh46 = 0; else { const k = Math.min(m.sh46, d); m.sh46 -= k; d -= k; if (d <= 0) return; } }   // 우정 도약 막
  if (DARKM && (m.lair || s.rl)) { if (dkImm(s, m, d, by, ev)) return; if (s.rl) rlTwo(s, m, d, by); d *= dkMul(s, m); }   // 어둠의 막, 스킬이나 기본 공격이 안 통하는 보스, 유물
  if (m.lair) { const k = outMul(s, m, d, by, ev); if (!k) return; d *= k; } if (m.ty === 'φ' && by >= 0) m.h9 = 1;
  if (m.lair && s.no > 0 && m.la === 'sleep') return;   // 문을 부술 수 있는 동안 소굴의 주인은 깊이 잠든다
  if (m.ty === 'L') { const o = s.bo; if (o.t > 0 || o.rest > 0) return; if (o.ice && iceHurt(s, m, d, by, ev)) return; if (o.tired > 0) d *= CF.boss.tiredK; if (o.arm) d *= CF.boss.armor.k; if (!raw && thornOn(s)) { if (!BAS) { if (isHero(s, by) && d >= 1 && !(s.time < o.imT)) { o.imT = s.time + 0.6; ev.push({ k: 'bo', w: 'imm', b: by }); } return; } d *= CF.boss.thorn.k; } if (by >= 0) o.n.dmg[by] += d; }   // 깨어나는 중·정비 중에는 안 다치고, 지치면 더 아프고, 불갑옷은 절반
  if (m.summon && !raw) {   // 오라 → 소환수: 방어 오라는 덜 아프게, 가시 오라는 때린 쪽에 돌려준다
    const p = ownerOf(s, m);
    if (p) {
      const dv = auraM(s, m, 'aDef'); if (dv) d *= 1 - dv;
      const th = auraM(s, m, 'aThorn');
      if (th && isHero(s, by) && by !== m.tm) { if (CUR && CUR !== m) hurtMinion(s, CUR, d * th, m.tm, ev, 1); else if (s.p[by].hp > 0) hurtPlayer(s, by, d * th, ev, 0, '', 1); }
    }
  }
  if (m.el && by >= 0 && s.p[by]) d *= elMult(atkEl(s.p[by], m), m.el);
  if (m.crs > 0) d *= 1 + m.crsK;
  if (m.sf === 4) d *= 1 - CF.fuse.sum.golem.def;   // 소환 융합: 단단한 몸
  if (m.ty === 'D' && m.gnd > 0) d *= MT.D.tireK;   // 꼬마용: 내려앉아 지친 동안 더 아프다
  if (m.ty === 'Y' && m.tired > 0) d *= CF.wave.dragon.tiredK;   // 큰 용: 지쳐 엎드린 동안
  if (isLord(m)) d = lordHurt(s, m, d, ev);
  d = mskHurt(s, m, d, by, ev);
  if (m.ty === 'q' && !(m.belly > 0) && isHero(s, by) && !CUR && !AREA && s.p[by].hp > 0 && turtleFront(m, s.p[by])) { d *= MT.q.front; if (!(m.bk > s.time)) { m.bk = s.time + .3; ev.push({ k: 'sx', w: 'tblk', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }   // 방패거북: 앞은 방패
  if (m.syn && m.ty === 'S') d *= 1 - SYN.def;   // 해골 진형 가: 해골 병사는 덜 아프다
  if (m.ty === 'h' && by >= 0) { if (m.hid) sx6(m, 'hShow', ev); m.hid = 0; m.shw = Math.max(m.shw || 0, CF.wave.six.h.hurt); }   // 카멜레온: 맞으면 드러난다
  const h0 = m.hp; m.hp -= d; if (isHero(s, by) && s.st && !vsMode(s) && !m.summon) s.st[by].d += h0 - Math.max(0, m.hp);
  if (m.ty === 'L' && s.bo.ph < 3 && m.hp <= m.mhp * CF.boss.ph[s.bo.ph]) { m.hp = m.mhp * CF.boss.ph[s.bo.ph]; bossRest(s, ev); }   // 단계가 끝나면 정비
  if (CUR && CUR !== m) leechSum(s, Math.max(0, h0 - m.hp));
  if (isHero(s, by) && d >= 1 && (!CUR || CUR.ty === 'I') && !m.summon && m.hp > 0) { lpProc(s, m, by, ev); if (BAS && !CUR) frost(s, by, m, ev); if (s.fr && s.fr[1] === by) s.frM = m; }   // 우두머리의 힘: 독·느려짐·기절
  if (isHero(s, by) && d >= 1 && m.ty !== 'l') ev.push({ k: 'dm', x: Math.round(m.x), y: Math.round(m.y), d: r1(d), b: by, ...(CRT < 0 && BAS ? { c: 1 } : {}) });   // 피해 숫자 (화면용)
  if (m.tm === s.nt && isHero(s, by)) m.ag = by;   // 숲 캠프: 때린 영웅을 쫓는다
  if (m.hp <= 0) {
    if (DARKM && m.lair && dkFell(s, m, ev)) return;   // 뿔소는 하나만 쓰러지면 눕는다
    if (m.ty === 'o' && m.tm === s.mt) popBalloon(s, m, by, ev);
    if (m.ty === 'J') splitJelly(s, m, ev);
    if (m.ty === 'Y') { s.zn = s.zn.filter(z => z.src !== m.id); ev.push({ k: 'dr', w: 'dead', x: Math.round(m.x), y: Math.round(m.y) }); }
    if (m.ty === 'L') { m.hp = 0; s.zn = s.zn.filter(z => z.o !== s.nt); if (!s.over) { s.over = true; s.winner = 0; s.why = s.bo.ice ? '얼음공주를 쓰러뜨림' : '용암괴수를 쓰러뜨림'; } ev.push({ k: 'bo', w: 'dead', x: m.x, y: m.y }); return; }
    if (m.crs > 0 && m.crsBy >= 0) { const q = s.p[m.crsBy]; if (soN(q, 'dark') >= 3) q.mp = Math.min(q.mmp, q.mp + 20); }   // 어둠 3개: 저주 걸린 적 처치 → 마나
    if (m.summon && m.sf && sfRise(s, m, ev)) return;
    if (m.summon) { if (m.evo > 1) evGone(s, m, ev); if (m.sf) sfGone(s, m, 1, ev); ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: -1, e: 0, tm: m.tm }); synBurst(s, m, ev); return; }
    if (m.ty === 'C') return nestBroke(s, m, by, ev);   // 보라 문
    ev4Kill(s, by, ev); sfKill(s, m, ev); psvKill(s, m, by, ev);
    if (m.ty === 'N') return cubDie(s, m, by, ev);   // 보스전 새끼 괴수
    if (m.lk) return; if (m.lair) { outClear(s, m); lairWin(s, m, by, ev); }
    if (s.mode === 'wave' && (m.lair || bxBoss(s, m))) bxDrop(s, m.x, m.y, ev);
    if (m.tm === s.nt) {   // 숲 캠프: 마지막으로 때린 영웅이 경험치를 다 받는다
      const k = isHero(s, by) ? by : m.ag, got = k >= 0 && s.p[k] && s.p[k].hp > 0 ? m.exp : 0;
      if (got) for (const j of shareOf(s, k)) gainExp(s, j, got, ev);
      if (isHero(s, by)) goldGet(s, by, CF.shop.gold[m.ty], m, ev);
      ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: got ? k : -1, e: got, lh: got ? 1 : 0, tm: s.nt, cp: m.ty === 'K' ? 2 : 1 });
      const c = (s.cp || []).find(c => c.ids.includes(m.id));   // 캠프를 다 비우면 오라 카드
      if (got && c && !s.m.some(o => o.hp > 0 && c.ids.includes(o.id))) for (const j of shareOf(s, k)) giveAura(s, j, m.ty === 'K' ? 'aB' : 'au', ev);
      return;
    }
    if (s.co && m.tm === s.mt) {   // 함께 하는 웨이브: 누가 잡아도 둘이 똑같이 받는다
      const L = shareOf(s, 0), e = m.exp ?? MT[m.ty].exp, h = isHero(s, by), got = h ? e : L.some(j => dist(s.p[j], m) <= EXP_SHARE) ? Math.round(e / 2) : 0;
      for (const j of L) { if (got) gainExp(s, j, got, ev); waveAura(s, j, m, ev); }
      if (m.ty === 'l') mobDie(m, h ? by : -1, ev); else ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: h ? by : -1, e: got, lh: h ? 1 : 0, tm: m.tm }); return;
    }
    if (s.tv) {   // 2대2: 막타를 친 사람은 다, 곁의 친구도 다. 아무도 막타를 못 쳤으면 곁에 있는 사람만 절반
      const F = foeL(s, m.tm), e = m.exp ?? MT[m.ty].exp, h = F.includes(by), g = F.map(j => j === by ? e : s.p[j].hp > 0 && dist(s.p[j], m) <= EXP_SHARE ? h ? e : Math.round(e / 2) : 0);
      F.forEach((j, n) => { if (g[n]) gainExp(s, j, g[n], ev); }); if (h) goldGet(s, by, CF.shop.gold[m.ty], m, ev);
      ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: h ? by : F[g[0] ? 0 : 1], e: Math.max(...g), lh: h ? 1 : 0, tm: m.tm }); return;
    }
    const foe = 1 - m.tm, p = s.p[foe], e = m.exp ?? MT[m.ty].exp;
    const got = by === foe ? e : dist(p, m) <= EXP_SHARE ? Math.round(e / 2) : 0;
    if (got) gainExp(s, foe, got, ev);
    if (by === foe) goldGet(s, by, CF.shop.gold[m.ty], m, ev);
    if (m.ty === 'l') mobDie(m, by === foe ? by : -1, ev); else ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: foe, e: got, lh: by === foe ? 1 : 0, tm: m.tm });
    if (s.mode === 'wave') waveAura(s, 0, m, ev);
  }
}
// 경험치·오라를 함께 받는 영웅 번호: 함께 하는 웨이브는 둘 다(나간 사람 빼고), 그 밖에는 잡은 영웅만
const shareOf = (s, k) => s.co && s.wp ? s.wp.map((w, j) => j).filter(j => !s.wp[j].gone) : s.tv ? [0, 1, 2, 3].filter(j => j === k || (mates(s, j, k) && s.p[j].hp > 0 && dist(s.p[j], s.p[k]) <= EXP_SHARE)) : [k];
// 흡혈 오라: 준 피해의 일부만큼 회복 (미니언·몬스터에 준 피해는 배수 전 값으로)
function leech(s, i, d) { const a = s.p[i]; if (!a || a.hp <= 0) return; const k = auraV(a, 'aLeech') + (itT(s, a.vp) ? CF.wave.item.vamp.k : 0); if (k) healP(a, d * k); }
// 스킬 한 번 맞히기. 상성: 영웅의 기술은 넣은 소켓 속성(atkEl), 몬스터 바닥 예고는 그 몬스터 속성(el)
// 생명 흡수: 켜져 있는 동안 내 스킬이 정말로 깎은 체력(h0 → 지금)의 일부(SK.drain.val)를 되찾는다. 기본 공격은 SRC가 비어 있어 안 된다
function drink(s, i, t, h0, ev, fx) {
  const a = s.p[i], d = h0 - Math.max(0, t.hp); if (!a || !(a.lc > 0) || a.hp <= 0 || !(SRC || fx) || !(d > 0)) return; healP(a, d * SK.drain.val);
  if (!(s.time - (a.lcE || 0) < .15 && s.time >= (a.lcE || 0))) { a.lcE = s.time; ev.push({ k: 'sx', w: 'drn', a: i, x: Math.round(t.x), y: Math.round(t.y) }); }
}
function hit(s, i, t, dmg, el, ev, opt) {
  opt = opt || {}; const h0 = t.hp; if (t.fuW > s.time) dmg *= 1 + FU.weak.v;
  if (t.ty) {
    if (t.hp <= 0) return;
    hurtMinion(s, t, dmg * VS_MINION, i, ev); leech(s, i, dmg); drink(s, i, t, h0, ev, opt.skillFx); if (!opt.noSo) soFx(s, i, t, dmg, ev);
    const ee = el || (s.p[i] && s.p[i].so && s.p[i].so[0]) || '';
    const am = t.el && s.p[i] ? elMult(atkEl(s.p[i], t), t.el) : 1;
    if (t.ty !== 'l' && (!opt.quiet || am !== 1)) ev.push({ k: 'hm', x: Math.round(t.x), y: Math.round(t.y), el: ee ? ELS.indexOf(ee) : -1, w: am > 1.05 ? 1 : am < 0.8 ? -1 : 0 });
    if (el && !opt.noSt && t.hp > 0) addStatus(s, i, t, el, dmg, 1, ev); fuHit(s, i, t);
    return;
  }
  if (t.hp <= 0) return;
  const j = s.p.indexOf(t), a = bodyOf(s, i), ae = el || atkEl(a, t), m = elMult(ae, t.el); pmMark(s, j);
  if (evade(s, j, ev) || (!opt.dot && counterHit(s, j, i, ev))) return;
  if (immune(t)) {
    immuneFx(s, t, ev); a.aggro = 2;
    if (el === 'ice' && !opt.noSt) addStatus(s, i, t, el, dmg, m, ev);
    const n = opt.noSo ? 0 : soN(a, 'ice');
    if (n) { if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, SOX.ice.k[n - 1]); t.slow = Math.max(t.slow || 0, SOX.ice.t[n - 1]); }
    return;
  }
  refund(s, i, ev); hby(s, j, i);
  const bk = backK(a, t); let d = dmg * m * bk; if (bk > 1 && !(opt && opt.dot)) ev.push({ k: 'sx', w: 'stab', a: i, x: Math.round(t.x), y: Math.round(t.y) });
  if (t.shield > 0) {
    const b = d * 0.7; d -= b;
    if (s.p[i]) hby(s, i, j), hurtPlayer(s, i, b * 0.3, ev, 0, '', 0, opt.dot);   // 막은 피해 30% 반사
    if (!opt.dot) ev.push({ k: 'blk', b: j });
  }
  hurtPlayer(s, j, d, ev, m > 1 ? 1 : m < 1 ? -1 : 0, ae, 1, opt.dot, opt.skillFx); thorn(s, j, i, d, ev, opt.dot); leech(s, i, d); drink(s, i, t, h0, ev, opt.skillFx); if (!opt.noSo) soFx(s, i, t, d, ev);
  a.aggro = 2; fuHit(s, i, t);
  if (el && !opt.noSt) addStatus(s, i, t, el, dmg, m, ev);
}
// 속성 효과 (몬스터 바닥 예고 공격만 el을 싣는다). 상성이 유리하면 지속시간 +50%, 불리하면 -50%
function addStatus(s, i, T, el, dmg, m, ev) {
  const k = m > 1.05 ? 1.5 : m < 0.8 ? 0.5 : 1, a = bodyOf(s, i);
  if (el === 'fire') { T.burn = (a.el === 'fire' ? 4 : 3) * k; T.burnD = dmg * 0.12; T.burnBy = i; }
  else if (el === 'ice') { T.slowK = a.el === 'ice' ? 0.5 : 0.4; T.slow = Math.max(T.slow || 0, 1.5 * k); }
  else if (el === 'earth') T.stun = Math.max(T.stun || 0, 0.35 * k);
  else if (el === 'wind') { const d = dirTo(a, T); T.kx = d[0] * 600 * k; T.ky = d[1] * 600 * k; T.kt = 0.15; }
  else if (el === 'thunder') {
    const n = a.el === 'thunder' ? 3 : 2; let c = 0;
    for (const o of foesIn(s, i, T.x, T.y, 170)) {
      if (o === T || c >= n) continue; c++;
      ev.push({ k: 'zap', x: Math.round(T.x), y: Math.round(T.y), tx: Math.round(o.x), ty: Math.round(o.y) });
      hit(s, i, o, dmg * 0.5, el, ev, { noSt: 1, quiet: 1 });
    }
  }
}
// 타워 피해: 공격하는 쪽 미니언이 타워 옆에 없으면 -70%
// 앞 타워가 남아 있으면 뒤 타워·본진은 다치지 않는다
// 타워 강화 셋 (시안 112): 찍은 횟수는 T.ex = [터지는 대포, 가시 벽, 응원 깃발]. 화면은 tow.js, 수치는 CF.wave.camp.tw·cry
const TWK = ['bm', 'th', 'fl'], twX = (T, k) => T && T.ex ? T.ex[k] : 0, twShot = (s, m) => Math.min(m.mhp * TW_MINION, WAVE_TOWER_DMG * wvEase(s.wave));
function twBoom(s, T, t, ev) {   // 대포가 맞은 자리 둘레
  const n = twX(T, 0), C = CF.wave.camp.tw.bm; if (!n) return; ev.push({ k: 'sx', w: 'tbhit', x: Math.round(t.x), y: Math.round(t.y), r: C.r });
  for (const m of s.m) if (m !== t && m.tm === s.mt && m.hp > 0 && spot(m) && dist(m, t) <= C.r + (MT[m.ty].r || 0)) hurtMinion(s, m, twShot(s, m) * C.k * n, -1, ev);
}
function twCry(s, T, ev) {   // 마지막 함성: 한 판에 한 번
  const C = CF.wave.camp.cry; T.cry = 1; ev.push({ k: 'sx', w: 'tCry', x: Math.round(T.x), y: Math.round(T.y), r: C.r });
  for (const m of s.m) {
    if (m.tm !== s.mt || m.hp <= 0 || m.ty === 'C') continue; const d = dist(m, T); if (d > C.r) continue;
    if (lpBig(m)) { if (!(m.slow > 0)) m.slowK = 0; m.slow = Math.max(m.slow || 0, C.t); m.slowK = Math.max(m.slowK || 0, C.big); continue; }
    const a = d > 1 ? dirTo(T, m) : [1, 0]; m.kt = .3; m.kx = a[0] * C.push / .3; m.ky = a[1] * C.push / .3; m.stun = Math.max(m.stun || 0, C.t); m.wind = 0; s.zn.forEach(z => { if (z.src === m.id) z.done = 1; });
  }
}
function hurtTower(s, T, d, attackerTeam, ev, by) {
  if (!T || T.hp <= 0 || T !== frontTower(s, T.tm)) return 0;
  const escort = s.m.some(m => same(s, m.tm, attackerTeam) && m.hp > 0 && m.ty !== 'A' && dist(m, T) <= TW_ESCORT);
  const dd = (escort ? d : d * TW_NOESC) / (s.mode === 'wave' ? wvEase(s.wave) : 1);   // 몬스터 공격력을 낮춘 만큼 타워에는 되돌린다 (타워 체력은 레벨과 상관없이 그대로)
  T.hp -= dd;
  if (s.mode === 'wave' && T.hp < T.mhp * CF.wave.camp.cry.at && !T.cry) { T.hp = Math.max(T.mhp * CF.wave.camp.cry.keep, T.hp); twCry(s, T, ev); }
  if (by && twX(T, 1) && dist(by, T) <= CF.wave.camp.tw.th.r + (MT[by.ty].r || 0)) { ev.push({ k: 'sx', w: 'tthit', x: Math.round(by.x), y: Math.round(by.y) }); hurtMinion(s, by, twShot(s, by) * CF.wave.camp.tw.th.k * T.ex[1], -1, ev); }
  if (T.hp <= 0) {
    T.hp = 0; ev.push({ k: 'tx', x: T.x, y: T.y, tm: T.tm, n: T.k === 'n' ? 1 : 0 });
    if (T.k === 'n' && !s.over) { s.over = true; s.winner = 1 - T.tm; s.why = s.mode === 'wave' ? (s.co ? '우리' : '내') + ' 타워가 무너짐' : '본진 파괴'; }
  }
  return dd;
}

// 서로 다른 편의 탄이 부딪치면 상쇄. 상성이 이기는 쪽 탄은 힘이 줄어든 채 계속 날아간다
function clashProjectiles(s, ev) {
  const P = s.pr;
  for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
    const A = P[a], B = P[b]; if (!foes(s, A.o, B.o) || A.life <= 0 || B.life <= 0 || A.sk === 'auto' || B.sk === 'auto') continue;   // 자동 공격 탄은 기술 탄과 부딪히지 않는다
    if (A.target || B.target || A.sk === 'dispel' || B.sk === 'dispel') continue;
    // 이번 칸 동안 가장 가까웠던 거리 (빠른 탄이 서로 뚫고 지나가지 않게)
    const rx = (A.x - A.vx * DT) - (B.x - B.vx * DT), ry = (A.y - A.vy * DT) - (B.y - B.vy * DT), vx = A.vx - B.vx, vy = A.vy - B.vy;
    const vv = vx * vx + vy * vy, t = vv ? Math.max(0, Math.min(DT, -(rx * vx + ry * vy) / vv)) : 0;
    if (Math.hypot(rx + vx * t, ry + vy * t) > A.r + B.r + 6) continue;
    const m = elMult(A.el, B.el), cx = Math.round((A.x + B.x) / 2), cy = Math.round((A.y + B.y) / 2);
    if (m > 1) { B.life = 0; A.dmg *= 0.6; } else if (m < 1) { A.life = 0; B.dmg *= 0.6; } else { A.life = 0; B.life = 0; }
    ev.push({ k: 'clash', x: cx, y: cy, el: ELS.indexOf(m < 1 ? B.el : A.el), w: m > 1 ? A.o : m < 1 ? B.o : -1 });
  }
}
// 봇용: 지금 나(i)를 맞힐 적 기술(바닥 예고·날아오는 탄)이 있으면 피할 방향을 돌려준다
function threatDir(s, i) {
  const see = 78 / SPEED;   // 봇이 피하기 시작하는 때: 두 칸쯤 걸을 시간 (예전 속도에서 0.3초)
  const p = s.p[i]; if (p.dk > 0) return null;   // 정전: 앞이 안 보여 못 피한다
  if (s.mode === 'wave') { const a = outShy(s, i) || hyShy(s, i); if (a) return a; }   // 물리 보스 (외곽 보스)
  for (const z of s.zn) {
    if (z.k === 'wThr') { if (z.w === i && z.t0 - z.t > .4) { const m = s.m.find(o => o.id === z.src); if (m) return dirTo(m, p); } continue; }
    if (z.k === 'lFan' || z.k === 'wPad') continue;
    if (z.k === 'cWeb') continue; if (z.k === 'cFire') { if (foes(s, z.o, i) && dist(z, p) < z.r + R) return dirTo(z, p); continue; }
    if (z.dr) { const a = drAway(z, p); if (a && foes(s, z.o, i)) return a; continue; }   // 큰 용
    if (!foes(s, z.o, i) || z.t > see || z.k === 'mHowl' || z.k === 'mArm' || z.k === 'mGoo' || z.k === 'cInk') continue;
    let inside, ax, ay;
    if (z.k === 'cCone') { const d = dist(z, p); if (d < z.r + R && coneIn(z, p, R)) { const c = z.dx * (p.y - z.y) - z.dy * (p.x - z.x) >= 0 ? 1 : -1; return d > z.r * .7 ? dirTo(z, p) : [-z.dy * c, z.dx * c]; } continue; }
    if (MLN.includes(z.k)) {
      const ux = p.x - z.x, uy = p.y - z.y, al = ux * z.dx + uy * z.dy, pp = -ux * z.dy + uy * z.dx;
      inside = al >= -20 && al <= z.r + R && Math.abs(pp) <= z.w / 2 + R;
      const sd = pp >= 0 ? 1 : -1; ax = -z.dy * sd; ay = z.dx * sd;
    } else {
      const d = dist(z, p); inside = d <= z.r + R;
      if (d > 4) { ax = (p.x - z.x) / d; ay = (p.y - z.y) / d; } else { ax = 0; ay = p.y < (LANE_T + LANE_B) / 2 ? 1 : -1; }
    }
    if (inside) return [ax, ay];
  }
  for (const F of s.fo || []) if (F.k === 'wave' && foes(s, F.o, i)) { const ux = p.x - F.x, uy = p.y - F.y, al = ux * F.dx + uy * F.dy, pp = -ux * F.dy + uy * F.dx; if (al > -30 && al < 170 && Math.abs(pp) <= F.r + R) { const sd = pp >= 0 ? 1 : -1; return [-F.dy * sd, F.dx * sd]; } }
  for (const F of s.fo || []) if ((F.k === 'rain' || F.k === 'twist' || (F.k === 'fire' && !F.hp)) && foes(s, F.o, i) && dist(F, p) <= F.r + R) { const a = dirTo(F, p); return F.k === 'twist' ? [-F.dy, F.dx] : a; }
  for (const c of s.ac || []) {   // 상대의 경로선·경로원: 보고 조금 뒤에 비켜선다
    if (!foes(s, c.o, i) || s.time - c.at < CF.aim.see || s.time > c.end) continue; const am = SK[c.id].am, L = c.L;
    if (am !== 'E' && dist(L, p) <= c.r + R + 6) return dist(L, p) > 3 ? dirTo(L, p) : [-L.dy, L.dx];
    if (am === 'B') continue; const ux = p.x - c.x, uy = p.y - c.y, al = ux * L.dx + uy * L.dy, pp = -ux * L.dy + uy * L.dx, gone = SK[c.id].v ? (s.time - c.at - (SK[c.id].wind || 0)) * SK[c.id].v : 0;
    if (al > gone - 30 && al < L.n + 20 && Math.abs(pp) <= c.w + R + 6) { const sd = pp >= 0 ? 1 : -1; return [-L.dy * sd, L.dx * sd]; }
  }
  { const a = threat46(s, i, p) || starAway(s, p) || holeAway(s, p); if (a) return a; }
  for (const q of s.pr) {
    if (!foes(s, q.o, i) || q.life <= 0) continue;
    const ux = p.x - q.x, uy = p.y - q.y, v = Math.hypot(q.vx, q.vy) || 1, al = (ux * q.vx + uy * q.vy) / v;
    if (al < 0 || al > v * see) continue;
    const pp = (-ux * q.vy + uy * q.vx) / v;
    if (Math.abs(pp) <= R + q.r + 4) { const sd = pp >= 0 ? 1 : -1; return [-q.vy / v * sd, q.vx / v * sd]; }
  }
  return null;
}

// ---- 경로선·경로원 조준 (시안 61, 12-24): 누르고 있는 동안 원을 놓고, 손을 떼면 inp.ax·ay(내 자리에서 원까지)가 온다 ----
// 카드 am: A 처음 닿은 적 자리에서 터짐 · B 원에서만 터짐 · C 길의 적도 다치고 원에서 또 터짐 · D 처음 닿은 적 하나(못 닿으면 원 안의 하나) · E 방향만
// AIM: 지금 쓰는 스킬의 조준 { x, y 원 자리, dx, dy 방향, n 거리 }. SRC: 지금 때리는 스킬 (맞히면 그 스킬의 마나를 돌려준다)
let AIM = null, SRC = '';
const aimed = id => !!(SK[id] && SK[id].am), aimMax = D => D.len || D.rng, aimR = (sl, D) => (D.ar || D.r || 0) * rgK(sl);
function aimTo(p, x, y, D) {   // 원을 사거리와 땅 안으로
  const mx = aimMax(D); let ux = x - p.x, uy = y - p.y, n = Math.hypot(ux, uy); if (n < 1) { [ux, uy] = faceDir(p); n = 1; }
  const k = Math.max(CF.aim.min, Math.min(mx, n)) / n, X = Math.max(60, Math.min(W - 60, p.x + ux * k)), Y = Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + uy * k)), m = Math.hypot(X - p.x, Y - p.y);
  const d = m > 1 ? [(X - p.x) / m, (Y - p.y) / m] : faceDir(p);
  return { x: X, y: Y, dx: d[0], dy: d[1], n: Math.max(1, m) };
}
function aimIn(p, D, inp) { return Number.isFinite(inp.ax) && Number.isFinite(inp.ay) ? aimTo(p, p.x + inp.ax, p.y + inp.ay, D) : null; }
function aimAuto(s, i, D) {   // 조준 값이 없을 때(봇): 상대가 걷는 쪽을 조금 앞서 노린다
  if (D.kind === 'ball') return null;
  if (D.kind === 'wall') { const p = s.p[i], a = autoAim(s, i, 200); return aimTo(p, p.x + a[0] * D.gap, p.y + a[1] * D.gap, D); }   // 벽은 상대와 나 사이, 내 바로 앞에
  const p = s.p[i], o = foeOf(s, i), mx = aimMax(D), f = D.kind === 'fire' ? fireAim(s, i, mx) : null; if (f) return aimTo(p, f.x, f.y, D);
  if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[i]) && dist(p, o) <= mx + 60) {
    const B = CF.aim.bot, t = (D.wind || D.delay || 0) + (D.v && D.am !== 'B' ? dist(p, o) / D.v : 0), k = t * (B[0] + (B[1] - B[0]) * Math.random());
    return aimTo(p, o.x + (o.vx1 || 0) * k, o.y + (o.vy1 || 0) * k, D);
  }
  const g = aimPoint(s, i, mx); return aimTo(p, g.x, g.y, D);
}
const refundK = id => SKC[id] && (SKC[id].melee || ['dash', 'shout', 'counter', 'maul'].includes(SK[id].kind)) ? CF.aim.back.near : CF.aim.back.far;
function refund(s, i, ev, k) {   // k: 돌려받는 몫 (없으면 refundK). 상대 영웅을 맞히면 그 스킬에 쓴 마나 일부를 한 번 돌려받는다
  const p = SRC && s.p[i], m = p && p.mb && p.mb[SRC]; if (!m) return; p.mb[SRC] = 0; if (p.hp <= 0) return;
  const g = m * (k || refundK(SRC)); p.mp = Math.min(p.mmp, p.mp + g); ev.push({ k: 'mb', b: i, n: Math.round(g) });
}
function stunGuard(p) {   // 기절 이어 맞기 막기: 기절 중이거나 끝난 지 얼마 안 됐으면 다음 기절은 절반
  const g = CF.aim.guard, was = p.stP || 0; if (!(p.stun > was + 1e-6)) return;
  if (was > 0 || p.stG > 0) { const n = Math.max(was, p.stun * g.k); if (p.frz > 0) p.frz = Math.min(p.frz, Math.max(n, was)); p.stun = n; }
  if (p.stun >= g.min) p.stB = 1;
}
function stunAfter(p) { if (p.stB && !(p.stun > 0)) { p.stB = 0; p.stG = CF.aim.guard.t; } else if (p.stG > 0) p.stG -= DT; p.stP = p.stun; }
// 한 명에게 맞은 효과. 특수 탄은 projHit, 보통 탄은 피해와 넉백
function aimHit(s, q, t, ev, k, dir) {
  SRC = q.sk;
  if (SK[q.sk].kind === 'proj' && q.sk !== 'bolt') { const o = [q.dmg, q.vx, q.vy]; q.dmg *= k; if (dir) { q.vx = dir[0]; q.vy = dir[1]; } projHit(s, q, t, ev); [q.dmg, q.vx, q.vy] = o; return; }
  hit(s, q.o, t, q.dmg * k, q.el || '', ev, { quiet: t.ty ? 1 : 0 }); if (!t.ty) knock(s, t, KB[q.sk], dir || [q.vx, q.vy], slotOf(s.p[q.o], q.sk));
}
const aimEnd = (o, id, x, y, r, ev) => ev.push({ k: 'sx', w: 'aim', a: o, id: SKI.indexOf(id), x: Math.round(x), y: Math.round(y), r: Math.round(r) });
function aimBoom(s, q, ev, k, first) {   // 원 크기로 터진다. 구르는 중이면 안 맞는다
  aimEnd(q.o, q.sk, q.x, q.y, q.ar, ev); AREA = SK[q.sk].ar >= 70 ? 1 : .5;   // .5: 탄이 작게 터진 것 (세 겹 문이 다 부서지지는 않는다)
  if (q.sk !== 'gravity') for (const t of foesIn(s, q.o, q.x, q.y, q.ar, isGnd(q.sk))) {
    if (t.ty === 'F' || (!t.ty && t !== first && evade(s, s.p.indexOf(t), ev))) continue;
    aimHit(s, q, t, ev, k, t === first || dist(q, t) < 4 ? [q.vx, q.vy] : dirTo(q, t)); if (!q.hitL.includes(t)) q.hitL.push(t);
  }
  if (q.sk !== 'gravity' && s.mode !== 'wave') pmOut(s, ev, (x, y) => Math.hypot(x - q.x, y - q.y) <= q.ar + R, foeL(s, q.o));
  AREA = 0; endProj(s, q, null, ev);
}
function grabIn(s, o, x, y, r, g) {   // 원 안의 하나: 상대 영웅 먼저, 그다음 가까운 것. 구르는 영웅은 못 잡는다
  let b = null, bd = 1e9; for (const t of foesIn(s, o, x, y, r, g)) { if (t.ty === 'F' || (!t.ty && (t.inv > 0 || ghostInv(t)))) continue; const d = t.ty ? dist({ x, y }, t) : -1; if (d < bd) { bd = d; b = t; } } return b;
}
const flip46 = (q, j) => { q.o = j; q.vx = -q.vx; q.vy = -q.vy; };   // 반사막에 되돌아감
function stepAim(s, q, ev) {   // 날아가는 조준 탄 (자리는 이미 옮겼다)
  if (q.am !== 'B') for (const t of foesIn(s, q.o, q.x, q.y, q.r, isGnd(q.sk)).filter(t => t.ty !== 'F' && !q.hitL.includes(t)).sort((a, b) => dist(q, a) - dist(q, b))) {
    if (!t.ty) {
      const j = s.p.indexOf(t); if (evade(s, j, ev)) continue;   // 구르는 중: 탄이 몸을 뚫고 지나간다
      if (t.refl > 0 && bid(q.sk) !== 'magma') { flip46(q, j); q.lt = q.tt - q.lt; q.hitL = []; q.ret = 0; ev.push({ k: 'blk', b: j, rf: 1 }); return; }
    }
    q.hitL.push(t);
    if (q.am === 'C') { aimHit(s, q, t, ev, CF.aim.path); continue; }
    q.life = 0; if (q.am === 'D') { aimEnd(q.o, q.sk, q.x, q.y, 0, ev); aimHit(s, q, t, ev, 1); } else aimBoom(s, q, ev, 1, t);
    return;
  }
  if (q.lt > 1e-6) return;
  if (!q.ret) q.life = 0;
  if (q.am === 'D') { const t = grabIn(s, q.o, q.x, q.y, q.ar); aimEnd(q.o, q.sk, q.x, q.y, q.ar, ev); if (t) aimHit(s, q, t, ev, 1); } else aimBoom(s, q, ev, q.am === 'C' ? CF.aim.end : 1);
}
const aimFly = (q, p, sl, D, A) => Object.assign(q, { am: D.am, ar: aimR(sl, D), lt: Math.max(DT, (A.n - 26) / D.v), tt: Math.max(DT, (A.n - 26) / D.v), life: 99, hitL: [], pierce: null });
// ---- 스킬 쓰기 (방장만). 이동 스킬은 stepMove가 이미 움직였고, 여기서는 피해만 준다 ----
const evCast = (i, p, sl, ax, ay) => ({ k: 'cs', a: i, id: SKI.indexOf(sl.id), x: Math.round(p.x), y: Math.round(p.y), dx: +ax.toFixed(2), dy: +ay.toFixed(2), ox: Math.round(p.ox), oy: Math.round(p.oy) });
const curseDamage = p => p.curse > 0 ? 1 + SK.tCurse.val : 1;
function readyBase(p, k) {
  const b = (k === 0 || k === 1) && p.bs && p.bs[k];
  return b && b.cd <= 0 && p.mp >= SK[b.id].mana && !whirlStopped(p);
}
// 보스전: 느려짐·묶임 풀기. 안티는 나만, 디스펠은 나와 친구 모두 (거리 상관없음)
function bossFree(s, i, j, ev) { const t = s.p[j]; if (!(t.hp > 0) || !(t.root > 0 || t.slow > 0 || t.rev > 0)) return; t.root = t.slow = t.rev = 0; ev.push({ k: 'bo', w: 'free', a: i, b: j, x: Math.round(t.x), y: Math.round(t.y) }); }
function useBase(s, i, k, ev) {
  const p = s.p[i];
  if (s.over || s.mode === 'arena' || !readyBase(p, k)) return;
  const b = p.bs[k], D = SK[b.id];
  const f = Math.hypot(p.fx, p.fy);
  let [dx, dy] = f > 0 ? [p.fx / f, p.fy / f] : autoAim(s, i, D.rng || 0);
  if (!dx && !dy) { dx = i ? -1 : 1; dy = 0; }
  p.mp -= D.mana;
  if (b.st > 0) b.st--; else { b.cd = Math.max(0, D.cd - (b.rc || 0)); b.rc = 0; }
  ev.push(evCast(i, p, b, dx, dy));
  if (D.kind === 'anti') { beginAnti(p); if (s.bo) { s.bo.at[i] = s.time - lagOf(s, i); p.anti = CF.boss.antiT; bossFree(s, i, i, ev); } else if (s.pm) s.pm.at[i] = s.time - pmLag(s, i); }
  else {
    if (s.bo) { bossFree(s, i, i, ev); s.p.forEach((f, j) => { if (j !== i) bossFree(s, i, j, ev); }); }
    s.pr.push({ id: s.nid++, sk: b.id, o: i, x: p.x, y: p.y, vx: dx * D.v, vy: dy * D.v, life: D.rng / D.v, r: D.w / 2 });
  }
}
function tgtOf(s, i, D) {   // 추적 탄의 대상: 상대 영웅(보스전은 보스). 연쇄 번개와 웨이브의 추적 탄은 영웅이나 보스가 멀거나 없으면 가장 가까운 적
  const t = s.co ? bossOf(s) : foeOf(s, i), p = s.p[i]; if ((D.eff !== 'chain' && s.mode !== 'wave') || (t && t.hp > 0 && !hid(t) && dist(p, t) - gapR(t) <= D.rng)) return t;
  let b = null, bd = D.rng; for (const m of s.m) if (foes(s, m.tm, i) && m.hp > 0 && spot(m) && m.ty !== 'F' && dist(p, m) - gapR(m) <= bd) { b = m; bd = dist(p, m) - gapR(m); } return b;
}
function useSkill(s, i, inp, ev) {
  const p = s.p[i];
  if (inp.it) inp.it > 20 ? dkUse(s, i, inp.it, ev) : itemUse(s, i, inp.it - 1, ev);
  if (inp.by) inp.by > 100 ? gearUse(s, i, inp.by - 101, ev) : shopBuy(s, i, inp.by - 1, ev);
  if (inp.rr || inp.pk || inp.fu) {
    const P = p.pk; ensureOffer(p);
    if (Array.isArray(inp.fu) && P.of.length && P.of[0][0] === 'u' && fuPairs(p).some(q => q[0] === inp.fu[0] && q[1] === inp.fu[1])) { P.of[0] = ['u', inp.fu[0], inp.fu[1]]; takeCard(s, i, 0, ev); return; }   // 융합 화면에서 고른 [앞 칸, 뒤 칸]
    if (inp.rr && P.rr > 0 && P.q.length) { P.rr--; P.of = genOffer(p, P.q[0]); }
    if (inp.pk >= 1 && inp.pk <= P.of.length) takeCard(s, i, inp.pk - 1, ev);
  }
  // stepMove가 받아 준 기술만 쓴다 (쿨타임·묶임은 거기서 이미 정함)
  if (p.usedP) { const n = p.usedP; p.usedP = 0; if (p.hp > 0 && !s.over && p.mf > 0) mfCast(s, i, n, ev); }
  const base = p.usedBase; p.usedBase = undefined;
  if (base !== undefined) useBase(s, i, base, ev);
  const k = p.used; p.used = undefined;
  if (k === undefined || p.hp <= 0 || s.over) return;
  const sl = p.sk[k]; if (!sl) return;
  const D = SK[sl.id];
  const target = D.kind === 'tgt' ? tgtOf(s, i, D) : D.ask ? askAim(s, i, D) : null;
  if (asks(D)) {
    if (!target || (D.kind === 'tgt' && (target.hp <= 0 || dist(p, target) - gapR(target) > D.rng || (s.peace && s.peace[i])))
      || (whirlStopped(p) && !(D.kind === 'pass' && p.hp > 0 && !(p.stun > 0) && !(p.frz > 0))) || p.lock > 0 || sl.cd > 0 || p.mp < castMana(p, sl)) return;
    const nw = firstUse(p, sl); p.mp -= castMana(p, sl);
    sl.cd = skCd(p, sl); if (nw) pairUse(p, k);
    p.lock = lockOf(D);
  }
  if (sl.id !== 'ghost' && ghostInv(p)) p.ghost = -p.ghost;
  if (p.lnk > 0 && ['roll', 'tele', 'blink2', 'ghost', 'barrier', 'guard', 'mirror'].includes(sl.id)) {
    for (const T of s.tt) if (T.k === 'chain' && T.t === p) endChain(s, T, ev);
    s.tt = s.tt.filter(T => !T.done);
  }
  if (spinOn(p, sl.id)) {
    endWhirl(p, sl);
    ev.push({ k: 'sx', w: 'whirlOff', a: i });
    return;
  }
  if (D.kind !== 'stealth' && D.kind !== 'backst') { p.hide = 0; p.shw = CF.lane.sight.show; }   // 스킬을 쓰면 은신이 풀린다
  let dmg = dmg2(p, sl); const el = '';
  if (p.pf > 0 && D.d) { dmg *= PF_K; p.pf = 0; ev.push({ k: 'pfu', b: i }); }   // 완벽 회피 뒤 다음 스킬   // 기술 자체에는 속성이 없다 (소켓 효과는 soFx가 싣는다)
  ev4Use(s, i, sl);
  if (sl.fu && MV_F.includes(sl.id) && !p.tbk) p.mvF = sl.id;   // 이동 스킬이 앞: 도착하면 mvLand가 뒤 효과를 낸다
  if (sl.fu && !again46(p, sl.id)) (p.fuC || (p.fuC = {}))[sl.id] = { at: s.time, got: [], one: 0, n: 0 };
  if (D.kind === 'tele') { if (p.tbk) { p.tbk = 0; ev.push({ k: 'sx', w: 'tback', a: i, x: Math.round(p.ox), y: Math.round(p.oy), tx: Math.round(p.x), ty: Math.round(p.y) }); } else ev.push(evCast(i, p, sl, p.fx, p.fy)); return; }
  if (D.kind === 'dash') {
    ev.push(evCast(i, p, sl, p.fx, p.fy));
    if (D.d) { evLate(s, i, sl.id, { p: 1, dash: 1, t: DT, dx: p.dx, dy: p.dy, r: 90, ang: .9, d: dmg }); (p.mb || (p.mb = {}))[sl.id] = manaOf(p, sl); p.hits = []; p.chD = dmg; shadowCopy(s, i, sl, D, dmg); twinCopy(s, i, sl, D, dmg); }
    return;
  }
  const re = again46(p, sl.id), L = D.am && !re ? aimIn(p, D, inp) || aimAuto(s, i, D) : null;   // 다시 누르는 것(환영 구슬)은 조준하지 않는다
  const a = L ? [L.dx, L.dy] : D.kind === 'beam' ? [Math.cos(p.lzA), Math.sin(p.lzA)] : target ? dirTo(p, target) : autoAim(s, i, D.rng || 200), ax = a[0], ay = a[1];
  if (!re) (p.mb || (p.mb = {}))[sl.id] = manaOf(p, sl);
  if (D.kind !== 'shield' && sl.id !== 'ghost' && bid(sl.id) !== 'whirl') { p.fx = ax; p.fy = ay; }
  const cast = evCast(i, p, sl, ax, ay);
  if (target && D.kind === 'tgt') { if (!target.ty) cast.b = s.p.indexOf(target); else if (target.ty === 'L') cast.b = BOSS_B; }
  if (L) { cast.tx = Math.round(L.x); cast.ty = Math.round(L.y); if (D.kind !== 'wall') s.ac.push({ o: i, id: sl.id, at: s.time, x: p.x, y: p.y, L, r: aimR(sl, D), w: D.w ? D.w / 2 : D.r || 10, end: s.time + (D.wind || D.delay || 0) + (D.v && D.am !== 'B' ? L.n / D.v : 0) + (D.kind === 'rain' ? D.dur : 0) }); }
  ev.push(cast);
  if (!re && evStage(s, sl)) (p.evC || (p.evC = {}))[sl.id] = { n: 0, w: 0, at: -1 };   // 스킬 진화: 한 번 쓸 때마다 새로 센다
  AIM = L; SRC = sl.id; try { castKind(s, i, sl, D, dmg, a, target, ev); shadowCopy(s, i, sl, D, dmg); twinCopy(s, i, sl, D, dmg); } finally { AIM = null; SRC = ''; }
}
// 스킬 종류마다 실제로 하는 일. 그림자 분신도 이걸 다시 부른다 (분신 자리에서, 피해 절반)
function castKind(s, i, sl, D, dmg, a, target, ev) { const n0 = s.nid; castKind0(s, i, sl, D, dmg, a, target, ev); if (isMy(sl.id)) for (const F of s.fo) if (F.id >= n0) F.sk = sl.id; }
function castKind0(s, i, sl, D, dmg, a, target, ev) {
  const p = s.p[i], el = '', ax = a[0], ay = a[1], rk = rgK(sl) * evLw(s, i, sl.id), pk = pwK(p, sl.id);   // rk: 범위 점수, pk: 세기 점수
  switch (D.kind) {
    case 'twist': s.fo.push({ id: s.nid++, k: 'twist', o: i, x: p.x + ax * 30, y: p.y + ay * 30, dx: ax, dy: ay, r: D.r * rk, t: (AIM ? Math.max(1, AIM.n - 30) : D.rng) / D.v, w: D.wind, dmg: AIM ? dmg * CF.aim.path : dmg, hit: [], end: AIM ? dmg * CF.aim.end : 0, ar: aimR(sl, D) }); break;
    case 'rain': { const tp = aimPoint(s, i, D.rng); s.fo.push({ id: s.nid++, k: 'rain', o: i, x: tp.x, y: tp.y, dx: 0, dy: 0, r: D.r * rk, t: D.dur - .05 + D.wind, w: D.wind, acc: D.tick, dmg }); break; }
    case 'wall': s.fo.push({ id: s.nid++, k: 'wall', o: i, x: Math.round(AIM ? AIM.x : p.x + ax * D.gap), y: Math.round(AIM ? AIM.y : p.y + ay * D.gap), dx: r2(ax), dy: r2(ay), r: D.half, t: D.t * pk, hp: D.hits }); break;
    case 'trap': {
      const own = s.fo.filter(F => F.k === 'trap' && F.o === i); if (own.length >= D.max) own[0].t = 0;
      const F = { id: s.nid++, k: 'trap', o: i, x: p.x + ax * D.gap, y: p.y + ay * D.gap, dx: 0, dy: 0, r: D.r, t: D.life, w: D.arm, dmg, root: D.t * pk };
      F.x = Math.max(60, Math.min(W - 60, F.x)); F.y = Math.max(LANE_T + 20, Math.min(LANE_B - 20, F.y)); s.fo.push(F); break;
    }
    // 시안 44 타워 스킬. tk: 타워 피해 배수 (위력 카드·분신. 레벨로는 안 커진다. 타워 체력이 그대로라서)
    case 'bomb': s.fo.push({ id: s.nid++, k: 'bomb', o: i, x: p.x, y: p.y, dx: target.ty || target.sk ? 0 : 1, dy: target.ty ? target.id : target.sk ? -(s.p.indexOf(target) + 1) : 0, r: 0, t: D.t, w: D.fly, hp: 0, tg: target, dmg, tk: towerK(sl) }); break;
    case 'maul': p.ham = D.t; p.atk = Math.min(p.atk, .12); break;
    case 'jam': s.fo.push({ id: s.nid++, k: 'jam', o: i, x: target.x, y: target.y, dx: 0, dy: 0, r: 0, t: D.t * towerK(sl), w: D.fly, tg: target }); break;
    case 'fire': { const tp = AIM || fireAim(s, i, D.rng) || aimPoint(s, i, D.rng); s.fo.push({ id: s.nid++, k: 'fire', o: i, x: tp.x, y: tp.y, dx: 0, dy: 0, r: D.r * rk, t: D.dur, w: .1, hp: 0, acc: 0, dmg, tk: towerK(sl) * (dmg < dmg2(p, sl) * .99 ? SK.shadow.k : 1) }); break; }
    case 'tide': s.fo.push({ id: s.nid++, k: 'wave', o: i, x: p.x + ax * 20, y: p.y + ay * 20, dx: r2(ax), dy: r2(ay), r: D.w / 2 * rk, t: D.len / D.v, w: D.wind, hit: [], dmg, tk: towerK(sl) * (dmg < dmg2(p, sl) * .99 ? SK.shadow.k : 1) }); break;
    case 'rebuild':
      if (!p.brk) { target.hp -= D.cost; p.brk = 1; sl.cd = .5; ev.push({ k: 'sx', w: 'brk', a: i, x: target.x, y: target.y, d: D.cost }); break; }
      p.brk = 0; evSum(s, sl, [addMach(s, i, 'M', target, D.hp * towerK(sl), D.d * towerK(sl), D.life)]); ev.push({ k: 'sx', w: 'bld', a: i, x: Math.round(target.x), y: Math.round(target.y) }); break;
    case 'siege': { const T = foeTower(s, i), v = T && T.tm !== i ? dirTo(p, T) : a, m = addMach(s, i, 'A', { x: p.x + v[0] * 50, y: p.y + v[1] * 50 }, D.hp * lvScale(p.lv) * towerK(sl), dmg, D.rng / D.v); Object.assign(m, { dx: v[0], dy: v[1], tw: D.tw * towerK(sl), hits: [] }); break; }
    case 'hold': p.hold = D.t * pk; break;
    case 'counter': p.ctr = D.win; p.ctrD = dmg; break;
    case 'shadow': p.shd = D.t * pk; p.shU = 0; break;
    case 'dummy': case 'hawk': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0 && !isMach(m)); if (own.length >= SUM_MAX) own[0].hp = 0;
      const T = MT[D.st], hp = D.hp * lvScale(p.lv) * (1 + LV_PW * sl.pw), g = D.kind === 'dummy' ? 70 : 20;
      s.m.push({ id: s.nid++, tm: i, ty: D.st, summon: 1, own: i, x: Math.max(60, Math.min(W - 60, p.x + ax * g)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * g)), hp, mhp: hp, dmg, rng: T.rng, life: D.life * pk, life0: D.life * pk, cd: 0.2,
        slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      evSum(s, sl, s.m.slice(-1)); if (sfOf(sl)) sfMake(s, i, sl, s.m[s.m.length - 1], 1); break;
    }
    case 'tgt': s.cq.push({ i, sk: sl.id, target, t: D.wind, dmg }); break;
    // 근접 기술: 누른 자리에 바닥 예고가 잠깐 뜨고, 끝날 때 판정한다 (보고 피할 틈)
    case 'arc': s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: D.kind, x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng * rk * evR(s, sl), t: D.wind, t0: D.wind, dmg, el, miss: D.miss || 0, cast: 1, ang: D.ang || 0, heal: D.heal || 0 }); break;
    case 'beam': p.lzD = dmg; break;
    case 'spin': if (p.spin) endWhirl(p, spinSl(p)); p.spin = 1 + mine1(sl.id); p.spinT = 0; p.spinD = dmg * D.dT / D.d; sl.cd = 0.3; break;
    default: cast46(s, i, sl, D, dmg, a, target, ev); break;
    case 'stab': for (let n = 0; n < D.cnt; n++) s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'arc', x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng * rk * evR(s, sl), t: D.wind + n * D.gap, t0: D.wind + n * D.gap, dmg, el, cast: 1, ang: D.ang }); break;
    // 탄 스킬: 준비 동작(wind) 뒤에 쏜다. 여러 발이면 gap 간격 (stepWorld가 쏜다)
    case 'shot': p.pend = { id: sl.id, t: D.wind || 0, n: D.cnt || 1, gap: D.gap || 0, dmg, T: AIM }; break;
    case 'strike': { const tp = aimPoint(s, i, D.rng); s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'strike', x: tp.x, y: tp.y, r: D.r * rk, t: D.wind, t0: D.wind, dmg, el, cast: 1 }); break; }
    case 'slam': s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'slam', x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng * rk, t: D.wind, t0: D.wind, dmg, el, miss: D.miss || 0, cast: 1, stun: D.stun }); break;
    case 'sprint': p.sprint = D.t * pk; break;
    case 'stealth': p.hide = D.t * pk; break;
    case 'mirror': p.refl = D.t * pk; break;
    case 'tremor': for (let n = 0; n < D.pulse; n++) s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'nova', x: p.x, y: p.y, r: D.rng * rk, t: D.wind + n * D.every, t0: D.wind + n * D.every, dmg, el, cast: 1 }); break;
    case 'drop': { const tp = aimPoint(s, i, D.rng); s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'met', x: tp.x, y: tp.y, r: D.r * rk, t: D.wind, t0: D.wind, dmg, el, cast: 1 }); break; }
    case 'proj': s.cq.push({ i, id: sl.id, t: D.wind || 0, dmg, T: AIM }); break;   // 새 탄 (시안 16): 준비가 끝나면 stepProj가 쏜다
    case 'ghost': beginGhost(p); break;
    case 'rewind': p.rw = { x: p.x, y: p.y, hp: p.hp, t: D.t, hk: pk }; break;
    case 'shout': for (const t of foesIn(s, i, p.x, p.y, D.rng)) { if (ghostInv(t)) continue; hit(s, i, t, dmg, el, ev); if (immune(t)) continue; const a = dirTo(p, t), v = D.push * KB_MUL * pk / 0.15; t.kx = a[0] * v; t.ky = a[1] * v; t.kt = 0.15; if (t.ty) evBnd(s, i, 'shout', t, .5); } break;
    case 'summon': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0 && !isMach(m)), cnt = sfOf(sl) ? 1 : D.cnt;   // 융합한 소환수는 한 마리로 뭉친다
      for (let n = 0; n < own.length + cnt - SUM_MAX; n++) own[n].hp = 0;   // 소환은 한 번에 5개까지 (오래된 것부터 사라짐)
      const T = MT[D.st], hp = D.hp * lvScale(p.lv) * (1 + LV_PW * sl.pw), syn = skelSyn(p) && (D.st === 'S' || D.st === 'P') ? 1 : 0, lf = D.life * pk + (syn ? SYN.life : 0);
      for (let n = 0; n < cnt; n++) s.m.push({ id: s.nid++, tm: i, ty: D.st, summon: 1, syn, x: Math.max(60, Math.min(W - 60, p.x + ax * 40 - ay * (n - (cnt - 1) / 2) * 40)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * 40 + ax * (n - (cnt - 1) / 2) * 40)),
        hp, mhp: hp, dmg, rng: T.rng, life: lf, life0: lf, cd: 0.4, own: i, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      evSum(s, sl, s.m.slice(-cnt)); if (sfOf(sl)) sfMake(s, i, sl, s.m[s.m.length - 1], D.cnt); break;
    }
    case 'barrier': p.bar = D.amt * (1 + LV_PW * sl.pw) * lvScale(p.lv) * pk; p.barT = D.t; break;
    case 'turret': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0 && !isMach(m)); if (own.length >= SUM_MAX) own[0].hp = 0;   // 소환은 한 번에 5개까지
      const hp = D.hp * lvScale(p.lv) * (1 + LV_PW * sl.pw);
      s.m.push({ id: s.nid++, tm: i, ty: 'T', summon: 1, own: i, x: Math.max(60, Math.min(W - 60, p.x + ax * 50)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * 50)), hp, mhp: hp, dmg, rng: D.rng, life: D.life * pk, life0: D.life * pk, cd: 0.3,
        slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      evSum(s, sl, s.m.slice(-1)); if (sfOf(sl)) sfMake(s, i, sl, s.m[s.m.length - 1], 1); break;
    }
    case 'shield': p.shield = D.t * pk; break;
    case 'line': s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'line', x: p.x, y: p.y, dx: ax, dy: ay, r: AIM ? AIM.n : D.len * rk, w: D.w * rk, ar: AIM ? aimR(sl, D) : 0, t: D.delay, t0: D.delay, dmg, el, miss: D.miss || 0, cast: 1 }); break;
  }
}
// 번개치기 같은 지점 기술: 사거리 안 가장 가까운 적 자리, 없으면 앞쪽
function aimPoint(s, i, rng) {
  if (AIM) return { x: AIM.x, y: AIM.y };
  const p = s.p[i], o = foeOf(s, i); let best = null, bd = rng + 1;
  if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[i]) && dist(p, o) < bd) { best = o; bd = dist(p, o); }
  for (const m of s.m) if (foes(s, m.tm, i) && spotI(m, i) && m.ty !== 'F' && dist(p, m) - gapR(m) < bd) { best = m; bd = dist(p, m) - gapR(m); }
  if (best) return { x: best.x, y: best.y };
  const f = Math.hypot(p.fx, p.fy) || 1; return { x: p.x + p.fx / f * 200, y: p.y + p.fy / f * 200 };
}
// 준비 동작이 끝난 탄 스킬 쏘기 (쏘는 순간 다시 조준)
function fireShot(s, i, pd) {
  const p = s.p[i], D = SK[pd.id], A = pd.T ? aimTo(p, pd.T.x, pd.T.y, D) : null, a = A ? [A.dx, A.dy] : autoAim(s, i, D.rng), n = D.fan ? D.cnt : 1, b = Math.atan2(a[1], a[0]);
  for (let k = 0; k < n; k++) {
    const g = n > 1 ? b + (k / (n - 1) - 0.5) * D.fan * 2 : b, cx = Math.cos(g), cy = Math.sin(g);
    s.pr.push({ id: s.nid++, o: i, x: p.x + cx * 26, y: p.y + cy * 26, vx: cx * D.v, vy: cy * D.v, life: D.rng / D.v, dmg: pd.dmg, el: '', r: D.r * rgK(slotOf(p, pd.id)), sk: pd.id, pierce: D.pierce || D.ret ? [] : null, ret: D.ret ? 1 : 0, pull: D.pull ? 1 : 0 });
    if (A && D.am !== 'E') { const q = s.pr[s.pr.length - 1], sl = slotOf(p, pd.id); if (D.pull) { q.life = Math.max(DT, (A.n - 26) / D.v); q.ar = aimR(sl, D); } else aimFly(q, p, sl, D, A); }
  }
  if (D.tgt) { const q = s.pr[s.pr.length - 1]; q.tg = autoTg(s, i, D.rng); q.life *= 1.5; }   // 저격: 쏜 뒤에도 따라간다 (도망가는 적까지 닿게 조금 더 오래 난다)
  if (D.fan) pd.n = 1;   // 산탄은 한 번에 다 나감
  p.fx = a[0]; p.fy = a[1];
}
// 갈고리: 맞은 대상을 주인 앞(60)까지 끌어온다. 보스는 안 끌려온다
function pullTo(s, i, t, ev) {
  const o = s.p[i], d = dist(o, t), k = d - 60; if (k <= 0 || t.hp <= 0 || t.ty === 'B' || immune(t)) return;
  const a = dirTo(t, o); t.kx = a[0] * k / 0.2; t.ky = a[1] * k / 0.2; t.kt = 0.2;
  if (ev) ev.push({ k: 'hook', a: i, x: Math.round(t.x), y: Math.round(t.y) });
}
// 구간과 원이 처음 만나는 비율. 바깥 벽에는 반대로 원을 벗어나는 지점을 쓴다.
function tetherCircle(x, y, dx, dy, t, r, exit) {
  const ux = x - t.x, uy = y - t.y, c = ux * ux + uy * uy - r * r;
  if (exit ? c >= 0 : c <= 0) return 0;
  const a = dx * dx + dy * dy, b = ux * dx + uy * dy, d = b * b - a * c;
  if (!a || d < 0) return Infinity;
  const u = (-b + (exit ? 1 : -1) * Math.sqrt(d)) / a;
  return u >= 0 ? u : Infinity;
}
function tetherContact(s, q, time, ev) {
  const x = q.x, y = q.y, dx = q.vx * time, dy = q.vy * time;
  let u = Infinity, t = null, tower = null;
  if (ARENA) u = tetherCircle(x, y, dx, dy, { x: W / 2, y: H / 2 }, ARENA_OUT - q.r, true);
  else {
    if (dy) u = Math.max(0, ((dy > 0 ? LANE_B - q.r : LANE_T + q.r) - y) / dy);
    for (const T of s.t) if (T.hp > 0) {
      if ((x - T.x) * dx + (y - T.y) * dy >= 0) continue;
      const v = tetherCircle(x, y, dx, dy, T, TOWER_R + q.r);
      if (v < u) { u = v; tower = T; }
    }
  }
  for (const m of s.m) if (seen(m) && m.ty !== 'F' && (m.summon || foes(s, m.tm, q.o))) {
    const v = tetherCircle(x, y, dx, dy, m, MT[m.ty].r + q.r);
    if (v < u) { u = v; t = m; }
  }
  for (const foe of foeHs(s, q.o)) if (foe.hp > 0 && !(s.peace && s.peace[q.o])) {
    const v = tetherCircle(x, y, dx, dy, foe, R + q.r);
    if (v <= 1 && v < u && !evade(s, s.p.indexOf(foe), ev)) { u = v; t = foe; }
  }
  if (u > 1) return null;
  return { x: x + dx * u, y: y + dy * u, t, tower };
}
function launchHook(s, q, at, ev) {
  const p = s.p[q.o]; if (p.hp <= 0) return;
  const end = { x: at.x, y: at.y };
  if (at.tower) {
    const a = dirTo(at.tower, end);
    end.x = at.tower.x + a[0] * (TOWER_R + R);
    end.y = at.tower.y + a[1] * (TOWER_R + R);
  }
  clampP(end);
  const a = dirTo(p, end), d = dist(p, end);
  if (d > 1) {
    p.ox = p.x; p.oy = p.y; p.dx = p.fx = a[0]; p.dy = p.fy = a[1];
    p.dashT = 6 * DT; p.dv = d / p.dashT; p.mv = 'hook'; p.kt = 0;
  }
  ev.push({ k: 'sx', w: 'hookWall', a: q.o, x: Math.round(at.x), y: Math.round(at.y) });
}
function resolveHook(s, q, at, ev) {
  const t = at.t, i = q.o, p = s.p[i], foe = !t.ty || foes(s, t.tm, i);
  if (immune(t) || (!t.ty && q.pull && (t.bar > 0 || t.barT > 0))) {
    const im = immune(t);   // 안티: 갈고리만 끊기고 안티는 남는다
    ev.push({ k: 'sx', w: 'hookBreak', a: i, x: Math.round(t.x), y: Math.round(t.y), gold: im ? 1 : 0 });
    if (im) immuneFx(s, t, ev); else t.bar = t.barT = 0;
    return;
  }
  if (foe) hit(s, i, t, q.dmg, q.el, ev, { quiet: 1, skillFx: 1 });
  ev.push({ k: 'sx', w: 'hookHit', a: i, x: Math.round(t.x), y: Math.round(t.y), b: tag46(s, t) });
  if (!q.pull || t.hp <= 0) return;
  if (!t.summon) {
    pullTo(s, i, t); evBnd(s, i, 'hook', t, .6);
    if (!t.ty) t.stun = Math.max(t.stun || 0, SK.hook.stun);
  } else if (dist(p, t) > 60) {
    const a = dirTo(p, t);
    t.x = p.x + a[0] * 60; t.y = p.y + a[1] * 60; t.kt = 0;
    clampP(t);
  }
}
// 돋보기 광선: 조준은 상대가 선 자리에서 초당 1.8칸(D.turn)만큼 따라가고, 처음 닿은 적 하나를 태운다. 같은 적을 이어 맞히면 D.ht초에 걸쳐 D.top배까지 세진다
function stepLens(s, i, ev) {
  const p = s.p[i]; if (!p.lz) return; const sl = slotOf(p, 'lens'), D = SK.lens, mp = lensMp(sl) * DT;
  if (!sl || s.over || whirlStopped(p) || p.dashT > 0 || ++p.lzI > 15 || p.mp + 1e-6 < mp) return endLens(p);   // 0.5초 동안 입력이 안 오면(끊김) 멈춘다
  const mx = D.rng * rgK(sl), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), w = Math.atan2(p.lzy, p.lzx), L = foesIn(s, i, p.x, p.y, mx).filter(t => !ghostInv(t));
  let n = Math.max(160, Math.min(mx, Math.hypot(p.lzx, p.lzy))), b = .6; for (const t of L) { const f = Math.abs(wrap(Math.atan2(t.y - p.y, t.x - p.x) - w)); if (f < b) { b = f; n = Math.max(60, Math.min(mx, dist(p, t))); } }
  const st = D.turn / n * DT; p.lzA = wrap(p.lzA + Math.max(-st, Math.min(st, wrap(w - p.lzA)))); const c = Math.cos(p.lzA), q = Math.sin(p.lzA); p.fx = c; p.fy = q; p.hide = 0; p.shw = CF.lane.sight.show;
  if ((p.lzT += DT) < 0) return; p.lz = 2; p.mp = Math.max(0, p.mp - mp);
  let hitT = null, len = mx, W0 = null;
  for (const t of L) { const x = t.x - p.x, y = t.y - p.y, al = x * c + y * q; if (al > 0 && al < len && Math.abs(x * q - y * c) <= (t.ty ? Math.max(D.r, MT[t.ty].r) * evLw(s, i, 'lens') : D.r + big46(t))) { len = al; hitT = t; } }
  for (const F of s.fo) if (F.k === 'wall' && F.t > 0 && foes(s, F.o, i)) for (let d = 20; d < len; d += 10) if (wallPush(F, { x: p.x + c * d, y: p.y + q * d }, 4)) { len = d; hitT = null; W0 = F; break; }
  p.lzL = len; p.lzC += DT; const go = p.lzC + 1e-6 >= D.tick; if (go) p.lzC -= D.tick;
  if (W0 && go) wallHurt(s, W0, .5, ev);
  if (!hitT || (!hitT.ty && evade(s, s.p.indexOf(hitT), ev))) { p.lzH = 0; p.lzTg = null; p.lzM += DT; return; }
  p.lzM = 0; if (p.lzTg !== hitT) { p.lzTg = hitT; p.lzH = 0; } p.lzH = Math.min(D.ht, p.lzH + DT);
  if (go) { SRC = 'lens'; hit(s, i, hitT, p.lzD * (1 + (D.top - 1) * p.lzH / D.ht) * D.tick, '', ev, { quiet: 1, skillFx: 1 }); SRC = ''; }
}
function botLens(s, i, inp) {   // 봇: 닿는 적이 있을 때만 켜고, 계속 못 맞히거나 마나가 얼마 없으면 끈다. 피하는 스킬은 켠 채로도 누른다
  const p = s.p[i], k = p.sk.findIndex(x => x.id === 'lens'); if (k < 0 || (!p.lz && inp.sk !== k)) return;
  const r = SK.lens.rng * rgK(p.sk[k]), t = autoTg(s, i, r - 60), o = p.sk[inp.sk];
  if (!t || dist(p, t) > r || p.lzM > 1.2 && p.lz || p.mp < p.mmp * (p.lz ? .08 : .3)) { if (inp.sk === k) delete inp.sk; return; }
  if (p.lz && o && !SK[o.id].inv && o.id !== 'tele') delete inp.sk;
  inp.bm = [t.x - p.x, t.y - p.y];
}
function stepWhirl(s, i, ev) {
  const p = s.p[i]; if (!p.spin) return; const sl = spinSl(p), D = SK[sl ? sl.id : 'whirl'];
  if (!sl || s.over || whirlStopped(p) || p.mp + 1e-6 < D.mps * DT) {
    endWhirl(p, sl); ev.push({ k: 'sx', w: 'whirlOff', a: i }); return;
  }
  p.mp = Math.max(0, p.mp - D.mps * DT); p.spinT += DT;
  if (p.spinT + 1e-6 < D.tick) return;
  p.spinT = Math.max(0, p.spinT - D.tick);
  SRC = sl.id; if (s.mode !== 'wave') pmOut(s, ev, (x, y) => Math.hypot(x - p.x, y - p.y) <= D.rng * rgK(sl) * evR(s, sl) + R, foeL(s, i));
  for (const t of foesIn(s, i, p.x, p.y, D.rng * rgK(sl) * evR(s, sl))) {
    if (ghostInv(t) || (!t.ty && evade(s, s.p.indexOf(t), ev))) continue;
    hit(s, i, t, p.spinD, '', ev, { quiet: 1, skillFx: 1 });
    ev.push({ k: 'sx', w: 'whirlHit', x: Math.round(t.x), y: Math.round(t.y) });
  }
  SRC = ''; evWhirl(s, i, sl, ev);
}
// 가시 오라: 나(j)를 때린 영웅(i)에게 받은 피해 일부를 돌려준다
function thorn(s, j, i, d, ev, quiet) { const th = auraV(s.p[j], 'aThorn'); if (th && s.p[i] && s.p[i].hp > 0 && s.p[j].hp > 0) { hby(s, i, j); hurtPlayer(s, i, d * th, ev, 0, '', 1, quiet); } }
// 걷는 소환수: 가까운 적(300 안)을 노리고, 없으면 주인 곁으로
// 지금 움직이는 소환수 (흡혈·가시 오라가 소환수에게도 듣게)
let CUR = null;   // m.ak: 공격할 때마다 0↔1로 바뀌는 표시. 스냅샷에 실려 가서 하나쯤 잃어버려도 손님 화면이 공격 동작을 놓치지 않는다
const ownerOf = (s, m) => s.p[m.own !== undefined ? m.own : m.tm];
function leechSum(s, d) { const k = CUR && auraM(s, CUR, 'aLeech'); if (k && d > 0) CUR.hp = Math.min(CUR.mhp, CUR.hp + d * k); }
function stepWalker(s, m, ev) { CUR = m.summon ? m : null; try { walk1(s, m, ev); } finally { CUR = null; } }
// 해골 진형 (2026-12-21 사용자): 해골 병사·해골 궁수 카드를 둘 다 들고 있으면 두 소환수에 가·나·다가 모두 켜진다
let SYN;
function skelSyn(p) { return !!p && p.sk.some(x => x.id === 'skel') && p.sk.some(x => x.id === 'sprite'); }
function synMarked(s, t) { return t.synT > s.time; }
function synBurst(s, m, ev) {   // 다: 사라질 때 하늘빛이 터진다
  if (!m.syn || m.burst) return; m.burst = 1;
  const d = m.dmg * SYN.burstK;
  ev.push({ k: 'boom', x: Math.round(m.x), y: Math.round(m.y), el: ELS.indexOf('ice'), syn: 1 });
  for (const o of foeHs(s, m.tm)) if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[m.tm]) && dist(m, o) <= SYN.burstR + R) { if (immune(o)) immuneFx(s, o, ev); else { const j = s.p.indexOf(o); hby(s, j, m.tm); hurtPlayer(s, j, d, ev); } }
  for (const t of s.m) if (sumFoe(s, t, m.tm) && t.hp > 0 && dist(m, t) <= SYN.burstR + MT[t.ty].r) hurtMinion(s, t, d * VS_MINION, m.tm, ev);
}
let SUM_AGGRO, SUM_KEEP, SUM_MAX;   // 소환수: 주인 둘레 SUM_AGGRO 안 적과 싸움, 주인이 그 적에게서 SUM_KEEP 넘게 멀어지면 돌아옴, 한 번에 SUM_MAX개
// ---------- 수호 정령 (시안 139) ---------- 싸우지 않고, every초마다 r 안 우리 편 영웅의 체력 hv·마나 mv(최대치의 몫)와 내 소환수의 체력을 채운다. 채울 것이 없으면 기다렸다가 다치면 바로 채운다
// 주인을 따라다니고, 주인이 쓰러지면 살아 있는 친구를 따라간다. 진화(웨이브): 3단계 더 멀리, 5단계 사라질 때 크게 한 번
const spiritR = m => SK.spirit.r * (m.evo ? CF.evo.sum.sp : 1);
function spiritFill(s, m, k, ev) {
  const D = SK.spirit, r = spiritR(m), L = []; let any = 0;
  s.p.forEach((q, j) => { if (!(j === m.tm || mates(s, m.tm, j)) || q.hp <= 0 || dist(q, m) > r) return; if (q.hp < q.mhp - .5 || q.mp < q.mmp - .5) { any = 1; L.push(j); } });
  const pets = s.m.filter(t => t.summon && t !== m && t.tm === m.tm && t.hp > 0 && t.hp < t.mhp - .5 && !isMach(t) && dist(t, m) <= r); if (!any && !pets.length) return false;
  for (const j of L) { const q = s.p[j]; healP(q, q.mhp * D.hv * k); q.mp = Math.min(q.mmp, q.mp + q.mmp * D.mv * k); } for (const t of pets) t.hp = Math.min(t.mhp, t.hp + t.mhp * D.hv * k);
  ev.push({ k: 'sx', w: 'spirit', a: m.tm, b: m.id, x: Math.round(m.x), y: Math.round(m.y), r: Math.round(r), l: L, n: k > 1 ? 1 : 0 }); return true;
}
function spiritEnd(s, m, ev) { if (m.ty !== 'H' || !(m.evo > 1) || m.evB) return; m.evB = 1; spiritFill(s, m, CF.evo.sum.spEnd, ev); }
function stepSpirit(s, m, T, ev) {
  const D = SK.spirit, own = s.p[m.tm], L = s.p.filter((q, j) => (j === m.tm || mates(s, m.tm, j)) && q.hp > 0); const a = own.hp > 0 ? own : L[0];
  if (a) { const gx = a.x - (m.tm & 1 ? -1 : 1) * 62, gy = a.y + 4, d = Math.hypot(gx - m.x, gy - m.y); if (d > 14) { const v = Math.min(d, T.spd * (m.slow > 0 ? 1 - m.slowK : 1) * Math.min(1.6, .5 + d / 90) * DT); m.x += (gx - m.x) / d * v; m.y += (gy - m.y) / d * v; } }
  if (m.cd <= 0) { if (spiritFill(s, m, 1, ev)) { m.ak ^= 1; m.cd = D.every; } else m.cd = .2; }
  m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y)); m.x = Math.max(40, Math.min(W - 40, m.x));
}
function walk1(s, m, ev) {
  const T = m.ty === 'I' ? twinT(s.p[m.tm]) : MT[m.ty], own = s.p[m.tm], o = foeOf(s, m.tm, own.hp > 0 ? own : m);
  if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
  if (T.heal) { stepSpirit(s, m, T, ev); return; }
  // 2026-12-16 사용자: 주인 둘레 SUM_AGGRO 안에 들어온 적과 싸우고, 싸우던 적은 주인이 그 적에게서 SUM_KEEP 안이면 계속 싸운다. 더 멀어지면 주인에게 돌아온다
  const an = own.hp > 0 ? own : m, oOk = o.hp > 0 && !hid(o) && !(s.peace && s.peace[m.tm]);
  const foe = t => sumFoe(s, t, m.tm) && spot(t) && t.ty !== 'F';   // 숲 캠프는 주인과 싸우는 중일 때만
  let tgt = null;
  if (m.tg !== undefined && m.tg !== -1) {
    const t = m.tg === -2 ? (oOk ? o : null) : s.m.find(x => x.id === m.tg && foe(x));
    if (t && dist(an, t) - gapR(t) <= SUM_KEEP) tgt = t; else m.tg = -1;
  }
  if (m.syn && m.ty === 'P' && !(tgt && synMarked(s, tgt))) {   // 해골 진형 나: 해골 병사가 때린 적을 먼저 노린다
    let bd = SUM_AGGRO;
    if (oOk && synMarked(s, o) && dist(an, o) < bd) { tgt = o; bd = dist(an, o); m.tg = -2; }
    for (const t of s.m) if (foe(t) && synMarked(s, t) && dist(an, t) < bd) { tgt = t; bd = dist(an, t); m.tg = t.id; }
  }
  if (!tgt) {
    let bd = SUM_AGGRO;
    if (oOk && dist(an, o) < bd) { tgt = o; bd = dist(an, o); m.tg = -2; }
    for (const t of s.m) if (foe(t) && dist(an, t) - gapR(t) < bd) { tgt = t; bd = dist(an, t) - gapR(t); m.tg = t.id; }
  }
  { const b = baitOf(s, m); if (b) { tgt = b; m.tg = b.id; } }   // 상대 허수아비에게 끌린다
  let gx, gy, stop;
  if (tgt) { gx = tgt.x; gy = tgt.y; stop = sfRng(m, T.rng) + (tgt.ty ? MT[tgt.ty].r : R); }
  else { gx = own.x - ((s.tv ? m.tm & 1 : m.tm) ? -1 : 1) * 50; gy = own.y + ((m.id % 3) - 1) * 40; stop = 30; }
  const d = Math.hypot(gx - m.x, gy - m.y) || 0.01;
  if (d > stop) { const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1); m.x += (gx - m.x) / d * v * DT; m.y += (gy - m.y) / d * v * DT; }
  else if (tgt && m.cd <= 0) {
    m.ak ^= 1; m.cd = m.syn && m.ty === 'P' ? T.cd / SYN.atk : T.cd;   // 해골 진형 가: 해골 궁수 공격 빠르게
    if (m.syn && m.ty === 'S') tgt.synT = s.time + SYN.markT;   // 해골 진형 나: 해골 병사가 때린 적 표시
    if (m.sf === 10 && T.rng < 100) sfBolt(s, m, tgt, ev);
    else if (T.rng > 100) { const a = dirTo(m, tgt), V = 480, dk = m.syn && m.ty === 'P' && synMarked(s, tgt) ? SYN.markDmg : 1; s.pr.push({ id: s.nid++, o: m.tm, x: m.x + a[0] * 16, y: m.y + a[1] * 16, vx: a[0] * V, vy: a[1] * V, life: (T.rng + 40) / V, dmg: m.dmg * dk, el: '', r: 8, sk: 'auto', sm: m.sf ? m.id : 0, ev3: evThird(m) ? 1 : undefined }); }
    else if (tgt.ty) { if (m.evo > 1) evSwing(s, m, tgt, ev); hurtMinion(s, tgt, m.dmg * VS_MINION, m.tm, ev); soFx(s, m.tm, tgt, m.dmg, ev); if (m.sf) sfHit(s, m, tgt, m.dmg, ev); }
    else { const j = s.p.indexOf(tgt); if (!luck(s, j, ev)) { hby(s, j, m.tm); hurtPlayer(s, j, m.dmg, ev); soFx(s, m.tm, tgt, m.dmg, ev); if (m.sf) sfHit(s, m, tgt, m.dmg, ev); } }
  }
  m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y)); m.x = Math.max(40, Math.min(W - 40, m.x));
}
// 소환수(포탑): 시간이 지나면 사라지고, 가까운 적을 쏜다
function stepSummons(s, ev) {
  for (const m of s.m) {
    if (!m.summon || m.hp <= 0) continue;
    if (!m.hpvL) { m.hpvL = 1; const k = 1 + heroV(ownerOf(s, m), 'life'); if (k > 1 && m.life > 0 && m.ty !== 'A' && m.ty !== 'I') { m.life *= k; m.life0 *= k; } }   // 오린: 새로 나온 소환물이 오래 남는다 (전차·분신은 빼고)
    const x0 = m.x, y0 = m.y, cd0 = m.cd - DT; powSummon(s, m);
    if (m.sf) { sfStep(s, m, ev); SFK = m.id; }
    summon1(s, m, ev); SFK = 0;
    if (m.sf === 3 && m.hp > 0) { const v = CF.fuse.sum.wolf.v; if (m.ty !== 'T' && !(m.kt > 0)) { m.x += (m.x - x0) * v; m.y += (m.y - y0) * v; } if (m.cd > cd0 + 1e-6) m.cd /= 1 + v; }   // 성난 소환수: 걷기와 공격이 빠르다
    if (m.hp > 0) auraSummon(s, m, x0, y0, cd0);
  }
}
// 오라 → 소환수 (시안 16): 체력 회복·이동 속도·공격 속도·저항은 매 칸 (마나 충전·집중은 소환수에게 마나·쿨타임이 없어 빠짐)
// 공격 오라: 부를 때 이미 곱한 만큼을 빼고, 지금 받는 만큼을 곱한다 (미니타워는 공격 오라를 안 받는다). kl 지금 곱한 배수, dl 그때 피해
function powSummon(s, m) { const p = ownerOf(s, m); if (!p || !m.dmg || m.ty === 'M') return; if (m.dl !== m.dmg) m.d0 = m.dmg / (m.kl || 1 + auraV(p, 'aPow')); m.kl = 1 + auraM(s, m, 'aPow'); m.dmg = m.dl = m.d0 * m.kl; }
function auraSummon(s, m, x0, y0, cd0) {
  const p = ownerOf(s, m); if (!p) return;
  const hv = auraM(s, m, 'aHp'); if (hv && m.hp < m.mhp) m.hp = Math.min(m.mhp, m.hp + hv * lvScale(p.lv) * DT);
  const sv = auraM(s, m, 'aSpd'); if (sv && m.ty !== 'T' && m.ty !== 'M' && !(m.kt > 0)) { m.x += (m.x - x0) * sv; m.y += (m.y - y0) * sv; }
  const av = auraM(s, m, 'aAtk'); if (av && m.cd > cd0 + 1e-6) m.cd /= 1 + av;
  const rv = auraM(s, m, 'aRes'); if (rv) { const k = DT * rv / (1 - rv); if (m.stun > 0) m.stun = Math.max(0, m.stun - k); if (m.slow > 0) m.slow = Math.max(0, m.slow - k); }
}
function summon1(s, m, ev) {
  {
    m.life -= DT; if (m.life <= 0) { spiritEnd(s, m, ev); m.hp = 0; if (m.sf) sfGone(s, m, 0, ev); ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: -1, e: 0, tm: m.tm }); synBurst(s, m, ev); return; }
    m.cd -= DT; if (m.stun > 0) return;
    if (m.ty === 'X') return;   // 허수아비는 서 있기만 한다
    if (m.ty === 'M') { stepMini(s, m, ev); return; }
    if (m.ty === 'A') { stepTank(s, m, ev); return; }
    if (m.ty === 'F') { CUR = m; try { stepHawk(s, m, ev); } finally { CUR = null; } return; }
    if (m.ty !== 'T') { stepWalker(s, m, ev); return; }
    if (m.cd > 0) return;
    let best = null, bd = m.rng; const o = foeOf(s, m.tm, m);
    if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[m.tm]) && dist(m, o) <= bd) { best = o; bd = dist(m, o); }
    for (const t of s.m) if (sumFoe(s, t, m.tm) && spot(t) && t.ty !== 'F' && dist(m, t) - gapR(t) < bd) { best = t; bd = dist(m, t) - gapR(t); }
    if (!best) return;
    m.ak ^= 1; m.cd = 1; const a = dirTo(m, best), V = 520;
    s.pr.push({ id: s.nid++, o: m.tm, x: m.x + a[0] * 20, y: m.y + a[1] * 20, vx: a[0] * V, vy: a[1] * V, life: (m.rng + 40) / V, dmg: m.dmg, el: '', r: 8, sk: 'auto', sm: m.sf ? m.id : 0, ev3: evThird(m) ? 1 : undefined });
  }
}

// ---- 미니언, 타워 ----
function spawnWave(s) {
  const types = ['m', 'm', 'r', 'r']; if (s.wave % 3 === 2) types.push('b');
  const k = 1 + s.wave * LANE_K;
  for (let tm = 0; tm < 2; tm++) (s.wave % 3 === 0 && shopOn(s) && s.p.some((p, j) => p.eq[10] && same(s, j, tm)) ? types.concat('R') : types).forEach((ty, j) => {   // R: 대장 깃발을 산 편의 대장 기사가 앞장선다
    const T = MT[ty], dir = tm ? -1 : 1;
    s.m.push({ id: s.nid++, tm, ty, x: TOWER_X[tm] + dir * (60 + (ty === 'r' ? 0 : 30) + (ty === 'b' ? 20 : 0) + (ty === 'R' ? 45 : 0)), y: H / 2 + (ty === 'R' ? 0 : (j - (types.length - 1) / 2) * 34),
      hp: T.hp * k, mhp: T.hp * k, dmg: T.dmg * k, exp: Math.round(T.exp * k), cd: 0.3 * j, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
  });
  s.wave++;
}
function stepMinions(s, ev) {
  const live = s.m.filter(m => m.hp > 0);
  for (const m of live) {
    if (m.hp <= 0 || m.tm === s.nt) continue;   // 숲 캠프는 stepCamps
    const T = MT[m.ty], foe = 1 - m.tm, dir = m.tm ? -1 : 1, isF = o => s.tv ? o.tm < 4 && !same(s, o.tm, m.tm) : o.tm === foe;
    if (m.burn > 0) { m.burn -= DT; hurtMinion(s, m, m.burnD * VS_MINION * DT, m.burnBy, ev); if (m.hp <= 0) continue; }
    { const pd = dotTick(m); if (pd) { hurtMinion(s, m, pd * VS_MINION, m.psnBy, ev); if (m.hp <= 0) continue; } }
    if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
    if (m.slow > 0) m.slow -= DT;
    if (m.summon) { if (m.stun > 0) m.stun -= DT; continue; }
    m.cd -= DT;
    if (m.stun > 0) { m.stun -= DT; continue; }
    const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1);
    // 대상: 가까운 적 미니언 → 적 타워 → 적 플레이어
    let tgt = null, best = 170;
    for (const o of live) if (isF(o) && o.hp > 0 && o.ty !== 'F') { const d = dist(m, o); if (d < best) { best = d; tgt = o; } }
    tgt = baitOf(s, m) || tgt;
    const tp = frontTower(s, foe);
    if (!tgt && tp && dist(m, tp) <= T.rng + TOWER_R + 60) tgt = { tower: tp, x: tp.x, y: tp.y };
    // 플레이어는 내 편 플레이어를 때렸거나(2초) 주변에 싸울 미니언이 없을 때만 노린다
    if (!tgt) for (const j of s.tv ? foeL(s, m.tm).filter(j => s.p[j].hp > 0).sort((a, b) => dist(m, s.p[a]) - dist(m, s.p[b])) : [foe]) { const fp = s.p[j], dp = dist(m, fp); if (!tgt && !hid(fp) && ((fp.aggro > 0 && dp <= 220) || (dp <= 140 && !live.some(o => isF(o) && o.hp > 0 && dist(m, o) < 400)))) tgt = { player: j, x: fp.x, y: fp.y }; }
    if (tgt) {
      const reach = T.rng + (tgt.tower !== undefined ? TOWER_R : tgt.player !== undefined ? R : MT[tgt.ty].r);
      const d = dist(m, tgt) || 0.01;
      if (d > reach) { m.x += (tgt.x - m.x) / d * v * DT; m.y += (tgt.y - m.y) / d * v * DT; }
      else if (m.cd <= 0) {
        m.ak ^= 1; m.cd = T.cd;
        if (tgt.tower !== undefined) hurtTower(s, tgt.tower, m.dmg, m.tm, ev);
        else if (tgt.player !== undefined) envHurt(s, tgt.player, m.dmg * MINION_VS_P, ev);
        else hurtMinion(s, tgt, m.dmg, -1, ev);
        if (m.ty === 'r' || m.ty === 'b') ev.push({ k: 'sh', x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(tgt.x), ty: Math.round(tgt.y), tm: m.tm });
      }
    } else {
      m.x += dir * v * DT;
    }
    m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y));
  }
  // 서로 겹치지 않게 살짝 밀기
  for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
    const A = live[a], B = live[b]; if (A.dig || B.dig || flies(A) !== flies(B)) continue;   // 하늘과 땅, 땅속은 안 부딪힌다
    const d = dist(A, B) || 0.01, mn = MT[A.ty].r + MT[B.ty].r;
    if (d < mn) { const push = (mn - d) / 2, ux = (A.x - B.x) / d, uy = (A.y - B.y) / d; A.x += ux * push; A.y += uy * push; B.x -= ux * push; B.y -= uy * push; }
  }
}
// ---- 몰려오는 떼 (시안 79, 수치는 CF.wave.mob) ----
const sweepW = w => CF.wave.mob.on > 0 && w > 5 && w % 5 === 1;   // 야영지 바로 다음: 쓸어버리는 웨이브
function planMob(s, w, less = 0) {   // less: 북치는 게 세트로 먼저 나온 돌게 수. 그만큼 꼬마 돌게를 덜 보낸다
  const M = CF.wave.mob, B = sweepW(w), L = B ? M.big.t : w === WAVE_N ? M.t.slice(0, 1) : M.t, n = Math.round(Math.min(M.max, M.n0 + w * M.nK) * (B ? M.big.n : 1) * (1 + (M.duo - 1) * ((s.n || 1) - 1)));
  const c = s.n > 2 ? Math.min(n, M.many) : n;   // 셋 이상이면 한 떼를 many마리로 묶고, 줄어든 만큼 한 마리가 튼튼하다 (폰이 느려지지 않게)
  if (!M.on) return; const X = CF.wave.mix, on = X.on && w < WAVE_N, keep = on ? B ? X.keepB : X.keep : 1, k = Math.round(c * keep), E = on ? mixPlan(s, w, Math.round(n * (1 - keep) / X.per * L.length)) : [], xp = Math.round((c - k) / M.exp);
  L.forEach((t, i) => { const e = E.filter((_, j) => j % L.length === i).flat(), m = e.slice(0, X.most); s.mq.push({ at: s.time + t, n: Math.max(2, k - Math.ceil(less / L.length)), w, hk: n / c, e: m, ek: m.length ? e.length / m.length : 1, xp }); });   // e 함께 올 몬스터 · ek 묶은 만큼 튼튼하게 · xp 줄인 돌게의 경험치
}
// 고루 섞기 (시안 132 나): 떼와 함께 올 몬스터 N마리를 고른다. 그 웨이브의 주인공이 lead만큼 먼저 차지하고, 나머지는 나온 적 있는 종류를 돌아가며 하나씩(cap까지). 꼬마박쥐는 셋이 한 자리
const monFrom = () => CF.wave.mix.on ? { ...CF.wave.from, ...CF.wave.mix.from } : CF.wave.from;   // 몬스터가 처음 나오는 웨이브
function mixPlan(s, w, N) {
  const X = CF.wave.mix, F = monFrom(), pool = ['z', 'a', ...(w >= 2 ? ['c'] : []), ...Object.keys(F).filter(t => w >= F[t])], n = {}, out = [], sets = [], up = w >= 20 ? 1 : 0, more = (s.n || 1) - 1;
  const put = t => { if (X.cap[t] && (n[t] || 0) >= Math.round((X.cap[t] + up) * (1 + .5 * more))) return 0; n[t] = (n[t] || 0) + 1; if (t === 'd') { sets.push(drumSet()); return CF.wave.six.d.set + 1; } out.push(...(t === 'v' ? ['v', 'v', 'v'] : [t])); return t === 'v' ? 2 : 1; };
  let left = N; for (let k = Math.round(N * X.lead); k > 0;) { const v = put(X.who[w - 1]); if (!v) break; k -= v; left -= v; }
  for (let g = 0; left > 0 && g < 40; g++) for (const t of shuffle(pool.slice())) if (left > 0 && !(t === 'z' && g < sets.length * CF.wave.six.d.set)) left -= put(t);   // 세트의 돌게가 돌게 차례를 대신한다
  return [...sets, ...shuffle(out)];   // 세트가 맨 앞: 한 줄에 나란히 선다
}
const drumSet = () => { const n = CF.wave.six.d.set, L = Array(n).fill('z'); L.splice(n >> 1, 0, 'd'); return L; };   // 북치는 게 하나와 돌게들: 북치는 게가 가운데
function mixPut(s, q, g, hz, sg) {
  const X = CF.wave.mix, hp = wvHp(s, q.w) * X.hp * q.ek * (1 + CF.wave.nest.tough * gateShut(s)), d = wvDm(q.w) * X.dmg, N = q.e.length;
  q.e.forEach((ty, j) => { const out = sg * (30 + Math.floor(j / 5) * 58 + Math.random() * 14), side = (j % 5 - 2) * 46 + Math.random() * 10, xp = Math.floor((j + 1) * q.xp / N) - Math.floor(j * q.xp / N);
    wvMon(s, ty, g[0] + (hz ? out : side), g[1] + (hz ? side : out), MT[ty].hp * hp, MT[ty].dmg * d, { exp: xp, cd: .5 + .2 * (j % 4), dig: ty === 'u' ? 1 : 0, fa: ty === 'q' ? Math.atan2(H / 2 - g[1], W / 2 - g[0]) : 0, el: pickOf(s.wel) }); });
}
function stepMob(s, ev) {
  const M = CF.wave.mob;
  for (const q of s.mq) {
    if (q.at > s.time) continue; if (s.m.reduce((a, m) => a + (m.hp > 0 && m.tm === s.mt ? 1 : 0), 0) + q.n > M.cap || q.e.length && s.m.reduce((a, m) => a + (m.hp > 0 && m.tm === s.mt && m.ty !== 'l' ? 1 : 0), 0) + q.e.length > CF.wave.mix.alive) { q.at = s.time + 1; continue; }   // 너무 많으면 조금 기다린다 (폰이 느려지지 않게)
    q.done = 1; const g = GATES[pickOf(s.gates)], hz = g[1] === H / 2, sg = hz ? Math.sign(g[0] - W / 2) : Math.sign(g[1] - H / 2), hp = wvEase(q.w) * (M.hp0 + q.w * M.hpK) * (1 + M.hpN * ((s.n || 1) - 1)) * (q.hk || 1) * (1 + CF.wave.nest.tough * gateShut(s));
    const n0 = s.m.length; for (let j = 0; j < q.n; j++) {
      const row = Math.floor(j / 6), out = sg * (row * 27 + Math.random() * 9), side = (j % 6 - 2.5) * 27 + (row % 2 ? 12 : 0) + Math.random() * 8;
      s.m.push({ id: s.nid++, tm: s.mt, ty: 'l', x: g[0] + (hz ? out : side), y: g[1] + (hz ? side : out), hp, mhp: hp, dmg: M.dmg * wvEase(q.w) * (1 + WAVE_DMGK * (q.w - 1)), exp: j % M.exp ? 0 : 1, cd: 0.3 + 0.15 * (j % 6), sp: 0, wind: 0, dig: 0, fa: 0, big: 0, rest: 0, gnd: 0, el: '', slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
    }
    if (q.e.length) mixPut(s, q, g, hz, sg); if (DARKM) dkLine(s, n0); ev.push({ k: 'mob', n: q.n + q.e.length, g: GATES.indexOf(g) });
  }
  if (s.mq.some(q => q.done)) s.mq = s.mq.filter(q => !q.done);
}
// 떼가 문 것: 한 마리마다 알리지 않고 영웅마다 0.4초에 하나로 모은다 (수십 마리가 물어도 화면과 통신이 가볍게)
function mobBite(p, i, hb, ev, n0) { for (let k = ev.length - 1; k >= n0; k--) if (ev[k].k === 'atk' && ev[k].b === i) ev.splice(k, 1); p.mbA = (p.mbA || 0) + Math.max(0, hb - p.hp); }
function mobBites(s, ev) { s.p.forEach((p, i) => { p.mbT = Math.max(0, (p.mbT || 0) - DT); if (!(p.mbA >= .5) || p.mbT > 0) return; ev.push({ k: 'atk', b: i, d: Math.max(1, Math.round(p.mbA)), e: 0, el: -1, mb: 1 }); p.mbA = 0; p.mbT = .4; }); }
// 떼가 죽은 알림: 한 칸에 죽은 것을 영웅마다 하나로 묶는다 (수십 마리가 한꺼번에 죽어도 손님에게 다 가게)
function mobDie(m, by, ev) { const e = ev.find(e => e.k === 'mks' && e.b === by); if (e) e.l.push(Math.round(m.x), Math.round(m.y)); else ev.push({ k: 'mks', b: by, l: [Math.round(m.x), Math.round(m.y)] }); }
// 한 칸에 여러 마리가 맞으면 대상마다 나는 이펙트 알림은 종류마다 셋만 남긴다 (빛이 겹쳐 하얗게 타고, 보낼 것도 많아진다)
function thinEv(ev) { if (ev.length < 8) return; const n = {}; let j = 0; for (const e of ev) { if (e.k === 'boom' || e.k === 'hm' || e.k === 'sx' && /hit/i.test(e.w || '')) { const q = e.k + (e.w || ''); if ((n[q] = (n[q] || 0) + 1) > 3) continue; } ev[j++] = e; } ev.length = j; }
// ---- 혼자 웨이브 ----
const gateN = w => { const g = CF.wave.gate; return w <= g[0] ? 1 : w <= g[1] ? 2 : w <= g[2] ? 3 : 4; };   // 그 웨이브에 열리는 문 수
const SIX_N = { d: w => w >= 20 ? 2 : 1, J: w => 1 + Math.floor(w / 9), f: w => w >= 22 ? 2 : 1, s: w => w >= 26 ? 2 : 1, t: w => w >= 26 ? 2 : 1, h: () => 2 };   // 시안 75 몬스터의 마리 수
function spawnMonsters(s, w) {
  const sweep = sweepW(w), MB = CF.wave.mob; s.mq ||= []; const more = (s.n || 1) - 1, L = [], n = Math.round(Math.min(WAVE_CNTM, WAVE_CNT0 + Math.floor(w * WAVE_CNTK)) * (1 + CF.wave.nCnt * more) * (sweep ? MB.big.less : MB.on ? MB.less : 1));
  const nA = w >= 2 ? Math.floor(n * 0.35) : 0, nC = w >= 3 ? Math.min(4, Math.floor(w / 3), MB.on ? Math.max(1, Math.floor(n * .2)) : 4) : 0;
  // 새 몬스터 (시안 40): 웨이브마다 나올 수 있는 것 중 두 종류(18부터 세 종류)를 골라 졸개 자리에 넣는다. 처음 나오는 웨이브에는 꼭 나온다
  const from = monFrom(), can = shuffle(Object.keys(from).filter(t => w >= from[t])).sort((a, b) => (from[b] === w) - (from[a] === w)); can.length = Math.min(can.length, Math.max(w >= 18 ? 3 : 2, can.filter(t => from[t] === w).length)); const big = w === 15 || w === WAVE_N;   // 처음 나오는 것이 셋이면 셋 다
  let nz = n - nA - nC, nd = 0;
  for (const t of can) { const c = Math.min(big ? 1 : Math.max(MB.on && from[t] === w ? 1 : 0, nz - 1), t === 'q' ? 1 + Math.floor(w / 14) : t === 'v' ? 1 + Math.floor(w / 12) : SIX_N[t] ? SIX_N[t](w) : 1 + Math.floor(w / 9)); nz -= c; if (t === 'd') { nd = c; continue; } for (let k = 0; k < c; k++) L.push(...(t === 'v' ? ['v', 'v', 'v'] : [t])); }
  const own = Math.min(nz, nd * CF.wave.six.d.set), add = nd * CF.wave.six.d.set - own; nz -= own;   // 북치는 게는 돌게들과 한 세트로 같은 문에서 나온다. 모자란 돌게(add)는 떼에서 옮겨 온다
  for (let k = 0; k < nz; k++) L.push('z');
  for (let k = 0; k < nC; k++) L.push('c');
  for (let k = 0; k < nA; k++) L.push('a');
  if (CF.wave.mid[w]) L.unshift(CF.wave.mid[w]);   // 중간 보스 (시안 88)
  if (w === 5) L.unshift('e');   // 정예 5, 보스 10 성채골렘 · 15 여왕벌 · 20 땅굴 왕 · 25 거미 여왕(시안 78) · 30 큰 용
  if (w === 25) L.unshift('w', 'e');
  if (w === 20 || w === 30) L.unshift('e', 'e');
  if (w === 10) L.unshift('B');
  if (w === 20) L.unshift('k');
  if (w === 15) L.unshift('Q');
  if (w === WAVE_N) L.unshift('Y');
  const old = sweep ? { 11: ['e', 'e'], 16: ['B'], 21: ['Q'], 26: ['k'] }[w] || [] : []; L.unshift(...old);   // 전에 만난 우두머리가 약해져서 졸개처럼 섞인다
  const ez = wvEase(w), hk = ez * (1 + WAVE_HPK * (w - 1 - (sweep ? MB.big.back : 0))), dk = ez * (1 + WAVE_DMGK * (w - 1)), ek = 1 + WAVE_EXPK * (w - 1);
  s.wel = shuffle(ELS.slice()).slice(0, w >= 6 ? 2 : 1);   // 이번 웨이브 몬스터 속성
  const ng = gateN(w); G4 = shuffle(DARKM ? [0, 1] : [0, 1, 2, 3]).filter(k => !s.ns || s.ns[k] !== 2); s.gates = G4.slice(0, ng);   // 이번 웨이브가 나오는 문 (뒤로 갈수록 여러 곳)
  const n0 = s.m.length, gn = s.gates.length, tf = 1 + CF.wave.nest.tough * gateShut(s);   // 부순 문마다 남은 문의 몬스터가 단단해진다
  const put = (ty, j, gi, far, side, xp = 1) => {
    const T = MT[ty], od = j < old.length, bk = (ty === 'Y' ? ez / hk : od ? MB.big.hp : 1) * WAVE_HP2 * (1 + (ty === 'Y' ? CF.wave.dragon.nHp : CF.wave.nHp) * more) * tf;
    const g = GATES[s.gates[gi % gn]], hz = g[1] === H / 2, out = (hz ? Math.sign(g[0] - W / 2) : Math.sign(g[1] - H / 2)) * far;
    s.m.push({ id: s.nid++, tm: s.mt, ty, x: g[0] + (hz ? out : side), y: g[1] + (hz ? side : out),
      hp: T.hp * hk * bk, mhp: T.hp * hk * bk, dmg: T.dmg * dk * (CF.wave.mix.on && w < WAVE_N && !od && !'BDQkwYe56789'.includes(ty) ? CF.wave.mix.base : 1), exp: Math.round(T.exp * ek * CF.wave.exp * (more ? CF.wave.co.exp : 1) * (od ? .3 : 1) * xp), old: od ? 1 : 0, cd: 0.5 + 0.2 * (j % 4), sp: (T.sp || 0) * 0.5, wind: 0, dig: ty === 'u' ? 1 : 0, fa: ty === 'q' ? Math.atan2(H / 2 - g[1], W / 2 - g[0]) : 0, big: 0, rest: 0, gnd: 0, el: ty === 'Y' ? 'fire' : 'BDQkw56789'.includes(ty) ? s.wel[0] : pickOf(s.wel),
      slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
  };
  L.forEach((ty, j) => { const q = Math.floor(j / gn); put(ty, j, j, Math.floor(q / 4) * 70 + (ty === 'a' ? 50 : 0), ((q % 4) - 1.5) * 48); });
  for (let i = 0, j = L.length, z = 0; i < nd; i++) drumSet().forEach((ty, k, D) => put(ty, j++, i, (Math.ceil(L.length / gn / 4) + Math.floor(i / gn)) * 70, (k - (D.length - 1) / 2) * 46, ty === 'z' && ++z > own ? 0 : 1));   // 떼에서 옮겨 온 돌게의 경험치는 떼가 이미 나눠 준다
  if (DARKM) dkLine(s, n0); planMob(s, w, add); if (sweep) return 4;
  return L.includes('Y') ? 3 : L.some(t => 'BDQkw56789'.includes(t)) ? 2 : L.includes('e') ? 1 : 0;
}
// 특수 공격: 바닥 예고(zone)를 깔고 그동안 제자리. 기절시키면 취소된다
function monSpecial(s, m, dp, p) {
  const a = dirTo(m, p), z = { id: s.nid++, o: s.mt, x: m.x, y: m.y, dx: a[0], dy: a[1], el: m.el || '', mon: 1, src: m.id };
  if (m.ty === 'c' && dp < 300 && dp > 60) return Object.assign(z, { k: 'line', r: 280, w: 42, t: 0.65, t0: 0.65, dmg: m.dmg * 1.4, dash: 1 });
  if (m.ty === 'y' && dp < 380 && dp > 70) return Object.assign(z, { k: 'line', r: 340, w: 32, t: 0.9, t0: 0.9, dmg: m.dmg * 1.6, dash: 1, rest: 1 });
  if (m.ty === 'D' && dp < 420 && !(m.gnd > 0)) return Object.assign(z, { k: 'line', r: 440, w: 71, t: 1.2, t0: 1.2, dmg: m.dmg * 2, tire: MT.D.tire });
  if (m.ty === 'e' && dp < 105) return Object.assign(z, { k: 'quake', r: 90, t: 0.8, t0: 0.8, dmg: m.dmg * 1.6 });
  if (m.ty === 'B' && dp < 150) return Object.assign(z, { k: 'quake', r: 120, t: 1.0, t0: 1.0, dmg: m.dmg * 2 });
  if (m.ty === 'B' && dp < 480) return Object.assign(z, { k: 'line', r: 460, w: 68, t: 0.9, t0: 0.9, dmg: m.dmg * 1.6 });
  return null;
}
const nearHero = (s, m) => { if (!s.co) return 0; let b = -1, d = 1e9; s.p.forEach((p, i) => { if (!(p.hp > 0) || p.hide > 0) return; const v = dist(m, p); if (v < d) { d = v; b = i; } }); return Math.max(0, b); };   // 몬스터가 노릴 영웅: 가장 가까운 쪽
// 보스가 노릴 영웅 (2026-12-24 사용자: 모든 보스가 번갈아 노린다): 같은 공격을 덜 받은 영웅부터, 같으면 덜 노린 영웅, 그다음 가까운 영웅
function turnOf(s, m, L, k) {
  if (!L.length) return undefined; const T = m.tk || (m.tk = {}), A = T.all || (T.all = []), K = T[k] || (T[k] = []), I = p => s.p.indexOf(p), v = (Q, p) => Q[I(p)] || 0;
  const p = L.slice().sort((a, b) => v(K, a) - v(K, b) || v(A, a) - v(A, b) || dist(m, a) - dist(m, b))[0]; A[I(p)] = K[I(p)] = m.tc = (m.tc || 0) + 1; return p;
}
// 웨이브 보스가 지금 쫓는 영웅. hold = 공격하는 중이라 안 바꿈, m.tn = 바꿀 차례, near 안에 있는 영웅부터 (멀리 있는 영웅만 기다리지 않게)
function bossTg(s, m, hold, near, far) {
  const al = s.p.filter((p, j) => j < heroN(s) && p.hp > 0 && !(p.hide > 0)); if (al.length < 2) return al[0];
  const cur = al.includes(s.p[m.tj]) ? s.p[m.tj] : null; if (cur && hold) return cur; const N = al.filter(p => dist(m, p) <= near);
  if (cur && !m.tn && (N.includes(cur) || (!N.length && dist(m, cur) <= far))) return cur;
  const L = N.length ? N : al.filter(p => dist(m, p) <= far); if (!L.length) return al.sort((a, b) => dist(m, a) - dist(m, b))[0];
  const p = turnOf(s, m, L, 'all'); m.tj = s.p.indexOf(p); m.tn = 0; return p;
}
function bossPi(s, m) {   // 늑대 대장·성채골렘: 줄 충격파를 쓰거나 세 번 때리면 다음 영웅으로 (제자리 기술은 차례를 안 넘긴다)
  if (!s.co) return 0; const T = MT[m.ty]; if (m.tw && !(m.wind > 0) && !(m.rest > 0)) { m.tw = 0; m.tb = 0; m.tn = 1; }
  const p = bossTg(s, m, m.wind > 0, T.aggro, Math.max(T.aggro, 480)); return p ? s.p.indexOf(p) : nearHero(s, m);
}
function stepMonsters(s, ev) {
  const live = s.m.filter(m => m.hp > 0);
  for (const m of live) {
    if (m.hp <= 0 || m.tm !== s.mt) continue;   // 몬스터만 (내 소환수는 stepSummons)
    const tp = s.rf ? rfTp(s, m) : s.t[0], T = MT[m.ty], pi = 'eB'.includes(m.ty) ? bossPi(s, m) : nearHero(s, m), p = s.p[pi];
    if (m.burn > 0) { m.burn -= DT; hurtMinion(s, m, m.burnD * VS_MINION * DT, m.burnBy, ev); if (m.hp <= 0) continue; }
    { const pd = dotTick(m); if (pd) { hurtMinion(s, m, pd * VS_MINION, m.psnBy, ev); if (m.hp <= 0) continue; } }
    if (m.ty === 'Y') { stepDragon(s, m, tp, ev); continue; }
    if (isCh(m)) { stepChief(s, m, tp, ev); continue; }
    if (isLord(m)) { stepLord(s, m, tp, ev); continue; }
    if (m.ty === 'g' || m.ty === 'n') { stepLordPup(s, m, ev); continue; }
    if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
    if (m.slow > 0) m.slow -= DT;
    if (m.gnd > 0) m.gnd -= DT;
    m.cd -= DT; m.sp -= DT;
    if (m.born > 0) { m.born -= DT; continue; }   // 작은 젤리가 솟는 중
    if (m.stun > 0) { if (m.ty === 'h') { m.hid = 0; m.shw = CF.wave.six.h.hurt; } mskOff(s, m); m.stun -= DT; if (m.wind > 0) { m.wind = 0; s.zn = s.zn.filter(z => z.src !== m.id); ev.push({ k: 'cx', m: 1, x: Math.round(m.x), y: Math.round(m.y) }); } continue; }
    if (m.wind > 0) { m.wind -= DT; continue; }
    if (m.rest > 0) { m.rest -= DT; continue; }   // 벽에 박힌 벌, 지친 용
    if (mskBusy(s, m, p, ev)) continue;
    if (m.ty === 'd') drumAura(s, m, ev, live);
    const v = T.spd * (m.hst > s.time ? CF.msk.e.fast : m.dhs > s.time ? CF.wave.six.d.fast : 1) * (m.slow > 0 ? 1 - m.slowK : 1), alive = p.hp > 0, dp = dist(m, p), bait = baitOf(s, m);
    if (m.ty === 'o') { stepBalloon(s, m, v, tp, ev); continue; }
    if (STEP6[m.ty]) { STEP6[m.ty](s, m, v, tp, ev, live, bait || (alive && !(p.hide > 0) ? p : null)); continue; }
    if (m.ty === 'u' && stepMole(s, m, v, bait || (alive && !(p.hide > 0) && dp <= T.aggro ? p : tp), ev)) continue;
    if (!bait && alive && mskTry(s, m, p, pi, ev)) continue;
    if ((bait || (alive && !(p.hide > 0))) && T.sp && m.sp <= 0) { const z = monSpecial(s, m, bait ? dist(m, bait) : dp, bait || p); if (z) { s.zn.push(z); m.wind = z.t; m.sp = T.sp; if (z.k === 'line') m.tw = 1; continue; } }
    let tgt = null;
    if (alive && !(p.hide > 0) && dp <= (T.aggro || 260)) tgt = p;
    for (const o of live) if (o.summon && o.hp > 0 && o.ty !== 'F') { const d = dist(m, o); if (d <= 200 && d < (tgt ? dist(m, tgt) : 1e9)) tgt = o; }   // 가까운 소환수부터 (하늘의 매는 못 때린다)
    if (bait) tgt = bait;
    if (m.ty === 'q') { const g = tgt || tp, w = angD(Math.atan2(g.y - m.y, g.x - m.x) - m.fa), k = T.turn * DT; m.fa = angD(m.fa + Math.max(-k, Math.min(k, w))); }
    if (tgt) {} else if (tp.hp > 0 && dist(m, tp) <= T.rng + TOWER_R + 40) tgt = { tower: tp, x: tp.x, y: tp.y };
    if (tgt) {
      const reach = T.rng + (tgt === p ? R : tgt.ty ? MT[tgt.ty].r : TOWER_R), d = dist(m, tgt) || 0.01;
      if (m.ty === 'D' && d <= reach) { const k = v * .5 * DT * (m.id % 2 ? 1 : -1); m.x -= (tgt.y - m.y) / d * k; m.y += (tgt.x - m.x) / d * k; }   // 용은 둘레를 돈다
      if (d > reach) { if (m.ty !== 'u') monGo(s, m, tgt, d, v); }
      else if (m.cd <= 0) {
        m.ak ^= 1; m.cd = T.cd;
        if (tgt.tower !== undefined) { hurtTower(s, tp, m.dmg, s.mt, ev, T.rng > 100 ? 0 : m); if (T.rng > 100) ev.push({ k: 'sh', x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(tp.x), ty: Math.round(tp.y), tm: s.mt }); }
        else if (tgt.ty && T.rng <= 100) hurtMinion(s, tgt, m.dmg, -1, ev);
        else if (T.rng > 100) { const a = dirTo(m, tgt), V = 380; s.pr.push({ id: s.nid++, o: s.mt, x: m.x + a[0] * 18, y: m.y + a[1] * 18, vx: a[0] * V, vy: a[1] * V, life: (T.rng + 60) / V, dmg: m.dmg * elMult(m.el, p.el), el: '', r: 9, sk: 'auto', mon: 1 }); }
        else if (luck(s, pi, ev)) {}   // 회피
        else { m.tb = (m.tb || 0) + 1; if (m.tb > 2) m.tw = 1; const n0 = ev.length, hb = p.hp; hurtPlayer(s, pi, m.ty === 'd' ? CF.wave.six.d.hit / CF.num.hp : (m.ty === 'l' ? CF.wave.mob.bite / CF.num.hp : m.dmg) * elMult(m.el, p.el), ev); if (m.ty === 'l') mobBite(p, pi, hb, ev, n0); mskFear(s, m, pi, ev); if (p.shield > 0) hurtMinion(s, m, m.dmg * 0.7 * 0.3 * VS_MINION, pi, ev); const th = auraV(p, 'aThorn'); if (th) hurtMinion(s, m, m.dmg * th * VS_MINION, pi, ev); }   // 방패 막기: 반사
      }
    } else if (m.ty !== 'u') monGo(s, m, tp, dist(m, tp) || 0.01, v);   // 가운데 타워로 걸어간다
    m.x = Math.max(-400, Math.min(W + 400, m.x)); m.y = Math.max(-400, Math.min(H + 400, m.y));
  }
  for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
    const A = live[a], B = live[b]; if ('YQkwgnC'.includes(A.ty) || 'YQkwgnC'.includes(B.ty) || A.dig || B.dig || flies(A) !== flies(B)) continue;   // 하늘과 땅, 땅속은 안 부딪힌다
    const d = dist(A, B) || 0.01, mn = MT[A.ty].r + MT[B.ty].r;
    if (d < mn) { const push = (mn - d) / 2, ux = (A.x - B.x) / d, uy = (A.y - B.y) / d; A.x += ux * push; A.y += uy * push; B.x -= ux * push; B.y -= uy * push; }
  }
}
// ---------- 시안 56: 몬스터 기술 (수치는 CF.msk) ----------
// 예고는 s.zn에 ms: 1로 넣고 여기서만 판정한다. 색: 빨강 = 비켜서기, 파랑 = 묶이거나 느려짐, 청록 = 디스펠, 보라 = 때려서 끊기
// 몬스터 몸 상태: ms 다음 기술까지 · how·brk 울부짖는 중·끊기까지 남은 피해 · arm 돌 갑옷 남은 초 · rl 구르는 길 · belly 뒤집힌 초 · stk 매달린 영웅+1 · org 되돌아올 자리 · hst 빨라짐이 끝나는 때
const PI2 = Math.PI * 2;
const MLN = ['line', 'mBack', 'mRoll', 'mTong', 'mLick', 'cLine'];   // 줄 모양 예고
const mskOn = (s, k) => s.zn.filter(z => z.k === k && !z.done).length;
function mskZ(s, m, k, o) { const z = { id: s.nid++, o: m.tm, k, x: m.x, y: m.y, dx: 0, dy: 1, r: 0, w: 0, el: '', mon: 1, ms: 1, src: m.id, ...o }; z.t0 = z.t; s.zn.push(z); return z; }
function mskIn(z, t, r) {
  if (!MLN.includes(z.k)) return dist(z, t) <= z.r + r;
  const ux = t.x - z.x, uy = t.y - z.y, al = ux * z.dx + uy * z.dy; return al >= -r && al <= z.r + r && Math.abs(-ux * z.dy + uy * z.dx) <= z.w / 2 + r;
}
const PMNO = ['mGoo', 'cInk', 'cFire', 'cWeb', 'mArm', 'mHowl', 'mRoll'];   // 피해가 없거나 남아 있는 것
const mskTs = (s, z, ev) => { if (ev && s.pm && !PMNO.includes(z.k)) pmOut(s, ev, (x, y) => mskIn(z, { x, y }, R)); return mskTs0(s, z); }, mskTs0 = (s, z) => s.p.filter((p, i) => i < heroN(s) && p.hp > 0 && mskIn(z, p, R)).concat(s.m.filter(o => o.summon && o.hp > 0 && o.ty !== 'F' && mskIn(z, o, MT[o.ty].r)));
function mskHit(s, m, t, k, ev) { TEL = 1; try { return mskHit0(s, m, t, k, ev); } finally { TEL = 0; } }
// 회피와 크리티컬 (2026-12-28 사용자): 모든 모드에서 기본 공격에만 있다. 영웅마다 CFG.hero.st의 ev·cr + 웨이브 강화 한 번에 CFG.wave.ba.ev·cr
// 회피 luck = 영웅·소환수·미니언의 기본 공격, 몬스터의 예고 없는 공격, 보스의 앞발과 불덩이. 스킬과 예고 공격은 손으로만 피한다. 크리티컬 crOf = 영웅의 기본 공격이 CFG.hero.crK배 (타워에는 없다). 새 기본 공격을 만들면 때리기 전에 luck을 부른다
const evOf = p => { const S = hSt(p); return S ? (S.ev || 0) + CF.wave.ba.ev * (p.bu[3] || 0) : 0; };
// 크리티컬 확률과 배수 (시안 127): 영웅 + 웨이브 강화 + 숫돌 + 보스전 카드 + 아레나 점수 + 부적, 그리고 맞는 적에 따라 끈질긴 눈·급소 표식. 모두 더해 crMax까지. tag = 맞는 적의 번호(tag46)
// 몸 상태: kn 반드시 터질 남은 번수 · kf 신난 손 남은 초, kfN 쌓은 수 · ey 이어 때리는 적, eyN 쌓은 수, eyT 남은 초 · mq 표식 붙인 적, mqT 남은 초 · amu 붉은 부적 남은 초 · acr 아레나 크리티컬 점수
const crOf = (p, tag) => { const S = hSt(p); let c = (S ? (S.cr || 0) + CF.wave.ba.cr * (p.bu[4] || 0) : 0) + eqV(p, 13) + (p.bc ? CF.boss.stat.cr * (p.bc[4] || 0) : 0) + CF.hero.crAr * (p.acr || 0) + (p.amu > 0 ? CF.wave.item.amu.v : 0) + (p.mf === 1 ? SK.leo.cr : 0);
  if (tag !== undefined) { if (p.eyT > 0 && p.ey === tag) c += SK.pEye.val * p.eyN * psvV(p, 'pEye'); if (p.mqT > 0 && p.mq === tag) c += SK.vital.up; } return Math.min(CF.hero.crMax, c); };
const crM = p => CF.hero.crK + eqV(p, 14) + SK.pBig.val * psvV(p, 'pBig'), crSp = p => (p.kf > 0 ? 1 + SK.zeal.val * p.kfN : 1) * (psvV(p, 'pBig') ? 1 - SK.pBig.slow : 1);   // 배수 · 기본 공격 빠르기
function crHit(s, i, ev, t) {   // 크리티컬이 터진 뒤
  const p = s.p[i], b = psvV(p, 'pBlood'); if (p.kf > 0 && p.kfN < SK.zeal.max) p.kfN++;
  if (b && p.hp > 0 && !(s.time - (p.bdT ?? -9) < SK.pBlood.every)) { p.bdT = s.time; healP(p, p.mhp * SK.pBlood.val * b); ev.push({ k: 'sx', w: 'crb', a: i, x: Math.round(p.x), y: Math.round(p.y) }); }
  ev.push({ k: 'sx', w: 'crx', a: i, b: tag46(s, t), x: Math.round(t.x), y: Math.round(t.y) });
}
function tickCr(s, i, ev) {   // 영웅마다 매 칸
  const p = s.p[i]; if (!(p.kf > 0)) p.kfN = 0; if (!(p.eyT > 0)) p.ey = p.eyN = 0;
  if (p.mqT > 0) { const t = p.mq < 0 ? s.p[-p.mq - 1] : s.m.find(m => m.id === p.mq); if (!t || t.hp <= 0) { p.mqT = p.mq = 0; const x = slotOf(p, 'vital'); if (x) x.cd = 0; ev.push({ k: 'sx', w: 'crk', a: i, x: Math.round(p.x), y: Math.round(p.y) }); } } else p.mq = 0;
}
let CRT = 0;   // CRT: 지금 크리티컬이 맞는 중 (맞은 영웅 번호+1, 몬스터는 -1). 숫자를 크게 띄우는 데만 쓴다
function luck(s, j, ev) {
  const p = s.p[j], k = evOf(p); if (!(k > 0) || p.inv > 0 || p.ctr > 0 || ghostInv(p) || Math.random() >= k) return false;
  if (!(s.time - (p.evT ?? -9) < .4)) { p.evT = s.time; ev.push({ k: 'dg', b: j, pf: 0 }); } return true;
}
function mskHit0(s, m, t, k, ev) {   // true = 맞았다 (묶기·끌기를 이어서 한다)
  if (t.ty) { hurtMinion(s, t, m.dmg * k, -1, ev); return false; }
  const j = s.p.indexOf(t); if (ghostInv(t) || evade(s, j, ev)) return false;
  if (immune(t)) { immuneFx(s, t, ev); return false; }
  hurtPlayer(s, j, m.dmg * k * elMult(m.el, t.el), ev); return t.hp > 0;
}
// 공포 (꼬마박쥐): 잠깐 스킬도 평타도 못 쓰고 박쥐 반대쪽으로 달아난다. 매달린 박쥐는 떨어진다. gap초 안에는 다시 안 걸린다
function mskFear(s, m, j, ev) {
  const C = CF.msk.v, t = s.p[j]; if (m.ty !== 'v' || !t || t.hp <= 0 || t.fear > 0 || s.time < (t.fgap || 0) || immune(t) || ghostInv(t) || Math.random() >= C.fear) return false;
  const a = m.stk ? [-(t.fx || 0), -(t.fy || 0)] : dirTo(m, t), T = C.fT; t.fear = T; t.fgap = s.time + C.fT + C.gap; t.fa = r2(Math.atan2(a[1], a[0])); t.dashT = 0; t.pend = null;
  for (const o of s.m) if (o.stk === j + 1) { o.stk = 0; o.ms = C.cd; o.rest = .6; }
  ev.push({ k: 'sx', w: 'mFear', b: j, x: Math.round(t.x), y: Math.round(t.y) }); return true;
}
const mskSlow = (t, k, T) => { if (!(t.slow > 0) || t.slowK < k) t.slowK = k; t.slow = Math.max(t.slow || 0, T); };
function mskOff(s, m) { if (m.rl || m.stk || m.how || m.org) { m.rl = null; m.stk = 0; m.how = 0; m.org = null; s.zn = s.zn.filter(z => !(z.ms && z.src === m.id)); } }   // 기절하면 하던 기술이 끊긴다
// 손님에게 보내는 몸 상태: 돌 갑옷 초 · 뒤집힌 초 · 끊기 막대 % · 매달린 영웅 · 구르는 중 · 빨라짐 · 묶음(1 숨음, 2 땅속, 4 땅에 내려앉음, 8 북소리로 빨라짐)
function packMsk(s, m) { const a = [Math.ceil(m.arm || 0), r1(m.belly || 0), m.how ? Math.max(1, Math.round(m.brk / m.brk0 * 100)) : 0, m.stk || 0, m.rl ? 1 : 0, m.hst > s.time ? 1 : 0, (m.hid ? 1 : 0) | (m.dig ? 2 : 0) | (m.gnd > 0 ? 4 : 0) | (m.dhs > s.time ? 8 : 0) | (m.tw2 ? 16 : 0)]; if (m.la) a.push(LACT.indexOf(m.la) | ((m.tj | 0) << 5), m.la === 'tow' ? Math.max(1, Math.round(m.lbk / m.lb0 * 100)) : isCh(m) ? Math.round((m.fa || 0) * 50) : 0); if (m.c) a.push(Math.max(0, Math.round((m.la === 'hide' ? m.c.h : m.c.t) * 10))); return a.some(x => x) ? a : 0; }
const unpackMsk = (s, a) => a ? { arm: a[0], belly: a[1], how: a[2] ? 1 : 0, brk: a[2], brk0: 100, stk: a[3], rl: a[4], hst: a[5] ? s.time + 9 : 0, hid: a[6] & 1, dig: a[6] & 2 ? 1 : 0, gnd: a[6] & 4 ? 1 : 0, dhs: a[6] & 8 ? s.time + 9 : 0, tw2: a[6] & 16 ? 1 : 0, ...(a[7] ? { la: LACT[a[7] & 31], tj: a[7] >> 5, lbk: a[8], lb0: 100, ...((a[7] & 31) > 11 ? { fa: a[8] / 50 } : {}), tired: (a[7] & 31) === 1 ? 1 : 0, ...(a.length > 9 ? { c: { t: a[9] / 10, h: a[9] / 10 } } : {}) } : {}) } : {};
function mskTry(s, m, p, pi, ev) {   // 기술을 시작하면 true
  const C = CF.msk[m.ty]; if (!C || !(p.hp > 0) || p.hide > 0) return false;
  if (m.ms === undefined) m.ms = C.first * (.7 + (m.id * 37 % 10) / 16);
  if ((m.ms -= DT / CF.msk.every) > 0) return false;
  const d = dist(m, p), a = dirTo(m, p), sx = (w, o) => ev.push({ k: 'sx', w, b: m.id, x: Math.round(m.x), y: Math.round(m.y), ...o }); if (d > C.rng) return false;
  const go = w => { m.ms = C.cd; m.wind = w; return true; };
  switch (m.ty) {
    case 'z': if (mskOn(s, 'mBite') >= C.max) return false; mskZ(s, m, 'mBite', { x: p.x, y: p.y, r: C.r, t: C.t }); return go(C.t);
    case 'a': { const l = Math.hypot(p.fx, p.fy) || 1; if (mskOn(s, 'mRain') >= C.n * 2) return false; for (let i = 0; i < C.n; i++) mskZ(s, m, 'mRain', { x: p.x + p.fx / l * C.gap * i, y: p.y + p.fy / l * C.gap * i, r: C.r, t: C.t + C.dt * i }); return go(C.t); }
    case 'v': if (mskOn(s, 'mLatch') + s.m.filter(o => o.stk).length >= C.max) return false; mskZ(s, m, 'mLatch', { x: p.x, y: p.y, r: C.r, t: C.t }); return go(C.t);
    case 'q': {
      const L = Math.round(Math.max(90, Math.min(190, d / (1.5 * Math.cos(C.a))))), P = [{ x: m.x, y: m.y }], b = Math.atan2(a[1], a[0]), sd = m.id % 2 ? 1 : -1; let t = C.t;
      for (let i = 0; i < 3; i++) { const g = b + (i % 2 ? -1 : 1) * sd * C.a, q = P[i], dx = Math.cos(g), dy = Math.sin(g); t += L / C.v; mskZ(s, m, 'mRoll', { x: q.x, y: q.y, dx, dy, r: L, w: C.w, t }); P.push({ x: q.x + dx * L, y: q.y + dy * L }); }
      m.nx = P; return go(C.t);
    }
    case 'e': if (s.m.filter(o => o.hp > 0 && o.call === m.id).length) return false; mskZ(s, m, 'mHowl', { r: C.r, t: C.t }); m.how = 1; m.brk = m.brk0 = m.mhp * C.brk; return go(C.t);
    case 'B': if (m.arm > 0) return false; mskZ(s, m, 'mArm', { r: 70, t: C.t }); return go(C.t);
    case 'j': if (mskOn(s, 'mHop') >= C.max) return false; mskZ(s, m, 'mHop', { x: p.x, y: p.y, r: C.r, t: C.t }); m.hx0 = m.x; m.hy0 = m.y; return go(C.t);
    case 'K': mskZ(s, m, 'mTong', { dx: a[0], dy: a[1], r: C.len, w: C.w, t: C.t }); return go(C.t + .15);
  }
  return false;
}
function mskBusy(s, m, p, ev) {   // 하던 기술을 잇는 중이면 true
  const C = CF.msk[m.ty]; if (!C) return false;
  if (m.arm > 0) m.arm = Math.max(0, m.arm - DT);
  if (m.belly > 0) { m.belly = Math.max(0, m.belly - DT); return true; }
  if (m.nx) { m.rl = m.nx; m.rs = 0; m.nx = null; m.rh = []; }
  if (m.rl) {   // 방패거북: 그려 둔 길을 따라 구른다. 끝나면 뒤집힌다
    const b = m.rl[m.rs + 1], d = dist(m, b), k = C.v * DT;
    if (d <= k) { m.x = b.x; m.y = b.y; if (++m.rs >= m.rl.length - 1) { m.rl = null; m.belly = C.belly; ev.push({ k: 'sx', w: 'mFlip', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }
    else { m.x += (b.x - m.x) / d * k; m.y += (b.y - m.y) / d * k; }
    pmOut(s, ev, (x, y) => Math.hypot(x - m.x, y - m.y) <= C.w / 2 + R, s.p.map((p, j) => j).filter(j => !m.rh.includes(j)));
    for (const [i, t] of s.p.entries()) if (i < heroN(s) && t.hp > 0 && !m.rh.includes(i) && dist(m, t) <= C.w / 2 + R) { m.rh.push(i); mskHit(s, m, t, C.d, ev); }
    return true;
  }
  if (m.stk) {   // 꼬마박쥐: 매달려서 피를 빤다. 이동 스킬을 쓰면 떨어진다
    const t = s.p[m.stk - 1], off = !t || t.hp <= 0 || t.dashT > 0 || t.inv > 0 || (t.tp || 0) !== m.stp || (m.stT -= DT) <= 0;
    if (off) { const shook = t && t.hp > 0 && m.stT > 0; m.stk = 0; m.ms = C.cd; if (shook) m.stun = C.dizzy; else m.rest = .6; ev.push({ k: 'sx', w: 'mShake', b: m.id, n: shook ? 1 : 0, x: Math.round(m.x), y: Math.round(m.y) }); return true; }
    const g = m.id * 2.4; m.x = t.x + Math.cos(g) * 14; m.y = t.y + Math.sin(g) * 14; mskSlow(t, C.slow, .2);
    if ((m.stK -= DT) <= 0) { m.stK = C.tick; m.ak ^= 1; hurtPlayer(s, m.stk - 1, m.dmg * C.d, ev); m.hp = Math.min(m.mhp, m.hp + m.dmg * C.d); mskFear(s, m, m.stk - 1, ev); }
    return true;
  }
  if (m.org && !(m.kt > 0)) {   // 돌격병: 왔던 길로 한 번 더
    const o = m.org; m.org = null; const d = Math.max(60, dist(m, o)), a = dirTo(m, o); mskZ(s, m, 'mBack', { dx: a[0], dy: a[1], r: d, w: C.w, t: C.t }); m.wind = C.t; return true;
  }
  return !!m.org;
}
function stepMsk(s, ev) {
  if (s.tr && s.tr.length) stepTrail(s);
  for (const z of s.zn) {
    if (!z.ms || z.done) continue;
    if (z.lo) { if (z.k === 'wPad') lordPad(s, z, ev); else if (!s.m.some(o => o.id === z.src && o.hp > 0)) z.done = 1; else if (z.k === 'lFan' && (z.t -= DT) <= 0) z.done = 1; continue; }
    if (z.k === 'mRock' || z.k === 'mLick') { zone6(s, z, ev); continue; }
    if (z.ch) { chiefZone(s, z, ev); continue; }
    const C0 = CF.msk, m = z.src ? s.m.find(o => o.id === z.src && o.hp > 0) : null;
    if (z.k === 'mGoo') { z.t -= DT; if (z.t <= 0) z.done = 1; else for (const t of mskTs(s, z)) if (!ghostInv(t)) mskSlow(t, C0.j.slow, .25); continue; }
    if (!m) { z.done = 1; continue; }
    const C = C0[m.ty]; z.t -= DT;
    if (z.k === 'mHop' && z.t < C.air) { const k = Math.max(0, 1 - z.t / C.air); m.x = m.hx0 + (z.x - m.hx0) * k; m.y = m.hy0 + (z.y - m.hy0) * k; }
    if (z.t > 0 || s.over) continue; z.done = 1;
    const sx = (w, o) => ev.push({ k: 'sx', w, b: m.id, x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r, ...o }), ts = z.k === 'mRoll' ? [] : mskTs(s, z, ev);
    switch (z.k) {
      case 'mBite': { let n = 0; m.ak ^= 1; for (const t of ts) if (mskHit(s, m, t, C.d, ev)) { t.root = Math.max(t.root || 0, C.root); t.dashT = 0; n = 1; } if (!n) m.rest = C.rest; sx('mBite', { n }); break; }
      case 'mRain': for (const t of ts) mskHit(s, m, t, C.d, ev); sx('mRain'); break;
      case 'mBack': for (const t of ts) mskHit(s, m, t, C.d, ev); m.kx = z.dx * z.r / .18; m.ky = z.dy * z.r / .18; m.kt = .18; m.rest = C.rest + .18; sx('mBack'); break;
      case 'mLatch': { const t = ts.find(t => !t.ty); m.x = z.x; m.y = z.y; if (t && mskHit(s, m, t, C.d, ev)) { m.stk = s.p.indexOf(t) + 1; m.stT = C.on; m.stK = C.tick; m.stp = t.tp || 0; } else m.rest = C.rest; sx('mLatch', { n: m.stk ? 1 : 0 }); break; }
      case 'mHowl': { m.how = 0; for (let i = 0; i < C.call; i++) { const a = i * PI2 / C.call + m.id, T = MT.W; s.m.push({ id: s.nid++, tm: m.tm, ty: 'W', call: m.id, x: m.x + Math.cos(a) * 60, y: m.y + Math.sin(a) * 60, hp: m.mhp * C.whp, mhp: m.mhp * C.whp, dmg: m.dmg * C.wd, exp: 0, cd: .6, sp: 0, wind: 0, rest: .3, gnd: 0, el: '', slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 }); } for (const o of s.m) if (o.tm === m.tm && !o.summon && dist(o, m) <= C.r + 60) o.hst = s.time + C.hst; sx('mHowl'); break; }
      case 'mArm': m.arm = C.on; sx('mArm'); break;
      case 'mHop': m.x = z.x; m.y = z.y; m.ak ^= 1; for (const t of ts) mskHit(s, m, t, C.d, ev); mskZ(s, m, 'mGoo', { src: 0, x: z.x, y: z.y, r: z.r, t: C.goo }); m.rest = C.rest; sx('mHop'); break;
      case 'mTong': { let n = 0; for (const t of ts) if (mskHit(s, m, t, C.d, ev)) { const d = dist(m, t), l = Math.max(0, d - C.near); t.dashT = 0; t.kx = -z.dx * l / .25; t.ky = -z.dy * l / .25; t.kt = .25; t.root = Math.max(t.root || 0, .4); n = 1; }
        sx('mTong', { n, len: Math.round(n ? Math.min(z.r, dist(m, ts.find(t => !t.ty) || z)) : z.r) }); if (n) { mskZ(s, m, 'mSlam', { r: C.r, t: C.t2 }); m.wind = C.t2; } else m.rest = C.rest; break; }
      case 'mSlam': m.ak ^= 1; for (const t of ts) mskHit(s, m, t, C.d2, ev); m.rest = .5; sx('mSlam'); break;
      case 'mRoll': break;
    }
  }
}
// ---------- 시안 75·76: 북치는 게 d · 갈라지는 젤리 J(작은 것 i) · 치유 해파리 f · 끈끈이 달팽이 s · 투석 두꺼비 t · 숨는 카멜레온 h ----------
// 수치는 CF.wave.six, 화면은 fx76.js. 몸 상태: dhs 북소리가 끝나는 때 · born 솟는 중 · hid 숨음 · shw 보이는 남은 초
// 달팽이 길은 s.tr(점 목록)로만 판정한다. 손님 화면은 달팽이가 지나간 자리로 똑같이 그려서 따로 보내지 않는다
const sx6 = (m, w, ev, o) => ev.push({ k: 'sx', w, b: m.id, x: Math.round(m.x), y: Math.round(m.y), ...o });
const to6 = (s, m, t, stop, v) => { const d = dist(m, t) || .01; if (d <= stop) return true; monGo(s, m, t, d, v); return false; };   // true = 다 왔다
function hitTw6(s, m, tp, v, ev) {   // 타워로 걸어가 때린다
  if (!to6(s, m, tp, TOWER_R + MT[m.ty].rng, v) || m.cd > 0) return false; m.cd = MT[m.ty].cd; m.ak ^= 1; hurtTower(s, tp, m.dmg, s.mt, ev, MT[m.ty].rng > 100 ? 0 : m); return true;
}
// 북치는 게: 걷고 싸우는 것은 돌게와 같다(stepMonsters). 북소리 오라로 둘레의 몬스터가 모두 빨라지고(소환수는 빼고), 저도 같이 빨라져 함께 간다
function drumAura(s, m, ev, live) {
  const C = CF.wave.six.d; if ((m.bt = (m.bt === undefined ? C.every / 2 : m.bt) - DT) > 0) return; m.bt = C.every; m.dhs = s.time + C.on; let n = 0;
  for (const o of live) if (o !== m && o.hp > 0 && o.tm === m.tm && !o.summon && dist(o, m) <= C.r + MT[o.ty].r) { o.dhs = s.time + C.on; n++; }
  if (n) { m.ak ^= 1; sx6(m, 'dBeat', ev, { r: C.r }); }
}
const STEP6 = {
  f(s, m, v, tp, ev, live) {
    const C = CF.wave.six.f, L = live.filter(o => o !== m && o.hp > 0 && o.tm === m.tm && !o.summon && o.ty !== 'Y' && !(o.born > 0));
    let t = null, k = .97; for (const o of L) if (o.hp / o.mhp < k && dist(o, m) <= C.see) { k = o.hp / o.mhp; t = o; }
    if (!t) { let b = 1e9; for (const o of L) if (o.ty !== 'f' && dist(o, m) < b) { b = dist(o, m); t = o; } return void to6(s, m, t || tp, t ? 80 : TOWER_RANGE * .6, v); }
    to6(s, m, t, C.rng * .6, v); if (m.cd > 0 || dist(m, t) > C.rng) return;
    m.cd = C.every; m.ak ^= 1; t.hp = Math.min(t.mhp, t.hp + m.mhp * C.k); sx6(m, 'fHeal', ev, { t: t.id });
  },
  s(s, m, v, tp, ev) {
    const C = CF.wave.six.s; hitTw6(s, m, tp, v, ev);
    if (m.tx === undefined || Math.hypot(m.x - m.tx, m.y - m.tz) >= C.step) { m.tx = m.x; m.tz = m.y; s.tr = (s.tr || []).slice(1 - C.max); s.tr.push({ x: m.x, y: m.y, e: s.time + C.on }); }
  },
  t(s, m, v, tp, ev) {
    const C = CF.wave.six.t; if (!to6(s, m, tp, MT.t.rng, v) || m.cd > 0 || tp.hp <= 0) return; m.cd = MT.t.cd; m.wind = C.puff;
    mskZ(s, m, 'mRock', { x: tp.x, y: tp.y, dx: m.x - tp.x, dy: m.y - tp.y, r: C.r, t: C.puff + C.air, by: { ty: 't', dmg: m.dmg, el: m.el } });   // dx·dy = 두꺼비 자리(타워에서 잰 거리)
  },
  h(s, m, v, tp, ev, live, foe) {
    const C = CF.wave.six.h; if ((m.shw = (m.shw || 0) - DT) <= 0) m.hid = 1; const show = () => { if (m.hid) sx6(m, 'hShow', ev); m.hid = 0; m.shw = C.show; };
    if (!foe || dist(m, foe) > MT.h.aggro) { if (hitTw6(s, m, tp, v, ev)) show(); return; }
    if (!to6(s, m, foe, MT.h.rng, v) || m.cd > 0) return; const a = dirTo(m, foe);
    show(); m.shw += C.t; m.cd = MT.h.cd; m.wind = C.t; mskZ(s, m, 'mLick', { dx: a[0], dy: a[1], r: C.len, w: C.w, t: C.t });
  }
};
function splitJelly(s, m, ev) {
  const C = CF.wave.six.J, k = m.mhp * C.hp; sx6(m, 'jPop', ev);
  for (let i = 0; i < C.n; i++) { const a = m.id * 1.7 + i * PI2 / C.n; s.m.push({ id: s.nid++, tm: m.tm, ty: 'i', x: m.x + Math.cos(a) * 28, y: m.y + Math.sin(a) * 28, hp: k, mhp: k, dmg: m.dmg * C.d, exp: Math.max(1, Math.round(m.exp * C.exp)), born: C.born, cd: .6, sp: 0, wind: 0, dig: 0, fa: 0, big: 0, rest: 0, gnd: 0, el: m.el, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 }); }
}
function stepTrail(s) {   // 끈끈이 길: 밟으면 느려진다
  const C = CF.wave.six.s; s.tr = s.tr.filter(q => q.e > s.time);
  for (const t of s.p.filter((p, i) => i < heroN(s) && p.hp > 0).concat(s.m.filter(o => o.summon && o.hp > 0 && o.ty !== 'F'))) if (!ghostInv(t) && s.tr.some(q => dist(q, t) <= C.w + (t.ty ? MT[t.ty].r : R) * .6)) mskSlow(t, C.slow, .25);
}
function zone6(s, z, ev) {
  const m = z.src ? s.m.find(o => o.id === z.src && o.hp > 0) : null; if (z.src && !m) { z.done = 1; return; } z.t -= DT;
  if (z.k === 'mRock') {
    if (z.src && z.t <= CF.wave.six.t.air) { m.ak ^= 1; z.src = 0; }   // 뱉은 뒤에는 두꺼비가 쓰러져도 날아간다
    if (z.t > 0 || s.over) return; z.done = 1; const tp = s.t[0]; hurtTower(s, tp, z.by.dmg, z.o, ev); for (const t of mskTs(s, z, ev)) mskHit(s, z.by, t, .6, ev); ev.push({ k: 'sx', w: 'mRock', x: Math.round(z.x), y: Math.round(z.y), r: z.r }); return;
  }
  if (z.t > 0 || s.over) return; z.done = 1; m.ak ^= 1; let n = 0; for (const t of mskTs(s, z, ev)) if (mskHit(s, m, t, 1, ev)) n = 1;
  sx6(m, 'mLick', ev, { dx: r2(z.dx), dy: r2(z.dy), len: z.r, n });
}
function mskHurt(s, m, d, by, ev) {   // hurtMinion에서: 갑옷·뒤집힘·끊기
  if (m.arm > 0) { d *= CF.msk.B.k; if (by >= 0 && !(m.bk > s.time)) { m.bk = s.time + .3; ev.push({ k: 'sx', w: 'mClang', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }
  if (m.belly > 0) d *= CF.msk.q.k;
  if (m.how && (m.brk -= d) <= 0) { m.how = 0; m.wind = 0; m.stun = Math.max(m.stun || 0, CF.msk.e.dizzy); s.zn.forEach(z => { if (z.ms && z.src === m.id) z.done = 1; }); ev.push({ k: 'sx', w: 'mCut', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); }
  return d;
}
function mskStrip(s, q, dx, dy, len, w, ev) {   // 디스펠이 골렘의 돌 갑옷을 벗긴다
  for (const m of s.m) if (m.arm > 0 && m.hp > 0) { const x = m.x - q.x, y = m.y - q.y, al = x * dx + y * dy, sd = Math.abs(x * dy - y * dx); if (Math.hypot(Math.max(0, -al, al - len), Math.max(0, sd - w / 2)) <= MT[m.ty].r + 6) { m.arm = 0; ev.push({ k: 'sx', w: 'mStrip', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }
}

// ---------- 시안 78: 웨이브 우두머리 셋 (여왕벌 Q · 땅굴 왕 k · 거미 여왕 w) ----------
// 수치는 CF.wave.lord, 화면은 fx78.js. 딸린 것: g 땅굴 구멍 · n 거미 알 · x 새끼 거미
// m.la 지금 하는 일(LACT) · lt 그 남은 초 · tired 지침 남은 초 · nx 다음 공격까지 · rep 한 번 더 · lw 공격마다 마지막으로 쓴 때 · lbk 끊기까지 남은 피해
// 큰 용처럼 기절·밀치기·끌기가 안 통한다. 예고는 s.zn에 ms: 1, lo: 1로 넣고 여기서만 판정한다
const LACT = ['', 'tired', 'sky', 'fan', 'call', 'under', 'hole', 'dive', 'tow', 'web', 'egg', 'thr', 'roar', 'attack', 'skill1', 'skill2', 'sleep', 'fly', 'perch', 'hide', 'down', 'stun', 'special', 'claw', 'spit', 'gaze', 'spray'], LORDS = 'Qkw1234567890αβγλ';
const isLord = m => LORDS.includes(m.ty), lordSx = (m, w, ev, o) => ev.push({ k: 'sx', w, b: m.id, x: Math.round(m.x), y: Math.round(m.y), ...o });
const lordZ = (s, m, k, o) => mskZ(s, m, k, { lo: 1, ...o });
const lordPup = (s, m, ty, x, y, hp, dmg, o) => { const q = { id: s.nid++, tm: m.tm, ty, x: Math.max(60, Math.min(W - 60, x)), y: Math.max(LANE_T + 30, Math.min(LANE_B - 30, y)), hp, mhp: hp, dmg, exp: 0, call: m.id, cd: .6, sp: 0, wind: 0, dig: 0, fa: 0, big: 0, rest: 0, gnd: 0, el: '', slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0, ...o }; s.m.push(q); return q; };
const lordShot = (s, m, a, v, dmg, life, r = 9, sd = 71) => s.pr.push({ id: s.nid++, o: s.mt, x: m.x + Math.cos(a) * 26, y: m.y + Math.sin(a) * 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, dmg, el: '', r, sk: 'auto', mon: 1, shard: sd });
function lordTired(s, m, ev) { s.zn = s.zn.filter(z => !(z.lo && z.src === m.id)); m.dig = 0; m.th = null; m.rep = 0; m.la = 'tired'; m.tn = 1; m.tired = CF.wave.lord[m.ty].tired; m.nx = 1; lordSx(m, 'lTired', ev); }
function lordHurt(s, m, d, ev) {
  if (m.la === 'sleep') chiefWake(s, m, ev);   // hurtMinion에서: 지친 동안 더 아프고, 타워를 파는 땅굴 왕은 맞다 보면 뽑혀 나온다
  if (m.tired > 0) return d * CF.wave.lord.tiredK;
  if (m.la === 'tow' && (m.lbk -= d) <= 0) { lordTired(s, m, ev); lordSx(m, 'kPull', ev); }
  return d;
}
function lordPick(s, m, L) {   // 덜 쓴 공격부터, 같은 것을 이어 쓰지 않는다
  const k = L.filter(x => x !== m.last).map(x => [(m.ln[x] || 0) + Math.random() * 1.5, x]).sort((a, b) => a[0] - b[0])[0][1]; m.last = k; m.ln[k] = (m.ln[k] || 0) + 1; m.lw[k] = s.time; return k;
}
function lordWho(s, m, k, R, n) {   // 공격 k를 덜 받은 영웅부터 (닿는 거리 R 안에서)
  const L = s.p.filter((p, j) => j < heroN(s) && p.hp > 0 && !(p.hide > 0) && dist(m, p) <= R); if (L.length < 2) return n;
  const p = turnOf(s, m, L, k); m.tj = s.p.indexOf(p); return p;
}
function lordGo(m, t, v, stop) { const d = dist(m, t); if (d <= stop + .5) return true; const k = Math.min(d - stop, v * DT); m.x += (t.x - m.x) / d * k; m.y += (t.y - m.y) / d * k; return false; }
function lordBite(s, m, n, tp, v, reach, ev) {   // 가까운 영웅에게 걸어가 때리고, 멀면 타워로
  const T = MT[m.ty], h = n && dist(m, n) <= T.aggro, t = h ? n : tp, r = h ? reach + R : TOWER_R + T.r + 14;
  if (!lordGo(m, t, v, r - 4) || m.cd > 0) return; m.cd = T.cd; m.ak ^= 1;
  if (h) { const j = s.p.indexOf(n); if (!luck(s, j, ev)) hurtPlayer(s, j, m.dmg * elMult(m.el, n.el), ev); } else hurtTower(s, tp, m.dmg, s.mt, ev, m);
}
const LORD = {
  Q(s, m, n, tp, v, ev, half) {   // 여왕벌: 빗나간 급강하 = 땅에 박힘
    const C = CF.wave.lord.Q;
    if (m.la === 'sky') {
      const z = s.zn.find(z => z.src === m.id && z.k === 'lDive' && !z.done); if (!z) { m.la = ''; return; }
      z.t -= DT; if (z.t > C.dive.lock && n) { z.x = n.x; z.y = n.y; } m.x = z.x; m.y = z.y; if (z.t > 0) return;
      z.done = 1; m.la = ''; m.ak ^= 1; let hit = 0; for (const t of mskTs(s, z, ev)) if (mskHit(s, m, t, C.dive.d, ev)) hit = 1;
      lordSx(m, 'lDive', ev, { r: z.r, n: hit });
      if (m.rep-- > 0 && n) { n = lordWho(s, m, 'dive', 600, n); m.la = 'sky'; lordZ(s, m, 'lDive', { x: n.x, y: n.y, r: C.dive.r, t: C.dive.t * .72 }); return; }
      m.rep = 0; if (!hit) lordTired(s, m, ev); return;
    }
    if (m.la === 'fan') {
      m.lt -= DT; const F = C.fan, f = m.fv || 0;
      if (m.lt <= -f * F.wave) { const N = F.n - (f % 2), g = F.a / (F.n - 1); for (let i = 0; i < N; i++) lordShot(s, m, m.fa + (i - (N - 1) / 2) * g, F.v, m.dmg * F.d, (F.r - 26) / F.v, 8), s.pr[s.pr.length - 1].tel = 1; m.ak ^= 1; lordSx(m, 'lFan', ev); if ((m.fv = f + 1) >= (half ? 3 : 2)) { m.la = ''; m.fv = 0; } }
      return;
    }
    if (m.la === 'call') { if ((m.lt -= DT) <= 0) m.la = ''; return; }
    const c = n || tp, a = Math.atan2(m.y - c.y, m.x - c.x) + .5, o = n ? C.orbit : TOWER_R + 90; lordGo(m, { x: c.x + Math.cos(a) * o, y: c.y + Math.sin(a) * o }, v, 0);
    if (m.cd <= 0) { const h = n && dist(m, n) < 330 && ++m.sn % 3, t = h ? n : tp; if (h || dist(m, tp) < 330) { m.cd = MT.Q.cd; m.ak ^= 1; if (h) { const b = dirTo(m, n); lordShot(s, m, Math.atan2(b[1], b[0]), 330, m.dmg, 1.2); } else { hurtTower(s, tp, m.dmg, s.mt, ev); ev.push({ k: 'sh', x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(tp.x), ty: Math.round(tp.y), tm: s.mt }); } } }
    if (m.nx > 0 || !n || dist(m, n) > 380) return;
    const L = ['dive'].concat(dist(m, n) < C.fan.r - 20 ? ['fan'] : [], s.time - (m.lw.call ?? -99) >= C.call.every && s.m.filter(o => o.ty === 'y' && o.hp > 0).length < C.call.max ? ['call'] : []); if (!L.some(x => x !== m.last)) return;   // 독침은 닿을 거리에서만 쏜다
    const k = lordPick(s, m, L); n = lordWho(s, m, k, k === 'fan' ? C.fan.r - 20 : 380, n); const d = dirTo(m, n); m.nx = C.gap * (half ? CF.wave.lord.fast : 1);
    if (k === 'dive') { m.la = 'sky'; m.rep = half ? 1 : 0; lordZ(s, m, 'lDive', { x: n.x, y: n.y, r: C.dive.r, t: C.dive.t }); lordSx(m, 'lUpp', ev); }
    if (k === 'fan') { m.la = 'fan'; m.lt = C.fan.t; m.fv = 0; m.fa = Math.atan2(d[1], d[0]); lordZ(s, m, 'lFan', { dx: d[0], dy: d[1], r: C.fan.r, w: C.fan.n, t: C.fan.t }); lordSx(m, 'lCast', ev); }
    if (k === 'call') {   // 벌 셋이 나란히 서서 하나씩 돌진한다 (쏜살벌의 돌진 규칙 그대로)
      const K = C.call, hk = wvEase(s.wave) * (1 + WAVE_HPK * (s.wave - 1)) * WAVE_HP2 * K.hp; m.la = 'call'; m.lt = K.t; lordSx(m, 'lCall', ev);
      for (let i = 0; i < K.n; i++) { const o = (i - (K.n - 1) / 2) * 62, b = lordPup(s, m, 'y', m.x - d[1] * o, m.y + d[0] * o, MT.y.hp * hk, MT.y.dmg * wvEase(s.wave) * (1 + WAVE_DMGK * (s.wave - 1)), { sp: MT.y.sp + 2 + i }), t = K.t + i * K.dt, e = dirTo(b, n); b.wind = t; b.call = 0;
        s.zn.push({ id: s.nid++, o: s.mt, x: b.x, y: b.y, dx: e[0], dy: e[1], el: '', mon: 1, src: b.id, k: 'line', r: 340, w: 32, t, t0: t, dmg: b.dmg * 1.6, dash: 1, rest: 1 }); }
    }
  },
  k(s, m, n, tp, v, ev, half) {   // 땅굴 왕: 타워 밑을 팔 때 때려서 뽑아내면 뒤집힘
    const C = CF.wave.lord.k, D = C.dig;
    if (m.la === 'under') {
      const z = s.zn.find(z => z.src === m.id && z.k === 'lUp' && !z.done);
      if (!z) { m.dig = 1; m.lt -= DT; const t = n || tp; if (lordGo(m, t, D.v, 6) || m.lt <= 0) lordZ(s, m, 'lUp', { r: D.r, t: D.t }); return; }
      if ((z.t -= DT) > 0) return; z.done = 1; m.dig = 0; m.la = ''; for (const t of mskTs(s, z, ev)) mskHit(s, m, t, D.d, ev);
      const a0 = Math.random() * PI2; for (let i = 0; i < D.n; i++) lordShot(s, m, a0 + i * PI2 / D.n, D.rv, m.dmg * D.rd, 1.1, 11, 72);
      lordSx(m, 'lUp', ev, { r: z.r }); if (m.rep-- > 0) { lordWho(s, m, 'under', 600, n); m.la = 'under'; m.lt = D.max; } else m.rep = 0; return;
    }
    if (m.la === 'hole') {
      if ((m.lt -= DT) > 0) return; m.la = ''; const c = n || tp, b = Math.atan2(c.y - tp.y, c.x - tp.x), N = C.hole.n + (half ? 1 : 0);
      for (let i = 0; i < N; i++) { const a = b + PI2 * (i + .5) / N, q = lordPup(s, m, 'g', c.x + Math.cos(a) * C.hole.r, c.y + Math.sin(a) * C.hole.r, m.mhp * C.hole.hp, m.dmg, { cd: C.hole.first + i * .8 }); lordSx(q, 'kHole', ev); } return;
    }
    if (m.la === 'dive') { m.dig = 1; if (!lordGo(m, tp, D.v * 1.25, TOWER_R + 40)) return; m.dig = 0; m.la = 'tow'; m.lt = C.tow.on; m.lbk = m.lb0 = m.mhp * C.tow.brk; m.cd = C.tow.tick; lordSx(m, 'kTow', ev); return; }
    if (m.la === 'tow') { if (m.cd <= 0) { m.cd = C.tow.tick; m.ak ^= 1; hurtTower(s, tp, m.dmg * C.tow.d, s.mt, ev, m); } if ((m.lt -= DT) <= 0) m.la = ''; return; }
    lordBite(s, m, n, tp, v, 46, ev); if (m.nx > 0 || (!n && dist(m, tp) > 500)) return;
    const k = lordPick(s, m, ['under'].concat(n && !s.m.some(o => o.ty === 'g' && o.hp > 0) && s.time - (m.lw.hole ?? -99) >= C.hole.again ? ['hole'] : [], !s.rf && dist(m, tp) < 620 && s.time - (m.lw.dive ?? -99) >= C.tow.again ? ['dive'] : [], m.last === 'under' ? ['bite'] : [])); m.nx = C.gap * (half ? CF.wave.lord.fast : 1); if (k === 'bite') { m.tn = 1; return; } if (n && k !== 'dive') n = lordWho(s, m, k, 600, n);
    m.la = k; m.lt = k === 'under' ? D.max : k === 'hole' ? .8 : 0; m.rep = k === 'under' && half ? 1 : 0; lordSx(m, k === 'hole' ? 'lCast' : 'kDig', ev);
  },
  w(s, m, n, tp, v, ev, half) {   // 거미 여왕: 알을 모두 깨면 주저앉음
    const C = CF.wave.lord.w, Z = C.web, E = C.egg, H = C.thr;
    if (m.eg && !m.eg.some(id => s.m.some(o => o.id === id && o.hp > 0))) { const ok = !m.egh; m.eg = null; if (ok) { lordTired(s, m, ev); return; } }
    if (m.la === 'web') { let on = 0; for (const z of s.zn) if (z.k === 'wWeb' && z.src === m.id && !z.done) { on = 1; if ((z.t -= DT) > 0) continue; z.done = 1; for (const t of mskTs(s, z, ev)) if (mskHit(s, m, t, Z.d, ev)) { t.root = Math.max(t.root || 0, Z.root); t.dashT = 0; } ev.push({ k: 'sx', w: 'wWeb', x: Math.round(z.x), y: Math.round(z.y), r: z.r }); lordZ(s, m, 'wPad', { src: 0, x: z.x, y: z.y, r: Z.pr, t: Z.pad + 1.2, w: 1 }); } if (!on) m.la = ''; return; }
    if (m.la === 'egg') { if ((m.lt -= DT) > 0) return; m.la = ''; m.eg = []; m.egh = 0; const N = E.n + (half ? 1 : 0), a0 = Math.random() * PI2; for (let i = 0; i < N; i++) { const a = a0 + i * PI2 / N, q = lordPup(s, m, 'n', m.x + Math.cos(a) * E.r, m.y + Math.sin(a) * E.r, m.mhp * E.hp, m.dmg, { cd: E.hatch }); m.eg.push(q.id); lordSx(q, 'wEgg', ev); } return; }
    if (m.la === 'thr') {
      const z = s.zn.find(z => z.k === 'wThr' && z.src === m.id && !z.done), q = m.th, p = q && s.p[q.j]; if (!z || !p) { m.la = ''; return; }
      const d = dist(m, p), off = p.hp <= 0 || p.dashT > 0 || p.inv > 0 || p.hide > 0 || (p.tp || 0) !== q.tp || immune(p) || ghostInv(p) || d >= q.d0 + H.cut;
      if (off) { if (z.t <= pmW(s)) pmGive(s, q.j, ev, immune(p) ? 1 : 0); z.done = 1; m.la = ''; m.th = null; lordSx(p, 'wCut', ev, { b: m.id }); return; }
      z.x = p.x; z.y = p.y; z.r = d; const a = dirTo(p, m); if (d > H.near) { p.x += a[0] * H.pull * DT; p.y += a[1] * H.pull * DT; } mskSlow(p, H.slow, .2);
      if ((z.t -= DT) > 0) return; z.done = 1; m.la = ''; m.th = null; m.ak ^= 1; if (mskHit(s, m, p, H.d, ev)) { const l = Math.max(0, d - H.near); p.dashT = 0; p.kx = a[0] * l / .25; p.ky = a[1] * l / .25; p.kt = .25; p.root = Math.max(p.root || 0, H.root); } lordSx(p, 'wYank', ev, { b: m.id }); return;
    }
    if (n && dist(m, n) < C.keep - 30) { const a = dirTo(n, m); m.x += a[0] * v * .6 * DT; m.y += a[1] * v * .6 * DT; } else if (n && dist(m, n) <= MT.w.aggro) lordGo(m, n, v, C.keep); else lordGo(m, tp, v, TOWER_R + 60);
    if (m.cd <= 0) { const h = n && dist(m, n) < 300, a = h && dirTo(m, n); if (h) { m.cd = MT.w.cd; m.ak ^= 1; lordShot(s, m, Math.atan2(a[1], a[0]), 320, m.dmg, 1.1, 9, 73); } else if (dist(m, tp) < TOWER_R + 90) { m.cd = MT.w.cd; m.ak ^= 1; hurtTower(s, tp, m.dmg, s.mt, ev, m); } }
    if (m.nx > 0 || !n || dist(m, n) > 420) return;
    const k = lordPick(s, m, ['web'].concat(!m.eg && s.time - (m.lw.egg ?? -99) >= E.again && s.m.filter(o => o.ty === 'x' && o.hp > 0).length < 8 ? ['egg'] : [], dist(m, n) <= H.rng && s.time - (m.lw.thr ?? -99) >= H.again ? ['thr'] : [], m.last === 'web' ? ['none'] : [])); m.nx = C.gap * (half ? CF.wave.lord.fast : 1); if (k === 'none') { m.tn = 1; return; } m.la = k; if (k !== 'egg') n = lordWho(s, m, k, k === 'thr' ? H.rng : 420, n);
    if (k === 'web') { const l = Math.hypot(n.fx, n.fy) || 1, ux = n.fx / l, uy = n.fy / l, P = [[0, 0], [ux * Z.gap, uy * Z.gap], [-uy * Z.gap, ux * Z.gap], [uy * Z.gap, -ux * Z.gap]]; for (let i = 0; i < Z.n + (half ? 1 : 0); i++) lordZ(s, m, 'wWeb', { x: n.x + P[i][0], y: n.y + P[i][1], r: Z.r, t: Z.t + Z.dt * i }); lordSx(m, 'lCast', ev); }
    if (k === 'egg') { m.lt = E.t; lordSx(m, 'lCast', ev); }
    if (k === 'thr') { const j = s.p.indexOf(n); m.th = { j, d0: dist(m, n), tp: n.tp || 0 }; lordZ(s, m, 'wThr', { x: n.x, y: n.y, r: dist(m, n), w: j, t: H.t }); lordSx(m, 'wThr', ev); }
  }
};
function stepLord(s, m, tp, ev) {
  const T = MT[m.ty]; if (m.la === undefined) Object.assign(m, { la: '', lt: 0, nx: 1.5, tired: 0, ln: {}, lw: {}, sn: 0, rep: 0, ak: 0 });
  if (m.px !== undefined) { m.x = m.px; m.y = m.py; }   // 밀리거나 끌려가지 않는다
  m.stun = m.kt = m.wind = m.rest = 0; if (m.slow > 0) m.slow -= DT; m.cd -= DT;
  if (m.tired > 0) { if ((m.tired -= DT) <= 0) { m.tired = 0; m.la = ''; } }
  else {
    if (!m.la) m.nx -= DT; const la = m.la, n = bossTg(s, m, !!la, m.ty === 'Q' ? 380 : 420, 620);
    LORD[m.ty](s, m, n, tp, T.spd * (m.dhs > s.time ? CF.wave.six.d.fast : 1) * (m.slow > 0 ? 1 - Math.min(.4, m.slowK) : 1), ev, m.hp <= m.mhp * CF.wave.lord.half); if (la && !m.la) m.tn = 1;
  }
  m.gnd = m.ty === 'Q' && m.tired > 0 ? 1 : 0; m.stun = m.tired; m.x = Math.max(-60, Math.min(W + 60, m.x)); m.y = Math.max(-60, Math.min(H + 60, m.y)); m.px = m.x; m.py = m.y;
}
function stepLordPup(s, m, ev) {   // 구멍과 알: 움직이지 않는다. 우두머리가 쓰러지면 같이 사라진다
  const o = s.m.find(q => q.id === m.call && q.hp > 0); if (m.px !== undefined) { m.x = m.px; m.y = m.py; } m.px = m.x; m.py = m.y; m.stun = m.kt = 0; if (!o) { m.hp = 0; return; } if ((m.cd -= DT) > 0) return;
  const ez = wvEase(s.wave), k = ez * (1 + WAVE_DMGK * (s.wave - 1)), hk = ez * (1 + WAVE_HPK * (s.wave - 1)) * WAVE_HP2;
  if (m.ty === 'g') { const C = CF.wave.lord.k.hole; m.cd = C.every; if (s.m.filter(q => q.ty === 'u' && q.hp > 0).length < C.max) { lordPup(s, m, 'u', m.x, m.y, MT.u.hp * hk * C.mk, MT.u.dmg * k, { dig: 1, call: 0 }); lordSx(m, 'kOut', ev); } return; }
  m.hp = 0; o.egh = 1; lordSx(m, 'wHatch', ev); for (let i = 0; i < CF.wave.lord.w.egg.kids; i++) lordPup(s, o, 'x', m.x + (i ? 16 : -16), m.y + (i ? 8 : -8), MT.x.hp * hk, MT.x.dmg * k, { call: 0 });
}
function lordPad(s, z, ev) {   // 바닥에 남은 거미줄: 처음 밟은 영웅을 묶고 사라진다. 갓 깔린 동안은 안 묶는다
  z.t -= DT; if (z.t <= 0) { z.done = 1; return; } if (z.t0 - z.t < 1.2) return;
  for (const [j, p] of s.p.entries()) { if (j >= heroN(s) || p.hp <= 0 || p.dashT > 0 || p.inv > 0 || ghostInv(p) || dist(p, z) > z.r + R * .5) continue; z.done = 1; if (immune(p)) immuneFx(s, p, ev); else p.root = Math.max(p.root || 0, CF.wave.lord.w.web.root); ev.push({ k: 'sx', w: 'wPad', x: Math.round(z.x), y: Math.round(z.y) }); return; }
}

// ---- 큰 용 (웨이브 30, 시안 54 나 붉은 불용). 수치는 CF.wave.dragon ----
// m.dph 단계(1 하늘 · 2 땅 · 3 분노) · tired 지침 남은 초 · nx 다음 공격까지 · nb 지치기까지 센 큰 공격 · call 부르는 중 · dn 공격마다 쓴 횟수
// 예고는 s.zn에 dr: 1로 넣고 여기서만 판정한다. dLine·dGate는 (x, y)에서 (dx, dy) 쪽 길이 r 폭 w, 나머지는 원. dBall의 w = 노린 영웅 번호
// 기절·밀치기·끌기는 안 통한다. 화면은 dragon.js
// 검은 용 (숨은 결말, 시안 118 가): 타워를 한 번도 안 고치면 불용 대신 나온다. 내리꽂기 대신 눈 감은 밤(dNight 어둠 동안 dEye 돌진 셋), 불바다 대신 밤의 입(dMaw 끌어당기다 터짐 + dStar 별)
const DRK = { line: 'dLine', dive: 'dDive', tail: 'dTail', ball: 'dBall', gate: 'dGate', night: 'dNight', eye: 'dEye', maw: 'dMaw', star: 'dStar' }, DRZ = Object.fromEntries(Object.entries(DRK).map(([a, b]) => [b, a]));
const drLn = z => z.k === 'dLine' || z.k === 'dGate' || z.k === 'dEye', drFly = (z, t) => Math.max(0, Math.min(1, -t / CF.wave.dragon.eye.go));   // drFly: 돌진이 얼마나 지나갔는지 0~1
function drIn(z, x, y, r) {   // dEye는 돌진하는 동안 용의 몸이 지나가는 곳만
  if (z.k === 'dNight') return false; const ux = x - z.x, uy = y - z.y; if (!drLn(z)) return Math.hypot(ux, uy) <= z.r + r;
  if (z.k === 'dEye' && z.t < -CF.wave.dragon.grace) { const f = drFly(z, z.t + CF.wave.dragon.grace) * z.r, al = ux * z.dx + uy * z.dy; if (al < f - 150 || al > f + 40) return false; }
  const al = ux * z.dx + uy * z.dy, pp = Math.abs(-ux * z.dy + uy * z.dx); return al >= -r && al <= z.r + r && pp <= z.w / 2 + r;
}
function drAway(z, p) {   // 봇이 비켜설 방향 (없으면 null)
  if (z.k === 'dBall' || z.t0 - z.t < (z.k === 'dEye' ? .5 : 0.35) || z.t < -CF.wave.dragon[DRZ[z.k]].on || !drIn(z, p.x, p.y, R + 8)) return null;
  const ux = p.x - z.x, uy = p.y - z.y;
  if (drLn(z)) { const sd = -ux * z.dy + uy * z.dx >= 0 ? 1 : -1; return [-z.dy * sd, z.dx * sd]; }
  const d = Math.hypot(ux, uy); return d > 4 ? [ux / d, uy / d] : [1, 0];
}
function drHurt(s, j, pc, ev, ball) { TEL = 1; PML = CF.wave.dragon.grace; try { drHurt0(s, j, pc, ev, ball); } finally { TEL = PML = 0; } }
function drHurt0(s, j, pc, ev, ball) {   // ball: 구르기·무적으로는 못 피한다 (안티·보호막·방패로만)
  const p = s.p[j]; if (p.hp <= 0 || (s.peace && s.peace[s.mt]) || (s.rl && rlWard(s, j, 1, ev))) return;
  if (p.anti > 0) { immuneFx(s, p, ev); return; }
  if (!ball) { hurtPlayer(s, j, p.mhp * pc, ev); return; }
  const inv = p.inv, gh = p.ghost, mg = p.mg; p.inv = p.mg = 0; p.ghost = 0; hurtPlayer(s, j, p.mhp * pc, ev); p.inv = inv; p.ghost = gh; if (p.mf) p.mg = mg;
}
function drCast(s, m, k, up, ev) {
  const D = CF.wave.dragon[k]; let t = up.length < 2 || k === 'ball' || k === 'call' ? pickOf(up) : turnOf(s, m, up, k); m.dn[k] = (m.dn[k] || 0) + 1;
  if (k === 'call') { m.call = D.t; m.cl = s.time; ev.push({ k: 'dr', w: 'call', x: Math.round(m.x), y: Math.round(m.y) }); return; }
  if (k === 'ball') { t = up.slice().sort((a, b) => m.mk[s.p.indexOf(a)] - m.mk[s.p.indexOf(b)])[0]; m.bl = m.mk[s.p.indexOf(t)] = s.time; }
  if (k === 'eye') { m.nb++; m.ea = Math.random() * Math.PI * 2; drPut(s, m, 'night', W / 2, H / 2, { n: 0 }); ev.push({ k: 'dr', w: 'cast', z: ZK.indexOf('dNight'), b: -1 }); return; }
  if (k === 'maw') { m.nb++; m.gt = s.time; drPut(s, m, 'maw', W / 2, H / 2, { n: 0 }); ev.push({ k: 'dr', w: 'cast', z: ZK.indexOf('dMaw'), b: -1 }); return; }
  let [dx, dy] = dirTo(m, t), x = m.x, y = m.y; m.nb++;
  if (k === 'dive' || k === 'ball') { x = t.x; y = t.y; }
  if (k === 'gate') { const g = [0, 1, 2, 3].map(k => gatePt(s, k)).sort((a, b) => dist({ x: a[0], y: a[1] }, t) - dist({ x: b[0], y: b[1] }, t))[0]; [dx, dy] = dirTo({ x: W / 2, y: H / 2 }, { x: g[0], y: g[1] }); x = W / 2 + dx * D.from; y = H / 2 + dy * D.from; m.gt = s.time; }   // 영웅과 가까운 문 쪽 길
  s.zn.push({ id: s.nid++, o: s.mt, src: m.id, dr: 1, k: DRK[k], x, y, dx, dy, r: D.r, w: k === 'ball' ? s.p.indexOf(t) : D.w || 0, t: D.t, t0: D.t, el: 'fire', ht: {} });
  ev.push({ k: 'dr', w: 'cast', z: ZK.indexOf(DRK[k]), b: k === 'ball' ? s.p.indexOf(t) : -1 });
}
const drPut = (s, m, k, x, y, o) => { const D = CF.wave.dragon[k], z = { id: s.nid++, o: s.mt, src: m.id, dr: 1, k: DRK[k], x, y, dx: 0, dy: 1, r: D.r || 0, w: D.w || 0, t: D.t, t0: D.t, el: 'fire', ht: {}, ...o }; s.zn.push(z); return z; };
const drUp = s => s.p.filter((p, j) => j < heroN(s) && p.hp > 0);
// 밤의 입이 끌어당기는 힘: 방장은 매 칸, 손님은 상태를 받을 때 나눠 갖고 stepMove가 쓴다 (손님의 예측이 어긋나지 않게)
function shareMaw(s) { const z = s.rf && s.zn.find(z => z.k === 'dMaw' && z.t > 0 && z.t0 - z.t > CF.wave.dragon.maw.wait), g = z ? { x: z.x, y: z.y } : null; if (g || s.p[0].mw) for (const p of s.p) p.mw = g; }
function drZone(s, m, z, ev) {
  const B = CF.wave.dragon, D = B[DRZ[z.k]], t0 = z.t; z.t -= DT;
  if (z.k === 'dBall' && z.t > 0) { const p = s.p[z.w]; if (p.hp > 0) { z.x = p.x; z.y = p.y; } }
  if (z.k === 'dNight') {   // 어둠: 눈이 다른 곳에서 뜨고, 뜬 쪽에서 돌진한다
    if (z.t <= 0 && z.n < D.n && -z.t >= z.n * D.every) { const p = turnOf(s, m, drUp(s), 'eye'); z.n++; if (p) { m.ea += z.n > 1 ? 1.9 + Math.random() * 2.4 : 0; const x = W / 2 + Math.cos(m.ea) * D.from, y = H / 2 + Math.sin(m.ea) * D.from, a = dirTo({ x, y }, p); drPut(s, m, 'eye', x, y, { dx: a[0], dy: a[1], tg: s.p.indexOf(p) }); m.x = x; m.y = y; } }
    if (z.t < -D.on) z.done = 1; return;
  }
  if (z.k === 'dEye') { const p = s.p[z.tg]; if (z.t0 - z.t < D.aim && p.hp > 0) [z.dx, z.dy] = dirTo(z, p); const f = drFly(z, z.t) * z.r; m.x = z.x + z.dx * f; m.y = z.y + z.dy * f; }   // aim초까지 따라 보고 그 뒤로는 안 바뀐다
  if (z.k === 'dMaw' && z.n < D.at.length && z.t0 - z.t >= D.at[z.n]) { z.n++; const L = drUp(s); for (let i = 0; i < (L.length > 2 ? 2 : 1); i++) { const p = turnOf(s, m, L, 'star'); if (p) drPut(s, m, 'star', p.x, p.y); } }
  if (t0 > 0 && z.t <= 0) ev.push({ k: 'dr', w: 'hit', z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r });
  if (z.t < -Math.max(D.on, B.grace + DT)) { z.done = 1; return; }
  if (z.k === 'dBall') { const p = s.p[z.w]; if (z.t <= 0 && !z.ht.p && p.hp > 0 && (z.t <= -B.grace || p.anti > 0 || p.shield > 0 || p.bar > 0)) { z.ht.p = 1; const h = p.hp; drHurt(s, z.w, D.d, ev, 1); ev.push({ k: 'dr', w: 'ball', b: z.w, ok: h - p.hp < p.mhp * D.d * .6 ? 1 : 0, x: Math.round(p.x), y: Math.round(p.y) }); } return; }
  if (z.t > -B.grace) return;
  if (z.k === 'dGate') { if ((z.tk = (z.tk || 0) - DT) > 0) return; z.tk = D.tick; z.ht = {}; }
  else if ((z.k === 'dDive' || z.k === 'dTail' || z.k === 'dMaw' || z.k === 'dStar') && z.t < -B.grace - DT * 1.5) return;   // 내리꽂기·꼬리·구멍·별은 한순간
  if (!z.pmd) { z.pmd = 1; PML = B.grace; pmOut(s, ev, (x, y) => drIn(z, x, y, R)); PML = 0; }
  s.p.forEach((p, j) => { if (j < heroN(s) && p.hp > 0 && !z.ht[j] && drIn(z, p.x, p.y, R)) { z.ht[j] = 1; drHurt(s, j, z.k === 'dGate' ? D.d * D.tick : D.d, ev); } });
  for (const o of s.m) if (o.summon && o.hp > 0 && !z.ht['m' + o.id] && drIn(z, o.x, o.y, MT[o.ty].r)) { z.ht['m' + o.id] = 1; hurtMinion(s, o, o.mhp * (z.k === 'dGate' ? .1 : .5), -1, ev); }
}
function drGo(m, x, y, v) { const d = Math.hypot(x - m.x, y - m.y), k = Math.min(d, v * DT); if (d > .5) { m.x += (x - m.x) / d * k; m.y += (y - m.y) / d * k; } }
function stepDragon(s, m, tp, ev) {
  const B = CF.wave.dragon, T = MT.Y, f = m.hp / m.mhp, ph = f > B.ph[0] ? 1 : f > B.ph[1] ? 2 : 3;
  if (!m.dph) Object.assign(m, { dph: 1, nx: 2.5, nb: 0, tired: 0, call: 0, cl: -99, bl: s.time - B.ball.every, gt: -99, mk: [-99, -99], dn: {}, sn: 0 });
  if (m.px !== undefined) { m.x = m.px; m.y = m.py; }   // 밀리거나 끌려가지 않는다
  m.stun = m.kt = m.wind = m.rest = 0; if (m.slow > 0) m.slow -= DT;
  const mine = s.zn.filter(z => z.src === m.id && z.dr); for (const z of mine) drZone(s, m, z, ev); if (s.over) return;
  if (ph > m.dph) {   // 단계가 바뀌면 하던 공격을 멈추고 포효한다 (깔린 불바다는 그대로)
    m.dph = ph; m.tired = 0; m.nb = 0; m.nx = 2.2; m.call = 0; s.zn = s.zn.filter(z => z.src !== m.id || z.k === 'dGate');
    ev.push({ k: 'dr', w: ph === 2 ? 'land' : 'rage', x: Math.round(m.x), y: Math.round(m.y) });
  }
  const act = s.zn.find(z => z.src === m.id && !z.done && !(z.k === 'dGate' && z.t < -.6)), end = () => { m.gnd = ph > 1 || m.tired > 0 ? 1 : 0; m.px = m.x; m.py = m.y; };
  if (m.tired > 0) { m.tired -= DT; return end(); }
  if (act) { if (act.k === 'dDive' && act.t < .35 && act.t > -.1) drGo(m, act.x, act.y, Math.hypot(act.x - m.x, act.y - m.y) / Math.max(DT, act.t + .05)); return end(); }
  if (m.call > 0) {
    if ((m.call -= DT) <= 0) {
      const C = B.call, hk = wvEase(s.wave) * (1 + WAVE_HPK * (s.wave - 1)) * WAVE_HP2 * (1 + CF.wave.nHp * ((s.n || 1) - 1)) * C.hp, G = shuffle([0, 1, 2, 3]);
      for (let k = 0; k < C.n; k++) { const g = gatePt(s, G[k]); s.m.push({ id: s.nid++, tm: s.mt, ty: 'D', x: g[0], y: g[1], hp: MT.D.hp * hk, mhp: MT.D.hp * hk, dmg: MT.D.dmg * wvEase(s.wave) * (1 + WAVE_DMGK * (s.wave - 1)), exp: 0, cd: 1, sp: MT.D.sp * (.5 + k * .4), wind: 0, dig: 0, fa: 0, big: 0, rest: 0, gnd: 0, el: 'fire', slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 }); }
    }
    return end();
  }
  if (m.nb >= B.n) { m.nb = 0; m.tired = B.tired; m.nx = 1; ev.push({ k: 'dr', w: 'tired', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); return end(); }
  const all = s.p.filter((p, j) => j < heroN(s) && p.hp > 0), seen1 = all.filter(p => !(p.hide > 0)), up = seen1.length ? seen1 : all, n = up.slice().sort((a, b) => dist(m, a) - dist(m, b))[0];
  // 하늘에서는 타워 둘레를 돌고, 땅에서는 가까운 영웅 쪽으로 걷는다
  const c = { x: W / 2, y: H / 2 }, a = Math.atan2(m.y - c.y, m.x - c.x), sl = m.slow > 0 ? 1 - Math.min(.3, m.slowK) : 1, to = ph === 1 || !n ? a + .5 : Math.atan2(n.y - c.y, n.x - c.x), g = ph === 1 ? to : a + Math.max(-.4, Math.min(.4, angD(to - a)));
  drGo(m, c.x + Math.cos(g) * B.orbit, c.y + Math.sin(g) * B.orbit, (dist(m, c) > B.orbit + 60 ? 190 : ph === 1 ? T.spd : B.walk) * sl);
  if (m.cd <= 0 && dist(m, c) < B.orbit + 120) {   // 작은 불씨: 닿는 영웅에게 번갈아, 세 번에 한 번은 타워에
    m.ak ^= 1; m.cd = T.cd; m.sn++;
    if (n && dist(m, n) <= T.rng && m.sn % 3) { const n = turnOf(s, m, up.filter(p => dist(m, p) <= T.rng), 'sn'), v = dirTo(m, n), V = 380; s.pr.push({ id: s.nid++, o: s.mt, x: m.x + v[0] * 40, y: m.y + v[1] * 40, vx: v[0] * V, vy: v[1] * V, life: (T.rng + 60) / V, dmg: m.dmg * elMult('fire', n.el), el: '', r: 11, sk: 'auto', mon: 1 }); }
    else if (tp.hp > 0) { hurtTower(s, tp, m.dmg * B.shot, s.mt, ev); ev.push({ k: 'sh', x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(tp.x), ty: Math.round(tp.y), tm: s.mt }); }
  }
  m.cd -= DT; if ((m.nx -= DT) > 0 || !up.length || dist(m, c) > B.orbit + 120) return end();
  const Q = B.ball, anr = p => p.bs && p.bs[0] && p.bs[0].cd <= Q.t, bw = s.time - m.bl, due = ph > 1 && bw >= Q.every && up.some(p => s.time - m.mk[s.p.indexOf(p)] >= Q.again && (anr(p) || bw >= Q.every + 12));   // 안티가 돌아온 사람부터, 없으면 12초 더 기다려 준다
  const bk = s.rf && s.rf.bk, dv = bk ? 'eye' : 'dive', L = (ph === 1 ? ['line', dv] : ph === 2 ? ['line', 'tail'] : ['line', dv, 'tail']).concat(bk ? ph > 1 && s.time - m.gt >= B.maw.every ? ['maw'] : [] : ph > 2 && s.time - m.gt >= B.gate.every ? ['gate'] : []);
  const k = ph > 2 && s.time - m.cl >= B.call.every && !s.m.some(o => o.ty === 'D' && o.hp > 0 && o.tm === s.mt) ? 'call' : due ? 'ball' : L.filter(x => x !== m.last).map(x => [(m.dn[x] || 0) + Math.random() * 1.5, x]).sort((x, y) => x[0] - y[0])[0][1];
  m.last = k; m.nx = B.gap[ph - 1]; drCast(s, m, k, k === 'ball' ? up.filter(p => s.time - m.mk[s.p.indexOf(p)] >= Q.again) : up, ev); end();
}
// ---- 숲 캠프: 제자리에 있다가 때리면 쫓아오고, 캠프에서 멀어지면 돌아가 회복한다 ----
function stepCamps(s, ev) {
  if (!s.cp) return;
  const k = s.mode === 'wave' ? 1 + CAMP_WK * s.wave : 1 + s.time / GAME_T * CAMP_TK;   // 시간이 갈수록 세진다
  for (const c of s.cp) {
    const [cx, cy, ty, n, rsp] = c.c;
    if (c.ids.length && s.m.some(m => m.hp > 0 && c.ids.includes(m.id))) continue;
    if (c.ids.length) { c.ids = []; c.t = rsp; }
    if ((c.t -= DT) > 0) continue;
    const T = MT[ty];
    for (let j = 0; j < n; j++) {
      const id = s.nid++, x = cx + (j - (n - 1) / 2) * 46; c.ids.push(id);
      s.m.push({ id, tm: s.nt, ty, x, y: cy, hx: x, hy: cy, ag: -1, hp: T.hp * k, mhp: T.hp * k, dmg: T.dmg * k, exp: Math.round(T.exp * k), cd: 0.5, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
    }
    ev.push({ k: 'cp', x: cx, y: cy, b: ty === 'K' ? 1 : 0 });
  }
  for (const m of s.m) {
    if (m.tm !== s.nt || m.hp <= 0 || m.ty === 'L' || bossPup(m)) continue;
    const T = MT[m.ty];
    if (m.burn > 0) { m.burn -= DT; hurtMinion(s, m, m.burnD * VS_MINION * DT, m.burnBy, ev); if (m.hp <= 0) continue; }
    { const pd = dotTick(m); if (pd) { hurtMinion(s, m, pd * VS_MINION, m.psnBy, ev); if (m.hp <= 0) continue; } }
    if (m.ty === 'C') { m.stun = m.kt = 0; continue; }   // 문은 움직이지 않는다 (stepNest)
    if (m.lk) { outPup(s, m, ev); continue; }
    if (isCh(m)) { stepChief(s, m, null, ev); continue; }
    if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
    if (m.slow > 0) m.slow -= DT;
    m.cd -= DT;
    if (m.stun > 0) { mskOff(s, m); if (m.wind > 0) { m.wind = 0; s.zn = s.zn.filter(z => z.src !== m.id); } m.stun -= DT; continue; }
    if (m.wind > 0) { m.wind -= DT; continue; }
    if (m.rest > 0) { m.rest -= DT; continue; }
    const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1), home = { x: m.hx, y: m.hy };
    let p = m.ag >= 0 ? s.p[m.ag] : null;
    if (p && (p.hp <= 0 || p.hide > 0 || dist(p, home) > CAMP_LEASH)) { p = null; m.ag = -1; }
    if (p) {
      if (mskTry(s, m, p, m.ag, ev)) continue;
      const d = dist(m, p) || 0.01;
      if (d > T.rng + R) { m.x += (p.x - m.x) / d * v * DT; m.y += (p.y - m.y) / d * v * DT; }
      else if (m.cd <= 0) { m.ak ^= 1; m.cd = T.cd; envHurt(s, m.ag, m.dmg, ev); }
    } else {
      const d = dist(m, home);
      if (d > 6) { m.x += (home.x - m.x) / d * v * 1.3 * DT; m.y += (home.y - m.y) / d * v * 1.3 * DT; }
      m.hp = Math.min(m.mhp, m.hp + m.mhp * 0.25 * DT);   // 돌아가면 빨리 회복
    }
    m.x = Math.max(40, Math.min(W - 40, m.x)); m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y));
  }
}
// 웨이브 진행, 부활, 끝 판정
function stepWaves(s, ev) {
  stepItem(s, ev);
  if (s.rf) return stepRift(s, ev);
  stepNest(s, ev); if (s.over) return;
  stepLair(s, ev);
  if (s.mq) { mobBites(s, ev); if (s.mq.length) stepMob(s, ev); }
  const alive = (s.mq && s.mq.length) || (s.dq && s.dq.length) || s.m.some(m => m.hp > 0 && m.tm === s.mt);
  if (!alive && !s.clr) { s.clr = 1; s.next = Math.min(s.next, s.time + (DARKM ? CF.wave.dark.gap[Math.min(3, (s.n || 1) - 1)] : WAVE_GAP)); ev.push({ k: 'wc', w: s.wave }); if (s.due) return campOpen(s, ev); }
  if (s.ns && s.clr && !s.due && !(s.no > 0) && !(s.pr.some(q => q.mon)) && s.wave < WAVE_N && CF.wave.duel.at[s.dn || 0] <= s.wave && s.p.some((p, i) => i < heroN(s) && p.hp > 0)) return duelOpen(s, ev);
  if (s.ns && s.time >= s.next && s.wave === WAVE_N - 1) return riftOpen(s, ev);   // 마지막은 틈 안에서
  if (s.wave >= WAVE_N && !alive && !s.over) { s.over = true; s.winner = 0; s.why = WAVE_N + '웨이브를 모두 막음'; return; }
  if (s.time >= s.next && s.wave < WAVE_N) { s.wave++; const big = spawnMonsters(s, s.wave); s.clr = 0; { const D = CF.wave.camp, c = s.wave % D.every === 0 && s.wave < WAVE_N; if (c) s.due = 1; s.next = s.time + (c ? D.wait : WAVE_MAX); } ev.push({ k: 'wv', w: s.wave, big, els: s.wel.map(e => ELS.indexOf(e)), g: s.gates }); }
  for (let i = 0; i < heroN(s); i++) stepFall(s, i, ev);
}
// 쓰러짐과 부활. 둘이면 co.rsp초 뒤 타워 옆에서, 또는 친구가 옆에 co.rev초 서 있으면 그 자리에서 일어난다 (시안 51)
function stepFall(s, i, ev) {
  const p = s.p[i], w = s.wp[i], C = CF.wave.co, two = s.n > 1; if (p.hp > 0 || w.gone) return;
  if (!w.dead) {
    w.dead = 1; w.rv = 0; w.rsp = two ? C.rsp : RSP0 + s.wave * RSPK; s.deaths = (s.deaths || 0) + 1;
    ev.push(s.co ? { k: 'die', t: Math.round(w.rsp), b: i } : { k: 'die', t: Math.round(w.rsp) }); return;
  }
  if (two && C.rev > 0) {
    const fi = palI(s, i), f = s.p[fi]; w.rv = f.hp > 0 && dist(f, p) <= C.r ? w.rv + DT : Math.max(0, w.rv - DT * .5);
    if (w.rv >= C.rev) { w.dead = w.rsp = w.rv = 0; s.saves = (s.saves || 0) + 1; wakeUp(p, p.mhp * C.hp); ev.push({ k: 'rev', b: i, a: fi }); return; }
  }
  if ((w.rsp -= DT) > 0) return;
  w.dead = w.rsp = w.rv = 0;
  if (s.co) wakeUp(p, p.mhp);
  const at = startAt(i); Object.assign(p, { hp: p.mhp, x: at[0], y: at[1], slow: 0, stun: 0, burn: 0, kt: 0, lock: 0, dashT: 0, ...zero46() });
  ev.push(s.co ? { k: 'rs', b: i } : { k: 'rs' });
}
// 친구가 나감: 남은 사람이 이어서 한다. 다음 웨이브부터 몬스터도 남은 사람만큼만 나온다
function friendLeft(s, i, ev) {
  if (s.tv) { if (s.aw[i] >= 0) { s.aw[i] = -1; if (ev) ev.push({ k: 'aw', b: i, w: 2 }); } return; }   // 라인전·아레나 2대2: 끊긴 순간부터 봇이 대신 싸운다
  if (!s.co || s.aw[i] < 0) return; awayOut(s, i); s.aw[i] = -1; if (ev) ev.push({ k: 'aw', b: i, w: 2 });
  if (s.wp) { s.n = shareOf(s, 0).length; if (s.camp && allRdy(s)) campGo(s); } else bossCut(s, -1);
}
// 끊긴 친구 (시안 97 가, 2026-12-26 사용자): 나머지는 계속 싸우고, 끊긴 친구는 싸움터 밖에서 맞지 않고 기다린다. co.away초 안에 안 오면 남은 사람만큼만 어려워진다. 늦게라도 돌아오면 이어서 한다
function awayOut(s, i) {
  const p = s.p[i]; if (s.aw[i]) return;
  p.aw = p.hp; wakeUp(p, 0); Object.assign(p, { x: W + 600, spin: 0, pend: null, hq: null });
  if (s.wp) Object.assign(s.wp[i], { gone: 1, dead: 0, rsp: 0, rv: 0 }); else { s.bo.dw[i] = 1; s.bo.rv[i] = s.bo.rp[i] = 0; }   // 끊긴 것은 쓰러진 횟수로 안 센다
  for (const m of s.m) if (m.tm === i) m.hp = 0;
}
function friendAway(s, i, ev) { if (s.tv && !s.aw[i]) { s.aw[i] = CF.wave.co.away; ev.push({ k: 'aw', b: i, w: 0 }); return; } if (!s.co || s.aw[i]) return; awayOut(s, i); s.aw[i] = CF.wave.co.away; ev.push({ k: 'aw', b: i, w: 0 }); if (s.camp && allRdy(s)) campGo(s); }
function friendBack(s, i, ev) {
  const v = s.aw[i], p = s.p[i]; if (!v) return; s.aw[i] = 0; if (s.tv) { ev.push({ k: 'aw', b: i, w: 1 }); return; }
  const a = s.bo ? Math.PI / 2 + [0.25, -0.25, 0.75, -0.75][i] : 0, at = s.bo ? [W / 2 + Math.cos(a) * CF.boss.spawn, H / 2 + Math.sin(a) * CF.boss.spawn] : startAt(i);
  wakeUp(p, s.camp ? p.mhp : Math.min(p.mhp, Math.max(p.mhp * CF.wave.co.hp, p.aw || 0))); Object.assign(p, { x: at[0], y: at[1], inv: 1.5 });
  if (s.wp) { s.wp[i].gone = 0; s.n = shareOf(s, 0).length; } else if (v < 0) bossCut(s, 1);
  ev.push({ k: 'aw', b: i, w: 1 });
}
function bossCut(s, d) { const b = bossOf(s), k = s.aw.filter(v => v >= 0).length, q = d < 0 ? k / (k + 1) : k / Math.max(1, k - 1); if (b && k) { b.hp *= q; b.mhp *= q; } }   // 보스 체력은 남은 사람 수만큼
// 라인전 2대2 (시안 99 가): 쓰러지면 lane.tv.rsp초 뒤 본진 앞에서 일어난다. 그때까지 친구가 버텨야 한다 (둘이 함께 쓰러져 있으면 진다)
function stepRise(s, ev) {
  s.p.forEach((p, i) => {
    if (p.hp > 0) { s.rs[i] = 0; return; }
    if (!(s.rs[i] > 0)) { s.rs[i] = CF.lane.tv.rsp; p.dead = (p.dead || 0) + 1; ev.push({ k: 'die', t: Math.round(s.rs[i]), b: i }); if (isHero(s, p.hby) && !same(s, i, p.hby)) goldGet(s, p.hby, CF.shop.gold.hero, p, ev); return; }
    if ((s.rs[i] -= DT) > 0) return;
    s.rs[i] = 0; wakeUp(p, p.mhp); Object.assign(p, laneAt(i), { inv: 1, hby: undefined }); p.tp = (p.tp || 0) + 1; ev.push({ k: 'rs', b: i });
  });
}
function stepAway(s, ev) { s.aw.forEach((v, i) => { if (v > 0 && (s.aw[i] = v - DT) <= 0) { s.aw[i] = .01; friendLeft(s, i, ev); } }); }
// 방장이 나감: 손님이 받아 둔 상태로 혼자 이어서 할 판을 새로 만든다. 싸우던 웨이브는 처음부터 다시 막는다
function soloFrom(g, i) {
  const s = newState('wave'), a = g.p[i], p = s.p[0], T = g.t[0];
  for (const k of ['lv', 'exp', 'mhp', 'mmp', 'el', 'cls', 'spt']) p[k] = a[k];
  p.so = a.so.slice(); p.sk = a.sk.map(x => Object.assign(newSlot(x.id), { lv: x.lv, pw: x.pw, ef: x.ef, fu: x.fu })); p.au = a.au.map(x => ({ ...x })); p.pv = a.pv.slice(); p.lp = (a.lp || []).slice(); p.lb = a.lb || 0; p.bu = (a.bu || [0, 0, 0, 0, 0, 0]).slice(); p.bg = a.bg.map(q => q ? q.slice() : 0); p.bw = a.bw || 0; p.bl = a.bl; p.hpK = (hSt(p) || { hp: 1 }).hp; p.hs = 0; p.wv = 1; p.hN = a.hN; p.hp = p.mhp; p.mp = p.mmp;
  p.pk = { q: Array(a.pk.n).fill('au'), of: a.pk.of || [], rr: a.pk.rr };
  s.time = g.time; s.wave = g.clr ? g.wave : Math.max(0, g.wave - 1); s.next = s.time + CF.wave.first; s.deaths = g.deaths || 0;
  for (const c of s.cp) c.t = CAMP_FIRST;
  s.lt = g.lt || 0; if (g.lr) s.lr = g.lr.map(v => v >= 2 ? v : 0);
  if (g.sd && !g.rf) s.sd = g.sd.map(q => ({ ...q, id: s.nid++, o: 0 }));
  for (const k of ['pg', 'vp', 'fw']) p[k] = a[k] || 0;
  if (g.bx && !g.rf) s.bx = g.bx.map(b => ({ ...b, id: s.nid++ }));
  if (g.ns) { s.ns = g.ns.map(v => v === 2 ? 2 : 0); s.nk = g.nk || 0; s.dn = g.dn || 0; s.fxd = g.fxd || 0; if (g.rf) { s.wave = WAVE_N - 1; s.clr = 1; } }
  Object.assign(s.t[0], { hp: Math.max(1, g.rf ? g.rf.tw * T.mhp : T.hp), mhp: T.mhp, gun: T.gun || 0, wl: T.wl || 0, ex: T.ex, cry: T.cry });
  Object.assign(s.wp[0], { lv0: g.wp[i].lv0, fn: g.wp[i].fn });
  if (g.camp) { s.camp = 1; p.y = H / 2 + 60; }
  return s;
}
// ---------- 소굴의 주인 넷(1~4, 시안 89 나)과 중간 보스 다섯(5~9, 시안 88) ----------
// 수치는 CF.chief·CF.wave.lair, 화면은 chief.js. m.la 지금 하는 일('' 걷기 · sleep · roar · tired · attack · skill1 · skill2), m.lt 그 일을 한 시간, m.fa 보는 쪽. 기절·밀치기가 안 통하고 두 영웅을 번갈아 노린다
const CHS = '1234567890αβγλ', isCh = m => CHS.includes(m.ty), coneIn = (z, t, r) => { const d = dist(z, t); if (d > z.r + r) return false; if (d < r) return true; return Math.abs(angD(Math.atan2(t.y - z.y, t.x - z.x) - Math.atan2(z.dy, z.dx))) < z.w * Math.PI / 180 + Math.asin(Math.min(1, r / d)) * .7; };
function chiefDo(m, w) { m.la = w; m.lt = 0; m.cq = 0; }
function chiefWake(s, m, ev) { if (m.la !== 'sleep') return; chiefDo(m, 'roar'); ev.push({ k: 'lair', w: 'wake', i: m.lair - 1, b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); }
function chiefPut(s, m, A, h) {   // 예고 하나를 땅에 깐다. 남은 시간 = 맞는 때까지
  const [at, k, a, b, c, e] = h, t = Math.max(.05, at - m.lt), ux = Math.cos(m.fa), uy = Math.sin(m.fa), Z = (kk, o) => mskZ(s, m, kk, { ch: 1, act: m.la, t, dx: ux, dy: uy, ...o }), P = (f, sd) => ({ x: m.x + ux * f - uy * sd, y: m.y + uy * f + ux * sd });
  if (k === 'self') Z('cSpot', { r: a });
  else if (k === 'fwd') Z('cSpot', { ...P(a, 0), r: b });
  else if (k === 'toss') Z('cSpot', { ...P(a, b), r: c });
  else if (k === 'aim') { const p = lordWho(s, m, m.la, 520, s.p[m.tj | 0]) || s.p[0]; Z('cSpot', { x: p.x, y: p.y, r: a }); }
  else if (k === 'cone') Z('cCone', { r: a, w: b });
  else if (k === 'line') { const g = m.fa + c, o = P(0, e || 0); Z('cLine', { x: o.x, y: o.y, dx: Math.cos(g), dy: Math.sin(g), r: a, w: b }); }
  else if (k === 'rain') for (let i = 0; i < c; i++) { const q = ((i + .5) / c - .5) * 2, f = a * (.75 + .5 * ((i * .618) % 1)); Z('cSpot', { x: m.x + Math.cos(m.fa + q) * f, y: m.y + Math.sin(m.fa + q) * f, r: b }); }
}
function chiefZone(s, z, ev) {
  if (z.k === 'cWeb') { if ((z.t -= DT) <= 0) z.done = 1; else for (const t of mskTs(s, z)) if (!ghostInv(t)) mskSlow(t, CF.wave.out.web, .25); return; }
  if (z.k === 'cFire') { const b = s.m.find(o => o.id === z.src && o.hp > 0); if (!b || (z.t -= DT) <= 0) z.done = 1; else for (const t of mskTs(s, z)) { const j = t.ty ? t : t, k = 'fr9'; if (j[k] > s.time) continue; j[k] = s.time + .5; mskHit(s, b, t, CF.wave.out.fire, ev); } return; }
  if (z.k === 'cInk') { if ((z.t -= DT) <= 0) z.done = 1; else for (const t of mskTs(s, z)) if (!ghostInv(t)) mskSlow(t, CF.chief.inkK, .25); return; }
  const m = s.m.find(o => o.id === z.src && o.hp > 0); if (!m || m.la !== z.act) { z.done = 1; return; }
  if ((z.t -= DT) > 0 || s.over) return; z.done = 1; const A = CF.chief[m.ty][z.act], ts = z.k === 'cCone' ? s.p.filter((p, i) => i < heroN(s) && p.hp > 0 && coneIn(z, p, R)).concat(s.m.filter(o => o.summon && o.hp > 0 && o.ty !== 'F' && coneIn(z, o, MT[o.ty].r))) : mskTs(s, z, ev); if (z.k === 'cCone') pmOut(s, ev, (x, y) => coneIn(z, { x, y }, R));
  let n = 0; for (const t of ts) if (mskHit(s, m, t, A.d, ev)) { n++; m.zn8 = s.p.indexOf(t); if (A.slow) mskSlow(t, A.slow[0], A.slow[1]); }
  m.zn9 = n; m.ak ^= 1; ev.push({ k: 'sx', w: 'chHit', b: m.id, z: z.k, a: z.act, x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r, l: Math.round(z.w || 0), n, ty: m.ty });
  if (A.ink) mskZ(s, m, 'cInk', { ch: 1, src: 0, x: z.x, y: z.y, r: z.r, t: CF.chief.inkT });
}
// ---------- 외곽 보스의 특수 공격과 분노 (시안 123, 2026-12-30 사용자: 외곽 보스는 잡기 힘들게) ----------
// 여덟 모두 m.la 'special' 하나로 돌고 하던 일은 m.q에 둔다. 처음은 체력이 out.first 아래일 때, 그 뒤로 out.every초마다. 수치는 CF.wave.out과 CF.chief[종류].special
// σ 골렘의 새싹(때려서 없앤다) · φ 유령의 가짜(때리면 터진다). m.lk = 주인의 방 번호. 남는 바닥: cFire 불길 · cWeb 거미줄과 안개
const outMad = m => !!m.lair && m.la !== 'sleep' && m.hp < m.mhp * CF.wave.out.mad.at;   // 분노: 쉬는 틈이 짧아지고 덜 지친다
const outOk = (m, x, y) => DARKM ? dkIn(x, y, -1.3) && Math.hypot(x - m.hx, y - m.hy) < 235 : Math.hypot(x - m.hx, y - m.hy) < 132;
const outKids = (s, m) => s.m.filter(o => o.lk === m.lair && o.hp > 0), outZ = (s, m, k, o) => mskZ(s, m, k, { ch: 1, act: 'special', ...o });
const outTg = (s, m) => { const L = s.p.filter((p, i) => i < heroN(s) && p.hp > 0 && !(p.hide > 0) && Math.hypot(p.x - m.hx, p.y - m.hy) < 430); return L.length > 1 ? turnOf(s, m, L, 'special') : L[0] || null; };
const outEv = (ev, w, m, o) => ev.push({ k: 'dk', w, x: Math.round(m.x), y: Math.round(m.y), b: m.id, ...o });
function outKid(s, m, ty, x, y, hp, o) { const T = MT[ty], k = { id: s.nid++, tm: s.nt, ty, lk: m.lair, x, y, hx: x, hy: y, ag: -1, hp, mhp: hp, dmg: m.dmg, exp: 0, cd: 1, sp: 0, wind: 0, rest: 0, gnd: 0, dig: 0, el: '', slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0, fa: m.fa, ...o }; s.m.push(k); return k; }
function outClear(s, m) { for (const o of outKids(s, m)) { o.hp = 0; o.gone = 1; } s.zn = s.zn.filter(z => !(z.src === m.id && (z.k === 'cFire' || z.act === 'special'))); m.hid = 0; m.q = null; }
function outEnd(s, m, ev, tire) { outClear(s, m); m.sp9 = CF.wave.out.every * (outMad(m) ? .75 : 1); m.nx = .7; if (!tire) { m.la = ''; return; } chiefDo(m, 'tired'); m.lt = -tire; ev.push({ k: 'sx', w: 'lTired', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); }   // tire: 보통보다 더 오래 지치는 초
const outRay = (m, a, n) => { let d = 0; while (d < n && outOk(m, m.x + Math.cos(a) * (d + 8), m.y + Math.sin(a) * (d + 8))) d += 8; return d; };
// 이 피해에 곱하는 값. 0이면 안 통한다
function outMul(s, m, d, by, ev) {
  if (m.la !== 'special' || !(by >= 0)) return 1; if (m.ty === '1') return .5; if (m.ty === '3') return .3; if (m.ty === '4' && m.hid) return 0; return 1;
}
function outStep(s, m, ev) {   // stepChief 앞: 여기서 다 움직였으면 true
  if (m.la === 'sleep') { if (m.q || m.sp9) { outClear(s, m); m.sp9 = 0; } return false; }
  const A = CF.chief[m.ty].special; if (!A || m.la === 'down') return false; m.sp9 = Math.max(0, (m.sp9 || 0) - DT);
  if (m.la !== 'special') {
    if (m.ty === 'γ' && outGore(s, m, ev)) return true;
    if (m.la || m.sp9 > 0 || m.hp > m.mhp * CF.wave.out.first) return m.ty === '2' && outWolf(s, m, ev); const p = outTg(s, m); if (!p) return false;
    if (m.ty === 'γ') { const o = dkMate(s, m); if (!o || o.la) return false; Object.assign(o, { la: 'special', lt: 0, cq: 0, q: { on: 0 }, sp9: 0 }); }
    chiefDo(m, 'special'); m.q = { p: s.p.indexOf(p) }; outEv(ev, 'sp', m, { t: m.ty }); return true;
  }
  m.kt = m.stun = 0; if (m.slow > 0) m.slow -= DT; m.lt += DT; m.tired = 0; const q = m.q || (m.q = { p: 0 }), t = m.lt, H = dkUp(s);
  if (!H.some(p => Math.hypot(p.x - m.hx, p.y - m.hy) < 470)) { outEnd(s, m, ev, 0); return true; }   // 모두 달아났으면 그만둔다
  const p = s.p[q.p] && s.p[q.p].hp > 0 ? s.p[q.p] : H[0], ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x), at = (k, n) => { if (q[k] || t < n) return false; q[k] = 1; return true; };
  if (m.ty === '1') {   // 이끼 골렘: 뿌리를 내리고 새싹 셋으로 낫는다. 새싹을 다 없애면 크게 지친다
    if (at('a', .9)) { const r = Math.random() * PI2; for (let i = 0; i < A.n; i++) { const a = r + i * PI2 / A.n; outKid(s, m, 'σ', m.x + Math.cos(a) * A.r, m.y + Math.sin(a) * A.r, m.mhp * A.kid); } q.n = t + .8; }
    if (!q.a) return true; const L = outKids(s, m); if (!L.length) { outEnd(s, m, ev, A.tire); return true; } m.hp = Math.min(m.mhp, m.hp + m.mhp * A.heal * L.length * DT);
    if (t >= q.n) { q.n = t + A.gap; for (const h of H) if (dist(h, m) < 420) outZ(s, m, 'cSpot', { x: h.x, y: h.y, r: 52, t: 1.2 }); } if (t > A.t) outEnd(s, m, ev, 0); return true;
  }
  if (m.ty === '2') {   // 불갈기 늑대: 영웅 둘레를 달려 불길로 가두고 가운데로 덮친다. 고리는 한쪽이 열려 있다
    if (at('a', .5)) { const r = DARKM ? 118 : 100, d = Math.min(DARKM ? 75 : 26, Math.hypot(p.x - m.hx, p.y - m.hy)), a = Math.atan2(p.y - m.hy, p.x - m.hx); Object.assign(q, { x: m.hx + Math.cos(a) * d, y: m.hy + Math.sin(a) * d, r, l: 0 }); q.g = ang(q, m); }
    if (!q.a) { m.fa = ang(m, p) + 1.2; return true; } const T = A.run;
    if (t < .5 + T) { const k = (t - .5) / T, a = q.g + k * (PI2 - A.open), x = q.x + Math.cos(a) * q.r, y = q.y + Math.sin(a) * q.r, e = Math.min(1, (t - .5) / .25); m.x += (x - m.x) * e; m.y += (y - m.y) * e; m.fa = a + PI2 / 4; if (e >= 1 && a - q.l > .24) { q.l = a; outZ(s, m, 'cFire', { x, y, r: 26, t: A.burn, h: .3 }); } return true; }
    if (at('b', .5 + T)) { const a = ang(m, p), n = Math.min(260, dist(m, p) + 90); m.fa = a; q.o = [m.x, m.y]; q.n = outRay(m, a, n) || 40; outZ(s, m, 'cLine', { dx: Math.cos(a), dy: Math.sin(a), r: q.n, w: 78, t: 1 }); }
    const k = cl01((t - 1.25 - T) / .25); if (k > 0) { m.x = q.o[0] + Math.cos(m.fa) * q.n * k; m.y = q.o[1] + Math.sin(m.fa) * q.n * k; } if (t > 1.9 + T) outEnd(s, m, ev, outMad(m) ? 0 : .01); return true;
  }
  if (m.ty === '3') {   // 수정 거북: 껍질 속에서 돌며 벽에서 벽으로 세 번 구른다. 끝나면 어지럽다
    if (q.i === undefined) { q.i = 0; q.s = .5; } const w = q.i ? .8 : 1.05, u = t - q.s;
    if (u >= 0 && q.c !== q.i) { q.c = q.i; const a = ang(m, H.length > 1 ? H[(q.i + q.p) % H.length] : p); m.fa = a; q.o = [m.x, m.y]; q.n = outRay(m, a, 330); if (q.n < 40) { const b = Math.atan2(m.hy - m.y, m.hx - m.x); m.fa = b; q.n = outRay(m, b, 330); } outZ(s, m, 'cLine', { dx: Math.cos(m.fa), dy: Math.sin(m.fa), r: Math.max(40, q.n), w: 72, t: w }); }
    if (u > w - .12) { const k = cl01((u - w + .12) / .4); m.x = q.o[0] + Math.cos(m.fa) * q.n * k; m.y = q.o[1] + Math.sin(m.fa) * q.n * k; if (k >= 1) { outEv(ev, 'bonk', m); q.i++; q.s = t + .15; } }
    if (q.i >= A.n + (outMad(m) ? 1 : 0)) outEnd(s, m, ev, A.tire); return true;
  }
  if (m.ty === '4') {   // 그늘 거미: 천장으로 올라가 그림자만 보이다가 세 번 덮친다. 떨어진 자리에 거미줄이 남는다
    if (at('a', .7)) { m.hid = 1; q.i = 0; q.n = t + .3; outEv(ev, 'up', m); }
    if (!q.a) return true; if (q.i < A.n + (outMad(m) ? 1 : 0) && t >= q.n) { q.i++; const h = H.length > 1 ? H[q.i % H.length] : p; q.d = [h.x, h.y, t + 1.05]; q.n = t + 1.6; m.hid = 1; outZ(s, m, 'cSpot', { x: h.x, y: h.y, r: 66, t: 1.05 }); }
    if (q.d && t >= q.d[2]) { const [x, y] = q.d; q.d = null; m.hid = 0; if (outOk(m, x, y)) { m.x = x; m.y = y; } outZ(s, m, 'cWeb', { x, y, r: 62, t: A.web }); outEv(ev, 'drop', { x, y, id: m.id }); if (q.i >= A.n + (outMad(m) ? 1 : 0)) outEnd(s, m, ev, A.tire); } return true;
  }
  if (m.ty === '0') {   // 안개 유령: 셋으로 나뉜다. 등불이 켜진 하나가 진짜, 가짜를 때리면 안개가 터진다
    if (at('a', 1.2)) { const g = Math.random() * PI2, j = Math.random() * 3 | 0; for (let i = 0; i < 3; i++) { const a = g + i * PI2 / 3, x = m.hx + Math.cos(a) * 92, y = m.hy + Math.sin(a) * 92; if (i === j) { q.x = x; q.y = y; } else outKid(s, m, 'φ', x, y, m.mhp, { hp: m.hp }); } m.x = q.x; m.y = q.y; q.h = m.hp; q.n = t + .6; q.i = 0; outEv(ev, 'three', m); }
    if (!q.a) return true; const L = [m, ...outKids(s, m)]; for (const o of L) o.fa = ang(o, p); if (q.h - m.hp > m.mhp * A.find) { outEnd(s, m, ev, A.tire); return true; }
    if (t >= q.n) { q.n = t + A.gap; const o = L[q.i++ % L.length], h = H[q.i % H.length]; outZ(s, m, 'cSpot', { x: h.x, y: h.y, r: 54, t: 1.1 }); outEv(ev, 'wisp', o, { u: Math.round(h.x), v: Math.round(h.y) }); } if (t > A.t) outEnd(s, m, ev, 0); return true;
  }
  if (m.ty === 'β') {   // 거울 기사: 방패를 땅에 박고 거울 셋을 세워 빛을 꺾는다. 두 번 쏘고 그동안 등이 비어 있다
    q.i = q.i || 0; if (q.i < A.n && t >= .45 + q.i * 1.5) {
      const h = H[(q.i + q.p) % H.length] || p, a = ang(m, h), pt = (b, r) => [h.x + Math.cos(b) * r, h.y + Math.sin(b) * r], M = [pt(a, 115), pt(a + 2.2, 115), pt(a - 2.2, 115)], P = [[m.x, m.y], M[0], M[1], M[2]]; if (!q.i) m.fa = a; else m.fa = dkTurn(m, a); q.i++;
      for (let i = 0; i < 3; i++) { const [x, y] = P[i], [u, v] = P[i + 1], n = Math.hypot(u - x, v - y) || 1; outZ(s, m, 'cLine', { x, y, dx: (u - x) / n, dy: (v - y) / n, r: n, w: 30, t: 1.15 }); } outEv(ev, 'mirr', m, { p: M.map(c => c.map(Math.round)) }); }
    if (t > .45 + A.n * 1.5 + .5) outEnd(s, m, ev, 0); return true;
  }
  if (m.ty === 'γ') {   // 쌍둥이 뿔소: 양쪽에서 마주 달려온다. 아무도 안 맞으면 저희끼리 부딪쳐 함께 지친다
    if (m.q && m.q.on === 0) { if (!dkMate(s, m) || dkMate(s, m).la !== 'special') { m.la = ''; m.q = null; } return true; } const o = dkMate(s, m); if (!o || o.la !== 'special') { outEnd(s, m, ev, 0); return true; }
    if (at('a', 0)) { let b = null; for (let i = 0; i < 12; i++) { const a = i * PI2 / 12 / 2, k = [1, -1].map(g => { const M0 = { ...m, x: p.x, y: p.y }; return outOk(m, p.x, p.y) ? outRay(M0, a + (g < 0 ? PI2 / 2 : 0), 170) : 0; }), v = Math.min(...k) - (i % 3); if (!b || v > b[0]) b = [v, a, k]; } const c = outOk(m, p.x, p.y) && b[0] > 60 ? p : { x: m.hx, y: m.hy }; q.c = [c.x, c.y]; q.g = b[1]; q.k = b[0] > 60 ? b[2] : [100, 100]; q.o = [[m.x, m.y], [o.x, o.y]]; if (dist(m, { x: c.x + Math.cos(q.g) * q.k[0], y: c.y + Math.sin(q.g) * q.k[0] }) > dist(o, { x: c.x + Math.cos(q.g) * q.k[0], y: c.y + Math.sin(q.g) * q.k[0] })) { q.g += PI2 / 2; q.k.reverse(); } m.zn9 = -1; }
    const E = [[q.c[0] + Math.cos(q.g) * q.k[0], q.c[1] + Math.sin(q.g) * q.k[0]], [q.c[0] - Math.cos(q.g) * q.k[1], q.c[1] - Math.sin(q.g) * q.k[1]]], B = [m, o], k = cl01(t / .8), T = 1.75;
    if (t < T - .2) B.forEach((b, i) => { b.x = q.o[i][0] + (E[i][0] - q.o[i][0]) * k; b.y = q.o[i][1] + (E[i][1] - q.o[i][1]) * k; b.fa = q.g + (i ? 0 : PI2 / 2); b.lt = t; });
    if (at('b', .55)) outZ(s, m, 'cLine', { x: E[0][0], y: E[0][1], dx: -Math.cos(q.g), dy: -Math.sin(q.g), r: q.k[0] + q.k[1], w: 78, t: T - .55 });
    if (t >= T - .2) { const uu = Math.max(.15, (1 - 150 / (q.k[0] + q.k[1])) / 2), u = Math.min(uu, (t - T + .2) / .55); B.forEach((b, i) => { b.x = E[i][0] + (E[1 - i][0] - E[i][0]) * u; b.y = E[i][1] + (E[1 - i][1] - E[i][1]) * u; }); if (u >= uu) { const hit = m.zn9 > 0; for (const b of B) { outEnd(s, b, ev, hit ? 0 : A.tire); if (hit) b.nx = 1.2; } if (!hit) outEv(ev, 'crash', { x: (m.x + o.x) / 2, y: (m.y + o.y) / 2, id: m.id }); } } return true;
  }
  return false;
}
// 불갈기 늑대의 물리 연타 (2026-12-30 사용자: 스킬이 아니라 기본 공격이 세고 빠른 보스). 예고 바닥이 없다: 붙어서 할퀴고, 네 번째(분노하면 세 번째)는 몸을 웅크렸다 무는 크리티컬이다
// 스킬이 아니라서 안티로 못 막고 회피(luck)·구르기·방패·보호막으로 막는다. 피해는 outPhys(정해진 값)라서 체력과 방어를 키우면 덜 아프다. m.w = { n 휘두른 수, wi 닿기까지, c 무는가, cd 다음까지, far 못 따라잡은 초 }. 수치 CF.chief['2'].claw
// 물리 보스의 한 대: 그 웨이브에 잡으러 오는 영웅들의 체력과 방어를 재서, 크리티컬(4배)이 평균 20%쯤 되게 정한 값 (2026-12-30 사용자). 10·14·18·22웨이브에 크리티컬 37·45·53·61
const outPhys = (s, m) => (CF.wave.out.phys[0] + CF.wave.out.phys[1] * s.wave) * CF.wave.out.pdm[Math.max(0, (s.n || 1) - 1)];
// 봇이 물리 공격을 피하는 법: 바닥 예고가 없으니 몸짓과 내 체력을 본다. 체력이 적을수록 더 자주 물러서고, 30% 아래면 싸움을 그만두고 물러난다
function outShy(s, i) {
  const p = s.p[i], h = p.hp / p.mhp, D = CF.wave.out.shy;
  for (const m of s.m) {
    if (m.lok === 1 && m.hp > 0 && CF.chief[m.ty] && CF.chief[m.ty].club) { const C = CF.chief[m.ty].club, A = CF.chief[m.ty][m.la], c = A && A.H[m.cq] && A.H[m.cq][1]; if (A && dist(m, p) < C.reach + 25 && (m.id * 7 + m.cq * 31 + m.ci * 13 + i * 5) % 97 / 97 < (D.min + (1 - D.min) * (1 - h) * D.k) * (c ? 1.5 : 1) && A.H[m.cq][0] - m.lt < (c ? C.lockC : C.lock) - D.see) { const e = Math.sign((p.y - m.y) * Math.cos(m.fa) - (p.x - m.x) * Math.sin(m.fa)) || 1; return [-Math.sin(m.fa) * e, Math.cos(m.fa) * e]; } }
    if (m.la === 'gore' && m.tj === i && m.hp > 0 && dist(m, p) < 190 && h < D.min + .25) return dirTo(m, p); }
  for (const m of s.m) { const w = m.la === 'claw' && m.tj === i && m.hp > 0 ? m.w : null; if (!w) continue;
    if (w.wi !== undefined && w.c && w.wi < CF.chief[m.ty].claw.biteW - D.see && (m.id * 7 + (m.tc || 0) * 13 + w.n * 31) % 97 / 97 < D.min + (1 - D.min) * (1 - h) * D.k) return dirTo(m, p);
    if (h < D.run && m.hp > m.mhp * .12 && dist(m, p) < 170) return dirTo(m, p); }
  return null;
}
function outWolf(s, m, ev) {
  if (!m.ln || (m.la && m.la !== 'claw')) return false; const A = CF.chief[m.ty].claw, L = dkUp(s).filter(p => Math.hypot(p.x - m.hx, p.y - m.hy) < 300);
  if (m.la !== 'claw') { if (!L.length || m.nx - DT > 0) return false; const p = turnOf(s, m, L, 'claw'); chiefDo(m, 'claw'); m.tj = s.p.indexOf(p); m.w = { n: 0, cd: .1, far: 0, op: A.open }; outEv(ev, 'rear', m, { t: A.open }); }
  const w = m.w, mad = outMad(m); if (!L.length) { m.la = ''; m.nx = .3; return false; } let p = s.p[m.tj]; if (!L.includes(p)) { p = L.sort((a, b) => dist(a, m) - dist(b, m))[0]; m.tj = s.p.indexOf(p); w.wi = undefined; }
  m.kt = m.stun = 0; if (m.slow > 0) m.slow -= DT; m.lt += DT; m.tired = 0; if (w.op > 0) { w.op -= DT; m.fa = Math.atan2(p.y - m.y, p.x - m.x); return true; } w.cd -= DT; const d = dist(m, p), v = A.v * (m.slow > 0 ? 1 - m.slowK : 1) * (mad ? CF.wave.out.mad.spd : 1), x = m.x, y = m.y;
  if (w.wi !== undefined) {
    if (!w.c) lordGo(m, p, v * .5, 46);
    if ((w.wi -= DT) <= 0) { w.wi = undefined; const j = s.p.indexOf(p), hit = d <= A.reach + (w.c ? 0 : 22) && !luck(s, j, ev); if (hit) { if (w.c) CRT = j + 1; try { hurtPlayer(s, j, outPhys(s, m) * (w.c ? A.crit : 1), ev); } finally { CRT = 0; } } outEv(ev, 'rip', p, { b: m.id, n: w.n, c: w.c, h: hit ? 1 : 0, f: r2(m.fa) }); }
  } else {
    m.fa = Math.atan2(p.y - m.y, p.x - m.x); lordGo(m, p, v, 46);
    if (w.n >= A.n || m.lt > A.t) { m.w = null; chiefDo(m, 'tired'); ev.push({ k: 'sx', w: 'lTired', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); return true; }
    if (m.sp9 <= 0 && m.hp <= m.mhp * CF.wave.out.first) { m.la = ''; m.nx = .3; return true; }   // 다음 차례에 불길 고리
    if (d <= A.reach) { w.far = 0; if (w.cd <= 0) { w.n++; w.c = w.n % (mad ? A.every - 1 : A.every) ? 0 : 1; w.wi = w.c ? A.biteW : A.clawW; w.cd = w.wi + (w.c ? A.biteR : A.clawR) * (mad ? A.mad : 1); outEv(ev, 'claw', m, { n: w.n, c: w.c }); } }
    else if ((w.far += DT) > A.leap) { m.w = null; chiefDo(m, 'skill1'); }   // 오래 못 따라잡으면 덮친다 (이것은 예고가 있다)
  }
  if (!outOk(m, m.x, m.y)) { m.x = x; m.y = y; } return true;
}
// 도깨비 대장의 방망이 (시안 131): 치켜든 채 따라오다가 lock초 전에 보는 쪽이 굳는다. 옆이나 뒤로 비키면 안 맞는다. 세 번째는 꼭 크리티컬
const clubIn = (m, t, C, r) => { const d = dist(m, t); return d <= C.reach + r && (d < 34 || ((t.x - m.x) * Math.cos(m.fa) + (t.y - m.y) * Math.sin(m.fa)) / d > C.cos); };
function clubStep(s, m, A, n, ev) {
  const C = CF.chief[m.ty].club, h = A.H[m.cq]; m.lok = 0; if (!h) return; const c = h[1], left = h[0] - m.lt, lock = c ? C.lockC : C.lock;
  if (left > lock && n && !m.tw) { m.fa += Math.max(-7 * DT, Math.min(7 * DT, angD(Math.atan2(n.y - m.y, n.x - m.x) - m.fa))); if (dist(m, n) > 62) { m.x += Math.cos(m.fa) * C.v * DT; m.y += Math.sin(m.fa) * C.v * DT; } } else if (left <= lock) m.lok = 1;
  if (left > 0) return; m.cq++; m.lok = 0; m.ak ^= 1; let hit = 0; const P = outPhys(s, m) * (c ? C.crit : C.k);
  s.p.forEach((p, j) => { if (j >= heroN(s) || p.hp <= 0 || !clubIn(m, p, C, 0) || luck(s, j, ev)) return; hit++; if (c) CRT = j + 1; try { hurtPlayer(s, j, P, ev); } finally { CRT = 0; } });
  for (const o of s.m) if (o.summon && o.hp > 0 && o.ty !== 'F' && clubIn(m, o, C, MT[o.ty].r)) hurtMinion(s, o, m.dmg * C.sum, -1, ev);
  outEv(ev, 'club', { x: m.x + Math.cos(m.fa) * 78, y: m.y + Math.sin(m.fa) * 78, id: m.id }, { c, h: hit ? 1 : 0, f: r2(m.fa) });
}
// 쌍둥이 뿔소 (시안 131): 짝이 누워 있는 동안 남은 하나가 0.6초마다 들이받는다. 크리티컬은 없다
function outGore(s, m, ev) {
  const o = dkMate(s, m), on = o && o.la === 'down', A = CF.chief[m.ty].gore, L = dkUp(s).filter(p => Math.hypot(p.x - m.hx, p.y - m.hy) < 330);
  if (m.la !== 'gore') { if (!on || !L.length || m.la === 'down' || m.la === 'sleep' || m.la === 'special') return false; s.zn = s.zn.filter(z => z.src !== m.id); chiefDo(m, 'gore'); m.tj = s.p.indexOf(turnOf(s, m, L, 'gore')); m.w = { cd: .1, n: 0, op: A.open }; outEv(ev, 'rage', m, { t: A.open }); }
  const w = m.w || (m.w = { cd: .5, n: 0 }); if (!on || !L.length) { m.w = null; m.la = ''; m.nx = .8; return true; }
  let p = s.p[m.tj]; if (!L.includes(p)) { p = L.sort((a, b) => dist(a, m) - dist(b, m))[0]; m.tj = s.p.indexOf(p); w.wi = undefined; }
  m.kt = m.stun = 0; if (m.slow > 0) m.slow -= DT; m.lt += DT; m.tired = 0; if (w.op > 0) { w.op -= DT; m.fa = Math.atan2(p.y - m.y, p.x - m.x); return true; } w.cd -= DT; const x = m.x, y = m.y, d = dist(m, p);
  if (w.wi !== undefined) { const v = 210 * DT; if (d > 44) { m.x += Math.cos(m.fa) * v; m.y += Math.sin(m.fa) * v; }
    if ((w.wi -= DT) <= 0) { w.wi = undefined; const hit = dist(m, p) <= A.reach && !luck(s, m.tj, ev); if (hit) hurtPlayer(s, m.tj, outPhys(s, m) * A.k, ev); outEv(ev, 'butt', p, { b: m.id, h: hit ? 1 : 0, f: r2(m.fa) }); } }
  else { m.fa = Math.atan2(p.y - m.y, p.x - m.x); lordGo(m, p, A.v * (m.slow > 0 ? 1 - m.slowK : 1), 48); if (w.cd <= 0 && d <= A.reach + 10) { w.n++; w.wi = A.wind; w.cd = A.every; outEv(ev, 'gore', m, { n: w.n }); } }
  if (!outOk(m, m.x, m.y)) { m.x = x; m.y = y; } return true;
}
function outPup(s, m, ev) {   // 새싹과 가짜: 주인이 하던 일을 그만두면 사라진다. 가짜는 맞으면 터진다
  const o = s.m.find(b => b.lair === m.lk && b.hp > 0 && b.la === 'special'); m.kt = m.stun = 0; if (!o) { m.hp = 0; m.gone = 1; return; }
  if (m.ty === 'φ' && m.hp < o.hp - o.mhp * .002 && m.hp < m.mhp && m.h9) { m.hp = 0; m.gone = 1; outZ(s, o, 'cSpot', { x: m.x, y: m.y, r: 84, t: .75 }); outZ(s, o, 'cWeb', { x: m.x, y: m.y, r: 84, t: 4 }); outEv(ev, 'pop', m); } else if (m.ty === 'φ' && !m.h9) m.hp = Math.min(o.hp, m.mhp);
}
function outCrow(s, m, C, H, go, ev) {   // 까마귀: 스킬 하나를 채 가서(sec초 동안 못 쓴다) 달아난다. 맞히면 떨어뜨린다. true = 여기서 다 움직였다
  const A = CF.chief['α'], q = m.q; C.st = Math.max(0, (C.st ?? 4) - DT); C.ft = Math.max(0, (C.ft ?? 2) - DT);
  if (C.l && s.p[C.l[0]]) { const b = s.p[C.l[0]], sl = b.sk[C.l[1]]; if (!sl || sl.cd <= 0) C.l = null; else if (C.l[2] - m.hp > m.mhp * A.special.drop) { sl.cd = 0; outEv(ev, 'give', b, { b: C.l[0], i: C.l[1] }); C.l = null; } }
  if (m.la === 'special') {
    const k = cl01((m.lt - .8) / .3); if (k > 0) { m.x = q.o[0] + (q.e[0] - q.o[0]) * k; m.y = q.o[1] + (q.e[1] - q.o[1]) * k; }
    if (!q.z && m.zn9 >= 0) { q.z = 1; const b = s.p[m.zn8]; if (m.zn9 > 0 && b && !C.l) { const L = b.sk.map((x, i) => x.cd <= 0 && SK[x.id].kind !== 'aura' ? i : -1).filter(i => i >= 0); if (L.length) { const i = pickOf(L); b.sk[i].cd = A.special.sec; C.l = [m.zn8, i, m.hp]; outEv(ev, 'steal', b, { b: m.zn8, i }); } } }
    if (m.lt > A.special.t) { m.q = null; C.st = A.special.again * (outMad(m) ? .7 : 1); go('fly'); C.to = null; } return true;
  }
  if (m.la === 'attack') { if (m.lt > A.attack.t) { go('fly'); C.to = null; } return true; }
  if (m.la !== 'perch' || C.pi || m.lt < .15) return false; const n = H.slice().sort((a, b) => dist(a, m) - dist(b, m))[0]; if (!n) return false; const a = Math.atan2(n.y - m.y, n.x - m.x), d = dist(n, m);
  if (C.st <= 0 && !C.l && d < 330) { const e = outRay({ ...m, x: n.x, y: n.y }, a, 70), r = d + e; go('special'); m.fa = a; m.zn9 = -1; m.q = { o: [m.x, m.y], e: [m.x + Math.cos(a) * r, m.y + Math.sin(a) * r] }; outZ(s, m, 'cLine', { dx: Math.cos(a), dy: Math.sin(a), r, w: 64, t: 1 }); outEv(ev, 'sp', m, { t: m.ty }); return true; }
  if (C.ft <= 0 && d < 250) { C.ft = A.attack.again; go('attack'); m.fa = a; mskZ(s, m, 'cCone', { ch: 1, act: 'attack', t: 1, dx: Math.cos(a), dy: Math.sin(a), r: 240, w: 28 }); return true; } return false;
}
// ---------- 늪가시 히드라 (시안 124, 2026-12-30 사용자: 멀리서 빠르게 쏘고 독이 섞인 물리 보스, 바라보면 굳는다) ----------
// 하는 일(m.la): spit 독가시 여섯 발(분노 아홉) → 지침 · gaze 눈을 뜬다: 히드라 쪽을 보고 있는 영웅은 굳는다 · spray 세 머리가 저마다 훑는다. 수치는 CF.chief['λ'].hyd
// 가시 한 발 = 물리(outPhys, 가끔 크리티컬 4배, 회피로 피함) + 독(스킬이라 안티가 막음). q.hy 1 보통 · 2 크리티컬 · 3 훑기
const hyLook = (m, p, c) => { const d = dist(m, p) || 1; return ((m.x - p.x) * (p.fx || 0) + (m.y - p.y) * (p.fy || 0)) / d / (Math.hypot(p.fx || 0, p.fy || 0) || 1) > c; };   // 바라본다 = 마지막으로 걷거나 스킬을 쓴 쪽
function hyShot(s, m, a, h, hy) { const A = CF.chief[m.ty].hyd, b = a + (h - 1) * .55; s.pr.push({ id: s.nid++, o: s.mt, x: m.x + Math.cos(b) * 34, y: m.y + Math.sin(b) * 34, vx: Math.cos(a) * A.v, vy: Math.sin(a) * A.v, life: A.rng / A.v, dmg: outPhys(s, m), el: '', r: A.r, sk: 'auto', mon: 1, shard: 92 + h, hy }); }
function hyHit(s, q, j, ev) {
  const p = s.p[j], A = CF.chief['λ'].hyd; q.life = 0; let miss = 1;
  if (!luck(s, j, ev)) { miss = 0; if (q.hy === 2) CRT = j + 1; try { hurtPlayer(s, j, q.dmg * (q.hy === 2 ? A.crit : 1), ev); } finally { CRT = 0; } }
  const im = immune(p); if (p.hp > 0) { if (im) immuneFx(s, p, ev); else hurtPlayer(s, j, q.dmg * A.poi, ev, 0, 'poison', false, 1); }
  ev.push({ k: 'dk', w: 'hyHit', x: Math.round(p.x), y: Math.round(p.y), j, c: q.hy === 2 && !miss ? 1 : 0, im: im ? 1 : 0, n: miss });
}
const hyCr = (m, A) => m.cr9 = !m.cr9 && Math.random() < A.p ? 1 : 0;   // 다음 가시가 크리티컬인가 (두 번 이어서는 안 나온다)
function outHydra(s, m, ev) {   // stepChief 앞. 여기서 다 움직였으면 true
  if (m.la === 'sleep' || m.la === 'roar' || !m.ln) return false; const A = CF.chief[m.ty].hyd, L = dkUp(s).filter(p => Math.hypot(p.x - m.hx, p.y - m.hy) < lairC().leash), mad = outMad(m);
  if (!L.length) { if (m.la) m.la = ''; m.w = null; return false; }
  m.kt = m.stun = 0; if (m.slow > 0) m.slow -= DT; m.sp9 = Math.max(0, (m.sp9 || 0) - DT); if (m.la) m.lt += DT; const x = m.x, y = m.y, near = L.slice().sort((a, b) => dist(a, m) - dist(b, m))[0];
  const stay = () => { chiefIn(m, { x: m.hx, y: m.hy }, lairC()); if (!outOk(m, m.x, m.y)) { m.x = x; m.y = y; } }, tire = t => { m.w = null; chiefDo(m, 'tired'); m.lt = -(t - CF.chief[m.ty].tired); ev.push({ k: 'sx', w: 'lTired', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); };
  if (m.la === 'tired') { if (m.lt > CF.chief[m.ty].tired * (mad ? CF.wave.out.mad.tired : 1)) { m.la = ''; m.nx = .3; m.tn = 1; } return true; }
  if (m.la === 'gaze') {
    const G = A.gaze; for (const p of L) { const j = s.p.indexOf(p), on = dist(m, p) < G.rng && hyLook(m, p, G.cos) ? 1 : 0; if ((m.w.l[j] ?? -1) !== on) { m.w.l[j] = on; outEv(ev, 'hyLook', m, { j, on }); }
      if (!on) p.atk = Math.max(p.atk, .12);   // 등을 돌린 동안에는 때리지 못한다
      else if (m.lt >= G.see && m.lt < G.see + G.hold && !m.w.h[j] && !ghostInv(p) && !(p.dashT > 0)) { m.w.h[j] = 1; if (immune(p)) immuneFx(s, p, ev); else { p.stun = Math.max(p.stun || 0, G.stun); outEv(ev, 'hyStone', m, { j, u: Math.round(p.x), v: Math.round(p.y), t: G.stun }); } } }
    if (m.lt >= G.end) { m.w = null; m.la = ''; m.nx = .1; } return true;
  }
  if (m.la === 'spray') {
    const G = A.spray, t = m.lt - G.wind; if (t >= 0 && t < G.t && t >= m.w.n * G.every) { m.w.n++; const sw = Math.sin(t * 1.9 * m.w.d) * G.swing; for (let h = 0; h < 3; h++) hyShot(s, m, m.fa + (h - 1) * G.gap + sw, h, 3); outEv(ev, 'hySpit', m, { h: 3 }); }
    if (t >= G.t + .2) tire(G.tire); return true;
  }
  if (m.la !== 'spit') {
    m.la = ''; m.fa = Math.atan2(near.y - m.y, near.x - m.x); if ((m.nx -= DT) > 0) { stay(); return true; }
    if (m.sp9 <= 0 && m.hp <= m.mhp * A.first) { m.sp9 = A.again * (mad ? .75 : 1); m.cn = (m.cn || 0) + 1; chiefDo(m, m.cn % 2 ? 'gaze' : 'spray'); m.w = { l: {}, h: {}, n: 0, d: Math.random() < .5 ? -1 : 1 }; outEv(ev, 'hyAct', m, { a: m.la }); return true; }
    const p = turnOf(s, m, L, 'spit'); chiefDo(m, 'spit'); m.tj = s.p.indexOf(p); m.w = { n: 0, cd: A.open, c: hyCr(m, A) }; outEv(ev, 'hyOpen', m, { t: A.open, c: m.w.c }); 
  }
  let p = s.p[m.tj]; if (!L.includes(p)) { p = near; m.tj = s.p.indexOf(p); } const d = dist(m, p), a = Math.atan2(p.y - m.y, p.x - m.x), v = CF.mon[m.ty].spd * (m.slow > 0 ? 1 - m.slowK : 1) * (mad ? CF.wave.out.mad.spd : 1) * DT; m.fa = a;
  if (d < A.keep[0]) { m.x -= Math.cos(a) * v; m.y -= Math.sin(a) * v; } else if (d > A.keep[1]) { m.x += Math.cos(a) * v; m.y += Math.sin(a) * v; } stay();
  if ((m.w.cd -= DT) <= 0) { const h = m.w.n % 3, end = ++m.w.n >= (mad ? A.mad : A.n); hyShot(s, m, a, h, m.w.c ? 2 : 1); const c = m.w.c = end ? 0 : hyCr(m, A); m.w.cd = A.every + (c ? A.critW : 0); outEv(ev, 'hySpit', m, end ? { h } : { h, t: r2(m.w.cd), c }); if (end) tire(CF.chief[m.ty].tired); }
  return true;
}
function hyShy(s, i) {   // 봇: 눈을 뜨면 등을 돌리고, 체력이 적으면 가시가 날아오는 동안 물러난다
  const p = s.p[i], h = p.hp / p.mhp; for (const m of s.m) if (m.ty === 'λ' && m.hp > 0 && dist(m, p) < 380) {
    if (m.la === 'gaze' && m.lt > CF.chief['λ'].hyd.gaze.bot && m.lt < CF.chief['λ'].hyd.gaze.see + CF.chief['λ'].hyd.gaze.hold) return dirTo(m, p);
    if (m.la === 'spit' && h < CF.wave.out.shy.run && m.hp > m.mhp * .12) return dirTo(m, p);
  } return null;
}
function stepChief(s, m, tp, ev) {
  if (DARKM && m.lair && dkAct(s, m, ev)) return; if (m.ty === 'λ') { if (outHydra(s, m, ev)) return; } else if (m.lair && outStep(s, m, ev)) return; const mad = outMad(m), C = CF.chief[m.ty], T = MT[m.ty], L = lairC(), home = m.lair ? { x: m.hx, y: m.hy } : null, up = s.p.filter((p, j) => j < heroN(s) && p.hp > 0 && !(p.hide > 0));
  m.kt = 0; m.stun = 0; if (m.slow > 0) m.slow -= DT; m.cd -= DT; if (!m.ln) Object.assign(m, { ln: {}, lw: {}, ci: 0, nx: .6, lt: 0, la: m.la || '' });
  if (m.la === 'sleep') { m.hp = Math.min(m.mhp, m.hp + m.mhp * .25 * DT); if (!(s.no > 0) && !(DARKM && m.lair && dkShut(s, m.lair - 1)) && up.some(p => dist(p, home) < L.wake)) chiefWake(s, m, ev); return; }
  const near = home ? up.filter(p => dist(p, home) < L.leash) : up, n = !near.length ? null : near.length === 1 && home ? near[0] : bossTg(s, m, !!m.la, T.aggro, 700);
  m.tired = m.la === 'tired' ? 1 : 0;
  if (m.la) {
    m.lt += DT;
    if (m.la === 'roar') { if (m.lt > 1.1) chiefDo(m, ''); return; }
    if (m.la === 'tired') { if (m.lt > C.tired * (mad ? CF.wave.out.mad.tired : 1)) { m.la = ''; m.tired = 0; m.nx = .5; m.tn = 1; } return; }
    const A = C[m.la]; if (A.phy) clubStep(s, m, A, n, ev); else while (m.cq < A.H.length && m.lt >= A.H[m.cq][0] - CF.chief.see) chiefPut(s, m, A, A.H[m.cq++]);
    if (A.run) { const h = A.H[0], a = h[0] - .3; if (m.lt > a && m.lt <= h[0]) { const k = h[2] * (home ? .4 : 1) / .3 * DT; m.x += Math.cos(m.fa) * k; m.y += Math.sin(m.fa) * k; } }
    if (m.tw && m.lt >= A.H[0][0]) { m.tw = 0; hurtTower(s, tp, m.dmg * 1.6, s.mt, ev, m); }
    if (m.lt >= A.t) { m.la = ''; m.tw = 0; m.nx = C.gap * (mad ? CF.wave.out.mad.gap : 1); m.tn = 1; if (++m.ci >= C.seq.length) { m.ci = 0; chiefDo(m, 'tired'); ev.push({ k: 'sx', w: 'lTired', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }
    chiefIn(m, home, L); return;
  }
  const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1) * (mad ? CF.wave.out.mad.spd : 1); m.nx -= DT;
  if (home && !n) { if (lordGo(m, home, v * 1.4, 4)) { chiefDo(m, 'sleep'); m.fa = Math.atan2(H / 2 - m.y, W / 2 - m.x); } return; }
  const k = C.seq[m.ci], A = C[k], d = n ? dist(m, n) : 1e9;
  if (n && d <= T.aggro) {
    m.fa = dkTurn(m, Math.atan2(n.y - m.y, n.x - m.x));
    if (m.nx <= 0 && d <= A.far) return chiefDo(m, k);
    lordGo(m, n, v, T.r + R + 26); chiefIn(m, home, L); return;
  }
  if (tp && tp.hp > 0) { m.fa = Math.atan2(tp.y - m.y, tp.x - m.x); if (lordGo(m, tp, v, TOWER_R + T.r + 20) && m.nx <= 0) { chiefDo(m, 'attack'); m.tw = 1; } }
}
function chiefIn(m, home, L) {   // 소굴의 주인은 소굴 안에서만 움직인다
  if (!home) { m.x = Math.max(40, Math.min(W - 40, m.x)); m.y = Math.max(LANE_T + 30, Math.min(LANE_B - 30, m.y)); return; }
  const d = dist(m, home); if (d > L.stay) { const q = Math.max(L.stay, d - 6); m.x = home.x + (m.x - home.x) / d * q; m.y = home.y + (m.y - home.y) / d * q; }
}
// 네 소굴: s.lr[k] = 0 자고 있음 · 1 깨어남 · 2 + 남은 초 = 이겨서 비어 있음. 자는 동안 웨이브만큼, 다시 나올 때마다 더 세진다
function stepLair(s, ev) {
  if (DARKM) stepDark(s, ev); const L = lairC(); if (!L.on) return; if (!s.lr) s.lr = L.at.map(() => 0); const more = (s.n || 1) - 1;
  L.at.forEach(([x, y, ty], k) => {
    if (s.lr[k] >= 2) { if ((s.lr[k] -= DT) > 2) return; s.lr[k] = 0; ev.push({ k: 'lair', w: 'back', i: k, x, y }); }
    let m = s.m.find(m => m.lair === k + 1 && m.hp > 0); const T = MT[ty], w = Math.max(1, s.wave), ez = wvEase(w), n = lairK(s.p[0], k), hp = T.hp * CF.wave.out.hp[k] * CF.wave.out.ppl[more] * (L.hpk ? L.hpk[k] : 1) * ez * (1 + L.hpW * (w - 1)) * (1 + L.bHp * n) * (1 + CF.wave.nHp * more), dm = T.dmg * CF.wave.out.dmg[k] * CF.wave.out.pdm[more] * ez * (1 + L.dmgW * (w - 1)) * (1 + L.bDmg * n);
    if (!m) { m = { id: s.nid++, tm: s.nt, ty, lair: k + 1, x, y, hx: x, hy: y, ag: -1, hp, mhp: hp, dmg: dm, exp: Math.round(T.exp * CF.wave.out.exp), la: 'sleep', fa: Math.atan2(H / 2 - y, W / 2 - x), cd: 1, sp: 0, wind: 0, rest: 0, gnd: 0, dig: 0, el: '', slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0, lw0: w }; s.m.push(m); }
    s.lr[k] = m.la === 'sleep' ? 0 : 1;
    if (m.la === 'sleep' && m.lw0 !== w) { m.hp = hp * m.hp / m.mhp; m.mhp = hp; m.dmg = dm; m.lw0 = w; m.exp = Math.round(T.exp * CF.wave.out.exp * (1 + WAVE_EXPK * (w - 1))); }
  });
}
function lairWin(s, m, by, ev) {   // 혜택은 둘 다 받고 한 판 끝까지 간다
  const k = m.lair - 1, T = s.t[0], n = Math.min(7, lairK(s.p[0], k) + 1), L = lairC(), o0 = DARKM ? [1, 2, 3].filter(t => !dkOpen(s, t)) : []; s.lr[k] = 2 + L.back; for (let i = 0; i < heroN(s); i++) s.p[i].lb = (s.p[i].lb || 0) & ~(7 << 3 * k) | n << 3 * k;
  if (k === 0 && n <= L.most) { const a = T.mhp * L.tow * (n > 1 ? L.again : 1); T.mhp += a; if (T.hp > 0) T.hp += a; }
  ev.push({ k: 'lair', w: 'win', i: k, n, b: by, x: Math.round(m.x), y: Math.round(m.y) }); for (const t of o0) if (dkOpen(s, t)) dkEv(ev, 'tier', m, { t });
}
// ---------- 원정 웨이브 (시안 103 가가가, 2026-12-27 사용자): 보라 문 부수기 · 거울 그림자 · 틈 안 결전. 수치는 CF.wave.nest·duel·rift, 화면은 exped.js ----------
// 보라 문 (v90, 그전에는 문 앞 둥지라 이름이 nest다): s.ns[문] = 0 못 부숨 · 1 부술 수 있음 · 2 부서짐(틈 안 결전까지 몬스터가 안 나옴), s.no 부술 수 있는 남은 초, s.nk 마지막으로 연 우두머리 웨이브. 부술 수 있는 문은 숲 편 몬스터 'C'이고 m.nk = 문 + 1 (지키는 몬스터도 같다)
const nestAt = k => DARKM ? { x: DKMAP.nest[k & 1][0], y: DKMAP.nest[k & 1][1] } : ({ x: W / 2 + [1, -1, 0, 0][k] * CF.wave.nest.at[0], y: H / 2 + [0, 0, -1, 1][k] * CF.wave.nest.at[1] });
const gateShut = s => s.ns ? s.ns.filter(v => v === 2).length : 0, gateOpen = s => (DARKM ? [0, 1] : [0, 1, 2, 3]).filter(k => !s.ns || s.ns[k] !== 2);
const wvMon = (s, ty, x, y, hp, dmg, o) => { const m = { id: s.nid++, tm: s.mt, ty, x, y, hp, mhp: hp, dmg, exp: 0, cd: .6, sp: (MT[ty].sp || 0) * .5, wind: 0, dig: 0, fa: 0, big: 0, rest: 0, gnd: 0, el: '', slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0, ...o }; s.m.push(m); return m; };
const wvHp = (s, w) => wvEase(w) * (1 + WAVE_HPK * (w - 1)) * WAVE_HP2 * (1 + CF.wave.nHp * ((s.n || 1) - 1)), wvDm = w => wvEase(w) * (1 + WAVE_DMGK * (w - 1));
function nestKids(s, k, L, hk, exp) {
  const N = CF.wave.nest, a = nestAt(k), w = Math.max(1, s.wave), c = { x: W / 2, y: H / 2 }, d = dirTo(a, c);
  L.forEach((ty, j) => { const o = (j - (L.length - 1) / 2) * 62, q = N.r + 50, x = a.x + d[0] * q - d[1] * o, y = a.y + d[1] * q + d[0] * o; wvMon(s, ty, x, y, MT[ty].hp * wvHp(s, w) * hk, MT[ty].dmg * wvDm(w) * N.gd, { tm: s.nt, nk: k + 1, hx: x, hy: y, ag: -1, exp }); });
}
function nestOpen(s, ev, L, t) {   // L·t: 수정 열쇠로 그 문만 t초 연다
  const N = CF.wave.nest, w = Math.max(1, s.wave), hp = N.hp * (1 + N.hpW * Math.max(0, w - N.from)) * wvEase(w) * (1 + WAVE_HPK * (w - 1)) * WAVE_HP2 * N.ppl[Math.min(4, s.n || 1) - 1]; s.no = t || N.open;
  for (const k of L || gateOpen(s)) { const a = nestAt(k); s.ns[k] = 1; wvMon(s, 'C', a.x, a.y, hp, 0, { tm: s.nt, nk: k + 1, hx: a.x, hy: a.y, px: a.x, py: a.y, ag: -1, exp: 0, sp: N.every }); nestKids(s, k, N.g, N.ghp, Math.round(MT.z.exp * CF.wave.exp)); }
  ev.push({ k: 'nest', w: 'open' });
}
function nestShut(s) { s.no = 0; s.ns = s.ns.map(v => v === 1 ? 0 : v); s.m = s.m.filter(m => !m.nk); }
function nestBroke(s, m, by, ev) {   // 그 문은 부서지고, 나머지 문은 다시 단단해진다
  const k = m.nk - 1; m.hp = 0; if (s.ns[k] !== 1) return; s.ns[k] = 2; for (const o of s.m) if (o.nk) o.hp = 0; s.no = 0; s.ns = s.ns.map(v => v === 1 ? 0 : v);
  for (let i = 0; i < heroN(s); i++) s.p[i].spt += CF.wave.nest.pts;
  if (s.gates) { s.gates = s.gates.filter(g => g !== k); if (!s.gates.length) s.gates = gateOpen(s).slice(0, 1); }
  bxDrop(s, m.x, m.y, ev); ev.push({ k: 'nest', w: 'broke', i: k, b: by, x: Math.round(m.x), y: Math.round(m.y), n: gateShut(s) });
  if (gateShut(s) >= GN()) { s.wave = WAVE_N - 1; s.due = 0; s.mq = []; s.dq = []; s.clr = 1; s.next = s.time + WAVE_GAP; for (const o of s.m) if (o.tm === s.mt) o.hp = 0; }   // 네 문을 다 부숨: 바로 마지막 싸움
}
function stepNest(s, ev) {
  const N = CF.wave.nest; if (!N.on) return; if (!s.ns) s.ns = Array(GN()).fill(0); for (let i = 0; i < heroN(s); i++) stepHome(s, i, ev);
  if (s.nq && !(s.no > 0)) { s.nq = 0; nestOpen(s, ev); }
  if (!(s.no > 0)) return; s.no -= DT;
  if (s.no <= 0) { nestShut(s); ev.push({ k: 'nest', w: 'shut' }); return; }
  const hs = s.p.filter((p, i) => i < heroN(s) && p.hp > 0 && !(p.hide > 0));
  for (const m of s.m) {
    if (!m.nk || m.hp <= 0) continue;
    if (m.ty !== 'C') { if (!(m.ag >= 0)) { const p = hs.filter(p => dist(p, m) < 230).sort((a, b) => dist(a, m) - dist(b, m))[0]; if (p) m.ag = s.p.indexOf(p); } continue; }
    if (!hs.some(p => dist(p, m) < N.see) || (m.sp -= DT) > 0) continue; m.sp = N.every;
    if (s.m.filter(o => o.nk === m.nk && o.ty !== 'C' && o.hp > 0).length + N.kid.length <= N.max) { nestKids(s, m.nk - 1, N.kid, N.khp, 1); ev.push({ k: 'nest', w: 'kid', i: m.nk - 1 }); }
  }
}
// 귀환: 보라 문이나 소굴 옆에서 싸우지 않고 가만히 서 있으면 타워로 돌아간다. p.hm 서 있은 초, p.hcd 다시 쓸 때까지
function stepHome(s, i, ev) {
  const p = s.p[i], C = CF.wave.nest.home, still = p.x === p.hx0 && p.y === p.hy0; p.hx0 = p.x; p.hy0 = p.y; if (p.hcd > 0) p.hcd = Math.max(0, p.hcd - DT);
  const near = still && !(p.hno && dist(p, p.hno) < 40) && p.hp > 0 && !(p.hcd > 0) && !(p.stun > 0) && !(p.atk > 0) && p.calm > .1 && ([0, 1, 2, 3].some(k => dist(p, nestAt(k)) < C.r) || lairC().at.some(a => Math.hypot(p.x - a[0], p.y - a[1]) < C.r));
  if (!near) { p.hm = 0; return; } if ((p.hm = (p.hm || 0) + DT) < C.t) return;
  const at = startAt(i); ev.push({ k: 'nest', w: 'home', b: i, x: Math.round(p.x), y: Math.round(p.y) }); Object.assign(p, { tb: 0, hm: 0, hcd: C.cd, x: at[0], y: at[1], cx: undefined }); p.tp = (p.tp || 0) + 1;
}
// ---- 틈 안 결전 (웨이브 30): s.rf = { k 나온 우두머리 수, t 다음까지, tw 들어올 때 타워 체력 비율, rv 되살아나기 남은 횟수, ad 졸개까지, up 모두 쓰러진 뒤 일어나기까지, all 네 문을 다 부숨 }. 부순 문까지 네 문 모두에서 들어온다 (v90 사용자). 영웅은 p.ar 안에서만 움직인다 ----
const riftGate = k => ({ x: W / 2 + [1, -1, 0, 0][k] * (CF.wave.rift.r - 26), y: H / 2 + [0, 0, -1, 1][k] * (CF.wave.rift.r - 26) });
const RTW = { x: 0, y: 0, hp: 0, tm: 0, k: 'r' };   // 틈 안에는 타워가 없다: 몬스터는 타워 대신 가까운 영웅에게 간다
function rfTp(s, m) { const p = s.p[nearHero(s, m)]; RTW.x = p && p.hp > 0 ? p.x : W / 2; RTW.y = p && p.hp > 0 ? p.y : H / 2; return RTW; }
const gatePt = (s, k) => s.rf ? [riftGate(k).x, riftGate(k).y] : GATES[k];
function riftOpen(s, ev) {
  const C = CF.wave.rift, T = s.t[0], q = T.hp / T.mhp; s.wave = WAVE_N; s.clr = 0; s.due = 0; s.no = 0; s.mq = []; s.dq = []; s.cp = []; s.lr = s.lr && s.lr.map(() => 2); s.bx = []; s.br = null; s.sd = []; s.tn = []; s.fr = null; s.gates = [0, 1, 2, 3]; s.wel = [pickOf(ELS)];
  s.rf = { k: 0, t: C.first, tw: q, rv: q > C.life[0] ? 2 : q > C.life[1] ? 1 : 0, ad: C.add.first, up: 0, all: gateShut(s) >= GN() ? 1 : 0, bk: s.fxd ? 0 : 1 };   // bk: 타워를 한 번도 안 고쳤으면 검은 용
  s.m = s.m.filter(m => m.summon); s.pr = []; s.zn = []; s.cq = []; s.fz = []; s.fo = []; s.evH = s.evP = s.evL = s.evF = s.evD = s.evB = null; ev4Clear(s); T.hp = 0;
  for (let i = 0; i < heroN(s); i++) { const p = s.p[i], w = s.wp[i]; if (w.gone) continue; if (p.spin) endWhirl(p, spinSl(p)); wakeUp(p, p.mhp); const at = startAt(i); Object.assign(p, { mp: p.mmp, x: at[0], y: at[1], ar: C.r, cx: undefined, pend: null, rw: null, hq: null, inv: 1.5, hm: 0 }); p.tp = (p.tp || 0) + 1; Object.assign(w, { dead: 0, rsp: 0, rv: 0 }); }
  for (const m of s.m) { m.x = s.p[m.tm] ? s.p[m.tm].x : W / 2; m.y = H / 2 + 40; }
  ev.push({ k: 'rift', w: 'open', n: s.gates.length, r: s.rf.rv });
}
function stepRift(s, ev) {
  if (DARKM) stepRelic(s, ev); const C = CF.wave.rift, F = s.rf, more = (s.n || 1) - 1, up = s.p.filter((p, i) => i < heroN(s) && !s.wp[i].gone && p.hp > 0), al = s.m.filter(m => m.tm === s.mt && m.hp > 0);
  for (const p of s.p) p.ar = C.r; shareMaw(s);
  for (const m of al) { const d = Math.hypot(m.x - W / 2, m.y - H / 2), l = C.r + (m.ty === 'Y' ? 60 : 10); if (d > l) { m.x = W / 2 + (m.x - W / 2) / d * l; m.y = H / 2 + (m.y - H / 2) / d * l; if (m.px !== undefined) { m.px = m.x; m.py = m.y; } } }
  if (!up.length) {   // 모두 쓰러짐: 되살아나기가 남았으면 up초 뒤 함께 일어난다
    if (!(F.up > 0)) { for (let i = 0; i < heroN(s); i++) if (!s.wp[i].dead && !s.wp[i].gone) { s.wp[i].dead = 1; s.deaths = (s.deaths || 0) + 1; } if (!F.rv) { s.over = true; s.winner = 1; s.why = '틈 안에서 모두 쓰러짐'; return; } F.rv--; F.up = C.up; ev.push({ k: 'rift', w: 'down', r: F.rv, t: C.up }); return; }
    if ((F.up -= DT) > 0) return; F.up = 0; s.zn = s.zn.filter(z => foes(s, z.o, s.mt));
    for (let i = 0; i < heroN(s); i++) { const p = s.p[i], w = s.wp[i], at = startAt(i); if (w.gone) continue; wakeUp(p, p.mhp); Object.assign(p, { x: at[0], y: at[1], cx: undefined, inv: 2 }); p.tp = (p.tp || 0) + 1; Object.assign(w, { dead: 0, rsp: 0, rv: 0 }); ev.push({ k: 'rs', b: i }); } return;
  }
  for (let i = 0; i < heroN(s); i++) {   // 혼자 쓰러진 사람은 친구가 옆에 서서 살린다
    const p = s.p[i], w = s.wp[i], K = CF.wave.co; if (p.hp > 0 || w.gone) continue;
    if (!w.dead) { w.dead = 1; w.rv = 0; w.rsp = 0; s.deaths = (s.deaths || 0) + 1; ev.push({ k: 'die', t: 0, b: i }); continue; }
    const j = palI(s, i), f = s.p[j]; w.rv = f && f.hp > 0 && dist(f, p) <= K.r ? w.rv + DT : Math.max(0, w.rv - DT * .5);
    if (w.rv >= K.rev) { w.dead = w.rv = 0; s.saves = (s.saves || 0) + 1; wakeUp(p, p.mhp * K.hp); ev.push({ k: 'rev', b: i, a: j }); }
  }
  const boss = al.some(m => m.rb), A = C.add;
  if (!boss) {
    if (F.k > C.boss.length) { for (const m of al) m.hp = 0; s.over = true; s.winner = 0; s.why = F.bk ? '검은 용에게 인정받음' : '틈의 불용을 쓰러뜨림'; return; }
    if (F.b) { F.b = 0; F.t = C.gap; ev.push({ k: 'rift', w: 'next', n: F.k }); } if ((F.t -= DT) > 0) return;
    const last = F.k === C.boss.length, ty = last ? 'Y' : C.boss[F.k], w = WAVE_N, hp = last ? MT.Y.hp * wvEase(w) * WAVE_HP2 * (1 + CF.wave.dragon.nHp * more) * C.dhp : MT[ty].hp * wvHp(s, w) * C.hp;
    F.k++; F.b = 1; const at = riftGate(pickOf([0, 1, 2, 3])); wvMon(s, ty, last ? W / 2 : at.x, last ? H / 2 - 240 : at.y, hp, MT[ty].dmg * wvDm(w) * (last ? 1 : C.dmg), { rb: 1, old: 1, el: last ? 'fire' : s.wel[0] });
    ev.push({ k: 'rift', w: 'boss', n: F.k, ty }); return;
  }
  if ((F.ad -= DT) > 0) return; F.ad = A.every;
  for (const k of [0, 1, 2, 3]) for (let j = 0; j < A.n[Math.min(3, more)]; j++) { if (s.m.filter(m => m.tm === s.mt && m.hp > 0).length >= A.max) return; const ty = pickOf(A.t), a = riftGate(k); wvMon(s, ty, a.x + j * 20, a.y + j * 20, MT[ty].hp * wvHp(s, WAVE_N) * A.hp, MT[ty].dmg * wvDm(WAVE_N) * A.dmg, { el: s.wel[0], cd: .8 }); }
}
// ---- 거울 그림자 (웨이브 12·22 뒤): 영웅마다 따로 작은 판 하나(s.du.L[i])에서 자기와 똑같은 그림자와 싸운다. 본판은 그동안 멈춘다 ----
// 작은 판: p[0] 나, p[1] 그림자, g.dl = { i 주인, hold 준비, t 남은 초, fin 0 싸우는 중·1 이김·2 짐 }, g.ev 그 판에서 난 일 (쓰는 쪽이 비운다)
const heroCopy = p => { const q = JSON.parse(JSON.stringify(p)); return Object.assign(newPlayer(1), q, { pend: null, rw: null, hq: null }); };
function duelMake(s, i) {
  const D = CF.wave.duel, g = soloFrom(s, i), p = g.p[0], w = Math.max(1, s.wave); Object.assign(g, { dl: { i, hold: D.hold, t: D.t, fin: 0 }, ev: [], cp: [], wave: w, time: s.time, next: 1e9, clr: 1, mt: 9, nt: 8, mb: Object.assign(newPlayer(1), { hp: 0, x: W + 600, el: 'fire' }) }); g.lr = g.ns = g.bx = g.br = undefined; g.t[0].hp = 0;
  p.el = bodyEl(p); p.lp = p.lp.filter(k => k !== 'twin'); p.pk = { q: [], of: [], rr: 0 }; Object.assign(p, { x: W / 2 - 130, y: H / 2, fx: 1, fy: 0, ar: D.r, hp: p.mhp, mp: p.mmp }); const q = g.p[1] = heroCopy(p); Object.assign(q, { x: W / 2 + 130, fx: -1, mhp: p.mhp * D.hp, hp: p.mhp * D.hp }); heroPs(g); return g;
}
function duelOpen(s, ev) {
  s.du = { L: s.p.map((p, i) => i < heroN(s) && !s.wp[i].gone ? duelMake(s, i) : null), end: CF.wave.duel.end }; s.pr = []; s.zn = [];
  ev.push({ k: 'du', w: 'open' });
}
function shadeBot(g) {   // 그림자: 내 직업의 거리에서 돌며 스킬을 쓰고, 예고를 보면 비켜선다
  const b = g.p[1], me = g.p[0], D = CF.wave.duel, d = dist(b, me), far = Math.min(150, basicRange(b) * .8), a = d > 1 ? dirTo(me, b) : [1, 0], sd = Math.sin(g.time * .7) > 0 ? .5 : -.5;
  const tx = me.x + a[0] * far - a[1] * far * sd, ty = me.y + a[1] * far + a[0] * far * sd, dx = tx - b.x, dy = ty - b.y, n = Math.hypot(dx, dy), inp = { mx: n > 12 ? dx / n : 0, my: n > 12 ? dy / n : 0 };
  if (!(b.stun > 0) && !hid(me) && d < 280 && Math.random() < D.cast) { const L = b.sk.map((x, k) => x.cd <= 0 && !SK[x.id].inv && SK[x.id].cat !== 'aura' && b.mp >= manaOf(b, x) ? k : -1).filter(k => k >= 0); if (L.length) inp.sk = pickOf(L); }
  const th = threatDir(g, 1); if (th) { inp.mx = th[0]; inp.my = th[1]; const k = !(b.lock > 0) && !(b.stun > 0) && Math.random() < .3 ? rollSlot(b) : -1; if (k >= 0) inp.sk = k; }
  return botSpin(g, 1, inp);
}
function duelIn(s, i, inp) { const g = s.du && s.du.L[i]; if (!g) return; if (inp.seq) g.p[0].seq = inp.seq; if (g.dl.fin || g.dl.hold > 0) return; stepMove(g.p[0], inp, DT); useSkill(g, 0, inp, g.ev); }   // i번 영웅이 누른 것
function duelView(s, i) {   // i번 사람이 볼 판: 자기 판, 먼저 끝나고 1.5초가 지나면 아직 싸우는 친구의 판
  const U = s.du, V = U.v || (U.v = []), L = U.L, g = L[V[i] ?? i]; if (V[i] === undefined) V[i] = L[i] ? i : L.findIndex(Boolean);
  if (!g || (g.dl.fin && g.dl.fa > 1.5)) { const k = L.findIndex(x => x && !x.dl.fin); if (k >= 0) V[i] = k; } return V[i];
}
function stepDuel(s, ev) {
  const U = s.du; let run = 0;
  U.L.forEach((g, i) => {
    if (!g) return; if (g.dl.fin) { g.dl.fa = (g.dl.fa || 0) + DT; return; } const D = g.dl; if (s.wp[i].gone && ((s.aw && s.aw[i] < 0) || (D.t -= DT) <= 0)) { D.t = Math.max(0, D.t); D.fin = 2; return; } run = 1; if (s.wp[i].gone) return;   // 잠깐 끊긴 친구: 시간만 흐르고, 돌아오면 이어서 싸운다
    if (D.hold > 0) { if ((D.hold -= DT) <= 0) g.ev.push({ k: 'du', w: 'go' }); return; }
    const inp = shadeBot(g); stepMove(g.p[1], inp, DT); useSkill(g, 1, inp, g.ev); stepWorld(g, g.ev); D.t -= DT;
    const [a, b] = g.p, x = a.hp <= 0, y = b.hp <= 0; if (!x && !y && D.t > 0) return;
    D.t = Math.max(0, D.t); D.fin = (y && !x) || (x === y && a.hp / a.mhp > b.hp / b.mhp) ? 1 : 2; g.ev.push({ k: 'du', w: 'fin', r: D.fin });
  });
  if (run || (U.end -= DT) > 0) return;
  const r = U.L.map(g => g ? g.dl.fin : 0); s.du = null; s.dn = (s.dn || 0) + 1; s.next = Math.max(s.next, s.time + WAVE_GAP); ev.push({ k: 'du', w: 'end', r }); r.forEach((v, i) => { if (v === 1 && !s.wp[i].gone) addPick(s, i, 'mr', ev); });
}
const offerMr = p => { const L = shuffle(p.sk.map((x, k) => k).filter(k => p.sk[k].lv < SK_MAX)).slice(0, CARD_N).map(k => ['p', k]); return L.length ? L : [['h']]; };   // 겨루기에서 이김: 스킬 하나를 골라 한 단계
// 이긴 판의 결말 (시안 118): black 밤의 손님(타워를 한 번도 안 고침) · dawn 새벽(네 문을 다 부숨) · red 붉은 불용(보통) · both 나란히(함께, 아무도 안 쓰러짐). 맨 앞과 both만 장면으로 보여 준다. 화면은 ending.js
function waveEnds(s) {
  if (s.mode !== 'wave' || !s.over || s.winner !== 0 || !s.rf) return []; const L = [...(s.rf.bk ? ['black'] : []), ...(s.rf.all ? ['dawn'] : [])]; if (!L.length) L.push('red');
  if (s.co && s.n > 1 && !(s.deaths > 0) && !s.wp.some(w => w.gone)) L.push('both'); return L;
}
// 손님에게: 문 넷 · 남은 초 · 틈 · 귀환 · 타워를 고친 적이 있는지
const packEx = s => s.ns ? [s.ns, r1(s.no || 0), s.rf ? [s.rf.k, r1(s.rf.t), r2(s.rf.tw), s.rf.rv, r1(s.rf.up), s.rf.all, s.rf.bk] : 0, s.p.map(p => r1(p.hm || 0)), s.p.map(p => Math.ceil(p.hcd || 0)), s.nk || 0, s.dn || 0, s.fxd ? 1 : 0].concat(DARKM ? [packDk(s)] : []) : 0;
function unpackEx(s, a) { if (!a) return; s.ns = a[0]; s.no = a[1]; s.rf = a[2] ? { k: a[2][0], t: a[2][1], tw: a[2][2], rv: a[2][3], up: a[2][4], all: a[2][5], bk: a[2][6] } : null; s.nk = a[5]; s.dn = a[6]; s.fxd = a[7]; unpackDk(s, a[8]); s.p.forEach((p, i) => { p.hm = a[3][i]; p.hcd = a[4][i]; p.ar = s.rf ? CF.wave.rift.r : 0; }); }
// ---------- 웨이브 아이템 (시안 105 가나가가, 2026-12-27 사용자): 큰 것을 잡으면 보물 상자, 먼저 닿은 사람만 하나, 전환 버튼으로 한 번씩 쓴다. 수치는 CF.wave.item, 화면은 item.js ----------
// 가방 p.bg = 여섯 칸, 칸마다 0 또는 [종류 번호, 개수] · p.bl 마지막에 받은 종류 · p.bw 받은 깃털 수 · 땅의 상자 s.bx = [{ id, x, y }] · 막힌 문 s.br = 문마다 남은 초. 겨루기(거울 그림자)에서는 못 쓴다
const ITK = ['hp', 'mp', 'fix', 'home', 'bar', 'time', 'wing', 'key', 'seed', 'vamp', 'pig', 'ring', 'frost', 'flare', 'twin', 'amu'], itT = (s, t) => t > s.time && s.mode === 'wave' && !s.dl, itOn = s => s.mode === 'wave' && CF.wave.item.on > 0 && !s.dl, bagN = p => p.bg.reduce((a, q) => a + (q ? q[1] : 0), 0), bagAt = (p, k) => p.bg.findIndex(q => q && ITK[q[0]] === k);
const GDIR = [[1, 0], [-1, 0], [0, -1], [0, 1]], gDir = k => DARKM ? dirTo({ x: W / 2, y: H / 2 }, nestAt(k)) : GDIR[k], barAt = () => DARKM ? CF.wave.dark.bar : CF.wave.item.bar.at, axOf = (m, k) => { const g = gDir(k); return (m.x - W / 2) * g[0] + (m.y - H / 2) * g[1]; }, barOn = (m, k) => { const g = gDir(k); return axOf(m, k) >= barAt() && Math.abs((m.x - W / 2) * g[1] - (m.y - H / 2) * g[0]) < 240; };   // 문 쪽으로 가운데에서 떨어진 거리
const bxBoss = (s, m) => m.tm === s.mt && !m.old && (m.ty === 'e' ? s.wave === 5 : 'BQkw56789'.includes(m.ty));
function bxDrop(s, x, y, ev) {
  if (!itOn(s) || s.rf) return; const n = CF.wave.item.n[Math.min(4, s.n || 1) - 1] + (DARKM && lairK(s.p[0], 5) ? lairC().crow : 0); s.bx = s.bx || [];
  for (let j = 0; j < n; j++) { let X = Math.max(50, Math.min(W - 50, x + (j - (n - 1) / 2) * 90)), Y = Math.max(LANE_T + 40, Math.min(LANE_B - 40, y)); const d = Math.hypot(X - W / 2, Y - H / 2), k = 110; if (d < k) { X = W / 2 + (d > 1 ? (X - W / 2) / d : 0) * k; Y = H / 2 + (d > 1 ? (Y - H / 2) / d : 1) * k; }
    if (s.ns && DARKM) { for (let q = 0; q < 2; q++) { const a = nestAt(q), u = gDir(q); if (Math.hypot(X - a.x, Y - a.y) < 150) { const w = (j - (n - 1) / 2) * 60; X = a.x - u[0] * 160 - u[1] * w; Y = a.y - u[1] * 160 + u[0] * w; } } } else if (s.ns) for (let q = 0; q < 4; q++) { const a = nestAt(q); if (Math.hypot(X - a.x, Y - a.y) < 150) { const u = GDIR[q], w = q < 2 ? Y - a.y : X - a.x; X = a.x - u[0] * 160 + (q < 2 ? 0 : w); Y = a.y - u[1] * 160 + (q < 2 ? w : 0); } }   // 둥지 안은 걸어서 못 들어가니 타워 쪽 길 위로
    /* 바위벽 안이면 바깥으로 */ const h = { x: X, y: Y }; clampP(h); const b = { id: s.nid++, x: Math.round(h.x), y: Math.round(h.y) }; s.bx.push(b); ev.push({ k: 'it', w: 'box', x: b.x, y: b.y }); }
  while (s.bx.length > 8) s.bx.shift();
}
function bagPut(p, k) {   // 같은 것은 cap개까지 한 칸에. 못 넣으면 false
  const q = p.bg.find(q => q && q[0] === k && q[1] < CF.wave.item.cap); if (q) { q[1]++; return true; }
  const n = p.bg.findIndex(q => !q); if (n < 0) return false; p.bg[n] = [k, 1]; return true;
}
function itemRoll(s, p) {   // 상자에서 나올 것: 안 가진 것이 잘 나오고, 방금 받은 것은 드물다. 지금 쓸모없는 것은 안 나온다
  const C = CF.wave.item, full = !p.bg.includes(0), L = ITK.map((id, k) => {
    const own = p.bg.some(q => q && q[0] === k), room = p.bg.some(q => q && q[0] === k && q[1] < C.cap) || !full;
    if (!room || (id === 'wing' && (own || (p.bw || 0) >= C.wing.max)) || (id === 'key' && (!s.ns || s.wave < C.key.from || s.wave > WAVE_N - 4 || gateShut(s) >= GN())) || (id === 'pig' && s.p.some((o, j) => bagAt(o, 'pig') >= 0 && !(s.wp && s.wp[j] && s.wp[j].gone))) || ((id === 'pig' || id === 'seed') && s.wave > C.seed.to - 1)) return 0;
    return (C.wt[id] || 1) * (own ? 1 : 2) * (p.bl === k ? .25 : 1);
  });
  let r = Math.random() * L.reduce((a, b) => a + b, 0); if (!(r > 0)) return -1; for (let k = 0; k < L.length; k++) if ((r -= L[k]) < 0) return k; return -1;
}
function itemUse(s, i, n, ev) {   // n번째 칸을 쓴다. 지금 쓸 데가 없으면 쓰지 않고 돌려준다
  const p = s.p[i], q = p.bg[n], C = CF.wave.item; if (!q || !itOn(s) || s.camp || s.over || s.du || !(p.hp > 0)) return false;
  const id = ITK[q[0]], T = s.t[0], no = () => { ev.push({ k: 'it', w: 'no', b: i, i: q[0], n }); return false; }, e = { k: 'it', w: 'use', b: i, i: q[0], x: Math.round(p.x), y: Math.round(p.y) }; if (p.stun > 0 || p.frz > 0 || p.fear > 0 || p.frog > 0) return no();
  if (id === 'hp') { if (p.hp >= p.mhp - .5) return no(); p.hp = Math.min(p.mhp, p.hp + p.mhp * C.hp); }
  else if (id === 'mp') { if (p.mp >= p.mmp - .5) return no(); p.mp = Math.min(p.mmp, p.mp + p.mmp * C.mp); }
  else if (id === 'fix') { if (s.rf || !(T.hp > 0) || T.hp >= T.mhp) return no(); s.fxd = (s.fxd || 0) + 1; T.hp = Math.min(T.mhp, T.hp + C.fix); }
  else if (id === 'home') { if (s.rf || p.root > 0 || dist(p, T) < 200) return no(); const at = startAt(i); if (p.spin) endWhirl(p, spinSl(p)); Object.assign(p, { x: at[0], y: at[1], cx: undefined, dashT: 0, teleT: 0, tb: 0, kt: 0, pend: null, hq: null, hm: 0 }); p.tp = (p.tp || 0) + 1; }
  else if (id === 'bar') {   // 몬스터가 아직 선 밖에 있는 길 가운데 가까운 것
    if (s.rf || !s.gates || s.clr) return no(); s.br = s.br || [0, 0, 0, 0];
    const L = s.gates.filter(k => !(s.br[k] > 0) && ((s.mq && s.mq.length) || s.m.some(m => m.hp > 0 && m.tm === s.mt && !lpBig(m) && barOn(m, k)))).sort((a, b) => dist(p, nestAt(a)) - dist(p, nestAt(b))); if (!L.length) return no();
    const k = L[0], a = barAt(k); s.br[k] = C.bar.t; for (const m of s.m) if (m.gb === k + 1) m.gb = 0; e.g = k; e.x = Math.round(W / 2 + gDir(k)[0] * a); e.y = Math.round(H / 2 + gDir(k)[1] * a);
  }
  else if (id === 'time') {
    const L = s.m.filter(m => m.hp > 0 && !m.summon && (m.tm === s.mt || m.tm === s.nt) && m.ty !== 'C' && m.la !== 'sleep' && !m.dig && dist(p, m) <= C.time.r + MT[m.ty].r); if (!L.length) return no();
    for (const m of L) if (lpBig(m)) { if (!(m.slow > 0)) m.slowK = 0; m.slow = Math.max(m.slow || 0, C.time.t); m.slowK = Math.max(m.slowK || 0, C.time.big); } else m.stun = Math.max(m.stun || 0, C.time.t);
  }
  else if (id === 'key') { if (s.rf || !s.ns || s.wave < C.key.from || s.wave > WAVE_N - 2 || s.no > 0 || s.nq) return no(); const L = gateOpen(s).sort((a, b) => dist(p, nestAt(a)) - dist(p, nestAt(b))); if (!L.length) return no(); e.g = L[0]; nestOpen(s, ev, [L[0]], C.key.t); }
  else if (id === 'seed') { const b = seedB(s); if (s.rf || !(T.hp > 0) || b > C.seed.to || dist(p, T) > C.seed.r) return no(); s.sd = (s.sd || []).filter(q => dist(q, p) > 30); if (s.sd.length > 3) return no(); s.sd.push({ id: s.nid++, x: e.x, y: e.y, b, h: 0, o: i }); }
  else if (id === 'vamp') p.vp = s.time + C.vamp.t;
  else if (id === 'amu') p.amu = C.amu.t;
  else if (id === 'pig') { if (s.time < (p.pg || 0)) return no(); p.pg = s.time + C.pig.t; e.v = Math.round(EXP_NEED(p.lv) * C.pig.k); q[1]++; const v = e.v; for (const j of shareOf(s, i)) gainExp(s, j, v, ev); }   // 써도 남는다. 웨이브에는 돈이 없어 경험치를 준다. 웨이브는 모두 레벨이 같아야 하므로 함께 받고, 저금통은 한 판에 하나만 돈다
  else if (id === 'frost') p.fw = s.time + C.frost.t;
  else if (id === 'flare') { if (s.rf || !(T.hp > 0) || s.clr) return no(); s.fr = [s.time + C.flare.t, i]; s.frM = null; T.cd = Math.min(T.cd, .3); }
  else if (id === 'twin') {   // 첫 번째는 파란 문(아이템은 남는다), 두 번째는 짝이 되는 주황 문
    if (s.rf) return no(); s.tn = s.tn || []; const a = s.tn.find(q => q.o === i && !q.w);
    if (a) { if (dist(a, p) < C.twin.min) return no(); Object.assign(a, { u: e.x, v: e.y, w: s.wave + (s.clr ? 1 : 0) }); e.g = 2; p.tnL = 1; } else { s.tn = s.tn.filter(q => q.o !== i); s.tn.push({ o: i, x: e.x, y: e.y, u: 0, v: 0, w: 0 }); e.g = 1; q[1]++; }
  }
  else return no();   // 깃털은 쓰러질 때 저절로
  if (--q[1] <= 0) p.bg[n] = 0; ev.push(e); return true;
}
const seedB = s => s.wave - (s.clr ? 0 : 1), seedN = (s, q) => Math.max(0, Math.min(CF.wave.item.seed.n, seedB(s) - q.b));   // 지금까지 막은 웨이브 수 · 씨앗이 자란 칸 (다 자라면 seed.n)
function seedPick(s, q, i, ev) { s.p[i].spt++; q.h = -1; ev.push({ k: 'it', w: 'pick', b: i, x: q.x, y: q.y }); }
function stepSeed(s, ev) {
  const C = CF.wave.item.seed;
  for (const q of s.sd) {
    if (seedN(s, q) >= C.n) { const i = s.p.findIndex((p, j) => j < heroN(s) && p.hp > 0 && dist(p, q) <= CF.wave.item.r); if (i >= 0) seedPick(s, q, i, ev); continue; }
    if (s.m.some(m => m.tm === s.mt && m.hp > 0 && !m.dig && !flies(m) && dist(m, q) <= C.near + MT[m.ty].r) && (q.h += DT) >= C.hp) { q.h = -1; ev.push({ k: 'it', w: 'die', x: q.x, y: q.y }); }
  }
  s.sd = s.sd.filter(q => q.h >= 0);
}
function stepTwin(s, ev) {   // 쌍둥이 문: 그 웨이브가 끝나면 닫힌다. 나온 문에서 벗어나야 다시 들어간다
  s.tn = s.tn.filter(q => !q.w || !(s.wave > q.w || (s.wave === q.w && s.clr))); const C = CF.wave.item.twin;
  for (let i = 0; i < heroN(s); i++) {
    const p = s.p[i]; if (!(p.hp > 0) || s.wp[i].gone) continue; let on = 0;
    for (const q of s.tn) { if (!q.w) continue; const a = Math.hypot(p.x - q.x, p.y - q.y), b = Math.hypot(p.x - q.u, p.y - q.v); if (Math.min(a, b) > C.r + (p.tnL ? 30 : 0)) continue; on = 1;
      if (p.tnL || p.root > 0 || p.teleT > 0 || p.hq) continue; const [x, y] = a < b ? [q.u, q.v] : [q.x, q.y]; ev.push({ k: 'it', w: 'tp', b: i, x: Math.round(p.x), y: Math.round(p.y), tx: x, ty: y });
      Object.assign(p, { x, y, cx: undefined, dashT: 0, tb: 0, kt: 0, tnL: 1 }); p.tp = (p.tp || 0) + 1; break; }
    if (!on) p.tnL = 0;
  }
}
function frost(s, i, t, ev) {   // 서리 화살촉: 기본 공격이 가끔 느려지게 한다 (웨이브 아이템은 잠깐, 라인전 장비는 늘)
  const p = s.p[i], C = CF.wave.item.frost, w = itT(s, p.fw), k = w ? C.p : p.eq[12] && shopOn(s) ? eqV(p, 12) : 0; if (!k || immune(t) || ghostInv(t) || !(t.hp > 0) || Math.random() >= k) return;
  const v = w ? C.k * (lpBig(t) ? .5 : 1) : CF.shop.slow[0]; if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, v); t.slow = Math.max(t.slow || 0, w ? C.d : CF.shop.slow[1]); ev.push({ k: 'it', w: 'frost', x: Math.round(t.x), y: Math.round(t.y) });
}
function stepItem(s, ev) {   // 상자 줍기, 깃털
  if (!itOn(s)) return; const C = CF.wave.item; if (s.sd && s.sd.length) stepSeed(s, ev); if (s.tn && s.tn.length) stepTwin(s, ev); if (s.fr && s.fr[0] <= s.time) s.fr = s.frM = null;
  for (let i = 0; i < heroN(s); i++) {
    const p = s.p[i], w = s.wp[i]; if (w.gone) continue;
    if (!(p.hp > 0)) { const n = w.dead ? -1 : bagAt(p, 'wing'); if (n < 0) continue; p.bg[n] = 0; wakeUp(p, p.mhp * C.wing.hp); p.inv = Math.max(p.inv || 0, C.wing.inv); ev.push({ k: 'it', w: 'use', b: i, i: ITK.indexOf('wing'), x: Math.round(p.x), y: Math.round(p.y) }); continue; }
    if (!s.bx || !s.bx.length) continue; const b = s.bx.find(b => dist(p, b) <= C.r); if (!b) { p.bf = 0; continue; }
    const k = itemRoll(s, p); if (k < 0 || !bagPut(p, k)) { if (!p.bf) { p.bf = 1; ev.push({ k: 'it', w: 'full', b: i }); } continue; }   // 가방이 가득 차면 상자는 남는다
    p.bl = k; if (ITK[k] === 'wing') p.bw = (p.bw || 0) + 1; s.bx = s.bx.filter(q => q !== b); ev.push({ k: 'it', w: 'get', b: i, i: k, n: p.bg.findIndex(q => q && q[0] === k), x: b.x, y: b.y });
  }
}
function stepBar(s) {   // 빗장: 아직 밖에 있던 몬스터가 길목의 선을 못 넘는다. 큰 것은 못 막는다
  s.br.forEach((t, k) => {
    if (!(t > 0)) return; s.br[k] = Math.max(0, t - DT); const L = barAt(k), B = s.m.filter(m => m.tm === s.mt && m.hp > 0 && lpBig(m) && axOf(m, k) > L - 60);
    for (const m of s.m) { if (m.tm !== s.mt || !(m.hp > 0) || lpBig(m)) continue; const a = axOf(m, k); if (a >= L) { if (barOn(m, k)) m.gb = k + 1; } else if (m.gb === k + 1) { m.x += gDir(k)[0] * (L - a); m.y += gDir(k)[1] * (L - a); }
      if (m.gb === k + 1) for (const o of B) { const sx = gDir(k)[1] * (DARKM ? -1 : 1), sy = gDir(k)[0], q = (m.x - o.x) * sx + (m.y - o.y) * sy, r = MT[m.ty].r + MT[o.ty].r + 6; if (Math.abs(q) < r && dist(m, o) < r + 20) { const v = (q || (m.id % 2 ? 1 : -1)) > 0 ? 150 : -150; m.x += sx * v * DT; m.y += sy * v * DT; } } }   // 큰 것이 지나가게 옆으로 비킨다
  });
}
const packBag = p => p.bg.map(q => q ? q[0] * 4 + q[1] : 0).concat(p.bw || 0, p.bl ?? -1, p.pg || p.vp || p.fw ? [r1(p.pg || 0), r1(p.vp || 0), r1(p.fw || 0)] : []);
function unpackBag(p, a) { if (!a) return; p.bg = a.slice(0, 6).map(v => v ? [v >> 2, v & 3] : 0); p.bw = a[6]; p.bl = a[7]; p.pg = a[8] || 0; p.vp = a[9] || 0; p.fw = a[10] || 0; }
// ---- 야영지 정비 (시안 49 다, 2026-12-23 사용자): 싸움을 멈추고 점수를 스킬·타워·영웅에 나눠 쓴다. 화면은 camp.js ----
function campOpen(s, ev) {
  for (const q of s.sd || []) if (seedN(s, q) >= CF.wave.item.seed.n) { const i = s.wp[q.o] && !s.wp[q.o].gone ? q.o : s.wp.findIndex(w => !w.gone); if (i >= 0) seedPick(s, q, i, ev); } if (s.sd) s.sd = s.sd.filter(q => q.h >= 0);   // 다 자란 별 열매는 강화 타임 전에 저절로 받는다
  s.camp = 1; s.due = 0; s.cgo = 0; s.pr = []; s.zn = []; s.cq = []; s.fz = []; s.evH = s.evP = s.evL = s.evF = s.evD = s.evB = null; ev4Clear(s);
  for (let i = 0; i < heroN(s); i++) {
    const p = s.p[i], w = s.wp[i], off = w.gone; if (off && !(s.aw[i] > 0)) continue;   // 잠깐 끊긴 친구도 야영지에서 받는 것은 받아 둔다
    if (p.spin) endWhirl(p, spinSl(p));
    if (s.co && p.hp <= 0 && !off) wakeUp(p, p.mhp);
    Object.assign(p, { hp: off ? 0 : p.mhp, mp: p.mmp, x: off ? p.x : W / 2 + (i % 2 ? -WAVE_START : WAVE_START), y: H / 2 + (i < 2 ? 60 : -60), slow: 0, stun: 0, burn: 0, psn: 0, kt: 0, lock: 0, dashT: 0, teleT: 0, tb: 0, pend: null, rw: null, hq: null, rdy: 0 });
    Object.assign(w, { dead: 0, rsp: 0, rv: 0, undo: [], act: '' }); if (LP_W[s.wave]) lpGive(p, LP_W[s.wave]);
  }
  ev.push({ k: 'camp', w: s.wave });
}
const soOpen = p => p.so.length < SO_LV.length;   // 웨이브 속성: 여덟 가지 가운데 아무거나 한 판에 세 번까지. 같은 속성을 또 찍으면 세진다 (2026-12-28 사용자)
// 되돌리기: 영웅은 통째로, 타워는 내가 더한 만큼만 뺀다 (친구가 그 사이에 올린 것을 지우지 않게). tw = [체력, 최대 체력, 대포]
const campSave = (p, w, tw) => w.undo.push(JSON.stringify([p.spt, p.so, p.mhp, p.sk.map(x => [x.lv, x.pw, x.ef, x.id, x.fu || 0]), tw, w.fn, p.bu]));
const allRdy = s => s.p.every((q, j) => q.rdy || s.wp[j].gone);
function campGo(s) { s.camp = 0; s.cgo = 0; s.p.forEach((p, i) => { p.rdy = 0; if (s.wp[i].fn) { slotSwap(p, s.wp[i].fn[0], s.wp[i].fn[1], CF.fuse.nw.wave); s.wp[i].fn = 0; } s.wp[i].undo = []; s.wp[i].lv0 = p.lv; }); s.next = s.time + CF.wave.camp.go; if (s.ns) { const k = Math.floor(s.wave / 5) * 5; if (k >= CF.wave.nest.from && k > (s.nk || 0)) { s.nk = k; s.nq = 1; } } }
function stepCampWait(s) {   // 둘이 정비할 때: 한 명만 준비했으면 co.go초 뒤에 시작한다
  if (s.n < 2 || !s.p.some(p => p.rdy)) { s.cgo = 0; return; }
  if (!(s.cgo > 0)) s.cgo = CF.wave.co.go;
  if ((s.cgo -= DT) <= 0) campGo(s);
}
// a: ['p', 스킬 칸] 스킬 강화 (위력과 효율이 함께, 'f'도 같다) · ['fix'|'wall'|'gun'] 타워 · ['h'] 최대 체력 · ['e', 속성] 속성 고르기 (셋까지) · ['un'] 되돌리기 · ['u', 앞 칸, 뒤 칸] 융합 (점수 1) → ['nw', 스킬] 빈 칸에 넣을 새 스킬 · ['go'] 다음 웨이브 (둘이면 준비·준비 취소). 되면 true. i: 누가
function campAct(s, a, i = 0) {
  if (!s.camp || s.over || !Array.isArray(a)) return false;
  const p = s.p[i], w = s.wp[i], T = s.t[0], D = CF.wave.camp, k = a[0]; if (w.gone) return false;
  if (k === 'go') { if (s.n < 2) { campGo(s); return true; } p.rdy = p.rdy ? 0 : 1; if (allRdy(s)) campGo(s); return true; }
  if (s.n > 1 && p.rdy) return false;   // 준비한 뒤에는 취소하고 고친다
  if (k === 'un') {
    if (!w.undo.length) return false;
    const u = JSON.parse(w.undo.pop()), tw = u[4]; p.spt = u[0]; p.so = u[1]; p.el = bodyEl(p); p.mhp = p.hp = u[2];
    p.sk.forEach((x, i) => { [x.lv, x.pw, x.ef, x.id, x.fu] = u[3][i]; }); w.fn = u[5]; p.bu = u[6]; T.mhp -= tw[1]; T.hp = Math.min(T.mhp, Math.max(1, T.hp - tw[0])); if (tw[2]) T.gun--; if (tw[1]) T.wl--; if (tw[0] > 0 && !tw[1]) s.fxd--; if (tw[3]) T.ex = T.ex.map((v, j) => v - (TWK[j] === tw[3] ? 1 : 0)); w.act = 'un'; return true;
  }
  if (k === 'nw') { if (!w.fn || !w.fn.slice(1).includes(a[1])) return false; campSave(p, w, [0, 0, 0]); slotSwap(p, w.fn[0], a[1], CF.fuse.nw.wave); w.fn = 0; w.act = 'nw'; return true; }
  if (w.fn) return false;   // 융합한 뒤에는 새 스킬부터 고른다
  if (!(p.spt > 0)) return false;
  if (k === 'e') { if (!soOpen(p) || !ELS.includes(a[1])) return false; campSave(p, w, [0, 0, 0]); applyCard(s, i, a, []); p.spt--; w.act = a.join(); return true; }
  if (k === 'u') { if (!fuPairs(p).some(q => q[0] === a[1] && q[1] === a[2])) return false; campSave(p, w, [0, 0, 0]); fuse(s, i, a[1], a[2], []); p.spt--; w.fn = [a[2], ...offerFn(p, 'wave')]; w.act = 'u'; return true; }
  if (k === 'b') { if (!buSt(p) || !(a[1] >= 0 && a[1] < 5) || p.bu[a[1]] >= CF.wave.ba.cap) return false; campSave(p, w, [0, 0, 0]); p.bu = p.bu.map((v, j) => v + (j === a[1] ? 1 : 0)); p.spt--; w.act = a.join(); return true; }
  if (k === 'p' || k === 'f') { const sl = p.sk[a[1]]; if (!sl || sl.lv >= SK_MAX || (k === 'f' && isAura(sl.id))) return false; }
  else if (k === 'fix') { if (T.hp >= T.mhp) return false; }
  else if (TWK.includes(k)) { if (twX(T, TWK.indexOf(k)) >= D.tw.max) return false; }
  else if (k !== 'wall' && k !== 'gun' && k !== 'h') return false;
  const tw = k === 'fix' ? [Math.min(T.mhp, T.hp + D.fix) - T.hp, 0, 0] : k === 'wall' ? [D.wall, D.wall, 0] : [0, 0, k === 'gun' ? 1 : 0, TWK.includes(k) ? k : 0];
  campSave(p, w, tw); p.spt--; w.act = a.join();
  if (k === 'fix') s.fxd = (s.fxd || 0) + 1;   // 타워를 고친 횟수: 0이면 마지막에 검은 용
  if (TWK.includes(k)) T.ex = (T.ex || [0, 0, 0]).map((v, j) => v + (TWK[j] === k ? 1 : 0));
  else if (k === 'fix' || k === 'wall' || k === 'gun') { T.mhp += tw[1]; T.hp = Math.min(T.mhp, T.hp + (k === 'fix' ? D.fix : tw[0])); if (tw[2]) T.gun = (T.gun || 0) + 1; if (tw[1]) T.wl = (T.wl || 0) + 1; }   // wl: 벽을 올린 횟수 (모습에만 쓴다, set104.js)
  else applyCard(s, i, k === 'h' ? ['h'] : [k, a[1]], []);
  if (k === 'h') p.bu = p.bu.map((v, j) => v + (j === 5 ? 1 : 0));
  return true;
}
function stepTowers(s, ev) {
  for (const T of s.t) {
    if (T.hp <= 0) continue;
    if (twX(T, 2) && s.mode === 'wave') for (const p of s.p) if (p.hp > 0 && dist(p, T) <= CF.wave.camp.tw.fl.r) p.mp = Math.min(p.mmp, p.mp + MP_REG * CF.wave.camp.tw.fl.k * T.ex[2] * DT);   // 응원 깃발
    if (T.jam > 0) { T.jam -= DT; T.cd = Math.max(T.cd, .25); continue; }   // 타워 먹통
    T.cd -= DT; if (T.cd > 0) continue;
    const tp = T, ti = T.tm, L = s.tv ? foeL(s, ti).filter(j => s.p[j].hp > 0 && !hid(s.p[j])).sort((a, b) => (s.p[b].aggro > 0) - (s.p[a].aggro > 0) || dist(s.p[a], tp) - dist(s.p[b], tp)) : 0, inR = L && L.filter(j => dist(s.p[j], tp) <= TOWER_RANGE), foe = L ? inR[0] ?? foeL(s, ti)[0] : s.mt || 1 - ti, fp = s.co ? NOFOE : s.p[foe];
    let tgt = null;
    const pIn = fp.hp > 0 && !hid(fp) && dist(fp, tp) <= TOWER_RANGE;
    if (pIn && fp.aggro > 0) tgt = { player: foe };
    if (!tgt) { let best = TOWER_RANGE; for (const m of s.m) if ((s.tv ? m.tm < 4 && !same(s, m.tm, ti) : m.tm === foe) && spot(m) && m.ty !== 'F') { const d = dist(m, tp); if (d < best) { best = d; tgt = m; } } }
    if (!tgt && pIn) tgt = { player: foe };
    const fl = s.fr && itT(s, s.fr[0]); if (fl) { const h = s.p[s.fr[1]], ok = m => m && m.hp > 0 && m.tm === s.mt && spot(m) && m.ty !== 'F'; if (ok(s.frM)) tgt = s.frM; else if (h.hp > 0) tgt = s.m.filter(m => ok(m) && dist(m, h) < 340).sort((a, b) => dist(a, h) - dist(b, h))[0] || tgt; }   // 지원 신호탄: 부른 영웅이 때리는 적을 멀리서도 함께 쏜다
    if (!tgt) continue;
    T.cd = TOWER_CD / (1 + CF.wave.camp.gun * (T.gun || 0)) / (fl ? CF.wave.item.flare.sp : 1);   // gun: 야영지에서 올린 대포
    const tw = { k: 'tw', tm: ti, x: T.x, y: T.y, h: T.k === 'n' ? 1 : 0 };
    if (tgt.player !== undefined) { envHurt(s, foe, fp.mhp * TW_HERO, ev); ev.push(Object.assign(tw, { tx: Math.round(fp.x), ty: Math.round(fp.y) })); }
    else { ev.push(Object.assign(tw, { tx: Math.round(tgt.x), ty: Math.round(tgt.y) })); hurtMinion(s, tgt, s.mode === 'wave' ? twShot(s, tgt) : tgt.mhp * TW_MINION, -1, ev); if (s.mode === 'wave') twBoom(s, T, tgt, ev); }
  }
}
const BASIC_BOLT = 1, BASIC_ARROW = 2, BASIC_SOUL = 3, BASIC_FEATHER = 4;
const basicRange = p => p.mf > 0 ? mfD(p).rng : (p.cls === 'mage' ? CF.hero.atkRngMage : p.cls === 'arch' ? CF.hero.atkRngArcher : p.cls === 'ori' ? CF.hero.atkRngOri : ATK_RNG) + (p.gi > 0 ? SK.giant.reach : 0);   // 거인은 한 칸 더 멀리 닿는다
const basicShotKind = p => p.mf > 0 ? p.mf === 3 ? BASIC_FEATHER : 0 : p.cls === 'mage' ? BASIC_BOLT : p.cls === 'arch' ? BASIC_ARROW : p.cls === 'ori' ? BASIC_SOUL : 0;
// 플레이어 자동 공격 대상: 이번 한 방으로 죽는 미니언 → 상대 → 가까운 미니언 → 타워
function pickTarget(s, i, ham) {   // ham: 망치를 들었을 때의 피해 (막타 → 타워 → 영웅 순서)
  const p = s.p[i], o = foeOf(s, i), rng = basicRange(p), dmg = (ham || ATK_DMG * buAtk(p) * lvScale(p.lv)) * VS_MINION, ft = foeTower(s, i);
  const ms = s.m.filter(m => foes(s, m.tm, i) && spotI(m, i) && m.ty !== 'F' && dist(p, m) <= rng + (iceTw(s, m) ? MT.L.r : MT[m.ty].r));
  if (s.bo && s.bo.ice && ms.some(m => m.ty === 'O')) return ms.filter(m => m.ty === 'O' || m.ty === 'L').sort((a, b) => dist(p, a) - dist(p, b))[0];   // 얼음 분신: 누가 진짜인지 티 나지 않게 가까운 쪽
  if (s.bo) { const c = ms.filter(bossPup).sort((a, b) => dist(p, a) - dist(p, b))[0]; if (c) return c; }   // 보스전: 수정 기둥과 알부터
  const kill = ms.filter(m => m.hp <= dmg).sort((a, b) => a.hp - b.hp)[0];
  if (kill) return kill;
  if (ham && ft && ft.tm !== i && dist(p, ft) <= rng + TOWER_R) return { tower: ft, x: ft.x, y: ft.y };
  if (o.hp > 0 && !hid(o) && dist(p, o) <= rng && !(s.peace && s.peace[i])) return o;
  if (ms.length) return ms.sort((a, b) => dist(p, a) - dist(p, b))[0];
  if (ft && dist(p, ft) <= rng + TOWER_R) return { tower: ft, x: ft.x, y: ft.y };
  return null;
}
function landBasicAttack(s, i, target, base, ev, big) { if (!landBasic1(s, i, target, base, ev, big) && !target.ball) psvHit(s, i, target, ev); }
function landBasic1(s, i, target, base, ev, big) {
  if (target.ball) { if (target.F.t > 0) popBall(s, target.F, ev); return; }
  const j = s.p.indexOf(target); if (j >= 0 && luck(s, j, ev)) { s.p[i].aggro = 2; return 1; }   // 1 = 상대가 피했다
  if (target.tower) return landBasic0(s, i, target, base, ev, big); const p = s.p[i], tag = tag46(s, target);
  let sure = s.time < (p.knL ?? -1); if (!sure && p.kn > 0) { sure = true; p.kn--; p.knL = s.time + .2; }   // 두 번에 나눠 맞는 영웅은 둘을 한 번으로 센다
  const c = crOf(p, tag), hitN = sure || c > 0 && Math.random() < c; if (psvV(p, 'pEye')) { p.eyN = p.eyT > 0 && p.ey === tag ? Math.min(SK.pEye.max, p.eyN + 1) : 1; p.ey = tag; p.eyT = SK.pEye.t; }
  if (!hitN) return landBasic0(s, i, target, base, ev, big);
  CRT = j >= 0 ? j + 1 : -1; try { landBasic0(s, i, target, base * crM(p), ev, big); } finally { CRT = 0; } crHit(s, i, ev, target);
}
function landBasic0(s, i, target, base, ev, big) {
  const foe = s.p.indexOf(target), gi = s.p[i].gi > 0; growBomb(s, i, target.tower || target, ev);
  if (gi) giant46(s, i, target, base, ev); if (s.p[i].mf === 2) bearHit(s, i, target, base, ev);
  if (!target.tower) { const k = backK(s.p[i], target); base *= k; if (k > 1) ev.push({ k: 'sx', w: 'stab', a: i, x: Math.round(target.x), y: Math.round(target.y) }); }
  if (foe >= 0) {
    hby(s, foe, i); hurtPlayer(s, foe, base, ev); frost(s, i, target, ev);
    thorn(s, foe, i, base, ev);
    leech(s, i, base);
    soFx(s, i, target, base, ev);
    s.p[i].aggro = 2;
  } else if (target.tower) {
    const tower = target.tower, d = hurtTower(s, tower, base * VS_TOWER * (gi ? SK.giant.tw : 1), i, ev);
    if (d) ev.push({ k: 'td', x: Math.round(tower.x), y: Math.round(tower.y), d: Math.round(d) });
  } else {
    BAS = 1; try { hurtMinion(s, target, base * VS_MINION, i, ev); } finally { BAS = 0; } buSpread(s, i, target, base, big, ev); if (s.p[i].ba > 0 && target.hp <= 0) raise52(s, i, target, ev);
    leech(s, i, base);
    soFx(s, i, target, base, ev);
  }
}
function fireBasicShot(s, i, target, base, autoKind, big) {
  const p = s.p[i], speed = autoKind === BASIC_ARROW || autoKind === BASIC_FEATHER ? 735 : 565;
  const [dx, dy] = dirTo(p, target), start = Math.min(26, dist(p, target) * .45);
  s.pr.push({
    id: s.nid++, o: i, x: p.x + dx * start, y: p.y + dy * start,
    vx: dx * speed, vy: dy * speed, life: Math.max(.8, (dist(p, target) + 120) / speed),
    dmg: base, el: '', sk: 'auto', autoKind, target, speed, born: s.tick, big
  });
}
function stepBasicShot(s, q, ev) {
  const target = q.target, t = target.tower || target;
  if (t.hp <= 0 || (target.tower && frontTower(s, t.tm) !== t)) { q.life = 0; return; }
  if (q.born === s.tick) return;
  const gap = dist(q, t), radius = target.tower ? TOWER_R : t.ty ? MT[t.ty].r : R;
  const [dx, dy] = dirTo(q, t), time = Math.min(q.life, DT);
  const move = Math.min(gap, q.speed * time);
  q.vx = dx * q.speed; q.vy = dy * q.speed;
  q.x += dx * move; q.y += dy * move; q.life -= time;
  if (gap - move > radius + 6) return;
  q.life = 0;
  baseHit(s, q.o, target, q.dmg, ev, q.big);
  ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: -1, autoKind: q.autoKind, ...(q.autoKind === BASIC_SOUL ? { a: q.o } : {}) });
}
// 방장만 돌리는 한 칸 진행. 이벤트(맞음 등)를 돌려준다
function stepTargetShot(s, q, ev) {
  const mob = !!q.target && !!q.target.ty && q.target.ty !== 'L', j = mob ? undefined : s.co ? BOSS_B : s.tv ? s.p.indexOf(q.target) : 1 - q.o, t = s.co || mob || s.tv ? q.target : s.p[j], D = SK[q.sk], arena = s.mode === 'arena';
  if (s.over || !t || t !== q.target || t.hp <= 0) { q.life = 0; return; }
  if (slip(s, q, t, D.v, ev)) { q.life = 0; return; }
  const [dx, dy] = dirTo(q, t), time = Math.min(DT, q.life);
  const move = Math.min(dist(q, t), D.v * time);
  q.vx = dx * D.v; q.vy = dy * D.v;
  q.x += dx * move; q.y += dy * move;
  q.life -= time;
  const event = { k: 'sx', w: 'targetHit', sk: q.sk, b: j, x: Math.round(q.x), y: Math.round(q.y) };
  const far = dist(q, t) > (t.ty ? MT[t.ty].r : R) + q.r; if (!far && !t.ty && evade(s, j, ev)) { q.life = 0; return; }   // 닿는 순간 무적이면 탄이 사라진다
  if (far) {
    if (q.life <= 1e-6) { q.life = 0; ev.push({ ...event, w: 'targetFade' }); }
    return;
  }
  if (arena && !q.reflected && t.refl > 0) {
    if (q.life <= 1e-6) { q.life = 0; ev.push({ ...event, w: 'targetFade' }); return; }
    q.reflected = true;
    q.target = s.p[q.o]; q.o = j; q.vx *= -1; q.vy *= -1;
    const mp = t.mp;
    t.mp = Math.min(t.mmp, mp + SK.mirror.mpGain);
    ev.push({ ...event, w: 'targetReflect', mp: Math.round(t.mp - mp) });
    return;
  }
  q.life = 0;
  if (immune(t)) {
    immuneFx(s, t, ev, q.sk);
    return;
  }
  if (!t.ty) refund(s, q.o, ev); else if (s.mode === 'wave' && CF.wave.tgtMp[q.sk] && !isBig(t) && !stuck(t)) refund(s, q.o, ev, CF.wave.tgtMp[q.sk]);   // 보통 몬스터에게 거는 저주·기절에 마나를 다 쓰면 손해라 돌려받는다
  if (D.d) hit(s, q.o, t, q.dmg * (arena ? D.arK || 1 : 1), '', ev, { skillFx: 1 }); else fuHit(s, q.o, t);
  if (t.ty && t.hp > 0 && EVF[q.sk] === 'bind') evBnd(s, q.o, q.sk, t, D.eff === 'mana' ? 1 : D.t * pwK(s.p[q.o], q.sk), D.eff === 'mana' ? 1 : 0);
  if (D.eff === 'curse') { if (t.ty) { t.crs = D.t * pwK(s.p[q.o], q.sk); t.crsK = D.val; t.crsBy = q.o; } else t.curse = D.t * pwK(s.p[q.o], q.sk); }
  if (D.eff === 'stun' && t.hp > 0) t.stun = Math.max(t.stun, D.t * pwK(s.p[q.o], q.sk));
  if (D.eff === 'mana' && t.ty) bossStag(s, CF.boss.stag.push, ev);   // 보스는 마나가 없다 → 흔들림
  else if (D.eff === 'mana') {
    const mp = t.mp;
    t.mp = Math.max(0, mp - D.val * pwK(s.p[q.o], q.sk));
    event.mp = Math.round(mp - t.mp);
    if (mp > t.mp) hit(s, q.o, t, (mp - t.mp) * D.mk, '', ev, { skillFx: 1 });
  }
  if (D.eff === 'chain') {
    const got = [t];
    event.links = [];
    let from = t;
    for (const d of D.jumps) {
      let next = null, range = D.jr;
      for (const m of foesIn(s, q.o, from.x, from.y, D.jr)) {
        if (got.includes(m) || m.ty === 'F') continue;
        const gap = dist(from, m);
        if (gap <= range) { next = m; range = gap; }
      }
      if (!next) break;
      got.push(next);
      event.links.push([Math.round(from.x), Math.round(from.y), Math.round(next.x), Math.round(next.y)]);
      if (!next.ty && evade(s, s.p.indexOf(next), ev)) break; if (immune(next)) { immuneFx(s, next, ev, q.sk); break; }
      hit(s, q.o, next, q.dmg * d / D.d, '', ev, { quiet: next.ty ? 1 : 0, skillFx: 1 });
      from = next;
    }
  }
  ev.push(event);
}
function stepDispel(s, q, ev) {
  const D = SK.dispel;
  const time = Math.min(DT, q.life), len = D.v * time;
  const dx = q.vx / D.v, dy = q.vy / D.v;
  const lb = !s.over && !q.hit && bossOf(s);
  if (lb && (s.bo.arm || thornOn(s))) {   // 용암괴수의 불갑옷을 벗긴다
    const x = lb.x - q.x, y = lb.y - q.y, al = x * dx + y * dy, sd = Math.abs(x * dy - y * dx);
    if (Math.hypot(Math.max(0, -al, al - len), Math.max(0, sd - D.w / 2)) <= MT.L.r) { q.hit = true; if (s.bo.arm) { s.bo.arm = 0; s.bo.armT = CF.boss.armor.every; s.bo.n.armor[1]++; } if (thornOn(s)) { s.zn = s.zn.filter(z => z.k !== 'bThorn'); if (s.bo.act === 'thorn') { s.bo.act = ''; s.bo.actT = 0; } } ev.push({ k: 'bo', w: 'strip', b: q.o }); }
  }
  if (!s.over) mskStrip(s, q, dx, dy, len, D.w, ev);
  for (const t of foeHs(s, q.o)) if (!s.over && !(s.tv ? q.hl && q.hl.includes(t) : q.hit) && t && t.hp > 0) {   // 2대2: 두 명 모두 벗긴다 (한 사람은 한 번만)
    const j = s.p.indexOf(t), x = t.x - q.x, y = t.y - q.y;
    const along = x * dx + y * dy, side = Math.abs(x * dy - y * dx);
    if (Math.hypot(Math.max(0, -along, along - len), Math.max(0, side - D.w / 2)) <= R) {
      q.hit = true; if (s.tv) (q.hl || (q.hl = [])).push(t);
      const gold = t.anti > 0, stripped = gold || t.bar > 0 || t.barT > 0 || t.sprint > 0 || !!t.ghost || t.emp > 0 || t.hold > 0 || t.ctr > 0 || t.shd > 0 || t.ham > 0 || t.lg.length > 0 || BUFF46.some(k => t[k] > 0);
      t.lg = [];      t.hold = t.ctr = t.shd = t.ham = 0; for (const k of BUFF46) t[k] = 0;
      t.anti = t.bar = t.barT = t.sprint = t.ghost = t.emp = 0;
      ev.push({ k: 'sx', w: 'dispelHit', b: j, x: Math.round(t.x), y: Math.round(t.y), gold, stripped });
    }
  }
  q.x += q.vx * time; q.y += q.vy * time;
  q.life -= time;
  if (q.life <= 1e-6) {
    q.life = 0;
    ev.push({ k: 'sx', w: 'dispelFade', x: Math.round(q.x), y: Math.round(q.y), dx, dy });
  }
}
function stepWorld(s, ev) {
  if ((s.co || s.tv) && !s.over) stepAway(s, ev);
  if (s.du) return stepDuel(s, ev);   // 거울 그림자와 겨루는 동안 본판은 멈춘다
  if (s.camp) return stepCampWait(s);   // 야영지 정비 중: 시간도 멈춘다
  s.tick++; s.time += DT; tallyCc(s); stepFuse(s, ev); if (s.mode === 'wave') { stepEvo(s, ev); stepEv3(s, ev); stepEv4(s, ev); }
  if (s.mode === 'arena' && s.gp) { if (!s.over) stepGap(s, ev); return; }   // 라운드 사이: 쓰러뜨림 카메라(1) · 스탯 판(2) 동안 멈춤
  pmStep(s, ev); if (s.mode === 'arena') stepArena(s, ev);
  const wave = s.mode === 'wave';
  if (s.dl) {} else if (wave) stepWaves(s, ev);
  else if (s.time >= s.next) { spawnWave(s); s.next += WAVE_T; }
  stepSight(s);
  for (let i = 0; i < heroN(s); i++) {
    const p = s.p[i];
    ensureOffer(p);
    if (p.spin && whirlStopped(p)) { endWhirl(p, spinSl(p)); ev.push({ k: 'sx', w: 'whirlOff', a: i }); }
    stunGuard(p); tickTimers(p, DT);
    if (s.tick > 1 && p.lx !== undefined) { const vx = (p.x - p.lx) / DT, vy = (p.y - p.ly) / DT, ok = Math.hypot(vx, vy) < SPEED * 1.8; p.vx1 = ok ? vx : 0; p.vy1 = ok ? vy : 0; } p.lx = p.x; p.ly = p.y;   // 봇이 앞서 노릴 때 쓴다
    if (p.au.length && p.au.some(a => a.u && a.u <= s.time)) p.au = p.au.filter(a => !a.u || a.u > s.time);
    p.aggro = Math.max(0, p.aggro - DT);
    if (p.hq) landMaul(s, i, ev);
    if (p.brk && p.hp <= 0) { p.brk = 0; const x = slotOf(p, 'rebuild'); if (x) x.cd = endCd(p, x); }   // 들고 있던 벽돌은 쓰러지면 잃는다
    const rk = 1 / (1 - auraV(p, 'aRes'));   // 저항 오라: 둔화·기절·화상이 빨리 풀린다
    for (const f of ['slow', 'stun', 'shield']) if (p[f] > 0) p[f] = Math.max(0, p[f] - DT * (f === 'slow' || f === 'stun' ? rk : 1));
    stunAfter(p);
    if (p.hp > 0) { const hv = auraV(p, 'aHp'); if (hv && p.hp < p.mhp) healP(p, hv * lvScale(p.lv) * DT); }
    if (p.pend) {
      if (p.hp <= 0 || p.stun > 0) p.pend = null;
      else { p.pend.t -= DT; while (p.pend && p.pend.t <= 0) { fireShot(s, i, p.pend); if (--p.pend.n > 0) p.pend.t += p.pend.gap; else p.pend = null; } }
    }
    p.calm += DT; if (p.calm > CALM_T && p.hp > 0 && p.hp < p.mhp) p.hp = Math.min(p.mhp, p.hp + p.mhp * CALM_HEAL * DT);  // 5초 동안 안 맞으면 초당 1% 회복
    if (p.kt > 0 && (stout(p) || p.rt > 0) && !p.jump) p.kt = 0;   // 거인·뿌리: 안 밀린다
    if (!(p.kt > 0)) p.jump = 0;
    own46(s, i, ev);
    if (p.kt > 0 && !ghostInv(p)) { const f = p.kT && p.kx === p.kxS ? 2 * Math.max(0, p.kt - DT / 2) / p.kT : 1; if (WALLM) { p.cx = p.x; p.cy = p.y; } p.x += p.kx * f * DT; p.y += p.ky * f * DT; p.kt -= DT; if (BOSSM) p.ld = CF.boss.lava.out; clampP(p); }   // 넉백 감쇠: 처음 세게 → 느리게 (거리는 같다)
    if (p.burn > 0 && p.hp > 0 && !ghostInv(p) && !inWard(s, p)) {
      p.burn -= DT * rk; if (isHero(s, p.burnBy)) hby(s, i, p.burnBy); const d = p.burnD * DT * curseDamage(p); tally(s, i, Math.min(d, p.hp)); p.hp -= d; holdHp(p); p.calm = 0; p.burnAcc += d;
      if (p.burnAcc >= 2 || p.burn <= 0) { ev.push({ k: 'atk', b: i, d: Math.max(1, Math.round(p.burnAcc)), e: 0, el: 0, burn: 1 }); p.burnAcc = 0; }
    }
    { const pd = dotTick(p) * curseDamage(p); if (pd && p.hp > 0 && !ghostInv(p) && !inWard(s, p)) { if (isHero(s, p.psnBy)) hby(s, i, p.psnBy); tally(s, i, Math.min(pd, p.hp)); p.hp -= pd; holdHp(p); p.calm = 0; p.psnAcc = (p.psnAcc || 0) + pd; if (p.psnAcc >= 2) { ev.push({ k: 'atk', b: i, d: Math.round(p.psnAcc), e: 0, el: 5, burn: 1 }); p.psnAcc = 0; } } }
    if (p.dashT > 0 && SK[p.mv] && SK[p.mv].kind === 'dash' && SK[p.mv].d) { SRC = p.mv; const fl = s.pm && !wave ? foeL(s, i).filter(j => !p.hits.includes(s.p[j])) : []; if (fl.length) pmOut(s, ev, (x, y) => Math.hypot(x - p.x, y - p.y) <= (SK[p.mv].hr || 42) * rgK(slotOf(p, p.mv)) * evRi(s, i, p.mv) + R, fl); for (const t of foesIn(s, i, p.x, p.y, (SK[p.mv].hr || 42) * rgK(slotOf(p, p.mv)) * evRi(s, i, p.mv))) if (!p.hits.includes(t)) { p.hits.push(t); hit(s, i, t, p.chD, '', ev); knock(s, t, KB[p.mv], [p.dx, p.dy], slotOf(p, p.mv)); } SRC = ''; }
    p.atk -= DT;
    if (!s.over && !(s.mode === 'arena' && (s.hold > 0 || !CF.arena.atk)) && p.atk <= 0 && p.hp > 0 && !(p.stun > 0) && p.dashT <= 0 && !(p.lock > 0) && !(p.frog > 0) && !(p.fear > 0) && !(p.hide > 0 && !stab46(s, i))) {
      { const F = !(p.ham > 0) && ballAim(s, i); if (F) { shootBall(s, i, F, ev); continue; } }
      const hs = p.ham > 0 ? slotOf(p, 'maul') : null, t = pickTarget(s, i, hs ? dmg2(p, hs) + p.hamN : 0); let base = ATK_DMG * buAtk(p) * (s.mode === 'arena' ? CF.arena.atk : 1) * lvScale(p.lv) * (1 + auraV(p, 'aPow')) + (p.gi > 0 ? SK.giant.hit * lvScale(p.lv) : 0);
      if (t) {
        p.hide = 0; p.shw = CF.lane.sight.show;
        p.atk = buCd(p) / (soN(p, 'wind') >= 3 ? 1.15 : 1) / (1 + auraV(p, 'aAtk')) / (p.dr > 0 ? 1 + SK.drum.val : 1) / crSp(p);
        if (hs) { p.ham = 0; p.hq = { t: SK.maul.hitT, tg: t }; ev.push({ k: 'sx', w: 'ham', a: i, x: Math.round(t.x), y: Math.round(t.y), tw: t.tower ? 1 : 0, n: p.hamN }); continue; }
        const autoKind = basicShotKind(p), bl = isWv(s) && buSt(p) && !t.tower ? buBig(p) : 0, big = bl && ++p.bn >= CF.wave.ba.big.every[bl - 1] ? (p.bn = 0, bl) : 0;
        ev.push({ k: 'sw', a: i, tx: Math.round(t.x), ty: Math.round(t.y), autoKind });
        if (autoKind) fireBasicShot(s, i, t, big ? base * CF.wave.ba.big.k : base, autoKind, big);
        else baseHit(s, i, t, big ? base * CF.wave.ba.big.k : base, ev, big);
      }
    }
  }
  if (s.b2) stepBase2(s, ev);
  heroPs(s); pre46(s); stepSummons(s, ev); shareAuras(s); post46(s);
  const hooks = new Map();
  for (const q of s.pr) {
    if (q.target || q.sk === 'dispel') continue;
    if (q.tg) { const t = q.tg; if (t.hp <= 0 || t.hide > 0) q.tg = null; else if (slip(s, q, t, Math.hypot(q.vx, q.vy), ev)) { q.tg = null; q.ms = t; } else { const [x, y] = dirTo(q, t), V = Math.hypot(q.vx, q.vy); q.vx = x * V; q.vy = y * V; } }   // 따라가는 탄(저격): 쓰러지거나 숨으면 그대로 곧게 난다
    if (q.sk !== 'hook' || q.life <= 0) { q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT; if (q.lt !== undefined) q.lt -= DT; continue; }
    const time = Math.min(DT, q.life), at = tetherContact(s, q, time, ev), last = q.life - time <= 1e-6;
    q.x = at ? at.x : q.x + q.vx * time; q.y = at ? at.y : q.y + q.vy * time;
    q.life = Math.max(1e-6, q.life - time);
    hooks.set(q, { at, last });
  }
  // 부메랑: 끝까지 가면 주인에게 돌아오며 한 번 더 맞힌다
  for (const q of s.pr) if (q.ret) {
    const o = s.p[q.o], V = SK[q.sk].v;
    if (!q.back && q.am && q.life > 0 && q.lt <= 1e-6) { stepAim(s, q, ev); q.am = ''; q.dmg *= CF.aim.path; q.life = 0; }   // 원에서 터진 뒤 돌아온다
    if (!q.back && q.life <= 0) { q.back = 1; q.am = ''; q.pierce = []; q.life = 3; }
    if (q.back) { const d = dist(q, o); if (d < 30 || o.hp <= 0) q.life = 0; else { q.vx = (o.x - q.x) / d * V; q.vy = (o.y - q.y) / d * V; } }
  }
  clashProjectiles(s, ev);
  for (const q of s.pr) {
    if (q.life <= 0 || s.over || wallStop(s, q, ev)) continue;
    SRC = q.sk === 'auto' || q.mon ? '' : q.sk || '';
    if (q.autoKind) { stepBasicShot(s, q, ev); continue; }
    if (q.am) { stepAim(s, q, ev); continue; }
    if (q.target) { stepTargetShot(s, q, ev); continue; }
    if (q.sk === 'dispel') { stepDispel(s, q, ev); continue; }
    if (hooks.has(q)) {
      const { at, last } = hooks.get(q);
      if (last && !at && q.ar) { const g = grabIn(s, q.o, q.x, q.y, q.ar); if (g) hooks.get(q).at = { x: q.x, y: q.y, t: g }; }
      const at1 = hooks.get(q).at, t = at1 && at1.t; if (at1 || last) aimEnd(q.o, q.sk, q.x, q.y, q.ar || 0, ev); SRC = q.sk;
      if (t && !t.ty && t.refl > 0 && !(q.pull && (t.bar > 0 || t.barT > 0 || t.anti > 0))) {
        const foe = s.p.indexOf(t); q.o = foe; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1); q.pull = 0;
        ev.push({ k: 'blk', b: foe, rf: 1 });
      } else if (at1 || last) {
        q.life = 0;
        if (t) resolveHook(s, q, at1, ev);
        else if (q.pull) launchHook(s, q, at1 || q, ev);
      }
      continue;
    }
    const hm = s.m.find(m => foes(s, m.tm, q.o) && !(m.tm === s.nt && q.mon) && seen(m) && m.ty !== 'F' && dist(q, m) <= MT[m.ty].r + q.r && !(q.pierce && q.pierce.includes(m.id)));
    if (hm) { if (q.sk === 'auto') { SFK = q.sm || 0; hurtMinion(s, hm, q.dmg * VS_MINION, q.o, ev); SFK = 0; if (!q.mon) soFx(s, q.o, hm, q.dmg, ev); if (q.sm) sfShot(s, q, hm, ev); if (q.ev3) evFar(s, q.o, hm, q.dmg, ev); } else { hit(s, q.o, hm, q.dmg, q.el, ev, { quiet: 1 }); if (q.pull) pullTo(s, q.o, hm, ev); } if (q.pierce) q.pierce.push(hm.id); else q.life = 0; ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: ELS.indexOf(q.el) }); continue; }
    const t = foeHs(s, q.o).find(t => t.hp > 0 && t !== q.ms && !(s.peace && s.peace[q.o]) && dist(q, t) <= R + big46(t) + q.r && !(q.pierce && q.pierce.includes(s.tv ? pcM(s, s.p.indexOf(t)) : -1)));
    if (t) {
      const foe = s.p.indexOf(t);
      TEL = q.tel ? 1 : 0; const evd = evade(s, foe, ev); TEL = 0; if (evd) { if (q.tg) q.ms = t; q.tg = null; continue; }   // 구르는 중: 탄이 몸을 뚫고 지나간다 (따라가는 탄도 놓친다)
      if (q.hy && !(t.refl > 0)) { hyHit(s, q, foe, ev); continue; }   // 히드라의 독가시: 물리와 독이 같이 들어온다
      if (q.sk === 'auto' && !q.shard && !(t.refl > 0) && luck(s, foe, ev)) { q.life = 0; continue; }   // 회피 (우두머리가 뿌리는 침·가시는 기술이라 못 피한다)
      if (t.refl > 0) { if (q.tg) q.tg = s.p[q.o] || null; q.o = foe; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1); q.mon = 0; q.ret = 0; q.pull = 0; if (q.pierce) q.pierce = []; ev4Take(s, foe, q.dmg || 0, 'mirror'); ev.push({ k: 'blk', b: foe, rf: 1 }); continue; }   // 반사막: 탄을 되돌린다
      if (q.pierce) q.pierce.push(pcM(s, foe)); else q.life = 0;
      if (q.sk === 'auto') { hby(s, foe, q.o); hurtPlayer(s, foe, q.dmg, ev); if (!q.mon) soFx(s, q.o, t, q.dmg, ev); if (q.sm) sfShot(s, q, t, ev); bodyOf(s, q.o).aggro = 2; ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: -1 }); continue; }
      hit(s, q.o, t, q.dmg, q.el, ev); knock(s, t, KB[q.sk], [q.vx, q.vy], slotOf(s.p[q.o], q.sk)); if (q.pull) pullTo(s, q.o, t, ev); ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: ELS.indexOf(q.el), big: 1 });
    }
  }
  SRC = ''; s.pr = s.pr.filter(q => q.life > 0);
  s.ac = s.ac.filter(c => s.time < c.end + .05);
  stepProj(s, ev); SRC = '';
  stepField(s, ev);
  // 바닥 예고가 끝나면 터지는 기술 (근접 기술, 대지 가르기, 유성 낙하, 몬스터 내려찍기·돌진)
  for (const z of s.zn) {
    if (z.ms) continue;   // 몬스터 기술은 stepMsk
    if (z.o === s.nt) continue;   // 보스의 예고는 stepBoss
    if (z.src && !s.m.some(m => m.id === z.src && m.hp > 0)) { z.done = 1; continue; }   // 예고를 깔던 몬스터가 죽으면 취소
    if (z.dr) continue;   // 큰 용의 예고는 stepDragon
    z.t -= DT; if (z.t > 0 || s.over) continue;
    z.done = 1;
    const melee = z.k === 'arc' || z.k === 'spin' || z.k === 'nova' || z.k === 'strike' || z.k === 'slam', cp = s.p[z.o];
    if (melee && (cp.hp <= 0 || cp.stun > 0)) continue;           // 시전 중 쓰러지거나 기절하면 취소
    const g = isGnd(z.sk); wallZone(s, z, ev); SRC = z.sk || ''; if (aimed(z.sk)) { const e = z.k === 'line' ? z.r : 0; aimEnd(z.o, z.sk, z.x + (z.dx || 0) * e, z.y + (z.dy || 0) * e, z.k === 'line' ? z.ar : z.r, ev); }
    const tsOf = () => { let ts;
    if (z.k === 'arc') ts = foesIn(s, z.o, z.x, z.y, z.r, g).filter(t => { const d = dirTo(z, t); return d[0] * z.dx + d[1] * z.dy >= Math.cos(z.ang) || dist(z, t) < 34; });
    else if (z.k === 'line') ts = foesIn(s, z.o, z.x, z.y, z.r + 40 + (z.ar || 0), g).filter(t => {
      const ux = t.x - z.x, uy = t.y - z.y, al = ux * z.dx + uy * z.dy, pp = Math.abs(-ux * z.dy + uy * z.dx), rr = t.ty ? MT[t.ty].r : R;
      return (al >= -20 && al <= z.r + rr && pp <= z.w / 2 + rr) || (z.ar && Math.hypot(ux - z.dx * z.r, uy - z.dy * z.r) <= z.ar + rr);   // 갈라진 땅: 길 끝의 원까지
    });
    else ts = foesIn(s, z.o, z.x, z.y, z.r, g);
    return ts; }, ts = tsOf(); pmZone(s, z, ts, tsOf, ev); TEL = z.mon ? 1 : 0;
    AREA = z.k === 'arc' || z.k === 'line' ? 0 : 1;
    const foeP = s.tv ? foeHs(s, z.o) : [foeOf(s, z.o)], landed = foeP.some(f => ts.includes(f) && !ghostInv(f));
    for (const t of ts) {
      if (ghostInv(t) || (bid(z.sk) === 'smash' && !t.ty && evade(s, s.p.indexOf(t), ev))) continue;
      const fin = bid(z.sk) === 'smash' && (t.stun > 0 || t.slow > 0 || t.frz > 0) ? SK[z.sk].fin : z.sk === 'finish' && t.hp <= t.mhp * SK.finish.exe ? 1 : 0;
      const selected = bid(z.sk) === 'smash' || bid(z.sk) === 'hammer';
      hit(s, z.o, t, z.dmg * (1 + fin), z.el, ev, selected ? { quiet: 1, skillFx: 1 } : undefined);
      if (z.sk === 'finish' && fin) finish46(s, z, t, ev);
      if (z.sk) knock(s, t, (KB[z.sk] || 0) * (z.sh ? .5 : 1), z.k === 'line' ? [z.dx, z.dy] : (dist(z, t) > 4 ? dirTo(z, t) : [z.dx || 1, z.dy || 0]), slotOf(cp, z.sk));
      const im = immune(t);   // 안티: 이동저하(nova)만 걸린다
      if (z.heal && cp.hp > 0 && !im) healP(cp, z.dmg * z.heal);
      if (z.k === 'quake' && !im) t.stun = Math.max(t.stun || 0, z.mon ? 0.3 : 0.6);
      if (z.stun && t.hp > 0 && !im) t.stun = Math.max(t.stun || 0, z.stun);
      if (bid(z.sk) === 'smash' && !im) {
        if (t.hp > 0) t.stun = Math.max(t.stun || 0, SK[z.sk].stun);
        ev.push({ k: 'sx', w: fin ? 'smashFin' : 'smashHit', x: Math.round(t.x), y: Math.round(t.y) });
      }
      if (z.k === 'nova') { if (!(t.slow > 0)) t.slowK = 0.3; t.slow = Math.max(t.slow || 0, 1.5); }
    }
    AREA = 0; SRC = ''; TEL = 0; if (LAKEM && (bid(z.sk) === 'drop' || bid(z.sk) === 'hammer')) iceHit(s, z, ev);
    if (z.mole || z.tire) { const m = s.m.find(o => o.id === z.src && o.hp > 0); if (m && z.mole) { m.dig = 0; m.upT = MT.u.up; m.ak ^= 1; } if (m && z.tire) { m.rest = m.gnd = z.tire; ev.push({ k: 'sx', w: 'tired', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }   // 두더지는 튀어나오고, 꼬마용은 지쳐서 내려앉는다
    if (z.dash) { const m = s.m.find(o => o.id === z.src && o.hp > 0); if (m) { m.kx = z.dx * (z.r - 20) / 0.18; m.ky = z.dy * (z.r - 20) / 0.18; m.kt = 0.18; if (z.rest) m.rest = z.rest + 0.18; if (m.ty === 'c' && CF.msk.c.on) m.org = { x: z.x, y: z.y }; } }   // 돌격병: 예고한 줄을 따라 돌진
    // 상대를 노리고 쓴 강한 기술이 빗나가면 빈틈이 더 생긴다 (반격 기회)
    if (z.miss && !landed && foeP.some(f => f.hp > 0 && dist(z, f) <= z.r + 160)) { cp.lock = Math.max(cp.lock, z.miss); ev.push({ k: 'gap', b: z.o }); }
    ev.push({ k: 'zb', a: z.o, z: ZK.indexOf(z.k), sk: bid(z.sk) === 'smash' || z.sk === 'finish' ? z.sk : undefined, x: Math.round(z.x), y: Math.round(z.y), dx: +(z.dx || 0).toFixed(2), dy: +(z.dy || 0).toFixed(2), r: z.r, w: z.w || 0, el: ELS.indexOf(z.el) });
    if (s.mode === 'wave') evZone(s, z, ev);
  }
  s.zn = s.zn.filter(z => !z.done && !s.over);
  stepMsk(s, ev); s.zn = s.zn.filter(z => !z.done);
  pre46(s); if (wave) { stepMonsters(s, ev); if (s.br) stepBar(s); monTw(s); } else stepMinions(s, ev);
  stepCamps(s, ev); post46(s, 1);
  if (s.bo) stepBoss(s, ev);
  stepTowers(s, ev);
  stepWalls(s, ev); ringHold(s);
  for (let i = 0; i < heroN(s); i++) { stepWhirl(s, i, ev); stepLens(s, i, ev); }
  stepCounter(s, ev);
  if (wave) stepPow(s, ev);
  for (const m of s.m) if (m.summon && m.hp <= 0) lgAdd(s, m, ev);
  s.m = s.m.filter(m => m.hp > 0); for (const m of s.m) if (m.px !== undefined) { m.x = m.px; m.y = m.py; }   // 큰 용은 끌려가지 않는다
  if (!s.over && !wave) {
    if (s.tv && s.rs) stepRise(s, ev);
    const dn = k => s.p[k].hp <= 0 && s.p[k + 2].hp <= 0, d0 = s.tv ? dn(0) : s.p[0].hp <= 0, d1 = s.tv ? dn(1) : s.p.length < 3 ? s.p[1].hp <= 0 : s.p.every((p, i) => !i || p.hp <= 0);
    if ((d0 || d1) && s.mode === 'arena') arenaRoundEnd(s, d0, d1, ev);
    else if (s.co) { if (d0 && d1) { s.over = true; s.winner = 1; s.why = '모두 쓰러짐'; } }   // 협동: 한 명이라도 서 있으면 계속. winner 0 = 우리 편 승리, 1 = 패배
    else if (d0 || d1) { s.over = true; s.winner = d0 && d1 ? -1 : (d0 ? 1 : 0); s.why = d0 && d1 ? '동시에 쓰러짐 (서든데스 자리)' : s.tv ? '두 명 모두 쓰러뜨림' : '1킬'; }
    else if (s.mode !== 'arena' && s.time >= GAME_T) {   // 10분 끝은 라인전만 (아레나는 용암이 끝낸다)
      const sum = tm => Math.round(s.t.filter(t => t.tm === tm).reduce((v, t) => v + t.hp, 0));
      s.over = true; const a = sum(0), b = sum(1);
      s.winner = a === b ? -1 : a > b ? 0 : 1; s.why = a === b ? '10분 끝, 타워 체력 같음 (서든데스 자리)' : '10분 끝, 남은 타워 체력 비교';
    }
  }
  if (wave) thinEv(ev);
}
// ---------- 보스 협동전: 용암괴수 (기획서 보스협동전.md) ----------
// 보스는 s.m의 'L' 하나(tm 2, 가운데 고정), 진행 상태는 s.bo. 공격 예고는 s.zn에 o: 2로 넣고 여기서만 판정한다
// bSlam 내려치기 · bSweep 휩쓸기 (빨강: 구르기로도 피한다) · bMark 강한 한 방 (노랑: 못 피하고 막는다, w = 노린 영웅 번호)
// bLine 용암 줄기 · bRing 불꽃 고리 (빨강. 고리의 dx·dy = 막힌 곳 하나의 가운데, 크기는 t로 계산) · bShare 함께 막기 (노랑)
// 시안 43: bRoar 포효 · bSafe 용암 바다 (x·y와 dx·dy = 안전한 원 두 개의 자리) · bQuake 땅울림 (이동기로만) · bSpread 흩어지기 · bJudge 심판의 불 (안티로만) · bSpin 도는 불줄기 (dx·dy = 처음 방향, w = 1이면 각도가 커지는 쪽) · bFreeze 사냥꾼의 눈. 퍼지고 도는 것은 모두 t로 계산해 두 폰이 같다
// 사건 'bo': go 깨어남 · cast 예고 시작 · hit 내려친 순간 · mark 강한 한 방 결과 · block 안티로 막음 · bite 기본 공격 · tired 지침 · dead 쓰러짐 · armor 불갑옷 · strip 벗김 · share 함께 막기 결과 · res 새 공격을 넘겼는지 · rest 정비 시작 · phase 다음 단계 · rev 살림
function bossInit(s) {
  const B = CF.boss, hp = B.hp * s.p.length * (ICEB ? B.ice.hp : 1), each = f => s.p.map(f);
  s.p.forEach((p, i) => {
    const a = Math.PI / 2 + [0.25, -0.25, 0.75, -0.75][i];   // 화면 아래쪽에서 나란히 시작
    p.x = W / 2 + Math.cos(a) * B.spawn; p.y = H / 2 + Math.sin(a) * B.spawn; p.fx = -Math.cos(a); p.fy = -Math.sin(a);
    p.lv = B.lv; p.hp = p.mhp = BASE_HP * lvScale(B.lv); p.mp = p.mmp = MP_MAX + MP_LV * (B.lv - 1); p.pk.q.push('so'); ensureOffer(p); p.glx = p.gly = 0;
  });
  // t 깨어나기까지 · a 바라보는 각도 · act 하는 공격 · actT 남은 시간 · next 다음 공격까지 · big 마지막 노랑 시각 · mk 사람마다 마지막 노랑 시각 · sg 흔들림 · sgN 가득 차는 점수 · n 시험용 기록
  // ph 단계 · rest 정비 남은 시간 · arm 불갑옷 · armT 다음 불갑옷까지 · rv 살리는 중(초) · rp 그 비율(화면용) · rn 살린 횟수
  s.bo = { ice: ICEB, t: B.intro, a: Math.PI / 2, act: '', actT: 0, actA: 0, next: B.first, last: '', big: B.intro - B.mark.every + 9, mk: each(() => -99), bite: B.bite.every[0], bt: 0, bA: 0, bT: 0, sh: -99, lk: -99, eg: -99, sp: -99, tired: 0, sg: 0, sgN: B.stag.max, slowAt: 0,
    sq: [], cn: {}, rg: -99, cd: -99, mv: [], qk: -99, cc: -99, pl: -99, dsp: 0, mva: each(() => -9), tp: each(() => 0), l2: '', ms: each(() => ({ t: -9, x: 0, y: 0 })), at: each(() => -9), pu: [each(() => -9), each(() => -9)], pfn: each(() => 0), rec: each(() => ({})), dn: s.p.map(() => 0), dw: s.p.map(() => 0), cur: null,   // 마지막 땅울림 시각 · 사람마다 마지막으로 이동기를 쓴 시각
    ph: 1, rest: 0, arm: 0, armT: 0, armAt: 0, rv: each(() => 0), rp: each(() => 0), rn: each(() => 0), dv: each(() => 0), dvb: each(() => 0), dvq: [],
    n: { slam: [0, 0], sweep: [0, 0], mark: [0, 0], line: [0, 0], ring: [0, 0], share: [0, 0], armor: [0, 0], roar: [0, 0], safe: [0, 0], quake: [0, 0], spread: [0, 0], judge: [0, 0], spin: [0, 0], freeze: [0, 0], ash: [0, 0], chain: [0, 0], disp: [0, 0], pull: [0, 0], erupt: [0, 0], out: [0, 0], tide: [0, 0], seed: [0, 0], cover: [0, 0], memo: [0, 0], cord: [0, 0], claw: [0, 0], ball: [0, 0], flip: [0, 0], crum: [0, 0], glyph: [0, 0], shade: [0, 0], gaze: [0, 0], link: [0, 0], egg: [0, 0], spell: [0, 0], thorn: [0, 0], feed: [0, 0], clock: [0, 0], cub: [0, 0], blow: [0, 0], spear: [0, 0], spike: [0, 0], hole: [0, 0], snow: [0, 0], van: [0, 0], twin: [0, 0], shot: [0, 0], jail: [0, 0], sball: [0, 0], mirror: [0, 0], slash: [0, 0], dance: [0, 0], heat: 0, bite: 0, stag: 0, dmg: each(() => 0), block: 0, rev: 0, ph: [] } };
  s.m.push({ id: s.nid++, tm: s.nt, ty: 'L', x: W / 2, y: H / 2, hp, mhp: hp, dmg: 0, exp: 0, cd: 1, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
}
// 통신: 보스 진행 상태를 숫자 배열로 (net.js snapOf ↔ game.js guestSnap). 체력은 s.m, 예고는 s.zn으로 간다
const BACT = ['', 'slam', 'sweep', 'mark', 'line', 'ring', 'share', 'armor', 'roar', 'safe', 'quake', 'spread', 'judge', 'spin', 'freeze', 'ash', 'chain', 'pull', 'out', 'rain', 'chase', 'rage', 'tide', 'seed', 'cover', 'memo', 'cord', 'flip', 'crum', 'glyph', 'shade', 'gaze', 'link', 'egg', 'spell', 'thorn', 'feed', 'clock', 'cub', 'blow', 'spear', 'spike', 'hole', 'snow', 'skate', 'van', 'twin', 'jail', 'sball', 'mirror', 'slash', 'dance'];
const BKEY = BACT.concat(['claw', 'ball', 'shard']);   // 기록을 보낼 때 쓰는 공격 번호 (시안 81). 뒤에만 붙인다
const packBo = o => [r2(o.t), r2(o.a), BACT.indexOf(o.act), r2(o.tired), r1(o.sg), r1(o.sgN), o.n.block, o.ph, r1(o.rest), o.arm, r2(o.rp[0]), r2(o.rp[1]), o.n.rev, o.dv].concat(o.rp.slice(2).map(r2));
function unpackBo(o, a) { o.t = a[0]; o.a = a[1]; o.act = BACT[a[2]] || ''; o.tired = a[3]; o.sg = a[4]; o.sgN = a[5]; o.n.block = a[6]; o.ph = a[7]; o.rest = a[8]; o.arm = a[9]; o.rp = [a[10], a[11]].concat(a.slice(14)); o.n.rev = a[12]; o.dv = a[13]; }
const angD = a => Math.atan2(Math.sin(a), Math.cos(a));
// 예고 안에 있는가. r = 몸 반지름, m = 봇이 두는 여유
const ringR = z => CF.boss.ring.r0 + CF.boss.ring.v * Math.max(0, -z.t);   // 불꽃 고리가 지금 퍼진 거리
const quakeR = z => CF.boss.quake.r0 + CF.boss.quake.v * Math.max(0, -z.t), spinU = t => { const h = CF.boss.spin.on / 2; return t < h ? t : t < h + 0.35 ? h : Math.max(0, h - (t - h - 0.35)); }, spinA = z => Math.atan2(z.dy, z.dx) + (z.w & 1 ? 1 : -1) * CF.boss.spin.v * (z.w & 4 ? spinU(Math.max(0, -z.t)) : Math.max(0, -z.t));   // z.w: 1 도는 쪽 · 2 벽이 하나 · 4 가운데서 방향을 바꿈
const spinDir = z => (z.w & 1 ? 1 : -1) * (z.w & 4 && -z.t > CF.boss.spin.on / 2 ? -1 : 1);   // 땅울림이 퍼진 거리, 불줄기의 지금 각도
const inSafe = (z, x, y, m = 0) => Math.min(Math.hypot(x - z.x, y - z.y), Math.hypot(x - z.dx, y - z.dy)) <= z.r + m;   // 용암 바다의 노란 원 안인가
const bossSafe = s => { const B = CF.boss, L = B.late; return s.time <= L.t ? B.r : Math.max(L.min, B.r - L.v * (s.time - L.t)); };   // 용암이 안 닿는 반지름 (시각만으로 정해져 두 폰이 같다)
// 시안 70: 해일이 지금 있는 자리(가운데에서 나아가는 쪽으로) · 빈틈 안인가 · 바위 그늘 안인가 · 몇 번째로 터지는 조각인가
const tideS = z => -(CF.boss.r + 20) + CF.boss.tide.v * Math.max(0, -z.t), tideGap = (z, x, y, m = 0) => Math.abs((y - z.y) * z.dx - (x - z.x) * z.dy - z.w) <= z.r + m;
const inCover = (z, bx, by, x, y, m = 0) => [[z.x, z.y], [z.dx, z.dy]].some(([rx, ry]) => { const n = Math.hypot(rx - bx, ry - by) || 1, c = (rx - bx) / n, e = (ry - by) / n; return (x - bx) * c + (y - by) * e > n && Math.abs((y - by) * c - (x - bx) * e) <= CF.boss.cover.w + m; });
// 순서 외우기: 여덟 칸 중 터지는 네 칸을 비트로 적는다. 위험한 칸이 셋 이상 이어지지 않는 것만 써서, 어디에 있든 한 칸만 옮기면 안전하다. w = 네 번 치를 8비트씩 이은 수
const MEMO = [...Array(256).keys()].filter(m => { const on = i => m >> (i & 7) & 1; let n = 0, ok = 1; for (let i = 0; i < 8; i++) { n += on(i); if (on(i) && on(i + 1) && on(i + 2)) ok = 0; } return n === 4 && ok; });
const memoM = (z, n) => Math.floor(z.w / 256 ** n) % 256, memoI = (z, x, y) => Math.floor(((angD(Math.atan2(y - z.y, x - z.x) - Math.atan2(z.dy, z.dx)) + Math.PI * 4) % (Math.PI * 2)) / (Math.PI / 4)) % 8, memoBad = (z, n, x, y) => memoM(z, n) >> memoI(z, x, y) & 1;
// 떨어진 바위: 두 폰이 똑같이 막히도록 영웅마다 p.roc로 나눠 준다 (clampP가 밀어낸다)
const rockOn = z => z.k === 'bRock' && z.t <= -CF.boss.grace, rockOut = (F, p, r) => { const dx = p.x - F.x, dy = p.y - F.y, d = Math.hypot(dx, dy), m = F.w + r; if (d >= m) return; if (d < 1) { p.x = F.x + m; return; } p.x = F.x + dx / d * m; p.y = F.y + dy / d * m; };
function shareRocks(s) { const r = s.zn.some(rockOn) ? s.zn.filter(rockOn) : null; for (const p of s.p) p.roc = r; }
const cordD = (b, t, f) => { const dx = t.x - b.x, dy = t.y - b.y, n = dx * dx + dy * dy || 1, u = ((f.x - b.x) * dx + (f.y - b.y) * dy) / n; return u < 0.1 || u > 1 ? 1e9 : Math.hypot(f.x - b.x - dx * u, f.y - b.y - dy * u); };   // 친구가 줄에서 얼마나 떨어졌나
// 시안 71: 굴러가는 것의 지금 자리(불덩이·열매, w = 초당 빠르기) · 꺼지는 칸 번호(0~9 안쪽, 10~19 바깥) · 무늬 칸 번호(0~3) · 안티 갑옷이 켜졌는가
const rollP = (z, t = z.t) => ({ x: z.x + z.dx * z.w * Math.max(0, -t), y: z.y + z.dy * z.w * Math.max(0, -t) });
const crumI = (x, y) => { const X = x - W / 2, Y = y - H / 2; return Math.floor((Math.atan2(Y, X) + Math.PI * 2) / (Math.PI / 5)) % 10 + (Math.hypot(X, Y) > CF.boss.crum.rm ? 10 : 0); };
const glyphI = (z, x, y) => Math.floor((angD(Math.atan2(y - z.y, x - z.x) - Math.atan2(z.dy, z.dx)) + Math.PI * 2) / (Math.PI / 2)) % 4;
const cubAt = (z, i) => { const a = Math.atan2(z.dy, z.dx) + i * 2 * Math.PI / z.w; return { x: z.x + Math.cos(a) * CF.boss.cub.at, y: z.y + Math.sin(a) * CF.boss.cub.at }; };   // 새끼가 나오는 자리
const heatOn = o => !(o.ice || o.t > 0 || o.rest > 0 || o.tired > 0);   // 보스 곁이 뜨거운가 (두 폰이 같은 값으로 정한다)
const blowR = z => CF.boss.r - z.w - 12;   // 밀어내기: 이 안에 있으면 용암까지 안 밀린다
const thornOn = s => !!s.bo && s.zn.some(z => z.k === 'bThorn' && z.t <= 0);
const facing = (p, b) => p.fx * (b.x - p.x) + p.fy * (b.y - p.y) > 0;   // 보스 쪽 절반을 보고 있는가
const iceTw = (s, m) => m.ty === 'O' && s.bo && s.bo.ice;   // 얼음 분신은 공주와 똑같이 겨눠진다
const bossPup = m => m.ty === 'O' || m.ty === 'E' || m.ty === 'N';
// 맞은 사람을 민다. 싸움터 끝에 있으면 용암으로 떨어진다
function bossPush(s, j, ax, ay, k) { const p = s.p[j], n = Math.hypot(ax, ay) || 1; if (!(p.hp > 0) || !k || p.root > 0) return; p.dashT = 0; p.kx = p.kxS = ax / n * k / 0.32; p.ky = ay / n * k / 0.32; p.kt = p.kT = 0.32; }
// 새끼 괴수: 가까운 영웅을 쫓아와 할퀸다. 죽으면 보스가 다친다
function stepCub(s, b, m, ev) {
  const D = CF.boss.cub; if (m.burn > 0) { m.burn -= DT; hurtMinion(s, m, m.burnD * VS_MINION * DT, m.burnBy, ev); if (m.hp <= 0) return; }
  { const pd = dotTick(m); if (pd) { hurtMinion(s, m, pd * VS_MINION, m.psnBy, ev); if (m.hp <= 0) return; } }
  if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; } if (m.slow > 0) m.slow -= DT; m.cd -= DT;
  if (m.stun > 0) { m.stun -= DT; m.wind = 0; }
  else {
    const L = s.p.filter(p => p.hp > 0 && !(p.hide > 0)), p = L.sort((x, y) => dist(m, x) - dist(m, y))[0];
    if (p) { const d = dist(m, p) || 0.01;
      if (m.wind > 0) { if ((m.wind -= DT) <= 0 && d <= D.rng + 22 && !luck(s, s.p.indexOf(p), ev)) { hurtPlayer(s, s.p.indexOf(p), p.mhp * D.d, ev); s.bo.n.cub[1]++; recHit(s, s.p.indexOf(p), s.bo.cubq); } }
      else if (d > D.rng) { const v = D.v * (m.slow > 0 ? 1 - m.slowK : 1); m.x += (p.x - m.x) / d * v * DT; m.y += (p.y - m.y) / d * v * DT; }
      else if (m.cd <= 0) { m.wind = D.wind; m.cd = D.cd; m.ak ^= 1; } }
    for (const q of s.m) if (q !== m && q.ty === 'N' && q.hp > 0) { const d = dist(m, q); if (d < 44) { const k = (44 - d) / 2 / (d || 1); m.x += (m.x - q.x) * k; m.y += (m.y - q.y) * k; } }
  }
  const dx = m.x - b.x, dy = m.y - b.y, d = Math.hypot(dx, dy) || 1, c = Math.max(MT.L.r + 24, Math.min(CF.boss.r - 14, d)); m.x = b.x + dx / d * c; m.y = b.y + dy / d * c;
}
function cubDie(s, m, by, ev) {
  const b = bossOf(s), o = s.bo, D = CF.boss.cub; ev.push({ k: 'bo', w: 'cub', x: Math.round(m.x), y: Math.round(m.y), b: by }); if (!b || s.over || o.rest > 0) return;
  hurtMinion(s, b, b.mhp * D.k / (o.arm ? CF.boss.armor.k : 1), by, ev, 1); if (!s.over && !(o.rest > 0)) bossStag(s, D.stag, ev);
}
function bossMon(s, ty, x, y, hits) { const hp = Math.round(hits * ATK_DMG * VS_MINION * lvScale(Math.max(...s.p.map(p => p.lv)))), m = { id: s.nid++, tm: s.nt, ty, x, y, hx: x, hy: y, hp, mhp: hp, dmg: 0, exp: 0, cd: 1, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0, ag: -1 }; s.m.push(m); return m; }
function bossIn(z, x, y, r, m = 0) {
  const d = Math.hypot(x - z.x, y - z.y);
  if (z.k === 'bLine' || z.k === 'iSpike') {
    const L = CF.boss[ZBK[z.k]], a0 = Math.atan2(z.dy, z.dx);
    for (let i = 0; i < L.n; i++) { const a = a0 + i * 2 * Math.PI / L.n, c = Math.cos(a), n = Math.sin(a), X = x - z.x, Y = y - z.y; if (X * c + Y * n > -20 && Math.abs(Y * c - X * n) <= L.w / 2 + r + m) return true; }
    return false;
  }
  if (z.k === 'bRing') {   // 막힌 쪽에 있는가 (아직 안 지나간 때만). 몸은 조금 작게 친다
    const G = CF.boss.ring; if (ringR(z) > d + 14) return false;
    const a0 = Math.atan2(z.dy, z.dx), a = Math.atan2(y - z.y, x - z.x);
    for (let i = 0; i < G.n; i++) if (Math.abs(angD(a - a0 - i * 2 * Math.PI / G.n)) <= G.half + (r * .6 + m) / Math.max(d, 60)) return true;
    return false;
  }
  if (z.k === 'bHole') { const c = z.w % 10, d0 = Math.hypot(x - z.x, y - z.y), rm = CF.boss.crum.rm; return (z.w > 9 ? d0 >= rm - m : d0 <= rm + m) && Math.abs(angD(Math.atan2(y - z.y, x - z.x) - (c + 0.5) * Math.PI / 5)) <= Math.PI / 10 + m / Math.max(d0, 60); }
  if (z.k === 'bBall') { const X = x - z.x, Y = y - z.y, al = X * z.dx + Y * z.dy, f = z.w * Math.max(0, -z.t); return al > f - 20 && al < f + 260 && Math.abs(Y * z.dx - X * z.dy) <= z.r + r * .6 + m; }
  if (z.k === 'bShade') return z.t < 0.5 && d <= z.r + r * .6 + m * 3;
  if (z.k === 'iShot' || z.k === 'iSlash') { const X = x - z.x, Y = y - z.y, al = X * z.dx + Y * z.dy; return al > -14 && al < z.r + 14 && Math.abs(Y * z.dx - X * z.dy) <= z.w / 2 + r * .6 + m; }
  if (z.k === 'iJail') return d <= z.r + 4 + m;
  if (z.k === 'iBall') { for (let e = 0; e <= 0.9; e += 0.15) { const q = ballAt(z, Math.max(0, e - z.t)); if (!q.end && Math.hypot(x - q.x, y - q.y) <= q.r + r * .7 + m) return true; } return false; }
  if (z.k === 'iDance') return [0.1, 0.35].some(e => danceF(z, e - z.t).some(f => Math.hypot(x - f.x, y - f.y) <= CF.boss.dance.r + m * .7));
  if (z.k === 'bRoar') return (x - z.x) * z.dx + (y - z.y) * z.dy >= -m;   // 몸의 가운데가 앞쪽 절반에 있는가
  if (z.k === 'bOut') return d > z.r - m - r * .3;
  if (z.k === 'bPull') return d < CF.boss.pull.r + m;
  if (z.k === 'bDisp') { const X = x - z.x, Y = y - z.y; return X * z.dx + Y * z.dy > 0 && Math.abs(Y * z.dx - X * z.dy) <= CF.boss.disp.w / 2 + r * .6 + m; }
  if (z.k === 'bSpin') { const a = spinA(z), X = x - z.x, Y = y - z.y; if (z.w & 2 && X * Math.cos(a) + Y * Math.sin(a) < 0) return false; return Math.abs(Y * Math.cos(a) - X * Math.sin(a)) <= CF.boss.spin.w / 2 + r * .7 + m; }   // 마주 보는 두 줄기 = 가운데를 지나는 띠 하나
  if (d > z.r + r + m) return false;
  if (z.k !== 'bSweep' && z.k !== 'bClaw' && z.k !== 'iSnow') return true;
  const da = Math.abs(angD(Math.atan2(y - z.y, x - z.x) - Math.atan2(z.dy, z.dx))) - (z.k === 'bClaw' ? CF.boss.bite.ang : z.k === 'iSnow' ? CF.boss.snow.ang : CF.boss.sweep.ang);
  return da <= 0 || d * Math.sin(Math.min(da, Math.PI / 2)) <= r + m;
}
// 완벽한 순간 (시안 81, 2026-12-25 사용자): 맞기 직전에 이동기로 벗어나거나 안티로 막으면 다음 스킬이 세진다. 이동기·안티 한 번에 한 번만, 쌓이지 않는다. w: 0 피함 · 1 막음
function bossPerf(s, j, ev, w) {
  const o = s.bo, p = s.p[j], at = w ? o.at[j] : o.ms[j].t; if (o.pu[w][j] === at) return; o.pu[w][j] = at;
  p.pf = PF_T; o.pfn[j]++; if (s.st) s.st[j].v++; ev.push({ k: 'dg', b: j, pf: 1, w });
}
// 공격이 떨어졌을 때, 맞을 자리에 있다가 직전에 쓴 이동기로 벗어났는가 (IN: 그 자리가 공격 안인가)
function bossSlip(s, j, IN, ev, late = 0) { const m = s.bo.ms[j]; if (s.time - m.t <= CF.boss.perf + late + 1e-6 && IN(m.x, m.y)) bossPerf(s, j, ev, 0); }
// 공격마다 몇 번 와서 몇 번 맞았는지 (시안 81). 보스가 그 공격을 쓴 한 번이 1이고, 그동안 한 번이라도 맞으면 맞은 것. o.rec[영웅][공격] = [온 번, 맞은 번]
const NOREC = ['armor', 'feed', 'disp'], RECONE = ['bMark', 'bCord', 'bEgg', 'iJail'];   // 다치지 않는 것은 안 센다 · 한 사람만 노리는 것은 그 사람만 센다
const recNew = k => ({ k, on: 0, f: 0, h: 0, w: -1 });
function recTag(s, q) { for (const z of s.zn) if (z.o === s.nt && z.rq === undefined) { z.rq = q; if (q && RECONE.includes(z.k)) q.w = z.w; } }
function recOn(s, q) { if (!q || q.on || NOREC.includes(q.k)) return; q.on = 1; s.p.forEach((p, j) => { if (p.hp > 0 && (q.w < 0 || q.w === j)) recAdd(s, q, j); }); }
function recAdd(s, q, j) { q.f |= 1 << j; (s.bo.rec[j][q.k] ||= [0, 0])[0]++; if (!RUNNO.test(q.k)) s.bo.dvq.push([q, j, s.time]); }
function recHit(s, j, q = s.bo.cur) { if (!q || NOREC.includes(q.k) || q.h >> j & 1) return; recOn(s, q); if (!(q.f >> j & 1)) recAdd(s, q, j); q.h |= 1 << j; s.bo.rec[j][q.k][1]++; if (!RUNNO.test(q.k)) s.bo.dv[j] = 0; }
// 이어 피하기 (시안 111, 2026-12-28 사용자): 큰 공격을 안 맞고 넘길 때마다 하나씩. 맞거나 쓰러지면 0. 기본 공격은 세지도 끊지도 않는다. 세지는 것은 없고 모습과 소리만 바뀐다 (run111.js)
const RUNNO = /^(claw|ball|shard|cub)$/, runLv = n => CF.boss.run.at.filter(k => n >= k).length;
function stepRun(s) {
  const o = s.bo, L = o.dvq; s.p.forEach((p, j) => { if (!(p.hp > 0)) o.dv[j] = 0; });
  if (L.length) o.dvq = L.filter(([q, j, t]) => { if (q.h >> j & 1) return false; if (s.time - t < CF.boss.run.wait) return true; if (s.p[j].hp > 0) o.dvb[j] = Math.max(o.dvb[j], ++o.dv[j]); return false; });
}
// 보스의 공격이 영웅에게 닿음 (pc = 최대 체력의 비율). yel: 구르기로 못 피한다. 잃은 체력의 비율을 돌려준다
function bossHurt(s, j, pc, ev, yel, only) {   // only: 'anti' 보호막·방패도 뚫는다 · 'move' 안티도 뚫는다
  const p = s.p[j]; if (p.hp <= 0) return 0;
  if (!yel && evade(s, j, ev)) return 0;
  if (only) { const f = only === 'anti' ? ['shield', 'bar', 'ctr'] : ['anti'], v = f.map(k => p[k]); if (only === 'anti' && p.anti > 0) return bossHurt(s, j, pc, ev, 1); for (const k of f) p[k] = 0; const l = bossHurt(s, j, pc, ev, 1); f.forEach((k, i) => { p[k] = v[i]; }); return l; }
  if (p.anti > 0) { p.anti = 0; s.bo.n.block++; ev.push({ k: 'bo', w: 'block', b: j }); if (s.time - s.bo.at[j] <= CF.boss.perf + 1e-6) bossPerf(s, j, ev, 1); return 0; }
  const h0 = p.hp, inv = p.inv, gh = p.ghost, mg = p.mg;
  p.inv = p.mg = 0; p.ghost = 0; hurtPlayer(s, j, p.mhp * pc, ev); p.inv = inv; p.ghost = gh; if (p.mf) p.mg = mg;
  if (h0 > p.hp && !(s.bo.cur && /^(mark|share|blow)$/.test(s.bo.cur.k))) recHit(s, j);   // 강한 한 방·함께 막기는 제대로 막아도 조금 닳는다: 실패했을 때만 따로 센다. 밀어내기는 용암에 빠졌을 때
  return (h0 - p.hp) / p.mhp;
}
function bossStag(s, n, ev) {   // 흔들림: 가득 차면 하던 공격이 끊기고 지친다
  const o = s.bo, G = CF.boss.stag; if (!o || o.t > 0 || o.tired > 0 || s.over) return;
  o.sg += n; if (o.sg < o.sgN) return;
  o.sg = 0; o.sgN *= G.grow; o.n.stag++;
  s.zn = s.zn.filter(z => z.o !== s.nt); o.sq = []; bossTire(s, 1, ev);
}
// 정비: 보스가 쉬는 동안 레벨이 오르고, 체력을 채우고, 쓰러진 사람이 일어나고, 카드를 고른다
function wakeUp(p, hp) { for (const f of ['slow', 'stun', 'burn', 'psn', 'crs', 'frz', 'sil', 'fear', 'lock', 'root', 'kt', 'curse', 'dashT', 'teleT']) p[f] = 0; Object.assign(p, zero46()); p.hp = hp; p.calm = 0; }
// 별 다섯 개 (시안 98): 조건마다 [이름 재료, 이룸]. a = [온 공격, 맞은 공격], pf 완벽한 순간, dn 쓰러진 횟수 합. 첫 칸은 깨기이고, 못 깨면 별이 없다
function bossStars(win, a, pf, dn, ice = ICEB) {
  const D = CF.boss.star, r = a[0] ? (a[0] - a[1]) / a[0] : 0, w = win ? 1 : 0, at = k => ['dodge', k, a[0] && r >= k - 1e-9 ? 1 : 0];
  return [['win', 0, w]].concat((ice ? D.ice : D.dodge).map(at), [['perf', D.perf, pf >= D.perf ? 1 : 0], ['alive', 0, dn ? 0 : 1]]);
}
function bossRest(s, ev) {
  const o = s.bo, D = CF.boss.rest; o.rest = D.t; o.sq = []; o.go = null; o.nk = ''; o.tired = 0; o.act = ''; o.actT = 0; o.arm = 0; o.rv = s.p.map(() => 0); o.rp = s.p.map(() => 0); o.n.ph.push(s.time);
  s.zn = s.zn.filter(z => z.o !== s.nt);
  for (const [i, p] of s.p.entries()) {
    p.lv += D.lv; p.mhp += HP_PER_LV * D.lv * p.hpK; p.mmp += MP_LV * D.lv; p.mp += MP_LV * D.lv; if (p.hp <= 0) wakeUp(p, 0);
    if (!s.aw[i]) p.hp = Math.min(p.mhp, p.hp + p.mhp * D.heal);
    for (let k = 0; k < D.cards; k++) p.pk.q.push('st');
    ensureOffer(p);
  }
  ev.push({ k: 'bo', w: 'rest', y: o.ph });
}
function bossNext(s, ev) {   // 정비 끝: 안 고른 카드는 자동으로
  const o = s.bo; o.rest = 0; o.ph++; o.next = 1.5; o.armT = CF.boss.armor.first; o.big = s.time; o.last = '';
  s.p.forEach((p, i) => { for (let n = 0; p.pk.q.length && n < 9; n++) { ensureOffer(p); takeCard(s, i, Math.floor(Math.random() * p.pk.of.length), ev, 1); } if (s.aw[i]) p.hp = 0; });
  ev.push({ k: 'bo', w: 'phase', y: o.ph });
}
// 살리기: 쓰러진 친구 옆에 서 있으면 일어난다. 떠나면 천천히 줄어든다
function stepRevive(s, ev) {
  const o = s.bo, D = CF.boss.rev;
  s.p.forEach((p, j) => {
    if (p.hp > 0 || s.aw[j]) { o.rv[j] = o.rp[j] = 0; return; }
    const need = Math.min(D.max, D.t + D.more * o.rn[j]), h = s.p.findIndex(f => f !== p && f.hp > 0 && dist(f, p) <= D.r);
    o.rv[j] = h >= 0 ? o.rv[j] + DT : Math.max(0, o.rv[j] - DT * 0.5); o.rp[j] = o.rv[j] / need;
    if (o.rv[j] >= need) { o.rn[j]++; o.rv[j] = o.rp[j] = 0; o.n.rev++; wakeUp(p, p.mhp * D.hp); ev.push({ k: 'bo', w: 'rev', b: j, a: h, x: Math.round(p.x), y: Math.round(p.y) }); }
  });
}
function bossTire(s, why, ev) { const o = s.bo; o.sq = []; o.tired = CF.boss.tired; o.act = ''; o.actT = 0; ev.push({ k: 'bo', w: 'tired', y: why }); }   // y: 1 흔들림 · 0 노랑을 막음
const BZK = { slam: 'bSlam', sweep: 'bSweep', mark: 'bMark', line: 'bLine', ring: 'bRing', share: 'bShare', roar: 'bRoar', safe: 'bSafe', quake: 'bQuake', spread: 'bSpread', judge: 'bJudge', spin: 'bSpin', freeze: 'bFreeze', ash: 'bAsh', chain: 'bChain', disp: 'bDisp', pull: 'bPull', erupt: 'bErupt', out: 'bOut', tide: 'bTide', seed: 'bSeed', cover: 'bCover', memo: 'bMemo', cord: 'bCord', claw: 'bClaw', ball: 'bBall', flip: 'bFlip', crum: 'bCrum', glyph: 'bGlyph', shade: 'bShade', gaze: 'bGaze', link: 'bLink', egg: 'bEgg', spell: 'bSpell', thorn: 'bThorn', feed: 'bFeed', clock: 'bClock', cub: 'bCub', blow: 'bBlow', spear: 'iSpear', spike: 'iSpike', hole: 'iHole', snow: 'iSnow', skate: 'iSkate', van: 'iVan', twin: 'iTwin', shot: 'iShot', jail: 'iJail', sball: 'iBall', mirror: 'iMirror', slash: 'iSlash', dance: 'iDance' }, ZBK = Object.fromEntries(Object.entries(BZK).map(([a, b]) => [b, a]));
// eslint: BACT·BFAST·bossSeq는 아래에 있다 (부를 때 쓴다)
function bossCast(s, b, k, L, ev, q = {}) {   // q: 연타가 바꾸는 값 (t 예고 · a 각도 · x·y·r · w · dm 피해 · n 연타의 몇 번째)
  if (k === 'armor') { const o = s.bo, D = CF.boss.armor; o.arm = 1; o.armAt = s.time; o.act = k; o.actT = D.t; o.actA = o.a; o.n.armor[0]++; ev.push({ k: 'bo', w: 'armor' }); return; }
  const o = s.bo, D = CF.boss[k]; const hd = L.includes(s.p[o.hd]) && !q.n ? s.p[o.hd] : null; o.hd = -1; let j = s.p.indexOf(k === 'mark' || q.j !== undefined || q.a !== undefined || q.x !== undefined ? pickOf(L) : hd || turnOf(s, b, L, k));   // 번갈아 노린다: 첫 번은 bossSeq가 고른 영웅
  if (k === 'mark') j = s.p.indexOf(L.slice().sort((x, y) => (y.bs[0] && y.bs[0].cd <= D.t && s.time - o.mk[s.p.indexOf(y)] >= D.again ? 1 : 0) - (x.bs[0] && x.bs[0].cd <= D.t && s.time - o.mk[s.p.indexOf(x)] >= D.again ? 1 : 0) || o.mk[s.p.indexOf(x)] - o.mk[s.p.indexOf(y)])[0]);
  if (q.j !== undefined) j = q.j;
  const t = s.p[j], a = q.a ?? Math.atan2(t.y - b.y, t.x - b.x), tt = q.t ?? D.t * (BFAST.includes(k) ? CF.boss.tk[o.ph - 1] : 1) * CF.boss.tempo, z = { id: s.nid++, o: s.nt, k: BZK[k], x: t.x, y: t.y, dx: Math.cos(a), dy: Math.sin(a), r: D.r, w: j, t: tt, t0: tt, el: '', q: s.p.map(() => Math.random()) };   // q: 봇이 알아채는 빠르기
  if (k === 'sweep' || k === 'line' || k === 'ring' || k === 'out') { z.x = b.x; z.y = b.y; }
  if (k === 'line') { z.r = CF.boss.r; z.w = D.w; }
  if (k === 'ring') { const w = a + (Math.random() < 0.5 ? 0.5 : -0.5); z.r = D.r0; z.dx = Math.cos(w); z.dy = Math.sin(w); z.ht = {}; }   // 노린 사람 가까이에 틈이 있다
  if (k === 'share') {   // 모두에게서 너무 멀지 않게, 서 있는 사람들의 가운데 쪽
    o.big = s.time; const up = s.p.filter(p => p.hp > 0), mx = up.reduce((v, p) => v + p.x, 0) / up.length - b.x, my = up.reduce((v, p) => v + p.y, 0) / up.length - b.y, n = Math.hypot(mx, my), c = n < 5 ? 0 : mx / n, e = n < 5 ? 1 : my / n;
    z.x = b.x + c * D.at; z.y = b.y + e * D.at; z.w = 0;
  }
  if (['roar', 'safe', 'quake', 'spread', 'judge', 'spin', 'freeze', 'ash', 'chain', 'pull', 'flip'].includes(k)) { z.x = b.x; z.y = b.y; z.w = 0; z.r = D.r || CF.boss.r; z.ht = {}; }
  if (k === 'safe') {   // 서 있는 사람마다 가까운 옆쪽에 하나씩. 둘이 붙어 있으면 양옆으로 나눈다
    const up = s.p.filter(p => p.hp > 0), g = Math.random() < 0.5 ? 0.75 : -0.75, A = up.map(p => Math.atan2(p.y - b.y, p.x - b.x) + g), at = Math.min(D.at, bossSafe(s) - D.r);
    if (A.length < 2) A[1] = A[0]; else if (Math.abs(angD(A[0] - A[1])) < 0.9) A[1] = A[0] - 2 * g;
    z.x = Math.round(b.x + Math.cos(A[0]) * at); z.y = Math.round(b.y + Math.sin(A[0]) * at); z.dx = Math.round(b.x + Math.cos(A[1]) * at); z.dy = Math.round(b.y + Math.sin(A[1]) * at);
  }
  if (k === 'quake') o.qk = s.time; if (k === 'ash' || k === 'chain' || k === 'flip') o.cc = s.time; if (k === 'pull') o.pl = s.time;
  if (k === 'spin') { z.dx = -Math.sin(a); z.dy = Math.cos(a); z.w = (Math.random() < 0.5 ? 1 : 0) + (o.ph < 3 ? 2 : 4); if (o.ph < 3) { z.dx = -Math.cos(a); z.dy = -Math.sin(a); } }   // 2단계는 벽 하나, 3단계는 둘이고 가운데서 방향을 바꾼다. 노린 사람의 양옆에서 시작
  if (k === 'judge') { o.big = s.time; o.mk = s.p.map(() => s.time); }
  if (k === 'mark') o.mk[j] = o.big = s.time;
  for (const f of ['x', 'y', 'r', 'w', 'dm']) if (q[f] !== undefined) z[f] = q[f];
  s.zn.push(z); o.act = q.act || k; o.actT = tt + (D.on || 0); o.actA = q.x === b.x || k === 'out' ? o.a : a; if (!q.n) { o.l2 = o.last; o.last = q.act || k; } o.n[k][0]++;
  ev.push({ k: 'bo', w: 'cast', z: ZK.indexOf(z.k), b: k === 'slam' || k === 'mark' ? j : -1, n: q.n || 0, c: BACT.indexOf(q.act || k) });
}
// 시안 62 연타: 공격 하나가 단계마다 여러 번으로 늘어난다. o.sq = [언제, 할 일] (방장만 갖고 있고 예고는 s.zn으로 간다)
const BFAST = ['slam', 'sweep', 'line', 'ring', 'roar', 'safe', 'spread', 'spin', 'ash', 'chain', 'pull', 'out', 'flip'];
function bossSeq(s, b, k, L, ev) { const q = recNew(k); recTag(s, null); if (k === 'cub') s.bo.cubq = q; bossSeq1(s, b, k, L, ev, q); recTag(s, q); }
function bossSeq1(s, b, k, L, ev, rq) {
  const o = s.bo, B = CF.boss, T = B.tempo, ph = o.ph - 1, n = (B.seq[k] || [1, 1, 1])[ph], tt = x => B[x].t * B.tk[ph] * T, add = (at, f) => o.sq.push([s.time + at, () => { recTag(s, null); f(); recTag(s, rq); }]), up = () => s.p.map((p, j) => j).filter(j => s.p[j].hp > 0);
  const cast = (kk, q) => bossCast(s, b, kk, s.p.filter(p => p.hp > 0), ev, q), lead = (j, sec) => { const p = s.p[j], v = o.mv[j] || { vx: 0, vy: 0 }; let x = p.x + v.vx * sec, y = p.y + v.vy * sec; const d = Math.hypot(x - W / 2, y - H / 2) || 1, m = Math.min(1, (B.r - 20) / d); return { x: W / 2 + (x - W / 2) * m, y: H / 2 + (y - H / 2) * m }; };
  const drop = (x, y, t, r, act) => { o.n.erupt[0]++; if (act) { o.act = act; o.actT = Math.max(o.actT, t); } s.zn.push({ id: s.nid++, o: s.nt, k: 'bErupt', dm: B.hit.rain, x, y, dx: 0, dy: 1, r, w: 0, t, t0: t, el: '', q: s.p.map(() => Math.random()), ht: {} }); };
  const slams = (i, t, r) => { for (const j of up()) cast('slam', { j, n: i, t, r, dm: B.hit.slam, ...(i ? lead(j, Math.random() * 0.45) : {}) }); };
  const many = (m, t, r, dm) => {   // 작은 원 m개가 한꺼번에: 한 사람에 하나씩, 나머지는 그 둘레에 흩어서
    const u = up(), P = u.map(j => lead(j, 0.15)); for (let q = 0; q < 60 && P.length < m; q++) { const p = s.p[u[q % u.length]], a = Math.random() * 6.283, d = 70 + Math.random() * 110, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, e = Math.hypot(x - b.x, y - b.y); if (e < B.r - 10 && e > 70 && P.every(c => Math.hypot(c.x - x, c.y - y) > r * 1.6)) P.push({ x, y }); }
    for (const c of P) { drop(Math.round(c.x), Math.round(c.y), t, r); s.zn[s.zn.length - 1].dm = dm; } };
  const rain = (m, act) => { for (let i = 0; i < m; i++) add(i * B.rain.gap * T, () => { const u = up(), j = u[i % u.length], near = i % 3 === 0, q = near ? lead(j, 0.2) : null, a = Math.random() * 6.283, d = near ? Math.random() * 45 : 100 + Math.sqrt(Math.random()) * (B.r - 130); drop((q ? q.x : b.x) + Math.cos(a) * d, (q ? q.y : b.y) + Math.sin(a) * d, B.rain.t * B.tk[ph] * T, B.rain.r, act); }); };
  const head = L.length ? turnOf(s, b, L, k) : s.p[0], a0 = (o.hd = s.p.indexOf(head), Math.atan2(head.y - b.y, head.x - b.x)), said = act => { o.l2 = o.last; o.last = act; ev.push({ k: 'bo', w: 'cast', z: ZK.indexOf(act === 'out' ? 'bOut' : 'bErupt'), b: -1, n: 0, c: BACT.indexOf(act) }); };
  const put = (kk, q, more, i = 0) => { const z = Object.assign({ id: s.nid++, o: s.nt, k: BZK[kk], x: b.x, y: b.y, dx: 0, dy: 1, r: B.r, w: 0, t: 1, el: '', q: s.p.map(() => Math.random()), ht: {} }, q); z.t0 = z.t; s.zn.push(z); o.act = kk; o.actT = Math.max(o.actT, z.t + more); o.actA = kk === 'tide' ? Math.atan2(-z.dy, -z.dx) : o.a; o.n[kk][0]++; if (!i) { o.l2 = o.last; o.last = kk; ev.push({ k: 'bo', w: 'cast', z: ZK.indexOf(z.k), b: kk === 'cord' || kk === 'egg' ? z.w : -1, n: 0, c: BACT.indexOf(kk) }); } };
  o.cn[k] = (o.cn[k] || 0) + 1;
  if (o.ice && iceSeq(s, b, k, { add, put, lead, up, tt, T, ph, a0, head: s.p.indexOf(head) })) { o.sq.sort((x, y) => x[0] - y[0]); return; }
  if (k === 'slam') for (let i = 0; i < n; i++) { const big = ph === 2 && i === n - 1; add(i * 0.66 * T, () => slams(i, i ? (big ? 1.25 : 1) * T : tt('slam'), big ? 120 : i ? 80 : undefined)); }
  else if (k === 'sweep') { for (let i = 0; i < n; i++) add(i * 0.85 * T, () => { if (i < 2) cast('sweep', { a: a0 + i * Math.PI, r: 240, n: i, dm: B.hit.sweep, t: i ? 1.15 * T : undefined }); else for (const e of [-1, 1]) cast('sweep', { a: a0 + e * Math.PI / 2, r: 240, n: i, dm: B.hit.sweep, t: 1.25 * T }); }); }
  else if (k === 'line') for (let i = 0; i < n; i++) add(i * 0.85 * T, () => cast('line', { a: a0 + (i % 2) * Math.PI / 6, n: i, dm: B.hit.line, t: i ? 1 * T : undefined }));
  else if (k === 'ring') { const w = a0 + (Math.random() < 0.5 ? 0.5 : -0.5); for (let i = 0; i < n; i++) add(i * 1.5 * T, () => { cast('ring', { n: i }); const z = s.zn[s.zn.length - 1], a = w + i * Math.PI / 3; z.dx = Math.cos(a); z.dy = Math.sin(a); }); }
  else if (k === 'roar') { const t1 = tt('roar'); for (let i = 0; i < n; i++) add(i * (t1 - 0.35), () => cast('roar', { a: a0 + i * Math.PI, n: i, t: i ? 1.9 * T : undefined })); }
  else if (k === 'out') { const f = Math.random() < 0.5 ? 0 : 1; for (let i = 0; i < n; i++) add(i * B.out.gap * T, () => { const t = i ? 1.25 * T : tt('out'); (i + f) % 2 ? cast('out', { t, n: i }) : cast('slam', { act: 'out', j: up()[0], x: b.x, y: b.y, r: B.out.r, dm: B.out.d, t, n: i }); }); }
  else if (k === 'rain') { said(k); rain(n, 'rain'); }
  else if (k === 'chase') { said(k); for (let i = 0; i < n; i++) add(i * B.chase.gap * T, () => { for (const j of up()) { const q = lead(j, 0.25); drop(q.x, q.y, B.chase.t * T, B.chase.r, 'chase'); } }); }
  else if (k === 'tide') for (let i = 0; i < B.tide.n[ph]; i++) add(i * B.tide.gap * T, () => {   // 노린 사람 쪽에서 너무 멀지 않은 곳에 빈틈. 가운데는 보스가 막고 있어 비켜 둔다
    const a = a0 + Math.PI + (Math.random() < 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.7) + (i ? Math.PI / 2 : 0), c = Math.cos(a), e = Math.sin(a), u = up(), g = u.reduce((v, j) => v + (s.p[j].y - b.y) * c - (s.p[j].x - b.x) * e, 0) / Math.max(1, u.length) + (Math.random() - 0.5) * 220, w = (g < 0 ? -1 : 1) * Math.max(110, Math.min(260, Math.abs(g)));
    put('tide', { dx: r2(c), dy: r2(e), r: B.tide.half[ph], w: Math.round(w), t: i ? 1.5 * T : tt('tide') }, 1.6, i); });
  else if (k === 'seed') { const m = up().length < 2 ? 2 : B.seed.n[ph], a = Math.random() * 6.283, hi = Math.min(330, bossSafe(s) - 50); for (let i = 0; i < m; i++) { const q = a + i * 2 * Math.PI / m + (Math.random() - 0.5) * 0.5, d = hi - Math.random() * 110; put('seed', { x: Math.round(b.x + Math.cos(q) * d), y: Math.round(b.y + Math.sin(q) * d), r: B.seed.r, t: B.seed.t * T }, 0, i); } if (ph) add(2.4 * T, () => slams(1, 1.2 * T)); }
  else if (k === 'cover') {   // 영웅이 선 자리에 바위가 떨어진다 → 비켰다가 그 뒤로 숨는다
    const C = B.cover, F = C.fall * T, t = tt('cover'), hi = Math.min(C.at[1], bossSafe(s) - 110), u = up().map(j => [Math.atan2(s.p[j].y - b.y, s.p[j].x - b.x), Math.max(C.at[0], Math.min(hi, dist(s.p[j], b)))]);
    if (u.length > 1) { const e = angD(u[1][0] - u[0][0]); if (Math.abs(e) < 1) u[1][0] = u[0][0] + (e < 0 ? -1 : 1); }   // 두 바위는 떨어뜨려 놓는다
    const P = u.map(([a, d]) => [Math.round(b.x + Math.cos(a) * d), Math.round(b.y + Math.sin(a) * d)]), P2 = P[1] || P[0];
    for (const [x, y] of P) s.zn.push({ id: s.nid++, o: s.nt, k: 'bRock', x, y, dx: 0, dy: 1, r: C.fr, w: C.rr, t: F, t0: F, l: 0.45 + t + C.bt * T, el: '', q: s.p.map(() => Math.random()), ht: {} });
    o.act = 'cover'; o.actT = F + 0.3 + t; o.actA = o.a; ev.push({ k: 'bo', w: 'cast', z: ZK.indexOf('bRock'), b: -1, n: 0, c: BACT.indexOf('cover') });
    add(F + 0.3, () => put('cover', { x: P[0][0], y: P[0][1], dx: P2[0], dy: P2[1], r: 40, t }, 0));
    add(F + 0.45 + t, () => P.forEach(([x, y]) => { drop(x, y, C.bt * T, C.br, 'cover'); s.zn[s.zn.length - 1].dm = C.bd; })); }
  else if (k === 'memo') { const a = a0 + Math.random() * 6.283, M = B.memo; let w = 0, l = -1; for (let i = 0; i < M.n; i++) { let m; do m = MEMO[Math.floor(Math.random() * MEMO.length)]; while (m === l); l = m; w += m * 256 ** i; } put('memo', { dx: r2(Math.cos(a)), dy: r2(Math.sin(a)), w, t: M.show * M.n + M.wait * T }, M.gap * (M.n - 1) * T); }
  else if (k === 'cord') { o.cd = s.time; const u = up(), j = s.p.indexOf(head); put('cord', { w: j, t: B.cord.t * T }, 2); }
  // 시안 71·77
  else if (k === 'crum') put('crum', { t: B.crum.t * T }, B.crum.on);
  else if (k === 'glyph') for (let i = 0; i < B.glyph.n[ph]; i++) add(i * (B.glyph.t * T + 0.5), () => {   // 지금 선 칸의 바로 옆 칸 무늬를 준다: 반대편까지 뛰지 않아도 된다
    const a = a0 + (Math.random() - 0.5) * 1.2, q = { x: b.x, y: b.y, dx: r2(Math.cos(a)), dy: r2(Math.sin(a)) }; let w = 0; s.p.forEach((p, j) => { w += (glyphI(q, p.x, p.y) + (Math.random() < 0.5 ? 1 : 3)) % 4 << 2 * j; }); put('glyph', { ...q, w, t: B.glyph.t * T }, 0, i); });
  else if (k === 'shade') { o.sh = s.time; up().forEach((j, i) => { const a = Math.atan2(s.p[j].y - b.y, s.p[j].x - b.x) + (i ? -1.3 : 1.3); put('shade', { x: Math.round(b.x + Math.cos(a) * 330), y: Math.round(b.y + Math.sin(a) * 330), w: j, r: B.shade.r, t: B.shade.t, c: 0, la: -9 }, 0, i); }); o.act = ''; o.actT = 0; }
  else if (k === 'cub') { o.cu = s.time; const n = up().length > 1 ? B.cub.n[ph] : 3, a = a0 + Math.PI / n; put('cub', { w: n, dx: r2(Math.cos(a)), dy: r2(Math.sin(a)), t: B.cub.t * T }, 0); }
  else if (k === 'gaze') put('gaze', { t: B.gaze.t * B.tk[ph] * T }, 0);
  else if (k === 'link') { const D = B.link; o.lk = s.time; put('link', { r: D.len, t: D.t * T }, D.on); for (let i = 0; i < D.n; i++) add(D.t * T + 0.4 + i * D.gap * T, () => { if (s.zn.some(z => z.k === 'bLink')) many(D.c[ph], D.ct * T, D.cr, D.cd); }); }
  else if (k === 'blow') { const D = B.blow, t1 = tt('blow'); for (let i = 0; i < D.n[ph]; i++) add(i * (t1 + D.gap), () => put('blow', { w: D.dist[ph], t: i ? D.t2 * T : t1 }, 0.5, i)); }
  else if (k === 'egg') { o.eg = s.time; const u = up(), j = s.p.indexOf(head); put('egg', { w: j, x: s.p[j].x, y: s.p[j].y, r: 60, t: B.egg.t * T }, B.egg.on); }
  else if (k === 'spell') { const D = B.spell, n = up().length > 1 ? D.n : D.n - 1, at = Math.min(D.at, bossSafe(s) - 40), a = a0 + Math.PI / n; o.sp = s.time; put('spell', { w: n, t: D.t * T }, 0); for (let i = 0; i < n; i++) bossMon(s, 'O', Math.round(b.x + Math.cos(a + i * 2 * Math.PI / n) * at), Math.round(b.y + Math.sin(a + i * 2 * Math.PI / n) * at), D.hits); if (ph === 2) for (const e of [2.5, 5.5]) add(e * T, () => { if (s.zn.some(z => z.k === 'bSpell')) slams(1, 1.3 * T); }); }
  else if (k === 'thorn') { put('thorn', { r: 100, t: B.thorn.t * T }, B.thorn.on); add(B.thorn.t * T + 0.7, () => slams(1, 1.4 * T)); if (ph) add(B.thorn.t * T + 2, () => slams(2, 1.3 * T)); }
  else if (k === 'feed') { const D = B.feed, a = Math.random() * 6.283, hi = Math.min(B.r, bossSafe(s)) - 15; for (let i = 0; i < D.n; i++) { const q = a + i * 2 * Math.PI / D.n, c = r2(-Math.cos(q)), e = r2(-Math.sin(q)); put('feed', { x: Math.round(b.x - c * hi), y: Math.round(b.y - e * hi), dx: c, dy: e, r: D.r, w: D.v, t: D.t * T + i * D.gap }, (hi - 80) / D.v, i); } }
  else if (k === 'rage') { o.rg = s.time; add(0, () => cast('slam', { act: 'rage', j: up()[0], x: b.x, y: b.y, r: B.out.r, dm: B.out.d, t: 1.3 * T })); add(0.95 * T, () => cast('out', { t: 1.2 * T, n: 1 })); for (const i of [2, 3]) add((0.95 + (i - 1) * 0.9) * T, () => cast('line', { a: a0 + (i % 2) * Math.PI / 6, n: i, dm: B.hit.line, t: 1 * T })); add(3.5 * T, () => slams(4, 1.05 * T, 80)); add(4.2 * T, () => slams(5, 1.2 * T, 120)); }
  else {   // 하나짜리 공격. 3단계에는 바로 뒤에 내려치기가 붙는다
    bossCast(s, b, k, L, ev); const z = s.zn[s.zn.length - 1];
    if (ph === 2 && (k === 'safe' || k === 'quake' || k === 'freeze')) add(z.t0 + (k === 'safe' ? -0.2 : k === 'quake' ? 0.9 : B.freeze.on), () => slams(1, 1.05 * T));
    if (ph === 2 && k === 'spin') add(z.t0 + 0.4, () => rain(8));
  }
  o.sq.sort((x, y) => x[0] - y[0]);
}
// 얼음공주의 공격 네 가지 (시안 89 가). 처리했으면 1
function iceSeq(s, b, k, { add, put, lead, up, tt, T, ph, a0, head }) {
  const D = CF.boss[k], lim = CF.boss.r - 14;
  if (k === 'spear') {   // 영웅마다 하나, 나머지는 번갈아 그 둘레에
    const u = up(), P = u.map(j => lead(j, 0.2)); for (let q = 0; q < 80 && P.length < D.n[ph]; q++) { const p = s.p[u[P.length % u.length]], a = Math.random() * 6.283, d = 60 + Math.random() * 130, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, e = Math.hypot(x - b.x, y - b.y); if (cenD(x, y) < lim && e > 70 && P.every(c => Math.hypot(c.x - x, c.y - y) > D.r * 1.5)) P.push({ x, y }); }
    P.forEach((c, i) => put('spear', { x: Math.round(c.x), y: Math.round(c.y), r: D.r, t: tt('spear') + i * D.dt }, 0, i)); return 1; }
  if (k === 'spike') { for (let i = 0; i < D.seq[ph]; i++) add(i * D.gap * T, () => { const a = a0 + (i % 2) * Math.PI / D.n; put('spike', { dx: r2(Math.cos(a)), dy: r2(Math.sin(a)), t: i ? 1.2 * T : tt('spike') }, 0, i); }); return 1; }
  if (k === 'hole') { const u = up(), h = s.bo.hd >= 0 ? s.bo.hd : u[0], L = [h, ...u.filter(j => j !== h)].slice(0, D.n[ph]); L.forEach((j, i) => { const c = lead(j, 0.2); put('hole', { x: Math.round(c.x), y: Math.round(c.y), r: D.r, t: tt('hole') }, 0, i); }); return 1; }
  if (k === 'snow') { for (let i = 0; i < D.seq[ph]; i++) add(i * D.gap * T, () => { const u = up(), h = s.bo.hd, j = i ? u.find(q => q !== h) ?? u[0] : u.includes(h) ? h : u[0], p = s.p[j], a = Math.atan2(p.y - b.y, p.x - b.x); put('snow', { dx: r2(Math.cos(a)), dy: r2(Math.sin(a)), t: i ? 1.2 * T : tt('snow') }, 0, i); s.bo.actA = a; }); return 1; }
  // 시안 116의 새 공격 여섯
  const o = s.bo, x0 = Math.round(b.x), y0 = Math.round(b.y), last = () => s.zn[s.zn.length - 1];
  if (k === 'twin') {   // 얼음 분신: w = 진짜 번호
    const a = Math.random() * 6.283, w = Math.floor(Math.random() * 3); put('twin', { x: W / 2, y: H / 2, dx: r2(Math.cos(a)), dy: r2(Math.sin(a)), w, r: D.at, t: D.t }, CF.boss.shot.t);
    const z = last(), c = twinAt(z, w); z.fx = b.x; z.fy = b.y; z.hl = {}; z.n = 0; z.mo = [0, 1, 2].map(i => i === w ? null : bossMon(s, 'O', x0, y0, D.hits)); iceGo(s, D.go, b.x, b.y, c.x, c.y, 1); return 1; }
  if (k === 'jail') { o.jl = s.time; put('jail', { x: Math.round(s.p[head].x), y: Math.round(s.p[head].y), w: head, r: D.r, t: D.t }, D.on); return 1; }
  if (k === 'sball') { const u = up(), L = [head, ...u.filter(j => j !== head)].slice(0, D.n[ph]); L.forEach((j, i) => { const a = Math.atan2(s.p[j].y - b.y, s.p[j].x - b.x) + (i % 2 ? 0.12 : -0.12); put('sball', { x: x0, y: y0, dx: r2(Math.cos(a)), dy: r2(Math.sin(a)), w: Math.floor(Math.random() * 100), r: D.r0, t: D.t + i * D.gap }, 1.6, i); }); return 1; }
  if (k === 'mirror') { put('mirror', { x: x0, y: y0, dx: r2(Math.cos(o.a)), dy: r2(Math.sin(o.a)), w: 0, t: D.t }, D.on); const z = last(); z.an = o.a; z.j = head; z.hl = {}; z.bk = 1; return 1; }
  if (k === 'slash') {   // 길을 차례로 그리고, 같은 차례로 베고 지나간다
    const C = []; for (let i = 0; i < D.n[ph]; i++) {
      add(i * D.gap, () => { const u = up(); if (!u.length) return; const j = u[(Math.max(0, u.indexOf(head)) + i) % u.length], c = lead(j, 0.3), q = C[i - 1], x = q ? q.x1 : x0, y = q ? q.y1 : y0; let a = Math.atan2(c.y - y, c.x - x);
        if (q) { const pa = Math.atan2(q.y - y, q.x - x), df = angD(a - pa); if (Math.abs(df) < 0.5) a = pa + (df < 0 ? -0.5 : 0.5); }   // 온 길로 되돌아가지 않는다
        const dx = r2(Math.cos(a)), dy = r2(Math.sin(a)), l = Math.round(rimL(x, y, dx, dy, D.rim)); C[i] = { x, y, x1: Math.round(x + dx * l), y1: Math.round(y + dy * l) }; put('slash', { x, y, dx, dy, r: l, w: D.w, t: D.t + i * (D.cut - D.gap) }, D.go + 0.1, i); o.actA = a; });
      add(D.t + i * D.cut, () => { const c = C[i]; if (!c) return; o.a = o.actA = Math.atan2(c.y1 - c.y, c.x1 - c.x); iceGo(s, D.go, c.x, c.y, c.x1, c.y1); }); }
    return 1; }
  if (k === 'dance') { put('dance', { x: x0, y: y0, dx: r2(Math.cos(a0)), dy: r2(Math.sin(a0)), w: Math.random() < 0.5 ? 1 : -1, r: D.r, t: D.t }, D.on); return 1; }
  return 0;
}
// ---- 얼음공주의 움직임과 새 공격 (시안 116, 2026-12-29 사용자 "미끄러지기랑 사라지기 섞고 공격 여섯 개 모두"). 모습은 ice.js, 수치는 CFG.boss.skate·van·twin·shot·jail·sball·mirror·slash·dance ----
// 모두 바닥 예고(s.zn) 하나로 나타내고, 길·구르는 자리·눈꽃 자리는 예고의 값과 시각 t만으로 셈해 두 폰이 같다. 공주의 자리는 o.px·o.py
// iSkate x·y 처음, dx·dy 끝 자리, w 휘는 쪽 · iVan x·y 진짜 자리, dx·dy 가짜 둘을 정하는 방향 · iTwin dx·dy 첫 자리의 방향, w 진짜 번호 · iShot·iSlash 길 (r 길이, w 폭)
// iJail w 언 영웅, 언 뒤에는 x·y 얼음덩이, dx·dy 터질 자리 · iBall w 튕기는 각도를 정하는 수 · iMirror dx·dy 거울 쪽, w 맞은 횟수 · iDance w 도는 쪽
const cenD = (x, y) => Math.hypot(x - W / 2, y - H / 2), easeI = u => u * u * (3 - 2 * u);
const inCen = (x, y, m) => { const d = cenD(x, y), k = d > m ? m / d : 1; return { x: Math.round(W / 2 + (x - W / 2) * k), y: Math.round(H / 2 + (y - H / 2) * k) }; };
const rimL = (x, y, c, n, r) => { const X = x - W / 2, Y = y - H / 2, q = X * c + Y * n; return -q + Math.sqrt(Math.max(0, q * q - X * X - Y * Y + r * r)); };   // 이 방향으로 반지름 r까지 남은 거리
const skDur = z => Math.hypot(z.dx - z.x, z.dy - z.y) / CF.boss.skate.v + CF.boss.skate.add;
const skAt = (z, u) => { const X = z.dx - z.x, Y = z.dy - z.y, l = Math.hypot(X, Y) || 1, k = CF.boss.skate.bend * z.w, mx = (z.x + z.dx) / 2 - Y / l * k, my = (z.y + z.dy) / 2 + X / l * k, v = 1 - u; return { x: v * v * z.x + 2 * u * v * mx + u * u * z.dx, y: v * v * z.y + 2 * u * v * my + u * u * z.dy }; };
const vanAt = (z, i) => { if (!i) return { x: z.x, y: z.y }; const a = Math.atan2(z.dy, z.dx) + (i > 1 ? -2.1 : 2.1), r = Math.max(150, cenD(z.x, z.y)); return { x: W / 2 + Math.cos(a) * r, y: H / 2 + Math.sin(a) * r }; };
const twinAt = (z, i) => { const a = Math.atan2(z.dy, z.dx) + i * Math.PI * 2 / 3; return { x: W / 2 + Math.cos(a) * CF.boss.twin.at, y: H / 2 + Math.sin(a) * CF.boss.twin.at }; };
const jailOn = z => z.k === 'iJail' && z.t < -CF.boss.grace - 0.04;   // 얼어 있는가 (피했으면 그 전에 예고가 사라진다)
function ballWay(z) {   // 벽에 튕기는 길 세 토막: [x, y, 방향 c, n, 길이]
  if (z.bw) return z.bw; const L = []; let x = z.x, y = z.y, a = Math.atan2(z.dy, z.dx);
  for (let k = 0; k < 3; k++) { const c = Math.cos(a), n = Math.sin(a), l = rimL(x, y, c, n, CF.boss.sball.rim); L.push([x, y, c, n, l]); x += c * l; y += n * l; const w = Math.atan2(y - H / 2, x - W / 2); a = 2 * w + Math.PI - a + ((z.w * (k * 37 + 13)) % 100 / 100 - 0.5) * 0.35; if (Math.cos(a - w) > -0.35) a = w + Math.PI + (z.w >> k & 1 ? 0.9 : -0.9); }
  return z.bw = L;
}
function ballAt(z, e) {   // 구르기 시작한 지 e초 뒤의 자리와 크기. k 몇 번째 토막, end 다 굴렀다
  const D = CF.boss.sball, L = ballWay(z), go = e * D.v; let l = go, k = 0; while (k < 3 && l > L[k][4]) l -= L[k++][4]; const q = L[Math.min(k, 2)], m = k > 2 ? q[4] : l;
  return { x: q[0] + q[2] * m, y: q[1] + q[3] * m, c: q[2], n: q[3], r: D.r0 + Math.min(D.r1, go * D.grow), k, end: k > 2 };
}
function danceF(z, e) {   // 눈꽃 춤을 시작한 지 e초 뒤의 눈꽃들: 자리와 나온 뒤 흐른 시간 g
  const D = CF.boss.dance, L = []; let a = Math.atan2(z.dy, z.dx);
  for (let i = 0; i * D.gap < Math.min(e, D.on); i++) { const t = i * D.gap, g = e - t, d = 50 + D.v * g; a += D.turn * (t < D.flip ? z.w : -z.w); if (d > 900) continue; for (let q = 0; q < D.n; q++) { const v = a + q * Math.PI * 2 / D.n, x = z.x + Math.cos(v) * d, y = z.y + Math.sin(v) * d; if (cenD(x, y) < 436) L.push({ x, y, g }); } }
  return L;
}
function iceBody(p) {   // 공주의 몸과 얼음덩이는 못 지나간다. 두 폰이 같게 p.ib로만 정한다
  for (const F of p.ib) { rockOut(F, p, R); const m = F.w + R, hi = CF.boss.r - R / 2; if (cenD(p.x, p.y) <= hi || cenD(F.x, F.y) + m <= hi || Math.hypot(p.x - F.x, p.y - F.y) > m + 1) continue;
    const c = Math.atan2(H / 2 - F.y, W / 2 - F.x); let a = Math.atan2(p.y - F.y, p.x - F.x); for (let i = 0; i < 24 && cenD(p.x, p.y) > hi; i++) { a += Math.sign(angD(c - a) || 1) * 0.14; p.x = F.x + Math.cos(a) * m; p.y = F.y + Math.sin(a) * m; } }   // 벽과 공주 사이에 끼면 안쪽으로 돌려 놓는다
}
function shareIce(s) {   // 공주가 안 보이는지, 어디가 막혔는지 (방장은 매 칸, 손님은 상태를 받을 때)
  const o = s.bo; if (!o || !o.ice) return; const b = s.m.find(m => m.ty === 'L'), v = s.zn.find(z => z.k === 'iVan'), w = s.zn.find(z => z.k === 'iTwin'), c = s.zn.find(jailOn);
  if (b) b.hid = v && v.t > 0 && v.t <= CF.boss.van.gone ? 1 : 0;
  const L = b && b.hp > 0 && !b.hid && !['skate', 'van', 'slash'].includes(o.act) && !(w && w.t0 - w.t < CF.boss.twin.go) ? [{ x: b.x, y: b.y, w: MT.L.r }] : [];
  s.p.forEach((p, j) => { p.ib = c && c.w !== j ? L.concat({ x: c.x, y: c.y, w: 32 }) : L; });
}
const iceGo = (s, d, x, y, x1, y1, e) => { s.bo.go = { t: s.time, d, x, y, x1, y1, e }; };
function icePut(s, b) {   // 이번 칸의 공주 자리
  const o = s.bo; if (o.px === undefined) { o.px = W / 2; o.py = H / 2; }
  for (const z of s.zn) {
    if (z.k === 'iVan' && z.t <= CF.boss.van.gone) { o.px = z.x; o.py = z.y; }
    if (z.k !== 'iSkate' || z.t > 0 || z.end) continue; const u = Math.min(1, -z.t / skDur(z)), e = easeI(u), p = skAt(z, e), f = skAt(z, Math.min(1, e + 0.02)); o.px = p.x; o.py = p.y; if (u >= 1) z.end = 1; else o.a = o.actA = Math.atan2(f.y - p.y, f.x - p.x);
  }
  const g = o.go; if (g) { const u = Math.min(1, (s.time - g.t) / g.d), e = g.e ? easeI(u) : u; o.px = g.x + (g.x1 - g.x) * e; o.py = g.y + (g.y1 - g.y) * e; if (u >= 1) o.go = null; }
  b.x = o.px; b.y = o.py;
}
const ICEN = ['spike', 'snow', 'share', 'dance'];   // 가운데에서 쓰는 공격
function iceMove(s, b, k, ev) {   // 다음 공격 k를 하러 자리를 옮긴다: 1단계는 미끄러지기만, 2단계부터 사라지기도
  const o = s.bo, B = CF.boss, mid = ICEN.includes(k), up = s.p.filter(p => p.hp > 0); if (mid && cenD(b.x, b.y) < 40) return 0;
  let to = { x: W / 2, y: H / 2 }, bv = -1e9;
  if (!mid) for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * B.skate.out, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r, n = Math.min(...up.map(p => Math.hypot(p.x - x, p.y - y))), v = -Math.abs(Math.hypot(x - b.x, y - b.y) - 300) / 100 - Math.abs(n - 200) / 60 - (n < 130 ? 6 : 0) + Math.random() * 0.4; if (v > bv) { bv = v; to = { x: Math.round(x), y: Math.round(y) }; } }   // 지금 자리에서 300쯤, 영웅에게서 200쯤
  const van = Math.random() < B.van.ph[o.ph - 1], a = van ? cenD(to.x, to.y) < 5 ? Math.random() * 6.283 : Math.atan2(to.y - H / 2, to.x - W / 2) : 0, rq = van ? recNew('van') : null, t = van ? B.van.t : B.skate.t;
  const z = { id: s.nid++, o: s.nt, k: van ? 'iVan' : 'iSkate', x: van ? to.x : Math.round(b.x), y: van ? to.y : Math.round(b.y), dx: van ? r2(Math.cos(a)) : to.x, dy: van ? r2(Math.sin(a)) : to.y, r: van ? B.van.r : B.skate.r, w: van ? 0 : Math.random() < 0.5 ? 1 : -1, t, t0: t, el: '', q: s.p.map(() => Math.random()), ht: {}, rq };
  s.zn.push(z); o.act = van ? 'van' : 'skate'; o.actT = van ? t + B.van.end : t + skDur(z); o.actA = van ? o.a : Math.atan2(to.y - b.y, to.x - b.x); if (van) o.n.van[0]++; ev.push({ k: 'bo', w: 'cast', z: ZK.indexOf(z.k), b: -1, n: 1, c: BACT.indexOf(o.act) }); return 1;
}
function iceSpear(s, x, y, t, r, dm, rq) { const c = inCen(x, y, CF.boss.r - 18); s.zn.push({ id: s.nid++, o: s.nt, k: 'iSpear', x: c.x, y: c.y, dx: 0, dy: 1, r, dm, w: 1, t, t0: t, el: '', q: s.p.map(() => Math.random()), ht: {}, rq }); }
// 영웅이 공주를 때렸다. 1 = 안 통함 (사라졌거나 거울 앞)
function iceHurt(s, b, d, by, ev) {
  if (b.hid) return 1; if (!isHero(s, by) || d < 1) return 0;
  const w = s.zn.find(z => z.k === 'iTwin' && !z.done), g = s.zn.find(z => z.k === 'iMirror' && z.t <= 0 && !z.done), cnt = z => { if (z.hl[by] > s.time) return 0; z.hl[by] = s.time + 0.15; return 1; };
  if (w && w.t0 - w.t > CF.boss.twin.go) w.n += cnt(w);
  if (!g) return 0; const D = CF.boss.mirror, q = CUR && CUR !== b ? CUR : s.p[by], a = Math.atan2(q.y - b.y, q.x - b.x);
  if (Math.abs(angD(a - g.an)) > D.back) { g.w += cnt(g); return 0; }
  if (!(s.time < g.rf)) { g.rf = s.time + D.each; iceSpear(s, s.p[by].x, s.p[by].y, 0.85, 42, D.sd, g.rq); ev.push({ k: 'bo', w: 'mir', b: by, x: Math.round(b.x + Math.cos(a) * 66), y: Math.round(b.y + Math.sin(a) * 66) }); }
  return 1;
}
const iceWarm = p => p.dashT > 0 || p.teleT > 0 || p.inv > 0 || ghostInv(p);   // 이동기를 쓰는 중
function iceZone(s, b, z, ev) {   // 땅에 떨어지고 끝나는 것이 아닌 예고: 서리 길·분신·얼음덩이·눈덩이·거울·눈꽃
  const o = s.bo, k = ZBK[z.k], D = CF.boss[k], up = s.p.map((p, j) => j).filter(j => s.p[j].hp > 0), G = CF.boss.grace, need = () => D.need + up.length; z.t -= DT; const e = -z.t;
  const hit = () => { if (z.go) return; z.go = 1; ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r }); }, say = (w, x, y, q) => ev.push(Object.assign({ k: 'bo', w, x: Math.round(x), y: Math.round(y) }, q)), end = () => { z.done = 1; if (o.act === k) { o.act = ''; o.actT = 0; } };
  const touch = (j, on) => { z.ct = z.ct || {}; return (z.ct[j] = on ? (z.ct[j] || 0) + DT : 0) >= G; };   // 닿은 채로 봐주는 시간이 지났는가 (손님 화면이 조금 늦어서)
  if (k === 'skate') {
    if (e <= 0) return; hit(); const T = skDur(z), n = easeI(Math.min(1, e / T)); if (e > T + D.hold) { z.done = 1; return; }
    for (const j of up) { const p = s.p[j]; if (iceWarm(p) || p.anti > 0 || p.slow > 0.25) continue; for (let i = 0; i <= 24 && i / 24 <= n; i++) { const q = skAt(z, i / 24); if (Math.hypot(p.x - q.x, p.y - q.y) < D.r) { p.slow = D.on; p.slowK = D.k; break; } } }
  } else if (k === 'twin') {
    const u = easeI(Math.min(1, (z.t0 - z.t) / D.go)), aim = i => { const c = i === z.w ? b : z.mo[i], p = s.p[up[i % up.length]]; return Math.atan2(p.y - c.y, p.x - c.x); }; if (!up.length) return;
    z.mo.forEach((m, i) => { if (!m) return; const c = twinAt(z, i); if (m.hp > 0) { m.x = m.hx = z.fx + (c.x - z.fx) * u; m.y = m.hy = z.fy + (c.y - z.fy) * u; } else if (!m.pop) { m.pop = 1; say('shard', m.hx, m.hy); if (z.sh && z.sh[i]) z.sh[i].done = 1; } });
    if (z.n >= need()) { z.mo.forEach(m => { if (m && m.hp > 0) say('shard', m.hx, m.hy); }); for (const q of z.sh || []) if (q) q.done = 1; z.done = 1; return bossTire(s, 1, ev); }
    if (e < 0) { o.actA = aim(z.w); return; }
    if (!z.go) { hit(); z.sh = [0, 1, 2].map(i => { if (i !== z.w && !(z.mo[i].hp > 0)) return null; const S = CF.boss.shot, a = aim(i), c = twinAt(z, i), dx = r2(Math.cos(a)), dy = r2(Math.sin(a)), x = Math.round(c.x), y = Math.round(c.y), q = { id: s.nid++, o: s.nt, k: 'iShot', x, y, dx, dy, r: Math.round(rimL(x, y, dx, dy, CF.boss.r - 8)), w: S.w, t: S.t, t0: S.t, el: '', q: s.p.map(() => Math.random()), ht: {}, rq: z.rq }; if (i === z.w) o.actA = a; o.n.shot[0]++; s.zn.push(q); return q; }); }
    if (e > D.stay) z.done = 1;
  } else if (k === 'jail') {
    const p = s.p[z.w]; if (!(p.hp > 0)) return end();
    if (e < 0) { if (z.t > D.lock) { z.x = Math.round(p.x); z.y = Math.round(p.y); } o.actA = Math.atan2(z.y - b.y, z.x - b.x); return; }
    if (!z.fz) {   // 떨어지는 순간 벗어났거나 안티가 켜져 있으면 안 언다
      const inn = (x, y) => Math.hypot(x - z.x, y - z.y) <= z.r + 4; if (!z.go) { hit(); if (inn(p.x, p.y) && !(p.anti > 0) && evade(s, z.w, ev)) return end(); }
      if (!inn(p.x, p.y)) { bossSlip(s, z.w, inn, ev, G); return end(); } if (p.anti > 0) { bossHurt(s, z.w, 0, ev); return end(); } if (e < G) return;
      z.fz = 1; z.dx = z.x = Math.round(p.x); z.dy = z.y = Math.round(p.y); z.vx = z.vy = 0; o.n.jail[1]++; recHit(s, z.w); say('ice', p.x, p.y, { b: z.w }); }
    z.x += z.vx * DT; z.y += z.vy * DT; z.vx *= 0.992; z.vy *= 0.992;
    for (const j of up) { const f = s.p[j]; if (j === z.w) continue; const d = dist(f, z) || 1; if (d < 58 && Math.hypot(z.vx, z.vy) < 120) { z.vx = (z.x - f.x) / d * D.v; z.vy = (z.y - f.y) / d * D.v; say('shove', z.x, z.y, { b: j }); } }
    p.stun = Math.max(p.stun || 0, 0.2); p.dashT = p.teleT = p.kt = p.glx = p.gly = 0; p.x = z.x; p.y = z.y; const free = w => { p.stun = 0; say('free2', z.x, z.y, { b: z.w, ok: w }); end(); };
    if (dist(z, b) < D.hit && Math.hypot(z.vx, z.vy) > 60) { p.x -= z.vx * DT * 3; p.y -= z.vy * DT * 3; free(1); o.n.push = (o.n.push || 0) + 1; return bossTire(s, 1, ev); }
    if (cenD(z.x, z.y) > 418) { free(0); bossHurt(s, z.w, D.rim, ev); return; }
    if (e >= D.on) { say('blast', z.dx, z.dy); free(0); for (const j of up) if (Math.hypot(s.p[j].x - z.dx, s.p[j].y - z.dy) <= D.br + R * 0.6) bossHurt(s, j, j === z.w ? D.d : D.dn, ev); }
  } else if (k === 'sball') {
    if (e < 0) return; hit(); const q = ballAt(z, e); if (q.k !== z.sg) { if (z.sg !== undefined) say('wall', q.end ? q.x : ballWay(z)[q.k][0], q.end ? q.y : ballWay(z)[q.k][1], { ok: q.end ? 1 : 0 }); z.sg = q.k; z.ht = {}; }
    if (q.end) { z.done = 1; const a = Math.atan2(H / 2 - q.y, W / 2 - q.x); for (let i = -2; i <= 2; i++) iceSpear(s, q.x + Math.cos(a + i * 0.5) * 150, q.y + Math.sin(a + i * 0.5) * 150, D.st, D.sr, D.sd, z.rq); return; }
    for (const j of up) { const p = s.p[j]; if (!touch(j, dist(p, q) < q.r + R * 0.7 && !iceWarm(p)) || z.ht[j]) continue; z.ht[j] = 1; if (bossHurt(s, j, D.d + q.r * D.dk, ev) > 0) { o.n.sball[1]++; bossPush(s, j, p.x - q.x, p.y - q.y, D.kb); } }
    for (const m of s.m) if (m.summon && m.hp > 0 && !z.ht['m' + m.id] && dist(m, q) < q.r + MT[m.ty].r) { z.ht['m' + m.id] = 1; hurtMinion(s, m, m.mhp * CF.boss.sumD, -1, ev); }
  } else if (k === 'mirror') {
    z.x = Math.round(b.x); z.y = Math.round(b.y); if (e > 0) hit(); if (!up.length) return; if (e > 3.2 && !z.sw) { z.sw = 1; z.j = up.find(j => j !== z.j) ?? z.j; } if (!(s.p[z.j].hp > 0)) z.j = up[0];
    const p = s.p[z.j], v = o.mv[z.j] || { vx: 0, vy: 0 }, d = angD(Math.atan2(p.y - b.y, p.x - b.x) - z.an); z.an = angD(z.an + Math.max(-D.turn * DT, Math.min(D.turn * DT, d))); z.dx = r2(Math.cos(z.an)); z.dy = r2(Math.sin(z.an)); o.a = o.actA = z.an;
    if (z.w >= need()) { say('crack', b.x, b.y); z.done = 1; return bossTire(s, 1, ev); }
    if ((z.bk -= DT) <= 0) { z.bk = D.every; iceSpear(s, p.x + v.vx * 0.4, p.y + v.vy * 0.4, 1.1, D.sr, D.sd, z.rq); } if (e >= D.on) end();
  } else if (k === 'dance') {
    if (e < 0) return; hit(); const F = danceF(z, e); if (e > D.on && !F.length) { z.done = 1; return; }
    for (const j of up) { const p = s.p[j]; if (!touch(j, !iceWarm(p) && F.some(f => dist(p, f) < D.r)) || z.ht[j] > s.time) continue; z.ht[j] = s.time + D.each; if (bossHurt(s, j, D.d, ev) > 0) o.n.dance[1]++; }
  }
}
const ICEZ = ['iSkate', 'iTwin', 'iJail', 'iBall', 'iMirror', 'iDance'];
function iceBite(s, b, L, ev) {   // 기본 공격: 걷는 앞을 노리는 작은 얼음창. 두 영웅을 번갈아
  const o = s.bo, D = CF.boss.shard, T = CF.boss.tempo, busy = !!o.act || o.sq.length;
  const go = p => { const q = o.mv[s.p.indexOf(p)], x = p.x + (q ? q.vx * 0.45 : 0), y = p.y + (q ? q.vy * 0.45 : 0), { x: X, y: Y } = inCen(x, y, CF.boss.r - 20), rq = recNew('shard'); rq.w = s.p.indexOf(p); o.bA = Math.atan2(y - b.y, x - b.x); o.bT = D.t * T + 0.3;
    s.zn.push({ id: s.nid++, o: s.nt, k: 'iSpear', x: X, y: Y, dx: 0, dy: 1, r: D.r, dm: D.d, w: 1, t: D.t * T, t0: D.t * T, el: '', q: s.p.map(() => Math.random()), ht: {}, rq }); o.n.bite++; if (!o.act) o.next = Math.max(o.next, 0.5); ev.push({ k: 'bo', w: 'bite', x: Math.round(p.x), y: Math.round(p.y), a: 1 }); };
  if (o.bq && (o.bq.t -= DT) <= 0) { const q = o.bq; if (busy || !(q.p.hp > 0)) o.bq = null; else { go(q.p); q.t = D.gap * T; if (++q.n >= D.n[o.ph - 1]) o.bq = null; } }
  if ((o.bite -= DT) > 0 || busy || o.bq) return;
  const p = L[o.bt++ % L.length]; o.bite = D.every[o.ph - 1]; go(p); if (D.n[o.ph - 1] > 1) o.bq = { p, n: 1, t: D.gap * T };
}
function snowLand(s, z, ev) {   // 눈보라: 안 다치고 느려진다. 안티로 막는다
  const o = s.bo, D = CF.boss.snow, IN = (x, y) => bossIn(z, x, y, R);
  if (!z.in) { ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r }); z.in = []; s.p.forEach((p, j) => { if (!(p.hp > 0)) return; if (!IN(p.x, p.y)) return bossSlip(s, j, IN, ev); if (p.anti > 0) bossHurt(s, j, 0, ev); else if (!evade(s, j, ev)) z.in.push(j); }); }
  if (z.t > -CF.boss.grace) return; z.done = 1;
  for (const j of z.in) { const p = s.p[j]; if (!(p.hp > 0)) continue; if (!IN(p.x, p.y)) { bossSlip(s, j, IN, ev, CF.boss.grace); continue; } if (p.anti > 0) { bossHurt(s, j, 0, ev); continue; } p.slow = Math.max(p.slow || 0, D.on); p.slowK = D.k; o.n.snow[1]++; recHit(s, j); }
}
function stepHole(s, z, ev) {   // 얼음 구멍: 깨지는 순간 다치고, 남은 동안 빠지면 조금씩 닳고 느려진다
  const o = s.bo, D = CF.boss.hole, IN = (x, y) => bossIn(z, x, y, R); z.t -= DT;
  if (z.t <= 0 && !z.go) { z.go = 1; ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: z.x, y: z.y, dx: 0, dy: 1, r: z.r }); z.in = []; s.p.forEach((p, j) => { if (!(p.hp > 0)) return; if (!IN(p.x, p.y)) return bossSlip(s, j, IN, ev); if (p.anti > 0) bossHurt(s, j, D.d, ev); else if (!evade(s, j, ev)) z.in.push(j); }); for (const m of s.m) if (m.summon && m.hp > 0 && IN(m.x, m.y)) hurtMinion(s, m, m.mhp * CF.boss.sumD, -1, ev); }
  if (z.go && !z.hi && z.t <= -CF.boss.grace) { z.hi = 1; for (const j of z.in) { const p = s.p[j]; if (!(p.hp > 0)) continue; if (!IN(p.x, p.y)) bossSlip(s, j, IN, ev, CF.boss.grace); else if (bossHurt(s, j, D.d, ev) > 0) o.n.hole[1]++; } z.r = D.hr; }
  if (z.hi) s.p.forEach((p, j) => { if (!(p.hp > 0) || p.dashT > 0 || p.inv > 0 || p.anti > 0 || dist(p, z) > D.hr) { z.ht[j] = Math.max(0.15, (z.ht[j] ?? 0.15) - DT); return; } if (!(p.slow > 0.25)) { p.slow = 0.25; p.slowK = D.k; } if ((z.ht[j] = (z.ht[j] ?? 0.15) - DT) > 0) return; z.ht[j] = D.tick; hurtPlayer(s, j, p.mhp * D.hd, ev, 0, ''); });
  if (z.t <= -D.on) z.done = 1;
}
function bossLand(s, z, ev) {
  const B = CF.boss, o = s.bo;
  if (z.k === 'iSnow') return snowLand(s, z, ev);
  if (z.k === 'bMark') {
    const p = s.p[z.w]; if (z.t > -B.grace && !(p.anti > 0 || p.shield > 0 || p.bar > 0)) return;   // 아직 안 막았으면 잠깐 기다려 준다
    z.done = 1;
    const lost = bossHurt(s, z.w, B.mark.d, ev, 1), ok = lost <= B.mark.ok;
    if (!ok) { o.n.mark[1]++; recHit(s, z.w); }
    ev.push({ k: 'bo', w: 'mark', b: z.w, x: Math.round(z.x), y: Math.round(z.y), ok: ok ? 1 : 0 });
    if (ok) bossTire(s, 0, ev);
    return;
  }
  if (z.k === 'bShare') {   // 모두 모였으면 바로, 아니면 잠깐 기다려 준다
    const up = s.p.map((p, j) => j).filter(j => s.p[j].hp > 0), ins = up.filter(j => dist(z, s.p[j]) <= z.r + R), D = B.share;
    if (z.t > -B.grace && ins.length < up.length) return;
    z.done = 1; const pc = ins.length ? D.d * up.length / ins.length : D.none, ok = ins.length === up.length;
    for (const j of ins.length ? ins : up) bossHurt(s, j, pc, ev, 1);
    if (!ok) { o.n.share[1]++; for (const j of up) recHit(s, j); }
    ev.push({ k: 'bo', w: 'share', x: Math.round(z.x), y: Math.round(z.y), ok: ok ? 1 : 0 });
    if (ok) bossTire(s, 2, ev);
    return;
  }
  if (z.k === 'bRing') {   // 불길이 지나가는 순간 막힌 쪽에 있고, 봐주는 시간 뒤에도 그쪽에 있으면 맞는다
    const G = B.ring, f = ringR(z), now = -z.t, wall = (t, r) => bossIn(Object.assign({}, z, { t: 0 }), t.x, t.y, r, -6), on = t => { const d = dist(z, t); return f >= d - 10 && f <= d + 20; };
    s.p.forEach((p, j) => {
      if (p.hp <= 0 || z.ht[j] === -1) return;
      if (z.ht[j] === undefined) { if (on(p) && wall(p, R)) { if (p.anti > 0) { z.ht[j] = -1; bossHurt(s, j, G.d, ev); } else if (!evade(s, j, ev)) z.ht[j] = now; } }
      else if (now - z.ht[j] >= B.grace) { z.ht[j] = -1; if (wall(p, R) && bossHurt(s, j, G.d, ev) > 0) o.n.ring[1]++; }
    });
    for (const m of s.m) if (m.summon && m.hp > 0 && !z.ht['m' + m.id] && on(m) && wall(m, MT[m.ty].r)) { z.ht['m' + m.id] = 1; hurtMinion(s, m, m.mhp * B.sumD, -1, ev); }
    if (f > B.r + 50) z.done = 1;
    return;
  }
  if (bossLand2(s, z, ev)) return;
  const k = ZBK[z.k];
  if (z.in) {   // 떨어질 때 안에 있던 사람: 봐주는 시간이 지나도 안에 있으면 맞는다
    if (z.t > -B.grace) return;
    z.done = 1; for (const j of z.in) { const p = s.p[j]; if (p.hp > 0 && !bossIn(z, p.x, p.y, R)) { const n = o.pfn[j]; bossSlip(s, j, (x, y) => bossIn(z, x, y, R), ev, B.grace); if (o.pfn[j] === n && s.time - o.ms[j].t > 1) ev.push({ k: 'nm', b: j }); } if (p.hp > 0 && bossIn(z, p.x, p.y, R) && bossHurt(s, j, z.dm ?? B[k].d, ev) > 0) { o.n[k][1]++; bossPush(s, j, p.x - z.x, p.y - z.y, B.push[k]); } }
    return;
  }
  ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r });
  z.in = []; s.p.forEach((p, j) => { if (p.hp <= 0 || !bossIn(z, p.x, p.y, R)) return; if (p.anti > 0) bossHurt(s, j, z.dm ?? B[k].d, ev); else if (!evade(s, j, ev)) z.in.push(j); });
  s.p.forEach((p, j) => { if (p.hp > 0 && !bossIn(z, p.x, p.y, R)) bossSlip(s, j, (x, y) => bossIn(z, x, y, R), ev); });
  for (const m of s.m) if (m.summon && m.hp > 0 && bossIn(z, m.x, m.y, MT[m.ty].r)) hurtMinion(s, m, m.mhp * B.sumD, -1, ev);
}
// 시안 43의 공격 판정 (포효는 다른 빨강과 같이 bossLand에서). 처리했으면 true
function bossLand2(s, z, ev) {
  const B = CF.boss, o = s.bo, k = ZBK[z.k], D = B[k], now = -z.t, up = s.p.map((p, j) => j).filter(j => s.p[j].hp > 0), far = r => up.some(j => dist(s.p[j], s.p[palI(s, j)]) > r);   // far: 친구 모두와 r보다 멀리 떨어진 사람이 있는가
  const hit = () => { if (z.go) return; z.go = 1; ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r }); };
  const res = (j, ok) => { if (!ok) { o.n[k][1]++; if (!['ash', 'chain', 'flip'].includes(k)) recHit(s, j); } ev.push({ k: 'bo', w: 'res', z: ZK.indexOf(z.k), b: j, ok: ok ? 1 : 0 }); };
  if (k === 'claw') {   // 기본 공격: 앞발. 안티는 막기만 하고 남는다
    if (!z.in) { hit(); z.in = up.filter(j => bossIn(z, s.p[j].x, s.p[j].y, R)); for (const j of up) if (!z.in.includes(j)) bossSlip(s, j, (x, y) => bossIn(z, x, y, R), ev); for (const m of s.m) if (m.summon && m.hp > 0 && bossIn(z, m.x, m.y, MT[m.ty].r)) hurtMinion(s, m, m.mhp * B.sumD, -1, ev); }
    if (now < B.grace) return true; z.done = 1; for (const j of z.in) { const p = s.p[j]; if (p.hp > 0 && !(p.anti > 0) && bossIn(z, p.x, p.y, R) && !luck(s, j, ev) && bossHurt(s, j, B.bite.d, ev) > 0) { o.n.claw[1]++; o.n.bite++; bossPush(s, j, p.x - z.x, p.y - z.y, B.push.claw); } } return true;
  }
  if (k === 'ball') {   // 기본 공격: 느린 불덩이. 바위와 수정 기둥에 막힌다
    hit(); const q = rollP(z), sd = p => Math.abs((p.y - z.y) * z.dx - (p.x - z.x) * z.dy), pop = () => { z.done = 1; ev.push({ k: 'bo', w: 'pop', x: Math.round(q.x), y: Math.round(q.y) }); };
    for (const j of up) { const p = s.p[j]; if (z.ht[j] === -1) continue; if (z.ht[j] === undefined) { if (dist(q, p) <= z.r + R * .7) z.ht[j] = now; } else if (now - z.ht[j] >= B.grace) { z.ht[j] = -1; if (sd(p) <= z.r + R * .7 && !evade(s, j, ev)) { if (!(p.anti > 0) && !luck(s, j, ev) && bossHurt(s, j, B.bite.d, ev) > 0) { o.n.ball[1]++; o.n.bite++; } return pop(), true; } } }
    for (const m of s.m) if (m.hp > 0 && (m.summon || m.ty === 'O') && dist(q, m) <= z.r + MT[m.ty].r) { if (m.summon) hurtMinion(s, m, m.mhp * B.sumD, -1, ev); return pop(), true; }
    if (s.zn.some(f => rockOn(f) && dist(q, f) <= z.r + f.w)) return pop(), true;
    if (now * z.w > B.r + 20) z.done = 1; return true;
  }
  if (k === 'crum') {   // 밟은 칸에 금이 간다. 꺼지는 것은 stepBoss
    hit(); if (now >= D.on) { z.done = 1; for (const h of s.zn) if (h.k === 'bHole') h.done = 1; for (const j of up) if (!z.ht[j]) res(j, 1); return true; }
    for (const j of up) { const c = crumI(s.p[j].x, s.p[j].y); if (!s.zn.some(h => h.k === 'bHole' && h.w === c && !h.done)) s.zn.push({ id: s.nid++, o: s.nt, k: 'bHole', x: z.x, y: z.y, dx: 0, dy: 1, r: D.rm, w: c, t: D.crack, t0: D.crack, el: '', q: s.p.map(() => Math.random()), ht: {}, up: z }); } return true;
  }
  if (k === 'glyph') { const bad = up.filter(j => glyphI(z, s.p[j].x, s.p[j].y) !== (z.w >> 2 * j & 3)); if (z.t > -B.grace && bad.length) return true; z.done = 1; hit(); for (const j of up) res(j, !(bad.includes(j) && bossHurt(s, j, D.d, ev, 1) > 0)); return true; }
  if (k === 'gaze') { const b = bossOf(s), bad = up.filter(j => facing(s.p[j], b)); if (z.t > -B.grace && bad.length) return true; z.done = 1; hit();
    for (const j of up) { const l = bad.includes(j) && bossHurt(s, j, D.d, ev, 1) > 0; res(j, !l); if (l && s.p[j].hp > 0) { s.p[j].stun = Math.max(s.p[j].stun, D.stone); s.p[j].dashT = 0; ev.push({ k: 'bo', w: 'stone', b: j }); } } return true; }
  if (k === 'link') {   // 둘을 잇는 줄: 너무 멀어지면 끊어지면서 둘 다 묶인다
    if (up.length < 2) { z.done = 1; return true; } hit();
    if (far(z.r)) { const mid = c => up.reduce((v, j) => v + s.p[j][c], 0) / up.length;
      z.done = 1; o.sq = []; o.act = ''; o.actT = 0; o.next = 0.8; ev.push({ k: 'bo', w: 'snap', x: Math.round(mid('x')), y: Math.round(mid('y')) });
      for (const j of up) { const q = s.p[j]; if (q.anti > 0) { q.anti = 0; o.n.block++; ev.push({ k: 'bo', w: 'block', b: j }); continue; } o.n.link[1]++; recHit(s, j); q.root = Math.max(q.root, D.root); q.dashT = q.kt = q.teleT = 0; } return true; }
    if (now >= D.on) { z.done = 1; for (const j of up) res(j, 1); bossStag(s, D.stag, ev); } return true;
  }
  if (k === 'blow') {   // 밀어내기: 구르기나 안티로 버틴 사람만 안 밀린다
    hit(); if (now < B.grace && up.some(j => !(s.p[j].anti > 0))) return true; z.done = 1; const b = bossOf(s);
    for (const j of up) { const p = s.p[j], an = p.anti > 0; if (!an && evade(s, j, ev)) { res(j, 1); continue; } bossHurt(s, j, D.d, ev, 1); if (!an) { o.bl = { t: s.time, q: z.rq }; o.n.blow[1]++; bossPush(s, j, p.x - b.x, p.y - b.y, z.w); } }
    return true;
  }
  if (k === 'cub') {   // 새끼 괴수: 땅에서 나와 쫓아온다. 다 잡거나 시간이 지나면 끝
    if (!z.go) { hit(); for (let i = 0; i < z.w; i++) { const q = cubAt(z, i), m = bossMon(s, 'N', Math.round(q.x), Math.round(q.y), D.hits); m.ak = 0; m.wind = 0; m.cd = 0.6; } return true; }
    if (now >= D.on || !s.m.some(m => m.ty === 'N' && m.hp > 0)) z.done = 1; return true;
  }
  if (k === 'egg') {
    const p = s.p[z.w], end = () => { z.done = 1; if (o.act === 'egg') { o.act = ''; o.actT = 0; } p.root = p.sil = 0; };
    if (up.length < 2) { end(); return true; }
    if (!z.mo) { if (p.anti > 0) { p.anti = 0; o.n.block++; ev.push({ k: 'bo', w: 'block', b: z.w }); end(); return true; } hit(); z.x = p.x; z.y = p.y; z.mo = bossMon(s, 'E', p.x, p.y, D.hits); }
    if (z.mo.hp <= 0) { end(); ev.push({ k: 'bo', w: 'hatch', a: palI(s, z.w), b: z.w, x: Math.round(z.x), y: Math.round(z.y) }); bossStag(s, D.stag, ev); return true; }
    if (now >= D.on) { end(); z.mo.hp = 0; ev.push({ k: 'bo', w: 'crush', b: z.w, x: Math.round(z.x), y: Math.round(z.y) }); if (bossHurt(s, z.w, D.d, ev, 1) > 0) o.n.egg[1]++; return true; }
    p.root = p.sil = 0.25; p.dashT = p.kt = p.teleT = 0; p.atk = Math.max(p.atk, 0.2); p.x = z.x; p.y = z.y; return true;
  }
  if (k === 'spell') { z.done = 1; hit(); const n = z.w; for (const j of up) res(j, !(bossHurt(s, j, D.d * n, ev, 1) > 0)); return true; }   // 다 부순 것은 stepBoss
  if (k === 'thorn') { hit(); if (now >= D.on) z.done = 1; return true; }   // 안티 갑옷: 막는 것은 hurtMinion
  if (k === 'tide') {   // 벽이 지나가는 순간 빈틈 밖에 있고, 봐주는 시간 뒤에도 밖이면 맞는다
    hit(); const f = tideS(z), al = t => (t.x - z.x) * z.dx + (t.y - z.y) * z.dy;
    for (const j of up) { const p = s.p[j]; if (z.ht[j] === -1) continue;
      if (z.ht[j] === undefined) { if (f < al(p) - 12) continue; if (tideGap(z, p.x, p.y, -4)) { z.ht[j] = -1; res(j, 1); } else if (p.anti > 0) { z.ht[j] = -1; bossHurt(s, j, D.d, ev); } else if (evade(s, j, ev)) z.ht[j] = -1; else z.ht[j] = now; }
      else if (now - z.ht[j] >= B.grace) { z.ht[j] = -1; const ok = tideGap(z, p.x, p.y, -4) || !(bossHurt(s, j, D.d, ev) > 0); if (!ok) { o.n.tide[1]++; bossPush(s, j, z.dx, z.dy, B.push.tide); } } }
    for (const m of s.m) if (m.summon && m.hp > 0 && !z.ht['m' + m.id] && f >= al(m) - 12) { z.ht['m' + m.id] = 1; if (!tideGap(z, m.x, m.y)) hurtMinion(s, m, m.mhp * B.sumD, -1, ev); }
    if (f > B.r + 30) z.done = 1; return true;
  }
  if (k === 'seed') { if (z.t > -B.grace) return true; z.done = 1; hit(); o.n.seed[1]++; for (const j of up) bossHurt(s, j, D.d, ev, 1); return true; }   // 아무도 못 밟음 (밟는 것은 stepBoss)
  if (k === 'cover') {
    const b = bossOf(s), bad = up.filter(j => !inCover(z, b.x, b.y, s.p[j].x, s.p[j].y, 6)); if (z.t > -B.grace && bad.length) return true;
    z.done = 1; hit(); for (const j of up) res(j, !(bad.includes(j) && bossHurt(s, j, D.d, ev, 1) > 0));
    for (const m of s.m) if (m.summon && m.hp > 0 && !inCover(z, b.x, b.y, m.x, m.y, 10)) hurtMinion(s, m, m.mhp * B.sumD, -1, ev); return true;
  }
  if (k === 'memo') {
    z.n = z.n || 0; const at = z.n * D.gap * B.tempo;
    if (!z.pn) { if (now < at) return true; z.pn = up.filter(j => memoBad(z, z.n, s.p[j].x, s.p[j].y)); ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: z.dx, dy: z.dy, r: z.r, a: memoM(z, z.n) }); for (const m of s.m) if (m.summon && m.hp > 0 && memoBad(z, z.n, m.x, m.y)) hurtMinion(s, m, m.mhp * B.sumD, -1, ev); }
    if (now < at + B.grace) return true;
    for (const j of z.pn) { const p = s.p[j]; if (p.hp > 0 && memoBad(z, z.n, p.x, p.y) && bossHurt(s, j, D.d, ev) > 0) { o.n.memo[1]++; z.ht[j] = 1; } }
    z.pn = null; if (++z.n >= D.n) { z.done = 1; for (const j of up) if (!z.ht[j]) res(j, 1); } return true;
  }
  if (k === 'cord') {   // 묶인 사람은 계속 닳고, 친구가 보스와 묶인 사람 사이의 줄을 지나가면 끊긴다
    hit(); const b = bossOf(s), t = s.p[z.w], fi = s.p.length < 3 ? 1 - z.w : up.filter(j => j !== z.w).sort((x, y) => cordD(b, t, s.p[x]) - cordD(b, t, s.p[y]))[0] ?? (z.w ? 0 : 1), f = s.p[fi]; if (!(t.hp > 0) || !(f.hp > 0)) { z.done = 1; return true; }
    const cq = cordD(b, t, f); if (cq > R + 34) z.of = 1;   // 처음부터 줄 위에 있었다면 한 번 벗어났다가 다시 지나가야 한다
    if (z.of && cq <= R + 8) { z.done = 1; ev.push({ k: 'bo', w: 'cut', a: fi, b: z.w, x: Math.round(f.x), y: Math.round(f.y) }); if (o.act === 'cord') { o.act = ''; o.actT = 0; } bossStag(s, D.stag, ev); return true; }
    if ((z.lv = (z.lv || 0) + DT) >= D.tick) { z.lv -= D.tick; o.n.cord[1]++; if (now > 2) /* 2초 안에 끊으면 넘긴 것 */ recHit(s, z.w); if (!(t.anti > 0)) hurtPlayer(s, z.w, t.mhp * D.d * D.tick, ev, 0, 'fire'); }
    if (now >= D.on) z.done = 1; return true;
  }
  if (k === 'safe' || k === 'spread' || k === 'judge') {   // 한 번에 떨어지는 것: 모두 넘겼으면 바로, 아니면 잠깐 기다려 준다
    const bad = up.filter(j => { const p = s.p[j]; return k === 'safe' ? !inSafe(z, p.x, p.y, R / 2) : k === 'judge' ? !(p.anti > 0) : up.length > 1 && dist(p, s.p[palI(s, j)]) < z.r + R; });
    if (z.t > -B.grace && bad.length) return true;
    z.done = 1; hit(); let ok = up.length > 0;
    for (const j of up) { const l = k === 'judge' || bad.includes(j) ? bossHurt(s, j, D.d, ev, k !== 'spread', k === 'judge' ? 'anti' : '') : 0; res(j, !l); if (l) ok = false; }
    if (k === 'safe') for (const m of s.m) if (m.summon && m.hp > 0 && !inSafe(z, m.x, m.y, MT[m.ty].r)) hurtMinion(s, m, m.mhp * B.sumD, -1, ev);
    if (k === 'judge' && ok) bossTire(s, 0, ev);
    return true;
  }
  if (k === 'quake') {   // 닿은 순간의 앞뒤로 이동기를 쓴 사람만 넘긴다
    const f = quakeR(z); hit();
    for (const j of up) {
      if (z.ht[j] === -1) continue; if (z.ht[j] === undefined) { if (f < dist(z, s.p[j]) - 10) continue; z.ht[j] = now; }
      if (s.time - o.mva[j] <= D.ok) { z.ht[j] = -1; res(j, 1); bossSlip(s, j, () => true, ev, B.grace); } else if (now - z.ht[j] >= D.late) { z.ht[j] = -1; res(j, !(bossHurt(s, j, D.d, ev, 1, 'move') > 0)); }
    }
    if (f > B.r + 40 + D.v * D.late) z.done = 1; return true;
  }
  if (k === 'spin') {   // 줄기 안에 봐주는 시간보다 오래 있으면 맞고, 잠깐 안 맞는다
    hit(); o.actA = spinA(z); z.pd = z.pd || {};
    for (const j of up) { const p = s.p[j]; if (!bossIn(z, p.x, p.y, R, -5)) { z.pd[j] = undefined; continue; } if (z.pd[j] === undefined) z.pd[j] = now; if (now - z.pd[j] < B.grace || now - (z.ht[j] ?? -9) < D.each) continue; z.ht[j] = now; if (bossHurt(s, j, D.d, ev) > 0) z.bad = (z.bad || 0) | 1 << j; }
    for (const m of s.m) if (m.summon && m.hp > 0 && !z.ht['m' + m.id] && bossIn(z, m.x, m.y, MT[m.ty].r)) { z.ht['m' + m.id] = 1; hurtMinion(s, m, m.mhp * B.sumD, -1, ev); }
    if (now >= D.on) { z.done = 1; for (const j of up) if (s.p[j].hp > 0) res(j, !(z.bad >> j & 1)); } return true;
  }
  if (k === 'pull') {   // 끌어당기는 용암: 끌려가는 동안 보스 가까이에 있으면 계속 닳는다. 안티가 켜져 있으면 안 끌려간다
    hit(); const b = bossOf(s), lo = MT.L.r + R + 4; z.lv = z.lv || [0, 0];
    for (const j of up) { const p = s.p[j], d = dist(p, b) || 1;
      if (now < D.on && !(p.anti > 0) && !(p.dashT > 0) && d > lo) { const v = Math.min(D.v * DT, d - lo); p.x += (b.x - p.x) / d * v; p.y += (b.y - p.y) / d * v; }
      if (now > B.grace && dist(p, b) < D.r) { if ((z.lv[j] += DT) >= D.tick) { z.lv[j] -= D.tick; if (z.ht[j]) recHit(s, j); z.ht[j] = 1; o.n.pull[1]++; hurtPlayer(s, j, p.mhp * D.d * D.tick, ev, 0, 'fire'); } } }
    // 영웅마다 발밑의 작은 용암: 지금 움직이는 쪽으로 반걸음 앞에 생겨서, 하던 대로 가면 맞고 방향을 바꾸면 피한다
    const E = B.erupt; z.pv = z.pv || {}; z.en = z.en || 0;
    for (const j of up) { const p = s.p[j], q = z.pv[j]; if (!q) { z.pv[j] = { x: p.x, y: p.y, vx: 0, vy: 0 }; continue; }
      let vx = (p.x - q.x) / DT, vy = (p.y - q.y) / DT; const n = Math.hypot(vx, vy); if (n > 320) { vx *= 320 / n; vy *= 320 / n; } q.vx += (vx - q.vx) * 0.35; q.vy += (vy - q.vy) * 0.35; q.x = p.x; q.y = p.y; }
    if (z.en < E.n && now >= E.first + E.gap * z.en) { z.en++;
      for (const j of up) { const p = s.p[j], q = z.pv[j];
        let x = p.x + q.vx * E.t / 2, y = p.y + q.vy * E.t / 2; const d = Math.hypot(x - b.x, y - b.y) || 1, m = Math.min(1, (B.r - 20) / d); x = b.x + (x - b.x) * m; y = b.y + (y - b.y) * m;
        o.n.erupt[0]++; s.zn.push({ id: s.nid++, o: s.nt, k: 'bErupt', x, y, dx: 0, dy: 1, r: E.r, w: j, t: E.t, t0: E.t, el: '', q: s.p.map(() => Math.random()), ht: {} }); } }
    for (const m of s.m) if (m.summon && m.hp > 0 && !z.ht['m' + m.id] && dist(m, b) < D.r) { z.ht['m' + m.id] = 1; hurtMinion(s, m, m.mhp * B.sumD, -1, ev); }
    if (now >= D.on) { z.done = 1; for (const j of up) if (!z.ht[j]) res(j, 1); } return true;
  }
  if (k === 'disp') {   // 보스의 디스펠: 줄기 안에 있는 사람의 안티만 벗긴다
    const on = up.filter(j => s.p[j].anti > 0 && bossIn(z, s.p[j].x, s.p[j].y, R)); if (z.t > -B.grace && on.length) return true;
    z.done = 1; hit(); for (const j of on) { const p = s.p[j]; p.anti = 0; if (p.bs[0]) p.bs[0].cd = Math.min(p.bs[0].cd, D.cd); o.n.disp[1]++; ev.push({ k: 'bo', w: 'unanti', b: j }); }
    return true;
  }
  if (k === 'ash' || k === 'chain' || k === 'flip') {   // 모두 느려짐 · 모두 묶임 (다치지 않음). 안티가 켜져 있으면 안 걸린다
    if (z.t > -B.grace && up.some(j => !(s.p[j].anti > 0))) return true;
    z.done = 1; hit(); const on = D.on, T = D.then;
    for (const j of up) { const p = s.p[j], ok = p.anti > 0; res(j, ok); if (ok) continue; if (k === 'ash') { p.slow = on; p.slowK = D.k; } else if (k === 'flip') p.rev = on; else { p.root = on; p.dashT = 0; } }
    const bb = bossOf(s), go = (kk, L) => { const n = s.zn.length; bossCast(s, bb, kk, L, ev); const q = s.zn[n]; q.t = q.t0 = T; o.actT = T; };   // 이어지는 빨간 공격: 예고가 길다
    if (k === 'chain') for (const j of up) go('slam', [s.p[j]]); else go(k === 'ash' && Math.random() < 0.5 ? 'slam' : 'sweep', up.map(j => s.p[j]));
    o.next = 1.2; o.cb = 0; return true;
  }
  if (k === 'freeze') {
    hit(); const pv = z.pv; z.pv = s.p.map(p => [p.x, p.y]);
    if (pv && now > D.ok) for (const j of up) { const p = s.p[j]; if (z.ht[j] || p.kt > 0 || Math.hypot(p.x - pv[j][0], p.y - pv[j][1]) / DT <= D.v) continue; z.ht[j] = 1; res(j, !(bossHurt(s, j, D.d, ev, 1) > 0)); }
    if (now >= D.on) { z.done = 1; for (const j of up) if (!z.ht[j]) res(j, 1); } return true;
  }
  return false;
}
// 기본 공격 (시안 71): 느리게, 서 있는 영웅을 번갈아 노린다. 가까우면 앞발, 멀면 불덩이. 다른 공격이 없을 때와, 피하는 것이 아닌 공격(BPAS)이 도는 동안 나온다
const BPAS = ['seed', 'cord', 'feed', 'egg', 'link', 'spell', 'crum'];
function bossBite(s, b, L, ev) {   // 앞발: 부채꼴이 싸움터 끝까지, n번 이어지며 걷는 쪽을 앞지른다 · 불덩이: 세 개가 부채처럼 퍼진다
  if (s.bo.ice) return iceBite(s, b, L, ev);
  const o = s.bo, D = CF.boss.bite, T = CF.boss.tempo, busy = o.act ? !BPAS.includes(o.act) : o.sq.length;
  const go = (t, near, tt, n) => {
    const q = o.mv[s.p.indexOf(t)], k = n || !near ? D.lead * (near ? tt : dist(b, t) / D.v) : 0, x = t.x + (q ? q.vx * k : 0), y = t.y + (q ? q.vy * k : 0), a = Math.atan2(y - b.y, x - b.x); o.bA = a; o.bT = tt + 0.3; const bq = recNew(near ? 'claw' : 'ball'); bq.w = s.p.indexOf(t); o.n[near ? 'claw' : 'ball'][0]++;
    for (const f of near ? [0] : [-D.fan, 0, D.fan]) s.zn.push({ id: s.nid++, o: s.nt, k: near ? 'bClaw' : 'bBall', x: b.x, y: b.y, dx: r2(Math.cos(a + f)), dy: r2(Math.sin(a + f)), r: near ? CF.boss.r : D.br, w: near ? n % 2 : D.v, t: tt, t0: tt, el: '', q: s.p.map(() => Math.random()), ht: {}, rq: bq });
    if (!o.act) o.next = Math.max(o.next, 0.5); ev.push({ k: 'bo', w: 'bite', x: Math.round(t.x), y: Math.round(t.y), a: near ? 0 : 1 }); };
  if (o.bq && (o.bq.t -= DT) <= 0) { const q = o.bq; if (busy || !(q.p.hp > 0)) o.bq = null; else { go(q.p, true, D.t2 * T, q.n); q.t = D.gap * T; if (++q.n >= D.n[o.ph - 1]) o.bq = null; } }
  if ((o.bite -= DT) > 0 || busy || o.bq) return;
  const eg = s.zn.find(z => z.k === 'bEgg' && z.t <= 0), F = L.filter(p => !(eg && s.p[eg.w] === p)), su = s.m.filter(m => m.summon && m.hp > 0 && dist(b, m) <= 200), t = su.length && Math.random() < 0.3 ? pickOf(su) : F[o.bt++ % F.length]; if (!t) return;
  const near = dist(b, t) <= 200 ? Math.random() < 0.75 : Math.random() < 0.4; o.bite = D.every[o.ph - 1]; go(t, near, near ? D.t * T : D.t * 0.8 * T, 0); if (near) { o.bite += D.gap * (D.n[o.ph - 1] - 1); o.bq = { p: t, n: 1, t: D.gap * T }; }
}
const NOCUB = ['egg', 'spell', 'link', 'cub', 'freeze', 'chain', 'seed'];   // 새끼 괴수가 있는 동안 안 겹치는 것
const NOSH = ['freeze', 'chain', 'crum', 'link', 'egg', 'cover', 'gaze', 'pull', 'flip', 'shade', 'memo'];   // 그림자가 따라오는 동안 안 겹치는 것: 멈추거나 묶이는 공격
function stepBoss(s, ev) {
  const o = s.bo, B = CF.boss, G = B.stag, b = bossOf(s); if (!b || s.over) return;
  // 화상·중독은 그대로 닳고, 기절·밀기·둔화는 흔들림 점수로 바꾼다
  for (const m of s.m) if (bossPup(m) && m.hp > 0) { if (m.ty === 'N') { if (s.zn.some(z => z.k === 'bCub')) stepCub(s, b, m, ev); else m.hp = 0; if (s.over || o.rest > 0) return; continue; } m.x = m.hx; m.y = m.hy; m.stun = m.kt = 0; if (!s.zn.some(z => z.k === (m.ty === 'O' ? o.ice ? 'iTwin' : 'bSpell' : 'bEgg'))) m.hp = 0; }   // 주문·알이 끝나면 함께 사라진다
  if (b.burn > 0) { b.burn -= DT; hurtMinion(s, b, b.burnD * VS_MINION * DT, b.burnBy, ev); if (b.hp <= 0) return; }
  { const pd = dotTick(b); if (pd) { hurtMinion(s, b, pd * VS_MINION, b.psnBy, ev); if (b.hp <= 0) return; } }
  if (thornOn(s)) b.stun = b.kt = b.slow = 0;   // 안티 갑옷: 스킬로 흔들 수도 없다
  if (b.stun > 0) { bossStag(s, b.stun * G.hold, ev); b.stun = 0; }
  if (b.kt > 0) { bossStag(s, Math.min(G.push, Math.hypot(b.kx, b.ky) * b.kt / 10), ev); b.kt = 0; }   // 살짝 밀면 조금만
  if (b.slow > 0) { if (s.time >= o.slowAt) { bossStag(s, G.slow, ev); o.slowAt = s.time + 1; } b.slow = 0; }   // 둔화는 1초에 한 번만 센다
  if (o.ice) icePut(s, b); else { b.x = W / 2; b.y = H / 2; } shareRocks(s); shareIce(s);
  s.p.forEach((p, j) => { const d = p.hp <= 0 ? 1 : 0; if (d && !o.dw[j] && !s.aw[j]) o.dn[j]++; o.dw[j] = d; }); stepRun(s);   // 쓰러진 횟수 (별, 시안 98)
  if (o.t > 0) { o.t -= DT; if (o.t <= 0) { o.t = 0; ev.push({ k: 'bo', w: 'go' }); } return; }
  if (o.rest > 0) { b.stun = b.kt = b.slow = b.burn = b.psn = 0; if ((o.rest -= DT) <= 0) bossNext(s, ev); return; }
  stepRevive(s, ev);
  s.p.forEach((p, j) => { if (p.dashT > 0 || p.teleT > 0 || p.inv > 0 || ghostInv(p) || (p.tp || 0) !== o.tp[j]) { if (s.time - o.mva[j] > DT * 1.5 || (p.tp || 0) !== o.tp[j]) o.ms[j] = { t: s.time - lagOf(s, j), x: (o.mv[j] || p).x, y: (o.mv[j] || p).y }; o.mva[j] = s.time; } o.tp[j] = p.tp || 0; });   // 이동기를 쓰는 중인가 (땅울림)
  if (s.time > B.late.t && s.tick % 15 === 0) { const sf = bossSafe(s); s.p.forEach((p, j) => { if (p.hp > 0 && cenD(p.x, p.y) > sf) hurtPlayer(s, j, p.mhp * B.late.d / 2, ev, 0, 'fire'); }); }
  o.lv = o.lv || s.p.map(() => 0); s.p.forEach((p, j) => { if (!(p.hp > 0) || cenD(p.x, p.y) <= B.r + 4) { o.lv[j] = 0; return; } if (!o.lv[j]) { ev.push({ k: 'bo', w: 'lava', b: j }); o.n.lava = (o.n.lava || 0) + 1; if (o.bl && s.time - o.bl.t < 3) recHit(s, j, o.bl.q); } if ((o.lv[j] -= DT) <= 0) { o.lv[j] = B.lava.tick; hurtPlayer(s, j, p.mhp * B.lava.d, ev, 0, 'fire'); } });   // 싸움터 밖 용암
  // 보스 곁의 열기: 가까이 있는 동안 조금씩 닳는다
  o.ht = o.ht || s.p.map(() => 0); if (heatOn(o)) s.p.forEach((p, j) => { if (!(p.hp > 0) || dist(p, b) > B.heat.r) { o.ht[j] = Math.max(0, o.ht[j] - DT); return; } if ((o.ht[j] += DT) < B.heat.tick || p.anti > 0) return; o.ht[j] = 0; o.n.heat++; const h0 = p.hp; hurtPlayer(s, j, p.mhp * B.heat.d * B.heat.tick, ev, 0, 'fire', 1, 1); if (h0 - p.hp >= 0.5) ev.push({ k: 'atk', b: j, d: Math.max(1, Math.round(h0 - p.hp)), e: 0, el: 0, burn: 1 }); });
  const up = s.p.filter(p => p.hp > 0); if (!up.length) return;
  const seen = up.filter(p => !(p.hide > 0)), L = seen.length ? seen : up;   // 은신한 사람은 되도록 안 노린다
  if (!(o.tired > 0)) {
    const n = L.slice().sort((x, y) => dist(b, x) - dist(b, y))[0], to = o.bT > 0 ? o.bA : o.act ? o.actA : Math.atan2(n.y - b.y, n.x - b.x); o.bT -= DT;
    o.a = angD(o.a + angD(to - o.a) * Math.min(1, DT * 5));
  }
  recTag(s, null); let pz = null; const post = () => { if (pz) { recTag(s, pz.rq || null); if (pz.t <= 0 || pz.done) recOn(s, pz.rq); } pz = null; };
  for (const z of s.zn) {
    post(); if (z.o !== s.nt || z.done) continue; pz = z; o.cur = z.rq || null;
    if (z.k === 'bMark') { const t = s.p[z.w]; if (t.hp <= 0) { z.done = 1; continue; } z.x = t.x; z.y = t.y; }
    if (z.k === 'bRock') {   // 떨어지는 바위: 그림자 안이면 다치고, 그 뒤로는 길을 막는 바위로 남는다
      z.t -= DT; if (z.t <= 0 && !z.go) { z.go = 1; ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: z.x, y: z.y, dx: 0, dy: 1, r: z.r }); }
      if (z.t <= -B.grace && !z.hi) { z.hi = 1; s.p.forEach((p, j) => { if (p.hp > 0 && dist(p, z) > z.r) bossSlip(s, j, (x, y) => Math.hypot(x - z.x, y - z.y) <= z.r, ev, B.grace); if (p.hp > 0 && dist(p, z) <= z.r && bossHurt(s, j, B.cover.fd, ev) > 0) o.n.rock = (o.n.rock || 0) + 1; }); for (const m of s.m) if (m.summon && m.hp > 0 && dist(m, z) <= z.r) hurtMinion(s, m, m.mhp * B.sumD, -1, ev); }
      if (z.hi) for (const m of s.m) if (m.summon && m.hp > 0 && !flies(m)) rockOut(z, m, MT[m.ty].r); if (z.t <= -z.l) z.done = 1; continue; }
    if (z.k === 'iHole') { stepHole(s, z, ev); continue; }
    if (ICEZ.includes(z.k)) { iceZone(s, b, z, ev); if (o.rest > 0 || s.over) return; continue; }
    if (z.k === 'bHole') {   // 금 간 칸이 꺼지면 구멍. 빠지면 다치고 잠깐 묶인다
      const C = B.crum; z.t -= DT; if (z.t <= 0 && !z.go) { z.go = 1; o.n.crum[0]++; ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: z.x, y: z.y, dx: 0, dy: 1, r: z.r, a: z.w }); }
      if (z.t <= -B.grace) s.p.forEach((p, j) => { const h = z.up.ht; if (!(p.hp > 0) || p.dashT > 0 || p.inv > 0 || s.time - (h[j] ?? -9) < C.each || !bossIn(z, p.x, p.y, R, -8)) return; if (bossHurt(s, j, C.d, ev) > 0) { h[j] = s.time; o.n.crum[1]++; p.root = Math.max(p.root, C.root); } });
      if (z.t <= -C.stay) z.done = 1; continue; }
    if (z.k === 'bShade') {   // 그림자: 지금 내가 있는 곳으로 곧장 쫓아온다. 잡은 뒤에는 잠깐 멈춘다
      const p = s.p[z.w], D = B.shade; if (p.hp <= 0) { z.done = 1; continue; } z.t -= DT; if (z.t <= 0 && s.time - z.la >= D.each * 0.7) { const d = dist(z, p), v = Math.min(d, (D.v[0] + (D.v[1] - D.v[0]) * Math.min(1, -z.t / D.on)) * DT); if (d > 1) { z.x += (p.x - z.x) / d * v; z.y += (p.y - z.y) / d * v; } }
      z.c = z.t <= 0 && dist(z, p) <= z.r + R * .6 ? z.c + DT : 0; if (z.c >= B.grace && s.time - z.la >= D.each) { z.la = s.time; if (bossHurt(s, z.w, D.d, ev) > 0) { o.n.shade[1]++; ev.push({ k: 'bo', w: 'tag', b: z.w }); } }
      if (z.t <= -D.on) z.done = 1; continue; }
    if (z.k === 'bEgg' && z.t > 0) { z.x = s.p[z.w].x; z.y = s.p[z.w].y; }
    if (z.k === 'bFeed') {   // 열매: 먼저 닿은 쪽이 먹는다
      z.t -= DT; const q = rollP(z), D = B.feed, j = z.t0 - z.t > 0.3 ? s.p.findIndex(p => p.hp > 0 && dist(p, q) <= z.r + R) : -1;
      if (j >= 0) { z.done = 1; healP(s.p[j], s.p[j].mhp * D.eat); ev.push({ k: 'bo', w: 'eat', b: j, x: Math.round(q.x), y: Math.round(q.y) }); }
      else if (dist(q, b) <= 78) { z.done = 1; o.n.feed[1]++; b.hp = Math.min(b.mhp * B.ph[o.ph - 1], b.hp + b.mhp * D.heal); ev.push({ k: 'bo', w: 'fed', x: Math.round(q.x), y: Math.round(q.y) }); }
      if (z.done && o.act === 'feed' && !s.zn.some(f => f.k === 'bFeed' && !f.done)) { o.act = ''; o.actT = 0; } continue; }
    if (z.k === 'bSpell') { z.w = s.m.filter(m => m.ty === 'O' && m.hp > 0).length; if (!z.w) { z.done = 1; ev.push({ k: 'bo', w: 'broke' }); bossTire(s, 3, ev); continue; } }
    if (z.k === 'bSeed' && z.t0 - z.t > 0.5) { const j = s.p.findIndex(p => p.hp > 0 && dist(p, z) <= z.r + 4); if (j >= 0) { z.done = 1; ev.push({ k: 'bo', w: 'res', z: ZK.indexOf(z.k), b: j, ok: 1 }); continue; } }   // 밟으면 꺼진다
    if ((z.t -= DT) <= 0) bossLand(s, z, ev);
    if (o.rest > 0 || s.over) return;
  }
  post(); o.cur = null;
  s.zn = s.zn.filter(z => !z.done);
  s.p.forEach((p, j) => { const q = o.mv[j]; if (!q) { o.mv[j] = { x: p.x, y: p.y, vx: 0, vy: 0 }; return; } let vx = (p.x - q.x) / DT, vy = (p.y - q.y) / DT; const n = Math.hypot(vx, vy); if (n > 260) { vx *= 260 / n; vy *= 260 / n; } q.vx += (vx - q.vx) * 0.3; q.vy += (vy - q.vy) * 0.3; q.x = p.x; q.y = p.y; });   // 걷는 쪽 (앞을 내다보고 떨어뜨린다)
  if (!s.p.some(p => p.hp > 0)) return;   // 이 순간에 둘 다 쓰러졌다: 이어질 공격을 만들지 않는다
  while (o.sq.length && o.sq[0][0] <= s.time + 1e-6) o.sq.shift()[1]();
  if (o.actT > 0 && (o.actT -= DT) <= 0) { o.actT = 0; o.act = ''; }
  if (!o.arm && o.armT > 0) o.armT -= DT;
  if (o.tired > 0) { o.tired = Math.max(0, o.tired - DT); o.next = Math.max(o.next, 0.8); return; }
  // 안티를 켠 사람이 보이면 자주 디스펠을 쏜다. 안티로만 막는 노란 공격이 오는 중에는 안 쏜다
  if (o.dsp > 0) o.dsp -= DT;
  else if (!s.zn.some(z => z.k === 'bMark' || z.k === 'bJudge')) { const t = L.find(p => p.anti > B.disp.t + 0.2 && p.anti < B.antiT - 0.2); if (t) { const a = Math.atan2(t.y - b.y, t.x - b.x); o.dsp = B.disp.again; o.n.disp[0]++; s.zn.push({ id: s.nid++, o: s.nt, k: 'bDisp', x: b.x, y: b.y, dx: Math.cos(a), dy: Math.sin(a), r: B.r, w: s.p.indexOf(t), t: B.disp.t, t0: B.disp.t, el: '', q: s.p.map(() => Math.random()) }); ev.push({ k: 'bo', w: 'cast', z: ZK.indexOf('bDisp'), b: s.p.indexOf(t) }); } }
  bossBite(s, b, L, ev);
  if (o.act || o.sq.length) return;
  if ((o.next -= DT) > 0 || s.zn.some(z => (z.k === 'bRing' && ringR(z) < 250) || (z.k === 'bQuake' && quakeR(z) < 250) || (z.k === 'bTide' && tideS(z) < 150))) return;   // 고리·땅울림이 다 퍼지기 전에는 안 겹친다
  const anr = p => p.bs[0] && p.bs[0].cd <= B.mark.t, late = s.time - o.big >= B.mark.every + 10;   // 안티를 쓸 수 있는 사람부터, 없으면 10초까지 기다려 준다
  const due = s.time - o.big >= B.mark.every && L.some(p => s.time - o.mk[s.p.indexOf(p)] >= B.mark.again && (late || anr(p)));
  const cc = s.time - o.cc, reds = o.ice ? ['spear', 'spike', 'hole', 'snow'].concat(Object.keys(B.iceNew).filter(x => o.ph >= B.iceNew[x] && (x !== 'jail' || up.length > 1 && s.time - (o.jl ?? -99) >= B.jail.again))) : ['slam', 'sweep', 'roar', 'blow', 'rain', 'line', 'out', 'tide', 'seed', 'cover', 'gaze', 'feed', 'glyph', 'thorn'].concat(o.ph > 1 ? ['crum'] : [], o.ph > 1 && cc >= B.flip.again ? ['flip'] : [], o.ph > 1 && s.time - o.sh >= B.shade.again ? ['shade'] : [], o.ph > 1 && s.time - o.sp >= B.spell.again ? ['spell'] : [], o.ph > 1 && s.time - (o.cu ?? -99) >= B.cub.again ? ['cub'] : [], o.ph > 1 && up.length > 1 && s.time - o.lk >= B.link.again ? ['link'] : [], o.ph > 1 && up.length > 1 && s.time - o.eg >= B.egg.again ? ['egg'] : [], cc >= B.ash.again ? ['ash'] : [], o.ph > 1 && cc >= B.chain.again ? ['chain'] : [], o.ph > 1 && s.time - o.pl >= B.pull.again ? ['pull'] : [], o.ph > 1 ? ['safe', 'chase', 'spin', 'ring', 'freeze', 'memo'] : [], o.ph > 1 && up.length > 1 && s.time - o.cd >= B.cord.again ? ['cord'] : [], o.ph > 1 && s.time - o.qk >= B.quake.again ? ['quake'] : [], o.ph > 1 && up.length > 1 ? ['spread'] : []), quick = o.ice ? ['spear', 'spike', 'snow'] : ['slam', 'sweep', 'line', 'out', 'chase', 'rain'], rage = !o.ice && o.ph > 2 && b.hp < b.mhp * B.rage.hp && s.time - o.rg >= B.rage.every, yel = s.time - o.big >= B.mark.every, shOn = s.zn.some(z => z.k === 'bShade');
  const jd = !o.ice && yel && o.ph > 2 && up.every(p => anr(p) && s.time - o.mk[s.p.indexOf(p)] >= B.judge.again);   // 모두의 안티가 돌아왔을 때만
  const cubOn = s.m.some(m => m.ty === 'N' && m.hp > 0);
  const k = o.nk && (o.nk !== 'jail' && o.nk !== 'share' || up.length > 1) ? o.nk : rage ? 'rage' : jd && Math.random() < 0.6 ? 'judge' : yel && !shOn && o.ph > 2 && up.length > 1 && (!due || Math.random() < 0.5) ? 'share' : due ? 'mark' : o.ph > 1 && !o.arm && o.armT <= 0 ? 'armor' : (o.cb ? quick.filter(x => reds.includes(x)) : reds).filter(x => x !== o.last && (x !== o.l2 || o.ph < 2) && !(shOn && NOSH.includes(x)) && !(cubOn && NOCUB.includes(x))).map(x => [(o.cn[x] || 0) + Math.random() * 1.5, x]).sort((x, y) => x[0] - y[0])[0][1];   // 덜 나온 것부터 (새 단계의 공격이 먼저 나오고 골고루 섞인다)
  if (o.ice && k !== 'armor' && (!o.nk || ICEN.includes(k)) && iceMove(s, b, k, ev)) { o.nk = k; o.next = 0.3; return; }   // 얼음공주는 자리를 옮긴 다음 공격한다
  o.nk = ''; bossSeq(s, b, k, L, ev);
  o.next = B.gap[o.ph - 1] * B.tempo - (o.ice ? B.iceGap : 0);
  if (quick.includes(k) && !o.cb && Math.random() < B.combo[o.ph - 1]) { o.next = 0.4; o.cb = 1; } else o.cb = 0;
  if (k === 'shade') { o.next = 1.4; o.cb = 1; }   // 그림자가 따라오는 동안 다른 공격이 바로 겹친다. 2·3단계: 연타 두 개가 이어지기도 한다
}
// 보스전 봇: 빨간 예고를 비켜서고, 노란 예고는 안티로 막고, 틈이 나면 때린다. 사람처럼 0.25~0.5초 늦게 알아챈다
const BRED = ['bSlam', 'bSweep', 'bLine', 'bRing', 'bRoar', 'bSpin', 'bErupt', 'bOut', 'bRock', 'bClaw', 'bBall', 'bHole', 'bShade', 'iSpear', 'iSpike', 'iHole', 'iSnow', 'iVan', 'iShot', 'iJail', 'iBall', 'iSlash', 'iDance'];   // 자리를 비켜서 피하는 것
const moveSlot = p => p.sk.findIndex(x => isMove(x.id) && (SK[x.id].kind === 'blink' ? x.ch > 0 : x.cd <= 0) && p.mp >= manaOf(p, x));   // 쓸 수 있는 이동기 칸
const BOT_SK = ['tgt', 'proj', 'shot', 'shout'];   // 이동·방어 탭에 있어도 보스에게 쓸 만한 종류
function bossBot(s, i) { const inp = bossBot1(s, i), p = s.p[i]; if (p.rev > 0 && p.rev < CF.boss.flip.on - 0.5 - i * 0.2) { inp.mx = -inp.mx; inp.my = -inp.my; } return inp; }   // 거꾸로 걸리면 잠깐 뒤에 알아채고 반대로 민다
function bossBot1(s, i) {
  const p = s.p[i], b = bossOf(s), inp = { mx: 0, my: 0 }; if (!b || p.hp <= 0) return inp;
  if (p.pk.of.length && Math.random() < 0.03) inp.pk = 1 + Math.floor(Math.random() * p.pk.of.length);
  const o = s.bo, f = s.p[palI(s, i)], d = dist(p, b), pa = Math.atan2(p.y - b.y, p.x - b.x), base = p.mf === 3 ? 165 : p.mf > 0 ? 105 : isNear(p.cls) ? 135 : 165;   // 자동 공격이 닿는 거리(180) 안
  const sh = s.zn.find(z => z.k === 'bShare' && z.t0 - z.t >= 0.4 + z.q[i] * 0.4), pal = f.hp <= 0 && !(o.rest > 0);
  const reds = s.zn.filter(z => z.o === s.nt && (BRED.includes(z.k) || (z.k === 'bDisp' && p.anti > 0)) && z.t0 - z.t >= 0.25 + z.q[i] * 0.25 && !(z.k === 'bRock' && z.hi) && !(z.k === 'iVan' && z.t > .85) && !(z.k === 'iJail' && (z.w !== i || z.t > CF.boss.jail.lock || jailOn(z))) && !(z.k === 'bShade' && z.w !== i) && !(z.k === 'bRing' && ringR(z) > d + 24)).map(z => z.k === 'bRing' ? Object.assign({}, z, { t: Math.max(0, z.t), fr: ringR(z) }) : z.k === 'bHole' || z.k === 'iHole' ? Object.assign({}, z, { t: Math.max(0, z.t) }) : z);   // 고리는 나를 지나가기 전까지 막힌 쪽을 피한다
  const saw = k => s.zn.find(z => z.k === k && z.t0 - z.t >= 0.3 + z.q[i] * 0.3), sf = saw('bSafe'), sp = saw('bSpread'), qk = saw('bQuake'), fz = saw('bFreeze'), sn = saw('bSpin');
  if (fz && fz.t < 0.25) return inp;   // 사냥꾼의 눈: 멈춘다
  let ga = pa; if (f.hp > 0) { const fa = Math.atan2(f.y - b.y, f.x - b.x), w = fa + (i ? 2 : -2); if (Math.abs(angD(pa - fa)) < 0.8) ga = w; }   // 친구와 겹치지 않게 벌려 선다
  let to = null;
  if (sf) { const c = dist(p, sf) <= Math.hypot(p.x - sf.dx, p.y - sf.dy) ? sf : { x: sf.dx, y: sf.dy }; to = { x: c.x + (i ? 22 : -22), y: c.y }; }   // 가까운 노란 원으로
  if (sp && f.hp > 0) { const e = dist(p, f), u = e > 1 ? [(p.x - f.x) / e, (p.y - f.y) / e] : [i ? 1 : -1, 0]; to = e < 230 ? { x: p.x + u[0] * 150, y: p.y + u[1] * 150 } : { x: p.x, y: p.y }; }   // 친구에게서 멀어진다
  const pu = saw('bPull'); if (pu) to = { x: b.x + Math.cos(pa) * 300, y: b.y + Math.sin(pa) * 300 };   // 끌어당기기: 바깥으로 달린다
  if (sn) to = { x: b.x + Math.cos(pa) * 115, y: b.y + Math.sin(pa) * 115 };   // 안쪽에서 같이 돈다
  // 시안 70
  const sd = s.zn.filter(z => z.k === 'bSeed' && z.t0 - z.t >= 0.4 + z.q[i] * 0.4); if (sd.length) { const c = sd.slice().sort((x, y) => dist(p, x) - dist(p, y)), mine = c.find(z => !(f.hp > 0) || dist(p, z) <= dist(f, z)) || (sd.length > 1 ? c[0] : null); if (mine) to = { x: mine.x, y: mine.y }; }
  const cv = saw('bCover'); if (cv) { const c = [[cv.x, cv.y], [cv.dx, cv.dy]].sort((x, y) => Math.hypot(p.x - x[0], p.y - x[1]) - Math.hypot(p.x - y[0], p.y - y[1]))[0], k = 1 + 68 / (Math.hypot(c[0] - b.x, c[1] - b.y) || 1); to = { x: b.x + (c[0] - b.x) * k, y: b.y + (c[1] - b.y) * k }; }
  const td = s.zn.filter(z => z.k === 'bTide' && z.t0 - z.t >= 0.3 + z.q[i] * 0.3 && (p.x - z.x) * z.dx + (p.y - z.y) * z.dy > tideS(z) - 10)[0]; if (td) { const e = (p.x - td.x) * td.dx + (p.y - td.y) * td.dy; to = { x: td.x + td.dx * e - td.dy * td.w, y: td.y + td.dy * e + td.dx * td.w }; }
  const mm0 = s.zn.find(z => z.k === 'bMemo' && z.t0 - z.t >= CF.boss.memo.show * CF.boss.memo.n - 0.2 + z.q[i] * 0.4); if (mm0) { const n = mm0.n || 0, A = Math.atan2(mm0.dy, mm0.dx), Q = Math.PI / 4; let bs = 9, ba = pa; for (let c = 0; c < 8; c++) if (!(memoM(mm0, n) >> c & 1)) { const e = angD(A + (c + 0.5) * Q - pa), v = Math.abs(e) + (n < 3 && memoM(mm0, n + 1) >> c & 1 ? 0.25 : 0); if (v < bs) { bs = v; ba = pa + e; } } to = { x: b.x + Math.cos(ba) * 140, y: b.y + Math.sin(ba) * 140 }; }   // 이번에 안 터지는 칸 중 가까운 곳으로
  const cc0 = s.zn.find(z => z.k === 'bCord' && z.t0 - z.t >= 0.4 + z.q[i] * 0.4); if (cc0 && f.hp > 0 && !sd.length) { const t = s.p[cc0.w], fa = Math.atan2(f.y - b.y, f.x - b.x), e = angD(fa - pa); to = cc0.w === i ? { x: b.x + Math.cos(pa + Math.sign(e) * 0.5) * 170, y: b.y + Math.sin(pa + Math.sign(e) * 0.5) * 170 } : (q => ({ x: b.x + Math.cos(q) * 125, y: b.y + Math.sin(q) * 125 }))(pa + (cc0.t <= 0 && !cc0.of ? (e < 0 ? 0.7 : -0.7) : Math.max(-0.7, Math.min(0.7, e)))); }
  // 시안 71
  const nr = Math.min(115, basicRange(p) + 8), at = (a, r) => ({ x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r }), gz = saw('bGaze'); if (gz && gz.t < 0.35) { inp.mx = Math.cos(pa); inp.my = Math.sin(pa); return inp; }   // 눈빛: 등을 돌린다
  const fe = s.zn.filter(z => z.k === 'bFeed' && z.t < 0.3).map(z => rollP(z, z.t - 0.4)).sort((x, y) => dist(x, b) - dist(y, b)); if (fe.length) { const c = fe.find(q => !(f.hp > 0) || dist(p, q) <= dist(f, q)); if (c) to = c; }
  const tw = o.ice && s.zn.find(z => z.k === 'iTwin'), O = s.m.filter(m => m.ty === 'O' && m.hp > 0 && !(tw && tw.q[i] < 0.6)).sort((x, y) => dist(p, x) - dist(p, y)); if (O.length) { const c = O.find(m => !(f.hp > 0) || dist(p, m) <= dist(f, m)) || O[0], q = Math.atan2(p.y - c.y, p.x - c.x); to = dist(p, c) > nr + 12 ? { x: c.x + Math.cos(q) * nr, y: c.y + Math.sin(q) * nr } : { x: p.x, y: p.y }; }
  if (o.ice) {   // 시안 116: 언 친구는 공주 쪽으로 밀고, 거울은 뒤로 돌아간다
    const jl = s.zn.find(z => jailOn(z) && z.w !== i && z.t < -0.3 - z.q[i] * 0.4); if (jl && Math.hypot(jl.vx || 0, jl.vy || 0) < 60 && p.stun <= 0) { const near1 = s.p.every((g, j) => j === i || j === jl.w || !(g.hp > 0) || dist(g, jl) >= dist(p, jl) - (j > i ? 0 : 1));
      if (near1) { const a = Math.atan2(b.y - jl.y, b.x - jl.x), g = Math.atan2(p.y - jl.y, p.x - jl.x), d1 = angD(a + Math.PI - g), t = Math.abs(d1) < 0.22 ? jl : Math.abs(d1) > 0.6 ? { x: jl.x + Math.cos(g + Math.sign(d1) * 0.6) * 100, y: jl.y + Math.sin(g + Math.sign(d1) * 0.6) * 100 } : { x: jl.x - Math.cos(a) * 92, y: jl.y - Math.sin(a) * 92 }, n = dist(p, t) || 1; inp.mx = (t.x - p.x) / n; inp.my = (t.y - p.y) / n; return inp; } }
    const mi = saw('iMirror'); if (mi && !(mi.j === i && f.hp > 0)) to = at(Math.atan2(mi.dy, mi.dx) + Math.PI, 120);
  }
  const eg = saw('bEgg'); if (eg && eg.w !== i && f.hp > 0) to = dist(p, f) > nr + 12 ? { x: f.x + (p.x - f.x) / dist(p, f) * nr, y: f.y + (p.y - f.y) / dist(p, f) * nr } : { x: p.x, y: p.y };
  const lk0 = f.hp > 0 && saw('bLink'); if (lk0) { const fa = Math.atan2(f.y - b.y, f.x - b.x); to = dist(p, f) > 100 ? at(pa + Math.sign(angD(fa - pa)) * 0.5, base) : at(pa, base); }
  const bw = saw('bBlow'); if (bw) to = at(pa, Math.min(base, blowR(bw) - 40));   // 밀어내기: 안쪽 원에 붙는다
  const gl = saw('bGlyph'); if (gl) { const c = gl.w >> 2 * i & 3; to = at(Math.atan2(gl.dy, gl.dx) + (c + 0.5) * Math.PI / 2, 140); }
  const sw = s.zn.find(z => z.k === 'bShade' && z.w === i); if (sw && !to) to = at(pa + (angD(pa - Math.atan2(sw.y - b.y, sw.x - b.x)) >= 0 ? 0.9 : -0.9), base);   // 그림자: 반대쪽으로 계속 돈다
  const cb = s.m.filter(m => m.ty === 'N' && m.hp > 0).sort((x, y) => dist(p, x) - dist(p, y))[0]; if (cb && !to && dist(p, cb) > nr + 40) to = { x: (p.x + cb.x) / 2, y: (p.y + cb.y) / 2 };   // 새끼 괴수부터 잡는다
  const ro = reds.find(z => z.k === 'bRoar' && bossIn(z, p.x, p.y, R, 8));
  if (ro) { const e = angD(pa - Math.atan2(ro.dy, ro.dx)), a = pa + (e < 0 ? -0.8 : 0.8); to = { x: b.x + Math.cos(a) * 130, y: b.y + Math.sin(a) * 130 }; }   // 포효: 보스를 끼고 가까운 쪽으로 돌아간다
  const go = to || (sh ? { x: sh.x + (i ? 30 : -30), y: sh.y } : pal ? { x: f.x + (f.x > b.x ? 25 : -25), y: f.y } : { x: b.x + Math.cos(ga) * base, y: b.y + Math.sin(ga) * base });   // 함께 막기 > 친구 살리기 > 때릴 자리
  const gx = go.x, gy = go.y, lo = MT.L.r + R + 4, hi = Math.min(CF.boss.r, bossSafe(s)) - R;
  let best = 1e9, bx = 0, by = 0; const soon = Math.min(...reds.map(z => z.k === 'bRing' ? 0 : z.k[0] === 'i' ? Math.max(0, z.t) : z.t)), hot = reds.some(z => bossIn(z, p.x, p.y, R, 8));
  for (let k = 0; k <= 96; k++) {
    const r = k ? 30 * (1 + ((k - 1) >> 4)) : 0, a = k * Math.PI / 8, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, dd = Math.hypot(x - b.x, y - b.y);
    if (k && ((o.ice ? cenD(x, y) : dd) > hi || dd < lo)) continue;
    if (p.roc && k && p.roc.some(F => { const u = Math.max(0, Math.min(1, ((F.x - p.x) * (x - p.x) + (F.y - p.y) * (y - p.y)) / (r * r))); return Math.hypot(p.x + (x - p.x) * u - F.x, p.y + (y - p.y) * u - F.y) < F.w + R - 3; })) continue;   // 바위는 돌아간다
    let c = hot && !ro ? r * 3 + Math.hypot(x - gx, y - gy) * 0.1 : Math.hypot(x - gx, y - gy) + r * 0.15;   // 예고 안이면 가장 가까운 바깥으로
    if (sn) { const TU = sn.w & 2 ? Math.PI * 2 : Math.PI, ld = ((spinDir(sn) * (Math.atan2(y - b.y, x - b.x) - spinA(sn))) % TU + TU) % TU; c += ld < 1 ? 700 * (1 - ld) : ld > TU - 0.35 ? 600 : 0; }   // 쫓아오는 줄기에서 멀리 앞서기
    for (const z of reds) if (bossIn(z, x, y, R, z.k === 'bOut' ? 4 : 12)) c += z.k === 'bHole' || z.k === 'iHole' && z.go || z.t - soon < 0.45 ? 2000 : 150;   // 먼저 떨어지는 것부터 피한다
    if (lk0 && Math.hypot(x - f.x, y - f.y) > CF.boss.link.len - 40) c += 1200;   // 줄이 끊어질 만큼 멀어지지 않는다
    if (k) for (const z of reds) if (z.k === 'bHole' && z.t < 0.4 && !bossIn(z, p.x, p.y, R, 0) && bossIn(z, p.x + (x - p.x) / 2, p.y + (y - p.y) / 2, R, 4)) c += 2000;   // 구멍을 건너가지 않는다
    if (c < best) { best = c; bx = x - p.x; by = y - p.y; }
  }
  if (o.ice) { bx -= p.glx * 0.3; by -= p.gly * 0.3; }   // 미끄러지는 만큼 미리 반대로 민다
  const n = Math.hypot(bx, by); if (n > 6) { inp.mx = bx / n; inp.my = by / n; }
  if (p.stun > 0 || o.t > 0 || o.rest > 0) return inp;
  const near = z => z.k === 'bRing' ? (d - z.fr) / CF.boss.ring.v + Math.max(0, z.t) : z.t;   // 맞을 때까지 남은 시간
  const can = (x, D) => x.cd <= 0 && p.mp >= manaOf(p, x) && D.kind !== 'aura', inRed = reds.filter(z => bossIn(z, p.x, p.y, R, 4));
  const mk = s.zn.find(z => (z.k === 'bMark' && z.w === i) || z.k === 'bJudge');
  if (mk && mk.t < 0.9 && !(p.anti > 0) && mk.q[i] < 0.92) {   // 가끔은 놓친다
    if (readyBase(p, 0)) { inp.bs = 0; return inp; }   // 안티는 묶여 있어도 켤 수 있다
    const k = mk.k === 'bJudge' ? -1 : p.sk.findIndex(x => (SK[x.id].kind === 'shield' || SK[x.id].kind === 'barrier') && can(x, SK[x.id])); if (k >= 0 && mk.t < 0.5) { inp.sk = k; return inp; }
  }
  if (p.lock > 0 || b.hid) return inp;
  if (readyBase(p, 1) && !mk) { const C = CF.boss, w = 0.6 + i * 0.5, tied = x => x.hp > 0 && ((x.rev > 0 && x.rev < C.flip.on - w) || (x.root > 0 && x.root < C.chain.on - w) || (x.slow > 0.8 && x.slow < C.ash.on - w)); if (tied(p) || tied(f)) { inp.bs = 1; return inp; } }   // 느려지거나 묶이면 디스펠로 나와 친구를 푼다
  if (qk && qk.t <= 0 && d > quakeR(qk) && d - quakeR(qk) < CF.boss.quake.v * 0.2) { const k = moveSlot(p); if (k >= 0) inp.sk = k; return inp; }   // 땅울림: 닿기 직전에 이동기
  if (inRed.some(z => z.k !== 'bSpin' && z.k !== 'iDance' && z.k !== 'iBall' && near(z) < 0.25)) { const k = rollSlot(p); if (k >= 0) inp.sk = k; return inp; }
  if (thornOn(s) && !(cb && dist(p, cb) < 170) && !(O.length && dist(p, O[0]) < 170)) return inp;   // 안티 갑옷: 스킬은 아끼고 기본 공격만
  if (o.arm && s.time - o.armAt > 1 + i * 0.6 && !inRed.length && readyBase(p, 1) && d < SK.dispel.rng && Math.random() < 0.1) { inp.mx = -Math.cos(pa); inp.my = -Math.sin(pa); inp.bs = 1; return inp; }   // 불갑옷은 디스펠로
  if (inRed.length || Math.random() > 0.12) return botSpin(s, i, inp);
  if ((cb && dist(p, cb) < 170) || (O.length && dist(p, O[0]) < 170) || (eg && eg.w !== i && dist(p, f) < 170)) { const k = p.sk.findIndex(x => SK[x.id].cat === 'atk' && can(x, SK[x.id]) && (SK[x.id].rng || SK[x.id].len || 0) >= 100); if (k >= 0) inp.sk = k; return inp; }
  const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0).length, mm = p.sk.filter(x => isMove(x.id)).map(x => manaOf(p, x)), keep = o.ph > 1 && mm.length ? Math.min(...mm) : 0;
  const ready = p.sk.map((x, k) => {
    const D = SK[x.id]; if (!can(x, D)) return -1;
    if (o.ph > 1 && isMove(x.id) && p.sk.filter(y => isMove(y.id)).length < 2) return -1;   // 하나뿐인 이동기는 아껴 둔다
    if (p.mp - manaOf(p, x) < SK.anti.mana + keep) return -1;   // 안티와 이동기에 쓸 마나는 남긴다
    if (D.cat === 'sum') return own < 3 ? k : -1;
    return (D.cat === 'atk' || BOT_SK.includes(D.kind)) && d - gapR(b) <= (D.rng || D.len || 150) ? k : -1;
  }).filter(k => k >= 0);
  if (ready.length) inp.sk = pickOf(ready);
  return botSpin(s, i, inp);
}
// ---------- 새 스킬 판정 (시안 16 → v39): 특수 탄(kind 'proj')·이어진 줄·중력 자리·되감기 ----------
// s.cq 준비 중인 탄, s.cpr 날아가는 특수 탄, s.tt 사슬·흡수 줄, s.gf 중력 구슬 자리. 사건 'sx' = 화면 효과 (w: rw 되감기 · swap · sil · frz · drn · bn 튕김 · spl 갈라짐)
function stepProj(s, ev) {
  if (s.over) return;
  if (s.mode === 'arena' && s.hold > 0) { s.cq = []; s.cpr = []; s.tt = []; s.gf = []; return; }
  s.p.forEach((p, i) => {
    if (!p.rw) return;
    p.rw.t -= DT;
    if (p.hp <= 0) p.rw = null;
    else if (p.rw.t <= 0) {   // 되감기: 처음 자리로 돌아오고 그동안 잃은 체력의 절반
      const r = p.rw; p.rw = null; healP(p, Math.max(0, r.hp - p.hp) * Math.min(1, 0.5 * (r.hk || 1)));
      ev.push({ k: 'sx', w: 'rw', a: i, x: Math.round(p.x), y: Math.round(p.y), tx: Math.round(r.x), ty: Math.round(r.y) });
      p.x = r.x; p.y = r.y; p.kt = 0; p.tp = (p.tp || 0) + 1; clampP(p);
    }
  });
  // 준비가 끝난 탄 쏘기 (쓰러지거나 기절하면 취소)
  for (const c of s.cq) {
    const p = s.p[c.i];
    if (p.hp <= 0 || p.stun > 0) { c.done = 1; continue; }
    c.t -= DT;
    if (c.target) {
      if ((!s.co && !c.target.ty && !foeHs(s, c.i).includes(c.target)) || c.target.hp <= 0 || s.over) { c.done = 1; continue; }
      if (c.t > 1e-6) continue;
      c.done = 1;
      const D = SK[c.sk], [dx, dy] = dirTo(p, c.target);
      s.pr.push({ id: s.nid++, sk: c.sk, o: c.i, target: c.target, x: p.x + dx * 18, y: p.y + dy * 18,
        vx: dx * D.v, vy: dy * D.v, life: s.mode === 'arena' ? D.arLife : Infinity, dmg: c.dmg, r: D.r });
    } else if (c.t <= 0) { c.done = 1; fireProj(s, c, ev); }
  }
  s.cq = s.cq.filter(c => !c.done);
  for (const q of s.cpr) {
    if (q.life <= 0) continue;
    SRC = q.sk;
    if (q.sk === 'chain') { stepChainShot(s, q, ev); continue; }
    if (q.am) {
      q.x += q.vx * DT; q.y += q.vy * DT; q.lt -= DT; if (wallStop(s, q, ev)) { endProj(s, q, null, ev); continue; }
      if (bid(q.sk) === 'magma') for (const t of foesIn(s, q.o, q.x, q.y, q.r, 1)) if (t.hp > 0 && !t.ty) knock(s, t, MAGMA_PUSH * KB_MUL * pwK(s.p[q.o], q.sk), [q.vx, q.vy]);
      stepAim(s, q, ev); continue;
    }
    if (bid(q.sk) === 'homing') { const tg = q.ms ? null : homTarget(s, q); if (tg && slip(s, q, tg, SK[q.sk].v, ev)) q.ms = tg; else if (tg) { const cur = Math.atan2(q.vy, q.vx); let d = Math.atan2(tg.y - q.y, tg.x - q.x) - cur; d = Math.atan2(Math.sin(d), Math.cos(d)); const m = SK[q.sk].turn * DT, a = cur + Math.max(-m, Math.min(m, d)), sp = Math.hypot(q.vx, q.vy); q.vx = Math.cos(a) * sp; q.vy = Math.sin(a) * sp; } }
    q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT;
    if (q.bn !== undefined) bounceWall(s, q, ev);
    if (q.life <= 0 || wallStop(s, q, ev)) { endProj(s, q, null, ev); continue; }
    const ts = foesIn(s, q.o, q.x, q.y, q.r, isGnd(q.sk));
    if (bid(q.sk) === 'magma') for (const t of ts) if (t.hp > 0 && !t.ty) knock(s, t, MAGMA_PUSH * KB_MUL * pwK(s.p[q.o], q.sk), [q.vx, q.vy]);   // 마그마: 닿아 있는 동안 계속 민다 (아레나)
    for (const t of ts) {
      if (q.hitL.includes(t) || t === q.ms) continue;
      if (!t.ty) {
        const j = s.p.indexOf(t);
        if (evade(s, j, ev)) { if (bid(q.sk) === 'homing') q.ms = t; continue; }   // 구르는 중: 몸을 뚫고 지나간다
        if (t.refl > 0 && bid(q.sk) !== 'magma') { q.o = j; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1); q.hitL = []; ev.push({ k: 'blk', b: j, rf: 1 }); break; }   // 반사막
      }
      q.hitL.push(t); projHit(s, q, t, ev);
      if (bid(q.sk) !== 'magma') { q.life = 0; endProj(s, q, t, ev); break; }
    }
  }
  s.cpr = s.cpr.filter(q => q.life > 0);
  // 사슬 던지기 (이어진 줄)
  for (const T of s.tt) {
    const o = s.p[T.o], t = T.t; SRC = 'chain';
    if (T.k === 'heat') { stepHeatLine(s, T, o, ev); continue; }
    if (T.k === 'chain') {
      if (o.hp <= 0 || t.hp <= 0 || ghostInv(t) || immune(t)) { endChain(s, T, ev); continue; }
      if (T.fresh) { T.fresh = 0; continue; }
      T.life -= DT; t.lnk = Math.max(0, T.life); t.lnkT += DT;
      if (t.lnkT + 1e-6 >= SK.chain.stunAt) {
        t.stun = Math.max(t.stun || 0, (ARENA ? SK.chain.arStun : SK.chain.stunT) * pwK(o, 'chain'));
        endChain(s, T, ev, 1); continue;
      }
      if (T.life <= 1e-6) { endChain(s, T, ev); continue; }
      const d = dist(o, t);
      if (d > 90) { const a = dirTo(t, o), mv = Math.min(d - 90, 170 * DT); t.x += a[0] * mv; t.y += a[1] * mv; clampP(t); }
    }
  }
  s.tt = s.tt.filter(T => !T.done);
  // 중력 구슬 자리: 적과 탄을 가운데로
  SRC = 'gravity';
  for (const F of s.gf) {
    F.t -= DT; if (F.t <= 0) { F.done = 1; continue; }
    for (const t of foesIn(s, F.o, F.x, F.y, F.r)) { if (t.ty === 'L') { if (!F.bs) { F.bs = 1; bossStag(s, CF.boss.stag.push, ev); } continue; } if (t.ty === 'B' || ghostInv(t) || t.inv > 0 || immune(t)) continue; const d = dist(F, t); if (d > 6) { const mv = Math.min(d, 120 * DT); t.x += (F.x - t.x) / d * mv; t.y += (F.y - t.y) / d * mv; if (!t.ty) clampP(t); } }
    for (const q of s.pr.concat(s.cpr)) if (foes(s, q.o, F.o) && q.sk !== 'auto') { const d = dist(F, q); if (d < F.r && d > 4) { const sp = Math.hypot(q.vx, q.vy); q.vx += (F.x - q.x) / d * 900 * DT; q.vy += (F.y - q.y) / d * 900 * DT; const n = Math.hypot(q.vx, q.vy) || 1; q.vx *= sp / n; q.vy *= sp / n; } }
    F.acc += DT; if (F.acc >= 0.5) { F.acc -= 0.5; for (const t of foesIn(s, F.o, F.x, F.y, F.r)) hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, noSo: 1 }); }
  }
  s.gf = s.gf.filter(F => !F.done);
}
function endChain(s, T, ev, stun) {
  T.done = 1; T.t.lnk = T.t.lnkT = 0;
  ev.push({ k: 'sx', w: stun ? 'chainStun' : 'chainSnap', a: T.o, x: Math.round(T.t.x), y: Math.round(T.t.y) });
}
function stepChainShot(s, q, ev) {
  const time = Math.min(DT, q.life); let at = tetherContact(s, q, time, ev);
  q.x = at ? at.x : q.x + q.vx * time; q.y = at ? at.y : q.y + q.vy * time; q.life -= time;
  if (!at && q.life <= 1e-6 && q.ar) { const g = grabIn(s, q.o, q.x, q.y, q.ar); if (g) at = { x: q.x, y: q.y, t: g }; }   // 원 안의 하나를 잡는다
  if (at || q.life <= 1e-6) aimEnd(q.o, q.sk, q.x, q.y, q.ar || 0, ev);
  if (!at) return;
  const t = at.t, D = SK.chain;
  if (t && !t.ty && t.refl > 0) {
    q.o = s.p.indexOf(t); q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1);
    ev.push({ k: 'blk', b: q.o, rf: 1 }); return;
  }
  q.life = 0;
  if (t && (!t.ty || foes(s, t.tm, q.o))) hit(s, q.o, t, q.dmg, '', ev, { quiet: 1, skillFx: 1 });
  if (t && t.ty === 'L') bossStag(s, CF.boss.stag.push, ev);
  if (s.p[q.o].hp <= 0) return; if (t && t.ty && !t.summon) evBnd(s, q.o, 'chain', t, 1, 1);
  if (t && !t.ty && t.hp > 0 && !immune(t)) {
    for (const T of s.tt) if (T.k === 'chain' && (T.o === q.o || T.t === t)) endChain(s, T, ev);
    s.tt = s.tt.filter(T => !T.done);
    t.lnk = D.t; t.lnkT = 0;
    s.tt.push({ k: 'chain', o: q.o, t, life: D.t, fresh: 1 });
  } else if (!t || t.summon) {
    s.tt.push({ k: 'heat', id: q.id, o: q.o, x: at.x, y: at.y, life: D.t, fresh: 1 });
  }
  ev.push({ k: 'sx', w: 'chainHit', a: q.o, x: Math.round(at.x), y: Math.round(at.y) });
}
function stepHeatLine(s, T, o, ev) {
  if (o.hp <= 0) { T.done = 1; return; }
  if (T.fresh) { T.fresh = 0; return; }
  const time = Math.min(DT, T.life), dx = T.x - o.x, dy = T.y - o.y, l2 = dx * dx + dy * dy;
  const touching = new Set();
  for (const t of foesIn(s, T.o, o.x, o.y, Math.sqrt(l2) + SK.chain.r)) {
    const ux = t.x - o.x, uy = t.y - o.y, v = l2 ? Math.max(0, Math.min(1, (ux * dx + uy * dy) / l2)) : 0;
    const r = (t.ty ? MT[t.ty].r : R) + SK.chain.r;
    if (Math.hypot(ux - dx * v, uy - dy * v) > r || (!t.ty && evade(s, s.p.indexOf(t), ev))) continue;
    hit(s, T.o, t, SK.chain.lineD * time, '', ev, { quiet: 1, noSo: 1, dot: 1 });
    touching.add(t);
    if (!T.touching || !T.touching.has(t)) ev.push({ k: 'sx', w: 'heatTouch', x: Math.round(t.x), y: Math.round(t.y) });
  }
  T.touching = touching;
  T.life -= time; if (T.life <= 1e-6) T.done = 1;
}
function fireProj(s, c, ev) {
  const i = c.i, p = s.p[i], D = SK[c.id], A = c.T ? aimTo(p, c.T.x, c.T.y, D) : null, a = A ? [A.dx, A.dy] : autoAim(s, i, Math.min(D.rng, 500)), sl = slotOf(p, c.id); p.fx = a[0]; p.fy = a[1];
  if (c.id === 'bolt') return boltAll(s, i, A || aimPoint(s, i, D.rng), c.dmg, D, ev);
  s.cpr.push({ id: s.nid++, o: i, x: p.x + a[0] * 26, y: p.y + a[1] * 26, vx: a[0] * D.v, vy: a[1] * D.v, life: D.rng / D.v, dmg: c.dmg, r: D.r * rgK(slotOf(p, c.id)), sk: c.id, el: '', hitL: [], bn: c.id === 'bounce' ? D.bn : undefined });
  if (A && D.am && D.am !== 'E') { const q = s.cpr[s.cpr.length - 1]; if (c.id === 'chain') { q.life = Math.max(DT, (A.n - 26) / D.v); q.ar = aimR(sl, D); } else aimFly(q, p, sl, D, A); }
}
// 번개 줄기: 고른 원 안의 적 모두에게 손에서 번개가 한꺼번에 뻗는다. 반사막이면 쏜 사람이 맞는다
function boltAll(s, i, L, dmg, D, ev) {
  const p = s.p[i], sl = slotOf(p, 'bolt'), r = aimR(sl, D), zap = (a, b) => ev.push({ k: 'zap', x: Math.round(a.x), y: Math.round(a.y), tx: Math.round(b.x), ty: Math.round(b.y) }); let n = 0;
  aimEnd(i, 'bolt', L.x, L.y, r, ev); AREA = 1; SRC = 'bolt';
  if (s.mode !== 'wave') pmOut(s, ev, (x, y) => Math.hypot(x - L.x, y - L.y) <= r + R, foeL(s, i));
  for (const t of foesIn(s, i, L.x, L.y, r)) {
    if (t.ty === 'F' || (!t.ty && evade(s, s.p.indexOf(t), ev))) continue;
    if (n++ < 10) zap(p, t);
    if (!t.ty && t.refl > 0) { ev.push({ k: 'blk', b: s.p.indexOf(t), rf: 1 }); zap(t, p); SRC = ''; hit(s, s.p.indexOf(t), p, dmg, '', ev); SRC = 'bolt'; continue; }
    hit(s, i, t, dmg, '', ev, { quiet: t.ty ? 1 : 0 }); if (!t.ty) knock(s, t, KB.bolt, dirTo(p, t), sl);
  }
  AREA = 0; if (!n) zap(p, L); evDrop(s, i, 'bolt', L.x, L.y, r, dmg);
}
function homTarget(s, q) {
  const o = foeOf(s, q.o, q);
  if (o && o.hp > 0 && !hid(o) && !(s.peace && s.peace[q.o])) return o;
  let best = null, bd = 400; for (const m of s.m) if (foes(s, m.tm, q.o) && spot(m) && m.ty !== 'F' && dist(q, m) - gapR(m) < bd) { best = m; bd = dist(q, m) - gapR(m); } return best;
}
// 튕기는 탄: 아레나는 바깥 벽(둥근), 라인전·웨이브는 길 가장자리
function bounceWall(s, q, ev) {
  let hitW = false;
  if (ARENA) {
    const cx = W / 2, cy = H / 2, dx = q.x - cx, dy = q.y - cy, d = Math.hypot(dx, dy), lim = ARENA_OUT - q.r;
    if (d > lim) { const nx = dx / d, ny = dy / d, vn = q.vx * nx + q.vy * ny; if (vn > 0) { q.vx -= 2 * vn * nx; q.vy -= 2 * vn * ny; } q.x = cx + nx * lim; q.y = cy + ny * lim; hitW = true; }
  } else {
    if (q.y < LANE_T + q.r || q.y > LANE_B - q.r) { q.vy = -q.vy; q.y = Math.max(LANE_T + q.r, Math.min(LANE_B - q.r, q.y)); hitW = true; }
    if (q.x < 40 || q.x > W - 40) { q.vx = -q.vx; q.x = Math.max(40, Math.min(W - 40, q.x)); hitW = true; }
  }
  if (hitW) { q.bn--; q.hitL = []; if (q.bn < 0) q.life = 0; else ev.push({ k: 'sx', w: 'bn', x: Math.round(q.x), y: Math.round(q.y) }); }
}
function endProj(s, q, t, ev) {
  if (q.sk === 'gravity') s.gf.push({ id: s.nid++, o: q.o, x: q.x, y: q.y, r: SK.gravity.fr, t: SK.gravity.t * pwK(s.p[q.o], 'gravity'), acc: 0, dmg: q.dmg }), evSpot(s, q.o, 'gravity', q.x, q.y, SK.gravity.fr, SK.gravity.t * pwK(s.p[q.o], 'gravity'));
  if (bid(q.sk) === 'split' && !q.shard) {
    const D = SK[q.sk], b = Math.atan2(q.vy, q.vx);
    for (let k = 0; k < D.cnt2; k++) { const g = b + k * Math.PI * 2 / D.cnt2, V = 380; s.cpr.push({ id: s.nid++, o: q.o, x: q.x, y: q.y, vx: Math.cos(g) * V, vy: Math.sin(g) * V, life: 150 / V, dmg: q.dmg * D.d2 / D.d, r: 7, sk: q.sk, shard: 1, el: '', hitL: q.am ? q.hitL.slice() : t ? [t] : [] }); }
    ev.push({ k: 'sx', w: 'spl', x: Math.round(q.x), y: Math.round(q.y) });
  }
}
function projHit(s, q, t, ev) {
  const o = s.p[q.o], isH = !t.ty, j = isH ? s.p.indexOf(t) : -1;
  hit(s, q.o, t, q.dmg, '', ev, { quiet: 1 });
  ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: -1, big: q.shard ? 0 : 1 });
  const kb = KB[q.sk]; if (kb && bid(q.sk) !== 'magma') knock(s, t, kb * (q.shard ? 0.25 : 1), [q.vx, q.vy], slotOf(o, q.sk));
  if (t.hp <= 0 || (immune(t) && bid(q.sk) !== 'leap')) return;
  if (t.ty === 'L' && (q.sk === 'swap' || q.sk === 'silence')) { bossStag(s, CF.boss.stag.push, ev); return; }
  switch (bid(q.sk)) {
    case 'swap': if (t.ty !== 'B' && o.hp > 0) { const x = o.x, y = o.y; ev4Fly(s, q.o, 'swap', x, y); ev.push({ k: 'sx', w: 'swap', a: q.o, x: Math.round(x), y: Math.round(y), tx: Math.round(t.x), ty: Math.round(t.y) }); o.x = t.x; o.y = t.y; t.x = x; t.y = y; o.kt = 0; t.kt = 0; clampP(o); o.tp = (o.tp || 0) + 1; if (isH) { clampP(t); t.tp = (t.tp || 0) + 1; } } break;
    case 'leap': { const d = dist(o, t), k = d - 60; if (k > 0 && o.hp > 0) { ev4Fly(s, q.o, 'leap', o.x, o.y); const a = dirTo(o, t); o.kx = a[0] * k / 0.2; o.ky = a[1] * k / 0.2; o.kt = 0.2; } ev.push({ k: 'hook', a: q.o, x: Math.round(t.x), y: Math.round(t.y) }); break; }
    case 'silence': if (!isH) evBnd(s, q.o, 'silence', t, 1, 1); if (isH) { t.sil = SK.silence.t * pwK(o, 'silence'); t.pend = null; ev.push({ k: 'sx', w: 'sil', b: j }); } break;
    case 'freeze': { const ft = SK.freeze.t * pwK(o, 'freeze'); t.stun = Math.max(t.stun || 0, ft); evBnd(s, q.o, 'freeze', t, ft); if (isH) { t.frz = ft; ev.push({ k: 'sx', w: 'frz', b: j }); } break; }
  }
}
// 손님 화면으로 보낼 줄·자리 (대상: 영웅 j → -(j+1), 미니언 → id)
const packSx = s => [
  (s.tt || []).filter(T => T.k !== 'heat').map(T => [T.k === 'chain' ? 0 : 1, T.o, T.t.ty ? T.t.id : -(s.p.indexOf(T.t) + 1)]),
  (s.gf || []).map(F => [F.id, Math.round(F.x), Math.round(F.y), F.r, r2(F.t), F.o]),
  (s.tt || []).filter(T => T.k === 'heat').map(T => [T.id, T.o, Math.round(T.x), Math.round(T.y), r2(T.life)]),
  (s.fo || []).map(F => [F.id, FK.indexOf(F.k), F.o, Math.round(F.x), Math.round(F.y), r2(F.dx), r2(F.dy), Math.round(F.r), F.k === 'trap' || F.k === 'ember' || F.k === 'star' || F.k === 'post' ? Math.ceil(F.t) : r1(F.t), F.w > 0 ? 1 : 0, F.hp || 0, ...(F.sk && isMy(F.sk) ? [SKI.indexOf(F.sk)] : [])]),   // 시안 40: 회오리·화살비·얼음 결계·덫
  (s.fz || []).map(F => [F.id, F.o, Math.round(F.x), Math.round(F.y), r2(F.t)]),   // 융합 불바닥 (시안 80)
  ...(s.fl && s.fl.length || evAny(s) ? [(s.fl || []).map(F => [F.id, F.e === 'bomb' ? 0 : 1, F.o, F.b, Math.round(F.x), Math.round(F.y), r2(F.t)])] : []),   // 시한폭탄·메아리 (시안 84)
  ...(evAny(s) ? [packEv(s)] : [])   // 스킬 진화 (시안 86)
];
function unpackSx(s, a) {
  if (s.bo) shareRocks(s);
  if (!a) { s.tt = []; s.gf = []; s.fo = []; s.fz = []; s.fl = []; unpackEv(s); return; }
  unpackEv(s, a[6]);
  s.fl = (a[5] || []).map(([id, e, o, b, x, y, t]) => ({ id, e: e ? 'echo' : 'bomb', o, b, x, y, t }));
  s.fz = (a[4] || []).map(([id, o, x, y, t]) => ({ id, o, x, y, t })); s.fo = (a[3] || []).map(([id, k, o, x, y, dx, dy, r, t, w, hp, sk]) => ({ id, k: FK[k], o, x, y, dx, dy, r, t, w, hp, ...(sk ? { sk: SKI[sk] } : {}) })); shareWalls(s);
  s.tt = a[0].map(([k, o, t]) => ({ k: 'chain', o, t: t < 0 ? s.p[-t - 1] : s.m.find(m => m.id === t) })).filter(T => T.t);
  s.gf = a[1].map(([id, x, y, r, t, o]) => ({ id, x, y, r, t, o }));
  s.tt.push(...(a[2] || []).map(([id, o, x, y, life]) => ({ k: 'heat', id, o, x, y, life })));
}

// ---------- 시안 40 새 스킬: 땅에 놓이는 것(s.fo)·그림자 분신·반격·매 ----------
// s.fo: { k 종류(FK), o 주인, x, y, dx, dy, r 크기, t 남은 시간, w 준비 시간 }. 손님에게는 packSx로 간다. 얼음 결계는 p.fo로도 나눠 줘서 두 폰이 똑같이 막힌다
const FK52 = ['net', 'farr', 'iorb', 'cloud', 'ball'], FK46 = ['star', 'tri', 'ember', 'rope', 'post', 'wire', 'ward', 'orb', 'hex', 'ice', ...FK52], FK = ['twist', 'rain', 'wall', 'trap', 'bomb', 'jam', 'fire', 'wave', ...FK46, 'duel', 'cage', 'mire', 'bare', 'veil', 'pil'], FK64 = ['duel', 'cage', 'mire', 'bare', 'veil'], FK44 = ['bomb', 'jam', 'fire', 'wave'];
const FSRC = { twist: 'twist', rain: 'rain', trap: 'trap', bomb: 'tnt', fire: 'spread', wave: 'tide', tri: 'stars', star: 'stars', ember: 'ember', rope: 'rope', wire: 'wire', orb: 'orb', ice: 'icetag', net: 'recoil', farr: 'fstar', iorb: 'iorb', cloud: 'cloud', ball: 'ball', cage: 'cage', pil: 'pillar' };   // 땅에 놓인 것 → 그 스킬 (마나 돌려받기)
const fsk = F => F.sk || FSRC[F.k];   // 놓은 스킬. 내가 만든 스킬이면 그 번호(F.sk, 손님에게도 간다)
let AREA = 0;   // 지금 때리는 것이 넓은 스킬인가 (방패거북의 방패가 못 막는다)
const holdHp = p => { if (p.hold > 0 && p.hp < 1) p.hp = 1; };   // 버티기
function shareWalls(s) { const w = s.fo.some(F => F.k === 'wall') ? s.fo.filter(F => F.k === 'wall') : null, g = s.fo.some(ringOn) ? s.fo.filter(ringOn) : null; s.p.forEach((p, i) => { p.fo = w; p.rg = g && g.some(F => F.hp >> i & 1) ? g.filter(F => F.hp >> i & 1) : null; if (s.tv) p.ro = g ? g.filter(F => F.k === 'duel' && !(F.hp >> i & 1)) : null; }); }
const ringOn = F => (F.k === 'duel' || F.k === 'cage') && !(F.w > 0) && F.t > 0 && F.hp > 0;   // 가두는 결계. hp: 갇힌 영웅 (1 = 방장, 2 = 손님)
function ringIn(F, p, r) { const dx = p.x - F.x, dy = p.y - F.y, d = Math.hypot(dx, dy), m = Math.max(4, F.r - r); if (d <= m) return false; p.x = F.x + dx / d * m; p.y = F.y + dy / d * m; return true; }
function duelOut(F, p, r) { const dx = p.x - F.x, dy = p.y - F.y, d = Math.hypot(dx, dy) || 1, m = F.r + r; if (d < m) { p.x = F.x + dx / d * m; p.y = F.y + dy / d * m; } }   // 2대2: 결투장에 못 들어가는 두 명
// 벽 밖으로 밀기. 벽 = 가운데 (x, y), 바라보는 쪽 (dx, dy)에 옆으로 r씩 긴 판
function wallPush(F, p, rr) {
  const th = SK.wall.th, X = p.x - F.x, Y = p.y - F.y, a = -X * F.dy + Y * F.dx, b = X * F.dx + Y * F.dy;
  const ca = Math.max(-F.r, Math.min(F.r, a)), cb = Math.max(-th, Math.min(th, b)); let na = a, nb = b;
  if (ca === a && cb === b) nb = (b < 0 ? -1 : 1) * (th + rr);
  else { const d = Math.hypot(a - ca, b - cb); if (d >= rr) return false; na = ca + (a - ca) / d * rr; nb = cb + (b - cb) / d * rr; }
  p.x = F.x - na * F.dy + nb * F.dx; p.y = F.y + na * F.dx + nb * F.dy; return true;
}
function wallHurt(s, F, n, ev) {
  ev4Take(s, F.o, CF.evo.save.wall * n, 'wall');
  if (F.hp <= 0) return; F.hp -= n;
  ev.push({ k: 'sx', w: F.hp > 0 ? 'wallHit' : 'wallOff', b: F.id, x: Math.round(F.x), y: Math.round(F.y), dx: F.dx, dy: F.dy }); if (F.hp <= 0) F.t = 0;
}
function wallStop(s, q, ev) {   // 상대 탄이 벽에 닿으면 사라진다 (디스펠 파동은 지나간다)
  if (q.sk === 'dispel' || !s.fo.length) return false;
  for (const F of s.fo) if (F.k === 'wall' && F.t > 0 && foes(s, F.o, q.o)) {
    const t = { x: q.x - q.vx * DT / 2, y: q.y - q.vy * DT / 2 };
    if (!wallPush(F, t, q.r)) continue;
    q.life = 0; wallHurt(s, F, q.sk === 'auto' ? .5 : 1, ev); return true;
  }
  return false;
}
function wallZone(s, z, ev) { for (const F of s.fo) if (F.k === 'wall' && F.t > 0 && foes(s, F.o, z.o) && Math.hypot(F.x - z.x, F.y - z.y) <= z.r + 40) wallHurt(s, F, 1, ev); }
function stepWalls(s, ev) {   // 걷는 것들은 벽을 못 지나가고, 적이면 벽을 친다
  const ws = s.fo.filter(F => F.k === 'wall' && F.t > 0); if (!ws.length) return;
  for (const m of s.m) { if (m.hp <= 0 || m.dig || flies(m) || !MT[m.ty].spd) continue;
    for (const F of ws) if (wallPush(F, m, MT[m.ty].r) && foes(s, F.o, m.tm) && m.cd <= 0 && !(m.stun > 0) && MT[m.ty].dmg) { m.ak ^= 1; m.cd = MT[m.ty].cd; wallHurt(s, F, 1, ev); } }
}
// ---- 시안 64 결계: 둘만의 결투장 duel · 조여드는 결계 cage · 느린 결계 mire · 맨손 결계 bare · 암흑 장막 veil ----
function ringFree(s, F, t) { F.in = F.in.filter(q => q !== t); if (!t.ty) { F.hp &= ~(1 << s.p.indexOf(t)); t.rgN = s.time + 6; } }   // 풀려난 영웅은 6초 동안 다시 안 갇힌다
function ringHold(s) {   // 갇힌 것은 안에, 결투장의 남은 바깥에 둔다 (걷고 난 뒤에)
  for (const F of s.fo) { if (!ringOn(F) && !(F.k === 'cage' && F.in && F.in.length && F.t > 0 && !(F.w > 0))) continue;
    for (const t of F.in || []) if (t.hp > 0) ringIn(F, t, rad46(t));
    if (F.k === 'duel') for (const m of s.m) { if (m.hp <= 0 || F.in.includes(m) || stuck(m) || m.ty === 'Y') continue; const r = F.r + MT[m.ty].r, d = dist(F, m); if (d < r) { const a = d > 1 ? dirTo(F, m) : [1, 0]; m.x = F.x + a[0] * r; m.y = F.y + a[1] * r; } }
  }
}
function stepRing(s, F, ev) {
  const p = s.p[F.o], D = SK[F.k], sx = (w, o) => ev.push({ k: 'sx', w, a: F.o, n: FK64.indexOf(F.k), x: Math.round(F.x), y: Math.round(F.y), r: Math.round(F.r), ...o });
  if (F.w > 0) {
    if ((F.w -= DT) > 0) return; F.w = 0;
    if (F.k === 'duel') {
      const t = F.tg; if (p.hp <= 0 || t.hp <= 0 || immune(t) || t.rgN > s.time) { if (immune(t)) immuneFx(s, t, ev, 'duel'); F.t = 0; return; }
      F.in = [p, t]; F.hp = 1 << F.o | (t.ty ? 0 : 1 << s.p.indexOf(t)); if (!t.ty) refund(s, F.o, ev);
    } else if (F.k === 'cage') {
      for (const t of foesIn(s, F.o, F.x, F.y, F.r)) { if (dist(F, t) > F.r || t.ty === 'F' || t.ty === 'Y' || stuck(t)) continue;
        if (!t.ty) { if (t.rgN > s.time || evade(s, s.p.indexOf(t), ev)) continue; if (immune(t)) { immuneFx(s, t, ev, 'cage'); continue; } F.hp |= 1 << s.p.indexOf(t); F.tp = t.tp || 0; refund(s, F.o, ev); }
        F.in.push(t); }
      if (!F.in.length) { F.t = 0; sx('ringOff', {}); return; }
    }
    if (F.k === 'cage' || F.k === 'mire') evSpot(s, F.o, F.k, F.x, F.y, F.r, F.t); sx('ringOn', {}); shareWalls(s); return;
  }
  F.t -= DT;
  const inside = t => dist(F, t) <= F.r;
  if (F.k === 'duel' || F.k === 'cage') {
    if (F.k === 'cage') {
      F.r = F.r0 + (D.r1 - F.r0) * Math.min(1, 1 - F.t / F.t0);
      for (const t of F.in.slice()) if (t.hp <= 0 || immune(t) || (!t.ty && (t.tp || 0) !== F.tp)) ringFree(s, F, t);
      if ((F.acc = (F.acc || 0) + DT) >= D.tick) { const on = F.in.filter(t => dist(F, t) >= F.r - rad46(t) - 4); if (on.length) { F.acc = 0; for (const t of on) { hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, dot: 1, noSo: 1, skillFx: 1 }); sx('ringZap', { x: Math.round(t.x), y: Math.round(t.y) }); } } }
    } else for (const L of [s.pr, s.cpr]) for (const q of L) {   // 바깥에서 들어오는 탄은 벽에서 사라진다
      if (q.life <= 0 || q.sk === 'dispel') continue; const x = q.x - q.vx * DT, y = q.y - q.vy * DT;
      if (inside(q) && Math.hypot(x - F.x, y - F.y) > F.r) { q.life = 0; sx('ringZap', { x: Math.round(q.x), y: Math.round(q.y) }); }
    }
    const lava = ARENA && Math.hypot(F.x - W / 2, F.y - H / 2) > s.safe - 10;
    if (F.k === 'duel') ev4Won(s, F, ev); if (lava || !F.in.length || F.in.some(t => F.k === 'duel' && t.hp <= 0)) F.t = 0;
    if (F.t <= 0) { for (const t of F.in.slice()) ringFree(s, F, t); sx('ringOff', {}); }
  } else if (F.k === 'mire') {
    for (const t of foesIn(s, F.o, F.x, F.y, F.r)) if (inside(t) && !immune(t) && !stuck(t) && !(!t.ty && ghostInv(t))) { if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, D.slowK); t.slow = Math.max(t.slow || 0, .2); }
    for (const L of [s.pr, s.cpr]) for (const q of L) if (q.life > 0 && foes(s, q.o, F.o) && inside(q)) { const k = D.slowK * DT; q.x -= q.vx * k; q.y -= q.vy * k; q.life += k; if (q.lt !== undefined) q.lt += k; }
  } else if (F.k === 'bare') {
    for (const t of s.p) if (t.hp > 0 && inside(t) && !immune(t) && !mates(s, F.o, s.p.indexOf(t))) t.sil = Math.max(t.sil || 0, .15);
  } else if (F.k === 'veil') {
    if (p.hp <= 0) return; if (p.vl > 0 && !(p.hide > 0)) F.sh = s.time + D.show;   // 방금 들켰다
    if (inside(p) && !(F.sh > s.time)) { p.vl = .2; p.hide = Math.max(p.hide || 0, .2); } else p.vl = 0;
  }
}
// 기둥 생성: 쓴 자리(F.x, F.y)에서 정한 쪽으로 기둥이 하나씩 솟는다. hp = 솟은 수라서 손님도 같은 자리에 그린다
const pilAt = (F, k) => ({ x: F.x + F.dx * (k + 1) * SK[fsk(F)].step, y: F.y + F.dy * (k + 1) * SK[fsk(F)].step });
function stepPillar(s, F, ev) {
  const D = SK[fsk(F)], p = s.p[F.o];
  if (F.w > 0) { if (p.hp <= 0 || p.stun > 0) { F.t = F.w = 0; return; } F.w -= DT; return; }
  F.t -= DT; F.acc += DT; if (F.end || F.hp >= D.cnt || F.acc < F.hp * D.gap) return;
  const g = pilAt(F, F.hp); if (wallStop(s, { ...g, vx: 0, vy: 0, r: F.r, o: F.o, sk: 'pillar' }, ev)) { F.end = 1; return; }   // 상대 얼음 결계에서 멈춘다
  F.hp++; AREA = .5;
  pmFly(s, F, ev, (x, y) => Math.hypot(x - g.x, y - g.y) <= F.r + R);
  for (const t of foesIn(s, F.o, g.x, g.y, F.r, true)) {
    if (t.ty === 'F' || F.hit.includes(t) || (!t.ty && evade(s, s.p.indexOf(t), ev))) continue;   // 한 사람은 한 번만 맞는다. 구르면 지나간다
    F.hit.push(t); if (immune(t)) { immuneFx(s, t, ev, 'pillar'); continue; } if (!t.ty && inWard(s, t)) continue;
    if (!t.ty) refund(s, F.o, ev); hit(s, F.o, t, F.dmg, '', ev, { quiet: t.ty ? 1 : 0, skillFx: 1 });
    if (t.hp > 0 && !(t.inv > 0) && !stout(t)) { lift(s, t, D.air, ev); if (!stuck(t) && t.ty !== 'L') t.stun = Math.max(t.stun || 0, D.air + D.stun); }
  }
  AREA = 0; if (F.hp >= D.cnt && fsk(F) === 'pillar') evDrop(s, F.o, 'pillar', g.x, g.y, F.r * 1.6, F.dmg);   // 마지막 기둥에만
}
function lift(s, t, sec, ev) {   // 띄우기: 그동안 아무것도 못 한다. 하늘 몬스터는 땅에 떨어진다
  if (t.ty === 'L') { bossStag(s, CF.boss.stag.push, ev); return; }
  if (t.hp <= 0 || immune(t) || t.ty === 'T' || t.ty === 'X' || t.ty === 'M') return;
  const f = flies(t); t.stun = Math.max(t.stun || 0, sec); if (f) t.gnd = 3; else if (!t.ty) t.pend = null;
  ev.push({ k: 'sx', w: f ? 'fall' : 'air', b: t.ty ? t.id : -(s.p.indexOf(t) + 1), t: sec, x: Math.round(t.x), y: Math.round(t.y) });
}
function stepField(s, ev) {
  if (s.over) return;
  for (const F of s.fo.slice()) {
    SRC = fsk(F) || ''; if (s.pm) pmField(F);
    if (FK44.includes(F.k)) { stepField44(s, F, ev); if (s.over) return; continue; }
    if (F.k === 'pil') { stepPillar(s, F, ev); continue; }
    if (FK64.includes(F.k)) { stepRing(s, F, ev); continue; }
    if (FK46.includes(F.k)) { stepField46(s, F, ev); if (s.over) return; continue; }
    if (F.w > 0) { F.w -= DT; if (F.k === 'twist') continue; }
    F.t -= DT;
    if (F.k === 'twist') {
      const D = SK[fsk(F)]; F.x += F.dx * D.v * DT; F.y += F.dy * D.v * DT; AREA = 1;
      pmFly(s, F, ev, (x, y) => Math.hypot(x - F.x, y - F.y) <= F.r + R);
      for (const t of foesIn(s, F.o, F.x, F.y, F.r)) {
        if (F.hit.includes(t) || (!t.ty && evade(s, s.p.indexOf(t), ev))) continue;
        F.hit.push(t); hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 });
        if (!(t.inv > 0)) lift(s, t, D.air, ev);
      }
      if (F.end && F.t <= 0) {   // 고른 자리: 크게 한 번 더 돈다
        aimEnd(F.o, fsk(F), F.x, F.y, F.ar, ev);
        for (const t of foesIn(s, F.o, F.x, F.y, F.ar)) { if (!t.ty && evade(s, s.p.indexOf(t), ev)) continue; hit(s, F.o, t, F.end, '', ev, { quiet: 1, skillFx: 1 }); lift(s, t, D.air, ev); }
      }
      AREA = 0; if (F.t <= 0 && fsk(F) === 'twist') evDrop(s, F.o, 'twist', F.x, F.y, F.end ? F.ar : F.r * 1.6, dmg2(s.p[F.o], slotOf(s.p[F.o], 'twist') || { id: 'twist' }));
      if (ARENA && Math.hypot(F.x - W / 2, F.y - H / 2) > ARENA_OUT) F.t = 0;
    } else if (F.k === 'rain' && !(F.w > 0)) {
      F.acc += DT; const tk = SK[fsk(F)].tick; if (F.acc < tk) continue; F.acc -= tk; AREA = 1;
      for (const t of foesIn(s, F.o, F.x, F.y, F.r)) if (!ghostInv(t)) hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 });
      AREA = 0;
    } else if (F.k === 'trap' && !(F.w > 0) && F.t > 0) {
      const t = foesIn(s, F.o, F.x, F.y, F.r, 1).find(t => t.ty !== 'T' && t.ty !== 'X' && t.ty !== 'M' && t.ty !== 'F' && !(!t.ty && (ghostInv(t) || t.inv > 0)));
      if (!t) continue;
      F.t = 0; const im = immune(t); hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 });
      if (!im && t.hp > 0 && !(t.inv > 0)) { if (t.ty === 'L') bossStag(s, CF.boss.stag.push, ev); else if (t.ty) { t.stun = Math.max(t.stun || 0, F.root); evBnd(s, F.o, 'trap', t, F.root); } else t.root = Math.max(t.root || 0, F.root); }
      ev.push({ k: 'sx', w: 'trap', b: t.ty ? t.id : -(s.p.indexOf(t) + 1), t: r2(F.root), x: Math.round(F.x), y: Math.round(F.y) });
    }
  }
  for (const F of s.fo) if (F.t <= 0) evEnd(s, F);
  SRC = ''; PMF = null; if (s.fo.some(F => F.t <= 0)) s.fo = s.fo.filter(F => F.t > 0);
  shareWalls(s);
  // 그림자 분신이 따라 쓰기
  for (const c of s.sq) {
    const p = s.p[c.i], sl = slotOf(p, c.id); c.t -= DT;
    if (p.hp <= 0 || !sl) { c.n = 0; continue; }
    if (c.t > 0) continue;
    const tw = c.tw && s.m.find(m => m.id === c.tw && m.hp > 0); if (c.tw && !tw) { c.n = 0; continue; }
    asShadow(s, c.i, () => {
      const D = SK[c.id], T = c.T ? aimTo(p, c.T.x, c.T.y, D) : null, a = T ? [T.dx, T.dy] : autoAim(s, c.i, D.rng || 200), n0 = s.zn.length;
      if (!c.said) { c.said = 1; ev.push(tw ? { k: 'sx', w: 'lpCast', a: c.i, id: SKI.indexOf(c.id), x: Math.round(p.x), y: Math.round(p.y), dx: r2(a[0]), dy: r2(a[1]) } : { k: 'sx', w: 'shd', a: c.i, id: SKI.indexOf(c.id), x: Math.round(p.x), y: Math.round(p.y), dx: r2(a[0]), dy: r2(a[1]) }); }
      if (D.kind === 'shot') { fireShot(s, c.i, { id: c.id, dmg: c.dmg, n: 1, T }); c.n = D.fan ? 1 : c.n; c.t += D.gap || 0; }
      else if (D.kind === 'proj') fireProj(s, { i: c.i, id: c.id, dmg: c.dmg, T }, ev);
      else if (D.kind === 'tgt') { const t = tgtOf(s, c.i, D); if (t && t.hp > 0 && dist(p, t) <= D.rng + 160 && !(s.peace && s.peace[c.i])) { const v = dirTo(p, t); s.pr.push({ id: s.nid++, sk: c.id, o: c.i, target: t, x: p.x, y: p.y, vx: v[0] * D.v, vy: v[1] * D.v, life: s.mode === 'arena' ? D.arLife : Infinity, dmg: c.dmg, r: D.r }); } }
      else if (D.kind === 'dash') s.zn.push({ id: s.nid++, o: c.i, sk: c.id, k: 'line', x: p.x, y: p.y, dx: a[0], dy: a[1], r: D.v * D.t, w: 84, t: .12, t0: .12, dmg: c.dmg, el: '', cast: 1 });
      else { AIM = T; try { castKind(s, c.i, sl, D, c.dmg, a, null, ev); } finally { AIM = null; } }
      for (const z of s.zn.slice(n0)) { z.miss = 0; z.sh = 1; }
    }, tw);
    c.n--;
  }
  s.sq = s.sq.filter(c => c.n > 0);
}
// 분신이 따라 쓸 수 있는 것: 공격·설치·소환. 나를 돕는 스킬(보호막·질주…)과 켜고 끄는 회전베기는 분신을 쓰지 않고 넘어간다
const COPY = ['tgt', 'arc', 'stab', 'shot', 'strike', 'slam', 'tremor', 'drop', 'proj', 'shout', 'summon', 'turret', 'line', 'twist', 'rain', 'wall', 'dummy', 'hawk', 'trap', 'fire', 'tide', 'pillar'];
function shadowCopy(s, i, sl, D, dmg) {
  const p = s.p[i]; if (!(p.shd > 0) || p.shU || !(COPY.includes(D.kind) || (D.kind === 'dash' && D.d))) return;
  p.shU = 1; p.shd = SK.shadow.lag + .5;
  s.sq.push({ i, id: sl.id, T: AIM, t: SK.shadow.lag + (D.kind === 'shot' || D.kind === 'proj' || D.kind === 'tgt' ? D.wind || 0 : 0), dmg: dmg * SK.shadow.k, n: D.kind === 'shot' ? D.cnt || 1 : 1 });
}
const shadowAt = p => ({ x: p.x, y: p.y + (p.y > (LANE_T + LANE_B) / 2 ? -52 : 52) });   // 분신 자리: 내 옆 (맵 가운데 쪽)
function asShadow(s, i, fn, at) { const p = s.p[i], o = [p.x, p.y, p.fx, p.fy], q = at || shadowAt(p); p.x = q.x; p.y = q.y; try { fn(); } finally { [p.x, p.y, p.fx, p.fy] = o; } }
// 반격 자세: 맞는 순간 피해를 막고, 이번 칸 끝에 때린 적 뒤로 가서 벤다
function counterHit(s, i, by, ev) {
  const P = s.p[i]; if (!(P.ctr > 0) || P.hp <= 0) return false;
  P.ctr = 0; P.inv = Math.max(P.inv || 0, .35); P.dgHit = 1;
  let t = by >= 0 && s.p[by] && s.p[by].hp > 0 && by !== i && dist(P, s.p[by]) <= SK.counter.rng ? s.p[by] : null;
  if (!t) for (const o of foesIn(s, i, P.x, P.y, SK.counter.rng)) if (!hid(o) && (!t || dist(P, o) - gapR(o) < dist(P, t) - gapR(t))) t = o;
  s.cg.push({ i, t }); ev.push({ k: 'blk', b: i }); return true;
}
function stepCounter(s, ev) {
  for (const { i, t } of s.cg) {
    const p = s.p[i]; if (p.hp <= 0) continue;
    p.stun = p.frz = p.kt = p.lock = p.root = 0; if (!t || t.hp <= 0) continue;
    const a = dirTo(p, t), k = (t.ty ? MT[t.ty].r : R) + R + 6, x = p.x, y = p.y;
    p.x = t.x + a[0] * k; p.y = t.y + a[1] * k; p.fx = -a[0]; p.fy = -a[1]; clampP(p); p.tp = (p.tp || 0) + 1;
    AREA = 1; SRC = 'counter'; hit(s, i, t, p.ctrD || SK.counter.d, '', ev, { skillFx: 1 }); SRC = ''; AREA = 0; evLate(s, i, 'counter', { near: 1, tg: t, x: p.x, y: p.y, dx: p.fx, dy: p.fy, d: p.ctrD || SK.counter.d }); if (!t.ty) knock(s, t, KB_BASE * KB_MUL, [-a[0], -a[1]], slotOf(p, 'counter'));
    ev.push({ k: 'sx', w: 'ctr', a: i, x: Math.round(x), y: Math.round(y), tx: Math.round(p.x), ty: Math.round(p.y), ex: Math.round(t.x), ey: Math.round(t.y) });
  }
  s.cg = [];
}
// 사냥매: 주인 머리 위를 돌다가 멀리 있는 적을 쪼고 돌아온다. 하늘 몬스터부터
function stepHawk(s, m, ev) {
  const T = MT.F, own = s.p[m.tm], c = own.hp > 0 ? own : m, o = foeOf(s, m.tm, c); let gx = c.x + Math.cos(s.time * 2.4 + m.id) * 55, gy = c.y + Math.sin(s.time * 2.4 + m.id) * 55, tg = null;
  m.bk = Math.max(0, (m.bk || 0) - DT);
  if (!m.bk) {
    let bd = 1e9; const see = (t, k) => { const d = dist(c, t) - gapR(t); if (d <= SK.hawk.rng && d + k < bd) { bd = d + k; tg = t; } };
    if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[m.tm])) see(o, 0);
    for (const t of s.m) if (sumFoe(s, t, m.tm) && spot(t) && t.ty !== 'F') see(t, flies(t) ? -1000 : 0);
    if (tg) { gx = tg.x; gy = tg.y; }
  }
  const d = Math.hypot(gx - m.x, gy - m.y) || .01, stop = tg ? sfRng(m, T.rng) * (m.sf === 10 ? .7 : 1) + (tg.ty ? MT[tg.ty].r : R) : 4;
  if (d > stop) { const v = Math.min(d, T.spd * (tg ? 1 : .7) * DT); m.x += (gx - m.x) / d * v; m.y += (gy - m.y) / d * v; }
  else if (tg && m.cd <= 0) {
    m.ak ^= 1; m.cd = T.cd; m.bk = .8; if (m.sf === 10) { m.ak ^= 1; sfBolt(s, m, tg, ev); return; }
    if (tg.ty) hurtMinion(s, tg, m.dmg * VS_MINION, m.tm, ev); else { const j = s.p.indexOf(tg); if (!luck(s, j, ev)) { hby(s, j, m.tm); hurtPlayer(s, j, m.dmg, ev); } }
    if (tg.hp > 0) soFx(s, m.tm, tg, m.dmg, ev); if (m.sf) sfHit(s, m, tg, m.dmg, ev); if (evThird(m)) evFar(s, m.tm, tg, m.dmg, ev);
  }
}
// 허수아비: 가까운 적 미니언·몬스터·소환수가 이것만 노린다
// 적을 끌어당기는 것: 허수아비 X와 끌어당기는 소환수(tn 남은 초). 보스의 tn은 '차례를 바꿀 때' 표시라 소환수만 본다
function baitOf(s, m) { let b = null, bd = SK.dummy.pull; for (const o of s.evM ? s.m.concat(s.evM) : s.m) if ((o.ty === 'X' || o.summon && o.tn > 0) && o.hp > 0 && foes(s, o.tm, m.tm)) { const d = dist(o, m); if (o.ty !== 'X' && d > CF.fuse.sum.dummy.pull) continue; if (d < bd) { bd = d; b = o; } } return b; }
// ---------- 시안 44 타워 스킬 7개: 폭탄 붙이기 · 막타 망치 · 타워 먹통 · 번지는 불기둥 · 재건축 · 공성 전차 · 해일 범람 ----------
// s.fo에 더해지는 것: bomb(dx 1 = 타워, dy = 붙은 대상 0 타워 / -(영웅+1) / 몬스터 id, hp = 커진 횟수) · jam · fire(hp 1 = 타워에 옮겨붙음) · wave(x, y = 물결 앞)
const isMach = m => m.ty === 'M' || m.ty === 'A' || m.ty === 'I';   // 미니타워·전차·분신: 소환수 5마리 제한에 안 들어간다
const towerK = sl => 1 + LV_PW * (sl.pw || 0);
const stuck = t => !!t.ty && 'TXMLQkwgn'.includes(t.ty);   // 안 밀리는 것 (포탑·허수아비·미니타워·보스)
function addMach(s, i, ty, at, hp, dmg, life) {
  const x = Math.max(60, Math.min(W - 60, at.x)), y = Math.max(LANE_T + 20, Math.min(LANE_B - 20, at.y));
  const m = { id: s.nid++, tm: i, ty, summon: 1, own: i, x, y, hx: x, hy: y, hp, mhp: hp, dmg, rng: MT[ty].rng, life, life0: life, cd: 1, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 };
  s.m.push(m); return m;
}
// 대상을 확인하는 스킬 (카드 ask): 쓸 수 없으면 null → 마나·쿨타임을 안 쓴다
function askAim(s, i, D) {
  if (ASK46.includes(D.kind)) return ask46(s, i, D);
  const p = s.p[i], foeT = foeTower(s, i);
  if (D.kind === 'rebuild') {
    if (p.brk) { const f = Math.hypot(p.fx, p.fy) || 1, g = { x: p.x + p.fx / f * D.gap, y: p.y + p.fy / f * D.gap }, far = TOWER_R + MT.M.r + 80;
      for (const T of s.t) if (T.hp > 0 && dist(g, T) < far) { let v = dirTo(T, dist(p, T) > 1 ? p : g); const x = T.x + v[0] * far; if (x < 60 || x > W - 60) v = [T.x < W / 2 ? 1 : -1, 0]; g.x = T.x + v[0] * far; g.y = T.y + v[1] * far; }   // 큰 타워에 붙으면 화면에서 가려지니 조금 떨어뜨린다
      return g; }
    const own = myTower(s, i); return own && own.hp > D.cost + 1 && dist(p, own) <= D.near ? own : null;
  }
  if (foeT && dist(p, foeT) <= D.rng + TOWER_R && !(D.kind === 'jam' && (foeT.jam > 0 || s.fo.some(F => F.k === 'jam' && F.o === i)))) return foeT;
  if (D.kind === 'jam') return null;
  const o = foeOf(s, i); if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[i]) && dist(p, o) <= D.rng) return o;
  let best = null;   // 상대 영웅이 없는 모드: 가까운 것 중 가장 튼튼한 몬스터
  if (s.mode) for (const m of s.m) if (foes(s, m.tm, i) && spot(m) && m.ty !== 'F' && dist(p, m) - gapR(m) <= D.rng && (!best || m.mhp > best.mhp)) best = m;
  return best;
}
function fireAim(s, i, rng) {   // 불기둥은 미니언 발밑부터 (옮겨 다니려면 미니언이 필요하다)
  let b = null, bd = rng; for (const m of s.m) if (foes(s, m.tm, i) && !m.summon && spot(m) && !flies(m) && dist(s.p[i], m) < bd) { bd = dist(s.p[i], m); b = m; } return b;
}
function towerHit(s, T, d, i, ev) { const r = hurtTower(s, T, d, i, ev); if (r) ev.push({ k: 'td', x: Math.round(T.x), y: Math.round(T.y), d: Math.round(r), s: 1 }); }
function growBomb(s, i, t, ev) {
  for (const F of s.fo) if (F.k === 'bomb' && F.o === i && F.tg === t && !(F.w > 0) && F.hp < SK.tnt.grow) { F.hp++; ev.push({ k: 'sx', w: 'grow', b: F.id, n: F.hp }); }
}
function landMaul(s, i, ev) {   // 망치가 땅에 닿는 순간
  const p = s.p[i], q = p.hq; if ((q.t -= DT) > 0) return; p.hq = null;
  const t = q.tg, sl = slotOf(p, 'maul'); if (p.hp <= 0 || !sl || s.over) return;
  if ((t.tower || t).hp <= 0) { p.ham = SK.maul.t; return; }   // 그새 다른 데 쓰러졌으면 망치는 그대로 든다
  growBomb(s, i, t.tower || t, ev); ev4Maul(s, i, t.tower || t, ev);
  if (t.tower) { towerHit(s, t.tower, SK.maul.tw * towerK(sl) + p.hamN, i, ev); return; }
  const d = dmg2(p, sl) + p.hamN, h0 = t.hp;
  if (!t.ty) { const j = s.p.indexOf(t); hby(s, j, i); hurtPlayer(s, j, d, ev); thorn(s, j, i, d, ev); p.aggro = 2; } else {
    hurtMinion(s, t, d * VS_MINION, i, ev);
    if (t.hp <= 0 && !t.summon) { p.hamN++; ev.push({ k: 'sx', w: 'hamUp', a: i, n: p.hamN }); }
  }
  leech(s, i, d); drink(s, i, t, h0, ev, 1); if (t.hp > 0) soFx(s, i, t, d, ev);
}
function stepField44(s, F, ev) {
  const D = F.k === 'bomb' ? SK.tnt : F.k === 'jam' ? SK.jam : F.k === 'fire' ? SK.spread : SK[fsk(F)], foeT = F.k === 'wave' || F.k === 'fire' ? foeTower(s, F.o) : null;
  if (F.tg && F.tg.hp <= 0) { F.t = 0; return; }   // 붙은 대상이 먼저 쓰러짐
  if (F.w > 0) { F.w -= DT; if (F.w <= 0 && F.k === 'jam') F.tg.jam = F.t; return; }
  F.t -= DT;
  if (F.k === 'bomb') {
    F.x = F.tg.x; F.y = F.tg.y; if (F.t > 0) return;
    ev.push({ k: 'sx', w: 'bang', b: F.id, x: Math.round(F.x), y: Math.round(F.y), n: F.hp, tw: F.dx });
    if (F.dx) towerHit(s, F.tg, (D.tw0 + D.twUp * F.hp) * F.tk, F.o, ev); else { hit(s, F.o, F.tg, F.dmg * (1 + D.up * F.hp), '', ev, { quiet: 1, skillFx: 1 }); evDrop(s, F.o, 'tnt', F.x, F.y, 80, F.dmg * (1 + D.up * F.hp)); }
  } else if (F.k === 'fire') {
    F.acc += DT;
    if (F.hp) { if (F.acc >= 1) { F.acc -= 1; if (foeT) towerHit(s, foeT, D.tw / D.twT * F.tk, F.o, ev); } return; }
    const ts = foesIn(s, F.o, F.x, F.y, F.r, 1), pay = F.acc >= D.tick; if (pay) F.acc -= D.tick;
    if (pay) for (const t of ts) if (!ghostInv(t)) hit(s, F.o, t, F.dmg * D.tick, '', ev, { quiet: 1, dot: 1, noSo: 1, skillFx: 1 });
    const dead = (F.in || []).concat(ts).find(t => t.ty && !t.summon && t.hp <= 0); F.in = ts;
    if (dead) hopFire(s, F, foeT, ev);
  } else if (F.k === 'wave') {
    F.x += F.dx * D.v * DT; F.y += F.dy * D.v * DT;
    const near = (t, r) => { const ux = t.x - F.x, uy = t.y - F.y, al = ux * F.dx + uy * F.dy; return al >= -45 - r && al <= 30 + r && Math.abs(-ux * F.dy + uy * F.dx) <= F.r + r; };
    AREA = 1;
    pmFly(s, F, ev, (x, y) => near({ x, y }, R));
    for (const t of foesIn(s, F.o, F.x, F.y, F.r + 60)) {
      if (F.hit.includes(t) || !near(t, t.ty ? MT[t.ty].r : R)) continue; F.hit.push(t); if (!t.ty && ghostInv(t)) continue;
      const free = !(t.inv > 0) && !immune(t) && !stuck(t) && t.ty !== 'B';
      hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 });
      if (free && t.hp > 0) { if (ARENA) knock(s, t, KB[fsk(F)], [F.dx, F.dy], slotOf(s.p[F.o], fsk(F))); else { t.kx = F.dx * D.kb / .2; t.ky = F.dy * D.kb / .2; t.kt = .2; } }
    }
    AREA = 0;
    if (foeT && foeT.tm !== F.o && !F.hit.includes(foeT) && near(foeT, TOWER_R)) { F.hit.push(foeT); ev.push({ k: 'sx', w: 'splash', x: Math.round(foeT.x), y: Math.round(foeT.y) }); towerHit(s, foeT, D.d * D.twK * F.tk, F.o, ev); }
  }
}
function hopFire(s, F, T, ev) {   // 미니언이 타 쓰러지면 불이 타워 쪽으로 옮겨 간다. 상대 타워가 없는 웨이브에서는 가까운 다음 몬스터에게
  const D = SK.spread; let to = null, big = 0;
  if (T && T.tm !== F.o) { const d = dist(F, T); if (d <= D.hop + TOWER_R + 60) { to = T; big = 1; } else { const a = dirTo(F, T); to = { x: F.x + a[0] * D.hop, y: F.y + a[1] * D.hop }; } }
  else { let bd = 260; for (const m of s.m) if (foes(s, m.tm, F.o) && !m.summon && spot(m) && !flies(m) && dist(m, F) < bd) { bd = dist(m, F); to = m; } }
  F.t = 0; if (!to) return;
  ev.push({ k: 'sx', w: 'hop', x: Math.round(F.x), y: Math.round(F.y), tx: Math.round(to.x), ty: Math.round(to.y), big });
  s.fo.push({ id: s.nid++, k: 'fire', o: F.o, x: to.x, y: to.y, dx: 0, dy: 0, r: F.r, t: big ? D.twT + .05 : D.dur, w: .4, hp: big, acc: 0, dmg: F.dmg, tk: F.tk });
}
function stepMini(s, m, ev) {   // 미니타워: 서서 가까운 적을 쏜다
  m.x = m.hx; m.y = m.hy; if (m.cd > 0) return;
  const o = foeOf(s, m.tm, m); let b = null, bd = m.rng;
  for (const t of s.m) if (sumFoe(s, t, m.tm) && spot(t) && t.ty !== 'F' && dist(m, t) - gapR(t) < bd) { b = t; bd = dist(m, t) - gapR(t); }
  if (!b && o.hp > 0 && !hid(o) && !(s.peace && s.peace[m.tm]) && dist(m, o) <= m.rng) b = o;
  if (!b) return;
  m.cd = MT.M.cd; m.ak ^= 1; ev.push({ k: 'sx', w: 'mini', b: m.id, a: m.tm, x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(b.x), ty: Math.round(b.y) });
  if (evThird(m)) evFar(s, m.tm, b, m.dmg / VS_MINION, ev);
  if (b.ty) hurtMinion(s, b, m.dmg, m.tm, ev); else { const j = s.p.indexOf(b); if (!luck(s, j, ev)) { hby(s, j, m.tm); hurtPlayer(s, j, m.dmg, ev); } }
}
function stepTank(s, m, ev) {   // 공성 전차: 타워로 곧장 굴러가며 부딪힌 적을 옆으로 밀치고, 타워를 들이받으면 부서진다
  const D = SK.siege, v = D.v * (m.slow > 0 ? 1 - m.slowK : 1), T = foeTower(s, m.tm); m.x += m.dx * v * DT; m.y += m.dy * v * DT;
  for (const t of foesIn(s, m.tm, m.x, m.y, MT.A.r + 6)) {
    if (m.hits.includes(t)) continue; m.hits.push(t); if (!t.ty && ghostInv(t)) continue;
    const sd = -(t.x - m.x) * m.dy + (t.y - m.y) * m.dx >= 0 ? 1 : -1, free = !(t.inv > 0) && !immune(t) && !stuck(t) && t.ty !== 'B';
    hit(s, m.tm, t, m.dmg, '', ev, { quiet: 1, skillFx: 1 }); ev.push({ k: 'sx', w: 'bump', x: Math.round(t.x), y: Math.round(t.y) });
    if (free && t.hp > 0) { t.kx = -m.dy * sd * 260; t.ky = m.dx * sd * 260; t.kt = .2; }
    if (t.ty) m.hp -= D.bump * m.mhp / D.hp;
  }
  if (m.hp <= 0) { ev.push({ k: 'sx', w: 'ram', x: Math.round(m.x), y: Math.round(m.y), dx: r2(m.dx), dy: r2(m.dy), tw: 0 }); return; }
  if (T && T.tm !== m.tm && dist(m, T) <= TOWER_R + MT.A.r + 6) { m.hp = 0; ev.push({ k: 'sx', w: 'ram', x: Math.round(m.x), y: Math.round(m.y), dx: r2(m.dx), dy: r2(m.dy), tw: 1 }); towerHit(s, T, m.tw, m.tm, ev); }
}
// ---------- 시안 46: 새 스킬 20개 ----------
// 몸 상태(p). gt 남은 문·gtT 문 시간 · rt 뿌리 · dr 북소리 · frog 개구리 · rev 거꾸로 · hv 무거운 발 · bk 등 뒤 · gi 거인 · emb 불발자국 · stN 놓은 별 수 · wrN 말뚝. 손님에게는 pack 끝 칸 하나로 간다
const S46 = ['gt', 'gtT', 'rt', 'dr', 'frog', 'rev', 'hv', 'bk', 'gi', 'emb', 'stN', 'wrN', 'ioN', 'ba', 'fa', 'vl', 'lc', 'dk', 'lz', 'lzA', 'lzL', 'lzH', 'tb', 'tbx', 'tby', 'kn', 'kf', 'kfN', 'ey', 'eyN', 'eyT', 'mq', 'mqT', 'amu', 'mf', 'mfT', 'mc1', 'mc2', 'mc3', 'mw', 'mh', 'mg', 'av'], T46 = ['mg', 'av', 'mfT', 'mc1', 'mc2', 'mc3', 'mw', 'mh', 'kf', 'eyT', 'mqT', 'amu', 'tb', 'dk', 'vl', 'gtT', 'rt', 'dr', 'frog', 'rev', 'hv', 'bk', 'gi', 'emb', 'ba', 'lc'], BUFF46 = ['kn', 'kf', 'gt', 'gtT', 'rt', 'dr', 'bk', 'emb', 'ba', 'lc'];
const ASK46 = ['vital', 'star', 'flip', 'wire', 'pass', 'rooted', 'pal', 'orb', 'fwork', 'hex', 'iorb', 'cloud', 'duel', 'morph'];
function zero46() { const o = { rtOn: 0, ebX: null, ebA: 0, jump: 0, wdT: 0 }; for (const k of S46) o[k] = 0; return o; }
const big46 = t => t.gi > 0 ? R * (t.av > 0 ? .25 : .5) : t.mf === 2 ? R * .25 : 0;   // 거인은 몸이 커서 맞기 쉽다
const hvK = p => SK.heavy.k0 + (SK.heavy.k1 - SK.heavy.k0) * (1 - p.hv / SK.heavy.t);
const spd46 = p => (p.hv > 0 && !(p.gi > 0) ? 1 - Math.min(SK.heavy.k1, Math.max(0, hvK(p))) : 1) * (p.frog > 0 ? .45 : 1) * (p.mf === 1 ? 1 + SK.leo.spd : p.mf === 3 ? 1 + (p.mg > 0 ? SK.eagle.sk[0].spd : SK.eagle.spd) : 1);
const starN = (p, id) => mine1(id) ? (p.stN || 0) / 10 | 0 : (p.stN || 0) % 10, setStar = (p, id, n) => { p.stN = mine1(id) ? (p.stN || 0) % 10 + n * 10 : (p.stN || 0) - (p.stN || 0) % 10 + n; };
const orbOn = (p, id) => ((p.ioN || 0) >> mine1(id) & 1) > 0, setOrb = (p, id, on) => { const b = 1 << mine1(id); p.ioN = on ? (p.ioN || 0) | b : (p.ioN || 0) & ~b; };
// ---------- 변신 (시안 129·130) ---------- mf 1 표범 · 2 곰 · 3 매 (mg 하늘에 떠 있는 남은 초), av 화신, mfT 남은 초, mc1~3 동물 스킬의 쿨, mw 내려치기 준비, mh 꿀 먹는 중. 원래 스킬은 잠기고(디스펠·안티·아이템은 된다) 쿨타임은 돈다
const MFID = ['', 'leo', 'bear', 'eagle'], mfD = p => p.mf > 0 ? SK[MFID[p.mf]] : null, stout = p => p.gi > 0 || p.mf === 2;   // stout: 안 밀리는 몸
const mfLock = (p, k) => p.mf > 0 && !(p.sk[k] && p.sk[k].id === MFID[p.mf]), mfKeys = p => p.mf > 0 ? [0, 1, 2, 3, 4, 5].filter(k => mfLock(p, k)).slice(0, 3) : [];   // 동물 스킬 셋이 들어갈 칸: 변신 칸을 뺀 앞의 세 칸 (스킬을 덜 배워 빈칸이어도 나온다)
function mfOff(s, i, ev) { const p = s.p[i], x = slotOf(p, MFID[p.mfO]); if (x) x.cd = Math.max(3, endCd(p, x) * Math.min(1, (s.time - p.mfA) / SK[x.id].t)); ev.push({ k: 'sx', w: 'mfOff', a: i, n: p.mfO, x: Math.round(p.x), y: Math.round(p.y) }); p.mf = p.mfO = p.mfT = p.mc1 = p.mc2 = p.mc3 = p.mw = p.mh = p.mg = p.mgO = 0; p.pcH = null; }   // 쿨타임은 풀린 때부터, 동물로 있던 만큼
const mfBase = (s, p) => ATK_DMG * buAtk(p) * (s.mode === 'arena' ? CF.arena.atk : 1) * lvScale(p.lv) * (1 + auraV(p, 'aPow'));
function mfHurt(s, i, t, d, ev) { if (t.ty) { hurtMinion(s, t, d * VS_MINION, i, ev); return 1; } const j = s.p.indexOf(t); if (luck(s, j, ev)) return 0; hby(s, j, i); hurtPlayer(s, j, d, ev); s.p[i].aggro = 2; return 1; }
const mfBig = t => !!t.ty && (stuck(t) || isBig(t) || !!t.lair || lpBig(t));   // 기절하거나 밀리지 않는 큰 몬스터
function mfJump(p, d, k, t) { p.kx = d[0] * k / t; p.ky = d[1] * k / t; p.kt = t; p.jump = 1; p.fx = d[0]; p.fy = d[1]; }
function mfCast(s, i, n, ev) {   // 동물 스킬 n번 (1~3). 쿨은 stepMove가 이미 걸었다
  const p = s.p[i], D = mfD(p).sk[n - 1], l = Math.hypot(p.fx, p.fy) || 1, sx = (w, o) => ev.push({ k: 'sx', w, a: i, x: Math.round(p.x), y: Math.round(p.y), ...o }), aim = t => t ? dirTo(p, t) : [p.fx / l, p.fy / l], gap = t => (t.ty ? MT[t.ty].r : R) + R + 6;
  if (p.mf === 1 && n === 3) { p.hide = D.t; p.mc1 = 0; sx('mfHide'); return; }   // 숨기: 덮치기가 바로 준비된다
  if (p.mf === 3 && n === 1 && p.mg > 0) { if (p.mg < SK.eagle.sk[0].t - .35) p.mg = 0; return; }   // 떠 있을 때 다시: tickMf가 내려찍는다
  p.hide = 0; p.shw = CF.lane.sight.show;
  if (p.mf === 3) {
    if (n === 1) { p.mg = p.mgO = D.t; p.kt = p.slow = p.root = 0; sx('mfFly', { t: D.t }); return; }   // 날기: 벽과 공격이 안 닿는 하늘로
    const t = foeNear(s, i, D.r), d = aim(t); p.fx = d[0]; p.fy = d[1];
    if (n === 2) { p.atk = Math.max(p.atk, D.wind + .1); p.pcH = { n: 2, at: s.time + D.wind, d }; sx('mfFan', { dx: r2(d[0]), dy: r2(d[1]) }); return; }   // 깃털: 앞으로 부채꼴
    sx('mfGust', { dx: r2(d[0]), dy: r2(d[1]) }); for (const q of s.pr) if (q.life > 0 && (q.mon || foes(s, q.o, i)) && dist(p, q) < D.r + 30 && ((q.x - p.x) * d[0] + (q.y - p.y) * d[1]) / (dist(p, q) || 1) > D.cos) { q.life = 0; ev.push({ k: 'sx', w: 'mfPuff', a: i, x: Math.round(q.x), y: Math.round(q.y) }); }
    for (const t of mfFan(s, i, D, d)) { if (!mfHurt(s, i, t, mfBase(s, p) * D.k, ev) || !(t.hp > 0) || mfBig(t) || immune(t) || t.rt > 0 || stout(t)) continue; const a = dirTo(p, t); t.dashT = 0; t.kx = a[0] * D.push / .25; t.ky = a[1] * D.push / .25; t.kt = .25; } return;   // 돌풍: 밀고, 날아오던 탄을 지운다
  }
  if (p.mf === 1 && n === 1) { const t = foeNear(s, i, D.r), d = aim(t), k = t ? Math.max(0, dist(p, t) - gap(t)) : 150; mfJump(p, d, k, .22); p.pcH = { n: 1, at: s.time + .2, t }; sx('pounce', { tx: Math.round(p.x + d[0] * k), ty: Math.round(p.y + d[1] * k) }); }   // 덮치기: 가까운 적에게 뛰어들어 꼭 크리티컬. 적이 없으면 보는 쪽으로 뛴다
  else if (p.mf === 1) { const t = foeNear(s, i, D.r); if (!t) { p.mc2 = .4; return; } const d = aim(t); p.fx = d[0]; p.fy = d[1]; sx('mfBite', { tx: Math.round(t.x), ty: Math.round(t.y) }); baseHit(s, i, t, mfBase(s, p) * D.k * (1 + D.low * (1 - Math.max(0, t.hp) / t.mhp)), ev, 0); p.atk = Math.max(p.atk, .25); }   // 물기: 약해진 적일수록 아프다
  else if (n === 1) { const t = foeNear(s, i, D.r), d = aim(t), k = t ? Math.max(0, dist(p, t) - gap(t)) : 220, T = .12 + k / 900; mfJump(p, d, k, T); p.pcH = { n: 1, at: s.time + T, d }; sx('mfRush', { t: r2(T), tx: Math.round(p.x + d[0] * k), ty: Math.round(p.y + d[1] * k) }); }   // 돌진: 닿은 자리의 적을 들이받아 밀어낸다
  else if (n === 2) { p.mw = D.wind; p.atk = Math.max(p.atk, D.wind + .3); p.pcH = { n: 2, at: s.time + D.wind }; sx('mfWind', { t: D.wind }); }   // 내려치기: 잠깐 일어섰다가 둘레를 친다
  else { p.mh = D.t + .06; p.atk = Math.max(p.atk, D.t); p.mhA = 0; sx('mfHoney'); }   // 꿀: 먹는 동안 못 때린다
}
const mfFan = (s, i, D, d) => { const p = s.p[i]; return foesIn(s, i, p.x, p.y, D.r).filter(t => { const a = dirTo(p, t); return dist(p, t) < 40 || a[0] * d[0] + a[1] * d[1] > D.cos; }); };
function tickMf(s, i, ev) {
  const p = s.p[i]; if (p.av > 0) p.av = Math.max(0, p.gi || 0); if (p.mfO && !(p.mf > 0 && p.mfT > 0)) mfOff(s, i, ev); if (!(p.mf > 0)) return;
  if (p.mh > 0) { const D = SK.bear.sk[2]; if (p.stun > 0) p.mh = 0; else { p.atk = Math.max(p.atk, .1); if ((p.mhA += DT) >= .5) { p.mhA -= .5; healP(p, p.mhp * D.k * .5 / D.t); ev.push({ k: 'sx', w: 'mfEat', a: i, x: Math.round(p.x), y: Math.round(p.y) }); } } }
  if (p.mgO) { p.atk = Math.max(p.atk, .1); if (!(p.mg > 0)) { p.mgO = 0; const D = SK.eagle.sk[0], t = foeNear(s, i, D.to), d = t ? dirTo(p, t) : [p.fx, p.fy], k = t ? Math.max(0, dist(p, t) - 30) : 0; clampP(p); mfJump(p, d, k, .16); p.pcH = { n: 1, at: s.time + .16 }; ev.push({ k: 'sx', w: 'mfDrop', a: i, x: Math.round(p.x), y: Math.round(p.y) }); } }
  const H = p.pcH; if (!H || s.time < H.at) return; p.pcH = null; if (p.stun > 0) { p.mw = 0; return; }
  if (p.mf === 3) { const D = SK.eagle.sk[H.n - 1]; if (H.n === 1) ev.push({ k: 'sx', w: 'mfDive', a: i, x: Math.round(p.x), y: Math.round(p.y) }); for (const t of H.n === 1 ? foesIn(s, i, p.x, p.y, D.r) : mfFan(s, i, D, H.d)) mfHurt(s, i, t, mfBase(s, p) * D.k, ev); return; }
  if (p.mf === 1) { const t = H.t; if (t && t.hp > 0 && dist(p, t) <= (t.ty ? MT[t.ty].r : R) + R + 50) { p.knL = s.time + .01; baseHit(s, i, t, mfBase(s, p) * SK.leo.sk[0].k, ev, 0); p.atk = Math.min(p.atk, .1); } return; }
  const D = SK.bear.sk[H.n - 1], b = mfBase(s, p) * D.k; p.mw = 0;
  ev.push({ k: 'sx', w: H.n === 1 ? 'mfBump' : 'mfSlam', a: i, x: Math.round(p.x), y: Math.round(p.y) });
  for (const t of H.n === 1 ? foesIn(s, i, p.x + H.d[0] * 45, p.y + H.d[1] * 45, D.w) : foesIn(s, i, p.x, p.y, D.r)) {
    if (!mfHurt(s, i, t, b, ev) || !(t.hp > 0) || mfBig(t) || immune(t)) continue;
    if (H.n === 2) t.stun = Math.max(t.stun || 0, D.stun); else if (!(t.rt > 0) && !stout(t)) { t.dashT = 0; t.kx = H.d[0] * D.push / .22; t.ky = H.d[1] * D.push / .22; t.kt = .22; }
  }
}
function bearHit(s, i, target, base, ev) {   // 곰: 앞발이 앞의 적을 모두 때린다
  const p = s.p[i], D = SK.bear, t0 = target.tower || target, d = dirTo(p, t0); ev.push({ k: 'sx', w: 'swipe', a: i, x: Math.round(t0.x), y: Math.round(t0.y) });
  for (const t of foesIn(s, i, p.x, p.y, D.r)) if (t !== target) { const v = dirTo(p, t); if (dist(p, t) > 30 && v[0] * d[0] + v[1] * d[1] < D.cos) continue; mfHurt(s, i, t, base, ev); }
}
const again46 = (p, id) => (p.mf > 0 && id === MFID[p.mf]) || (bid(id) === 'stars' && starN(p, id) > 0) || (id === 'wire' && p.wrN > 0) || (id === 'rooted' && p.rt > 0) || (id === 'tele' && p.tb > 0) || (bid(id) === 'iorb' && orbOn(p, id));   // 한 번 더 누르는 상태: 마나를 또 쓰지 않는다
const inWard = (s, t) => s.fo.some(F => F.k === 'ward' && !(F.w > 0) && F.t > 0 && dist(F, t) <= F.r);
function backK(a, t) { if (!a || t.ty || !(a.bk > 0)) return 1; const d = dirTo(a, t), f = Math.hypot(t.fx, t.fy) || 1; return (d[0] * t.fx + d[1] * t.fy) / f > .35 ? 1 + SK.backst.val : 1; }
function stab46(s, i) { const p = s.p[i], o = foeOf(s, i); return p.bk > 0 && o.hp > 0 && dist(p, o) <= basicRange(p) && backK(p, o) > 1; }   // 투명한 동안에도 등 뒤라면 기본 공격이 나간다
function guard46(s, i, ev, quiet) {   // 지킴 원, 세 겹 문: 막았으면 true
  const p = s.p[i];
  if (inWard(s, p)) { if (!(p.wdT > s.time)) { p.wdT = s.time + .4; ev.push({ k: 'sx', w: 'wardHit', x: Math.round(p.x), y: Math.round(p.y) }); } return true; }
  if (quiet || !(p.gt > 0)) return false;
  const al = AREA >= 1 && p.gt > 1 ? 1 : 0; p.gt = al ? 0 : p.gt - 1; if (!p.gt) p.gtT = 0; ev.push({ k: 'sx', w: 'gate', b: i, n: p.gt, al, x: Math.round(p.x), y: Math.round(p.y) }); return true;
}
const foeNear = (s, i, r, ok) => {   // 상대 영웅 먼저, 없으면 가장 가까운 적
  const p = s.p[i], o = foeOf(s, i); if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[i]) && dist(p, o) <= r + R) return o;
  let b = null, bd = r; for (const m of s.m) if (foes(s, m.tm, i) && spot(m) && m.ty !== 'F' && (!ok || ok(m))) { const d = dist(p, m) - MT[m.ty].r; if (d <= bd) { bd = d; b = m; } } return b;
};
const heroOr = (s, i, r) => {   // 상대 영웅. 상대 영웅이 없는 모드에서는 가까운 것 중 가장 튼튼한 몬스터
  const p = s.p[i], o = foeOf(s, i); if (o.hp > 0 && !hid(o) && !(s.peace && s.peace[i]) && dist(p, o) <= r) return o;
  let b = null; if (s.mode === 'wave' || s.co) for (const m of s.m) if (foes(s, m.tm, i) && spot(m) && m.ty !== 'F' && !flies(m) && dist(p, m) - gapR(m) <= r && (!b || m.mhp > b.mhp)) b = m; return b;
};
const BAD46 = ['slow', 'root', 'burn', 'psn', 'curse', 'sil', 'hv', 'rev'];
const mySum = (s, i) => s.m.filter(m => m.summon && m.tm === i && (m.own === undefined || m.own === i) && m.hp > 0 && !isMach(m));
function palOf(s, i, rng) {   // 걷던 쪽에서 가장 가까운 우리 편
  const p = s.p[i], f = Math.hypot(p.fx, p.fy) || 1; let b = null, bs = 1e9;
  const see = t => { const d = dist(p, t); if (d < 40 || d > rng) return; const a = dirTo(p, t), c = (a[0] * p.fx + a[1] * p.fy) / f, v = d * (1.6 - c); if (c > -.2 && v < bs) { bs = v; b = t; } };
  for (const m of s.m) if (same(s, m.tm, i) && m.hp > 0 && m.ty !== 'F' && !isMach(m)) see(m);
  s.p.forEach((f, j) => { if (mates(s, i, j) && f.hp > 0) see(f); });
  return b;
}
function ask46(s, i, D) {
  const p = s.p[i], here = { x: p.x + p.fx, y: p.y + p.fy };
  switch (D.kind) {
    case 'wire': { const a = p.wrN > 0 && s.fo.find(F => F.k === 'post' && F.o === i); return a && dist(a, p) < D.min ? null : here; }
    case 'flip': return foeNear(s, i, D.rng * evRi(s, i, 'flip'), m => !'TXMAB'.includes(m.ty)) || { ...here, miss: 1 };   // 헛손질도 나간다 (쿨 2초, 마나는 돌려받음)
    case 'hex': case 'cloud': return heroOr(s, i, D.rng);
    case 'duel': { const t = heroOr(s, i, D.rng); return t && (stuck(t) || t.ty === 'Y' || t.rgN > s.time || s.fo.some(F => F.k === 'duel')) ? null : t; }
    case 'pass': return BAD46.some(k => p[k] > 0) ? foeNear(s, i, D.rng) : null;
    case 'vital': return foeNear(s, i, D.rng, m => !m.summon) || foeNear(s, i, D.rng);
    case 'pal': return palOf(s, i, D.rng);
    case 'fwork': return mySum(s, i).length ? here : null;
    default: return here;   // 별 잇기·뿌리 내리기·통통 치유
  }
}
const tag46 = (s, t) => t.ty ? t.id : -(s.p.indexOf(t) + 1);   // 대상 번호: 졸개 id, 영웅은 -1·-2
function cast46(s, i, sl, D, dmg, a, target, ev) {
  const p = s.p[i], pk = pwK(p, sl.id), rk = rgK(sl), put = o => { const F = { id: s.nid++, o: i, x: p.x, y: p.y, dx: 0, dy: 0, r: 0, t: 1, w: 0, hp: 0, dmg, ...o }; s.fo.push(F); return F; }, sx = (w, o) => ev.push({ k: 'sx', w, a: i, x: Math.round(p.x), y: Math.round(p.y), ...o });
  switch (D.kind) {
    case 'star': {
      const L = s.fo.filter(F => F.k === 'star' && F.o === i && fsk(F) === sl.id), n = L.length + 1; setStar(p, sl.id, n); L.push(put({ k: 'star', t: D.life, hp: n })); for (const F of L) F.t = D.life;
      if (n < 3) { sl.cd = .35; break; }
      setStar(p, sl.id, 0); for (const F of L) F.t = 0;
      if (rk > 1) { const cx = (L[0].x + L[1].x + L[2].x) / 3, cy = (L[0].y + L[1].y + L[2].y) / 3; for (const F of L) { F.x = cx + (F.x - cx) * rk; F.y = cy + (F.y - cy) * rk; } }   // 범위 점수: 세모가 가운데에서 커진다
      put({ k: 'tri', x: L[0].x, y: L[0].y, dx: L[1].x, dy: L[1].y, r: L[2].x, hp: Math.round(L[2].y), t: D.boom }); break;
    }
    case 'flip': {
      if (target.miss) { sl.cd = D.miss; p.mp = Math.min(p.mmp, p.mp + castMana(p, sl)); sx('flipMiss', {}); break; }
      const t = target, im = immune(t) || t.inv > 0 || stout(t) || t.rt > 0 || t.ty === 'L', d = dirTo(t, p), x0 = t.x, y0 = t.y, k = dist(t, p) + D.back * (ARENA ? 1.3 : 1);
      hit(s, i, t, dmg, '', ev, { skillFx: 1 }); if (t.ty === 'L') { bossStag(s, CF.boss.stag.push, ev); break; }
      if (im) sl.cd = D.miss;   // 안티·뿌리·거인이라 못 넘겼다
      if (im || t.hp <= 0) break;
      t.kx = d[0] * k / D.air; t.ky = d[1] * k / D.air; t.kt = D.air; t.stun = Math.max(t.stun || 0, D.air + .15); if (!t.ty) t.pend = null;
      sx('flip', { b: tag46(s, t), x: Math.round(x0), y: Math.round(y0), tx: Math.round(x0 + d[0] * k), ty: Math.round(y0 + d[1] * k), t: D.air }); evLate(s, i, sl.id, { t: D.air, x: x0 + d[0] * k, y: y0 + d[1] * k, dx: -d[0], dy: -d[1], r: 70, ang: 0, d: dmg }); break;
    }
    case 'ember': p.emb = D.t * pk; p.ebX = null; p.ebA = 0; p.ebD = dmg; break;
    case 'rope': put({ k: 'hex', hp: 3, sk: sl.id, tk: pk, x: p.x + a[0] * 22, y: p.y + a[1] * 22, dx: a[0], dy: a[1], r: D.r, t: Math.max(DT, ((AIM ? AIM.n : D.rng) - 22) / D.v), ar: aimR(sl, D) }); break;   // 날아가는 올가미. 잡으면 밧줄이 된다
    case 'wire': {
      const P = s.fo.find(F => F.k === 'post' && F.o === i);
      if (!P) { p.wrN = 1; sl.cd = .35; put({ k: 'post', t: D.t }); break; }
      const L = dist(P, p), k = Math.min(1, D.len / L); p.wrN = 0; P.t = 0;
      put({ k: 'wire', x: P.x, y: P.y, dx: r2(P.x + (p.x - P.x) * k), dy: r2(P.y + (p.y - P.y) * k), r: evLay(s, i, 'wire') ? 14 : 0, t: D.t * pk, hit: new Map() }); break;
    }
    case 'pass': {
      const t = target, im = immune(t), got = BAD46.filter(k => p[k] > 0);
      if (t.ty) { if (p.slow > 0) { t.slow = Math.max(t.slow || 0, p.slow * pk); t.slowK = Math.max(t.slowK || 0, p.slowK); } if (p.root > 0 || p.sil > 0 || p.hv > 0 || p.rev > 0) { if (t.ty === 'L') bossStag(s, CF.boss.stag.push, ev); else t.stun = Math.max(t.stun || 0, pk); } if (p.burn > 0) { t.burn = p.burn * pk; t.burnD = p.burnD; t.burnBy = i; } if (p.psn > 0) Object.assign(t, { psn: p.psn * pk, psnT: p.psnT, psnD: p.psnD, psnBy: i }); }
      else for (const k of got) if (!im || k === 'slow') { t[k] = Math.max(t[k] || 0, p[k] * pk); if (k === 'slow') t.slowK = Math.max(t.slowK || 0, p.slowK); if (k === 'burn') { t.burnD = p.burnD; t.burnBy = i; } if (k === 'psn') { t.psnT = p.psnT; t.psnD = p.psnD; t.psnBy = i; } }
      if (im) immuneFx(s, t, ev, 'pass'); for (const k of got) p[k] = 0; for (const F of s.fo) if (F.k === 'rope' && F.tg === p) F.t = 0;
      sx('pass', { b: tag46(s, t), tx: Math.round(t.x), ty: Math.round(t.y) }); break;
    }
    case 'rooted': if (p.rt > 0) { p.rt = 0; break; } p.rt = D.t * pk; p.rtOn = 1; sl.cd = .4; break;
    case 'ward': put({ k: 'ward', r: D.r * rk, t: D.t * pk, w: D.wind }); break;
    case 'leech': p.lc = D.t * pk; break;
    case 'edge': p.kn = D.cnt; break;
    case 'zeal': p.kf = D.t; p.kfN = 0; break;
    case 'vital': p.mq = tag46(s, target); p.mqT = D.t; sx('vital', { b: p.mq, tx: Math.round(target.x), ty: Math.round(target.y) }); break;
    case 'gates': p.gt = D.cnt; p.gtT = D.t * pk; break;
    case 'drum': p.dr = D.t * pk; for (const f of s.p) if (mates(s, i, s.p.indexOf(f)) && f.hp > 0 && dist(p, f) <= D.r) f.dr = p.dr; for (const m of s.m) if (same(s, m.tm, i) && m.hp > 0 && !isMach(m) && dist(p, m) <= D.r) m.dr = p.dr; sx('drum', { t: r2(p.dr) }); break;
    case 'pal': {
      const t = target, d = dirTo(p, t), k = Math.max(0, dist(p, t) - (t.ty ? MT[t.ty].r : R) - R - 4), amt = D.amt * lvScale(p.lv) * (1 + LV_PW * sl.pw), bar = q => { q.bar = Math.max(q.bar || 0, amt); q.barT = Math.max(q.barT || 0, D.bt); };
      p.kx = d[0] * k / .22; p.ky = d[1] * k / .22; p.kt = .22; p.jump = 1; p.root = 0; bar(p); if (t.ty) { t.sh46 = amt; t.shT = s.time + D.bt; } else bar(t);
      sx('pal', { b: tag46(s, t), tx: Math.round(t.x), ty: Math.round(t.y) }); break;
    }
    case 'orb': healP(p, D.heal * lvScale(p.lv) * (1 + LV_PW * sl.pw)); sx('heal46', {}); put({ k: 'orb', t: 5, n: D.cnt, last: p, heal: D.heal * lvScale(p.lv) * (1 + LV_PW * sl.pw) }); break;
    case 'fwork': for (const m of mySum(s, i)) { const d = dmg * (1 + D.up / D.d * Math.max(0, m.hp / m.mhp)); m.hp = 0; ev.push({ k: 'sx', w: 'fwork', a: i, x: Math.round(m.x), y: Math.round(m.y), n: Math.round(d) }); AREA = 1; for (const t of foesIn(s, i, m.x, m.y, D.r * rk)) if (!(!t.ty && ghostInv(t))) hit(s, i, t, d, '', ev, { quiet: 1, skillFx: 1 }); AREA = 0; evDrop(s, i, 'fwork', m.x, m.y, D.r * rk, d); } break;
    case 'hex': if (D.am) { put({ k: 'hex', hp: D.ef, sk: sl.id, tk: pk, x: p.x + a[0] * 22, y: p.y + a[1] * 22, dx: a[0], dy: a[1], r: D.r, t: Math.max(DT, ((AIM ? AIM.n : D.rng) - 22) / D.v), ar: aimR(sl, D) }); break; }
      put({ k: 'hex', hp: D.ef, tg: target, t: 4, sk: sl.id, tk: pk }); break;
    case 'icetag': put({ k: 'ice', r: D.r * rk, w: D.wind, t: .1, tk: pk }); break;
    case 'backst': p.hide = D.t * pk; p.bk = p.hide + D.more; break;
    case 'giant': p.gi = D.t * pk; p.slow = 0; if (avOk(s, sl)) { p.av = p.gi; for (const k of ['stun', 'frz', 'sil', 'fear', 'curse', 'burn', 'burnAcc', 'psn', 'psnAcc', 'crs', 'iceN', 'hv', 'rev', 'frog', 'dk', 'root', 'hide']) p[k] = 0; sx('avatar', {}); } break;
    case 'morph': if (p.mf > 0) { mfOff(s, i, ev); break; } if (p.spin) { endWhirl(p, spinSl(p)); ev.push({ k: 'sx', w: 'whirlOff', a: i }); } p.gi = p.av = 0; p.pend = null; p.mf = p.mfO = D.mf; p.mfT = D.t * pk; p.mfA = s.time; p.mc1 = p.mc2 = p.mc3 = .5; sl.cd = .5; p.atk = Math.min(p.atk, .25); sx('morph', { n: D.mf }); break;
    case 'duel': put({ k: 'duel', x: (p.x + target.x) / 2, y: (p.y + target.y) / 2, r: D.r * rk, t: D.t * pk, w: D.wind, tg: target }); break;
    case 'ring': { const g = AIM || aimPoint(s, i, D.rng); put({ k: sl.id, x: g.x, y: g.y, r: D.r * rk, r0: D.r * rk, t: D.t * pk, t0: D.t * pk, w: D.wind, in: [] }); break; }
    case 'pillar': put({ k: 'pil', dx: a[0], dy: a[1], r: D.r * rk, t: D.cnt * D.gap + D.stay, w: D.wind, acc: 0, hit: [] }); break;
    case 'veil': put({ k: 'veil', r: D.r * rk, t: D.t * pk }); break;
    default: cast52(s, i, sl, D, dmg, a, target, put, sx, pk, rk); break;
  }
}
const cross46 = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
function segD(p, ax, ay, bx, by) { const x = bx - ax, y = by - ay, l = x * x + y * y || 1, k = Math.max(0, Math.min(1, ((p.x - ax) * x + (p.y - ay) * y) / l)); return Math.hypot(p.x - ax - x * k, p.y - ay - y * k); }
function inTri(F, t, r) {   // F: 세모 (x,y)(dx,dy)(r,hp)
  const a = cross46(F.x, F.y, F.dx, F.dy, t.x, t.y), b = cross46(F.dx, F.dy, F.r, F.hp, t.x, t.y), c = cross46(F.r, F.hp, F.x, F.y, t.x, t.y);
  return (a >= 0 && b >= 0 && c >= 0) || (a <= 0 && b <= 0 && c <= 0) || Math.min(segD(t, F.x, F.y, F.dx, F.dy), segD(t, F.dx, F.dy, F.r, F.hp), segD(t, F.r, F.hp, F.x, F.y)) <= r;
}
const isBig = m => 'BKLQkw'.includes(m.ty);   // 보스: 웨이브 보스·두꺼비왕·용암괴수
const rad46 = t => t.ty ? MT[t.ty].r : R + big46(t);
const allFoes = (s, i) => foesIn(s, i, W / 2, H / 2, 9999);
function stepField46(s, F, ev) {
  if (FK52.includes(F.k)) return stepField52(s, F, ev);
  const p = s.p[F.o], sx = (w, o) => ev.push({ k: 'sx', w, a: F.o, x: Math.round(F.x), y: Math.round(F.y), ...o });
  if (F.w > 0) {
    if (F.k === 'rope') { if (F.tg.hp <= 0 || p.hp <= 0) { F.t = F.w = 0; return; } F.x = F.tg.x; F.y = F.tg.y; }
    if ((F.w -= DT) > 0) return; F.w = 0;
    if (F.k === 'rope') {
      const t = F.tg; if (!t.ty && (evade(s, s.p.indexOf(t), ev) || immune(t) || inWard(s, t))) { if (immune(t)) immuneFx(s, t, ev, 'rope'); F.t = 0; sx('ropeOff', {}); return; }
      if (t.ty === 'L') bossStag(s, CF.boss.stag.push, ev); sx('rope', { b: F.dy }); if (!t.ty) t.dashT = 0;
    }
    if (F.k === 'ice') {
      const T = SK.icetag.t * F.tk; evSpot(s, F.o, 'icetag', F.x, F.y, F.r, T); sx('ice', { r: Math.round(F.r), t: T });
      for (const m of s.m) if (m.hp > 0 && !stuck(m) && m.ty !== 'F' && !isBig(m) && dist(F, m) <= F.r + MT[m.ty].r) m.ice = T;
      for (const o of foeHs(s, F.o)) if (o.hp > 0 && !ghostInv(o) && !(o.inv > 0) && dist(F, o) <= F.r + rad46(o)) { if (immune(o)) immuneFx(s, o, ev, 'icetag'); else { o.root = Math.max(o.root || 0, T); refund(s, F.o, ev); } }
    }
    return;
  }
  F.t -= DT;
  if (F.k === 'star' || F.k === 'post') {
    if (p.hp <= 0) F.t = 0;
    if (F.t <= 0) { const id = F.k === 'star' ? fsk(F) : 'wire', x = slotOf(p, id); if (F.k === 'star' ? starN(p, id) : p.wrN) { if (F.k === 'star') setStar(p, id, 0); else p.wrN = 0; if (x) x.cd = endCd(p, x); } }   // 다 못 놓고 시간이 끝남
  } else if (F.k === 'tri') {
    if (F.t > 0) return; const cx = (F.x + F.dx + F.r) / 3, cy = (F.y + F.dy + F.hp) / 3; AREA = 1;
    for (const t of allFoes(s, F.o)) if (inTri(F, t, rad46(t)) && !(!t.ty && ghostInv(t))) { hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 }); knock(s, t, KB[fsk(F)], dist({ x: cx, y: cy }, t) > 4 ? dirTo({ x: cx, y: cy }, t) : [1, 0], slotOf(p, fsk(F))); }
    AREA = 0; if (fsk(F) === 'stars') evDrop(s, F.o, 'stars', cx, cy, Math.min(CF.evo.drop.tri, Math.sqrt(Math.abs((F.dx - F.x) * (F.hp - F.y) - (F.r - F.x) * (F.dy - F.y)) / 2 / Math.PI)), F.dmg); ev.push({ k: 'sx', w: 'tri', a: F.o, x: Math.round(cx), y: Math.round(cy), q: [F.x, F.y, F.dx, F.dy, F.r, F.hp].map(Math.round) });
  } else if (F.k === 'rope') {
    const t = F.tg, D = SK.rope; F.x = t.x; F.y = t.y;
    const cut = t.hp <= 0 || p.hp <= 0 || immune(t) || dist(p, t) > D.rng + 130;
    if (!cut && (F.acc += DT) >= D.tick - 1e-6) { F.acc -= D.tick; hit(s, F.o, t, F.dmg * D.tick, '', ev, { quiet: 1, dot: 1, noSo: 1, skillFx: 1 }); }
    if (cut || F.t <= 1e-6) { F.t = 0; if (!t.ty) t.root = 0; p.root = 0; sx('ropeOff', {}); return; }
    p.root = Math.max(p.root || 0, DT * 3); if (t.ty) { if (t.ty !== 'L') t.stun = Math.max(t.stun || 0, DT * 3); } else t.root = Math.max(t.root || 0, DT * 3);
  } else if (F.k === 'wire') {
    const D = SK.wire;
    for (const t of allFoes(s, F.o)) { if (segD(t, F.x, F.y, F.dx, F.dy) > rad46(t) + (evLay(s, F.o, 'wire') ? 16 : 4) || flies(t) || F.hit.get(t) > s.time || (!t.ty && (ghostInv(t) || t.inv > 0))) continue; F.hit.set(t, s.time + D.every);
      hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 }); if (t.hp > 0 && t.ty !== 'L') { if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, D.slowK); t.slow = Math.max(t.slow || 0, D.slow); } ev.push({ k: 'sx', w: 'cut', x: Math.round(t.x), y: Math.round(t.y), dx: r2(F.dx - F.x), dy: r2(F.dy - F.y) }); }
  } else if (F.k === 'orb') {
    const D = SK.orb;
    if (!F.tg || F.tg.hp <= 0) {   // 다음 자리: 방금 온 곳이 아닌 가장 가까운 우리 편이나 적. 번갈아 가는 쪽을 먼저
      let b = null, bd = 1e9; const see = (t, foe) => { if (t === F.last || t.hp <= 0) return; const d = dist(F, t); if (d > D.jump) return; const v = d + (F.foe === foe ? 300 : 0); if (v < bd) { bd = v; b = t; F.nf = foe; } };
      for (const t of foesIn(s, F.o, F.x, F.y, D.jump)) if (t.ty !== 'F' && !hid(t)) see(t, 1); for (const m of s.m) if (same(s, m.tm, F.o) && !isMach(m)) see(m, 0); see(p, 0); for (const f of s.p) if (mates(s, F.o, s.p.indexOf(f))) see(f, 0);
      if (!b) { F.t = 0; return; } F.tg = b;
    }
    const t = F.tg, d = dist(F, t), a = dirTo(F, t), k = Math.min(d, D.v * DT); F.x += a[0] * k; F.y += a[1] * k; if (d - k > 6) return;
    if (F.nf) { if (!(!t.ty && (ghostInv(t) || evade(s, s.p.indexOf(t), ev)))) hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 }); } else if (t.ty) t.hp = Math.min(t.mhp, t.hp + F.heal); else healP(t, F.heal);
    sx(F.nf ? 'orbHit' : 'heal46', {}); F.foe = F.nf; F.last = t; F.tg = null; if (--F.n <= 0) F.t = 0;
  } else if (F.k === 'hex') {
    if (SK[F.sk].am) return stepThrow(s, F, ev);
    const t = F.tg, D = SK[F.sk]; if (t.hp <= 0 || slip(s, F, t, D.v, ev)) { F.t = 0; return; }
    const d = dist(F, t), a = dirTo(F, t), k = Math.min(d, D.v * DT); F.x += a[0] * k; F.y += a[1] * k; if (d - k > rad46(t) * .6) return;
    if (!t.ty) {
      const j = s.p.indexOf(t); if (evade(s, j, ev)) { F.t = 0; return; }
      if (t.refl > 0 && !F.rf) { F.rf = 1; F.o = j; F.tg = p; F.t = 4; ev.push({ k: 'blk', b: j, rf: 1 }); return; }
      if (immune(t)) { immuneFx(s, t, ev, F.sk); F.t = 0; return; }
      if (inWard(s, t)) { F.t = 0; return; }
    }
    hexLand(s, F, t, ev);
  }
}
function hexLand(s, F, t, ev) {
  const D = SK[F.sk], sx = (w, o) => ev.push({ k: 'sx', w, a: F.o, x: Math.round(F.x), y: Math.round(F.y), ...o }); {
    F.t = 0; if (D.d) hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 }); else fuHit(s, F.o, t); if (t.hp <= 0) return; if (!t.ty) refund(s, F.o, ev); const T = D.t * F.tk;
    if (t.ty === 'L') bossStag(s, CF.boss.stag.push, ev);
    else if (t.ty) { evBnd(s, F.o, F.sk, t, T); if (D.ef === 2) { t.slow = Math.max(t.slow || 0, T); t.slowK = Math.max(t.slowK || 0, .45); } else t.stun = Math.max(t.stun || 0, T); }
    else if (D.ef === 0) { t.frog = T; t.sil = Math.max(t.sil || 0, T); t.pend = null; } else if (D.ef === 1) t.rev = T; else t.hv = Math.min(SK.heavy.t, T);
    sx('hex', { b: tag46(s, t), n: D.ef, t: r2(T) });
  }
}
function stepThrow(s, F, ev) {   // 던진 쇠고랑·올가미: 처음 닿은 적 하나, 못 닿으면 원 안의 하나. 구르기로 피할 수 있다
  const p = s.p[F.o], D = SK[F.sk], id = F.sk; F.x += F.dx * D.v * DT; F.y += F.dy * D.v * DT; if (p.hp <= 0) { F.t = 0; return; }
  const g = { x: F.x, y: F.y, vx: F.dx * D.v, vy: F.dy * D.v, r: F.r, o: F.o, sk: id }; if (wallStop(s, g, ev)) { F.t = 0; aimEnd(F.o, id, F.x, F.y, 0, ev); return; }
  let t = null; for (const q of foesIn(s, F.o, F.x, F.y, F.r).filter(q => q.ty !== 'F').sort((a, b) => dist(F, a) - dist(F, b))) {
    if (!q.ty) { const j = s.p.indexOf(q); if (evade(s, j, ev)) continue; if (q.refl > 0 && !F.rf) { F.rf = 1; F.o = j; F.dx = -F.dx; F.dy = -F.dy; F.t = Math.max(F.t, .8); ev.push({ k: 'blk', b: j, rf: 1 }); return; } }
    t = q; break;
  }
  if (!t && F.t > 1e-6) return;
  aimEnd(F.o, id, F.x, F.y, t ? 0 : F.ar, ev); if (!t) t = grabIn(s, F.o, F.x, F.y, F.ar); F.t = 0; if (!t) return;
  if (!t.ty && immune(t)) { immuneFx(s, t, ev, id); return; }
  if (!t.ty && inWard(s, t)) return;
  if (id !== 'rope') return hexLand(s, F, t, ev);
  if (!t.ty) refund(s, F.o, ev); else evBnd(s, F.o, 'rope', t, D.t * F.tk);
  s.fo.push({ id: s.nid++, o: F.o, k: 'rope', tg: t, x: t.x, y: t.y, dx: 0, dy: tag46(s, t), r: 0, hp: 0, dmg: F.dmg, w: DT / 2, t: D.t * F.tk, acc: 0 });
}
function finish46(s, z, t, ev) { const x = slotOf(s.p[z.o], 'finish'), k = t.hp <= 0; if (k && x) x.cd = .15; ev.push({ k: 'sx', w: 'fin46', a: z.o, x: Math.round(t.x), y: Math.round(t.y), n: k ? 1 : 0 }); }
function giant46(s, i, target, base, ev) {   // 거인의 기본 공격은 둘레까지 닿는다
  const t0 = target.tower || target; ev.push({ k: 'sx', w: 'stomp', a: i, x: Math.round(t0.x), y: Math.round(t0.y) });
  for (const t of foesIn(s, i, t0.x, t0.y, SK.giant.r)) if (t !== target) { if (t.ty) hurtMinion(s, t, base * SK.giant.k * VS_MINION, i, ev); else { const j = s.p.indexOf(t); hby(s, j, i); hurtPlayer(s, j, base * SK.giant.k, ev); s.p[i].aggro = 2; } }
}
const avOk = (s, sl) => evStage(s, sl) > 1, AVNO = ['roll', 'blink2', 'sprint', 'ghost', 'backst', 'veil', 'hide'], avLock = (p, k) => p.av > 0 && !!p.sk[k] && AVNO.includes(bid(p.sk[k].id));   // 화신은 구르기와 숨기를 못 쓴다
function own46(s, i, ev) {   // 영웅마다 매 칸
  const p = s.p[i]; if (p.hp <= 0) { if (p.rtOn) { const x = slotOf(p, 'rooted'); if (x) x.cd = endCd(p, x); } if (p.mfO) mfOff(s, i, ev); Object.assign(p, zero46()); }
  if (!(p.gtT > 0)) p.gt = 0; tickCr(s, i, ev); tickMf(s, i, ev);
  if (p.stN) for (const m of [0, 1]) if (!s.fo.some(F => F.k === 'star' && F.o === i && mine1(fsk(F)) === m)) p.stN = m ? p.stN % 10 : p.stN - p.stN % 10;
  if (p.wrN && !s.fo.some(F => F.k === 'post' && F.o === i)) p.wrN = 0;
  if (p.rtOn) { if (p.rt > 0) { p.kt = 0; healP(p, p.mhp * SK.rooted.heal * DT); } else { p.rtOn = 0; const x = slotOf(p, 'rooted'); if (x) x.cd = endCd(p, x); } }
  const D = SK.ember;
  if (p.emb > 0 && (!p.ebX || Math.hypot(p.x - p.ebX[0], p.y - p.ebX[1]) >= D.step)) { p.ebX = [p.x, p.y]; s.fo.push({ id: s.nid++, k: 'ember', o: i, x: p.x, y: p.y, dx: 0, dy: 0, n: p.ebN = (p.ebN || 0) + 1, r: D.r * evLw(s, i, 'ember'), t: D.life, w: 0, hp: 0, dmg: p.ebD }); }
  if (s.fo.some(F => F.k === 'ember' && F.o === i) && (p.ebA += DT) >= D.tick) {   // 겹친 불도 한 번만 탄다
    p.ebA -= D.tick; const L = s.fo.filter(F => F.k === 'ember' && F.o === i), done = new Set();
    for (const F of L) for (const t of foesIn(s, i, F.x, F.y, F.r, 1)) if (!done.has(t) && !(!t.ty && ghostInv(t))) { done.add(t); hit(s, i, t, F.dmg * D.tick, '', ev, { quiet: 1, dot: 1, noSo: 1, skillFx: 1 }); }
  }
}
// 북소리로 빨라진 졸개, 얼음땡에 걸린 졸개: 걸음만 고친다 (공격은 그대로)
function pre46(s) { for (const m of s.m) if (m.dr > 0 || m.ice > 0) { m.x46 = m.x; m.y46 = m.y; } }
function post46(s, end) {
  for (const m of s.m) {
    if (!(m.dr > 0 || m.ice > 0) || m.x46 === undefined) continue;
    if (!(m.kt > 0)) { if (m.ice > 0) { m.x = m.x46; m.y = m.y46; } else if (!stuck(m)) { m.x += (m.x - m.x46) * SK.drum.val; m.y += (m.y - m.y46) * SK.drum.val; } }
    if (end) { if (m.dr > 0) { m.dr -= DT; m.cd -= DT * SK.drum.val; } if (m.ice > 0) m.ice -= DT; }
  }
}
function threat46(s, i, p) {
  for (const F of s.fo || []) {
    if (!foes(s, F.o, i)) continue;
    if (F.k === 'ember' && dist(F, p) <= F.r + R) return dirTo(F, p);
    if (F.k === 'tri' && inTri(F, p, R)) return dirTo({ x: (F.x + F.dx + F.r) / 3 + .1, y: (F.y + F.dy + F.hp) / 3 }, p);
    if ((F.k === 'ice' || F.k === 'cage') && F.w > 0 && dist(F, p) <= F.r + R) return dist(F, p) > 1 ? dirTo(F, p) : [1, 0];
    if (F.k === 'pil') { const ux = p.x - F.x, uy = p.y - F.y, al = ux * F.dx + uy * F.dy, pp = -ux * F.dy + uy * F.dx; if (al > F.hp * SK[fsk(F)].step && al < SK[fsk(F)].len + R && Math.abs(pp) < F.r + R) return pp >= 0 ? [-F.dy, F.dx] : [F.dy, -F.dx]; }
    if (F.k === 'cloud' && dist(F, p) <= F.r + R + 20) return dirTo(F, p);
    if (F.k === 'net' || F.k === 'farr' || F.k === 'iorb') { const ux = p.x - F.x, uy = p.y - F.y, al = ux * F.dx + uy * F.dy, pp = -ux * F.dy + uy * F.dx; if (al > -20 && al < SK[fsk(F)].v * 78 / SPEED && Math.abs(pp) <= F.r + R + 4) { const sd = pp >= 0 ? 1 : -1; return [-F.dy * sd, F.dx * sd]; } }
  }
  return null;
}
function mfBot(s, i, inp) {   // 봇: 동물 스킬 고르기
  const p = s.p[i], K = mfKeys(p), D = mfD(p).sk, hurt = p.hp / p.mhp; inp.sk = undefined; if (p.stun > 0 || Math.random() > .25) return inp;
  const t = foeNear(s, i, Math.max(250, D[0].r)), d = t ? dist(p, t) - (t.ty ? MT[t.ty].r : R) : 1e9;
  if (p.mf === 1) { if (!(p.mc2 > 0) && d <= D[1].r && (t.hp < t.mhp * .75 || hurt < .5)) inp.sk = K[1]; else if (!(p.mc1 > 0) && t && d > 50) inp.sk = K[0]; else if (!(p.mc3 > 0) && t && (hurt < .45 || p.mc1 > 2 && d > 90)) inp.sk = K[2]; }
  else if (p.mf === 3) { if (p.mg > 0) { if (t && d < SK.eagle.sk[0].to && Math.random() < .3 + hurt * .5) inp.sk = K[0]; } else if (!(p.mc3 > 0) && d < 90) inp.sk = K[2]; else if (!(p.mc2 > 0) && t && d < SK.eagle.sk[1].r - 15) inp.sk = K[1]; else if (!(p.mc1 > 0) && t && (hurt < .5 || d < 150)) inp.sk = K[0]; }
  else if (!(p.mc3 > 0) && hurt < .6 && (d > 120 || hurt < .4)) inp.sk = K[2]; else if (!(p.mc2 > 0) && d < 95) inp.sk = K[1]; else if (!(p.mc1 > 0) && t && d > 70) inp.sk = K[0];
  return inp;
}
function bot46(s, i, inp) { return s.p[i].mf > 0 ? mfBot(s, i, inp) : bot460(s, i, inp); }
function bot460(s, i, inp) {   // 봇: 때에 맞게 쓴다 (나머지는 하던 대로 아무 때나)
  const p = s.p[i], o = foeOf(s, i), d = o.hp > 0 ? dist(p, o) : 1e9, near = d < 260 || s.m.some(m => foes(s, m.tm, i) && m.hp > 0 && dist(p, m) < 200), hurt = p.hp / p.mhp; if (p.stun > 0 || p.lock > 0) return inp;
  p.sk.forEach((x, k) => {
    let go;
    switch (bid(x.id)) {
      case 'stars': go = starN(p, x.id) > 0 ? .06 : near ? .03 : 0; break;
      case 'wire': go = p.wrN > 0 ? .05 : near ? .02 : 0; break;
      case 'recoil': go = d < 230 ? .06 : 0; break;
      case 'fstar': go = d > 150 && d < 470 ? .05 : 0; break;
      case 'iorb': { const F = orbOn(p, x.id) && s.fo.find(F => F.k === 'iorb' && F.o === i && fsk(F) === x.id); go = F ? (hurt < .5 ? .05 : 0) : near ? .03 : 0; break; }
      case 'cloud': go = d < 320 ? .05 : 0; break;
      case 'ball': go = near ? .04 : 0; break;
      case 'black': go = s.m.some(m => foes(s, m.tm, i) && m.hp > 0 && m.hp < m.mhp * .6 && dist(p, m) < 260) ? .08 : 0; break;
      case 'finish': go = foesIn(s, i, p.x, p.y, 110).some(t => t.hp <= t.mhp * .3) ? .15 : 0; break;
      case 'flip': go = foeNear(s, i, SK.flip.rng, m => !'TXMAB'.includes(m.ty)) ? .06 : 0; break;
      case 'pass': go = BAD46.some(q => p[q] > 0) ? .1 : 0; break;
      case 'rooted': go = p.rt > 0 ? hurt > .95 ? .1 : 0 : hurt < .5 && near ? .04 : 0; break;
      case 'ward': go = hurt < .45 && near ? .06 : 0; break;
      case 'pillar': go = d < 300 ? .06 : near ? .02 : 0; break;
      case 'duel': go = d < 220 && hurt > .4 ? .04 : 0; break;
      case 'cage': go = d < 300 ? .05 : 0; break;
      case 'mire': go = near ? .04 : 0; break;
      case 'bare': go = d < 170 && hurt < .6 ? .04 : 0; break;
      case 'veil': go = hurt < .6 && near ? .05 : 0; break;
      case 'spirit': go = s.m.some(m => m.ty === 'H' && m.tm === i && m.hp > 0) ? 0 : hurt < .8 && near || p.mp < p.mmp * .55 && near || s.p.some((q, j) => mates(s, i, j) && q.hp > 0 && q.hp < q.mhp * .65 && dist(p, q) < 200) ? .08 : 0; break;
      case 'drain': go = hurt < .75 && near ? .06 : 0; break;
      case 'edge': case 'zeal': case 'vital': go = !(p.kn > 0 && x.id === 'edge') && (o.hp > 0 && d <= basicRange(p) + 20 || foesIn(s, i, p.x, p.y, basicRange(p)).length) ? .12 : 0; break;
      case 'gates': case 'giant': go = near ? .03 : 0; break;
      case 'leo': go = p.mf > 0 ? 0 : d < 230 || foesIn(s, i, p.x, p.y, 170).length ? hurt > .35 ? .1 : 0 : 0; break;
      case 'eagle': go = p.mf > 0 ? 0 : d < 260 || foesIn(s, i, p.x, p.y, 210).length ? .08 : 0; break;
      case 'bear': go = p.mf > 0 ? 0 : d < 200 || foesIn(s, i, p.x, p.y, 130).length ? .08 : 0; break;
      case 'ember': case 'icetag': go = d < 220 ? .04 : 0; break;
      case 'rope': go = d < 240 && hurt > .4 ? .04 : 0; break;
      case 'backst': go = d < 480 && d > 120 ? .04 : 0; break;
      case 'drum': go = s.m.filter(m => same(s, m.tm, i) && m.hp > 0 && dist(p, m) < 260).length > 1 && near ? .03 : 0; break;
    }
    if (go === undefined) return;
    if (!go) { if (inp.sk === k) delete inp.sk; } else if (inp.sk === undefined && x.cd <= 0 && p.mp >= castMana(p, x) && Math.random() < go) inp.sk = k;
  });
  return inp;
}
// ---------- 시안 52: 먼 거리 스킬 6개 (카드 far) ----------
// 땅에 놓이는 것(s.fo): net 그물 · farr 먼 별 화살(acc 날아간 거리) · iorb 환영 구슬 · cloud 먹구름(tg 쫓는 대상) · ball 풍선(fz 이어 터질 시간). 몸 상태: ioN 구슬이 나는 중 · ba 검은 화살 남은 시간
const faceDir = p => { const f = Math.hypot(p.fx, p.fy) || 1; return [p.fx / f, p.fy / f]; };
function cast52(s, i, sl, D, dmg, a, target, put, sx, pk, rk) {
  const p = s.p[i], [ax, ay] = a, fly = { x: p.x + ax * 22, y: p.y + ay * 22, dx: ax, dy: ay, t: AIM ? Math.max(DT, (AIM.n - 22) / D.v) : D.rng / D.v, ar: aimR(sl, D), am: AIM ? D.am : '' };
  switch (D.kind) {
    case 'net': put({ k: 'net', ...fly, r: D.r }); p.kx = -ax * D.back / .22; p.ky = -ay * D.back / .22; p.kt = .22; p.jump = 1; p.root = 0; sx('recoil', { dx: r2(ax), dy: r2(ay) }); break;
    case 'farr': put({ k: 'farr', ...fly, r: D.r * rk, w: D.wind, acc: 0 }); break;
    case 'iorb': {
      const F = orbOn(p, sl.id) && s.fo.find(F => F.k === 'iorb' && F.o === i && fsk(F) === sl.id);
      if (F) { F.t = 0; setOrb(p, sl.id, 0); sx('blink52', { tx: Math.round(F.x), ty: Math.round(F.y) }); p.x = F.x; p.y = F.y; p.kt = 0; p.tp = (p.tp || 0) + 1; clampP(p); break; }
      setOrb(p, sl.id, 1); sl.cd = .25; put({ k: 'iorb', ...fly, r: D.r, hit: [] }); break;
    }
    case 'cloud': { const d = dirTo(p, target), k = Math.min(dist(p, target), 60); put({ k: 'cloud', x: p.x + d[0] * k, y: p.y + d[1] * k, r: D.r * evLw(s, i, sl.id), t: D.t * pk, tg: target, acc: 0 }); break; }
    case 'ball': {
      const own = s.fo.filter(F => F.k === 'ball' && F.o === i && F.t > 0 && fsk(F) === sl.id); if (own.length >= D.max) own[0].t = 0;
      const T = foeTower(s, i), foeT = T && T.tm !== i && dist(p, T) <= D.rng + TOWER_R ? T : null, o = aimPoint(s, i, D.rng), hero = foeOf(s, i), sees = hero.hp > 0 && !hid(hero) && dist(p, hero) <= D.rng;
      let g = o; if (!AIM && foeT && !sees) { const d = dirTo(foeT, p); g = { x: foeT.x + d[0] * (TOWER_R + 14), y: foeT.y + d[1] * (TOWER_R + 14) }; }
      const d = dirTo(p, g), k = AIM ? dist(p, g) : Math.min(D.rng, Math.max(20, dist(p, g) - (g === o ? 36 : 0))); g = { x: p.x + d[0] * k, y: p.y + d[1] * k };
      for (const F of own) if (F.t > 0 && dist(F, g) < 34) { g.x += (n => n[0] * 40)(dirTo(F, dist(F, g) > 1 ? g : p)); g.y += (n => n[1] * 40)(dirTo(F, dist(F, g) > 1 ? g : p)); }   // 겹치지 않게
      put({ k: 'ball', x: g.x, y: g.y, dx: Math.round(p.x), dy: Math.round(p.y), r: D.r * rk, t: D.t, w: D.arm, hp: 1, tk: towerK(sl) }); break;
    }
    case 'black': p.ba = D.t * pk; p.baN = 0; break;
  }
}
// 날아가는 것이 영웅에게 닿았을 때: 0 지나감 · 1 맞음 · 2 막힘 · 3 거울에 되돌아감
function touch52(s, F, t, id, ev) {
  if (t.ty) return 1; const j = s.p.indexOf(t); if (evade(s, j, ev)) return 0;
  if (t.refl > 0 && F.k !== 'iorb') { F.o = j; F.dx = -F.dx; F.dy = -F.dy; F.t = Math.max(F.t, .8); ev.push({ k: 'blk', b: j, rf: 1 }); return 3; }
  if (immune(t)) { immuneFx(s, t, ev, id); return 2; }
  return inWard(s, t) ? 2 : 1;
}
function stepField52(s, F, ev) {
  const p = s.p[F.o], sx = (w, o) => ev.push({ k: 'sx', w, a: F.o, x: Math.round(F.x), y: Math.round(F.y), ...o });
  if (F.k === 'ball') return stepBall(s, F, ev);
  if (F.w > 0) { if (p.hp <= 0 || p.stun > 0) { F.t = F.w = 0; return; } F.w -= DT; F.x = p.x + F.dx * 22; F.y = p.y + F.dy * 22; return; }
  F.t -= DT;
  if (F.k === 'cloud') {
    const D = SK[fsk(F)]; if (F.tg && (F.tg.hp <= 0 || F.tg.hide > 0)) F.tg = null;
    if (!F.tg) F.tg = foesIn(s, F.o, F.x, F.y, 200).filter(t => t.ty !== 'F' && !hid(t)).sort((a, b) => dist(F, a) - dist(F, b))[0] || null;
    if (F.tg) { const d = dist(F, F.tg), a = dirTo(F, F.tg), k = Math.min(d, D.v * DT); F.x += a[0] * k; F.y += a[1] * k; }
    if ((F.acc += DT) < D.tick - 1e-6) return; F.acc -= D.tick; AREA = 1;
    for (const t of foesIn(s, F.o, F.x, F.y, F.r)) { if (!t.ty && (ghostInv(t) || t.inv > 0)) continue; hit(s, F.o, t, F.dmg * D.tick, '', ev, { quiet: 1, dot: 1, noSo: 1, skillFx: 1 }); if (t.hp > 0 && t.ty !== 'L') { if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, D.slowK); t.slow = Math.max(t.slow || 0, D.tick + .1); } }
    AREA = 0; return;
  }
  const id = fsk(F), D = SK[id];
  F.x += F.dx * D.v * DT; F.y += F.dy * D.v * DT; if (F.k === 'farr') F.acc += D.v * DT;
  const orbEnd = () => { setOrb(p, id, 0); const x = slotOf(p, id); if (x) x.cd = endCd(p, x); };
  const g = { x: F.x, y: F.y, vx: F.dx * D.v, vy: F.dy * D.v, r: F.r, o: F.o, sk: 'far' }; if (wallStop(s, g, ev)) F.t = 0;
  if (F.k === 'iorb' && (p.hp <= 0 || F.t <= 0)) { if (F.am && orbOn(p, id) && p.hp > 0 && !g.stop && g.life !== 0) boom52(s, F, CF.aim.end, null, ev); F.t = 0; if (orbOn(p, id)) orbEnd(); sx('orbOff', {}); return; }
  if (F.t <= 0) { if (F.am && g.life !== 0) boom52(s, F, 1, null, ev); return; }   // 고른 자리에 닿음
  for (const t of foesIn(s, F.o, F.x, F.y, F.r).filter(t => t.ty !== 'F').sort((a, b) => dist(F, a) - dist(F, b))) {
    if (F.k === 'iorb') { if (F.hit.includes(t)) continue; F.hit.push(t); if (touch52(s, F, t, id, ev) === 1) { hit(s, F.o, t, F.dmg * (F.am ? CF.aim.path : 1), '', ev, { quiet: 1, skillFx: 1 }); sx('orbHit52', {}); } continue; }
    const w = touch52(s, F, t, id, ev); if (!w) continue; if (w === 3) return; F.t = 0; if (F.am) return boom52(s, F, 1, t, ev); if (w === 2) return;
    land52(s, F, t, 1, ev); return;
  }
}
function boom52(s, F, k, first, ev) {   // 원 크기로 펼쳐진다
  const id = fsk(F); aimEnd(F.o, id, F.x, F.y, F.ar, ev); AREA = 1;
  for (const t of foesIn(s, F.o, F.x, F.y, F.ar)) {
    if (t.ty === 'F') continue; if (!t.ty) { if (t !== first && evade(s, s.p.indexOf(t), ev)) continue; if (immune(t)) { immuneFx(s, t, ev, id); continue; } if (inWard(s, t)) continue; }
    land52(s, F, t, k, ev);
  }
  AREA = 0;
}
function land52(s, F, t, k, ev) {
  const p = s.p[F.o], D = SK[fsk(F)], sx = (w, o) => ev.push({ k: 'sx', w, a: F.o, x: Math.round(F.x), y: Math.round(F.y), ...o }); {
    if (F.k === 'iorb') { hit(s, F.o, t, F.dmg * k, '', ev, { quiet: 1, skillFx: 1 }); return; }
    hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 }); const L = t.ty === 'L', T = F.k === 'farr' ? D.s0 + (D.s1 - D.s0) * Math.min(1, F.acc / D.rng) : D.slow;
    if (t.hp > 0) { if (L) bossStag(s, CF.boss.stag.push, ev); else if (F.k === 'farr') { t.stun = Math.max(t.stun || 0, T); knock(s, t, KB.fstar, [F.dx, F.dy], slotOf(p, 'fstar')); } else { if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, D.slowK); t.slow = Math.max(t.slow || 0, D.slow); } }
    sx(F.k === 'farr' ? 'starHit' : 'netHit', { b: tag46(s, t), t: r2(T), x: Math.round(t.x), y: Math.round(t.y) }); return;
  }
}
function stepBall(s, F, ev) {
  if (F.fz > 0) { F.fz -= DT; if (F.fz <= 0) popBall(s, F, ev); return; }
  if (F.w > 0) { F.w -= DT; return; }
  F.t -= DT; if (F.t <= 0) { ev.push({ k: 'sx', w: 'ballOff', x: Math.round(F.x), y: Math.round(F.y) }); return; }
  const near = (q, r) => dist(q, F) <= r + 16, o = foeOf(s, F.o, F), off = () => { F.t = 0; ev.push({ k: 'sx', w: 'ballOff', x: Math.round(F.x), y: Math.round(F.y) }); };
  for (const q of s.pr.concat(s.cpr)) if (q.life > 0 && q.sk !== 'dispel' && !q.target && near(q, q.r || 8)) { if (q.o === F.o) return popBall(s, F, ev); if (foes(s, q.o, F.o)) return off(); }
  for (const q of s.fo) if ((q.k === 'net' || q.k === 'farr' || q.k === 'iorb') && q.t > 0 && !(q.w > 0) && near(q, q.r)) { if (q.o === F.o) return popBall(s, F, ev); if (foes(s, q.o, F.o)) return off(); }
  if (o.hp > 0 && !ghostInv(o) && dist(o, F) < R + 2) { F.acc = (F.acc || 0) + DT; if (F.acc > .5) return off(); } else F.acc = 0;   // 상대가 밟고 0.5초 서 있으면 사라진다
}
function popBall(s, F, ev) {
  if (!(F.t > 0)) return; F.t = 0; const id = fsk(F), D = SK[id], T = foeTower(s, F.o); ev.push({ k: 'sx', w: 'pop52', a: F.o, x: Math.round(F.x), y: Math.round(F.y), r: Math.round(F.r) });
  AREA = 1; SRC = id; for (const t of foesIn(s, F.o, F.x, F.y, F.r)) if (!(!t.ty && ghostInv(t))) { hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 }); if (t.hp > 0) knock(s, t, KB[id], dirTo(F, t), slotOf(s.p[F.o], id)); } AREA = 0; if (id === 'ball') evDrop(s, F.o, id, F.x, F.y, F.r, F.dmg);
  if (T && T.tm !== F.o && dist(T, F) <= F.r + TOWER_R) towerHit(s, T, D.tw * F.tk, F.o, ev);
  for (const G of s.fo) if (G !== F && G.k === 'ball' && G.o === F.o && G.t > 0 && !(G.fz > 0) && dist(G, F) <= D.link) G.fz = .14;
}
// 기본 공격으로 풍선을 쏠 때: 이어 터질 풍선 곁에 적(이나 적 타워)이 있을 때만
function ballAim(s, i) {
  if (!s.fo.length) return null; const p = s.p[i], L = s.fo.filter(F => F.k === 'ball' && F.o === i && F.t > 0 && !(F.w > 0) && !(F.fz > 0) && !F.sh); if (!L.length) return null;
  const T = foeTower(s, i), good = F => foesIn(s, i, F.x, F.y, F.r).some(t => t.ty !== 'F') || (T && T.tm !== i && dist(T, F) <= F.r + TOWER_R);
  for (const F of L) if (dist(p, F) <= (isMy(fsk(F)) ? SK[fsk(F)].rng + 20 : basicRange(p))) { const seen = new Set([F]), q = [F]; while (q.length) { const G = q.pop(); if (good(G)) return F; for (const N of L) if (!seen.has(N) && dist(N, G) <= SK.ball.link) { seen.add(N); q.push(N); } } }
  return null;
}
function shootBall(s, i, F, ev) {
  const p = s.p[i], k = basicShotKind(p), t = { ball: 1, F, x: F.x, y: F.y, hp: 1 }; p.hide = 0; p.atk = buCd(p) / (1 + auraV(p, 'aAtk')); F.sh = 1;
  ev.push({ k: 'sw', a: i, tx: Math.round(F.x), ty: Math.round(F.y), autoKind: k }); if (k) fireBasicShot(s, i, t, 0, k); else popBall(s, F, ev);
}
function raise52(s, i, m, ev) {   // 검은 화살: 쓰러진 졸개가 내 해골로
  const p = s.p[i], D = SK.black; if (m.summon || isBig(m) || m.ty === 'F' || (p.baN || 0) >= D.max || p.hp <= 0) return; p.baN = (p.baN || 0) + 1;
  const own = mySum(s, i); if (own.length >= SUM_MAX) own[0].hp = 0; const sl = slotOf(p, 'black') || { pw: 0 }, k = lvScale(p.lv) * (1 + LV_PW * sl.pw);
  s.m.push({ id: s.nid++, tm: i, ty: 'S', summon: 1, syn: 0, x: m.x, y: m.y, hp: D.hp * k, mhp: D.hp * k, dmg: D.dmg * k, kl: 1, rng: MT.S.rng, life: D.life, life0: D.life, cd: .6, own: i, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
  evSum(s, sl, s.m.slice(-1), p.baN > 1);   // 첫 해골만 대장
  ev.push({ k: 'sx', w: 'raise', a: i, x: Math.round(m.x), y: Math.round(m.y) });
}
// 봇: 타워 스킬은 쓸 자리에서만 쓴다 (연습 봇·봇 시험이 같이 쓴다)
function botTower(s, i, inp) {
  const p = s.p[i]; if (s.mode === 'arena' || p.stun > 0 || p.lock > 0) return inp;
  const T = foeTower(s, i), d = T ? dist(p, T) : 1e9, own = myTower(s, i);
  const esc = !!T && s.m.some(m => same(s, m.tm, i) && m.hp > 0 && m.ty !== 'A' && dist(m, T) <= TW_ESCORT);
  p.sk.forEach((x, k) => {
    const D = SK[x.id]; let go;   // 없음: 하던 대로 · 0: 지금은 아님 · 그 밖: 이번 칸에 쓸 확률
    if (D.kind === 'bomb') { if (T && d <= D.rng + TOWER_R) go = .1; }
    else if (D.kind === 'jam') go = T && d <= D.rng + TOWER_R && esc ? .05 : 0;
    else if (D.kind === 'maul') go = !(p.ham > 0) && !p.hq && pickTarget(s, i, 1) ? .06 : 0;
    else if (D.kind === 'fire') go = fireAim(s, i, D.rng) ? .03 : 0;
    else if (D.kind === 'siege') go = T && d < 700 ? esc ? .05 : .004 : 0;
    else if (D.kind === 'rebuild') go = p.brk ? (own && dist(p, own) > 330 && !(T && d < TOWER_RANGE + 190) ? .12 : 0) : own && own.hp > own.mhp * .9 && s.m.some(m => foes(s, m.tm, i) && m.hp > 0) ? .02 : 0;
    if (go === undefined) return;
    if (!go) { if (inp.sk === k) delete inp.sk; }
    else if (inp.sk === undefined && x.cd <= 0 && p.mp >= castMana(p, x) && Math.random() < go) inp.sk = k;
  });
  return inp;
}
// 2대2의 봇 (시안 99): 빈자리와 끊긴 친구를 대신해 싸운다. 라인전은 미니언 뒤에서 따라가다가 수가 밀리지 않으면 싸우고, 아레나는 가까운 상대를 바깥으로 민다
function teamBot(s, i) {
  const p = s.p[i], o = foeOf(s, i), d = o.hp > 0 && !hid(o) ? dist(p, o) : 1e9, hpk = p.hp / p.mhp, ar = s.mode === 'arena', c = { x: W / 2, y: H / 2 }, sd = i < 2 ? -1 : 1, f = s.p[palTv(i)]; let tx, ty, fight = d < 240;
  if (ar) {
    const a = dirTo(c, o), q = o.hp > 0 ? 1 : 0; tx = q ? o.x - a[0] * 100 - a[1] * 45 * sd : c.x; ty = q ? o.y - a[1] * 100 + a[0] * 45 * sd : c.y;   // 둘이 겹치지 않게 조금 벌려 선다
    if (dist(p, c) > s.safe - 70) { tx = c.x; ty = c.y; }
  } else {
    const side = i & 1, dir = side ? -1 : 1, home = myTower(s, i) || { x: TOWER_X[side], y: H / 2 }, T = foeTower(s, i), own = s.m.filter(m => m.tm === side && m.hp > 0 && !m.summon), near = L => L.filter(j => s.p[j].hp > 0 && dist(s.p[j], p) < 380).length;
    const front = own.length ? (side ? Math.min(...own.map(m => m.x)) : Math.max(...own.map(m => m.x))) : home.x + dir * 220; tx = front - dir * 80; ty = H / 2 + sd * 45;
    fight = d < 300 && hpk > .4 && near(foeL(s, i)) <= 1 + near([palTv(i)]) && !(T && dist(o, T) < TOWER_RANGE + 20);
    if (fight) { tx = o.x - dir * 90; ty = o.y + sd * 30; } if (hpk < .3 || (f.hp <= 0 && d < 420 && hpk < .6)) tx = home.x - dir * 60;
    if (T && Math.abs(tx - T.x) < TOWER_RANGE + 30 && !own.some(m => dist(m, T) < 260)) tx = T.x - dir * (TOWER_RANGE + 40);
    const g = shopGo(s, i); if (g) { tx = g.x; ty = g.y; fight = false; }
  }
  const dx = tx - p.x, dy = ty - p.y, dd = Math.hypot(dx, dy), inp = { mx: dd > 12 ? dx / dd : 0, my: dd > 12 ? dy / dd : 0 };
  if (p.pk.of.length && Math.random() < .05) inp.pk = 1 + Math.floor(Math.random() * p.pk.of.length);
  if (!ar) inp.by = shopPick(s, i);
  if (!(p.stun > 0)) {
    const L = p.sk.map((x, k) => x.cd <= 0 && x.id !== 'tele' && !SK[x.id].inv && SK[x.id].cat !== 'aura' && p.mp >= manaOf(p, x) ? k : -1).filter(k => k >= 0);
    if (L.length && ((fight && Math.random() < .055) || (!ar && s.m.some(m => foes(s, m.tm, i) && m.hp > 0 && dist(p, m) < 170) && Math.random() < .03))) inp.sk = pickOf(L);
  }
  const th = threatDir(s, i); if (th && (!ar || dist({ x: p.x + th[0] * 120, y: p.y + th[1] * 120 }, c) < s.safe - 30)) { inp.mx = th[0]; inp.my = th[1]; const rk = !(p.lock > 0) && !(p.stun > 0) ? rollSlot(p) : -1; if (rk >= 0) inp.sk = rk; }
  return botSpin(s, i, inp);
}
const palTv = i => i ^ 2;   // 2대2에서 내 친구: 0↔2, 1↔3
// ---- 시안 40 새 몬스터 ----
const turtleFront = (m, p) => Math.cos(Math.atan2(p.y - m.y, p.x - m.x) - m.fa) > .34;   // 앞쪽 약 70도씩
function monGo(s, m, t, d, v) {   // 그쪽으로 가기. 꼬마박쥐는 갈지자
  const ux = (t.x - m.x) / d, uy = (t.y - m.y) / d; m.x += ux * v * DT; m.y += uy * v * DT;
  if (m.ty === 'v') { const k = Math.cos(s.time * 5 + m.id * 2.1) * v * .9 * DT; m.x -= uy * k; m.y += ux * k; }
}
function stepBalloon(s, m, v, tp, ev) {   // 타워로만 떠가서 터진다
  const d = dist(m, tp) || .01; if (d > TOWER_R + MT.o.rng) { monGo(s, m, tp, d, v); return; }
  hurtTower(s, tp, m.dmg, s.mt, ev); m.hp = 0; ev.push({ k: 'sx', w: 'pop', x: Math.round(m.x), y: Math.round(m.y), big: 1 });
}
function popBalloon(s, m, by, ev) {   // 먼저 터뜨리면 옆의 몬스터가 다친다
  const [r, d] = MT.o.burst; ev.push({ k: 'sx', w: 'pop', x: Math.round(m.x), y: Math.round(m.y) });
  for (const o of s.m) if (o !== m && o.tm === s.mt && seen(o) && dist(o, m) <= r + MT[o.ty].r) hurtMinion(s, o, d * m.mhp / MT.o.hp, by, ev);
}
function stepMole(s, m, v, t, ev) {   // 땅속으로 와서 발밑에서 튀어나온다. true = 이번 칸 끝
  if (!m.dig) { if ((m.upT -= DT) > 0) return false; m.dig = 1; return true; }
  const d = dist(m, t) || .01, near = t.ty || t.sk ? 26 : TOWER_R + 24;
  if (d > near) { monGo(s, m, t, d, v); return true; }
  s.zn.push({ id: s.nid++, o: s.mt, k: 'quake', x: m.x, y: m.y, dx: 0, dy: 1, el: m.el || '', mon: 1, src: m.id, r: 45, t: .6, t0: .6, dmg: m.dmg * 1.5, mole: 1 }); m.wind = .6; return true;
}

// ---------- 아레나 1:1 + 넉백 (시안 14, C3·M2) ----------
// 둥근 경기장 반지름 11칸(440), 바깥 벽 13칸(520). 3판 2선승. 레벨·경험치 없음 → 라운드 사이 스탯 점수 (ARENA_ST)
// 위험 지대 = 용암: 안전한 땅 밖에 있는 동안 초당 체력 10%. 라운드 15초 뒤부터 땅이 초당 6씩 줄어 5칸(200)까지
// 사용자: 스킬로 쓰러뜨리는 게 기본, 용암은 거들기 → 스킬 피해 100%, 아레나 체력 2배
let ARENA_R0, ARENA_OUT, ARENA_MIN, ARENA_SHRINK_T, ARENA_SHRINK_V, ARENA_LAVA, ARENA_CLOSE_T, ARENA_CLOSE_V, ARENA_CLOSE_K, ARENA_HPK, ARENA_WINS, ARENA_HOLD, ARENA_SPAWN;   // 아레나는 레벨업 없음 (시안 21, v42)
// ---- 아레나 라운드 사이 스탯 점수 (시안 21 → v42, 2026-12-16 사용자 결정). 수치는 config.js 설정 표 arena.st 한곳 (v43) ----
// PTS 판마다 두 사람 같은 점수 (남으면 다음 판에) · MAX 한 칸 최대 · FIRST 스탯 판이 처음 열리는 라운드 (2 = 1라운드 끝난 뒤) · TIME 판 시간(초) · CAM 쓰러뜨림 카메라(초)
// KB 밀기 +10%/점 · STG 휘청 +0.05초/점 · RNG 범위 +6%/점 · PW 세기 +10%/점 · CD 쿨 -5%/점 · AURA 오라 세기 (기본값의) +20%/점 (공격 오라 10% → 점수마다 +2%p)
let ARENA_ST;
// 칸 [0 밀기, 1 휘청, 2 범위, 3 세기, 4 쿨]: 미는 공격 스킬 = 밀기·휘청·범위, 오라 = 세기, 그 밖(밀지 않는 스킬) = 세기·쿨. 몸 줄·스킬 바꾸기는 없음
function stCells(id) { const D = SK[id]; return !D ? [] : D.cat === 'aura' ? [3] : KB[id] ? [0, 1, 2] : [3, 4]; }
const ptOf = (sl, j) => (sl && sl.pt && sl.pt[j]) || 0;
const slotOf = (p, id) => (p && p.sk ? p.sk.find(x => x.id === id) : null) || null;
const rgK = sl => 1 + ARENA_ST.RNG * ptOf(sl, 2);
// 위력 카드가 피해·체력·흡수 대신 "하는 일"(시간·거리·회복·무적·태우는 마나)을 키우는 스킬: 피해도 체력도 없는 것
const lvT = id => { const D = SK[id]; return !!D && D.cat !== 'aura' && !D.d && !D.hp && !D.amt && D.kind !== 'jam'; };
const pwK = (p, id) => { const sl = slotOf(p, id); return (1 + ARENA_ST.PW * ptOf(sl, 3)) * (sl && sl.pw && lvT(id) ? 1 + LV_PW * sl.pw : 1); };
// 밀지 않는 스킬의 "세기"가 키우는 것: dist 거리 · amt 보호막 흡수 · life 소환 시간 · t 효과 시간 · heal 되감기 회복 · push 밀어내기 · inv 무적 시간 · d 피해 · aura 오라 효과
const PWT = {};
function pwType(id) {
  if (PWT[id]) return PWT[id]; if (SK[id] && SK[id].crt && SK[id].kind !== 'aura') return (PWT[id] = 'ba');
  const D = SK[id] || {}, k = D.kind;
  if (D.eff === 'mana') return (PWT[id] = 'mp'); if (k === 'ghost' || k === 'pass') return (PWT[id] = 't');
  return (PWT[id] = k === 'aura' ? 'aura' : (k === 'tele' || k === 'blink') ? 'dist' : k === 'barrier' ? 'amt' : (k === 'turret' || k === 'summon' || k === 'dummy' || k === 'hawk') ? 'life'
    : k === 'rewind' ? 'heal' : (k === 'shout' || bid(id) === 'magma') ? 'push' : (k === 'dash' && D.inv) ? 'inv' : (D.t && k !== 'dash') ? 't' : 'd');
}
// 넉백 (시안 16, v39 사용자 결정): 준비 시간 비례. 공격 스킬 = 40 × (1 + 준비 초 × 6) ÷ 맞히는 횟수 × 배수 2 (1칸 = 40). 아레나에서만
// 묶기·끌기·자리 바꾸기 같은 스킬과 소환·이동은 밀지 않는다. 밀쳐내기 함성은 원래 거리(180) × 배수, 마그마는 닿는 동안 계속 민다
let KB_MUL, KB_BASE, KB_W, STAG_T, MAGMA_PUSH, KB_SHIELD, KB_FRZ;   // STAG_T: 맞고 밀리면 휘청 (걷기·스킬 못 함)
const NOKB = ['shout', 'hook', 'leap', 'chain', 'swap', 'silence', 'freeze', 'gravity', 'magma', 'twist', 'rain', 'flip', 'ember', 'rope', 'wire', 'recoil', 'iorb', 'cloud', 'pillar', 'whirl', 'tZap', 'lens'];
const KB = {};
function buildKB() {   // 설정이 바뀌면 다시 만든다 (useCfg)
  for (const id in KB) delete KB[id];
  for (const id in SK) {
    const D = SK[id]; if (D.cat !== 'atk' || !D.d || NOKB.includes(bid(id))) continue;
    const w = D.wind || D.delay || 0.1, n = D.cnt > 1 ? D.cnt : D.pulse || (D.ret ? 2 : 1);
    KB[id] = KB_BASE * (1 + w * KB_W) / n * KB_MUL;
  }
}
function knock(s, t, k, dv, sl) {   // sl: 때린 칸 (아레나 스탯 점수: 밀기·휘청)
  if (!ARENA || !k || !t || t.hp <= 0 || t.inv > 0 || ghostInv(t) || stout(t) || t.rt > 0) return;
  const l = Math.hypot(dv[0], dv[1]); if (!l) return;
  if (t.shield > 0) k *= KB_SHIELD;                                 // 방패 막기 중에는 덜 밀린다
  if (t.frz > 0) k *= KB_FRZ;                                    // 얼음 감옥: 언 동안 더 멀리 밀린다
  k *= 1 + ARENA_ST.KB * ptOf(sl, 0);                          // 밀기 점수
  if (LAKEM) k *= CF.arena.lake.kb;                              // 얼음 호수: 더 멀리 밀린다
  const v = k / 0.2; t.kx = t.kxS = dv[0] / l * v; t.ky = dv[1] / l * v; t.kt = t.kT = 0.2;   // kxS·kT: 넉백 감쇠용 (다른 기술이 kx를 바꾸면 감쇠 안 함)
  if (t.lock !== undefined) t.lock = Math.max(t.lock || 0, STAG_T + ARENA_ST.STG * ptOf(sl, 1));   // 영웅만 휘청 (+ 휘청 점수)
}
const arenaSpawn = (i, tv) => ({ x: W / 2 + (i & 1 ? ARENA_SPAWN : -ARENA_SPAWN), y: H / 2 + (tv ? i < 2 ? -50 : 50 : 0) });
function arenaReset(s) {
  s.rt = 0; s.safe = ARENA_R0; s.hold = ARENA_HOLD; s.pr = []; s.zn = []; s.m = []; s.cq = []; s.cpr = []; s.tt = []; s.gf = []; s.fo = []; s.sq = []; s.cg = []; s.ac = []; s.fz = []; s.fl = []; s.str = null; s.ik = [];
  s.p.forEach(p => { for (const sl of p.sk) sl.ch = 2; });
  s.p.forEach((p, i) => Object.assign(p, arenaSpawn(i, s.tv), { hp: p.mhp, kt: 0, kx: 0, ky: 0, burn: 0, stun: 0, slow: 0, dashT: 0, lock: 0, sil: 0, frz: 0, ghost: 0, lnk: 0, lnkT: 0, stP: 0, stG: 0, stB: 0, spin: 0, spinT: 0, rw: null, pend: null, hold: 0, ctr: 0, root: 0, shd: 0, fo: null, rg: null, rgN: 0, fx: i & 1 ? -1 : 1, fy: 0, hzA: 0, lvS: 0, glx: 0, gly: 0, ...zeroPs(), ...zero46() }));
}
function stepArena(s, ev) {
  if (s.over) return;
  if (s.hold > 0) { s.hold -= DT; s.p.forEach((p, i) => Object.assign(p, arenaSpawn(i, s.tv), { kt: 0, glx: 0, gly: 0 })); s.pr = []; s.zn = []; s.cq = []; s.cpr = []; s.tt = []; s.gf = []; s.fo = []; s.sq = []; s.cg = []; s.ac = []; return; }   // 라운드 시작 전 2초: 제자리
  s.rt += DT;
  if (s.rt > ARENA_SHRINK_T) s.safe = Math.max(ARENA_MIN, ARENA_R0 - (s.rt - ARENA_SHRINK_T) * ARENA_SHRINK_V);
  let lavaK = ARENA_LAVA;
  if (s.rt > ARENA_CLOSE_T) {   // 긴 라운드: 남은 땅까지 용암이 차오르고, 다 덮이면 점점 뜨거워져 반드시 끝난다
    const left = ARENA_MIN - (s.rt - ARENA_CLOSE_T) * ARENA_CLOSE_V;
    s.safe = Math.max(0, Math.min(s.safe, left));
    if (left < 0) lavaK *= 1 - left / ARENA_CLOSE_V * ARENA_CLOSE_K;
  }
  if (LAKEM) stepIce(s);
  for (let i = 0; i < s.p.length; i++) {
    const p = s.p[i]; if (p.hp <= 0 || ghostInv(p)) continue;
    if (Math.hypot(p.x - W / 2, p.y - H / 2) <= s.safe && !(LAKEM && holeAt(s, p))) { p.wet = 0; continue; }
    if (LAKEM) { const C = CF.arena.lake; if (!p.wet) { p.wet = 1; ev.push({ k: 'lake', w: 'dip', b: i }); } if (!immune(p)) { if (!(p.slow > 0)) p.slowK = 0; p.slowK = Math.max(p.slowK, C.slow); p.slow = Math.max(p.slow || 0, C.wet); } }   // 차가운 물: 나온 뒤에도 잠깐 느리다
    const dm = p.mhp * lavaK * DT; p.hp -= dm; holdHp(p); p.calm = 0; p.hzA += dm; p.lvS += dm;   // 용암
    if (p.hzA >= 3) { ev.push({ k: 'atk', b: i, d: Math.round(p.hzA), e: 0, el: 0, burn: 1 }); p.hzA = 0; }
  }
  stepStar(s, ev);
}
// ---- 얼음 호수 (시안 111, 2026-12-28 사용자 "가나가") ----
// 유성 낙하와 내려찍기가 떨어진 자리에 금이 가고, 금 간 곳에 한 번 더 떨어지면 잠깐 물구멍이 된다. s.ik = [{ id, x, y, r, o 0 금 · 1 구멍, t 남은 초 }]. 화면은 lake.js
function iceHit(s, z, ev) {
  const C = CF.arena.lake, L = s.ik || (s.ik = []); if (Math.hypot(z.x - W / 2, z.y - H / 2) > s.safe) return;
  const r = Math.round(Math.max(C.r[0], Math.min(C.r[1], z.r * C.k))), c = L.find(b => dist(b, z) < (b.r + r) * .55), at = c || { id: s.nid++, x: Math.round(z.x), y: Math.round(z.y), r };
  if (c && c.o) return; if (c) { c.o = 1; c.t = C.hole; } else { at.o = 0; at.t = C.crack; L.push(at); if (L.length > C.max) L.splice(L.findIndex(b => !b.o), 1); }
  ev.push({ k: 'lake', w: c ? 'hole' : 'crack', x: at.x, y: at.y, r: at.r });
}
function stepIce(s) { const L = s.ik || (s.ik = []); for (const b of L) { b.t -= DT; if (Math.hypot(b.x - W / 2, b.y - H / 2) > s.safe + b.r * .5) b.t = 0; } if (L.some(b => b.t <= 0)) s.ik = L.filter(b => b.t > 0); }   // 얼음이 줄어 물이 된 곳의 금은 지운다
const holeAt = (s, p) => (s.ik || []).some(b => b.o && dist(b, p) < b.r);
const packIce = s => LAKEM && s.ik && s.ik.length ? s.ik.map(b => [b.id, b.x, b.y, b.r, b.o, r1(b.t)]) : 0, unpackIce = a => Array.isArray(a) ? a.map(q => ({ id: q[0], x: q[1], y: q[2], r: q[3], o: q[4], t: q[5] })) : [];
function holeAway(s, p) { if (!LAKEM) return null; for (const b of s.ik || []) if (b.o && dist(b, p) < b.r + R + 12) return dist(b, p) > 3 ? dirTo(b, p) : [1, 0]; return null; }
// 봇: 미끄러져 물에 빠지지 않게, 곧 있을 자리가 끝에 가까우면 가운데로 돌린다
function lakeBot(s, i, inp) { const p = s.p[i], x = p.x + (p.glx || 0) * .4 - W / 2, y = p.y + (p.gly || 0) * .4 - H / 2, d = Math.hypot(x, y); if (s.gp || d < s.safe - 40) return; inp.mx = -x / d; inp.my = -y / d; }
// ---- 별빛 천문대 별똥별 (시안 89 가, 2026-12-25 사용자) ----
// 빨간 원이 뜨고 별이 떨어진다. 떨어진 자리에 별 조각이 남고, 먼저 줍는 사람의 마나가 찬다. s.str = { n 다음 별까지, z 떨어지는 별 { x, y, t }, b 조각 [{ id, x, y, t }] }. 화면은 map89.js
function stepStar(s, ev) {
  const C = CF.arena.star; if (!(C.every > 0) || SUP === 'stars' || LAKEM) return;   // 깜짝 규칙 "별 비"와는 안 겹친다
  const S = s.str || (s.str = { n: C.first, z: null, b: [] }), far = p => Math.hypot(p.x - W / 2, p.y - H / 2);
  if (S.z) {
    if ((S.z.t -= DT) <= 0) {
      const z = S.z; S.z = null; ev.push({ k: 'star', w: 'hit', x: z.x, y: z.y });
      s.p.forEach((p, j) => { if (p.hp > 0 && dist(p, z) <= C.r + R * .5) envHurt(s, j, p.mhp * C.d, ev); });
      for (const m of s.m) if (m.summon && m.hp > 0 && !flies(m) && dist(m, z) <= C.r) hurtMinion(s, m, m.mhp * C.d, -1, ev);
      S.b.push({ id: s.nid++, x: z.x, y: z.y, t: C.life }); if (S.b.length > C.max) S.b.shift();
    }
  } else if ((S.n -= DT) <= 0 && s.safe > C.r) {   // 반은 영웅 가까이, 반은 아무 데나. 늘 안전한 땅 안
    S.n = C.every - C.t; const L = s.p.filter(p => p.hp > 0), t = Math.random() < .5 && L.length ? pickOf(L) : null, a = Math.random() * 6.283, q = t ? Math.random() * 40 : Math.sqrt(Math.random()) * s.safe * .8;
    const z = { x: (t ? t.x : W / 2) + Math.cos(a) * q, y: (t ? t.y : H / 2) + Math.sin(a) * q, t: C.t }, d = far(z), m = s.safe - 40; if (d > m) { z.x = W / 2 + (z.x - W / 2) * m / d; z.y = H / 2 + (z.y - H / 2) * m / d; }
    z.x = Math.round(z.x); z.y = Math.round(z.y); S.z = z;
  }
  for (const b of S.b) {
    b.t -= DT; if (b.t > C.life - C.grab) continue;
    const L = s.p.filter(p => p.hp > 0 && dist(p, b) <= C.near).sort((x, y) => dist(x, b) - dist(y, b)), p = L.length > 1 && Math.abs(dist(L[0], b) - dist(L[1], b)) < 1 ? pickOf(L) : L[0]; if (!p) continue;
    b.t = 0; p.mp = Math.min(p.mmp, p.mp + C.mana); ev.push({ k: 'star', w: 'get', b: s.p.indexOf(p), x: b.x, y: b.y });
  }
  if (S.b.some(b => b.t <= 0)) S.b = S.b.filter(b => b.t > 0);
}
const packStar = s => { const S = s.str; return S && (S.z || S.b.length) ? [S.z ? [S.z.x, S.z.y, r1(S.z.t)] : 0, S.b.map(b => [b.id, b.x, b.y, b.t > CF.arena.star.life - CF.arena.star.grab ? 1 : 0])] : 0; };
const unpackStar = a => a ? { z: a[0] ? { x: a[0][0], y: a[0][1], t: a[0][2] } : null, b: a[1].map(q => ({ id: q[0], x: q[1], y: q[2], hot: q[3] })) } : null;
// 봇: 떨어지는 별을 비켜서고, 가까운 조각은 마나가 모자랄 때 주우러 간다
function starAway(s, p) { const z = s.str && s.str.z, C = CF.arena.star; if (!z || z.t > .75 || dist(p, z) > C.r + R) return null; return dist(p, z) > 4 ? dirTo(z, p) : [1, 0]; }
function starBot(s, i, inp) { const S = s.str, p = s.p[i]; if (!S || !S.b.length || p.mp > p.mmp - 15) return; const b = S.b.slice().sort((x, y) => dist(p, x) - dist(p, y))[0]; if (dist(p, b) < 220 && Math.hypot(b.x - W / 2, b.y - H / 2) < s.safe - 20 && !threatDir(s, i)) { const d = dirTo(p, b); inp.mx = d[0]; inp.my = d[1]; } }
function arenaRoundEnd(s, d0, d1, ev) {
  const w = d0 && d1 ? -1 : d0 ? 1 : 0; if (w >= 0) s.rw[w]++;
  const lp = s.p[s.tv ? foeI(s, w === 0 ? 0 : 1, { x: W / 2, y: H / 2 }) : w === 0 ? 1 : 0]; (s.log = s.log || []).push({ t: Math.round(s.rt), w, lava: Math.hypot(lp.x - W / 2, lp.y - H / 2) > s.safe ? 1 : 0, part: lp.lvS / lp.mhp });   // 봇 시험용 기록
  ev.push({ k: 'rdx', w });
  s.gw = w;
  if (ARENA_ST.CAM > 0) { s.gp = 1; s.gt = ARENA_ST.CAM; return; }   // 쓰러뜨림 카메라 동안 판을 멈춘다 (화면은 round.js)
  arenaNext(s, ev);
}
// 카메라가 끝나면: 경기 끝, 또는 다음 라운드 + (FIRST 라운드부터) 스탯 판
function arenaNext(s, ev) {
  s.gp = 0; s.gt = 0;
  if (s.rw[0] >= ARENA_WINS || s.rw[1] >= ARENA_WINS) { s.over = true; s.winner = s.rw[0] >= ARENA_WINS ? 0 : 1; s.why = '아레나 3판 2선승 (' + s.rw[0] + ' : ' + s.rw[1] + ')'; return; }
  s.rd++; arenaReset(s);
  if (ARENA_ST.SWAP > 0) {   // 스킬 모두 바꾸기 (시안 40 나): 쓴 스킬은 잠기고, 안 쓴 스킬로 미리 채워 둔다
    s.gp = 3; s.gt = ARENA_ST.SWAP;
    s.p.forEach(p => { p.usd = [...new Set(p.usd.concat(p.sk.map(x => x.id)))]; p.nx = fillLoad(p, []); p.rdy = 0; });
    ev.push({ k: 'gp' }); return;
  }
  arenaStat(s, ev);
}
// 바꾸기 판에 넣을 수 있는 8칸으로 다듬는다: 쓴 것·겹친 것·칸이 안 맞는 것은 비운다
function cleanSwap(p, l, i) {   // 내가 만든 스킬은 자기 것 하나만. 이미 쓴 것과 모양·끝 효과가 같으면 못 넣는다
  const seen = new Set(p.usd); let mine = 0;
  return Array.from({ length: LOAD_N }, (_, k) => { const id = Array.isArray(l) ? l[k] : null; if (myOk(id, 'arena', i)) { if (mine || k >= PRESS_N || p.usd.some(u => u === id || myTwin(u, id))) return null; mine = 1; return id; } if (!SK2.includes(id) || !okIn(id, 'arena', p.cls) || seen.has(id) || isAura(id) !== k >= PRESS_N) return null; seen.add(id); return id; });
}
// 빈칸을 안 쓴 스킬로 채운다 (공격 3 · 소환 1 · 이동·방어 2 · 오라 2에 가깝게)
function fillLoad(p, l) {
  const out = cleanSwap(p, l), no = new Set(p.usd.concat(out.filter(Boolean))), n = c => out.filter(id => id && SK[id].cat === c).length;
  const take = f => { const id = shuffle(poolOf('arena', p.cls).filter(x => !no.has(x) && f(x)))[0]; if (id) no.add(id); return id || null; };
  for (let k = 0; k < LOAD_N; k++) if (!out[k]) {
    const c = k >= PRESS_N ? 'aura' : n('atk') < 3 ? 'atk' : n('sum') < 1 ? 'sum' : 'move';
    out[k] = take(x => SK[x].cat === c) || take(x => isAura(x) === k >= PRESS_N);
  }
  return out;
}
function swapDone(s, ev) {   // 시간이 끝났거나 모두 준비: 못 고른 칸을 채우고, 쓴 점수를 모두 돌려준다
  s.p.forEach(p => { p.spt += (p.acr || 0) + p.sk.reduce((v, x) => v + x.pt.reduce((a, b) => a + b, 0), 0); p.acr = 0; setLoadout(p, fillLoad(p, p.nx)); p.nx = null; });
  arenaStat(s, ev);
}
function arenaStat(s, ev) {
  s.gp = 0; s.gt = 0; s.p.forEach(p => { p.rdy = 0; });
  if (s.rd < ARENA_ST.FIRST || ARENA_ST.PTS <= 0) return;
  s.gp = 2; s.gt = ARENA_ST.TIME;
  s.p.forEach(p => { p.spt += ARENA_ST.PTS; p.rdy = 0; p.st0 = { acr: p.acr || 0, spt: p.spt, pt: p.sk.map(x => x.pt.slice()), so: p.so.slice() }; });   // st0: 판을 연 때 (처음으로·[−] 한계)
  ev.push({ k: 'gp' });
}
function stepGap(s, ev) {
  s.gt -= DT;
  if (s.gp === 1) { if (s.gt <= 0) arenaNext(s, ev); return; }
  if (s.gt > 0 && !s.p.every((p, i) => p.rdy || s.aw[i])) return;
  if (s.gp === 3) { swapDone(s, ev); return; }
  // 판 닫기: 남은 점수는 다음 판으로. 속성을 안 골랐으면 아무거나 하나
  s.p.forEach((p, i) => { if (!p.so.length) { p.so = [pickOf(ELS)]; p.el = bodyEl(p); } if (!p.st0 || !p.st0.so.length) ev.push({ k: 'so', b: i, el: ELS.indexOf(p.so[0]) }); p.st0 = null; });
  s.gp = 0; s.gt = 0; ev.push({ k: 'gpx' });
}
// 스탯 판에서 하는 일 (방장이 판정. 손님은 'st' 메시지로 보낸다). a = ['+', 칸, j] · ['-', 칸, j] · ['e', 속성 번호] · ['auto'] · ['undo'] · ['go']
function statAct(s, i, a) {
  const p = s && s.p[i]; if (!p || p.rdy || !Array.isArray(a)) return false;
  if (s.gp === 3) {   // 스킬 바꾸기 판: ['load', 8칸(빈칸은 null)] · ['go']
    if (a[0] === 'load') { p.nx = cleanSwap(p, a[1], i); return true; }
    if (a[0] === 'go') { p.nx = fillLoad(p, p.nx); p.rdy = 1; return true; }
    return false;
  }
  if (s.gp !== 2) return false;
  const S = ARENA_ST, o = p.st0 || { spt: p.spt, pt: [], so: [] };
  if (a[0] === '+' || a[0] === '-') {
    if (a[1] === 'cr') { if (a[0] === '+') { if (p.spt <= 0 || (p.acr || 0) >= S.MAX) return false; p.acr = (p.acr || 0) + 1; p.spt--; } else { if (!(p.acr > (o.acr || 0))) return false; p.acr--; p.spt++; } return true; }   // 영웅 줄: 크리티컬 확률
    const k = a[1] | 0, j = a[2] | 0, sl = p.sk[k]; if (!sl || !stCells(sl.id).includes(j)) return false;
    if (a[0] === '+') { if (p.spt <= 0 || sl.pt[j] >= S.MAX) return false; sl.pt[j]++; p.spt--; }
    else { if (sl.pt[j] <= ((o.pt[k] && o.pt[k][j]) || 0)) return false; sl.pt[j]--; p.spt++; }   // 이번 판에 찍은 것만 뺄 수 있다
    return true;
  }
  if (a[0] === 'e') { const el = ELS[a[1]]; if (!el || o.so.length) return false; p.so = [el]; p.el = bodyEl(p); return true; }   // 속성은 처음 판에서 하나
  if (a[0] === 'undo' || a[0] === 'auto') {
    p.sk.forEach((sl, k) => { if (o.pt[k]) sl.pt = o.pt[k].slice(); }); p.spt = o.spt; p.acr = o.acr || 0;
    if (a[0] === 'undo') { p.so = o.so.slice(); p.el = bodyEl(p); }   // 처음으로: 이번 판에 고른 속성도 되돌림
    if (a[0] === 'auto') { statAuto(p); if (!p.so.length) { p.so = [pickOf(ELS)]; p.el = bodyEl(p); } }
    return true;
  }
  if (a[0] === 'go') { p.rdy = 1; return true; }
  return false;
}
// 추천대로 찍기 (봇도 같은 식): 미는 스킬 밀기 → 오라 세기 → 휘청 → 소환 세기 → 나머지 쿨 → 범위, 이 차례로 한 점씩 돌아가며
function statAuto(p) {
  const push = [], aura = [], sum = [], etc = [];
  p.sk.forEach((sl, k) => { const c = stCells(sl.id); if (c[0] === 0) push.push(k); else if (c.length === 1) aura.push(k); else if (SK[sl.id].cat === 'sum') sum.push(k); else etc.push(k); });
  const W = push.map(k => [k, 0]).concat(aura.map(k => [k, 3]), push.map(k => [k, 1]), sum.map(k => [k, 3]), etc.map(k => [k, 4]), push.map(k => [k, 2]));
  const crL = p.sk.some(x => isCrt(x.id));
  for (let n = 0; n < 99 && p.spt > 0; n++) {
    let any = false; if (crL && (p.acr || 0) < ARENA_ST.MAX) { p.acr = (p.acr || 0) + 1; p.spt--; any = true; }
    for (const [k, j] of W) { if (p.spt <= 0) break; const sl = p.sk[k]; if (sl.pt[j] < ARENA_ST.MAX) { sl.pt[j]++; p.spt--; any = true; } }
    if (!any) break;
  }
}
const r1 = v => Math.round(v * 10) / 10, r2 = v => +(+v || 0).toFixed(2);
// 보내기용으로 줄이기. 몸 속성(el)은 소켓(so)으로 받는 쪽이 다시 계산한다
function pack(p) {
  return [r1(p.x), r1(p.y), +p.fx.toFixed(3), +p.fy.toFixed(3), r1(p.hp), +p.dashT.toFixed(3), +p.dx.toFixed(3), +p.dy.toFixed(3), p.dv, p.seq, p.lv, p.exp, p.mhp,
    p.sk.map(x => [SKI.indexOf(x.id), x.lv, r2(x.cd), x.pw, x.ef, x.ch, x.pt].concat(x.fu ? SKI.indexOf(x.fu) + 1 : [])),
    [p.slow, p.slowK, p.stun, p.shield, p.burn, p.kt, p.lock, p.inv || 0, p.pf || 0].map(r2),
    [p.pk.q.length, p.pk.of, p.pk.rr], p.mv,
    [r1(p.mp), p.mmp, p.so.map(e => ELS.indexOf(e)), r1(p.bar), r2(p.barT), r2(p.sprint || 0), r2(p.teleT), r2(p.tdx || 0), r2(p.tdy || 0), p.tp || 0, r2(p.psn || 0), r2(p.crs || 0), r2(p.hide || 0), r2(p.refl || 0),
     r2(p.sil || 0), r2(p.frz || 0), r2(p.ghost || 0), p.rw ? [r1(p.rw.x), r1(p.rw.y), r2(p.rw.t)] : 0, p.spt || 0, p.rdy || 0,
     r2(p.fear || 0), r2(p.anti || 0), r2(p.emp || 0), r2(p.lnk || 0), r2(p.lnkT || 0), p.spin || 0, r2(p.curse || 0), CLS.indexOf(p.cls || ''), (p.bs || []).map(b => [SKI.indexOf(b.id), r2(b.cd), b.st || 0, r1(b.rc || 0)]), (p.au || []).map(a => [SKI.indexOf(a.id), a.lv, r2(a.u)]), (p.usd || []).map(id => SKI.indexOf(id)), p.nx ? p.nx.map(id => SKI.indexOf(id)) : 0, r2(p.hold || 0), r2(p.ctr || 0), r2(p.root || 0), r2(p.shd || 0), r2(p.ham || 0), p.hamN || 0, p.brk || 0, S46.some(k => p[k]) ? S46.map(k => r2(p[k])) : 0, (p.sh || []).map(a => [SKI.indexOf(a.id), Math.round(a.v * 1000) / 1000]), packPs(p), r2(p.fuH || 0), p.lp && p.lp.length ? [p.lp.map(id => LPK.indexOf(id)), Math.ceil(Math.max(0, p.lpD))] : 0, p.bu.some(v => v) ? p.bu : 0, p.lb || 0, p.glx || p.gly ? [r1(p.glx), r1(p.gly)] : 0].concat(p.acr ? [p.bc || 0, 0, p.acr] : p.bc ? [p.bc] : p.gd || eqN(p) ? [0, [p.gd, ...p.eq, r1(p.pg || 0), r1(p.gl || 0), p.ow || 0]] : [])];
}
// 함께 하는 웨이브 상태 (시안 51): 웨이브 진행 + 영웅마다 정비·부활
function packWv(s) {
  return [s.wave, r1(s.next), s.clr, s.due, s.camp, s.n, r1(s.cgo), s.t[0].mhp, s.t[0].gun || 0, s.gates || 0, (s.wel || []).map(e => ELS.indexOf(e)), s.deaths || 0, s.saves || 0,
    s.wp.map((w, i) => [w.undo.length, w.lv0, w.dead, r1(w.rsp), r2(w.rv), w.gone, w.act, w.fn ? [w.fn[0], ...w.fn.slice(1).map(id => SKI.indexOf(id))] : 0, packBag(s.p[i])]), s.lr ? s.lr.map(r1) : 0, packEx(s), s.t[0].wl || 0, (s.bx || []).map(b => [b.id, b.x, b.y]), s.br && s.br.some(v => v > 0) ? s.br.map(v => Math.ceil(v * 10) / 10) : 0, s.t[0].ex || 0, s.t[0].cry || 0, (s.sd || []).map(q => [q.id, q.x, q.y, q.b, r1(q.h), q.o]), (s.tn || []).map(q => [q.o, q.x, q.y, q.u, q.v, q.w]), s.fr ? [r1(s.fr[0]), s.fr[1]] : 0];
}
function unpackWv(s, a) {
  [s.wave, s.next, s.clr, s.due, s.camp, s.n, s.cgo] = a; Object.assign(s.t[0], { mhp: a[7], gun: a[8], wl: a[16] || 0, ex: a[19] || undefined, cry: a[20] || 0 }); s.gates = a[9] || undefined; s.wel = a[10].map(k => ELS[k]); s.deaths = a[11]; s.saves = a[12]; if (a[14]) s.lr = a[14]; unpackEx(s, a[15]); s.bx = (a[17] || []).map(b => ({ id: b[0], x: b[1], y: b[2] })); s.br = a[18] || null; s.sd = (a[21] || []).map(q => ({ id: q[0], x: q[1], y: q[2], b: q[3], h: q[4], o: q[5] })); s.tn = (a[22] || []).map(q => ({ o: q[0], x: q[1], y: q[2], u: q[3], v: q[4], w: q[5] })); s.fr = a[23] || null; a[13].forEach((w, i) => unpackBag(s.p[i], w[8]));
  s.wp = a[13].map(w => ({ undo: Array(w[0]).fill(0), lv0: w[1], dead: w[2], rsp: w[3], rv: w[4], gone: w[5], act: w[6], fn: w[7] ? [w[7][0], ...w[7].slice(1).map(k => SKI[k])] : 0 }));
}
function unpack(a) {
  const st = a[14], v = a[17];
  const o = { x: a[0], y: a[1], fx: a[2], fy: a[3], hp: a[4], dashT: a[5], dx: a[6], dy: a[7], dv: a[8], seq: a[9], lv: a[10], exp: a[11], mhp: a[12],
    sk: a[13].map(k => ({ id: SKI[k[0]], lv: k[1], cd: k[2], pw: k[3], ef: k[4], ch: k[5], pt: Array.isArray(k[6]) ? k[6].slice() : [0, 0, 0, 0, 0], fu: k[7] ? SKI[k[7] - 1] : 0 })),
    slow: st[0], slowK: st[1], stun: st[2], shield: st[3], burn: st[4], kt: st[5], lock: st[6], inv: st[7], pf: st[8],
    pk: { n: a[15][0], of: a[15][1], rr: a[15][2] }, mv: a[16] || '',
    mp: v[0], mmp: v[1], so: v[2].map(k => ELS[k]), bar: v[3], barT: v[4], sprint: v[5], teleT: v[6], tdx: v[7], tdy: v[8], tp: v[9], psn: v[10], crs: v[11], hide: v[12], refl: v[13], sil: v[14], frz: v[15], ghost: v[16], rw: v[17] ? { x: v[17][0], y: v[17][1], t: v[17][2] } : null, pend: null, spt: v[18] || 0, rdy: v[19] || 0,
    fear: v[20] || 0, anti: v[21] || 0, emp: v[22] || 0, lnk: v[23] || 0, lnkT: v[24] || 0, spin: v[25] || 0, curse: v[26] || 0, cls: CLS[v[27]] || '', bs: (v[28] || []).map(b => ({ id: SKI[b[0]], cd: b[1], st: b[2] || 0, rc: b[3] || 0 })), au: (v[29] || []).map(a => ({ id: SKI[a[0]], lv: a[1], u: a[2] })), usd: (v[30] || []).map(k => SKI[k]), nx: v[31] ? v[31].map(k => SKI[k] || null) : null, hold: v[32] || 0, ctr: v[33] || 0, root: v[34] || 0, shd: v[35] || 0, ham: v[36] || 0, hamN: v[37] || 0, brk: v[38] || 0, sh: (v[40] || []).map(a => ({ id: SKI[a[0]], v: a[1] })), ...unpackPs(v[41]), fuH: v[42] || 0, lp: v[43] ? v[43][0].map(k => LPK[k]) : [], lpD: v[43] ? v[43][1] : 0, bu: v[44] ? v[44].slice() : [0, 0, 0, 0, 0, 0], lb: v[45] || 0, glx: v[46] ? v[46][0] : 0, gly: v[46] ? v[46][1] : 0, acr: v[49] || 0, bc: v[47] || 0, gd: v[48] ? v[48][0] : 0, eq: v[48] ? v[48].slice(1, 1 + EQK.length) : EQK.map(() => 0), pg: v[48] ? v[48][1 + EQK.length] || 0 : 0, gl: v[48] ? v[48][2 + EQK.length] || 0 : 0, ow: v[48] ? v[48][3 + EQK.length] || 0 : 0 };
  S46.forEach((k, n) => { o[k] = v[39] ? v[39][n] || 0 : 0; });
  o.el = bodyEl(o);
  return o;
}
const pkCount = p => p.pk.q ? p.pk.q.length : p.pk.n;

// ---------- 웨이브: 어둠지하 (시안 120·121, v91): 웨이브의 둘째 맵. 보스 여덟의 서열과 막 · 새 보스 넷(0 안개 유령 · α 보물 도둑 까마귀 · β 거울 기사 · γ 쌍둥이 뿔소) · 유물 · 길돌 ----------
// 땅은 darkmap.js, 수치는 CF.wave.dark, 화면은 dark.js. 보스를 이겼는지는 p.lb로 안다(lairK). 여기 함수는 DARKM일 때만 부른다
// s.dq 둥지에서 나오기를 기다리는 몬스터 [{ m, t }] · s.lt 켜진 길돌(칸마다 한 비트, 함께 쓴다) · p.wc 길돌을 다시 쓸 때까지 · s.rl 유물 상태(틈 안에서만)
// 사건은 모두 { k: 'dk', w }: blk 막힘 · coin · puff · out · fell · rise · both · refl · blink · stone · warp · tier · rl 유물 씀 · rlno · rlpick · cut 비늘 · ward · mir
const DK_TIER = [0, 1, 0, 0, 1, 2, 3, 2], DK_RANK = [8, 5, 7, 6, 4, 3, 1, 2], DK_NEED = [0, 2, 1, 1], DK_LN = 8;   // 보스마다 계단과 서열, 그 계단이 열리려면 앞 계단에서 잡아야 하는 수
const dkGot = (s, k) => lairK(s.p[0], k) > 0, dkCnt = (s, t) => DK_TIER.reduce((n, v, k) => n + (v === t && dkGot(s, k) ? 1 : 0), 0);
const dkOpen = (s, t) => t < 1 || (dkOpen(s, t - 1) && dkCnt(s, t - 1) >= DK_NEED[t]), dkShut = (s, k) => !dkOpen(s, DK_TIER[k]);   // 아직 막에 싸여 있는가
const dkUp = s => s.p.filter((p, i) => i < heroN(s) && p.hp > 0 && !(p.hide > 0)), dkEv = (ev, w, a, o) => ev.push({ k: 'dk', w, x: Math.round(a.x), y: Math.round(a.y), ...o });
const DK_ST = DKMAP.site.map(([x, y]) => { const a = Math.atan2(1760 - y, 1660 - x) + .8; return { x: Math.round(x + Math.cos(a) * 158), y: Math.round(y + Math.sin(a) * 158) }; });   // 길돌: 보스 방 어귀
const dkIn = (x, y, v) => sd20(x, y) < v;
// 본진까지 가는 길 (20픽셀 칸마다 다음 칸 쪽). 바위에 걸린 몬스터가 돌아서 온다. 한 번만 만든다
let DKF = null;
function dkFlow(x, y) {
  const nw = DKMAP.nw, nh = DKMAP.nh;
  if (!DKF) {
    const D = new Float32Array(nw * nh).fill(1e9), Q = [], c = (nh >> 1) * nw + (nw >> 1), N = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]; DKF = new Int8Array(nw * nh * 2); D[c] = 0; Q.push(c);
    for (let q = 0; q < Q.length; q++) { const k = Q[q], i = k % nw, j = k / nw | 0; for (const [a, b, l] of N) { const u = i + a, v = j + b, n = v * nw + u; if (u < 0 || v < 0 || u >= nw || v >= nh || SD20[n] > -.5 * 24) continue; const d = D[k] + l * (SD20[n] > -1.2 * 24 ? 2 : 1); if (d < D[n] - 1e-4) { D[n] = d; DKF[n * 2] = -a; DKF[n * 2 + 1] = -b; Q.push(n); } } }
  }
  const k = Math.max(0, Math.min(nh - 1, Math.round(y / 20))) * nw + Math.max(0, Math.min(nw - 1, Math.round(x / 20))), a = DKF[k * 2], b = DKF[k * 2 + 1], l = Math.hypot(a, b); return l ? [a / l, b / l] : null;
}
// 웨이브 몬스터는 둥지 앞에서 나온다: 멀리 줄 선 만큼 기다렸다가 차례로 (n0번째부터가 방금 만든 것)
function dkLine(s, n0) {
  const c = { x: W / 2, y: H / 2 }, N = s.m.splice(n0); s.dq = s.dq || [];
  for (const m of N) { const a = [0, 1].map(nestAt).sort((a, b) => dist(m, a) - dist(m, b))[0], u = dirTo(a, c), o = dist(m, a), q = Math.max(-85, Math.min(85, m.x - a.x)); m.x = a.x + u[0] * 105 - u[1] * q; m.y = a.y + u[1] * 105 + u[0] * q; if (o > 40) s.dq.push({ m, t: Math.min(7, o / (MT[m.ty].spd || 60)) }); else s.m.push(m); }
}
function dkMobs(s) {
  if (s.dq && s.dq.length) s.dq = s.dq.filter(q => { if ((q.t -= DT) > 0) return true; s.m.push(q.m); return false; });
  const hs = dkUp(s), v = {}, near = m => hs.some(p => dist(p, m) < 170);
  for (const m of s.m) {   // 몬스터와 소환수도 바위를 못 지나간다. 걸리면 잠깐 길을 따라 돌아간다
    if (!(m.hp > 0) || m.ty === 'C' || m.lair || m.lk) continue; const px = m.dkx, py = m.dky;
    if (m.dkf > 0 && m.tm === s.mt && px !== undefined) { m.dkf -= DT; const d = Math.hypot(m.x - px, m.y - py), f = d > .1 && d < 12 && !near(m) && dkFlow(px, py); if (f) { m.x = px + f[0] * d; m.y = py + f[1] * d; } }
    const k = sd20(m.x, m.y) + .35; if (k > 0) { const gx = sd20(m.x + 12, m.y) - sd20(m.x - 12, m.y), gy = sd20(m.x, m.y + 12) - sd20(m.x, m.y - 12), g = Math.hypot(gx, gy) || 1, l = Math.min(k * 40, 9); m.x -= gx / g * l; m.y -= gy / g * l; m.dkf = 1.2; }
    m.dkx = m.x; m.dky = m.y;
  }
}
// ---- 보스마다 다른 것 ----
const dkFront = (s, m, by) => { const a = CUR && CUR !== m ? CUR : s.p[by]; return a && Math.abs(angD(Math.atan2(a.y - m.y, a.x - m.x) - m.fa)) < CF.wave.dark.mirr.front ? a : null; };
const dkMate = (s, m) => s.m.find(o => o !== m && o.ty === 'γ' && o.lair === m.lair && o.hp > 0);
function dkBlk(s, m, ev) { if (!(m.bkT > s.time)) { m.bkT = s.time + .32; dkEv(ev, 'blk', m, { b: m.id }); } return true; }
// 이 피해가 안 통하면 true. phys: 기본 공격이나 소환수. 수정 거북은 스킬, 안개 유령은 기본 공격과 소환수가 안 통한다(지치면 다 통한다)
function dkImm(s, m, d, by, ev) {
  if (!m.lair || !(by >= 0)) return false; if (dkShut(s, m.lair - 1)) return dkBlk(s, m, ev); const phys = !!BAS || !!CUR;
  if (m.ty === 'γ') return m.la === 'down'; if (m.ty === 'α') return m.la === 'hide' && !dkGot(s, 4);
  if (m.la === 'tired') return false;
  if (m.ty === 'β') { const a = d >= 1 && dkFront(s, m, by); if (!a) return false; if (m.la === 'sleep') chiefWake(s, m, ev); m.rf = (m.rf || 0) + d; m.rq = a; m.rj = by; return dkBlk(s, m, ev); }
  if (m.ty === '3' ? phys : m.ty === '0' ? !phys : true) return false; if (m.la === 'sleep') chiefWake(s, m, ev); return dkBlk(s, m, ev);
}
const dkMul = (s, m) => m.ty === 'Y' && s.rl ? 1 - CF.wave.dark.relic.cut * s.rl.sc : m.lair && m.ty === '3' && (BAS || CUR) && dkGot(s, 1) ? CF.wave.dark.horn : 1;   // 용의 비늘 · 늑대 뿔피리는 거북에게 기본 공격이 더 세다
let DKR = null;   // 까마귀 방: 앉을 자리와 보물 더미 셋
function dkRoom() {
  if (DKR) return DKR; const [hx, hy] = DKMAP.site[5], S = []; for (const r of [120, 205, 290]) for (let i = 0; i < 14; i++) { const a = i / 14 * PI2 + r, x = hx + Math.cos(a) * r, y = hy + Math.sin(a) * r; if (dkIn(x, y, -1.15)) S.push({ x, y }); }
  return DKR = { S, P: [.55, 2.6, 4.75].map(a => { let r = 215; while (r > 90 && !dkIn(hx + Math.cos(a) * r, hy + Math.sin(a) * r, -1.25)) r -= 8; return { x: hx + Math.cos(a) * r, y: hy + Math.sin(a) * r }; }) };
}
function dkPerch(m, H) {   // 영웅한테서 가장 먼 자리. 가는 길을 영웅이 막고 있으면 그리로는 못 간다
  const cutD = (p, q) => { const dx = q.x - m.x, dy = q.y - m.y, l = dx * dx + dy * dy || 1, t = cl01(((p.x - m.x) * dx + (p.y - m.y) * dy) / l); return Math.hypot(p.x - m.x - dx * t, p.y - m.y - dy * t); };
  let b = null, bs = -1e9; for (const q of dkRoom().S) { if (dist(q, m) < 105) continue; const v = Math.min(...H.map(p => dist(p, q)), 420) + Math.random() * 70 - (H.some(p => cutD(p, q) < 74) ? 400 : 0); if (v > bs) { bs = v; b = q; } } return bs > -60 ? b : null;
}
function dkCrow(s, m, ev) {   // 싸우지 않고 달아난다. m.c = { t 숨으러 갈 때까지, w 쉬는 초, to 날아갈 자리, h 숨은 남은 초, pi 숨으러 가는 더미 }
  const K = CF.wave.dark.crow, L = lairC(), C = m.c || (m.c = { t: K.flee, w: 0, to: null, h: 0, hp: m.hp }), home = { x: m.hx, y: m.hy }, H = dkUp(s), see = dkGot(s, 4), T = MT[m.ty], go = w => { m.la = w; m.lt = 0; }, tick = () => { m.stun = m.kt = 0; };
  m.lt = (m.lt || 0) + DT; if (m.slow > 0) m.slow -= DT; if (m.la !== 'sleep' && m.hp < C.hp - m.mhp * .018) { dkEv(ev, 'coin', m); C.hp = m.hp; } else if (m.hp > C.hp) C.hp = m.hp;   // 맞으면 훔친 금화를 흘린다
  if (m.la === 'sleep') { m.hid = 0; tick(); m.hp = Math.min(m.mhp, m.hp + m.mhp * .25 * DT); if (!(s.no > 0) && !dkShut(s, 5) && H.some(p => dist(p, home) < L.wake)) { chiefWake(s, m, ev); C.t = K.flee; } return; }
  if (m.la === 'roar') { m.stun = 0; if (m.lt > .75) { go('fly'); C.to = null; } return; }
  if (m.la === 'hide') {   // 숨은 동안 조금씩 낫는다. 안개 등불이 있으면 보이고, 맞으면 튀어나온다
    tick(); m.hid = see ? 0 : 1; if (!see) m.hp = Math.min(m.mhp, m.hp + m.mhp * K.heal * DT); if (see && C.hh - m.hp > m.mhp * K.out) C.h = 0;
    if ((C.h -= DT) <= 0) { m.hid = 0; C.t = K.flee; go('roar'); dkEv(ev, 'out', m); } return;
  }
  if (m.la === 'special' || m.la === 'attack') { tick(); outCrow(s, m, C, H, go, ev); return; }
  if (m.kt > 0) { const nx = m.x + m.kx * DT, ny = m.y + m.ky * DT; if (dkIn(nx, ny, -.5)) { m.x = nx; m.y = ny; } m.kt -= DT; }
  if (m.stun > 0) { m.stun -= DT; if (m.la !== 'stun') go('stun'); return; } if (m.la === 'stun') { go('fly'); C.to = null; }
  if (!H.some(p => dist(p, home) < K.far)) { m.fa = Math.atan2(home.y - m.y, home.x - m.x); m.la = 'fly'; C.pi = null; if (lordGo(m, home, T.spd * .8, 6)) go('sleep'); return; }
  C.t -= DT; const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1), far = q => Math.min(...H.map(p => dist(p, q)));
  if (C.t <= 0 && !C.pi) C.pi = dkRoom().P.slice().sort((a, b) => far(b) - far(a))[0];
  if (C.pi) { m.fa = Math.atan2(C.pi.y - m.y, C.pi.x - m.x); m.la = 'fly'; if (lordGo(m, C.pi, v * 1.15, 4)) { C.pi = null; go('hide'); C.h = K.hide; C.hh = m.hp; m.hid = see ? 0 : 1; dkEv(ev, 'puff', m); } return; }
  if (outCrow(s, m, C, H, go, ev)) return;
  if (m.la === 'perch') { const n = H.slice().sort((a, b) => dist(a, m) - dist(b, m))[0]; if (n) m.fa = Math.atan2(n.y - m.y, n.x - m.x); if (m.lt < C.w) return; C.to = null; }
  if (!C.to && !(C.to = dkPerch(m, H))) { go('perch'); C.w = .8; return; }
  if (m.la !== 'fly') go('fly'); m.fa = Math.atan2(C.to.y - m.y, C.to.x - m.x); if (lordGo(m, C.to, v, 4)) { C.to = null; go('perch'); C.w = K.rest[0] + K.rest[1] * (1 - m.hp / m.mhp); }   // 다칠수록 오래 쉰다
}
function dkRefl(s, m, ev) {   // 거울 기사: 앞에서 받은 만큼을 거울 조각으로 되쏜다. 보고 비켜설 수 있다. 수정 방패가 있으면 절반
  if (!(m.rf > 0) || s.time < (m.rt || 0)) return; const K = CF.wave.dark.mirr, a = m.rq, p = s.p[m.rj], h = dkGot(s, 2) ? .5 : 1, d = Math.min(m.rf * K.k, (p ? p.mhp : 100) * K.max) * h; m.rt = s.time + .5; m.rf = 0; m.rq = null; if (!a || !(a.hp > 0)) return;
  const n = Math.atan2(a.y - m.y, a.x - m.x), x = m.x + Math.cos(m.fa) * 26, y = m.y + Math.sin(m.fa) * 26; s.pr.push({ id: s.nid++, o: s.mt, x, y, vx: Math.cos(n) * K.v, vy: Math.sin(n) * K.v, life: 1.1, dmg: d, el: '', r: h < 1 ? 7 : 9, sk: 'auto', mon: 1, shard: h < 1 ? 91 : 90 }); dkEv(ev, 'refl', { x, y });
}
function dkTwins(s) {   // 쌍둥이 뿔소: 둘째를 세우고, 둘이 함께 자고 함께 깬다. m.tw 둘째
  const a = s.m.find(m => m.ty === 'γ' && m.hp > 0 && !m.tw2); if (!a) return; const [hx, hy] = DKMAP.site[7];
  if (!a.pr2) { a.pr2 = 1; Object.assign(a, { x: hx - 62, y: hy + 6, hx: hx - 62, hy: hy + 6 }); s.m.push({ ...a, id: s.nid++, x: hx + 62, hx: hx + 62, y: hy - 6, hy: hy - 6, tw2: 1, ln: undefined, nx: 0 }); }
  const b = dkMate(s, a); if (!b) return; if (a.la === 'sleep' && b.la === 'sleep' && a.lw0 !== b.lw0) { b.mhp = a.mhp; b.dmg = a.dmg; b.hp = a.hp; b.exp = a.exp; b.lw0 = a.lw0; }
  for (const [p, q] of [[a, b], [b, a]]) if (p.la === 'sleep' && q.la === 'roar' && q.lt < .3) { p.la = 'roar'; p.lt = 0; p.nx = 1.6; }
  if (a.la !== 'down' && b.la !== 'down' && a.la !== 'sleep' && a.la !== 'special') { const d = dist(a, b); if (d < 96) { const k = Math.min(3, (96 - d) / 2), ux = (a.x - b.x) / (d || 1), uy = (a.y - b.y) / (d || 1) || .1; a.x += ux * k; a.y += uy * k; b.x -= ux * k; b.y -= uy * k; } }
}
function dkFell(s, m, ev) {   // hurtMinion에서: 짝이 서 있으면 눕기만 한다. 짝이 누워 있으면 함께 쓰러진다
  if (m.ty !== 'γ') return false; const o = dkMate(s, m); if (!o) return false; if (o.la === 'down') { dkEv(ev, 'both', o); o.hp = 0; return false; }
  Object.assign(m, { hp: 1, la: 'down', lt: 0, hid: 1, slow: 0, burn: 0, psn: 0, cq: 0 }); s.zn = s.zn.filter(z => z.src !== m.id); dkEv(ev, 'fell', m, { t: m.tw2 ? 1 : 0 }); return true;
}
function dkAct(s, m, ev) {   // stepChief 맨 앞: 이 보스를 여기서 다 움직였으면 true
  if (m.ty === 'α') { dkCrow(s, m, ev); return true; } if (m.ty === 'β') { dkRefl(s, m, ev); return false; }
  if (m.ty === '0' && m.la === 'skill2' && m.lt > .55 && !m.bl0 && !dkGot(s, 3)) {   // 안개 유령: 사라졌다가 영웅 곁에. 거미 그물이 있으면 못 한다
    m.bl0 = 1; const p = s.p[m.tj | 0] && s.p[m.tj | 0].hp > 0 ? s.p[m.tj | 0] : dkUp(s)[0], h = { x: m.hx, y: m.hy }; if (p) { const a = Math.atan2(p.y - m.hy, p.x - m.hx), d = Math.min(lairC().stay, Math.max(0, dist(p, h) - 50)); m.x = m.hx + Math.cos(a) * d; m.y = m.hy + Math.sin(a) * d; dkEv(ev, 'blink', m, { b: m.id }); }
  } else if (m.la !== 'skill2') m.bl0 = 0;
  if (m.ty !== 'γ' || m.la !== 'down') return false; const D = CF.wave.dark.down; m.lt += DT; m.stun = m.kt = 0; m.hp = Math.max(1, m.mhp * .5 * m.lt / D);
  if (m.lt >= D) { Object.assign(m, { la: 'roar', lt: 0, hid: 0, nx: 1, hp: m.mhp * .5 }); dkEv(ev, 'rise', m, { t: m.tw2 ? 1 : 0 }); } return true;
}
const dkTurn = (m, a) => { if (m.ty !== 'β') return a; const d = angD(a - m.fa), k = CF.wave.dark.mirr.turn * DT; return m.fa + Math.max(-k, Math.min(k, d)); };   // 거울 기사는 천천히 돈다: 붙어서 돌면 등을 잡는다
function stepDark(s, ev) {   // stepLair 맨 앞 (틈 안에서는 안 부른다)
  dkTwins(s); dkMobs(s); const D = CF.wave.dark.stone;
  for (let i = 0; i < heroN(s); i++) { const p = s.p[i]; if (p.wc > 0) p.wc = Math.max(0, p.wc - DT); if (p.hp > 0) DK_ST.forEach((q, k) => { if (!((s.lt || 0) >> k & 1) && dist(p, q) < D.on) { s.lt = (s.lt || 0) | 1 << k; dkEv(ev, 'stone', q, { i: k }); } }); }
}
const dkNear = p => dist(p, { x: W / 2, y: H / 2 }) < CF.wave.dark.stone.r, dkWarpOk = (s, i, k) => { const p = s.p[i]; return !s.rf && !s.dl && !s.camp && p.hp > 0 && !(p.wc > 0) && !(p.stun > 0) && !(p.root > 0) && dkNear(p) && !!((s.lt || 0) >> k & 1); };
function dkWarp(s, i, k, ev) {   // 길돌: 본진 가까이에서 켜 둔 돌로 한 번에 간다
  const p = s.p[i], q = DK_ST[k]; if (!q || !dkWarpOk(s, i, k)) return; dkEv(ev, 'warp', p, { b: i, i: k, u: q.x, v: q.y }); if (p.spin) endWhirl(p, spinSl(p)); Object.assign(p, { x: q.x, y: q.y, cx: undefined, dashT: 0, teleT: 0, tb: 0, kt: 0, pend: null, hq: null, hm: 0, wc: CF.wave.dark.stone.cd }); p.tp = (p.tp || 0) + 1; clampP(p); p.cx = undefined;
}
// ---- 유물: 마지막 싸움(틈 안)에서 하나를 한 번씩, 함께 나눠 쓴다. 가진 유물은 용의 비늘도 벗긴다 ----
// s.rl = { u 쓴 것(비트), sc 남은 비늘, q 벗길 차례, z 수정 방패 자리 [x, y, 끝], fog 안개 등불 끝, mir 거울을 든 영웅 + 1, mt 되돌린 뒤 무적 끝, two 쌍둥이 뿔 [끝, 영웅], net 그물 끝, on 용이 나온 때 }
const rlUsed = (s, k) => s.rl.u >> k & 1, dkDragon = s => s.m.find(m => m.ty === 'Y' && m.hp > 0);
const rlOk = (s, k) => !!s.rl && !s.over && dkGot(s, k) && !rlUsed(s, k) && (k !== 3 && k !== 6 || !!dkDragon(s)) && (k !== 5 || (s.rl.u & ~32) > 0);
function rlUse(s, i, k, back, ev) {   // back: 도둑의 주머니(5)로 되찾을 유물
  const p = s.p[i], F = s.rl, C = CF.wave.dark.relic, no = () => dkEv(ev, 'rlno', p, { b: i, i: k }); if (!F || s.camp || !(p.hp > 0) || !rlOk(s, k)) return no(); const y = dkDragon(s), up = s.p.filter((q, j) => j < heroN(s) && q.hp > 0), o = {};
  if (k === 5) { if (!(back >= 0) || back === 5 || !rlUsed(s, back)) return no(); F.u &= ~(1 << back); o.j = back; }
  if (k === 0) for (const q of up) q.hp = Math.min(q.mhp, q.hp + q.mhp * C.heal);
  if (k === 1) for (let j = 0; j < C.wolf.n; j++) { const a = j / C.wolf.n * PI2, hp = p.mhp * C.wolf.hp; s.m.push({ id: s.nid++, tm: i, ty: 'W', summon: 1, own: i, syn: 0, x: p.x + Math.cos(a) * 58, y: p.y + Math.sin(a) * 58, hp, mhp: hp, dmg: ATK_DMG * lvScale(p.lv) * C.wolf.d, kl: 1, rng: MT.W.rng, life: C.wolf.t, life0: C.wolf.t, cd: .2 + j * .08, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 }); }
  if (k === 2) F.z = [Math.round(p.x), Math.round(p.y), s.time + C.dome.t]; if (k === 4) F.fog = s.time + C.fog; if (k === 6) F.mir = i + 1; if (k === 7) F.two = [s.time + C.two, i];
  if (k === 3) { F.net = s.time + C.net; y.tired = C.net; y.nb = 0; y.nx = 1; y.call = 0; s.zn = s.zn.filter(q => q.src !== y.id); o.u = Math.round(y.x); o.v = Math.round(y.y); }
  F.u |= 1 << k; dkEv(ev, 'rl', p, { b: i, i: k, ...o });
}
function dkUse(s, i, n, ev) { if (!DARKM) return; if (n > 40) return dkWarp(s, i, n - 41, ev); if (n > 30) return rlUse(s, i, 5, n - 31, ev); if (n > 20) rlUse(s, i, n - 21, -1, ev); }   // inp.it 21~28 유물 · 31~38 주머니로 되찾기 · 41~48 길돌
function rlWard(s, j, dr, ev) {   // 이 영웅이 지금 안 맞는가. dr: 용의 공격
  const F = s.rl, p = s.p[j], C = CF.wave.dark.relic; if (s.time < F.fog || s.time < F.mt) return true; if (!dr) return false;
  if (F.z && s.time < F.z[2] && Math.hypot(p.x - F.z[0], p.y - F.z[1]) < C.dome.r) { if (!(F.zt > s.time)) { F.zt = s.time + .3; dkEv(ev, 'ward', p); } return true; }
  const y = dkDragon(s); if (!F.mir || !y) return false; const b = F.mir - 1; F.mir = 0; F.mt = s.time + .35; dkEv(ev, 'mir', p, { u: Math.round(y.x), v: Math.round(y.y) }); hurtMinion(s, y, y.mhp * C.mir, b, ev, 1); return true;
}
let DKRE = 0; function rlTwo(s, m, d, by) { const F = s.rl; if (!DKRE && F.two && s.time < F.two[0] && by === F.two[1] && !m.summon && d >= 1) (F.h = F.h || []).push([m, d, s.time + .14]); }   // 쌍둥이 뿔: 조금 뒤 한 번 더
function stepRelic(s, ev) {   // stepRift 맨 앞
  const C = CF.wave.dark.relic; if (!s.rl) s.rl = { u: 0, sc: C.scale, q: [], z: null, fog: 0, mir: 0, mt: 0, two: null, net: 0, on: 0 }; const F = s.rl, y = dkDragon(s);
  if (F.h && F.h.length) { const H = F.h.filter(h => s.time >= h[2]); F.h = F.h.filter(h => s.time < h[2]); DKRE = 1; try { for (const [m, d] of H) if (m.hp > 0) hurtMinion(s, m, d, F.two[1], ev, 1); } finally { DKRE = 0; } }
  if (y && !F.on) { F.on = s.time; let n = 0; for (let k = 0; k < DK_LN; k++) if (dkGot(s, k)) for (let j = 0; j < (k === 6 ? 2 : 1) && n < C.scale; j++) F.q.push([k, s.time + 1.6 + .55 * n++]); }   // 용이 나타나면 유물이 하나씩 비늘을 벗긴다. 거울 조각은 두 겹
  if (y && F.q.length && s.time >= F.q[0][1]) { const k = F.q.shift()[0]; F.sc--; dkEv(ev, 'cut', y, { i: k }); }
}
const packDk = s => { const F = s.rl, t = v => v > s.time ? r1(v - s.time) : 0; return [s.lt || 0, s.p.map(p => Math.ceil(p.wc || 0)), F ? [F.u, F.sc, F.z && F.z[2] > s.time ? [F.z[0], F.z[1], t(F.z[2])] : 0, t(F.fog), F.mir, F.two ? t(F.two[0]) : 0, F.two && t(F.two[0]) ? F.two[1] : 0, t(F.net), F.on ? 1 : 0] : 0]; };
function unpackDk(s, a) { if (!a) return; s.lt = a[0]; s.p.forEach((p, i) => { p.wc = a[1][i] || 0; }); const F = a[2], t = v => v ? s.time + v : 0; s.rl = F ? { u: F[0], sc: F[1], q: [], z: F[2] ? [F[2][0], F[2][1], t(F[2][2])] : null, fog: t(F[3]), mir: F[4], mt: 0, two: F[5] ? [t(F[5]), F[6]] : null, net: t(F[7]), on: F[8] } : null; }

// ---------- 스킬 융합 (시안 80 가, 2026-12-25 사용자) ----------
// 라인전은 레벨 카드, 웨이브는 야영지에서 3레벨 스킬 둘을 합친다. 화면은 fuse.js, 이펙트는 fx80.js, 수치는 CFG.fuse. 칸 sl.fu = 뒤 스킬. 앞 스킬이 처음 맞히는 순간 뒤 스킬의 끝 효과가 붙는다 ----
// 자리에 생기는 효과(once)는 한 번 쓸 때 한 번, 맞은 적에게 붙는 효과는 적마다 한 번 (체력·막은 세 명까지)
const FU = {
  boom: { n: '터짐', a: '터지는', c: '#ffb02e', once: 1, t: '맞힌 자리가 크게 터져요' },
  fire: { n: '불바닥', a: '불타는', c: '#ff6a2a', once: 1, t: '맞힌 자리가 {s}초 동안 불타요' },
  slow: { n: '느려짐', a: '얼리는', c: '#6fc8ff', t: '맞은 적이 {s}초 동안 느려져요' },
  bind: { n: '묶기', a: '묶는', c: '#ffd447', t: '맞은 적이 {s}초 동안 묶여요' },
  pull: { n: '당기기', a: '당기는', c: '#b583ff', t: '맞은 적을 내 쪽으로 끌어와요' },
  push: { n: '밀치기', a: '밀치는', c: '#c9f0ff', t: '맞은 적을 멀리 밀어내요' },
  heal: { n: '체력 되찾기', a: '회복하는', c: '#55e07c', t: '맞힌 적마다 내 체력이 차요 (3명까지)' },
  shield: { n: '막 얻기', a: '막 두르는', c: '#4b93ff', t: '맞힌 적마다 나에게 막이 생겨요 (3명까지)' },
  split: { n: '옆으로 튐', a: '튀는', c: '#59f2f0', once: 1, t: '옆에 있는 적 둘에게 튀어요' },
  minion: { n: '졸개 부르기', a: '해골 부르는', c: '#efe3bd', once: 1, t: '맞힌 자리에 해골이 서서 {s}초 동안 싸워요' },
  haste: { n: '빨라지기', a: '날쌘', c: '#b6ff4d', once: 1, t: '맞히면 내가 {s}초 동안 빨라져요' },
  weak: { n: '약하게 하기', a: '약하게 하는', c: '#e06be0', t: '맞은 적이 {s}초 동안 더 아파요' },
  psn: { n: '중독', a: '독 묻은', c: '#8bd12f', t: '맞은 적이 {s}초 동안 조금씩 아파요' },
  seal: { n: '봉인', a: '봉인하는', c: '#9a7bff', t: '맞은 적이 {s}초 동안 스킬을 못 써요' },
  rev: { n: '거꾸로 걷기', a: '헷갈리는', c: '#ff8ad0', t: '맞은 적이 {s}초 동안 반대로 걸어요' },
  lift: { n: '띄우기', a: '띄우는', c: '#8ff0d8', t: '위로 떴다가 떨어지면 {s}초 동안 기절해요' },
  mana: { n: '마나 빼앗기', a: '마나 훔치는', c: '#3f8cff', t: '맞은 상대의 마나를 {v} 빼앗아 와요' },
  swap: { n: '자리 바꾸기', a: '자리 바꾸는', c: '#ffa9f5', once: 1, t: '맞은 상대와 내 자리가 서로 바뀌어요' },
  bomb: { n: '시한폭탄', a: '폭탄 붙이는', c: '#ff5a4a', once: 1, t: '폭탄이 붙어서 {s}초 뒤에 터져요' },
  echo: { n: '메아리', a: '메아리치는', c: '#9fe0ff', once: 1, t: '{s}초 뒤 그 자리를 절반 세기로 또 쳐요' },
  hide: { n: '숨기', a: '숨는', c: '#b9c3d6', once: 1, t: '맞히면 내가 {s}초 동안 안 보여요' },
  post: { n: '길 막기', a: '길 막는', c: '#bfefff', once: 1, t: '맞은 적 뒤에 얼음 기둥이 솟아 {s}초 동안 막아요' },
  load: { n: '다시 장전', a: '금방 돌아오는', c: '#ffe45c', once: 1, t: '맞히면 이 스킬이 {s}초 빨리 돌아와요' },
  dark: { n: '정전', a: '깜깜한', c: '#7a6f9b', t: '맞은 상대의 화면이 {s}초 동안 캄캄해져요' }
};
// 뒤에 놓았을 때 붙는 효과 (docs/설계/융합구분.md). FU_F: 앞에도 놓을 수 있는 스킬
const FU_F = {
  boom: 'mbolt strike drop stars ball', fire: 'buck rain spread', slow: 'fissure tremor heavy recoil cloud', bind: 'smash hammer chain freeze tStun twist rope frog fstar pillar',
  pull: 'boomer hook swap gravity flip', push: 'thrust magma bolt tide', split: 'whirl arrows homing split tZap', haste: 'rush leap iorb', weak: 'stab snipe silence tCurse tBurn finish revw'
}, FU_B = {
  boom: 'tnt fwork', fire: 'ember lens', slow: 'wire', bind: 'trap icetag', push: 'shout', heal: 'rewind rooted orb drain', shield: 'barrier guard mirror wall hold counter gates pal',
  minion: 'turret skel sprite wolf golem dummy hawk black', haste: 'tele sprint roll blink2 ghost drum backst', weak: 'pass'
}, FU_OF = {}, FU_FRONT = [], FUK = Object.keys(FU);
for (const [M, f] of [[FU_F, 1], [FU_B, 0]]) for (const k in M) for (const id of M[k].split(' ')) { FU_OF[id] = k; if (f) FU_FRONT.push(id); }
const fuCd = id => SK[id].cd || 0;
const fuName = (a, b) => { if (SF_A.includes(a)) return SF_S[a + '+' + b] || SF_T[b][0] + ' ' + SF_M[a]; const e = FU_OF[b], n = SK[a].n; return (n.startsWith(FU[e].a) ? '더 ' : '') + FU[e].a + ' ' + n; };
const slName = sl => sl.fu && !isMy(sl.id) ? fuName(sl.id, sl.fu) : SK[sl.id].n;
const fuTxt = (b, a) => { if (SF_A.includes(a)) return SF_T[b][1]; const E = FU[FU_OF[b]]; return (MV_F.includes(a) && MV_T[FU_OF[b]] || E.t).replace('{s}', E.s); };   // 뒤 스킬 b의 효과. 앞 스킬 a를 알면 그에 맞는 말로
const fuCol = b => FU_OF[b] ? FU[FU_OF[b]].c : SF_T[b][2];
// 합칠 수 있는가: a 앞에 놓을 칸, b 뒤에 놓을 칸. p.fn = 이 판에서 합칠 수 있는 횟수
const fuFull = p => p.sk.filter(x => x.fu).length >= (p.fn || 0);
const fuCan = (x, back) => !!x && !x.fu && x.lv >= CF.fuse.lv && (back ? !!FU_OF[x.id] || SF_B.includes(x.id) : FU_FRONT.includes(x.id) || MV_F.includes(x.id) || SF_A.includes(x.id));
// 이 둘이 합쳐지나: 소환수 앞에는 소환수의 힘만, 이동 스킬끼리는 안 된다 (2026-12-28 사용자)
const fuOk = (a, b) => a !== b && (SF_A.includes(a) ? SF_B.includes(b) : (FU_FRONT.includes(a) || MV_F.includes(a)) && !!FU_OF[b] && !(MV_ALL.includes(a) && MV_ALL.includes(b)));
const fuPairs = p => fuFull(p) ? [] : p.sk.flatMap((x, a) => fuCan(x) ? p.sk.map((y, b) => a !== b && fuCan(y, 1) && fuOk(x.id, y.id) ? [a, b] : null).filter(Boolean) : []);
// ---------- 이동 스킬이 앞에 오는 융합 (2026-12-28 사용자: 이동 스킬 + 다른 스킬만) ----------
// 움직임은 그대로이고, 도착한 순간(질주·유령 질주는 누른 순간) 그 자리에 뒤 스킬의 끝 효과가 난다. 돌진 베기·사슬 도약·환영 구슬은 맞히는 스킬이라 예전처럼 맞는 순간에 붙는다
const MV_F = ['roll', 'tele', 'blink2', 'sprint', 'ghost', 'pal'], MV_ALL = [...MV_F, 'rush', 'leap', 'iorb', 'drum', 'backst'];
const MV_T = { boom: '도착한 자리가 크게 터져요', fire: '도착한 자리가 {s}초 동안 불타요', slow: '도착한 자리의 적이 {s}초 동안 느려져요', bind: '도착한 자리의 적이 {s}초 동안 묶여요', pull: '도착한 자리로 적을 끌어와요', push: '도착한 자리의 적을 멀리 밀어내요', split: '도착하면 가까운 적 둘을 때려요', weak: '도착한 자리의 적이 {s}초 동안 더 아파요', heal: '도착하면 내 체력이 차요', shield: '도착하면 나에게 막이 생겨요', minion: '도착한 자리에 해골이 서서 {s}초 동안 싸워요' };
function mvLand(s) {
  for (let i = 0; i < s.p.length; i++) {
    const p = s.p[i], a = p.mvF; if (!a) continue; if (p.hp <= 0) { p.mvF = 0; continue; } if (p.teleT > 0 || p.dashT > 0 || (a === 'pal' && p.kt > 0)) continue;
    p.mvF = 0; const sl = slotOf(p, a), e = sl && sl.fu && FU_OF[sl.fu]; if (!e) continue; const Q = s.fq || (s.fq = []);
    if (['boom', 'fire', 'minion', 'split', 'heal', 'shield'].includes(e)) Q.push({ i, e, a, t: { hp: 0, ty: '-', id: 0 }, x: p.x, y: p.y });
    else for (const t of foesIn(s, i, p.x, p.y, CF.fuse.mv.r)) if (!(!t.ty && ghostInv(t))) Q.push({ i, e, a, t, x: t.x, y: t.y });
  }
}

// ---------- 소환 융합 (시안 113, 2026-12-28 사용자) ----------
// 앞 소환수가 크고 센 한 마리가 되고 뒤 스킬이 힘 하나를 준다. 라인전과 웨이브(융합이 있는 모드)만. m.sf = 힘 번호(SF_B의 자리 + 1, 손님에게는 net.js snapOf의 표시로), 수치는 CFG.fuse.sum, 모습은 sumfuse.js
const SF_A = ['skel', 'sprite', 'wolf', 'golem', 'hawk', 'turret', 'dummy'], SF_B = ['skel', 'sprite', 'wolf', 'golem', 'hawk', 'turret', 'dummy', 'shadow', 'fwork', 'black'];   // SF_B는 맨 뒤에만 넣는다
const SF_M = { skel: '해골 대장', sprite: '해골 명사수', wolf: '대왕 늑대', golem: '큰 골렘', hawk: '큰 매', turret: '큰 포탑', dummy: '큰 허수아비' };
const SF_S = { 'golem+turret': '대포 골렘', 'wolf+hawk': '날개 늑대', 'skel+black': '해골 왕', 'dummy+fwork': '폭탄 허수아비' };   // 새 몸을 가진 특별한 짝
const SF_T = {
  skel: ['되살아나는', '쓰러져도 한 번 다시 일어나요', '#efe6cf'], sprite: ['궁수를 부르는', '적을 잡으면 해골 궁수가 한 마리 태어나요', '#c98b4a'], wolf: ['성난', '붉은 기운이 돌고 걷기와 공격이 25% 빨라져요', '#ff5a44'],
  golem: ['단단한', '받는 피해가 25% 줄어요', '#b59a78'], hawk: ['내려찍는', '5초마다 둘레의 적을 한꺼번에 때려요', '#e0a860'], turret: ['휩쓰는', '때릴 때마다 옆의 적까지 함께 맞아요', '#a77bff'],
  dummy: ['약 올리는', '3초마다 적들이 이 소환수를 때리게 하고, 쓰러질 때 크게 터져요', '#f0cf6a'], shadow: ['그림자 두른', '때릴 때마다 그림자가 한 번 더 때려요', '#8d74d6'], fwork: ['터지는', '쓰러지거나 시간이 다 되면 터져요', '#ff8a34'], black: ['검은 활의', '멀리서 쏘고 공격력이 올라요', '#9a6bff']
};
let SFK = 0;   // 지금 때리는 융합 소환수의 번호 (누가 잡았는지)
const sfOf = sl => sl && sl.fu && SF_A.includes(sl.id) ? SF_B.indexOf(sl.fu) + 1 : 0, sfRng = (m, r) => m.sf === 10 ? Math.max(r, CF.fuse.sum.black.rng) : r;
function sfMake(s, i, sl, m, n) {   // 방금 나온 한 마리를 합친 몸으로. n: 원래 나오던 마리 수
  const C = CF.fuse.sum, p = s.p[i]; m.sf = sfOf(sl); m.sfl = lvScale(p.lv) * (1 + LV_PW * (sl.pw || 0)); m.hp *= n * C.hp; m.mhp = m.hp; m.dmg = (m.dmg || 0) * n * C.d * (m.sf === 10 ? 1 + C.black.d : 1); m.sft = m.sf === 7 ? .4 : 1; m.syn = 0;
}
const sfEv = (m, n, ev, o) => ev.push({ k: 'sx', w: 'sf', n, a: m.tm, b: m.id, x: Math.round(m.x), y: Math.round(m.y), ...o });
// 융합 소환수가 주는 피해: 영웅·몬스터 모두. 다른 상태(지금 스킬·지금 때리는 것)를 건드리지 않게 비웠다가 되돌린다
function sfHurt(s, m, L, d, ev) {
  const c = CUR, k = SFK, a = AREA, r = SRC; CUR = m; SFK = m.id; AREA = 1; SRC = '';
  try { for (const t of L) { if (t.hp <= 0) continue; if (t.ty) hurtMinion(s, t, d * VS_MINION, m.tm, ev); else if (immune(t)) immuneFx(s, t, ev); else if (!ghostInv(t)) { const j = s.p.indexOf(t); hby(s, j, m.tm); hurtPlayer(s, j, d, ev); } } } finally { CUR = c; SFK = k; AREA = a; SRC = r; }
}
const sfFoes = (s, m, x, y, r) => foesIn(s, m.tm, x, y, r).filter(t => t.ty ? spot(t) && sumFoe(s, t, m.tm) : !hid(t));
function sfHit(s, m, t, d, ev) {   // 한 대 때린 뒤: 휩쓸기와 그림자
  const C = CF.fuse.sum;
  if (m.sf === 6) { sfHurt(s, m, sfFoes(s, m, t.x, t.y, C.turret.r).filter(q => q !== t).slice(0, C.turret.n), d * C.turret.k, ev); sfEv(m, 6, ev, { x: Math.round(t.x), y: Math.round(t.y) }); }
  else if (m.sf === 8) { m.shT = C.shadow.t; m.shG = t; m.shD = d * C.shadow.k; }
}
function sfShot(s, q, t, ev) { const m = q.sm && s.m.find(m => m.id === q.sm); if (m) sfHit(s, m, t, q.dmg, ev); }
function sfBolt(s, m, t, ev) { const a = dirTo(m, t), V = 520; m.ak ^= 1; s.pr.push({ id: s.nid++, o: m.tm, x: m.x + a[0] * 16, y: m.y + a[1] * 16, vx: a[0] * V, vy: a[1] * V, life: (CF.fuse.sum.black.rng + 60) / V, dmg: m.dmg, el: '', r: 8, sk: 'auto', sm: m.id }); }
function sfBoom(s, m, D, n, ev) { sfEv(m, n, ev, { r: D.r }); sfHurt(s, m, sfFoes(s, m, m.x, m.y, D.r), D.d * m.sfl, ev); }
function sfGone(s, m, killed, ev) { const C = CF.fuse.sum; if (m.sfD) return; m.sfD = 1; if (m.sf === 9) sfBoom(s, m, C.fwork, 9, ev); else if (m.sf === 7 && killed) sfBoom(s, m, C.dummy, 7, ev); }
function sfRise(s, m, ev) { if (m.sf !== 1 || m.rv) return false; m.rv = 1; m.hp = m.mhp * CF.fuse.sum.skel.hp; m.burn = m.psn = m.slow = m.stun = 0; sfEv(m, 1, ev); return true; }
// 적이 쓰러졌을 때: 잡은 소환수가 궁수를 낳는다. 때리지 않는 허수아비는 곁에서 쓰러지면 낳는다
function sfKill(s, t, ev) {
  if (t.summon || t.ty === 'C') return; const C = CF.fuse.sum.sprite;
  for (const m of s.m) {
    if (m.sf !== 2 || m.hp <= 0 || !foes(s, t.tm, m.tm) || !(m.id === SFK || (m.ty === 'X' && dist(m, t) <= C.near))) continue;
    const own = mySum(s, m.tm); if (own.length >= SUM_MAX || own.filter(q => q.kid === m.id).length >= C.max) continue;
    const hp = C.hp * m.sfl; s.m.push({ id: s.nid++, tm: m.tm, ty: 'P', summon: 1, syn: 0, kid: m.id, own: m.own, x: t.x, y: t.y, hp, mhp: hp, dmg: C.d * m.sfl, rng: MT.P.rng, life: C.life, life0: C.life, cd: .6, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
    sfEv(m, 2, ev, { x: Math.round(t.x), y: Math.round(t.y) }); return;
  }
}
function sfStep(s, m, ev) {   // 매 칸, 소환수가 움직이기 전
  const C = CF.fuse.sum, D = C[SF_B[m.sf - 1]]; if (m.tn > 0) m.tn -= DT;
  if (m.shT > 0 && (m.shT -= DT) <= 0 && m.shG) { const t = m.shG; m.shG = null; if (t.hp > 0) { sfHurt(s, m, [t], m.shD, ev); sfEv(m, 8, ev, { x: Math.round(t.x), y: Math.round(t.y) }); } }
  if (m.stun > 0) return; m.sft -= DT;
  if (m.sf === 5 && m.sft <= 0) { const L = sfFoes(s, m, m.x, m.y, D.r); if (L.length) { m.sft = D.t; sfEv(m, 5, ev, { r: D.r }); sfHurt(s, m, L, D.d * m.sfl, ev); } }
  else if (m.sf === 7 && m.sft <= 0) { m.sft = D.t; m.tn = D.on; sfEv(m, 0, ev, { r: D.pull }); }
  if (m.ty !== 'X' || ![3, 6, 8, 10].includes(m.sf)) return;   // 허수아비 몸은 때리지 않으니 힘이 대신 움직인다
  const X = C.doll, near = r => { const c = { x: m.x, y: m.y }; return sfFoes(s, m, m.x, m.y, r).filter(t => t.ty !== 'F').sort((a, b) => dist(c, a) - dist(c, b))[0]; };
  m.dmg = X.d * m.sfl; m.xt = (m.xt || 0) - DT;
  if (m.sf === 3) { const t = near(X.see); if (!t) return; if (dist(m, t) - gapR(t) > 34) { const a = dirTo(m, t); m.x += a[0] * X.v * DT; m.y += a[1] * X.v * DT; } else if (m.xt <= 0) { m.xt = X.cd; m.ak ^= 1; sfHurt(s, m, [t], m.dmg, ev); } return; }
  if (m.xt > 0) return; const t = near(m.sf === 10 ? C.black.rng : X.near); if (!t) return; m.xt = X.cd;
  if (m.sf === 10) { sfBolt(s, m, t, ev); return; } m.ak ^= 1; sfHurt(s, m, [t], m.dmg, ev); if (m.sf === 6) sfHit(s, m, t, m.dmg, ev); else sfEv(m, 8, ev, { x: Math.round(t.x), y: Math.round(t.y) });
}

// 앞 칸에 합친다. 단계는 둘 중 높은 쪽. 뒤 칸은 새 스킬을 고를 때까지 그대로 두었다가 바꾼다 (버튼 자리가 안 움직이게)
function fuse(s, i, a, b, ev) {
  const p = s.p[i], x = p.sk[a], y = p.sk[b]; if (a === b || fuFull(p) || !fuCan(x) || !fuCan(y, 1) || !fuOk(x.id, y.id)) return false;
  if (y.lv > x.lv) Object.assign(x, { lv: y.lv, pw: y.pw, ef: y.ef });
  x.fu = y.id; ev.push({ k: 'fs', b: i, a: SKI.indexOf(x.id), c: SKI.indexOf(y.id) }); return true;
}
function slotSwap(p, k, id, lv) {   // 칸 하나를 새 스킬로 (lv 단계. 한 단계 넘게 주는 것은 웨이브뿐)
  const y = p.sk[k]; if (!y || y.fu || p.sk.some(x => x.id === id)) return false;
  if (spinOn(p, y.id)) endWhirl(p, y);
  p.sk[k] = newSlot(id); while (p.sk[k].lv < lv) upBoth(p.sk[k]); return true;
}
const offerFn = (p, cls) => twoCats(shuffle(poolOf(cls, p.cls).filter(id => !isAura(id) && !p.sk.some(x => x.id === id || x.fu === id))), CARD_N);
const fuE = sl => isMy(sl.id) ? SK[sl.id].my.e : FU_OF[sl.fu];   // 칸에 붙은 끝 효과
function fuHit(s, i, t) {
  if (s.mode === 'wave') evHit(s, i, t);
  const p = s.p[i], sl = SRC && p ? slotOf(p, SRC) : null; if (!sl || !sl.fu) return;
  const c = p.fuC && p.fuC[sl.id], e = fuE(sl), E = FU[e]; if (!c || !E) return;
  if (bid(sl.id) === 'whirl' && s.time - c.at > 3.8) Object.assign(c, { at: s.time, got: [], one: 0, n: 0 });   // 계속 도는 스킬은 3.8초마다 다시
  if (E.once ? c.one : c.got.includes(t) || ((e === 'heal' || e === 'shield') && c.n >= 3)) return;
  c.one = 1; c.n++; c.got.push(t); (s.fq || (s.fq = [])).push({ i, e, a: sl.id, t, x: t.x, y: t.y });
}
function stepLate(s, ev) {   // 시한폭탄과 메아리: 정한 시간 뒤에 그 자리(폭탄은 붙은 적의 자리)를 한 번 더 친다
  if (!s.fl || !s.fl.length) return;
  for (const F of s.fl) {
    if (F.e === 'bomb' && F.g.hp > 0) { F.x = F.g.x; F.y = F.g.y; } if ((F.t -= DT) > 0) continue;
    AREA = 1; for (const q of foesIn(s, F.o, F.x, F.y, FU[F.e].r)) if (!(!q.ty && ghostInv(q))) hit(s, F.o, q, F.d, '', ev, { quiet: 1, noSo: 1, skillFx: 1 }); AREA = 0;
    ev.push({ k: 'sx', w: 'fu', a: F.o, e: FUK.indexOf(F.e), x: Math.round(F.x), y: Math.round(F.y), b: 0, z: 1 });
  }
  s.fl = s.fl.filter(F => F.t > 0);
}
const FU_STG = ['slow', 'bind', 'lift', 'pull', 'push', 'seal', 'rev', 'mana', 'swap', 'dark'];   // 용암괴수·얼음공주에게는 지침 점수가 되는 끝 효과
function stepFuse(s, ev) {   // 앞 스킬의 판정이 다 끝난 다음 칸에 붙인다 (서로 밀고 당기는 힘이 덮이지 않게)
  mvLand(s); const Q = s.fq || []; s.fq = []; SRC = ''; stepLate(s, ev);
  for (const { i, e, a, t, x, y } of Q) {
    const p = s.p[i], E = FU[e], L = lvScale(p.lv), big = t.ty === 'L' || t.ty === 'B' || t.ty === 'Y', live = t.hp > 0 && !immune(t), o = { k: 'sx', w: 'fu', a: i, e: FUK.indexOf(e), x: Math.round(x), y: Math.round(y), b: t.ty ? t.id : -(s.p.indexOf(t) + 1) };
    if (t.ty === 'L' && FU_STG.includes(e)) bossStag(s, e === 'slow' ? CF.boss.stag.slow : CF.boss.stag.push, ev);   // 보스는 묶이거나 밀리지 않는 대신 지침 막대가 찬다
    if (e === 'boom') { AREA = 1; for (const q of foesIn(s, i, x, y, E.r)) if (!(!q.ty && ghostInv(q))) hit(s, i, q, E.d * L, '', ev, { quiet: 1, noSo: 1, skillFx: 1 }); AREA = 0; }
    else if (e === 'fire') { const n = a === 'hook' ? Math.max(1, Math.min(3, Math.round(dist(p, { x, y }) / 110))) : 1; for (let k = 0; k < n; k++) (s.fz || (s.fz = [])).push({ id: s.nid++, o: i, x: x + (p.x - x) * k / n, y: y + (p.y - y) * k / n, t: E.s, acc: 0, d: E.d * L }); }   // 갈고리는 끌려온 길이 모두 불바닥
    else if (e === 'slow') { if (live && !big) { if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, E.v); t.slow = Math.max(t.slow || 0, E.s); } }
    else if (e === 'bind') { if (live && !big) { if (t.ty) t.stun = Math.max(t.stun || 0, E.s); else t.root = Math.max(t.root || 0, E.s); } }
    else if (e === 'pull' || e === 'push') { if (live && !big && !(t.rt > 0) && !stout(t)) { const v = dirTo(p, t), k = e === 'pull' ? -Math.max(0, Math.min(E.v, dist(p, t) - 60)) : E.v; t.dashT = 0; t.kx = v[0] * k / .22; t.ky = v[1] * k / .22; t.kt = .22; o.dx = r2(v[0]); o.dy = r2(v[1]); } }
    else if (e === 'heal') healP(p, E.v * L);
    else if (e === 'shield') { p.bar = Math.min(Math.max(p.bar || 0, E.v * 3 * L), (p.bar || 0) + E.v * L); p.barT = Math.max(p.barT || 0, E.s); }
    else if (e === 'split') {
      const N = foesIn(s, i, x, y, E.r).filter(q => q !== t && q.ty !== 'F' && !(!q.ty && ghostInv(q))).sort((A, B) => dist({ x, y }, A) - dist({ x, y }, B)).slice(0, 2); o.L = N.map(q => [Math.round(q.x), Math.round(q.y)]);
      for (const q of N) hit(s, i, q, Math.max(4, (SK[a].d || 8) * E.k) * L, '', ev, { quiet: 1, noSo: 1, skillFx: 1 });
    }
    else if (e === 'minion') {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0 && !isMach(m)); for (let n = 0; n < own.length + 1 - SUM_MAX; n++) own[n].hp = 0;
      const hp = E.hp * L; s.m.push({ id: s.nid++, tm: i, ty: 'S', summon: 1, syn: 0, x, y, hp, mhp: hp, dmg: E.d * L, rng: MT.S.rng, life: E.s, life0: E.s, cd: .5, own: i, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
    }
    else if (e === 'haste') p.fuH = E.s;
    else if (e === 'weak') { if (live) t.fuW = s.time + E.s; }
    else if (e === 'psn') { if (live) { t.psn = Math.max(1, t.psn || 0); t.psnT = E.s; t.psnD = Math.max(t.psnD || 0, E.d * L); t.psnBy = i; } }
    else if (e === 'seal') { if (live && !t.ty) { t.sil = Math.max(t.sil || 0, E.s); t.pend = null; } }
    else if (e === 'rev') { if (live && !t.ty) t.rev = Math.max(t.rev || 0, E.s); }
    else if (e === 'lift') { if (live && !stuck(t)) { lift(s, t, E.v, ev); if (t.hp > 0) t.stun = Math.max(t.stun || 0, E.v + E.s); } }
    else if (e === 'mana') { if (live && !t.ty) { const v = Math.min(t.mp, E.v); t.mp -= v; p.mp = Math.min(p.mmp, p.mp + v); o.v = Math.round(v); } }
    else if (e === 'swap') { if (live && !stuck(t) && p.hp > 0 && !flies(t)) { const X = p.x, Y = p.y; o.L = [[Math.round(X), Math.round(Y)], [Math.round(t.x), Math.round(t.y)]]; p.x = t.x; p.y = t.y; t.x = X; t.y = Y; p.kt = t.kt = 0; p.dashT = 0; clampP(p); p.tp = (p.tp || 0) + 1; if (!t.ty) { clampP(t); t.dashT = 0; t.tp = (t.tp || 0) + 1; } } }
    else if (e === 'bomb') (s.fl || (s.fl = [])).push({ id: s.nid++, e, o: i, g: t, b: o.b, x, y, t: E.s, d: E.d * L });
    else if (e === 'echo') (s.fl || (s.fl = [])).push({ id: s.nid++, e, o: i, b: 0, x, y, t: E.s, d: dmg2(p, slotOf(p, a) || { id: a, pw: 0 }) * E.k });
    else if (e === 'hide') p.hide = Math.max(p.hide || 0, E.s);
    else if (e === 'post') { const v = dirTo(p, t); s.fo.push({ id: s.nid++, k: 'wall', o: i, x: Math.round(x + v[0] * 58), y: Math.round(y + v[1] * 58), dx: r2(v[0]), dy: r2(v[1]), r: E.r, t: E.s, hp: E.hp }); }
    else if (e === 'load') { const q = slotOf(p, a); if (q) { if (spinOn(p, a) || again46(p, a)) q.rl = E.s; else q.cd = Math.max(0, q.cd - E.s); } }
    else if (e === 'dark') { if (live && !t.ty) t.dk = Math.max(t.dk || 0, E.s); }
    ev.push(o);
  }
  if (s.fz) { for (const F of s.fz) { F.t -= DT; F.acc += DT; if (F.acc >= .5) { F.acc -= .5; for (const q of foesIn(s, F.o, F.x, F.y, FU.fire.r, 1)) if (!(!q.ty && ghostInv(q))) hit(s, F.o, q, F.d, '', ev, { quiet: 1, dot: 1, noSo: 1, skillFx: 1 }); } } s.fz = s.fz.filter(F => F.t > 0); }
}

// ---------- 내가 만드는 스킬 (시안 82 나, 2026-12-25 사용자) ----------
// 아레나와 보스전에서 쓴다(보스전은 2026-12-28 사용자). 화면에는 "융합"이라고 쓴다. 모양 8 × 끝 효과 12 + 점수 10. 모양은 지금 있는 스킬(b)의 움직임을 쓰고 숫자만 다르다(CFG.my). 끝 효과는 융합(FU)을 그대로 쓴다
// 이름 번호는 영웅마다 셋(MY_ID): 앞 셋은 방장(과 혼자 할 때의 나), 그다음 셋씩은 손님이 저장한 1·2·3번 칸. SK[id].my = 만든 것, SK[id].bs = 모양이 되는 스킬. 화면과 저장은 my.js, 방에 들어갈 때 코드로 서로 알려 준다(game.js)
// far: 거리 점수가 늘리는 칸 · big: 크기 점수가 늘리는 칸 · pri: 추천 단추가 먼저 넣는 것 · w: 이름 추천에 쓰는 말
const MY_S = {
  ball: { n: '곧은 탄', t: '곧게 날아가 닿는 순간 터져요', w: ['구슬', '방울'], b: 'mbolt', pri: ['rg', 'cd'], far: ['rng'], big: ['r', 'ar'] },
  tri: { n: '세 갈래 탄', t: '세 발이 부채꼴로 퍼져요', w: ['세갈래', '세쌍둥이'], b: 'buck', pri: ['rg', 'cd'], far: ['rng'], big: ['r'] },
  back: { n: '부메랑', t: '갔다가 돌아오며 두 번 맞혀요', w: ['부메랑', '갈퀴'], b: 'boomer', pri: ['rg', 'cd'], far: ['rng'], big: ['r', 'ar'] },
  cut: { n: '앞 베기', t: '바로 앞을 넓게 베요', w: ['베기', '낫'], b: 'smash', pri: ['pw', 'cd'], far: ['rng'], big: ['ang'] },
  line: { n: '땅 가르기', t: '앞으로 길게 땅이 갈라져요', w: ['땅가름', '틈'], b: 'fissure', pri: ['rg', 'sz'], far: ['rng', 'len'], big: ['w', 'ar'] },
  drop: { n: '하늘에서 떨어뜨리기', t: '고른 자리에 조금 뒤 떨어져요', w: ['별똥별', '별'], b: 'drop', pri: ['sz', 'pw'], far: ['rng'], big: ['r'] },
  dash: { n: '돌진', t: '앞으로 달려들며 부딪쳐요', w: ['돌진', '박치기'], b: 'rush', pri: ['pw', 'cd'], far: ['t'], big: ['hr'] },
  wave: { n: '둘레 파동', t: '내 둘레를 한 번에 쳐요', w: ['파동', '고리'], b: 'hammer', pri: ['sz', 'pw'], far: [], big: ['rng'], no: '내 둘레를 쳐서 거리가 없어요' },
  three: { n: '연달아 세 발', t: '같은 쪽으로 세 발을 이어 쏴요', w: ['세발', '연발'], b: 'arrows', pri: ['rg', 'cd'], far: ['rng'], big: ['r', 'ar'] },
  homing: { n: '따라가는 탄', t: '느리지만 적을 따라 휘어져요', w: ['길잡이', '반딧불'], b: 'homing', pri: ['pw', 'cd'], far: ['rng'], big: ['r'] },
  burst: { n: '흩어지는 탄', t: '맞으면 여섯 조각으로 튀어요', w: ['폭죽', '씨앗'], b: 'split', pri: ['pw', 'cd'], far: ['rng'], big: ['r', 'ar'] },
  orb: { n: '느린 구슬', t: '다시 누르면 구슬 자리로 옮겨가요', w: ['달구슬', '풍등'], b: 'iorb', pri: ['cd', 'rg'], far: ['rng'], big: ['r', 'ar'] },
  rock: { n: '굴러가는 바위', t: '적을 밀면서 굴러가요', w: ['바위', '눈덩이'], b: 'magma', pri: ['rg', 'sz'], far: ['rng'], big: ['r', 'ar'] },
  stab: { n: '세 번 찌르기', t: '앞을 빠르게 세 번 찔러요', w: ['찌르기', '송곳'], b: 'stab', pri: ['pw', 'rg'], far: ['rng'], big: ['ang'] },
  spin: { n: '빙글빙글 돌기', t: '다시 누를 때까지 돌며 베요', w: ['팽이', '맴돌이'], b: 'whirl', pri: ['sz', 'pw'], far: [], big: ['rng'], no: '내 둘레를 쳐서 거리가 없어요' },
  kick: { n: '쏘고 물러나기', t: '쏘면서 나는 뒤로 물러나요', w: ['뒷걸음', '반동'], b: 'recoil', pri: ['rg', 'cd'], far: ['rng'], big: ['r', 'ar'] },
  jump: { n: '맞히고 날아가기', t: '맞은 적 앞으로 내가 날아가요', w: ['도약', '독수리'], b: 'leap', pri: ['rg', 'cd'], far: ['rng'], big: ['r', 'ar'] },
  pil: { n: '솟는 기둥', t: '앞으로 기둥이 하나씩 솟아요', w: ['기둥', '죽순'], b: 'pillar', pri: ['sz', 'pw'], far: ['len', 'rng', 'step'], big: ['r'] },
  tide: { n: '넓은 물결', t: '넓은 물결이 앞으로 밀려가요', w: ['물결', '파도'], b: 'tide', pri: ['rg', 'sz'], far: ['len'], big: ['w'] },
  twist: { n: '회오리', t: '지나가며 적을 살짝 띄워요', w: ['회오리', '소용돌이'], b: 'twist', pri: ['rg', 'sz'], far: ['rng'], big: ['r', 'ar'] },
  rain: { n: '쏟아지는 비', t: '고른 자리에 3초 동안 쏟아져요', w: ['소나기', '우박'], b: 'rain', pri: ['sz', 'pw'], far: ['rng'], big: ['r'] },
  cloud: { n: '따라오는 먹구름', t: '적을 따라다니며 비를 뿌려요', w: ['먹구름', '비구름'], b: 'cloud', pri: ['pw', 'sz'], far: ['rng'], big: ['r'] },
  loon: { n: '띄워 두는 풍선', t: '놓아 두고 기본 공격으로 멀리서 터뜨려요', w: ['풍선', '방울'], b: 'ball', pri: ['pw', 'sz'], far: ['rng'], big: ['r'] },
  tri3: { n: '점 세 개', t: '세 번 눌러 세모를 만들면 터져요', w: ['세모', '삼각별'], b: 'stars', pri: ['pw', 'cd'], far: [], big: [], no: '내가 놓는 만큼 넓어져요' }
};
const MY_E = { boom: ['tnt', '펑펑'], fire: ['ember', '불꽃'], slow: ['heavy', '서리'], bind: ['chain', '사슬'], pull: ['hook', '달빛'], push: ['shout', '돌풍'], heal: ['orb', '새싹'], shield: ['barrier', '방울'], split: ['homing', '갈래'], minion: ['skel', '해골'], haste: ['sprint', '바람'], weak: ['tCurse', '독안개'], psn: ['tCurse', '독버섯'], seal: ['silence', '자물쇠'], rev: ['revw', '어질'], lift: ['twist', '깃털'], mana: ['tBurn', '도둑'], swap: ['swap', '바꿔'], bomb: ['tnt', '째깍'], echo: ['shadow', '메아리'], hide: ['stealth', '안개'], post: ['wall', '얼음'], load: ['rewind', '번개'], dark: ['veil', '깜깜'] };
// 모양 묶음과 끝 효과 묶음 (고르는 화면의 탭), 안 어울리는 짝과 까닭
const MY_ST = { '탄': 'ball tri back three homing burst orb rock', '몸으로': 'cut dash wave stab spin kick jump', '땅': 'line pil tide twist', '하늘·설치': 'drop rain cloud loon tri3' };
const MY_ET = { '더 아프게': 'boom fire split psn bomb echo weak', '못 움직이게': 'slow bind lift pull push post', '괴롭히기': 'seal rev dark mana swap', '나에게': 'heal shield haste hide load minion' };
const MY_NO = { dash: { swap: '달려드는 중이라 자리를 못 바꿔요' }, jump: { swap: '날아가는 중이라 자리를 못 바꿔요', pull: '이미 적 앞으로 날아가요' }, orb: { swap: '구슬로 이미 자리를 옮겨요' }, spin: { hide: '도는 동안에는 못 숨어요' }, twist: { lift: '회오리가 이미 띄워요' }, pil: { lift: '기둥이 이미 띄워요' }, tide: { push: '물결이 이미 밀어요' }, rock: { push: '바위가 이미 밀어요' }, rain: { pull: '끌려 나와서 비를 다 못 맞아요', push: '밀려나서 비를 다 못 맞아요', swap: '자리가 바뀌면 내가 비 속에 서요' }, three: { push: '밀려나서 뒤의 두 발이 빗나가요', swap: '자리가 바뀌어 뒤의 두 발이 빗나가요' }, back: { swap: '자리가 바뀌어 돌아올 때 못 맞혀요' } };
const myNo = (s, e) => MY_NO[s] && MY_NO[s][e] || '';   // 끝 효과를 대신하는 스킬, 이름 추천 앞말
const MY_C = ['#ffc23a', '#ff7a4a', '#ff7fb6', '#b583ff', '#5aa6ff', '#45dbe0', '#5ce07f', '#f3f0e2'];
const MY_KEYS = ['pw', 'sz', 'cd', 'rg'], MY_KN = { pw: '세기', sz: '크기', cd: '빠르기', rg: '거리' };
const myCan = (m, k) => k === 'rg' ? MY_S[m.s].far.length > 0 : k !== 'sz' || MY_S[m.s].big.length > 0;                   // 둘레 파동은 거리가 없다
const myLeft = m => CF.my.pt - CF.my.e[m.e] - MY_KEYS.reduce((v, k) => v + (m.p[k] || 0), 0);
function myFix(m) {
  if (myNo(m.s, m.e)) m.e = 'boom';   // 끝 효과를 바꿔 점수가 넘치면 많이 넣은 곳부터 뺀다
  for (const k of MY_KEYS) m.p[k] = myCan(m, k) ? Math.max(0, Math.min(CF.my.max, m.p[k] | 0)) : 0;
  while (myLeft(m) < 0) m.p[MY_KEYS.slice().sort((a, b) => m.p[b] - m.p[a])[0]]--;
  return m;
}
function myAuto(m) {   // 추천: 남은 점수를 모양에 맞는 두 곳에 번갈아, 다 차면 나머지에
  const L = MY_S[m.s].pri.filter(k => myCan(m, k)); let i = 0;
  while (myLeft(m) > 0) { const o = L.filter(k => m.p[k] < CF.my.max), k = o.length ? o[i++ % o.length] : MY_KEYS.find(q => myCan(m, q) && m.p[q] < CF.my.max); if (!k) break; m.p[k]++; }
  return m;
}
const myTxt = t => [...String(t || '')].filter(c => c >= ' ' && !'<>&"\'`\\'.includes(c)).slice(0, 8).join('').trim();   // 친구가 보낸 이름은 화면에 그대로 붙으니 여기서 거른다
const myName = m => m.n || MY_E[m.e][1] + ' ' + MY_S[m.s].w[0], fuT = e => FU[e].t.replace('{s}', FU[e].s).replace('{v}', FU[e].v), myFx = m => fuT(m.e);
function myNum(m) {   // 점수를 넣은 숫자
  const S = MY_S[m.s], K = CF.my.k, v = { ...CF.my.s[m.s] }, up = (L, k) => { for (const f of L) v[f] = r2((v[f] || SK[S.b][f]) * (1 + K[k] * m.p[k])); };
  v.d = r1(v.d * (CF.my.dk[m.e] || 1) * (1 + K.pw * m.p.pw)); v.cd = r1(v.cd * (1 - K.cd * m.p.cd)); up(S.far, 'rg'); up(S.big, 'sz'); if (v.d2) v.d2 = r1(CF.my.s[m.s].d2 / CF.my.s[m.s].d * v.d); if (v.dT) v.dT = v.d; return v;
}
function mySet(id, m) {   // 번호 하나에 만든 스킬을 넣는다 (m 없음 = 비우기)
  const b = m ? MY_S[m.s].b : 'mbolt', C = SKC[id], S = SK[id], v = m ? myNum(m) : {};
  for (const k in C) delete C[k]; for (const k in S) delete S[k]; delete PWT[id];
  Object.assign(C, SKC[b], { n: m ? myTxt(myName(m)) : '융합 스킬', tab: 'atk', md: ['arena', 'boss'], off: 1, wpn: 0, act: m ? MY_S[m.s].t + ', ' + myFx(m) : '', desc: '' });
  Object.assign(S, SK[b], v, { n: C.n, cat: 'atk', desc: '미리 만든 융합 스킬', bs: b, my: m || 0, fu: m ? MY_E[m.e][0] : 0 }); buildKB();
}
const isMy = id => !!SK[id] && !!SK[id].my, myTwin = (a, b) => isMy(a) && isMy(b) && SK[a].my.s === SK[b].my.s && SK[a].my.e === SK[b].my.e;   // 모양과 끝 효과가 같으면 같은 스킬로 친다
// 고를 수 있는가: i = 누구 것인지 (없으면 안 따진다)
const myMd = mode => mode === 'arena' || mode === 'boss', myOk = (id, mode, i) => myMd(mode) && isMy(id) && (i === undefined || MY_ID.indexOf(id) / 3 >> 0 === i);
// 친구에게 보내는 코드 8글자: 모양 · 효과 · 점수 넷 · 색 · 확인 글자
const MY_AB = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', myChk = s => MY_AB[[...s].reduce((v, c, i) => v + (MY_AB.indexOf(c) + 1) * (i * 2 + 3), 0) % 32];
const myCode = m => { const s = [Object.keys(MY_S).indexOf(m.s), FUK.indexOf(m.e), ...MY_KEYS.map(k => m.p[k]), MY_C.indexOf(m.c)].map(n => MY_AB[n]).join(''); return s + myChk(s); };
function myRead(t, n, own) {   // own: 저장해 둔 것·손으로 넣은 코드. 수치를 고쳐 점수가 넘치게 됐으면 넘친 만큼만 빼고 살린다 (통신으로 온 것은 넘치면 버린다)
  const s = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, ''), a = [...s].map(c => MY_AB.indexOf(c)); if (s.length !== 8 || a.includes(-1) || myChk(s.slice(0, 7)) !== s[7]) return null;
  const m = { s: Object.keys(MY_S)[a[0]], e: FUK[a[1]], p: Object.fromEntries(MY_KEYS.map((k, i) => [k, a[i + 2]])), c: MY_C[a[6]], n: myTxt(n) };
  if (own && m.s && m.e) myFix(m);
  return m.s && m.e && m.c && !myNo(m.s, m.e) && MY_KEYS.every(k => m.p[k] <= CF.my.max && (myCan(m, k) || !m.p[k])) && myLeft(m) >= 0 ? m : null;
}
// 통신: 만든 스킬 셋을 [코드, 이름]으로 보내고, 받은 쪽은 코드를 다시 검사해서 넣는다. from = 0 방장 칸, 3 손님 칸
const myPack = (from, n) => MY_ID.slice(from, from + n).map(id => isMy(id) ? [myCode(SK[id].my), SK[id].my.n] : 0);
function myTake(L, from, n) { for (let k = 0; k < n; k++) { const a = Array.isArray(L) && Array.isArray(L[k]) ? L[k] : null; mySet(MY_ID[from + k], a ? myRead(a[0], a[1]) : null); } }
const myMove = (l, from) => Array.isArray(l) ? l.map(id => MY_ID.includes(id) ? MY_ID[MY_ID.indexOf(id) % 3 + from] : id) : l;   // 손님이 고른 "내 1번 칸"을 손님 번호로

// ---------- 설정 표 읽기 (config.js CFG) ----------
// 불러올 때 한 번, 그리고 cfgSet(바꿀 것) 뒤에 다시. 설정 페이지·방장 설정은 cfgSet으로 넣는다 (판 시작 전에)
function useCfg() {
  const h = CF.hero, l = CF.level, t = CF.tower, w = CF.wave, c = CF.camp, k = CF.kb, a = CF.arena, e = CF.el;
  DKL = { ...w.lair, ...w.dark.lair, at: DKMAP.site.map(([x, y], i) => [x, y, w.dark.lair.ty[i]]) }; MAPS = CF.map.size; START_X = CF.map.start; WAVE_START = CF.map.waveStart;
  SPEED = h.speed; R = h.r; BASE_HP = h.hp; HP_PER_LV = h.hpLv; MP_MAX = h.mp; MP_REG = h.mpReg; MP_LV = h.mpLv;
  ATK_CD = h.atkCd; ATK_DMG = h.atkDmg; ATK_RNG = h.atkRng; ATK0 = h.atk0;
  VS_MINION = h.vsMinion; VS_TOWER = h.vsTower; MINION_VS_P = h.minionVsP;
  CALM_T = h.calmT; CALM_HEAL = h.calmHeal; HIDE_SPD = h.hideSpd; PERF_T = h.perfT; TGT_T = h.tgtT; PF_T = h.pfT; PF_K = h.pfK;
  START_N = l.start; MAX_LV = l.max; EXP_A = l.expA; EXP_B = l.expB; CARD_N = l.cards; PICK_MAX = l.pickMax; REROLLS = l.rerolls; SK_MAX = l.skMax;
  LV_PW = l.pw; LV_EFCD = l.efCd; LV_EFMP = l.efMana; LV_AURA = l.aura; HP_CARD = l.hpCard; SO_LV = l.soLv; EXP_SHARE = l.share;
  TW_X = t.x; TW_PVP = t.pvp; TOWER_RANGE = t.range; TOWER_CD = t.cd; TOWER_R = t.r; WAVE_TOWER_HP = t.waveHp; WAVE_TOWER_DMG = t.waveDmg;
  TW_HERO = t.vsHero; TW_MINION = t.vsMinion; TW_ESCORT = t.escort; TW_NOESC = t.noEscort;
  MT = CF.mon; LANE_K = CF.lane.grow; for (const k in FU) Object.assign(FU[k], CF.fuse.fx[k]);
  WAVE_N = w.n; WAVE_GAP = w.gap; WAVE_MAX = w.max; WAVE_FIRST = w.first; WAVE_HP2 = w.hp; WAVE_CNT0 = w.cnt0; WAVE_CNTK = w.cntK; WAVE_CNTM = w.cntMax;
  WAVE_HPK = w.hpK; WAVE_DMGK = w.dmgK; WAVE_EXPK = w.expK; RSP0 = w.rsp0; RSPK = w.rspK;
  CAMPS = c.at; CAMP_FIRST = c.first; CAMP_LEASH = c.leash; CAMP_WK = c.waveK; CAMP_TK = c.timeK;
  SUM_AGGRO = CF.summon.aggro; SUM_KEEP = CF.summon.keep; SUM_MAX = CF.summon.max; SYN = CF.summon.syn;
  KB_MUL = k.mul; KB_BASE = k.base; KB_W = k.w; STAG_T = k.stag; MAGMA_PUSH = k.magma; KB_SHIELD = k.shield; KB_FRZ = k.frz;
  ARENA_R0 = a.r0; ARENA_OUT = a.out; ARENA_MIN = a.min; ARENA_SHRINK_T = a.shrinkT; ARENA_SHRINK_V = a.shrinkV; ARENA_LAVA = a.lava; ARENA_CLOSE_T = a.closeT; ARENA_CLOSE_V = a.closeV; ARENA_CLOSE_K = a.closeK;
  ARENA_HPK = a.hpk; ARENA_WINS = a.wins; ARENA_HOLD = a.hold; ARENA_SPAWN = a.spawn; ARENA_ST = a.st;
  GAME_T = CF.time.game; FIRST_WAVE = CF.time.firstWave; WAVE_T = CF.time.waveT;
  EL_WIN = e.win; EL_LOSE = e.lose; EL_SAME = e.same; SOX = e.so;
  buildKB();
}
// 설정 바꾸기: cfgSet({ hero: { speed: 300 } }) → 표에 넣고 다시 읽는다. cfgSet() = 처음 값으로
function cfgSet(o) { cfMerge(CF, o || CF0); useCfg(); return CF; }   // 맵 크기·타워 자리는 다음 newState(setMap)에서 들어간다
useCfg(); setMap('pvp');

// ---------- 깜짝 규칙 (시안 63, 사용자: 평범한 판 80% · 깜짝 규칙 20%) ----------
// k: 이 규칙 동안 설정 표에 곱하는 값. only: 그 모드에서만 ('' = 라인전). 보스전에는 안 나온다. 화면은 sup.js. 순서가 통신 번호라 새 규칙은 맨 뒤에
const SUPS = {
  giant: { n: '거인의 날', d: '모두 1.5배 커지고 체력도 1.5배', c: '#ffb24a', k: [['hero', 'hp', 1.5], ['hero', 'hpLv', 1.5], ['hero', 'r', 1.5]] },
  hands: { n: '빠른 손', d: '스킬 쿨타임과 마나가 절반', c: '#6ad6ff', sk: .5 },
  glass: { n: '유리 대포', d: '모두가 주는 피해 1.5배', c: '#ff7a8a' },
  shoes: { n: '바람 신발', d: '모두 1.5배 빨리 걷기', c: '#7af0c0', k: [['hero', 'speed', 1.5]] },
  push: { n: '미는 날', d: '밀치는 힘이 2배', c: '#ffd84a', only: 'arena', k: [['kb', 'mul', 2]] },
  lava: { n: '성급한 용암', d: '시작하자마자 땅이 줄어듦', c: '#ff6a2a', only: 'arena', k: [['arena', 'shrinkT', 0], ['arena', 'closeT', .55]] },
  feast: { n: '졸개 잔치', d: '미니언이 두 배로 나옴', c: '#a6e05a', only: '' },
  feet: { n: '뜨거운 발', d: '걸어간 자리에 불이 남음', c: '#ff8a3a' },
  stars: { n: '별 쏟아지는 밤', d: '15초마다 하늘에서 별이 떨어짐', c: '#b79aff' },
  flip: { n: '뒤집힌 힘', d: '밀치기가 끌어당기기로 바뀜', c: '#ff7ae0', only: 'arena' },
  echo: { n: '메아리', d: '맞힌 자리에 1.5초 뒤 절반 피해가 한 번 더', c: '#8fd0ff' },
  potato: { n: '뜨거운 감자', d: '스킬을 맞혀 폭탄을 넘기기, 15초마다 펑', c: '#ff9a4a', only: 'arena' },
  diet: { n: '다이어트', d: '체력이 줄수록 빨라짐', c: '#b8f06a' },
  gift: { n: '선물 비', d: '20초마다 상자가 하나, 먼저 밟은 사람이 받음', c: '#ff9ac0' },
  eye: { n: '무궁화 꽃', d: '20초마다 눈이 떠짐, 그때 움직이면 다침', c: '#ff8fb8' },
  clock: { n: '자리 바꾸기 시계', d: '20초마다 둘의 자리가 바뀜', c: '#7fe0d0', only: 'arena' },
  trade: { n: '스킬 맞바꾸기', d: '30초마다 둘의 스킬 하나가 서로 바뀜', c: '#c8a0ff', only: 'arena' }
}, SUPN = Object.keys(SUPS);
let SUP = '', SUPB = [];   // 지금 규칙, 되돌릴 값
const supOf = mode => mode === 'boss' ? [] : SUPN.filter(k => SUPS[k].only === undefined || SUPS[k].only === (mode || ''));
const supRoll = mode => Math.random() < CF.sup.p ? pickOf(supOf(mode)) || '' : '';
function supSet(id) {   // 판을 만들기 전에 부른다. '' = 평범한 판. 설정 표를 바꿀 때는 먼저 supSet('')으로 되돌린다
  for (const [o, k, v] of SUPB) o[k] = v; SUPB = []; SUP = SUPS[id] ? id : ''; const U = SUPS[SUP] || {}, mul = (o, k, m) => { SUPB.push([o, k, o[k]]); o[k] *= m; };
  for (const [a, k, m] of U.k || []) mul(CF[a], k, m);
  if (U.sk) for (const x of Object.values(SK)) for (const k of ['cd', 'mana']) if (x[k]) mul(x, k, U.sk);
  useCfg();
}
const supPull = (s, t, k) => { const a = s.p[1 - s.p.indexOf(t)]; return [Math.min(k, Math.max(0, dist(a, t) - 2.4 * R)), dirTo(t, a)]; };   // 뒤집힌 힘: 때린 쪽 바로 앞까지만 끌려온다
const GIFTS = ['마나 가득', '쿨타임 끝', '보호막', '체력 회복'];
function giftSpot(s) {   // 두 영웅에게서 거리가 비슷한 자리. 웨이브는 영웅 가까이
  const hs = s.p.slice(0, heroN(s)).filter(p => p.hp > 0), ar = s.mode === 'arena', c = s.mode === 'wave' ? pickOf(hs) || s.t[0] : ar ? { x: W / 2, y: H / 2 } : { x: hs.reduce((v, p) => v + p.x, 0) / (hs.length || 1) || W / 2, y: H / 2 };
  let b = null, bd = 1e9;
  for (let n = 0; n < 10; n++) {
    const a = Math.random() * 6.283, q = 60 + Math.random() * Math.max(0, (ar ? s.safe * .75 : 240) - 60), x = Math.round(Math.max(80, Math.min(W - 80, c.x + Math.cos(a) * q))), y = Math.round(Math.max(LANE_T + 30, Math.min(LANE_B - 30, c.y + Math.sin(a) * q)));
    const d = hs.length > 1 && !s.co ? Math.abs(dist(hs[0], { x, y }) - dist(hs[1], { x, y })) : 0; if (d < bd) { bd = d; b = { x, y }; }
  }
  return b;
}
function stepGift(s, ev) {
  const C = CF.sup.gift; s.supT = (s.supT ?? C.every - C.first) + DT;
  if (s.supT >= C.every) { s.supT = 0; s.gift = Object.assign({ id: s.nid++, t: C.fall }, giftSpot(s)); }
  const g = s.gift; if (!g) return; if (g.t > 0) { g.t -= DT; return; }
  const p = s.p.slice(0, heroN(s)).filter(p => p.hp > 0 && dist(p, g) <= C.r).sort((a, b) => dist(a, g) - dist(b, g))[0]; if (!p) return;
  s.gift = null; const k = Math.floor(Math.random() * GIFTS.length);
  if (k === 0) p.mp = p.mmp; else if (k === 1) for (const sl of p.sk) sl.cd = 0;
  else if (k === 2) { p.bar = Math.max(p.bar || 0, p.mhp * C.bar); p.barT = Math.max(p.barT || 0, C.barT); } else healP(p, p.mhp * C.hp);
  ev.push({ k: 'sup', w: 'gift', b: s.p.indexOf(p), n: k, x: g.x, y: g.y });
}
function stepBomb(s, ev) {   // 뜨거운 감자: { i 들고 있는 사람, t 남은 시간, c 되넘기기까지 }
  const C = CF.sup.bomb, B = s.hot || (s.hot = { i: Math.random() < .5 ? 0 : 1, t: C.every, c: 0 }), p = s.p[B.i];
  B.c -= DT; if ((B.t -= DT) > 0 || p.hp <= 0) return;
  const d = p.mhp * C.d; p.hp -= d; holdHp(p); p.calm = 0; B.t = C.every; B.c = 0;
  ev.push({ k: 'atk', b: B.i, d: Math.round(d), e: 0, el: -1 }, { k: 'sup', w: 'bomb', b: B.i, x: Math.round(p.x), y: Math.round(p.y) });
}
// 시계로 도는 규칙 3개 (무궁화 꽃 · 자리 바꾸기 시계 · 스킬 맞바꾸기). s.sw = 화면에 보일 것 { t 남은 초, on 눈을 뜬 동안 1 }
function stepClock(s, ev) {
  const C = CF.sup[SUP], T = s.supT = (s.supT ?? C.every - C.first) + DT;
  if (T < C.every) { s.sw = T >= C.every - C.warn ? { t: C.every - T, on: 0 } : null; return; }
  if (SUP === 'eye') return stepEye(s, C, T - C.every, ev);
  const [a, b] = s.p; if (a.hp <= 0 || b.hp <= 0) return;
  if (SUP === 'clock') {
    ev.push({ k: 'sx', w: 'swap', a: 0, x: Math.round(a.x), y: Math.round(a.y), tx: Math.round(b.x), ty: Math.round(b.y) }, { k: 'sup', w: 'clock', b: 0 });
    [a.x, a.y, b.x, b.y] = [b.x, b.y, a.x, a.y]; for (const p of s.p) { p.kt = 0; clampP(p); p.tp = (p.tp || 0) + 1; }
  } else {   // 같은 칸의 스킬끼리. 쓰는 중이거나 상대가 이미 가진 스킬은 건너뛰고, 바꿀 칸이 없으면 생길 때까지 기다린다
    const no = (p, o, x) => !x || isMy(x.id) || SK[x.id].cat === 'aura' || isPsv(x.id) || again46(p, x.id) || spinOn(p, x.id) || (x.id === 'rebuild' && p.brk) || slotOf(o, x.id);
    const L = a.pend || b.pend ? [] : a.sk.map((x, k) => k).filter(k => !no(a, b, a.sk[k]) && !no(b, a, b.sk[k])); if (!L.length) { s.sw = { t: 0, on: 0 }; return; }
    const k = pickOf(L), x = a.sk[k], y = b.sk[k]; s.trd = s.trd || s.p.map(p => p.sk.map(q => q.id));
    [x.id, y.id] = [y.id, x.id]; for (const q of [x, y]) { q.cd = .5; q.ch = 2; }   // 스탯 점수(pt)는 칸 주인 것이라 그대로 둔다
    ev.push({ k: 'sup', w: 'trade', b: 0, n: k, l: [SKI.indexOf(x.id), SKI.indexOf(y.id)] });
  }
  s.supT = 0; s.sw = null;
}
function stepEye(s, C, e, ev) {   // 스스로 걷거나 구른 것만 센다. 밀려나거나 기절·공포로 움직인 것은 빼 준다
  if (e >= C.on) { s.supT = C.on; s.sw = s.eyM = null; return; }
  if (!s.eyM) { s.eyM = s.p.map(p => ({ x: p.x, y: p.y, tp: p.tp || 0, m: 0 })); s.eyT = C.grace + C.tick; ev.push({ k: 'sup', w: 'eye', b: 0 }); }
  s.sw = { t: C.on - e, on: 1 }; const chk = e >= s.eyT;
  for (let i = 0; i < heroN(s); i++) {
    const p = s.p[i], o = s.eyM[i], d = dist(p, o), free = !(p.kt > 0 || p.stun > 0 || p.fear > 0 || p.lnkT > 0) && o.tp === (p.tp || 0);
    if (e >= C.grace && free && p.hp > 0) o.m += d; o.x = p.x; o.y = p.y; o.tp = p.tp || 0; if (!chk) continue;
    if (o.m > C.move && p.hp > 1) { const h = Math.min(p.hp - 1, p.mhp * C.d); p.hp -= h; p.calm = 0; ev.push({ k: 'atk', b: i, d: Math.max(1, Math.round(h)), e: 0, el: -1 }, { k: 'sup', w: 'seen', b: i }); }
    o.m = 0;
  }
  if (chk) s.eyT += C.tick;
}
function tradeBack(s) { if (s.trd) s.p.forEach((p, i) => p.sk.forEach((x, k) => { x.id = s.trd[i][k]; })); s.trd = null; }   // 라운드가 끝나면 원래 스킬로
function addEcho(s, i, t, d) {   // 메아리: 거의 같은 때 같은 스킬이 만든 것은 하나로 모은다
  const C = CF.sup.echo, o = s.zn.find(z => z.k === 'echo' && z.o === i && z.es === SRC && z.t > C.t - .5 && dist(z, t) < C.r); if (o) { o.dmg += d * C.k; return; }
  if (s.zn.filter(z => z.k === 'echo' && z.o === i).length < C.max) s.zn.push({ id: s.nid++, o: i, k: 'echo', es: SRC, x: t.x, y: t.y, r: C.r, t: C.t, t0: C.t, dmg: d * C.k, el: '' });
}
function stepSup(s, ev) {
  if (s.gp || s.hold > 0) { s.hot = s.gift = s.sw = s.eyM = null; if (SUP === 'gift' || CF.sup[SUP]?.warn) s.supT = undefined; }
  if (s.over || s.camp) s.sw = null;
  if (!SUP || s.over || s.gp || s.camp || s.hold > 0) return;
  if (CF.sup[SUP]?.warn) return stepClock(s, ev);
  if (SUP === 'gift') stepGift(s, ev); if (SUP === 'potato' && s.mode === 'arena') stepBomb(s, ev);
  if (SUP === 'feet') for (let i = 0; i < heroN(s); i++) { const p = s.p[i]; if (p.hp > 0 && !(p.emb > .3)) { p.emb = .3; p.ebD = CF.sup.fire * lvScale(p.lv); p.ebX = p.ebX || null; p.ebA = p.ebA || 0; } }
  const C = CF.sup.star; if (SUP !== 'stars' || (s.supT = (s.supT || 0) + DT) < C.every) return;
  s.supT = 0; const ar = s.mode === 'arena', hs = s.p.slice(0, heroN(s)).filter(p => p.hp > 0), c = ar || !hs.length ? { x: W / 2, y: H / 2 } : pickOf(hs);
  const L = hs.map(p => [p.x + (Math.random() - .5) * 120, p.y + (Math.random() - .5) * 120]);   // 하나씩은 영웅 가까이
  while (L.length < C.n) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * (ar ? s.safe : 380); L.push([Math.max(60, Math.min(W - 60, c.x + Math.cos(a) * q)), Math.max(LANE_T + 20, Math.min(LANE_B - 20, c.y + Math.sin(a) * q))]); }
  // 별은 누구 편도 아니다: 같은 자리에 두 편 것을 하나씩 놓아 모두 맞게 한다
  for (const [x, y] of L) for (const o of [0, s.mt || 1]) s.zn.push({ id: s.nid++, o, k: 'met', x, y, r: C.r, t: C.t, t0: C.t, dmg: s.p[0].mhp * C.d, el: '' });
}
{ const h0 = hit, hp0 = hurtPlayer, sp0 = spawnWave, us0 = useSkill, kn0 = knock, sw0 = stepWorld, rf0 = refund, bs0 = botSpin, ar0 = arenaRoundEnd;
  arenaRoundEnd = function (s, ...a) { tradeBack(s); return ar0(s, ...a); };
  hit = function (s, i, t, d, ...a) {
    if (SUP !== 'echo' || !SRC || i > 1 || !(d > 0)) return h0(s, i, t, SUP === 'glass' && t.ty ? d * CF.sup.dmg : d, ...a);
    const v = t.hp + (t.bar || 0); h0(s, i, t, d, ...a); if (t.hp + (t.bar || 0) < v) addEcho(s, i, t, d);
  };
  refund = function (s, i, ev, k) {   // 스킬이 상대 영웅에게 맞은 순간: 감자를 넘긴다 (k가 있으면 몬스터를 맞힌 것)
    const B = s.hot; if (B && !k && SUP === 'potato' && SRC && B.i === i && B.c <= 0) { B.i = 1 - i; B.c = CF.sup.bomb.back; ev.push({ k: 'sup', w: 'pass', b: B.i }); }
    return rf0(s, i, ev, k);
  };
  botSpin = function (s, i, inp) {   // 봇도 가까운 선물을 주우러 간다
    if (s.str) starBot(s, i, inp);
    const g = SUP === 'gift' && s.gift, p = s.p[i]; if (g && dist(p, g) < 320 && !threatDir(s, i)) { const d = dirTo(p, g); inp.mx = d[0]; inp.my = d[1]; }
    const E = SUP === 'eye' && s.sw; if (E && (E.on || E.t < .2)) { bs0(s, i, inp); inp.mx = inp.my = 0; if (inp.sk !== undefined && p.sk[inp.sk] && isMove(p.sk[inp.sk].id)) delete inp.sk; return inp; }   // 눈을 뜨면 봇도 멈춘다
    return bs0(s, i, inp);
  };
  hurtPlayer = function (s, i, d, ...a) { return hp0(s, i, SUP === 'glass' ? d * CF.sup.dmg : d, ...a); };
  knock = function (s, t, k, dv, sl) { if (SUP === 'flip' && ARENA && t && !t.ty) [k, dv] = supPull(s, t, k); return kn0(s, t, k, dv, sl); };
  spawnWave = function (s) { sp0(s); if (SUP !== 'feast') return; const n = s.m.length; s.wave--; sp0(s); for (const m of s.m.slice(n)) { m.y += 17; m.x += m.tm ? 45 : -45; m.cd += .2; } };
  useSkill = function (s, i, inp, ev) {
    if (SUP !== 'flip') return us0(s, i, inp, ev);
    const p = s.p[i], sl = p.sk[p.used], o = s.p[1 - i], x0 = o.kx, y0 = o.ky, t0 = o.kt; us0(s, i, inp, ev);
    if (sl && sl.id === 'shout' && o.kt > 0 && (o.kt !== t0 || o.kx !== x0 || o.ky !== y0)) { const [k, d] = supPull(s, o, Math.hypot(o.kx, o.ky) * o.kt); o.kx = d[0] * k / o.kt; o.ky = d[1] * k / o.kt; }   // 외침은 knock을 안 거친다
  };
  stepWorld = function (s, ev) { stepSup(s, ev); return sw0(s, ev); };
}

// node에서 불러 쓸 때 (봇 시뮬레이션)

// ---------- 스킬 진화 (시안 86 나·가·가·나, 2026-12-25 사용자) ----------
// 웨이브에서 스킬 칸이 3단계·5단계가 되면 종류마다 정해진 것이 덧붙는다. 원래 움직임·피해·색은 그대로 둔다. 화면은 fx86.js, 수치는 CFG.evo, 시험은 tools/evo-test.js
// 새 스킬을 진화시키려면 EVF에 종류만 적는다: shot 날아가는 탄(뚫고 감 → 두 갈래) · cut 베기(넓게 → 칼바람) · drop 떨어뜨리기(작은 것 더 → 불바닥) · sum 소환(큰 몸 → 휘두르는 대장) · lay 깔기(넓어짐 → 끝날 때 터짐) · bind 묶기와 약화(옆 적에게 옮겨 감 → 풀릴 때 터짐)
const EVF = { mbolt: 'shot', arrows: 'shot', snipe: 'shot', boomer: 'shot', smash: 'cut', whirl: 'cut', finish: 'cut', drop: 'drop', strike: 'drop', hammer: 'drop', skel: 'sum', wolf: 'sum', golem: 'sum', spirit: 'sum',
  // 1차·2차 (2026-12-28 사용자 "가가가"): 탄 8 · 베기 5 · 떨어뜨리기 7 · 소환 6
  homing: 'shot', split: 'shot', buck: 'shot', tZap: 'shot', recoil: 'shot', fstar: 'shot', iorb: 'shot', magma: 'shot', rush: 'cut', stab: 'cut', thrust: 'cut', flip: 'cut', counter: 'cut',
  bolt: 'drop', stars: 'drop', pillar: 'drop', tnt: 'drop', ball: 'drop', fwork: 'drop', twist: 'drop', sprite: 'sum', hawk: 'sum', turret: 'sum', rebuild: 'sum', dummy: 'sum', black: 'sum',
  // 3차 (시안 115, 2026-12-29 사용자 "가가가"): 깔기 9 · 묶기와 약화 17
  rain: 'lay', spread: 'lay', ember: 'lay', wire: 'lay', cloud: 'lay', fissure: 'lay', tremor: 'lay', tide: 'lay', lens: 'lay',
  hook: 'bind', gravity: 'bind', chain: 'bind', silence: 'bind', freeze: 'bind', tCurse: 'bind', tStun: 'bind', tBurn: 'bind', frog: 'bind', revw: 'bind', heavy: 'bind', rope: 'bind', icetag: 'bind', trap: 'bind', cage: 'bind', mire: 'bind', shout: 'bind',
  tele: 'move', roll: 'move', blink2: 'move', ghost: 'move', sprint: 'move', leap: 'move', swap: 'move', barrier: 'save', guard: 'save', ward: 'save', mirror: 'save', drain: 'save', rewind: 'save', hold: 'save', pass: 'save', rooted: 'save', gates: 'save', pal: 'save', orb: 'save', veil: 'save', wall: 'save', giant: 'body', maul: 'body', drum: 'body', backst: 'body', shadow: 'body', duel: 'duel', };
const EVT = { shot: ['맞은 적을 뚫고 뒤까지 가요', '뒤로 두 갈래 더 갈라져요'], cut: ['더 넓게 베요', '칼바람이 앞으로 나가요'], drop: ['작은 것이 한 번 더 떨어져요', '그 자리에 불바닥이 남아요'], sum: ['몸이 커져요', '대장이 크게 휘둘러 둘레를 쳐요'], lay: ['더 넓어져요', '끝날 때 그 자리에서 터져요'], bind: ['가까운 적 하나에게 옮겨 가요', '풀리는 순간 터져요'], move: ['지나간 길을 한 번 더 베어요', '떠난 자리에 잔상이 남아 끌고 터져요'], save: ['끝날 때 둘레의 적을 밀쳐요', '받은 공격을 모았다가 돌려줘요'], body: ['더 오래 가요', '쓰러뜨릴 때마다 더 길어져요'], duel: ['안에서 덜 아파요', '이기면 결투장이 터져요'] };
// 종류의 글이 안 맞는 스킬만 따로 적는다
const FAR5 = '세 번째마다 둘레도 맞아요', AGN = '그 자리에서 작게 한 번 더 터져요', BND = '몬스터도 1초 묶이고 옮겨 가요', EVX = { spirit: ['몸이 커지고 더 멀리까지 닿아요', '사라질 때 세 배로 한 번 더 채워요'], giant: [, '빛나는 갑옷을 입은 화신이 돼요. 스킬 피해를 안 받아요'], rush: ['지나가며 더 넓게 베요', '멈춘 자리에서 칼바람이 나가요'], flip: ['더 멀리 있는 적도 잡아요', '떨어진 자리에서 칼바람이 나가요'], counter: ['벨 때 둘레의 적도 다쳐요', '벤 자리에서 칼바람이 나가요'],
  bolt: [AGN, 0], stars: [AGN, 0], tnt: [AGN, 0], ball: [AGN, 0], fwork: [AGN, 0], pillar: ['마지막 기둥이 또 솟아요', '마지막 자리에 불바닥이 남아요'], twist: ['끝난 자리에서 한 번 더 휘몰아쳐요', '끝난 자리에 불바닥이 남아요'],
  sprite: [0, FAR5], hawk: [0, FAR5], turret: [0, FAR5], rebuild: [0, FAR5], dummy: ['몸이 커져 더 오래 버텨요', '쓰러질 때 크게 터져요'], black: ['일어난 해골의 몸이 커져요', '첫 해골이 대장이 돼요'],
  rain: [0, '비가 그치면 터져요'], ember: ['불이 더 커져요', '불이 꺼지는 자리마다 터져요'], wire: ['줄이 굵어져요', '줄이 사라질 때 세 곳이 터져요'], fissure: ['더 넓게 갈라져요', '갈라진 길이 사라질 때 터져요'], tremor: ['더 넓게 울려요', '마지막 울림 뒤에 터져요'], tide: ['물결이 넓어져요', '끝까지 간 자리에서 터져요'], lens: ['광선이 굵어져요', '2초 넘게 쏘고 떼면 터져요'],
  hook: ['옆의 적도 함께 끌려와요', '끌려온 자리에서 터져요'], gravity: ['옆에 작은 구슬이 하나 더 생겨요', '구슬이 사라질 때 터져요'], cage: ['밖의 적 하나도 발이 묶여요', '결계가 풀릴 때 터져요'], mire: ['밖의 적 하나도 느려져요', '결계가 사라질 때 터져요'], icetag: ['밖의 적 하나도 얼어요', '얼음이 풀릴 때 터져요'], shout: ['멀리 있는 적도 하나 도망가요', '도망간 자리에서 터져요'], heavy: ['가까운 적도 느려져요', 0], tCurse: ['저주가 옆 적에게 옮겨 가요', 0], rope: ['가까운 적도 묶여요', '밧줄이 풀릴 때 터져요'], trap: ['가까운 적도 발이 묶여요', 0],
  chain: [BND, 0], silence: [BND, 0], tBurn: [BND, 0],
  mirror: [0, '되돌린 탄만큼 한 번 더 돌려줘요'], wall: ['끝날 때 벽 둘레의 적을 밀쳐요', '벽이 맞은 만큼 돌려줘요'], ward: ['끝날 때 원 둘레의 적을 밀쳐요', 0], veil: ['끝날 때 장막 둘레의 적을 밀쳐요', 0], pass: ['넘기면서 둘레의 적을 밀쳐요', '넘긴 만큼 둘레의 적이 다쳐요'], maul: ['망치를 두 번 써요', '친 자리가 울려 둘레도 다쳐요'], shadow: ['분신이 더 오래 있어요', '분신이 두 번 따라 써요'] };
const evTxt = (id, k) => EVX[id] && EVX[id][k] || EVT[EVF[id]][k];
const EVK = ['thru', 'split', 'wind'];
const evTop = () => 2;   // 어디까지 진화하나. 거인 되기의 5단계는 화신(avOk)
const evStage = (s, sl) => s.mode !== 'wave' || !sl || !EVF[sl.id] ? 0 : sl.lv >= CF.evo.lv[1] && evTop(sl.id) > 1 ? 2 : sl.lv >= CF.evo.lv[0] ? 1 : 0;
const evRi = (s, i, id) => evR(s, slotOf(s.p[i], id));
const evR = (s, sl) => evStage(s, sl) && EVF[sl.id] === 'cut' ? CF.evo.cut.wide : 1;
const evSx = (ev, w, i, x, y, o) => ev.push(Object.assign({ k: 'sx', w: 'ev', t: w, a: i, x: Math.round(x), y: Math.round(y) }, o));
function evHurt(s, i, L, dmg, ev, wide, kb) { const a = AREA; AREA = wide ? 1 : 0; for (const t of L) { hit(s, i, t, dmg, '', ev, { quiet: 1, skillFx: 1 }); if (kb && t.hp > 0 && t.ty !== 'l') knock(s, t, 30, kb); } AREA = a; }
// 탄이 맞은 순간: 한 번 쓸 때 원래 쏘는 수만큼만, 같은 칸에는 한 번만
function evHit(s, i, t) {
  const p = s.p[i], sl = SRC && p ? slotOf(p, SRC) : null, c = sl && p.evC && p.evC[sl.id]; if (!c || EVF[sl.id] !== 'shot' || !evStage(s, sl)) return;
  if (c.n >= (SK[sl.id].cnt || 1) || c.at === s.time) return; c.n++; c.at = s.time;
  (s.evH || (s.evH = [])).push({ i, id: sl.id, x: t.x, y: t.y, t, st: evStage(s, sl), d: dmg2(p, sl) * (CF.evo.shot.k[sl.id] || 1) });
}
const EV_V = { thru: 760, split: 640, wind: 520 };   // 덧붙은 탄의 속도 (화면도 같은 값으로 그린다)
function evBolt(s, k, o, sk, x, y, g, len, r, d, got) { (s.evP || (s.evP = [])).push({ id: s.nid++, k, o, sk, x, y, g: r2(g), len, r, d, got: got || [], u: 0 }); }
// 바닥 예고가 터진 뒤 (강타·마무리 베기·유성·번개치기·내려찍기)
function evZone(s, z, ev) {
  if (!isHero(s, z.o) || !z.sk || z.mon) return; const i = z.o, sl = slotOf(s.p[i], z.sk), st = evStage(s, sl), f = st && EVF[sl.id]; if (!st) return;
  if (f === 'lay' && st > 1) evGround(s, i, sl.id, z);
  if (f === 'cut') evCut(s, i, sl.id, st, z.x, z.y, z.dx, z.dy, z.r, z.ang, z.dmg, ev);
  if (f === 'drop') evDrop(s, i, sl.id, z.x, z.y, z.r, z.dmg);
}
// 터진 자리에 작은 것 한 번 더(3단계)와 불바닥(5단계). 바닥 예고가 없는 스킬은 터지는 자리에서 바로 부른다
function evDrop(s, i, id, x, y, r, dmg) {
  const st = isHero(s, i) ? evStage(s, slotOf(s.p[i], id)) : 0, E = CF.evo.drop; if (!st || EVF[id] !== 'drop') return; r = Math.max(E.min, r); dmg *= E.k[id] || 1;
  (s.evL || (s.evL = [])).push({ id: s.nid++, o: i, sk: id, x, y, r: r * E.r, t: E.t, d: dmg * E.d3 });
  if (st > 1) (s.evF || (s.evF = [])).push({ id: s.nid++, o: i, x, y, r: r * E.fr, t: E.s, n: 0, d: dmg * E.d5 / (E.s * 2) });
}
// 베기 가운데 바닥 예고가 없는 것: 돌진이 멈춘 뒤, 넘긴 적이 떨어진 뒤, 반격으로 벤 순간. t 뒤에 F 자리에서 나간다 (F.p = 1이면 그때 내가 선 자리)
function evLate(s, i, id, F) { const st = evStage(s, slotOf(s.p[i], id)); if (st && EVF[id] === 'cut') (s.evD || (s.evD = [])).push({ i, id, st, t: 0, ...F }); }
function evCut(s, i, id, st, x, y, dx, dy, r, ang, d, ev) {
  const E = CF.evo.cut; evSx(ev, 'wide', i, x, y, { r: Math.round(r), dx: r2(dx), dy: r2(dy), g: ang || 0, id: SKI.indexOf(id) });
  if (st > 1) evBolt(s, 'wind', i, id, x + dx * r * .5, y + dy * r * .5, Math.atan2(dy, dx), E.len, E.r, d * E.d5 * (E.k[id] || 1));
}
// 회전베기: 넓어지기는 도는 내내, 칼바람은 네 번 벨 때마다(2초) 한 번
function evWhirl(s, i, sl, ev) { const st = evStage(s, sl), p = s.p[i]; if (!st || EVF[sl.id] !== 'cut') return; const c = (p.evC || (p.evC = {}))[sl.id] || (p.evC[sl.id] = { n: 0, w: 0, at: -1 }); c.w++; evCut(s, i, sl.id, st > 1 && c.w % 4 === 1 ? 2 : 1, p.x, p.y, p.fx, p.fy, SK[sl.id].rng * rgK(sl) * evR(s, sl), 0, p.spinD, ev); }
// 소환: m.evo 1 = 큰 몸, 2 = 대장 (손님에게는 net.js snapOf의 표시로 간다)
function evSum(s, sl, L, no) { const st = evStage(s, sl), E = CF.evo.sum; if (!st || EVF[sl.id] !== 'sum') return; L.forEach((m, k) => { m.hp *= E.hp; m.mhp *= E.hp; m.dmg = (m.dmg || 0) * E.d; m.evo = st > 1 && !k && !no ? 2 : 1; if (m.ty === 'X') m.evl = lvScale(s.p[m.tm].lv) * (1 + LV_PW * (sl.pw || 0)); }); }   // no: 대장은 이미 나왔다
function evSwing(s, m, tgt, ev) { const E = CF.evo.sum, a = dirTo(m, tgt); evHurt(s, m.tm, foesIn(s, m.tm, m.x, m.y, E.r).filter(t => t !== tgt).slice(0, E.n), m.dmg * E.sw, ev); evSx(ev, 'swing', m.tm, m.x, m.y, { r: E.r, dx: r2(a[0]), dy: r2(a[1]) }); }
// 멀리서 쏘는 대장(해골 궁수·매·포탑·미니타워): 세 번째 공격마다 맞은 적 둘레의 다른 적까지. 근접 대장은 evSwing
const evThird = m => m.evo > 1 && (m.en = (m.en || 0) + 1) % CF.evo.sum.far.every === 0;
function evFar(s, o, tgt, d, ev) { const E = CF.evo.sum.far; evHurt(s, o, foesIn(s, o, tgt.x, tgt.y, E.r).filter(t => t !== tgt).slice(0, E.n), d * E.k, ev); evSx(ev, 'swing', o, tgt.x, tgt.y, { r: E.r, dx: 1, dy: 0, far: 1 }); }
// 허수아비 5단계: 쓰러질 때만 터진다 (시간이 다 되면 안 터진다. 소환 융합의 허수아비 힘과 같은 규칙)
function evGone(s, m, ev) { spiritEnd(s, m, ev); if (m.ty !== 'X' || !(m.evo > 1) || m.evB) return; m.evB = 1; const E = CF.evo.sum.pop; (s.evB || (s.evB = [])).push({ o: m.tm, x: m.x, y: m.y, d: E.d * (m.evl || 1) }); evSx(ev, 'pop', m.tm, m.x, m.y, { r: E.r, dx: 1, dy: 0 }); }
function stepEvo(s, ev) {
  if (!s.evH && !s.evP && !s.evL && !s.evF && !s.evD && !s.evB) return; const c0 = SRC, E = CF.evo; SRC = '';   // SRC를 비워 덧붙은 것이 다시 진화·융합을 부르지 않게
  if (s.evH) { const L = s.evH; s.evH = null; for (const F of L) { const p = s.p[F.i], g = Math.atan2(F.y - p.y, F.x - p.x), Q = E.shot; evBolt(s, 'thru', F.i, F.id, F.x, F.y, g, Q.len[0], Q.r[0], F.d * Q.d3, [F.t]); if (F.st > 1) for (const q of [-.55, .55]) evBolt(s, 'split', F.i, F.id, F.x, F.y, g + q, Q.len[1], Q.r[1], F.d * Q.d5, [F.t]); } }
  if (s.evB) { const L = s.evB; s.evB = null; for (const F of L) evHurt(s, F.o, foesIn(s, F.o, F.x, F.y, E.sum.pop.r), F.d, ev, 1); }
  if (s.evD) { const L = []; for (const F of s.evD) { const p = s.p[F.i]; if ((F.t -= DT) > 0 || (F.dash && p.dashT > 0)) { L.push(F); continue; } if (F.p && p.hp <= 0) continue; const x = F.p ? p.x : F.x, y = F.p ? p.y : F.y; if (F.near) evHurt(s, F.i, foesIn(s, F.i, x, y, E.cut.near.r).filter(t => t !== F.tg).slice(0, E.cut.near.n), F.d * E.cut.near.k, ev, 1); evCut(s, F.i, F.id, F.st, x, y, F.dx, F.dy, F.near ? E.cut.near.r : F.r, F.near ? 0 : F.ang, F.d, ev); } s.evD = L.length ? L : null; }
  if (s.evP) { for (const q of s.evP) { q.u += EV_V[q.k] * DT; const dx = Math.cos(q.g), dy = Math.sin(q.g), L = foesIn(s, q.o, q.x + dx * q.u, q.y + dy * q.u, q.r).filter(t => !q.got.includes(t)); q.got.push(...L); evHurt(s, q.o, L, q.d, ev, 0, q.k === 'wind' ? [dx, dy] : 0); } s.evP = s.evP.filter(q => q.u < q.len); if (!s.evP.length) s.evP = null; }
  if (s.evL) { for (const F of s.evL) if ((F.t -= DT) <= 0) evHurt(s, F.o, foesIn(s, F.o, F.x, F.y, F.r), F.d, ev, 1); s.evL = s.evL.filter(F => F.t > 0); if (!s.evL.length) s.evL = null; }
  if (s.evF) { for (const F of s.evF) { F.t -= DT; F.n += DT; if (F.n + 1e-6 >= .5) { F.n -= .5; evHurt(s, F.o, foesIn(s, F.o, F.x, F.y, F.r, 1), F.d, ev, 1); } } s.evF = s.evF.filter(F => F.t > 0); if (!s.evF.length) s.evF = null; }
  SRC = c0;
}
// ---- 3차 (시안 115 가가가, 2026-12-29 사용자): 깔기 lay · 묶기와 약화 bind. 화면은 fx115.js, 수치는 CFG.evo.lay·bind ----
// 깔기: 3단계 = 넓어진다(evLw), 5단계 = 끝나는 순간 그 자리에서 터진다(s.evG). 묶기: 3단계 = 가까운 다른 적 하나에게 절반 시간으로 옮겨 간다(s.evJ), 5단계 = 풀리는 순간 터진다(s.evK = 묶인 표시)
// 새 스킬을 묶기로 진화시키려면 EVF에 적고, 걸리는 자리에서 evBnd(한 마리)나 evSpot(자리)을 부른다
const evLay = (s, i, id) => isHero(s, i) && EVF[id] === 'lay' ? evStage(s, slotOf(s.p[i], id)) : 0, evLw = (s, i, id) => evLay(s, i, id) ? CF.evo.lay.wide : 1;
function ev3D(s, i, id) { const p = s.p[i], sl = slotOf(p, id), E = CF.evo[EVF[id]]; return sl ? Math.max(dmg2(p, sl) * (E.n && E.n[id] || 1), CF.evo.bind.base * lvScale(p.lv)) * E.d5 * (E.k[id] || 1) : 0; }   // 피해가 없는 스킬은 기준 피해(base)로 센다
function evPop(s, i, id, x, y, r, wait = 0) { (s.evG || (s.evG = [])).push({ o: i, sk: id, x, y, r, t: wait, d: ev3D(s, i, id) }); }
function evEnd(s, F) {   // 땅에 놓인 것이 끝난 순간
  const id = F.k === 'rain' ? 'rain' : F.k === 'fire' ? 'spread' : F.k === 'wave' ? 'tide' : ['ember', 'wire', 'cloud'].includes(F.k) ? F.k : ''; if (!id || F.w > 0 || evLay(s, F.o, id) < 2) return;
  if (id === 'ember') { if (F.n % 3 === 1) evPop(s, F.o, id, F.x, F.y, 52); }
  else if (id === 'wire') [0, .5, 1].forEach((k, n) => evPop(s, F.o, id, F.x + (F.dx - F.x) * k, F.y + (F.dy - F.y) * k, 58, n * .1));
  else evPop(s, F.o, id, F.x, F.y, id === 'tide' ? 100 : id === 'spread' ? 72 : F.r * 1.05);
}
function evGround(s, i, id, z) {   // 갈라진 땅: 길이 사라질 때 세 자리 · 흔들린 대지: 마지막 울림 뒤
  if (id === 'fissure') [.2, .55, .9].forEach((k, n) => evPop(s, i, id, z.x + z.dx * z.r * k, z.y + z.dy * z.r * k, 60, SK.fissure.zt + n * .1));
  if (id === 'tremor') { const c = s.p[i].evC && s.p[i].evC[id]; if (c && ++c.n === SK.tremor.pulse) evPop(s, i, id, z.x, z.y, z.r * .95, .25); }
}
const evFree = t => t.hp > 0 && t.ty && !stuck(t) && !isBig(t) && t.ty !== 'F';   // 묶을 수 있는 몬스터
function evGrip(s, i, id, t, T) {   // 옮겨 간 적에게 같은 것을 건다
  const p = s.p[i], push = (a, v, kt) => { t.kx = a[0] * v; t.ky = a[1] * v; t.kt = kt; };
  if (id === 'tCurse') { t.crs = T; t.crsK = SK.tCurse.val; t.crsBy = i; }
  else if (id === 'heavy' || id === 'mire') { t.slow = Math.max(t.slow || 0, T); t.slowK = Math.max(t.slowK || 0, .45); }
  else if (id === 'icetag' || id === 'cage') t.ice = Math.max(t.ice || 0, T);
  else if (id === 'hook') push(dirTo(t, p), Math.max(0, dist(t, p) - 60) * .6 / .2, .2);
  else if (id === 'shout') push(dirTo(p, t), 600, .15);
  else t.stun = Math.max(t.stun || 0, T);
}
const evMark = (s, o) => { const F = { id: s.nid++, t: o.T, d: o.st > 1 ? ev3D(s, o.o, o.sk) : 0, ...o }; (s.evK || (s.evK = [])).push(F); };
// 한 마리에게 걸린 순간. give = 원래 몬스터를 못 묶는 스킬(봉인 탄·마나 태우기·사슬 던지기)이라 3단계부터 묶어 준다
function evBnd(s, i, id, t, T, give) {
  const st = isHero(s, i) ? evStage(s, slotOf(s.p[i], id)) : 0; if (!st || !t.ty) return; if (give && evFree(t)) evGrip(s, i, id, t, T);
  (s.evN || (s.evN = [])).push({ i, id, t, T, st });
}
const evNear = (s, i, at, no, far) => { let b = null, bd = far; for (const t of foesIn(s, i, at.x, at.y, far)) if (evFree(t) && !no.includes(t)) { const d = dist(at, t); if (d < bd) { bd = d; b = t; } } return b; };
function evHop(s, i, id, at, b, T, st) { const E = CF.evo.bind; (s.evJ || (s.evJ = [])).push({ id: s.nid++, o: i, sk: id, x: at.x, y: at.y, tg: b, t: E.fly, T: T * E.hop, st }); }
function evSpot(s, i, id, x, y, r, T) {   // 자리로 묶는 것(중력 구슬·얼음땡·결계 둘): 자리 하나로 센다
  const st = isHero(s, i) ? evStage(s, slotOf(s.p[i], id)) : 0; if (!st) return; const L = foesIn(s, i, x, y, r).filter(t => dist(t, { x, y }) <= r + (t.ty ? MT[t.ty].r : 0));   // 거울 그림자에서는 상대가 영웅(ty 없음)이다
  if (st > 1) evMark(s, { o: i, sk: id, x, y, r: Math.max(80, Math.min(130, id === 'cage' ? 95 : r)), T, st, spot: 1 });
  const b = evNear(s, i, { x, y }, L, r + CF.evo.bind.far * .8); if (b) evHop(s, i, id, { x, y }, b, T, st);
}
function stepEv3(s, ev) {
  if (!s.evN && !s.evJ && !s.evK && !s.evG && !s.p.some(p => p.lz || p.evZ)) return; const c0 = SRC, E = CF.evo.bind; SRC = '';   // SRC를 비워 터진 것이 다시 진화·융합을 부르지 않게
  const say = (t, F, r) => ev.push({ k: 'sx', w: 'ev3', t, a: F.o, id: SKI.indexOf(F.sk), x: Math.round(F.x), y: Math.round(F.y), r: Math.round(r) });
  if (s.evN) {   // 한 칸에 여럿이 걸려도 표시는 셋까지, 옮겨 가는 것은 하나
    const G = new Map(); for (const q of s.evN) { const k = q.i + q.id; if (!G.has(k)) G.set(k, []); G.get(k).push(q); } s.evN = null;
    for (const A of G.values()) { const { i, id, T, st } = A[0], all = A.map(q => q.t); let a = null, b = null, bd = 1e9; for (const q of A.slice(0, E.most)) evMark(s, { o: i, sk: id, tg: q.t, x: q.t.x, y: q.t.y, r: E.r, T, st }); for (const t of all) { const n = evNear(s, i, t, all, E.far); if (n && dist(n, t) < bd) { bd = dist(n, t); a = t; b = n; } } if (b) evHop(s, i, id, a, b, T, st); }
  }
  if (s.evJ) {
    for (const F of s.evJ) if ((F.t -= DT) <= 0 && F.tg.hp > 0) { const t = F.tg; F.x = t.x; F.y = t.y; evGrip(s, F.o, F.sk, t, F.T); evMark(s, { o: F.o, sk: F.sk, tg: t, x: t.x, y: t.y, r: E.r, T: F.T, st: F.st }); say('land', F, 40); if (F.sk === 'gravity') s.gf.push({ id: s.nid++, o: F.o, x: t.x, y: t.y, r: 70, t: F.T, acc: 0, dmg: 0 }); }
    s.evJ = s.evJ.filter(F => F.t > 0); if (!s.evJ.length) s.evJ = null;
  }
  if (s.evK) {
    for (const F of s.evK) { if (F.tg) { F.x = F.tg.x; F.y = F.tg.y; } if ((F.t -= DT) > 0 && !(F.tg && F.tg.hp <= 0)) continue; F.t = 0; if (F.st < 2) continue; say('rel', F, F.r); evHurt(s, F.o, foesIn(s, F.o, F.x, F.y, F.r), F.d, ev, 1); }
    s.evK = s.evK.filter(F => F.t > 0); if (!s.evK.length) s.evK = null;
  }
  s.p.forEach((p, i) => {   // 돋보기 광선: 2초 넘게 쏜 뒤 뗄 때만
    if (p.lz === 2 && evLay(s, i, 'lens') > 1) p.evZ = { t: (p.evZ ? p.evZ.t : 0) + DT, x: p.x + Math.cos(p.lzA) * p.lzL, y: p.y + Math.sin(p.lzA) * p.lzL };
    else if (p.evZ && !p.lz) { if (p.evZ.t >= 2 && evLay(s, i, 'lens') > 1) evPop(s, i, 'lens', p.evZ.x, p.evZ.y, 88); p.evZ = null; }
  });
  if (s.evG) { for (const F of s.evG) if ((F.t -= DT) <= 0) { say('pop', F, F.r); evHurt(s, F.o, foesIn(s, F.o, F.x, F.y, F.r), F.d, ev, 1); } s.evG = s.evG.filter(F => F.t > 0); if (!s.evG.length) s.evG = null; }
  SRC = c0;
}
// 손님에게는 태어난 자리만 보낸다. 움직임과 남은 시간은 화면이 같은 수치로 스스로 센다 (통신이 늘지 않게)
const evAny = s => !!(s.evP || s.evL || s.evF || s.evJ || s.evK || ev4Any(s));
const packEv = s => [(s.evP || []).map(q => [q.id, EVK.indexOf(q.k), q.o, SKI.indexOf(q.sk), Math.round(q.x), Math.round(q.y), q.g]), (s.evL || []).map(F => [F.id, SKI.indexOf(F.sk), Math.round(F.x), Math.round(F.y), Math.round(F.r)]), (s.evF || []).map(F => [F.id, Math.round(F.x), Math.round(F.y), Math.round(F.r)]),
  ...(s.evJ && s.evJ.length || s.evK && s.evK.length || ev4Any(s) ? [(s.evJ || []).map(F => [F.id, SKI.indexOf(F.sk), Math.round(F.x), Math.round(F.y), F.tg ? F.tg.id : F.ti]), (s.evK || []).map(F => [F.id, SKI.indexOf(F.sk), F.st, F.tg ? F.tg.id : F.ti || 0, Math.round(F.x), Math.round(F.y), Math.round(F.r), r1(F.T)])] : []), ...(ev4Any(s) ? ev4Pack(s) : [])];   // 옮겨 가는 것 · 묶인 표시 (3차) · 잔상과 모은 공격과 늘어난 시간 (4차)
function unpackEv(s, a) { a = a || [[], [], []]; s.evP = a[0].map(q => ({ id: q[0], k: EVK[q[1]], o: q[2], sk: SKI[q[3]], x: q[4], y: q[5], g: q[6] })); s.evL = a[1].map(F => ({ id: F[0], sk: SKI[F[1]], x: F[2], y: F[3], r: F[4] })); s.evF = a[2].map(F => ({ id: F[0], x: F[1], y: F[2], r: F[3] }));
  const mon = n => n ? (s.m || []).find(m => m.id === n) : null; s.evJ = (a[3] || []).map(F => ({ id: F[0], sk: SKI[F[1]], x: F[2], y: F[3], tg: mon(F[4]), ti: F[4] })); s.evK = (a[4] || []).map(F => ({ id: F[0], sk: SKI[F[1]], st: F[2], tg: mon(F[3]), ti: F[3], x: F[4], y: F[5], r: F[6], T: F[7], spot: F[3] ? 0 : 1 })); ev4Unpack(s, a); }
// ---- 4차 (시안 130): 이동 move · 방어와 회복 save · 몸 바꾸기 body · 결투장 duel. 화면은 fx130.js, 수치는 CFG.evo.move·save·body·duel ----
// 이동: 3단계 = 지나간 길의 잔상이 0.5초 뒤 한 번 벤다(s.evT), 5단계 = 떠난 자리에 잔상이 2초 서서 몬스터를 끌고 터진다(s.evM)
// 방어: 3단계 = 끝날 때 둘레의 적을 밀친다, 5단계 = 받은 공격을 모았다가(p.sv[id].n) 끝날 때 돌려준다 · 몸 바꾸기: 3단계 = 오래 간다, 5단계 = 쓰러뜨릴 때마다 늘어난다
const E4K = ['move', 'save', 'body', 'duel'], ev4St = (s, i, id) => { const p = isHero(s, i) && s.p[i]; return p && E4K.includes(EVF[id]) ? evStage(s, slotOf(p, id)) : 0; };
const ev4Say = (ev, t, i, id, x, y, o) => ev.push({ k: 'sx', w: 'ev4', t, a: i, id: SKI.indexOf(id), x: Math.round(x), y: Math.round(y), ...o });
function ev4D(s, i, id, k) { const p = s.p[i], sl = slotOf(p, id); return CF.evo.bind.base * lvScale(p.lv) * (1 + LV_PW * (sl ? sl.pw : 0)) * k * (CF.evo[EVF[id]].k && CF.evo[EVF[id]].k[id] || 1); }   // 피해가 없는 스킬은 기준 피해로 센다
// 누른 순간 (useSkill)
function ev4Use(s, i, sl) {
  const id = sl.id, st = ev4St(s, i, id), p = s.p[i], f = EVF[id]; if (!st || again46(p, id) || p.tbk) return;
  if (f === 'move') {
    if (id === 'leap' || id === 'swap') return;   // 탄이 맞아야 움직인다 (ev4Fly)
    const a = id === 'roll' || id === 'blink2' ? { x: p.ox, y: p.oy } : p; ev4From(s, i, id, st, a.x, a.y);
    if (id === 'ghost' || id === 'sprint') p.evR = { id, st, t: SK[id].t * pwK(p, id), x: p.x, y: p.y, n: 0 }; else p.evA = { id, st, x: a.x, y: a.y };
  } else if (f === 'save') (p.sv || (p.sv = {}))[id] = { st, n: id === 'pass' ? BAD46.filter(k => p[k] > 0).length * CF.evo.save.pass : 0, g: .16, on: 0 };
  else if (f === 'body') (p.bv || (p.bv = {}))[id] = { st, a: 0, g: 0 };
}
const ev4Fly = (s, i, id, x, y) => { const st = ev4St(s, i, id); if (st) { ev4From(s, i, id, st, x, y); s.p[i].evA = { id, st, x, y }; } };
function ev4From(s, i, id, st, x, y) { if (st > 1) (s.evM || (s.evM = [])).push({ id: s.nid++, o: i, sk: id, x, y, t: CF.evo.move.stay, fa: Math.atan2(s.p[i].fy, s.p[i].fx), tm: i, ty: 'X', summon: 1, own: i, hp: 1e9, mhp: 1e9, slow: 0, stun: 0, burn: 0, kt: 0 }); }
function ev4Cut(s, i, id, x, y, x2, y2, k = 1) { if (Math.hypot(x2 - x, y2 - y) < 24) return; (s.evT || (s.evT = [])).push({ id: s.nid++, o: i, sk: id, x: Math.round(x), y: Math.round(y), x2: Math.round(x2), y2: Math.round(y2), t: CF.evo.move.t, d: ev4D(s, i, id, CF.evo.move.d3 * k) }); }
// 받은 공격 모으기 (hurtPlayer 맨 앞, 반사막이 되돌린 탄, 얼음 결계가 맞은 순간)
function ev4Take(s, i, d, only) { const p = s.p[i]; if (!p || !p.sv) return; for (const id in p.sv) { const F = p.sv[id]; if (F.st > 1 && (!only || only === id) && (only || !['mirror', 'wall'].includes(id))) F.n = Math.min(CF.evo.save.max, F.n + d); } }
function ev4On(s, i, id) {   // 지금 켜져 있는가. 땅에 놓은 것은 그 자리를 돌려준다
  const p = s.p[i], fo = k => s.fo.find(F => F.k === k && F.o === i && F.t > 0);
  switch (id) {
    case 'barrier': case 'pal': return p.bar > 0 && p.barT > 0 && p; case 'guard': return p.shield > 0 && p; case 'mirror': return p.refl > 0 && p; case 'drain': return p.lc > 0 && p; case 'rewind': return p.rw && p;
    case 'hold': return p.hold > 0 && p; case 'rooted': return p.rt > 0 && p; case 'gates': return p.gt > 0 && p; case 'orb': return fo('orb') && p; case 'ward': return fo('ward'); case 'veil': return fo('veil'); case 'wall': return fo('wall');
  } return null;
}
const BODY4 = { giant: ['gi'], drum: ['dr'], backst: ['bk'], shadow: ['shd'], maul: ['ham'] };
function ev4Kill(s, i, ev) {   // 적을 쓰러뜨린 순간
  const p = isHero(s, i) && s.p[i]; if (!p || !p.bv) return; const E = CF.evo.body;
  for (const id in p.bv) { const F = p.bv[id]; if (F.st < 2 || !['drum', 'backst'].includes(id) || !(p[BODY4[id][0]] > 0) || F.a >= E.most) continue; F.a += E.add; for (const k of BODY4[id]) p[k] += E.add; ev4Say(ev, 'more', i, id, p.x, p.y, { n: Math.round(F.a / E.add) }); }
}
function ev4Maul(s, i, t, ev) {   // 망치로 친 자리가 울린다 (5단계)
  if (ev4St(s, i, 'maul') < 2) return; const E = CF.evo.body; ev4Say(ev, 'quake', i, 'maul', t.x, t.y, { r: E.r }); evHurt(s, i, foesIn(s, i, t.x, t.y, E.r).filter(m => m !== t), dmg2(s.p[i], slotOf(s.p[i], 'maul')) * E.ring, ev, 1);
}
const ev4Duel = (s, i) => { const F = s.fo.find(F => F.k === 'duel' && F.o === i && ringOn(F)); return F && ev4St(s, i, 'duel') ? 1 - CF.evo.duel.def : 1; };
function ev4Won(s, F, ev) { if (F.w4 || ev4St(s, F.o, 'duel') < 2 || !F.in.some(t => t !== s.p[F.o] && t.hp <= 0)) return; F.w4 = 1; const r = F.r + 30; ev4Say(ev, 'pop', F.o, 'duel', F.x, F.y, { r: Math.round(r) }); (s.evQ || (s.evQ = [])).push({ o: F.o, x: F.x, y: F.y, r, d: ev4D(s, F.o, 'duel', CF.evo.duel.d5) }); }
// 판을 비울 때(강화 타임·마지막 싸움)
function ev4Clear(s) { s.evT = s.evM = s.evQ = null; for (const p of s.p) p.evR = p.evA = p.sv = p.bv = null; }
// 두 폰: 자리와 모은 양만 보낸다. 남은 시간은 화면이 스스로 센다
const sv4 = s => (s.p || []).flatMap((p, i) => Object.entries(p.sv || {}).filter(([id, F]) => F.st > 1 && id !== 'pass').map(([id, F]) => [i, SKI.indexOf(id), Math.round(F.n), F.on ? 1 : 0, Math.round(F.x || 0), Math.round(F.y || 0)]));
const bv4 = s => (s.p || []).flatMap((p, i) => Object.entries(p.bv || {}).map(([id, F]) => [i, SKI.indexOf(id), F.st, r1(F.a)]));
const ev4Any = s => !!(s.evT && s.evT.length || s.evM && s.evM.length || sv4(s).length || bv4(s).length);
const ev4Pack = s => [(s.evT || []).map(F => [F.id, F.o, SKI.indexOf(F.sk), F.x, F.y, F.x2, F.y2]), (s.evM || []).map(F => [F.id, F.o, SKI.indexOf(F.sk), Math.round(F.x), Math.round(F.y)]), sv4(s), bv4(s)];
function ev4Unpack(s, a) {
  s.evT = (a[5] || []).map(F => ({ id: F[0], o: F[1], sk: SKI[F[2]], x: F[3], y: F[4], x2: F[5], y2: F[6] })); s.evM = (a[6] || []).map(F => ({ id: F[0], o: F[1], sk: SKI[F[2]], x: F[3], y: F[4] })); for (const p of s.p || []) p.sv = p.bv = null;
  for (const F of a[7] || []) { const p = s.p[F[0]]; if (p) (p.sv || (p.sv = {}))[SKI[F[1]]] = { st: 2, n: F[2], on: F[3], x: F[4], y: F[5] }; } for (const F of a[8] || []) { const p = s.p[F[0]]; if (p) (p.bv || (p.bv = {}))[SKI[F[1]]] = { st: F[2], a: F[3] }; }
}
function stepEv4(s, ev) {
  if (!s.evT && !s.evM && !s.evQ && !s.p.some(p => p.evR || p.evA || p.sv || p.bv)) return; const c0 = SRC, E = CF.evo; SRC = '';   // SRC를 비워 덧붙은 것이 다시 진화·융합을 부르지 않게
  s.p.forEach((p, i) => {
    if (p.hp <= 0) { p.evR = p.evA = p.sv = p.bv = null; return; }
    if (p.evA && !(p.teleT > 0 || p.dashT > 0 || p.kt > 0)) { const A = p.evA; p.evA = null; ev4Cut(s, i, A.id, A.x, A.y, p.x, p.y); }   // 도착
    if (p.evR) { const A = p.evR, M = E.move; A.t -= DT; if (Math.hypot(p.x - A.x, p.y - A.y) >= M.step && A.n < M.most) { A.n++; ev4Cut(s, i, A.id, A.x, A.y, p.x, p.y); A.x = p.x; A.y = p.y; } if (A.t <= 0 || A.n >= M.most) p.evR = null; }
    if (p.sv) for (const id in p.sv) {
      const F = p.sv[id], on = ev4On(s, i, id); if (on) { F.on = 1; F.x = on.x; F.y = on.y; F.g = 0; continue; } if ((F.g -= DT) > 0) continue; delete p.sv[id]; if (!F.on && id !== 'pass') continue;   // 켜진 적이 없다
      const S = E.save, at = ['ward', 'veil', 'wall'].includes(id) ? F : p, n = F.st > 1 ? F.n : 0; ev4Say(ev, 'back', i, id, at.x, at.y, { r: S.r, n: Math.round(n * 10) / 10 });
      const L = foesIn(s, i, at.x, at.y, S.r); if (n > 0) evHurt(s, i, L, n, ev, 1); for (const t of L) if (t.hp > 0 && t.ty !== 'l') knock(s, t, S.push, dirTo(at, t));
    }
    if (p.sv && !Object.keys(p.sv).length) p.sv = null;
    if (p.bv) for (const id in p.bv) {
      const F = p.bv[id], ks = BODY4[id]; if (!F.g) { F.g = 1; if (id === 'maul') F.two = 1; else { for (const k of ks) p[k] *= E.body.long; if (id === 'backst') p.hide *= E.body.long; if (id === 'drum') for (const q of [...s.p, ...s.m]) if (q !== p && q.dr > 0) q.dr = p.dr; } continue; }
      if (id === 'maul' && F.two && !(p.ham > 0) && !p.hq) { F.two = 0; p.ham = SK.maul.t; ev4Say(ev, 'more', i, id, p.x, p.y, { n: 1 }); continue; }   // 망치를 한 번 더
      if (id === 'shadow' && F.st > 1 && !F.two && p.shU && p.shd <= DT * 2) { F.two = 1; p.shU = 0; p.shd = SK.shadow.t; ev4Say(ev, 'more', i, id, p.x, p.y, { n: 1 }); continue; }   // 분신이 한 번 더 따라 쓴다
      if (!(p[ks[0]] > 0) && !(id === 'maul' && p.hq)) delete p.bv[id];
    }
    if (p.bv && !Object.keys(p.bv).length) p.bv = null;
  });
  if (s.evT) { for (const F of s.evT) if ((F.t -= DT) <= 0) { ev4Say(ev, 'cut', F.o, F.sk, F.x, F.y, { tx: F.x2, ty: F.y2 }); evHurt(s, F.o, foesIn(s, F.o, (F.x + F.x2) / 2, (F.y + F.y2) / 2, Math.hypot(F.x2 - F.x, F.y2 - F.y) / 2 + E.move.w + 40).filter(t => segD(t, F.x, F.y, F.x2, F.y2) <= E.move.w + (t.ty ? MT[t.ty].r : R)), F.d, ev, 1); } s.evT = s.evT.filter(F => F.t > 0); if (!s.evT.length) s.evT = null; }
  if (s.evM) { for (const F of s.evM) if ((F.t -= DT) <= 0) { ev4Say(ev, 'pop', F.o, F.sk, F.x, F.y, { r: E.move.r }); F.hp = 0; evHurt(s, F.o, foesIn(s, F.o, F.x, F.y, E.move.r), ev4D(s, F.o, F.sk, E.move.d5), ev, 1); } s.evM = s.evM.filter(F => F.t > 0); if (!s.evM.length) s.evM = null; }
  if (s.evQ) { const L = s.evQ; s.evQ = null; for (const F of L) evHurt(s, F.o, foesIn(s, F.o, F.x, F.y, F.r), F.d, ev, 1); }
  SRC = c0;
}
// ---------- 우두머리의 힘 (시안 85) ----------
// 우두머리마다 하나: 야영지가 열릴 때 받아 끝까지 간다 (둘이면 둘 다). p.lp = 이름 목록, lpD = 분신이 돌아오기까지. 화면은 pow.js, 수치는 CF.wave.pow
const LP_W = { 5: 'twin', 10: 'anti', 15: 'pois', 20: 'slow', 25: 'stun' }, LPK = Object.values(LP_W);
const lpHas = (p, id) => !!p && p.lp.includes(id), lpBig = m => 'eBDYQkwLK1234567890αβγλ'.includes(m.ty);
function lpGive(p, id) { if (!p.lp.includes(id)) p.lp.push(id); }
function lpProc(s, m, by, ev) {   // 스킬이나 기본 공격이 맞을 때마다. 큰 몬스터는 느려짐·기절이 절반, 우두머리와 큰 용은 원래 기절하지 않는다
  if (s.mode !== 'wave') return; const p = s.p[by], C = CF.wave.pow; if (!p || !p.lp.length || (m.lpA = m.lpA || [0, 0])[by] > s.time) return; m.lpA[by] = s.time + C.every; const b = lpBig(m) ? .5 : 1;
  if (lpHas(p, 'pois') && Math.random() < C.pois.p) { m.psn = Math.max(m.psn || 0, C.pois.n); m.psnT = C.pois.t; m.psnD = Math.max(m.psnD || 0, C.pois.d * lvScale(p.lv)); m.psnBy = by; }
  if (lpHas(p, 'slow') && Math.random() < C.slow.p) { if (!(m.slow > 0)) m.slowK = 0; m.slowK = Math.max(m.slowK || 0, C.slow.k * b); m.slow = Math.max(m.slow || 0, C.slow.t); }
  if (lpHas(p, 'stun') && !(m.lpS > s.time) && !m.dig && Math.random() < C.stun.p) { m.lpS = s.time + C.stun.again; m.stun = Math.max(m.stun || 0, C.stun.t * b); }
}
const twinOf = (s, i) => s.m.find(m => m.ty === 'I' && m.tm === i && m.hp > 0);
const twinT = p => ({ ...MT.I, rng: basicRange(p) - 20, cd: ATK_CD, spd: SPEED });   // 오라는 소환수 규칙(auraSummon·powSummon)이 곱한다
function twinCopy(s, i, sl, D, dmg) {   // 내 공격 스킬을 분신이 제자리에서 따라 쓴다
  const k = CF.wave.pow.twin.sk; if (!(k > 0) || s.mode !== 'wave' || !lpHas(s.p[i], 'twin') || !(D.d > 0) || !COPY.includes(D.kind) || ['summon', 'turret', 'wall', 'dummy', 'hawk', 'pillar'].includes(D.kind)) return;
  const m = twinOf(s, i); if (!m || m.stun > 0 || dist(m, s.p[i]) > CF.wave.pow.twin.near) return;
  s.sq.push({ i, id: sl.id, T: AIM, tw: m.id, t: SK.shadow.lag + (D.kind === 'shot' || D.kind === 'proj' || D.kind === 'tgt' ? D.wind || 0 : 0), dmg: dmg * k, n: D.kind === 'shot' ? D.cnt || 1 : 1 });
}
function stepPow(s, ev) {
  const C = CF.wave.pow.twin;
  for (let i = 0; i < heroN(s); i++) {
    const p = s.p[i], gone = s.wp[i].gone; if (!lpHas(p, 'twin')) continue; const m = twinOf(s, i);
    if (m) {
      if (gone) { m.hp = 0; continue; }
      const h = p.mhp * C.k; if (Math.abs(h - m.mhp) > .01) { m.hp *= h / m.mhp; m.mhp = h; } if (m.lpL !== p.lv) { m.lpL = p.lv; m.kl = 1; m.dmg = ATK_DMG * lvScale(p.lv) * C.k; m.dl = -1; }
      if (p.hp > 0 && dist(m, p) > 520) { m.x = p.x - 40; m.y = p.y + 30; m.tg = -1; }   // 너무 멀어지면 (순간이동) 옆으로 온다
      p.lpD = -1; continue;
    }
    if (gone || !(p.hp > 0)) continue; if (p.lpD < 0) p.lpD = C.back; else if (p.lpD > 0) p.lpD = Math.max(0, p.lpD - DT);
    if (!p.lpD) { const h = p.mhp * C.k; s.m.push({ id: s.nid++, tm: i, ty: 'I', summon: 1, own: i, syn: 0, x: p.x - 40, y: p.y + 30, hp: h, mhp: h, dmg: ATK_DMG * lvScale(p.lv) * C.k, kl: 1, lpL: p.lv, rng: 60, life: 1e5, life0: 1e5, cd: .4, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 }); ev.push({ k: 'sx', w: 'lpTwin', a: i, x: Math.round(p.x - 40), y: Math.round(p.y + 30) }); p.lpD = -1; }
  }
}

// ---------- 라인전 막타 돈과 본진 상점 (시안 105, 2026-12-28 사용자) ----------
// 막타를 친 영웅만 돈을 받고, 본진 타워 둘레(CF.shop.r)에서 산다. 산 것은 판 끝까지 남고 되팔지 않는다. 화면은 shop.js, 사기는 입력의 inp.by(장비 번호+1)
const shopOn = s => LANEM && !s.mode && CF.shop.on > 0 && !s.lit;   // 스킬 연습(s.lit)에는 없다
const shopNear = (s, i) => { const T = myTower(s, i); return !!T && dist(s.p[i], T) <= CF.shop.r; };
const shopK = (s, i) => { const L = foeL(s, i), n = L.reduce((a, j) => a + eqN(s.p[j]), 0) / L.length; return n - eqN(s.p[i]) > CF.shop.up[0] ? CF.shop.up[1] : 1; };   // 뒤처지면 막타 돈을 더 받는다
function goldGet(s, i, v, at, ev) { if (!v || !shopOn(s)) return; v = Math.round(v * shopK(s, i)); s.p[i].gd += v; ev.push({ k: 'gd', w: 'get', b: i, v, x: Math.round(at.x), y: Math.round(at.y) }); }
function shopNo(s, i, k) {   // 못 사는 까닭 ('' = 살 수 있다)
  const p = s.p[i], D = CF.shop.it[EQK[k]]; return !D || !shopOn(s) || s.over || p.hp <= 0 ? 'off' : p.eq[k] >= D[2] ? 'max' : !p.eq[k] && p.eq.filter(n => n).length >= CF.shop.kinds ? 'kind' : p.gd < D[1] ? 'gold' : !shopNear(s, i) ? 'far' : '';
}
function shopBuy(s, i, k, ev) {
  const p = s.p[i], w = shopNo(s, i, k); if (w) { if (w !== 'off') ev.push({ k: 'gd', w: 'no', b: i, i: k, y: w }); return; }
  const D = CF.shop.it[EQK[k]], n = p.eq[k], r = (1 + D[0] * (n + 1)) / (1 + D[0] * n); p.gd -= D[1]; p.eq[k]++;
  if (k === 2) { const u = p.mhp * (r - 1); p.mhp += u; p.hp += u; p.hpK *= r; } else if (k === 5) { const u = p.mmp * (r - 1); p.mmp += u; p.mp += u; }
  ev.push({ k: 'gd', w: 'buy', b: i, i: k, n: p.eq[k], x: Math.round(p.x), y: Math.round(p.y) });
}
// 누르는 장비 (시안 117, 입력 inp.by = 101 + 장비 번호): 돼지 저금통은 pigT초마다 돈, 부엉이는 선 자리에 owlT초 앉아 둘레를 밝힌다. 다시 쓸 수 있는 때는 p.pg, p.ow = [x, y, 떠나는 때, 다시 쓰는 때]
const gearAt = (p, k) => k === 9 ? p.pg || 0 : k === 11 ? p.ow ? p.ow[3] : 0 : 0, gearOk = (s, i, k) => (k === 9 || k === 11) && !!s.p[i].eq[k] && shopOn(s) && !s.over && s.p[i].hp > 0 && s.time >= gearAt(s.p[i], k);
function gearUse(s, i, k, ev) {
  if (!gearOk(s, i, k)) return; const p = s.p[i], C = CF.shop, e = { k: 'gd', w: 'use', b: i, i: k, x: Math.round(p.x), y: Math.round(p.y) };
  if (k === 9) { p.pg = s.time + C.pigT; p.gd += e.v = C.it.pig[0]; } else p.ow = [e.x, e.y, r1(s.time + C.owlT), r1(s.time + C.owlCd)];
  ev.push(e);
}
// 봇: 돈이 모이면(CF.shop.bot = 다쳤을 때, 멀쩡할 때) 상대가 멀 때 본진으로 가서 산다. 끊긴 친구의 돈은 쓰지 않는다. want: 시험에서 살 것을 정할 때
function shopGo(s, i) { const p = s.p[i], [a, b] = CF.shop.bot; if (!shopOn(s) || (s.aw && s.aw[i] > 0) || p.gd < (p.hp < p.mhp * .6 ? a : b) || !shopPick(s, i, 1) || foeL(s, i).some(j => s.p[j].hp > 0 && dist(s.p[j], p) < 260)) return null; const T = myTower(s, i); return T && dist(p, T) > CF.shop.r - 40 ? T : null; }
function shopPick(s, i, far) {   // 살 수 있는 것 중 하나 (장비 번호+1, 없으면 0)
  const p = s.p[i]; if (!far && gearOk(s, i, 9)) return 110;   // 저금통은 되는 대로 누른다
  if (!shopOn(s) || (s.aw && s.aw[i] > 0) || (!far && !shopNear(s, i))) return 0;
  const L = (p.want || [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 12]).filter(k => { const w = shopNo(s, i, k); return !w || (far && w === 'far'); }); return L.length ? (p.want ? L[0] : pickOf(L)) + 1 : 0;
}

// ---------- 기본 공격 키우기 (시안 87 다) ----------
// 웨이브에서만: 영웅마다 기본 스탯(CF.wave.ba.st)이 다르고, 기본 공격이 여럿을 때리고, 강화 횟수로 다섯 가지(힘·빠르기·넓이·회피·크리티컬, p.bu)를 키운다. 특기(buN)에는 영웅 탭에서 찍은 것을 모두 센다(2026-12-28 사용자, 여섯째 p.bu[5] = 튼튼한 몸).
// 점수가 쌓이면 몇 번째 공격마다 큰 한 방이 나간다 (p.bn = 센 횟수). 화면은 atk.js, 직업이 없는 옛 봇 시험(cls '')은 예전 그대로다
const BU_K = ['pow', 'spd', 'wide'], buN = p => p.bu.reduce((v, n) => v + (n || 0), 0), buSt = p => CF.wave.ba.st[p.cls] || null, hSt = p => CF.hero.st[p.cls] || null, isWv = s => s.mode === 'wave';
const buBig = p => { const n = buN(p), B = CF.wave.ba.big; return n >= B.at[1] ? 2 : n >= B.at[0] ? 1 : 0; };   // 큰 한 방 단계
const isCrt = id => !!(SKC[id] && SKC[id].crt && !isAura(id));   // 누르는 크리티컬 스킬. 융합한 칸의 이름은 카드 목록에 없다
const crUp = p => 1 + (WAVEM ? 0 : BOSSM ? CF.wave.ba.crB[1] : (CF.wave.ba.crH[p.cls] || 0) + (LANEM ? CF.wave.ba.crB[0] : 0)) * p.sk.reduce((a, x) => a + (isCrt(x.id) ? 1 : 0), 0) + CF.wave.ba.crUp[LANEM || BOSSM ? 1 : 0] * p.sk.reduce((a, x) => a + (isCrt(x.id) ? x.pw || 0 : 0), 0) + CF.wave.ba.crUp[2] * p.sk.reduce((a, x) => a + (isCrt(x.id) ? ptOf(x, 3) : 0), 0);   // 크리티컬 스킬의 위력은 기본 공격 피해로 간다
const buAtk = p => { const S = hSt(p); return (S ? S.at * (1 + CF.wave.ba.pow * p.bu[0]) : 1) * crUp(p) * (p.mf > 0 ? mfD(p).at * (CF.mf[p.cls] || 1) * (WAVEM ? CF.mf.wv[p.mf - 1] : LANEM ? CF.mf.ln[p.mf - 1] : BOSSM && p.mf === 3 ? CF.mf.bs : 1) : 1); }, buCd = p => { const S = hSt(p); return (S ? S.cd / (1 + CF.wave.ba.spd * p.bu[1]) : ATK_CD) / (p.mf > 0 ? mfD(p).as : 1); }, buW = p => 1 + CF.wave.ba.wide * p.bu[2];
// 영웅마다의 능력치(CF.hero.st)를 판이 시작할 때 한 번 곱한다. 모든 모드. 이동 속도는 spd, 받는 피해는 hurtPlayer가 읽는다
function heroStat(s) { for (const p of s.p) { const S = hSt(p); p.wv = isWv(s) ? 1 : 0; if (!S || p.hs !== 1 || p.x > W) continue; p.hs = S.hp; p.hpK = S.hp; p.mhp *= S.hp; p.hp = p.mhp; p.mmp *= S.mp; p.mp = p.mmp; } }
const inFan = (p, t, dx, dy, r, cos) => { const x = t.x - p.x, y = t.y - p.y, d = Math.hypot(x, y); return d <= r + MT[t.ty].r && (d < 30 || (x * dx + y * dy) / d >= cos); };
// 맞는 순간 둘레의 다른 몬스터도 맞는다. big = 큰 한 방
function buSpread(s, i, t, base, big, ev) {
  const p = s.p[i], C = CF.wave.ba, S = buSt(p); if (!S || !isWv(s) || !t.ty || !foes(s, t.tm, i)) return;
  const w = buW(p) * (big === 2 ? C.big.r2 : 1), k = (big ? C.big.k : CRT ? C.crW : C.k) , [dx, dy] = dirTo(p, t), r = (big ? S.R : S.r) * w, ok = m => m !== t && foes(s, m.tm, i) && seen(m);
  let L;
  if (S.cos !== undefined) L = s.m.filter(m => ok(m) && (big ? dist(m, p) <= r + MT[m.ty].r : inFan(p, m, dx, dy, r, S.cos)));
  else if (!S.w) L = s.m.filter(m => ok(m) && dist(m, t) <= r + MT[m.ty].r);
  else { const A = big ? [-S.sp, 0, S.sp] : [0], h = S.w * w; L = s.m.filter(m => ok(m) && A.some(a => { const c = Math.cos(a), n = Math.sin(a), ux = dx * c - dy * n, uy = dx * n + dy * c, x = m.x - p.x, y = m.y - p.y, f = x * ux + y * uy; return f > 0 && f <= dist(p, t) + r && Math.abs(x * uy - y * ux) <= h + MT[m.ty].r; })); }
  L.sort((a, b) => dist(a, t) - dist(b, t)); BAS = 1; try { for (const m of L.slice(0, C.max)) hurtMinion(s, m, base * k * VS_MINION, i, ev); } finally { BAS = 0; }
  ev.push({ k: 'sx', w: 'ba' + (big || 0), a: i, x: Math.round(t.x), y: Math.round(t.y), dx: r2(dx), dy: r2(dy), r: Math.round(r) });
}

// ---------- 두 번에 나눠 맞는 기본 공격 (네아 왼손, 오린 돌아오는 혼, 수치는 CFG.wave.ba.st의 two) ----------
function baseHit(s, i, t, base, ev, big) {   // 기본 공격 한 번: 네아와 오린은 절반씩 두 번 맞는다
  const p = s.p[i], S = isWv(s) && !t.ball ? buSt(p) : null;
  if (S && S.two) { base /= 2; (s.b2 || (s.b2 = [])).push({ i, t, base, big, w: S.two }); }
  landBasicAttack(s, i, t, base, ev, big);
}
function stepBase2(s, ev) {   // 둘째 번: 첫째에 쓰러졌으면 가까운 다른 적을 때린다
  const L = s.b2; s.b2 = [];
  for (const q of L) {
    if ((q.w -= DT) > 0) { s.b2.push(q); continue; }
    const p = s.p[q.i]; if (s.over || !(p.hp > 0)) continue;
    const t = (q.t.tower || q.t).hp > 0 ? q.t : pickTarget(s, q.i); if (t) landBasic1(s, q.i, t, q.base, ev, q.big);
  }
}

if (typeof module !== 'undefined') module.exports = { spiritR, spiritFill, stepMob, avLock, clubIn, outPhys, evTop, evTxt, EVX, mfKeys, mfLock, MFID, crOf, crM, crSp, tag46, GN, isDark: () => DARKM, sd20, dkFlow, lairC, dkShut, dkGot, dkOpen, dkRoom, dkMate, DK_ST, DK_TIER, DK_RANK, dkWarpOk, dkUse, rlOk, rlUsed, dkDragon, nestAt, gatePt, ringV, packBag, unpackBag, gearUse, gearOk, gearAt, seedN, seedB, glass, frost, spawnWave, itT, waveEnds, shareMaw, drCast, evTxt, pickTarget, hurtMinion, shareIce, iceMove, icePut, jailOn, ballAt, danceF, skAt, skDur, twinAt, vanAt, SF_A, SF_B, SF_T, SF_S, SF_M, sfOf, MV_F, MV_ALL, MV_T, fuOk, fuCol, fuTxt, TWK, stepLens, lensMp, endLens, arenaMap, mapNo, mapSet, iceHit, holeAt, lakeBot, packIce, unpackIce, stepArena, runLv, stepRun, recNew, recOn, recHit, myMd, evOf, crOf, luck, landBasicAttack, mskHit, hit, EQK, EQ_AU, eqV, eqN, shopOn, shopNear, shopK, shopNo, shopBuy, shopGo, shopPick, goldGet, sightOf, spd, wakeUp, ITK, itOn, bagN, bagAt, bagPut, bxDrop, itemRoll, itemUse, barAt, axOf, nestAt, gateShut, gateOpen, nestOpen, riftOpen, riftGate, duelOpen, duelMake, duelIn, duelView, stepDuel, shadeBot, packEx, unpackEx, soloFrom, teamBot, palTv, mates, same, foeL, foeI, stepRise, laneAt, friendAway, friendBack, campOpen, takeCard, ensureOffer, bossStars, heroPs, heroV, dmg2, hurtPlayer, baseHit, twOut, CLS, HERO_CLS, basicRange, BKEY, bossKind, onSnow, glide, isCh, stepChief, stepLair, lairOk, lairV, lairK, lairB, coneIn, laneU, laneH, laneLv, laneOk, sees, stepSight, markUns, hid, stepStar, packStar, unpackStar, starAway, heroStat, buSt, buN, buBig, buAtk, buCd, buW, buSpread, BU_K, LP_W, LPK, lpGive, lpHas, twinOf, stepPow, NH, NM, lvEase, wvEase, lvScale, gainExp, useBase,  EVF, EVT, evStage, evTxt, evGone, evAny, packEv, unpackEv, fsk, starN, orbOn, myNo, MY_NO, MY_ST, MY_ET, fuT, shootBall, MY_ID, MY_S, MY_E, MY_C, MY_KEYS, myCan, myLeft, myFix, myAuto, myName, myNum, mySet, isMy, myOk, myTwin, myCode, myRead, myPack, myTake, myMove, myTxt, bid, cleanSwap, swapDone, statAct, newSlot, skCd, FU, FUK, FU_OF, FU_FRONT, fuCd, fuName, fuPairs, fuse, cubAt, bossPush, rollP, crumI, glyphI, thornOn, facing, bossRest, bossNext, bossMon, isPsv, psvV, manaK, shareAuras, auraV, auraM, lvT, pwType, stepSup, GIFTS, supSet, supOf, supRoll, SUPS, SUPN, bossSeq, spinDir, aimed, aimTo, aimMax, aimR, refundK, packMsk, unpackMsk, drIn, packWv, unpackWv, friendLeft, soloFrom, heroN, genOffer, isNear, campAct, okIn, poolOf, askAim, hurtTower, hurtMinion, bossSafe, ringR, quakeR, spinA, inSafe, isMove, loadOk, packBo, unpackBo, foes, foeOf, bossOf, bossBot, bossIn, SKI, ZK, r2, botSpin, CFG: CF, cfgSet, useCfg, stepProj, packSx, unpackSx, KB_MUL, SKC, setMap, MAPS, mkTowers, frontTower, CAMPS, GATES, GATE_N, LANE_T, LANE_B, randLoad, cleanLoad, loadN, PRESS_N, isAura, aurasOf, SOD, soN, SO_LV, newState, stepMove, useSkill, useBase, stepWorld, pack, unpack, SK, ELS, DT, dist, towerPos, TOWER_X, H, W, pickOf, EXP_NEED, threatDir, rollSlot, WAVE_N, MT, SK2, LOAD_N, manaOf, SKILL_CARDS: SKC, TAB_CAT: SKT, ARENA_R0, KB, ARENA_ST, fillLoad, offerNew, FK, wallPush, flies, seen, shadowAt, spawnMonsters, statAct, statAuto, stCells, pwType, ELN };
