// Pure game logic: everything is computed from log + spend (SPEC §9). No Firebase here.
export const LEVELS = [0, 30, 80, 150, 250, 400, 600, 850, 1150, 1500];
export const BRANCH_BUILDING = { sila: 'barracks', rozum: 'academy', inzh: 'workshop' };
export const COINS = { mission: 10, streak7: 30, trophy: 20 };
export const COINS_PER_DAY = 35; // ~250/week, for "days left" hints
export const DREAM_STARS = { small: 1, medium: 3, big: 6, legend: 12 };

export const levelOf = xp => LEVELS.filter(t => xp >= t).length;
export const nextLevelXp = xp => LEVELS.find(t => t > xp) ?? null;

const pad = n => String(n).padStart(2, '0');
export const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c;
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
export const weekday = s => new Date(s + 'T12:00').getDay() || 7; // 1 = Mon … 7 = Sun
export const weekStart = s => addDays(s, 1 - weekday(s));

export const counted = (e, h) => !!e && (!h.needsParent || !!e.confirmedBy);
// Pauses: settings.breaks = [{ from, to, habits: [ids] | 'all' }]; the old settings.vacation days pause everything.
export const onBreak = (settings, hid, s) => (settings?.vacation || []).includes(s)
  || (settings?.breaks || []).some(b => b.from <= s && s <= b.to && (b.habits === 'all' || (b.habits || []).includes(hid)));
// Habits taken out of the game: old ticks keep their XP, but they are no longer asked for (the weekly electronics mission → Lab).
export const RETIRED_HABITS = ['electronics'];

export const TROPHIES = [
  { id: 'first',    icon: '👣', name: 'Перший крок' },
  { id: 'morning7', icon: '🌅', name: 'Ранковий воїн' },
  { id: 'iron',     icon: '🦾', name: 'Залізний' },
  { id: 'scholar',  icon: '🎓', name: 'Відмінник тижня' },
  { id: 'engineer', icon: '🔧', name: 'Юний інженер' },
  { id: 'builder',  icon: '🏗️', name: 'Будівельник' },
  { id: 'commander',icon: '🎖️', name: 'Командир' },
  { id: 'hundred',  icon: '💯', name: 'Сотня' },
  { id: 'perfect',  icon: '🌟', name: 'Ідеальний тиждень' },
  { id: 'legend',   icon: '👑', name: 'Легенда' },
  { id: 'bankFirst', icon: '🐷', name: 'Перший вклад' },
  { id: 'bankInterest', icon: '💰', name: 'Перші відсотки' },
  { id: 'bankPatient', icon: '⏳', name: 'Терплячий' },
  { id: 'bankBanker', icon: '🏦', name: 'Банкір' },
];

// habits: {id: habit}, log: {date: {habitId: entry}}, spend: [{price}], kid: {startDate, settings, starGifts}
export function compute({ habits, log, spend = [], kid = {}, today = ymd(), math = [], mathCfg = null, cards = {}, english = [], englishCfg = null, bank = [], bankCfg = null, trips = [], tripsCfg = null, inventory = {}, battles = [], repairs = [], defenseCfg = null, lab = {}, labCfg = null, books = {}, reading = [], readingCfg = null,
  chats = [], retells = [], plans = {}, builds = [], legoCfg = null, trophiesCfg = null, catalog = null, routineCfg = null, rtPrefs = null, myRoutine = null }) {
  const start = kid.startDate || today;
  const list = Object.entries(habits).map(([id, h]) => ({ id, ...h })).filter(h => !RETIRED_HABITS.includes(h.id));
  const daily = list.filter(h => h.active !== false && !h.weekly);
  const weekly = list.filter(h => h.active !== false && h.weekly);
  const isActive = (h, s) => s >= start && !onBreak(kid.settings, h.id, s) && (h.days || []).includes(weekday(s));
  const done = (h, s) => counted(log[s]?.[h.id], h);

  // XP and mission count
  const xp = { sila: 0, rozum: 0, inzh: 0 };
  let total = 0, inzhDone = 0;
  for (const entries of Object.values(log)) for (const [hid, e] of Object.entries(entries || {})) {
    const h = habits[hid];
    if (!h || !counted(e, h)) continue;
    xp[h.branch] = (xp[h.branch] || 0) + (h.xp || 0);
    total++;
    if (h.branch === 'inzh') inzhDone++;
  }

  // Math training adds Academy XP and coins, computed from kids/{kidId}/math records
  const mathS = mathCfg ? mathState(math, mathCfg, today) : null;
  if (mathS) xp[mathCfg.session.branch] = (xp[mathCfg.session.branch] || 0) + mathS.xp;
  const engS = englishCfg ? englishState(cards, english, englishCfg, today) : null;
  if (engS) xp[englishCfg.settings.branch] = (xp[englishCfg.settings.branch] || 0) + engS.xp;
  // Lab gears (⚙️) are Engineer XP, like math XP goes to the Academy
  const labS = labCfg ? labState(lab, labCfg) : null;
  if (labS) xp.inzh = (xp.inzh || 0) + labS.gears;
  const readS = readingCfg ? readingState(books, reading, readingCfg, today, chats, retells) : null;
  if (readS) xp[readS.branch] = (xp[readS.branch] || 0) + readS.xp;
  const legoS = legoCfg ? legoState(builds, legoCfg) : null;
  if (legoS) xp[legoCfg.settings.branch] = (xp[legoCfg.settings.branch] || 0) + legoS.xp;

  // Streaks with a weekly shield: one missed active day per week does not break the streak
  const streaks = {};
  let streakBonuses = 0;
  for (const h of daily) {
    let cur = 0, best = 0, shieldWeek = null;
    for (let s = start; s <= today; s = addDays(s, 1)) {
      if (!isActive(h, s)) continue;
      if (done(h, s)) { cur++; best = Math.max(best, cur); if (cur % 7 === 0) streakBonuses++; }
      else if (s === today) continue; // today is not over yet
      else if (shieldWeek !== weekStart(s)) shieldWeek = weekStart(s);
      else cur = 0;
    }
    streaks[h.id] = { cur, best, shield: shieldWeek !== weekStart(today) };
  }

  // Week checks: a week counts once every active day of it is in the past/today and done
  const weekOk = (ws, habitsToCheck, withWeekly) => {
    let any = false;
    for (let i = 0; i < 7; i++) {
      const s = addDays(ws, i);
      for (const h of habitsToCheck) if (isActive(h, s)) {
        if (s > today || !done(h, s)) return false;
        any = true;
      }
    }
    if (withWeekly) for (const h of weekly) {
      const days = [...Array(7)].map((_, i) => addDays(ws, i)).filter(s => isActive(h, s));
      if (!days.length) continue;
      if (!days.some(s => s <= today && done(h, s))) return false;
      any = true;
    }
    return any;
  };
  let perfectWeeks = 0, scholarWeeks = 0;
  const rozum = daily.filter(h => h.branch === 'rozum');
  for (let ws = weekStart(start); ws <= today; ws = addDays(ws, 7)) {
    if (weekOk(ws, daily, true)) perfectWeeks++;
    if (rozum.length && weekOk(ws, rozum, false)) scholarWeeks++;
  }

  const lv = {};
  for (const [branch, b] of Object.entries(BRANCH_BUILDING)) lv[b] = levelOf(xp[branch] || 0);
  const lvls = Object.values(lv);
  const sila = daily.filter(h => h.branch === 'sila');
  const bestSila = Math.max(0, ...sila.map(h => streaks[h.id].best));
  const bankS = bankCfg ? bankState(bank, bankCfg, today) : null;
  const prices = Object.fromEntries((catalog?.items || []).map(i => [i.id, i.price]));
  const tripS = tripsCfg ? tripsState(trips, tripsCfg, Object.fromEntries(Object.entries(inventory).map(([id, v]) => [id, v.upgrade || 0])), today, prices) : null;
  const defS = defenseCfg ? defenseState(battles, repairs, defenseCfg, today) : null;
  const trophyOk = {
    first: total > 0, morning7: bestSila >= 7, iron: bestSila >= 30, scholar: scholarWeeks > 0,
    engineer: inzhDone > 0 || !!labS?.done.size, builder: lvls.some(l => l >= 3), commander: lvls.every(l => l >= 3),
    hundred: total >= 100, perfect: perfectWeeks > 0, legend: lvls.some(l => l >= 10),
    ...bankS?.trophies, ...readS?.trophies,
  };
  // Long goals from trophies.json: a trophy is won when its metric reaches n; a metric we can't count is left out (undefined).
  const wins = battles.filter(b => b.result === 'win'), back = trips.filter(t => tripBack(t, today));
  const metrics = {
    checks_total: total, streak_charge: bestSila, perfect_weeks: perfectWeeks, xp_total: Object.values(xp).reduce((a, b) => a + b, 0),
    building_max_level: Math.max(...lvls), building_min_level: Math.min(...lvls),
    techs_done: catalog ? catalog.tech.filter(t => t.academy <= lv.academy).length : undefined,
    vehicles_owned: catalog ? catalog.items.filter(i => i.yard && inventory[i.id]).length : undefined,
    trips_total: back.length, longest_trip_days: Math.max(0, ...back.map(t => t.days)),
    battles_won: wins.length, defense_level_won: Math.max(0, ...wins.map(b => b.enemyLevel || 0)),
    factions_beaten: defenseCfg?.enemies ? new Set(wins.map(b => weekFoe(defenseCfg, b.id).enemy.id)).size : undefined,
    words_known: engS?.learned.length, math_solved: math.filter(m => !m.placement).reduce((a, m) => a + (m.correct || 0), 0),
    lab_done: labS?.done.size, reading_days: readS?.days.size, reading_minutes: readS?.minutes, retells_total: readS?.retellDays,
    plan_days: Object.values(plans).filter(p => p?.items?.length).length, advisor_questions: chats.length,
    lego_done: legoS?.done.size, lego_levels: legoS?.passed,
  };
  for (const t of trophiesCfg?.trophies || []) trophyOk[t.id] = metrics[t.metric] != null && metrics[t.metric] >= t.n;
  const won = allTrophies(readingCfg, trophiesCfg).filter(t => trophyOk[t.id]);
  const trophies = won.map(t => t.id), trophyCoins = won.reduce((a, t) => a + (t.coins ?? COINS.trophy), 0);

  const planCoins = planCoinDays(plans, routineCfg, rtPrefs, myRoutine).length * LEGACY_PLAN_COINS + doneCoins(plans, routineCfg, rtPrefs, myRoutine);
  const earned = planCoins + total * COINS.mission + streakBonuses * COINS.streak7 + trophyCoins + (mathS?.coins || 0) + (engS?.coins || 0) + (tripS?.coins || 0) + (defS?.coins || 0);
  const spent = spend.reduce((a, s) => a + (s.price || 0), 0) + (defS?.repairSpent || 0);
  // Money in the bank is not spendable: deposits leave the balance, closed ones come back with their interest
  const banked = bankS ? bankS.deposited - bankS.returned : 0;

  // Visual-only morale flag: down if the last active morning mission before today was missed, up again once done
  const lastActive = h => { for (let s = addDays(today, -1); s >= start && s >= addDays(today, -31); s = addDays(s, -1)) if (isActive(h, s)) return s; };
  const flagDown = sila.some(h => { const s = lastActive(h); return s && !done(h, s) && !done(h, today); });

  return {
    xp, lv, heroLevel: lvls.reduce((a, b) => a + b, 0), total, streaks,
    perfectWeeks, trophies, coins: earned - spent - banked, earned, spent,
    earnedBy: { habits: total * COINS.mission + streakBonuses * COINS.streak7, math: mathS?.coins || 0, english: engS?.coins || 0,
      bank: bankS?.interest || 0, trips: tripS?.tripCoins || 0, defense: defS?.battleCoins || 0, plan: planCoins,
      trophies: trophyCoins + (tripS ? tripS.coins - tripS.tripCoins : 0) + (defS ? defS.coins - defS.battleCoins : 0) }, flagDown,
    stars: perfectWeeks + (kid.starGifts || 0), math: mathS, english: engS, bank: bankS, trips: tripS, defense: defS, lab: labS, reading: readS, lego: legoS, metrics,
    todayHabits: list.filter(h => h.active !== false && (h.weekly
      ? (h.days || []).includes(weekday(today)) && ![...Array(weekday(today) - 1)].some((_, i) => done(h, addDays(weekStart(today), i)))
      : isActive(h, today))).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)),
  };
}

