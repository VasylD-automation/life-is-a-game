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

// ---------- variety: enemy layouts, Mark's own placement, AI styles ----------
import { readFileSync } from 'node:fs';
const def = JSON.parse(readFileSync('defense.json', 'utf8'));
const L10 = def.levels.at(-1).army;
for (const lay of def.layouts) {
  const p = setup('K', L10, lay), used = {};
  for (const t of L10) { const at = lay.squares[t][(used[t] = (used[t] || 0) + 1) - 1]; assert.equal(p.b[sq(at)]?.t, t, `${lay.id} ${t} on ${at}`); assert.ok(+at[1] >= 6, `${lay.id}: ${at} is on rank 6-8`); }
  assert.ok(!inCheck({ ...p, turn: 'b' }), `${lay.id}: king not in check`);
}
assert.deepEqual(setup(FULL, FULL, null).b, start.b); // no layout = as before
// Mark's placement: pieces with sq stand there, ids kept
const mine = setup([{ t: 'K', sq: 'd1' }, { t: 'R', id: 'tank', sq: 'c3' }, { t: 'P', sq: 'e2' }], 'K');
assert.deepEqual([mine.b[sq('d1')]?.t, mine.b[sq('c3')]?.id, mine.b[sq('e2')]?.t], ['K', 'tank', 'P']);
// styles never change a forced mate: black mates in one whatever its character
const mate1 = pos({ g1: 'wK', f2: 'wP', g2: 'wP', h2: 'wP', a3: 'wR', h8: 'bK', g7: 'bP', h7: 'bP', d8: 'bR' }, 'b'); // back-rank Rd1#
const mateTo = legalMoves(mate1).filter(m => status(makeMove(mate1, m))?.why === 'mate').map(m => m.to);
assert.ok(mateTo.length, 'test position has a mate');
for (const st of [null, ...def.styles]) for (const d of [1, 2]) for (let i = 0; i < 5; i++)
  assert.ok(mateTo.includes(bestMove(mate1, d, { rnd: seeded, style: st }).to), `mate missed by ${st?.id} at depth ${d}`);
// variety 0 with neutral weights = the old choice for the same random numbers
for (const p of [start, queenSafe, freeRook, setup('KPPPPPN', 'KPPPPPPNB')]) for (let i = 0; i < 5; i++) {
  let a = 7, b = 7; const r1 = () => (a = (a * 16807) % 2147483647) / 2147483647, r2 = () => (b = (b * 16807) % 2147483647) / 2147483647;
  const p2 = { ...p, turn: 'b' };
  assert.deepEqual(bestMove(p2, 1, { rnd: r1 }), bestMove(p2, 1, { rnd: r2, style: { variety: 0 } }));
}
// variety never gives a piece away: depth 1 with the widest window still keeps the queen safe
for (let i = 0; i < 40; i++) {
  const n = makeMove(queenSafe, bestMove(queenSafe, 1, { rnd: seeded, style: def.styles.find(s => s.id === 'trick') }));
  assert.ok(!attacked(n.b, n.b.findIndex(x => x && x.c === 'b' && x.t === 'Q'), 'w'));
}
// first enemy moves differ between layouts (same Mark army, same random numbers)
const firstMoves = def.layouts.map(lay => {
  let p = setup(FULL, 'KPPPPPPPNBRR', lay), k = 3; const r = () => (k = (k * 16807) % 2147483647) / 2147483647, out = [];
  for (let i = 0; i < 6; i++) { const m = bestMove(p, 1, { rnd: r, style: def.styles[i % 4] }); out.push(m.from + '-' + m.to); p = makeMove(p, m); }
  return out.join(' ');
});
assert.equal(new Set(firstMoves).size, def.layouts.length, 'every layout gives its own game');
console.log('variety ok');
