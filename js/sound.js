// 배경음·효과음 (시안 47, 사용자 결정 2026-12-23 "추천대로"): 배경음 5곡, 효과음 짝 표, 소리 크기, 방향·거리
// 소리만 다룬다 (규칙·통신은 안 건드린다). feel.js의 feelEv·feelFrame과 ui.js가 부른다. 곡과 크기 맞춤은 시안공유/시안47-배경음효과음/만들기 에서 만든다
// 사건마다 겹쳐 내는 소리: [플링크FX 이름, 세기, 늦게 시작(초)]. 세기는 폰 스피커(낮은 소리가 잘 안 남)에서도 고르게 들리도록 맞춘 값
const SNDS = {
  hit0: [['hit-light', 0.35], ['slap', 0.15]],                                              // 약하게 맞힘
  hit2: [['sword-hit', 0.73], ['punch', 0.49]],                                             // 세게 맞힘
  hurt: [['hurt', 0.48], ['slap', 0.26]],                                                   // 내가 맞음
  blk: [['metal-clang', 0.69]],                                                             // 막음
  dodge: [['swipe', 0.61], ['ding-correct', 0.41, 0.05]],                                   // 완벽 회피
  knock: [['slide', 0.67], ['debris', 0.37, 0.05]],                                         // 밀려남
  slash: [['swing', 0.57], ['sword-clash', 0.19, 0.05]],                                    // 베기
  bolt: [['laser-soft', 0.4], ['enchant', 0.34]],                                           // 마법 탄
  arrow: [['bow-twang', 0.52], ['whoosh', 0.23, 0.03]],                                     // 화살
  fire: [['fireball', 0.63], ['ignite', 0.35]],                                             // 불
  ice: [['ice', 0.54], ['glass-break', 0.27, 0.08]],                                        // 얼음
  zap: [['zap', 0.39], ['thunder-crack', 0.5, 0.02]],                                       // 번개
  dark: [['curse', 0.77], ['whisper', 0.6]],                                                // 저주
  summon: [['summon', 1.5]],                                                                // 소환
  shield: [['shield-on', 0.9]],                                                             // 보호막
  tele: [['teleport', 0.68], ['dash', 0.34]],                                               // 순간이동
  dispel: [['dispel', 0.5], ['shield-off', 0.2]],                                           // 디스펠
  maul: [['metal-clang', 1.04], ['rock-crumble', 1.34, 0.04]],                              // 타워 치기
  lv: [['level-up', 0.74]],                                                                 // 레벨 업
  card: [['card-place', 0.58], ['enchant', 0.36, 0.05]],                                    // 카드 고르기
  star: [['ding-correct', 0.5]],                                                            // 보스 별 하나 (시안 98)
  last: [['coin-soft', 0.26]],                                                              // 미니언 막타
  thit: [['stone-drop', 0.51], ['debris', 0.32, 0.03]],                                     // 타워가 맞음
  tdie: [['explosion', 0.57], ['crate-break', 0.76, 0.04], ['debris', 0.76, 0.1], ['rock-crumble', 0.76, 0.15]],   // 타워 부서짐
  wv: [['round-start', 0.76], ['growl-small', 0.57, 0.1]],                                  // 웨이브 시작
  wc: [['success', 0.64]],                                                                  // 웨이브 막음
  die: [['body-fall', 1.13], ['power-down', 1.13, 0.08]],                                   // 쓰러짐
  win: [['victory', 1.2]],                                                                  // 승리
  lose: [['lose', 1.07]],                                                                   // 패배
  btn: [['click', 0.39]],                                                                   // 버튼 누름
  open: [['menu-open', 0.53]],                                                              // 창 열기
  no: [['locked', 0.47]],                                                                   // 못 씀 (마나 부족)
  cd: [['ring', 0.23]],                                                                     // 스킬 다시 찼음
  // 시안의 32가지에 없던 자리
  move: [['dash', .4], ['whoosh', .4]],                                                      // 질주·구르기
  earth: [['rock-crumble', .8], ['step-heavy', .5], ['debris', .3, .04]],                     // 땅 가르기·흔들기
  blast: [['explosion', .6], ['debris', .7, .04], ['crate-break', .4, .04]],                  // 유성·폭탄이 터질 때
  splash111: [['splash', .7], ['water-drop', .3, .05]], step111: [['step-stone', .3]],         // 차가운 물에 빠짐 · 이어 피하기 발소리 (시안 111)
  ready: [['charge-up', .35]]                                                                // 힘을 모으는 동안
};
const SND_BIG = new Set(['hit2', 'maul', 'tdie', 'die', 'win', 'blast']);   // 이 소리가 나면 배경음이 잠깐 작아진다
// 스킬 → 쓸 때 나는 소리. 여기 없으면 bolt. 새 스킬 카드를 만들면 여기에도 넣는다
const SK_SND = {};
for (const [k, l] of Object.entries({
  slash: 'smash whirl stab vamp thrust rush boomer counter finish flip backst edge leo eagle',
  bolt: 'mbolt split bounce homing tBolt gravity stars orb ball',
  arrow: 'arrows buck spear snipe rain hook chain leap tStun rope wire recoil fstar vital',
  fire: 'magma drop spread tnt siege ember fwork lens',
  ice: 'freeze wall tide icetag cloud mire',
  zap: 'strike bolt tZap jam',
  dark: 'tCurse drain silence tBurn stealth shadow frog revw black veil cage',
  summon: 'spirit skel sprite wolf golem ward turret hawk dummy trap zeal',
  shield: 'barrier guard mirror hold rebuild rooted ward gates bare duel',
  tele: 'tele blink2 swap rewind pass pal iorb',
  dispel: 'anti dispel',
  maul: 'hammer maul heavy drum bear',
  earth: 'fissure tremor giant pillar',
  move: 'sprint roll ghost twist shout'
})) for (const id of l.split(' ')) SK_SND[id] = k;
const skRate = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 97; return .9 + h / 97 * .2; };   // 같은 종류라도 스킬마다 음 높이가 조금 다르다
const SND_OLD = { explosion: 'blast', 'hit-heavy': 'hit2', 'sword-hit': 'blk' };   // boss.js가 예전 이름으로 부르는 소리

