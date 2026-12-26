// 영웅 모양 (치비 툰): 별빛 마녀, 사자 기사, 숲 사냥꾼. 시안 5에서 고른 그림체.
// render.js 다음에 불러온다. 전역으로 내보내는 것은 HERO_IDS, HERO_INFO, mkHero, heroAnim, heroAnimEv.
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
  // 새 영웅 셋 (시안 88 모습, 시안 91 능력). 여기 옷은 모델을 받기 전에 잠깐 보이는 상자 영웅용
  DEF.nea = { ...DEF.hunter, n: '그림자 네아', ico: '🗡️', c: { ...DEF.hunter.c, torso: 0x2b2a3a, pants: 0x2b2a3a, boots: 0x3a3848, arm: 0x2b2a3a, cuff: 0xc03048, hair: 0xe8e8f4, eye: 0x1f8a80 } };
  DEF.tor = { ...DEF.lion, n: '바위심장 브로크', ico: '🔨', c: { ...DEF.lion.c, torso: 0x9a7438, hair: 0xe07820, eye: 0x7a4a1a } };
  DEF.ori = { ...DEF.star, n: '뼈피리 오린', ico: '👻', c: { ...DEF.star.c, torso: 0x2f5a34, pants: 0x24452a, arm: 0x2f5a34, hair: 0x6a4a78, eye: 0x2a5ac8 } };
  window.HERO_IDS = ['star', 'lion', 'hunter', 'nea', 'tor', 'ori'];
  window.HERO_INFO = id => DEF[id] || DEF.lion;
  // 영웅 모양 만들기 (render.js가 부른다). legs·arms는 [왼, 오른], arms[1]이 무기 든 팔.
  const mkBox = (id, team, ec) => {
    const def = DEF[id] || DEF.lion, h = body(def, team, ec);
    return { g: h.g, legs: [h.legL, h.legR], arms: [h.shL, h.shR], hips: h.hips, torso: h.torso, head: h.head, hipY0: h.hips.position.y, top: def.top, kn: null };
  };

  // ---- 3D 모델 영웅 (시안 96, v81: 여섯 모두 블렌더로 만든 모델. 갈리온·세라·키트는 로비 그림과 같은 모습) ----
  // models/hero/<이름>.glb 하나에 네 단계가 들어 있다. 조각 이름 앞이 단계: all_ 늘, s0_~s3_ 그 단계만, s01_·s23_ 두 단계. 웨이브에서만 레벨 6·12·18에 바뀐다 (dress)
  // 기사 동작 22개는 moves.glb 하나를 여섯이 같이 쓴다. 자기 파일에는 own_ 동작, 18레벨 자세 g3_idle, 덧붙는 줄(목도리·지팡이·망토)만 있다. 만드는 법: 시안공유/시안96-영웅자라는모습/만들기/slim96.js
  // sc = 크기, tall = 발~머리 높이 (안티 보호막 크기), top = 이름표 높이, sw = 기본 공격 동작, ts = 그 빠르기, shot = 탄 쏘기 동작, by = 스킬 종류에 따라 쓰는 자기 동작. 다 불러오기 전에는 위의 상자 영웅. ?nomodel 이면 상자 영웅만
  const MODELS = {
    lion: { sc: .81, tall: 1.85, top: 2.85, sw: '1H_Melee_Attack_Slice_Horizontal', shot: 'Spellcast_Shoot' },
    star: { sc: .81, tall: 2.1, top: 3.1, sw: 'Spellcast_Shoot', shot: 'Spellcast_Shoot' },
    hunter: { sc: .81, tall: 1.95, top: 2.75, sw: '2H_Ranged_Shoot', shot: '2H_Ranged_Shoot' },
    nea: { sc: 1.9 / 2.3, tall: 1.9, top: 2.75, sw: 'own_attack', ts: 2.1, shot: 'Spellcast_Shoot', by: {} },
    tor: { sc: 1.8 / 2.3, tall: 1.75, top: 2.6, sw: 'own_attack', ts: 2, shot: 'Spellcast_Shoot', by: { shield: 'own_skill', barrier: 'own_skill', ring: 'own_skill' } },
    ori: { sc: 2.15 / 2.3, tall: 2.1, top: 3.2, sw: 'own_attack', ts: 2, shot: 'Spellcast_Shoot', by: { summon: 'own_skill', turret: 'own_skill' } }
  };
  const KN = {}, USE = window.GLTF && !/[?&]nomodel/.test(location.search), GOT = {}, HVN = '?v=81';
  const swapIn = id => { if (typeof HV !== 'undefined') for (const h of HV) if (h && h.hero === id) h.hero = ''; };   // 이미 상자 영웅이면 모델로 다시 만든다
  const load = f => new Promise((ok, no) => new GLTF.GLTFLoader().load('models/hero/' + f + '.glb' + HVN, ok, undefined, no));
  let moves = null;
  // 고르거나 만났을 때 받는다 (한 명 0.5~0.9MB, 압축해서 0.2~0.3MB)
  function needOwn(id) {
    if (!USE || GOT[id] || !MODELS[id]) return; GOT[id] = 1; if (!moves) { moves = load('moves'); moves.catch(() => { moves = null; }); }
    Promise.all([load(id), moves]).then(([g, m]) => {
      const own = Object.fromEntries(g.animations.map(c => [c.name, c]));
      KN[id] = { scene: g.scene, scale: MODELS[id].sc, clips: g.animations.filter(c => /^(own|g3)_/.test(c.name)).concat(m.animations.map(c => own[c.name] ? new T.AnimationClip(c.name, c.duration, c.tracks.concat(own[c.name].tracks)) : c)) }; swapIn(id);
    }).catch(e => { setTimeout(() => { GOT[id] = 0; }, 5000); console.warn('모델을 못 불러왔어요', id, e); });
  }
  window.heroNeed = needOwn;
  for (const id of ['lion', 'star', 'hunter']) needOwn(id);   // 셋은 미리, 나머지는 필요할 때
  // ---- 웨이브에서 자라는 모습: 무기(6) → 어깨·망토(12) → 완성(18). 맞는 크기와 세기는 그대로 ----
  const GROW = [6, 12, 18], UPN = 40, UPT = 1.9; let upG = null, upM = null; const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3();
  const stageOf = lv => typeof Game !== 'undefined' && Game.s && Game.s.mode === 'wave' ? GROW.filter(x => lv >= x).length : 0;
  function dress(kn, st) { kn.st = st; for (const [o, k] of kn.parts) o.visible = k.includes(String(st)); kn.acts.Idle = st === 3 && kn.acts.g3_idle || kn.idle0; }
  function grow(h, lv, live, dt) {
    const kn = h.kn, st = stageOf(lv || 1);
    if (kn.st !== st && !kn.up && !h.phaseBase) {   // 유령이 된 동안은 기다린다 (보이는 조각을 render.js가 적어 두었다)
      if (kn.st === undefined || st < kn.st || !live) dress(kn, st);
      else {   // 금빛 알갱이가 발밑에서 천천히 올라오고 그 사이 장비가 바뀐다 (번쩍임 없음)
        upG = upG || new T.OctahedronGeometry(.05); upM = upM || new T.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: .95 });
        const m = new T.InstancedMesh(upG, upM, UPN); m.frustumCulled = false; h.g.add(m); kn.up = { t: 0, m, st };
        if (kn.base === 'Idle' && !kn.once) play(kn, 'Cheer', .15, true, 1.3);
      }
    }
    const u = kn.up; if (!u) return; u.t += dt; if (kn.st !== u.st && u.t > .7 && !h.phaseBase) dress(kn, u.st);
    for (let i = 0; i < UPN; i++) { const d = (i * .618) % 1 * .7, k = Math.max(0, Math.min(1, (u.t - d) / 1.1)), a = i * 2.4 + k * 2.2, r = .6 + .25 * Math.sin(i * 1.7) + k * .15; v3.set(Math.cos(a) * r, k * 2.3, Math.sin(a) * r); u.m.setMatrixAt(i, m4.compose(v3, q4, s3.setScalar(Math.max(1e-4, Math.sin(PI * k))))); } u.m.instanceMatrix.needsUpdate = true;
    if (u.t > UPT && kn.st === u.st) { h.g.remove(u.m); u.m.dispose(); kn.up = null; }
  }
  window.mkHero = (id, team, ec) => {
    const K = KN[id]; if (!K) { needOwn(id); return mkBox(id, team, ec); }
    const g = new T.Group(), m = GLTF.SkU.clone(K.scene), parts = [];
    m.scale.setScalar(K.scale);
    m.traverse(o => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; }
      const st = o.isMesh && /^s(\d+)_/.exec(o.name); if (st) parts.push([o, st[1]]);
    });
    g.add(m);
    const ring = new T.Mesh(new T.RingGeometry(.55, .72, 32), new T.MeshBasicMaterial({ color: team, transparent: true, opacity: .75, depthWrite: false }));
    ring.rotation.x = -PI / 2; ring.position.y = .04; g.add(ring);   // 팀 색: 발밑 고리
    const dummy = () => new T.Object3D(), mixer = new T.AnimationMixer(m), acts = {};
    for (const c of K.clips) acts[c.name] = mixer.clipAction(c); if (acts.own_idle) acts.Idle = acts.own_idle;
    const kn = { mixer, acts, cur: null, base: '', once: null, onceEnd: 0, M: MODELS[id], parts, idle0: acts.Idle, up: null,
      thigh: m.getObjectByName('upperleg.r'), shin: m.getObjectByName('lowerleg.r'), hips: m.getObjectByName('hips') };
    dress(kn, 0); kn.st = undefined; play(kn, 'Idle', 0);
    return { g, legs: [dummy(), dummy()], arms: [dummy(), dummy()], hips: null, torso: null, head: dummy(), hipY0: 0, top: MODELS[id].top, tall: MODELS[id].tall, kn };
  };
  // ---- 동작 고르기 ----
  function play(kn, name, fade = .15, once = false, ts = 1) {
    const a = kn.acts[name]; if (!a) return;
    if (kn.cur === a && !once) return;
    a.reset(); a.setEffectiveTimeScale(ts); a.setEffectiveWeight(1);
    a.setLoop(once ? T.LoopOnce : T.LoopRepeat, Infinity); a.clampWhenFinished = once;
    if (kn.cur && kn.cur !== a) a.crossFadeFrom(kn.cur, fade, false);
    a.play(); kn.cur = a;
    if (once) { kn.once = name; kn.onceEnd = performance.now() + (a.getClip().duration / ts) * 1000 * .92; }
  }
  function oneShot(i, name, ts = 1, force = false) {
    const h = typeof i === 'object' ? i : HV[i]; if (!h || !h.kn) return; const kn = h.kn;
    if (kn.base === 'Death_A') return;
    if (kn.once && !force && performance.now() < kn.onceEnd && /Attack|Spell|Dodge|Block_Attack/.test(kn.once) && /Hit/.test(name)) return;   // 공격 중에는 맞는 동작으로 끊지 않는다
    play(kn, name, .08, true, ts);
  }
  const ATK = { arc: '1H_Melee_Attack_Slice_Diagonal', stab: '1H_Melee_Attack_Stab', slam: '2H_Melee_Attack_Chop', spin: '2H_Melee_Attack_Spin', strike: 'Spellcast_Raise', drop: 'Spellcast_Long', tremor: '2H_Melee_Attack_Chop', shout: 'Cheer', line: '1H_Melee_Attack_Chop',
    dash: 'Dodge_Forward', tele: 'Spellcast_Raise', blink: 'Dodge_Forward', shield: 'Block', barrier: 'Spellcast_Raise', mirror: 'Block', summon: 'Spellcast_Raise', turret: 'Use_Item', sprint: 'Cheer', ghost: 'Cheer', stealth: 'Interact', rewind: 'Spellcast_Raise',
    pillar: '2H_Melee_Attack_Chop', duel: 'Spellcast_Raise', ring: 'Spellcast_Long', veil: 'Spellcast_Raise', tgt: 'Spellcast_Long', anti: 'Spellcast_Raise', dispel: 'Spellcast_Long' };
  const IMPACT = { arc: .45, stab: .4, slam: .5, spin: .35, line: .45, shot: .5, proj: .5, tgt: .5 };   // 동작의 몇 % 지점에서 맞는지 (대략)
  function castAnim(e) {
    const h = e.h || HV[e.a]; if (!h || !h.kn) return;   // e.h: 분신 (시안 85)
    const id = SKI[e.id], D = SK[id]; if (!D || D.cat === 'aura') return;
    if (bid(id) === 'hammer') { h.kn.once = null; return; }
    if (bid(id) === 'whirl' || id === 'ghost') return;
    const name = h.kn.M.by && h.kn.M.by[D.kind] || (D.kind === 'shot' || D.kind === 'proj' ? h.kn.M.shot : ATK[D.kind] || h.kn.M.shot), a = h.kn.acts[name]; if (!a) return;
    const w = D.wind || D.delay || 0, dur = a.getClip().duration;
    const ts = w > .05 && IMPACT[D.kind] ? Math.max(.7, Math.min(3, dur * IMPACT[D.kind] / w)) : Math.max(1, Math.min(2.2, dur / .6));
    oneShot(h, name, ts, true);
  }
  // 매 장면 (ui.js frame, syncHero 다음): 위치·방향은 render.js가 정하고, 여기선 모델 동작만
  window.heroAnim = (i, v, dt) => {
    const h = typeof i === 'object' ? i : HV[i]; if (!h || !h.kn) return;
    h.g.rotation.z = 0; h.g.position.y = 0;   // 상자 영웅의 "옆으로 쓰러지기" 대신 쓰러짐 동작
    grow(h, typeof i === 'object' ? (Game.s.p[v.tm] || {}).lv : v.lv, v.hp > 0, dt);   // 분신은 주인의 레벨을 따른다
    const kn = h.kn, sp = h.kpx === undefined ? 0 : Math.hypot(h.x - h.kpx, h.y - h.kpy) / Math.max(dt, 1e-3) / 40; h.kpx = h.x; h.kpy = h.y;
    if (kn.stompRest) { for (const [bone, q] of kn.stompRest) bone.quaternion.copy(q); kn.stompRest = null; }
    kn.sp = (kn.sp || 0) + (sp - (kn.sp || 0)) * Math.min(1, dt * 10);
    let base = 'Idle';
    if (v.hp <= 0) base = 'Death_A';
    else if (v.shield > 0) base = 'Blocking';
    else if ((v.stun || 0) > 0) base = 'Hit_B';
    else if (kn.sp > 3.2) base = 'Running_A';
    else if (kn.sp > .6) base = 'Walking_A';
    if (base === 'Death_A' && kn.base !== 'Death_A') { kn.once = null; kn.base = base; play(kn, 'Death_A', .1, true); kn.onceEnd = Infinity; }
    else if (base !== 'Death_A') {
      if (kn.base === 'Death_A') kn.once = null;
      const busy = kn.once && performance.now() < kn.onceEnd;
      if (!busy) { kn.once = null; if (kn.base !== base || !kn.cur || kn.cur !== kn.acts[base]) play(kn, base, .18); kn.base = base; }
      const ra = kn.acts.Running_A, wa = kn.acts.Walking_A;
      if (kn.cur === ra) ra.setEffectiveTimeScale(Math.max(.7, Math.min(1.5, kn.sp / 5.5)));
      if (kn.cur === wa) wa.setEffectiveTimeScale(Math.max(.7, Math.min(1.6, kn.sp / 2)));
    }
    kn.mixer.update(dt);
  };
  window.twinAct = (h, id, a) => id === undefined ? h.kn && oneShot(h, h.kn.M.sw, h.kn.M.ts || 1.6, true) : castAnim({ h, a, id });   // 분신: 기본 공격 / 스킬 동작
  window.stompPose = (h, lift, land) => {
    if (h.kn) {
      const { thigh, shin, hips } = h.kn;
      h.kn.stompRest = [thigh, shin, hips].filter(Boolean).map(b => [b, b.quaternion.clone()]);
      if (thigh) thigh.rotateX(-1.85 * lift);
      if (shin) shin.rotateX(1.45 * lift);
      if (hips) hips.rotateZ(-.12 * lift);
      h.g.position.y -= .08 * land;
    } else {
      h.legs[1].rotation.x = -1.85 * lift;
      h.legs[0].rotation.x = -.29 * land;
      if (h.torso) { h.torso.rotation.x = -.26 * lift + .19 * land; h.torso.rotation.z = -.15 * lift; }
      if (h.hips) h.hips.position.y -= .08 * land;
      h.arms[0].rotation.x = -.55 * lift; h.arms[1].rotation.x = -.45 * lift;
    }
  };
  // 이긴 쪽 포즈 (쓰러뜨림 카메라, round.js): 동작 하나를 틀어 두고(once = 'POSE') 풀 때까지 다른 동작으로 안 바꾼다. name 없으면 풀기
  window.heroPose = (i, name, loop) => {
    const h = HV[i]; if (!h || !h.kn) return false; const kn = h.kn;
    if (!name) { kn.once = null; kn.onceEnd = 0; kn.base = ''; return true; }
    if (!kn.acts[name]) return false;
    play(kn, name, .2, !loop); kn.once = 'POSE'; kn.onceEnd = Infinity; kn.base = 'POSE'; return true;
  };
  // 사건 → 동작 (render.js onEv)
  window.heroAnimEv = e => {
    if (e.k === 'cs') castAnim(e);
    else if (e.k === 'sw') { const h = HV[e.a]; if (h && h.kn) oneShot(e.a, h.kn.M.sw, h.kn.M.ts || 1.6, true); }   // 기본 공격 (영웅마다 다른 동작)
    else if (e.k === 'atk' && !e.burn && e.d >= 3) oneShot(e.b, e.d >= 20 ? 'Hit_B' : 'Hit_A', 1.4);
  };
})();
