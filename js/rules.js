// 게임 규칙 (판정): 화면과 분리. 방장만 판정하고, 손님은 이동만 미리 계산한다.
// 브라우저와 node(봇 시뮬레이션 tools/sim.js) 양쪽에서 쓴다. window·document를 쓰지 않는다.
// ---------- 공통 규칙 (판정 코드: 화면과 분리. 방장만 판정하고, 손님은 이동만 미리 계산한다) ----------
const W = 2000, H = 800, LANE_T = 80, LANE_B = 720;   // 넓은 한 길: 예전 1400×520(걸을 수 있는 폭 300) → 2000×800(폭 640)
const DT = 1 / 30, SPEED = 260, R = 20;
const AUTO_V = 560, AUTO_R = 8;                    // 마법사가 상대 영웅에게 쏘는 자동 공격 탄 (옆으로 걸으면 빗나간다)
const ATK_CD = 0.8, ATK_DMG = 4, BASE_HP = 100, HP_PER_LV = 25, MAX_LV = 18;
const VS_MINION = 2.5, VS_TOWER = 3, MINION_VS_P = 0.4;              // 플레이어가 미니언·타워에 주는 피해 배수 (시험값)
const GAME_T = 600, FIRST_WAVE = 15, WAVE_T = 30;
const TOWER_X = [90, W - 90], TOWER_HP = 1200, TOWER_RANGE = 230, TOWER_CD = 1, TOWER_R = 34;
// 대전 타워: 팀마다 바깥 타워 → 안쪽 타워 → 본진 순서로만 부술 수 있다 [x, 체력, 종류]. 본진이 부서지면 진다. 웨이브는 가운데 타워 하나
const WAVE_TOWER_HP = 3000, WAVE_TOWER_DMG = 40;   // 웨이브 가운데 타워: 사방에서 오니 예전(1200, 한 방 25)보다 튼튼하게 (봇 시험 24판 중 10판 승, 예전 맵 8판)
const TW_PVP = [[440, 800, 'o'], [250, 900, 'i'], [90, 1100, 'n']];
function mkTowers(mode) {
  if (mode === 'wave') return [{ tm: 0, x: W / 2, y: H / 2, hp: WAVE_TOWER_HP, mhp: WAVE_TOWER_HP, cd: 0, k: 'n' }];   // 사방에서 오니 예전(1200)보다 튼튼하게
  const out = [];
  for (let tm = 0; tm < 2; tm++) for (const [x, hp, k] of TW_PVP) out.push({ tm, x: tm ? W - x : x, y: H / 2, hp, mhp: hp, cd: 0, k });
  return out;
}
const frontTower = (s, tm) => s.t.find(t => t.tm === tm && t.hp > 0) || null;
// 숲 캠프 (중립 몬스터, tm 2): 잡은 영웅이 경험치를 받는다. 다 잡으면 다시 나온다 [x, y, 종류, 마리 수, 다시 나오는 초]
const CAMPS = {
  pvp: [[720, 180, 'j', 2, 60], [1280, 180, 'j', 2, 60], [720, 620, 'j', 2, 60], [1280, 620, 'j', 2, 60], [1000, 165, 'K', 1, 90]],
  wave: [[560, 210, 'j', 2, 60], [1440, 210, 'j', 2, 60], [560, 590, 'j', 2, 60], [1440, 590, 'j', 2, 60]]
};
const CAMP_FIRST = 20, CAMP_LEASH = 320;   // 처음 나오는 시간, 캠프에서 이만큼 멀어지면 쫓기를 멈추고 돌아간다
// 혼자 웨이브 몬스터 문: 동, 서, 북, 남
const GATES = [[W + 40, H / 2], [-40, H / 2], [W / 2, LANE_T - 50], [W / 2, LANE_B + 50]], GATE_N = ['동', '서', '북', '남'];
const MT = {                                       // 미니언 종류 (시험값)
  m: { hp: 45, dmg: 5, rng: 42, cd: 1, spd: 95, r: 12, exp: 20 },
  r: { hp: 30, dmg: 6, rng: 150, cd: 1.3, spd: 95, r: 11, exp: 18 },
  b: { hp: 120, dmg: 12, rng: 52, cd: 1.4, spd: 80, r: 17, exp: 50 },
  // 혼자 웨이브 몬스터 (시험값). sp = 특수 공격 간격, aggro = 플레이어를 쫓기 시작하는 거리
  z: { hp: 40, dmg: 5, rng: 40, cd: 1.1, spd: 90, r: 13, exp: 7 },                       // 근접 졸개
  a: { hp: 28, dmg: 6, rng: 270, cd: 1.7, spd: 85, r: 12, exp: 7, aggro: 300 },          // 궁수: 피할 수 있는 탄
  c: { hp: 60, dmg: 8, rng: 40, cd: 1.2, spd: 100, r: 15, exp: 11, sp: 4.5 },            // 돌격병: 바닥 예고 뒤 돌진
  e: { hp: 300, dmg: 10, rng: 50, cd: 1.3, spd: 80, r: 21, exp: 60, sp: 4, aggro: 320 }, // 정예: 내려찍기
  B: { hp: 1000, dmg: 14, rng: 60, cd: 1.5, spd: 72, r: 32, exp: 200, sp: 3.2, aggro: 600 }, // 보스: 내려찍기 + 긴 충격파
  j: { hp: 110, dmg: 6, rng: 40, cd: 1.2, spd: 120, r: 15, exp: 22 },                    // 숲 캠프: 젤리
  K: { hp: 900, dmg: 14, rng: 55, cd: 1.5, spd: 110, r: 30, exp: 150 },                  // 숲 캠프: 두꺼비 왕 (대전 위쪽 보스 캠프)
  T: { hp: 40, dmg: 4, rng: 450, cd: 1, spd: 0, r: 16, exp: 0 },                          // 소환: 마력 포탑
  S: { hp: 30, dmg: 3, rng: 40, cd: 1, spd: 150, r: 12, exp: 0 },                          // 소환: 해골 병사
  P: { hp: 25, dmg: 4, rng: 400, cd: 1.2, spd: 140, r: 12, exp: 0 },                       // 소환: 정령 궁수
  G: { hp: 90, dmg: 5, rng: 40, cd: 1.4, spd: 90, r: 18, exp: 0 },                        // 소환: 바위 골렘
  H: { hp: 20, dmg: 0, rng: 0, cd: 1, spd: 210, r: 10, exp: 0, heal: 1 },                // 소환: 수호 정령 (싸우지 않고 주인을 고침)
  W: { hp: 15, dmg: 3, rng: 36, cd: 0.8, spd: 200, r: 11, exp: 0 }                        // 소환: 정령 궁수
};
const WAVE_HP2 = 0.7;   // 새 스킬 체계(마나)는 몬스터 체력 70%
const WAVE_N = 20, WAVE_GAP = 6, WAVE_MAX = 36, WAVE_FIRST = 5;   // 다 잡으면 6초 뒤, 아니면 36초마다 다음 웨이브
const EXP_NEED = lv => 30 + 12 * lv;              // lv → lv+1에 필요한 경험치 (Lv3 약 1분, Lv8 약 3분, Lv10 약 4분 목표)
const lvScale = lv => 1 + (lv - 1) * HP_PER_LV / BASE_HP;
const PREFIX = 'sfa6-';                            // 버전이 다른 화면끼리는 서로 못 찾게 한다

// 속성: 첫 버전은 5원소 순환만 쓴다
const ELS = ['fire', 'ice', 'earth', 'thunder', 'wind', 'poison', 'light', 'dark'];
const EL5 = ELS.slice(0, 5);                       // 예전 방식(직업) 대전은 5원소만
const ELN = { fire: '불', ice: '얼음', earth: '대지', thunder: '번개', wind: '바람', poison: '독', light: '빛', dark: '어둠' };
const ELP = { fire: '화상 3초 → 4초', ice: '둔화 40% → 50%', earth: '받는 피해 -8%', thunder: '연쇄 2명 → 3명', wind: '이동 속도 +8%' };
const ELST = { fire: '맞으면 화상', ice: '맞으면 둔화', earth: '맞으면 잠깐 기절', thunder: '옆 적에게 연쇄', wind: '맞으면 밀려남' };
const BEATS = { fire: 'ice', ice: 'earth', earth: 'thunder', thunder: 'wind', wind: 'fire' };
function elMult(a, d) { if (!a || !d) return 1; if ((a === 'light' && d === 'dark') || (a === 'dark' && d === 'light')) return 1.3; if (BEATS[a] === d) return 1.3; if (BEATS[d] === a) return 0.75; return a === d ? 0.85 : 1; }

