// ---------- 원정 웨이브 화면 (시안 103 가가가, 2026-12-27 사용자): 문마다 둥지(수정 심장) · 닫힌 문의 돌벽 · 틈 안 경기장 · 거울 그림자 · 귀환 고리 ----------
// 규칙은 rules.js의 "원정 웨이브"(stepNest·stepHome·stepRift·stepDuel), 수치는 CFG.wave.nest·duel·rift. 여기는 그리기와, 겨루기 동안 화면을 작은 판으로 바꾸는 일(Duel)만 한다
// 거울 그림자: Game.s = 내 작은 판(p[0] 나, p[1] 그림자), Game.main = 본판. 방장·혼자는 input.js의 tickDuel이, 손님은 받은 상태의 dl이 바꾼다
const Duel = {
  k: -1, nm: '', old: null,
  keep: f => Duel.old ? Duel.old[f] : Game[f],   // 본판의 영웅·이름 (겨루기 동안 Game.heroes는 [나, 그림자])
  to(i, s) {
    if (!Game.main) { this.old = { me: Game.me, heroes: Game.heroes, names: Game.names }; this.nms = Game.heroes.map((_, k) => nameOf(k)); Game.main = Game.s; }
    const new_ = this.k !== i; Game.s = s; if (!new_) return; this.k = i; const O = this.old; this.nm = this.nms[i] || ''; Game.me = 0; Game.heroes = [O.heroes[i], O.heroes[i]]; Game.names = [this.nm, '']; this.fresh();
  },
  show(i, g) { g.dl.w = i !== this.at() ? 1 : 0; this.to(i, g); },
  at() { return this.old ? this.old.me : Game.me; },
  guest(d) {   // 손님: 방장이 보낸 [주인, 준비 초, 남은 초, 끝남, 구경 중]
    if (this.k !== d[0]) { const h = this.keep('heroes')[d[0]], g = newState('wave', null, null, [h, h]); Object.assign(g, { mt: 9, nt: 8, co: 0, n: 1, dl: {} }); g.cp = []; this.to(d[0], g); }
    Object.assign(Game.s.dl, { i: d[0], hold: d[1], t: d[2], fin: d[3], w: d[4] });
  },
  off() { if (!Game.main) return; const O = this.old; Game.s = Game.main; Game.main = null; Game.me = O.me; Game.heroes = O.heroes; Game.names = O.names; this.old = null; this.k = -1; this.fresh(); },
  fresh() { Game.pred = null; Game.hist = []; Game.snaps = []; Game.offX = Game.offY = 0; Game.skBuf = Game.baseBuf = -1; Game.goTo = null; resetScene(); }
};
const Exped = (() => {
  const no = () => { }; if (!T3) return { frame: no, ev: no, top: no, map: no };
  const GN = ['동쪽', '서쪽', '북쪽', '남쪽'], TAU = PI * 2; let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const lam = (c, e = 0) => new T3.MeshLambertMaterial({ color: c, emissive: e, flatShading: true }), glow = (c, op) => new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide }), flatC = (c, op) => new T3.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1, side: T3.DoubleSide });
  const M = (g, geo, m, x = 0, y = 0, z = 0, s = 1) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.castShadow = o.receiveShadow = !m.transparent; g.add(o); return o; };
  const K = {}, geo = (k, f) => K[k] || (K[k] = f()), dod = () => geo('d', () => new T3.DodecahedronGeometry(1, 0)), tip = () => geo('t', () => new T3.CylinderGeometry(0, .34, 1, 6).translate(0, .5, 0)), col = () => geo('c', () => new T3.CylinderGeometry(.3, .24, .7, 6).translate(0, .35, 0)), ring = (a, b) => geo('r' + a + b, () => new T3.RingGeometry(a, b, 56).rotateX(-PI / 2)), disc = r => geo('s' + r, () => new T3.CircleGeometry(r, 48).rotateX(-PI / 2));
  // 한 번 만든 조각들을 재질마다 하나로 합친다 (폰에서 그리는 횟수를 줄인다). userData.k = 1이면 따로 둔다
  function bake(g) {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), out = new T3.Group();
    g.traverse(o => { if (!o.isMesh || o.userData.k) return; const l = by.get(o.material) || by.set(o.material, []).get(o.material); l.push(o); });
    for (const [m, l] of by) { const P = [], N = [], U2 = []; for (const o of l) { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); P.push(q.attributes.position.array); N.push(q.attributes.normal.array); U2.push(q.attributes.uv ? q.attributes.uv.array : new Float32Array(q.attributes.position.count * 2)); }
      const cat = (L, n) => { const a = new Float32Array(L.reduce((v, x) => v + x.length, 0)); let i = 0; for (const x of L) { a.set(x, i); i += x.length; } return new T3.BufferAttribute(a, n); }, b = new T3.BufferGeometry(); b.setAttribute('position', cat(P, 3)); b.setAttribute('normal', cat(N, 3)); b.setAttribute('uv', cat(U2, 2)); const o = new T3.Mesh(b, m); o.castShadow = o.receiveShadow = !m.transparent; o.userData.own = 1; out.add(o); }
    g.traverse(o => { if (o.userData.k) { o.updateMatrixWorld(true); const q = o.clone(); q.applyMatrix4(new T3.Matrix4()); out.add(q); } }); return out;
  }
  const shard = (g, x, z, h, w, tx, tz, m) => { const p = new T3.Group(); p.position.set(x, -.1, z); p.rotation.set(tx, R() * 6, tz); M(p, col(), m, 0, 0, 0, [w, h, w]); M(p, tip(), m, 0, h * .7, 0, [w * .88, h * .5, w * .88]); g.add(p); };
  const haloT = () => geo('h', () => canvasTex(128, 128, (x, w, h) => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#fff6'); q.addColorStop(1, '#fff0'); x.fillStyle = q; x.fillRect(0, 0, w, h); }, 1, 1)), halo = (g, c, y, s, z = 0) => { const p = new T3.Sprite(new T3.SpriteMaterial({ map: haloT(), color: c, transparent: true, opacity: .55, blending: T3.AdditiveBlending, depthWrite: false })); p.position.set(0, y, z); p.scale.setScalar(s); p.userData.k = 1; g.add(p); };
  function heart(g) {   // 보라 수정 심장
    M(g, disc(2.35), flatC(0x5a2a8c, .55), 0, .05); M(g, ring(2.19, 2.35), glow(0x5a2a8c, .7), 0, .07); const a = lam(0x5b5272), b = lam(0x474059), v = lam(0x7a3fd0, 0x1c0848), w = lam(0xa06ae6, 0x28105c);
    for (let i = 0; i < 13; i++) { const t = i / 13 * TAU + R() * .3, q = .32 + R() * .34; M(g, dod(), i % 2 ? b : a, Math.cos(t) * 1.95, q * .35, Math.sin(t) * 1.95, [q * 1.15, q, q]).rotation.set(R() * 3, R() * 3, R() * 3); }
    for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + .2, h = 1.5 + R() * 1.3; shard(g, Math.cos(t) * 1.35, Math.sin(t) * 1.35, h, .9 + R() * .5, Math.sin(t) * .5, -Math.cos(t) * .5, i % 2 ? v : w); }
    M(g, geo('to', () => new T3.TorusGeometry(1.25, .07, 6, 30)), lam(0xffd166, 0x6a4200), 0, 2.15).rotation.x = PI / 2.3;
    const c = M(g, geo('oc', () => new T3.OctahedronGeometry(.95, 0)), lam(0xe83fb4, 0x7a1058), 0, 2.15, 0, [.85, 1.25, .85]); c.userData.k = 1; c.userData.sp = 1; halo(g, 0xc02a90, 2.15, 3.4);
  }
  function guard(g) {   // 막
    const s = M(g, geo('gs', () => new T3.SphereGeometry(2.75, 28, 16, 0, TAU, 0, PI / 2)), flatC(0x8fd6ff, .2), 0, 0, 0, [1, 1.32, 1]); s.renderOrder = 4; s.userData.k = 1; M(g, ring(2.65, 2.9), flatC(0xc8ecff, .9), 0, .08);
    const l = new T3.LineSegments(geo('gl', () => { const a = new T3.EdgesGeometry(new T3.IcosahedronGeometry(2.78, 1)).attributes.position.array, o = []; for (let i = 0; i < a.length; i += 6) if (a[i + 1] >= -.1 && a[i + 4] >= -.1) o.push(...a.slice(i, i + 6)); return new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute(o, 3)); }), new T3.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .55 })); l.scale.y = 1.32; l.userData.k = 1; g.add(l);
  }
  function seal(g) {   // 닫힌 문: 돌벽과 금빛 봉인, 부서진 조각
    const a = lam(0x8a8f9c), b = lam(0x6d7280), z = -2.1, gold = lam(0xd7b25a, 0x3a2400), k = new T3.Group();
    for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) M(g, geo('bx', () => new T3.BoxGeometry(.98, .74, .7)), (r + i) % 2 ? a : b, -2.05 + i + (r % 2 ? .17 : -.07), .38 + r * .76, z + (R() - .5) * .14).rotation.set((R() - .5) * .07, (R() - .5) * .1, (R() - .5) * .05);
    k.position.set(0, 2.3, z + .55); k.rotation.x = -.35; M(k, geo('c1', () => new T3.CylinderGeometry(1.15, 1.15, .16, 28).rotateX(PI / 2)), lam(0xe8b040, 0x3a2400)); M(k, geo('c2', () => new T3.CylinderGeometry(.92, .92, .2, 28).rotateX(PI / 2)), lam(0x2a62b4, 0x081830));
    M(k, geo('st', () => { const s = new T3.Shape(); for (let i = 0; i < 10; i++) { const t = i * PI / 5 + PI / 2, q = i % 2 ? .3 : .7; i ? s.lineTo(Math.cos(t) * q, Math.sin(t) * q) : s.moveTo(Math.cos(t) * q, Math.sin(t) * q); } return new T3.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); }), lam(0xffd766, 0x4a3000), 0, 0, .08); g.add(k);
    for (const q of [-1, 1]) for (let i = 0; i < 7; i++) M(g, geo('ch', () => new T3.TorusGeometry(.2, .06, 6, 12)), gold, q * (.95 + i * .27), 2.55 + i * .2, z + .5, [1, .75, 1]).rotation.y = i % 2 ? 1.2 : 0;
    const p = lam(0x5b5272), v = lam(0x7a6a92); for (let i = 0; i < 9; i++) { const t = i * .7, q = .22 + R() * .25; M(g, dod(), p, Math.cos(t) * (1 + R()), q * .4, .4 + Math.sin(t) * .9, q).rotation.set(R() * 3, R() * 3, 0); } for (let i = 0; i < 5; i++) M(g, tip(), v, (R() - .5) * 3, .1, R() * 1.4, [.5, .8, .5]).rotation.z = 1.4 * (i % 2 ? 1 : -1);
  }
  function arena(root, r, open, tone) {   // 틈 안 경기장 (tone 0 보라 결전, 1 파랑 거울)
    const N4 = Set104.arena(r, open, tone); if (N4) { root.add(N4); spin.push(...N4.userData.spin); stars4(root); return; }
    const c1 = tone ? '#465374' : '#4a3d68', c2 = tone ? '#3a4668' : '#40345c', c3 = tone ? '#52618a' : '#554674', g = new T3.Group(), tex = geo('ft' + tone, () => canvasTex(1024, 1024, (c, w) => { c.fillStyle = c2; c.fillRect(0, 0, w, w); const m = w / 2; for (let k = 6; k > 0; k--) { const n = k * 7; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(m, m, m * k / 6 - 3, i / n * TAU + .012, (i + 1) / n * TAU - .012); c.arc(m, m, m * (k - 1) / 6 + 2, (i + 1) / n * TAU - .012, i / n * TAU + .012, true); c.fillStyle = (i * 7 + k * 3) % 5 < 2 ? c1 : (i + k) % 3 ? c2 : c3; c.fill(); } }
      c.strokeStyle = tone ? '#4d6a94' : '#77589a'; c.lineWidth = 7; for (const q of [.5, .94]) { c.beginPath(); c.arc(m, m, m * q, 0, 7); c.stroke(); } c.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * 3 * PI / 4 - PI / 2; c.lineTo(m + Math.cos(a) * m * .5, m + Math.sin(a) * m * .5); } c.stroke(); }, 1, 1));
    M(g, new T3.CircleGeometry(r, 64).rotateX(-PI / 2), new T3.MeshLambertMaterial({ map: tex })); M(g, new T3.CylinderGeometry(r, r * .82, 2.4, 40), lam(tone ? 0x323e63 : 0x3a2c5c), 0, -1.23); sd = 9;
    const a = lam(tone ? 0x7787b0 : 0x86729f), b = lam(tone ? 0x55648e : 0x665582), d = lam(tone ? 0x46547c : 0x4a3a6e); for (let i = 0; i < 40; i++) { const t = i / 40 * TAU, q = .3 + R() * .35; M(g, dod(), i % 2 ? a : b, Math.cos(t) * (r + .15), q * .3, Math.sin(t) * (r + .15), q).rotation.set(R() * 3, R() * 3, 0); }
    for (let i = 0; i < 34; i++) { const t = R() * TAU, e = r + 2.5 + R() * 14, q = .4 + R() * 1.4; M(g, dod(), d, Math.cos(t) * e, -3 + R() * 3, Math.sin(t) * e, [q * 1.3, q, q]).rotation.set(R() * 3, R() * 3, 0); }
    if (open) [[1, 0], [-1, 0], [0, -1], [0, 1]].forEach(([x, z], i) => { const e = new T3.Group(), q = lam(0x6c608c), on = open[i]; e.position.set(x * (r - .1), 0, z * (r - .1)); e.rotation.y = [-PI / 2, PI / 2, 0, PI][i]; g.add(e); for (const s of [-1, 1]) { M(e, geo('p', () => new T3.BoxGeometry(.7, 3.2, .7)), q, s * 1.5, 1.6); M(e, tip(), on ? lam(0xff5fd2, 0xc0208c) : lam(0xffd166, 0x8a5a00), s * 1.5, 3.2, 0, .9); } M(e, geo('p2', () => new T3.BoxGeometry(3.7, .6, .8)), q, 0, 3.1); if (on) M(e, geo('pp', () => new T3.PlaneGeometry(2.4, 2.8)), flatC(0xb02aff, 1), 0, 1.45); else for (let k = 0; k < 4; k++) M(e, geo('pb', () => new T3.BoxGeometry(2.4, .62, .4)), k % 2 ? a : b, 0, .35 + k * .68); });
    root.add(bake(g)); stars4(root);
  }
  function stars4(root) { const pt = [], pg = new T3.BufferGeometry(); for (let i = 0; i < 420; i++) pt.push((R() - .5) * 90, -8 - R() * 6, (R() - .5) * 90); pg.setAttribute('position', new T3.Float32BufferAttribute(pt, 3)); const P = new T3.Points(pg, new T3.PointsMaterial({ color: 0xffffff, size: .09, fog: false })); P.userData.own = 1; root.add(P);
  }
  // ---- 장면: 지금 상태에 맞는 것 하나 ----
  let root = null, key = '', spin = [], labs2 = [], sky = null, homeR = null, lastN = [], pul = [0, 0, 0, 0];
  const css = document.createElement('style'); css.textContent = '.nst{position:absolute;left:0;top:0;pointer-events:none;color:#fff;font:400 16px/1.1 Jua,sans-serif;text-align:center;text-shadow:0 1px 3px #000,0 0 3px #000}.nst .ci{justify-content:center}.nst i{display:block;width:92px;height:9px;margin:3px auto 0;border-radius:5px;background:#1a0b2ce0;overflow:hidden;box-shadow:0 0 0 2px #1a0b2c}.nst i b{display:block;height:100%;background:#ff5fd2}#nestEd{position:fixed;inset:0;pointer-events:none;z-index:4}#nestEd>div{position:absolute;left:-15px;top:-15px;width:30px;height:30px;border-radius:50%;background:#2a1040e8;box-shadow:0 0 0 2px #ff5fd2;display:grid;place-items:center}#nestEd>div[hidden]{display:none}#nestEd u{position:absolute;inset:0;text-decoration:none}#nestEd u::after{content:"";position:absolute;right:-11px;top:9px;border:6px solid #0000;border-left:8px solid #ff5fd2}#nestEd svg{width:20px;height:20px}'; document.head.append(css);
  const HRT = '<svg viewBox="0 0 48 48"><path d="M24 3l13 17-13 25L11 20z" fill="#ff5fd2" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M24 3v42M11 20h26" stroke="#ffd0f0" stroke-width="2.500" fill="none"/></svg>';
  const ed = document.createElement('div'); ed.id = 'nestEd'; ed.innerHTML = ('<div hidden><u></u>' + HRT + '</div>').repeat(4); document.body.append(ed);
  function clear() { if (root) { scene.remove(root); root.traverse(o => { if (o.userData.own) { o.geometry.dispose(); } if (o.material && !o.material.map) o.material.dispose(); }); } root = null; spin = []; for (const l of labs2) l && l.remove(); labs2 = []; }
  function dark(on, tone) {   // 틈·거울 안: 숲을 감추고 하늘을 바꾼다
    if (on && !sky) sky = [scene.background.getHex(), scene.fog.color.getHex()]; if (!on && !sky) return; const c = on ? tone ? 0x17203f : 0x1d1038 : 0; scene.background.setHex(on ? c : sky[0]); scene.fog.color.setHex(on ? c : sky[1]); if (!on) sky = null;
  }
  function build(s, k) {
    clear(); key = k; dark(false); if (world) world.visible = true; if (!k) return; root = new T3.Group(); scene.add(root);
    if (k[0] === 'd') { dark(true, 1); return arena(root, CFG.wave.duel.r / U + .6, null, 1); } if (k[0] === 'r') { dark(true, 0); return arena(root, CFG.wave.rift.r / U + .6, (s.ns || [0, 0, 0, 0]).map(v => v !== 2), 0); }
    s.ns.forEach((v, i) => { sd = 11 + i; const a = nestAt(i), g = new T3.Group(), n = new T3.Group(), N4 = Set104.nest(v, i); if (N4) g.add(N4); else if (v === 2) { seal(n); n.rotation.y = [-PI / 2, PI / 2, 0, PI][i]; } else { heart(n); if (!v) guard(n); }
      const w = new T3.Group(); w.add(n); if (!N4) g.add(bake(w)); g.position.set(X(a.x), 0, Z(a.y)); g.userData.i = i; root.add(g); if (v === 1) { const d = document.createElement('div'); d.className = 'nst'; d.innerHTML = '<span class="ci">' + CHIP.ui('clock') + '<b></b></span><i><b></b></i>'; labs.append(d); labs2[i] = d; } });
    root.traverse(o => { if (o.userData.sp) spin.push(o); });
  }
  function frame(s, dt, now) {
    const w = s && s.mode === 'wave', k0 = !w || !CFG.wave.nest.on ? '' : s.dl ? 'd' : s.rf ? 'r' + s.ns : s.ns ? 'n' + s.ns + (Set104.has('nest') ? '+' : '') : '', k = k0 && (s.dl || s.rf) && Set104.has('rift') ? k0 + '+' : k0; if (k !== key) build(s, k);
    const inn = k[0] === 'd' || k[0] === 'r'; if (world && inn) { world.visible = false; if (scene.background.getHex() !== (k[0] === 'd' ? 0x17203f : 0x1d1038)) { sky = null; dark(true, k[0] === 'd'); } } for (const t of TV) if (inn) t.lab.style.display = 'none';
    for (const o of spin) o.rotation[o.userData.z4 ? 'z' : 'y'] = now / 1000; if (k[0] === 'n' && root) for (const g of root.children) if (g.children[0]?.userData.n104) { const i = g.userData.i, m = s.ns[i] === 1 && s.m.find(m => m.ty === 'C' && Math.abs(m.x - nestAt(i).x) + Math.abs(m.y - nestAt(i).y) < 20); Set104.tick(g.children[0], m ? m.hp / m.mhp : 0, dt, now); } home(w && !inn ? s : null, dt); if (w && s.dl) shade();
    for (let i = 0; i < 4; i++) {
      const on = k[0] === 'n' && s.ns[i] === 1, m = on && s.m.find(m => m.ty === 'C' && m.nk === i + 1 || (m.ty === 'C' && m.nk === undefined && Math.abs(m.x - nestAt(i).x) + Math.abs(m.y - nestAt(i).y) < 20)), a = on && nestAt(i), e = ed.children[i], l = labs2[i];
      duoEdge(e, on && !s.camp && !s.over ? [X(a.x), Z(a.y)] : null); if (!on || !l) continue; const hp = m ? Math.max(0, m.hp) / m.mhp : 0;
      l.querySelector('span b').textContent = Math.max(0, Math.ceil(s.no)); l.querySelector('i b').style.width = (hp * 100).toFixed(1) + '%'; place(l, X(a.x), 4.3, Z(a.y));
      if (lastN[i] > hp + 1e-4) pul[i] = .16; lastN[i] = hp; pul[i] = Math.max(0, pul[i] - dt); const g = root.children.find(g => g.userData.i === i); if (g) g.scale.setScalar(1 + pul[i] * .35);
    }
  }
  function shade() {   // 그림자: 같은 영웅을 어둡게
    const h = HV[1]; if (!h || !h.g) return; h.g.traverse(o => { const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || m.userData.sh || m.transparent || !m.color) return; const c = m.clone(); c.userData = { ...m.userData, sh: 1 }; c.color.multiply(new T3.Color(0x5a4c9a)); o.material = c; });
  }
  function home(s) {   // 귀환: 가만히 서 있는 동안 발밑에 하늘색 고리가 찬다
    const p = s && s.p[Game.me], h = HV[Game.me], q = p && h && p.hm > .25 ? Math.min(1, p.hm / CFG.wave.nest.home.t) : 0; if (!q) { if (homeR) homeR.g.visible = false; return; }
    if (!homeR) { const g = new T3.Group(), a = new T3.Mesh(ring(1, 1.22), flatC(0xffffff, .35)), b = new T3.Mesh(new T3.BufferGeometry(), flatC(0x7fd8ff, .95)); b.rotation.x = -PI / 2; b.position.y = .02; g.add(a, b); homeR = { g, b, k: -1 }; scene.add(g); }
    const n = Math.round(q * 40); homeR.g.visible = true; homeR.g.position.set(X(h.x), .09, Z(h.y)); if (n !== homeR.k) { homeR.k = n; homeR.b.geometry.dispose(); homeR.b.geometry = new T3.RingGeometry(1, 1.22, 40, 1, PI / 2, -TAU * Math.max(n, 1) / 40); }
  }
  // 위쪽 표시: 겨루기 남은 시간, 결전의 순서와 되살아나기
  function top(s) {
    if (s.dl) { const D = s.dl; setText('clock', D.w ? nameOf(0) + ' 구경' : '거울 그림자'); return Chip.wave(D.fin ? '' : 'clock', D.fin ? D.fin === 1 ? '이겼어요' : '졌어요' : Math.ceil(D.hold > 0 ? D.hold : D.t)); }
    const F = s.rf, w = s.wp[Game.me]; setText('clock', '틈 ' + Math.min(4, Math.max(1, F.k)) + '/4'); if (F.up > 0) return Chip.wave('', Math.ceil(F.up) + '초 뒤 함께 일어나요'); if (w && w.dead) return Chip.wave('', w.rv > .05 ? '친구가 살리는 중 ' + Math.min(99, Math.floor(w.rv / CFG.wave.co.rev * 100)) + '%' : '쓰러졌어요'); Chip.wave('hp', '×' + F.rv);
  }
  // 작은 지도: 둥지 (걷히면 크게, 체력 고리와 남은 초), 닫힌 문은 금색
  function map(c, s, cn, k) {
    if (!s.ns) return; if (s.rf) { c.beginPath(); c.arc(108, 108, CFG.wave.rift.r * k, 0, 7); c.fillStyle = '#6a4a9a'; c.fill(); }
    s.ns.forEach((v, i) => { const a = nestAt(i), [x, y] = cn(a.x, a.y); if (v === 2) { c.fillStyle = '#ffd24a'; i < 2 ? c.fillRect(x + (i ? -14 : 6), y - 16, 9, 32) : c.fillRect(x - 16, y + (i > 2 ? 6 : -14), 32, 9); return; } if (s.rf) return;
      c.beginPath(); c.arc(x, y, v ? 13 : 7, 0, 7); c.fillStyle = v ? '#ff5fd2' : '#8a6ac0'; c.fill(); if (!v) return; const m = s.m.find(m => m.ty === 'C' && Math.abs(m.x - a.x) + Math.abs(m.y - a.y) < 20); c.lineWidth = 4; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y, 15, -PI / 2, -PI / 2 + TAU * (m ? Math.max(0, m.hp) / m.mhp : 0)); c.stroke(); });
    if (s.no > 0) { c.fillStyle = '#ffd0f0'; c.font = '700 24px sans-serif'; c.textAlign = 'left'; c.fillText(Math.ceil(s.no), 8, 24); }
  }
  function ev(e) {
    if (e.k === 'nest') {
      if (e.w === 'open') { flashText('둥지가 열렸어요', '#ff9df0', '하나를 골라 부수면 그 문이 닫혀요'); snd('wv'); }
      else if (e.w === 'shut') { flashText('둥지가 다시 막혔어요', '#bfe6ff'); snd('shield'); }
      else if (e.w === 'broke') { const x = X(e.x), z = Z(e.y); shock(x, z, 5, 0xff5fd2, .7); shock(x, z, 3, 0xffd166, .5); stars(x, 1.8, z, 40, [0xff5fd2, 0xa06ae6, 0xffd166], 8, 9, 1); emit(x, 1.5, z, 'dark', 20, 6, 5); shake = Math.max(shake, .35); snd('tdie'); snd('wc'); flashText(e.n > 3 ? '네 문을 모두 닫았어요!' : GN[e.i] + ' 문을 닫았어요!', '#ffd166', e.n > 3 ? '틈 속으로 들어가요' : '강화 +' + CFG.wave.nest.pts + '번' + (HV[Game.me] && dist(HV[Game.me], e) < 420 ? ' · 가만히 서 있으면 타워로 돌아가요' : '')); }
      else if (e.w === 'kid') { const a = nestAt(e.i); shock(X(a.x), Z(a.y), 3, 0xa06ae6, .4); snd('summon', { v: .6, x: a.x, y: a.y }); }
      else if (e.w === 'home') { pillar(X(e.x), Z(e.y), 0x7fd8ff, .9, .6); ringFx(X(e.x), Z(e.y), 2.2, 0x7fd8ff, .5); snd('tele', { x: e.x, y: e.y }); }
    } else if (e.k === 'rift') {
      if (e.w === 'open') { shake = .4; snd('dark'); snd('wv'); flashText('틈이 열렸어요', '#d08cff', '되살아나기 ' + e.r + '번'); }
      else if (e.w === 'down') { flashText('다시 일어나요', '#ffd166', '되살아나기 ' + e.r + '번 남음'); snd('die'); }
      else if (e.w === 'next') { snd('wc'); shock(0, 0, 6, 0xffd166, .6); }
      else if (e.w === 'boss') { flashText(e.ty === 'Y' ? Game.s.rf && Game.s.rf.bk ? '검은 용' : '붉은 불용' : { Q: '여왕벌', k: '땅굴 왕', w: '거미 여왕' }[e.ty], e.ty === 'Y' && !(Game.s.rf && Game.s.rf.bk) ? '#ff8a4a' : '#d08cff', e.n + ' / 4'); shake = Math.max(shake, .3); snd('wv'); }
    } else if (e.k === 'du') {
      if (e.w === 'open') { flashText('거울 그림자', '#9fc8ff', '나와 똑같은 스킬을 쓰는 그림자예요'); snd('dark'); }
      else if (e.w === 'go') { flashText('시작!', '#fff'); snd('wv'); }
      else if (e.w === 'fin') { flashText(e.r === 1 ? '그림자를 이겼어요!' : '그림자가 이겼어요', e.r === 1 ? '#ffd166' : '#9fc8ff'); snd(e.r === 1 ? 'wc' : 'die'); if (e.r === 1) stars(X(heroAt(1).x), 1, Z(heroAt(1).y), 24, [0x9fc8ff, 0xffffff, 0x7a6ad8], 5, 6, .8); }
      else if (e.w === 'end' && e.r[Game.me] === 1) flashText('스킬 하나를 올려요', '#ffd166');
    }
  }
  return { frame, ev, top, map, nests: () => root };
})();
