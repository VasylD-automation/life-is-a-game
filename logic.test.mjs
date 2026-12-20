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
import { makeProblem, mathState, nounForm, masteryCoins, compute as compute2 } from './logic.js';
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
const skillCoins = id => mathCfg.skills.find(s => s.id === id).coins;
assert.ok(skillCoins('div_table') > 0 && skillCoins('div_table') !== ss.masteryCoins, 'div_table has its own coins');
assert.equal(ms.coins, 2 * ss.coins + skillCoins('div_table')); assert.equal(ms.xp, 2 * ss.xp); assert.equal(ms.rewardedToday, 2);
assert.ok(ms.open.has('mul_round') && ms.open.has('order'));
const c2 = compute2({ habits: {}, log: {}, kid: { startDate: '2026-12-12' }, today: '2026-12-12', math: [rec('2026-12-12', 'add10', 8)], mathCfg });
assert.equal(c2.xp[ss.branch], ss.xp); assert.equal(c2.coins, ss.coins + skillCoins('add10'));
assert.equal(masteryCoins({}, mathCfg), ss.masteryCoins); // fallback
console.log('math ok');

// ---------- English flashcards ----------
{
  const { reviewCard, englishQueue, englishState, newToday, addDays } = await import('./logic.js');
  const eng = JSON.parse(readFileSync(new URL('./english.json', import.meta.url), 'utf8')), es = eng.settings, T = '2026-12-12';
  const last = es.intervals.length - 1;
  // steps: new → 0; known +1; wrong −wrongStepsBack, min 0; after the last interval stays on it
  assert.equal(reviewCard(null, true, T, es).step, 0);
  assert.equal(reviewCard(null, true, T, es).due, '2026-12-13');
  assert.equal(reviewCard({ step: 2, ok: 1, miss: 0 }, true, T, es).step, 3);
  assert.equal(reviewCard({ step: 3, ok: 0, miss: 0 }, false, T, es).step, 3 - es.wrongStepsBack);
  assert.equal(reviewCard({ step: 1, ok: 0, miss: 0 }, false, T, es).step, 0);
  const top = reviewCard({ step: last, ok: 5, miss: 0 }, true, T, es);
  assert.equal(top.step, last); assert.equal(top.due, addDays(T, es.intervals[last])); assert.equal(top.ok, 6);
  assert.equal(reviewCard({ step: 4, ok: 0, miss: 2 }, false, T, es).miss, 3);
  // queue: due cards first (oldest due first), then new words in words order, newPerDay limit, maxCards total
  const W = eng.words;
  const q0 = englishQueue({}, eng, T);
  assert.equal(q0.length, es.newPerDay); assert.deepEqual(q0.map(x => x.word), W.slice(0, es.newPerDay).map(w => w.id)); assert.ok(q0.every(x => x.isNew));
  const cards = { [W[0].id + '_en']: { step: 1, due: T }, [W[0].id + '_uk']: { step: 0, due: '2026-12-10' }, [W[1].id + '_en']: { step: 2, due: '2026-12-20' } };
  const q1 = englishQueue(cards, eng, T);
  assert.deepEqual(q1.slice(0, 2).map(x => x.word + x.dir), [W[0].id + 'uk', W[0].id + 'en']);
  assert.equal(q1[2].word, W[2].id); assert.equal(q1.length, 2 + es.newPerDay);
  const many = Object.fromEntries(W.slice(0, 40).map(w => [w.id + '_en', { step: 0, due: T }]));
  const q2 = englishQueue(many, eng, T);
  assert.equal(q2.length, es.maxCards); assert.ok(q2.every(x => !x.isNew));
  // words introduced today count against newPerDay; "5 more" adds extra
  const intro = Object.fromEntries(W.slice(0, es.newPerDay).flatMap(w => [[w.id + '_en', { step: 0, due: '2026-12-13', ok: 1, miss: 0 }], [w.id + '_uk', { step: 0, due: '2026-12-13', ok: 0, miss: 0 }]]));
  assert.equal(newToday(intro, T), es.newPerDay);
  assert.equal(englishQueue(intro, eng, T).length, 0);
  assert.deepEqual(englishQueue(intro, eng, T, 5).map(x => x.word), W.slice(es.newPerDay, es.newPerDay + 5).map(w => w.id));
  // learned = both cards with interval ≥ learnedInterval; rewards once a day; milestones
  const lstep = es.intervals.findIndex(i => i >= es.learnedInterval);
  const lc = Object.fromEntries(W.slice(0, 12).flatMap((w, i) => [[w.id + '_en', { step: lstep, due: '2027-01-01', miss: 0 }], [w.id + '_uk', { step: i < 11 ? lstep : lstep - 1, due: '2027-01-01', miss: i === 0 ? 3 : 0 }]]));
  const st = englishState(lc, [{ day: T, cards: 3 }, { day: T, cards: es.minCardsForReward }, { day: T, cards: 9 }, { day: '2026-12-11', cards: 20 }], eng, T);
  assert.equal(st.learned.length, 11); assert.equal(st.inWork, 1); assert.deepEqual(st.milestones, [10]);
  assert.ok(st.rewardedToday); assert.equal(st.xp, 2 * es.xp); assert.equal(st.coins, 2 * es.coins + es.milestoneCoins);
  assert.deepEqual(st.hard, [W[0].id]);
  const c3 = compute2({ habits: {}, log: {}, kid: { startDate: T }, today: T, cards: lc, english: [{ day: T, cards: 6 }], englishCfg: eng });
  assert.equal(c3.xp[es.branch], es.xp); assert.equal(c3.coins, es.coins + es.milestoneCoins);
  // best never drops: known ×5 then 🔁 ×3 keeps the word learned, the milestone trophy and its coins
  let en = null, uk = null;
  for (let i = 0; i < 6; i++) { en = reviewCard(en, true, T, es); uk = reviewCard(uk, true, T, es); } // first answer creates step 0, then ×5 known
  assert.equal(en.step, 5); assert.equal(en.best, 5);
  const base = Object.fromEntries(W.slice(1, 10).flatMap(w => [[w.id + '_en', { step: lstep, due: T }], [w.id + '_uk', { step: lstep, due: T }]]));
  const before = englishState({ ...base, [W[0].id + '_en']: en, [W[0].id + '_uk']: uk }, [], eng, T);
  for (let i = 0; i < 3; i++) { en = reviewCard(en, false, T, es); uk = reviewCard(uk, false, T, es); }
  assert.equal(en.step, 0); assert.equal(en.best, 5);
  const after = englishState({ ...base, [W[0].id + '_en']: en, [W[0].id + '_uk']: uk }, [], eng, T);
  assert.equal(after.learned.length, 10); assert.deepEqual(after.milestones, [10]); assert.equal(after.coins, before.coins);
  assert.ok(after.learned.includes(W[0].id));
  // old cards without best use step
  assert.equal(reviewCard({ step: 3, ok: 0, miss: 0 }, false, T, es).best, 3);
  // the parent's newPerDay overrides english.json
  assert.equal(englishQueue({}, eng, T, 0, 5).length, 5);
  assert.equal(englishQueue({}, eng, T, 0, 20).length, 20);
  console.log('english ok');
}