// 속성 소켓 (새 체계): Lv5·10·15에 하나씩. 넣은 속성의 효과가 모든 공격에 실린다. 숫자는 [1개, 2개, 3개]
const SO_LV = [5, 10, 15];
const USE_DODGE = 0, USE_ULT = 0;   // 새 체계: 회피·궁극기는 나중에 다시 켠다 (지금은 꺼 둠)
const SOX = {
  fire: { t: [3, 4, 4], d: [2, 3, 4] }, ice: { k: [0.2, 0.35, 0.5], t: [1, 1.5, 2] }, thunder: { c: [0.25, 0.4, 0.55], n: [1, 2, 3], d: [4, 4, 6] },
  wind: { push: [20, 30, 40], sp: [0.05, 0.1, 0.15] }, earth: { c: [0.15, 0.25, 0.35], t: [0.3, 0.4, 0.5] }, poison: { max: [6, 10, 15], d: [0.5, 0.7, 1] },
  light: { k: [0.05, 0.09, 0.13] }, dark: { k: [0.08, 0.14, 0.2] } };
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
// 소켓 효과를 맞은 대상에게 싣는다. i = 때린 플레이어, t = 맞은 대상(영웅·미니언·몬스터), d = 준 피해
function soFx(s, i, t, d, ev) {
  const a = s.p[i]; if (!a || !a.v2 || !a.so || !a.so.length || !t || t.hp <= 0 || t.tower !== undefined) return;
  const m = elMult(atkEl(a, t), t.el), k = m > 1.05 ? 1.5 : m < 0.8 ? 0.5 : 1, L = lvScale(a.lv); let n;
  if ((n = soN(a, 'fire'))) { t.burn = Math.max(t.burn || 0, SOX.fire.t[n - 1] * k); t.burnD = SOX.fire.d[n - 1] * L; t.burnBy = i; t.burnH = n >= 3 ? 1 : 0; }
  if ((n = soN(a, 'ice'))) {
    if (!(t.slow > 0)) { t.iceN = 0; t.slowK = 0; }
    t.slowK = Math.max(t.slowK || 0, SOX.ice.k[n - 1]); t.slow = Math.max(t.slow || 0, SOX.ice.t[n - 1] * k);
    if (n >= 3 && ++t.iceN >= 3) { t.iceN = 0; t.stun = Math.max(t.stun || 0, 0.5 * k); ev.push({ k: 'frz', x: Math.round(t.x), y: Math.round(t.y) }); }
  }
  if ((n = soN(a, 'earth')) && Math.random() < SOX.earth.c[n - 1]) { t.stun = Math.max(t.stun || 0, SOX.earth.t[n - 1] * k); ev.push({ k: 'hm', x: Math.round(t.x), y: Math.round(t.y), el: 2 }); }
  if ((n = soN(a, 'wind'))) { const dr = dirTo(a, t), v = SOX.wind.push[n - 1] * k / 0.1; t.kx = dr[0] * v; t.ky = dr[1] * v; t.kt = 0.1; }
  if ((n = soN(a, 'poison'))) { t.psn = Math.min(SOX.poison.max[n - 1], (t.psn || 0) + 1); t.psnT = 4; t.psnD = SOX.poison.d[n - 1] * L; t.psnBy = i; }
  if ((n = soN(a, 'dark'))) { t.crs = 3 * k; t.crsK = SOX.dark.k[n - 1]; t.crsBy = i; }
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
const SK = {
  stone:  { n: '돌팔매', job: 'none', cd: 3, d: 12, kind: 'proj', v: 520, life: 0.95, r: 12, rec: 0.1, desc: '돌을 던진다' },
  swing:  { n: '휘두르기', job: 'none', cd: 3, d: 15, kind: 'arc', rng: 115, ang: 1.1, wind: 0.26, rec: 0.12, miss: 0.25, desc: '앞을 크게 벤다' },
  roll:   { n: '구르기', job: 'none', cd: 5, kind: 'dash', v: 1400, t: 0.16, desc: '짧게 굴러 피한다' },
  focus:  { n: '기 모으기', job: 'none', cd: 8, kind: 'buff', desc: '체력 5% 회복, 다음 스킬 +50%' },
  spin:   { n: '회전베기', job: 'knight', cd: 4, d: 17, kind: 'spin', rng: 120, wind: 0.33, rec: 0.18, miss: 0.35, desc: '주위를 한 바퀴 벤다' },
  charge: { n: '돌진 베기', job: 'knight', cd: 6, d: 16, kind: 'dash', v: 1250, t: 0.24, rec: 0.25, desc: '앞으로 돌진하며 벤다' },
  shield: { n: '방패 막기', job: 'knight', cd: 9, kind: 'shield', t: 1.5, desc: '1.5초 피해 -70%, 일부 반사' },
  cleave: { n: '대지 가르기', job: 'knight', cd: 6, d: 18, kind: 'line', len: 340, w: 70, delay: 0.42, rec: 0.25, miss: 0.5, rng: 340, desc: '앞으로 뻗는 충격파' },
  bolt:   { n: '마력탄', job: 'mage', cd: 1.6, d: 15, kind: 'proj', v: 560, life: 0.93, r: 12, rec: 0.08, desc: '빠른 마법 탄' },
  blink:  { n: '순간이동', job: 'mage', cd: 7, d: 14, kind: 'blink', dist: 210, rng: 60, wind: 0.3, rec: 0.12, desc: '짧게 이동, 0.3초 뒤 도착 지점 폭발' },
  orbs:   { n: '마력 구슬', job: 'mage', cd: 10, d: 8, kind: 'orbs', t: 5, desc: '구슬 2개가 돌며 탄을 막는다' },
  frost:  { n: '서리 파동', job: 'mage', cd: 7, d: 14, kind: 'nova', rng: 150, wind: 0.38, rec: 0.2, miss: 0.35, desc: '주위 적 피해와 둔화' },
  quake:  { n: '대지 붕괴', job: 'knight', cd: 40, d: 40, kind: 'ult', el: 'earth', rng: 210, wind: 0.7, rec: 0.3, miss: 0.6, desc: '주위 땅을 무너뜨려 기절' },
  meteor: { n: '유성우', job: 'mage', cd: 40, d: 14, kind: 'ult', el: 'fire', rng: 150, rec: 0.35, desc: '유성 5개를 떨어뜨린다' },
  // ---- 새 스킬 체계: 직업 없이 로비에서 8개를 고른다 (기획서 숫자). cat: atk 공격 · aura 오라 · sum 소환 · move 이동·방어 ----
  smash:   { n: '강타', cat: 'atk', mana: 15, cd: 4.5, d: 20, kind: 'arc', rng: 110, ang: 0.6, wind: 0.3, rec: 0.2, desc: '앞의 적을 세게 내리친다' },
  whirl:   { n: '회전베기', cat: 'atk', mana: 15, cd: 3.8, d: 16, kind: 'spin', rng: 120, wind: 0.33, rec: 0.18, miss: 0.35, desc: '주위를 한 바퀴 벤다 (빗나가면 빈틈)' },
  mbolt:   { n: '마력탄', cat: 'atk', mana: 10, cd: 3.2, d: 10, kind: 'shot', v: 560, rng: 520, r: 12, cnt: 1, wind: 0.15, rec: 0.08, desc: '빠른 마법 탄 하나' },
  arrows:  { n: '화살 3연발', cat: 'atk', mana: 15, cd: 4.5, d: 5, kind: 'shot', v: 600, rng: 500, r: 9, cnt: 3, gap: 0.1, wind: 0.15, rec: 0.15, desc: '화살 3발을 연달아 쏜다' },
  strike:  { n: '번개치기', cat: 'atk', mana: 20, cd: 5, d: 16, kind: 'strike', rng: 450, r: 75, wind: 0.6, rec: 0.1, desc: '먼 적 자리에 예고 뒤 번개' },
  aPow:    { n: '힘 오라', cat: 'aura', kind: 'aura', val: 0.10, desc: '주는 피해 +10%' },
  aHp:     { n: '체력 오라', cat: 'aura', kind: 'aura', val: 1, desc: '초당 체력 1 회복 (레벨 따라 늘어남)' },
  turret:  { n: '마력 포탑', cat: 'sum', mana: 25, cd: 16, d: 4, kind: 'turret', hp: 40, life: 15, rng: 450, rec: 0.15, desc: '15초 동안 가까운 적을 쏘는 포탑' },
  tele:    { n: '순간이동', cat: 'move', mana: 20, cd: 7, kind: 'tele', dist: 200, wind: 0.3, desc: '0.3초 뒤 앞으로 200 이동' },
  barrier: { n: '보호막', cat: 'move', mana: 20, cd: 10, kind: 'barrier', amt: 25, t: 3, desc: '3초 동안 피해 25 흡수' },
  rush:    { n: '돌진 베기', cat: 'atk', mana: 20, cd: 6, d: 14, kind: 'dash', v: 1220, t: 0.18, rec: 0.25, desc: '앞으로 220 돌진하며 벤다' },
  hammer:  { n: '망치 내려찍기', cat: 'atk', mana: 25, cd: 7, d: 22, kind: 'slam', rng: 140, wind: 0.5, rec: 0.25, miss: 0.5, stun: 0.5, desc: '주위를 내려찍어 기절 0.5초 (빗나가면 빈틈)' },
  buck:    { n: '산탄', cat: 'atk', mana: 15, cd: 5, d: 4, kind: 'shot', v: 500, rng: 300, r: 8, cnt: 5, fan: 0.5, wind: 0.15, rec: 0.15, desc: '부채꼴로 탄 5개' },
  spear:   { n: '관통 창', cat: 'atk', mana: 15, cd: 4, d: 13, kind: 'shot', v: 600, rng: 560, r: 10, cnt: 1, pierce: 1, wind: 0.2, rec: 0.1, desc: '적을 뚫고 지나가는 창' },
  aSpd:    { n: '이속 오라', cat: 'aura', kind: 'aura', val: 0.10, desc: '이동 속도 +10%' },
  aLeech:  { n: '흡혈 오라', cat: 'aura', kind: 'aura', val: 0.08, desc: '준 피해의 8% 회복' },
  skel:    { n: '해골 병사', cat: 'sum', mana: 30, cd: 20, d: 3, kind: 'summon', st: 'S', cnt: 2, hp: 30, life: 20, rec: 0.15, desc: '해골 2마리가 20초 동안 따라다니며 싸움' },
  sprite:  { n: '정령 궁수', cat: 'sum', mana: 30, cd: 20, d: 4, kind: 'summon', st: 'P', cnt: 1, hp: 25, life: 20, rec: 0.15, desc: '궁수 1마리가 20초 동안 멀리서 쏨' },
  sprint:  { n: '질주', cat: 'move', mana: 10, cd: 9, kind: 'sprint', t: 2, val: 0.4, desc: '2초 동안 이동 속도 +40%' },
  shout:   { n: '밀쳐내기 함성', cat: 'move', mana: 15, cd: 8, d: 4, kind: 'shout', rng: 160, push: 180, rec: 0.1, desc: '주위 적을 밀어내고 피해 4' },
  stab:    { n: '연속 찌르기', cat: 'atk', mana: 10, cd: 3.5, d: 5, kind: 'stab', rng: 130, ang: 0.35, cnt: 3, gap: 0.15, wind: 0.15, rec: 0.2, desc: '앞을 빠르게 3번 찌른다' },
  vamp:    { n: '흡혈 베기', cat: 'atk', mana: 20, cd: 5, d: 14, kind: 'arc', rng: 120, ang: 0.6, heal: 0.4, wind: 0.25, rec: 0.15, desc: '앞을 베고 준 피해의 40% 회복' },
  fissure: { n: '대지 가르기', cat: 'atk', mana: 20, cd: 5.5, d: 20, kind: 'line', len: 340, w: 70, delay: 0.42, rec: 0.25, miss: 0.5, rng: 340, desc: '앞으로 뻗는 충격파 (빗나가면 빈틈)' },
  boomer:  { n: '부메랑', cat: 'atk', mana: 15, cd: 5, d: 8, kind: 'shot', v: 450, rng: 400, r: 12, cnt: 1, ret: 1, wind: 0.15, rec: 0.1, desc: '날아갔다 돌아오며 두 번 맞힌다' },
  aDef:    { n: '방어 오라', cat: 'aura', kind: 'aura', val: 0.10, desc: '받는 피해 -10%' },
  aMana:   { n: '마나충전 오라', cat: 'aura', kind: 'aura', val: 0.5, desc: '마나 차는 속도 +50%' },
  aCd:     { n: '집중 오라', cat: 'aura', kind: 'aura', val: 0.10, desc: '쿨타임 -10%' },
  wolf:    { n: '늑대 무리', cat: 'sum', mana: 30, cd: 18, d: 3, kind: 'summon', st: 'W', cnt: 3, hp: 15, life: 12, rec: 0.15, desc: '늑대 3마리가 12초 동안 빠르게 물어뜯음' },
  guard:   { n: '방패 막기', cat: 'move', mana: 15, cd: 9, kind: 'shield', t: 1.5, desc: '1.5초 동안 받는 피해 -70%, 막은 피해 일부 반사' },
  hook:    { n: '갈고리', cat: 'move', mana: 25, cd: 10, d: 6, kind: 'shot', v: 650, rng: 450, r: 12, cnt: 1, pull: 1, wind: 0.15, rec: 0.15, desc: '맞힌 적을 내 앞으로 끌어온다 (피해 6)' },
  tremor:  { n: '흔들린 대지', cat: 'atk', mana: 20, cd: 7, d: 7, kind: 'tremor', rng: 150, pulse: 3, every: 0.5, wind: 0.3, rec: 0.2, desc: '내 주위 땅이 3번 흔들려 피해와 둔화' },
  drop:    { n: '유성 낙하', cat: 'atk', mana: 30, cd: 9, d: 32, kind: 'drop', rng: 450, r: 90, wind: 1.0, rec: 0.25, desc: '먼 적 자리에 1초 뒤 큰 유성이 떨어진다' },
  snipe:   { n: '저격', cat: 'atk', mana: 25, cd: 7, d: 26, kind: 'shot', v: 1100, rng: 800, r: 8, cnt: 1, wind: 0.6, rec: 0.15, desc: '0.6초 조준 뒤 아주 멀리 빠른 탄' },
  aAtk:    { n: '공속 오라', cat: 'aura', kind: 'aura', val: 0.15, desc: '기본 공격 속도 +15%' },
  aThorn:  { n: '가시 오라', cat: 'aura', kind: 'aura', val: 0.3, desc: '나를 때린 적에게 받은 피해의 30% 되돌림' },
  aRes:    { n: '저항 오라', cat: 'aura', kind: 'aura', val: 0.3, desc: '둔화·기절·화상 시간 -30%' },
  golem:   { n: '바위 골렘', cat: 'sum', mana: 35, cd: 22, d: 5, kind: 'summon', st: 'G', cnt: 1, hp: 90, life: 18, rec: 0.2, desc: '단단한 골렘이 18초 동안 앞에서 버팀' },
  ward:    { n: '수호 정령', cat: 'sum', mana: 25, cd: 18, d: 4, kind: 'summon', st: 'H', cnt: 1, hp: 20, life: 15, rec: 0.15, desc: '정령이 15초 동안 따라다니며 1초마다 체력 회복' },
  stealth: { n: '은신', cat: 'move', mana: 20, cd: 12, kind: 'stealth', t: 3, desc: '3초 동안 적이 나를 못 노림, 이동 +20% (스킬을 쓰면 풀림)' },
  mirror:  { n: '반사막', cat: 'move', mana: 20, cd: 10, kind: 'mirror', t: 2, desc: '2초 동안 날아오는 탄을 되돌려 보냄' }
};
const SK2 = ['smash', 'whirl', 'mbolt', 'arrows', 'strike', 'aPow', 'aHp', 'turret', 'tele', 'barrier',
  'rush', 'hammer', 'buck', 'spear', 'aSpd', 'aLeech', 'skel', 'sprite', 'sprint', 'shout',
  'stab', 'vamp', 'fissure', 'boomer', 'aDef', 'aMana', 'aCd', 'wolf', 'guard', 'hook',
  'tremor', 'drop', 'snipe', 'aAtk', 'aThorn', 'aRes', 'golem', 'ward', 'stealth', 'mirror'];   // 지금 고를 수 있는 스킬 (10개씩 늘려 간다)
const LOAD_N = 8, ULT_K = 8, MP_MAX = 100, MP_REG = 4, V2_ULT = 'meteor';   // 8칸, 궁극기 키 번호, 마나
// 기술을 쓰면 이만큼 제자리에 묶인다 (돌진은 돌진 시간 + 빈틈)
const lockOf = D => (D.kind === 'dash' ? D.t : 0) + (D.wind || D.delay || 0) + (D.rec || 0) + (D.cnt > 1 ? (D.cnt - 1) * (D.gap || 0) : 0);
const SKI = Object.keys(SK);
const JOB = {
  none: { n: '무직', rng: 120 },
  knight: { n: '기사', rng: 120, evo: ['swing', 'spin'], list: ['charge', 'shield', 'cleave'], ult: 'quake', hp: 25, pas: '강철 피부: 받는 피해 -8%' },
  mage: { n: '마법사', rng: 200, evo: ['focus', 'bolt'], list: ['blink', 'orbs', 'frost'], ult: 'meteor', hp: 0, pas: '마나 순환: 쿨타임 -10%' }
};
const JOBI = ['none', 'knight', 'mage'];
const ZK = ['line', 'quake', 'met', 'arc', 'spin', 'nova', 'blast', 'strike', 'slam'];   // arc·spin·nova = 근접 기술 선딜레이(바닥 예고 뒤 판정)
const ULT_LV = 8, PICK_MAX = 3, REROLLS = 2, SK_MAX = 5;
const BASE_SK = ['stone', 'swing', 'roll', 'focus'];
// 회피: 2번 쌓임, 1번 차는 데 3.2초. 0.2초 동안 150 이동, 0.25초 무적. 맞기 0.15초 전 안에 피하면 완벽 회피(다음 스킬 +30%, 1.5초)
const DG_MAX = 2, DG_CD = 3.2, DG_T = 0.2, DG_V = 150 / 0.2, DG_INV = 0.25, DG_PERF = 0.15, PF_T = 1.5, PF_K = 1.3;

function newPlayer(i, el) {
  el = ELS.includes(el) ? el : 'fire';
  return { x: i ? W - 190 : 190, y: H / 2, fx: i ? -1 : 1, fy: 0, hp: BASE_HP, mhp: BASE_HP, lv: 1, exp: 0, atk: 0.4,
    dashT: 0, dx: 0, dy: 0, dv: 0, mv: '', seq: 0, aggro: 0, calm: 0, el, job: 'none', lock: 0,
    sk: BASE_SK.map(id => ({ id, lv: 1, el, cd: 0 })), ult: null,
    slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, burnAcc: 0, kt: 0, kx: 0, ky: 0,
    dg: DG_MAX, dgT: 0, inv: 0, dgAge: 9, dgHit: 0, pf: 0, wnd: 0, castK: -1, cxl: 0,
    shield: 0, orb: 0, orbN: 0, orbD: 0, orbEl: el, orbTk: 0, focus: 0, chD: 0, chEl: el, hits: [], ox: 0, oy: 0,
    pk: { q: [], of: [], rr: REROLLS } };
}
// 새 체계 캐릭터: 직업 없음, 고른 8칸, 마나. 강화 카드로 pw(위력) 또는 ef(효율)이 오른다
function setLoadout(p, ids) {
  p.v2 = 1; p.el = ''; p.orbEl = ''; p.chEl = '';
  const ok = ids.filter(id => SK[id] && SK[id].cat).slice(0, LOAD_N), act = ok.filter(id => SK[id].cat !== 'aura');
  p.sk = act.concat(ok.filter(id => SK[id].cat === 'aura')).map(id => ({ id, lv: 1, pw: 0, ef: 0, el: '', cd: 0 }));   // 버튼 스킬이 앞칸(Q부터), 오라는 뒤
  p.so = [];
  p.mp = MP_MAX; p.mmp = MP_MAX; p.bar = 0; p.barT = 0; p.teleT = 0; p.tp = 0; p.pend = null;
}
// 봇용 무작위 8개: 공격 4, 소환 1, 오라 1, 이동·방어 2
function randLoad() {
  const by = c => shuffle(SK2.filter(id => SK[id].cat === c));
  return by('atk').slice(0, 4).concat(by('sum').slice(0, 1), by('aura').slice(0, 1), by('move').slice(0, 2));
}
// 받은 8개가 맞는지 확인 (틀리면 무작위)
function cleanLoad(l) { const a = Array.isArray(l) ? [...new Set(l.filter(id => SK2.includes(id)))] : []; return a.length === LOAD_N ? a : randLoad(); }
function newState(e0, e1, mode, load, load1) {
  const s = { tick: 0, time: 0, wave: 0, next: FIRST_WAVE, p: [newPlayer(0, e0), newPlayer(1, e1)], pr: [], zn: [], m: [], t: mkTowers(mode), nid: 1, over: false, winner: -1, why: '' };
  if (mode === 'wave') {   // 혼자 웨이브: 상대 영웅·상대 타워 없음. 내 타워를 지킨다
    s.mode = 'wave'; s.next = WAVE_FIRST; s.clr = 1; s.dead = 0; s.rsp = 0;
    const o = s.p[1]; o.hp = 0; o.x = W + 600; s.p[0].x = W / 2 + 110;
  }
  s.cp = CAMPS[mode === 'wave' ? 'wave' : 'pvp'].map(c => ({ c, t: CAMP_FIRST, ids: [] }));
  if (load) setLoadout(s.p[0], load);
  if (load1) setLoadout(s.p[1], load1);
  return s;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function dirTo(a, b) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
const towerPos = i => ({ x: TOWER_X[i], y: H / 2 });
function clampP(p) { p.x = Math.max(R + 40, Math.min(W - R - 40, p.x)); p.y = Math.max(LANE_T + R, Math.min(LANE_B - R, p.y)); }
const spd = p => SPEED * (!p.v2 && p.el === 'wind' ? 1.08 : 1) * (p.slow > 0 ? 1 - p.slowK : 1) * (p.v2 ? 1 + auraV(p, 'aSpd') + (p.sprint > 0 ? SK.sprint.val : 0) + (p.hide > 0 ? 0.2 : 0) + (soN(p, 'wind') ? SOX.wind.sp[soN(p, 'wind') - 1] : 0) : 1);
const skCd = (p, sl) => p.v2 ? SK[sl.id].cd * Math.pow(0.92, sl.ef || 0) * (1 - auraV(p, 'aCd')) : SK[sl.id].cd * (1 - 0.05 * (sl.lv - 1)) * (p.job === 'mage' ? 0.9 : 1);
const skDmg = (p, id, lv, el) => (SK[id].d || 0) * (1 + 0.18 * ((lv || 1) - 1)) * lvScale(p.lv) * (el === p.el ? 1.1 : 1);
const manaOf = (p, sl) => p.v2 && sl ? (SK[sl.id].mana || 0) * Math.pow(0.9, sl.ef || 0) : 0;
// 오라 세기: 강화 1단계마다 +20%
function auraV(p, id) { const sl = p.v2 ? p.sk.find(x => x.id === id) : null; return sl ? SK[id].val * (1 + 0.2 * (sl.lv - 1)) : 0; }
const dmg2 = (p, sl) => (SK[sl.id].d || 0) * (1 + 0.15 * (sl.pw || 0)) * lvScale(p.lv) * (1 + auraV(p, 'aPow'));
const pickOf = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

// 이동, 기술 쓰기 접수: 방장과 손님 폰(예측)이 똑같이 쓴다.
// 기술은 여기서 쿨타임·묶임(lock)을 정하고 p.used에 적어 두면, 방장의 useSkill이 피해를 준다
function stepMove(p, inp, dt) {
  if (p.teleT > 0) { p.teleT -= dt; if (p.teleT <= 0) { p.ox = p.x; p.oy = p.y; p.x += p.tdx * SK.tele.dist; p.y += p.tdy * SK.tele.dist; clampP(p); p.tp = (p.tp || 0) + 1; } }   // 순간이동 도착
  if (p.dashT > 0) {
    p.x += p.dx * p.dv * dt; p.y += p.dy * p.dv * dt; p.dashT -= dt;
  } else {
    let mx = inp.mx || 0, my = inp.my || 0; const m = Math.hypot(mx, my);
    if (m > 1) { mx /= m; my /= m; }
    const free = p.hp > 0 && !(p.stun > 0) && !(p.lock > 0);
    let dx = mx, dy = my, d = Math.hypot(dx, dy);
    if (d < 0.2) { dx = p.fx; dy = p.fy; d = Math.hypot(dx, dy) || 1; }
    dx /= d; dy /= d;
    // 회피: 준비 동작(wnd) 중이면 기술을 취소하고 쿨타임 절반을 돌려받는다. 쓴 뒤 빈틈(lock만 남음)에는 못 피한다
    const winding = p.wnd > 0;
    if (inp.dg && (USE_DODGE || !p.v2) && (p.dg || 0) >= 1 && p.hp > 0 && !(p.stun > 0) && (!(p.lock > 0) || winding)) {
      if (winding) {
        const k = p.castK, sl = k >= 0 && k < LOAD_N ? p.sk[k] : null;
        p.teleT = 0; p.pend = null;
        if (sl) sl.cd = Math.max(0, sl.cd - skCd(p, sl) / 2); else if (k === ULT_K && p.ult) p.ult.cd = Math.max(0, p.ult.cd - SK[p.ult.id].cd / 2);
        p.cxl = 1; p.wnd = 0;
      }
      if (p.dg >= DG_MAX) p.dgT = DG_CD;
      p.dg--; p.lock = 0; p.used = undefined;
      p.fx = dx; p.fy = dy; p.dx = dx; p.dy = dy; p.dashT = DG_T; p.dv = DG_V; p.mv = 'dodge'; p.inv = DG_INV; p.dgAge = 0; p.dgHit = 0;
      p.x += dx * p.dv * dt; p.y += dy * p.dv * dt; p.dashT -= dt;
      clampP(p); return;
    }
    if (!free) { mx = 0; my = 0; }
    const k = inp.sk, sl = k >= 0 && k < LOAD_N ? p.sk[k] : null, U = k === ULT_K ? p.ult : null, D = sl ? SK[sl.id] : U ? SK[U.id] : null;
    if (free && D && D.kind !== 'aura' && (sl ? sl.cd : U.cd) <= 0 && (!p.v2 || !sl || p.mp >= manaOf(p, sl))) {
      if (p.v2 && sl) p.mp -= manaOf(p, sl);
      p.used = k; p.lock = lockOf(D); p.castK = k; p.wnd = D.wind || D.delay || 0;
      if (sl) sl.cd = skCd(p, sl); else U.cd = D.cd;
      if (D.kind === 'tele') { p.fx = dx; p.fy = dy; p.tdx = dx; p.tdy = dy; p.teleT = D.wind; }
      if (D.kind === 'dash' || D.kind === 'blink') {
        p.fx = dx; p.fy = dy; p.ox = p.x; p.oy = p.y;
        if (D.kind === 'dash') { p.dx = dx; p.dy = dy; p.dashT = D.t; p.dv = D.v; p.mv = sl.id; }
        else { p.x += dx * D.dist; p.y += dy * D.dist; p.mv = 'blink'; }
      }
    } else {
      const v = spd(p); p.x += mx * v * dt; p.y += my * v * dt;
      const f = Math.hypot(mx, my); if (f > 0.2) { p.fx = mx / f; p.fy = my / f; }   // 묶여서 0이 된 입력으로 나누지 않게
    }
  }
  clampP(p);
}
// 쿨타임·묶임 시간 줄이기 (손님 폰의 예측도 같은 걸 쓴다)
function tickTimers(p, dt) {
  for (const sl of p.sk) sl.cd = Math.max(0, sl.cd - dt);
  if (p.ult) p.ult.cd = Math.max(0, p.ult.cd - dt);
  p.lock = Math.max(0, (p.lock || 0) - dt);
  if (p.v2) { p.mp = Math.min(p.mmp, p.mp + MP_REG * (1 + auraV(p, 'aMana')) * dt); p.barT = Math.max(0, p.barT - dt); if (p.barT <= 0) p.bar = 0; p.sprint = Math.max(0, (p.sprint || 0) - dt); p.hide = Math.max(0, (p.hide || 0) - dt); p.refl = Math.max(0, (p.refl || 0) - dt); }
  p.wnd = Math.max(0, (p.wnd || 0) - dt); p.inv = Math.max(0, (p.inv || 0) - dt); p.dgAge = (p.dgAge || 0) + dt; p.pf = Math.max(0, (p.pf || 0) - dt);
  if ((p.dg || 0) < DG_MAX) { p.dgT -= dt; if (p.dgT <= 0) { p.dg++; p.dgT = p.dg < DG_MAX ? DG_CD : 0; } }
}
// 범위 안의 적 (상대 영웅 + 상대 미니언)
function foesIn(s, i, x, y, r) {
  const out = [], o = s.p[1 - i];
  if (o.hp > 0 && !(s.peace && s.peace[i]) && Math.hypot(o.x - x, o.y - y) <= r + R) out.push(o);
  for (const m of s.m) if (m.tm !== i && !(m.tm === 2 && s.mode === 'wave' && i === 1) && m.hp > 0 && Math.hypot(m.x - x, m.y - y) <= r + MT[m.ty].r) out.push(m);
  return out;
}
// 자동 조준: 사거리 안 상대 영웅 → 가까운 미니언 → 보는 방향
function autoAim(s, i, rng) {
  const p = s.p[i], o = s.p[1 - i];
  if (o.hp > 0 && !(o.hide > 0) && dist(p, o) <= rng + 60 && !(s.peace && s.peace[i])) return dirTo(p, o);   // 은신한 상대는 노리지 않는다
  let best = null, bd = rng + 40;
  for (const m of s.m) if (m.tm !== i && m.hp > 0) { const d = dist(p, m); if (d < bd) { bd = d; best = m; } }
  if (best) return dirTo(p, best);
  const f = Math.hypot(p.fx, p.fy) || 1; return [p.fx / f, p.fy / f];
}

// ---- 성장: 경험치, 카드, 전직, 궁극기 ----
function gainExp(s, i, e, ev) {
  const p = s.p[i]; if (p.lv >= MAX_LV) return;
  p.exp += e;
  while (p.lv < MAX_LV && p.exp >= EXP_NEED(p.lv)) {
    p.exp -= EXP_NEED(p.lv); p.lv++; p.mhp += HP_PER_LV; p.hp += HP_PER_LV;
    ev.push({ k: 'lv', b: i, lv: p.lv });
    addPick(s, i, p.lv === 3 && p.job === 'none' && !p.v2 ? 'job' : p.v2 && SO_LV.includes(p.lv) ? 'so' : 'up', ev);
    if (p.lv >= ULT_LV) giveUlt(s, i, ev);
  }
  if (p.lv >= MAX_LV) p.exp = 0;
}
function giveUlt(s, i, ev) { const p = s.p[i]; if (p.v2 && !USE_ULT) return; if (p.ult || (p.job === 'none' && !p.v2)) return; p.ult = { id: p.v2 ? V2_ULT : JOB[p.job].ult, cd: 3 }; ev.push({ k: 'ug', b: i, id: SKI.indexOf(p.ult.id) }); }
// 카드는 최대 3장까지 쌓인다. 넘치면 가장 오래된 카드에서 아무거나 자동으로 고른다
function addPick(s, i, kind, ev) {
  const p = s.p[i], P = p.pk;
  if (P.q.length >= PICK_MAX) { ensureOffer(p); takeCard(s, i, Math.floor(Math.random() * P.of.length), ev, 1); }
  P.q.push(kind); ensureOffer(p);
}
function ensureOffer(p) { if (p.pk.q.length && !p.pk.of.length) p.pk.of = genOffer(p, p.pk.q[0]); }
const randEl = p => Math.random() < 0.5 ? p.el : pickOf(EL5);
function genOffer(p, kind) {
  if (p.v2) return kind === 'so' ? offerSo(p) : offer2(p);
  if (kind === 'job') return [['j', 'knight'], ['j', 'mage']];
  const J = JOB[p.job], have = p.sk.map(x => x.id);
  const news = p.job !== 'none' && p.sk.length < 4 ? shuffle(J.list.filter(id => !have.includes(id))).map(id => ['n', id, randEl(p)]) : [];
  if (kind === 'jsk') return news.length ? news.slice(0, 3) : [['h']];
  const ups = shuffle(p.sk.map((x, k) => x.lv < SK_MAX ? ['u', k] : null).filter(Boolean));
  const out = [];
  if (news.length) out.push(news.shift());
  const pool = shuffle(news.concat(ups));
  while (out.length < 3 && pool.length) out.push(pool.shift());
  if (out.length < 3) out.push(['h']);
  return out;
}
// 새 체계 카드: 8칸 중 하나 강화. p = 위력 +15% (오라는 효과 +20%), f = 마나 -10%·쿨타임 -8%. 서로 다른 칸 3장
function offer2(p) {
  const all = [];
  p.sk.forEach((x, k) => { if (x.lv < SK_MAX) { all.push(['p', k]); if (SK[x.id].cat !== 'aura') all.push(['f', k]); } });
  const out = [], used = new Set();
  for (const c of shuffle(all)) if (out.length < 3 && !used.has(c[1])) { out.push(c); used.add(c[1]); }
  if (out.length && out.length < 3) out.push(['h']);   // 칸이 모자라면 같은 칸 카드 대신 체력 카드
  for (const c of all) if (out.length < 3 && !out.includes(c)) out.push(c);
  return out.length ? out : [['h']];
}
// 속성 카드 3장: 8개 중 무작위, 이미 넣은 속성이 있으면 그중 1장은 꼭
function offerSo(p) {
  const out = [], have = [...new Set(p.so)];
  if (have.length) out.push(pickOf(have));
  for (const e of shuffle(ELS.slice())) if (out.length < 3 && !out.includes(e)) out.push(e);
  return shuffle(out).map(e => ['e', e]);
}
function takeCard(s, i, k, ev, auto) {
  const p = s.p[i], P = p.pk, c = P.of[k]; if (!c) return;
  P.q.shift(); P.of = [];
  applyCard(s, i, c, ev, auto); ensureOffer(p);
}
function applyCard(s, i, c, ev, auto) {
  const p = s.p[i]; let n = '';
  if (c[0] === 'j') {
    const J = JOB[c[1]]; if (p.job !== 'none') return;
    const base = p.sk.find(x => x.id === J.evo[0]) || { lv: 1, el: p.el };
    p.job = c[1]; p.sk = [{ id: J.evo[1], lv: base.lv, el: base.el, cd: 0 }];
    p.mhp += J.hp; p.hp += J.hp; p.focus = 0;
    p.pk.q.unshift('jsk');                            // 전직하면 직업 스킬 1개를 바로 고른다
    ev.push({ k: 'job', b: i, j: JOBI.indexOf(p.job) });
    if (p.lv >= ULT_LV) giveUlt(s, i, ev);
    n = J.n + '로 전직';
  } else if (c[0] === 'n') {
    if (p.sk.length < 4 && !p.sk.some(x => x.id === c[1])) p.sk.push({ id: c[1], lv: 1, el: c[2], cd: 0 });
    n = SK[c[1]].n + ' (' + ELN[c[2]] + ')';
  } else if (c[0] === 'p' || c[0] === 'f') {
    const sl = p.sk[c[1]]; if (sl && sl.lv < SK_MAX) { sl.lv++; if (c[0] === 'p') sl.pw++; else sl.ef++; n = SK[sl.id].n + ' Lv' + sl.lv + (c[0] === 'p' ? ' (위력)' : ' (효율)'); }
  } else if (c[0] === 'e') {
    p.so.push(c[1]); p.el = bodyEl(p); n = ELN[c[1]] + ' 속성 (' + soN(p, c[1]) + '개)';
    ev.push({ k: 'so', b: i, el: ELS.indexOf(c[1]) });
  } else if (c[0] === 'u') {
    const sl = p.sk[c[1]]; if (sl) { sl.lv = Math.min(SK_MAX, sl.lv + 1); n = SK[sl.id].n + ' Lv' + sl.lv; }
  } else { p.mhp += 30; p.hp += 30; n = '최대 체력 +30'; }
  ev.push({ k: 'pk', b: i, n, auto: auto ? 1 : 0 });
}

// ---- 피해와 상태이상 ----
function evade(s, j, ev) {
  const t = s.p[j]; if (!(t.inv > 0)) return false;
  if (!t.dgHit) { t.dgHit = 1; const perf = t.dgAge <= DG_PERF + 1e-6; if (perf) t.pf = PF_T; ev.push({ k: 'dg', b: j, pf: perf ? 1 : 0 }); }
  return true;
}
function hurtPlayer(s, i, d, ev, e, el, shDone) {
  if (evade(s, i, ev)) return;
  const P = s.p[i];
  if (P.v2) { d *= 1 - auraV(P, 'aDef'); if (P.shield > 0 && !shDone) { d *= 0.3; ev.push({ k: 'blk', b: i }); } }
  if (P.v2 && soN(P, 'earth') >= 3) d *= 0.92;
  if (P.crs > 0) d *= 1 + P.crsK;
  if (P.bar > 0) { const a = Math.min(P.bar, d); P.bar -= a; d -= a; if (d <= 0.01) { ev.push({ k: 'blk', b: i, sh: 1 }); return; } }
  s.p[i].hp -= d; s.p[i].calm = 0; ev.push({ k: 'atk', b: i, d: Math.max(1, Math.round(d)), e: e || 0, el: el ? ELS.indexOf(el) : -1 }); }
// 미니언 피해. by = 때린 플레이어 번호(없으면 -1). 막타 100%, 근처 50%
function hurtMinion(s, m, d, by, ev) {
  if (m.hp <= 0) return;
  if (m.el && by >= 0 && s.p[by] && s.p[by].v2) d *= elMult(atkEl(s.p[by], m), m.el);
  if (m.crs > 0) d *= 1 + m.crsK;
  m.hp -= d;
  if (by >= 0 && by < 2 && d >= 1) ev.push({ k: 'dm', x: Math.round(m.x), y: Math.round(m.y), d: Math.round(d), b: by });   // 피해 숫자 (화면용)
  if (m.tm === 2 && by >= 0 && by < 2) m.ag = by;   // 숲 캠프: 때린 영웅을 쫓는다
  if (m.hp <= 0) {
    if (m.crs > 0 && m.crsBy >= 0) { const q = s.p[m.crsBy]; if (q.v2 && soN(q, 'dark') >= 3) q.mp = Math.min(q.mmp, q.mp + 20); }   // 어둠 3개: 저주 걸린 적 처치 → 마나
    if (m.summon) { ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: -1, e: 0, tm: m.tm }); return; }
    if (m.tm === 2) {   // 숲 캠프: 마지막으로 때린 영웅이 경험치를 다 받는다
      const k = by >= 0 && by < 2 ? by : m.ag, got = k >= 0 && s.p[k] && s.p[k].hp > 0 ? m.exp : 0;
      if (got) gainExp(s, k, got, ev);
      ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: got ? k : -1, e: got, lh: got ? 1 : 0, tm: 2, cp: m.ty === 'K' ? 2 : 1 }); return;
    }
    const foe = 1 - m.tm, p = s.p[foe], e = m.exp || MT[m.ty].exp;
    const got = by === foe ? e : dist(p, m) <= 350 ? Math.round(e / 2) : 0;
    if (got) gainExp(s, foe, got, ev);
    ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: foe, e: got, lh: by === foe ? 1 : 0, tm: m.tm });
  }
}
// 흡혈 오라: 준 피해의 일부만큼 회복 (미니언·몬스터에 준 피해는 배수 전 값으로)
function leech(s, i, d) { const a = s.p[i]; if (!a || !a.v2 || a.hp <= 0) return; const k = auraV(a, 'aLeech'); if (k) healP(a, d * k); }
// 스킬 한 번 맞히기. 영웅은 주속성 상성, 같은 속성 보너스는 skDmg에서 이미 계산
function hit(s, i, t, dmg, el, ev, opt) {
  opt = opt || {};
  if (t.ty) {
    if (t.hp <= 0) return;
    hurtMinion(s, t, dmg * VS_MINION, i, ev); leech(s, i, dmg); if (!opt.noSo) soFx(s, i, t, dmg, ev);
    const ee = el || (s.p[i] && s.p[i].so && s.p[i].so[0]) || '';
    const am = t.el && s.p[i] && s.p[i].v2 ? elMult(atkEl(s.p[i], t), t.el) : 1;
    if (!opt.quiet || am !== 1) ev.push({ k: 'hm', x: Math.round(t.x), y: Math.round(t.y), el: ee ? ELS.indexOf(ee) : -1, w: am > 1.05 ? 1 : am < 0.8 ? -1 : 0 });
    if (el && !opt.noSt && t.hp > 0) addStatus(s, i, t, el, dmg, 1, ev);
    return;
  }
  if (t.hp <= 0) return;
  const j = s.p.indexOf(t), a = s.p[i], ae = a.v2 ? atkEl(a, t) : el, m = elMult(ae, t.el);
  if (evade(s, j, ev)) return;
  let d = dmg * m;
  if (!t.v2 && t.el === 'earth') d *= 0.92;
  if (t.job === 'knight') d *= 0.92;
  if (t.shield > 0) {
    const b = d * 0.7; d -= b;
    hurtPlayer(s, i, b * 0.3, ev, 0, '');                      // 막은 피해 30% 반사
    if (t.job === 'knight') t.hp = Math.min(t.mhp, t.hp + b * 0.3);  // 강철 피부: 막으면 회복
    ev.push({ k: 'blk', b: j });
  }
  hurtPlayer(s, j, d, ev, m > 1 ? 1 : m < 1 ? -1 : 0, ae, 1); thorn(s, j, i, d, ev); leech(s, i, d); if (!opt.noSo) soFx(s, i, t, d, ev);
  a.aggro = 2;
  if (el && !opt.noSt) addStatus(s, i, t, el, dmg, m, ev);
}
// 속성 효과. 상성이 유리하면 지속시간 +50%, 불리하면 -50%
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
  const escort = s.m.some(m => m.tm === attackerTeam && m.hp > 0 && dist(m, T) <= 260);
  const dd = escort ? d : d * 0.3;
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
    const A = P[a], B = P[b]; if (A.o === B.o || A.life <= 0 || B.life <= 0 || A.sk === 'auto' || B.sk === 'auto') continue;   // 자동 공격 탄은 기술 탄과 부딪히지 않는다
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
    if (z.o === i || z.t > 0.3) continue;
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
  for (const q of s.pr) {
    if (q.o === i || q.life <= 0) continue;
    const ux = p.x - q.x, uy = p.y - q.y, v = Math.hypot(q.vx, q.vy) || 1, al = (ux * q.vx + uy * q.vy) / v;
    if (al < 0 || al > v * 0.3) continue;
    const pp = (-ux * q.vy + uy * q.vx) / v;
    if (Math.abs(pp) <= R + q.r + 4) { const sd = pp >= 0 ? 1 : -1; return [-q.vy / v * sd, q.vx / v * sd]; }
  }
  return null;
}

