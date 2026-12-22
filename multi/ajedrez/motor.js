// Genesis · Ajedrez contrarreloj: reglas completas del ajedrez y la máquina (sin dependencias).
// Lo usan el teléfono y las pruebas (node pruebas/ajedrez.test.js).
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const FILES = 'abcdefgh';
const sqName = i => FILES[i & 7] + ((i >> 3) + 1);
const sqIdx = s => (s.charCodeAt(0) - 97) + (+s[1] - 1) * 8;
const isW = p => p >= 'A' && p <= 'Z';
const colorOf = p => p ? (isW(p) ? 'w' : 'b') : null;
const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KG = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const DG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], OR = [[1, 0], [-1, 0], [0, 1], [0, -1]], QD = [...DG, ...OR];
const ES = { k: 'R', q: 'D', r: 'T', b: 'A', n: 'C', p: '' };
const inB = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;

class Chess {
  constructor(fen = START_FEN) { this.load(fen); }
  load(fen) {
    const [pos, t, c, e, h, n] = fen.trim().split(/\s+/);
    this.board = Array(64).fill(null);
    let r = 7, f = 0;
    for (const ch of pos) {
      if (ch === '/') { r--; f = 0; } else if (/\d/.test(ch)) f += +ch; else { this.board[r * 8 + f] = ch; f++; }
    }
    this.turn = t || 'w'; this.castle = !c || c === '-' ? '' : c; this.ep = !e || e === '-' ? -1 : sqIdx(e);
    this.half = +h || 0; this.full = +n || 1;
    this.stack = []; this.log = []; this.reps = [this.key()];
  }
  fen() {
    let s = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) { const p = this.board[r * 8 + f]; if (!p) e++; else { if (e) s += e; e = 0; s += p; } }
      if (e) s += e; if (r) s += '/';
    }
    return `${s} ${this.turn} ${this.castle || '-'} ${this.ep >= 0 ? sqName(this.ep) : '-'} ${this.half} ${this.full}`;
  }
  epCapturable() {
    if (this.ep < 0) return false;
    const f = this.ep & 7, r = this.ep >> 3, pr = this.turn === 'w' ? r - 1 : r + 1, pawn = this.turn === 'w' ? 'P' : 'p';
    for (const df of [-1, 1]) { const ff = f + df; if (inB(ff, pr) && this.board[pr * 8 + ff] === pawn) return true; }
    return false;
  }
  key() { return this.board.map(p => p || '.').join('') + this.turn + this.castle + (this.epCapturable() ? this.ep : '-'); }
  attacked(sq, by) {
    const f = sq & 7, r = sq >> 3, B = this.board, w = by === 'w';
    const pr = w ? r - 1 : r + 1, pawn = w ? 'P' : 'p';
    for (const df of [-1, 1]) { const ff = f + df; if (inB(ff, pr) && B[pr * 8 + ff] === pawn) return true; }
    const kn = w ? 'N' : 'n', kg = w ? 'K' : 'k';
    for (const [a, b] of KN) { const ff = f + a, rr = r + b; if (inB(ff, rr) && B[rr * 8 + ff] === kn) return true; }
    for (const [a, b] of KG) { const ff = f + a, rr = r + b; if (inB(ff, rr) && B[rr * 8 + ff] === kg) return true; }
    const bq = w ? 'BQ' : 'bq', rq = w ? 'RQ' : 'rq';
    for (const [dirs, set] of [[DG, bq], [OR, rq]]) for (const [a, b] of dirs) {
      let ff = f + a, rr = r + b;
      while (inB(ff, rr)) { const p = B[rr * 8 + ff]; if (p) { if (set.includes(p)) return true; break; } ff += a; rr += b; }
    }
    return false;
  }
  kingSq(c) { return this.board.indexOf(c === 'w' ? 'K' : 'k'); }
  inCheck(c = this.turn) { return this.attacked(this.kingSq(c), c === 'w' ? 'b' : 'w'); }
  pseudo() {
    const out = [], B = this.board, c = this.turn, w = c === 'w', opp = w ? 'b' : 'w';
    const add = (from, to, flag, promo) => out.push({ from, to, piece: B[from], cap: flag === 'ep' ? (w ? 'p' : 'P') : B[to], flag, promo });
    for (let s = 0; s < 64; s++) {
      const p = B[s]; if (!p || colorOf(p) !== c) continue;
      const f = s & 7, r = s >> 3, t = p.toLowerCase();
      if (t === 'p') {
        const d = w ? 1 : -1, r1 = r + d, last = w ? 7 : 0;
        const push = (to, flag) => { if (r1 === last) for (const q of 'qrbn') add(s, to, flag, w ? q.toUpperCase() : q); else add(s, to, flag); };
        if (inB(f, r1) && !B[r1 * 8 + f]) {
          push(r1 * 8 + f);
          const r2 = r + 2 * d;
          if (r === (w ? 1 : 6) && !B[r2 * 8 + f]) add(s, r2 * 8 + f, 'double');
        }
        for (const df of [-1, 1]) {
          const ff = f + df; if (!inB(ff, r1)) continue;
          const to = r1 * 8 + ff;
          if (B[to] && colorOf(B[to]) !== c) push(to);
          else if (to === this.ep && !B[to]) add(s, to, 'ep');
        }
      } else if (t === 'n' || t === 'k') {
        for (const [a, b] of t === 'n' ? KN : KG) {
          const ff = f + a, rr = r + b; if (!inB(ff, rr)) continue;
          const to = rr * 8 + ff; if (!B[to] || colorOf(B[to]) !== c) add(s, to);
        }
        if (t === 'k' && s === (w ? 4 : 60) && !this.attacked(s, opp)) {
          const R = w ? 'R' : 'r';
          if (this.castle.includes(w ? 'K' : 'k') && !B[s + 1] && !B[s + 2] && B[s + 3] === R && !this.attacked(s + 1, opp) && !this.attacked(s + 2, opp)) add(s, s + 2, 'O-O');
          if (this.castle.includes(w ? 'Q' : 'q') && !B[s - 1] && !B[s - 2] && !B[s - 3] && B[s - 4] === R && !this.attacked(s - 1, opp) && !this.attacked(s - 2, opp)) add(s, s - 2, 'O-O-O');
        }
      } else {
        for (const [a, b] of t === 'b' ? DG : t === 'r' ? OR : QD) {
          let ff = f + a, rr = r + b;
          while (inB(ff, rr)) {
            const to = rr * 8 + ff, q = B[to];
            if (!q) add(s, to); else { if (colorOf(q) !== c) add(s, to); break; }
            ff += a; rr += b;
          }
        }
      }
    }
    return out;
  }
  make(m) {
    const B = this.board, w = this.turn === 'w';
    const u = { m, castle: this.castle, ep: this.ep, half: this.half, full: this.full, capSq: -1, capP: null };
    if (m.flag === 'ep') { u.capSq = m.to + (w ? -8 : 8); u.capP = B[u.capSq]; B[u.capSq] = null; }
    else if (B[m.to]) { u.capSq = m.to; u.capP = B[m.to]; }
    B[m.to] = m.promo || B[m.from]; B[m.from] = null;
    if (m.flag === 'O-O') { B[m.from + 1] = B[m.from + 3]; B[m.from + 3] = null; }
    if (m.flag === 'O-O-O') { B[m.from - 1] = B[m.from - 4]; B[m.from - 4] = null; }
    let cs = this.castle;
    const rm = s => { for (const ch of s) cs = cs.replace(ch, ''); };
    for (const sq of [m.from, m.to]) {
      if (sq === 4) rm('KQ'); else if (sq === 60) rm('kq');
      else if (sq === 0) rm('Q'); else if (sq === 7) rm('K');
      else if (sq === 56) rm('q'); else if (sq === 63) rm('k');
    }
    this.castle = cs;
    this.ep = m.flag === 'double' ? (m.from + m.to) / 2 : -1;
    this.half = (m.piece === 'P' || m.piece === 'p' || u.capP) ? 0 : this.half + 1;
    if (!w) this.full++;
    this.turn = w ? 'b' : 'w';
    this.stack.push(u);
  }
  unmake() {
    const u = this.stack.pop(), m = u.m, B = this.board;
    this.turn = this.turn === 'w' ? 'b' : 'w';
    B[m.from] = m.piece; B[m.to] = null;
    if (u.capSq >= 0) B[u.capSq] = u.capP;
    if (m.flag === 'O-O') { B[m.from + 3] = B[m.from + 1]; B[m.from + 1] = null; }
    if (m.flag === 'O-O-O') { B[m.from - 4] = B[m.from - 1]; B[m.from - 1] = null; }
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.full = u.full;
  }
  moves() {
    const c = this.turn, out = [];
    for (const m of this.pseudo()) { this.make(m); if (!this.inCheck(c)) out.push(m); this.unmake(); }
    return out;
  }
  san(m, legal = this.moves()) {
    let s;
    if (m.flag === 'O-O' || m.flag === 'O-O-O') s = m.flag;
    else {
      const t = m.piece.toLowerCase();
      if (t === 'p') { s = m.cap ? FILES[m.from & 7] + 'x' : ''; s += sqName(m.to); if (m.promo) s += '=' + ES[m.promo.toLowerCase()]; }
      else {
        s = ES[t];
        const amb = legal.filter(o => o.piece === m.piece && o.to === m.to && o.from !== m.from);
        if (amb.length) {
          const sf = amb.some(o => (o.from & 7) === (m.from & 7)), sr = amb.some(o => (o.from >> 3) === (m.from >> 3));
          s += !sf ? FILES[m.from & 7] : !sr ? String((m.from >> 3) + 1) : sqName(m.from);
        }
        if (m.cap) s += 'x';
        s += sqName(m.to);
      }
    }
    this.make(m); const n = this.moves().length, ch = this.inCheck(); this.unmake();
    return s + (ch ? (n ? '+' : '#') : '');
  }
  uci(m) { return sqName(m.from) + sqName(m.to) + (m.promo ? m.promo.toLowerCase() : ''); }
  findUci(u) { return this.moves().find(m => this.uci(m) === u); }
  play(m) {
    const san = this.san(m);
    this.make(m);
    this.reps.push(this.key());
    this.log.push({ san, uci: this.uci(m) });
    return san;
  }
  insufficient(only) {
    const ps = [];
    for (let s = 0; s < 64; s++) { const p = this.board[s]; if (p && p !== 'K' && p !== 'k' && (!only || colorOf(p) === only)) ps.push([p.toLowerCase(), s]); }
    if (!ps.length) return true;
    if (ps.some(([t]) => 'pqr'.includes(t))) return false;
    if (ps.length === 1) return true;
    if (ps.every(([t]) => t === 'b')) { const c0 = ((ps[0][1] & 7) + (ps[0][1] >> 3)) % 2; return ps.every(([, s]) => ((s & 7) + (s >> 3)) % 2 === c0); }
    return false;
  }
  status() {
    const legal = this.moves();
    if (!legal.length) return this.inCheck() ? { over: true, winner: this.turn === 'w' ? 'b' : 'w', reason: 'mate' } : { over: true, winner: null, reason: 'stalemate' };
    if (this.insufficient()) return { over: true, winner: null, reason: 'material' };
    if (this.half >= 100) return { over: true, winner: null, reason: 'fifty' };
    const k = this.reps[this.reps.length - 1];
    if (this.reps.filter(x => x === k).length >= 3) return { over: true, winner: null, reason: 'repetition' };
    return { over: false, legal };
  }
}

