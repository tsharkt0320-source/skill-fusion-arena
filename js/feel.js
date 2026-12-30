// 손맛 (시안 15·17 → v39): 타격감 · 시전 표시 · 시전 바 · 공격 모션 · 탄 판정 미리 보기 · 쇼크웨이브·색수차 · 진동 · 소리(플링크FX)
// 보이는 것·소리만 바꾼다 (규칙은 rules.js). render.js의 onEv가 feelEv를, ui.js의 frame이 feelHero·feelFx·feelPost·feelFrame을 부른다.
// 수치는 모두 아래 FEEL 한곳에 모았다 → 나중에 "토탈 시안"(실제 게임 위 조절판)에서 이 값만 고치면 된다
const FEEL = {
  tier: [9, 25],              // 피해가 9 이상이면 중간 타격, 25 이상이면 큰 타격
  flash: 0.09,                // 맞으면 몸이 하얗게 번쩍 (초)
  stop: [0, 0.05, 0.1],       // 히트 스톱 (그림이 멈칫, 초): 작음·중간·큼
  stopAll: 1,                 // 봇전만: 멈칫할 때 게임 전체도 멈춘다 (방 연결은 방장 시간을 건드리지 않음)
  stopFx: 0.08,               // 멈칫 동안 이펙트가 흐르는 빠르기
  shake: [0, 0.25, 0.45],     // 타격 흔들림: 작음·중간·큼
  shakeBig: 0.3,              // 센 공격만 흔들림: 한 사건의 흔들림이 이보다 작으면 뺀다 (큰 타격은 늘 흔들림)
  knockShake: 0.2,            // 밀려나기 시작할 때 흔들림·먼지
  spark: [5, 10, 16],         // 맞은 방향으로 튀는 불꽃 개수
  squash: [0.15, 0.18, 0.22], // 맞으면 찌그러짐 (초, 옆으로, 아래로)
  recoil: [0.15, 0.3],        // 맞으면 뒤로 움찔 (초, 칸)
  lunge: [0.2, 0.45],         // 기본 공격 때 몸 내밀기 (초, 칸)
  numSize: ['', '24px', '30px'], numPop: 1,   // 데미지 숫자: 크기(작음·중간·큼), 옆으로 튀어오르기
  slowDie: [0.25, 0.9],       // 봇전만: 쓰러질 때 슬로 모션 (빠르기, 초)
  wave: [0.45, 0.8, 1.2],     // 쇼크웨이브: 길이(초), 큰 타격 세기, 쓰러짐 세기
  ca: [0.45, 0.8, 1.2, 1.3, 3.2],   // 색수차: 내가 맞음 작음·중간·큼, 쓰러짐, 줄어드는 빠르기
  hap: [15, 35, 70],          // 진동(ms, 안드로이드): 내가 맞음 작음·중간·큼
  hapDie: [[90, 50, 90], [40, 30, 40]],   // 쓰러짐 진동: 나 · 상대
  tele: 1,                    // 탄 판정 미리 보기 (준비 중 바닥에 길)
  barMin: 0.1,                // 준비가 이만큼 이상이면 발밑 시전 바
  pitch: 0.14,                // 소리 높낮이 변주
  vol: 1                      // 소리 크기 (플링크FX 전체)
};

// ---------- 소리 켬·끔 (효과음 짝 표, 배경음, 크기는 sound.js) ----------
const sndAt = {};
function sfx(name, vol, gap) {   // 소리 이름을 바로 부르는 예전 방식 (boss.js). 새 짝이 있으면 그쪽으로
  if (SND_OLD[name]) return snd(SND_OLD[name], { v: vol, gap });
  if (quiet('s') || !window.SFX) return;
  const n = performance.now(); if (gap && n - (sndAt[name] || 0) < gap) return; sndAt[name] = n;
  try { SFX.play(name, { volume: vol || 1, rate: 1 + (Math.random() - 0.5) * FEEL.pitch }); } catch (e) {}
}
function drawSnd() { const b = $('btnSnd'); if (b) b.textContent = '⚙ 설정'; }
if (window.SFX) SFX.unlockAudio();   // 첫 터치·키를 누르면 소리가 열린다 (폰 브라우저 규칙)
$('btnSnd').onclick = () => openSnd(true);
drawSnd();

// ---------- 진동 ----------
const buzz = ms => { if (navigator.vibrate && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) try { navigator.vibrate(ms); } catch (e) {} };

