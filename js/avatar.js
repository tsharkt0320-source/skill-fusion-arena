// 화신 (시안 131): 거인 되기 5단계. 조금 커지고 빛나는 갑옷을 입는다. 규칙은 rules.js의 p.av. 모델은 models/set/avatar.glb (못 받으면 morph2.glb의 a_ 조각)이고, 영웅마다 몸 크기를 재서 뼈에 붙인다
const AvE = (() => {
  const no = () => { }; if (!T3) return { frame: no, ev: no, clear: no };
  const T = T3, LIT = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x7a4a00 }), FLAT = new T.MeshBasicMaterial({ vertexColors: true, color: 0xfff2c0 }); LIT.userData.keep = FLAT.userData.keep = 1; let TX = null; const skinM = () => MorphE.M.map ? TX ||= Object.assign(new T.MeshLambertMaterial({ color: 0xffffff, map: MorphE.M.map, emissive: 0x3a2200, side: T.DoubleSide }), { userData: { keep: 1 } }) : LIT;
  let tex; const halo = () => { if (!tex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 4, 32, 32, 32); q.addColorStop(0, 'rgba(255,214,110,.9)'); q.addColorStop(.45, 'rgba(255,186,60,.4)'); q.addColorStop(1, 'rgba(255,170,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); tex = new T.CanvasTexture(c); } const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m; };
  const V = seats(() => ({ on: 0, g: null, L: null, t: 0, k: 0, s: null })), key = n => n.replace(/[^a-z]/gi, '').toLowerCase(), v3 = new T.Vector3();
  function fit(h) {   // 뼈마다 그 뼈를 따르는 살의 점들 (모델이 서 있던 처음 자세에서)
    if (h.avBox) return h.avBox; const B = {}; h.g.traverse(o => {
      if (!o.isSkinnedMesh || /^s[123]_/.test(o.name)) return; const p = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, N = o.skeleton.bones;
      for (let i = 0; i < p.count; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = sw.getComponent(i, k); if (q > w) { w = q; b = si.getComponent(i, k); } } const n = key(N[b].name), e = B[n] || (B[n] = { L: [], bone: N[b], inv: o.skeleton.boneInverses[b] }); e.L.push(v3.fromBufferAttribute(p, i).applyMatrix4(o.bindMatrix).toArray()); }
    }); for (const n in B) B[n].at = new T.Vector3().setFromMatrixPosition(B[n].inv.clone().invert()); return h.avBox = B;
  }
  const pct = (L, f, t) => { const a = L.map(f).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.floor(t * a.length))] : 0; };
  function wear(h) {   // 망토·모자·무기는 빼고 몸통과 머리만 잰다
    const M = MorphE.M, B = fit(h), L = [], C = B.chest, H = B.head, U = B.upperarml; if (!M.a_chest || !C || !H || !U) return null; const sw = Math.abs(U.at.x - C.at.x), cx = C.at.x, cz = C.at.z;
    const size = n => { const g = M[n]; if (!g.boundingBox) g.computeBoundingBox(); return g.boundingBox; };
    const add = (n, e, x, y, z, sx, sy, sz, rz = 0) => { if (!e) return; const g = new T.Group(); for (const [k, m] of [[n, skinM()], [n + 'glow', FLAT]]) if (M[k]) { const q = new T.Mesh(M[k], m); q.castShadow = k === n; q.frustumCulled = false; g.add(q); } g.matrixAutoUpdate = false; g.matrix.copy(e.inv).multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, 0, rz)), new T.Vector3(sx, sy, sz))); g.userData.m = g.matrix.clone(); e.bone.add(g); L.push(g); };
    const body = C.L.concat(B.spine ? B.spine.L : []).filter(q => Math.abs(q[0] - cx) < sw * 2.2 && q[1] < U.at.y + sw * .5), hw = Math.min(sw * 2, Math.max(sw * 1.15, pct(body, q => Math.abs(q[0] - cx), .9))), fz = Math.min(hw * 1.7, Math.max(hw * .8, pct(body.filter(q => Math.abs(q[0] - cx) < hw * .8), q => q[2] - cz, .97)));
    const y1 = U.at.y + sw * .3, y0 = Math.max(U.at.y - hw * 1.7, B.spine ? B.spine.at.y : C.at.y - sw), b = size('a_chest'), ky = (y1 - y0) / (b.max.y - b.min.y); add('a_chest', C, cx, y0 - b.min.y * ky, cz, hw * 1.16 / b.max.x, ky, fz * 1.2 / b.max.z);
    for (const [k, s] of [['l', 1], ['r', -1]]) { const A = B['upperarm' + k], F = B['lowerarm' + k], q = size('a_sh' + k), r = hw * 1.45 / (q.max.x - q.min.x); if (A) add('a_sh' + k, A, A.at.x + s * sw * .3, A.at.y + sw * .12, A.at.z, r, r, r); if (F) { const w = Math.max(pct(F.L, q => Math.abs(q[1] - F.at.y), .85), pct(F.L, q => Math.abs(q[2] - F.at.z), .85)) * 1.12 / size('a_arm').max.z; add('a_arm', F, pct(F.L, q => q[0], .5), F.at.y, F.at.z, w, w * .9, w, -s * Math.PI / 2); } }
    const y = pct(H.L, q => q[1], .02), top = pct(H.L, q => q[1], .98), yc = y + (top - y) * .68, band = H.L.filter(q => Math.abs(q[1] - yc) < (top - y) * .13), mid = f => (pct(band, f, .12) + pct(band, f, .88)) / 2, hx = mid(q => q[0]), hz = mid(q => q[2]), R = Math.min(hw * 1.9, pct(band, q => Math.hypot(q[0] - hx, q[2] - hz), .72)), g = size('a_helm'), kr = R * 1.05 / g.max.z;
    add('a_helm', H, hx, yc, hz, kr, kr * .85, kr); return L;
  }
  function off(v) { if (v.L) for (const g of v.L) if (g.parent) g.parent.remove(g); v.L = null; v.g = null; if (v.s) { scene.remove(v.s); v.s.geometry.dispose(); v.s.material.dispose(); v.s = null; } }
  function frame(s, dt, now) {
    for (let i = 0; i < SEATS; i++) {
      const v = V[i], p = s && s.p[i], h = HV[i], on = !!(p && h && p.hp > 0 && p.av > 0 && !(p.frog > 0)); if (p && p.sk && p.sk.some(x => x.id === 'giant')) MorphE.load(s);
      if (v.L && (!h || v.g !== h.g)) off(v); if (on && !v.L && h.kn) { v.L = wear(h); v.g = h.g; v.t = 0; } v.k = Math.max(0, Math.min(1, v.k + (on ? dt / .35 : -dt / .25))); v.t += dt; if (!v.L) continue; if (v.k <= 0) { off(v); continue; }
      v.L.forEach((g, n) => { const k = Math.max(.001, Fx44.kit.bk(Math.max(0, Math.min(1, v.k * 1.6 - n * .07)))); g.matrix.copy(g.userData.m).scale(v3.set(k, k, k)); });   // 조각이 차례로 끼워진다
      if (!v.s) scene.add(v.s = halo()); v.s.visible = h.g.visible; v.s.position.set(X(h.x), .02, Z(h.y)); v.s.scale.setScalar(4.4 + .25 * Math.sin(v.t * 2.2)); v.s.material.opacity = .8 * v.k;   // 은은한 금빛 (깜박이지 않는다)
      if (on && h.g.visible) { const x = X(h.x), z = Z(h.y); if (rnd() < dt * 7) { const a = rnd() * 6.3; emit(x + Math.cos(a) * .9, .2, z + Math.sin(a) * .9, 'plain', 1, .3, 2.6, 0xffc23a); } }
    }
  }
  function ev(e) { if (!rd || e.k !== 'sx' || e.w !== 'avatar') return; const x = X(e.x), z = Z(e.y); shock(x, z, 3.4, 0xffd66a, .5); stars(x, 1.6, z, 20, [0xffd75a, 0xfff3c0], 5, 5, .7); snd('last', { v: .8, x: e.x, y: e.y }); if (e.a === Game.me) shake = Math.max(shake, .16); }
  return { frame, ev, V, clear() { for (const v of V) { off(v); v.k = 0; } } };
})();
