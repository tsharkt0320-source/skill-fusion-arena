// ---------- 소환 융합의 모습 (시안 113, v88): 앞 소환수의 몸이 커지고 뒤 스킬의 소품을 단다. 특별한 짝 넷(SF_S)은 저마다 큰 조각을 단다 ----------
// 판정은 rules.js의 "소환 융합"(sf…), 수치는 CFG.fuse.sum, 힘 번호는 m.sf(손님에게는 net.js snapOf의 표시로). 모델은 models/set/sumfuse.glb(키 1인 몸에 붙는 것을 10배로), 만드는 스크립트는 시안공유/시안113-소환융합/만들기/props.py
// 순간이동으로 떠난 자리의 표시(back)도 여기서 그린다. 빛 번짐과 깜박임은 쓰지 않는다
const SumFx = (() => {
  if (!T3) return { size: () => 1, body() { }, sx: () => false, sync() { }, clear() { } };
  const T = T3, F = 'sumfuse', SZ = 1.45, V3 = T.Vector3, { tn, CY, keep } = Fx44.kit, OLD = Fx86.body, XT = new Map(), BK = [];
  // 몸마다 붙이는 자리 (키 1): bk 등, sh 어깨, hd 머리 꼭대기, nk 목, ey 눈, c 가운데, k 소품 크기, q 네발·날짐승
  const P = {
    S: { bk: [0, .5, -.15], sh: [.27, .6, 0], hd: [0, .95, .02], nk: [0, .56, .02], ey: [.055, .725, .085], c: [0, .42, .16], k: .85 }, P: { bk: [0, .5, -.13], sh: [.24, .58, 0], hd: [0, .94, 0], nk: [0, .55, 0], ey: [.055, .75, .075], c: [0, .42, .16], k: .85 },
    W: { bk: [0, .74, -.25], sh: [.2, .7, .12], hd: [0, .94, .42], nk: [0, .62, .3], ey: [.13, .72, .575], c: [0, .74, -.1], k: .9, q: 1 }, G: { bk: [0, .62, -.17], sh: [.34, .74, 0], hd: [0, .95, .03], nk: [0, .76, .03], ey: [.07, .85, .125], c: [0, .5, .2], k: .8 },
    F: { bk: [0, .7, -.22], sh: [.2, .74, .02], hd: [0, .92, .22], nk: [0, .7, .2], ey: [.16, .89, .5], c: [0, .5, 0], k: .72, q: 1 }, T: { bk: [0, .2, -.12], sh: [.36, .32, 0], hd: [0, .98, 0], nk: [0, .3, 0], ey: [.12, .24, .42], c: [0, .3, .3], k: .75 }, X: { bk: [0, .5, -.13], sh: [.28, .62, 0], hd: [0, .93, 0], nk: [0, .6, 0], ey: [.075, .755, .15], c: [0, .42, .17], k: .8 }
  };
  // 힘마다 다는 것: [조각, 자리, 더 옮기기, 크기, 두 쪽(왼쪽은 뒤집음), 기울기 x]
  const PR = {
    skel: [['bones', 'bk', [0, .06, 0], .8]], sprite: [['quiver', 'bk', [.02, .06, 0], .95]], wolf: [['collar', 'nk', [0, 0, 0], .85]], golem: [['rocks', 'sh', [0, .02, 0], .8, 1]], hawk: [['wing', 'bk', [.07, .1, 0], .95, 1]],
    turret: [['cannon', 'bk', [0, .3, .06], .85]], dummy: [['hat', 'hd', [0, -.05, 0], .75]], shadow: [], fwork: [['bomb', 'bk', [0, .08, -.12], 1]], black: [['bow', 'bk', [.04, .06, -.02], .95], ['eyes', 'ey', [0, 0, 0], .9, 1]],
    'golem+turret': [['bigcannon', 'c', [0, .12, -.02], .85], ['rocks', 'sh', [.03, .04, 0], .95, 1]], 'wolf+hawk': [['bigwing', 'bk', [.09, .06, .3], .95, 1], ['harness', 'nk', [0, 0, -.02], .8]],
    'skel+black': [['crown', 'hd', [0, -.02, 0], .9], ['cape', 'nk', [0, -.13, -.02], .95], ['eyes', 'ey', [0, 0, .01], 1, 1]], 'dummy+fwork': [['bigbomb', 'c', [0, 0, .08], .82]]
  };
  const OF = { S: 'skel', P: 'sprite', W: 'wolf', G: 'golem', F: 'hawk', T: 'turret', X: 'dummy' }, size = m => m.sf ? SZ : Fx86.size(m);
  const DIM = new T.MeshLambertMaterial({ color: 0xe2e2e2, vertexColors: true, flatShading: true, side: T.DoubleSide }), LAMP = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  function piece(n, k, flip) { const g = new T.Group(); for (const q of [n, n + 'glow']) { const o = Set104.part(F, q); if (!o) continue; o.material = /glow$/.test(q) ? LAMP : DIM; o.castShadow = false; g.add(o); } g.scale.set(flip ? -k * .1 : k * .1, k * .1, k * .1); return g; }
  // 몸을 따라 움직이는 겹: 붉은 기운(몸보다 조금 큰 뒷면)과 그림자(옆에 비켜 선 어두운 몸)
  const RED = new T.MeshBasicMaterial({ color: 0xff4a36, transparent: true, opacity: .42, side: T.BackSide }), SHD = new T.MeshBasicMaterial({ color: 0x4a3580, transparent: true, opacity: .5 });
  RED.onBeforeCompile = s => { s.vertexShader = 'attribute vec3 sn;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + sn * .05;'); };
  const PUFF = new Map();   // 같은 자리의 면 방향을 고르게 한 겉옷 모양 (모서리가 벌어지지 않게)
  function puff(geo) {
    let g = PUFF.get(geo); if (g) return g; const p = geo.attributes.position, n = geo.attributes.normal, L = new Map(), a = new Float32Array(p.count * 3), K = [], v = new V3(); g = new T.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(geo.index);
    for (let i = 0; i < p.count; i++) { const k = K[i] = [p.getX(i), p.getY(i), p.getZ(i)].map(q => Math.round(q * 400)).join(), s = L.get(k) || L.set(k, new V3()).get(k); s.add(v.fromBufferAttribute(n, i)); }
    for (let i = 0; i < p.count; i++) v.copy(L.get(K[i])).normalize().toArray(a, i * 3); g.setAttribute('sn', new T.BufferAttribute(a, 3)); PUFF.set(geo, g); return g;
  }
  function twin(sk, mat) { const c = new T.SkinnedMesh(mat === RED ? puff(sk.geometry) : sk.geometry, mat); c.bindMode = 'detached'; c.bind(sk.skeleton, new T.Matrix4()); c.frustumCulled = false; c.renderOrder = 1; scene.add(c); return c; }
  function body(m, v) {
    if (!m.sf) return OLD(m, v); v.g.scale.setScalar(SZ); const d = v.g.monModel, x = XT.get(m.id); if (!d) return;
    if (x && x.g === v.g) { if (x.t) { x.t.visible = v.g.visible && m.hp > 0; if (m.sf === 8) { const f = v.face; x.t.position.set(-Math.sin(f) * .42 + Math.cos(f) * .34, .02, -Math.cos(f) * .42 - Math.sin(f) * .34); } } return; }
    if (!Set104.has(F)) { Set104.load(F); return; }
    let sk = null; d.model.traverse(o => { if (o.isSkinnedMesh && (!sk || o.name === 'body')) sk = o; }); if (!sk) return; if (x) drop(m.id);
    const p = P[m.ty], key = OF[m.ty] + '+' + SF_B[m.sf - 1], bone = n => Math.max(0, sk.skeleton.bones.findIndex(o => o.name === n)), y = { g: v.g, t: null, r: null }; XT.set(m.id, y);
    for (const [n, w, off, k, two] of PR[key] || PR[SF_B[m.sf - 1]]) for (const s of two ? [1, -1] : [1]) {
      if (n === 'eyes' && m.ty === 'T') continue;
      const i = bone(w === 'hd' || w === 'ey' || (w === 'nk' && p.q) ? 'joint_head' : 'joint_body'), q = p[w], g = new T.Group(), rx = w === 'nk' && p.q ? 1.05 : 0; g.matrixAutoUpdate = false;
      g.matrix.copy(sk.skeleton.boneInverses[i]).multiply(new T.Matrix4().compose(new V3(s * (q[0] + off[0]), q[1] + off[1] * (n !== 'cannon' ? 1 : p.q ? .55 : m.ty === 'X' ? 1.7 : 1), q[2] + off[2]), new T.Quaternion().setFromEuler(new T.Euler(rx, 0, 0)), new V3(1, 1, 1))); g.add(piece(n, p.k * k, s < 0)); g.traverse(o => { o.frustumCulled = false; }); sk.skeleton.bones[i].add(g);
    }
    if (m.sf === 3) { y.t = twin(sk, RED); const o = y.r = new T.Mesh(G.ring, fmat(0xff5a3a, .5)); o.rotation.x = -PI / 2; o.position.y = .05; o.scale.setScalar(.62); v.g.add(o); } else if (m.sf === 8) y.t = twin(sk, SHD);
    if (m.evo > 1 && key !== 'skel+black') OLD(m, v), v.g.scale.setScalar(SZ);
  }
  function drop(id) { const x = XT.get(id); if (!x) return; if (x.t) scene.remove(x.t); if (x.r) { x.r.removeFromParent(); x.r.material.dispose(); } XT.delete(id); }
  // 판정이 알리는 순간: n = 힘 번호 (0은 끌기 시작)
  function sx(e) {
    if (e.w === 'tback') { streak(X(e.x), Z(e.y), X(e.tx), Z(e.ty), 0xb98cff, .3, .35); ringFx(X(e.tx), Z(e.ty), 1.3, 0xb98cff, .35); emit(X(e.tx), .8, Z(e.ty), 'dark', 10, 2, 1); return true; }
    if (e.w !== 'sf') return false; const x = X(e.x), z = Z(e.y), r = (e.r || 40) / U, n = e.n, c = n ? parseInt(SF_T[SF_B[n - 1]][2].slice(1), 16) : 0xf0cf6a;
    if (n === 0) { ringFx(x, z, 1.7, c, .5); stars(x, 1.9, z, 5, [c, 0xff8a4a], 1.6, 2.2, .3); }
    else if (n === 1 || n === 2) { ringFx(x, z, 1.1, c, .4); emit(x, .3, z, 'plain', 9, 1.6, 2.6, c); }
    else if (n === 5) { ringFx(x, z, r, c, .34); emit(x, .3, z, 'plain', 10, 3.4, 1.8, c); }
    else if (n === 6) { ringFx(x, z, 1.5, c, .26); emit(x, .7, z, 'plain', 4, 2.6, 1.5, c); }
    else if (n === 8) { slashFx(x, z, rnd() * PI * 2, .2, 0x7a5fd0, .8); }
    else { shock(x, z, r, c, .4); emit(x, .5, z, 'fire', n === 7 ? 14 : 9, 3.6, 2.8); emit(x, .5, z, 'dark', 4, 1.8, 2); }
    return true;
  }
  const near = p => p && p.sk && p.sk.some(l => l.lv > 1 && SF_A.includes(l.id));
  function sync(s) {
    if (s && s.mode !== 'arena' && s.mode !== 'boss' && !Set104.has(F) && s.p.some(near)) Set104.load(F);   // 합칠 수 있게 되기 전에 미리 받는다
    if (XT.size) { const on = new Set(s ? s.m.map(m => m.id) : []); for (const id of [...XT.keys()]) if (!on.has(id)) drop(id); }
    for (let i = 0; s && i < s.p.length; i++) {   // 순간이동으로 떠난 자리: 남은 시간만큼 줄어드는 보라 원
      const p = s.p[i], on = p && p.tb > 0 && p.hp > 0 && !(p.uns > 0); let o = BK[i]; if (!on) { if (o) o.visible = false; continue; }
      if (!o) { o = BK[i] = new T.Mesh(G.ring, fmat(0xb98cff, .75)); o.rotation.x = -PI / 2; } inScene(o).visible = true; o.position.set(X(p.tbx), .09, Z(p.tby)); o.scale.setScalar(.35 + .5 * p.tb / SK.tele.back);
    }
  }
  function clear() { for (const id of [...XT.keys()]) drop(id); for (const o of BK) if (o) o.visible = false; }
  return { size, body, sx, sync, clear };
})();