// ---------- Bank ----------
{
  const { depositValue, bankState, compute: c } = await import('./logic.js');
  const bank = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url))).bank, D = '2026-12-01';
  const v = (amount, on, closedDay) => depositValue({ amount, day: D, closedDay }, on, bank);
  assert.equal(v(100, '2026-12-29'), 120);   // 100→105→110→115→120
  assert.equal(v(1000, '2026-12-29'), 1214); // 1050→1102→1157→1214
  assert.equal(v(20, '2026-12-08'), 21);     // at least +1
  assert.equal(v(100, '2026-12-07'), 100);   // an unfinished week pays nothing
  // closing mid-week keeps what grew over full weeks, never less than the amount
  assert.equal(v(100, '2027-03-01', '2026-12-18'), 110);
  assert.equal(v(100, '2027-03-01', '2026-12-03'), 100);
  const deps = [{ amount: 100, day: D }, { amount: 50, day: '2026-11-03', closedDay: '2026-11-20' }];
  const st = bankState(deps, bank, '2026-12-29');
  assert.equal(st.inBank, 120); assert.equal(st.interest, 20 + 4); assert.equal(st.forecast(1), 126); assert.equal(st.weekGain, 5);
  assert.equal(st.stage, 1); assert.ok(st.trophies.bankFirst && st.trophies.bankInterest && st.trophies.bankPatient && !st.trophies.bankBanker);
  assert.equal(bankState([{ amount: 100000, day: D }], bank, '2026-12-08').stage, 3);
  assert.ok(!bankState([{ amount: 100, day: D }], bank, '2026-12-22').trophies.bankPatient);
  // balance = earned + closed back − all deposits − spend
  const log = Object.fromEntries([...Array(30)].map((_, i) => [`2026-11-${String(i + 1).padStart(2, '0')}`, { h: { doneAt: 'x' } }]));
  const base = { habits: { h: { branch: 'sila', xp: 1, days: [1, 2, 3, 4, 5, 6, 7] } }, log, kid: { startDate: '2026-12-29' }, today: '2026-12-29', spend: [{ price: 40 }], bankCfg: bank };
  const before = c({ ...base, bank: [] }), after = c({ ...base, bank: deps });
  assert.equal(after.coins, before.coins - 100 - 50 + 54 + 3 * 20); // 3 bank trophies ×20
  assert.equal(after.spent, 40);
  console.log('bank ok');
}

// ---------- Weekly earnings by source ----------
{
  const { weeklyEarnings, compute: c } = await import('./logic.js');
  const cat = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url)));
  const add10 = mathCfg.skills.find(s => s.id === 'add10').coins;
  const input = { today: '2026-12-23', kid: { startDate: '2026-11-30' }, spend: [{ price: 999 }],
    habits: { h: { branch: 'sila', xp: 5, days: [1, 2, 3, 4, 5, 6, 7] } },
    log: { '2026-12-08': { h: { doneAt: 'x' } }, '2026-12-09': { h: { doneAt: 'x' } }, '2026-12-15': { h: { doneAt: 'x' } } },
    math: [{ day: '2026-12-16', skill: 'add10', correct: 8, total: 10, at: '2026-12-16T10' }], mathCfg,
    english: [{ day: '2026-12-22', cards: 6 }], englishCfg: JSON.parse(readFileSync(new URL('./english.json', import.meta.url))), cards: {},
    bank: [{ amount: 100, day: '2026-12-01' }], bankCfg: cat.bank };
  const w = weeklyEarnings(input);
  assert.deepEqual(w.map(x => x.start), ['2026-12-21', '2026-12-14', '2026-12-07', '2026-11-30']);
  assert.deepEqual(w[0].by, { habits: 0, math: 0, english: 15, bank: 5, trips: 0, defense: 0, plan: 0, trophies: 0 });
  assert.deepEqual(w[1].by, { habits: 10, math: 15 + add10, english: 0, bank: 5, trips: 0, defense: 0, plan: 0, trophies: 0 });
  assert.deepEqual(w[2].by, { habits: 20, math: 0, english: 0, bank: 5, trips: 0, defense: 0, plan: 0, trophies: 40 }); // «first» + «first interest»
  assert.deepEqual(w[3].by, { habits: 0, math: 0, english: 0, bank: 0, trips: 0, defense: 0, plan: 0, trophies: 20 }); // «first deposit»
  const all = c(input).earnedBy; // everything happened inside these 4 weeks
  assert.equal(w.reduce((a, x) => a + x.total, 0), Object.values(all).reduce((a, b) => a + b, 0));
  console.log('weekly ok');
}

// ---------- Expeditions ----------
{
  const L = await import('./logic.js');
  const ex = JSON.parse(readFileSync(new URL('./expeditions.json', import.meta.url))), es = ex.settings;
  const cat = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url)));
  const T = '2026-12-13', fair = ex.types.find(t => t.id === 'fair');
  const NEW = '2026-12-20'; // trips from this day on use the new rules (settings.legacy.before)
  // coins: round(coinsPerDay × days × coinMult × powerMult × (1 + duration% + upgrade%))
  const price = id => cat.items.find(i => i.id === id).price, trade = ex.types.find(t => t.id === 'trade');
  assert.equal(L.powerMult(100, ex), 1); assert.equal(L.powerMult(300, ex), 1.5); assert.equal(L.powerMult(1199, ex), 2); assert.equal(L.powerMult(5000, ex), 3);
  assert.equal(L.tripCoins(fair, 1, 0, ex, 100), 1);
  assert.equal(L.tripCoins(fair, 15, 0, ex, 800), Math.round(15 * 2 * 1.5));
  assert.equal(L.tripCoins(trade, 10, 2, ex, 100), Math.round(10 * 1.5 * (1 + 0.35 + 0.2)));
  assert.equal(L.tripCoins(fair, 2, 0, ex, 100), 2); // an old 2-day length has no duration bonus and does not break
  const trip = (id, itemId, days, day, at = day + 'T10:' + id) => ({ id, itemId, type: 'fair', days, day, at });
  // ends, back, busy
  const t1 = trip('a', 'farm_hay', 2, '2026-12-11');
  assert.equal(L.tripEnd(t1), T); assert.ok(L.tripBack(t1, T)); assert.ok(!L.tripBack(t1, '2026-12-12'));
  assert.ok(L.busyItems([t1], '2026-12-12').has('farm_hay')); assert.ok(!L.busyItems([t1], T).has('farm_hay'));
  // candidates: bought, from the type's yard, at home
  const inv = { farm_hay: {}, farm_corn: {}, jeep: {} };
  assert.deepEqual(L.tripCandidates(fair, cat.items, inv, [t1], '2026-12-12').map(i => i.id), ['farm_corn']);
  assert.deepEqual(L.tripCandidates(fair, cat.items, inv, [t1], '2026-12-12', new Set(['farm_corn'])).map(i => i.id), []);
  // old trips keep the old reward: 4 × days + 1 × upgrade
  assert.equal(L.tripsState([t1], ex, { farm_hay: 3 }, T).per.a.coins, 4 * 2 + 3);
  // the «≈ N» on a day button is what the trip brings back
  const prices = Object.fromEntries(cat.items.map(i => [i.id, i.price]));
  for (const id of ['farm_hay', 'farm_corn']) for (const d of es.days) for (const up of [0, 2]) {
    const st = L.tripsState([trip('n', id, d, NEW)], ex, { [id]: up }, L.addDays(NEW, d), prices);
    assert.equal(st.per.n.coins, Math.min(L.tripCoins(fair, d, up, ex, price(id)), es.dailyCapCoins));
  }
  // trips returning the same day stay within the daily cap
  const big3 = ['a', 'b', 'c'].map(id => ({ ...trip(id, 'farm_hay', 15, NEW), type: 'trade' }));
  const st3 = L.tripsState(big3, ex, { farm_hay: 5 }, L.addDays(NEW, 15), { farm_hay: 5000 });
  assert.equal(st3.tripCoins, es.dailyCapCoins); assert.equal(st3.unclaimed.length, 3); assert.equal(st3.active.length, 0);
  // maxActive at a time
  const act = [1, 2, 3].map(n => trip('x' + n, 'i' + n, 3, T));
  assert.ok(!L.canStartTrip(act, ex, T)); assert.ok(L.canStartTrip(act.slice(0, 2), ex, T)); assert.ok(L.canStartTrip(act, ex, '2026-12-16'));
  // finds: deterministic, of the trip's type
  const f1 = L.tripFind(t1, ex);
  assert.equal(L.tripFind({ ...t1 }, ex).id, f1.id); assert.equal(f1.type, 'fair');
  const odds = (type, days, day = NEW) => [...Array(3000)].map((_, i) => L.tripFind({ itemId: 'jeep', type, days, day, at: 'x' + i }, ex).rarity);
  const share = (list, r) => list.filter(x => x === r).length / list.length;
  for (const days of [1, 2]) assert.equal(share(odds('rescue', days, '2026-12-01'), 'legendary'), 0); // old: no legendary from 1–2 days
  assert.equal(share(odds('fair', 1), 'legendary'), 0); // new: 1 day 80/20/0
  const r15 = odds('fair', 15);
  assert.ok(share(r15, 'legendary') > 0.2 && share(r15, 'legendary') < 0.3, 'legendary ~25% on 15 days');
  assert.deepEqual(L.tripOdds({ type: 'recon', days: 1, day: NEW }, ex), { common: 70, rare: 30, legendary: 0 }); // rareShift 10
  assert.deepEqual(L.tripOdds({ type: 'fair', days: 2, day: NEW }, ex), es.rarityWeights); // no table for 2 days: the general one
  // collection trophies: a full set of one type and 10 finds
  const fairIds = ex.finds.filter(f => f.type === 'fair').map(f => f.id);
  const many = []; for (let i = 0; many.length < 400 && i < 100000; i++) many.push({ id: 'm' + i, itemId: 'farm_hay', type: ex.types[i % 5].id, days: 3, day: '2026-11-01', at: 'm' + i });
  const big = L.tripsState(many, ex, {}, T);
  assert.ok(fairIds.every(id => big.found.has(id)), 'all fair finds after many trips');
  assert.ok(big.trophies.some(t => t.id === 'type_all_fair') && big.trophies.some(t => t.id === 'finds_10'));
  // compute: trip coins and collection trophy coins are in the balance
  const c = L.compute({ habits: {}, log: {}, kid: { startDate: T }, today: T, trips: [{ ...t1 }], tripsCfg: ex, inventory: { farm_hay: { upgrade: 3 } } });
  assert.equal(c.coins, 4 * 2 + 3); assert.equal(c.earnedBy.trips, 11);
  console.log('trips ok');
}

