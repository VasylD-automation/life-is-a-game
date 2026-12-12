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