// ---------- 히트 스톱 · 흰 번쩍 ----------
let HS = 0;   // 남은 멈칫 (그림만)
const feelFrozen = i => HS > 0 && !!HV[i];                                   // 멈칫 동안 영웅 그림을 멈춘다
const feelFx = () => (HS > 0 ? FEEL.stopFx : 1) * (Game.role === 'bot' ? Clock.ts : 1);   // 이펙트 흐르는 빠르기
const WHITE = new T3.MeshBasicMaterial({ color: 0xffffff });
const SOFT74 = new T3.MeshBasicMaterial({ color: 0xc98a7a });
function flashHero(h) {
  const bo = Game.s && Game.s.bo; if (bo) { const n = performance.now(); if (n - (h.flAt || -9e9) < 900) return; h.flAt = n; }   // 보스전: 자주 맞아도 0.9초에 한 번만, 하얀색 대신 옅은 붉은빛 (시안 74)
  h.fl = FEEL.flash; h.g.traverse(o => { if (o.isMesh && o.material && !o.material.transparent && !o.userData.m0) { o.userData.m0 = o.material; o.material = bo ? SOFT74 : WHITE; } }); }
function unflash(h) { h.g.traverse(o => { if (o.userData.m0) { o.material = o.userData.m0; delete o.userData.m0; } }); }

// ---------- 영웅 자세 (상자 영웅: 팔·몸통을 돌린다. 3D 모델은 hero.js의 동작을 쓴다) ----------
const GROUND = ['strike', 'drop', 'tremor', 'nova', 'quake', 'shout', 'line'];
function poseHero(h, dt) {
  const p = h.pose; p.t += dt; const w = Math.max(p.w, 0.12), k = p.kind, after = p.t - w, A = h.arms, T = h.torso;
  if (after > 0.32) { h.pose = null; return; }
  if (p.id === 'hammer') {
    const up = Math.min(1, p.t / Math.max(.01, w - .09)), down = Math.min(1, Math.max(0, (p.t - w + .09) / .09));
    stompPose(h, Math.sin(up * PI / 2) * (1 - down * down), after >= 0 ? Math.sin(PI * Math.min(1, after / .29)) : 0);
  } else if (k === 'spin') {
    if (after < 0) { A[1].rotation.x = -1.3; if (T) T.rotation.y = 0.9 * Math.min(1, p.t / w); }
    else { h.g.rotation.y = h.face + Math.min(1, after / 0.22) * PI * 2; A[1].rotation.x = -1.6; }
  } else if (k === 'arc' || k === 'slam' || k === 'stab') {   // 위로 치켜들었다가 내려치기
    if (after < 0) { const q = Math.min(1, p.t / w); A[1].rotation.x = -2.9 * q; if (T) T.rotation.x = -0.25 * q; }
    else { const q = Math.min(1, after / 0.1); A[1].rotation.x = -2.9 + 3.7 * q; if (T) T.rotation.x = 0.4 * q; }
  } else if (GROUND.includes(k)) {   // 두 손을 들었다가 땅으로
    if (after < 0) { const q = Math.min(1, p.t / w); A[0].rotation.x = A[1].rotation.x = -2.8 * q; if (T) T.rotation.x = -0.2 * q; }
    else { const q = Math.min(1, after / 0.1); A[0].rotation.x = A[1].rotation.x = -2.8 + 3.4 * q; if (T) T.rotation.x = 0.35 * q; }
  } else {   // 쏘기: 두 손을 앞으로 내밀었다가 반동
    const q = Math.min(1, p.t / Math.max(w, 0.1)), r = after < 0.15 ? q : Math.max(0, 1 - (after - 0.15) / 0.15);
    A[0].rotation.x = A[1].rotation.x = -1.55 * r; if (T) T.rotation.x = (after >= 0 && after < 0.1 ? -0.25 : 0);
  }
}
// syncHero 다음에 (ui.js frame): 밀림 먼지·소리, 기본 공격 내밀기, 시전 자세, 맞으면 움찔·찌그러짐
function feelHero(i, v, dt) {
  const h = HV[i]; if (!h) return;
  if (h.gRef !== h.g) { h.gRef = h.g; h.sB = h.s0 = h.g.scale.x; h.tB = h.top || 2.55; h.big = 1; }
  const big = SUP === 'giant' ? 1.5 : 1; if (h.big !== big) { h.big = big; h.s0 = h.sB * big; h.top = h.tB * big; h.g.userData.s46 = h.s0; }   // 거인의 날
  const kt = v.kt || 0;
  if (kt > (h.kt0 || 0) + 0.05 && v.hp > 0) { snd('knock', { gap: 90, x: h.x, y: h.y }); emit(X(h.x), 0.3, Z(h.y), 'plain', 10, 2.5, 1.5, 0xd8cdb4); shake = Math.max(shake, FEEL.knockShake); }
  h.kt0 = kt;
  if (kt > 0 && rnd() < 0.9) emit(X(h.x), 0.25, Z(h.y), 'plain', 1, 0.6, 0.8, 0xd8cdb4);   // 밀리는 동안 발밑 먼지
  let ox = 0, oz = 0; const fx = Math.sin(h.face), fz = Math.cos(h.face);
  if (h.lg > 0) {   // 기본 공격: 몸을 앞으로 내밀며 크게 휘두르기
    h.lg -= dt; const q = Math.max(0, h.lg) / FEEL.lunge[0], k = Math.sin(PI * q);
    ox += fx * k * FEEL.lunge[1]; oz += fz * k * FEEL.lunge[1]; h.arms[1].rotation.x = -2.3 + 3.1 * (1 - q); if (h.torso) { h.torso.rotation.x = 0.35 * k; h.torso.rotation.y = -0.6 * k; }
  }
  if (h.torso) h.torso.rotation.z = 0;
  h.g.rotation.x = v.dashT > 0 && v.mv === 'hook' ? .27 : 0;
  if (h.pose && (v.hp <= 0 || (h.pose.id === 'hammer' && v.stun > 0 && h.pose.t < h.pose.w))) h.pose = null;
  if (h.pose) poseHero(h, dt);
  if (v.spin && v.hp > 0) {
    h.spinAngle = (h.spinAngle || 0) + dt * 13.2;
    h.g.rotation.y += h.spinAngle;
    h.arms[0].rotation.x = h.arms[1].rotation.x = -1.35;
  } else h.spinAngle = 0;
  if (h.rc > 0) { h.rc -= dt; const k = Math.max(0, h.rc) / FEEL.recoil[0]; ox += h.rdx * k * FEEL.recoil[1]; oz += h.rdz * k * FEEL.recoil[1]; if (h.torso) h.torso.rotation.x = -0.45 * k; }
  h.g.position.x += ox; h.g.position.z += oz;
  if (h.sq > 0) { h.sq -= dt; const k = Math.max(0, h.sq) / FEEL.squash[0]; h.g.scale.set(h.s0 * (1 + FEEL.squash[1] * k), h.s0 * (1 - FEEL.squash[2] * k), h.s0 * (1 + FEEL.squash[1] * k)); }
  else h.g.scale.setScalar(h.s0);
  if (SUP === 'diet') { const k = 1 - .4 * (1 - Math.max(0, Math.min(1, v.hp / v.mhp))); h.g.scale.x *= k; h.g.scale.z *= k; }   // 다이어트: 체력이 줄수록 홀쭉
}

