// Simplified chess (SPEC «Оборона-шахи»): no castling, no en passant, pawns promote to a queen.
// Pure functions, no DOM. Square index = rank * 8 + file; rank 0 is white's back rank (Mark plays white).
// A piece is { c: 'w' | 'b', t: 'K' | 'Q' | 'R' | 'B' | 'N' | 'P', id? }; id ties a piece to Mark's item.

export const sq = name => (name.charCodeAt(1) - 49) * 8 + name.charCodeAt(0) - 97;
export const sqName = i => String.fromCharCode(97 + i % 8) + (Math.floor(i / 8) + 1);
const other = c => c === 'w' ? 'b' : 'w';
const ON = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;
const KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KG = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]], BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const SLIDE = { R: ROOK, B: BISHOP, Q: [...ROOK, ...BISHOP] };
export const VALUE = { P: 100, N: 300, B: 310, R: 500, Q: 900, K: 0 };

// Standard squares; pawns fill from the centre when there are fewer than 8.
const HOME = { K: ['e'], Q: ['d'], R: ['a', 'h'], B: ['c', 'f'], N: ['b', 'g'], P: ['d', 'e', 'c', 'f', 'b', 'g', 'a', 'h'] };
// army: a string like "KQPPPPPPPPNNBBRR" or a list of { t, id, sq? }; a white piece with sq (name or index) stands there.
// layout (defense.json → layouts): squares[type] = black's squares, the first n are used; without it the standard squares.
export function setup(white, black, layout = null) {
  const b = Array(64).fill(null);
  for (const [c, army, back, front] of [['w', white, 1, 2], ['b', black, 8, 7]]) {
    const used = {};
    for (const { sq: at, ...p } of typeof army === 'string' ? [...army].map(t => ({ t })) : army) {
      const n = used[p.t] = (used[p.t] || 0) + 1;
      if (at != null) { b[typeof at === 'number' ? at : sq(at)] = { ...p, c }; continue; }
      const list = c === 'b' && layout?.squares?.[p.t] ? layout.squares[p.t] : (HOME[p.t] || []).map(f => f + (p.t === 'P' ? front : back));
      if (n > list.length) continue; // more pieces than squares: extra ones stay off the board
      b[sq(list[n - 1])] = { ...p, c };
    }
  }
  return { b, turn: 'w', plies: 0 };
}

export function attacked(b, s, by) {
  const r = s >> 3, f = s & 7;
  const pr = by === 'w' ? r - 1 : r + 1; // a pawn of `by` attacks from one rank behind (its side)
  for (const df of [-1, 1]) if (ON(pr, f + df)) { const p = b[pr * 8 + f + df]; if (p && p.c === by && p.t === 'P') return true; }
  for (const [dr, df] of KN) if (ON(r + dr, f + df)) { const p = b[(r + dr) * 8 + f + df]; if (p && p.c === by && p.t === 'N') return true; }
  for (const [dr, df] of KG) if (ON(r + dr, f + df)) { const p = b[(r + dr) * 8 + f + df]; if (p && p.c === by && p.t === 'K') return true; }
  for (const [dirs, kinds] of [[ROOK, 'RQ'], [BISHOP, 'BQ']]) for (const [dr, df] of dirs) {
    for (let rr = r + dr, ff = f + df; ON(rr, ff); rr += dr, ff += df) {
      const p = b[rr * 8 + ff];
      if (!p) continue;
      if (p.c === by && kinds.includes(p.t)) return true;
      break;
    }
  }
  return false;
}
const kingSq = (b, c) => b.findIndex(p => p && p.c === c && p.t === 'K');
export const inCheck = (pos, c = pos.turn) => { const k = kingSq(pos.b, c); return k >= 0 && attacked(pos.b, k, other(c)); };

function pseudo(pos) {
  const { b, turn: c } = pos, out = [];
  const add = (from, to) => out.push({ from, to, cap: b[to] || null, promo: b[from].t === 'P' && (to >> 3) === (c === 'w' ? 7 : 0) });
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if (!p || p.c !== c) continue;
    const r = s >> 3, f = s & 7;
    if (p.t === 'P') {
      const dir = c === 'w' ? 1 : -1, start = c === 'w' ? 1 : 6;
      if (ON(r + dir, f) && !b[s + dir * 8]) {
        add(s, s + dir * 8);
        if (r === start && !b[s + dir * 16]) add(s, s + dir * 16);
      }
      for (const df of [-1, 1]) if (ON(r + dir, f + df)) { const t = b[(r + dir) * 8 + f + df]; if (t && t.c !== c) add(s, (r + dir) * 8 + f + df); }
    } else if (p.t === 'N' || p.t === 'K') {
      for (const [dr, df] of p.t === 'N' ? KN : KG) if (ON(r + dr, f + df)) { const t = b[(r + dr) * 8 + f + df]; if (!t || t.c !== c) add(s, (r + dr) * 8 + f + df); }
    } else for (const [dr, df] of SLIDE[p.t]) {
      for (let rr = r + dr, ff = f + df; ON(rr, ff); rr += dr, ff += df) {
        const t = b[rr * 8 + ff];
        if (t && t.c === c) break;
        add(s, rr * 8 + ff);
        if (t) break;
      }
    }
  }
  return out;
}