// ---------- Defense-chess ----------
{
  const L = await import('./logic.js');
  const def = JSON.parse(readFileSync('./defense.json', 'utf8')), cat = JSON.parse(readFileSync('./catalog.json', 'utf8'));
  assert.equal(L.weekId('2026-12-13'), '2026-W50'); assert.equal(L.weekId('2026-12-07'), '2026-W50'); assert.equal(L.weekId('2027-01-01'), '2026-W53');
  assert.equal(L.weekId('2021-01-03'), '2020-W53'); assert.equal(L.weekId('2025-12-29'), '2026-W01');
  // army: hero + 4 infantry with nothing bought
  const types = a => a.map(p => p.t).join('');
  assert.equal(types(L.markArmy(def, cat.items, {})), 'KPPPP');
  // infantry: +1 per 3 farm items, up to 8; tanks: the 2 most expensive hangar items; queen: 1 ship
  const inv = Object.fromEntries(['farm_hay', 'farm_corn', 'farm_garden', 'farm_chickens', 'farm_well', 'farm_rabbits', 'farm_bees',
    'jeep', 'tank_t34', 'tank_light', 'boat', 'carrier', 'robot_dog'].map(id => [id, { upgrade: id === 'tank_t34' ? 2 : 0 }]));
  const a = L.markArmy(def, cat.items, inv);
  assert.equal(a.filter(p => p.t === 'P').length, 6); // 4 + floor(7 / 3)
  assert.deepEqual(a.filter(p => p.t === 'R').map(p => [p.id, p.up]), [['tank_t34', 2], ['tank_light', 0]]);
  assert.deepEqual(a.filter(p => p.t === 'Q').map(p => p.id), ['carrier']);
  assert.deepEqual(a.filter(p => p.t === 'N').map(p => p.id), ['robot_dog']);
  assert.equal(a.filter(p => p.t === 'B').length, 0);
  // hit or repairing items stay home: the next most expensive steps in
  assert.deepEqual(L.markArmy(def, cat.items, inv, new Set(['tank_t34', 'carrier'])).filter(p => 'RQ'.includes(p.t)).map(p => p.id), ['tank_light', 'jeep', 'boat']);
  const allFarm = Object.fromEntries(cat.items.filter(i => i.yard === 'farm').map(i => [i.id, {}]));
  assert.equal(L.markArmy(def, cat.items, allFarm).filter(p => p.t === 'P').length, 8);

  // enemy level: start 1, +1 per win, draw keeps, 2 losses in a row -> -1 and the counter restarts
  const B = (id, result, extra = {}) => ({ id, result, day: '2026-12-01', enemyLevel: 1, lost: [], ...extra });
  assert.equal(L.enemyLevel([], def), 1);
  assert.equal(L.enemyLevel([B('2026-W40', 'win'), B('2026-W41', 'win'), B('2026-W42', 'draw')], def), 3);
  assert.equal(L.enemyLevel([B('2026-W40', 'win'), B('2026-W41', 'win'), B('2026-W42', 'loss')], def), 3);
  assert.equal(L.enemyLevel([B('2026-W40', 'win'), B('2026-W41', 'win'), B('2026-W42', 'loss'), B('2026-W43', 'loss')], def), 2);
  assert.equal(L.enemyLevel([B('2026-W40', 'win'), B('2026-W41', 'loss'), B('2026-W42', 'loss'), B('2026-W43', 'loss')], def), 1); // counter restarted, never below 1
  assert.equal(L.enemyLevel([B('2026-W40', 'loss'), B('2026-W41', 'loss')], def), 1);
  assert.equal(L.enemyLevel([...Array(14)].map((_, i) => B(`2026-W${10 + i}`, 'win')), def), 10);
  assert.equal(L.enemyLevel([B('2026-W40', 'win'), B('2026-W50', 'win')], def, '2026-W50'), 2); // this week's battle does not count yet

  // rewards and repairs
  assert.equal(L.battleCoins('win', 1, def), 23); assert.equal(L.battleCoins('win', 10, def), 50);
  assert.equal(L.battleCoins('draw', 4, def), 8); assert.equal(L.battleCoins('loss', 4, def), 0);
  const item = id => cat.items.find(i => i.id === id);
  assert.equal(L.repairCost(item('jeep'), def), 3); assert.equal(L.repairCost(item('tank_t34'), def), 8); assert.equal(L.repairCost(item('mech_giant'), def), 30);

  const T = '2026-12-13';
  const battles = [B('2026-W49', 'win', { day: '2026-12-05', enemyLevel: 5, lost: ['tank_t34', 'carrier'] }), B('2026-W50', 'loss', { day: '2026-12-12', enemyLevel: 6, lost: ['robot_dog'] })];
  const repairs = [{ battleId: '2026-W49', itemId: 'tank_t34', cost: 8, day: '2026-12-12' }, { battleId: '2026-W49', itemId: 'carrier', cost: 30, day: '2026-12-13' }];
  const d = L.defenseState(battles, [], def, T);
  assert.deepEqual([...d.broken].sort(), ['carrier', 'robot_dog', 'tank_t34']);
  assert.deepEqual(d.trophies.map(t => t.id), ['first_win', 'level_5']); // a win with losses is not «Без втрат»
  assert.equal(d.played.id, '2026-W50'); assert.equal(d.level, 2);
  const d2 = L.defenseState(battles, repairs, def, T);
  assert.deepEqual([...d2.broken], ['robot_dog']); assert.deepEqual([...d2.repairing], ['carrier']); // T-34 is ready the next day
  assert.deepEqual([...d2.down].sort(), ['carrier', 'robot_dog']);
  assert.equal(L.defenseState([B('2026-W48', 'win')], [], def, T).trophies.some(t => t.id === 'no_losses'), true);
  // compute: win coins and trophy coins in, repair costs out
  const c = L.compute({ habits: {}, log: {}, kid: { startDate: T }, today: T, battles, repairs, defenseCfg: def });
  assert.equal(c.earnedBy.defense, 20 + 3 * 5); assert.equal(c.earnedBy.trophies, 20 + 40);
  assert.equal(c.coins, 35 + 60 - 38);
  console.log('defense ok');
}