// ---------- 크기 (기기에 저장) ----------
const Vol = { m: 80, s: 100 }, Mute = { m: false, s: false };   // 배경음·효과음 0~100, 스피커 아이콘으로 끈 것 (크기는 그대로 기억한다)
try { const v = JSON.parse(localStorage.getItem('sfa-vol')); for (const k of ['m', 's']) if (v && v[k] >= 0 && v[k] <= 100) Vol[k] = +v[k]; if (v && v.off) for (const k of ['m', 's']) Mute[k] = !!v.off[k];
  if (localStorage.getItem('sfa-sound') === '0') { Mute.m = Mute.s = true; saveVol(); } localStorage.removeItem('sfa-sound');   // 예전 "소리 끄기"(v86까지)를 켜 둔 기기
} catch (e) {}
function saveVol() { try { localStorage.setItem('sfa-vol', JSON.stringify({ ...Vol, off: Mute })); } catch (e) {} }
const quiet = k => Mute[k] || !Vol[k], volOf = k => Mute[k] ? 0 : (Vol[k] / 100) ** 2;   // 귀에는 제곱이 고르게 들린다
function setVol(k, v) { Vol[k] = Math.max(0, Math.min(100, Math.round(v))); saveVol(); if (window.SFX) SFX.volume(FEEL.vol * volOf('s')); }

// ---------- 효과음 ----------
const sndLast = {};
// o: v 세기, gap 이 시간(ms) 안에는 다시 안 냄, x·y 싸움터 자리(왼쪽·오른쪽, 멀면 작게), rate 음 높이
function snd(id, o = {}) {
  const L = SNDS[id]; if (!L || quiet('s') || !window.SFX) return;
  const n = performance.now(); if (o.gap && n - (sndLast[id] || -1e9) < o.gap) return; sndLast[id] = n;
  let v = o.v ?? 1, pan = 0;
  if (o.x !== undefined && Game.s) {
    const p = scr(X(o.x), 1, Z(o.y)), h = HV[Game.me]; pan = Math.max(-.6, Math.min(.6, (p[0] / VW * 2 - 1) * .6)); if (!Number.isFinite(pan)) pan = 0;
    if (h) v *= Math.max(.35, Math.min(1, 1.2 - Math.hypot(o.x - h.x, o.y - h.y) / U * .05));   // 네 칸까지는 그대로, 열일곱 칸쯤이면 가장 작게
  }
  const rate = (o.rate || 1) * (1 + (Math.random() - .5) * FEEL.pitch), k = Math.random() * SND_TAKES | 0;
  try { for (const [name, g, d] of L) SFX.play(name, { volume: g * v, rate, pan, delay: d || 0, variant: k, cooldown: .02 }); } catch (e) {}
  if (SND_BIG.has(id) && v > .6) Bgm.duck();
}
const SND_TAKES = 2;   // 소리마다 미리 만들어 두는 가짓수
const skSnd = (id, o) => snd(SK_SND[bid(id)] || 'bolt', { ...o, rate: skRate(id) });