// ---------- 시전 바 (발밑) ----------
const bars = [], barBox = document.createElement('div'); barBox.id = 'cbars'; document.body.append(barBox);
function startBar(a, w, name, id) {
  for (const b of bars) if (b.a === a) b.t = b.done = 99;   // 새 준비가 시작되면 앞 것은 소리 없이 지운다
  const el = document.createElement('div'); el.className = 'cbar' + (mySide(a) || Game.s.co ? '' : ' foe'); el.innerHTML = '<b></b><div class="tk"><i></i></div>'; el.querySelector('b').innerHTML = icon(id); el.querySelector('b').title = isMy(id) && !mySide(a) ? '?' : name;
  barBox.append(el); bars.push({ a, w, id, t: 0, el, fill: el.querySelector('i') });
}
function drawBars(dt) {
  for (const b of bars) {
    b.t += dt * feelFx();
    const k = Math.min(1, b.t / b.w); b.fill.style.width = (k * 100).toFixed(1) + '%';
    if (k >= 1 && !b.done) { b.done = 1; b.el.classList.add('full'); const h = HV[b.a]; if (b.w >= 0.3 && h) skSnd(b.id, { x: h.x, y: h.y }); }
    const h = HV[b.a]; if (!h) b.t = 99; else { const p = scr(X(h.x), 0, Z(h.y)); b.el.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + (p[1] + 10).toFixed(1) + 'px) translateX(-50%)'; }
  }
  for (let i = bars.length - 1; i >= 0; i--) if (bars[i].t > bars[i].w + 0.3 || !Game.s) { bars[i].el.remove(); bars.splice(i, 1); }
}