// ---------- Lab ----------
{
  const L = await import('./logic.js');
  const lab = JSON.parse(readFileSync('./lab.json', 'utf8'));
  const first = lab.tracks.map(t => lab.missions.find(m => m.track === t.id).id);
  const s0 = L.labState({}, lab);
  assert.deepEqual([...s0.open].sort(), first.sort()); assert.equal(s0.gears, 0);
  // c1 done opens c2 only; c3 stays closed
  const s1 = L.labState({ c1: { status: 'done' }, c2: { status: 'wanted' }, m1: { status: 'wanted', have: ['Магніти керамічні'] } }, lab);
  assert.ok(s1.open.has('c2') && !s1.open.has('c3')); assert.equal(s1.gears, 10); assert.deepEqual(s1.wanted.map(m => m.id), ['c2', 'm1']);
  // gears add up and go to Engineer XP; the first done mission gives «Юний інженер»
  const s2 = L.labState({ c1: { status: 'done' }, c2: { status: 'done' }, m3: { status: 'done' } }, lab);
  assert.equal(s2.gears, 10 + 10 + lab.missions.find(m => m.id === 'm3').gears);
  const c = L.compute({ habits: {}, log: {}, kid: { startDate: '2026-12-13' }, today: '2026-12-13', lab: { c1: { status: 'done' } }, labCfg: lab });
  assert.equal(c.xp.inzh, 10); assert.ok(c.trophies.includes('engineer'));
  // shopping: no repeats by name, the largest quantity, «at home» removed everywhere, total sum
  const ms = [{ parts: [{ name: 'A', qty: 2, uah: 10 }, { name: 'B', qty: 1, uah: 5 }] }, { parts: [{ name: 'A', qty: 5, uah: 0 }, { name: 'C', qty: 1, uah: 7 }] }];
  const sh = L.labShopping(ms, { x: { have: ['C'] } });
  assert.deepEqual(sh.list.map(p => [p.name, p.qty, p.uah]), [['A', 5, 10], ['B', 1, 5]]); assert.equal(sh.total, 15);
  const real = L.labShopping(lab.missions.filter(m => ['c1', 'c3'].includes(m.id)), {});
  assert.equal(new Set(real.list.map(p => p.name)).size, real.list.length);
  console.log('lab ok');
}

