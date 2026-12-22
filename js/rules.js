// 게임 규칙 (판정): 화면과 분리. 방장만 판정하고, 손님은 이동만 미리 계산한다.
// 브라우저와 node(봇 시뮬레이션 tools/sim.js) 양쪽에서 쓴다. window·document를 쓰지 않는다.
// ---------- 공통 규칙 (판정 코드: 화면과 분리. 방장만 판정하고, 손님은 이동만 미리 계산한다) ----------
// 맵 크기는 모드마다 다르다: 대전 1670×1000 (시안 22: 시안 13의 2500을 2/3로, 진영 사이를 줄임), 웨이브 1360×1540 (네 문 모두 가운데 타워에서 18칸)
// newState가 setMap(mode)로 바꾼다. 다른 파일은 W·H·LANE_T·LANE_B·TOWER_X·GATES를 실행 중에만 읽는다
// 아레나 1:1 (시안 14, C3·M2): 1200×1200, 가운데 둥근 경기장
// 수치는 config.js의 설정 표(CFG)에서 읽는다 (v43, 설정 페이지 ①). 아래 이름들은 맨 끝 useCfg()가 채운다 (불러올 때 + cfgSet 뒤)
const { CFG: CF, CFG_DEF: CF0, cfgMerge: cfMerge } = typeof CFG !== 'undefined' ? { CFG, CFG_DEF, cfgMerge } : require('./config.js');
let MAPS;
let W = 0, H = 0, LANE_T = 0, LANE_B = 0, BOSSM = false, ARENA = false;   // ARENA: 지금 판이 아레나인지 (setMap이 정한다)
const DT = 1 / 30; let SPEED, R;
let ATK_CD, ATK_DMG, ATK_RNG, BASE_HP, HP_PER_LV, MAX_LV, ATK0, START_X, WAVE_START, CALM_T, CALM_HEAL, HIDE_SPD;
let VS_MINION, VS_TOWER, MINION_VS_P;   // 플레이어가 미니언·타워에 주는 피해 배수, 미니언이 영웅에게
let GAME_T, FIRST_WAVE, WAVE_T;
const TOWER_X = [0, 0]; let TW_X, TOWER_RANGE, TOWER_CD, TOWER_R, TW_HERO, TW_MINION, TW_ESCORT, TW_NOESC;
// 대전 타워: 팀마다 본진 하나 (시안 13 "라", 예전 바깥 800 → 안쪽 900 → 본진 1100) [x, 체력, 종류]. 본진이 부서지면 진다. 웨이브는 가운데 타워 하나
let WAVE_TOWER_HP, WAVE_TOWER_DMG;   // 웨이브 가운데 타워: 사방에서 오니 대전 타워보다 튼튼하게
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
const foes = (s, a, b) => a !== b && !(s.co && a < 2 && b < 2);   // a편과 b편이 적인가 (영웅 번호, 몬스터 tm, 탄·예고 주인 o)
const foeOf = (s, i) => s.co ? NOFOE : s.p[1 - i];                 // 영웅 i의 상대 영웅
const sumFoe = (s, t, tm) => foes(s, t.tm, tm) && (t.tm !== 2 || !!s.co || t.ag === tm);   // 소환수가 노릴 적: 숲 캠프는 주인과 싸우는 중일 때만, 협동의 적은 늘
const bossOf = s => s.co ? s.m.find(m => m.ty === 'L' && m.hp > 0) || null : null;   // 보스 협동전의 보스 (js 아래쪽 stepBoss)
const gapR = t => t.ty === 'L' ? MT.L.r - R : 0;   // 보스는 몸이 커서, 사거리를 잴 때 몸 크기만큼 가깝게 친다
const BOSS_B = -3;   // 사건에서 '맞은 사람' 자리에 보스를 적을 때
const frontTower = (s, tm) => s.t.find(t => t.tm === tm && t.hp > 0) || null;
// 숲 캠프 (중립 몬스터, tm 2): 잡은 영웅이 경험치를 받는다. 다 잡으면 다시 나온다 [x, y, 종류, 마리 수, 다시 나오는 초]
let CAMPS;
let CAMP_FIRST, CAMP_LEASH, CAMP_WK, CAMP_TK;   // 처음 나오는 시간, 캠프에서 이만큼 멀어지면 쫓기를 멈추고 돌아간다, 세지는 정도
// 혼자 웨이브 몬스터 문: 동, 서, 북, 남
const GATES = [[W + 40, H / 2], [-40, H / 2], [W / 2, LANE_T - 50], [W / 2, LANE_B + 50]], GATE_N = ['동', '서', '북', '남'];
function setMap(mode) {   // 배열은 그 자리에서 바꾼다 (node 도구가 받아 둔 것도 같이 바뀌게)
  [W, H, LANE_T, LANE_B] = MAPS[MAPS[mode] ? mode : 'pvp'];
  ARENA = mode === 'arena'; BOSSM = mode === 'boss';
  TOWER_X[0] = TW_X; TOWER_X[1] = W - TW_X;
  GATES.splice(0, 4, [W + 40, H / 2], [-40, H / 2], [W / 2, LANE_T - 50], [W / 2, LANE_B + 50]);
}
let MT;   // 미니언·몬스터·소환수 종류 (config.js mon)
let WAVE_HP2;   // 웨이브 몬스터 체력 배수
let WAVE_N, WAVE_GAP, WAVE_MAX, WAVE_FIRST, WAVE_CNT0, WAVE_CNTK, WAVE_CNTM, WAVE_HPK, WAVE_DMGK, WAVE_EXPK, RSP0, RSPK, LANE_K;
let EXP_A, EXP_B; const EXP_NEED = lv => EXP_A + EXP_B * lv;   // lv → lv+1에 필요한 경험치
const lvScale = lv => 1 + (lv - 1) * HP_PER_LV / BASE_HP;
const PREFIX = 'sfa21-';                            // 버전이 다른 화면끼리는 서로 못 찾게 한다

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
const immune = t => !t.ty && t.anti > 0;
function immuneFx(s, t, ev, sk) {   // '면역' 표시. 계속 닿는 스킬은 0.6초에 한 번만
  if (!sk && s.time - t.immAt < 0.6 && s.time >= t.immAt) return;
  t.immAt = s.time;
  ev.push({ k: 'sx', w: 'antiAbsorb', sk, b: s.p.indexOf(t), x: Math.round(t.x), y: Math.round(t.y) });
}
function beginAnti(p) {   // 켜는 순간 걸려 있던 상태 이상도 사라진다 (이동저하는 남는다)
  p.anti = SK.anti.t;
  p.stun = p.frz = p.sil = p.fear = p.curse = p.burn = p.burnAcc = p.psn = p.psnAcc = p.crs = p.iceN = 0;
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
const SK = {};
for (const id in SKC) { const { n, tab, act, fx, ult, nw, off, ...f } = SKC[id]; SK[id] = { n, cat: SKT[tab], ...f }; }
const SK2 = Object.keys(SKC).filter(id => !SKC[id].off);   // 지금 고를 수 있는 스킬 (off = 뺀 카드: 관통 창)
// 시작할 때 고르는 개수: 아레나 8 · 웨이브·보스 6 · 라인전 START_N(2, 나머지는 레벨업 카드로)
let START_N;
const LOAD_N = 8, PRESS_N = 6, loadN = mode => mode === 'arena' ? 8 : mode === 'wave' || mode === 'boss' ? 6 : START_N;   // 누르는 스킬은 어디서나 6개까지. 맨 위 두 칸은 라인전·웨이브 = 안티·디스펠, 아레나 = 오라 2개
let MP_MAX, MP_REG;   // 마나
// 기술을 쓰면 이만큼 제자리에 묶인다 (돌진은 돌진 시간 + 빈틈)
const lockOf = D => (D.kind === 'dash' ? D.t : 0) + (D.wind || D.delay || 0) + (D.rec || 0) + (D.cnt > 1 ? (D.cnt - 1) * (D.gap || 0) : 0);
const SKI = Object.keys(SK);
const ZK = ['line', 'quake', 'met', 'arc', 'spin', 'nova', 'strike', 'slam', 'bSlam', 'bSweep', 'bMark'];   // 바닥 예고 종류. arc·spin·nova = 근접 기술 선딜레이(바닥 예고 뒤 판정)
let PICK_MAX, REROLLS, SK_MAX, CARD_N, LV_PW, LV_EFCD, LV_EFMP, LV_AURA, HP_CARD, EXP_SHARE;

// 캐릭터: 고른 8칸(sk), 속성 소켓(so), 마나. 몸 속성(el)은 소켓에서 정해진다
function newPlayer(i) {
  return { x: i ? W - START_X : START_X, y: H / 2, fx: i ? -1 : 1, fy: 0, hp: BASE_HP, mhp: BASE_HP, lv: 1, exp: 0, atk: ATK0,
    dashT: 0, dx: 0, dy: 0, dv: 0, mv: '', seq: 0, aggro: 0, calm: 0, el: '', lock: 0, sk: [], so: [],
    mp: MP_MAX, mmp: MP_MAX, bar: 0, barT: 0, teleT: 0, tp: 0, pend: null,
    slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, burnAcc: 0, kt: 0, kx: 0, ky: 0,
    shield: 0, chD: 0, hits: [], ox: 0, oy: 0, inv: 0, dgAge: 9, dgHit: 0, pf: 0, sil: 0, frz: 0, ghost: 0, rw: null, kT: 0,
    au: [], fear: 0, anti: 0, emp: 0, lnk: 0, lnkT: 0, spin: 0, curse: 0, cls: '', bs: [], hold: 0, ctr: 0, root: 0, shd: 0,   // bs: 라인전 기본기 칸 [{ id, cd }] (8칸 밖 따로 버튼)   // 12-21 개편: 공포·안티·다음 스킬 강화·사슬 남은 시간·묶인 시간·회전베기 켜짐·저주 낙인
    pk: { q: [], of: [], rr: REROLLS }, spt: 0, rdy: 0, usd: [], nx: null };   // usd: 아레나에서 이미 쓴 스킬(다시 못 씀), nx: 스킬 바꾸기 판에서 고르는 중인 8칸, spt: 아레나 스탯 점수 남은 것, rdy: 스탯 판 준비 끝
}
// 고른 칸 넣기 (n개까지): 고른 차례 그대로가 버튼 자리(Q부터)다. 오라도 자기 칸을 차지한다. 강화 카드로 pw(위력) 또는 ef(효율)이 오른다
const newSlot = id => ({ id, lv: 1, pw: 0, ef: 0, cd: 0, ch: 2, pt: [0, 0, 0, 0, 0] });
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
  if (mode !== 'arena' && loadN(mode) < PRESS_N) return twoCats(shuffle(SK2.filter(id => !isAura(id))), loadN(mode));   // 라인전: 2개로 시작
  const by = c => shuffle(SK2.filter(id => SK[id].cat === c));
  const atk = by('atk').slice(0, 3), sum = by('sum').slice(0, 1), aura = by('aura').slice(0, loadN(mode) - PRESS_N);
  return atk.concat(sum, by('move').slice(0, 2), aura);
}
// 받은 스킬이 이 모드의 개수와 맞는지 확인 (틀리면 무작위)
function cleanLoad(l, mode) { const a = Array.isArray(l) ? [...new Set(l.filter(id => SK2.includes(id)))] : []; return a.length === loadN(mode) && a.every((id, k) => isAura(id) === k >= PRESS_N) ? a : randLoad(mode); }
// 캐릭터 종류 (12-21 개편): 영웅 모양 → 직업. 무기 스킬(wpn)의 끝자리 효과 등이 직업마다 다르다
const HERO_CLS = { lion: 'war', star: 'mage', hunter: 'arch' }, CLS = ['', 'war', 'mage', 'arch'];
const BASE_SK = Object.keys(SKC).filter(id => SKC[id].base);   // 라인전 기본기 (카드 base: 안티·디스펠)
function newState(mode, load, load1, hr) {
  setMap(mode);
  const s = { tick: 0, time: 0, wave: 0, next: FIRST_WAVE, p: [newPlayer(0), newPlayer(1)], pr: [], zn: [], m: [], cq: [], cpr: [], tt: [], gf: [], fo: [], sq: [], cg: [], t: mkTowers(mode), nid: 1, over: false, winner: -1, why: '' };
  if (Array.isArray(hr)) s.p.forEach((p, i) => { p.cls = HERO_CLS[hr[i]] || ''; });
  if (mode === 'wave') {   // 혼자 웨이브: 상대 영웅·상대 타워 없음. 내 타워를 지킨다
    s.mode = 'wave'; s.next = WAVE_FIRST; s.clr = 1; s.dead = 0; s.rsp = 0;
    // 상대 자리(p[1])는 쓰러진 채 맵 밖에 둔다 = 몬스터 편. 몬스터 바닥 예고 공격의 속성 효과(addStatus)는 이 자리의 속성(불) 기준
    Object.assign(s.p[1], { hp: 0, x: W + 600, el: 'fire' }); s.p[0].x = W / 2 + WAVE_START;
  }
  if (mode !== 'arena') s.p.forEach(p => { p.bs = BASE_SK.map(id => ({ id, cd: 0 })); });   // 라인전·웨이브는 안티·디스펠 2칸. 아레나엔 없음
  if (mode === 'arena') { s.mode = 'arena'; s.next = 1e9; s.rw = [0, 0]; s.rd = 1; s.p.forEach(p => { p.mhp *= ARENA_HPK; }); arenaReset(s); }
  if (mode === 'boss') {   // 보스 협동전 (만드는 중, 로비에서는 준비 중): 두 영웅이 한 편. 타워·미니언·숲 캠프 없음
    s.mode = 'boss'; s.co = 1; s.next = 1e9; bossInit(s);
  }
  s.cp = (mode === 'arena' || mode === 'boss' ? [] : CAMPS[mode === 'wave' ? 'wave' : 'pvp']).map(c => ({ c, t: CAMP_FIRST, ids: [] }));
  if (load) setLoadout(s.p[0], load, loadN(mode));
  if (load1) setLoadout(s.p[1], load1, loadN(mode));
  return s;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const seen = m => m.hp > 0 && !m.dig;                              // 때릴 수 있는가 (땅속 두더지는 안 됨)
const flies = t => !!t.ty && !!MT[t.ty].fly && !(t.gnd > 0);       // 지금 하늘에 떠 있는가 (gnd: 땅에 떨어진 시간)
const isGnd = id => !!(id && SK[id] && SK[id].gnd);                // 땅 스킬: 하늘 몬스터에게 안 맞는다
function dirTo(a, b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
const towerPos = i => ({ x: TOWER_X[i], y: H / 2 });
function clampP(p) { if (p.fo) for (const F of p.fo) wallPush(F, p, R); p.x = Math.max(R + 40, Math.min(W - R - 40, p.x)); p.y = Math.max(LANE_T + R, Math.min(LANE_B - R, p.y));
  if (ARENA) { const dx = p.x - W / 2, dy = p.y - H / 2, d = Math.hypot(dx, dy), m = ARENA_OUT - R; if (d > m) { p.x = W / 2 + dx / d * m; p.y = H / 2 + dy / d * m; } }
  if (BOSSM) { const dx = p.x - W / 2, dy = p.y - H / 2, d = Math.hypot(dx, dy) || 0.01, m = Math.max(MT.L.r + R, Math.min(CF.boss.r - R / 2, d)); if (m !== d) { p.x = W / 2 + dx / d * m; p.y = H / 2 + dy / d * m; } } }   // 보스전: 보스 몸 바깥 ~ 싸움터 끝.  아레나: 바깥 벽(용암 끝)까지만
// 유령 질주: 기존 스냅샷 칸에 남은 가속 시간을 보낸다. 중도 해제하면 음수로 보낸다.
const ghostInv = p => p.ghost > SK.ghost.t - SK.ghost.inv + 1e-6;
const spd = p => SPEED * (p.spin ? 0.7 : 1) * (p.slow > 0 ? 1 - p.slowK : 1) * (1 + auraV(p, 'aSpd') + (p.sprint > 0 ? SK.sprint.val : 0) + (p.hide > 0 ? HIDE_SPD : 0) + (Math.abs(p.ghost || 0) > 0 ? SK.ghost.val : 0) + (soN(p, 'wind') ? SOX.wind.sp[soN(p, 'wind') - 1] : 0));
const skCd = (p, sl) => SK[sl.id].cd * Math.pow(LV_EFCD, sl.ef || 0) * (1 - auraV(p, 'aCd')) * (1 - ARENA_ST.CD * ptOf(sl, 4));
const manaOf = (p, sl) => sl ? (SK[sl.id].mana || 0) * Math.pow(LV_EFMP, sl.ef || 0) : 0;
const castMana = (p, sl) => sl.id === 'whirl' && p.spin ? 0 : manaOf(p, sl);
function endWhirl(p, sl) {
  p.spin = 0; p.spinT = 0;
  if (sl) sl.cd = skCd(p, sl);
}
const whirlStopped = p => p.hp <= 0 || p.stun > 0 || p.sil > 0 || p.frz > 0;
function beginGhost(p) {
  p.ghost = SK.ghost.t;
  p.slow = p.stun = p.frz = p.kt = p.burn = p.burnAcc = p.psn = p.psnAcc = p.crs = p.iceN = 0;
}
// 오라 세기: 강화 1단계마다 +20%
// 오라는 두 군데에서 온다: 아레나는 고른 칸(p.sk), 라인전·웨이브는 몬스터를 잡아 얻은 것(p.au = [{ id, lv, u: 꺼지는 시각, 0 = 끝까지 }])
const isAura = id => !!SK[id] && SK[id].cat === 'aura';
const aurasOf = p => p.sk.filter(x => isAura(x.id)).concat(p.au || []);
function auraV(p, id) { const g = p.au && p.au.find(x => x.id === id); if (g) return SK[id].val * (1 + LV_AURA * (g.lv - 1)); const sl = p.sk.find(x => x.id === id); return sl ? SK[id].val * (1 + LV_AURA * (sl.lv - 1) + ARENA_ST.AURA * ptOf(sl, 3)) : 0; }
const dmg2 = (p, sl) => (SK[sl.id].d || 0) * (1 + LV_PW * (sl.pw || 0)) * lvScale(p.lv) * (1 + auraV(p, 'aPow')) * (pwType(sl.id) === 'd' ? 1 + ARENA_ST.PW * ptOf(sl, 3) : 1);
const pickOf = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// 이동, 기술 쓰기 접수: 방장과 손님 폰(예측)이 똑같이 쓴다.
// 기술은 여기서 쿨타임·묶임(lock)을 정하고 p.used에 적어 두면, 방장의 useSkill이 피해를 준다
function stepMove(p, inp, dt) {
  p.usedBase = readyBase(p, inp.bs) ? inp.bs : undefined;
  if (p.teleT > 0) { p.teleT -= dt; if (p.teleT <= 0) { p.ox = p.x; p.oy = p.y; const td = SK.tele.dist * pwK(p, 'tele'); p.x += p.tdx * td; p.y += p.tdy * td; clampP(p); p.tp = (p.tp || 0) + 1; } }   // 순간이동 도착
  if (p.dashT > 0) {
    const moveT = p.mv === 'hook' ? Math.min(dt, p.dashT) : dt;
    p.x += p.dx * p.dv * moveT; p.y += p.dy * p.dv * moveT; p.dashT -= dt;
    if (p.mv === 'hook' && p.dashT < 1e-6) p.dashT = 0;
  } else {
    let mx = inp.mx || 0, my = inp.my || 0; const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    const free = p.hp > 0 && !(p.stun > 0) && !(p.lock > 0);
    let dx = mx, dy = my, d = Math.hypot(dx, dy);
    if (d < 0.2) { dx = p.fx; dy = p.fy; d = Math.hypot(dx, dy) || 1; }
    dx /= d; dy /= d;
    if (!free || p.root > 0) { mx = 0; my = 0; }   // root: 덫에 걸림 (스킬은 됨)
    const k = p.sil > 0 ? -1 : inp.sk, sl = k >= 0 && k < LOAD_N ? p.sk[k] : null, D = sl ? SK[sl.id] : null;   // 봉인 중에는 스킬을 못 누른다
    const blink = D && D.kind === 'blink';   // 연속 도약: 쿨타임과 따로 2번까지 모아 둔다
    const whirl = sl && sl.id === 'whirl', toggleOff = whirl && p.spin;
    const ready = (free || (toggleOff && !whirlStopped(p))) && D && D.kind !== 'aura' && (blink ? sl.ch > 0 : sl.cd <= 0) && p.mp >= castMana(p, sl);
    // 표적기는 방장이 영웅 사거리를 확인한 뒤에만 마나·쿨타임을 쓴다.
    if (ready && D.kind === 'tgt' && !(p.frz > 0)) p.used = k;
    if (ready && D.kind !== 'tgt') {
      p.mp -= castMana(p, sl);
      p.used = k;
      if (!whirl) p.lock = lockOf(D);
      if (sl.id === 'ghost') beginGhost(p);
      else if (ghostInv(p)) p.ghost = -p.ghost;
      if (blink) { sl.ch--; if (sl.cd <= 0) sl.cd = skCd(p, sl); p.ox = p.x; p.oy = p.y; const bd = D.dist * pwK(p, sl.id); p.x += dx * bd; p.y += dy * bd; p.kt = 0; p.fx = dx; p.fy = dy; p.tp = (p.tp || 0) + 1; }
      else if (whirl) sl.cd = toggleOff ? skCd(p, sl) : 0.3;
      else sl.cd = skCd(p, sl);
      if (D.kind === 'tele') { p.fx = dx; p.fy = dy; p.tdx = dx; p.tdy = dy; p.teleT = D.wind; }
      if (D.kind === 'dash') { p.fx = dx; p.fy = dy; p.ox = p.x; p.oy = p.y; p.dx = dx; p.dy = dy; p.dashT = D.t; p.dv = D.v; p.mv = sl.id; }
      if (D.inv && sl.id !== 'ghost') { p.inv = D.inv * pwK(p, sl.id); p.dgAge = 0; p.dgHit = 0; }   // 구르기: 무적 시작
    } else {
      const v = spd(p); p.x += mx * v * dt; p.y += my * v * dt;
      const f = Math.hypot(mx, my); if (f > 0.2) { p.fx = mx / f; p.fy = my / f; }   // 묶여서 0이 된 입력으로 나누지 않게
    }
  }
  clampP(p);
}
// 쿨타임·묶임 시간 줄이기 (손님 폰의 예측도 같은 걸 쓴다)
function tickTimers(p, dt) {
  if (p.bs) for (const b of p.bs) b.cd = Math.max(0, b.cd - dt);   // 기본기 쿨타임
  for (const sl of p.sk) { sl.cd = Math.max(0, sl.cd - dt); if (sl.cd <= 0 && sl.ch < 2 && SK[sl.id].kind === 'blink') { sl.ch++; if (sl.ch < 2) sl.cd = skCd(p, sl); } }   // 연속 도약 한 번씩 다시 참
  for (const f of ['sil', 'frz', 'anti', 'curse', 'hold', 'ctr', 'root', 'shd']) if (p[f] > 0) p[f] = Math.max(0, p[f] - dt);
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
  const out = [], o = foeOf(s, i);
  if (o.hp > 0 && !(s.peace && s.peace[i]) && Math.hypot(o.x - x, o.y - y) <= r + R) out.push(o);
  for (const m of s.m) if (foes(s, m.tm, i) && !(m.tm === 2 && s.mode === 'wave' && i === 1) && seen(m) && !(g && flies(m)) && Math.hypot(m.x - x, m.y - y) <= r + MT[m.ty].r) out.push(m);
  return out;
}
// 자동 조준: 사거리 안 상대 영웅 → 가까운 미니언 → 보는 방향
function autoAim(s, i, rng) {
  const p = s.p[i], o = foeOf(s, i);
  if (o.hp > 0 && !(o.hide > 0) && dist(p, o) <= rng + 60 && !(s.peace && s.peace[i])) return dirTo(p, o);   // 은신한 상대는 노리지 않는다
  let best = null, bd = rng + 40;
  for (const m of s.m) if (foes(s, m.tm, i) && seen(m) && m.ty !== 'F') { const d = dist(p, m) - gapR(m); if (d < bd) { bd = d; best = m; } }
  if (best) return dirTo(p, best);
  const f = Math.hypot(p.fx, p.fy) || 1; return [p.fx / f, p.fy / f];
}

// ---- 성장: 경험치, 카드 (강화 카드, Lv5·10·15는 속성 카드) ----
function gainExp(s, i, e, ev) {
  const p = s.p[i]; if (p.lv >= MAX_LV) return;
  p.exp += e;
  while (p.lv < MAX_LV && p.exp >= EXP_NEED(p.lv)) {
    p.exp -= EXP_NEED(p.lv); p.lv++; { const hk = ARENA ? ARENA_HPK : 1; p.mhp += HP_PER_LV * hk; p.hp += HP_PER_LV * hk; }
    ev.push({ k: 'lv', b: i, lv: p.lv });
    addPick(s, i, SO_LV.includes(p.lv) ? 'so' : 'up', ev);
  }
  if (p.lv >= MAX_LV) p.exp = 0;
}
// 카드는 최대 3장까지 쌓인다. 넘치면 가장 오래된 카드에서 아무거나 자동으로 고른다
function addPick(s, i, kind, ev) {
  const p = s.p[i], P = p.pk;
  if (P.q.length >= PICK_MAX) { ensureOffer(p); takeCard(s, i, Math.floor(Math.random() * P.of.length), ev, 1); }
  P.q.push(kind); ensureOffer(p);
}
function ensureOffer(p) { if (p.pk.q.length && !p.pk.of.length) p.pk.of = genOffer(p, p.pk.q[0]); }
const genOffer = (p, kind) => kind === 'so' ? offerSo(p) : kind === 'au' || kind === 'aB' || kind === 'aE' ? offerAu(p, kind) : p.sk.length && p.sk.length < PRESS_N ? offerNew(p) : offer2(p);
// 새 스킬 카드 3장 (라인전, 시안 40 가): 빈칸이 있는 동안 레벨이 오르면 나온다. 이미 가진 것은 안 나오고, 두 종류 이상 섞인다
function offerNew(p) { return twoCats(shuffle(SK2.filter(id => !isAura(id) && !p.sk.some(x => x.id === id))), CARD_N).map(id => ['n', id]); }
// 오라 카드 3장 (서로 다른 오라). 이미 켜진 오라를 또 고르면 시간이 새로 차고 한 단계 오른다. aB 두꺼비왕 · aE 웨이브 보스(끝까지)
function offerAu(p, kind) {
  return shuffle(SK2.filter(isAura)).slice(0, 3).map(id => ['a', id, auraLv(p, id, kind), kind === 'aE' ? 0 : CF.aura.t]);
}
function auraLv(p, id, kind) { const g = p.au.find(x => x.id === id), lv = kind === 'au' ? 1 : CF.aura.big; return g ? Math.min(CF.aura.max, Math.max(lv, g.lv + 1)) : lv; }
function giveAura(s, i, kind, ev) { if (s.p[i].hp <= 0 && s.mode !== 'wave') return; ev.push({ k: 'au', b: i, big: kind === 'au' ? 0 : 1 }); addPick(s, i, kind, ev); }
// 강화 카드: 8칸 중 하나 강화. p = 위력 +15% (오라는 효과 +20%), f = 마나 -10%·쿨타임 -8%. 서로 다른 칸 3장
function offer2(p) {
  const all = [];
  p.sk.forEach((x, k) => { if (x.lv < SK_MAX) { all.push(['p', k]); if (SK[x.id].cat !== 'aura') all.push(['f', k]); } });
  const out = [], used = new Set();
  for (const c of shuffle(all)) if (out.length < CARD_N && !used.has(c[1])) { out.push(c); used.add(c[1]); }
  if (out.length && out.length < CARD_N) out.push(['h']);   // 칸이 모자라면 같은 칸 카드 대신 체력 카드
  for (const c of all) if (out.length < CARD_N && !out.includes(c)) out.push(c);
  return out.length ? out : [['h']];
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
function applyCard(s, i, c, ev, auto) {
  const p = s.p[i]; let n = '';
  if (c[0] === 'n') {
    if (p.sk.length < PRESS_N && !p.sk.some(x => x.id === c[1])) { p.sk.push(newSlot(c[1])); n = SK[c[1]].n + ' 배움'; }
  } else if (c[0] === 'p' || c[0] === 'f') {
    const sl = p.sk[c[1]]; if (sl && sl.lv < SK_MAX) { sl.lv++; if (c[0] === 'p') sl.pw++; else sl.ef++; n = SK[sl.id].n + ' Lv' + sl.lv + (c[0] === 'p' ? ' (위력)' : ' (효율)'); }
  } else if (c[0] === 'e') {
    p.so.push(c[1]); p.el = bodyEl(p); n = ELN[c[1]] + ' 속성 (' + soN(p, c[1]) + '개)';
    ev.push({ k: 'so', b: i, el: ELS.indexOf(c[1]) });
  } else if (c[0] === 'a') {
    const g = p.au.find(x => x.id === c[1]), u = c[3] ? s.time + c[3] : 0;
    if (g) { g.lv = Math.max(g.lv, c[2]); g.u = g.u && u ? Math.max(g.u, u) : 0; } else p.au.push({ id: c[1], lv: c[2], u });
    n = SK[c[1]].n + ' ' + c[2] + '단계' + (c[3] ? ' · ' + c[3] + '초' : ' · 끝까지');
  } else { p.mhp += HP_CARD; p.hp += HP_CARD; n = '최대 체력 +' + HP_CARD; }
  ev.push({ k: 'pk', b: i, n, auto: auto ? 1 : 0 });
}

// ---- 피해와 상태이상 ----
// 구르기 무적: 피해가 몸을 지나간다. 구른 뒤 PERF_T 안에 처음 닿으면 완벽 회피 (PF_T 동안 다음 스킬 피해 ×PF_K). 화상·중독 틱은 그대로 닳는다
let PERF_T, PF_T, PF_K;
function evade(s, j, ev) {
  const t = s.p[j]; if (ghostInv(t)) return true;
  if (!(t.inv > 0)) return false;
  if (!t.dgHit) { t.dgHit = 1; const perf = t.dgAge <= PERF_T + 1e-6; if (perf) t.pf = PF_T; ev.push({ k: 'dg', b: j, pf: perf ? 1 : 0 }); }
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
function botSpin(s, i, inp) {
  botBase(s, i, inp);
  const p = s.p[i], k = p.sk.findIndex(x => x.id === 'whirl'); if (k < 0) return inp;
  const r = SK.whirl.rng * 1.6, o = foeOf(s, i);
  const near = (o && o.hp > 0 && dist(p, o) < r) || s.m.some(m => foes(s, m.tm, i) && m.hp > 0 && dist(p, m) < r);
  if (p.spin) { if (!near) inp.sk = k; else if (inp.sk === k) delete inp.sk; }
  else if (inp.sk === k && !near) delete inp.sk;
  return inp;
}
function hurtPlayer(s, i, d, ev, e, el, shDone, quiet, skillFx) {
  if (evade(s, i, ev) || (!quiet && counterHit(s, i, -1, ev))) return;
  const P = s.p[i], h0 = P.hp;
  d *= 1 - auraV(P, 'aDef'); if (P.shield > 0 && !shDone) { d *= 0.3; ev.push({ k: 'blk', b: i }); }
  if (soN(P, 'earth') >= 3) d *= 0.92;
  if (P.crs > 0) d *= 1 + P.crsK;
  d *= curseDamage(P);
  if (P.bar > 0) { const a = Math.min(P.bar, d); P.bar -= a; d -= a; if (d <= 0.01) { if (!quiet) ev.push({ k: 'blk', b: i, sh: 1 }); return; } }
  s.p[i].hp -= d; s.p[i].calm = 0; holdHp(P);
  if (!quiet) ev.push({ k: 'atk', b: i, d: Math.max(1, Math.round(d)), e: e || 0, el: el ? ELS.indexOf(el) : -1, skillFx });
  if (CUR) leechSum(s, Math.max(0, h0 - P.hp)); }
// 미니언 피해. by = 때린 플레이어 번호(없으면 -1). 막타 100%, 근처 50%
function hurtMinion(s, m, d, by, ev, raw) {
  if (m.hp <= 0) return;
  if (m.ty === 'L') { if (s.bo.t > 0) return; if (s.bo.tired > 0) d *= CF.boss.tiredK; if (by >= 0) s.bo.n.dmg[by] += d; }   // 깨어나는 중에는 안 다치고, 지치면 더 아프다
  if (m.summon && !raw) {   // 오라 → 소환수: 방어 오라는 덜 아프게, 가시 오라는 때린 쪽에 돌려준다
    const p = ownerOf(s, m);
    if (p) {
      const dv = auraV(p, 'aDef'); if (dv) d *= 1 - dv;
      const th = auraV(p, 'aThorn');
      if (th && by >= 0 && by < 2 && by !== m.tm) { if (CUR && CUR !== m) hurtMinion(s, CUR, d * th, m.tm, ev, 1); else if (s.p[by].hp > 0) hurtPlayer(s, by, d * th, ev, 0, '', 1); }
    }
  }
  if (m.el && by >= 0 && s.p[by]) d *= elMult(atkEl(s.p[by], m), m.el);
  if (m.crs > 0) d *= 1 + m.crsK;
  if (m.ty === 'D' && m.gnd > 0) d *= MT.D.tireK;   // 꼬마용: 내려앉아 지친 동안 더 아프다
  if (m.ty === 'q' && by === 0 && !CUR && !AREA && s.p[0].hp > 0 && turtleFront(m, s.p[0])) { d *= MT.q.front; if (!(m.bk > s.time)) { m.bk = s.time + .3; ev.push({ k: 'sx', w: 'tblk', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }   // 방패거북: 앞은 방패
  if (m.syn && m.ty === 'S') d *= 1 - SYN.def;   // 해골 진형 가: 해골 병사는 덜 아프다
  const h0 = m.hp; m.hp -= d;
  if (CUR && CUR !== m) leechSum(s, Math.max(0, h0 - m.hp));
  if (by >= 0 && by < 2 && d >= 1) ev.push({ k: 'dm', x: Math.round(m.x), y: Math.round(m.y), d: Math.round(d), b: by });   // 피해 숫자 (화면용)
  if (m.tm === 2 && by >= 0 && by < 2) m.ag = by;   // 숲 캠프: 때린 영웅을 쫓는다
  if (m.hp <= 0) {
    if (m.ty === 'o' && m.tm === 1) popBalloon(s, m, by, ev);
    if (m.ty === 'L') { m.hp = 0; s.zn = s.zn.filter(z => z.o !== 2); if (!s.over) { s.over = true; s.winner = 0; s.why = '사자왕을 쓰러뜨림'; } ev.push({ k: 'bo', w: 'dead', x: m.x, y: m.y }); return; }
    if (m.crs > 0 && m.crsBy >= 0) { const q = s.p[m.crsBy]; if (soN(q, 'dark') >= 3) q.mp = Math.min(q.mmp, q.mp + 20); }   // 어둠 3개: 저주 걸린 적 처치 → 마나
    if (m.summon) { ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: -1, e: 0, tm: m.tm }); synBurst(s, m, ev); return; }
    if (m.tm === 2) {   // 숲 캠프: 마지막으로 때린 영웅이 경험치를 다 받는다
      const k = by >= 0 && by < 2 ? by : m.ag, got = k >= 0 && s.p[k] && s.p[k].hp > 0 ? m.exp : 0;
      if (got) gainExp(s, k, got, ev);
      ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: got ? k : -1, e: got, lh: got ? 1 : 0, tm: 2, cp: m.ty === 'K' ? 2 : 1 });
      const c = (s.cp || []).find(c => c.ids.includes(m.id));   // 캠프를 다 비우면 오라 카드
      if (got && c && !s.m.some(o => o.hp > 0 && c.ids.includes(o.id))) giveAura(s, k, m.ty === 'K' ? 'aB' : 'au', ev);
      return;
    }
    const foe = 1 - m.tm, p = s.p[foe], e = m.exp || MT[m.ty].exp;
    const got = by === foe ? e : dist(p, m) <= EXP_SHARE ? Math.round(e / 2) : 0;
    if (got) gainExp(s, foe, got, ev);
    ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: foe, e: got, lh: by === foe ? 1 : 0, tm: m.tm });
    if (s.mode === 'wave' && (m.ty === 'B' || m.ty === 'D') && s.wave < WAVE_N) giveAura(s, 0, m.ty === 'B' ? 'aE' : 'aB', ev);   // 10·20웨이브 보스: 끝까지 가는 오라, 15웨이브 꼬마용: 잠깐 센 오라
  }
}
// 흡혈 오라: 준 피해의 일부만큼 회복 (미니언·몬스터에 준 피해는 배수 전 값으로)
function leech(s, i, d) { const a = s.p[i]; if (!a || a.hp <= 0) return; const k = auraV(a, 'aLeech'); if (k) healP(a, d * k); }
// 스킬 한 번 맞히기. 상성: 영웅의 기술은 넣은 소켓 속성(atkEl), 몬스터 바닥 예고는 그 몬스터 속성(el)
function hit(s, i, t, dmg, el, ev, opt) {
  opt = opt || {};
  if (t.ty) {
    if (t.hp <= 0) return;
    hurtMinion(s, t, dmg * VS_MINION, i, ev); leech(s, i, dmg); if (!opt.noSo) soFx(s, i, t, dmg, ev);
    const ee = el || (s.p[i] && s.p[i].so && s.p[i].so[0]) || '';
    const am = t.el && s.p[i] ? elMult(atkEl(s.p[i], t), t.el) : 1;
    if (!opt.quiet || am !== 1) ev.push({ k: 'hm', x: Math.round(t.x), y: Math.round(t.y), el: ee ? ELS.indexOf(ee) : -1, w: am > 1.05 ? 1 : am < 0.8 ? -1 : 0 });
    if (el && !opt.noSt && t.hp > 0) addStatus(s, i, t, el, dmg, 1, ev);
    return;
  }
  if (t.hp <= 0) return;
  const j = s.p.indexOf(t), a = s.p[i], ae = el || atkEl(a, t), m = elMult(ae, t.el);
  if (evade(s, j, ev) || (!opt.dot && counterHit(s, j, i, ev))) return;
  if (immune(t)) {
    immuneFx(s, t, ev); a.aggro = 2;
    if (el === 'ice' && !opt.noSt) addStatus(s, i, t, el, dmg, m, ev);
    const n = opt.noSo ? 0 : soN(a, 'ice');
    if (n) { if (!(t.slow > 0)) t.slowK = 0; t.slowK = Math.max(t.slowK || 0, SOX.ice.k[n - 1]); t.slow = Math.max(t.slow || 0, SOX.ice.t[n - 1]); }
    return;
  }
  let d = dmg * m;
  if (t.shield > 0) {
    const b = d * 0.7; d -= b;
    hurtPlayer(s, i, b * 0.3, ev, 0, '', 0, opt.dot);           // 막은 피해 30% 반사
    if (!opt.dot) ev.push({ k: 'blk', b: j });
  }
  hurtPlayer(s, j, d, ev, m > 1 ? 1 : m < 1 ? -1 : 0, ae, 1, opt.dot, opt.skillFx); thorn(s, j, i, d, ev, opt.dot); leech(s, i, d); if (!opt.noSo) soFx(s, i, t, d, ev);
  a.aggro = 2;
  if (el && !opt.noSt) addStatus(s, i, t, el, dmg, m, ev);
}
// 속성 효과 (몬스터 바닥 예고 공격만 el을 싣는다). 상성이 유리하면 지속시간 +50%, 불리하면 -50%
function addStatus(s, i, T, el, dmg, m, ev) {
  const k = m > 1.05 ? 1.5 : m < 0.8 ? 0.5 : 1, a = s.p[i];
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
function hurtTower(s, T, d, attackerTeam, ev) {
  if (!T || T.hp <= 0 || T !== frontTower(s, T.tm)) return 0;
  const escort = s.m.some(m => m.tm === attackerTeam && m.hp > 0 && dist(m, T) <= TW_ESCORT);
  const dd = escort ? d : d * TW_NOESC;
  T.hp -= dd;
  if (T.hp <= 0) {
    T.hp = 0; ev.push({ k: 'tx', x: T.x, y: T.y, tm: T.tm, n: T.k === 'n' ? 1 : 0 });
    if (T.k === 'n' && !s.over) { s.over = true; s.winner = 1 - T.tm; s.why = s.mode === 'wave' ? '내 타워가 무너짐' : '본진 파괴'; }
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
  const p = s.p[i];
  for (const z of s.zn) {
    if (!foes(s, z.o, i) || z.t > 0.3) continue;
    let inside, ax, ay;
    if (z.k === 'line') {
      const ux = p.x - z.x, uy = p.y - z.y, al = ux * z.dx + uy * z.dy, pp = -ux * z.dy + uy * z.dx;
      inside = al >= -20 && al <= z.r + R && Math.abs(pp) <= z.w / 2 + R;
      const sd = pp >= 0 ? 1 : -1; ax = -z.dy * sd; ay = z.dx * sd;
    } else {
      const d = dist(z, p); inside = d <= z.r + R;
      if (d > 4) { ax = (p.x - z.x) / d; ay = (p.y - z.y) / d; } else { ax = 0; ay = p.y < (LANE_T + LANE_B) / 2 ? 1 : -1; }
    }
    if (inside) return [ax, ay];
  }
  for (const F of s.fo || []) if ((F.k === 'rain' || F.k === 'twist') && foes(s, F.o, i) && dist(F, p) <= F.r + R) { const a = dirTo(F, p); return F.k === 'twist' ? [-F.dy, F.dx] : a; }
  for (const q of s.pr) {
    if (!foes(s, q.o, i) || q.life <= 0) continue;
    const ux = p.x - q.x, uy = p.y - q.y, v = Math.hypot(q.vx, q.vy) || 1, al = (ux * q.vx + uy * q.vy) / v;
    if (al < 0 || al > v * 0.3) continue;
    const pp = (-ux * q.vy + uy * q.vx) / v;
    if (Math.abs(pp) <= R + q.r + 4) { const sd = pp >= 0 ? 1 : -1; return [-q.vy / v * sd, q.vx / v * sd]; }
  }
  return null;
}

// ---- 스킬 쓰기 (방장만). 이동 스킬은 stepMove가 이미 움직였고, 여기서는 피해만 준다 ----
const evCast = (i, p, sl, ax, ay) => ({ k: 'cs', a: i, id: SKI.indexOf(sl.id), x: Math.round(p.x), y: Math.round(p.y), dx: +ax.toFixed(2), dy: +ay.toFixed(2), ox: Math.round(p.ox), oy: Math.round(p.oy) });
const curseDamage = p => p.curse > 0 ? 1 + SK.tCurse.val : 1;
function readyBase(p, k) {
  const b = (k === 0 || k === 1) && p.bs && p.bs[k];
  return b && b.cd <= 0 && p.mp >= SK[b.id].mana && !whirlStopped(p);
}
function useBase(s, i, k, ev) {
  const p = s.p[i];
  if (s.over || s.mode === 'arena' || !readyBase(p, k)) return;
  const b = p.bs[k], D = SK[b.id];
  const f = Math.hypot(p.fx, p.fy);
  let [dx, dy] = f > 0 ? [p.fx / f, p.fy / f] : autoAim(s, i, D.rng || 0);
  if (!dx && !dy) { dx = i ? -1 : 1; dy = 0; }
  p.mp -= D.mana;
  b.cd = D.cd;
  ev.push(evCast(i, p, b, dx, dy));
  if (D.kind === 'anti') { beginAnti(p); if (s.co) p.anti = CF.boss.antiT; }
  else s.pr.push({ id: s.nid++, sk: b.id, o: i, x: p.x, y: p.y, vx: dx * D.v, vy: dy * D.v, life: D.rng / D.v, r: D.w / 2 });
}
function useSkill(s, i, inp, ev) {
  const p = s.p[i];
  if (inp.rr || inp.pk) {
    const P = p.pk; ensureOffer(p);
    if (inp.rr && P.rr > 0 && P.q.length) { P.rr--; P.of = genOffer(p, P.q[0]); }
    if (inp.pk >= 1 && inp.pk <= P.of.length) takeCard(s, i, inp.pk - 1, ev);
  }
  // stepMove가 받아 준 기술만 쓴다 (쿨타임·묶임은 거기서 이미 정함)
  const base = p.usedBase; p.usedBase = undefined;
  if (base !== undefined) useBase(s, i, base, ev);
  const k = p.used; p.used = undefined;
  if (k === undefined || p.hp <= 0 || s.over) return;
  const sl = p.sk[k]; if (!sl) return;
  const D = SK[sl.id];
  const target = D.kind === 'tgt' ? (s.co ? bossOf(s) : foeOf(s, i)) : null;
  if (D.kind === 'tgt') {
    if (!target || target.hp <= 0 || dist(p, target) - gapR(target) > D.rng || (s.peace && s.peace[i])
      || whirlStopped(p) || p.lock > 0 || sl.cd > 0 || p.mp < castMana(p, sl)) return;
    p.mp -= castMana(p, sl);
    sl.cd = skCd(p, sl);
    p.lock = lockOf(D);
  }
  if (sl.id !== 'ghost' && ghostInv(p)) p.ghost = -p.ghost;
  if (p.lnk > 0 && ['roll', 'tele', 'blink2', 'ghost', 'barrier', 'guard', 'mirror'].includes(sl.id)) {
    for (const T of s.tt) if (T.k === 'chain' && T.t === p) endChain(s, T, ev);
    s.tt = s.tt.filter(T => !T.done);
  }
  if (sl.id === 'whirl' && p.spin) {
    endWhirl(p, sl);
    ev.push({ k: 'sx', w: 'whirlOff', a: i });
    return;
  }
  if (D.kind !== 'stealth') p.hide = 0;   // 스킬을 쓰면 은신이 풀린다
  let dmg = dmg2(p, sl); const el = '';
  if (p.pf > 0 && D.d) { dmg *= PF_K; p.pf = 0; }   // 완벽 회피 뒤 다음 스킬   // 기술 자체에는 속성이 없다 (소켓 효과는 soFx가 싣는다)
  if (D.kind === 'tele') { ev.push(evCast(i, p, sl, p.fx, p.fy)); return; }
  if (D.kind === 'dash') {
    ev.push(evCast(i, p, sl, p.fx, p.fy));
    if (D.d) { p.hits = []; p.chD = dmg; shadowCopy(s, i, sl, D, dmg); }
    return;
  }
  const a = target ? dirTo(p, target) : autoAim(s, i, D.rng || 200), ax = a[0], ay = a[1];
  if (D.kind !== 'shield' && sl.id !== 'ghost' && sl.id !== 'whirl') { p.fx = ax; p.fy = ay; }
  const cast = evCast(i, p, sl, ax, ay);
  if (target) cast.b = s.co ? BOSS_B : 1 - i;
  ev.push(cast);
  castKind(s, i, sl, D, dmg, a, target, ev);
  shadowCopy(s, i, sl, D, dmg);
}
// 스킬 종류마다 실제로 하는 일. 그림자 분신도 이걸 다시 부른다 (분신 자리에서, 피해 절반)
function castKind(s, i, sl, D, dmg, a, target, ev) {
  const p = s.p[i], el = '', ax = a[0], ay = a[1], rk = rgK(sl), pk = pwK(p, sl.id);   // rk: 범위 점수, pk: 세기 점수
  switch (D.kind) {
    case 'twist': s.fo.push({ id: s.nid++, k: 'twist', o: i, x: p.x + ax * 30, y: p.y + ay * 30, dx: ax, dy: ay, r: D.r * rk, t: D.rng / D.v, w: D.wind, dmg, hit: [] }); break;
    case 'rain': { const tp = aimPoint(s, i, D.rng); s.fo.push({ id: s.nid++, k: 'rain', o: i, x: tp.x, y: tp.y, dx: 0, dy: 0, r: D.r * rk, t: D.dur - .05, w: D.wind, acc: D.tick, dmg }); break; }
    case 'wall': s.fo.push({ id: s.nid++, k: 'wall', o: i, x: Math.round(p.x + ax * D.gap), y: Math.round(p.y + ay * D.gap), dx: r2(ax), dy: r2(ay), r: D.half, t: D.t * pk, hp: D.hits }); break;
    case 'trap': {
      const own = s.fo.filter(F => F.k === 'trap' && F.o === i); if (own.length >= D.max) own[0].t = 0;
      const F = { id: s.nid++, k: 'trap', o: i, x: p.x + ax * D.gap, y: p.y + ay * D.gap, dx: 0, dy: 0, r: D.r, t: D.life, w: D.arm, dmg, root: D.t * pk };
      F.x = Math.max(60, Math.min(W - 60, F.x)); F.y = Math.max(LANE_T + 20, Math.min(LANE_B - 20, F.y)); s.fo.push(F); break;
    }
    case 'hold': p.hold = D.t * pk; break;
    case 'counter': p.ctr = D.win; p.ctrD = dmg; break;
    case 'shadow': p.shd = D.t * pk; p.shU = 0; break;
    case 'dummy': case 'hawk': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0); if (own.length >= SUM_MAX) own[0].hp = 0;
      const T = MT[D.st], hp = D.hp * lvScale(p.lv) * (1 + LV_PW * sl.pw), g = D.kind === 'dummy' ? 70 : 20;
      s.m.push({ id: s.nid++, tm: i, ty: D.st, summon: 1, own: i, x: Math.max(60, Math.min(W - 60, p.x + ax * g)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * g)), hp, mhp: hp, dmg, rng: T.rng, life: D.life * pk, life0: D.life * pk, cd: 0.2,
        slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      break;
    }
    case 'tgt': s.cq.push({ i, sk: sl.id, target, t: D.wind, dmg }); break;
    // 근접 기술: 누른 자리에 바닥 예고가 잠깐 뜨고, 끝날 때 판정한다 (보고 피할 틈)
    case 'arc': s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: D.kind, x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng * rk, t: D.wind, t0: D.wind, dmg, el, miss: D.miss || 0, cast: 1, ang: D.ang || 0, heal: D.heal || 0 }); break;
    case 'spin': p.spin = 1; p.spinT = 0; p.spinD = dmg * D.dT / D.d; sl.cd = 0.3; break;
    case 'stab': for (let n = 0; n < D.cnt; n++) s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'arc', x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng * rk, t: D.wind + n * D.gap, t0: D.wind + n * D.gap, dmg, el, cast: 1, ang: D.ang }); break;
    // 탄 스킬: 준비 동작(wind) 뒤에 쏜다. 여러 발이면 gap 간격 (stepWorld가 쏜다)
    case 'shot': p.pend = { id: sl.id, t: D.wind || 0, n: D.cnt || 1, gap: D.gap || 0, dmg }; break;
    case 'strike': { const tp = aimPoint(s, i, D.rng); s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'strike', x: tp.x, y: tp.y, r: D.r * rk, t: D.wind, t0: D.wind, dmg, el, cast: 1 }); break; }
    case 'slam': s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'slam', x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng * rk, t: D.wind, t0: D.wind, dmg, el, miss: D.miss || 0, cast: 1, stun: D.stun }); break;
    case 'sprint': p.sprint = D.t * pk; break;
    case 'stealth': p.hide = D.t * pk; break;
    case 'mirror': p.refl = D.t * pk; break;
    case 'tremor': for (let n = 0; n < D.pulse; n++) s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'nova', x: p.x, y: p.y, r: D.rng * rk, t: D.wind + n * D.every, t0: D.wind + n * D.every, dmg, el, cast: 1 }); break;
    case 'drop': { const tp = aimPoint(s, i, D.rng); s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'met', x: tp.x, y: tp.y, r: D.r * rk, t: D.wind, t0: D.wind, dmg, el, cast: 1 }); break; }
    case 'proj': s.cq.push({ i, id: sl.id, t: D.wind || 0, dmg }); break;   // 새 탄 (시안 16): 준비가 끝나면 stepProj가 쏜다
    case 'ghost': beginGhost(p); break;
    case 'rewind': p.rw = { x: p.x, y: p.y, hp: p.hp, t: D.t, hk: pk }; break;
    case 'shout': for (const t of foesIn(s, i, p.x, p.y, D.rng)) { if (ghostInv(t)) continue; hit(s, i, t, dmg, el, ev); if (immune(t)) continue; const a = dirTo(p, t), v = D.push * KB_MUL * pk / 0.15; t.kx = a[0] * v; t.ky = a[1] * v; t.kt = 0.15; } break;
    case 'summon': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0);
      for (let n = 0; n < own.length + D.cnt - SUM_MAX; n++) own[n].hp = 0;   // 소환은 한 번에 5개까지 (오래된 것부터 사라짐)
      const T = MT[D.st], hp = D.hp * lvScale(p.lv) * (1 + LV_PW * sl.pw), syn = skelSyn(p) && (D.st === 'S' || D.st === 'P') ? 1 : 0, lf = D.life * pk + (syn ? SYN.life : 0);
      for (let n = 0; n < D.cnt; n++) s.m.push({ id: s.nid++, tm: i, ty: D.st, summon: 1, syn, x: Math.max(60, Math.min(W - 60, p.x + ax * 40 - ay * (n - (D.cnt - 1) / 2) * 40)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * 40 + ax * (n - (D.cnt - 1) / 2) * 40)),
        hp, mhp: hp, dmg, rng: T.rng, life: lf, life0: lf, cd: 0.4, own: i, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      break;
    }
    case 'barrier': p.bar = D.amt * (1 + LV_PW * sl.pw) * lvScale(p.lv) * pk; p.barT = D.t; break;
    case 'turret': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0); if (own.length >= SUM_MAX) own[0].hp = 0;   // 소환은 한 번에 5개까지
      const hp = D.hp * lvScale(p.lv) * (1 + LV_PW * sl.pw);
      s.m.push({ id: s.nid++, tm: i, ty: 'T', summon: 1, own: i, x: Math.max(60, Math.min(W - 60, p.x + ax * 50)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * 50)), hp, mhp: hp, dmg, rng: D.rng, life: D.life * pk, life0: D.life * pk, cd: 0.3,
        slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      break;
    }
    case 'shield': p.shield = D.t * pk; break;
    case 'line': s.zn.push({ id: s.nid++, o: i, sk: sl.id, k: 'line', x: p.x, y: p.y, dx: ax, dy: ay, r: D.len * rk, w: D.w * rk, t: D.delay, t0: D.delay, dmg, el, miss: D.miss || 0, cast: 1 }); break;
  }
}
// 번개치기 같은 지점 기술: 사거리 안 가장 가까운 적 자리, 없으면 앞쪽
function aimPoint(s, i, rng) {
  const p = s.p[i], o = foeOf(s, i); let best = null, bd = rng + 1;
  if (o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[i]) && dist(p, o) < bd) { best = o; bd = dist(p, o); }
  for (const m of s.m) if (foes(s, m.tm, i) && seen(m) && m.ty !== 'F' && dist(p, m) - gapR(m) < bd) { best = m; bd = dist(p, m) - gapR(m); }
  if (best) return { x: best.x, y: best.y };
  const f = Math.hypot(p.fx, p.fy) || 1; return { x: p.x + p.fx / f * 200, y: p.y + p.fy / f * 200 };
}
// 준비 동작이 끝난 탄 스킬 쏘기 (쏘는 순간 다시 조준)
function fireShot(s, i, pd) {
  const p = s.p[i], D = SK[pd.id], a = autoAim(s, i, D.rng), n = D.fan ? D.cnt : 1, b = Math.atan2(a[1], a[0]);
  for (let k = 0; k < n; k++) {
    const g = n > 1 ? b + (k / (n - 1) - 0.5) * D.fan * 2 : b, cx = Math.cos(g), cy = Math.sin(g);
    s.pr.push({ id: s.nid++, o: i, x: p.x + cx * 26, y: p.y + cy * 26, vx: cx * D.v, vy: cy * D.v, life: D.rng / D.v, dmg: pd.dmg, el: '', r: D.r * rgK(slotOf(p, pd.id)), sk: pd.id, pierce: D.pierce || D.ret ? [] : null, ret: D.ret ? 1 : 0, pull: D.pull ? 1 : 0 });
  }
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
  const foe = foeOf(s, q.o);
  if (foe.hp > 0 && !(s.peace && s.peace[q.o])) {
    const v = tetherCircle(x, y, dx, dy, foe, R + q.r);
    if (v <= 1 && v < u && !evade(s, 1 - q.o, ev)) { u = v; t = foe; }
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
  ev.push({ k: 'sx', w: 'hookHit', a: i, x: Math.round(t.x), y: Math.round(t.y), b: t.ty ? t.id : -(2 - i) });
  if (!q.pull || t.hp <= 0) return;
  if (!t.summon) {
    pullTo(s, i, t);
    if (!t.ty) t.stun = Math.max(t.stun || 0, SK.hook.stun);
  } else if (dist(p, t) > 60) {
    const a = dirTo(p, t);
    t.x = p.x + a[0] * 60; t.y = p.y + a[1] * 60; t.kt = 0;
    clampP(t);
  }
}
function stepWhirl(s, i, ev) {
  const p = s.p[i], D = SK.whirl, sl = slotOf(p, 'whirl');
  if (!p.spin) return;
  if (!sl || s.over || whirlStopped(p) || p.mp + 1e-6 < D.mps * DT) {
    endWhirl(p, sl); ev.push({ k: 'sx', w: 'whirlOff', a: i }); return;
  }
  p.mp = Math.max(0, p.mp - D.mps * DT); p.spinT += DT;
  if (p.spinT + 1e-6 < D.tick) return;
  p.spinT = Math.max(0, p.spinT - D.tick);
  for (const t of foesIn(s, i, p.x, p.y, D.rng * rgK(sl))) {
    if (ghostInv(t) || (!t.ty && evade(s, 1 - i, ev))) continue;
    hit(s, i, t, p.spinD, '', ev, { quiet: 1, skillFx: 1 });
    ev.push({ k: 'sx', w: 'whirlHit', x: Math.round(t.x), y: Math.round(t.y) });
  }
}
// 가시 오라: 나(j)를 때린 영웅(i)에게 받은 피해 일부를 돌려준다
function thorn(s, j, i, d, ev, quiet) { const th = auraV(s.p[j], 'aThorn'); if (th && s.p[i].hp > 0 && s.p[j].hp > 0) hurtPlayer(s, i, d * th, ev, 0, '', 1, quiet); }
// 걷는 소환수: 가까운 적(300 안)을 노리고, 없으면 주인 곁으로
// 지금 움직이는 소환수 (흡혈·가시 오라가 소환수에게도 듣게)
let CUR = null;   // m.ak: 공격할 때마다 0↔1로 바뀌는 표시. 스냅샷에 실려 가서 하나쯤 잃어버려도 손님 화면이 공격 동작을 놓치지 않는다
const ownerOf = (s, m) => s.p[m.own !== undefined ? m.own : m.tm];
function leechSum(s, d) { const p = ownerOf(s, CUR), k = p && auraV(p, 'aLeech'); if (k && d > 0) CUR.hp = Math.min(CUR.mhp, CUR.hp + d * k); }
function stepWalker(s, m, ev) { CUR = m.summon ? m : null; try { walk1(s, m, ev); } finally { CUR = null; } }
// 해골 진형 (2026-12-21 사용자): 해골 병사·해골 궁수 카드를 둘 다 들고 있으면 두 소환수에 가·나·다가 모두 켜진다
let SYN;
function skelSyn(p) { return !!p && p.sk.some(x => x.id === 'skel') && p.sk.some(x => x.id === 'sprite'); }
function synMarked(s, t) { return t.synT > s.time; }
function synBurst(s, m, ev) {   // 다: 사라질 때 하늘빛이 터진다
  if (!m.syn || m.burst) return; m.burst = 1;
  const o = foeOf(s, m.tm), d = m.dmg * SYN.burstK;
  ev.push({ k: 'boom', x: Math.round(m.x), y: Math.round(m.y), el: ELS.indexOf('ice'), syn: 1 });
  if (o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[m.tm]) && dist(m, o) <= SYN.burstR + R) { if (immune(o)) immuneFx(s, o, ev); else hurtPlayer(s, 1 - m.tm, d, ev); }
  for (const t of s.m) if (sumFoe(s, t, m.tm) && t.hp > 0 && dist(m, t) <= SYN.burstR + MT[t.ty].r) hurtMinion(s, t, d * VS_MINION, m.tm, ev);
}
let SUM_AGGRO, SUM_KEEP, SUM_MAX;   // 소환수: 주인 둘레 SUM_AGGRO 안 적과 싸움, 주인이 그 적에게서 SUM_KEEP 넘게 멀어지면 돌아옴, 한 번에 SUM_MAX개
function walk1(s, m, ev) {
  const T = MT[m.ty], own = s.p[m.tm], o = foeOf(s, m.tm);
  if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
  if (T.heal) {
    const d = dist(m, own) || 0.01;
    if (d > 50) { m.x += (own.x - m.x) / d * T.spd * DT; m.y += (own.y - m.y) / d * T.spd * DT; }
    if (m.cd <= 0 && own.hp > 0 && own.hp < own.mhp && d < 220) { m.ak ^= 1; m.cd = T.cd; healP(own, m.dmg); ev.push({ k: 'wh', a: m.tm, x: Math.round(m.x), y: Math.round(m.y) }); }
    m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y)); return;
  }
  // 2026-12-16 사용자: 주인 둘레 SUM_AGGRO 안에 들어온 적과 싸우고, 싸우던 적은 주인이 그 적에게서 SUM_KEEP 안이면 계속 싸운다. 더 멀어지면 주인에게 돌아온다
  const an = own.hp > 0 ? own : m, oOk = o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[m.tm]);
  const foe = t => sumFoe(s, t, m.tm) && seen(t) && t.ty !== 'F';   // 숲 캠프는 주인과 싸우는 중일 때만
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
  if (tgt) { gx = tgt.x; gy = tgt.y; stop = T.rng + (tgt.ty ? MT[tgt.ty].r : R); }
  else { gx = own.x - (m.tm ? -1 : 1) * 50; gy = own.y + ((m.id % 3) - 1) * 40; stop = 30; }
  const d = Math.hypot(gx - m.x, gy - m.y) || 0.01;
  if (d > stop) { const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1); m.x += (gx - m.x) / d * v * DT; m.y += (gy - m.y) / d * v * DT; }
  else if (tgt && m.cd <= 0) {
    m.ak ^= 1; m.cd = m.syn && m.ty === 'P' ? T.cd / SYN.atk : T.cd;   // 해골 진형 가: 해골 궁수 공격 빠르게
    if (m.syn && m.ty === 'S') tgt.synT = s.time + SYN.markT;   // 해골 진형 나: 해골 병사가 때린 적 표시
    if (T.rng > 100) { const a = dirTo(m, tgt), V = 480, dk = m.syn && m.ty === 'P' && synMarked(s, tgt) ? SYN.markDmg : 1; s.pr.push({ id: s.nid++, o: m.tm, x: m.x + a[0] * 16, y: m.y + a[1] * 16, vx: a[0] * V, vy: a[1] * V, life: (T.rng + 40) / V, dmg: m.dmg * dk, el: '', r: 8, sk: 'auto' }); }
    else if (tgt.ty) { hurtMinion(s, tgt, m.dmg * VS_MINION, m.tm, ev); soFx(s, m.tm, tgt, m.dmg, ev); }
    else { hurtPlayer(s, 1 - m.tm, m.dmg, ev); soFx(s, m.tm, tgt, m.dmg, ev); }
  }
  m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y)); m.x = Math.max(40, Math.min(W - 40, m.x));
}
// 소환수(포탑): 시간이 지나면 사라지고, 가까운 적을 쏜다
function stepSummons(s, ev) {
  for (const m of s.m) {
    if (!m.summon || m.hp <= 0) continue;
    const x0 = m.x, y0 = m.y, cd0 = m.cd - DT;
    summon1(s, m, ev);
    if (m.hp > 0) auraSummon(s, m, x0, y0, cd0);
  }
}
// 오라 → 소환수 (시안 16): 체력 회복·이동 속도·공격 속도·저항은 매 칸 (마나 충전·집중은 소환수에게 마나·쿨타임이 없어 빠짐)
function auraSummon(s, m, x0, y0, cd0) {
  const p = ownerOf(s, m); if (!p) return;
  const hv = auraV(p, 'aHp'); if (hv && m.hp < m.mhp) m.hp = Math.min(m.mhp, m.hp + hv * lvScale(p.lv) * DT);
  const sv = auraV(p, 'aSpd'); if (sv && m.ty !== 'T' && !(m.kt > 0)) { m.x += (m.x - x0) * sv; m.y += (m.y - y0) * sv; }
  const av = auraV(p, 'aAtk'); if (av && m.cd > cd0 + 1e-6) m.cd /= 1 + av;
  const rv = auraV(p, 'aRes'); if (rv) { const k = DT * rv / (1 - rv); if (m.stun > 0) m.stun = Math.max(0, m.stun - k); if (m.slow > 0) m.slow = Math.max(0, m.slow - k); }
}
function summon1(s, m, ev) {
  {
    m.life -= DT; if (m.life <= 0) { m.hp = 0; ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: -1, e: 0, tm: m.tm }); synBurst(s, m, ev); return; }
    m.cd -= DT; if (m.stun > 0) return;
    if (m.ty === 'X') return;   // 허수아비는 서 있기만 한다
    if (m.ty === 'F') { CUR = m; try { stepHawk(s, m, ev); } finally { CUR = null; } return; }
    if (m.ty !== 'T') { stepWalker(s, m, ev); return; }
    if (m.cd > 0) return;
    let best = null, bd = m.rng; const o = foeOf(s, m.tm);
    if (o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[m.tm]) && dist(m, o) <= bd) { best = o; bd = dist(m, o); }
    for (const t of s.m) if (sumFoe(s, t, m.tm) && seen(t) && t.ty !== 'F' && dist(m, t) - gapR(t) < bd) { best = t; bd = dist(m, t) - gapR(t); }
    if (!best) return;
    m.ak ^= 1; m.cd = 1; const a = dirTo(m, best), V = 520;
    s.pr.push({ id: s.nid++, o: m.tm, x: m.x + a[0] * 20, y: m.y + a[1] * 20, vx: a[0] * V, vy: a[1] * V, life: (m.rng + 40) / V, dmg: m.dmg, el: '', r: 8, sk: 'auto' });
  }
}

