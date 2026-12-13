// node chess.test.mjs
import assert from 'node:assert/strict';
import { setup, legalMoves, makeMove, perft, status, inCheck, bestMove, sq, attacked } from './chess.js';

const FULL = 'KQPPPPPPPPNNBBRR';
const start = setup(FULL, FULL);
// No castling and no en passant: within 4 plies neither can happen, so these are the reference numbers.
[20, 400, 8902, 197281].forEach((n, i) => assert.equal(perft(start, i + 1), n, `perft ${i + 1}`));

const play = (pos, ...moves) => moves.reduce((p, s) => {
  const m = legalMoves(p).find(m => m.from === sq(s.slice(0, 2)) && m.to === sq(s.slice(2)));
  assert.ok(m, `move ${s}`);
  return makeMove(p, m);
}, pos);
// Fool's mate: 1.f3 e5 2.g4 Qh4#
const fool = play(start, 'f2f3', 'e7e5', 'g2g4', 'd8h4');
assert.ok(inCheck(fool));
assert.deepEqual(status(fool), { result: 'b', why: 'mate' });

// Position from a map { e1: 'wK', ... }
const pos = (map, turn = 'w') => {
  const b = Array(64).fill(null);
  for (const [s, p] of Object.entries(map)) b[sq(s)] = { c: p[0], t: p[1] };
  return { b, turn, plies: 0 };
};
// Stalemate: black Kh8 has no move and is not in check
assert.deepEqual(status(pos({ h8: 'bK', g6: 'wQ', f7: 'wK' }, 'b')), { result: 'draw', why: 'stalemate' });
assert.deepEqual(status(start, 120), null);
assert.deepEqual(status({ ...start, plies: 120 }, 120), { result: 'draw', why: 'plies' });

// Pinned rook may only move along the pin line; no legal move ever leaves the own king attacked
const pin = pos({ e1: 'wK', e2: 'wR', e8: 'bR', a8: 'bK' });
assert.ok(legalMoves(pin).filter(m => m.from === sq('e2')).every(m => m.to % 8 === 4));
let rnd = 1;
const seeded = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
for (let g = 0, p = start; g < 300; g++) {
  const ms = legalMoves(p);
  if (!ms.length) { p = start; continue; }
  for (const m of ms) { const n = makeMove(p, m); assert.ok(!attacked(n.b, n.b.findIndex(x => x && x.c === p.turn && x.t === 'K'), n.turn)); }
  p = makeMove(p, ms[Math.floor(seeded() * ms.length)]);
}
// Promotion: a pawn on the last rank becomes a queen
const promo = makeMove(pos({ a7: 'wP', e1: 'wK', e8: 'bK' }), legalMoves(pos({ a7: 'wP', e1: 'wK', e8: 'bK' })).find(m => m.to === sq('a8')));
assert.equal(promo.b[sq('a8')].t, 'Q');

// Level 1 AI (depth 1) does not hand its queen over for free (e.g. Qd1 next to the white king)
const queenSafe = pos({ h8: 'bK', d8: 'bQ', e1: 'wK', c4: 'wP', e4: 'wP', a2: 'wP', h2: 'wP' }, 'b');
for (let i = 0; i < 40; i++) {
  const m = bestMove(queenSafe, 1, { rnd: seeded }), n = makeMove(queenSafe, m);
  const q = n.b.findIndex(x => x && x.c === 'b' && x.t === 'Q');
  assert.ok(!attacked(n.b, q, 'w'), `queen left en prise by ${JSON.stringify(m)}`);
}
// Level 3 AI (depth 2) takes a free piece
const freeRook = pos({ e8: 'bK', c6: 'bN', e1: 'wK', d4: 'wR', a2: 'wP' }, 'b');
for (let i = 0; i < 10; i++) assert.equal(bestMove(freeRook, 2, { rnd: seeded }).to, sq('d4'));
// Depth 1 also takes a free piece
assert.equal(bestMove(freeRook, 1, { rnd: seeded }).to, sq('d4'));

// A whole AI vs AI game ends by maxPlies
for (const [w, b, dw, db] of [['KPPPPPN', 'KPPPP', 1, 1], ['KPPPPPPNB', 'KPPPPPPNBR', 2, 2]]) {
  let p = setup(w, b), st;
  while (!(st = status(p, 120))) p = makeMove(p, bestMove(p, p.turn === 'w' ? dw : db, { maxPlies: 120, rnd: seeded }));
  assert.ok(p.plies <= 120, 'game too long');
  console.log(`  ${w} vs ${b}: ${st.result} by ${st.why} in ${p.plies} plies`);
}
console.log('chess ok');
