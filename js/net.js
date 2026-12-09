// 연결 담당 (지금은 PeerJS). 나중에 다른 서버로 바꿀 때 이 파일만 바꾼다.
// ---------- 연결 담당 (지금은 PeerJS. 나중에 Firebase/서버로 이 부분만 바꾼다) ----------
const Net = {
  peer: null, conn: null, fast: null, lag: 0, onData: null, onOpen: null, onClose: null, onError: null, onIncoming: null,
  host(code, cb) {
    this.peer = new Peer(PREFIX + code, { debug: 0 });
    this.peer.on('open', () => cb(null));
    this.peer.on('error', e => (this.onError || cb)(e));
    this.peer.on('connection', c => this.onIncoming ? this.onIncoming(c) : this.bind(c));
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch (e) {} });
  },
  join(code) {
    const go = () => this.bind(this.peer.connect(PREFIX + code, { reliable: true, serialization: 'json' }));
    if (this.peer && this.peer.open && !this.peer.disconnected) return go();
    if (this.peer) { try { this.peer.destroy(); } catch (e) {} }
    this.peer = new Peer({ debug: 0 });
    this.peer.on('open', go);
    this.peer.on('error', e => this.onError && this.onError(e));
  },
  bind(c) {
    if (this.conn && this.conn !== c) { try { this.conn.close(); } catch (e) {} }
    this.conn = c; this.fast = null;
    c.on('open', () => { this.openFast(c); this.onOpen && this.onOpen(); });
    c.on('data', d => { if (c !== this.conn) return; this.lag ? setTimeout(() => this.onData(d), this.lag / 2) : this.onData(d); });
    c.on('close', () => { if (c === this.conn) this.onClose && this.onClose(); });
    c.on('error', () => {});
  },
  send(d) {
    const c = this.conn; if (!c || !c.open) return;
    this.lag ? setTimeout(() => { if (c.open) c.send(d); }, this.lag / 2) : c.send(d);
  },
  // 빠른 통로: 위치·입력처럼 늦게 오면 필요 없는 것. 순서를 안 지키고 잃어버린 것은 다시 보내지 않는다
  openFast(c) {
    const pc = c.peerConnection; if (!pc) return;
    try {
      const ch = pc.createDataChannel('fast', { negotiated: true, id: 101, ordered: false, maxRetransmits: 0 });
      ch.onmessage = e => { if (c !== this.conn) return; let d; try { d = JSON.parse(e.data); } catch (er) { return; } this.lag ? setTimeout(() => this.onData(d), this.lag / 2) : this.onData(d); };
      this.fast = ch;
    } catch (e) { this.fast = null; }
  },
  sendFast(d) {
    const ch = this.fast;
    if (!ch || ch.readyState !== 'open') return this.send(d);
    const m = JSON.stringify(d);
    this.lag ? setTimeout(() => { if (ch.readyState === 'open') ch.send(m); }, this.lag / 2) : ch.send(m);
  },
  fastOn() { return !!(this.fast && this.fast.readyState === 'open'); },
  async linkType() {
    const pc = this.conn && this.conn.peerConnection; if (!pc) return '';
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
  stop() { try { this.conn && this.conn.close(); } catch (e) {} try { this.peer && this.peer.destroy(); } catch (e) {} this.conn = null; this.peer = null; this.fast = null; }
};