// ---- 미니언, 타워 ----
function spawnWave(s) {
  const types = ['m', 'm', 'r', 'r']; if (s.wave % 3 === 2) types.push('b');
  const k = 1 + s.wave * LANE_K;
  for (let tm = 0; tm < 2; tm++) types.forEach((ty, j) => {
    const T = MT[ty], dir = tm ? -1 : 1;
    s.m.push({ id: s.nid++, tm, ty, x: TOWER_X[tm] + dir * (60 + (ty === 'r' ? 0 : 30) + (ty === 'b' ? 20 : 0)), y: H / 2 + (j - (types.length - 1) / 2) * 34,
      hp: T.hp * k, mhp: T.hp * k, dmg: T.dmg * k, exp: Math.round(T.exp * k), cd: 0.3 * j, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
  });
  s.wave++;
}
function stepMinions(s, ev) {
  const live = s.m.filter(m => m.hp > 0);
  for (const m of live) {
    if (m.hp <= 0 || m.tm === 2) continue;   // 숲 캠프는 stepCamps
    const T = MT[m.ty], foe = 1 - m.tm, dir = m.tm ? -1 : 1;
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
    for (const o of live) if (o.tm === foe && o.hp > 0 && o.ty !== 'F') { const d = dist(m, o); if (d < best) { best = d; tgt = o; } }
    tgt = baitOf(s, m) || tgt;
    const tp = frontTower(s, foe);
    if (!tgt && tp && dist(m, tp) <= T.rng + TOWER_R + 60) tgt = { tower: tp, x: tp.x, y: tp.y };
    // 플레이어는 내 편 플레이어를 때렸거나(2초) 주변에 싸울 미니언이 없을 때만 노린다
    if (!tgt) { const fp = s.p[foe], dp = dist(m, fp); if (!(fp.hide > 0) && ((fp.aggro > 0 && dp <= 220) || (dp <= 140 && !live.some(o => o.tm === foe && o.hp > 0 && dist(m, o) < 400)))) tgt = { player: foe, x: fp.x, y: fp.y }; }
    if (tgt) {
      const reach = T.rng + (tgt.tower !== undefined ? TOWER_R : tgt.player !== undefined ? R : MT[tgt.ty].r);
      const d = dist(m, tgt) || 0.01;
      if (d > reach) { m.x += (tgt.x - m.x) / d * v * DT; m.y += (tgt.y - m.y) / d * v * DT; }
      else if (m.cd <= 0) {
        m.ak ^= 1; m.cd = T.cd;
        if (tgt.tower !== undefined) hurtTower(s, tgt.tower, m.dmg, m.tm, ev);
        else if (tgt.player !== undefined) hurtPlayer(s, tgt.player, m.dmg * MINION_VS_P, ev);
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
// ---- 혼자 웨이브 ----
function spawnMonsters(s, w) {
  const L = [], n = Math.min(WAVE_CNTM, WAVE_CNT0 + Math.floor(w * WAVE_CNTK));
  const nA = w >= 2 ? Math.floor(n * 0.35) : 0, nC = w >= 3 ? Math.min(4, Math.floor(w / 3)) : 0;
  // 새 몬스터 (시안 40): 웨이브마다 나올 수 있는 것 중 두 종류(18부터 세 종류)를 골라 졸개 자리에 넣는다. 처음 나오는 웨이브에는 꼭 나온다
  const from = CF.wave.from, can = shuffle(Object.keys(from).filter(t => w >= from[t])).sort((a, b) => (from[b] === w) - (from[a] === w)).slice(0, w >= 18 ? 3 : 2), big = w === 15 || w === WAVE_N;
  let nz = n - nA - nC;
  for (const t of can) { const c = Math.min(big ? 1 : Math.max(0, nz - 1), t === 'q' ? 1 + Math.floor(w / 14) : t === 'v' ? 1 + Math.floor(w / 12) : 1 + Math.floor(w / 9)); nz -= c; for (let k = 0; k < c; k++) L.push(...(t === 'v' ? ['v', 'v', 'v'] : [t])); }
  for (let k = 0; k < nz; k++) L.push('z');
  for (let k = 0; k < nC; k++) L.push('c');
  for (let k = 0; k < nA; k++) L.push('a');
  if (w === 5 || w === 25) L.unshift('e');   // 정예 5·25, 꼬마용 15, 보스 10·20(성채골렘)·30(큰 용)
  if (w === 25) L.unshift('e');
  if (w === 20 || w === 30) L.unshift('e', 'e');
  if (w === 10 || w === 20) L.unshift('B');
  if (w === 15 || w === 30) L.unshift('D');
  const hk = 1 + WAVE_HPK * (w - 1), dk = 1 + WAVE_DMGK * (w - 1), ek = 1 + WAVE_EXPK * (w - 1);
  s.wel = shuffle(ELS.slice()).slice(0, w >= 6 ? 2 : 1);   // 이번 웨이브 몬스터 속성
  const ng = w <= 3 ? 1 : w <= 8 ? 2 : w <= 14 ? 3 : 4; s.gates = shuffle([0, 1, 2, 3]).slice(0, ng);   // 이번 웨이브가 나오는 문 (뒤로 갈수록 여러 곳)
  L.forEach((ty, j) => {
    const T = MT[ty], bk = (ty === 'B' && w === 20 ? 1.6 : ty === 'D' && w === 30 ? 2.4 : 1) * WAVE_HP2;
    const g = GATES[s.gates[j % ng]], q = Math.floor(j / ng), hz = g[1] === H / 2, out = (hz ? Math.sign(g[0] - W / 2) : Math.sign(g[1] - H / 2)) * (Math.floor(q / 4) * 70 + (ty === 'a' ? 50 : 0)), side = ((q % 4) - 1.5) * 48;
    s.m.push({ id: s.nid++, tm: 1, ty, x: g[0] + (hz ? out : side), y: g[1] + (hz ? side : out),
      hp: T.hp * hk * bk, mhp: T.hp * hk * bk, dmg: T.dmg * dk, exp: Math.round(T.exp * ek), cd: 0.5 + 0.2 * (j % 4), sp: (T.sp || 0) * 0.5, wind: 0, dig: ty === 'u' ? 1 : 0, fa: ty === 'q' ? Math.atan2(H / 2 - g[1], W / 2 - g[0]) : 0, big: ty === 'D' && w === 30 ? 1 : 0, rest: 0, gnd: 0, el: ty === 'B' || ty === 'D' ? s.wel[0] : pickOf(s.wel),
      slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
  });
  return L.includes('B') || L.includes('D') ? 2 : L.includes('e') ? 1 : 0;
}
// 특수 공격: 바닥 예고(zone)를 깔고 그동안 제자리. 기절시키면 취소된다
function monSpecial(s, m, dp, p) {
  const a = dirTo(m, p), z = { id: s.nid++, o: 1, x: m.x, y: m.y, dx: a[0], dy: a[1], el: m.el || '', mon: 1, src: m.id };
  if (m.ty === 'c' && dp < 300 && dp > 60) return Object.assign(z, { k: 'line', r: 280, w: 56, t: 0.65, t0: 0.65, dmg: m.dmg * 1.4, dash: 1 });
  if (m.ty === 'y' && dp < 380 && dp > 70) return Object.assign(z, { k: 'line', r: 340, w: 42, t: 0.9, t0: 0.9, dmg: m.dmg * 1.6, dash: 1, rest: 1 });
  if (m.ty === 'D' && dp < 420 && !(m.gnd > 0)) return Object.assign(z, { k: 'line', r: 440, w: m.big ? 130 : 95, t: 1.2, t0: 1.2, dmg: m.dmg * 2, tire: MT.D.tire });
  if (m.ty === 'e' && dp < 130) return Object.assign(z, { k: 'quake', r: 120, t: 0.8, t0: 0.8, dmg: m.dmg * 1.6 });
  if (m.ty === 'B' && dp < 190) return Object.assign(z, { k: 'quake', r: 160, t: 1.0, t0: 1.0, dmg: m.dmg * 2 });
  if (m.ty === 'B' && dp < 480) return Object.assign(z, { k: 'line', r: 460, w: 90, t: 0.9, t0: 0.9, dmg: m.dmg * 1.6 });
  return null;
}
function stepMonsters(s, ev) {
  const live = s.m.filter(m => m.hp > 0), p = s.p[0], tp = s.t[0];
  for (const m of live) {
    if (m.hp <= 0 || m.tm !== 1) continue;   // 몬스터만 (내 소환수는 stepSummons)
    const T = MT[m.ty];
    if (m.burn > 0) { m.burn -= DT; hurtMinion(s, m, m.burnD * VS_MINION * DT, m.burnBy, ev); if (m.hp <= 0) continue; }
    { const pd = dotTick(m); if (pd) { hurtMinion(s, m, pd * VS_MINION, m.psnBy, ev); if (m.hp <= 0) continue; } }
    if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
    if (m.slow > 0) m.slow -= DT;
    if (m.gnd > 0) m.gnd -= DT;
    m.cd -= DT; m.sp -= DT;
    if (m.stun > 0) { m.stun -= DT; if (m.wind > 0) { m.wind = 0; s.zn = s.zn.filter(z => z.src !== m.id); ev.push({ k: 'cx', m: 1, x: Math.round(m.x), y: Math.round(m.y) }); } continue; }
    if (m.wind > 0) { m.wind -= DT; continue; }
    if (m.rest > 0) { m.rest -= DT; continue; }   // 벽에 박힌 벌, 지친 용
    const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1), alive = p.hp > 0, dp = dist(m, p), bait = baitOf(s, m);
    if (m.ty === 'o') { stepBalloon(s, m, v, tp, ev); continue; }
    if (m.ty === 'u' && stepMole(s, m, v, bait || (alive && !(p.hide > 0) && dp <= T.aggro ? p : tp), ev)) continue;
    if ((bait || (alive && !(p.hide > 0))) && T.sp && m.sp <= 0) { const z = monSpecial(s, m, bait ? dist(m, bait) : dp, bait || p); if (z) { s.zn.push(z); m.wind = z.t; m.sp = T.sp; continue; } }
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
        if (tgt.tower !== undefined) { hurtTower(s, tp, m.dmg, 1, ev); if (T.rng > 100) ev.push({ k: 'sh', x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(tp.x), ty: Math.round(tp.y), tm: 1 }); }
        else if (tgt.ty && T.rng <= 100) hurtMinion(s, tgt, m.dmg, -1, ev);
        else if (T.rng > 100) { const a = dirTo(m, tgt), V = 380; s.pr.push({ id: s.nid++, o: 1, x: m.x + a[0] * 18, y: m.y + a[1] * 18, vx: a[0] * V, vy: a[1] * V, life: (T.rng + 60) / V, dmg: m.dmg * elMult(m.el, p.el), el: '', r: 9, sk: 'auto', mon: 1 }); }
        else { hurtPlayer(s, 0, m.dmg * elMult(m.el, p.el), ev); if (p.shield > 0) hurtMinion(s, m, m.dmg * 0.7 * 0.3 * VS_MINION, 0, ev); const th = auraV(p, 'aThorn'); if (th) hurtMinion(s, m, m.dmg * th * VS_MINION, 0, ev); }   // 방패 막기: 반사
      }
    } else if (m.ty !== 'u') monGo(s, m, tp, dist(m, tp) || 0.01, v);   // 가운데 타워로 걸어간다
    m.x = Math.max(-400, Math.min(W + 400, m.x)); m.y = Math.max(-400, Math.min(H + 400, m.y));
  }
  for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
    const A = live[a], B = live[b]; if (A.dig || B.dig || flies(A) !== flies(B)) continue;   // 하늘과 땅, 땅속은 안 부딪힌다
    const d = dist(A, B) || 0.01, mn = MT[A.ty].r + MT[B.ty].r;
    if (d < mn) { const push = (mn - d) / 2, ux = (A.x - B.x) / d, uy = (A.y - B.y) / d; A.x += ux * push; A.y += uy * push; B.x -= ux * push; B.y -= uy * push; }
  }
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
      s.m.push({ id, tm: 2, ty, x, y: cy, hx: x, hy: cy, ag: -1, hp: T.hp * k, mhp: T.hp * k, dmg: T.dmg * k, exp: Math.round(T.exp * k), cd: 0.5, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
    }
    ev.push({ k: 'cp', x: cx, y: cy, b: ty === 'K' ? 1 : 0 });
  }
  for (const m of s.m) {
    if (m.tm !== 2 || m.hp <= 0 || m.ty === 'L') continue;
    const T = MT[m.ty];
    if (m.burn > 0) { m.burn -= DT; hurtMinion(s, m, m.burnD * VS_MINION * DT, m.burnBy, ev); if (m.hp <= 0) continue; }
    { const pd = dotTick(m); if (pd) { hurtMinion(s, m, pd * VS_MINION, m.psnBy, ev); if (m.hp <= 0) continue; } }
    if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
    if (m.slow > 0) m.slow -= DT;
    m.cd -= DT;
    if (m.stun > 0) { m.stun -= DT; continue; }
    const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1), home = { x: m.hx, y: m.hy };
    let p = m.ag >= 0 ? s.p[m.ag] : null;
    if (p && (p.hp <= 0 || p.hide > 0 || dist(p, home) > CAMP_LEASH)) { p = null; m.ag = -1; }
    if (p) {
      const d = dist(m, p) || 0.01;
      if (d > T.rng + R) { m.x += (p.x - m.x) / d * v * DT; m.y += (p.y - m.y) / d * v * DT; }
      else if (m.cd <= 0) { m.ak ^= 1; m.cd = T.cd; hurtPlayer(s, m.ag, m.dmg, ev); }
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
  const alive = s.m.some(m => m.hp > 0 && m.tm === 1), p = s.p[0];
  if (!alive && !s.clr) { s.clr = 1; s.next = Math.min(s.next, s.time + WAVE_GAP); ev.push({ k: 'wc', w: s.wave }); }
  if (s.wave >= WAVE_N && !alive && !s.over) { s.over = true; s.winner = 0; s.why = WAVE_N + '웨이브를 모두 막음'; return; }
  if (s.time >= s.next && s.wave < WAVE_N) { s.wave++; const big = spawnMonsters(s, s.wave); s.clr = 0; s.next = s.time + WAVE_MAX; ev.push({ k: 'wv', w: s.wave, big, els: s.wel.map(e => ELS.indexOf(e)), g: s.gates }); }
  if (p.hp <= 0) {
    if (!s.dead) { s.dead = 1; s.rsp = RSP0 + s.wave * RSPK; s.deaths = (s.deaths || 0) + 1; ev.push({ k: 'die', t: Math.round(s.rsp) }); }
    else if ((s.rsp -= DT) <= 0) {
      s.dead = 0; s.rsp = 0;
      Object.assign(p, { hp: p.mhp, x: W / 2 + WAVE_START, y: H / 2, slow: 0, stun: 0, burn: 0, kt: 0, lock: 0, dashT: 0 });
      ev.push({ k: 'rs' });
    }
  }
}
function stepTowers(s, ev) {
  for (const T of s.t) {
    if (T.hp <= 0) continue;
    T.cd -= DT; if (T.cd > 0) continue;
    const tp = T, ti = T.tm, foe = 1 - ti, fp = s.p[foe];
    let tgt = null;
    const pIn = fp.hp > 0 && !(fp.hide > 0) && dist(fp, tp) <= TOWER_RANGE;
    if (pIn && fp.aggro > 0) tgt = { player: foe };
    if (!tgt) { let best = TOWER_RANGE; for (const m of s.m) if (m.tm === foe && seen(m) && m.ty !== 'F') { const d = dist(m, tp); if (d < best) { best = d; tgt = m; } } }
    if (!tgt && pIn) tgt = { player: foe };
    if (!tgt) continue;
    T.cd = TOWER_CD;
    const tw = { k: 'tw', tm: ti, x: T.x, y: T.y, h: T.k === 'n' ? 1 : 0 };
    if (tgt.player !== undefined) { hurtPlayer(s, foe, fp.mhp * TW_HERO, ev); ev.push(Object.assign(tw, { tx: Math.round(fp.x), ty: Math.round(fp.y) })); }
    else { ev.push(Object.assign(tw, { tx: Math.round(tgt.x), ty: Math.round(tgt.y) })); hurtMinion(s, tgt, s.mode === 'wave' ? Math.min(tgt.mhp * TW_MINION, WAVE_TOWER_DMG) : tgt.mhp * TW_MINION, -1, ev); }
  }
}
const BASIC_BOLT = 1, BASIC_ARROW = 2;
const basicRange = p => p.cls === 'mage' ? CF.hero.atkRngMage : p.cls === 'arch' ? CF.hero.atkRngArcher : ATK_RNG;
const basicShotKind = p => p.cls === 'mage' ? BASIC_BOLT : p.cls === 'arch' ? BASIC_ARROW : 0;
// 플레이어 자동 공격 대상: 이번 한 방으로 죽는 미니언 → 상대 → 가까운 미니언 → 타워
function pickTarget(s, i) {
  const p = s.p[i], o = foeOf(s, i), rng = basicRange(p), dmg = ATK_DMG * lvScale(p.lv) * VS_MINION;
  const ms = s.m.filter(m => foes(s, m.tm, i) && seen(m) && m.ty !== 'F' && dist(p, m) <= rng + MT[m.ty].r);
  const kill = ms.filter(m => m.hp <= dmg).sort((a, b) => a.hp - b.hp)[0];
  if (kill) return kill;
  if (o.hp > 0 && !(o.hide > 0) && dist(p, o) <= rng && !(s.peace && s.peace[i])) return o;
  if (ms.length) return ms.sort((a, b) => dist(p, a) - dist(p, b))[0];
  const ft = frontTower(s, 1 - i);
  if (ft && dist(p, ft) <= rng + TOWER_R) return { tower: ft, x: ft.x, y: ft.y };
  return null;
}
function landBasicAttack(s, i, target, base, ev) {
  const foe = 1 - i;
  if (target === s.p[foe]) {
    hurtPlayer(s, foe, base, ev);
    thorn(s, foe, i, base, ev);
    leech(s, i, base);
    soFx(s, i, target, base, ev);
    s.p[i].aggro = 2;
  } else if (target.tower) {
    const tower = target.tower, d = hurtTower(s, tower, base * VS_TOWER, i, ev);
    if (d) ev.push({ k: 'td', x: Math.round(tower.x), y: Math.round(tower.y), d: Math.round(d) });
  } else {
    hurtMinion(s, target, base * VS_MINION, i, ev);
    leech(s, i, base);
    soFx(s, i, target, base, ev);
  }
}
function fireBasicShot(s, i, target, base, autoKind) {
  const p = s.p[i], speed = autoKind === BASIC_ARROW ? 735 : 565;
  const [dx, dy] = dirTo(p, target), start = Math.min(26, dist(p, target) * .45);
  s.pr.push({
    id: s.nid++, o: i, x: p.x + dx * start, y: p.y + dy * start,
    vx: dx * speed, vy: dy * speed, life: Math.max(.8, (dist(p, target) + 120) / speed),
    dmg: base, el: '', sk: 'auto', autoKind, target, speed, born: s.tick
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
  landBasicAttack(s, q.o, target, q.dmg, ev);
  ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: -1, autoKind: q.autoKind });
}
// 방장만 돌리는 한 칸 진행. 이벤트(맞음 등)를 돌려준다
function stepTargetShot(s, q, ev) {
  const j = s.co ? BOSS_B : 1 - q.o, t = s.co ? q.target : s.p[j], D = SK[q.sk], arena = s.mode === 'arena';
  if (s.over || !t || t !== q.target || t.hp <= 0) { q.life = 0; return; }
  const [dx, dy] = dirTo(q, t), time = Math.min(DT, q.life);
  const move = Math.min(dist(q, t), D.v * time);
  q.vx = dx * D.v; q.vy = dy * D.v;
  q.x += dx * move; q.y += dy * move;
  q.life -= time;
  const event = { k: 'sx', w: 'targetHit', sk: q.sk, b: j, x: Math.round(q.x), y: Math.round(q.y) };
  if (dist(q, t) > (t.ty ? MT[t.ty].r : R) + q.r || (!t.ty && evade(s, j, ev))) {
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
  if (D.d) hit(s, q.o, t, q.dmg * (arena ? D.arK || 1 : 1), '', ev, { skillFx: 1 });
  if (D.eff === 'curse') { if (t.ty) { t.crs = D.t; t.crsK = D.val; t.crsBy = q.o; } else t.curse = D.t; }
  if (D.eff === 'stun' && t.hp > 0) t.stun = Math.max(t.stun, arena ? D.arT : D.t);
  if (D.eff === 'mana' && t.ty) bossStag(s, CF.boss.stag.push, ev);   // 보스는 마나가 없다 → 흔들림
  else if (D.eff === 'mana') {
    const mp = t.mp;
    t.mp = Math.max(0, mp - D.val);
    event.mp = Math.round(mp - t.mp);
  }
  if (D.eff === 'chain') {
    const hitIds = new Set();
    event.links = [];
    let from = t;
    for (const d of D.jumps) {
      let next = null, range = D.jr;
      for (const m of s.m) {
        if (m.tm !== j || m.hp <= 0 || hitIds.has(m.id)) continue;
        const gap = dist(from, m);
        if (gap <= range) { next = m; range = gap; }
      }
      if (!next) break;
      hitIds.add(next.id);
      event.links.push([Math.round(from.x), Math.round(from.y), Math.round(next.x), Math.round(next.y)]);
      hurtMinion(s, next, d, q.o, ev);
      from = next;
    }
  }
  ev.push(event);
}
function stepDispel(s, q, ev) {
  const D = SK.dispel, j = 1 - q.o, t = foeOf(s, q.o);
  const time = Math.min(DT, q.life), len = D.v * time;
  const dx = q.vx / D.v, dy = q.vy / D.v;
  if (!s.over && !q.hit && t && t.hp > 0) {
    const x = t.x - q.x, y = t.y - q.y;
    const along = x * dx + y * dy, side = Math.abs(x * dy - y * dx);
    if (Math.hypot(Math.max(0, -along, along - len), Math.max(0, side - D.w / 2)) <= R) {
      q.hit = true;
      const gold = t.anti > 0, stripped = gold || t.bar > 0 || t.barT > 0 || t.sprint > 0 || !!t.ghost || t.emp > 0 || t.hold > 0 || t.ctr > 0 || t.shd > 0;
      t.hold = t.ctr = t.shd = 0;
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
  s.tick++; s.time += DT;
  if (s.mode === 'arena' && s.gp) { if (!s.over) stepGap(s, ev); return; }   // 라운드 사이: 쓰러뜨림 카메라(1) · 스탯 판(2) 동안 멈춤
  if (s.mode === 'arena') stepArena(s, ev);
  const wave = s.mode === 'wave';
  if (wave) stepWaves(s, ev);
  else if (s.time >= s.next) { spawnWave(s); s.next += WAVE_T; }
  for (let i = 0; i < (wave ? 1 : 2); i++) {
    const p = s.p[i];
    ensureOffer(p);
    if (p.spin && whirlStopped(p)) { endWhirl(p, slotOf(p, 'whirl')); ev.push({ k: 'sx', w: 'whirlOff', a: i }); }
    tickTimers(p, DT);
    if (p.au.length && p.au.some(a => a.u && a.u <= s.time)) p.au = p.au.filter(a => !a.u || a.u > s.time);
    p.aggro = Math.max(0, p.aggro - DT);
    const rk = 1 / (1 - auraV(p, 'aRes'));   // 저항 오라: 둔화·기절·화상이 빨리 풀린다
    for (const f of ['slow', 'stun', 'shield']) if (p[f] > 0) p[f] = Math.max(0, p[f] - DT * (f === 'slow' || f === 'stun' ? rk : 1));
    if (p.hp > 0) { const hv = auraV(p, 'aHp'); if (hv && p.hp < p.mhp) healP(p, hv * lvScale(p.lv) * DT); }
    if (p.pend) {
      if (p.hp <= 0 || p.stun > 0) p.pend = null;
      else { p.pend.t -= DT; while (p.pend && p.pend.t <= 0) { fireShot(s, i, p.pend); if (--p.pend.n > 0) p.pend.t += p.pend.gap; else p.pend = null; } }
    }
    p.calm += DT; if (p.calm > CALM_T && p.hp > 0 && p.hp < p.mhp) p.hp = Math.min(p.mhp, p.hp + p.mhp * CALM_HEAL * DT);  // 5초 동안 안 맞으면 초당 1% 회복
    if (p.kt > 0 && !ghostInv(p)) { const f = p.kT && p.kx === p.kxS ? 2 * Math.max(0, p.kt - DT / 2) / p.kT : 1; p.x += p.kx * f * DT; p.y += p.ky * f * DT; p.kt -= DT; clampP(p); }   // 넉백 감쇠: 처음 세게 → 느리게 (거리는 같다)
    if (p.burn > 0 && p.hp > 0 && !ghostInv(p)) {
      p.burn -= DT * rk; const d = p.burnD * DT * curseDamage(p); p.hp -= d; holdHp(p); p.calm = 0; p.burnAcc += d;
      if (p.burnAcc >= 2 || p.burn <= 0) { ev.push({ k: 'atk', b: i, d: Math.max(1, Math.round(p.burnAcc)), e: 0, el: 0, burn: 1 }); p.burnAcc = 0; }
    }
    { const pd = dotTick(p) * curseDamage(p); if (pd && p.hp > 0 && !ghostInv(p)) { p.hp -= pd; holdHp(p); p.calm = 0; p.psnAcc = (p.psnAcc || 0) + pd; if (p.psnAcc >= 2) { ev.push({ k: 'atk', b: i, d: Math.round(p.psnAcc), e: 0, el: 5, burn: 1 }); p.psnAcc = 0; } } }
    if (p.dashT > 0 && SK[p.mv] && SK[p.mv].kind === 'dash' && SK[p.mv].d) for (const t of foesIn(s, i, p.x, p.y, 42 * rgK(slotOf(p, p.mv)))) if (!p.hits.includes(t)) { p.hits.push(t); hit(s, i, t, p.chD, '', ev); knock(s, t, KB[p.mv], [p.dx, p.dy], slotOf(p, p.mv)); }
    p.atk -= DT;
    if (!s.over && s.mode !== 'arena' && p.atk <= 0 && p.hp > 0 && !(p.stun > 0) && p.dashT <= 0 && !(p.lock > 0) && !(p.hide > 0)) {
      const t = pickTarget(s, i), base = ATK_DMG * lvScale(p.lv) * (1 + auraV(p, 'aPow'));
      if (t) {
        p.atk = ATK_CD / (soN(p, 'wind') >= 3 ? 1.15 : 1) / (1 + auraV(p, 'aAtk'));
        const autoKind = basicShotKind(p);
        ev.push({ k: 'sw', a: i, tx: Math.round(t.x), ty: Math.round(t.y), autoKind });
        if (autoKind) fireBasicShot(s, i, t, base, autoKind);
        else landBasicAttack(s, i, t, base, ev);
      }
    }
  }
  stepSummons(s, ev);
  const hooks = new Map();
  for (const q of s.pr) {
    if (q.target || q.sk === 'dispel') continue;
    if (q.sk !== 'hook' || q.life <= 0) { q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT; continue; }
    const time = Math.min(DT, q.life), at = tetherContact(s, q, time, ev), last = q.life - time <= 1e-6;
    q.x = at ? at.x : q.x + q.vx * time; q.y = at ? at.y : q.y + q.vy * time;
    q.life = Math.max(1e-6, q.life - time);
    hooks.set(q, { at, last });
  }
  // 부메랑: 끝까지 가면 주인에게 돌아오며 한 번 더 맞힌다
  for (const q of s.pr) if (q.ret) {
    const o = s.p[q.o], V = SK[q.sk].v;
    if (!q.back && q.life <= 0) { q.back = 1; q.pierce = []; q.life = 3; }
    if (q.back) { const d = dist(q, o); if (d < 30 || o.hp <= 0) q.life = 0; else { q.vx = (o.x - q.x) / d * V; q.vy = (o.y - q.y) / d * V; } }
  }
  clashProjectiles(s, ev);
  for (const q of s.pr) {
    if (q.life <= 0 || s.over || wallStop(s, q, ev)) continue;
    if (q.autoKind) { stepBasicShot(s, q, ev); continue; }
    if (q.target) { stepTargetShot(s, q, ev); continue; }
    if (q.sk === 'dispel') { stepDispel(s, q, ev); continue; }
    const foe = 1 - q.o;
    if (hooks.has(q)) {
      const { at, last } = hooks.get(q);
      const t = at && at.t;
      if (t && !t.ty && t.refl > 0 && !(q.pull && (t.bar > 0 || t.barT > 0 || t.anti > 0))) {
        q.o = foe; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1); q.pull = 0;
        ev.push({ k: 'blk', b: foe, rf: 1 });
      } else if (at || last) {
        q.life = 0;
        if (t) resolveHook(s, q, at, ev);
        else if (q.pull) launchHook(s, q, at || q, ev);
      }
      continue;
    }
    const hm = s.m.find(m => foes(s, m.tm, q.o) && !(m.tm === 2 && q.mon) && seen(m) && m.ty !== 'F' && dist(q, m) <= MT[m.ty].r + q.r && !(q.pierce && q.pierce.includes(m.id)));
    if (hm) { if (q.sk === 'auto') { hurtMinion(s, hm, q.dmg * VS_MINION, q.o, ev); if (!q.mon) soFx(s, q.o, hm, q.dmg, ev); } else { hit(s, q.o, hm, q.dmg, q.el, ev, { quiet: 1 }); if (q.pull) pullTo(s, q.o, hm, ev); } if (q.pierce) q.pierce.push(hm.id); else q.life = 0; ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: ELS.indexOf(q.el) }); continue; }
    const t = foeOf(s, q.o);
    if (t.hp > 0 && !(s.peace && s.peace[q.o]) && dist(q, t) <= R + q.r && !(q.pierce && q.pierce.includes(-1))) {
      if (evade(s, foe, ev)) continue;   // 구르는 중: 탄이 몸을 뚫고 지나간다
      if (t.refl > 0) { q.o = foe; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1); q.mon = 0; q.ret = 0; q.pull = 0; if (q.pierce) q.pierce = []; ev.push({ k: 'blk', b: foe, rf: 1 }); continue; }   // 반사막: 탄을 되돌린다
      if (q.pierce) q.pierce.push(-1); else q.life = 0;
      if (q.sk === 'auto') { hurtPlayer(s, foe, q.dmg, ev); if (!q.mon) soFx(s, q.o, t, q.dmg, ev); s.p[q.o].aggro = 2; ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: -1 }); continue; }
      hit(s, q.o, t, q.dmg, q.el, ev); knock(s, t, KB[q.sk], [q.vx, q.vy], slotOf(s.p[q.o], q.sk)); if (q.pull) pullTo(s, q.o, t, ev); ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: ELS.indexOf(q.el), big: 1 });
    }
  }
  s.pr = s.pr.filter(q => q.life > 0);
  stepProj(s, ev);
  stepField(s, ev);
  // 바닥 예고가 끝나면 터지는 기술 (근접 기술, 대지 가르기, 유성 낙하, 몬스터 내려찍기·돌진)
  for (const z of s.zn) {
    if (z.o === 2) continue;   // 보스의 예고는 stepBoss
    if (z.src && !s.m.some(m => m.id === z.src && m.hp > 0)) { z.done = 1; continue; }   // 예고를 깔던 몬스터가 죽으면 취소
    z.t -= DT; if (z.t > 0 || s.over) continue;
    z.done = 1;
    const melee = z.k === 'arc' || z.k === 'spin' || z.k === 'nova' || z.k === 'strike' || z.k === 'slam', cp = s.p[z.o];
    if (melee && (cp.hp <= 0 || cp.stun > 0)) continue;           // 시전 중 쓰러지거나 기절하면 취소
    let ts; const g = isGnd(z.sk); wallZone(s, z, ev);
    if (z.k === 'arc') ts = foesIn(s, z.o, z.x, z.y, z.r, g).filter(t => { const d = dirTo(z, t); return d[0] * z.dx + d[1] * z.dy >= Math.cos(z.ang) || dist(z, t) < 34; });
    else if (z.k === 'line') ts = foesIn(s, z.o, z.x, z.y, z.r + 40, g).filter(t => {
      const ux = t.x - z.x, uy = t.y - z.y, al = ux * z.dx + uy * z.dy, pp = Math.abs(-ux * z.dy + uy * z.dx), rr = t.ty ? MT[t.ty].r : R;
      return al >= -20 && al <= z.r + rr && pp <= z.w / 2 + rr;
    });
    else ts = foesIn(s, z.o, z.x, z.y, z.r, g);
    AREA = z.k === 'arc' || z.k === 'line' ? 0 : 1;
    const foeP = foeOf(s, z.o), landed = ts.includes(foeP) && !ghostInv(foeP);
    for (const t of ts) {
      if (ghostInv(t) || (z.sk === 'smash' && !t.ty && evade(s, 1 - z.o, ev))) continue;
      const fin = z.sk === 'smash' && (t.stun > 0 || t.slow > 0 || t.frz > 0) ? SK.smash.fin : 0;
      const selected = z.sk === 'smash' || z.sk === 'hammer';
      hit(s, z.o, t, z.dmg * (1 + fin), z.el, ev, selected ? { quiet: 1, skillFx: 1 } : undefined);
      if (z.sk) knock(s, t, (KB[z.sk] || 0) * (z.sh ? .5 : 1), z.k === 'line' ? [z.dx, z.dy] : (dist(z, t) > 4 ? dirTo(z, t) : [z.dx || 1, z.dy || 0]), slotOf(cp, z.sk));
      const im = immune(t);   // 안티: 이동저하(nova)만 걸린다
      if (z.heal && cp.hp > 0 && !im) healP(cp, z.dmg * z.heal);
      if (z.k === 'quake' && !im) t.stun = Math.max(t.stun || 0, z.mon ? 0.3 : 0.6);
      if (z.stun && t.hp > 0 && !im) t.stun = Math.max(t.stun || 0, z.stun);
      if (z.sk === 'smash' && !im) {
        if (t.hp > 0) t.stun = Math.max(t.stun || 0, SK.smash.stun);
        ev.push({ k: 'sx', w: fin ? 'smashFin' : 'smashHit', x: Math.round(t.x), y: Math.round(t.y) });
      }
      if (z.k === 'nova') { if (!(t.slow > 0)) t.slowK = 0.3; t.slow = Math.max(t.slow || 0, 1.5); }
    }
    AREA = 0;
    if (z.mole || z.tire) { const m = s.m.find(o => o.id === z.src && o.hp > 0); if (m && z.mole) { m.dig = 0; m.upT = MT.u.up; m.ak ^= 1; } if (m && z.tire) { m.rest = m.gnd = z.tire; ev.push({ k: 'sx', w: 'tired', b: m.id, x: Math.round(m.x), y: Math.round(m.y) }); } }   // 두더지는 튀어나오고, 꼬마용은 지쳐서 내려앉는다
    if (z.dash) { const m = s.m.find(o => o.id === z.src && o.hp > 0); if (m) { m.kx = z.dx * (z.r - 20) / 0.18; m.ky = z.dy * (z.r - 20) / 0.18; m.kt = 0.18; if (z.rest) m.rest = z.rest + 0.18; } }   // 돌격병: 예고한 줄을 따라 돌진
    // 상대를 노리고 쓴 강한 기술이 빗나가면 빈틈이 더 생긴다 (반격 기회)
    if (z.miss && !landed && foeP.hp > 0 && dist(z, foeP) <= z.r + 160) { cp.lock = Math.max(cp.lock, z.miss); ev.push({ k: 'gap', b: z.o }); }
    ev.push({ k: 'zb', a: z.o, z: ZK.indexOf(z.k), sk: z.sk === 'smash' ? 'smash' : undefined, x: Math.round(z.x), y: Math.round(z.y), dx: +(z.dx || 0).toFixed(2), dy: +(z.dy || 0).toFixed(2), r: z.r, w: z.w || 0, el: ELS.indexOf(z.el) });
  }
  s.zn = s.zn.filter(z => !z.done && !s.over);
  if (wave) stepMonsters(s, ev); else stepMinions(s, ev);
  stepCamps(s, ev);
  if (s.bo) stepBoss(s, ev);
  stepTowers(s, ev);
  stepWalls(s, ev);
  for (let i = 0; i < (wave ? 1 : 2); i++) stepWhirl(s, i, ev);
  stepCounter(s, ev);
  s.m = s.m.filter(m => m.hp > 0);
  if (!s.over && !wave) {
    const d0 = s.p[0].hp <= 0, d1 = s.p[1].hp <= 0;
    if ((d0 || d1) && s.mode === 'arena') arenaRoundEnd(s, d0, d1, ev);
    else if (s.co) { if (d0 && d1) { s.over = true; s.winner = 1; s.why = '모두 쓰러짐'; } }   // 협동: 한 명이라도 서 있으면 계속. winner 0 = 우리 편 승리, 1 = 패배
    else if (d0 || d1) { s.over = true; s.winner = d0 && d1 ? -1 : (d0 ? 1 : 0); s.why = d0 && d1 ? '동시에 쓰러짐 (서든데스 자리)' : '1킬'; }
    else if (s.mode !== 'arena' && s.time >= GAME_T) {   // 10분 끝은 라인전만 (아레나는 용암이 끝낸다)
      const sum = tm => Math.round(s.t.filter(t => t.tm === tm).reduce((v, t) => v + t.hp, 0));
      s.over = true; const a = sum(0), b = sum(1);
      s.winner = a === b ? -1 : a > b ? 0 : 1; s.why = a === b ? '10분 끝, 타워 체력 같음 (서든데스 자리)' : '10분 끝, 남은 타워 체력 비교';
    }
  }
}
// ---------- 보스 협동전: 재의 사자왕 (기획서 보스협동전.md, 지금은 1단계만) ----------
// 보스는 s.m의 'L' 하나(tm 2, 가운데 고정), 진행 상태는 s.bo. 공격 예고는 s.zn에 o: 2로 넣고 여기서만 판정한다
// bSlam 내려치기 · bSweep 휩쓸기 (빨강: 구르기로도 피한다) · bMark 강한 한 방 (노랑: 못 피하고 막는다, w = 노린 영웅 번호)
// 사건 'bo': go 깨어남 · cast 예고 시작 · hit 내려친 순간 · mark 강한 한 방 결과 · block 안티로 막음 · bite 기본 공격 · tired 지침 · dead 쓰러짐
function bossInit(s) {
  const B = CF.boss, hp = B.hp * s.p.length * B.part;
  s.p.forEach((p, i) => {
    const a = Math.PI / 2 + (i ? -0.25 : 0.25);   // 화면 아래쪽에서 나란히 시작
    p.x = W / 2 + Math.cos(a) * B.spawn; p.y = H / 2 + Math.sin(a) * B.spawn; p.fx = -Math.cos(a); p.fy = -Math.sin(a);
    p.lv = B.lv; p.hp = p.mhp = BASE_HP * lvScale(B.lv); p.pk.q.push('so'); ensureOffer(p);
  });
  // t 깨어나기까지 · a 바라보는 각도 · act 하는 공격 · actT 남은 시간 · next 다음 공격까지 · big 마지막 노랑 시각 · mk 사람마다 마지막 노랑 시각 · sg 흔들림 · sgN 가득 차는 점수 · n 시험용 기록
  s.bo = { t: B.intro, a: Math.PI / 2, act: '', actT: 0, actA: 0, next: B.first, last: '', big: B.intro - B.mark.every + 9, mk: [-99, -99], bite: B.bite.every, tired: 0, sg: 0, sgN: B.stag.max, slowAt: 0,
    n: { slam: [0, 0], sweep: [0, 0], mark: [0, 0], bite: 0, stag: 0, dmg: [0, 0], block: 0 } };
  s.m.push({ id: s.nid++, tm: 2, ty: 'L', x: W / 2, y: H / 2, hp, mhp: hp, dmg: 0, exp: 0, cd: 1, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
}
// 통신: 보스 진행 상태를 숫자 배열로 (net.js snapOf ↔ game.js guestSnap). 체력은 s.m, 예고는 s.zn으로 간다
const BACT = ['', 'slam', 'sweep', 'mark'];
const packBo = o => [r2(o.t), r2(o.a), BACT.indexOf(o.act), r2(o.tired), r1(o.sg), r1(o.sgN), o.n.block];
function unpackBo(o, a) { o.t = a[0]; o.a = a[1]; o.act = BACT[a[2]] || ''; o.tired = a[3]; o.sg = a[4]; o.sgN = a[5]; o.n.block = a[6]; }
const angD = a => Math.atan2(Math.sin(a), Math.cos(a));
// 예고 안에 있는가. r = 몸 반지름, m = 봇이 두는 여유
function bossIn(z, x, y, r, m = 0) {
  const d = Math.hypot(x - z.x, y - z.y);
  if (d > z.r + r + m) return false;
  if (z.k !== 'bSweep') return true;
  const da = Math.abs(angD(Math.atan2(y - z.y, x - z.x) - Math.atan2(z.dy, z.dx))) - CF.boss.sweep.ang;
  return da <= 0 || d * Math.sin(Math.min(da, Math.PI / 2)) <= r + m;
}
// 보스의 공격이 영웅에게 닿음 (pc = 최대 체력의 비율). yel: 구르기로 못 피한다. 잃은 체력의 비율을 돌려준다
function bossHurt(s, j, pc, ev, yel) {
  const p = s.p[j]; if (p.hp <= 0) return 0;
  if (!yel && evade(s, j, ev)) return 0;
  if (p.anti > 0) { p.anti = 0; s.bo.n.block++; ev.push({ k: 'bo', w: 'block', b: j }); return 0; }
  const h0 = p.hp, inv = p.inv, gh = p.ghost;
  p.inv = 0; p.ghost = 0; hurtPlayer(s, j, p.mhp * pc, ev); p.inv = inv; p.ghost = gh;
  return (h0 - p.hp) / p.mhp;
}
function bossStag(s, n, ev) {   // 흔들림: 가득 차면 하던 공격이 끊기고 지친다
  const o = s.bo, G = CF.boss.stag; if (!o || o.t > 0 || o.tired > 0 || s.over) return;
  o.sg += n; if (o.sg < o.sgN) return;
  o.sg = 0; o.sgN *= G.grow; o.n.stag++;
  s.zn = s.zn.filter(z => z.o !== 2); bossTire(s, 1, ev);
}
function bossTire(s, why, ev) { const o = s.bo; o.tired = CF.boss.tired; o.act = ''; o.actT = 0; ev.push({ k: 'bo', w: 'tired', y: why }); }   // y: 1 흔들림 · 0 노랑을 막음
function bossCast(s, b, k, L, ev) {
  const o = s.bo, D = CF.boss[k]; let j = s.p.indexOf(pickOf(L));
  if (k === 'mark') j = s.p.indexOf(L.slice().sort((x, y) => o.mk[s.p.indexOf(x)] - o.mk[s.p.indexOf(y)])[0]);
  const t = s.p[j], a = Math.atan2(t.y - b.y, t.x - b.x), z = { id: s.nid++, o: 2, k: k === 'slam' ? 'bSlam' : k === 'sweep' ? 'bSweep' : 'bMark', x: t.x, y: t.y, dx: Math.cos(a), dy: Math.sin(a), r: D.r, w: j, t: D.t, t0: D.t, el: '', q: s.p.map(() => Math.random()) };   // q: 봇이 알아채는 빠르기
  if (k === 'sweep') { z.x = b.x; z.y = b.y; }
  if (k === 'mark') o.mk[j] = o.big = s.time;
  s.zn.push(z); o.act = k; o.actT = D.t; o.actA = a; o.last = k; o.n[k][0]++;
  ev.push({ k: 'bo', w: 'cast', z: ZK.indexOf(z.k), b: k === 'sweep' ? -1 : j });
}
function bossLand(s, z, ev) {
  const B = CF.boss, o = s.bo;
  if (z.k === 'bMark') {
    const p = s.p[z.w]; if (z.t > -B.grace && !(p.anti > 0 || p.shield > 0 || p.bar > 0)) return;   // 아직 안 막았으면 잠깐 기다려 준다
    z.done = 1;
    const lost = bossHurt(s, z.w, B.mark.d, ev, 1), ok = lost <= B.mark.ok;
    if (!ok) o.n.mark[1]++;
    ev.push({ k: 'bo', w: 'mark', b: z.w, x: Math.round(z.x), y: Math.round(z.y), ok: ok ? 1 : 0 });
    if (ok) bossTire(s, 0, ev);
    return;
  }
  const k = z.k === 'bSlam' ? 'slam' : 'sweep';
  if (z.in) {   // 떨어질 때 안에 있던 사람: 봐주는 시간이 지나도 안에 있으면 맞는다
    if (z.t > -B.grace) return;
    z.done = 1; for (const j of z.in) { const p = s.p[j]; if (p.hp > 0 && bossIn(z, p.x, p.y, R) && bossHurt(s, j, B[k].d, ev) > 0) o.n[k][1]++; }
    return;
  }
  ev.push({ k: 'bo', w: 'hit', z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: r2(z.dx), dy: r2(z.dy), r: z.r });
  z.in = []; s.p.forEach((p, j) => { if (p.hp <= 0 || !bossIn(z, p.x, p.y, R)) return; if (p.anti > 0) bossHurt(s, j, B[k].d, ev); else if (!evade(s, j, ev)) z.in.push(j); });
  for (const m of s.m) if (m.summon && m.hp > 0 && bossIn(z, m.x, m.y, MT[m.ty].r)) hurtMinion(s, m, m.mhp * B.sumD, -1, ev);
}
function stepBoss(s, ev) {
  const o = s.bo, B = CF.boss, G = B.stag, b = bossOf(s); if (!b || s.over) return;
  // 화상·중독은 그대로 닳고, 기절·밀기·둔화는 흔들림 점수로 바꾼다
  if (b.burn > 0) { b.burn -= DT; hurtMinion(s, b, b.burnD * VS_MINION * DT, b.burnBy, ev); if (b.hp <= 0) return; }
  { const pd = dotTick(b); if (pd) { hurtMinion(s, b, pd * VS_MINION, b.psnBy, ev); if (b.hp <= 0) return; } }
  if (b.stun > 0) { bossStag(s, b.stun * G.hold, ev); b.stun = 0; }
  if (b.kt > 0) { bossStag(s, Math.min(G.push, Math.hypot(b.kx, b.ky) * b.kt / 10), ev); b.kt = 0; }   // 살짝 밀면 조금만
  if (b.slow > 0) { if (s.time >= o.slowAt) { bossStag(s, G.slow, ev); o.slowAt = s.time + 1; } b.slow = 0; }   // 둔화는 1초에 한 번만 센다
  b.x = W / 2; b.y = H / 2;
  if (o.t > 0) { o.t -= DT; if (o.t <= 0) { o.t = 0; ev.push({ k: 'bo', w: 'go' }); } return; }
  const up = s.p.filter(p => p.hp > 0); if (!up.length) return;
  const seen = up.filter(p => !(p.hide > 0)), L = seen.length ? seen : up;   // 은신한 사람은 되도록 안 노린다
  if (!(o.tired > 0)) {
    const n = L.slice().sort((x, y) => dist(b, x) - dist(b, y))[0], to = o.act ? o.actA : Math.atan2(n.y - b.y, n.x - b.x);
    o.a = angD(o.a + angD(to - o.a) * Math.min(1, DT * 5));
  }
  for (const z of s.zn) {
    if (z.o !== 2 || z.done) continue;
    if (z.k === 'bMark') { const t = s.p[z.w]; if (t.hp <= 0) { z.done = 1; continue; } z.x = t.x; z.y = t.y; }
    if ((z.t -= DT) <= 0) bossLand(s, z, ev);
  }
  s.zn = s.zn.filter(z => !z.done);
  if (o.actT > 0 && (o.actT -= DT) <= 0) { o.actT = 0; o.act = ''; }
  if (o.tired > 0) { o.tired = Math.max(0, o.tired - DT); o.next = Math.max(o.next, 0.8); return; }
  if (o.act) return;
  if ((o.bite -= DT) <= 0) {   // 기본 공격: 가장 가까운 영웅이나 소환수. 안티가 켜져 있으면 막기만 하고 안티는 남는다
    const n = L.concat(s.m.filter(m => m.summon && m.hp > 0)).sort((x, y) => dist(b, x) - dist(b, y))[0];
    if (n && dist(b, n) <= B.bite.r) {
      o.bite = B.bite.every; ev.push({ k: 'bo', w: 'bite', x: Math.round(n.x), y: Math.round(n.y) });
      if (n.ty) hurtMinion(s, n, n.mhp * B.sumD, -1, ev);
      else if (!(n.anti > 0) && !evade(s, s.p.indexOf(n), ev)) { hurtPlayer(s, s.p.indexOf(n), n.mhp * B.bite.d, ev); o.n.bite++; }
    }
  }
  if ((o.next -= DT) > 0) return;
  const due = s.time - o.big >= B.mark.every && L.some(p => s.time - o.mk[s.p.indexOf(p)] >= B.mark.again);
  bossCast(s, b, due ? 'mark' : o.last === 'slam' ? 'sweep' : o.last === 'sweep' ? 'slam' : pickOf(['slam', 'sweep']), L, ev);
  o.next = B.gap;
}
// 보스전 봇: 빨간 예고를 비켜서고, 노란 예고는 안티로 막고, 틈이 나면 때린다. 사람처럼 0.25~0.5초 늦게 알아챈다
const BOT_SK = ['tgt', 'proj', 'shot', 'shout'];   // 이동·방어 탭에 있어도 보스에게 쓸 만한 종류
function bossBot(s, i) {
  const p = s.p[i], b = bossOf(s), inp = { mx: 0, my: 0 }; if (!b || p.hp <= 0) return inp;
  if (p.pk.of.length && Math.random() < 0.03) inp.pk = 1 + Math.floor(Math.random() * p.pk.of.length);
  const o = s.bo, f = s.p[1 - i], d = dist(p, b), pa = Math.atan2(p.y - b.y, p.x - b.x), base = p.cls === 'war' ? 135 : 165;   // 자동 공격이 닿는 거리(180) 안
  const reds = s.zn.filter(z => z.o === 2 && z.k !== 'bMark' && z.t0 - z.t >= 0.25 + z.q[i] * 0.25);
  let ga = pa; if (f.hp > 0) { const fa = Math.atan2(f.y - b.y, f.x - b.x), w = fa + (i ? 2 : -2); if (Math.abs(angD(pa - fa)) < 0.8) ga = w; }   // 친구와 겹치지 않게 벌려 선다
  const gx = b.x + Math.cos(ga) * base, gy = b.y + Math.sin(ga) * base, lo = MT.L.r + R + 4, hi = CF.boss.r - R;
  let best = 1e9, bx = 0, by = 0; const hot = reds.some(z => bossIn(z, p.x, p.y, R, 8));
  for (let k = 0; k <= 96; k++) {
    const r = k ? 30 * (1 + ((k - 1) >> 4)) : 0, a = k * Math.PI / 8, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, dd = Math.hypot(x - b.x, y - b.y);
    if (k && (dd > hi || dd < lo)) continue;
    let c = hot ? r * 3 + Math.hypot(x - gx, y - gy) * 0.1 : Math.hypot(x - gx, y - gy) + r * 0.15;   // 예고 안이면 가장 가까운 바깥으로
    for (const z of reds) if (bossIn(z, x, y, R, 12)) c += 2000;
    if (c < best) { best = c; bx = x - p.x; by = y - p.y; }
  }
  const n = Math.hypot(bx, by); if (n > 6) { inp.mx = bx / n; inp.my = by / n; }
  if (p.stun > 0 || o.t > 0) return inp;
  const can = (x, D) => x.cd <= 0 && p.mp >= manaOf(p, x) && D.kind !== 'aura', inRed = reds.filter(z => bossIn(z, p.x, p.y, R, 4));
  const mk = s.zn.find(z => z.k === 'bMark' && z.w === i);
  if (mk && mk.t < 0.9 && !(p.anti > 0) && mk.q[i] < 0.92) {   // 가끔은 놓친다
    if (readyBase(p, 0)) { inp.bs = 0; return inp; }   // 안티는 묶여 있어도 켤 수 있다
    const k = p.sk.findIndex(x => (SK[x.id].kind === 'shield' || SK[x.id].kind === 'barrier') && can(x, SK[x.id])); if (k >= 0 && mk.t < 0.5) { inp.sk = k; return inp; }
  }
  if (p.lock > 0) return inp;
  if (inRed.some(z => z.t < 0.25)) { const k = rollSlot(p); if (k >= 0) inp.sk = k; return inp; }
  if (inRed.length || Math.random() > 0.12) return botSpin(s, i, inp);
  const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0).length;
  const ready = p.sk.map((x, k) => {
    const D = SK[x.id]; if (!can(x, D)) return -1;
    if (p.mp - manaOf(p, x) < SK.anti.mana) return -1;   // 안티 쓸 마나는 남긴다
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
      if ((!s.co && c.target !== s.p[1 - c.i]) || c.target.hp <= 0 || s.over) { c.done = 1; continue; }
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
    if (q.sk === 'chain') { stepChainShot(s, q, ev); continue; }
    if (q.sk === 'homing') { const tg = homTarget(s, q); if (tg) { const cur = Math.atan2(q.vy, q.vx); let d = Math.atan2(tg.y - q.y, tg.x - q.x) - cur; d = Math.atan2(Math.sin(d), Math.cos(d)); const m = SK.homing.turn * DT, a = cur + Math.max(-m, Math.min(m, d)), sp = Math.hypot(q.vx, q.vy); q.vx = Math.cos(a) * sp; q.vy = Math.sin(a) * sp; } }
    q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT;
    if (q.bn !== undefined) bounceWall(s, q, ev);
    if (q.life <= 0 || wallStop(s, q, ev)) { endProj(s, q, null, ev); continue; }
    const ts = foesIn(s, q.o, q.x, q.y, q.r, isGnd(q.sk));
    if (q.sk === 'magma') for (const t of ts) if (t.hp > 0 && !t.ty) knock(s, t, MAGMA_PUSH * KB_MUL * pwK(s.p[q.o], 'magma'), [q.vx, q.vy]);   // 마그마: 닿아 있는 동안 계속 민다 (아레나)
    for (const t of ts) {
      if (q.hitL.includes(t)) continue;
      if (!t.ty) {
        const j = s.p.indexOf(t);
        if (evade(s, j, ev)) continue;   // 구르는 중: 몸을 뚫고 지나간다
        if (t.refl > 0 && q.sk !== 'magma') { q.o = j; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1); q.hitL = []; ev.push({ k: 'blk', b: j, rf: 1 }); break; }   // 반사막
      }
      q.hitL.push(t); projHit(s, q, t, ev);
      if (q.sk !== 'magma') { q.life = 0; endProj(s, q, t, ev); break; }
    }
  }
  s.cpr = s.cpr.filter(q => q.life > 0);
  // 사슬 묶기 · 생명 흡수 (이어진 줄)
  for (const T of s.tt) {
    const o = s.p[T.o], t = T.t;
    if (T.k === 'heat') { stepHeatLine(s, T, o, ev); continue; }
    if (T.k === 'chain') {
      if (o.hp <= 0 || t.hp <= 0 || ghostInv(t) || immune(t)) { endChain(s, T, ev); continue; }
      if (T.fresh) { T.fresh = 0; continue; }
      T.life -= DT; t.lnk = Math.max(0, T.life); t.lnkT += DT;
      if (t.lnkT + 1e-6 >= SK.chain.stunAt) {
        t.stun = Math.max(t.stun || 0, ARENA ? SK.chain.arStun : SK.chain.stunT);
        endChain(s, T, ev, 1); continue;
      }
      if (T.life <= 1e-6) { endChain(s, T, ev); continue; }
      const d = dist(o, t);
      if (d > 90) { const a = dirTo(t, o), mv = Math.min(d - 90, 170 * DT); t.x += a[0] * mv; t.y += a[1] * mv; clampP(t); }
    } else {
      T.life -= DT;
      if (T.life <= 0 || o.hp <= 0 || t.hp <= 0 || dist(o, t) > 560 || (!t.ty && (t.inv > 0 || ghostInv(t)))) { T.done = 1; continue; }
      T.acc += DT;
      if (T.acc >= 0.5) {
        T.acc -= 0.5; hit(s, T.o, t, T.dmg, '', ev, { quiet: 1, noSo: 1 }); if (!immune(t)) healP(o, T.dmg);   // 안티: 느려지기만 한다
        if (!(t.slow > 0)) t.slowK = 0.35; t.slow = Math.max(t.slow || 0, 0.6);
        ev.push({ k: 'sx', w: 'drn', a: T.o, x: Math.round(t.x), y: Math.round(t.y) });
      }
    }
  }
  s.tt = s.tt.filter(T => !T.done);
  // 중력 구슬 자리: 적과 탄을 가운데로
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
  const time = Math.min(DT, q.life), at = tetherContact(s, q, time, ev);
  q.x = at ? at.x : q.x + q.vx * time; q.y = at ? at.y : q.y + q.vy * time; q.life -= time;
  if (!at) return;
  const t = at.t, D = SK.chain;
  if (t && !t.ty && t.refl > 0) {
    q.o = 1 - q.o; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1);
    ev.push({ k: 'blk', b: q.o, rf: 1 }); return;
  }
  q.life = 0;
  if (t && (!t.ty || foes(s, t.tm, q.o))) hit(s, q.o, t, q.dmg, '', ev, { quiet: 1, skillFx: 1 });
  if (t && t.ty === 'L') bossStag(s, CF.boss.stag.push, ev);
  if (s.p[q.o].hp <= 0) return;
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
    if (Math.hypot(ux - dx * v, uy - dy * v) > r || (!t.ty && evade(s, 1 - T.o, ev))) continue;
    hit(s, T.o, t, SK.chain.lineD * time, '', ev, { quiet: 1, noSo: 1, dot: 1 });
    touching.add(t);
    if (!T.touching || !T.touching.has(t)) ev.push({ k: 'sx', w: 'heatTouch', x: Math.round(t.x), y: Math.round(t.y) });
  }
  T.touching = touching;
  T.life -= time; if (T.life <= 1e-6) T.done = 1;
}
function fireProj(s, c, ev) {
  const i = c.i, p = s.p[i], D = SK[c.id], a = autoAim(s, i, Math.min(D.rng, 500)); p.fx = a[0]; p.fy = a[1];
  if (c.id === 'bolt') return boltLine(s, i, a, c.dmg, D, ev);
  s.cpr.push({ id: s.nid++, o: i, x: p.x + a[0] * 26, y: p.y + a[1] * 26, vx: a[0] * D.v, vy: a[1] * D.v, life: D.rng / D.v, dmg: c.dmg, r: D.r * rgK(slotOf(p, c.id)), sk: c.id, el: '', hitL: [], bn: c.id === 'bounce' ? D.bn : undefined });
}
// 번개 줄기: 앞줄 위 가장 가까운 적을 바로 맞힌다. 반사막이면 쏜 사람이 맞는다
function boltLine(s, i, a, dmg, D, ev) {
  const p = s.p[i]; let best = null, bl = D.rng + 1;
  for (const t of foesIn(s, i, p.x, p.y, D.rng)) {
    const ux = t.x - p.x, uy = t.y - p.y, al = ux * a[0] + uy * a[1], pp = Math.abs(-ux * a[1] + uy * a[0]), rr = t.ty ? MT[t.ty].r : R;
    if (al > 0 && pp <= rr + 14 * rgK(slotOf(p, 'bolt')) && al < bl) { best = t; bl = al; }
  }
  const ex = best ? best.x : p.x + a[0] * D.rng, ey = best ? best.y : p.y + a[1] * D.rng;
  ev.push({ k: 'zap', x: Math.round(p.x), y: Math.round(p.y), tx: Math.round(ex), ty: Math.round(ey) });
  if (!best) return;
  if (!best.ty) {
    const j = s.p.indexOf(best); if (evade(s, j, ev)) return;
    if (best.refl > 0) { ev.push({ k: 'blk', b: j, rf: 1 }); ev.push({ k: 'zap', x: Math.round(ex), y: Math.round(ey), tx: Math.round(p.x), ty: Math.round(p.y) }); hit(s, j, p, dmg, '', ev); knock(s, p, KB.bolt, [-a[0], -a[1]]); return; }
  }
  hit(s, i, best, dmg, '', ev); knock(s, best, KB.bolt, a, slotOf(p, 'bolt')); ev.push({ k: 'boom', x: Math.round(ex), y: Math.round(ey), el: -1, big: 1 });
}
function homTarget(s, q) {
  const o = foeOf(s, q.o);
  if (o && o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[q.o])) return o;
  let best = null, bd = 400; for (const m of s.m) if (foes(s, m.tm, q.o) && seen(m) && m.ty !== 'F' && dist(q, m) - gapR(m) < bd) { best = m; bd = dist(q, m) - gapR(m); } return best;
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
  if (q.sk === 'gravity') s.gf.push({ id: s.nid++, o: q.o, x: q.x, y: q.y, r: SK.gravity.fr, t: SK.gravity.t * pwK(s.p[q.o], 'gravity'), acc: 0, dmg: q.dmg });
  if (q.sk === 'split' && !q.shard) {
    const D = SK.split, b = Math.atan2(q.vy, q.vx);
    for (let k = 0; k < D.cnt2; k++) { const g = b + k * Math.PI * 2 / D.cnt2, V = 380; s.cpr.push({ id: s.nid++, o: q.o, x: q.x, y: q.y, vx: Math.cos(g) * V, vy: Math.sin(g) * V, life: 150 / V, dmg: q.dmg * D.d2 / D.d, r: 7, sk: 'split', shard: 1, el: '', hitL: t ? [t] : [] }); }
    ev.push({ k: 'sx', w: 'spl', x: Math.round(q.x), y: Math.round(q.y) });
  }
}
function projHit(s, q, t, ev) {
  const o = s.p[q.o], isH = !t.ty, j = isH ? s.p.indexOf(t) : -1;
  hit(s, q.o, t, q.dmg, '', ev, { quiet: 1 });
  ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: -1, big: q.shard ? 0 : 1 });
  const kb = KB[q.sk]; if (kb && q.sk !== 'magma') knock(s, t, kb * (q.shard ? 0.25 : 1), [q.vx, q.vy], slotOf(o, q.sk));
  if (t.hp <= 0 || (immune(t) && q.sk !== 'leap' && q.sk !== 'drain')) return;
  if (t.ty === 'L' && (q.sk === 'swap' || q.sk === 'silence')) { bossStag(s, CF.boss.stag.push, ev); return; }
  switch (q.sk) {
    case 'swap': if (t.ty !== 'B' && o.hp > 0) { const x = o.x, y = o.y; ev.push({ k: 'sx', w: 'swap', a: q.o, x: Math.round(x), y: Math.round(y), tx: Math.round(t.x), ty: Math.round(t.y) }); o.x = t.x; o.y = t.y; t.x = x; t.y = y; o.kt = 0; t.kt = 0; clampP(o); o.tp = (o.tp || 0) + 1; if (isH) { clampP(t); t.tp = (t.tp || 0) + 1; } } break;
    case 'leap': { const d = dist(o, t), k = d - 60; if (k > 0 && o.hp > 0) { const a = dirTo(o, t); o.kx = a[0] * k / 0.2; o.ky = a[1] * k / 0.2; o.kt = 0.2; } ev.push({ k: 'hook', a: q.o, x: Math.round(t.x), y: Math.round(t.y) }); break; }
    case 'drain': s.tt.push({ k: 'drain', o: q.o, t, life: SK.drain.t * pwK(o, 'drain'), acc: 0, dmg: q.dmg }); break;
    case 'silence': if (isH) { t.sil = SK.silence.t * pwK(o, 'silence'); t.pend = null; ev.push({ k: 'sx', w: 'sil', b: j }); } break;
    case 'freeze': { const ft = SK.freeze.t * pwK(o, 'freeze'); t.stun = Math.max(t.stun || 0, ft); if (isH) { t.frz = ft; ev.push({ k: 'sx', w: 'frz', b: j }); } break; }
  }
}
// 손님 화면으로 보낼 줄·자리 (대상: 영웅 j → -(j+1), 미니언 → id)
const packSx = s => [
  (s.tt || []).filter(T => T.k !== 'heat').map(T => [T.k === 'chain' ? 0 : 1, T.o, T.t.ty ? T.t.id : -(s.p.indexOf(T.t) + 1)]),
  (s.gf || []).map(F => [F.id, Math.round(F.x), Math.round(F.y), F.r, r2(F.t)]),
  (s.tt || []).filter(T => T.k === 'heat').map(T => [T.id, T.o, Math.round(T.x), Math.round(T.y), r2(T.life)]),
  (s.fo || []).map(F => [F.id, FK.indexOf(F.k), F.o, Math.round(F.x), Math.round(F.y), r2(F.dx), r2(F.dy), Math.round(F.r), F.k === 'trap' ? Math.ceil(F.t) : r1(F.t), F.w > 0 ? 1 : 0, F.hp || 0])   // 시안 40: 회오리·화살비·얼음벽·덫
];
function unpackSx(s, a) {
  if (!a) { s.tt = []; s.gf = []; s.fo = []; return; }
  s.fo = (a[3] || []).map(([id, k, o, x, y, dx, dy, r, t, w, hp]) => ({ id, k: FK[k], o, x, y, dx, dy, r, t, w, hp })); shareWalls(s);
  s.tt = a[0].map(([k, o, t]) => ({ k: k ? 'drain' : 'chain', o, t: t < 0 ? s.p[-t - 1] : s.m.find(m => m.id === t) })).filter(T => T.t);
  s.gf = a[1].map(([id, x, y, r, t]) => ({ id, x, y, r, t }));
  s.tt.push(...(a[2] || []).map(([id, o, x, y, life]) => ({ k: 'heat', id, o, x, y, life })));
}

