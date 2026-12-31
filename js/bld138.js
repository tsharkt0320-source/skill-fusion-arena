// ---------- 새 건물의 모습 (시안 138): 웨이브 탑 · 라인전 본진 · 몬스터 문 · 소굴 넷의 장식 · 상점 ----------
// 맵(map89.js)이 만든 조각을 새 모델로 바꿔 끼운다. 자리·크기·부딪힘은 예전 그대로이고 모습만 바뀐다. 모델은 models/set/b-*.glb. 못 받은 것은 예전 모습이 나온다
const Bld138 = (() => {
  const T = T3; if (!T || !window.GLTF) return { get: () => Promise.resolve(null), grp: () => null };
  const Q = {}, NEW = { lane: ['bastion'], wave: ['tower', 'gate', 'lair1', 'lair2', 'lair3', 'lair4'], dark: ['tower'] }, C = o => new T.Box3().setFromObject(o).getCenter(new T.Vector3());
  // 모델 하나 → { 조각 이름: 모양, map: 그림 }. 빛나는 조각은 이름 끝이 _glow
  const get = k => Q[k] || (Q[k] = new GLTF.GLTFLoader().loadAsync('models/set/b-' + k + '.glb?v=' + (window.GAMEV || 0)).then(g => {
    const o = {}; g.scene.updateMatrixWorld(true);
    g.scene.traverse(m => {
      if (!m.isMesh) return; const q = m.geometry.clone(), p = q.attributes.position, a = new Float32Array(p.count * 3), v = new T.Vector3();
      for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3);
      q.setAttribute('position', new T.BufferAttribute(a, 3)); q.boundingBox = q.boundingSphere = null; o[m.name] = q; o.map = o.map || m.material.map;
    });
    if (o.map) { o.map.colorSpace = T.NoColorSpace; o.map.anisotropy = 4; o.map.needsUpdate = true; } return o;
  }).catch(e => { console.warn('새 건물 모델을 못 불러왔어요', k, e); return null; }));
  // 빨강 편: 파란 천과 수정만 빨갛게 바꾼다
  const red = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { vec3 c = diffuseColor.rgb; float k = smoothstep(.03, .14, c.b - max(c.r, c.g * .9)); diffuseColor.rgb = mix(c, vec3(c.b * 1.05, c.r * .85 + c.g * .12, c.r * .7 + c.g * .2), k); }`); };
  const mt = (q, map, glow, r) => {
    const o = { side: T.DoubleSide }; if (q.attributes.uv) o.map = map; else o.vertexColors = true;
    const m = glow ? new T.MeshBasicMaterial(o) : new T.MeshLambertMaterial({ ...o, color: 0xf2f2f2, shadowSide: T.FrontSide });
    if (r) { m.onBeforeCompile = red; m.customProgramCacheKey = () => 'red138'; } return m;
  };
  const grp = (o, ks, r) => { const g = new T.Group(); for (const k of ks) for (const [n, l] of [[k, 0], [k + '_glow', 1]]) if (o[n]) { const m = new T.Mesh(o[n], mt(o[n], o.map, l, r)); m.castShadow = m.receiveShadow = !l; g.add(m); } return g; };
  function towers(k, M, o) {
    M.towers.forEach((t, i) => {
      const lane = k === 'lane', r = lane && i === 1, b = grp(o, ['body'], r), cr = grp(o, ['core'], r), y = C(cr).y, g = new T.Group(), at = lane ? t.cr.position : C(t.base), lo = new T.Box3().setFromObject(t.cr).min.y;
      for (const m of [...cr.children]) { m.geometry = m.geometry.clone().translate(0, -y, 0); g.add(m); }
      g.scale.setScalar(t.cr.scale.x); g.position.set(t.cr.position.x, lo - new T.Box3().setFromObject(g).min.y, t.cr.position.z);   // 수정은 예전처럼 제자리에서 돈다
      b.position.set(at.x, 0, at.z); if (r) b.rotation.y = Math.PI; t.base = b; t.cr = g;
    });
  }
  // 문이 절반 아래로 약해지면 몸에 번지는 금
  const crackM = () => { const m = new T.MeshBasicMaterial({ color: 0xe6a0ff, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.customProgramCacheKey = () => 'crack138';
    m.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vC;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = position;'); s.fragmentShader = 'varying vec3 vC;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif (abs(sin(vC.x * 2.3 + sin(vC.y * 3.1 + vC.z * 2.) * 1.5 + sin(vC.y * 9.) * .22)) > .055) discard;'); }; return m; };
  const FW = [[-1, 0], [1, 0], [0, 1], [0, -1]], LEAN = .8;   // 문이 보는 쪽(맵 가운데), 뒤로 누운 각도
  function gates(M, o) {
    M.gates.forEach((g, i) => {
      const [fx, fz] = FW[i], b = new T.Box3().setFromObject(g.portal), c = b.getCenter(new T.Vector3()), f = new T.Vector3(fx, 0, fz), n = f.clone().multiplyScalar(Math.cos(LEAN)).setY(Math.sin(LEAN)), r = new T.Vector3(0, 1, 0).cross(f).normalize(), mx = new T.Matrix4().makeBasis(r, n.clone().cross(r), n);
      const d = fx ? (b.max.x - b.min.x) / 2 : (b.max.z - b.min.z) / 2, body = grp(o, ['body']), port = grp(o, ['portal']), cr = new T.Group(), k = new T.Mesh(o.body, crackM()); cr.add(k); port.material = port.children[0].material;   // exped.js가 소용돌이 빛을 바꾼다
      for (const [w, q] of [['gate', body], ['portal', port], ['crack', cr]]) {
        q.applyMatrix4(mx); q.position.set(c.x, -.5, c.z).addScaledVector(f, d + .1); q.visible = g[w].visible;
        const j = M.parts.indexOf(g[w]); if (j >= 0) M.parts[j] = q; else M.parts.push(q); g[w] = q;
      }
    });
  }
  // 소굴마다 벽 앞에 셋씩 [각도, 크기]: 카메라에서 잘 보이는 벽 쪽. 벽이 이미 막는 자리라 길은 그대로다
  const PR = [[[-3.45, 1.05], [-2.45, 1.25], [-1.5, .95]], [[3.2, 1.1], [2.35, 1.25], [1.5, 1.05]], [[-2.4, 1.25], [-1.55, 1], [-.75, .8]], [[2.4, 1.25], [1.55, 1], [.75, .8]]];
  function lair(M, i, o) {
    const [x, y] = CFG.wave.lair.at[i], q = new T.Object3D(), L = PR[i].map(([a, k]) => { q.position.set(X(x) + Math.sin(a) * 4, 0, Z(y) + Math.cos(a) * 4); q.rotation.y = (a + (a < 0 ? Math.PI : -Math.PI)) * .7; q.scale.set(k, k, k * .75); q.updateMatrix(); return q.matrix.clone(); });
    for (const m of grp(o, ['body']).children) { const n = new T.InstancedMesh(m.geometry, m.material, L.length); L.forEach((e, j) => n.setMatrixAt(j, e)); n.computeBoundingSphere(); n.receiveShadow = m.receiveShadow; M.parts.push(n); }
  }
  // 맵과 함께 받아서(load.js가 센다) 맵이 다 되면 끼운다. 하나가 잘못돼도 그것만 예전 모습
  const load0 = Map89.load;
  Map89.load = k => {
    const L = (NEW[k] || []).map(n => [n, get(n)]);
    return load0(k).then(async M => {
      for (const [n, p] of L) { const o = await p; if (o) try { if (n === 'gate') gates(M, o); else if (n.startsWith('lair')) lair(M, n.slice(4) - 1, o); else towers(k, M, o); } catch (e) { console.warn('새 건물을 못 끼웠어요', n, e); } }
      return M;
    });
  };
  return { get, grp };
})();
