// 연결 담당 (지금은 PeerJS). 나중에 다른 서버로 바꿀 때 이 파일만 바꾼다.
// ---------- 연결 담당 (지금은 PeerJS. 나중에 Firebase/서버로 이 부분만 바꾼다) ----------
const Net = {
  peer: null, conn: null, fast: null, links: [], lag: 0, onData: null, onOpen: null, onClose: null, onError: null, onIncoming: null,
  host(code, cb) {
    this.peer = new Peer(PREFIX + code, { debug: 0 });
    this.peer.on('open', () => cb(null));
    this.peer.on('error', e => (this.onError || cb)(e));
    this.peer.on('connection', c => this.onIncoming(new Link(c)));
    const p = this.peer, again = () => { if (this.peer === p && !p.destroyed && p.disconnected) try { p.reconnect(); } catch (e) {} };   // 폰에서 카톡에 다녀오면 끊긴다: 같은 번호로 다시 잇는다
    p.on('disconnected', () => setTimeout(again, 700)); this.wake = again;
  },
  join(code) {
    const go = () => this.bind(this.peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }));
    if (this.peer && this.peer.open && !this.peer.disconnected) return go();
    if (this.peer) { try { this.peer.destroy(); } catch (e) {} }
    this.peer = new Peer({ debug: 0 });
    this.peer.on('open', go);
    this.peer.on('error', e => this.onError && this.onError(e));
  },
  bind(c) {   // 손님: 방장과의 연결 하나
    if (this.conn && this.conn !== c) { try { this.conn.close(); } catch (e) {} }
    this.conn = c; this.fast = null;
    c.on('open', () => { this.fast = fastChan(c, d => { if (c === this.conn) this.onData(d); }); this.onOpen && this.onOpen(); });
    c.on('data', d => { if (c === this.conn) lagged(() => this.onData(wash(d))); });
    c.on('close', () => { if (c === this.conn) this.onClose && this.onClose(); });
    c.on('error', () => {});
  },
  send(d) { if (this.links.length) for (const L of this.links) L.send(d); else sendOn(this.conn, d); },   // 방장은 모두에게
  sendFast(d) { sendFastOn(this.conn, this.fast, d); },
  fastOn() { const f = this.links.length ? this.links[0].fast : this.fast; return !!(f && f.readyState === 'open'); },
  async linkType() {
    const c = this.links.length ? this.links[0].c : this.conn, pc = c && c.peerConnection; if (!pc) return '';
    try {
      const st = await pc.getStats(); let pair = null; const cands = {};
      st.forEach(r => {
        if (r.type === 'transport' && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId);
        if (r.type === 'local-candidate') cands[r.id] = r;
      });
      if (!pair) st.forEach(r => { if (r.type === 'candidate-pair' && r.state === 'succeeded' && (r.nominated || r.selected)) pair = r; });
      if (!pair) return '';
      const lc = cands[pair.localCandidateId]; return lc ? lc.candidateType : '';
    } catch (e) { return ''; }
  },
  stop() { for (const L of this.links) L.close(); this.links = []; try { this.conn && this.conn.close(); } catch (e) {} try { this.peer && this.peer.destroy(); } catch (e) {} this.conn = null; this.peer = null; this.fast = null; }
};
// 받은 것 거르기 (2026-12-28): 상대가 화면 코드(HTML)를 넣어 보내도 그냥 글자로만 보이게, 문 앞에서 한 번에 모든 글자의 여섯 기호를 닮은 큰 글자로 바꾼다. 게임이 보내는 값에는 이 기호가 없다. 시험은 node tools/inject-test.js
const WASH = { '<': '＜', '>': '＞', '&': '＆', '"': '＂', "'": '＇', '`': '｀' }, washT = t => t.slice(0, 2000).replace(/[<>&"'`]/g, c => WASH[c]);
function washV(v) {
  if (typeof v === 'string') return washT(v);
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = washV(v[i]); return v; }
  const o = {}; for (const k of Object.keys(v)) if (k !== '__proto__') o[washT(k)] = washV(v[k]);
  return o;
}
const wash = d => d && typeof d === 'object' ? washV(d) : {};
const lagged = f => Net.lag ? setTimeout(f, Net.lag / 2) : f();   // 시험용 가짜 늦음
function sendOn(c, d) { if (c && c.open) lagged(() => { if (c.open) c.send(d); }); }
// 빠른 통로: 위치·입력처럼 늦게 오면 필요 없는 것. 순서를 안 지키고 잃어버린 것은 다시 보내지 않는다
function fastChan(c, on) {
  const pc = c.peerConnection; if (!pc) return null;
  try {
    const ch = pc.createDataChannel('fast', { negotiated: true, id: 101, ordered: false, maxRetransmits: 0 });
    ch.onmessage = e => { let d; try { d = wash(JSON.parse(e.data)); } catch (er) { return; } lagged(() => on(d)); };
    return ch;
  } catch (e) { return null; }
}
function sendFastOn(c, ch, d) {
  if (!ch || ch.readyState !== 'open') return sendOn(c, d);
  const m = JSON.stringify(d); lagged(() => { if (ch.readyState === 'open') ch.send(m); });
}
// 방장 쪽: 손님 한 명과의 연결 (네 명 방, 시안 97). onData(보낸 것, 연결) · onClose(연결)
class Link {
  constructor(c) {
    this.c = c; this.fast = null; this.seat = null; this.off = false; this.onData = null; this.onClose = null;
    const got = d => { if (!this.off && this.onData) this.onData(d, this); }, ready = () => { if (!this.fast && !this.off) this.fast = fastChan(c, got); };
    c.on('open', ready); c.on('data', d => { ready(); lagged(() => got(wash(d))); });
    c.on('close', () => { if (!this.off) { this.off = true; this.onClose && this.onClose(this); } }); c.on('error', () => {});
  }
  get open() { return !this.off && this.c.open; }
  send(d) { sendOn(this.c, d); }
  sendFast(d) { sendFastOn(this.c, this.fast, d); }
  close() { this.off = true; try { this.c.close(); } catch (e) {} }
}

// ---------- 스냅샷 줄이기 (2026-12-22): 바뀐 것만 보내고, 못 받은 알림은 받을 때까지 다시 보낸다 ----------
// 손님은 입력에 "n번째까지 받았다"(a)를 붙인다. 방장은 그 n번째 상태를 기준(b)으로 달라진 값만 보낸다. 기준이 없으면 통째로 보낸다(b = 0).
// 묶음 하나가 사라져도 다음 묶음이 손님이 가진 기준에서 다시 계산되므로 어긋나지 않는다.
// 값의 모양: 배열이 아니면 그대로 · [0, 칸, 값, …] 바뀐 칸만 · [1, 값] 통째로 · [2, 없어진 id, 바뀐 줄, 새 줄] id로 찾는 목록
const SNAP_KEEP = 90, EV_KEEP = 20, SNAP_MAX = 1150;   // 기억할 스냅샷 수(3초) · 알림을 다시 보내는 최대 묶음 수 · 한 묶음에 담을 글자 수(넘으면 둘로 쪼개져 잃어버리기 쉽다)
const KEYED = { m: 1, pr: 1, z: 1 };   // 첫 칸이 id인 목록
function dEnc(b, c) {
  if (!Array.isArray(c)) return b === c ? undefined : c;
  if (!Array.isArray(b) || b.length !== c.length) return [1, c];
  const o = [0];
  for (let i = 0; i < c.length; i++) { const e = dEnc(b[i], c[i]); if (e !== undefined) o.push(i, e); }
  return o.length > 1 ? o : undefined;
}
function dDec(b, e) {
  if (!Array.isArray(e)) return e;
  if (e[0] === 1) return e[1];
  if (e[0] === 2) return kDec(b, e);
  const o = b.slice(); for (let i = 1; i < e.length; i += 2) o[e[i]] = dDec(b[e[i]], e[i + 1]);
  return o;
}
function kEnc(b, c) {
  if (!Array.isArray(b)) return [1, c];
  const old = new Map(b.map(r => [r[0], r])), now = new Set(c.map(r => r[0]));
  if (old.size !== b.length || now.size !== c.length) return [1, c];   // id가 겹치면 통째로
  const gone = b.filter(r => !now.has(r[0])).map(r => r[0]), order = b.filter(r => now.has(r[0])).map(r => r[0]), ch = [], add = [];
  for (const r of c) {
    const o = old.get(r[0]); if (!o) { add.push(r); order.push(r[0]); continue; }
    const e = dEnc(o, r); if (e) { if (e[0] === 1) return [1, c]; e[0] = r[0]; ch.push(e); }
  }
  if (order.some((id, i) => id !== c[i][0])) return [1, c];   // 순서가 바뀌면 통째로
  return gone.length || ch.length || add.length ? [2, gone, ch, add] : undefined;
}
function kDec(b, e) {
  const gone = new Set(e[1]), ch = new Map(e[2].map(r => [r[0], r]));
  return b.filter(r => !gone.has(r[0])).map(r => { const x = ch.get(r[0]); return x ? dDec(r, [0].concat(x.slice(1))) : r; }).concat(e[3]);
}
// 방장이 보낼 지금 상태 (알림 ev는 따로)
function snapOf(s) {
  const st = {
    tm: Math.round(s.time * 10) / 10, t2: s.t.map(t => Math.round(t.hp)),
    m: s.m.map(m => [m.id, m.tm, m.ty, Math.round(m.x), Math.round(m.y), Math.round(m.hp), Math.round(m.mhp), (m.slow > 0 ? 1 : 0) | (m.stun > 0 ? 2 : 0) | (m.burn > 0 ? 4 : 0) | (m.psn > 0 ? 8 : 0) | (m.crs > 0 ? 16 : 0) | (m.ak ? 32 : 0) | (m.ty === 'Y' ? (m.dph || 1) << 6 | (m.tired > 0 ? 256 : 0) : 0) | (m.evo || 0) << 9 | (m.sf || 0) << 11, m.summon ? Math.round(Math.max(0, m.life) / (m.life0 || 1) * 100) : -1, packMsk(s, m)]),
    p: s.p.map(pack),
    pr: s.pr.concat(s.cpr || []).map(q => {
      const shot = [q.id, q.o, Math.round(q.x), Math.round(q.y), Math.round(q.vx), Math.round(q.vy), ELS.indexOf(q.el), SKI.indexOf(q.sk), q.shard > 70 ? q.shard : q.shard ? 1 : 0];
      if (q.autoKind) shot.push(q.autoKind);
      return shot;
    }),
    sx: packSx(s),   // 사슬·흡수 줄, 중력 구슬 자리
    z: s.zn.map(z => [z.id, ZK.indexOf(z.k), Math.round(z.x), Math.round(z.y), r2(z.dx), r2(z.dy), r2(z.t), r2(z.t0), z.r, z.w || 0, ELS.indexOf(z.el), z.o, z.ms ? z.src : 0]),   // 끝 칸: 기술을 쓰는 몬스터 (시안 56)
    a: s.mode === 'arena' ? [s.rw[0], s.rw[1], s.rd, Math.round(s.safe), r2(s.hold), r2(s.rt), s.gp || 0, r2(s.gt || 0), s.gw === undefined ? -1 : s.gw, packStar(s), packIce(s)] : 0,   // 아레나: 이긴 판 수, 라운드, 안전한 땅 반지름, 준비 시간, 라운드 시간, 라운드 사이(카메라·스탯 판)
    vs: s.p.reduce((v, p, i) => v | (p.uns ? 1 << i : 0), 0),   // 라인전 시야: 상대에게 안 보이는 영웅
    over: s.over, w: s.winner, why: s.why, rs: s.over ? s.st.map((x, i) => [Math.round(x.d), x.c, x.v].concat(s.bo ? [s.bo.pfn[i], Object.entries(s.bo.rec[i]).flatMap(([k, v]) => [BKEY.indexOf(k), v[0], v[1]]), s.bo.dn[i], s.bo.dvb[i]] : [])) : 0, u: s.u || 0,   // u: 깜짝 규칙과 판 번호 (sup.js)
    su: s.hot ? [1, s.hot.i, Math.max(0, Math.ceil(s.hot.t))] : s.gift ? [2, s.gift.id, s.gift.x, s.gift.y, Math.max(0, Math.round(s.gift.t * 10) / 10)] : s.sw ? [3, Math.max(0, Math.round(s.sw.t * 10) / 10), s.sw.on] : 0   // 뜨거운 감자 · 선물 상자 · 시계로 도는 규칙
  };
  if (s.co || s.tv) st.aw = s.aw.map(Math.ceil);   // 끊긴 친구를 기다리는 초
  if (s.rs) st.tv = s.rs.map(v => Math.ceil(v));   // 라인전 2대2: 일어날 때까지 남은 초
  if (s.bo) st.bo = packBo(s.bo);   // 보스 협동전만
  if (s.co && s.wp) { st.wv = packWv(s); st.dl = 0; }   // 함께 하는 웨이브만
  return st;
}
// 거울 그림자 (웨이브 12·22 뒤): 손님마다 자기 작은 판만 보낸다. dl = [주인, 준비 초, 남은 초, 끝남, 구경 중]
function snapDuel(s, i) { const k = duelView(s, i), g = s.du.L[k], st = snapOf(g); st.u = s.u || 0; st.dl = [k, r2(Math.max(0, g.dl.hold)), r2(g.dl.t), g.dl.fin, k === i ? 0 : 1]; return st; }
// 방장 쪽: push(상태, 알림) → 보낼 묶음. ack(n) = 손님이 n번째까지 받음 (0이면 기준을 버리고 통째로)
class SnapOut {
  constructor() { this.n = 0; this.reset(); }
  reset() { this.a = 0; this.h = new Map(); this.ev = []; }
  ack(n) { if (n === 0) this.a = 0; else if (n > this.a && n <= this.n) { this.a = n; this.ev = this.ev.filter(e => e[0] > n); for (const k of this.h.keys()) if (k < n) this.h.delete(k); } }
  push(state, ev, own) {   // own: 이미 복사한 상태라 그대로 쓴다 (손님이 여럿이면 한 번만 복사한다)
    const cur = own ? state : JSON.parse(JSON.stringify(state)), n = ++this.n, base = this.h.get(this.a), f = {};   // 게임이 같은 배열을 계속 고쳐 쓰므로 꼭 복사해 둔다
    for (const k in cur) { const e = !base ? [1, cur[k]] : KEYED[k] ? kEnc(base[k], cur[k]) : dEnc(base[k], cur[k]); if (e !== undefined) f[k] = e; }
    this.h.set(n, cur); this.h.delete(n - SNAP_KEEP);
    if (ev && ev.length) this.ev.push([n, JSON.parse(JSON.stringify(ev))]);
    this.ev = this.ev.filter(e => e[0] > n - EV_KEEP);
    // 새 알림은 꼭 싣고, 다시 보내는 것은 자리가 남는 만큼 최근 것부터
    let room = SNAP_MAX - JSON.stringify(f).length - 40; const l = [];
    for (let i = this.ev.length - 1; i >= 0; i--) { const e = this.ev[i]; room -= JSON.stringify(e).length + 1; if (e[0] !== n && room < 0) break; l.unshift(e); }
    return { t: 's', n, b: base ? this.a : 0, f, ev: l };
  }
}
// 손님 쪽: take(묶음) → { 상태, 처음 보는 알림 } 또는 null(늦게 왔거나 기준이 없음). a = 방장에게 알려 줄 번호
class SnapIn {
  constructor() { this.reset(); }
  reset() { this.a = 0; this.n = 0; this.h = new Map(); }
  take(d) {
    if (d.n <= this.n) return null;
    const base = d.b ? this.h.get(d.b) : {};
    if (!base) { this.a = 0; return null; }   // 기준을 잃었다 → 통째로 달라고 한다
    const st = Object.assign({}, base);
    for (const k in d.f) st[k] = dDec(base[k], d.f[k]);
    const ev = []; for (const [n, l] of d.ev) if (n > this.n) ev.push(...l);
    this.h.set(d.n, st); for (const k of this.h.keys()) if (k < d.b || k < d.n - SNAP_KEEP - 10) this.h.delete(k);
    this.n = this.a = d.n;
    return { st, ev };
  }
}
if (typeof module !== 'undefined') module.exports = { SnapOut, SnapIn, snapOf, snapDuel, wash };