// ---------- Daily routine ----------
{
  const L = await import('./logic.js');
  const rt = JSON.parse(readFileSync('./routine.json', 'utf8'));
  assert.equal(L.routineTemplate(rt.templates, '2026-12-14').id, 'school'); // Monday
  assert.equal(L.routineTemplate(rt.templates, '2026-12-19').id, 'weekend'); // Saturday
  // dad's own templates win over routine.json; an override replaces one day
  const prefs = { templates: [{ id: 'x', days: [1, 2, 3, 4, 5, 6, 7], items: [{ a: 'wake', start: '06:30' }] }], overrides: { '2026-12-15': [{ a: 'wake', start: '09:00' }] } };
  assert.deepEqual(L.routineFixed(rt, prefs, '2026-12-14'), [{ a: 'wake', start: '06:30' }]);
  assert.deepEqual(L.routineFixed(rt, prefs, '2026-12-15'), [{ a: 'wake', start: '09:00' }]);
  assert.deepEqual(L.routineFixed(rt, { templates: [] }, '2026-12-14'), rt.templates[0].items);
  // fixed + free merged by time; overlaps marked, unknown activity ids skipped
  const day = L.routineDay(rt, null, { items: [{ a: 'english', start: '16:30' }, { a: 'outdoor', start: '10:00' }, { a: 'nope', start: '11:00' }] }, '2026-12-14');
  assert.equal(day.length, rt.templates[0].items.length + 2);
  assert.ok(day.every((x, i) => !i || day[i - 1].from <= x.from));
  const eng = day.find(i => i.a === 'english'), home = day.find(i => i.a === 'homework'), out = day.find(i => i.a === 'outdoor');
  assert.ok(eng.overlap && home.overlap && !eng.fixed && home.fixed); // homework 16:00–17:00 vs English 16:30
  assert.ok(out.overlap); // 10:00 is in school time
  assert.ok(!day.find(i => i.a === 'sleep').overlap);
  // current and next
  const n = L.routineNow(day, L.toMin('16:10'));
  assert.equal(n.cur.a, 'homework'); assert.equal(n.next.a, 'english');
  assert.equal(L.routineNow(day, L.toMin('05:00')).cur, null); assert.equal(L.routineNow(day, L.toMin('23:00')).next, null);
  assert.equal(L.fromMin(L.toMin('07:30') + 30), '08:00');
  // planning: today and planAheadDays ahead only
  assert.ok(L.canPlan('2026-12-14', '2026-12-14', rt) && L.canPlan('2026-12-15', '2026-12-14', rt));
  assert.ok(L.canPlan('2026-12-21', '2026-12-14', rt) && !L.canPlan('2026-12-22', '2026-12-14', rt) && !L.canPlan('2026-12-13', '2026-12-14', rt));
  // Mark's own usual day comes before dad's template, dad's change for one day before both
  const mine = { templates: [{ id: 'm', days: [1], items: [{ a: 'wake', start: '07:45' }] }] };
  assert.deepEqual(L.routineFixed(rt, prefs, '2026-12-14', mine), [{ a: 'wake', start: '07:45' }]);
  assert.deepEqual(L.routineFixed(rt, prefs, '2026-12-15', mine), [{ a: 'wake', start: '09:00' }]);
  assert.deepEqual(L.routineFixed(rt, null, '2026-12-16', mine), rt.templates[0].items); // Wednesday: not in his template
  // an own day: plan.items is the whole day, custom items carry name, icon and length
  const own = { own: true, items: [{ a: 'wake', start: '08:00' }, { custom: { name: 'Лего', icon: '🧱' }, dur: 45, start: '10:00' }] };
  const od = L.routineDay(rt, prefs, own, '2026-12-14', mine);
  assert.deepEqual(od.map(i => i.act.name), ['Підйом', 'Лего']);
  assert.equal(od[1].to - od[1].from, 45); assert.ok(od.every(i => !i.fixed));
  assert.deepEqual(L.routineOwn(od), own.items);
  console.log('routine ok');
}
{
  const L = await import('./logic.js');
  const fin = JSON.parse(readFileSync('finance.json', 'utf8'));
  const pc = L.jarPcts(fin, null);
  assert.deepEqual(pc, { save: 50, spend: 40, share: 10 });
  assert.deepEqual(L.splitIn(40, pc), { save: 20, spend: 16, share: 4 });
  assert.deepEqual(L.splitIn(33, pc), { save: 17, spend: 13, share: 3 }); // 16.5/13.2/3.3 -> leftover 1 to save
  assert.deepEqual(L.splitIn(7, L.jarPcts(fin, { save: 0, spend: 70, share: 30 })), { save: 1, spend: 4, share: 2 }); // leftover goes to save even at 0%
  const w = [
    { type: 'in', amount: 40, day: '2026-12-01', at: '1' },
    { type: 'in', amount: 100, split: { save: 100, spend: 0, share: 0 }, day: '2026-12-08', at: '2' },
    { type: 'out', jar: 'spend', amount: 10, day: '2026-12-09', at: '3' },
    { type: 'move', jar: 'share', to: 'save', amount: 50, day: '2026-12-10', at: '4' }, // only 4 there
    { type: 'out', jar: 'spend', amount: 99, day: '2026-12-11', at: '5' }, // only 6 left
  ];
  assert.deepEqual(L.jarBalances(fin, w, null), { save: 124, spend: 0, share: 0 });
  assert.deepEqual(L.jarBalances(fin, w.slice(0, 4), null), { save: 124, spend: 6, share: 0 });
  // forecast: 120 saved in last 4 weeks -> 30/week; 300 left -> 10 weeks
  assert.equal(L.jarWeeks(fin, w, null, 124, 424, '2026-12-14'), 10);
  assert.equal(L.jarWeeks(fin, w, null, 124, 100, '2026-12-14'), 0);
  assert.equal(L.jarWeeks(fin, w, null, 124, 424, '2027-03-01'), null); // nothing in 4 weeks
  // fix: a ± correction, never below zero; move works both ways
  const w2 = [{ type: 'in', amount: 100, day: '2026-12-01', at: '1' }, { type: 'fix', jar: 'spend', amount: -15, day: '2026-12-02', at: '2' },
    { type: 'fix', jar: 'share', amount: 7, day: '2026-12-02', at: '3' }, { type: 'move', jar: 'save', to: 'spend', amount: 5, day: '2026-12-03', at: '4' },
    { type: 'fix', jar: 'share', amount: -999, day: '2026-12-04', at: '5' }];
  assert.deepEqual(L.jarBalances(fin, w2, null), { save: 45, spend: 30, share: 0 });
  // Mark edits only his own records, 7 days back
  assert.ok(L.walletKidCan({ by: 'kid', day: '2026-12-07' }, '2026-12-14') && !L.walletKidCan({ by: 'kid', day: '2026-12-06' }, '2026-12-14'));
  assert.ok(!L.walletKidCan({ by: 'parent', day: '2026-12-14' }, '2026-12-14') && !L.walletKidCan({ by: 'uid123', day: '2026-12-14' }, '2026-12-14'));
  console.log('finance ok');
}
{
  const L = await import('./logic.js');
  const rc = JSON.parse(readFileSync('reading.json', 'utf8'));
  const rd = [{ bookId: 'a', day: '2026-12-10' }, { bookId: 'b', day: '2026-12-10' }, { bookId: 'a', day: '2026-12-11' }, { bookId: 'a', day: '2026-12-20' }];
  const R = L.readingState({}, rd, rc, '2026-12-14');
  assert.equal(R.xp, 2 * 5); // old records without minutes: 5 XP a day, same day twice counts once, future day not at all
  assert.equal(R.branch, 'rozum');
  assert.ok(!R.readToday && L.readingState({}, rd, rc, '2026-12-11').readToday);
  const books = n => Object.fromEntries([...Array(n)].map((_, i) => [i, { status: 'done' }]).concat([['r', { status: 'reading' }]]));
  assert.deepEqual(L.readingState(books(0), [], rc, '2026-12-14').trophies, { books_1: false, books_5: false, books_10: false });
  assert.deepEqual(L.readingState(books(5), [], rc, '2026-12-14').trophies, { books_1: true, books_5: true, books_10: false });
  const base = { habits: {}, log: {}, today: '2026-12-14' };
  const c0 = L.compute(base), c1 = L.compute({ ...base, books: books(1), reading: rd, readingCfg: rc });
  assert.equal(c1.xp.rozum - c0.xp.rozum, 10);
  // minutes: 5 XP per 10 min, max 20 a day, only after a retell (≥ 40 chars, within 3 days)
  const st = rc.settings, story = 'Їжачок пішов у ліс і знайшов там велике червоне яблуко.';
  const mr = [{ bookId: 'a', day: '2026-12-10', minutes: 25 }, { bookId: 'a', day: '2026-12-11', minutes: 60 }, { bookId: 'b', day: '2026-12-13', minutes: 30 }];
  const noTalk = L.readingState({}, mr, rc, '2026-12-13');
  assert.equal(noTalk.xp, 0); assert.deepEqual(noTalk.pending, { a: 30, b: 15 }); assert.equal(noTalk.minutes, 115);
  const talk = [{ bookId: 'a', day: '2026-12-12', q: story }, { bookId: 'b', day: '2026-12-13', q: 'коротко' }];
  const told = L.readingState({}, mr, rc, '2026-12-13', talk);
  assert.equal(told.xp, 10 + st.maxXpPerDay); assert.deepEqual(told.pending, { b: 15 }); assert.equal(told.retellDays, 1);
  assert.equal(L.readingState({}, mr, rc, '2026-12-20', talk).xp, 30); // b's window is over, a's XP stays
  assert.deepEqual(L.readingState({}, mr, rc, '2026-12-20', talk).pending, {});
  assert.equal(L.readingState({}, mr, rc, '2026-12-14', [{ bookId: 'a', day: '2026-12-15', q: story }]).xp, 0); // a future chat does not count yet
  assert.ok(c1.trophies.includes('books_1') && !c1.trophies.includes('books_5'));
  assert.equal(c1.coins - c0.coins, 20); // one trophy = 20 coins, reading days give no coins
  assert.equal(L.clipTitle('  ' + 'я'.repeat(100)).length, 80);
  assert.equal(L.clipTitle(' Пес Мані '), 'Пес Мані');
  console.log('reading ok');
}
{
  const L = await import('./logic.js');
  const msgs = [...Array(9)].map((_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i, extra: 1 }));
  assert.deepEqual(L.chatTrim(msgs).map(m => m.content), ['m3', 'm4', 'm5', 'm6', 'm7', 'm8']);
  const body = L.chatBody('Матвій', msgs);
  assert.equal(body.advisor, 'Матвій');
  assert.equal(body.messages.length, 6);
  assert.deepEqual(body.messages[5], { role: 'user', content: 'm8' }); // no extra fields leave the page
  assert.deepEqual(Object.keys(L.chatRecord('2026-12-19', 'Давид', 'q', 'a', 't')), ['day', 'advisor', 'q', 'a', 'at']);
  const r = L.chatRecord('2026-12-19', 'Давид', 'я'.repeat(700), 'б'.repeat(900), 't');
  assert.ok(r.q.length === 600 && r.a.length === 900);
  assert.equal(L.chatRecord('d', 'Давид', 'q', 'б'.repeat(2000), 't').a.length, 1500);
  assert.match(L.chatError(429), /завтра/);
  assert.match(L.chatError(401), /недоступний/) && assert.match(L.chatError(500), /недоступний/);
  assert.equal(L.joinSpeech('Чому', ' небо ', '', 'синє'), 'Чому небо синє');
  assert.equal(L.joinSpeech('а'.repeat(290), 'б'.repeat(20)).length, 300);
  assert.equal(L.speakable('**Гарне** питання! 🚀🇺🇦 #1 _так_ 👍🏽 ❤️'), 'Гарне питання! 1 так');
  assert.deepEqual(L.sentences('Привіт, капітане! Як думаєш… чому? Так.  5.5 км'), ['Привіт, капітане!', 'Як думаєш…', 'чому?', 'Так.', '5.5 км']);
  assert.deepEqual(L.sentences('🚀'), []);
  console.log('chat ok');
}
{
  const L = await import('./logic.js');
  const def = JSON.parse(readFileSync('defense.json', 'utf8'));
  const a = L.weekFoe(def, '2026-W51'), b = L.weekFoe(def, '2026-W51');
  assert.deepEqual([a.enemy.id, a.layout.id, a.style.id], [b.enemy.id, b.layout.id, b.style.id]); // same all week
  const weeks = [...Array(60)].map((_, i) => L.weekFoe(def, `2026-W${String(i + 1).padStart(2, '0')}`));
  assert.equal(new Set(weeks.map(w => w.layout.id)).size, def.layouts.length); // every layout turns up over a year
  assert.equal(new Set(weeks.map(w => w.style.id)).size, def.styles.length);
  // enemy.layouts / styles as a list narrows the choice; practice pick wins
  const narrow = { ...def, enemies: [{ ...def.enemies[0], layouts: ['fortress'], styles: ['guard', 'trick'] }] };
  assert.ok(weeks.every((_, i) => { const f = L.weekFoe(narrow, 'W' + i); return f.layout.id === 'fortress' && ['guard', 'trick'].includes(f.style.id); }));
  assert.equal(L.weekFoe(def, '2026-W51', { layout: 'swarm', style: 'rush' }).layout.id, 'swarm');
  // Mark's rows: hero 1-2, infantry 2-3, others 1-3
  assert.ok(L.placeOk('K', 8) && !L.placeOk('K', 16) && !L.placeOk('P', 0) && L.placeOk('P', 16) && L.placeOk('R', 16) && !L.placeOk('R', 24));
  // repairs: the same battle/item twice is charged once
  const rp = { battleId: '2026-W50', itemId: 'tank', cost: 12, day: '2026-12-15', at: 'x' };
  assert.equal(L.defenseState([{ id: '2026-W50', result: 'win', enemyLevel: 1, lost: ['tank'] }], [rp, { ...rp, at: 'y' }], def, '2026-12-19').repairSpent, 12);
  console.log('variety ok');
}
// ---------- Pauses, retired habits, long-goal trophies, LEGO ----------
{
  const L = await import('./logic.js');
  const all = [1, 2, 3, 4, 5, 6, 7], wd = [1, 2, 3, 4, 5];
  const habits = { morning: { branch: 'sila', xp: 15, days: all }, school: { branch: 'rozum', xp: 10, days: wd }, homework: { branch: 'rozum', xp: 10, days: wd },
    electronics: { branch: 'inzh', xp: 100, days: all, weekly: true, needsParent: true } };
  const brk = { breaks: [{ from: '2026-12-21', to: '2026-12-25', habits: ['school', 'homework'] }, { from: '2026-12-27', to: '2026-12-27', habits: 'all' }] };
  assert.ok(L.onBreak(brk, 'school', '2026-12-21') && !L.onBreak(brk, 'morning', '2026-12-21') && L.onBreak(brk, 'morning', '2026-12-27'));
  assert.ok(L.onBreak({ vacation: ['2026-12-01'] }, 'morning', '2026-12-01')); // the old list pauses everything
  // Mon 21 – Sun 27: school/homework paused all week, morning done except the paused Sunday -> perfect week, streak not broken
  const log = {}; for (let i = 0; i < 6; i++) log[L.addDays('2026-12-21', i)] = { morning: {} };
  const c = L.compute({ habits, log, kid: { startDate: '2026-12-21', settings: brk }, today: '2026-12-28' });
  assert.equal(c.perfectWeeks, 1); assert.equal(c.streaks.morning.cur, 6); assert.ok(c.streaks.morning.shield, 'shield not spent');
  assert.ok(!c.todayHabits.some(h => h.id === 'electronics')); assert.ok(!('electronics' in c.streaks));
  const plain = L.compute({ habits, log, kid: { startDate: '2026-12-21' }, today: '2026-12-28' });
  assert.equal(plain.perfectWeeks, 0); // without the pause school days count as missed
  // old electronics ticks keep their ⚙️ XP
  assert.equal(L.compute({ habits, log: { '2026-12-01': { electronics: { confirmedBy: 'p' } } }, kid: { startDate: '2026-12-01' }, today: '2026-12-02' }).xp.inzh, 100);

  // trophies.json: metric ≥ n, coins from the file
  const tc = JSON.parse(readFileSync('trophies.json', 'utf8')), cat = JSON.parse(readFileSync('catalog.json', 'utf8'));
  const base = { habits, log: {}, kid: { startDate: '2026-12-01' }, today: '2026-12-10', trophiesCfg: tc, catalog: cat };
  const t0 = L.compute(base);
  assert.ok(!t0.trophies.includes('ask_10')); assert.equal(t0.metrics.advisor_questions, 0);
  assert.equal(t0.metrics.battles_clean_won, undefined); // no game log yet: the metric is skipped, never won
  const chats = [...Array(10)].map((_, i) => ({ day: '2026-12-05', q: 'q' + i }));
  const t1 = L.compute({ ...base, chats });
  assert.ok(t1.trophies.includes('ask_10') && !t1.trophies.includes('ask_50'));
  assert.equal(t1.coins - t0.coins, tc.trophies.find(t => t.id === 'ask_10').coins);
  const inv = Object.fromEntries(cat.items.filter(i => i.yard).slice(0, 5).map(i => [i.id, {}]));
  const t2 = L.compute({ ...base, inventory: inv, plans: Object.fromEntries([...Array(7)].map((_, i) => ['d' + i, { items: [{}] }])) });
  assert.equal(t2.metrics.vehicles_owned, 5); assert.ok(t2.trophies.includes('veh_5') && t2.trophies.includes('plan_7'));
  for (const t of tc.trophies) assert.ok(t.metric in t0.metrics || t.metric === 'battles_clean_won', 'known metric ' + t.metric);

  // LEGO: ⚙️ once per confirmed task, free build once a week, next level after 3
  const lg = JSON.parse(readFileSync('lego.json', 'utf8')), l1 = lg.tasks.filter(t => t.level === 1);
  const b = (taskId, day, ok = true) => ({ taskId, day, ...(ok ? { confirmedBy: 'p' } : {}) });
  const builds = [b(l1[0].id, '2026-12-14'), b(l1[0].id, '2026-12-15'), b(l1[1].id, '2026-12-15', false), b('free', '2026-12-14'), b('free', '2026-12-16'), b('free', '2026-12-22')];
  let ls = L.legoState(builds, lg);
  assert.equal(ls.xp, l1[0].xp + 2 * lg.settings.freeBuild.xp); assert.deepEqual([...ls.open], [1]); assert.equal(ls.passed, 0);
  ls = L.legoState(l1.slice(0, 3).map(t => b(t.id, '2026-12-14')), lg);
  assert.deepEqual([...ls.open], [1, 2]); assert.equal(ls.passed, 1); assert.equal(ls.done.size, 3);
  const tl = L.compute({ ...base, builds: l1.slice(0, 1).map(t => b(t.id, '2026-12-05')), legoCfg: lg });
  assert.equal(tl.xp.inzh, l1[0].xp); assert.ok(tl.trophies.includes('lego_1'));

  // chat: book mode in the request and the record
  assert.equal(L.chatBody('Матвій', [], 'Пес Мані').book, 'Пес Мані'); assert.ok(!('book' in L.chatBody('Матвій', [])));
  assert.equal(L.chatRecord('d', 'Давид', 'q', 'a', 't', 'bk1').bookId, 'bk1'); assert.ok(!('bookId' in L.chatRecord('d', 'Давид', 'q', 'a', 't')));
  console.log('batch3 ok');
}