// ---- 스킬 쓰기 (방장만). 이동 스킬은 stepMove가 이미 움직였고, 여기서는 피해만 준다 ----
const evCast = (i, p, sl, ax, ay) => ({ k: 'cs', a: i, id: SKI.indexOf(sl.id), el: ELS.indexOf(sl.el), x: Math.round(p.x), y: Math.round(p.y), dx: +ax.toFixed(2), dy: +ay.toFixed(2), ox: Math.round(p.ox), oy: Math.round(p.oy) });
function useSkill(s, i, inp, ev) {
  const p = s.p[i];
  if (inp.rr || inp.pk) {
    const P = p.pk; ensureOffer(p);
    if (inp.rr && P.rr > 0 && P.q.length && P.q[0] !== 'job') { P.rr--; P.of = genOffer(p, P.q[0]); }
    if (inp.pk >= 1 && inp.pk <= P.of.length) takeCard(s, i, inp.pk - 1, ev);
  }
  // stepMove가 받아 준 기술만 쓴다 (쿨타임·묶임은 거기서 이미 정함)
  if (p.cxl) { p.cxl = 0; p.pend = null; s.zn = s.zn.filter(z => !(z.o === i && z.cast)); ev.push({ k: 'cx', b: i }); }
  const k = p.used; p.used = undefined;
  if (k === undefined || p.hp <= 0 || s.over) return;
  if (k === ULT_K) return useUlt(s, i, ev);
  const sl = p.sk[k]; if (!sl) return;
  const D = SK[sl.id];
  if (D.kind !== 'stealth') p.hide = 0;   // 스킬을 쓰면 은신이 풀린다
  let dmg = p.v2 ? dmg2(p, sl) : skDmg(p, sl.id, sl.lv, sl.el);
  if (p.focus > 0 && D.d) { dmg *= 1.5; p.focus = 0; }
  if (p.pf > 0 && D.d) { dmg *= PF_K; p.pf = 0; }
  if (D.kind === 'tele') { ev.push(evCast(i, p, sl, p.fx, p.fy)); return; }
  if (D.kind === 'dash' || D.kind === 'blink') {
    ev.push(evCast(i, p, sl, p.fx, p.fy));
    if (D.kind === 'dash' && D.d) { p.hits = []; p.chD = dmg; p.chEl = sl.el; }
    if (sl.id === 'blink') s.zn.push({ id: s.nid++, o: i, k: 'blast', x: p.x, y: p.y, r: D.rng, t: D.wind, t0: D.wind, dmg, el: sl.el, cast: 1 });   // 도착 지점 바닥 예고 뒤 폭발
    return;
  }
  const a = autoAim(s, i, D.rng || (D.v ? D.v * D.life : 200)), ax = a[0], ay = a[1], el = sl.el;
  if (D.kind !== 'buff' && D.kind !== 'shield' && D.kind !== 'orbs') { p.fx = ax; p.fy = ay; }
  ev.push(evCast(i, p, sl, ax, ay));
  switch (D.kind) {
    case 'proj': s.pr.push({ id: s.nid++, o: i, x: p.x + ax * 26, y: p.y + ay * 26, vx: ax * D.v, vy: ay * D.v, life: D.life, dmg, el, r: D.r, sk: sl.id }); break;
    // 근접 기술: 누른 자리에 바닥 예고가 잠깐 뜨고, 끝날 때 판정한다 (보고 피할 틈)
    case 'arc': case 'spin': case 'nova': s.zn.push({ id: s.nid++, o: i, k: D.kind, x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng, t: D.wind, t0: D.wind, dmg, el, miss: D.miss || 0, cast: 1, ang: D.ang || 0, heal: D.heal || 0 }); break;
    case 'stab': for (let n = 0; n < D.cnt; n++) s.zn.push({ id: s.nid++, o: i, k: 'arc', x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng, t: D.wind + n * D.gap, t0: D.wind + n * D.gap, dmg, el, cast: 1, ang: D.ang }); break;
    // 탄 스킬: 준비 동작(wind) 뒤에 쏜다. 여러 발이면 gap 간격 (stepWorld가 쏜다)
    case 'shot': p.pend = { id: sl.id, t: D.wind || 0, n: D.cnt || 1, gap: D.gap || 0, dmg }; break;
    case 'strike': { const tp = aimPoint(s, i, D.rng); s.zn.push({ id: s.nid++, o: i, k: 'strike', x: tp.x, y: tp.y, r: D.r, t: D.wind, t0: D.wind, dmg, el, cast: 1 }); break; }
    case 'slam': s.zn.push({ id: s.nid++, o: i, k: 'slam', x: p.x, y: p.y, dx: ax, dy: ay, r: D.rng, t: D.wind, t0: D.wind, dmg, el, miss: D.miss || 0, cast: 1, stun: D.stun }); break;
    case 'sprint': p.sprint = D.t; break;
    case 'stealth': p.hide = D.t; break;
    case 'mirror': p.refl = D.t; break;
    case 'tremor': for (let n = 0; n < D.pulse; n++) s.zn.push({ id: s.nid++, o: i, k: 'nova', x: p.x, y: p.y, r: D.rng, t: D.wind + n * D.every, t0: D.wind + n * D.every, dmg, el, cast: 1 }); break;
    case 'drop': { const tp = aimPoint(s, i, D.rng); s.zn.push({ id: s.nid++, o: i, k: 'met', x: tp.x, y: tp.y, r: D.r, t: D.wind, t0: D.wind, dmg, el, cast: 1 }); break; }
    case 'shout': for (const t of foesIn(s, i, p.x, p.y, D.rng)) { hit(s, i, t, dmg, el, ev); const a = dirTo(p, t), v = D.push / 0.15; t.kx = a[0] * v; t.ky = a[1] * v; t.kt = 0.15; } break;
    case 'summon': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0);
      for (let n = 0; n < own.length + D.cnt - 5; n++) own[n].hp = 0;   // 소환은 한 번에 5개까지 (오래된 것부터 사라짐)
      const T = MT[D.st], hp = D.hp * lvScale(p.lv) * (1 + 0.15 * sl.pw);
      for (let n = 0; n < D.cnt; n++) s.m.push({ id: s.nid++, tm: i, ty: D.st, summon: 1, x: Math.max(60, Math.min(W - 60, p.x + ax * 40 - ay * (n - (D.cnt - 1) / 2) * 40)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * 40 + ax * (n - (D.cnt - 1) / 2) * 40)),
        hp, mhp: hp, dmg, rng: T.rng, life: D.life, life0: D.life, cd: 0.4, own: i, slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      break;
    }
    case 'barrier': p.bar = D.amt * (1 + 0.15 * sl.pw) * lvScale(p.lv); p.barT = D.t; break;
    case 'turret': {
      const own = s.m.filter(m => m.summon && m.tm === i && m.hp > 0); if (own.length >= 5) own[0].hp = 0;   // 소환은 한 번에 5개까지
      const hp = D.hp * lvScale(p.lv) * (1 + 0.15 * sl.pw);
      s.m.push({ id: s.nid++, tm: i, ty: 'T', summon: 1, own: i, x: Math.max(60, Math.min(W - 60, p.x + ax * 50)), y: Math.max(LANE_T + 20, Math.min(LANE_B - 20, p.y + ay * 50)), hp, mhp: hp, dmg, rng: D.rng, life: D.life, life0: D.life, cd: 0.3,
        slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
      break;
    }
    case 'buff': p.focus = 5; p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.05); break;
    case 'shield': p.shield = D.t; break;
    case 'orbs': p.orb = D.t; p.orbN = 2; p.orbD = dmg; p.orbEl = el; p.orbTk = 0.2; break;
    case 'line': s.zn.push({ id: s.nid++, o: i, k: 'line', x: p.x, y: p.y, dx: ax, dy: ay, r: D.len, w: D.w, t: D.delay, t0: D.delay, dmg, el, miss: D.miss || 0, cast: 1 }); break;
  }
}
// 번개치기 같은 지점 기술: 사거리 안 가장 가까운 적 자리, 없으면 앞쪽
function aimPoint(s, i, rng) {
  const p = s.p[i], o = s.p[1 - i]; let best = null, bd = rng + 1;
  if (o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[i]) && dist(p, o) < bd) { best = o; bd = dist(p, o); }
  for (const m of s.m) if (m.tm !== i && m.hp > 0 && dist(p, m) < bd) { best = m; bd = dist(p, m); }
  if (best) return { x: best.x, y: best.y };
  const f = Math.hypot(p.fx, p.fy) || 1; return { x: p.x + p.fx / f * 200, y: p.y + p.fy / f * 200 };
}
// 준비 동작이 끝난 탄 스킬 쏘기 (쏘는 순간 다시 조준)
function fireShot(s, i, pd) {
  const p = s.p[i], D = SK[pd.id], a = autoAim(s, i, D.rng), n = D.fan ? D.cnt : 1, b = Math.atan2(a[1], a[0]);
  for (let k = 0; k < n; k++) {
    const g = n > 1 ? b + (k / (n - 1) - 0.5) * D.fan * 2 : b, cx = Math.cos(g), cy = Math.sin(g);
    s.pr.push({ id: s.nid++, o: i, x: p.x + cx * 26, y: p.y + cy * 26, vx: cx * D.v, vy: cy * D.v, life: D.rng / D.v, dmg: pd.dmg, el: '', r: D.r, sk: pd.id, pierce: D.pierce || D.ret ? [] : null, ret: D.ret ? 1 : 0, pull: D.pull ? 1 : 0 });
  }
  if (D.fan) pd.n = 1;   // 산탄은 한 번에 다 나감
  p.fx = a[0]; p.fy = a[1];
}
// 갈고리: 맞은 대상을 주인 앞(60)까지 끌어온다. 보스는 안 끌려온다
function pullTo(s, i, t, ev) {
  const o = s.p[i], d = dist(o, t), k = d - 60; if (k <= 0 || t.hp <= 0 || t.ty === 'B') return;
  const a = dirTo(t, o); t.kx = a[0] * k / 0.2; t.ky = a[1] * k / 0.2; t.kt = 0.2;
  ev.push({ k: 'hook', a: i, x: Math.round(t.x), y: Math.round(t.y) });
}
// 가시 오라: 나(j)를 때린 영웅(i)에게 받은 피해 일부를 돌려준다
function thorn(s, j, i, d, ev) { const th = auraV(s.p[j], 'aThorn'); if (th && s.p[i].hp > 0 && s.p[j].hp > 0) hurtPlayer(s, i, d * th, ev, 0, '', 1); }
// 걷는 소환수: 가까운 적(300 안)을 노리고, 없으면 주인 곁으로
function stepWalker(s, m, ev) {
  const T = MT[m.ty], own = s.p[m.tm], o = s.p[1 - m.tm];
  if (m.kt > 0) { m.x += m.kx * DT; m.y += m.ky * DT; m.kt -= DT; }
  if (T.heal) {
    const d = dist(m, own) || 0.01;
    if (d > 50) { m.x += (own.x - m.x) / d * T.spd * DT; m.y += (own.y - m.y) / d * T.spd * DT; }
    if (m.cd <= 0 && own.hp > 0 && own.hp < own.mhp && d < 220) { m.cd = T.cd; healP(own, m.dmg); ev.push({ k: 'wh', a: m.tm, x: Math.round(m.x), y: Math.round(m.y) }); }
    m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y)); return;
  }
  let tgt = null, bd = 300;
  if (o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[m.tm]) && dist(m, o) < bd) { tgt = o; bd = dist(m, o); }
  for (const t of s.m) if (t.tm !== m.tm && (t.tm !== 2 || t.ag === m.tm) && t.hp > 0 && dist(m, t) < bd) { tgt = t; bd = dist(m, t); }   // 숲 캠프는 주인과 싸우는 중일 때만
  let gx, gy, stop;
  if (tgt) { gx = tgt.x; gy = tgt.y; stop = T.rng + (tgt.ty ? MT[tgt.ty].r : R); }
  else { gx = own.x - (m.tm ? -1 : 1) * 50; gy = own.y + ((m.id % 3) - 1) * 40; stop = 30; }
  const d = Math.hypot(gx - m.x, gy - m.y) || 0.01;
  if (d > stop) { const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1); m.x += (gx - m.x) / d * v * DT; m.y += (gy - m.y) / d * v * DT; }
  else if (tgt && m.cd <= 0) {
    m.cd = T.cd;
    if (T.rng > 100) { const a = dirTo(m, tgt), V = 480; s.pr.push({ id: s.nid++, o: m.tm, x: m.x + a[0] * 16, y: m.y + a[1] * 16, vx: a[0] * V, vy: a[1] * V, life: (T.rng + 40) / V, dmg: m.dmg, el: '', r: 8, sk: 'auto' }); }
    else if (tgt.ty) { hurtMinion(s, tgt, m.dmg * VS_MINION, m.tm, ev); soFx(s, m.tm, tgt, m.dmg, ev); }
    else { hurtPlayer(s, 1 - m.tm, m.dmg, ev); soFx(s, m.tm, tgt, m.dmg, ev); }
  }
  m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y)); m.x = Math.max(40, Math.min(W - 40, m.x));
}
// 소환수(포탑): 시간이 지나면 사라지고, 가까운 적을 쏜다
function stepSummons(s, ev) {
  for (const m of s.m) {
    if (!m.summon || m.hp <= 0) continue;
    m.life -= DT; if (m.life <= 0) { m.hp = 0; ev.push({ k: 'mk', x: Math.round(m.x), y: Math.round(m.y), b: -1, e: 0, tm: m.tm }); continue; }
    m.cd -= DT; if (m.stun > 0) continue;
    if (m.ty !== 'T') { stepWalker(s, m, ev); continue; }
    if (m.cd > 0) continue;
    let best = null, bd = m.rng; const o = s.p[1 - m.tm];
    if (o.hp > 0 && !(o.hide > 0) && !(s.peace && s.peace[m.tm]) && dist(m, o) <= bd) { best = o; bd = dist(m, o); }
    for (const t of s.m) if (t.tm !== m.tm && (t.tm !== 2 || t.ag === m.tm) && t.hp > 0 && dist(m, t) < bd) { best = t; bd = dist(m, t); }
    if (!best) continue;
    m.cd = 1; const a = dirTo(m, best), V = 520;
    s.pr.push({ id: s.nid++, o: m.tm, x: m.x + a[0] * 20, y: m.y + a[1] * 20, vx: a[0] * V, vy: a[1] * V, life: (m.rng + 40) / V, dmg: m.dmg, el: '', r: 8, sk: 'auto' });
  }
}
function useUlt(s, i, ev) {
  const p = s.p[i], u = p.ult; if (!u) return;
  const D = SK[u.id];
  let dmg = skDmg(p, u.id, 1, D.el) * (1 + auraV(p, 'aPow'));
  if (p.pf > 0) { dmg *= PF_K; p.pf = 0; }
  ev.push({ k: 'cs', a: i, id: SKI.indexOf(u.id), el: ELS.indexOf(D.el), x: Math.round(p.x), y: Math.round(p.y), dx: +p.fx.toFixed(2), dy: +p.fy.toFixed(2) });
  if (u.id === 'quake') { s.zn.push({ id: s.nid++, o: i, k: 'quake', x: p.x, y: p.y, r: D.rng, t: D.wind, t0: D.wind, dmg, el: D.el, miss: D.miss, cast: 1 }); return; }
  const o = s.p[1 - i]; let tx, ty;
  if (o.hp > 0 && dist(p, o) < 600 && !(s.peace && s.peace[i])) { tx = o.x; ty = o.y; }
  else { const a = autoAim(s, i, 400); tx = p.x + a[0] * 260; ty = p.y + a[1] * 260; }
  for (let n = 0; n < 5; n++) {
    const a = Math.random() * 6.283, r = n ? 40 + Math.random() * 90 : 0, t = 0.7 + n * 0.22;
    s.zn.push({ id: s.nid++, o: i, k: 'met', x: Math.max(40, Math.min(W - 40, tx + Math.cos(a) * r)), y: Math.max(LANE_T, Math.min(LANE_B, ty + Math.sin(a) * r)), r: 75, t, t0: t, dmg, el: D.el });
  }
}