// ---------- 시전 표시: 누른 버튼 빛남, 발밑 고리, 안 나갈 때 까닭 ----------
const hexN = c => typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : (c || 0xffd166);
const SLOT_IDS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'];
function castStart(e) {
  const id = SKI[e.id], D = SK[id]; if (!D || D.cat === 'aura') return;
  const dur = D.wind || D.delay || 0, col = hexN(CATC[D.cat]), h = HV[e.a]; let bar = false;
  if (!SIAN27.has(bid(id)) && !isSkill28(id)) { ringFx(X(e.x), Z(e.y), 1.5, col, 0.35); burst(X(e.x), 1.1, Z(e.y), col, 1.3, 0.22); }
  if (e.a === Game.me) { const v = Game.s.p[Game.me], k = v.sk.findIndex(o => o.id === id), b = k >= 0 ? $(SLOT_IDS[k]) : baseButtons[v.bs?.findIndex(o => o.id === id)]; if (b) { b.style.setProperty('--gc', CATC[D.cat] || '#ffd166'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); setTimeout(() => b.classList.remove('go'), 320); } }
  if (h && (bid(id) === 'hammer' || (!h.kn && bid(id) !== 'whirl' && D.kind !== 'dash' && D.kind !== 'tele' && D.kind !== 'blink' && !D.inv))) h.pose = { id: bid(id), kind: D.kind, t: 0, w: dur };
  if (bid(id) !== 'whirl' && dur >= FEEL.barMin && !D.inv && (D.cat !== 'move' || D.kind === 'proj' || D.kind === 'tgt')) { startBar(e.a, dur, D.n, id); bar = true; }
  if (bar && dur >= 0.3) snd('ready', { x: e.x, y: e.y }); else skSnd(id, { x: e.x, y: e.y });   // 오래 준비하는 스킬은 모으는 소리 → 나갈 때(drawBars) 스킬 소리
  if (!aimMark(e) && FEEL.tele && (D.kind === 'shot' || D.kind === 'proj') && !D.inv) teleShot(e, D, SIAN27.has(bid(id)));
}
function tryPress(k) {
  const s = Game.s; if (!s || s.over) return;
  const v = s.p[Game.me], sl = v && v.sk[k]; if (!sl && !(v && v.mf > 0) || sl && SK[sl.id].cat === 'aura' || v.hp <= 0) return;
  let msg = ''; if (v.mf > 0 && mfLock(v, k)) { const n = mfKeys(v).indexOf(k) + 1; if (!n || (v['mc' + n] > .05 && !(n === 1 && v.mg > 0))) { const b = $(SLOT_IDS[k]); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); snd('no', { gap: 150 }); } return; }
  if (v.sil > 0) msg = '봉인 중';
  else if (sl.cd > 0.05 && !(SK[sl.id].kind === 'blink' && sl.ch > 0) && !(sl.id === 'tele' && v.tb > 0)) msg = '쿨타임 ' + (sl.cd < 1 ? sl.cd.toFixed(1) : Math.ceil(sl.cd)) + '초';
  else if ((v.mp || 0) < castMana(v, sl)) msg = '마나 부족';
  else msg = askMsg44(s, v, sl.id);
  if (msg) showPressFailure($(SLOT_IDS[k]), msg);
}
function showPressFailure(b, msg) {
  if (!b) return;
  const h = heroAt(Game.me); float(h.x, h.y, msg, 'res', '', 3.2);
  b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); snd('no', { gap: 150 });
}
SLOT_IDS.forEach((id, k) => $(id).addEventListener('pointerdown', () => tryPress(k)));
addEventListener('keydown', e => { if (!e.repeat && typeof KEYMAP !== 'undefined' && KEYMAP[e.code] !== undefined && e.target.tagName !== 'INPUT') tryPress(KEYMAP[e.code]); });