// ---------- One schedule: habits are routine items; coins for planning ahead ----------
{
  const L = await import('./logic.js');
  const rt = JSON.parse(readFileSync('./routine.json', 'utf8'));
  const all = [1, 2, 3, 4, 5, 6, 7], wd = [1, 2, 3, 4, 5];
  const habits = { morning: { title: 'Зарядка', icon: '☀️', branch: 'sila', xp: 10, days: all }, school: { title: 'Школа', icon: '🏫', branch: 'rozum', xp: 10, days: wd },
    read: { title: 'Читання', icon: '📖', branch: 'rozum', xp: 5, days: all, slot: { start: '19:00', dur: 20 } }, electronics: { title: 'Ел', days: all, slot: { start: '12:00' } } };
  const mon = '2026-12-14', sat = '2026-12-19';
  // a habit item appears in its slot: built-ins from the template, others from their own slot; charge/school shown once
  const d = L.routineDay(rt, null, null, mon, null, habits);
  const hab = id => d.filter(i => i.habit === id);
  assert.equal(hab('morning').length, 1); assert.equal(hab('morning')[0].start, '07:10'); assert.equal(hab('morning')[0].to - hab('morning')[0].from, 15);
  assert.equal(hab('school')[0].start, '08:30'); assert.equal(hab('read')[0].start, '19:00'); assert.equal(hab('read')[0].act.dur, 20);
  assert.ok(!d.some(i => i.a === 'charge' || i.a === 'school') && !hab('electronics').length);
  assert.equal(L.routineDay(rt, null, null, sat, null, habits).find(i => i.habit === 'morning').start, '08:40'); // weekend template time
  assert.ok(!L.routineDay(rt, null, null, sat, null, habits).some(i => i.habit === 'school')); // not its day
  // a pause removes it
  const br = { breaks: [{ from: mon, to: mon, habits: ['morning'] }] };
  assert.ok(!L.routineDay(rt, null, null, mon, null, habits, br).some(i => i.habit === 'morning' || i.a === 'charge'));
  // Mark moves it for one day; an old own plan with {a:'charge'} still shows it once, at his time
  assert.equal(L.routineDay(rt, null, { items: [{ habit: 'morning', start: '07:40' }] }, mon, null, habits).find(i => i.habit === 'morning').start, '07:40');
  const old = L.routineDay(rt, null, { own: true, items: [{ a: 'charge', start: '07:30' }, { a: 'wake', start: '07:00' }] }, mon, null, habits);
  assert.deepEqual(old.filter(i => i.habit === 'morning').map(i => i.start), ['07:30']);
  assert.deepEqual(L.routineOwn(old.filter(i => i.habit)), [{ habit: 'morning', start: '07:30' }, { habit: 'school', start: '08:30' }, { habit: 'read', start: '19:00' }]);
  // a tick from the routine is the same log record: XP once, plan items add nothing
  const log = { [mon]: { morning: { at: 1 } } };
  const c0 = L.compute({ habits, log, kid: { startDate: mon }, today: mon });
  const c1 = L.compute({ habits, log, kid: { startDate: mon }, today: mon, plans: { [mon]: { own: true, items: [{ habit: 'morning', start: '07:10' }] } }, routineCfg: rt });
  assert.equal(c0.xp.sila, 10); assert.equal(c1.xp.sila, 10); assert.equal(c1.coins, c0.coins);
  // planning coins
  const two = [{ a: 'outdoor', start: '10:00' }, { custom: { name: 'Лего', icon: '🧱' }, dur: 45, start: '15:00' }];
  const coins = plans => L.compute({ habits: {}, log: {}, today: '2026-12-31', plans, routineCfg: rt }).earnedBy.plan;
  assert.equal(coins({ '2026-12-15': { items: two, plannedAt: '2026-12-14T20:00' } }), 2); // the evening before
  assert.equal(coins({ '2026-12-15': { items: two, plannedAt: '2026-12-15T08:59' } }), 2); // same morning before 09:00
  assert.equal(coins({ '2026-12-15': { items: two, plannedAt: '2026-12-15T09:30' } }), 0); // same day after 09:00
  assert.equal(coins({ '2026-12-15': { items: two } }), 0); // no server time
  assert.equal(coins({ '2026-12-15': { items: [two[0], two[0]], plannedAt: '2026-12-14T20:00' } }), 0); // 2 identical = 1 item
  assert.equal(coins({ '2026-12-15': { own: true, items: [{ habit: 'morning', start: '07:10' }, { a: 'charge', start: '07:10' }, ...rt.templates[0].items], plannedAt: '2026-12-14T20:00' } }), 0); // only automatic/template items
  // the 8th planned day in one week earns nothing: a week has 7 days, so with the cap at 7 the 8th day is next week's; a lower cap cuts the rest
  const nine = Object.fromEntries([...Array(8)].map((_, i) => [L.addDays('2026-12-14', i), { items: two, plannedAt: '2026-12-13T20:00' }])); // Mon..next Mon
  assert.equal(coins(nine), 16); // 7 this week + next Monday
  assert.deepEqual(L.planCoinDays(nine, { ...rt, settings: { ...rt.settings, planMaxDaysPerWeek: 5 } }).length, 6); // 5 + next Monday
  const w = L.weeklyEarnings({ habits: {}, log: {}, today: '2026-12-15', plans: { '2026-12-15': { items: two, plannedAt: '2026-12-14T20:00' } }, routineCfg: rt });
  assert.equal(w[0].by.plan, 2);
  // sticky reward: ownMax keeps the most own items ever, so removing them later never takes the coins back
  const save = (prev, items) => ({ ...prev, items, ownMax: Math.max(prev?.ownMax || 0, L.planOwnCount(rt, null, null, '2026-12-15', items)) });
  let p = save({ plannedAt: '2026-12-14T20:00' }, two);
  assert.equal(p.ownMax, 2); assert.equal(coins({ '2026-12-15': p }), 2); // added 2 own items → 2
  p = save(p, []); assert.equal(p.ownMax, 2); assert.equal(coins({ '2026-12-15': p }), 2); // removed both → still 2
  p = save(p, two); assert.equal(coins({ '2026-12-15': p }), 2); // added again next morning → no second payout for the same day
  assert.equal(coins({ '2026-12-15': { items: [], ownMax: 2, plannedAt: '2026-12-15T10:00' } }), 0); // ownMax doesn't skip the time rule
  console.log('schedule ok');
}

