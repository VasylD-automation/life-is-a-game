// Self-check: node logic.test.mjs
import assert from 'node:assert/strict';
import { compute, levelOf, unlocks, upgradePrice, weekday } from './logic.js';
import { readFileSync } from 'node:fs';

assert.equal(levelOf(0), 1); assert.equal(levelOf(29), 1); assert.equal(levelOf(30), 2); assert.equal(levelOf(1500), 10);
assert.equal(weekday('2026-12-07'), 1); // Monday

const habits = {
  morning: { branch: 'sila', xp: 15, days: [1,2,3,4,5,6,7] },
  school: { branch: 'rozum', xp: 10, days: [1,2,3,4,5] },
  electronics: { branch: 'inzh', xp: 100, days: [1,2,3,4,5,6,7], weekly: true, needsParent: true },
};
const kid = { startDate: '2026-12-07' };
const e = { doneAt: 'x' };
// Week Mon 7 .. Sun 13: morning every day except Wed (shield), school Mon-Fri, electronics confirmed
const log = {};
for (let d = 7; d <= 13; d++) {
  const s = `2026-12-${String(d).padStart(2, '0')}`;
  log[s] = {};
  if (d !== 9) log[s].morning = e;
  if (d <= 11) log[s].school = e;
}
log['2026-12-10'].electronics = { doneAt: 'x' }; // not confirmed yet
let r = compute({ habits, log, kid, today: '2026-12-13' });
assert.equal(r.xp.inzh, 0, 'unconfirmed mission gives no XP');
assert.equal(r.streaks.morning.cur, 6, 'shield keeps the streak');
assert.equal(r.streaks.morning.shield, false);
assert.equal(r.perfectWeeks, 0, 'missed morning breaks perfect week');
assert.ok(r.trophies.includes('scholar'));

log['2026-12-09'].morning = e;
log['2026-12-10'].electronics.confirmedBy = 'dad';
r = compute({ habits, log, kid, today: '2026-12-13', spend: [{ price: 50 }] });
assert.equal(r.xp.sila, 105); assert.equal(r.xp.inzh, 100); assert.equal(r.lv.workshop, 3);
assert.equal(r.perfectWeeks, 1); assert.equal(r.streaks.morning.cur, 7);
// 13 missions*10 + 1 streak*30 + trophies*20 - 50
assert.equal(r.coins, 13 * 10 + 30 + r.trophies.length * 20 - 50);
assert.deepEqual(r.todayHabits.map(h => h.id), ['morning'], 'weekly mission hidden once done this week');

// A missed day before today with shield already used breaks the streak; flag goes down
const r2 = compute({ habits, log: { '2026-12-07': { morning: e } }, kid, today: '2026-12-10' });
assert.equal(r2.streaks.morning.cur, 0); assert.equal(r2.flagDown, true);

const catalog = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url)));
const u = unlocks(catalog, { barracks: 4, academy: 3, workshop: 1 });
assert.ok(u.items.has('tank_sherman') && !u.items.has('tank_maus') && u.tech.has('tracks'));
assert.deepEqual([1, 2, 3, 4, 5].map(l => upgradePrice(catalog, { price: 300 }, l)), [150, 150, 300, 300, 450]);
assert.equal(upgradePrice(catalog, { price: 75 }, 1), 38, 'int price for rules');

// Flag: a vacation day between the miss and today does not hide the miss; doing today's mission raises it
const vk = { startDate: '2026-12-07', settings: { vacation: ['2026-12-09'] } };
const fl = { '2026-12-07': { morning: e } }; // Tue 8 missed, Wed 9 vacation, today Thu 10
assert.equal(compute({ habits, log: fl, kid: vk, today: '2026-12-10' }).flagDown, true);
assert.equal(compute({ habits, log: { ...fl, '2026-12-10': { morning: e } }, kid: vk, today: '2026-12-10' }).flagDown, false);
console.log('logic ok');

// ---------- math ----------
import { makeProblem, mathState, nounForm, compute as compute2 } from './logic.js';
const mathCfg = JSON.parse(readFileSync(new URL('./math.json', import.meta.url)));
const all = new Set(mathCfg.skills.map(s => s.id));
for (const s of mathCfg.skills) for (const easy of [false, true]) for (let i = 0; i < 200; i++) {
  const p = makeProblem(s, { cfg: mathCfg, easy, grow: 1, mastered: all, hero: 'Громовержець' });
  const g = mathCfg.skills.find(x => x.id === p.skill).gen;
  if (g.type === 'compare') { assert.ok(['<', '=', '>'].includes(p.answer), s.id); continue; }
  assert.ok(Number.isInteger(p.answer), `${s.id}: ${p.q} = ${p.answer}`);
  if (g.max != null) assert.ok(p.answer <= g.max, `${s.id} max: ${p.q} = ${p.answer}`);
  if (g.min != null) assert.ok(p.answer >= g.min, `${s.id} min: ${p.q}`);
  if (!g.negative) assert.ok(p.answer >= 0, `${s.id} negative: ${p.q}`);
  if (g.op === ':') { const [x, y] = p.q.split(' : ').map(Number); assert.equal(x % y, 0, p.q); assert.equal(x / y, p.answer); }
  if (g.borrow) { const [x, y] = p.q.split(' − ').map(Number); assert.ok(x % 10 < y % 10, `borrow ${p.q}`); }
  if (g.type === 'word') assert.ok(!/\{\w+\}/.test(p.q), `unfilled ${p.q}`);
}
const neg = mathCfg.skills.find(s => s.id === 'negative');
for (let i = 0; i < 200; i++) { const p = makeProblem(neg, { cfg: mathCfg, easy: true }); assert.ok(p.q.match(/\d+/g).every(n => +n <= 10), 'easy negative ' + p.q); }
const tank = mathCfg.word.nouns[0];
assert.deepEqual([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111].map(n => nounForm(n, tank)),
  ['танк', 'танки', 'танки', 'танків', 'танків', 'танків', 'танків', 'танк', 'танки', 'танків', 'танк', 'танків']);

// Rewards: first 2 trainings a day pay; mastery once; placement passes ancestors, pays nothing
const ss = mathCfg.session, rec = (day, skill, correct, extra = {}) => ({ day, skill, correct, total: 10, at: day + 'T' + Math.random(), ...extra });
const ms = mathState([
  { ...rec('2026-12-12', 'mul6_9', 1), total: 1, placement: true }, { ...rec('2026-12-12', 'div_table', 0), total: 1, placement: true },
  rec('2026-12-12', 'div_table', 9), rec('2026-12-12', 'div_table', 5), rec('2026-12-12', 'div_table', 10),
], mathCfg, '2026-12-12');
assert.ok(ms.placementDone && ms.passed.has('mul3_4') && ms.passed.has('add10'), 'ancestors passed');
assert.ok(ms.mastered.has('div_table') && ms.current === null);
assert.deepEqual(ms.trained, ['div_table']);
assert.equal(ms.coins, 2 * ss.coins + ss.masteryCoins); assert.equal(ms.xp, 2 * ss.xp); assert.equal(ms.rewardedToday, 2);
assert.ok(ms.open.has('mul_round') && ms.open.has('order'));
const c2 = compute2({ habits: {}, log: {}, kid: { startDate: '2026-12-12' }, today: '2026-12-12', math: [rec('2026-12-12', 'add10', 8)], mathCfg });
assert.equal(c2.xp[ss.branch], ss.xp); assert.equal(c2.coins, ss.coins + ss.masteryCoins);
console.log('math ok');