// ---------- 탄 판정 미리 보기 (준비하는 동안 바닥에 길) ----------
const TELE = [];
function teleShot(e, D, mint) {
  const len = Math.min(D.rng || 400, 700) / U, wd = Math.max(0.35, (D.r || 12) * 2 / U), col = mint ? 0x8ff0b0 : e.a === Game.me ? 0x7dfcff : Game.s.co || mySide(e.a) ? 0x8fdc5a : 0xff4455, x1 = X(e.x), z1 = Z(e.y);
  const m = new T3.Mesh(new T3.PlaneGeometry(wd, len), new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -PI / 2; const g = new T3.Group(); g.add(m); m.position.z = len / 2; g.position.set(x1, 0.06, z1); g.rotation.y = Math.atan2(X(e.x + e.dx * 100) - x1, Z(e.y + e.dy * 100) - z1);
  scene.add(g); TELE.push({ g, m, t: 0, w: Math.max(0.15, D.wind || 0) + 0.08 });
}

// ---------- 쇼크웨이브 · 색수차: 다 그린 화면을 복사해 한 번 더 그린다 (효과가 있을 때만) ----------
const WV = [];   // {x, z, t, life, amp}
let CA = 0, fbTex = null, fbW = 0, fbH = 0, ppScene = null, ppCam = null, ppMat = null;
const fbSize = new T3.Vector2();
function ppInit() {
  ppMat = new T3.ShaderMaterial({
    uniforms: { t: { value: null }, c: { value: [new T3.Vector2(), new T3.Vector2()] }, r: { value: [0, 0] }, a: { value: [0, 0] }, ca: { value: 0 }, asp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 c[2]; uniform float r[2]; uniform float a[2]; uniform float ca; uniform float asp; varying vec2 vUv;
      void main(){ vec2 uv = vUv;
        for (int i = 0; i < 2; i++) { vec2 d = uv - c[i]; d.x *= asp; float L = length(d) + 1e-5; float k = a[i] * smoothstep(.07, 0., abs(L - r[i])); vec2 n = d / L; n.x /= asp; uv -= n * k * .035; }
        vec2 o = (uv - .5) * ca * .012;
        gl_FragColor = vec4(texture2D(t, uv + o).r, texture2D(t, uv).g, texture2D(t, uv - o).b, 1.); }`,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  ppScene = new T3.Scene(); ppScene.add(new T3.Mesh(new T3.PlaneGeometry(2, 2), ppMat)); ppCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
function feelPost() {   // drawFrame 바로 뒤 (ui.js frame)
  if (!WV.length && CA <= 0.01) return;
  try {
    if (!ppMat) ppInit();
    rd.getDrawingBufferSize(fbSize);
    if (!fbTex || fbW !== fbSize.x || fbH !== fbSize.y) { if (fbTex) fbTex.dispose(); fbW = fbSize.x; fbH = fbSize.y; fbTex = new T3.FramebufferTexture(fbW, fbH); }
    rd.setRenderTarget(null); rd.copyFramebufferToTexture(fbTex);
    const P = ppMat.uniforms; P.t.value = fbTex; P.asp.value = fbW / fbH; P.ca.value = CA;
    for (let i = 0; i < 2; i++) {
      const w = WV[i]; if (!w) { P.a.value[i] = 0; continue; }
      const p = scr(w.x, 0, w.z), k = w.t / w.life; P.c.value[i].set(p[0] / VW, 1 - p[1] / VH); P.r.value[i] = 0.02 + k * 0.32; P.a.value[i] = w.amp * (1 - k);
    }
    const ac0 = rd.autoClear; rd.autoClear = false; rd.render(ppScene, ppCam); rd.autoClear = ac0;
  } catch (e) { WV.length = 0; CA = 0; }
}
function wave(gx, gy, amp) { WV.push({ x: X(gx), z: Z(gy), t: 0, life: FEEL.wave[0], amp }); if (WV.length > 2) WV.shift(); }
// 봇전만: 슬로 모션 (input.js의 Clock)
let slowLeft = 0;
function slowMo(k, sec) { if (Game.role !== 'bot') return; Clock.ts = Math.min(Clock.ts, k); slowLeft = Math.max(slowLeft, sec); }

// ---------- 타격 ----------
function hitFx(e, nf) {
  const b = e.b, d = e.d, tier = d >= FEEL.tier[1] ? 2 : d >= FEEL.tier[0] ? 1 : 0, h = HV[b], o = Game.s.co ? { x: W / 2, y: H / 2 } : HV[foeI(Game.s, b)];
  const at = h ? { x: h.x, y: h.y } : {};
  if (b === Game.me) snd('hurt', { v: [.7, .9, 1.15][tier], gap: 40, ...at }); else snd(tier ? 'hit2' : 'hit0', { v: tier === 1 ? .6 : 1, gap: 40, ...at });
  const f = floats[nf];   // 이번 사건이 띄운 숫자
  if (f) { if (tier) { f.d.classList.add('cr'); f.d.style.fontSize = FEEL.numSize[tier]; } if (FEEL.numPop) { f.cr = true; f.vx = (rnd() < 0.5 ? -1 : 1) * (0.8 + rnd() * 0.8); } }
  if (!h || Game.s.mode === 'wave' && (d <= 2 || e.mb)) return;   // 떼가 살짝 문 것: 번쩍임·흔들림·멈칫 없이 소리만 (시안 79)
  flashHero(h); h.sq = FEEL.squash[0];
  if (o) { const dx = h.x - o.x, dy = h.y - o.y, l = Math.hypot(dx, dy) || 1; h.rdx = dx / l; h.rdz = dy / l; h.rc = FEEL.recoil[0]; }
  const hs = FEEL.stop[tier]; HS = Math.max(HS, hs); if (FEEL.stopAll && hs > 0 && Game.role === 'bot') Clock.stop = Math.max(Clock.stop, hs);
  shake = Math.max(shake, FEEL.shake[tier]);
  if (o && !e.skillFx) {   // 맞은 방향으로 불꽃
    const n = FEEL.spark[tier], ux = X(h.x) - X(o.x), uz = Z(h.y) - Z(o.y), l = Math.hypot(ux, uz) || 1;
    for (let k = 0; k < 3; k++) stars(X(h.x) + ux / l * 0.35 * k, 1.1, Z(h.y) + uz / l * 0.35 * k, Math.ceil(n / 3), [0xffffff, 0xffe14a, 0xff9a3c], 4 + k * 2, 2, 0.45);
  }
  if (tier === 2) wave(h.x, h.y, FEEL.wave[1]);
  if (b === Game.me) { CA = Math.max(CA, FEEL.ca[tier] * (Game.s.bo ? .25 : 1));   // 보스전은 자주 맞아서 색 번짐을 줄인다 (시안 74)
    buzz(FEEL.hap[tier]); }
}

// ---------- 사건 (render.js onEv 뒤) ----------
const SX_SND = { tback: ['tele', .9], tbhit: ['blast', .45, 160], tthit: ['blk', .35, 160], tCry: ['wv', 1.2], rw: ['tele', .8], swap: ['tele', .8], sil: ['dark', .8], frz: ['ice', 1], wallHit: ['ice', .6, 80], wallOff: ['ice', .6, 80], air: ['move', .8, 80], trap: ['hit2', .8, 80], tired: ['hit2', .6, 80], ctr: ['hit2', 1],
  pop: ['blast', .9, 60], bang: ['blast', .9, 60], ram: ['hit2', 1], ham: ['slash', .8, 60], bump: ['slash', .8, 60], hamUp: ['hit0', .8, 60], grow: ['hit0', .8, 60], brk: ['thit', .9, 80], bld: ['thit', .9, 80], mini: ['bolt', .3, 120],
  splash: ['ice', .7, 80], tblk: ['blk', .5, 120], shd: ['shield', .5, 80], dispelHit: ['dispel', .7, 80], antiAbsorb: ['blk', .8, 90],
  tri: ['zap', .9, 60], fwork: ['blast', .9, 60], fin46: ['slash', 1, 60], cut: ['slash', .8, 60], stab: ['slash', .9, 60], flip: ['slash', .9, 60], gate: ['thit', .9, 60], stomp: ['hit2', .8, 60], drum: ['earth', .8, 60],   // 시안 46
  rope: ['knock', .6, 100], ropeOff: ['knock', .5, 100], wardHit: ['blk', .5, 120], ice: ['ice', 1, 60], hex: ['dark', .8, 60], pass: ['tele', .7, 60], pal: ['tele', .8, 60], heal46: ['shield', .5, 80], orbHit: ['shield', .5, 80],
  ringOn: ['shield', 1, 80], ringOff: ['ice', .5, 100], ringZap: ['zap', .5, 120],   // 시안 64 결계
  netHit: ['knock', .7, 80], starHit: ['hit2', 1, 60], orbHit52: ['dark', .7, 60], blink52: ['tele', 1, 60], pop52: ['blast', .8, 40], raise: ['dark', .9, 80],
  mBite: ['blk', .8, 80], mRain: ['knock', .6, 60], mBack: ['move', .9, 80], mLatch: ['hit0', .8, 80], mFear: ['dark', .9, 80], mShake: ['hit0', .7, 80], mFlip: ['earth', .6, 80], mHowl: ['wv', .9, 200], mCut: ['hit2', .9, 80], mArm: ['earth', .8, 80], mClang: ['blk', .4, 150], mStrip: ['blast', .7, 80], mHop: ['ice', .6, 80], mTong: ['move', .8, 80], mSlam: ['earth', 1, 80],
  dBeat: ['earth', .55, 300], jPop: ['blast', .6, 100], fHeal: ['shield', .3, 500], hShow: ['tele', .5, 100], mLick: ['slash', .7, 80], mRock: ['earth', 1, 80] };   // 시안 76   // 시안 52
function feelEv(e, sh0, nf) {
  const s = Game.s;
  switch (e.k) {
    case 'atk':
      if (!e.burn) hitFx(e, nf);
      else if (s.mode === 'arena' && !LAKEM) { const p = s.p[e.b]; if (p && Math.hypot(p.x - W / 2, p.y - H / 2) > s.safe) sfx('fire-crackle', 0.9, 220); }
      break;
    case 'sw': { if (Game.s && Game.s.p[e.a] && Game.s.p[e.a].mf > 0) break;
      const h = HV[e.a], at = h ? { x: h.x, y: h.y } : {};   // 기본 공격은 자주 나니 스킬보다 작게
      if (e.autoKind) { snd(e.autoKind === BASIC_ARROW ? 'arrow' : 'bolt', { v: .4, gap: 60, ...at }); break; }
      snd('slash', { v: .5, gap: 60, ...at });
      if (h) { h.lg = FEEL.lunge[0]; const x1 = X(h.x), z1 = Z(h.y); slashFx(x1, z1, Math.atan2(X(e.tx) - x1, Z(e.ty) - z1), 0.2, 0xffffff, 1.25); }
      break;
    }
    case 'cs': castStart(e); break;
    case 'rdx': if (!s.over && e.w === Game.me) snd('wc'); break;   // 라운드를 이겼을 때 (경기 끝은 sound.js의 승리·패배)
    case 'zap': snd('zap', { v: .8, gap: 60, x: e.x, y: e.y }); break;
    case 'zb': if (ZK[e.z] === 'met') snd('blast', { x: e.x, y: e.y }); else if (ZK[e.z] === 'slam') snd('maul', { v: .7, x: e.x, y: e.y }); break;
    case 'dm': if (e.b === Game.me) snd(e.c || e.d >= 20 ? 'hit2' : 'hit0', { v: e.c ? .8 : e.d >= 20 ? .55 : .7, gap: 90, x: e.x, y: e.y }); break;   // 내가 몬스터·미니언을 때림
    case 'blk': { const h = HV[e.b]; if (h) snd('blk', { v: .8, gap: 90, x: h.x, y: h.y }); break; }
    case 'nm': if (e.b === Game.me) snd('move', { v: .8, gap: 200 }); break;   // 걸어서 아슬아슬하게 벗어남: 소리만 (시안 81)
    case 'dg': { const h = HV[e.b]; if (h && !e.pf) snd('move', { v: .5, gap: 90, x: h.x, y: h.y }); break; }
    case 'lv': if (e.b === Game.me) snd('lv'); break;
    case 'pk': if (e.b === Game.me) snd('card'); break;
    case 'fs': if (e.b === Game.me) snd('lv'); break;
    case 'mk': if (Game.s?.mode !== 'wave' && e.lh && e.b === Game.me) snd('last', { gap: 60 }); break;
    case 'td': snd('thit', { v: e.s ? 1 : .4, gap: e.s ? 90 : 400, x: e.x, y: e.y }); break;   // e.s: 스킬로 때림. 미니언이 깎는 소리는 작고 드물게
    case 'tx': snd('tdie'); break;
    case 'wv': snd('wv', { v: e.big ? 1.2 : 1 }); SF.big = !!e.big; break;
    case 'wc': snd('wc'); SF.big = false; break;
    case 'die': snd('die', e.b === undefined || e.b === Game.me ? undefined : { v: .6 }); break;
    case 'rev': snd('lv'); break;
    case 'sx': {   // 스킬이 맞거나 끝날 때: [소리, 세기, 간격]
      const q = SX_SND[e.w], h = e.x === undefined ? HV[e.b ?? e.a] : e;
      if (e.w === 'fu') Fx80.sound(e, snd);
      else if (e.w === 'ev') Fx86.sound(e);
      else if (e.w === 'ev3') Fx115.sound(e); else if (e.w === 'ev4') Fx130.sound(e);
      else if (e.w === 'sf') { const q = [['wv', .35, 300], ['dark', .7, 200], ['dark', .6, 200], 0, 0, ['wv', .5, 120], ['blast', .22, 160], ['blast', .85, 90], ['slash', .3, 160], ['blast', .65, 90]][e.n]; if (q) snd(q[0], { v: q[1], gap: q[2], x: e.x, y: e.y }); }   // 소환 융합 (sumfuse.js)
      else if (e.w === 'hop') sfx('fire-crackle', .8, 80);
      else if (e.w === 'targetHit') { if (e.sk === 'tZap') snd('zap', { v: .8, gap: 60, ...(h ? { x: h.x, y: h.y } : {}) }); }
      else if (q) snd(q[0], { v: q[1], gap: q[2], ...(h && h.x !== undefined ? { x: h.x, y: h.y } : {}) });
      if (e.w === 'ram' && e.tw) snd('blast', { v: .7 });
      break;
    }
  }
  if (shake > sh0) {   // 흔들림은 센 공격만
    const kick = shake - sh0, big = kick >= FEEL.shakeBig || (e.k === 'atk' && e.d >= FEEL.tier[1]);
    if (!big) shake = sh0;
  }
}

// ---------- 매 장면 (ui.js frame, 실제 시간) ----------
let hpWas = seats(() => 0);
function feelFrame(dt) {
  HS = Math.max(0, HS - dt);
  soundFrame(dt);   // 배경음·승패 소리 (sound.js)
  Clock.stop = Math.max(0, Clock.stop - dt);
  if (slowLeft > 0) { slowLeft -= dt; Clock.ts = slowLeft <= 0 ? 1 : Math.min(1, Clock.ts + dt * 0.6); }
  for (const h of HV) if (h && h.fl > 0) { h.fl -= dt; if (h.fl <= 0) unflash(h); }
  drawBars(dt);
  CA = Math.max(0, CA - dt * FEEL.ca[4]);
  for (let i = WV.length - 1; i >= 0; i--) { WV[i].t += dt; if (WV[i].t > WV[i].life) WV.splice(i, 1); }
  for (let i = TELE.length - 1; i >= 0; i--) { const q = TELE[i]; q.t += dt; q.m.material.opacity = q.t < q.w ? 0.14 + 0.2 * (q.t / q.w) : Math.max(0, 0.34 - (q.t - q.w) * 3); if (q.t > q.w + 0.12 || !Game.s) { scene.remove(q.g); q.m.geometry.dispose(); q.m.material.dispose(); TELE.splice(i, 1); } }
  const s = Game.s;
  if (s) for (let i = 0; i < s.p.length; i++) {   // 쓰러짐: 슬로 모션(봇전) + 쇼크웨이브 + 색수차 + 진동
    const p = s.p[i]; if (!p) continue;
    if (hpWas[i] > 0 && p.hp <= 0 && s.mode !== 'wave') { snd('die', { x: p.x, y: p.y }); slowMo(FEEL.slowDie[0], FEEL.slowDie[1]); wave(p.x, p.y, FEEL.wave[2]); CA = Math.max(CA, FEEL.ca[3]); buzz(FEEL.hapDie[i === Game.me ? 0 : 1]); }
    hpWas[i] = p.hp;
  } else hpWas.fill(0);
  if (!s || Game.role !== 'bot') { Clock.ts = 1; Clock.stop = 0; slowLeft = 0; }
  // 내 버튼: 봉인 중이면 어둡게, 연속 도약은 남은 횟수
  const me = s && s.p[Game.me];
  if (me) me.sk.forEach((sl, k) => {
    const b = $(SLOT_IDS[k]); if (!b) return;
    b.classList.toggle('sil', me.sil > 0 && SK[sl.id].cat !== 'aura');   // 봉인돼도 오라는 켜져 있다
    let c = b.querySelector('.ch');
    if (SK[sl.id].kind === 'blink') { if (!c) { c = document.createElement('span'); c.className = 'ch'; b.append(c); } const t = String(sl.ch === undefined ? 2 : sl.ch); if (c.textContent !== t) c.textContent = t; b.classList.toggle('chok', sl.ch > 0); }
    else if (c) { c.remove(); b.classList.remove('chok'); }
  });
}