/* Máquina: búsqueda alfa-beta con profundización iterativa y límite de nodos */
const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const CEN = s => 3.5 - Math.max(Math.abs((s & 7) - 3.5), Math.abs((s >> 3) - 3.5));
function evaluate(g) {
  let sc = 0, minor = 0;
  for (let s = 0; s < 64; s++) { const p = g.board[s]; if (p && 'nbqNBQ'.includes(p)) minor++; }
  const endgame = minor <= 3;
  for (let s = 0; s < 64; s++) {
    const p = g.board[s]; if (!p) continue;
    const t = p.toLowerCase(), w = isW(p), r = s >> 3, rel = w ? r : 7 - r;
    let v = VAL[t];
    if (t === 'n') v += CEN(s) * 10 - (rel === 0 ? 12 : 0);
    else if (t === 'b') v += CEN(s) * 6 - (rel === 0 ? 10 : 0);
    else if (t === 'p') v += (rel - 1) * (endgame ? 14 : 5) + ((s & 7) >= 2 && (s & 7) <= 5 ? CEN(s) * 5 : 0);
    else if (t === 'q') v += CEN(s) * 2;
    else if (t === 'r') v += rel === 6 ? 14 : 0;
    else if (t === 'k') v += endgame ? CEN(s) * 10 : (rel === 0 ? ((s & 7) <= 2 || (s & 7) >= 6 ? 22 : 0) : -14 * rel);
    sc += w ? v : -v;
  }
  return g.turn === 'w' ? sc : -sc;
}
function order(ms) {
  return ms.map(m => [m, (m.cap ? 10 * VAL[m.cap.toLowerCase()] - VAL[m.piece.toLowerCase()] + 1000 : 0) + (m.promo ? 800 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
function bestMove(g, level = 'normal', nodeLimit = 60000) {
  const legal = g.moves(); if (!legal.length) return null;
  if (level === 'facil' && Math.random() < 0.25) return legal[Math.floor(Math.random() * legal.length)];
  let nodes = 0;
  const STOP = {};
  const quiesce = (alpha, beta, d) => {
    if (++nodes > nodeLimit) throw STOP;
    const stand = evaluate(g);
    if (stand >= beta || d > 4) return stand;
    if (stand > alpha) alpha = stand;
    for (const m of order(g.moves().filter(m => m.cap || m.promo))) {
      g.make(m); const v = -quiesce(-beta, -alpha, d + 1); g.unmake();
      if (v >= beta) return v; if (v > alpha) alpha = v;
    }
    return alpha;
  };
  const search = (depth, alpha, beta, ply) => {
    if (++nodes > nodeLimit) throw STOP;
    const ms = g.moves();
    if (!ms.length) return g.inCheck() ? -100000 + ply : 0;
    if (g.half >= 100) return 0;
    if (depth === 0) return quiesce(alpha, beta, 0);
    for (const m of order(ms)) {
      g.make(m); const v = -search(depth - 1, -beta, -alpha, ply + 1); g.unmake();
      if (v >= beta) return v; if (v > alpha) alpha = v;
    }
    return alpha;
  };
  const noise = level === 'facil' ? 90 : 10;
  const maxD = level === 'facil' ? 1 : 4;
  let best = legal[0], rootOrder = order(legal);
  for (let d = 1; d <= maxD; d++) {
    const depthStack = g.stack.length;
    try {
      const scored = [];
      for (const m of rootOrder) {
        g.make(m);
        let v = -search(d - 1, -Infinity, Infinity, 1);
        g.unmake();
        g.make(m); const k = g.key(); g.unmake();
        if (g.reps.filter(x => x === k).length >= 2) v = Math.min(v, 0);
        scored.push([m, v + (Math.random() - 0.5) * noise]);
      }
      scored.sort((a, b) => b[1] - a[1]);
      best = scored[0][0]; rootOrder = scored.map(x => x[0]);
    } catch (e) {
      if (e !== STOP) throw e;
      while (g.stack.length > depthStack) g.unmake();
      break;
    }
  }
  return best;
}
export { START_FEN, FILES, sqName, sqIdx, isW, colorOf, Chess, VAL, evaluate, bestMove };