// ---------- 배경음: 평소 곡과 위급 겹을 같은 순간에 시작하고, 위급은 크기만 올린다 ----------
const Bgm = (() => {
  const SEC = { lobby: 91.428571, lane: 71.111111, arena: 55.652154, wave: 80, boss: 53.333333 }, PAD = .25, RATE = 32000, MAX = .77;   // PAD: 파일 앞뒤에 붙인 여유, RATE: 메모리를 아끼는 재생용 표본 수
  let C = null, out = null, dk = null, cur = null, want = '', hot = false, touched = false, retry = 0, tok = 0;
  for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => { touched = true; }, { capture: true, once: true });
  function open() {
    if (C) return true; if (!touched || !window.SFX) return false;
    try { C = SFX.context(); out = C.createGain(); out.gain.value = 0; dk = C.createGain(); const k = C.createDynamicsCompressor(); k.threshold.value = -9; k.ratio.value = 12; k.attack.value = .003; k.release.value = .15; out.connect(dk).connect(k).connect(C.destination); } catch (e) { C = null; return false; }
    return true;
  }
  async function get(f) {
    const r = await fetch('music/' + f + '.mp3'); if (!r.ok) throw new Error(f); const b = await r.arrayBuffer();
    const D = window.OfflineAudioContext ? new OfflineAudioContext(2, 1, RATE) : C; return new Promise((ok, no) => { const p = D.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); });
  }
  function stop(f) { tok++; if (!cur) return; const c = cur, t = C.currentTime; cur = null; c.g.gain.setTargetAtTime(0, t, f / 3); c.src.forEach(s => { try { s.stop(t + f * 1.6); } catch (e) {} }); }
  async function start(id) {
    const my = tok; let L; try { L = await Promise.all((id === 'lobby' ? ['lobby'] : [id, id + '-hot']).map(get)); } catch (e) { if (my === tok) { want = ''; retry = performance.now() + 15000; } return; }   // 못 받으면 15초 뒤에 다시
    if (my !== tok || want !== id) return;
    const g = C.createGain(), h = C.createGain(), t = C.currentTime + .08; g.gain.value = 0; g.gain.setTargetAtTime(1, t, .25); h.gain.value = hot ? 1 : 0; g.connect(out); h.connect(g);
    cur = { id, g, h, src: L.map((b, i) => { const s = C.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = PAD / 2; s.loopEnd = PAD / 2 + SEC[id] / (i ? 2 : 1); s.connect(i ? h : g); s.start(t, PAD); return s; }) };   // 위급 겹은 절반 길이라 두 번 돌면 딱 맞는다
  }
  return {
    // 매 장면: 지금 나와야 할 곡(없으면 '')·위급·작게
    want(id, hotNow, low) {
      if (!open() || C.state !== 'running') return;
      if (quiet('m')) id = '';
      if (id !== want && performance.now() > retry) { stop(id ? .5 : 1.2); want = id; if (id) start(id); }
      if (hotNow !== hot) { hot = hotNow; if (cur) cur.h.gain.setTargetAtTime(hot ? 1 : 0, C.currentTime, .4); }
      const v = volOf('m') * MAX * (low ? .45 : 1); if (Math.abs(v - (out.v ?? -1)) > .001) { out.v = v; out.gain.setTargetAtTime(v, C.currentTime, .12); }
    },
    duck() { if (!C || !cur) return; const t = C.currentTime, g = dk.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.5, t, .02); g.setTargetAtTime(1, t + .22, .16); },
    hush(on) { if (C) try { on ? C.suspend() : C.resume(); } catch (e) {} },
    get now() { return { id: cur ? cur.id : '', want, hot, state: C ? C.state : '', vol: out ? out.gain.value : 0 }; }
  };
})();
document.addEventListener('visibilitychange', () => Bgm.hush(document.hidden));   // 다른 앱으로 가면 소리도 멈춘다

