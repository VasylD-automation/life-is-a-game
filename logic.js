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
];

// habits: {id: habit}, log: {date: {habitId: entry}}, spend: [{price}], kid: {startDate, settings, starGifts}
export function compute({ habits, log, spend = [], kid = {}, today = ymd() }) {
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
  const trophyOk = {
    first: total > 0, morning7: bestSila >= 7, iron: bestSila >= 30, scholar: scholarWeeks > 0,
    engineer: inzhDone > 0, builder: lvls.some(l => l >= 3), commander: lvls.every(l => l >= 3),
    hundred: total >= 100, perfect: perfectWeeks > 0, legend: lvls.some(l => l >= 10),
  };
  const trophies = TROPHIES.filter(t => trophyOk[t.id]).map(t => t.id);

  const earned = total * COINS.mission + streakBonuses * COINS.streak7 + trophies.length * COINS.trophy;
  const spent = spend.reduce((a, s) => a + (s.price || 0), 0);

  // Visual-only morale flag: down if the last active morning mission before today was missed, up again once done
  const lastActive = h => { for (let s = addDays(today, -1); s >= start && s >= addDays(today, -31); s = addDays(s, -1)) if (isActive(h, s)) return s; };
  const flagDown = sila.some(h => { const s = lastActive(h); return s && !done(h, s) && !done(h, today); });

  return {
    xp, lv, heroLevel: lvls.reduce((a, b) => a + b, 0), total, streaks,
    perfectWeeks, trophies, coins: earned - spent, earned, spent, flagDown,
    stars: perfectWeeks + (kid.starGifts || 0),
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
