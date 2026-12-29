// ---------- 돋보기 광선 (2026-12-28 사용자, 시안은 시안공유/원거리스킬-남은3종): 조작과 모습. 판정은 rules.js의 stepLens, 수치는 skills.js의 lens 카드 ----------
// 폰: 스킬 버튼을 한 번 누르고(준비) 화면을 누르고 있으면 나간다. 누른 채 끌면 조준이 천천히 따라가고, 떼면 멈춘다. 버튼을 다시 누르면 준비가 풀린다
// 컴퓨터: 즉시시전을 켰으면 글쇠를 누르고 있는 동안, 껐으면 글쇠를 누른 뒤 왼쪽 단추를 누르고 있는 동안. Esc면 멈춘다
// 누르고 있는 동안 입력에 inp.bm = [내 자리에서 노리는 곳까지]가 계속 실린다. 모델은 models/set/lens.glb (rim 테 · glass 유리), 못 받으면 광선만 나온다
const Lens = (() => {
  let arm = -1, H = null; const U3 = U, me = () => { const s = Game.s; return s && (Game.role === 'guest' && Game.pred || s.p[Game.me]); };
  const slot = k => { const p = me(), sl = p && p.sk[k]; return sl && sl.id === 'lens' ? sl : null; }, live = () => { const s = Game.s; return !!s && !s.over && !s.camp && !(s.gp > 0); };
  const mark = (k, on) => { if (k >= 0 && $(SLOTS[k])) $(SLOTS[k]).classList.toggle('aiming', on); };
  function off() { mark(arm, false); if (H) mark(H.k, false); arm = -1; H = null; cv.style.cursor = ''; }
  function can(k) { const p = me(), sl = slot(k); if (!sl || !live() || p.hp <= 0) return false; if (sl.cd > .8 || p.sil > .8 || (p.mp || 0) < 1) { tryPress(k); if ((p.mp || 0) < 1 && !(sl.cd > .05)) showPressFailure($(SLOTS[k]), '마나 부족'); return false; } return true; }
  function press(k) { const was = arm === k || !!H; off(); if (was || !can(k)) return; arm = k; mark(k, true); cv.style.cursor = 'crosshair'; buzz(8); }
  function hold(o) { off(); H = Object.assign({ on: 0, at: performance.now() }, o); mark(H.k, true); buzz(8); }
  function ground(x, y) {   // 누른 곳 → 땅. 적의 몸을 눌렀으면 그 적의 자리 (몸은 땅보다 높아서 그냥 두면 뒤쪽 땅을 겨눈다)
    const s = Game.s, r = cv.getBoundingClientRect(), i = Game.me; let b = null, bd = 40;
    const see = (o, X0, Y0, up) => { const a = scr(X(X0), up, Z(Y0)); if (!a) return; const d = Math.hypot(a[0] * r.width / VW + r.left - x, a[1] * r.height / VH + r.top - y); if (d < bd) { bd = d; b = { x: X0, y: Y0 }; } };
    foeHs(s, i).forEach(o => { const h = HV[s.p.indexOf(o)]; if (o.hp > 0 && h && !hid(o)) see(o, h.x, h.y, .9); }); for (const m of s.m) if (m.hp > 0 && foes(s, m.tm, i) && spotI(m, i)) see(m, m.x, m.y, .5);
    if (b) return b; const m = aimMouse; aimMouse = { x, y }; try { return aimAtMouse(); } finally { aimMouse = m; }
  }
  $('pad').addEventListener('pointerdown', e => {
    const b = e.target.closest('.sk'), k = b ? SLOTS.indexOf(b.id) : -1; if (k < 0) return; if (!slot(k)) { off(); return; }
    e.stopPropagation(); e.preventDefault(); press(k);
  }, true);
  addEventListener('pointerdown', e => {
    if (arm < 0 || H || e.target !== cv || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!live() || !slot(arm)) return off();
    e.preventDefault(); e.stopImmediatePropagation(); hold({ k: arm, pid: e.pointerId, x: e.clientX, y: e.clientY }); try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  }, true);
  addEventListener('pointermove', e => { if (H && !H.key && e.pointerId === H.pid) { H.x = e.clientX; H.y = e.clientY; } }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (H && !H.key && e.pointerId === H.pid) off(); }, true);
  addEventListener('keyup', e => { if (H && H.key === e.code) off(); }, true); addEventListener('blur', off); document.addEventListener('visibilitychange', () => { if (document.hidden) off(); });
  function key(e, k) {   // aim.js의 글쇠 처리가 먼저 물어본다. 맡았으면 true
    if (e.code === 'Escape') { if (arm < 0 && !H) return false; off(); return true; }
    if (k === undefined) return false; if (!slot(k)) { if (!e.repeat) off(); return false; }
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return true;
    if (AIMSET.cast) { if (can(k)) hold({ k, key: e.code }); } else press(k); return true;
  }
  function input(inp) {   // input.js의 localInput 끝에서 한 칸마다
    if (arm >= 0 && (!live() || !slot(arm))) off(); if (!H) return; const p = me(), now = performance.now(), sl = slot(H.k);
    if (!live() || !sl || (inp.sk !== undefined && inp.sk !== H.k) || inp.bs !== undefined) return off();
    if (p.lz > 0) { H.on = 1; H.at = now; } else if (now - H.at > (H.on ? 400 : 1500)) return off();   // 마나가 떨어지거나 기절해서 끝났다
    const v = HV[Game.me] || p, m = H.key ? aimMouse && ground(aimMouse.x, aimMouse.y) : ground(H.x, H.y), x = m ? m.x - v.x : p.fx * 200, y = m ? m.y - v.y : p.fy * 200; if (Math.hypot(x, y) < 6) return inp.bm = H.bm || [p.fx * 200, p.fy * 200];
    if (!H.on) inp.sk = H.k; inp.bm = H.bm = [Math.round(x), Math.round(y)];
  }
  // ---- 모습: 영웅 앞에 뜬 돋보기와 한 줄기 빛. 깜박이지 않고, 이어 맞힐수록 금빛에서 주황빛으로 굵어진다 ----
  const T = T3, set = []; let C, S, A, B;
  function make() {
    if (!C) { C = new T.CylinderGeometry(1, 1, 1, 10, 8, true).rotateZ(-PI / 2).translate(.5, 0, 0); S = new T.SphereGeometry(1, 14, 10); A = new T.Color(0xffc24a); B = new T.Color(0xff6a2a); }
    const add = (g, c, o) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; return m; };
    const v = { g: new T.Group(), ln: new T.Group(), bm: new T.Group(), glow: add(C, 0xffc24a, .2), core: add(C, 0xffe2a0, .5), end: add(S, 0xffc24a, .28), dots: [0, 1, 2].map(() => add(S, 0xffe2a0, .5)), k: 0, a: null, L: 0, heat: 0 };
    v.bm.add(v.glow, v.core, v.end, ...v.dots); v.g.add(v.ln, v.bm); return v;
  }
  function draw(i, h, p, now, dt) {   // render.js가 영웅마다 한 장면에 한 번
    const on = h.g.visible && p.hp > 0 && p.lz > 0; let v = set[i]; if (!v) { if (!on) return; v = set[i] = make(); } inScene(v.g);
    v.k = Math.max(0, Math.min(1, v.k + (on ? dt / .22 : -dt / .15))); v.g.visible = v.k > 0; if (!v.g.visible) { v.a = null; return; }
    if (!v.md) { const r = Set104.part('lens', 'rim'), g = Set104.part('lens', 'glass'); if (r && g) { g.material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .62, depthWrite: false, side: T.DoubleSide }); g.castShadow = false; v.ln.add(r, g); v.md = 1; } }
    if (on) { if (v.a === null) { v.a = p.lzA; v.L = 0; } const d = Math.atan2(Math.sin(p.lzA - v.a), Math.cos(p.lzA - v.a)); v.a += d * Math.min(1, dt * 18); const L = p.lzL || 0; v.L = v.L && L ? v.L + (L - v.L) * Math.min(1, dt * 26) : L; v.heat += (p.lzH / SK.lens.ht - v.heat) * Math.min(1, dt * 8); v.hit = p.lzH > 0; }
    const c = Math.cos(v.a), s = Math.sin(v.a), x0 = X(h.x + c * 34), z0 = Z(h.y + s * 34), len = Math.max(0, v.L - 34) / U3, x1 = X(h.x + c * v.L), z1 = Z(h.y + s * v.L), ry = -Math.atan2(z1 - z0, x1 - x0) || 0, e = v.k * v.k * (3 - 2 * v.k), w = (evLw(Game.s, i, 'lens') > 1 ? 1.9 : 1) * (.75 + .5 * v.heat);
    v.g.position.set(x0, 1.2, z0); if (v.L > 40) v.ry = ry; else v.ry = -Math.atan2(Z(h.y + s * 80) - z0, X(h.x + c * 80) - x0); v.g.rotation.y = v.ry; v.ln.scale.setScalar(.96 * e); v.ln.rotation.z = .03 * Math.sin(now / 520);
    v.bm.visible = v.L > 40; if (!v.bm.visible) return;
    v.glow.material.color.lerpColors(A, B, v.heat); v.end.material.color.copy(v.glow.material.color); v.glow.scale.set(len, .15 * w * e, .15 * w * e); v.core.scale.set(len, .055 * w * e, .055 * w * e);
    v.end.visible = !!v.hit; v.end.position.x = len; v.end.scale.setScalar((.28 + .2 * v.heat) * e); v.dots.forEach((m, k) => { m.position.x = (now / 700 + k / 3) % 1 * len; m.scale.setScalar(.085 * w * e); });
    if (on && v.hit && rnd() < dt * (4 + 10 * v.heat)) emit(x1, .9, z1, 'fire', 1, 1.2, 1.6);
  }
  return { key, input, draw, off, load: () => Set104.load('lens'), get armed() { return arm; }, get held() { return !!H; } };
})();