// ---- 미니언, 타워 ----
function spawnWave(s) {
  const types = ['m', 'm', 'r', 'r']; if (s.wave % 3 === 2) types.push('b');
  const k = 1 + s.wave * 0.06;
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
    for (const o of live) if (o.tm === foe && o.hp > 0) { const d = dist(m, o); if (d < best) { best = d; tgt = o; } }
    const tp = frontTower(s, foe);
    if (!tgt && tp && dist(m, tp) <= T.rng + TOWER_R + 60) tgt = { tower: tp, x: tp.x, y: tp.y };
    // 플레이어는 내 편 플레이어를 때렸거나(2초) 주변에 싸울 미니언이 없을 때만 노린다
    if (!tgt) { const fp = s.p[foe], dp = dist(m, fp); if (!(fp.hide > 0) && ((fp.aggro > 0 && dp <= 220) || (dp <= 140 && !live.some(o => o.tm === foe && o.hp > 0 && dist(m, o) < 400)))) tgt = { player: foe, x: fp.x, y: fp.y }; }
    if (tgt) {
      const reach = T.rng + (tgt.tower !== undefined ? TOWER_R : tgt.player !== undefined ? R : MT[tgt.ty].r);
      const d = dist(m, tgt) || 0.01;
      if (d > reach) { m.x += (tgt.x - m.x) / d * v * DT; m.y += (tgt.y - m.y) / d * v * DT; }
      else if (m.cd <= 0) {
        m.cd = T.cd;
        if (tgt.tower !== undefined) hurtTower(s, tgt.tower, m.dmg, m.tm, ev);
        else if (tgt.player !== undefined) hurtPlayer(s, tgt.player, m.dmg * MINION_VS_P, ev);
        else hurtMinion(s, tgt, m.dmg, -1, ev);
        if (m.ty === 'r') ev.push({ k: 'sh', x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(tgt.x), ty: Math.round(tgt.y), tm: m.tm });
      }
    } else {
      m.x += dir * v * DT;
    }
    m.y = Math.max(LANE_T + T.r, Math.min(LANE_B - T.r, m.y));
  }
  // 서로 겹치지 않게 살짝 밀기
  for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
    const A = live[a], B = live[b], d = dist(A, B) || 0.01, mn = MT[A.ty].r + MT[B.ty].r;
    if (d < mn) { const push = (mn - d) / 2, ux = (A.x - B.x) / d, uy = (A.y - B.y) / d; A.x += ux * push; A.y += uy * push; B.x -= ux * push; B.y -= uy * push; }
  }
}
// ---- 혼자 웨이브 ----
function spawnMonsters(s, w) {
  const L = [], n = 3 + Math.floor(w * 0.8);
  const nA = w >= 2 ? Math.floor(n * 0.35) : 0, nC = w >= 3 ? Math.min(4, Math.floor(w / 3)) : 0;
  for (let k = 0; k < n - nA - nC; k++) L.push('z');
  for (let k = 0; k < nC; k++) L.push('c');
  for (let k = 0; k < nA; k++) L.push('a');
  if (w % 5 === 0 && w % 10) L.unshift('e');
  if (w === 15) L.unshift('e');
  if (w === 20) L.unshift('e', 'e');
  if (w === 10 || w === 20) L.unshift('B');
  const hk = 1 + 0.09 * (w - 1), dk = 1 + 0.06 * (w - 1), ek = 1 + 0.03 * (w - 1);
  s.wel = shuffle(ELS.slice()).slice(0, w >= 6 ? 2 : 1);   // 이번 웨이브 몬스터 속성
  const ng = w <= 3 ? 1 : w <= 8 ? 2 : w <= 14 ? 3 : 4; s.gates = shuffle([0, 1, 2, 3]).slice(0, ng);   // 이번 웨이브가 나오는 문 (뒤로 갈수록 여러 곳)
  L.forEach((ty, j) => {
    const T = MT[ty], bk = (ty === 'B' && w === 20 ? 1.6 : 1) * (s.p[0].v2 ? WAVE_HP2 : 1);
    const g = GATES[s.gates[j % ng]], q = Math.floor(j / ng), hz = g[1] === H / 2, out = (hz ? Math.sign(g[0] - W / 2) : Math.sign(g[1] - H / 2)) * (Math.floor(q / 4) * 70 + (ty === 'a' ? 50 : 0)), side = ((q % 4) - 1.5) * 48;
    s.m.push({ id: s.nid++, tm: 1, ty, x: g[0] + (hz ? out : side), y: g[1] + (hz ? side : out),
      hp: T.hp * hk * bk, mhp: T.hp * hk * bk, dmg: T.dmg * dk, exp: Math.round(T.exp * ek), cd: 0.5 + 0.2 * (j % 4), sp: (T.sp || 0) * 0.5, wind: 0, el: ty === 'B' ? s.wel[0] : pickOf(s.wel),
      slow: 0, slowK: 0, stun: 0, burn: 0, burnD: 0, burnBy: -1, kt: 0, kx: 0, ky: 0 });
  });
  return L.includes('B') ? 2 : L.includes('e') ? 1 : 0;
}
// 특수 공격: 바닥 예고(zone)를 깔고 그동안 제자리. 기절시키면 취소된다
function monSpecial(s, m, dp) {
  const p = s.p[0], a = dirTo(m, p), z = { id: s.nid++, o: 1, x: m.x, y: m.y, dx: a[0], dy: a[1], el: m.el || '', mon: 1, src: m.id };
  if (m.ty === 'c' && dp < 300 && dp > 60) return Object.assign(z, { k: 'line', r: 280, w: 56, t: 0.65, t0: 0.65, dmg: m.dmg * 1.4, dash: 1 });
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
    m.cd -= DT; m.sp -= DT;
    if (m.stun > 0) { m.stun -= DT; if (m.wind > 0) { m.wind = 0; s.zn = s.zn.filter(z => z.src !== m.id); ev.push({ k: 'cx', m: 1, x: Math.round(m.x), y: Math.round(m.y) }); } continue; }
    if (m.wind > 0) { m.wind -= DT; continue; }
    const v = T.spd * (m.slow > 0 ? 1 - m.slowK : 1), alive = p.hp > 0, dp = dist(m, p);
    if (alive && !(p.hide > 0) && T.sp && m.sp <= 0) { const z = monSpecial(s, m, dp); if (z) { s.zn.push(z); m.wind = z.t; m.sp = T.sp; continue; } }
    let tgt = null;
    if (alive && !(p.hide > 0) && dp <= (T.aggro || 260)) tgt = p;
    for (const o of live) if (o.summon && o.hp > 0) { const d = dist(m, o); if (d <= 200 && d < (tgt ? dist(m, tgt) : 1e9)) tgt = o; }   // 가까운 소환수부터
    if (tgt) {} else if (tp.hp > 0 && dist(m, tp) <= T.rng + TOWER_R + 40) tgt = { tower: tp, x: tp.x, y: tp.y };
    if (tgt) {
      const reach = T.rng + (tgt === p ? R : tgt.ty ? MT[tgt.ty].r : TOWER_R), d = dist(m, tgt) || 0.01;
      if (d > reach) { m.x += (tgt.x - m.x) / d * v * DT; m.y += (tgt.y - m.y) / d * v * DT; }
      else if (m.cd <= 0) {
        m.cd = T.cd;
        if (tgt.tower !== undefined) { hurtTower(s, tp, m.dmg, 1, ev); if (T.rng > 100) ev.push({ k: 'sh', x: Math.round(m.x), y: Math.round(m.y), tx: Math.round(tp.x), ty: Math.round(tp.y), tm: 1 }); }
        else if (tgt.ty && T.rng <= 100) hurtMinion(s, tgt, m.dmg, -1, ev);
        else if (T.rng > 100) { const a = dirTo(m, tgt), V = 380; s.pr.push({ id: s.nid++, o: 1, x: m.x + a[0] * 18, y: m.y + a[1] * 18, vx: a[0] * V, vy: a[1] * V, life: (T.rng + 60) / V, dmg: m.dmg * elMult(m.el, p.el), el: '', r: 9, sk: 'auto', mon: 1 }); }
        else { hurtPlayer(s, 0, m.dmg * elMult(m.el, p.el), ev); if (p.shield > 0) hurtMinion(s, m, m.dmg * 0.7 * 0.3 * VS_MINION, 0, ev); const th = auraV(p, 'aThorn'); if (th) hurtMinion(s, m, m.dmg * th * VS_MINION, 0, ev); }   // 방패 막기: 반사
      }
    } else { const d = dist(m, tp) || 0.01; m.x += (tp.x - m.x) / d * v * DT; m.y += (tp.y - m.y) / d * v * DT; }   // 가운데 타워로 걸어간다
    m.x = Math.max(-400, Math.min(W + 400, m.x)); m.y = Math.max(-400, Math.min(H + 400, m.y));
  }
  for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
    const A = live[a], B = live[b], d = dist(A, B) || 0.01, mn = MT[A.ty].r + MT[B.ty].r;
    if (d < mn) { const push = (mn - d) / 2, ux = (A.x - B.x) / d, uy = (A.y - B.y) / d; A.x += ux * push; A.y += uy * push; B.x -= ux * push; B.y -= uy * push; }
  }
}
// ---- 숲 캠프: 제자리에 있다가 때리면 쫓아오고, 캠프에서 멀어지면 돌아가 회복한다 ----
function stepCamps(s, ev) {
  if (!s.cp) return;
  const k = s.mode === 'wave' ? 1 + 0.05 * s.wave : 1 + s.time / GAME_T * 0.8;   // 시간이 갈수록 세진다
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
    if (m.tm !== 2 || m.hp <= 0) continue;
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
      else if (m.cd <= 0) { m.cd = T.cd; hurtPlayer(s, m.ag, m.dmg, ev); }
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
    if (!s.dead) { s.dead = 1; s.rsp = 5 + s.wave * 0.25; s.deaths = (s.deaths || 0) + 1; ev.push({ k: 'die', t: Math.round(s.rsp) }); }
    else if ((s.rsp -= DT) <= 0) {
      s.dead = 0; s.rsp = 0;
      Object.assign(p, { hp: p.mhp, x: W / 2 + 110, y: H / 2, slow: 0, stun: 0, burn: 0, kt: 0, lock: 0, wnd: 0, dashT: 0 });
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
    if (!tgt) { let best = TOWER_RANGE; for (const m of s.m) if (m.tm === foe && m.hp > 0) { const d = dist(m, tp); if (d < best) { best = d; tgt = m; } } }
    if (!tgt && pIn) tgt = { player: foe };
    if (!tgt) continue;
    T.cd = TOWER_CD;
    const tw = { k: 'tw', tm: ti, x: T.x, y: T.y, h: T.k === 'n' ? 1 : 0 };
    if (tgt.player !== undefined) { hurtPlayer(s, foe, fp.mhp * 0.08, ev); ev.push(Object.assign(tw, { tx: Math.round(fp.x), ty: Math.round(fp.y) })); }
    else { ev.push(Object.assign(tw, { tx: Math.round(tgt.x), ty: Math.round(tgt.y) })); hurtMinion(s, tgt, s.mode === 'wave' ? Math.min(tgt.mhp * 0.4, WAVE_TOWER_DMG) : tgt.mhp * 0.4, -1, ev); }
  }
}
// 플레이어 자동 공격 대상: 이번 한 방으로 죽는 미니언 → 상대 → 가까운 미니언 → 타워
function pickTarget(s, i) {
  const p = s.p[i], foe = 1 - i, rng = JOB[p.job].rng, dmg = ATK_DMG * lvScale(p.lv) * VS_MINION;
  const ms = s.m.filter(m => (m.tm === foe || m.tm === 2) && m.hp > 0 && dist(p, m) <= rng + MT[m.ty].r);
  const kill = ms.filter(m => m.hp <= dmg).sort((a, b) => a.hp - b.hp)[0];
  if (kill) return kill;
  if (s.p[foe].hp > 0 && !(s.p[foe].hide > 0) && dist(p, s.p[foe]) <= rng && !(s.peace && s.peace[i])) return s.p[foe];
  if (ms.length) return ms.sort((a, b) => dist(p, a) - dist(p, b))[0];
  const ft = frontTower(s, foe);
  if (ft && dist(p, ft) <= rng + TOWER_R) return { tower: ft, x: ft.x, y: ft.y };
  return null;
}
// 방장만 돌리는 한 칸 진행. 이벤트(맞음 등)를 돌려준다
function stepWorld(s, ev) {
  s.tick++; s.time += DT;
  const wave = s.mode === 'wave';
  if (wave) stepWaves(s, ev);
  else if (s.time >= s.next) { spawnWave(s); s.next += WAVE_T; }
  for (let i = 0; i < (wave ? 1 : 2); i++) {
    const p = s.p[i], foe = 1 - i;
    ensureOffer(p);
    tickTimers(p, DT);
    p.aggro = Math.max(0, p.aggro - DT);
    const rk = 1 / (1 - auraV(p, 'aRes'));   // 저항 오라: 둔화·기절·화상이 빨리 풀린다
    for (const f of ['slow', 'stun', 'shield', 'focus']) if (p[f] > 0) p[f] = Math.max(0, p[f] - DT * (f === 'slow' || f === 'stun' ? rk : 1));
    if (p.v2 && p.hp > 0) { const hv = auraV(p, 'aHp'); if (hv && p.hp < p.mhp) healP(p, hv * lvScale(p.lv) * DT); }
    if (p.pend) {
      if (p.hp <= 0 || p.stun > 0) p.pend = null;
      else { p.pend.t -= DT; while (p.pend && p.pend.t <= 0) { fireShot(s, i, p.pend); if (--p.pend.n > 0) p.pend.t += p.pend.gap; else p.pend = null; } }
    }
    p.calm += DT; if (p.calm > 5 && p.hp > 0 && p.hp < p.mhp) p.hp = Math.min(p.mhp, p.hp + p.mhp * 0.01 * DT);  // 5초 동안 안 맞으면 초당 1% 회복
    if (p.kt > 0) { p.x += p.kx * DT; p.y += p.ky * DT; p.kt -= DT; clampP(p); }
    if (p.burn > 0 && p.hp > 0) {
      p.burn -= DT * rk; const d = p.burnD * DT; p.hp -= d; p.calm = 0; p.burnAcc += d;
      if (p.burnAcc >= 2 || p.burn <= 0) { ev.push({ k: 'atk', b: i, d: Math.max(1, Math.round(p.burnAcc)), e: 0, el: 0, burn: 1 }); p.burnAcc = 0; }
    }
    { const pd = dotTick(p); if (pd && p.hp > 0) { p.hp -= pd; p.calm = 0; p.psnAcc = (p.psnAcc || 0) + pd; if (p.psnAcc >= 2) { ev.push({ k: 'atk', b: i, d: Math.round(p.psnAcc), e: 0, el: 5, burn: 1 }); p.psnAcc = 0; } } }
    if (p.dashT > 0 && SK[p.mv] && SK[p.mv].kind === 'dash' && SK[p.mv].d) for (const t of foesIn(s, i, p.x, p.y, 42)) if (!p.hits.includes(t)) { p.hits.push(t); hit(s, i, t, p.chD, p.chEl, ev); }
    if (p.orb > 0) {
      p.orb -= DT; p.orbTk -= DT;
      if (p.orbTk <= 0) { p.orbTk = 0.5; for (const t of foesIn(s, i, p.x, p.y, 62)) hit(s, i, t, p.orbD, p.orbEl, ev, { noSt: 1, quiet: 1 }); }
      if (p.orb <= 0) { p.orb = 0; p.orbN = 0; }
    }
    p.atk -= DT;
    if (!s.over && p.atk <= 0 && p.hp > 0 && !(p.stun > 0) && p.dashT <= 0 && !(p.lock > 0) && !(p.hide > 0)) {
      const t = pickTarget(s, i), base = ATK_DMG * lvScale(p.lv) * (1 + auraV(p, 'aPow'));
      if (t) {
        p.atk = ATK_CD / (soN(p, 'wind') >= 3 ? 1.15 : 1) / (1 + auraV(p, 'aAtk'));
        const shot = t === s.p[foe] && p.job === 'mage';
        ev.push({ k: 'sw', a: i, tx: Math.round(t.x), ty: Math.round(t.y), r: p.job === 'mage' ? 1 : 0, pr: shot ? 1 : 0 });
        if (shot) {   // 마법사 → 영웅: 즉시 맞는 대신 탄을 쏜다. 미니언·타워에는 예전처럼 바로 맞는다
          const a = dirTo(p, t);
          s.pr.push({ id: s.nid++, o: i, x: p.x + a[0] * 26, y: p.y + a[1] * 26, vx: a[0] * AUTO_V, vy: a[1] * AUTO_V, life: (JOB.mage.rng + 80) / AUTO_V, dmg: base, el: '', r: AUTO_R, sk: 'auto' });
        }
        else if (t === s.p[foe]) { hurtPlayer(s, foe, base, ev); thorn(s, foe, i, base, ev); leech(s, i, base); soFx(s, i, t, base, ev); p.aggro = 2; }
        else if (t.tower !== undefined) { const d = hurtTower(s, t.tower, base * VS_TOWER, i, ev); if (d) ev.push({ k: 'td', x: Math.round(t.x), y: Math.round(t.y), d: Math.round(d) }); }
        else { hurtMinion(s, t, base * VS_MINION, i, ev); leech(s, i, base); soFx(s, i, t, base, ev); }
      }
    }
  }
  stepSummons(s, ev);
  for (const q of s.pr) { q.x += q.vx * DT; q.y += q.vy * DT; q.life -= DT; }
  // 부메랑: 끝까지 가면 주인에게 돌아오며 한 번 더 맞힌다
  for (const q of s.pr) if (q.ret) {
    const o = s.p[q.o], V = SK[q.sk].v;
    if (!q.back && q.life <= 0) { q.back = 1; q.pierce = []; q.life = 3; }
    if (q.back) { const d = dist(q, o); if (d < 30 || o.hp <= 0) q.life = 0; else { q.vx = (o.x - q.x) / d * V; q.vy = (o.y - q.y) / d * V; } }
  }
  clashProjectiles(s, ev);
  for (const q of s.pr) {
    if (q.life <= 0 || s.over) continue;
    const foe = 1 - q.o;
    const hm = s.m.find(m => (m.tm === foe || (m.tm === 2 && !q.mon)) && m.hp > 0 && dist(q, m) <= MT[m.ty].r + q.r && !(q.pierce && q.pierce.includes(m.id)));
    if (hm) { if (q.sk === 'auto') { hurtMinion(s, hm, q.dmg * VS_MINION, q.o, ev); if (!q.mon) soFx(s, q.o, hm, q.dmg, ev); } else { hit(s, q.o, hm, q.dmg, q.el, ev, { quiet: 1 }); if (q.pull) pullTo(s, q.o, hm, ev); } if (q.pierce) q.pierce.push(hm.id); else q.life = 0; ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: ELS.indexOf(q.el) }); continue; }
    const t = s.p[foe];
    if (t.hp > 0 && !(s.peace && s.peace[q.o]) && dist(q, t) <= R + q.r && !(q.pierce && q.pierce.includes(-1))) {
      if (evade(s, foe, ev)) continue;   // 구르는 중: 탄이 몸을 뚫고 지나간다
      if (t.refl > 0) { q.o = foe; q.vx = -q.vx; q.vy = -q.vy; q.life = Math.max(q.life, 1); q.mon = 0; q.ret = 0; q.pull = 0; if (q.pierce) q.pierce = []; ev.push({ k: 'blk', b: foe, rf: 1 }); continue; }   // 반사막: 탄을 되돌린다
      if (q.pierce) q.pierce.push(-1); else q.life = 0;
      if (t.orb > 0 && t.orbN > 0) { t.orbN--; if (!t.orbN) t.orb = 0; ev.push({ k: 'blk', b: foe, orb: 1 }); continue; }
      if (q.sk === 'auto') { hurtPlayer(s, foe, q.dmg, ev); if (!q.mon) soFx(s, q.o, t, q.dmg, ev); s.p[q.o].aggro = 2; ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: -1 }); continue; }
      hit(s, q.o, t, q.dmg, q.el, ev); if (q.pull) pullTo(s, q.o, t, ev); ev.push({ k: 'boom', x: Math.round(q.x), y: Math.round(q.y), el: ELS.indexOf(q.el), big: 1 });
    }
  }
  s.pr = s.pr.filter(q => q.life > 0);
  // 바닥 예고가 끝나면 터지는 기술 (대지 가르기, 궁극기)
  for (const z of s.zn) {
    if (z.src && !s.m.some(m => m.id === z.src && m.hp > 0)) { z.done = 1; continue; }   // 예고를 깔던 몬스터가 죽으면 취소
    z.t -= DT; if (z.t > 0 || s.over) continue;
    z.done = 1;
    const melee = z.k === 'arc' || z.k === 'spin' || z.k === 'nova' || z.k === 'blast' || z.k === 'strike' || z.k === 'slam', cp = s.p[z.o];
    if (melee && (cp.hp <= 0 || cp.stun > 0)) continue;           // 시전 중 쓰러지거나 기절하면 취소
    let ts;
    if (z.k === 'arc') ts = foesIn(s, z.o, z.x, z.y, z.r).filter(t => { const d = dirTo(z, t); return d[0] * z.dx + d[1] * z.dy >= Math.cos(z.ang || SK.swing.ang) || dist(z, t) < 34; });
    else if (z.k === 'line') ts = foesIn(s, z.o, z.x, z.y, z.r + 40).filter(t => {
      const ux = t.x - z.x, uy = t.y - z.y, al = ux * z.dx + uy * z.dy, pp = Math.abs(-ux * z.dy + uy * z.dx), rr = t.ty ? MT[t.ty].r : R;
      return al >= -20 && al <= z.r + rr && pp <= z.w / 2 + rr;
    });
    else ts = foesIn(s, z.o, z.x, z.y, z.r);
    const foeP = s.p[1 - z.o], landed = ts.includes(foeP);
    for (const t of ts) {
      hit(s, z.o, t, z.dmg, z.el, ev);
      if (z.heal && cp.hp > 0) healP(cp, z.dmg * z.heal);
      if (z.k === 'quake') t.stun = Math.max(t.stun || 0, z.mon ? 0.3 : 0.6);
      if (z.stun && t.hp > 0) t.stun = Math.max(t.stun || 0, z.stun);
      if (z.k === 'nova') { if (!(t.slow > 0)) t.slowK = 0.3; t.slow = Math.max(t.slow || 0, 1.5); }
    }
    if (z.dash) { const m = s.m.find(o => o.id === z.src && o.hp > 0); if (m) { m.kx = z.dx * (z.r - 20) / 0.18; m.ky = z.dy * (z.r - 20) / 0.18; m.kt = 0.18; } }   // 돌격병: 예고한 줄을 따라 돌진
    // 상대를 노리고 쓴 강한 기술이 빗나가면 빈틈이 더 생긴다 (반격 기회)
    if (z.miss && !landed && foeP.hp > 0 && dist(z, foeP) <= z.r + 160) { cp.lock = Math.max(cp.lock, z.miss); ev.push({ k: 'gap', b: z.o }); }
    ev.push({ k: 'zb', a: z.o, z: ZK.indexOf(z.k), x: Math.round(z.x), y: Math.round(z.y), dx: +(z.dx || 0).toFixed(2), dy: +(z.dy || 0).toFixed(2), r: z.r, w: z.w || 0, el: ELS.indexOf(z.el) });
  }
  s.zn = s.zn.filter(z => !z.done && !s.over);
  if (wave) stepMonsters(s, ev); else stepMinions(s, ev);
  stepCamps(s, ev);
  stepTowers(s, ev);
  s.m = s.m.filter(m => m.hp > 0);
  if (!s.over && !wave) {
    const d0 = s.p[0].hp <= 0, d1 = s.p[1].hp <= 0;
    if (d0 || d1) { s.over = true; s.winner = d0 && d1 ? -1 : (d0 ? 1 : 0); s.why = d0 && d1 ? '동시에 쓰러짐 (서든데스 자리)' : '1킬'; }
    else if (s.time >= GAME_T) {
      const sum = tm => Math.round(s.t.filter(t => t.tm === tm).reduce((v, t) => v + t.hp, 0));
      s.over = true; const a = sum(0), b = sum(1);
      s.winner = a === b ? -1 : a > b ? 0 : 1; s.why = a === b ? '10분 끝, 타워 체력 같음 (서든데스 자리)' : '10분 끝, 남은 타워 체력 비교';
    }
  }
}
const r1 = v => Math.round(v * 10) / 10, r2 = v => +(+v || 0).toFixed(2);
// 보내기용으로 줄이기. 주속성은 내 것과 끝난 뒤에만 보낸다 (상대 주속성은 비밀)
function pack(p, showEl) {
  return [r1(p.x), r1(p.y), +p.fx.toFixed(3), +p.fy.toFixed(3), r1(p.hp), +p.dashT.toFixed(3), +p.dx.toFixed(3), +p.dy.toFixed(3), p.dv, p.seq, p.lv, p.exp, p.mhp,
    JOBI.indexOf(p.job), p.sk.map(x => [SKI.indexOf(x.id), x.lv, ELS.indexOf(x.el), r2(x.cd), x.pw || 0, x.ef || 0]), p.ult ? [SKI.indexOf(p.ult.id), r2(p.ult.cd)] : 0,
    [p.slow, p.slowK, p.stun, p.shield, p.orb, p.orbN, p.focus, p.burn, p.kt, p.lock, p.dg, p.dgT, p.inv, p.pf, p.wnd].map(r2),
    [p.pk.q.length, p.pk.of, p.pk.rr, p.pk.q[0] || ''], showEl ? ELS.indexOf(p.el) : -1, p.mv,
    p.v2 ? [r1(p.mp), p.mmp, p.so.map(e => ELS.indexOf(e)), r1(p.bar), r2(p.barT), r2(p.sprint || 0), r2(p.teleT), r2(p.tdx || 0), r2(p.tdy || 0), p.tp || 0, r2(p.psn || 0), r2(p.crs || 0), r2(p.hide || 0), r2(p.refl || 0)] : 0];
}
function unpack(a) {
  const st = a[16];
  const o = { x: a[0], y: a[1], fx: a[2], fy: a[3], hp: a[4], dashT: a[5], dx: a[6], dy: a[7], dv: a[8], seq: a[9], lv: a[10], exp: a[11], mhp: a[12],
    job: JOBI[a[13]], sk: a[14].map(v => ({ id: SKI[v[0]], lv: v[1], el: ELS[v[2]], cd: v[3], pw: v[4] || 0, ef: v[5] || 0 })), ult: a[15] ? { id: SKI[a[15][0]], cd: a[15][1] } : null,
    slow: st[0], slowK: st[1], stun: st[2], shield: st[3], orb: st[4], orbN: st[5], focus: st[6], burn: st[7], kt: st[8], lock: st[9], dg: st[10], dgT: st[11], inv: st[12], pf: st[13], wnd: st[14],
    pk: { n: a[17][0], of: a[17][1], rr: a[17][2], q0: a[17][3] }, el: a[18] >= 0 ? ELS[a[18]] : '', mv: a[19] || '' };
  const v = a[20];
  if (v) { Object.assign(o, { v2: 1, mp: v[0], mmp: v[1], so: v[2].map(k => ELS[k]), bar: v[3], barT: v[4], sprint: v[5], teleT: v[6], tdx: v[7], tdy: v[8], tp: v[9], psn: v[10], crs: v[11], hide: v[12] || 0, refl: v[13] || 0, pend: null }); o.el = bodyEl(o); }
  return o;
}
const pkCount = p => p.pk.q ? p.pk.q.length : p.pk.n;
const pkFirst = p => p.pk.q ? p.pk.q[0] : p.pk.q0;

// node에서 불러 쓸 때 (봇 시뮬레이션)
if (typeof module !== 'undefined') module.exports = { mkTowers, frontTower, CAMPS, GATES, GATE_N, LANE_T, LANE_B, randLoad, cleanLoad, SOD, soN, SO_LV, EL5, newState, stepMove, useSkill, stepWorld, pack, unpack, SK, ELS, JOB, DT, dist, towerPos, TOWER_X, H, W, pickOf, EXP_NEED, ULT_LV, threatDir, DG_MAX, WAVE_N, MT, SK2, ULT_K, LOAD_N, manaOf };
