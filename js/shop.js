// ---------- 라인전 막타 돈과 본진 상점 화면 (시안 105 가나가가, 2026-12-28 사용자): 동전 숫자 · 든 장비 · 본진 옆 노점 · 상점 창(컴퓨터는 B) ----------
// 규칙은 rules.js의 "라인전 막타 돈과 본진 상점"(goldGet·shopBuy·shopNo), 수치는 CFG.shop. 창을 열어도 경기는 계속되고, 본진에서 멀어지면 저절로 닫힌다. 사기는 Game.byPress(장비 번호+1)
// 노점과 동전 모델은 models/set/shop.glb, 그림은 img/it/. 못 받으면 노점만 안 보이고 상점은 그대로 된다. 만드는 스크립트는 시안공유/시안105-아이템/만들기
const ShopE = (() => {
  const C = CFG.shop, pc = v => Math.round(v * 100) + '%', IT = EQK.map(k => C.it[k]), ic = k => `<img src="img/it/${k}.webp?v=${window.GAMEV || 0}" alt="" draggable="false">`;
  const NM = ['사자 검', '태양 갑옷', '생명 목걸이', '번개 장갑', '시간 반지', '마나 구슬', '바람 장화', '망원경'], COL = ['#ffb26a', '#ffe08a', '#ff8a9a', '#ffd84a', '#d0a0ff', '#8fc8ff', '#a8f0c0', '#ffcf8a'];
  const TX = [v => '공격력 +' + pc(v), v => '받는 피해 -' + pc(v), v => '최대 체력 +' + pc(v), v => '기본 공격 속도 +' + pc(v), v => '스킬 쿨타임 -' + pc(v), v => '최대 마나 +' + pc(v), v => '이동 속도 +' + pc(v), v => '볼 수 있는 거리 +' + pc(v)];
  const NTH = ['', '한 번', '두 번', '세 번', '네 번'], KND = ['', '한', '두', '세', '네'], WHY = { max: '끝까지 샀어요', kind: '장비는 ' + KND[C.kinds] + ' 가지까지예요', gold: '돈이 모자라요', far: '본진에서 살 수 있어요' };
  document.head.append(Object.assign(document.createElement('style'), { textContent: `
#gdBar{position:fixed;z-index:24;display:flex;align-items:center;gap:5px;pointer-events:none;font:400 18px/1 Jua,"Noto Sans KR",sans-serif}#gdBar[hidden],#shBtn[hidden],#shBox[hidden]{display:none}
#gdBar .g{display:flex;align-items:center;gap:4px;height:32px;box-sizing:border-box;padding:0 11px 0 5px;border-radius:16px;background:#0d1a33d9;color:#ffe49a}#gdBar .g img{width:25px;height:25px}#gdBar .g.can{box-shadow:0 0 0 2px #ffd98a}
#gdBar button,#shBox .o{position:relative;width:34px;height:34px;padding:0;border-radius:10px;border:2px solid #8fd0ff;background:#22406e;display:grid;place-items:center;flex:none;box-sizing:border-box}#gdBar button{pointer-events:auto;cursor:pointer;touch-action:manipulation}#gdBar button img{width:27px;height:27px;pointer-events:none}#gdBar button.on{box-shadow:0 0 0 2px #fff}
#gdBar i,#shBox i{position:absolute;left:0;right:0;bottom:1px;display:flex;gap:2px;justify-content:center;pointer-events:none}#gdBar u,#shBox u{width:6px;height:6px;border-radius:50%;background:#ffffff40;box-shadow:0 0 0 1px #0d1628}#gdBar u.y,#shBox u.y{background:#ffd98a}
#shBtn{position:fixed;z-index:24;width:54px;height:54px;padding:0;border-radius:16px;border:2px solid #ffd98a;background:#1a2d55f2;display:grid;place-items:center;pointer-events:auto;touch-action:none;cursor:pointer;box-shadow:0 3px 8px #0008}#shBtn img{width:42px;height:42px;pointer-events:none}#shBtn em{position:absolute;top:-6px;right:-5px;font:400 12px/1.2 Jua,sans-serif;background:#0b1510;color:#fff;border:1px solid #ffffff55;border-radius:8px;padding:0 4px}body.noKey #shBtn em{display:none}
#shBox{position:fixed;z-index:40;box-sizing:border-box;background:#10203ff5;border:2px solid #ffd98a;border-radius:18px;padding:10px;color:#fff;font-family:Jua,"Noto Sans KR",sans-serif;box-shadow:0 10px 30px #0009;word-break:keep-all;touch-action:none;user-select:none;-webkit-user-select:none}
#shBox header{display:flex;align-items:center;gap:7px;margin-bottom:8px}#shBox .o{width:38px;height:38px}#shBox .o.e{border:2px dashed #ffffff50;background:none}#shBox .o img{width:30px;height:30px}#shBox .m{margin-left:auto;display:flex;align-items:center;gap:4px;color:#ffe49a;font-size:20px}#shBox .m img{width:25px;height:25px}
#shBox button{font:inherit;color:inherit;cursor:pointer;touch-action:none}#shBox .x{width:44px;height:44px;margin:-3px 0;padding:0;border:0;border-radius:12px;background:#ffffff22;font-size:20px}
#shBox .G{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}#shBox .c{position:relative;border-radius:12px;background:#22355c;border:2px solid #22355c;padding:4px 1px 5px;text-align:center;font-size:14px;line-height:1.15}#shBox .c img{display:block;width:44px;height:44px;margin:0 auto 1px;pointer-events:none}#shBox .c s{display:block;text-decoration:none;color:#ffe49a;font-size:14px}#shBox .c i{bottom:auto;top:4px;left:auto;right:5px;flex-direction:column}#shBox .c.on{border-color:#ffd98a;background:#34508a}#shBox .c.no{color:#b3bfd6}#shBox .c.no img{opacity:.5}#shBox .c.no s{color:#b9a878}
#shBox footer{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:16px;line-height:1.25;min-height:46px}#shBox footer p{margin:0;flex:1}#shBox footer small{display:block;color:#b9cbe8;font-size:14px}#shBox .buy{border:0;background:linear-gradient(#ffe07a,#ffb21f);color:#4a2c00;border-radius:12px;padding:0 15px;height:46px;font-size:17px;white-space:nowrap}#shBox .buy.off{background:#5a6580;color:#d5dcea}
#shBox button:focus-visible,#shBtn:focus-visible,#gdBar button:focus-visible{outline:3px solid #fff;outline-offset:1px}
@media (orientation:landscape) and (max-height:360px){#shBox .c img{width:34px;height:34px}#shBox{padding:7px 9px}}
.gdp{position:absolute;left:0;top:0;margin-top:30px;display:flex;align-items:center;gap:1px;font:400 19px/1 Jua,sans-serif;color:#ffe49a;text-shadow:0 0 3px #000,0 2px 3px #000;pointer-events:none;will-change:transform}.gdp img{width:23px;height:23px}` }));
  const el = (t, id) => Object.assign(document.createElement(t), { id }), bar = el('div', 'gdBar'), btn = el('button', 'shBtn'), box = el('div', 'shBox'); bar.hidden = btn.hidden = box.hidden = true; btn.type = 'button'; btn.innerHTML = ic('chest') + '<em>B</em>'; btn.setAttribute('aria-label', '상점 열기'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '상점'); document.body.append(bar, btn, box);
  let on = 0, sel = 0, sb = '', sx = '', at = 0, wait = 0;
  const me = () => Game.s && Game.s.p[Game.me], live = () => { const s = Game.s; return !!s && shopOn(s) && !s.over && !Tutor.on; }, dots = (n, m) => '<i>' + Array.from({ length: m }, (_, k) => `<u class="${k < n ? 'y' : ''}"></u>`).join('') + '</i>';
  function set(v) { on = v && live() && me().hp > 0 && shopNear(Game.s, Game.me) ? 1 : 0; sx = ''; at = 0; if (on) { aimStop(false); Chip.hide(); } draw(); }
  function buy() { const p = me(); if (!on || performance.now() < wait) return; const w = shopNo(Game.s, Game.me, sel); if (w) { snd('no'); return; } wait = performance.now() + 500; Game.byPress = sel + 1; }
  function spot() {   // 자리: 동전은 왼쪽 위 아이콘 줄 바로 아래, 창은 스킬 버튼과 이동하는 손가락을 피한다
    const now = performance.now(); if (now < at) return; at = now + 250; const por = innerWidth < innerHeight, A = $('auras').getBoundingClientRect(), M = $('mprow').getBoundingClientRect(), n = $('auras').children.length;
    const q = $('pals'), Q = por && q && q.offsetParent !== null ? q.getBoundingClientRect() : null, x = Math.max(8, Math.round(A.left || M.left)), y = Math.round(Math.max(n ? A.bottom : por ? M.bottom : Math.max(8, A.top), Q ? Q.bottom : 0) + 8); bar.style.left = btn.style.left = x + 'px'; bar.style.top = y + 'px'; btn.style.top = y + 40 + 'px';
    if (!on) return; const P = PadE.P, pl = innerWidth - Math.max(...P.b.map(b => b[0])) - P.d / 2, pt = innerHeight - Math.max(...P.b.map(b => b[1])) - P.d / 2, S = box.style;
    if (por) { S.left = S.right = '6px'; S.width = ''; S.maxWidth = '460px'; S.margin = '0 auto'; const h = box.offsetHeight; S.top = Math.max(6, Math.min(132, pt - h - 8)) + 'px'; }
    else { const big = innerHeight > 520, L = big ? Math.max(8, Math.min((innerWidth - 400) / 2, pl - 408)) : Math.max(130, Math.min(186, pl - 408)); S.right = S.margin = ''; S.left = L + 'px'; S.width = Math.min(400, pl - L - 8) + 'px'; const h = box.offsetHeight; S.top = Math.max(6, big ? Math.min(130, innerHeight - h - 8) : Math.min(40, innerHeight - h - 6)) + 'px'; }
  }
  function draw() {
    const show = live(); if (bar.hidden === show) { bar.hidden = !show; at = 0; } if (!show) { btn.hidden = box.hidden = true; on = 0; return; }
    const s = Game.s, p = me(), can = EQK.some((_, k) => !(w => w && w !== 'far')(shopNo(s, Game.me, k))), nr = p.hp > 0 && shopNear(s, Game.me); if (on && !nr) { on = 0; sx = ''; }
    const g = [p.gd, p.eq, can].join(); if (g !== sb) { sb = g; at = 0; Chip.hide(); bar.innerHTML = `<div class="g${can ? ' can' : ''}">${ic('coin')}<span></span></div>`; bar.querySelector('span').textContent = p.gd; bar.firstChild.setAttribute('aria-label', '돈 ' + p.gd);
      p.eq.forEach((n, k) => { if (!n) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'ch2'; b.innerHTML = ic(EQK[k]) + dots(n, IT[k][2]); b.setAttribute('aria-label', NM[k]); Chip.tap(b, 'eq' + k, () => [COL[k], [NM[k], TX[k](IT[k][0] * me().eq[k]), '본진에서 산 장비']]); bar.append(b); }); }
    btn.hidden = !nr || !!on; if (box.hidden !== !on) { box.hidden = !on; at = 0; }
    if (on) {
      const w = shopNo(s, Game.me, sel), h = [g, sel, w].join('|'); if (h !== sx) {
        sx = h; at = 0; const own = p.eq.map((n, k) => n ? `<div class="o">${ic(EQK[k])}${dots(n, IT[k][2])}</div>` : '').join(''), k0 = p.eq.filter(n => n).length, D = IT[sel], n = p.eq[sel], left = D[2] - n;
        box.innerHTML = `<header>${own}${'<div class="o e"></div>'.repeat(Math.max(0, C.kinds - k0))}<div class="m">${ic('coin')}<span>${p.gd}</span></div><button type="button" class="x" data-k="x" aria-label="닫기">✕</button></header><div class="G">${EQK.map((k, i) => { const v = shopNo(s, Game.me, i); return `<button type="button" class="c${i === sel ? ' on' : ''}${v ? ' no' : ''}" data-k="${i}">${ic(k)}${NM[i]}<s>${IT[i][1]}</s>${p.eq[i] ? dots(p.eq[i], IT[i][2]) : ''}</button>`; }).join('')}</div><footer><p>${TX[sel](D[0])}<small>${WHY[w] || (n ? NTH[left] + ' 더 살 수 있어요' : NTH[left] + '까지 살 수 있어요')}</small></p><button type="button" class="buy${w ? ' off' : ''}" data-k="b">사기 ${D[1]}</button></footer>`;
      } }
    spot();
  }
  const act = k => { if (k === 'x') { snd('btn'); set(0); } else if (k === 'b') buy(); else if (k !== undefined) { sel = +k; snd('btn'); draw(); } }, kOf = e => { const b = e.target.closest('button'); return b ? b.dataset.k : undefined; };
  box.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!e.button) act(kOf(e)); }); box.addEventListener('click', e => { if (!e.detail) act(kOf(e)); });   // click은 엔터·화면 읽어 주기
  btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!e.button) { snd('btn'); set(1); } }); btn.addEventListener('click', e => { if (!e.detail) set(1); }); for (const e of [box, btn]) e.addEventListener('contextmenu', q => q.preventDefault());
  function key(e) { if (!live() || e.ctrlKey || e.metaKey || e.altKey) return false; if (e.code === 'KeyB') { if (!e.repeat) { snd('btn'); set(!on); } return true; } if (on && e.code === 'Escape') { set(0); return true; } return false; }
  // ---- 노점과 떠오르는 동전 ----
  const T = T3, root = T ? new T.Group() : null, pops = []; let asked = 0;
  function load() {
    if (asked || !T || !window.GLTF || /[?&]nomodel/.test(location.search)) return; asked = 1;
    new GLTF.GLTFLoader().loadAsync('models/set/shop.glb?v=' + (window.GAMEV || 0)).then(g => {
      const M = {}; g.scene.updateMatrixWorld(true); g.scene.traverse(m => { if (!m.isMesh) return; const s = m.geometry, p = s.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3(), q = new T.BufferGeometry(); for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3); q.setAttribute('position', new T.BufferAttribute(a, 3)); q.setAttribute('color', s.attributes.color); q.setIndex(s.index); q.computeVertexNormals(); M[m.name] = q; });
      const mat = c => new T.MeshLambertMaterial({ color: c, vertexColors: true, flatShading: true, side: T.DoubleSide });
      for (let i = 0; i < 2; i++) { const o = new T.Group(); for (const [n, c] of [['shop', 0xd2d2d2], ['shop_t', i ? 0xe0503c : 0x3f82e0]]) { const m = new T.Mesh(M[n], mat(c)); m.castShadow = true; o.add(m); } o.position.set(X(i ? W - 150 : 150), 0, Z(i ? H - 330 : 330)); o.scale.setScalar(1.35); o.rotation.y = .35 + (i ? PI : 0); root.add(o); }   // 지붕은 옆 타워와 같은 편 색
    }).catch(e => console.warn('상점 모델을 못 불러왔어요', e));
  }
  function frame(s, dt) {
    draw(); if (!T) return; const v = !!s && shopOn(s); if (v) load(); if (v && root.parent !== scene) scene.add(root); else if (!v && root.parent) scene.remove(root);
    for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i]; o.t += dt; if (o.t > 1.1 || !v) { o.d.remove(); pops.splice(i, 1); continue; } place(o.d, o.x, 1.5 + o.t * 1.3, o.z); o.d.style.opacity = Math.min(1, (1.1 - o.t) / .3); }
  }
  function ev(e) {
    if (e.k !== 'gd' || e.b !== Game.me) return;
    if (e.w === 'get') { if (!rd || pops.length > 8) return; const d = document.createElement('div'); d.className = 'gdp'; d.innerHTML = ic('coin') + '<b></b>'; d.lastChild.textContent = '+' + e.v; d.lastChild.style.fontWeight = 400; labs.append(d); pops.push({ d, t: 0, x: X(e.x), z: Z(e.y) }); place(d, X(e.x), 1.5, Z(e.y)); }
    else if (e.w === 'buy') { wait = 0; const x = X(e.x), z = Z(e.y), c = parseInt(COL[e.i].slice(1), 16); if (rd) { pillar(x, z, c, .9, .6); stars(x, 1, z, 18, [0xffd166, 0xffffff, c], 4, 6, .7); } snd('card', { x: e.x, y: e.y }); buzz(15); }
    else if (e.w === 'no') { wait = 0; snd('no'); }
  }
  return { load, frame, ev, key, set, get on() { return !!on; } };
})();