// ---------- 시안 40 새 스킬: 땅에 놓이는 것(s.fo)·그림자 분신·반격·매 ----------
// s.fo: { k 종류(FK), o 주인, x, y, dx, dy, r 크기, t 남은 시간, w 준비 시간 }. 손님에게는 packSx로 간다. 얼음벽은 p.fo로도 나눠 줘서 두 폰이 똑같이 막힌다
const FK = ['twist', 'rain', 'wall', 'trap'];
let AREA = 0;   // 지금 때리는 것이 넓은 스킬인가 (방패거북의 방패가 못 막는다)
const holdHp = p => { if (p.hold > 0 && p.hp < 1) p.hp = 1; };   // 버티기
function shareWalls(s) { const w = s.fo.some(F => F.k === 'wall') ? s.fo.filter(F => F.k === 'wall') : null; for (const p of s.p) p.fo = w; }
// 벽 밖으로 밀기. 벽 = 가운데 (x, y), 바라보는 쪽 (dx, dy)에 옆으로 r씩 긴 판
function wallPush(F, p, rr) {
  const th = SK.wall.th, X = p.x - F.x, Y = p.y - F.y, a = -X * F.dy + Y * F.dx, b = X * F.dx + Y * F.dy;
  const ca = Math.max(-F.r, Math.min(F.r, a)), cb = Math.max(-th, Math.min(th, b)); let na = a, nb = b;
  if (ca === a && cb === b) nb = (b < 0 ? -1 : 1) * (th + rr);
  else { const d = Math.hypot(a - ca, b - cb); if (d >= rr) return false; na = ca + (a - ca) / d * rr; nb = cb + (b - cb) / d * rr; }
  p.x = F.x - na * F.dy + nb * F.dx; p.y = F.y + na * F.dx + nb * F.dy; return true;
}
function wallHurt(s, F, n, ev) {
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
function lift(s, t, sec, ev) {   // 띄우기: 그동안 아무것도 못 한다. 하늘 몬스터는 땅에 떨어진다
  if (t.ty === 'L') { bossStag(s, CF.boss.stag.push, ev); return; }
  if (t.hp <= 0 || immune(t) || t.ty === 'T' || t.ty === 'X') return;
  const f = flies(t); t.stun = Math.max(t.stun || 0, sec); if (f) t.gnd = 3; else if (!t.ty) t.pend = null;
  ev.push({ k: 'sx', w: f ? 'fall' : 'air', b: t.ty ? t.id : -(s.p.indexOf(t) + 1), t: sec, x: Math.round(t.x), y: Math.round(t.y) });
}
function stepField(s, ev) {
  if (s.over) return;
  for (const F of s.fo) {
    if (F.w > 0) { F.w -= DT; if (F.k === 'twist') continue; }
    F.t -= DT;
    if (F.k === 'twist') {
      F.x += F.dx * SK.twist.v * DT; F.y += F.dy * SK.twist.v * DT; AREA = 1;
      for (const t of foesIn(s, F.o, F.x, F.y, F.r)) {
        if (F.hit.includes(t) || (!t.ty && evade(s, s.p.indexOf(t), ev))) continue;
        F.hit.push(t); hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 });
        if (!(t.inv > 0)) lift(s, t, SK.twist.air, ev);
      }
      AREA = 0;
      if (ARENA && Math.hypot(F.x - W / 2, F.y - H / 2) > ARENA_OUT) F.t = 0;
    } else if (F.k === 'rain' && !(F.w > 0)) {
      F.acc += DT; if (F.acc < SK.rain.tick) continue; F.acc -= SK.rain.tick; AREA = 1;
      for (const t of foesIn(s, F.o, F.x, F.y, F.r)) if (!ghostInv(t)) hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 });
      AREA = 0;
    } else if (F.k === 'trap' && !(F.w > 0) && F.t > 0) {
      const t = foesIn(s, F.o, F.x, F.y, F.r, 1).find(t => t.ty !== 'T' && t.ty !== 'X' && t.ty !== 'F' && !(!t.ty && (ghostInv(t) || t.inv > 0)));
      if (!t) continue;
      F.t = 0; const im = immune(t); hit(s, F.o, t, F.dmg, '', ev, { quiet: 1, skillFx: 1 });
      if (!im && t.hp > 0 && !(t.inv > 0)) { if (t.ty === 'L') bossStag(s, CF.boss.stag.push, ev); else if (t.ty) t.stun = Math.max(t.stun || 0, F.root); else t.root = Math.max(t.root || 0, F.root); }
      ev.push({ k: 'sx', w: 'trap', b: t.ty ? t.id : -(s.p.indexOf(t) + 1), t: r2(F.root), x: Math.round(F.x), y: Math.round(F.y) });
    }
  }
  if (s.fo.some(F => F.t <= 0)) s.fo = s.fo.filter(F => F.t > 0);
  shareWalls(s);
  // 그림자 분신이 따라 쓰기
  for (const c of s.sq) {
    const p = s.p[c.i], sl = slotOf(p, c.id); c.t -= DT;
    if (p.hp <= 0 || !sl) { c.n = 0; continue; }
    if (c.t > 0) continue;
    asShadow(s, c.i, () => {
      const D = SK[c.id], a = autoAim(s, c.i, D.rng || 200), n0 = s.zn.length;
      if (!c.said) { c.said = 1; ev.push({ k: 'sx', w: 'shd', a: c.i, id: SKI.indexOf(c.id), x: Math.round(p.x), y: Math.round(p.y), dx: r2(a[0]), dy: r2(a[1]) }); }
      if (D.kind === 'shot') { fireShot(s, c.i, { id: c.id, dmg: c.dmg, n: 1 }); c.n = D.fan ? 1 : c.n; c.t += D.gap || 0; }
      else if (D.kind === 'proj') fireProj(s, { i: c.i, id: c.id, dmg: c.dmg }, ev);
      else if (D.kind === 'tgt') { const t = s.co ? bossOf(s) : foeOf(s, c.i); if (t && t.hp > 0 && dist(p, t) <= D.rng + 160 && !(s.peace && s.peace[c.i])) { const v = dirTo(p, t); s.pr.push({ id: s.nid++, sk: c.id, o: c.i, target: t, x: p.x, y: p.y, vx: v[0] * D.v, vy: v[1] * D.v, life: s.mode === 'arena' ? D.arLife : Infinity, dmg: c.dmg, r: D.r }); } }
      else if (D.kind === 'dash') s.zn.push({ id: s.nid++, o: c.i, sk: c.id, k: 'line', x: p.x, y: p.y, dx: a[0], dy: a[1], r: D.v * D.t, w: 84, t: .12, t0: .12, dmg: c.dmg, el: '', cast: 1 });
      else castKind(s, c.i, sl, D, c.dmg, a, null, ev);
      for (const z of s.zn.slice(n0)) { z.miss = 0; z.sh = 1; }
    });
    c.n--;
  }
  s.sq = s.sq.filter(c => c.n > 0);
}
// 분신이 따라 쓸 수 있는 것: 공격·설치·소환. 나를 돕는 스킬(보호막·질주…)과 켜고 끄는 회전베기는 분신을 쓰지 않고 넘어간다
const COPY = ['tgt', 'arc', 'stab', 'shot', 'strike', 'slam', 'tremor', 'drop', 'proj', 'shout', 'summon', 'turret', 'line', 'twist', 'rain', 'wall', 'dummy', 'hawk', 'trap'];
function shadowCopy(s, i, sl, D, dmg) {
  const p = s.p[i]; if (!(p.shd > 0) || p.shU || !(COPY.includes(D.kind) || (D.kind === 'dash' && D.d))) return;
  p.shU = 1; p.shd = SK.shadow.lag + .5;
  s.sq.push({ i, id: sl.id, t: SK.shadow.lag + (D.kind === 'shot' || D.kind === 'proj' || D.kind === 'tgt' ? D.wind || 0 : 0), dmg: dmg * SK.shadow.k, n: D.kind === 'shot' ? D.cnt || 1 : 1 });
}
const shadowAt = p => ({ x: p.x, y: p.y + (p.y > (LANE_T + LANE_B) / 2 ? -52 : 52) });   // 분신 자리: 내 옆 (맵 가운데 쪽)
function asShadow(s, i, fn) { const p = s.p[i], o = [p.x, p.y, p.fx, p.fy], q = shadowAt(p); p.x = q.x; p.y = q.y; try { fn(); } finally { [p.x, p.y, p.fx, p.fy] = o; } }
// 반격 자세: 맞는 순간 피해를 막고, 이번 칸 끝에 때린 적 뒤로 가서 벤다
function counterHit(s, i, by, ev) {
  const P = s.p[i]; if (!(P.ctr > 0) || P.hp <= 0) return false;
  P.ctr = 0; P.inv = Math.max(P.inv || 0, .35); P.dgHit = 1;
  let t = by >= 0 && s.p[by] && s.p[by].hp > 0 && by !== i && dist(P, s.p[by]) <= SK.counter.rng ? s.p[by] : null;
  if (!t) for (const o of foesIn(s, i, P.x, P.y, SK.counter.rng)) if (!o.hide && (!t || dist(P, o) - gapR(o) < dist(P, t) - gapR(t))) t = o;
  s.cg.push({ i, t }); ev.push({ k: 'blk', b: i }); return true;
}
function stepCounter(s, ev) {
  for (const { i, t } of s.cg) {
    const p = s.p[i]; if (p.hp <= 0) continue;
    p.stun = p.frz = p.kt = p.lock = p.root = 0; if (!t || t.hp <= 0) continue;
    const a = dirTo(p, t), k = (t.ty ? MT[t.ty].r : R) + R + 6, x = p.x, y = p.y;
    p.x = t.x + a[0] * k; p.y = t.y + a[1] * k; p.fx = -a[0]; p.fy = -a[1]; clampP(p); p.tp = (p.tp || 0) + 1;
    AREA = 1; hit(s, i, t, p.ctrD || SK.counter.d, '', ev, { skillFx: 1 }); AREA = 0; if (!t.ty) knock(s, t, KB_BASE * KB_MUL, [-a[0], -a[1]], slotOf(p, 'counter'));
    ev.push({ k: 'sx', w: 'ctr', a: i, x: Math.round(x), y: Math.round(y), tx: Math.round(p.x), ty: Math.round(p.y), ex: Math.round(t.x), ey: Math.round(t.y) });
  }
  s.cg = [];
}
// 사냥매: 주인 머리 위를 돌다가 멀리 있는 적을 쪼고 돌아온다. 하늘 몬스터부터
function stepHawk(s, m, ev) {
  const T = MT.F, own = s.p[m.tm], o = foeOf(s, m.tm), c = own.hp > 0 ? own : m; let gx = c.x + Math.cos(s.time * 2.4 + m.id) * 55, gy = c.y + Math.sin(s.time * 2.4 + m.id) * 55, tg = null;
  m.bk = Math.max(0, (m.bk || 0) - DT);
  if (!m.bk) {
    let bd = 1e9; const see = (t, k) => { const d = dist(c, t) - gapR(t); if (d <= SK.hawk.rng && d + k < bd) { bd = d + k; tg = t; } };
    if (o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[m.tm])) see(o, 0);
    for (const t of s.m) if (sumFoe(s, t, m.tm) && seen(t) && t.ty !== 'F') see(t, flies(t) ? -1000 : 0);
    if (tg) { gx = tg.x; gy = tg.y; }
  }
  const d = Math.hypot(gx - m.x, gy - m.y) || .01, stop = tg ? T.rng + (tg.ty ? MT[tg.ty].r : R) : 4;
  if (d > stop) { const v = Math.min(d, T.spd * (tg ? 1 : .7) * DT); m.x += (gx - m.x) / d * v; m.y += (gy - m.y) / d * v; }
  else if (tg && m.cd <= 0) {
    m.ak ^= 1; m.cd = T.cd; m.bk = .8;
    if (tg.ty) hurtMinion(s, tg, m.dmg * VS_MINION, m.tm, ev); else hurtPlayer(s, 1 - m.tm, m.dmg, ev);
    if (tg.hp > 0) soFx(s, m.tm, tg, m.dmg, ev);
  }
}
// 허수아비: 가까운 적 미니언·몬스터·소환수가 이것만 노린다
function baitOf(s, m) { let b = null, bd = SK.dummy.pull; for (const o of s.m) if (o.ty === 'X' && o.hp > 0 && foes(s, o.tm, m.tm)) { const d = dist(o, m); if (d < bd) { bd = d; b = o; } } return b; }
// ---- 시안 40 새 몬스터 ----
const turtleFront = (m, p) => Math.cos(Math.atan2(p.y - m.y, p.x - m.x) - m.fa) > .34;   // 앞쪽 약 70도씩
function monGo(s, m, t, d, v) {   // 그쪽으로 가기. 꼬마박쥐는 갈지자
  const ux = (t.x - m.x) / d, uy = (t.y - m.y) / d; m.x += ux * v * DT; m.y += uy * v * DT;
  if (m.ty === 'v') { const k = Math.cos(s.time * 5 + m.id * 2.1) * v * .9 * DT; m.x -= uy * k; m.y += ux * k; }
}
function stepBalloon(s, m, v, tp, ev) {   // 타워로만 떠가서 터진다
  const d = dist(m, tp) || .01; if (d > TOWER_R + MT.o.rng) { monGo(s, m, tp, d, v); return; }
  hurtTower(s, tp, m.dmg, 1, ev); m.hp = 0; ev.push({ k: 'sx', w: 'pop', x: Math.round(m.x), y: Math.round(m.y), big: 1 });
}
function popBalloon(s, m, by, ev) {   // 먼저 터뜨리면 옆의 몬스터가 다친다
  const [r, d] = MT.o.burst; ev.push({ k: 'sx', w: 'pop', x: Math.round(m.x), y: Math.round(m.y) });
  for (const o of s.m) if (o !== m && o.tm === 1 && seen(o) && dist(o, m) <= r + MT[o.ty].r) hurtMinion(s, o, d * m.mhp / MT.o.hp, by, ev);
}
function stepMole(s, m, v, t, ev) {   // 땅속으로 와서 발밑에서 튀어나온다. true = 이번 칸 끝
  if (!m.dig) { if ((m.upT -= DT) > 0) return false; m.dig = 1; return true; }
  const d = dist(m, t) || .01, near = t.ty || t.sk ? 26 : TOWER_R + 24;
  if (d > near) { monGo(s, m, t, d, v); return true; }
  s.zn.push({ id: s.nid++, o: 1, k: 'quake', x: m.x, y: m.y, dx: 0, dy: 1, el: m.el || '', mon: 1, src: m.id, r: 60, t: .6, t0: .6, dmg: m.dmg * 1.5, mole: 1 }); m.wind = .6; return true;
}

