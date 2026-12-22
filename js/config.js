// 설정 표 (v43, 설정 페이지 ①): 게임 수치를 이 한곳에 모은다. 값을 바꾸면 게임에 들어간다.
// 브라우저와 node(봇 시험) 양쪽에서 돈다 → window·document·three.js를 쓰지 않는다. 게임 파일 중 맨 먼저 불러온다.
// rules.js가 불러올 때 이 표를 읽는다. 실행 중에 바꿀 때는 cfgSet({ hero: { speed: 300 } })처럼 바꿀 칸만 넘긴다 (rules.js가 다시 읽음).
// 스킬 카드 수치는 skills.js(SKILL_CARDS), 손맛(멈칫·흔들림 등)은 feel.js(FEEL)에 따로 한곳씩 있다.
// 거리 단위: 1칸 = 40. 시간: 초. 비율: 0.1 = 10%
const CFG = {
  // 맵: 모드별 [가로, 세로, 위쪽 끝, 아래쪽 끝]
  map: {
    size: { pvp: [1670, 1000, 100, 900], wave: [1360, 1540, 100, 1440], arena: [1200, 1200, 40, 1160], boss: [1200, 1200, 40, 1160] },
    start: 238,       // 대전 시작 자리 (맵 끝에서)
    waveStart: 138    // 웨이브 시작·다시 살아나는 자리 (가운데 타워 오른쪽으로)
  },
  // 영웅
  hero: {
    speed: 260, r: 20,                     // 이동 속도, 몸 크기(반지름)
    hp: 100, hpLv: 25,                     // 체력, 레벨마다 늘어나는 체력 (피해도 같은 비율로 커짐)
    mp: 100, mpReg: 4,                     // 마나, 초당 마나 회복
    atkCd: 0.8, atkDmg: 4, atk0: 0.4,   // 자동 공격 간격·피해, 처음 공격까지
    atkRng: 80, atkRngMage: 200, atkRngArcher: 240,   // 전사 2칸, 마법사 5칸, 궁수 6칸
    vsMinion: 2.5, vsTower: 3, minionVsP: 0.4,       // 영웅이 미니언·타워에 주는 피해 배수, 미니언이 영웅에게 주는 배수
    calmT: 5, calmHeal: 0.01,              // 안 맞고 이만큼 지나면 초당 최대 체력의 이 비율 회복
    hideSpd: 0.2,                          // 은신 중 이동 속도 +
    perfT: 0.15, pfT: 1.5, pfK: 1.3        // 구르기: 구른 뒤 이 시간 안에 맞으면 완벽 회피 → 이 시간 동안 다음 스킬 피해 ×
  },
  // 성장 (라인전·웨이브. 아레나는 레벨업 없음)
  level: {
    start: 2,                              // 라인전: 시작할 때 고르는 스킬 수. 나머지 칸은 레벨업 카드(새 스킬 3장 중 1장)로 채운다 (시안 40)
    max: 18, expA: 30, expB: 12,           // 최대 레벨, 다음 레벨까지 경험치 = expA + expB × 지금 레벨
    cards: 3, pickMax: 3, rerolls: 2, skMax: 5,   // 카드 장 수, 쌓이는 카드 한도(넘으면 아무거나), 다시 뽑기, 스킬 최고 단계
    pw: 0.15, efCd: 0.92, efMana: 0.9, aura: 0.2, hpCard: 30,   // 위력 카드 +15%, 효율 카드 쿨 ×0.92·마나 ×0.9, 오라 강화 +20%, 체력 카드 +30
    soLv: [5, 10, 15],                     // 속성 소켓이 열리는 레벨
    share: 350                             // 미니언이 죽을 때 이 거리 안의 상대 영웅은 경험치 절반
  },
  // 타워
  tower: {
    x: 113,                                // 맵 끝에서 타워까지
    pvp: [[113, 2000, 'n']],               // 대전 타워 [맵 끝에서, 체력, 종류] (팀마다 본진 하나)
    range: 230, cd: 1, r: 34,              // 사거리, 공격 간격, 크기
    waveHp: 3000, waveDmg: 40,             // 웨이브 가운데 타워 체력, 미니언에게 한 방 최대
    vsHero: 0.08, vsMinion: 0.4,           // 한 방 피해 = 최대 체력의 이 비율
    escort: 260, noEscort: 0.3             // 이 거리 안에 우리 미니언이 없으면 타워 피해 ×0.3
  },
  // 미니언·몬스터·소환수 종류: hp 체력, dmg 피해, rng 사거리, cd 공격 간격, spd 속도, r 크기, exp 경험치, sp 특수 공격 간격, aggro 쫓기 시작 거리
  mon: {
    m: { hp: 45, dmg: 5, rng: 42, cd: 1, spd: 95, r: 12, exp: 20 },                       // 미니언: 근접
    r: { hp: 30, dmg: 6, rng: 150, cd: 1.3, spd: 95, r: 11, exp: 18 },                     // 미니언: 원거리
    b: { hp: 120, dmg: 12, rng: 170, cd: 1.4, spd: 80, r: 17, exp: 50 },                   // 미니언: 공성 (2026-12-21 어깨 대포로 멀리서 쏨, 예전 52 · 타워 사거리 230보다 짧게)
    z: { hp: 40, dmg: 5, rng: 40, cd: 1.1, spd: 90, r: 13, exp: 7 },                       // 웨이브: 근접 졸개
    a: { hp: 28, dmg: 6, rng: 270, cd: 1.7, spd: 85, r: 12, exp: 7, aggro: 300 },          // 웨이브: 궁수 (피할 수 있는 탄)
    c: { hp: 60, dmg: 8, rng: 40, cd: 1.2, spd: 100, r: 15, exp: 11, sp: 4.5 },            // 웨이브: 돌격병 (바닥 예고 뒤 돌진)
    e: { hp: 300, dmg: 10, rng: 50, cd: 1.3, spd: 80, r: 21, exp: 60, sp: 4, aggro: 320 }, // 웨이브: 정예 (내려찍기)
    B: { hp: 1000, dmg: 14, rng: 60, cd: 1.5, spd: 72, r: 32, exp: 200, sp: 3.2, aggro: 600 }, // 웨이브: 보스 (내려찍기 + 긴 충격파)
    L: { hp: 0, dmg: 0, rng: 0, cd: 1, spd: 0, r: 60, exp: 0 },                            // 보스 협동전: 재의 사자왕 (수치는 아래 boss)
    j: { hp: 110, dmg: 6, rng: 40, cd: 1.2, spd: 120, r: 15, exp: 22 },                    // 숲 캠프: 젤리
    K: { hp: 900, dmg: 14, rng: 55, cd: 1.5, spd: 110, r: 30, exp: 150 },                  // 숲 캠프: 두꺼비 왕
    T: { hp: 40, dmg: 4, rng: 450, cd: 1, spd: 0, r: 16, exp: 0 },                          // 소환: 마력 포탑
    S: { hp: 30, dmg: 3, rng: 40, cd: 1, spd: 150, r: 12, exp: 0 },                          // 소환: 해골 병사
    P: { hp: 25, dmg: 4, rng: 400, cd: 1.2, spd: 140, r: 12, exp: 0 },                       // 소환: 해골 궁수 (2026-12-21 정령 궁수에서 바꿈)
    G: { hp: 90, dmg: 5, rng: 40, cd: 1.4, spd: 90, r: 18, exp: 0 },                        // 소환: 바위 골렘
    H: { hp: 20, dmg: 0, rng: 0, cd: 1, spd: 210, r: 10, exp: 0, heal: 1 },                // 소환: 수호 정령 (싸우지 않고 주인을 고침)
    W: { hp: 15, dmg: 3, rng: 36, cd: 0.8, spd: 200, r: 11, exp: 0 },                       // 소환: 늑대
    X: { hp: 120, dmg: 0, rng: 0, cd: 1, spd: 0, r: 18, exp: 0 },                           // 소환: 허수아비 (적을 끌어모음)
    F: { hp: 20, dmg: 5, rng: 26, cd: 0.4, spd: 420, r: 12, exp: 0, fly: 1 },                // 소환: 사냥매 (하늘)
    // 시안 40 새 몬스터 (웨이브). fly = 하늘 (땅 스킬 gnd에 안 맞고 땅 몬스터와 부딪히지 않음)
    v: { hp: 14, dmg: 4, rng: 34, cd: 1.1, spd: 150, r: 11, exp: 3, fly: 1, aggro: 420 },    // 꼬마박쥐: 셋이 갈지자
    y: { hp: 30, dmg: 7, rng: 36, cd: 1.6, spd: 120, r: 13, exp: 9, sp: 4, fly: 1, aggro: 420 },  // 쏜살벌: 겨눈 뒤 돌진, 빗나가면 1초 멈춤
    o: { hp: 34, dmg: 60, rng: 30, cd: 1, spd: 55, r: 16, exp: 9, fly: 1, burst: [110, 40] },     // 펑펑풍선: 타워에 닿으면 터짐. burst = 먼저 터뜨리면 [범위, 다른 몬스터 피해]
    D: { hp: 620, dmg: 11, rng: 220, cd: 1.8, spd: 85, r: 30, exp: 150, sp: 7, fly: 1, aggro: 700, tire: 3, tireK: 1.3 },  // 꼬마용: 불을 뿜고 tire초 내려앉음 (그동안 피해 ×tireK)
    u: { hp: 42, dmg: 7, rng: 46, cd: 1, spd: 130, r: 14, exp: 10, up: 2.4, aggro: 520 },          // 두더지: 땅속으로 와서 튀어나옴, up초 뒤 다시 땅속
    q: { hp: 85, dmg: 8, rng: 42, cd: 1.4, spd: 62, r: 18, exp: 13, front: 0.2, turn: 1.6 }        // 방패거북: 앞에서 맞으면 피해 ×front, turn = 도는 빠르기(초당 라디안)
  },
  // 보스 협동전 (2026-12-22, 만드는 중 · 지금은 1단계만). 피해는 모두 "맞는 사람 최대 체력의 비율"
  boss: {
    r: 440, spawn: 270,                    // 싸움터 반지름, 가운데에서 시작 자리까지
    hp: 20000, part: 0.2,                  // 1명당 보스 체력, 그중 지금 만든 몫 (1단계 = 100 → 80%)
    lv: 5,                                 // 영웅 시작 레벨 (속성 카드 1장과 함께)
    grace: 0.1,                            // 봐주는 시간: 공격이 떨어진 뒤 이만큼 안에 벗어나거나 막으면 안 맞은 것 (손님 화면이 조금 늦어서)
    intro: 5, first: 1, gap: 4,            // 깨어나는 시간, 깨어난 뒤 첫 공격까지, 공격이 끝난 뒤 다음 공격까지
    slam: { t: 1.2, r: 120, d: 0.25 },       // 내려치기 (빨강): 예고 초, 반지름, 피해
    sweep: { t: 1.1, r: 260, ang: 1.0472, d: 0.25 },   // 휩쓸기 (빨강): ang = 가운데에서 한쪽 끝까지 (60도 → 모두 120도)
    mark: { t: 2, r: 40, d: 0.6, every: 15, again: 30, ok: 0.4 },   // 강한 한 방 (노랑): every초마다, 같은 사람은 again초 뒤, 잃은 체력이 ok 아래면 잘 막은 것
    bite: { every: 4, r: 200, d: 0.03 },   // 기본 공격
    sumD: 0.5,                             // 소환수가 맞으면 잃는 체력
    tired: 4, tiredK: 1.5,                 // 지침: 시간, 받는 피해 배수
    antiT: 3,                              // 보스전의 안티: 이만큼 켜지고 한 번 막으면 깨진다
    stag: { max: 100, grow: 1.25, hold: 10, push: 8, slow: 3 }   // 흔들림: 가득 차는 점수, 다음부터 배수, 묶기 1초·밀기 한 번·둔화 한 번 점수
  },
  // 라인전 미니언 줄: 웨이브마다 체력·피해 +6%
  lane: { grow: 0.06 },
  // 혼자 웨이브
  wave: {
    n: 30, gap: 6, max: 36, first: 5,      // 웨이브 수, 다 잡으면 이만큼 뒤 다음, 아니면 이 간격, 처음 웨이브까지
    hp: 0.7,                               // 웨이브 몬스터 체력 배수
    cnt0: 3, cntK: 0.47, cntMax: 16,        // 한 웨이브 마리 수 = cnt0 + 웨이브 × cntK (많아도 cntMax)
    from: { v: 4, u: 4, o: 5, y: 6, q: 7 }, // 새 몬스터가 처음 나오는 웨이브 (시안 40)
    hpK: 0.045, dmgK: 0.03, expK: 0.02,     // 웨이브마다 체력·피해·경험치 + (30웨이브로 늘리며 완만하게, 봇 20판: 예전 20웨이브와 같은 어려움)
    rsp0: 5, rspK: 0.25                    // 쓰러지면 다시 살아나는 시간 = rsp0 + 웨이브 × rspK
  },
  // 숲 캠프: [x, y, 종류, 마리 수, 다시 나오는 초]
  // 오라 얻기 (2026-12-22 사용자): 숲 캠프를 다 잡거나 웨이브 보스를 잡으면 오라 카드 3장 중 1장. t 켜져 있는 시간(초) · big 두꺼비왕·보스가 주는 단계 · max 같은 오라를 또 고를 때 최고 단계
  aura: { t: 90, big: 3, max: 5 },
  camp: {
    at: {
      pvp: [[601, 225, 'j', 2, 60], [1069, 225, 'j', 2, 60], [601, 775, 'j', 2, 60], [1069, 775, 'j', 2, 60], [835, 206, 'K', 1, 90]],
      wave: [[350, 440, 'j', 2, 60], [1010, 440, 'j', 2, 60], [350, 1100, 'j', 2, 60], [1010, 1100, 'j', 2, 60]]
    },
    first: 20, leash: 320,                 // 처음 나오는 시간, 캠프에서 이만큼 멀어지면 돌아감
    waveK: 0.05, timeK: 0.8                // 세지는 정도: 웨이브 모드는 웨이브마다 +5%, 대전은 경기 끝까지 +80%
  },
  // 소환수 (걷는 것): 주인 둘레 aggro 안 적과 싸움, 주인이 그 적에게서 keep 넘게 멀어지면 돌아옴, 한 번에 max개까지
  summon: { aggro: 300, keep: 400, max: 5,
    // 해골 진형 (2026-12-21): 해골 병사+해골 궁수 카드를 둘 다 들면. 가 atk 궁수 공격 빠르기·def 병사 피해 감소, 나 markT 표시 시간·markDmg 표시된 적에게 화살 배수, 다 life 더 남는 초·burstK 터질 때 피해(소환수 피해의 배수)·burstR 범위
    syn: { atk: 1.3, def: 0.2, markT: 3, markDmg: 1.5, life: 4, burstK: 2, burstR: 70 } },
  // 넉백 (아레나만): 공격 스킬 = base × (1 + 준비 초 × w) ÷ 맞히는 횟수 × mul
  kb: {
    mul: 2, base: 40, w: 6,
    stag: 0.3,                             // 맞고 밀리면 휘청 (걷기·스킬 못 함)
    magma: 60,                             // 마그마가 닿는 동안 미는 세기
    shield: 0.3, frz: 1.5                  // 방패 막기 중 ×0.3, 얼음 감옥 중 ×1.5
  },
  // 아레나 1:1
  arena: {
    r0: 440, out: 520, min: 200,           // 안전한 땅 반지름, 바깥 벽(용암 끝), 가장 작게 줄어든 땅
    shrinkT: 15, shrinkV: 6,               // 라운드 시작 이만큼 뒤부터 땅이 초당 이만큼 줄어듦
    closeT: 90, closeV: 6, closeK: 0.1,    // 라운드가 이만큼 길어지면 남은 땅도 초당 이만큼 줄어 가운데까지 용암. 다 덮인 뒤에는 용암 피해가 초당 +10%씩 세짐 (2026-12-22, 라운드가 반드시 끝나게)
    lava: 0.1,                             // 용암 위에서 초당 최대 체력의 이 비율 피해
    hpk: 1, wins: 2,                       // 체력 배수, 이기는 데 필요한 라운드 수 (2 = 3판 2선승)
    hold: 2, spawn: 200,                   // 라운드 시작 전 멈춤, 가운데에서 시작 자리까지
    // 라운드 사이 스탯 판 (v42): PTS 판마다 점수 · MAX 한 칸 최대 · FIRST 처음 열리는 라운드 · TIME 판 시간 · SWAP 스킬 모두 바꾸기 시간(0이면 안 바꿈, 시안 40) · CAM 쓰러뜨림 카메라(초)
    // KB 밀기 +10%/점 · STG 휘청 +0.05초/점 · RNG 범위 +6%/점 · PW 세기 +10%/점 · CD 쿨 -5%/점 · AURA 오라 세기 +20%/점
    st: { PTS: 15, MAX: 5, FIRST: 2, TIME: 20, SWAP: 40, CAM: 2.9, KB: 0.10, STG: 0.05, RNG: 0.06, PW: 0.10, CD: 0.05, AURA: 0.20 }
  },
  // 시간 (라인전)
  time: { game: 600, firstWave: 15, waveT: 30 },   // 경기 길이, 첫 미니언 줄, 미니언 줄 간격
  // 속성
  el: {
    win: 1.3, lose: 0.75, same: 0.85,      // 상성 피해 배수: 유리, 불리, 같은 속성
    // 소켓 효과 [1개, 2개, 3개]
    so: {
      fire: { t: [3, 4, 4], d: [2, 3, 4] }, ice: { k: [0.2, 0.35, 0.5], t: [1, 1.5, 2] }, thunder: { c: [0.25, 0.4, 0.55], n: [1, 2, 3], d: [4, 4, 6] },
      wind: { push: [20, 30, 40], sp: [0.05, 0.1, 0.15] }, earth: { c: [0.15, 0.25, 0.35], t: [0.3, 0.4, 0.5] }, poison: { max: [6, 10, 15], d: [0.5, 0.7, 1] },
      light: { k: [0.05, 0.09, 0.13] }, dark: { k: [0.08, 0.14, 0.2] }
    }
  }
};
const CFG_DEF = JSON.parse(JSON.stringify(CFG));   // 처음 값 (되돌리기용)
const CFG_BOT_KEY = 'sfa-bot-cfg';   // 적용을 확정한 뒤 혼자 하는 판에서 읽는 값
// 바꿀 칸만 덮어쓴다. 묶음(객체)은 그 자리에서 고치고, 숫자·목록은 바꿔 넣는다. 없던 칸은 새로 생긴다
function cfgMerge(t, o) {
  for (const k in o) {
    const v = o[k], isObj = x => x && typeof x === 'object' && !Array.isArray(x);
    if (isObj(v) && isObj(t[k])) cfgMerge(t[k], v);
    else t[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
  }
  return t;
}
// 설정 페이지·방장 설정 (v44): 받은 설정에서 표에 있는 칸만 남긴다 (숫자는 숫자로, 목록은 같은 길이로, 글자는 처음 값 그대로)
function cfgClean(o, d) {
  d = d || CFG_DEF;
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x), num = x => typeof x === 'number' && isFinite(x);
  const arr = (v, dv) => Array.isArray(v) && v.length === dv.length && v.every((x, i) => Array.isArray(dv[i]) ? arr(x, dv[i]) : typeof dv[i] === 'number' ? num(x) : true);
  const fix = (v, dv) => v.map((x, i) => Array.isArray(dv[i]) ? fix(x, dv[i]) : typeof dv[i] === 'number' ? x : dv[i]);
  const r = {};
  if (!isObj(o)) return r;
  for (const k in o) {
    if (!(k in d)) continue;
    const v = o[k], dv = d[k];
    if (isObj(dv)) { const c = cfgClean(v, dv); if (Object.keys(c).length) r[k] = c; }
    else if (Array.isArray(dv)) { if (arr(v, dv)) r[k] = fix(v, dv); }
    else if (typeof dv === 'number' && num(v)) r[k] = v;
  }
  return r;
}
// 처음 값과 다른 칸만 뽑는다 (목록은 하나라도 다르면 통째로) → 저장·내보내기·방장 전송에 쓴다
function cfgDiff(c, d) {
  d = d || CFG_DEF;
  const r = {};
  for (const k in d) {
    if (!(k in c)) continue;
    const v = c[k], dv = d[k];
    if (dv && typeof dv === 'object' && !Array.isArray(dv)) { const x = cfgDiff(v || {}, dv); if (Object.keys(x).length) r[k] = x; }
    else if (JSON.stringify(v) !== JSON.stringify(dv)) r[k] = JSON.parse(JSON.stringify(v));
  }
  return r;
}
if (typeof module !== 'undefined') module.exports = { CFG, CFG_DEF, cfgMerge, cfgClean, cfgDiff };