// ---------- Retell = a dictated note (retells), chat optional ----------
{
  const L = await import('./logic.js');
  const cfg = JSON.parse(readFileSync('./reading.json', 'utf8'));
  const long = 'Кіт пішов у ліс і знайшов там друга їжака, вони разом шукали гриби.', reading = [{ bookId: 'b1', day: '2026-12-18', minutes: 20 }];
  const xp = cfg.settings.xpPer10Min * 2;
  const st = (retells, chats = [], today = '2026-12-19') => L.readingState({}, reading, cfg, today, chats, retells);
  assert.equal(st([{ bookId: 'b1', day: '2026-12-19', text: long }]).xp, xp); // XP from a note in retells
  assert.equal(st([], [{ bookId: 'b1', day: '2026-12-18', q: long, a: '?' }]).xp, xp); // from an old book-mode chat
  const none = st([]); assert.equal(none.xp, 0); assert.equal(none.pending.b1, xp); // no retell = waiting
  assert.equal(st([{ bookId: 'b1', day: '2026-12-19', text: 'Кіт пішов у ліс.' }]).xp, 0); // under 40 characters doesn't count
  assert.equal(st([{ bookId: 'b2', day: '2026-12-19', text: long }]).xp, 0); // another book
  assert.equal(st([{ bookId: 'b1', day: '2026-12-22', text: long }], [], '2026-12-22').xp, 0); // after the 3-day window
  // retells_total = days with a retell in retells or chat
  const c = L.compute({ habits: {}, log: {}, today: '2026-12-19', reading, readingCfg: cfg, retells: [{ bookId: 'b1', day: '2026-12-19', text: long }], chats: [{ bookId: 'b1', day: '2026-12-18', q: long, a: '' }] });
  assert.equal(c.metrics.retells_total, 2);
  assert.equal(L.joinSpeechMax(1500, 'а'.repeat(1000), 'б'.repeat(1000)).length, 1500);
  console.log('retell ok');
}

// ---------- Advisor notices growth ----------
{
  const L = await import('./logic.js');
  const all = [1, 2, 3, 4, 5, 6, 7], today = '2026-12-19';
  const habits = { morning: { branch: 'sila', xp: 15, days: all }, hw: { branch: 'inzh', xp: 20, days: all } };
  const log = Object.fromEntries([...Array(10)].map((_, i) => [L.addDays(today, -i), { morning: { at: 1 }, hw: { at: 1 } }]));
  log['2026-11-01'] = { morning: { at: 1 } }; // older than 14 days: not in «з 14»
  const books = { a: { status: 'done', doneDay: '2026-12-10' }, b: { status: 'done', doneDay: '2026-10-01' }, c: { status: 'reading' } };
  const builds = [{ taskId: 't1', day: '2026-12-12', confirmedBy: 'p' }, { taskId: 't2', day: '2026-12-13' }];
  const g = L.growthFacts({ habits, log, kid: { startDate: '2026-11-01' }, books, builds, reading: [{ bookId: 'a', day: '2026-12-15', minutes: 30 }] }, today);
  assert.ok(g.includes('зарядка 10 днів з 14') && g.includes('прочитав 1 книжку') && g.includes('збудував 1 модель LEGO') && g.includes('читав 30 хвилин'), g);
  assert.ok(g.split('; ').length <= 5 && g.length <= 300);
  assert.equal(L.growthFacts({ habits, log: {}, kid: { startDate: today } }, today), ''); // nothing yet = ''
  assert.equal(L.growthFacts({ habits: {}, log: {} }, today), '');
  const word = /(^|[^а-яіїєґ'])(не|давно|пропущ\S*|пропустив)([^а-яіїєґ']|$)/i;
  assert.ok(!word.test(g), g);
  // long values still fit in 300
  const big = L.growthFacts({ habits, log, kid: { startDate: '2026-11-01' }, books, builds, reading: [{ day: today, minutes: 123456789 }] }, today);
  assert.ok(big.length <= 300);
  console.log('growth ok');
}