// ---------- 아레나 1:1 + 넉백 (시안 14, C3·M2) ----------
// 둥근 경기장 반지름 11칸(440), 바깥 벽 13칸(520). 3판 2선승. 레벨·경험치 없음 → 라운드 사이 스탯 점수 (ARENA_ST)
// 위험 지대 = 용암: 안전한 땅 밖에 있는 동안 초당 체력 10%. 라운드 15초 뒤부터 땅이 초당 6씩 줄어 5칸(200)까지
// 사용자: 스킬로 쓰러뜨리는 게 기본, 용암은 거들기 → 스킬 피해 100%, 아레나 체력 2배
let ARENA_R0, ARENA_OUT, ARENA_MIN, ARENA_SHRINK_T, ARENA_SHRINK_V, ARENA_LAVA, ARENA_CLOSE_T, ARENA_CLOSE_V, ARENA_CLOSE_K, ARENA_HPK, ARENA_WINS, ARENA_HOLD, ARENA_SPAWN;   // 아레나는 레벨업 없음 (시안 21, v42)
// ---- 아레나 라운드 사이 스탯 점수 (시안 21 → v42, 2026-12-16 사용자 결정). 수치는 config.js 설정 표 arena.st 한곳 (v43) ----
// PTS 판마다 두 사람 같은 점수 (남으면 다음 판에) · MAX 한 칸 최대 · FIRST 스탯 판이 처음 열리는 라운드 (2 = 1라운드 끝난 뒤) · TIME 판 시간(초) · CAM 쓰러뜨림 카메라(초)
// KB 밀기 +10%/점 · STG 휘청 +0.05초/점 · RNG 범위 +6%/점 · PW 세기 +10%/점 · CD 쿨 -5%/점 · AURA 오라 세기 (기본값의) +20%/점 (힘 오라 10% → 점수마다 +2%p)
let ARENA_ST;
// 칸 [0 밀기, 1 휘청, 2 범위, 3 세기, 4 쿨]: 미는 공격 스킬 = 밀기·휘청·범위, 오라 = 세기, 그 밖(밀지 않는 스킬) = 세기·쿨. 몸 줄·스킬 바꾸기는 없음
function stCells(id) { const D = SK[id]; return !D ? [] : D.cat === 'aura' ? [3] : KB[id] ? [0, 1, 2] : [3, 4]; }
const ptOf = (sl, j) => (sl && sl.pt && sl.pt[j]) || 0;
const slotOf = (p, id) => (p && p.sk ? p.sk.find(x => x.id === id) : null) || null;
const rgK = sl => 1 + ARENA_ST.RNG * ptOf(sl, 2);
const pwK = (p, id) => 1 + ARENA_ST.PW * ptOf(slotOf(p, id), 3);
// 밀지 않는 스킬의 "세기"가 키우는 것: dist 거리 · amt 보호막 흡수 · life 소환 시간 · t 효과 시간 · heal 되감기 회복 · push 밀어내기 · inv 무적 시간 · d 피해 · aura 오라 효과
const PWT = {};
function pwType(id) {
  if (PWT[id]) return PWT[id];
  const D = SK[id] || {}, k = D.kind;
  return (PWT[id] = k === 'aura' ? 'aura' : (k === 'tele' || k === 'blink') ? 'dist' : k === 'barrier' ? 'amt' : (k === 'turret' || k === 'summon' || k === 'dummy' || k === 'hawk') ? 'life'
    : k === 'rewind' ? 'heal' : (k === 'shout' || id === 'magma') ? 'push' : (k === 'dash' && D.inv) ? 'inv' : (D.t && k !== 'dash') ? 't' : 'd');
}
// 넉백 (시안 16, v39 사용자 결정): 준비 시간 비례. 공격 스킬 = 40 × (1 + 준비 초 × 6) ÷ 맞히는 횟수 × 배수 2 (1칸 = 40). 아레나에서만
// 묶기·끌기·자리 바꾸기 같은 스킬과 소환·이동은 밀지 않는다. 밀쳐내기 함성은 원래 거리(180) × 배수, 마그마는 닿는 동안 계속 민다
let KB_MUL, KB_BASE, KB_W, STAG_T, MAGMA_PUSH, KB_SHIELD, KB_FRZ;   // STAG_T: 맞고 밀리면 휘청 (걷기·스킬 못 함)
const NOKB = ['shout', 'hook', 'leap', 'chain', 'drain', 'swap', 'silence', 'freeze', 'gravity', 'magma', 'twist', 'rain'];
const KB = {};
function buildKB() {   // 설정이 바뀌면 다시 만든다 (useCfg)
  for (const id in KB) delete KB[id];
  for (const id in SK) {
    const D = SK[id]; if (D.cat !== 'atk' || !D.d || NOKB.includes(id)) continue;
    const w = D.wind || D.delay || 0.1, n = D.cnt > 1 ? D.cnt : D.pulse || (D.ret ? 2 : 1);
    KB[id] = KB_BASE * (1 + w * KB_W) / n * KB_MUL;
  }
}
function knock(s, t, k, dv, sl) {   // sl: 때린 칸 (아레나 스탯 점수: 밀기·휘청)
  if (!ARENA || !k || !t || t.hp <= 0 || t.inv > 0 || ghostInv(t)) return;
  const l = Math.hypot(dv[0], dv[1]); if (!l) return;
  if (t.shield > 0) k *= KB_SHIELD;                                 // 방패 막기 중에는 덜 밀린다
  if (t.frz > 0) k *= KB_FRZ;                                    // 얼음 감옥: 언 동안 더 멀리 밀린다
  k *= 1 + ARENA_ST.KB * ptOf(sl, 0);                          // 밀기 점수
  const v = k / 0.2; t.kx = t.kxS = dv[0] / l * v; t.ky = dv[1] / l * v; t.kt = t.kT = 0.2;   // kxS·kT: 넉백 감쇠용 (다른 기술이 kx를 바꾸면 감쇠 안 함)
  if (t.lock !== undefined) t.lock = Math.max(t.lock || 0, STAG_T + ARENA_ST.STG * ptOf(sl, 1));   // 영웅만 휘청 (+ 휘청 점수)
}
const arenaSpawn = i => ({ x: W / 2 + (i ? ARENA_SPAWN : -ARENA_SPAWN), y: H / 2 });
function arenaReset(s) {
  s.rt = 0; s.safe = ARENA_R0; s.hold = ARENA_HOLD; s.pr = []; s.zn = []; s.m = []; s.cq = []; s.cpr = []; s.tt = []; s.gf = []; s.fo = []; s.sq = []; s.cg = [];
  s.p.forEach(p => { for (const sl of p.sk) sl.ch = 2; });
  s.p.forEach((p, i) => Object.assign(p, arenaSpawn(i), { hp: p.mhp, kt: 0, kx: 0, ky: 0, burn: 0, stun: 0, slow: 0, dashT: 0, lock: 0, sil: 0, frz: 0, ghost: 0, lnk: 0, lnkT: 0, spin: 0, spinT: 0, rw: null, pend: null, hold: 0, ctr: 0, root: 0, shd: 0, fo: null, fx: i ? -1 : 1, fy: 0, hzA: 0, lvS: 0 }));
}
function stepArena(s, ev) {
  if (s.over) return;
  if (s.hold > 0) { s.hold -= DT; s.p.forEach((p, i) => Object.assign(p, arenaSpawn(i), { kt: 0 })); s.pr = []; s.zn = []; s.cq = []; s.cpr = []; s.tt = []; s.gf = []; s.fo = []; s.sq = []; s.cg = []; return; }   // 라운드 시작 전 2초: 제자리
  s.rt += DT;
  if (s.rt > ARENA_SHRINK_T) s.safe = Math.max(ARENA_MIN, ARENA_R0 - (s.rt - ARENA_SHRINK_T) * ARENA_SHRINK_V);
  let lavaK = ARENA_LAVA;
  if (s.rt > ARENA_CLOSE_T) {   // 긴 라운드: 남은 땅까지 용암이 차오르고, 다 덮이면 점점 뜨거워져 반드시 끝난다
    const left = ARENA_MIN - (s.rt - ARENA_CLOSE_T) * ARENA_CLOSE_V;
    s.safe = Math.max(0, Math.min(s.safe, left));
    if (left < 0) lavaK *= 1 - left / ARENA_CLOSE_V * ARENA_CLOSE_K;
  }
  for (let i = 0; i < 2; i++) {
    const p = s.p[i]; if (p.hp <= 0 || ghostInv(p)) continue;
    if (Math.hypot(p.x - W / 2, p.y - H / 2) <= s.safe) continue;
    const dm = p.mhp * lavaK * DT; p.hp -= dm; holdHp(p); p.calm = 0; p.hzA += dm; p.lvS += dm;   // 용암
    if (p.hzA >= 3) { ev.push({ k: 'atk', b: i, d: Math.round(p.hzA), e: 0, el: 0, burn: 1 }); p.hzA = 0; }
  }
}
function arenaRoundEnd(s, d0, d1, ev) {
  const w = d0 && d1 ? -1 : d0 ? 1 : 0; if (w >= 0) s.rw[w]++;
  const lp = s.p[w === 0 ? 1 : 0]; (s.log = s.log || []).push({ t: Math.round(s.rt), w, lava: Math.hypot(lp.x - W / 2, lp.y - H / 2) > s.safe ? 1 : 0, part: lp.lvS / lp.mhp });   // 봇 시험용 기록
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
function cleanSwap(p, l) {
  const seen = new Set(p.usd);
  return Array.from({ length: LOAD_N }, (_, k) => { const id = Array.isArray(l) ? l[k] : null; if (!SK2.includes(id) || seen.has(id) || isAura(id) !== k >= PRESS_N) return null; seen.add(id); return id; });
}
// 빈칸을 안 쓴 스킬로 채운다 (공격 3 · 소환 1 · 이동·방어 2 · 오라 2에 가깝게)
function fillLoad(p, l) {
  const out = cleanSwap(p, l), no = new Set(p.usd.concat(out.filter(Boolean))), n = c => out.filter(id => id && SK[id].cat === c).length;
  const take = f => { const id = shuffle(SK2.filter(x => !no.has(x) && f(x)))[0]; if (id) no.add(id); return id || null; };
  for (let k = 0; k < LOAD_N; k++) if (!out[k]) {
    const c = k >= PRESS_N ? 'aura' : n('atk') < 3 ? 'atk' : n('sum') < 1 ? 'sum' : 'move';
    out[k] = take(x => SK[x].cat === c) || take(x => isAura(x) === k >= PRESS_N);
  }
  return out;
}
function swapDone(s, ev) {   // 시간이 끝났거나 둘 다 준비: 못 고른 칸을 채우고, 쓴 점수를 모두 돌려준다
  s.p.forEach(p => { p.spt += p.sk.reduce((v, x) => v + x.pt.reduce((a, b) => a + b, 0), 0); setLoadout(p, fillLoad(p, p.nx)); p.nx = null; });
  arenaStat(s, ev);
}
function arenaStat(s, ev) {
  s.gp = 0; s.gt = 0; s.p.forEach(p => { p.rdy = 0; });
  if (s.rd < ARENA_ST.FIRST || ARENA_ST.PTS <= 0) return;
  s.gp = 2; s.gt = ARENA_ST.TIME;
  s.p.forEach(p => { p.spt += ARENA_ST.PTS; p.rdy = 0; p.st0 = { spt: p.spt, pt: p.sk.map(x => x.pt.slice()), so: p.so.slice() }; });   // st0: 판을 연 때 (처음으로·[−] 한계)
  ev.push({ k: 'gp' });
}
function stepGap(s, ev) {
  s.gt -= DT;
  if (s.gp === 1) { if (s.gt <= 0) arenaNext(s, ev); return; }
  if (s.gt > 0 && !(s.p[0].rdy && s.p[1].rdy)) return;
  if (s.gp === 3) { swapDone(s, ev); return; }
  // 판 닫기: 남은 점수는 다음 판으로. 속성을 안 골랐으면 아무거나 하나
  s.p.forEach((p, i) => { if (!p.so.length) { p.so = [pickOf(ELS)]; p.el = bodyEl(p); } if (!p.st0 || !p.st0.so.length) ev.push({ k: 'so', b: i, el: ELS.indexOf(p.so[0]) }); p.st0 = null; });
  s.gp = 0; s.gt = 0; ev.push({ k: 'gpx' });
}
// 스탯 판에서 하는 일 (방장이 판정. 손님은 'st' 메시지로 보낸다). a = ['+', 칸, j] · ['-', 칸, j] · ['e', 속성 번호] · ['auto'] · ['undo'] · ['go']
function statAct(s, i, a) {
  const p = s && s.p[i]; if (!p || p.rdy || !Array.isArray(a)) return false;
  if (s.gp === 3) {   // 스킬 바꾸기 판: ['load', 8칸(빈칸은 null)] · ['go']
    if (a[0] === 'load') { p.nx = cleanSwap(p, a[1]); return true; }
    if (a[0] === 'go') { p.nx = fillLoad(p, p.nx); p.rdy = 1; return true; }
    return false;
  }
  if (s.gp !== 2) return false;
  const S = ARENA_ST, o = p.st0 || { spt: p.spt, pt: [], so: [] };
  if (a[0] === '+' || a[0] === '-') {
    const k = a[1] | 0, j = a[2] | 0, sl = p.sk[k]; if (!sl || !stCells(sl.id).includes(j)) return false;
    if (a[0] === '+') { if (p.spt <= 0 || sl.pt[j] >= S.MAX) return false; sl.pt[j]++; p.spt--; }
    else { if (sl.pt[j] <= ((o.pt[k] && o.pt[k][j]) || 0)) return false; sl.pt[j]--; p.spt++; }   // 이번 판에 찍은 것만 뺄 수 있다
    return true;
  }
  if (a[0] === 'e') { const el = ELS[a[1]]; if (!el || o.so.length) return false; p.so = [el]; p.el = bodyEl(p); return true; }   // 속성은 처음 판에서 하나
  if (a[0] === 'undo' || a[0] === 'auto') {
    p.sk.forEach((sl, k) => { if (o.pt[k]) sl.pt = o.pt[k].slice(); }); p.spt = o.spt;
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
  for (let n = 0; n < 99 && p.spt > 0; n++) {
    let any = false;
    for (const [k, j] of W) { if (p.spt <= 0) break; const sl = p.sk[k]; if (sl.pt[j] < ARENA_ST.MAX) { sl.pt[j]++; p.spt--; any = true; } }
    if (!any) break;
  }
}
const r1 = v => Math.round(v * 10) / 10, r2 = v => +(+v || 0).toFixed(2);
// 보내기용으로 줄이기. 몸 속성(el)은 소켓(so)으로 받는 쪽이 다시 계산한다
function pack(p) {
  return [r1(p.x), r1(p.y), +p.fx.toFixed(3), +p.fy.toFixed(3), r1(p.hp), +p.dashT.toFixed(3), +p.dx.toFixed(3), +p.dy.toFixed(3), p.dv, p.seq, p.lv, p.exp, p.mhp,
    p.sk.map(x => [SKI.indexOf(x.id), x.lv, r2(x.cd), x.pw, x.ef, x.ch, x.pt]),
    [p.slow, p.slowK, p.stun, p.shield, p.burn, p.kt, p.lock, p.inv || 0, p.pf || 0].map(r2),
    [p.pk.q.length, p.pk.of, p.pk.rr], p.mv,
    [r1(p.mp), p.mmp, p.so.map(e => ELS.indexOf(e)), r1(p.bar), r2(p.barT), r2(p.sprint || 0), r2(p.teleT), r2(p.tdx || 0), r2(p.tdy || 0), p.tp || 0, r2(p.psn || 0), r2(p.crs || 0), r2(p.hide || 0), r2(p.refl || 0),
     r2(p.sil || 0), r2(p.frz || 0), r2(p.ghost || 0), p.rw ? [r1(p.rw.x), r1(p.rw.y), r2(p.rw.t)] : 0, p.spt || 0, p.rdy || 0,
     r2(p.fear || 0), r2(p.anti || 0), r2(p.emp || 0), r2(p.lnk || 0), r2(p.lnkT || 0), p.spin || 0, r2(p.curse || 0), CLS.indexOf(p.cls || ''), (p.bs || []).map(b => [SKI.indexOf(b.id), r2(b.cd)]), (p.au || []).map(a => [SKI.indexOf(a.id), a.lv, r2(a.u)]), (p.usd || []).map(id => SKI.indexOf(id)), p.nx ? p.nx.map(id => SKI.indexOf(id)) : 0, r2(p.hold || 0), r2(p.ctr || 0), r2(p.root || 0), r2(p.shd || 0)]];
}
function unpack(a) {
  const st = a[14], v = a[17];
  const o = { x: a[0], y: a[1], fx: a[2], fy: a[3], hp: a[4], dashT: a[5], dx: a[6], dy: a[7], dv: a[8], seq: a[9], lv: a[10], exp: a[11], mhp: a[12],
    sk: a[13].map(k => ({ id: SKI[k[0]], lv: k[1], cd: k[2], pw: k[3], ef: k[4], ch: k[5], pt: Array.isArray(k[6]) ? k[6].slice() : [0, 0, 0, 0, 0] })),
    slow: st[0], slowK: st[1], stun: st[2], shield: st[3], burn: st[4], kt: st[5], lock: st[6], inv: st[7], pf: st[8],
    pk: { n: a[15][0], of: a[15][1], rr: a[15][2] }, mv: a[16] || '',
    mp: v[0], mmp: v[1], so: v[2].map(k => ELS[k]), bar: v[3], barT: v[4], sprint: v[5], teleT: v[6], tdx: v[7], tdy: v[8], tp: v[9], psn: v[10], crs: v[11], hide: v[12], refl: v[13], sil: v[14], frz: v[15], ghost: v[16], rw: v[17] ? { x: v[17][0], y: v[17][1], t: v[17][2] } : null, pend: null, spt: v[18] || 0, rdy: v[19] || 0,
    fear: v[20] || 0, anti: v[21] || 0, emp: v[22] || 0, lnk: v[23] || 0, lnkT: v[24] || 0, spin: v[25] || 0, curse: v[26] || 0, cls: CLS[v[27]] || '', bs: (v[28] || []).map(b => ({ id: SKI[b[0]], cd: b[1] })), au: (v[29] || []).map(a => ({ id: SKI[a[0]], lv: a[1], u: a[2] })), usd: (v[30] || []).map(k => SKI[k]), nx: v[31] ? v[31].map(k => SKI[k] || null) : null, hold: v[32] || 0, ctr: v[33] || 0, root: v[34] || 0, shd: v[35] || 0 };
  o.el = bodyEl(o);
  return o;
}
const pkCount = p => p.pk.q ? p.pk.q.length : p.pk.n;

// ---------- 설정 표 읽기 (config.js CFG) ----------
// 불러올 때 한 번, 그리고 cfgSet(바꿀 것) 뒤에 다시. 설정 페이지·방장 설정은 cfgSet으로 넣는다 (판 시작 전에)
function useCfg() {
  const h = CF.hero, l = CF.level, t = CF.tower, w = CF.wave, c = CF.camp, k = CF.kb, a = CF.arena, e = CF.el;
  MAPS = CF.map.size; START_X = CF.map.start; WAVE_START = CF.map.waveStart;
  SPEED = h.speed; R = h.r; BASE_HP = h.hp; HP_PER_LV = h.hpLv; MP_MAX = h.mp; MP_REG = h.mpReg;
  ATK_CD = h.atkCd; ATK_DMG = h.atkDmg; ATK_RNG = h.atkRng; ATK0 = h.atk0;
  VS_MINION = h.vsMinion; VS_TOWER = h.vsTower; MINION_VS_P = h.minionVsP;
  CALM_T = h.calmT; CALM_HEAL = h.calmHeal; HIDE_SPD = h.hideSpd; PERF_T = h.perfT; PF_T = h.pfT; PF_K = h.pfK;
  START_N = l.start; MAX_LV = l.max; EXP_A = l.expA; EXP_B = l.expB; CARD_N = l.cards; PICK_MAX = l.pickMax; REROLLS = l.rerolls; SK_MAX = l.skMax;
  LV_PW = l.pw; LV_EFCD = l.efCd; LV_EFMP = l.efMana; LV_AURA = l.aura; HP_CARD = l.hpCard; SO_LV = l.soLv; EXP_SHARE = l.share;
  TW_X = t.x; TW_PVP = t.pvp; TOWER_RANGE = t.range; TOWER_CD = t.cd; TOWER_R = t.r; WAVE_TOWER_HP = t.waveHp; WAVE_TOWER_DMG = t.waveDmg;
  TW_HERO = t.vsHero; TW_MINION = t.vsMinion; TW_ESCORT = t.escort; TW_NOESC = t.noEscort;
  MT = CF.mon; LANE_K = CF.lane.grow;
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

// node에서 불러 쓸 때 (봇 시뮬레이션)
if (typeof module !== 'undefined') module.exports = { packBo, unpackBo, foes, foeOf, bossOf, bossBot, bossIn, SKI, ZK, r2, botSpin, CFG: CF, cfgSet, useCfg, stepProj, packSx, unpackSx, KB_MUL, SKC, setMap, MAPS, mkTowers, frontTower, CAMPS, GATES, GATE_N, LANE_T, LANE_B, randLoad, cleanLoad, loadN, PRESS_N, isAura, aurasOf, SOD, soN, SO_LV, newState, stepMove, useSkill, useBase, stepWorld, pack, unpack, SK, ELS, DT, dist, towerPos, TOWER_X, H, W, pickOf, EXP_NEED, threatDir, rollSlot, WAVE_N, MT, SK2, LOAD_N, manaOf, SKILL_CARDS: SKC, TAB_CAT: SKT, ARENA_R0, KB, ARENA_ST, fillLoad, offerNew, FK, wallPush, flies, seen, shadowAt, spawnMonsters, statAct, statAuto, stCells, pwType, ELN };