export function makeMove(pos, m) {
  const b = pos.b.slice(), p = b[m.from];
  b[m.to] = m.promo ? { ...p, t: 'Q', promoted: true } : p;
  b[m.from] = null;
  return { b, turn: other(pos.turn), plies: pos.plies + 1 };
}
// Legal = does not leave the mover's own king attacked.
export const legalMoves = pos => pseudo(pos).filter(m => { const n = makeMove(pos, m); const k = kingSq(n.b, pos.turn); return k < 0 || !attacked(n.b, k, n.turn); });

// null while the game goes on; otherwise { result: 'w' | 'b' | 'draw', why: 'mate' | 'stalemate' | 'plies' }
export function status(pos, maxPlies = Infinity) {
  if (!legalMoves(pos).length) return inCheck(pos) ? { result: other(pos.turn), why: 'mate' } : { result: 'draw', why: 'stalemate' };
  if (pos.plies >= maxPlies) return { result: 'draw', why: 'plies' };
  return null;
}

export function perft(pos, depth) {
  if (!depth) return 1;
  const ms = legalMoves(pos);
  return depth === 1 ? ms.length : ms.reduce((a, m) => a + perft(makeMove(pos, m), depth - 1), 0);
}

// Material plus a little for central squares (not for the king), from white's side.
// style (defense.json → styles) adds bonuses for black only: advance per rank moved down, pawnAdvance on top for pawns,
// center scales the centre bonus, kingHome while the king stays on rank 8. Without style the score is as before.
const CENTER = [...Array(64)].map((_, s) => { const r = s >> 3, f = s & 7; return Math.round(12 - 3 * (Math.abs(3.5 - r) + Math.abs(3.5 - f))); });
export function evaluate(b, style = null) {
  let v = 0;
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if (!p) continue;
    if (p.c === 'w' || !style) { v += (p.c === 'w' ? 1 : -1) * (VALUE[p.t] + (p.t === 'K' ? 0 : CENTER[s])); continue; }
    const down = 7 - (s >> 3);
    v -= VALUE[p.t] + (p.t === 'K' ? (down === 0 ? style.kingHome || 0 : 0)
      : CENTER[s] * (style.center ?? 1) + down * (style.advance || 0) + (p.t === 'P' ? (down - 1) * (style.pawnAdvance || 0) : 0));
  }
  return v;
}

const MATE = 100000;
const order = ms => ms.sort((x, y) => (y.cap ? VALUE[y.cap.t] * 10 - 1 : -1e4) - (x.cap ? VALUE[x.cap.t] * 10 - 1 : -1e4) + (y.promo - x.promo) * 5000);
// Captures-only search at the leaves, so even depth 1 sees that a piece left en prise gets taken.
function quiesce(pos, a, beta, left, st) {
  const sign = pos.turn === 'w' ? 1 : -1, stand = sign * evaluate(pos.b, st);
  if (stand >= beta || !left) return stand;
  if (stand > a) a = stand;
  for (const m of order(legalMoves(pos).filter(m => m.cap || m.promo))) {
    const v = -quiesce(makeMove(pos, m), -beta, -a, left - 1, st);
    if (v >= beta) return v;
    if (v > a) a = v;
  }
  return a;
}
function negamax(pos, depth, a, beta, maxPlies, ply, st) {
  const ms = legalMoves(pos);
  if (!ms.length) return inCheck(pos) ? -MATE + ply : 0;
  if (pos.plies >= maxPlies) return 0;
  if (!depth) return quiesce(pos, a, beta, 6, st);
  let best = -Infinity;
  for (const m of order(ms)) {
    const v = -negamax(makeMove(pos, m), depth - 1, -beta, -a, maxPlies, ply + 1, st);
    if (v > best) best = v;
    if (v > a) a = v;
    if (a >= beta) break;
  }
  return best;
}
// Best move for the side to move; a random pick among the moves within style.variety (hundredths of a pawn, capped at 50
// so no piece is given away) of the best. variety 0 = a random pick among equally good moves, as before.
export function bestMove(pos, depth, { maxPlies = Infinity, rnd = Math.random, style = null } = {}) {
  const ms = order(legalMoves(pos)), win = Math.min(50, Math.max(0, style?.variety || 0));
  let best = -Infinity;
  const scored = [];
  for (const m of ms) {
    // window starts just below best − variety: moves inside it come back with exact scores
    const v = -negamax(makeMove(pos, m), depth - 1, -Infinity, -(best - win - 1), maxPlies, 1, style);
    scored.push([m, v]);
    if (v > best) best = v;
  }
  const top = scored.filter(([, v]) => v >= best - win).map(([m]) => m);
  return top[Math.floor(rnd() * top.length)] || null;
}