// ---------- Coins for done routine items (instead of planning coins) ----------
{
  const L = await import('./logic.js');
  const rt = JSON.parse(readFileSync('./routine.json', 'utf8'));
  const D = '2026-12-22', dur = rt.activities.find(a => a.id === 'outdoor').dur, end = L.fromMin(L.toMin('10:00') + dur);
  const out = { a: 'outdoor', start: '10:00' }, lego = { custom: { name: 'Лего', icon: '🧱' }, dur: 45, start: '15:00' };
  const id = L.itemId, plan = (items, done, added = '2026-12-21T20:00') => ({ items, plannedAt: '2026-12-21T20:00',
    addedAt: Object.fromEntries(items.map(i => [id(i), added])), done: Object.fromEntries(Object.entries(done).map(([k, v]) => [k, v])) });
  const coins = (plans, today = '2026-12-31') => L.compute({ habits: {}, log: {}, today, plans, routineCfg: rt }).earnedBy.plan;
  // a ticked own item = 1 coin
  assert.equal(coins({ [D]: plan([out, lego], { [id(out)]: `${D}T${end}:30` }) }), 1);
  assert.equal(coins({ [D]: plan([out, lego], { [id(out)]: `${D}T${end}:30`, [id(lego)]: `${D}T15:50` }) }), 2);
  // ticked before the end of the slot = 0; the lock opens at the end, on that day only
  assert.equal(coins({ [D]: plan([out], { [id(out)]: `${D}T10:05` }) }), 0);
  assert.ok(!L.rtTickOpen(rt, D, out, new Date(`${D}T10:05`)) && L.rtTickOpen(rt, D, out, new Date(`${D}T${end}`)));
  assert.ok(!L.rtTickOpen(rt, D, out, new Date('2026-12-23T12:00'))); // next day: no ticking yesterday
  assert.equal(coins({ [D]: plan([out], { [id(out)]: `2026-12-23T09:00` }) }), 0);
  // added after the start of its slot = 0
  assert.equal(coins({ [D]: plan([out], { [id(out)]: `${D}T${end}:30` }, `${D}T10:01`) }), 0);
  // no more than 5 a day
  const many = [...Array(7)].map((_, k) => ({ custom: { name: 'Справа ' + k, icon: '⭐' }, dur: 30, start: L.fromMin(L.toMin('11:00') + k * 30) }));
  assert.equal(coins({ [D]: plan(many, Object.fromEntries(many.map(i => [id(i), `${D}T20:00`]))) }), 5);
  // habit items and template copies don't pay here (habits pay on «Сьогодні»)
  const hab = { habit: 'morning', start: '07:10' }, tpl = rt.templates[0].items[0];
  assert.equal(coins({ [D]: plan([hab, tpl], { [id(hab)]: `${D}T09:00`, [id(tpl)]: `${D}T21:00` }) }), 0);
  // old planning days (saved ≤ 20.12) keep their 2 coins; later saves earn nothing for planning
  const two = [out, lego];
  assert.equal(coins({ '2026-12-20': { items: two, plannedAt: '2026-12-19T20:00' } }), 2);
  assert.equal(coins({ '2026-12-23': { items: two, plannedAt: '2026-12-21T20:00' } }), 0);
  // the balance never goes down on the same data: old plan coins stay, ticks only add
  const old = { '2026-12-15': { items: two, plannedAt: '2026-12-14T20:00', ownMax: 2 }, '2026-12-16': { items: [], plannedAt: '2026-12-15T07:00', ownMax: 2 } };
  const before = coins(old);
  assert.equal(before, 4);
  assert.ok(coins({ ...old, [D]: plan(two, { [id(out)]: `${D}T${end}:30` }) }) >= before);
  console.log('done coins ok');
}
{
  const L = await import('./logic.js');
  const rt = JSON.parse(readFileSync('./routine.json', 'utf8')), D = '2026-12-20', out = { a: 'outdoor', start: '11:00' };
  // a plan saved before addedAt existed: its first save counts as the time the item was added
  const p = { items: [out], plannedAt: '2026-12-19T20:00', done: { [L.itemId(out)]: `${D}T13:00` } };
  assert.equal(L.doneItems(rt, null, null, D, p).length, 1);
  assert.equal(L.doneItems(rt, null, null, D, { ...p, addedAt: {} }).length, 1); // a key the app never stamped = there from the first save
  assert.equal(L.doneItems(rt, null, null, D, { ...p, addedAt: { [L.itemId(out)]: `${D}T11:30` } }).length, 0); // stamped after its start
  console.log('done legacy ok');
}

// ---------- Book covers ----------
{
  const L = await import('./logic.js');
  const cfg = JSON.parse(readFileSync('./reading.json', 'utf8')), cols = cfg.spineColors;
  // colour: Mark's pick, else the same colour for the same id, always one of spineColors
  assert.equal(L.bookColor({ color: '#3498db' }, 'x', cols), '#3498db');
  assert.equal(L.bookColor({}, 'abc', cols), L.bookColor({ color: 'red; x' }, 'abc', cols)); // a bad value falls back to the hash
  assert.ok(cols.includes(L.bookColor({}, 'abc', cols)));
  assert.ok(new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map(id => L.bookColor({}, id, cols))).size > 2); // not all the same
  const h = L.spineHeight('abc'); assert.ok(h >= 170 && h < 220 && h === L.spineHeight('abc'));
  // face: photo first, then url, then emoji
  assert.deepEqual(L.bookFace({ photoId: 'p1', cover: '🦖' }), { photo: 'p1' });
  assert.deepEqual(L.bookFace({ cover: 'https://x/y.jpg' }), { url: 'https://x/y.jpg' });
  assert.deepEqual(L.bookFace({ cover: '🦖' }), { emoji: '🦖' });
  assert.deepEqual(L.bookFace({}), { emoji: '📘' });
  // PNG covers: 'art:<id>' parsed, the photo still wins, the art's emoji stands in while the PNG is missing
  assert.equal(L.artOf('art:book_dino'), 'book_dino'); assert.equal(L.artOf('🦖'), null); assert.equal(L.artOf('art:../x'), null); assert.equal(L.artOf('art:'), null);
  assert.deepEqual(L.bookFace({ cover: 'art:book_dino' }, cfg.coverArt), { art: 'book_dino', emoji: '🦖' });
  assert.deepEqual(L.bookFace({ cover: 'art:book_dino', photoId: 'p1' }, cfg.coverArt), { photo: 'p1' });
  assert.deepEqual(L.bookFace({ cover: 'art:nope' }, cfg.coverArt), { art: 'nope', emoji: '📘' });
  assert.deepEqual(L.spineFace({ cover: 'art:book_dino', photoId: 'p1' }, cfg.coverArt), { art: 'book_dino', emoji: '🦖' }); // the spine keeps the PNG
  assert.ok(cfg.coverArt.every(a => L.artOf('art:' + a.id) === a.id && ('art:' + a.id).length <= 40));
  // photo ref
  assert.equal(L.bookRef('b1'), 'book:b1');
  assert.deepEqual(L.refOf(L.bookRef('b1')), { kind: 'book', key: 'b1' });
  assert.deepEqual(L.refOf('free'), { kind: 'free', key: '' });
  assert.ok(L.bookRef('x'.repeat(40)).length <= 60); // fits the photos rule
  console.log('covers ok');
}
