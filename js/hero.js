// 영웅 모양 (치비 툰): 별빛 마녀, 사자 기사, 숲 사냥꾼. 시안 5에서 고른 그림체.
// render.js 다음에 불러온다. 전역으로 내보내는 것은 HERO_IDS, HERO_INFO, mkHero 셋뿐.
(() => {
  const T = window.THREE; if (!T) return;
  const PI = Math.PI;
  const SPH = (r, a, b, ...x) => new T.SphereGeometry(r, a || 20, b || 14, ...x), CYL = (t, b, h, n, ...x) => new T.CylinderGeometry(t, b, h, n || 16, ...x),
    CONE = (r, h, n, ...x) => new T.ConeGeometry(r, h, n || 14, ...x), BOX = (w, h, d) => new T.BoxGeometry(w, h, d), TOR = (r, t) => new T.TorusGeometry(r, t, 8, 24);
  // 3단 만화 음영 + 검은 외곽선
  const grad = (() => { const c = document.createElement('canvas'); c.width = 3; c.height = 1; const x = c.getContext('2d'); ['#7a7a7a', '#c4c4c4', '#ffffff'].forEach((col, i) => { x.fillStyle = col; x.fillRect(i, 0, 1, 1); }); const t = new T.CanvasTexture(c); t.minFilter = t.magFilter = T.NearestFilter; return t; })();
  const OUTM = new T.MeshBasicMaterial({ color: 0x181424, side: T.BackSide }), MC = {};
  const toon = c => MC['t' + c] || (MC['t' + c] = new T.MeshToonMaterial({ color: c, gradientMap: grad }));
  const basic = c => MC['b' + c] || (MC['b' + c] = new T.MeshBasicMaterial({ color: c }));
  const fade = (c, op) => MC['f' + c + op] || (MC['f' + c + op] = new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false }));
  const dbl = c => MC['d' + c] || (MC['d' + c] = new T.MeshToonMaterial({ color: c, gradientMap: grad, side: T.DoubleSide }));
  function outline(m, e) {
    const g = m.geometry; g.computeBoundingBox(); const s = new T.Vector3(), c = new T.Vector3(); g.boundingBox.getSize(s); g.boundingBox.getCenter(c);
    const f = new T.Vector3((s.x + e) / Math.max(s.x, .01), (s.y + e) / Math.max(s.y, .01), (s.z + e) / Math.max(s.z, .01)), ol = new T.Mesh(g, OUTM);
    ol.scale.copy(f); ol.position.set(c.x * (1 - f.x), c.y * (1 - f.y), c.z * (1 - f.z)); m.add(ol);
  }
  // kind: glow·eye = 빛나는/눈(외곽선 없음), ds = 양면(망토·치마), 그 외 = 만화 음영
  function pt(parent, geo, col, kind, pos, rv, sv) {
    const flat = kind === 'glow' || kind === 'eye', m = new T.Mesh(geo, flat ? basic(col) : kind === 'ds' ? dbl(col) : toon(col));
    if (pos) m.position.set(pos[0], pos[1], pos[2]); if (rv) m.rotation.set(rv[0], rv[1], rv[2]); if (sv) m.scale.set(sv[0], sv[1], sv[2]);
    if (!flat && kind !== 'ds') { outline(m, .035); m.castShadow = true; }
    parent.add(m); return m;
  }
  function starGeo(r, d) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, rr = i % 2 ? r * .45 : r, x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) s.lineTo(x, y); else s.moveTo(x, y); } const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; }
  function seg3(parent, a, b, col, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), m = pt(parent, CYL(r, r, d.length(), 5), col, 'eye'); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); }
  const capeGeo = (r0, r1, len) => CYL(r0, r1, len, 16, 1, true, PI / 2 + .2, PI - .4);
  // 몸 비율 (치비): 다리 짧고 머리 큼
  const D = { L: .36, legR: .085, hipW: .1, torsoW: .26, torsoH: .4, headR: .36, shX: .28, shY: .34, armL: .3, armR: .072, handR: .1, ws: .8 };
  const RED = 0xe8342a, GOLD = 0xffc43a, STEEL = 0xd2d8e2, SCALE = 1.06;   // 타워 100 기준 영웅 65 (시안 13, 예전 1.55 = 95)

  function face(h, c) {
    const R = D.headR, hc = h.hc, hd = h.head, ex = R * .34, ey = -R * .08, ez = Math.sqrt(R * R - ex * ex - ey * ey) * .97;
    for (const s of [-1, 1]) {
      pt(hd, SPH(1, 12, 8), c.eye, 'eye', [s * ex, hc + ey, ez], null, [R * .1, R * .15, R * .05]);
      pt(hd, SPH(1, 6, 4), 0xffffff, 'eye', [s * ex + R * .035, hc + ey + R * .06, ez + R * .04], null, [R * .04, R * .045, R * .02]);
      const b = new T.Mesh(SPH(1, 8, 6), fade(0xff7a9a, .55)); b.position.set(s * ex * 1.35, hc + ey - R * .22, ez * .86); b.scale.set(R * .12, R * .06, R * .03); hd.add(b);
      pt(hd, BOX(R * .2, R * .05, R * .05), c.hair, 'eye', [s * ex, hc + ey + R * .24, ez * .95], [0, 0, s * .18]);
    }
    pt(hd, BOX(R * .16, R * .045, R * .04), 0x5a2a2a, 'eye', [0, hc - R * .32, R * .92]);
  }
  // 뼈대. 걷기·공격 때 render.js가 legs·arms의 rotation.x를 바꾼다.
  function body(def, team, ec) {
    const c = def.c, g = new T.Group(), k = new T.Group(); k.scale.setScalar(SCALE); g.add(k);
    const blob = new T.Mesh(new T.CircleGeometry(D.torsoW * 2.2, 20), fade(0x14280e, .3)); blob.rotation.x = -PI / 2; blob.position.y = .02; k.add(blob);
    const ring = new T.Mesh(new T.RingGeometry(D.torsoW * 2.05, D.torsoW * 2.4, 28), fade(team, .85)); ring.rotation.x = -PI / 2; ring.position.y = .025; k.add(ring);
    const h = { g, hc: D.headR * .85 };
    const hips = new T.Group(); hips.position.y = D.L; k.add(hips); h.hips = hips;
    const leg = s => { const lg = new T.Group(); lg.position.set(s * D.hipW, 0, 0); hips.add(lg); const len = D.L * .78;
      pt(lg, CYL(D.legR, D.legR * .85, len, 12), c.pants, def.metal ? 'm' : 'c', [0, -len / 2, 0]);
      pt(lg, CYL(D.legR * 1.22, D.legR * 1.15, D.L * .32, 12), c.boots, 'c', [0, -D.L * .8, 0]);
      pt(lg, SPH(D.legR * 1.25, 14, 10), c.boots, 'c', [0, -D.L + D.legR * .95, D.legR * .5], null, [1, .8, 1.45]); return lg; };
    h.legL = leg(1); h.legR = leg(-1);
    pt(hips, SPH(D.torsoW * .9, 16, 10), c.pants, 'c', [0, 0, 0], null, [1, .55, .8]);
    const torso = new T.Group(); hips.add(torso); h.torso = torso;
    const w = D.torsoW, th = D.torsoH, prof = [[0, 0], [w * .82, 0], [w * .9, th * .3], [w * 1.04, th * .7], [w * .95, th * .92], [w * .5, th * 1.02], [0, th * 1.04]].map(p => new T.Vector2(p[0], p[1]));
    pt(torso, new T.LatheGeometry(prof, 18), c.torso, 'c', [0, 0, 0], null, [1, 1, .78]);
    const head = new T.Group(); head.position.y = th; torso.add(head); h.head = head;
    const R = D.headR; pt(head, CYL(R * .3, R * .34, R * .4, 10), c.skin, 'c', [0, R * .05, 0]); pt(head, SPH(R, 22, 16), c.skin, 'c', [0, h.hc, 0], null, [1, .98, .96]);
    face(h, c);
    const arm = s => { const sh = new T.Group(); sh.position.set(s * D.shX, D.shY, 0); sh.rotation.set(.05, 0, s * .22); torso.add(sh);
      pt(sh, SPH(D.armR * 1.25, 12, 8), c.arm, 'c', [0, 0, 0]); pt(sh, CYL(D.armR * .9, D.armR, D.armL, 12), c.arm, 'c', [0, -D.armL / 2, 0]);
      pt(sh, CYL(D.armR * 1.18, D.armR * 1.1, D.armL * .34, 12), c.cuff, 'c', [0, -D.armL * .8, 0]);
      const hand = new T.Group(); hand.position.y = -D.armL - D.handR * .55; sh.add(hand);
      pt(hand, SPH(D.handR, 14, 10), c.hand, 'c', [0, 0, 0], null, [1, 1.05, .95]); pt(hand, SPH(D.handR * .45, 8, 6), c.hand, 'c', [-s * D.handR * .2, D.handR * .3, D.handR * .7]);
      return { sh, hand }; };
    const r = arm(-1), l = arm(1); h.shR = r.sh; h.handR = r.hand; h.shL = l.sh; h.handL = l.hand;
    h.wpn = new T.Group(); h.wpn.rotation.x = PI / 2 - .55; h.wpn.scale.setScalar(D.ws); h.handR.add(h.wpn);
    h.off = new T.Group(); h.off.rotation.x = -.05; h.off.scale.setScalar(D.ws); h.handL.add(h.off);
    pt(hips, SPH(w * .14, 10, 8), ec, 'glow', [0, w * .25, w * .9]);   // 속성 보석
    def.dress(h, c, R, h.hc, w, th);
    return h;
  }

  const DEF = {
    star: { n: '별빛 마녀', ico: '🌟', top: 3.4,
      c: { skin: 0xffd8c0, torso: 0x7a44d8, pants: 0x4a2a8a, boots: 0x3a2448, arm: 0x7a44d8, cuff: GOLD, hand: 0xffd8c0, hair: 0xffd36a, eye: 0x5a2a9a },
      dress(h, c, R, hc, w, th) {
        const hd = h.head, HAT = 0x3a2470;
        pt(hd, SPH(R * 1.07, 20, 12, PI / 2 + .8, PI * 2 - 1.6, 0, PI * .78), c.hair, 'c', [0, hc, 0]);
        pt(hd, SPH(R * 1.07, 16, 8, PI / 2 - .85, 1.7, 0, PI * .3), c.hair, 'c', [0, hc, 0]);
        pt(hd, SPH(R * .8, 14, 10), c.hair, 'c', [0, hc - R * .55, -R * .42], null, [1.15, 1.35, .6]);
        for (const s of [-1, 1]) pt(hd, CYL(R * .17, R * .1, R * .95, 8), c.hair, 'c', [s * R * .88, hc - R * .45, R * .2]);
        pt(hd, CYL(R * 1.8, R * 1.8, R * .1, 28), HAT, 'c', [0, hc + R * .62, -R * .05], [-.12, 0, .08]);
        pt(hd, CONE(R * .92, R * 1.35, 18), HAT, 'c', [0, hc + R * 1.28, -R * .12], [-.15, 0, .06]);
        pt(hd, CONE(R * .46, R * .95, 14), HAT, 'c', [R * .18, hc + R * 2.08, -R * .42], [-.75, 0, -.25]);
        pt(hd, CYL(R * .9, R * .95, R * .17, 20), GOLD, 'c', [0, hc + R * .74, -R * .07], [-.13, 0, .07]);
        pt(hd, starGeo(R * .22, R * .08), 0xfff070, 'glow', [0, hc + R * .78, R * .86], [-.13, 0, 0]);
        pt(h.torso, TOR(w * .5, w * .12), GOLD, 'c', [0, th * .96, 0], [PI / 2, 0, 0]);
        pt(h.torso, capeGeo(w * .7, w * 1.4, th + D.L * .75), 0x2a1a5a, 'ds', [0, th - (th + D.L * .75) / 2, -w * .1]);
        pt(h.hips, CYL(w * .85, w * 1.6, D.L * .85, 20, 1, true), c.pants, 'ds', [0, -D.L * .36, 0]);
        pt(h.hips, TOR(w * 1.6, w * .06), GOLD, 'c', [0, -D.L * .78, 0], [PI / 2, 0, 0]);
        const k = h.wpn;
        pt(k, CYL(.028, .028, 1.6, 8), 0x6a4024, 'c', [0, .3, 0]);
        pt(k, new T.TorusGeometry(.17, .035, 8, 18, PI * 1.35), GOLD, 'c', [0, 1.24, 0], [0, PI / 2, PI * .82]);
        pt(k, starGeo(.12, .05), 0xfff070, 'glow', [0, 1.24, 0], [0, PI / 2, 0]);
      } },
    lion: { n: '사자 기사', ico: '🦁', top: 2.85, metal: 1,
      c: { skin: 0xf2c09a, torso: STEEL, pants: 0xb8c0cc, boots: STEEL, arm: STEEL, cuff: GOLD, hand: 0xb8c0cc, hair: 0x8a5a2a, eye: 0x2a4a8a },
      dress(h, c, R, hc, w, th) {
        const hd = h.head, BLUE = 0x2a5ad8;
        pt(hd, SPH(R * 1.13, 22, 14, PI / 2 + .85, PI * 2 - 1.7, 0, PI * .72), STEEL, 'c', [0, hc + R * .04, 0]);
        pt(hd, TOR(R * 1.1, R * .065), GOLD, 'c', [0, hc + R * .4, 0], [PI / 2 - .1, 0, 0]);
        for (const s of [-1, 1]) pt(hd, BOX(R * .22, R * .62, R * .5), STEEL, 'c', [s * R * .93, hc - R * .2, R * .22], [0, s * .35, 0]);
        pt(hd, BOX(R * .1, R * .32, R * 1.6), GOLD, 'c', [0, hc + R * 1.05, -R * .1]);
        for (let i = 0; i < 6; i++) pt(hd, SPH(R * .24, 10, 8), RED, 'c', [0, hc + R * 1.22 - i * i * R * .035, R * .42 - i * R * .3], null, [.6, 1, 1.25]);
        pt(h.torso, BOX(w * 1.0, th * .82, w * .08), BLUE, 'c', [0, th * .45, w * .8]);
        pt(h.torso, starGeo(w * .26, w * .06), GOLD, 'c', [0, th * .55, w * .86]);
        pt(h.hips, BOX(w * .9, D.L * .7, w * .06), BLUE, 'c', [0, -D.L * .28, w * .74]);
        for (const s of [-1, 1]) {
          pt(h.torso, SPH(D.armR * 2.5, 14, 10, 0, PI * 2, 0, PI * .5), STEEL, 'c', [s * D.shX, D.shY + D.armR * .35, 0], [0, 0, -s * .4]);
          pt(h.torso, TOR(D.armR * 2.45, D.armR * .22), GOLD, 'c', [s * D.shX * 1.02, D.shY + D.armR * .3, 0], [PI / 2, 0, -s * .4]);
        }
        pt(h.torso, capeGeo(w * .75, w * 1.35, th + D.L * .6), 0xc82a3a, 'ds', [0, th - (th + D.L * .6) / 2, -w * .1]);
        const o = h.off, sx = .08;
        pt(o, CYL(.42, .42, .07, 28), BLUE, 'c', [sx, .12, .14], [PI / 2, 0, 0]);
        pt(o, TOR(.42, .045), GOLD, 'c', [sx, .12, .18]);
        pt(o, SPH(.12, 12, 8), GOLD, 'c', [sx, .12, .19], null, [1, 1, .5]);
        for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; pt(o, CONE(.045, .16, 6), GOLD, 'c', [sx + Math.cos(a) * .22, .12 + Math.sin(a) * .22, .19], [0, 0, a - PI / 2]); }
        const k = h.wpn;
        pt(k, CYL(.035, .035, .24, 8), 0x2a3a6a, 'c', [0, 0, 0]); pt(k, SPH(.055, 8, 6), GOLD, 'c', [0, -.14, 0]);
        pt(k, BOX(.34, .06, .08), GOLD, 'c', [0, .14, 0]); pt(k, BOX(.12, .85, .035), 0xeef2f8, 'c', [0, .6, 0]);
        pt(k, CONE(.085, .2, 4), 0xeef2f8, 'c', [0, 1.12, 0], [0, PI / 4, 0], [1, 1, .35]);
      } },
    hunter: { n: '숲 사냥꾼', ico: '🏹', top: 2.6,
      c: { skin: 0xe8b48a, torso: 0x7a5030, pants: 0x4a5636, boots: 0x4a3220, arm: 0x3a8a4a, cuff: 0x6a4a2a, hand: 0x6a4a2a, hair: 0x3a2a1a, eye: 0x2a6a3a },
      dress(h, c, R, hc, w, th) {
        const hd = h.head, HOOD = 0x2f7a3a;
        pt(hd, SPH(R * 1.03, 16, 8, PI / 2 - .8, 1.6, PI * .1, PI * .22), c.hair, 'c', [0, hc, 0]);
        pt(hd, SPH(R * 1.15, 22, 14, PI / 2 + .95, PI * 2 - 1.9, 0, PI * .72), HOOD, 'c', [0, hc + R * .05, -R * .02]);
        pt(hd, CONE(R * .42, R * .85, 10), HOOD, 'c', [0, hc + R * .48, -R * .98], [-2.0, 0, 0]);
        pt(hd, SPH(R * 1.02, 18, 10, PI / 2 - .95, 1.9, PI * .62, PI * .26), 0x24502c, 'c', [0, hc - R * .04, 0]);
        pt(h.torso, TOR(w * .52, w * .14), HOOD, 'c', [0, th * .97, 0], [PI / 2, 0, 0]);
        pt(h.torso, capeGeo(w * .75, w * 1.25, th + D.L * .4), HOOD, 'ds', [0, th - (th + D.L * .4) / 2, -w * .12]);
        pt(h.torso, BOX(w * 1.7, w * .12, w * .1), 0x4a2a18, 'c', [0, th * .55, w * .2], [0, 0, .7]);
        const q = new T.Group(); q.position.set(-w * .3, th * .62, -w * .95); q.rotation.set(.25, 0, .5); h.torso.add(q);
        pt(q, CYL(w * .24, w * .2, th * 1.1, 12), 0x6a4024, 'c', [0, 0, 0]);
        for (let i = 0; i < 3; i++) { pt(q, CYL(.012, .012, th * .4, 5), 0xd8c8a0, 'c', [(i - 1) * w * .1, th * .7, 0]); pt(q, CONE(w * .08, w * .22, 4), RED, 'c', [(i - 1) * w * .1, th * .82, 0], null, [1, 1, .3]); }
        pt(h.hips, TOR(w * .86, w * .1), 0x4a2a18, 'c', [0, w * .22, 0], [PI / 2, 0, 0]);
        const bg = new T.Group(); h.off.add(bg);
        pt(bg, new T.TorusGeometry(.6, .035, 8, 24, PI), 0x8a5a2a, 'c', [0, 0, -.6], [0, -PI / 2, -PI / 2]);
        for (const s of [-1, 1]) pt(bg, CONE(.05, .14, 6), GOLD, 'c', [0, s * .62, -.6], [s < 0 ? PI : 0, 0, 0]);
        pt(bg, CYL(.05, .05, .2, 8), 0x4a2a18, 'c', [0, 0, 0]);
        seg3(bg, [0, .6, -.6], [0, -.6, -.6], 0xf4f0e0, .009);
      } }
  };
  window.HERO_IDS = ['star', 'lion', 'hunter'];
  window.HERO_INFO = id => DEF[id] || DEF.lion;
  // 영웅 모양 만들기 (render.js가 부른다). legs·arms는 [왼, 오른], arms[1]이 무기 든 팔.
  window.mkHero = (id, team, ec) => {
    const def = DEF[id] || DEF.lion, h = body(def, team, ec);
    return { g: h.g, legs: [h.legL, h.legR], arms: [h.shL, h.shR], hips: h.hips, torso: h.torso, head: h.head, hipY0: h.hips.position.y, top: def.top };
  };
})();
