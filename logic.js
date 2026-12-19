// Pure game logic: everything is computed from log + spend (SPEC §9). No Firebase here.
export const LEVELS = [0, 30, 80, 150, 250, 400, 600, 850, 1150, 1500];
export const BRANCH_BUILDING = { sila: 'barracks', rozum: 'academy', inzh: 'workshop' };
export const COINS = { mission: 10, streak7: 30, trophy: 20 };
export const COINS_PER_DAY = 35; // ~250/week, for "days left" hints
export const DREAM_STARS = { small: 1, medium: 3, big: 6, legend: 12 };

export const levelOf = xp => LEVELS.filter(t => xp >= t).length;
export const nextLevelXp = xp => LEVELS.find(t => t > xp) ?? null;

const pad = n => String(n).padStart(2, '0');
export const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
export const weekday = s => new Date(s + 'T12:00').getDay() || 7; // 1 = Mon … 7 = Sun
export const weekStart = s => addDays(s, 1 - weekday(s));

export const counted = (e, h) => !!e && (!h.needsParent || !!e.confirmedBy);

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
export function compute({ habits, log, spend = [], kid = {}, today = ymd(), math = [], mathCfg = null, cards = {}, english = [], englishCfg = null, bank = [], bankCfg = null, trips = [], tripsCfg = null, inventory = {}, battles = [], repairs = [], defenseCfg = null, lab = {}, labCfg = null, books = {}, reading = [], readingCfg = null }) {
  const start = kid.startDate || today;
  const vacation = new Set(kid.settings?.vacation || []);
  const list = Object.entries(habits).map(([id, h]) => ({ id, ...h }));
  const daily = list.filter(h => h.active !== false && !h.weekly);
  const weekly = list.filter(h => h.active !== false && h.weekly);
  const isActive = (h, s) => s >= start && !vacation.has(s) && (h.days || []).includes(weekday(s));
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
  const readS = readingCfg ? readingState(books, reading, readingCfg, today) : null;
  if (readS) xp[readS.branch] = (xp[readS.branch] || 0) + readS.xp;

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
  const tripS = tripsCfg ? tripsState(trips, tripsCfg, Object.fromEntries(Object.entries(inventory).map(([id, v]) => [id, v.upgrade || 0])), today) : null;
  const defS = defenseCfg ? defenseState(battles, repairs, defenseCfg, today) : null;
  const trophyOk = {
    first: total > 0, morning7: bestSila >= 7, iron: bestSila >= 30, scholar: scholarWeeks > 0,
    engineer: inzhDone > 0 || !!labS?.done.size, builder: lvls.some(l => l >= 3), commander: lvls.every(l => l >= 3),
    hundred: total >= 100, perfect: perfectWeeks > 0, legend: lvls.some(l => l >= 10),
    ...bankS?.trophies, ...readS?.trophies,
  };
  const trophies = allTrophies(readingCfg).filter(t => trophyOk[t.id]).map(t => t.id);

  const earned = total * COINS.mission + streakBonuses * COINS.streak7 + trophies.length * COINS.trophy + (mathS?.coins || 0) + (engS?.coins || 0) + (tripS?.coins || 0) + (defS?.coins || 0);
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
      bank: bankS?.interest || 0, trips: tripS?.tripCoins || 0, defense: defS?.battleCoins || 0,
      trophies: trophies.length * COINS.trophy + (tripS ? tripS.coins - tripS.tripCoins : 0) + (defS ? defS.coins - defS.battleCoins : 0) }, flagDown,
    stars: perfectWeeks + (kid.starGifts || 0), math: mathS, english: engS, bank: bankS, trips: tripS, defense: defS, lab: labS, reading: readS,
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
      battles: (input.battles || []).filter(x => before(x.day)), repairs: (input.repairs || []).filter(x => before(x.day)) }).earnedBy;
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
export const tripCoins = (type, days, upgrade, cfg) => type.coinsPerDay * days + cfg.settings.upgradeBonusPerTrip * (upgrade || 0);
// FNV-1a: a stable number in [0, 1) from a string, so the same trip record always brings the same find.
const hash01 = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
export function tripFind(t, cfg) {
  const s = cfg.settings, key = String(t.at) + t.itemId, pool = cfg.finds.filter(f => f.type === t.type);
  const rarities = Object.entries(s.rarityWeights).filter(([r]) => (r !== 'legendary' || t.days >= s.legendaryMinDays) && pool.some(f => f.rarity === r));
  let x = hash01(key) * rarities.reduce((a, [, w]) => a + w, 0), rarity = rarities[0][0];
  for (const [r, w] of rarities) { if (x < w) { rarity = r; break; } x -= w; }
  const of = pool.filter(f => f.rarity === rarity);
  return of[Math.floor(hash01(key + '#') * of.length)];
}
// trips: [{ id, itemId, type, days, day, claimedDay?, at }]; upgrades: { itemId: level }
export function tripsState(trips, cfg, upgrades = {}, today = ymd()) {
  const s = cfg.settings, types = Object.fromEntries(cfg.types.map(t => [t.id, t]));
  const back = trips.filter(t => tripBack(t, today) && types[t.type]).sort((a, b) => String(a.at).localeCompare(String(b.at)));
  const per = {}, left = {}, found = new Set();
  let coins = 0;
  for (const t of back) { // coins land on the return day, at most dailyCapCoins a day
    const end = tripEnd(t), want = tripCoins(types[t.type], t.days, upgrades[t.itemId], cfg);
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
export function routineFixed(cfg, prefs, day) {
  if (prefs?.overrides?.[day]) return prefs.overrides[day];
  return routineTemplate(prefs?.templates?.length ? prefs.templates : cfg.templates, day)?.items || [];
}
// The day = fixed template items + Mark's free items from plan/{day}, by time; overlapping ones are marked, not blocked.
export function routineDay(cfg, prefs, plan, day) {
  const acts = Object.fromEntries(cfg.activities.map(a => [a.id, a]));
  const items = [...routineFixed(cfg, prefs, day).map(i => ({ ...i, fixed: true })), ...(plan?.items || []).map((i, n) => ({ ...i, fixed: false, n }))]
    .filter(i => acts[i.a]).map(i => ({ ...i, act: acts[i.a], from: toMin(i.start), to: toMin(i.start) + acts[i.a].dur }))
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
    else if (bal[w.jar] != null) {
      const v = Math.min(w.amount, bal[w.jar]);
      bal[w.jar] -= v;
      if (w.type === 'move' && bal[w.to] != null) bal[w.to] += v;
    }
  }
  return bal;
}
// Weeks to the dream at the average «save» income of the last 4 weeks; null when there is no income to go by.
export function jarWeeks(cfg, wallet, prefs, saved, price, today) {
  if (saved >= price) return 0;
  const from = addDays(today, -27);
  const got = wallet.filter(w => w.type === 'in' && w.day >= from && w.day <= today)
    .reduce((a, w) => a + (w.split || splitIn(w.amount, jarPcts(cfg, prefs))).save, 0);
  return got ? Math.ceil((price - saved) / (got / 4)) : null;
}

// ---------- Bookshelf (reading.json): Academy XP per reading day, trophies per confirmed book ----------
export const clipTitle = s => String(s || '').trim().slice(0, 80);
// Built-in trophies + the ones from reading.json, all on the same 20-coin mechanism.
export const allTrophies = cfg => [...TROPHIES, ...(cfg?.trophies || []).map(t => ({ id: t.id, icon: t.icon, name: t.title, books: t.count }))];
export function readingState(books, reading, cfg, today) {
  const days = new Set(reading.filter(r => r.day && r.day <= today).map(r => r.day)); // a day counts once, however many records
  const done = Object.values(books).filter(b => b.status === 'done').length;
  // shortcut: reading.json says xpBranch "mind", the game's Academy branch is "rozum"; map unknown names to it
  const branch = BRANCH_BUILDING[cfg.settings.xpBranch] ? cfg.settings.xpBranch : 'rozum';
  return { days, done, branch, xp: days.size * cfg.settings.xpPerReadingDay, readToday: days.has(today),
    trophies: Object.fromEntries(cfg.trophies.map(t => [t.id, done >= t.count])) };
}

// ---------- Ask the advisor (worker/): page-memory history, request body, a record for parents ----------
export const CHAT_KEEP = 6, CHAT_Q_MAX = 600, CHAT_A_MAX = 1500;
export const chatTrim = msgs => msgs.slice(-CHAT_KEEP);
export const chatBody = (advisor, msgs) => ({ advisor, messages: chatTrim(msgs).map(({ role, content }) => ({ role, content })) });
export const chatRecord = (day, advisor, q, a, at) => ({ day, advisor, q: String(q).slice(0, CHAT_Q_MAX), a: String(a).slice(0, CHAT_A_MAX), at });
export const chatError = status => status === 429 ? 'На сьогодні питань досить, завтра спитаєш ще 🌙' : 'Радник зараз недоступний 🙈';
// voice: dictated text grows from finished pieces plus the current guess; answers are read sentence by sentence
export const joinSpeech = (...parts) => parts.map(p => String(p || '').trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ').slice(0, 300);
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