export function unlocks(catalog, lv) {
  const tech = new Set(catalog.tech.filter(t => t.academy <= lv.academy).map(t => t.id));
  const reqOk = r => r.tech ? tech.has(r.tech) : (lv[r.building] || 0) >= r.level;
  const items = new Set(catalog.items.filter(i => i.requires.every(reqOk)).map(i => i.id));
  return { tech, items, reqOk };
}

// Price of upgrade level 1..n = price × upgradeMultiplier[level-1]; rounded because Firestore rules want an int price.
export const upgradePrice = (catalog, item, toLevel) => Math.round(item.price * (catalog.upgradeMultiplier[toLevel - 1] ?? 1));

// ---------- math training (math.json): generated problems, answers are integers or one of < = > ----------
const rnd = (r, lo, hi, step = 1) => lo + step * Math.floor(r() * (Math.floor((hi - lo) / step) + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
const N = n => n < 0 ? `−${-n}` : `${n}`;
const P = n => n < 0 ? `(${N(n)})` : N(n);
const SYM = { '+': '+', '-': '−', '×': '×', ':': ':' };
const calc = (op, a, b) => op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b;
// [lo, hi] is a range, a longer list is a set of values. easy = lower half; grow = the top end stretched.
function val(r, v, o, step = 1) {
  if (!Array.isArray(v)) return v;
  if (v.length !== 2) return pick(r, o.easy ? v.slice(0, Math.ceil(v.length / 2)) : v);
  let [lo, hi] = v;
  if (o.grow) hi = Math.round(hi * o.grow);
  if (o.easy) [lo, hi] = lo < 0 ? [Math.ceil(lo / 2), Math.floor(hi / 2)] : [lo, lo + Math.floor((hi - lo) / 2)]; // around zero: smaller numbers, not just negatives
  return rnd(r, lo, hi, step);
}
const capOf = (g, o, def = 100) => Math.floor((g.max ?? def) * (o.grow || 1) * (o.easy ? 0.5 : 1));

export function nounForm(n, noun) {
  const m = Math.abs(n) % 100, d = m % 10;
  return m >= 11 && m <= 14 ? noun.many : d === 1 ? noun.one : d >= 2 && d <= 4 ? noun.few : noun.many;
}

function addHint(op, x, y) {
  if (x < 0 || y < 0) return 'Уяви лінійку чисел: «+» — крок праворуч, «−» — ліворуч.';
  const u = y % 10;
  if (y >= 10 && u) return `${x} ${SYM[op]} ${y} = ${x} ${SYM[op]} ${y - u} ${SYM[op]} ${u}`;
  const split = op === '+' ? 10 - x % 10 : x % 10; // reach the round ten first
  if (y < 10 && split > 0 && split < y && (op === '+' ? x % 10 + y > 10 : x % 10 < y)) return `${x} ${SYM[op]} ${y} = ${x} ${SYM[op]} ${split} ${SYM[op]} ${y - split}`;
  return null;
}
function mulHint(x, y) {
  const big = Math.max(x, y), small = Math.min(x, y), u = big % 10;
  if (big > 10 && u) return `${big} × ${small} = ${big - u} × ${small} + ${u} × ${small}`;
  return `${x} × ${y} — це ${x} разів по ${y}`;
}

function genOp(g, r, o) {
  const op = g.op === '+-' ? pick(r, ['+', '-']) : g.op;
  const a = val(r, g.a, o, g.step), b = val(r, g.b ?? g.a, o, g.step);
  if (op === '²') return { q: `${a}²`, answer: a * a, hint: `${a}² = ${a} × ${a}` };
  if (op === '×') { const [x, y] = r() < 0.5 ? [a, b] : [b, a]; return { q: `${x} × ${y}`, answer: a * b, hint: mulHint(x, y) }; }
  if (op === ':') return { q: `${a * b} : ${b}`, answer: a, hint: `${a * b} : ${b} = ${a}, бо ${a} × ${b} = ${a * b}` };
  let [x, y] = [a, b];
  if (op === '-' && !g.negative && x < y) [x, y] = [y, x];
  const ans = calc(op, x, y);
  if (g.borrow && x % 10 >= y % 10) return null; // must cross the ten
  if ((g.max != null && ans > capOf(g, { grow: o.grow })) || (g.min != null && ans < g.min) || (!g.negative && ans < 0)) return null;
  return { q: `${N(x)} ${SYM[op]} ${P(y)}`, answer: ans, hint: addHint(op, x, y) };
}
function genMissing(g, r, o) {
  const cap = capOf(g, o), op = pick(r, g.ops);
  if (op === '+') {
    const a = rnd(r, 1, cap - 1), b = rnd(r, 1, cap - a), c = a + b;
    return r() < 0.5 ? { q: `? + ${b} = ${c}`, answer: a, hint: `${c} − ${b} = ${a}` } : { q: `${a} + ? = ${c}`, answer: b, hint: `${c} − ${a} = ${b}` };
  }
  const a = rnd(r, 2, cap), b = rnd(r, 1, a - 1), c = a - b;
  return r() < 0.5 ? { q: `? − ${b} = ${c}`, answer: a, hint: `${c} + ${b} = ${a}` } : { q: `${a} − ? = ${c}`, answer: b, hint: `${a} − ${c} = ${b}` };
}
function genCompare(g, r, o) {
  const cap = capOf(g, o), op = pick(r, ['+', '-']);
  let a = rnd(r, 1, cap), b = rnd(r, 1, cap);
  if (op === '-' && a < b) [a, b] = [b, a];
  const v = calc(op, a, b);
  if (v > cap) return null;
  const w = Math.max(0, v + rnd(r, -3, 3)), c = rnd(r, 0, w);
  const right = r() < 0.5 ? `${w}` : `${c} + ${w - c}`;
  return { q: `${a} ${SYM[op]} ${b} ? ${right}`, answer: v < w ? '<' : v > w ? '>' : '=', hint: `${a} ${SYM[op]} ${b} = ${v}, а праворуч ${w}`, cmp: true };
}
function genExpr(g, r, o) {
  const cap = capOf(g, o), hi = o.easy ? 10 : 20, a = rnd(r, 1, hi), b = rnd(r, 1, hi), c = rnd(r, 2, 9);
  const [q, answer, hint] = pick(r, [
    [`${a} + ${b} × ${c}`, a + b * c, `Спершу множення: ${b} × ${c} = ${b * c}`],
    [`${a} × ${c} + ${b}`, a * c + b, `Спершу множення: ${a} × ${c} = ${a * c}`],
    [`(${a} + ${b}) × ${c}`, (a + b) * c, `Спершу дужки: ${a} + ${b} = ${a + b}`],
    [`${a} × ${c} − ${b}`, a * c - b, `Спершу множення: ${a} × ${c} = ${a * c}`],
    [`(${a} − ${b}) × ${c}`, (a - b) * c, `Спершу дужки: ${a} − ${b} = ${a - b}`],
  ]);
  return answer < 0 || answer > cap ? null : { q, answer, hint };
}
// Two numbers for one action within cap; for ":" a is the dividend
function nums(op, cap, r) {
  if (op === '+') { if (cap < 4) return null; const a = rnd(r, 2, cap - 2), b = rnd(r, 2, cap - a); return [a, b, a + b]; }
  if (op === '-') { const a = rnd(r, 4, Math.max(4, cap)), b = rnd(r, 2, a - 1); return [a, b, a - b]; }
  if (op === '×') { const a = rnd(r, 2, 9), top = Math.min(12, Math.floor(cap / a)); if (top < 2) return null; const b = rnd(r, 2, top); return [a, b, a * b]; }
  const b = rnd(r, 2, 9), top = Math.min(12, Math.floor(cap / b)); if (top < 2) return null; const q = rnd(r, 2, top); return [b * q, b, q];
}
function second(op, x, cap, r) {
  if (op === '+') return cap - x >= 2 ? (c => [c, x + c])(rnd(r, 2, cap - x)) : null;
  if (op === '-') return x >= 3 ? (c => [c, x - c])(rnd(r, 1, x - 1)) : null;
  if (op === '×') return Math.floor(cap / x) >= 2 ? (c => [c, x * c])(rnd(r, 2, Math.floor(cap / x))) : null;
  const ds = [2, 3, 4, 5, 6, 7, 8, 9].filter(d => x % d === 0 && x / d >= 2);
  return ds.length ? (c => [c, x / c])(pick(r, ds)) : null;
}
function genWord(g, r, o, ctx) {
  const w = ctx.cfg.word, cap = capOf(g, o), noun = pick(r, w.nouns);
  const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : k === 'hero' ? (ctx.hero || 'Герой') : k === 'nm' ? noun.many
    : k[0] === 'n' && k[1] in v ? nounForm(v[k[1]], noun) : m);
  if (g.steps === 2) {
    const t = pick(r, w.templates2.filter(t => t.ops.every(op => g.ops.includes(op))));
    const first = nums(t.ops[0], cap, r), next = first && second(t.ops[1], first[2], cap, r);
    if (!next) return null;
    const [a, b, x] = first, [c, answer] = next;
    return { q: fill(t.t, { a, b, c }), answer, hint: `${a} ${SYM[t.ops[0]]} ${b} = ${x}, ${x} ${SYM[t.ops[1]]} ${c} = ${answer}`, word: true };
  }
  const bank = g.theme === 'money' ? w.money : w.templates, op = pick(r, g.ops.filter(op => bank[op]?.length));
  const n = nums(op, cap, r);
  if (!n) return null;
  const [a, b, answer] = n;
  return { q: fill(pick(r, bank[op]), { a, b }), answer, hint: `${a} ${SYM[op]} ${b} = ${answer}`, word: true };
}
function genFrac(g, r, o) {
  const den = val(r, g.den, o), k = rnd(r, 1, den - 1), top = Math.floor(capOf(g, o) / den);
  if (top < 1) return null;
  const m = rnd(r, 1, top);
  return { q: `${k}/${den} від ${den * m}`, answer: k * m, hint: `${den * m} : ${den} = ${m}, ${m} × ${k} = ${k * m}` };
}
function genEq(g, r, o) {
  const cap = capOf(g, o), op = pick(r, g.ops);
  if (op === '+') { const x = rnd(r, 1, cap - 1), b = rnd(r, 1, cap - x); return { q: `x + ${b} = ${x + b}`, answer: x, hint: `x = ${x + b} − ${b}` }; }
  if (op === '-') { const x = rnd(r, 2, cap), b = rnd(r, 1, x - 1); return { q: `x − ${b} = ${x - b}`, answer: x, hint: `x = ${x - b} + ${b}` }; }
  const a = rnd(r, 2, 9), top = Math.floor(cap / a);
  if (top < 2) return null;
  const x = rnd(r, 2, top);
  return { q: `${a} · x = ${a * x}`, answer: x, hint: `x = ${a * x} : ${a}` };
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
function genPercent(g, r, o) {
  const p = val(r, g.pct, o), d = gcd(p, 100), unit = 100 / d, top = Math.floor(capOf(g, o, 1000) / unit);
  if (top < 1) return null;
  const base = unit * rnd(r, 1, top), answer = base * p / 100;
  return { q: `${p}% від ${base}`, answer, hint: `${p}% — це ${p / d}/${unit}: ${base} : ${unit} × ${p / d} = ${answer}` };
}
const GEN = { op: genOp, missing: genMissing, compare: genCompare, expr: genExpr, word: genWord, frac: genFrac, eq: genEq, percent: genPercent };

// ctx: { cfg: math.json, rng, easy, grow, mastered: Set, hero }
export function makeProblem(skill, ctx) {
  const r = ctx.rng || Math.random;
  let s = skill;
  if (skill.gen.type === 'mix') {
    const pool = ctx.cfg.skills.filter(x => x.gen.type !== 'mix' && ctx.mastered?.has(x.id));
    s = pool.length ? pick(r, pool) : ctx.cfg.skills[0];
  }
  const grow = skill.gen.grow ? ctx.grow || 1 : 0;
  for (const easy of ctx.easy ? [true, false] : [false]) for (let i = 0; i < 300; i++) {
    const p = GEN[s.gen.type](s.gen, r, { easy, grow }, ctx);
    if (p) return { ...p, skill: s.id };
  }
  throw new Error('no problem for ' + s.id);
}

// Everything about math comes from the records: rewards for the first N trainings a day, mastery, placement.
// Mastery reward by skill difficulty (skill.coins), session.masteryCoins as a fallback
export const masteryCoins = (skill, cfg) => skill?.coins ?? cfg.session.masteryCoins;
export function mathState(records, cfg, today = ymd()) {
  const ss = cfg.session, byId = Object.fromEntries(cfg.skills.map(s => [s.id, s]));
  const passed = new Set(), trained = [], perDay = {}, runs = {};
  let current = null, placementDone = false, coins = 0, xp = 0, rewardedToday = 0;
  for (const m of [...records].sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    if (m.placement) { placementDone = true; m.correct >= m.total ? passed.add(m.skill) : (current = m.skill); continue; }
    perDay[m.day] = (perDay[m.day] || 0) + 1;
    runs[m.skill] = (runs[m.skill] || 0) + 1;
    if (perDay[m.day] <= ss.rewardedPerDay) { coins += ss.coins; xp += ss.xp; if (m.day === today) rewardedToday++; }
    if (m.correct >= ss.masteryCorrect && !trained.includes(m.skill)) { trained.push(m.skill); coins += masteryCoins(byId[m.skill], cfg); }
  }
  // A skill passed by placement also passes every skill it builds on
  for (const id of [...passed]) for (let q = byId[id]?.requires; q && !passed.has(q); q = byId[q]?.requires) passed.add(q);
  const mastered = new Set([...passed, ...trained]);
  if (mastered.has(current)) current = null;
  const open = new Set(cfg.skills.filter(s => !s.requires || mastered.has(s.requires) || s.id === current).map(s => s.id));
  return { placementDone, passed, trained, mastered, open, current, coins, xp, rewardedToday, runs };
}

// ---------- English flashcards (english.json): spaced repetition, two cards per word ----------
// cards: { [`${wordId}_${en|uk}`]: { step, due, ok, miss } }; sessions: [{ day, cards }]
export function reviewCard(card, known, today, s) {
  const last = s.intervals.length - 1, step0 = card?.step ?? 0;
  const step = !card ? 0 : known ? Math.min(step0 + 1, last) : Math.max(0, step0 - s.wrongStepsBack);
  // best = highest step ever reached; never drops, so a learned word stays learned after 🔁
  return { step, best: Math.max(card?.best ?? step0, step), due: addDays(today, s.intervals[step]), ok: (card?.ok || 0) + (known ? 1 : 0), miss: (card?.miss || 0) + (known ? 0 : 1) };
}
// Words introduced today: their 🇺🇦→🇬🇧 card was created for tomorrow and never answered.
export const newToday = (cards, today) => Object.entries(cards).filter(([id, c]) => id.endsWith('_uk') && c.due === addDays(today, 1) && !c.ok && !c.miss).length;
// newPerDay: the parent's setting (kids/{kidId}/prefs/english), english.json by default
export function englishQueue(cards, cfg, today, extraNew = 0, newPerDay = cfg.settings.newPerDay) {
  const s = cfg.settings, order = Object.fromEntries(cfg.words.map((w, i) => [w.id, i]));
  const due = Object.entries(cards).filter(([id, c]) => c.due <= today && order[id.replace(/_(en|uk)$/, '')] != null)
    .map(([id, c]) => ({ word: id.replace(/_(en|uk)$/, ''), dir: id.slice(-2), due: c.due }))
    .sort((a, b) => a.due.localeCompare(b.due) || order[a.word] - order[b.word]).slice(0, s.maxCards);
  const room = Math.min(s.maxCards - due.length + extraNew, Math.max(0, newPerDay - newToday(cards, today)) + extraNew);
  const fresh = cfg.words.filter(w => !cards[w.id + '_en']).slice(0, Math.max(0, room)).map(w => ({ word: w.id, dir: 'en', isNew: true }));
  return [...due.map(({ word, dir }) => ({ word, dir })), ...fresh];
}
export function englishState(cards, sessions, cfg, today = ymd()) {
  const s = cfg.settings, ok = c => c && s.intervals[c.best ?? c.step] >= s.learnedInterval; // old cards without best: best = step
  const learned = cfg.words.filter(w => ok(cards[w.id + '_en']) && ok(cards[w.id + '_uk'])).map(w => w.id), L = new Set(learned);
  const started = cfg.words.filter(w => cards[w.id + '_en'] || cards[w.id + '_uk']);
  const topics = cfg.topics.map(t => ({ ...t, total: cfg.words.filter(w => w.topic === t.id).length, learned: learned.filter(id => cfg.words.find(w => w.id === id).topic === t.id).length }));
  const paidDays = new Set(sessions.filter(x => x.cards >= s.minCardsForReward).map(x => x.day));
  const milestones = s.milestones.filter(m => learned.length >= m);
  return { learned, inWork: started.length - learned.length, dueToday: Object.values(cards).filter(c => c.due <= today).length,
    topics, milestones, rewardedToday: paidDays.has(today),
    coins: paidDays.size * s.coins + milestones.length * s.milestoneCoins, xp: paidDays.size * s.xp,
    hard: started.filter(w => (cards[w.id + '_en']?.miss || 0) + (cards[w.id + '_uk']?.miss || 0) >= 3).map(w => w.id) };
}

// ---------- Bank (catalog.bank): deposits grow by rate every termDays, compound, at least +1 ----------
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
// Full terms a deposit has lain until `on` (a closed one stops at closedDay; an unfinished term pays nothing).
export const depositTerms = (d, on, bank) => Math.max(0, Math.floor(daysBetween(d.day, d.closedDay && d.closedDay < on ? d.closedDay : on) / bank.termDays));
export function depositValue(d, on, bank) {
  let v = d.amount;
  for (let i = depositTerms(d, on, bank); i > 0; i--) v += Math.max(1, Math.floor(v * bank.rate));
  return v;
}
export function bankState(deposits, bank, today = ymd()) {
  const open = deposits.filter(d => !d.closedDay);
  const value = d => depositValue(d, today, bank);
  const inBankOn = day => open.reduce((a, d) => a + depositValue(d, day, bank), 0);
  const interest = deposits.reduce((a, d) => a + value(d) - d.amount, 0);
  return {
    inBank: inBankOn(today), interest,
    returned: deposits.filter(d => d.closedDay).reduce((a, d) => a + value(d), 0),
    deposited: deposits.reduce((a, d) => a + d.amount, 0),
    stage: bank.stageAt.filter(x => interest >= x).length,
    forecast: weeks => inBankOn(addDays(today, weeks * bank.termDays)),
    weekGain: inBankOn(today) - open.reduce((a, d) => a + depositValue(d, addDays(today, -bank.termDays), bank), 0),
    trophies: { bankFirst: deposits.length > 0, bankInterest: interest > 0,
      bankPatient: deposits.some(d => depositTerms(d, today, bank) >= 4), bankBanker: interest >= 500 },
  };
}

// Coins earned per calendar week (Mon–Sun) by source, newest first: the difference of totals computed as of each week's end.
// shortcut: English card state has no history, so a card counts from its last update (`at`); milestone coins can land a week late.
export function weeklyEarnings(input, weeks = 4) {
  const today = input.today || ymd();
  const upTo = asOf => {
    const before = d => d <= asOf, cards = Object.fromEntries(Object.entries(input.cards || {}).filter(([, c]) => !c.at || before(String(c.at).slice(0, 10))));
    return compute({ ...input, today: asOf, cards,
      log: Object.fromEntries(Object.entries(input.log || {}).filter(([d]) => before(d))),
      math: (input.math || []).filter(m => before(m.day)), english: (input.english || []).filter(x => before(x.day)),
      bank: (input.bank || []).filter(x => before(x.day)), trips: (input.trips || []).filter(x => before(x.day)),
      battles: (input.battles || []).filter(x => before(x.day)), repairs: (input.repairs || []).filter(x => before(x.day)),
      reading: (input.reading || []).filter(x => before(x.day)), chats: (input.chats || []).filter(x => before(x.day)), retells: (input.retells || []).filter(x => before(x.day)), builds: (input.builds || []).filter(x => before(x.day)),
      // a plan counts from its first save; its ticks only up to that week's end
      plans: Object.fromEntries(Object.entries(input.plans || {}).filter(([, p]) => p?.plannedAt && before(ymd(asDate(p.plannedAt)))).map(([d, p]) => [d, before(d) ? p : { ...p, done: null }])) }).earnedBy;
  };
  return [...Array(weeks)].map((_, k) => {
    const start = addDays(weekStart(today), -7 * k), end = k ? addDays(start, 6) : today;
    const a = upTo(end), b = upTo(addDays(start, -1));
    const by = Object.fromEntries(Object.keys(a).map(src => [src, a[src] - b[src]]));
    return { start, by, total: Object.values(by).reduce((x, y) => x + y, 0) };
  });
}

// ---------- Expeditions (expeditions.json): trips of a few days, small coins and a find each ----------
export const tripEnd = t => addDays(t.day, t.days);
export const tripBack = (t, on) => tripEnd(t) <= on;
export const busyItems = (trips, on) => new Set(trips.filter(t => !tripBack(t, on)).map(t => t.itemId));
export const canStartTrip = (trips, cfg, on) => trips.filter(t => !tripBack(t, on)).length < cfg.settings.maxActive;
// Bought items of the type's yard that are at home. `repair`: ids under repair (comes with base defense).
export const tripCandidates = (type, items, inventory, trips, on, repair = new Set()) => {
  const busy = busyItems(trips, on);
  return items.filter(i => i.yard === type.yard && inventory[i.id] && !busy.has(i.id) && !repair.has(i.id));
};
// Price band of the vehicle: the last band whose minPrice it reaches.
export const powerMult = (price, cfg) => (cfg.settings.powerBands || []).reduce((m, b) => (price || 0) >= b.minPrice ? b.mult : m, 1);
export const tripCoins = (type, days, upgrade, cfg, price = 0) => {
  const s = cfg.settings;
  return Math.round((type.coinsPerDay ?? 1) * days * (type.coinMult ?? 1) * powerMult(price, cfg)
    * (1 + (s.durationBonusPct?.[days] || 0) / 100 + (s.upgradeBonusPct || 0) * (upgrade || 0) / 100));
};
// Trips started before settings.legacy.before keep the old reward and odds, so nothing Mark already got is taken away.
const isLegacyTrip = (t, s) => !!s.legacy && t.day < s.legacy.before;
const legacyCoins = (days, upgrade, L) => L.coinsPerDay * days + L.upgradeBonusPerTrip * (upgrade || 0);
// Odds for a trip: rarityByDays[days] (old rarityWeights for other lengths), the type's rareShift points move from common to rare.
export function tripOdds(t, cfg) {
  const s = cfg.settings;
  if (isLegacyTrip(t, s)) return Object.fromEntries(Object.entries(s.rarityWeights).map(([r, w]) => [r, r === 'legendary' && t.days < s.legacy.legendaryMinDays ? 0 : w]));
  const w = { ...(s.rarityByDays?.[t.days] || s.rarityWeights) }, shift = Math.min(cfg.types.find(x => x.id === t.type)?.rareShift || 0, w.common || 0);
  w.common -= shift; w.rare = (w.rare || 0) + shift;
  return w;
}
// FNV-1a: a stable number in [0, 1) from a string, so the same trip record always brings the same find.
const hash01 = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
export function tripFind(t, cfg) {
  const key = String(t.at) + t.itemId, pool = cfg.finds.filter(f => f.type === t.type);
  const rarities = Object.entries(tripOdds(t, cfg)).filter(([r, w]) => w > 0 && pool.some(f => f.rarity === r));
  let x = hash01(key) * rarities.reduce((a, [, w]) => a + w, 0), rarity = rarities[0][0];
  for (const [r, w] of rarities) { if (x < w) { rarity = r; break; } x -= w; }
  const of = pool.filter(f => f.rarity === rarity);
  return of[Math.floor(hash01(key + '#') * of.length)];
}
// trips: [{ id, itemId, type, days, day, claimedDay?, at }]; upgrades: { itemId: level }
export function tripsState(trips, cfg, upgrades = {}, today = ymd(), prices = {}) {
  const s = cfg.settings, types = Object.fromEntries(cfg.types.map(t => [t.id, t]));
  const back = trips.filter(t => tripBack(t, today) && types[t.type]).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const per = {}, left = {}, found = new Set();
  let coins = 0;
  for (const t of back) { // coins land on the return day, at most dailyCapCoins a day
    const end = tripEnd(t), want = isLegacyTrip(t, s) ? legacyCoins(t.days, upgrades[t.itemId], s.legacy) : tripCoins(types[t.type], t.days, upgrades[t.itemId], cfg, prices[t.itemId]);
    const got = Math.min(want, left[end] ?? s.dailyCapCoins);
    left[end] = (left[end] ?? s.dailyCapCoins) - got; coins += got;
    const find = tripFind(t, cfg);
    per[t.id] = { coins: got, find, end };
    if (find) found.add(find.id);
  }
  const trophies = [];
  for (const ct of s.collectionTrophies) {
    if (ct.n == null) cfg.types.filter(ty => cfg.finds.filter(f => f.type === ty.id).every(f => found.has(f.id)))
      .forEach(ty => trophies.push({ id: `${ct.id}_${ty.id}`, name: `${ct.name}: ${ty.name}`, icon: ty.icon, coins: ct.coins }));
    else if (found.size >= ct.n) trophies.push({ id: ct.id, name: ct.name || `Знахідок: ${ct.n}`, icon: '📦', coins: ct.coins });
  }
  return { per, found, trophies, tripCoins: coins, coins: coins + trophies.reduce((a, t) => a + t.coins, 0),
    active: trips.filter(t => !tripBack(t, today)), unclaimed: back.filter(t => !t.claimedDay), busy: busyItems(trips, today) };
}

// ---------- Defense-chess (defense.json): army, enemy level, rewards, repairs ----------
// ISO week id "YYYY-Wnn" (weeks start on Monday): one battle per week, the id is the battle document id.
export function weekId(day) {
  const thu = addDays(weekStart(day), 3), y = thu.slice(0, 4);
  return `${y}-W${pad(Math.floor(daysBetween(`${y}-01-01`, thu) / 7) + 1)}`;
}
// Mark's pieces: hero king, free infantry from farm purchases, and for R/B/N/Q the most expensive bought items of their yard.
// down: item ids that cannot fight (hit, under repair, away on a trip). Returns [{ t, id?, up? }].
export function markArmy(cfg, items, inventory, down = new Set()) {
  const out = [{ t: 'K' }];
  for (const [t, p] of Object.entries(cfg.pieces)) {
    if (p.source === 'free') {
      const farm = items.filter(i => i.yard === p.itemsYard && inventory[i.id]).length;
      for (let n = Math.min(p.max, p.base + Math.floor(farm / p.perItems)); n > 0; n--) out.push({ t });
    } else if (p.yard) items.filter(i => i.yard === p.yard && inventory[i.id] && !down.has(i.id))
      .sort((a, b) => b.price - a.price).slice(0, p.max).forEach(i => out.push({ t, id: i.id, up: inventory[i.id].upgrade || 0 }));
  }
  return out;
}
// Enemy level for the week `beforeWeek` from earlier battles: +1 per win, the same after a draw, -ease after lossesInRowToEase losses in a row.
export function enemyLevel(battles, cfg, beforeWeek = '9999') {
  const top = Math.max(...cfg.levels.map(l => l.level)), ad = cfg.settings.adaptive;
  let lv = 1, row = 0;
  for (const b of battles.filter(b => b.id < beforeWeek).sort((a, b) => a.id.localeCompare(b.id))) {
    if (b.result === 'win') { lv = Math.min(top, lv + 1); row = 0; }
    else if (b.result === 'loss' && ++row >= ad.lossesInRowToEase) { lv = Math.max(1, lv - ad.ease); row = 0; }
  }
  return lv;
}
export const battleCoins = (result, level, cfg) => { const s = cfg.settings; return result === 'win' ? s.winCoinsBase + s.winCoinsPerLevel * level : result === 'draw' ? s.drawCoins : 0; };
export const repairCost = (item, cfg) => { const r = cfg.settings.repair; return Math.min(r.max, Math.max(r.min, Math.round(item.price * r.pct))); };
// battles: [{ id: weekId, day, enemyLevel, result, lost: [itemId], plies, at }]; repairs: [{ battleId, itemId, cost, day, at }]
export function defenseState(battles, repairs, cfg, today = ymd()) {
  // one paid repair per hit item and battle: a double tap or a retry must not charge twice
  repairs = [...new Map(repairs.map(r => [r.battleId + '/' + r.itemId, r])).values()];
  const fixed = new Set(repairs.map(r => r.battleId + '/' + r.itemId)), wins = battles.filter(b => b.result === 'win');
  // lostBy: hit item -> the battle it was lost in, until a repair record for that pair exists
  const lostBy = new Map(battles.flatMap(b => (b.lost || []).filter(id => !fixed.has(b.id + '/' + id)).map(id => [id, b.id])));
  const broken = new Set(lostBy.keys());
  const repairing = new Set(repairs.filter(r => addDays(r.day, cfg.settings.repair.days) > today).map(r => r.itemId));
  const ok = {
    first_win: wins.length >= 1, wins_5: wins.length >= 5, no_losses: wins.some(b => !(b.lost || []).length),
    level_5: wins.some(b => b.enemyLevel >= 5), level_10: wins.some(b => b.enemyLevel >= 10),
  };
  const trophies = cfg.trophies.filter(t => ok[t.id]).map(t => ({ ...t, icon: '🛡️' }));
  const battleCoinsSum = battles.reduce((a, b) => a + battleCoins(b.result, b.enemyLevel, cfg), 0);
  const week = weekId(today);
  return {
    broken, repairing, lostBy, down: new Set([...broken, ...repairing]), trophies, battleCoins: battleCoinsSum,
    coins: battleCoinsSum + trophies.reduce((a, t) => a + t.coins, 0), repairSpent: repairs.reduce((a, r) => a + (r.cost || 0), 0),
    week, played: battles.find(b => b.id === week) || null, level: enemyLevel(battles, cfg, week),
  };
}

// ---------- Lab (lab.json): electronics missions with dad, gears for done ones ----------
// lab: { missionId: { status?: 'wanted' | 'done', day, at, have?: [part names at home] } }
export function labState(lab, cfg) {
  const done = new Set(Object.keys(lab).filter(id => lab[id]?.status === 'done'));
  const open = new Set(); // first mission of a track is always open, the next one once the previous is done
  for (const t of cfg.tracks) cfg.missions.filter(m => m.track === t.id).forEach((m, i, arr) => { if (!i || done.has(arr[i - 1].id)) open.add(m.id); });
  const wanted = cfg.missions.filter(m => lab[m.id]?.status === 'wanted');
  return { done, open, wanted, gears: cfg.missions.filter(m => done.has(m.id)).reduce((a, m) => a + m.gears, 0), shopping: labShopping(wanted, lab) };
}
// Parts of the given missions without repeats (by name, the largest quantity and price), minus what is marked «at home» on any mission.
export function labShopping(missions, lab) {
  const home = new Set(Object.values(lab).flatMap(r => r?.have || [])), need = new Map();
  for (const p of missions.flatMap(m => m.parts)) {
    if (home.has(p.name)) continue;
    const o = need.get(p.name); // a repeat in a later mission often has uah 0 (reused), so keep the largest price too
    need.set(p.name, o ? { ...o, qty: Math.max(o.qty, p.qty), uah: Math.max(o.uah || 0, p.uah || 0) } : p);
  }
  const list = [...need.values()];
  return { list, total: list.reduce((a, p) => a + (p.uah || 0), 0) };
}

// ---------- Daily routine (routine.json): no coins, XP or ticks — just a predictable day ----------
export const toMin = s => +s.slice(0, 2) * 60 + +s.slice(3, 5);
export const fromMin = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const routineTemplate = (templates, day) => templates.find(t => (t.days || []).includes(weekday(day))) || null;
// Dad's templates from prefs (when set) or routine.json; overrides[day] replaces the fixed items of one day.
// Order: dad's change for that day, Mark's own «usual day» (mine), dad's templates, routine.json.
export function routineFixed(cfg, prefs, day, mine = null) {
  if (prefs?.overrides?.[day]) return prefs.overrides[day];
  return (mine?.templates && routineTemplate(mine.templates, day))?.items || routineTemplate(prefs?.templates?.length ? prefs.templates : cfg.templates, day)?.items || [];
}
// A custom item carries its own name, icon and length; a plain one points at routine.json activities.
export const routineAct = (acts, i) => i.custom ? { id: 'custom', kind: 'free', link: null, name: i.custom.name, icon: i.custom.icon, dur: i.dur || 30 } : acts[i.a];
// Built-in habits and the routine.json activity that used to stand for them (their slot until dad sets one).
export const HABIT_ACT = { morning: 'charge', school: 'school', homework: 'homework' };
// Habits that show in the day: active, on their weekday, not paused, with a slot (their own or the template's).
function habitItems(cfg, habits, settings, day, fixed, plan) {
  const acts = Object.fromEntries(cfg.activities.map(a => [a.id, a]));
  const out = [];
  for (const [id, h] of Object.entries(habits || {})) {
    if (h.active === false || RETIRED_HABITS.includes(id) || !(h.days || []).includes(weekday(day)) || onBreak(settings, id, day)) continue;
    const a = HABIT_ACT[id], moved = (plan?.items || []).find(i => i.habit === id || (a && i.a === a));
    const tpl = a && (fixed.find(i => i.a === a) || cfg.templates.flatMap(t => t.items).find(i => i.a === a));
    const start = moved?.start || h.slot?.start || tpl?.start;
    if (!start) continue;
    out.push({ habit: id, start, fixed: false, act: { id: 'habit', kind: 'habit', link: 'today', name: h.title, icon: h.icon, dur: h.slot?.dur || acts[a]?.dur || 30 } });
  }
  return out;
}
// The day = fixed template items + Mark's free items from plan/{day} + habit items, by time; overlapping ones are marked, not blocked.
// plan.own: Mark edited the whole day, so plan.items is the full day and no template is mixed in.
// With habits given, a habit is one item in its slot: template/plan copies of charge/school/homework are dropped, {habit, start} moves it for that day.
export function routineDay(cfg, prefs, plan, day, mine = null, habits = null, settings = null) {
  const acts = Object.fromEntries(cfg.activities.map(a => [a.id, a]));
  const fixed = routineFixed(cfg, prefs, day, mine);
  const linked = new Set(habits ? Object.keys(habits).filter(id => !RETIRED_HABITS.includes(id)).map(id => HABIT_ACT[id]).filter(Boolean) : []);
  const base = plan?.own ? [] : fixed.map(i => ({ ...i, fixed: true }));
  const items = [...base, ...(plan?.items || []).map((i, n) => ({ ...i, fixed: false, n }))].filter(i => !i.habit && !linked.has(i.a))
    .map(i => ({ ...i, act: routineAct(acts, i) })).filter(i => i.act)
    .concat(habits ? habitItems(cfg, habits, settings, day, fixed, plan) : [])
    .map(i => ({ ...i, from: toMin(i.start), to: toMin(i.start) + i.act.dur }))
    .sort((x, y) => x.from - y.from || y.fixed - x.fixed);
  for (const x of items) x.overlap = items.some(y => y !== x && x.from < y.to && y.from < x.to);
  return items;
}
// Current = the last item that has started, next = the first one still ahead (minutes since midnight).
export function routineNow(items, min) {
  const cur = items.filter(i => i.from <= min).at(-1) || null;
  return { cur, next: items.find(i => i.from > min) || null };
}
export const canPlan = (day, today, cfg) => day >= today && day <= addDays(today, cfg.settings.planAheadDays);
// The items to save when Mark changes a day: the whole day as he sees it (template items included), in plan form.
export const routineOwn = items => items.map(i => i.habit ? { habit: i.habit, start: i.start } : i.custom ? { custom: i.custom, dur: i.dur || i.act?.dur || 30, start: i.start } : { a: i.a, start: i.start });
export const planKey = i => JSON.stringify(i.custom ? [i.custom.name, i.custom.icon, i.dur, i.start] : [i.a, i.start]);
// Short stable id of a plan item (for the done/addedAt maps in plan/{day}); moving an item gives it a new id.
export const itemId = i => { let h = 5381; for (const c of planKey(i)) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return 'k' + h.toString(36); };
// Items Mark added or changed himself: not habit items, not copies of that day's template.
export function planOwnItems(cfg, prefs, mine, day, items = []) {
  const tpl = new Set(routineFixed(cfg, prefs, day, mine).map(planKey)), seen = new Set();
  return items.filter(i => !i.habit && !Object.values(HABIT_ACT).includes(i.a) && !tpl.has(planKey(i)) && !seen.has(planKey(i)) && seen.add(planKey(i)));
}
export const planOwnCount = (cfg, prefs, mine, day, items = []) => planOwnItems(cfg, prefs, mine, day, items).length;
const asDate = v => v == null ? null : v.toDate ? v.toDate() : new Date(v); // Firestore Timestamp, Date or ISO string
const dayAt = (day, min) => new Date(`${day}T${fromMin(min)}`);
const itemEnd = (cfg, i) => toMin(i.start) + (routineAct(Object.fromEntries(cfg.activities.map(a => [a.id, a])), i)?.dur || 30);

// Planning coins, retired 20.12.2026: plans saved up to planCoinsUntil keep their coins (nothing earned disappears).
// The old rule: ≥ 2 own items (ownMax keeps the most ever), saved the day before or before 09:00 that day, ≤ 7 days a week.
const LEGACY_PLAN = { coins: 2, minItems: 2, byHour: '09:00', maxPerWeek: 7 };
export function planCoinDays(plans, cfg, prefs, mine) {
  const st = cfg?.settings || {}, until = st.planCoinsUntil;
  if (!until) return [];
  const ok = Object.entries(plans || {}).filter(([day, p]) => {
    const at = asDate(p?.plannedAt);
    if (!at || ymd(at) > until) return false;
    const atDay = ymd(at), atTime = `${pad(at.getHours())}:${pad(at.getMinutes())}`;
    if (!(atDay < day || (atDay === day && atTime < (st.planByHour || LEGACY_PLAN.byHour)))) return false;
    return Math.max(p.ownMax || 0, planOwnCount(cfg, prefs, mine, day, p.items)) >= (st.planMinItems || LEGACY_PLAN.minItems);
  }).map(([day]) => day).sort();
  const perWeek = {};
  return ok.filter(d => (perWeek[weekStart(d)] = (perWeek[weekStart(d)] || 0) + 1) <= (st.planMaxDaysPerWeek || LEGACY_PLAN.maxPerWeek));
}
export const LEGACY_PLAN_COINS = LEGACY_PLAN.coins;

// Coins for done routine items (from 20.12.2026): an own item ticked ✅ (plan.done[id], server time) after the end of its slot,
// on its day, and added to the plan (plan.addedAt[id], server time) before its start. At most doneMaxPerDay a day.
export const rtTickOpen = (cfg, day, i, now = new Date()) => ymd(now) === day && now >= dayAt(day, itemEnd(cfg, i));
// When an item entered the plan: its addedAt stamp; items from before addedAt existed (≤ 20.12) fall back to the plan's first save.
// shortcut: the app stamps every new item, rules can't force it; a changed client could skip stamps (≤ doneMaxPerDay coins a day).
export const itemAddedAt = (plan, id) => asDate(plan?.addedAt?.[id] ?? plan?.plannedAt);
export function doneItems(cfg, prefs, mine, day, plan) {
  return planOwnItems(cfg, prefs, mine, day, plan?.items).filter(i => {
    const id = itemId(i), done = asDate(plan.done?.[id]), added = itemAddedAt(plan, id);
    return done && added && ymd(done) === day && done >= dayAt(day, itemEnd(cfg, i)) && added < dayAt(day, toMin(i.start));
  });
}
export function doneCoins(plans, cfg, prefs, mine) {
  const st = cfg?.settings || {};
  if (!st.doneCoins) return 0;
  return Object.entries(plans || {}).reduce((a, [day, p]) => a + Math.min(doneItems(cfg, prefs, mine, day, p).length, st.doneMaxPerDay ?? 5) * st.doneCoins, 0);
}

// ---------- Mark's finances (finance.json): real hryvnias in three jars, never mixed with game coins ----------
export const jarPcts = (cfg, prefs) => Object.fromEntries(cfg.jars.map(j => [j.id, prefs?.[j.id] ?? j.defaultPct]));
// Whole hryvnias per jar by percent; whatever rounding leaves over goes to «save».
export function splitIn(amount, pcts) {
  const out = Object.fromEntries(Object.entries(pcts).map(([id, p]) => [id, Math.floor(amount * p / 100)]));
  out.save = (out.save || 0) + amount - Object.values(out).reduce((a, b) => a + b, 0);
  return out;
}
// Balances from wallet records in time order; out/move never take a jar below zero.
export function jarBalances(cfg, wallet, prefs) {
  const bal = Object.fromEntries(cfg.jars.map(j => [j.id, 0]));
  for (const w of [...wallet].sort((a, b) => String(a.at).localeCompare(String(b.at)))) {
    if (w.type === 'in') for (const [id, v] of Object.entries(w.split || splitIn(w.amount, jarPcts(cfg, prefs)))) bal[id] = (bal[id] || 0) + v;
    else if (w.type === 'fix') { if (bal[w.jar] != null) bal[w.jar] = Math.max(0, bal[w.jar] + w.amount); } // a correction, ±
    else if (bal[w.jar] != null) {
      const v = Math.min(w.amount, bal[w.jar]);
      bal[w.jar] -= v;
      if (w.type === 'move' && bal[w.to] != null) bal[w.to] += v;
    }
  }
  return bal;
}
// Weeks to the dream at the average «save» income of the last 4 weeks; null when there is no income to go by.
// Mark may fix or delete his own records for 7 days; dad's and older ones stay as they are.
export const walletKidCan = (w, today) => w.by === 'kid' && w.day >= addDays(today, -7);
export function jarWeeks(cfg, wallet, prefs, saved, price, today) {
  if (saved >= price) return 0;
  const from = addDays(today, -27);
  const got = wallet.filter(w => w.type === 'in' && w.day >= from && w.day <= today)
    .reduce((a, w) => a + (w.split || splitIn(w.amount, jarPcts(cfg, prefs))).save, 0);
  return got ? Math.ceil((price - saved) / (got / 4)) : null;
}

// ---------- Bookshelf (reading.json): Academy XP per reading day, trophies per confirmed book ----------
export const clipTitle = s => String(s || '').trim().slice(0, 80);
// Built-in trophies (20 🪙) + reading.json ones (20 🪙) + trophies.json long goals (their own coins).
export const allTrophies = (cfg, tcfg) => [...TROPHIES, ...(cfg?.trophies || []).map(t => ({ id: t.id, icon: t.icon, name: t.title, books: t.count })),
  ...(tcfg?.trophies || []).map(t => ({ id: t.id, icon: t.icon, name: t.name, desc: t.desc, metric: t.metric, n: t.n, coins: t.coins }))];
const LEGACY_READ_XP = 5; // records from before minutes were asked keep the old «5 XP per reading day»
// XP per reading day: xpPer10Min for every 10 minutes, capped per day, and only once Mark retold that book to the advisor
// (a chat message with its bookId, ≥ retellMinChars) within retellWindowDays; until then it waits as `pending`.
// Mark's retells of a book: dictated notes (retells) plus the old book-mode chat questions (chat with bookId), so nothing earlier is lost.
export const retellList = (retells = [], chats = []) => [...retells.map(r => ({ bookId: r.bookId, day: r.day, text: String(r.text || ''), at: r.at })),
  ...chats.filter(c => c.bookId).map(c => ({ bookId: c.bookId, day: c.day, text: String(c.q || ''), at: c.at, chat: true }))];
export function readingState(books, reading, cfg, today, chats = [], retellsIn = []) {
  const s = cfg.settings, recs = reading.filter(r => r.day && r.day <= today);
  const days = new Set(recs.map(r => r.day));
  const done = Object.values(books).filter(b => b.status === 'done').length;
  // shortcut: reading.json says xpBranch "mind", the game's Academy branch is "rozum"; map unknown names to it
  const branch = BRANCH_BUILDING[s.xpBranch] ? s.xpBranch : 'rozum';
  const retells = retellList(retellsIn, chats).filter(c => c.text.trim().length >= s.retellMinChars && c.day <= today);
  const retold = r => retells.some(c => c.bookId === r.bookId && c.day >= r.day && c.day <= addDays(r.day, s.retellWindowDays));
  let xp = 0;
  const pending = {};
  for (const day of days) {
    let got = 0, wait = 0, legacy = false;
    for (const r of recs.filter(r => r.day === day)) {
      if (r.minutes == null) { if (!legacy) got += LEGACY_READ_XP; legacy = true; continue; }
      const v = Math.floor(r.minutes / 10) * s.xpPer10Min;
      if (retold(r)) got += v;
      else if (addDays(day, s.retellWindowDays) >= today) { const left = Math.max(0, s.maxXpPerDay - got - wait); wait += Math.min(v, left); pending[r.bookId] = (pending[r.bookId] || 0) + Math.min(v, left); }
    }
    xp += Math.min(got, s.maxXpPerDay);
  }
  return { days, done, branch, xp, pending, readToday: days.has(today), minutes: recs.reduce((a, r) => a + (r.minutes || 0), 0),
    retellDays: new Set(retells.map(c => c.day)).size,
    trophies: Object.fromEntries(cfg.trophies.map(t => [t.id, done >= t.count])) };
}

// ---------- Book covers: Mark's colour or one picked by the id; a photo in front when there is one ----------
const idHash = id => [...String(id)].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7);
export const bookColor = (b, id, colors) => /^#[0-9a-fA-F]{3,8}$/.test(b?.color || '') ? b.color : colors[idHash(id) % colors.length];
export const spineHeight = id => 170 + idHash(id + 'h') % 50; // px: spines of slightly different height
// 'art:<id>' = one of the game's PNG covers (reading.json coverArt); null for anything else
export const artOf = cover => { const m = /^art:([a-z0-9_]{1,36})$/.exec(cover || ''); return m ? m[1] : null; };
// What the cover shows, by priority: Mark's photo, a PNG cover (with its emoji while the file is missing), an image url, the emoji (📘 when nothing)
export function bookFace(b, coverArt = []) {
  if (b?.photoId) return { photo: b.photoId };
  const art = artOf(b?.cover);
  if (art) return { art, emoji: coverArt.find(a => a.id === art)?.emoji || '📘' };
  return /^https?:\/\//.test(b?.cover || '') ? { url: b.cover } : { emoji: b?.cover || '📘' };
}
// The spine never shows the photo: the PNG cover or the emoji
export const spineFace = (b, coverArt = []) => bookFace({ cover: b?.cover }, coverArt);
export const bookRef = id => 'book:' + id;
export const refOf = ref => { const i = String(ref).indexOf(':'); return i < 0 ? { kind: String(ref), key: '' } : { kind: ref.slice(0, i), key: ref.slice(i + 1) }; };

// ---------- LEGO builder (lego.json): photo, dad confirms, ⚙️ once per task, a free build once a week ----------
// builds: [{ taskId | 'free', photoId, day, confirmedBy?, confirmedAt? }]
export function legoState(builds, cfg) {
  const s = cfg.settings, ok = builds.filter(b => b.confirmedBy), task = Object.fromEntries(cfg.tasks.map(t => [t.id, t]));
  const done = new Set(ok.map(b => b.taskId).filter(id => task[id]));
  const freeWeeks = {};
  for (const b of ok.filter(b => b.taskId === 'free')) freeWeeks[weekStart(b.day)] = Math.min(s.freeBuild.perWeek, (freeWeeks[weekStart(b.day)] || 0) + 1);
  const levels = Object.keys(cfg.levels).map(Number).sort((a, b) => a - b);
  const doneIn = l => cfg.tasks.filter(t => t.level === l && done.has(t.id)).length;
  const passed = levels.filter(l => doneIn(l) >= s.unlockNextLevelAfter).length;
  const open = new Set(levels.filter((l, i) => !i || doneIn(levels[i - 1]) >= s.unlockNextLevelAfter));
  return { done, open, passed, doneIn,
    xp: [...done].reduce((a, id) => a + task[id].xp, 0) + Object.values(freeWeeks).reduce((a, n) => a + n, 0) * s.freeBuild.xp };
}

// ---------- Advisor notices growth: once a day the app sends up to 5 positive facts from the last 28 days ----------
const GROWTH_BRANCH = { sila: 'Сила', rozum: 'Розум', inzh: 'Інженер' };
// input = compute's input; '' when there is nothing to be proud of. Only positive, non-zero facts; no comparisons, nothing about misses.
export function growthFacts(input, today = ymd()) {
  const from28 = addDays(today, -27), from14 = addDays(today, -13), C = compute({ ...input, today });
  const sila = Object.entries(input.habits || {}).filter(([id, h]) => h.branch === 'sila' && !h.weekly && !RETIRED_HABITS.includes(id));
  const charge = Object.entries(input.log || {}).filter(([d, e]) => d >= from14 && d <= today && sila.some(([id, h]) => counted(e?.[id], h))).length;
  const books = Object.values(input.books || {}).filter(b => b.status === 'done' && b.doneDay >= from28 && b.doneDay <= today).length;
  const lego = (input.builds || []).filter(b => b.confirmedBy && b.day >= from28 && b.day <= today).length;
  const minutes = (input.reading || []).filter(r => r.day >= from28 && r.day <= today).reduce((a, r) => a + (r.minutes || 0), 0);
  const [br, lvl] = Object.entries(BRANCH_BUILDING).map(([k, b]) => [k, C.lv[b] || 0]).sort((x, y) => y[1] - x[1])[0];
  const bank = C.bank?.inBank || 0;
  const facts = [
    charge && `зарядка ${charge} ${plural(charge, 'день', 'дні', 'днів')} з 14`,
    books && `прочитав ${books} ${plural(books, 'книжку', 'книжки', 'книжок')}`,
    lego && `збудував ${lego} ${plural(lego, 'модель', 'моделі', 'моделей')} LEGO`,
    minutes && `читав ${minutes} ${plural(minutes, 'хвилину', 'хвилини', 'хвилин')}`,
    lvl > 1 && `${GROWTH_BRANCH[br]}: рівень ${lvl}`,
    bank && `у банку ${bank} 🪙`,
  ].filter(Boolean).slice(0, 5);
  let out = '';
  for (const f of facts) if ((out ? out.length + 2 : 0) + f.length <= 300) out += (out ? '; ' : '') + f;
  return out;
}

// ---------- Ask the advisor (worker/): page-memory history, request body, a record for parents ----------
export const CHAT_KEEP = 6, CHAT_Q_MAX = 600, CHAT_A_MAX = 1500;
export const chatTrim = msgs => msgs.slice(-CHAT_KEEP);
export const chatBody = (advisor, msgs, book = '') => ({ advisor, messages: chatTrim(msgs).map(({ role, content }) => ({ role, content })), ...(book ? { book: clipTitle(book) } : {}) });
export const chatRecord = (day, advisor, q, a, at, bookId = '') => ({ day, advisor, q: String(q).slice(0, CHAT_Q_MAX), a: String(a).slice(0, CHAT_A_MAX), at, ...(bookId ? { bookId } : {}) });
export const chatError = status => status === 429 ? 'На сьогодні питань досить, завтра спитаєш ще 🌙' : 'Радник зараз недоступний 🙈';
// voice: dictated text grows from finished pieces plus the current guess; answers are read sentence by sentence
export const joinSpeechMax = (max, ...parts) => parts.map(p => String(p || '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, max);
export const joinSpeech = (...parts) => joinSpeechMax(300, ...parts);
export const speakable = text => String(text).replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f\u20e3*_#]/gu, '').replace(/\s+/g, ' ').trim();
export const sentences = text => speakable(text).split(/(?<=[.!?…])\s+/).filter(Boolean);

// ---------- Enemy of the week: faction, layout and style picked from the week id, nothing stored ----------
const strHash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const allowed = (list, ids) => ids === 'all' || !Array.isArray(ids) ? list : list.filter(x => ids.includes(x.id));
// pick: optional { enemy, layout, style } ids for practice ("Випадково" = leave it out)
export function weekFoe(cfg, week, pick = {}) {
  const at = (list, salt, id) => list.find(x => x.id === id) || list[strHash(week + salt) % list.length];
  const enemy = at(cfg.enemies, ':e', pick.enemy);
  return { enemy, layout: at(allowed(cfg.layouts, enemy.layouts), ':l', pick.layout), style: at(allowed(cfg.styles, enemy.styles), ':s', pick.style) };
}
// Mark's placement: rows 1-3, infantry only on rows 2-3, the hero on rows 1-2.
export const placeOk = (t, s) => { const r = s >> 3; return t === 'P' ? r === 1 || r === 2 : t === 'K' ? r <= 1 : r <= 2; };