// ---------- 매 장면 (feel.js feelFrame): 곡 고르기, 위급 정하기, 승리·패배, 스킬 다시 참 ----------
const SF = { s: null, hot: 0, big: false, over: 0, cd: [] };
function soundFrame(dt) {
  const s = Game.s;
  if (s !== SF.s) { SF.s = s; SF.hot = 0; SF.big = false; SF.over = 0; SF.cd = []; }
  if (!s) { Bgm.want('lobby', false, false); return; }
  if (s.over) {   // 끝: 곡이 잦아들고 승리·패배 소리
    if (SF.over < .5 && SF.over + dt >= .5 && s.winner !== -1) snd((s.co ? s.winner === 0 : mySide(s.winner)) ? 'win' : 'lose');
    SF.over += dt; Bgm.want('', false, false); return;
  }
  if (tense(s)) SF.hot = 6; else SF.hot = Math.max(0, SF.hot - dt);   // 한번 급해지면 6초는 간다 (자꾸 바뀌지 않게)
  Bgm.want(s.mode === 'arena' || s.mode === 'wave' || s.mode === 'boss' ? s.mode : 'lane', SF.hot > 0, !!s.gp || !!s.camp || !!(s.bo && s.bo.rest > 0));
  const me = s.p[Game.me]; if (!me || !me.sk) return;
  me.sk.forEach((sl, k) => { const was = SF.cd[k]; SF.cd[k] = sl.cd > .05 ? { id: sl.id, t: Math.max(sl.cd, was && was.id === sl.id ? was.t : 0) } : null; if (was && !SF.cd[k] && was.id === sl.id && was.t >= 4 && me.hp > 0 && !s.gp) snd('cd', { gap: 150 }); });   // 4초 넘게 기다린 스킬만
}
function tense(s) {
  if (s.mode === 'arena') return !s.gp && s.hold <= 0 && s.rt > ARENA_SHRINK_T;               // 땅이 줄어들 때
  if (s.mode === 'boss') return s.bo.ph >= 2 && !(s.bo.rest > 0);                             // 2단계부터
  const low = tm => { let a = 0, b = 0; for (const t of s.t) if (t.tm === tm) { a += Math.max(0, t.hp); b += t.mhp; } return b > 0 && a / b < .35; };
  if (s.mode === 'wave') return SF.big || low(0);                                             // 정예·보스 웨이브, 내 타워가 위험할 때
  return low(0) || low(1) || s.time > GAME_T - 60;                                            // 어느 쪽이든 타워가 위험할 때, 마지막 1분
}

// ---------- 소리 창 (로비의 소리 단추, 싸움 중 소리 단추) ----------
const sndBox = document.createElement('div'); sndBox.id = 'sndBox'; sndBox.className = 'lb-dim'; sndBox.hidden = true;
sndBox.innerHTML = '<div class="lb-sheet" role="dialog" aria-label="설정"><h3>설정</h3><button class="lb-x" aria-label="닫기">✕</button>' +
  [['m', '배경음'], ['s', '효과음']].map(([k, n]) => '<div class="vol"><label>' + n + '<input type="range" min="0" max="100" step="5" data-v="' + k + '"><b></b></label><button type="button" data-q="' + k + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 9.500h3.500L12 5v14l-5-4.500H3.500z" fill="currentColor"/><path class="w" d="M15.500 9.200a4 4 0 0 1 0 5.600M18.200 6.600a7.600 7.600 0 0 1 0 10.800"/><path class="x" d="M16 9.500l5 5M21 9.500l-5 5"/></svg></button></div>').join('') + '<div id="sndBtns"></div></div>';   // #sndBtns: pad.js와 full.js의 단추가 들어간다
document.body.append(sndBox);
function drawSndBox() { sndBox.querySelectorAll('input[data-v]').forEach(i => { i.value = Vol[i.dataset.v]; i.nextElementSibling.textContent = Vol[i.dataset.v]; }); sndBox.querySelectorAll('[data-q]').forEach(b => { const k = b.dataset.q, q = quiet(k); b.classList.toggle('no', q); b.setAttribute('aria-label', (k === 'm' ? '배경음' : '효과음') + (q ? ' 켜기' : ' 끄기')); }); }
function flipSnd(k) { if (quiet(k)) { Mute[k] = false; setVol(k, Vol[k] || (k === 'm' ? 80 : 100)); if (k === 's') snd('hit2'); } else { Mute[k] = true; setVol(k, Vol[k]); } drawSndBox(); }   // 막대가 0이던 것은 처음 크기로 켠다
function openSnd(on) { sndBox.hidden = !on; if (on) drawSndBox(); }
sndBox.addEventListener('input', e => { const k = e.target.dataset.v; if (!k) return; Mute[k] = false; setVol(k, +e.target.value); drawSndBox(); });
sndBox.addEventListener('change', e => { if (e.target.dataset.v === 's') snd('hit2'); });   // 손을 떼면 그 크기로 한 번 들려준다
sndBox.addEventListener('click', e => { if (e.target === sndBox || e.target.closest('.lb-x')) openSnd(false); else { const b = e.target.closest('[data-q]'); if (b) flipSnd(b.dataset.q); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && !sndBox.hidden) openSnd(false); });
// 버튼 소리: 창을 여는 단추는 open, 나머지는 btn. 싸움 중의 스킬·카드 단추는 자기 소리가 따로 있다
const SND_OPEN = new Set(['lbStory', 'lbJoin', 'lbRoom', 'lbBot', 'lbSnd', 'btnSnd']);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b && !b.disabled && !b.closest('#pad,#cards')) snd(SND_OPEN.has(b.id) ? 'open' : 'btn', { gap: 60 }); }, true);
// 소리는 쉬는 틈에 미리 만들어 둔다 (싸움 중에 만들면 화면이 끊길 수 있다)
if (window.SFX) { setVol('s', Vol.s); SFX.preload([...new Set(Object.values(SNDS).flat().map(l => l[0]).concat('fire-crackle', 'confirm', 'charge-up'))], SND_TAKES); }
