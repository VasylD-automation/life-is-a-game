import { firebaseConfig, PARENT_UID, KID_UID, KID_ID, loadSdk } from './firebase-config.js';
import { compute, unlocks, upgradePrice, ymd, addDays, weekday, weekStart, nextLevelXp, LEVELS, TROPHIES, DREAM_STARS, COINS_PER_DAY, makeProblem, mathState, masteryCoins, weeklyEarnings, tripCandidates, canStartTrip, tripCoins, tripEnd, daysBetween, reviewCard, englishQueue, englishState, depositValue, markArmy, battleCoins, repairCost, weekId, routineDay, routineNow, routineFixed, canPlan, planOwnCount, planOwnItems, itemId, rtTickOpen, doneItems, itemAddedAt, toMin, fromMin, jarPcts, splitIn, jarBalances, jarWeeks, clipTitle, allTrophies, chatBody, chatTrim, chatRecord, chatError, joinSpeech, joinSpeechMax, bookColor, spineHeight, bookFace, spineFace, bookRef, refOf, growthFacts, plural, retellList, sentences, weekFoe, placeOk, onBreak, RETIRED_HABITS, routineOwn, walletKidCan, routineTemplate } from './logic.js';
import { AI_URL } from './ai-config.js';
import { setup, legalMoves, makeMove, status, inCheck, bestMove, sqName } from './chess.js';

const DEMO = new URLSearchParams(location.search).has('demo');
const fb = DEMO ? await import('./demo.js') : await loadSdk();
const app = fb.initializeApp(firebaseConfig);
const auth = fb.getAuth(app), db = fb.getFirestore(app);
// Second app instance = parent session on the kid's tablet (kid stays logged in), opened behind a PIN.
const papp = DEMO ? app : fb.initializeApp(firebaseConfig, 'parent');
const pauth = fb.getAuth(papp), pdbSecondary = fb.getFirestore(papp);
const [catalog, dreamLib, honorLib, mathCfg, engCfg, exCfg, defCfg, labCfg, rtCfg, finCfg, readCfg, trophyCfg, legoCfg] = await Promise.all(['catalog.json', 'dreams.json', 'honor.json', 'math.json', 'english.json', 'expeditions.json', 'defense.json', 'lab.json', 'routine.json', 'finance.json', 'reading.json', 'trophies.json', 'lego.json'].map(u => fetch(u).then(r => r.json())));

const S = { screen: 'base', kid: null, habits: {}, log: {}, spend: [], inventory: {}, dreams: {}, honor: {}, honorOpen: new Set(), math: {}, ms: null, words: {}, english: {}, es: null, bank: {}, yard: null, spark: null, trips: {}, tp: null, seenTrips: new Set(), battles: {}, repairs: {}, game: null, lab: {}, labTrack: null, labM: null, plans: {}, rtPrefs: null, rtDay: 'today', rtSel: null, rtEdit: null, rtOv: null, fhonor: {}, wallet: {}, jarPrefs: null, jarGoal: null, finTab: 'principles', books: {}, reading: {}, chats: {}, retells: {}, tell: null, chat: { adv: null, msgs: [], busy: false, err: '', left: null, book: null }, builds: {}, myRt: null, photos: {}, legoT: null, fin: null, role: null, user: null,
  kidId: KID_ID, parentUser: null, parentOpen: false, shopTab: 'hero', dreamCat: 'transport', hint: 0, ptab: 'today' };
let C = null, U = null; // computed state + unlocks
if (DEMO) window.S = S; // ?demo: lets you set up a position from the console
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const iso = () => new Date().toISOString();
const today = () => ymd();
const kref = (d, ...p) => fb.doc(d, 'kids', S.kidId, ...p);
const kcol = (d, ...p) => fb.collection(d, 'kids', S.kidId, ...p);
const pdb = () => S.role === 'parent' ? db : pdbSecondary;
const puid = () => S.role === 'parent' ? S.user.uid : S.parentUser?.uid;
const BR = { sila: { icon: '⚔️', name: 'Сила', b: 'barracks' }, rozum: { icon: '📜', name: 'Розум', b: 'academy' }, inzh: { icon: '⚙️', name: 'Інженер', b: 'workshop' } };
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const SHOP_TABS = { hero: ['🦸', 'Герой', ['outfit', 'gadget']], vehicle: ['🚜', 'Техніка', ['vehicle']], farm: ['🐔', 'Ферма', ['farm']], decor: ['🌳', 'Декор', ['decor']] };
// shortcut: gadgets live next to outfits, family next to decor; change here if the art folders change
const FOLDER = { outfit: 'outfits', gadget: 'outfits', vehicle: 'vehicles', farm: 'decor', decor: 'decor' };
const TROPHY_LIST = allTrophies(readCfg, trophyCfg);
const TROPHY_HOW = { first: 'перша галочка', morning7: '7 днів зарядки поспіль', iron: '30 днів зарядки поспіль', scholar: 'школа й домашка весь тиждень',
  engineer: 'перша місія Лабораторії', builder: 'будівля 3-го рівня', commander: 'усі будівлі 3-го рівня', hundred: '100 галочок',
  perfect: 'усі місії тижня', legend: 'будівля 10-го рівня',
  bankFirst: 'перший вклад у банк', bankInterest: 'перші відсотки', bankPatient: 'вклад пролежав 4 тижні', bankBanker: '500 🪙 відсотків разом' };
// trophies.json groups on the cabinet screen, by metric
const TROPHY_THEMES = { '✅ Звички': ['checks_total', 'streak_charge', 'perfect_weeks'], '🏰 База й досвід': ['xp_total', 'building_max_level', 'building_min_level', 'techs_done'],
  '🚜 Техніка й походи': ['vehicles_owned', 'trips_total', 'longest_trip_days'], '🛡️ Оборона': ['battles_won', 'defense_level_won', 'battles_clean_won', 'factions_beaten'],
  '🧠 Навчання': ['words_known', 'math_solved', 'lab_done'], '📚 Читання': ['reading_days', 'reading_minutes', 'retells_total'],
  '🗓️ Планування й запитання': ['plan_days', 'advisor_questions'], '🧱 LEGO': ['lego_done', 'lego_levels'] };
const SHAPES = ['shield', 'circle', 'star', 'hex', 'diamond'];
const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#212121', '#00acc1'];
const SYMBOLS = ['⚡', '🔨', '⭐', '🦁', '🐺', '🦅', '🐉', '⚓', '🚀', '🔥', '❄️', '👑', '☢️', '⚠️'];
const ADVISORS = ['Тьома', 'Матвій', 'Давид'];

// ---------- pictures: PNG when it exists, emoji placeholder otherwise ----------
const noImg = new Set(), okImg = new Set();
Object.assign(window, { noImg, okImg });
function pic(path, emoji, cls = '') {
  const url = new URL(`assets/${path}`, location.href).href;
  const img = noImg.has(url) ? '' : `<img src="${url}" alt="" onload="okImg.add(this.src);this.parentNode.classList.add('ok')" onerror="noImg.add(this.src);this.remove()">`;
  return `<span class="pic ${cls} ${okImg.has(url) ? 'ok' : ''}">${img}<i>${emoji}</i></span>`;
}
// Each level has its own stage picture; the branch emoji stands in until the PNG exists.
const buildingPic = (b, lvl, cls) => pic(`buildings/${b.stages[lvl] ?? Object.values(b.stages).at(-1)}`, BR[b.branch]?.icon || '🏠', cls);
const stageName = (b, lvl) => b.stageNames?.[lvl - 1] ?? b.name;
const flagPic = down => pic(`buildings/${catalog.flag[down ? 'down' : 'up']}`, catalog.flag.icon, `md flag ${down ? 'down' : ''}`);
// Too far ahead (a building level beyond current + 2): show as a silhouette without price to keep the shop light.
const farAhead = it => it.requires.some(r => r.building && r.level > (C.lv[r.building] || 0) + 2);
const itemPic = (it, up = 0, cls) => pic(`${FOLDER[it.category] || 'decor'}/${it.images[Math.min(up, it.images.length - 1)]}`, it.icon || '📦', cls);
const alloy = s => S.kid?.alloyName ? String(s).replace(/секретн(ий|ого) сплав(у)?/gi, S.kid.alloyName) : s;
const itemName = it => alloy(S.inventory[it.id]?.customName || it.name);
const building = id => catalog.buildings.find(b => b.id === id);
const owned = it => it.price === 0 || !!S.inventory[it.id];
const reqText = r => r.tech ? `📜 ${alloy(catalog.tech.find(t => t.id === r.tech)?.name)}` : `${building(r.building)?.name} ${r.level}`;

// ---------- effects ----------
let actx;
function sound(notes, type = 'triangle') {
  try {
    actx ||= new AudioContext();
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.09;
      o.type = type; o.frequency.value = f; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.start(t); o.stop(t + 0.26);
    });
  } catch { /* no audio: game still works */ }
}
const SND = { tick: [523, 659, 784], untick: [392, 330], buy: [880, 1175, 1568], fanfare: [523, 659, 784, 1047, 784, 1047], no: [200] };
function confetti(n = 40) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('span');
    s.className = 'confetti'; s.textContent = ['🎉', '⭐', '✨', '🪙', '🎊'][i % 5];
    s.style.left = Math.random() * 100 + 'vw';
    $('#fx').append(s);
    s.animate([{ transform: 'translateY(-10vh) rotate(0)' }, { transform: `translateY(110vh) rotate(${Math.random() * 720}deg)` }],
      { duration: 1500 + Math.random() * 1500, easing: 'ease-in' }).onfinish = () => s.remove();
  }
}
function fly(fromEl, emoji, toSel) {
  const a = fromEl.getBoundingClientRect(), b = $(toSel)?.getBoundingClientRect();
  if (!b) return;
  const s = document.createElement('span');
  s.className = 'flyer'; s.textContent = emoji;
  s.style.left = a.left + a.width / 2 + 'px'; s.style.top = a.top + a.height / 2 + 'px';
  $('#fx').append(s);
  s.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(${b.left - a.left - a.width / 2}px, ${b.top - a.top - a.height / 2}px) scale(2.2)`, offset: .6 },
    { transform: `translate(${b.left - a.left - a.width / 2}px, ${b.top - a.top - a.height / 2}px) scale(.4)`, opacity: 0 }], { duration: 900, easing: 'ease-in-out' }).onfinish = () => s.remove();
}
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  $('#fx').append(t); setTimeout(() => t.remove(), 2600);
}
const modal = html => { $('#modal').innerHTML = `<div class="sheet">${html}<button class="big ghost" data-a="close">✖️</button></div>`; $('#modal').hidden = false; };
const closeModal = () => { $('#modal').hidden = true; $('#modal').innerHTML = ''; };

// ---------- auth + data ----------
let unsubs = [];
fb.onAuthStateChanged(pauth, u => { S.parentUser = u; });
fb.onAuthStateChanged(auth, async user => {
  unsubs.forEach(u => u()); unsubs = []; S.user = user; S.kid = null;
  if (!user) return renderLogin();
  try {
    let me = await fb.getDoc(fb.doc(db, 'users', user.uid));
    if (!me.exists() && user.uid === PARENT_UID) { await seed(); me = await fb.getDoc(fb.doc(db, 'users', user.uid)); }
    if (!me.exists()) return renderMsg('🙂', 'Попроси тата один раз увійти в гру на своєму телефоні — і все запрацює.');
    S.role = me.data().role; S.kidId = me.data().kidId || KID_ID;
  } catch (e) { return renderMsg('⚠️', 'Не вдалося завантажити дані: ' + e.message); }
  const asMap = (key, f = d => d.data()) => snap => { S[key] = Object.fromEntries(snap.docs.map(d => [d.id, f(d)])); render(); };
  unsubs = [
    fb.onSnapshot(kref(db), s => { S.kid = s.data(); render(); }),
    fb.onSnapshot(kcol(db, 'habits'), asMap('habits')),
    fb.onSnapshot(kcol(db, 'log'), asMap('log')),
    fb.onSnapshot(kcol(db, 'inventory'), asMap('inventory')),
    fb.onSnapshot(kcol(db, 'dreams'), asMap('dreams')),
    fb.onSnapshot(kcol(db, 'honor'), asMap('honor')),
    fb.onSnapshot(kcol(db, 'math'), asMap('math')),
    fb.onSnapshot(kcol(db, 'words'), asMap('words')),
    fb.onSnapshot(kcol(db, 'english'), asMap('english')),
    fb.onSnapshot(kcol(db, 'bank'), asMap('bank')),
    fb.onSnapshot(kcol(db, 'trips'), asMap('trips')),
    fb.onSnapshot(kcol(db, 'battles'), asMap('battles')),
    fb.onSnapshot(kcol(db, 'repairs'), asMap('repairs')),
    fb.onSnapshot(kcol(db, 'lab'), asMap('lab')),
    fb.onSnapshot(kcol(db, 'plan'), asMap('plans')),
    fb.onSnapshot(kcol(db, 'financeHonor'), asMap('fhonor')),
    fb.onSnapshot(kcol(db, 'wallet'), asMap('wallet')),
    fb.onSnapshot(kcol(db, 'books'), asMap('books')),
    fb.onSnapshot(kcol(db, 'reading'), asMap('reading')),
    fb.onSnapshot(kcol(db, 'chat'), asMap('chats')),
    fb.onSnapshot(kcol(db, 'retells'), asMap('retells')),
    fb.onSnapshot(kcol(db, 'builds'), asMap('builds')),
    fb.onSnapshot(kref(db, 'prefs', 'myRoutine'), s => { S.myRt = s.data() || null; render(); }),
    fb.onSnapshot(kref(db, 'prefs', 'jars'), s => { S.jarPrefs = s.data() || null; render(); }),
    fb.onSnapshot(kref(db, 'prefs', 'jarGoal'), s => { S.jarGoal = s.data() || null; render(); }),
    fb.onSnapshot(kref(db, 'prefs', 'routine'), s => { S.rtPrefs = s.data() || null; render(); }),
    fb.onSnapshot(kref(db, 'prefs', 'english'), s => { S.engPrefs = s.data() || {}; render(); }),
    fb.onSnapshot(kcol(db, 'spend'), s => { S.spend = s.docs.map(d => ({ id: d.id, ...d.data() })); render(); }),
  ];
});

async function seed() {
  const b = fb.writeBatch(db);
  b.set(fb.doc(db, 'users', PARENT_UID), { name: 'Василь', role: 'parent', kidId: KID_ID });
  b.set(fb.doc(db, 'users', KID_UID), { name: 'Марк', role: 'child', kidId: KID_ID });
  b.set(fb.doc(db, 'kids', KID_ID), { name: 'Марк', createdAt: iso(), startDate: today(), baseName: 'Англія', heroName: 'Громовержець',
    outfitId: 'outfit_start', biome: 'forest', emblem: { shape: 'shield', color: '#e53935', symbol: '⚡' }, alloyName: '',
    advisors: { barracks: 'Тьома', academy: 'Матвій', workshop: 'Давид' }, settings: { breaks: [] }, starGifts: 0, goalItem: null,
    parentHabits: [] });
  const all = [1, 2, 3, 4, 5, 6, 7], wd = [1, 2, 3, 4, 5];
  const habits = {
    morning: { title: 'Зарядка', icon: '☀️', branch: 'sila', xp: 15, days: all, needsParent: false, active: true, order: 1 },
    school: { title: 'Був у школі', icon: '🏫', branch: 'rozum', xp: 10, days: wd, needsParent: false, active: true, order: 2 },
    homework: { title: 'Домашка', icon: '📚', branch: 'rozum', xp: 10, days: wd, needsParent: false, active: true, order: 3 },
  };
  for (const [id, h] of Object.entries(habits)) b.set(fb.doc(db, 'kids', KID_ID, 'habits', id), h);
  await b.commit();
}

// ---------- render ----------
function renderLogin() {
  $('#app').innerHTML = `<div class="center login">
    <div class="logo">🛡️⚡</div><h1>Життя — це гра</h1>
    <input id="em" type="email" placeholder="📧 Пошта" autocomplete="username">
    <input id="pw" type="password" placeholder="🔑 Пароль" autocomplete="current-password">
    <button class="big go" data-a="login">▶️ Увійти</button><p id="err"></p></div>`;
}
const renderMsg = (icon, text) => { $('#app').innerHTML = `<div class="center"><div class="logo">${icon}</div><p class="msg">${esc(text)}</p><button class="big ghost" data-a="logout">🚪 Вийти</button></div>`; };

let renderQueued = false;
function render() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => { renderQueued = false; draw(); });
}
const calcInput = () => ({ habits: S.habits, log: S.log, spend: S.spend, kid: S.kid, today: today(), math: Object.values(S.math), mathCfg,
  cards: S.words, english: Object.values(S.english), englishCfg: engCfg, bank: Object.values(S.bank), bankCfg: catalog.bank,
  trips: tripsArr(), tripsCfg: exCfg, inventory: S.inventory,
  battles: battlesArr(), repairs: Object.values(S.repairs), defenseCfg: defCfg, lab: S.lab, labCfg, books: S.books, reading: Object.values(S.reading), readingCfg: readCfg,
  chats: Object.values(S.chats), retells: Object.values(S.retells), plans: planDocs(), builds: Object.values(S.builds), legoCfg, trophiesCfg: trophyCfg, catalog,
  routineCfg: rtCfg, rtPrefs: S.rtPrefs, myRoutine: S.myRt });
// plannedAt comes as a Firestore Timestamp (null while the server time is pending); logic wants a Date
const planDocs = () => Object.fromEntries(Object.entries(S.plans).map(([d, p]) => [d, p?.plannedAt?.toDate ? { ...p, plannedAt: p.plannedAt.toDate() } : p]));
const tripsArr = () => Object.entries(S.trips).map(([id, t]) => ({ id, ...t }));
function draw() {
  if (!S.kid) return;
  C = compute(calcInput());
  U = unlocks(catalog, C.lv);
  if (!$('#main')) $('#app').innerHTML = `<header id="top"></header><main id="main"></main><nav id="nav"></nav>`;
  document.body.dataset.biome = S.kid.biome || 'forest';
  // Biome picture over the gradient; a missing PNG simply leaves the gradient visible.
  const bg = catalog.biomes.find(b => b.id === document.body.dataset.biome)?.image;
  document.body.style.setProperty('--bg', bg ? `url("assets/backgrounds/${bg}")` : 'none');
  const silaId = Object.keys(C.streaks).find(id => S.habits[id].branch === 'sila'), sila = C.streaks[silaId];
  $('#top').innerHTML = `
    <span class="res" id="r-sila">⚔️ ${C.xp.sila}</span><span class="res" id="r-rozum">📜 ${C.xp.rozum}</span><span class="res" id="r-inzh">⚙️ ${C.xp.inzh}</span>
    <span class="res coin" id="r-coins">🪙 ${C.coins}</span><span class="res">🦸 ${C.heroLevel}</span>
    ${sila ? `<span class="res">🔥 ${sila.cur}${sila.shield ? ' 🛡️' : ''}</span>` : ''}<span class="res">⭐ ${C.stars}</span>`;
  const nav = [['base', '🏠', 'База'], ['today', '✅', 'Сьогодні'], ['math', '🧮', 'Тренування'], ['english', '🇬🇧', 'Англійська'], ['books', '📚', 'Книжки'], ['ask', '💬', 'Спитай'], ['lego', '🧱', 'Збудуй'], ['map', '🗺️', 'Експедиції'], ['defense', '🛡️', 'Оборона'], ['trophies', '🏆', 'Кубки'], ['routine', '🗓️', 'Розпорядок'], ['lab', '🔬', 'Лабораторія'], ['tech', '🔬', 'Технології'],
    ['shop', '🛒', 'Магазин'], ['hero', '🦸', 'Герой'], ['dreams', '🌈', 'Мрії'], ['finance', '💰', 'Фінанси'], ['honor', '🛡️', 'Кодекс'], ['parent', '👨', 'Тато']];
  const left = C.todayHabits.filter(h => !h.needsParent && !S.log[today()]?.[h.id]).length;
  $('#nav').innerHTML = nav.map(([id, i, t]) => `<button class="${S.screen === id ? 'on' : ''}" data-a="go" data-v="${id}">${i}<small>${t}</small>${id === 'today' && left ? `<b class="badge">${left}</b>` : ''}</button>`).join('');
  if (S.screen === 'parent' && !S.parentOpen) S.screen = 'base';
  if (MIC && S.screen !== MIC.box.screen) micAbort(); // no recording or reading on other screens
  if (S.screen !== 'ask' && SAYING != null) sayStop();
  $('#main').innerHTML = SCREENS[S.screen]();
  checkCelebrations();
  checkTrips();
  animateMove();
}

const SCREENS = {
  base() {
    const k = S.kid, hints = advice();
    const [who, text] = hints[S.hint % hints.length];
    const outfit = catalog.items.find(i => i.id === k.outfitId) || catalog.items[0];
    const gadgets = catalog.items.filter(i => i.category === 'gadget' && S.inventory[i.id]);
    const goal = catalog.items.find(i => i.id === k.goalItem);
    return `<section class="base">
      <h1 class="basename">${emblem(k.emblem)} ${esc(k.baseName || 'Моя база')}</h1>
      <div class="advisor" data-a="hint"><b>🧑 ${esc(who)}:</b> ${esc(text)}</div>
      ${weekHonor()}
      <div class="map">
        ${catalog.buildings.map(b => buildingCard(b)).join('')}${bankCard()}
        <div class="hero" data-a="go" data-v="hero"><span class="herorow">${itemPic(outfit, 0, 'xl')}${gadgets.map(g => itemPic(g, S.inventory[g.id].upgrade, 'lg')).join('')}</span>
          <b>${esc(k.heroName || 'Герой')}</b><span class="family">${catalog.family.map(f => pic(`decor/${f.images[0]}`, f.icon, 'sm')).join('')}</span></div>
      </div>
      ${goal && !owned(goal) ? `<div class="goal" data-a="item" data-v="${goal.id}">🎯 ${itemPic(goal, 0, 'sm')} <b>${esc(itemName(goal))}</b> ${bar(C.coins, goal.price)} 🪙 ${Math.max(0, C.coins)}/${goal.price}</div>` : ''}
      <div class="yards">${catalog.yards.map(y => { const its = yardItems(y.id); return `<button class="yardsign" data-a="yard" data-v="${y.id}"><span>${y.icon}</span><b>${esc(y.name)}</b><small>${its.filter(owned).length}/${its.length}</small></button>`; }).join('')}</div>
      <button class="big go" data-a="go" data-v="math">🧮 Тренування</button>
      <button class="big go" data-a="go" data-v="english">🇬🇧 Англійська</button>
      <button class="big go" data-a="go" data-v="map">🗺️ Експедиції</button>
      <button class="big go" data-a="go" data-v="defense">🛡️ Оборона</button>
      <button class="big go" data-a="go" data-v="routine">🗓️ Розпорядок дня</button>
      <button class="big go" data-a="go" data-v="finance">💰 Фінанси</button>
      <button class="big go" data-a="go" data-v="ask">💬 Спитай радника</button>
      <button class="big ghost" data-a="show">📸 Показати друзям</button>
    </section>`;
  },
  today() {
    const day = S.log[today()] || {};
    if (!C.todayHabits.length) return `<div class="center"><div class="logo">🏖️</div><p class="msg">Сьогодні вихідний від місій!</p></div>`;
    return `<h2>Місії на сьогодні</h2><div class="missions">${C.todayHabits.map(h => {
      const e = day[h.id], done = !!e && (!h.needsParent || e.confirmedBy), st = C.streaks[h.id];
      return `<button class="mission ${done ? 'done' : ''} b-${h.branch}" data-a="tick" data-v="${h.id}">
        <span class="mi">${esc(h.icon)}</span><span class="mt">${esc(h.title)}</span>
        <span class="mx">+${h.xp} ${BR[h.branch]?.icon || ''} +10 🪙</span>
        ${st ? `<span class="ms">🔥 ${st.cur}${st.shield ? ' 🛡️' : ''}</span>` : ''}
        ${h.needsParent && !done ? '<span class="ms">👨 тато підтвердить</span>' : ''}
        <span class="check">${done ? '✅' : '⬜'}</span></button>`;
    }).join('')}</div>`;
  },
  trophies() {
    const M = C.metrics, goals = TROPHY_LIST.filter(t => t.metric), cup = t => { const on = C.trophies.includes(t.id), v = M[t.metric];
      return `<div class="card trophy ${on ? '' : 'locked'}"><span class="pic xl"><i>${t.icon}</i></span><b>${esc(t.name)}</b><small>${esc(t.desc)}</small>
        <small>${on ? `✅ +${t.coins} 🪙` : v != null ? `${Math.min(v, t.n)} / ${t.n} · ${t.coins} 🪙` : `${t.coins} 🪙`}</small></div>`; };
    const themes = Object.entries(TROPHY_THEMES).map(([title, ms]) => [title, goals.filter(t => ms.includes(t.metric))]).filter(([, l]) => l.length);
    return `<h2>🏆 Шафа з кубками <small>${C.trophies.length} 🏆</small></h2>
      <h3>⭐ Перші кубки</h3><div class="grid">${TROPHY_LIST.filter(t => !t.metric).map(t => {
      const on = C.trophies.includes(t.id);
      return `<div class="card trophy ${on ? '' : 'locked'}">${t.id === 'engineer' ? pic('lab/lab_badge.png', t.icon, 'xl') : `<span class="pic xl"><i>${t.icon}</i></span>`}<b>${t.name}</b><small>${TROPHY_HOW[t.id] || `${t.books} ${plural(t.books, 'прочитана книжка', 'прочитані книжки', 'прочитаних книжок')}`}</small></div>`;
    }).join('')}${C.math.trained.map(id => { const k = skillOf(id); return `<div class="card trophy"><span class="pic xl"><i>🏅</i></span><b>Майстер: ${esc(k.name)}</b><small>${k.icon} 🧮</small></div>`; }).join('')}${C.english.milestones.map(n => `<div class="card trophy"><span class="pic xl"><i>📚</i></span><b>Знаю ${n} ${plural(n, 'слово', 'слова', 'слів')}</b><small>🇬🇧</small></div>`).join('')}${[...C.trips.trophies, ...C.defense.trophies].map(t => `<div class="card trophy"><span class="pic xl"><i>${t.icon}</i></span><b>${esc(t.name)}</b><small>📦 +${t.coins} 🪙</small></div>`).join('')}</div>
      ${themes.map(([title, list]) => `<h3>${title} <small>${list.filter(t => C.trophies.includes(t.id)).length}/${list.length}</small></h3><div class="grid">${list.map(cup).join('')}</div>`).join('')}`;
  },
  tech() {
    return `<h2>🔬 Технології <small>Академія ${C.lv.academy}</small></h2><div class="tree">${catalog.techBranches.map(br => `
      <div class="branch"><h3>${br.icon} ${br.name}</h3>${catalog.tech.filter(t => t.branch === br.id).sort((a, b) => a.academy - b.academy).map(t => {
        const st = U.tech.has(t.id) ? 'open' : t.academy <= C.lv.academy + 1 ? 'next' : 'far';
        return `<button class="node ${st}" data-a="tech" data-v="${t.id}">${st === 'far' ? '❓' : br.icon}<b>${st === 'far' ? '???' : esc(t.kidNamed && S.kid.alloyName ? S.kid.alloyName : t.name)}</b>${st === 'open' ? '' : `<small>📜 Академія ${t.academy}</small>`}</button>`;
      }).join('')}</div>`).join('')}</div>`;
  },
  shop() {
    const [, , cats] = SHOP_TABS[S.shopTab];
    const rank = i => U.items.has(i.id) ? 0 : farAhead(i) ? 2 : 1; // available, then locked with a condition, then silhouettes
    const list = catalog.items.filter(i => cats.includes(i.category)).map((i, n) => [i, n]).sort(([a, x], [b, y]) => rank(a) - rank(b) || x - y);
    return `<div class="tabs">${Object.entries(SHOP_TABS).map(([id, [i, t]]) => `<button class="${S.shopTab === id ? 'on' : ''}" data-a="shopTab" data-v="${id}">${i} ${t}</button>`).join('')}</div>
      <div class="grid">${list.map(([i]) => shopCard(i)).join('')}</div>`;
  },
  hero() {
    const k = S.kid, outfits = catalog.items.filter(i => i.category === 'outfit' && owned(i));
    const e = k.emblem || {};
    return `<h2>🦸 Гардероб і база</h2>
      <div class="row"><label>🦸 Ім'я героя <input data-c="heroName" value="${esc(k.heroName)}" maxlength="24"></label>
      <label>🏰 Назва бази <input data-c="baseName" value="${esc(k.baseName)}" maxlength="24"></label></div>
      <h3>👕 Костюм</h3><div class="grid">${outfits.map(o => `<button class="card ${k.outfitId === o.id ? 'sel' : ''}" data-a="wear" data-v="${o.id}">${itemPic(o, 0, 'lg')}<b>${esc(alloy(o.name))}</b></button>`).join('')}
        <button class="card" data-a="go" data-v="shop">🛒<b>Ще костюми</b></button></div>
      <h3>🗺️ Місцевість</h3><div class="chips">${catalog.biomes.map(b => `<button class="${k.biome === b.id ? 'on' : ''}" data-a="set" data-f="biome" data-v="${b.id}">${b.icon} ${esc(b.name)}</button>`).join('')}</div>
      <h3>${emblem(e)} Емблема</h3>
      <div class="chips">${SHAPES.map(s => `<button class="${e.shape === s ? 'on' : ''}" data-a="emblem" data-f="shape" data-v="${s}">${emblem({ ...e, shape: s })}</button>`).join('')}</div>
      <div class="chips">${COLORS.map(c => `<button class="${e.color === c ? 'on' : ''}" data-a="emblem" data-f="color" data-v="${c}"><span class="dot" style="background:${c}"></span></button>`).join('')}</div>
      <div class="chips">${SYMBOLS.map(s => `<button class="${e.symbol === s ? 'on' : ''}" data-a="emblem" data-f="symbol" data-v="${s}">${s}</button>`).join('')}</div>
      <h3>🧑 Радники</h3>${catalog.buildings.map(b => `<div class="chips"><span>${buildingPic(b, C.lv[b.id], 'sm')} ${b.name}:</span>${ADVISORS.map(a => `<button class="${k.advisors?.[b.id] === a ? 'on' : ''}" data-a="advisor" data-f="${b.id}" data-v="${a}">${a}</button>`).join('')}</div>`).join('')}`;
  },
  dreams() {
    const ds = Object.entries(S.dreams).map(([id, d]) => ({ id, ...d, ...dreamInfo(d) }));
    const active = ds.filter(d => d.status !== 'done').sort((a, b) => (b.main - a.main) || String(a.createdAt).localeCompare(b.createdAt));
    const done = ds.filter(d => d.status === 'done');
    const fill = starFill(active);
    return `<h2>🌈 Мої мрії <small>⭐ ${C.stars} ${plural(C.stars, 'зірка', 'зірки', 'зірок')} мрій</small></h2>
      <div class="board">${active.map(d => `<button class="dream ${d.main ? 'main' : ''}" data-a="dream" data-v="${d.id}">
        ${dreamPic(d, d.main ? 'xl' : 'lg')}<b>${esc(d.title)}</b>
        <span class="stars">${'⭐'.repeat(fill[d.id] || 0)}${'☆'.repeat(d.starsNeeded - (fill[d.id] || 0))}</span>
        <small>${d.status === 'wish' ? '⏳ чекає, поки тато погодить' : d.status === 'planned' ? `🗓️ ${esc(d.plannedDate)}` : ''}</small></button>`).join('')}
        ${active.length < 6 ? `<button class="dream add" data-a="dreamLib">➕<b>Додати мрію</b></button>` : ''}</div>
      ${done.length ? `<h3>✅ Здійснені мрії</h3><div class="grid">${done.map(d => `<div class="card done">${d.photoId ? photoImg(d.photoId, 'photo') : d.photoUrl ? `<img class="photo" src="${esc(d.photoUrl)}" alt="">` : dreamPic(d, 'lg')}<b>${esc(d.title)}</b><small>${esc((d.doneAt || '').slice(0, 10))}</small>
        ${photoBtn('dream:' + d.id, d.photoId ? '📷 Інше фото' : '📷 Фото', 'ghost')}</div>`).join('')}</div>` : ''}`;
  },
  math: mathScreen,
  english: englishScreen,
  yard: yardScreen,
  map: mapScreen,
  defense: defenseScreen,
  lab: labScreen,
  routine: routineScreen,
  finance: financeScreen,
  books: booksScreen,
  ask: askScreen,
  tell: tellScreen,
  lego: legoScreen,
  finds: findsScreen,
  bank: bankScreen,
  honor() {
    return `<h2>🛡️ Кодекс честі</h2><button class="big go" data-a="honorAdd">➕ Свій принцип</button>
      <div class="honor-list">${honorList().map(p => honorCard(p)).join('')}</div>`;
  },
  parent: parentScreen,
};

// ---------- math training (math.json): placement, skill tree, 10-problem drills ----------
const skillOf = id => mathCfg.skills.find(k => k.id === id);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function mathScreen() {
  const M = C.math, ms = S.ms, ss = mathCfg.session;
  if (ms?.summary) return ms.summary;
  if (ms) {
    const p = ms.problem, shown = ms.fb ? String(ms.fb.given) : ms.input || '?';
    const q = p.cmp ? esc(p.q).replace('?', `<span class="ans">${esc(ms.fb ? ms.fb.given : ms.input || '?')}</span>`)
      : p.word ? `${esc(p.q)}<div class="ansline">= <span class="ans">${esc(shown)}</span></div>` : `${esc(p.q)} = <span class="ans">${esc(shown)}</span>`;
    const keys = p.cmp ? ['<', '=', '>'] : ['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫'];
    return `<div class="drill"><div class="dots">${ms.queue.map((_, i) => `<span>${i < ms.results.length ? (ms.results[i] ? '✅' : '❌') : i === ms.results.length ? '🔵' : '⚪'}</span>`).join('')}</div>
      <p class="hint">${ms.mode === 'place' ? '🎯 Перевірка рівня' : `${skillOf(ms.skill).icon} ${esc(skillOf(ms.skill).name)}`}${ms.easy ? ' · 🌱 легше' : ''}</p>
      <div class="q ${p.word ? 'word' : ''}">${q}</div>
      ${ms.fb ? (ms.fb.ok ? '<div class="fb ok">✅ Правильно!</div>'
        : `<div class="fb no">Правильна відповідь: <b>${esc(String(p.answer).replace('-', '−'))}</b>${p.hint ? `<br>💡 ${esc(p.hint)}` : ''}</div><button class="big go" data-a="mnext">Далі ▶</button>`)
      : `<div class="keypad ${p.cmp ? 'cmp' : ''}">${keys.map(k => `<button data-a="key" data-v="${k}">${k}</button>`).join('')}${p.cmp ? '' : '<button class="go wide" data-a="key" data-v="✓">✓</button>'}</div>`}
      <button class="ghost" data-a="mquit">✖️ Вийти</button></div>`;
  }
  if (!M.placementDone) return `<div class="center"><div class="logo">🧮</div><h2>Перевірка рівня</h2>
    <p class="msg">Кілька прикладів від простих до складних — щоб знайти, з чого тобі почати. Можна помилятися!</p>
    <button class="big go" data-a="mplace">▶️ Почати</button></div>`;
  const left = ss.rewardedPerDay - M.rewardedToday;
  return `<h2>🧮 Тренування <small>освоєно ${M.mastered.size} з ${mathCfg.skills.length}</small></h2>
    <p class="hint">${left > 0 ? `🪙 Ще ${left} ${plural(left, 'тренування', 'тренування', 'тренувань')} сьогодні дадуть по ${ss.coins} 🪙` : 'Монети на сьогодні вже зібрано, тренуйся для сили 💪'}</p>
    <div class="tree">${mathCfg.branches.map(br => `<div class="branch"><h3>${br.icon} ${esc(br.name)}</h3>${mathCfg.skills.filter(k => k.branch === br.id).map(k => {
      const st = M.mastered.has(k.id) ? 'open' : M.open.has(k.id) ? 'avail' : 'far';
      return `<button class="node ${st} ${k.id === M.current ? 'cur' : ''}" data-a="mtrain" data-v="${k.id}">${st === 'far' ? '🔒' : k.icon}<b>${esc(k.name)}</b>
        <small>${st === 'open' ? '✅ освоєно' : k.id === M.current ? '⭐ почни тут' : esc(k.example)}</small></button>`;
    }).join('')}</div>`).join('')}</div>`;
}
function mathCtx() {
  const k = skillOf(S.ms.queue[S.ms.results.length]);
  return { cfg: mathCfg, easy: S.ms.easy, grow: 1.1 ** (C.math.runs[k.id] || 0), mastered: C.math.mastered, hero: S.kid.heroName };
}
const nextProblem = () => { S.ms.problem = makeProblem(skillOf(S.ms.queue[S.ms.results.length]), mathCtx()); S.ms.input = ''; S.ms.fb = null; };
function startMath(mode, skill) {
  const ss = mathCfg.session;
  let queue = mathCfg.placement.slice();
  if (mode === 'train') {
    const pool = [...C.math.mastered].filter(id => id !== skill && skillOf(id)?.gen.type !== 'mix');
    const review = pool.length ? Array.from({ length: ss.review }, () => pool[Math.floor(Math.random() * pool.length)]) : [];
    queue = shuffle([...Array(ss.size - review.length).fill(skill), ...review]);
  }
  S.ms = { mode, skill, queue, results: [], wrongRow: 0, easy: false };
  nextProblem(); S.screen = 'math'; render();
}
function checkAnswer(given) {
  const ms = S.ms, p = ms.problem, ok = String(given) === String(p.answer);
  ms.results.push(ok); ms.fb = { ok, given };
  ms.wrongRow = ok ? 0 : ms.wrongRow + 1;
  if (ms.wrongRow >= 3) ms.easy = true; // the rest of this drill gets easier
  if (ok) { sound(SND.tick); confetti(8); setTimeout(() => S.ms === ms && ms.fb && A.mnext(), 800); } else sound(SND.untick);
  render();
}
async function finishMath() {
  const ms = S.ms, ss = mathCfg.session, before = C.math, day = today();
  const b = fb.writeBatch(db), rec = data => b.set(fb.doc(db, 'kids', S.kidId, 'math', crypto.randomUUID()), { day, at: iso(), ...data });
  let html;
  if (ms.mode === 'place') {
    const firstWrong = ms.results.indexOf(false);
    ms.results.forEach((ok, i) => { if (firstWrong < 0 || i <= firstWrong) rec({ skill: ms.queue[i], correct: ok ? 1 : 0, total: 1, placement: true }); });
    const cur = firstWrong >= 0 ? skillOf(ms.queue[firstWrong]) : null;
    html = `<div class="center"><div class="logo">🎯</div><h1>Перевірку пройдено!</h1>
      <p class="msg">${cur ? `Почнемо з навички ${cur.icon} «${esc(cur.name)}».` : 'Усе правильно — вибирай будь-яку навичку!'}</p>
      <button class="big go" data-a="mdone">🌳 До дерева навичок</button></div>`;
  } else {
    const mine = ms.queue.map((id, i) => id === ms.skill && ms.results[i]), total = ms.queue.filter(id => id === ms.skill).length, correct = mine.filter(Boolean).length;
    rec({ skill: ms.skill, correct, total });
    const paid = before.rewardedToday < ss.rewardedPerDay, mastered = correct >= ss.masteryCorrect && !before.trained.includes(ms.skill);
    const opened = mastered ? mathCfg.skills.filter(k => k.requires === ms.skill && !before.open.has(k.id)) : [];
    const k = skillOf(ms.skill);
    html = `<div class="center summary"><div class="logo">${mastered ? '🏅' : '🧮'}</div><h1>${ms.results.filter(Boolean).length} з ${ms.results.length}</h1>
      <p class="msg">${paid ? `+${ss.coins} 🪙 · +${ss.xp} 📜` : 'Монети на сьогодні вже зібрано — тренуйся для сили 💪'}</p>
      ${mastered ? `<h1>Освоєно! ${k.icon} ${esc(k.name)}</h1><p class="msg">+${masteryCoins(k, mathCfg)} 🪙 · кубок «Майстер: ${esc(k.name)}»</p>` : ''}
      ${opened.length ? `<h3>🔓 Відкрилось</h3><div class="chips">${opened.map(o => `<span class="chip">${o.icon} ${esc(o.name)}</span>`).join('')}</div>` : ''}
      <div class="row"><button class="big go" data-a="mtrain" data-v="${ms.skill}">🔁 Ще раз</button><button class="big ghost" data-a="mdone">🌳 До дерева</button></div></div>`;
    if (mastered) { sound(SND.fanfare); confetti(60); } else sound(SND.buy);
  }
  try { await b.commit(); } catch (e) { toast('⚠️ ' + e.message); }
  ms.summary = html; render();
}

// ---------- yards: bought vehicles and farm live on their own backgrounds (catalog.yards, items[].yard) ----------
const yardItems = id => catalog.items.filter(i => i.yard === id);
function yardScreen() {
  const y = catalog.yards.find(x => x.id === S.yard);
  const its = yardItems(y.id), have = its.filter(owned).sort((a, b) => (S.inventory[a.id]?.slot ?? 0) - (S.inventory[b.id]?.slot ?? 0));
  // shortcut: items beyond the yard's slots are not drawn; add slots in catalog.json when a yard gets more items
  const placed = [...have, ...its.filter(i => !owned(i))].slice(0, y.slots.length).map((it, n) => ({ it, at: y.slots[n] }));
  const spark = S.spark; S.spark = null;
  return `<div class="yardbox"><button class="yardback" data-a="go" data-v="base">⬅ База</button><h2 class="yardname">${y.icon} ${esc(y.name)}</h2>
    <div class="yardwrap"><div class="yard ${y.shadow ? 'shadow' : ''} ${y.id === 'harbor' || y.id === 'farm' ? 'sway' : ''}" style="background-image:url('assets/backgrounds/${y.bg}');--a:${y.anchor ?? 0.85}">
    ${placed.sort((a, b) => a.at[1] - b.at[1]).map(({ it, at: [x, yy, sz] }, n) => {
      const mine = owned(it), up = S.inventory[it.id]?.upgrade || 0, away = C.trips.busy.has(it.id), fix = C.defense.down.has(it.id);
      return `<button class="spr ${mine && !away && !fix ? '' : 'sil'} ${spark === it.id ? 'spark' : ''}" data-a="yardItem" data-v="${it.id}"
        style="left:${x}%;top:${yy}%;width:${sz}%;--s:${sz};z-index:${Math.round(yy)};animation-delay:-${(n * 0.37) % 3}s">${itemPic(it, up, '')}
        ${fix ? '<small>🔧 в ремонті</small>' : away ? '<small>🧭 в поході</small>' : mine ? '' : `<small>??? ${farAhead(it) ? '' : `· ${it.price} 🪙`}</small>`}</button>`;
    }).join('')}
    </div></div></div>`;
}

// ---------- Expeditions (expeditions.json): map, trips, returns, finds ----------
const TYPE = Object.fromEntries(exCfg.types.map(t => [t.id, t]));
const RARITY = { common: 'звичайна', rare: '⭐ рідкісна', legendary: '🌟 легендарна' };
const whenBack = n => n <= 0 ? 'вже вдома' : n === 1 ? 'завтра' : `через ${n} ${plural(n, 'день', 'дні', 'днів')}`;
const findPic = (f, cls) => pic(`finds/${f.id}.png`, f.icon, cls);
function mapScreen() {
  const T = C.trips, n = exCfg.types.length;
  return `<h2>🗺️ Карта експедицій <button class="ghost" data-a="go" data-v="finds">📦 Знахідки ${T.found.size}/${exCfg.finds.length}</button></h2>
    <div class="tmap">${exCfg.types.map((ty, i) => {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2, open = yardItems(ty.yard).some(it => S.inventory[it.id]);
      const away = T.active.filter(t => t.type === ty.id).length;
      return `<button class="mpoint ${open ? '' : 'sil'}" data-a="mtype" data-v="${ty.id}" style="left:${50 + 34 * Math.cos(a)}%;top:${52 + 32 * Math.sin(a)}%">
        <span>${ty.icon}</span><b>${esc(ty.name)}</b><small>${open ? esc(ty.verb) : '🔒'}</small>${away ? `<i class="badge">🧭${away}</i>` : ''}</button>`;
    }).join('')}</div>
    <h3>🧭 У поході ${T.active.length}/${exCfg.settings.maxActive}</h3>
    ${T.active.map(t => { const it = catalog.items.find(i => i.id === t.itemId), ty = TYPE[t.type];
      return `<div class="prow">${itemPic(it, S.inventory[it.id]?.upgrade || 0, 'sm')} <b>${esc(itemName(it))}</b> → ${ty.icon} ${esc(ty.name)} · повернеться ${whenBack(daysBetween(today(), tripEnd(t)))}</div>`; }).join('') || '<p class="hint">Тапни точку на карті, щоб відправити техніку в похід</p>'}`;
}
function tripSheet() {
  const { type, item, days } = S.tp, ty = TYPE[type], it = catalog.items.find(i => i.id === item), up = S.inventory[item]?.upgrade || 0;
  modal(`${itemPic(it, up, 'xxl')}<h2>${esc(itemName(it))} → ${ty.icon} ${esc(ty.name)}</h2><p>На скільки днів?</p>
    <div class="presets days">${exCfg.settings.days.map(d => `<button class="${d === days ? 'go' : ''}" data-a="tdays" data-v="${d}">${d} ${plural(d, 'день', 'дні', 'днів')}<small>≈ ${Math.min(tripCoins(ty, d, up, exCfg, it.price), exCfg.settings.dailyCapCoins)} 🪙</small></button>`).join('')}</div>
    <button class="big go" data-a="tgo">🚀 Вирушити!</button>`);
}
function checkTrips() {
  const T = C.trips, list = T.unclaimed.filter(t => !S.seenTrips.has(t.id));
  if (!list.length || !$('#modal').hidden) return;
  list.forEach(t => S.seenTrips.add(t.id)); // shown once per session even if saving claimedDay fails
  modal(`<h1>🎉 ${list.length > 1 ? 'Експедиції повернулись!' : 'Експедиція повернулась!'}</h1>${list.map(t => {
    const ty = TYPE[t.type], it = catalog.items.find(i => i.id === t.itemId), p = T.per[t.id], f = p.find;
    return `<div class="tripback">${itemPic(it, S.inventory[it.id]?.upgrade || 0, 'lg')}<p>${ty.icon} ${esc(ty.story[(t.days + t.itemId.length) % ty.story.length])}</p>
      <h2>+${p.coins} 🪙</h2>${f ? `<div class="findcard ${f.rarity}">${findPic(f, 'xl')}<b>${esc(f.name)}</b><small>${RARITY[f.rarity]}</small><p class="fact">💡 ${esc(f.fact)}</p></div>` : ''}</div>`;
  }).join('')}`);
  sound(SND.fanfare); confetti(60);
  const b = fb.writeBatch(db);
  list.forEach(t => b.set(fb.doc(db, 'kids', S.kidId, 'trips', t.id), { claimedDay: today() }, { merge: true }));
  b.commit().catch(e => toast('⚠️ ' + e.message));
}
function findsScreen() {
  const F = C.trips.found;
  return `<h2>📦 Знахідки ${F.size}/${exCfg.finds.length} <button class="ghost" data-a="go" data-v="map">🗺️ До карти</button></h2>${exCfg.types.map(ty => `<h3>${ty.icon} ${esc(ty.name)}</h3>
    <div class="grid finds">${exCfg.finds.filter(f => f.type === ty.id).map(f => F.has(f.id)
      ? `<div class="card findcard ${f.rarity}">${findPic(f, 'lg')}<b>${esc(f.name)}</b><small>${RARITY[f.rarity]}</small><p class="fact">${esc(f.fact)}</p></div>`
      : `<div class="card locked">${findPic(f, 'lg')}<b>???</b></div>`).join('')}</div>`).join('')}`;
}
function tripsWeek() {
  const T = C.trips, from = addDays(today(), -7), list = tripsArr().filter(t => t.day >= from).sort((a, b) => b.day.localeCompare(a.day));
  const sum = list.reduce((a, t) => a + (T.per[t.id]?.coins || 0), 0);
  return `<h3>🗺️ Походи за 7 днів · +${sum} 🪙</h3>${list.map(t => { const it = catalog.items.find(i => i.id === t.itemId), ty = TYPE[t.type], p = T.per[t.id];
    return `<div class="prow">${t.day.slice(8)}.${t.day.slice(5, 7)} ${it?.icon || ''} <b>${esc(it ? itemName(it) : t.itemId)}</b> → ${ty?.icon} ${esc(ty?.name)}, ${t.days} дн. · ${p ? `+${p.coins} 🪙 · ${p.find?.icon || ''} ${esc(p.find?.name || '')}` : 'у дорозі'}</div>`; }).join('') || '<p>Походів не було</p>'}
    <p class="hint">Усього з експедицій: ${T.coins} 🪙 (з кубками колекції)</p>`;
}

// ---------- Defense-chess (defense.json, chess.js): weekly battle with Mark's vehicles, workshop for hit ones ----------
const ITEM = Object.fromEntries(catalog.items.map(i => [i.id, i]));
const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const RESULT = { win: '🏆 Перемога', draw: '🤝 Нічия', loss: '🛡️ Відступ' };
const battlesArr = () => Object.entries(S.battles).map(([id, b]) => ({ id, ...b }));
const levelCfg = lv => defCfg.levels.find(l => l.level === lv) || defCfg.levels[0];
// Enemy of the week (faction, layout, style) from the week id; a game keeps its own picks in g.foe (ids).
const foeOf = (ids = {}) => weekFoe(defCfg, C.defense.week, ids);
const foeIds = f => ({ enemy: f.enemy.id, layout: f.layout.id, style: f.style.id });
const foePic = (t, cls = '', art = foeOf().enemy.art) => pic(`defense/${art}_${t.toLowerCase()}.png`, GLYPH[t], cls);
const heroOutfit = () => ITEM[S.kid.outfitId] || catalog.items[0];
// Mark's army goes out with what is at home: not hit, not under repair, not on a trip
const myArmy = () => markArmy(defCfg, catalog.items, S.inventory, new Set([...C.defense.down, ...C.trips.busy]));
function minePic(p, cls = '') {
  if (p.t === 'K') return itemPic(heroOutfit(), 0, cls);
  if (p.id) return itemPic(ITEM[p.id], p.up || 0, cls);
  if (p.t === 'P') return pic('defense/ally_p.png', defCfg.pieces.P.icon, cls);
  if (p.promoted) return pic('defense/ally_q.png', defCfg.pieces.Q.icon, cls); // infantry that reached rank 8 is a battleship now
  return `<span class="pic ${cls}"><i>${defCfg.pieces[p.t].icon}</i></span>`;
}
const pieceLabel = p => p.t === 'K' ? esc(S.kid.heroName || defCfg.pieces.K.name) : p.id ? esc(itemName(ITEM[p.id])) : esc(defCfg.pieces[p.t].name);
function defenseScreen() {
  if (!S.game) restoreGame();
  if (S.game) return boardScreen(S.game);
  const D = C.defense, lv = D.played?.enemyLevel ?? D.level, L = levelCfg(lv), army = myArmy(), P = defCfg.pieces, F = foeOf();
  const group = t => army.filter(p => p.t === t);
  return `<h2>🛡️ Оборона бази</h2>
    <div class="foe card"><span class="pic xl"><i>${F.enemy.icon}</i></span><div><b>Ворог тижня: ${esc(F.enemy.name)}</b><small>Рівень ${lv}</small>
      <div class="army">${[...L.army].map(t => foePic(t, 'sm', F.enemy.art)).join('')}</div>
      <div class="foetraits"><span>${F.layout.icon} <b>${esc(F.layout.name)}</b> — ${esc(F.layout.note)}</span><span>${F.style.icon} <b>${esc(F.style.name)}</b> — ${esc(F.style.note)}</span></div></div></div>
    <h3>💪 Моя армія</h3><div class="grid army-grid">${Object.keys(P).flatMap(t => t === 'P'
      ? (group('P').length ? [`<div class="card mine">${minePic({ t: 'P' }, 'lg')}<b>${esc(P.P.name)} × ${group('P').length}</b><small>${GLYPH.P}</small></div>`] : [])
      : group(t).map(p => `<div class="card mine">${minePic(p, 'lg')}<b>${pieceLabel(p)}</b><small>${P[t].icon} ${esc(P[t].name)} · ${GLYPH[t]}</small></div>`)).join('')}</div>
    ${D.played ? `<div class="advisor">✅ Цього тижня базу вже захищено: <b>${RESULT[D.played.result]}</b> над рівнем ${D.played.enemyLevel}. Наступна оборона — з понеділка!</div>`
      : '<button class="big go" data-a="battle">⚔️ У бій!</button>'}
    ${defCfg.settings.practice.enabled ? '<button class="big ghost" data-a="practice">🎯 Тренування</button>' : ''}
    ${workshop()}`;
}
function workshop() {
  const D = C.defense, rep = Object.values(S.repairs).filter(r => D.repairing.has(r.itemId));
  if (!D.broken.size && !rep.length) return '';
  return `<h3>🔧 Майстерня</h3>${[...D.broken].map(id => { const it = ITEM[id], cost = repairCost(it, defCfg);
    return `<div class="prow">${itemPic(it, S.inventory[id]?.upgrade || 0, 'sm')} <b>${esc(itemName(it))}</b> · 🔧 ${cost} 🪙
      <button class="go" data-a="repair" data-v="${id}" ${cost > C.coins ? 'disabled' : ''}>🔧 Відремонтувати</button></div>`; }).join('')}
    ${rep.map(r => `<div class="prow">${itemPic(ITEM[r.itemId], S.inventory[r.itemId]?.upgrade || 0, 'sm')} <b>${esc(itemName(ITEM[r.itemId]))}</b> · 🔧 у ремонті, готовий ${whenBack(daysBetween(today(), addDays(r.day, defCfg.settings.repair.days)))}</div>`).join('')}`;
}
function boardScreen(g) {
  const F = foeOf(g.foe), arr = g.arrange, pos = arr ? setup(g.place, levelCfg(g.level).army, F.layout) : g.pos;
  const selP = arr && g.sel != null ? g.place.find(p => p.sq === g.sel) : null;
  const moves = !arr && g.sel != null ? legalMoves(g.pos).filter(m => m.from === g.sel) : [];
  const tgt = arr ? new Set(selP ? [...Array(24).keys()].filter(s => s !== g.sel && placeOk(selP.t, s) && (() => { const o = g.place.find(p => p.sq === s); return !o || placeOk(o.t, g.sel); })()) : []) : new Set(moves.map(m => m.to));
  const cells = [];
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
    const s = r * 8 + f, p = pos.b[s];
    const cls = [(r + f) % 2 ? 'light' : 'dark', g.sel === s ? 'sel' : '', g.last && (g.last.from === s || g.last.to === s) ? 'last' : '', tgt.has(s) ? (p ? 'hit' : 'to') : ''].join(' ');
    cells.push(`<button class="cell ${cls}" data-a="cell" data-v="${s}">${p ? `<span class="pc ${p.c === 'w' ? 'mine' : 'foe'}">${p.c === 'w' ? minePic(p) : foePic(p.t, '', F.enemy.art)}</span>` : ''}</button>`);
  }
  const check = !arr && !g.over && inCheck(g.pos), bg = new URL('assets/backgrounds/chess_board.png', location.href).href;
  return `<section class="chess"><div class="chesshead"><b>${g.practice ? '🎯 Тренування' : '⚔️ Оборона'} · ${F.enemy.icon} рівень ${g.level} · ${F.layout.icon} ${esc(F.layout.name)} · ${F.style.icon} ${esc(F.style.name)}</b>
      <span>${arr ? '🧩 Розстав армію: тапни фігуру, потім клітинку' : g.over ? RESULT[g.result] : g.thinking ? '🤖 Ворог думає…' : '👉 Твій хід'}</span>
      ${g.practice ? `<button data-a="undo" ${g.hist.length && !g.thinking ? '' : 'disabled'}>↩ Назад</button><button data-a="quitGame">🏳️ Вийти</button>` : g.over ? '<button data-a="quitGame">⬅ До оборони</button>' : ''}</div>
    <div class="chessboard ${okImg.has(bg) ? 'ok' : ''}">${noImg.has(bg) ? '' : `<img class="bimg" src="${bg}" alt="" onload="okImg.add(this.src);this.parentNode.classList.add('ok')" onerror="noImg.add(this.src);this.remove()">`}
      ${cells.join('')}${check ? '<div class="checkban">Шах!</div>' : ''}</div>
    ${arr ? '<div class="arrbar"><button class="big" data-a="placeStd">↺ Стандартна</button><button class="big go" data-a="placeGo">✅ Готово</button></div>' : ''}</section>`;
}
// Mark's pieces on their standard squares; key = item id, or type + number for the hero and infantry.
function stdPlace() {
  const n = {};
  return setup(myArmy(), '').b.flatMap((x, s) => { if (!x) return []; const { c, ...p } = x; return [{ ...p, sq: s, key: p.id || p.t + (n[p.t] = (n[p.t] || 0) + 1) }]; });
}
// Last placement from localStorage where it still fits (same piece, allowed row, free square), the rest as standard.
function lastPlace() {
  const std = stdPlace(), saved = JSON.parse(localStorage.getItem('placement') || '{}'), taken = new Set(), out = [];
  for (const p of std) { const s = saved[p.key]; if (s != null && placeOk(p.t, s) && !taken.has(s)) { taken.add(s); out.push({ ...p, sq: s }); } else out.push({ ...p, sq: null }); }
  for (const p of out.filter(p => p.sq == null)) {
    const s = [std.find(x => x.key === p.key).sq, ...Array(24).keys()].find(s => placeOk(p.t, s) && !taken.has(s));
    taken.add(s); p.sq = s;
  }
  return out;
}
function newGame(practice, pick = {}) {
  const lv = practice ? (C.defense.played?.enemyLevel ?? C.defense.level) : C.defense.level, L = levelCfg(lv);
  S.game = { arrange: true, place: lastPlace(), foe: foeIds(foeOf(practice ? pick : {})), practice, level: lv, depth: L.depth, week: C.defense.week, lost: [], hist: [], sel: null, last: null, over: null, thinking: false };
  saveGame(); S.screen = 'defense'; sound(SND.fanfare); render(); window.scrollTo(0, 0);
}
// A battle survives a reload (no replaying a lost game); practice does not need to.
function saveGame() { const g = S.game; if (g && !g.practice) localStorage.setItem('game', JSON.stringify({ ...g, hist: [], thinking: false })); }
function restoreGame() {
  const g = JSON.parse(localStorage.getItem('game') || 'null');
  if (!g || g.week !== C.defense.week || C.defense.played || g.over) return localStorage.removeItem('game');
  S.game = g;
  if (!g.arrange && g.pos?.turn === 'b') { g.thinking = true; setTimeout(() => aiMove(g), 600); }
}
function playMove(g, m) {
  g.pos = makeMove(g.pos, m); g.last = m; g.anim = m; g.sel = null;
  if (m.cap?.c === 'w' && m.cap.id && !g.practice) g.lost.push(m.cap.id);
  const st = status(g.pos, defCfg.settings.maxPlies);
  sound(st || inCheck(g.pos) ? [880, 660, 880] : m.cap ? [300, 200] : [520]);
  saveGame();
  if (st) return endGame(g, st);
  if (g.pos.turn === 'b') { g.thinking = true; setTimeout(() => aiMove(g), 600); }
  render();
}
function aiMove(g) {
  if (S.game !== g || g.over || g.pos.turn !== 'b') return;
  g.thinking = false;
  playMove(g, bestMove(g.pos, g.depth, { maxPlies: defCfg.settings.maxPlies, style: foeOf(g.foe).style }));
}
function animateMove() {
  const m = S.game?.anim;
  if (!m) return;
  S.game.anim = null;
  const a = $(`.cell[data-v="${m.from}"]`), b = $(`.cell[data-v="${m.to}"] .pc`);
  if (!a || !b) return;
  const ra = a.getBoundingClientRect(), rb = b.parentNode.getBoundingClientRect();
  b.animate([{ transform: `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px) scale(1.15)` }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
}
function endGame(g, st) {
  g.over = st; g.result = st.result === 'w' ? 'win' : st.result === 'b' ? 'loss' : 'draw';
  localStorage.removeItem('game');
  const lost = [...new Set(g.lost)], coins = g.practice ? 0 : battleCoins(g.result, g.level, defCfg);
  if (!g.practice) fb.setDoc(kref(db, 'battles', weekId(today())), { day: today(), enemyLevel: g.level, result: g.result, lost, plies: g.pos.plies, at: iso() })
    .catch(e => toast('⚠️ ' + e.message));
  const why = { mate: g.result === 'win' ? 'Мат ворожому командиру!' : 'Героєві поставили мат — він відступає, щоб повернутися сильнішим.', stalemate: 'Пат — ходити нікуди.', plies: 'Перемир\'я: бій тривав надто довго.' }[st.why];
  if (g.result === 'win') { sound(SND.fanfare); confetti(80); } else sound([523, 659, 784]);
  modal(`<h1>${RESULT[g.result]}${g.practice ? ' (тренування)' : ''}</h1><p>${why}</p>
    ${g.practice ? '<p class="hint">Тренування — без нагород і без ремонту. Грай скільки хочеш!</p>' : `<h2>+${coins} 🪙</h2>
    ${lost.length ? `<h3>🔧 Підбито</h3>${lost.map(id => `<div class="prow">${itemPic(ITEM[id], S.inventory[id]?.upgrade || 0, 'sm')} <b>${esc(itemName(ITEM[id]))}</b> · ремонт ${repairCost(ITEM[id], defCfg)} 🪙</div>`).join('')}
      <button class="big go" data-a="quitGame">🔧 До майстерні</button>` : '<p>🎖️ Уся техніка ціла!</p>'}`}`);
  render();
}
function battlesWeek() {
  const list = battlesArr().sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8), reps = Object.values(S.repairs).sort((a, b) => String(b.at).localeCompare(a.at)).slice(0, 8);
  return `<h3>🛡️ Оборона</h3>${list.map(b => `<div class="prow">${b.id} · рівень ${b.enemyLevel} · <b>${RESULT[b.result]}</b> · +${battleCoins(b.result, b.enemyLevel, defCfg)} 🪙 · ${b.plies} напівходів${b.lost?.length ? ` · підбито: ${b.lost.map(id => esc(ITEM[id]?.name || id)).join(', ')}` : ''}</div>`).join('') || '<p>Боїв ще не було</p>'}
    ${reps.length ? `<h3>🔧 Ремонти</h3>${reps.map(r => `<div class="prow">${r.day} · ${esc(ITEM[r.itemId]?.name || r.itemId)} · −${r.cost} 🪙</div>`).join('')}` : ''}`;
}

// ---------- Lab (lab.json): electronics missions with dad; ⚙️ for done ones, «what to buy» for dad ----------
const TRACK = Object.fromEntries(labCfg.tracks.map(t => [t.id, t]));
const MISSION = Object.fromEntries(labCfg.missions.map(m => [m.id, m]));
const labPic = (m, cls) => pic(`lab/${m.id}.png`, TRACK[m.track].icon, cls);
const trackPic = (t, cls) => pic(`lab/track_${t.id}.png`, t.icon, cls);
const trackMissions = id => labCfg.missions.filter(m => m.track === id);
function labScreen() {
  const LS = C.lab;
  if (!localStorage.getItem('labSafety')) { localStorage.setItem('labSafety', '1'); setTimeout(labSafety); }
  const head = (title, back) => `<h2>${back ? `<button class="ghost" data-a="${back[0]}" data-v="${back[1] ?? ''}">⬅ ${back[2]}</button> ` : ''}${title}
    <button class="ghost" data-a="labSafety">${pic('lab/lab_goggles.png', '🥽', 'sm')} Безпека</button></h2>`;
  const m = MISSION[S.labM];
  if (m) {
    const t = TRACK[m.track], r = S.lab[m.id] || {}, have = new Set(r.have || []), done = r.status === 'done', wanted = r.status === 'wanted';
    const advisor = S.kid.advisors?.workshop || ADVISORS[2];
    return `${head(`${t.icon} ${esc(m.title)}`, ['labTrack', t.id, esc(t.name)])}<section class="labm">
      <div class="labhero">${labPic(m, 'xxl')}<div><p class="msg">🎯 ${esc(m.goal)}</p><p class="hint">Навчишся: ${esc(m.learns)}</p>
        ${m.adult ? '<p class="adult">🧑‍🔧 Тільки з дорослим</p>' : ''}<p>⚙️ +${m.gears}</p></div></div>
      <h3>🪜 Кроки</h3><ol class="steps">${m.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <h3>🧰 Що потрібно</h3>${m.parts.map(p => `<label class="prow part"><input type="checkbox" data-a="labHave" data-v="${m.id}" data-f="${esc(p.name)}" ${have.has(p.name) ? 'checked' : ''} ${done ? 'disabled' : ''}>
        <b>${esc(p.name)}</b> × ${p.qty}<small>${p.uah ? `≈ ${p.uah} грн` : 'вже є з іншої місії'}</small><span>${have.has(p.name) ? '🏠 є вдома' : ''}</span></label>`).join('')}
      <div class="advisor">🧑 <b>${esc(advisor)}:</b> А як ти думаєш: ${esc(m.ask)} Спробуй — і подивись, що вийде! 🔍</div>
      ${r.photoId ? `<div class="labphoto">${photoImg(r.photoId, 'thumb big')}</div>` : ''}${done ? '' : photoBtn('lab:' + m.id, r.photoId ? '📷 Інше фото схеми' : '📷 Фото схеми', 'big')}
      ${done ? `<div class="advisor">✅ Виконано${r.day ? ` ${dayName(r.day)}` : ''}! +${m.gears} ⚙️</div>` : `<div class="labbtns">
        ${wanted ? '<button class="big ghost" disabled>⏳ Чекає тата</button>' : '<button class="big go" data-a="labWant">🙋 Хочу це зробити</button>'}
        <button class="big go" data-a="labDone">🎉 Зробили!</button></div>`}</section>`;
  }
  const t = TRACK[S.labTrack];
  if (t) {
    const ms = trackMissions(t.id);
    return `${head(`${t.icon} ${esc(t.name)}`, ['labTrack', '', 'Лабораторія'])}<p class="hint">${esc(t.about)}</p>
      <div class="stairs">${ms.map((x, i) => { const st = S.lab[x.id]?.status, open = LS.open.has(x.id);
        return `<button class="card stair ${open ? '' : 'locked'} ${st === 'done' ? 'done' : ''}" style="--i:${i}" data-a="labMission" data-v="${x.id}">${labPic(x, 'lg')}
          <b>${i + 1}. ${esc(x.title)}</b><small>${st === 'done' ? '✅' : st === 'wanted' ? '⏳ чекає тата' : open ? `⚙️ ${x.gears}` : '🔒'}${x.adult ? ' 🧑‍🔧' : ''}</small></button>`; }).join('')}</div>`;
  }
  return `${head('🔬 Лабораторія')}<div class="labtop">${pic('lab/lab_hub.png', '🔬', 'xl')}<p class="msg">⚙️ ${LS.gears} · виконано ${LS.done.size} з ${labCfg.missions.length}</p>
      ${LS.done.size ? `<span class="badgepic">${pic('lab/lab_badge.png', '🔧', 'lg')}<small>Юний інженер</small></span>` : ''}</div>
    <div class="grid">${labCfg.tracks.map(x => { const ms = trackMissions(x.id), n = ms.filter(y => LS.done.has(y.id)).length;
      return `<button class="card" data-a="labTrack" data-v="${x.id}">${trackPic(x, 'xl')}<b>${esc(x.name)}</b><small>${esc(x.about)}</small>${bar(n, ms.length)}<small>${n}/${ms.length}</small></button>`; }).join('')}</div>`;
}
const labWrite = (id, data) => fb.setDoc(kref(db, 'lab', id), { ...data, day: today(), at: iso() }, { merge: true }).catch(e => toast('⚠️ ' + e.message));
function labSafety() {
  modal(`${pic('lab/lab_goggles.png', '🥽', 'xxl')}<h1>Правила безпеки</h1><ul class="safety">${labCfg.safety.map(s => `<li>⚠️ ${esc(s)}</li>`).join('')}</ul>`);
}
// Parent: Mark's requests with a confirm button, and «what to buy» for all wanted missions
function labParent() {
  const LS = C.lab;
  return `<h3>🙋 Запити Марка</h3>${LS.wanted.map(m => `<div class="prow">${photoImg(S.lab[m.id]?.photoId)} ${TRACK[m.track].icon} <b>${esc(m.title)}</b> · ⚙️ ${m.gears}${m.adult ? ' · 🧑‍🔧' : ''}
      <button class="go" data-a="labConfirm" data-v="${m.id}">✅ Підтвердити</button></div>`).join('') || '<p>Запитів немає</p>'}
    <h3>🛒 Що купити (орієнтовно)</h3>${LS.shopping.list.map(p => `<div class="prow">${esc(p.name)} × ${p.qty} · ≈ ${p.uah || 0} грн</div>`).join('') || '<p>Нічого — усе є вдома 🎉</p>'}
    <p><b>Разом орієнтовно: ≈ ${LS.shopping.total} грн</b> <small class="hint">ціни орієнтовні, перевірте перед покупкою</small></p>
    <h3>✅ Виконано</h3>${labCfg.missions.filter(m => LS.done.has(m.id)).map(m => `<div class="prow">${TRACK[m.track].icon} ${esc(m.title)} · ${S.lab[m.id].day || ''} · ⚙️ ${m.gears}</div>`).join('') || '<p>Ще нічого</p>'}`;
}

// ---------- Daily routine (routine.json): a strip of the day; nothing to tick, nothing to earn ----------
const ACT = Object.fromEntries(rtCfg.activities.map(a => [a.id, a]));
const RT_LINK = { missions: 'today', training: 'math' }; // routine.json link -> screen id where the names differ
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
// S.rtDay: 'today' or a date up to planAheadDays ahead
const rtDayOf = () => /^\d{4}-/.test(S.rtDay) && S.rtDay >= today() ? S.rtDay : today();
const rtItems = day => routineDay(rtCfg, S.rtPrefs, S.plans[day], day, S.myRt, S.habits, S.kid?.settings);
// Habit items carry the same tick as «Сьогодні» (A.tick → log); only today can be ticked
const rtTick = i => { const h = S.habits[i.habit], e = S.log[today()]?.[i.habit];
  const st = e && (!h.needsParent || e.confirmedBy) ? 'done' : e ? 'wait' : h.needsParent ? 'dad' : 'open';
  return `<button class="rttick ${st}" data-a="tick" data-v="${i.habit}" aria-label="${esc(h.title)}">${{ done: '✅', wait: '⏳', dad: '👨', open: '' }[st]}</button>`; };
let RT_POP = null; // the item just ticked keeps its pop animation through the re-render that the write causes
// Own items get a ✅ from the end of their slot, today only; before that a grey ⏳. A tick can be taken back the same day.
function rtOwnTick(i, k, day) {
  const id = itemId(i), done = S.plans[day]?.done?.[id] !== undefined, open = rtTickOpen(rtCfg, day, i, new Date());
  return `<button class="rttick ${done ? 'done' : open ? 'open' : 'lock'}${RT_POP === id ? ' pop' : ''}" data-a="rtDone" data-v="${k}" aria-label="${done ? 'Зроблено' : open ? 'Відмітити' : 'Ще рано'}">${done ? '✅' : open ? '' : '⏳'}</button>`;
}
const RT_ICONS = ['🧱', '⚽', '🎨', '🚲', '🏊', '🎵', '🐶', '🧩', '🎬', '🍪', '🛁', '🏃', '🎲', '🚂', '✈️', '🌟'];
const span = i => `${i.start}${i.act.dur ? `–${fromMin(i.to)}` : ''}`;
function routineScreen() {
  const day = rtDayOf(), items = rtItems(day), isToday = day === today(), edit = canPlan(day, today(), rtCfg);
  const { cur, next } = isToday ? routineNow(items, nowMin()) : {}, st = rtCfg.settings, sel = S.rtSel;
  const own = new Set(planOwnItems(rtCfg, S.rtPrefs, S.myRt, day, S.plans[day]?.items).map(itemId));
  const rows = [];
  for (let m = toMin(st.dayStart); m <= toMin(st.dayEnd); m += st.stepMinutes) {
    const here = items.filter(i => i.from >= m && i.from < m + st.stepMinutes);
    rows.push(`<div class="rtrow"><span class="rttime">${fromMin(m)}</span><div class="rtcol">${here.map(i => {
      const cls = [i === cur ? 'now' : i === next ? 'next' : cur && i.from < cur.from ? 'past' : '', i.overlap ? 'overlap' : '', i.fixed ? 'fixed' : 'free'].join(' '), k = items.indexOf(i);
      return `<div class="rtcard ${cls}${i.habit ? ' habit' : ''}">${i.habit && isToday ? rtTick(i) : isToday && own.has(itemId(i)) ? rtOwnTick(i, k, day) : ''}<span class="rticon">${esc(i.act.icon)}</span><div><b>${esc(i.act.name)}</b><small>${span(i)}${i === cur ? ' · зараз' : i === next ? ' · далі' : ''}</small></div>
        ${edit ? `<button data-a="rtMove" data-v="${k}" aria-label="Змінити час">🕐</button>${i.habit ? '' : `<button data-a="rtDel" data-v="${k}">✖</button>`}` : ''}
        ${i.act.link ? `<button class="go" data-a="go" data-v="${RT_LINK[i.act.link] || i.act.link}">▶ Перейти</button>` : ''}</div>`;
    }).join('')}${sel && edit ? `<button class="rtslot" data-a="rtPlace" data-v="${fromMin(m)}">＋ ${sel.a ? ACT[sel.a].icon : sel.custom ? esc(sel.custom.icon) : '✋'} сюди</button>` : ''}</div></div>`);
  }
  const evening = isToday && nowMin() >= 18 * 60 && canPlan(addDays(today(), 1), today(), rtCfg);
  const days = [...Array(rtCfg.settings.planAheadDays + 1)].map((_, i) => addDays(today(), i));
  return `<h2>🗓️ Розпорядок дня</h2>
    <div class="tabs rtdays">${days.map((d, i) => `<button class="${d === day ? 'on' : ''}" data-a="rtDay" data-v="${d}">${i === 0 ? 'Сьогодні' : i === 1 ? 'Завтра' : DAYS[weekday(d) - 1]}<small>${+d.slice(8)}</small></button>`).join('')}</div>
    <p class="hint">${dayName(day)}${S.rtPrefs?.overrides?.[day] ? ' · тато змінив час на цей день' : ''}${S.plans[day]?.own ? ' · ✋ твій план' : ''}</p>
    ${evening ? `<div class="advisor" data-a="rtDay" data-v="${addDays(today(), 1)}">🌙 Що буде завтра? Тапни — і сплануй!</div>` : ''}
    ${sel ? `<div class="advisor">👇 Вибери час на стрічці ${sel.a ? `для «${esc(ACT[sel.a].name)}»` : sel.custom ? `для «${esc(sel.custom.name)}»` : ''} <button data-a="rtCancel">✖ Скасувати</button></div>`
      : edit ? `<div class="rtbtns"><button class="big go rtadd" data-a="rtAdd">＋ Додати</button><button class="big" data-a="rtCopy">📋 Скопіювати на…</button>
        <button class="big" data-a="rtMine">💾 Мій звичайний день</button></div>` : ''}
    <div class="rtstrip">${rows.join('')}</div>`;
}
// Mark's change makes the day his own: the whole day (template items included) is saved, no locks.
const RT_MAX = 30;
const rtSave = (day, items) => !canPlan(day, today(), rtCfg) ? toast('🗓️ Так далеко наперед ще не плануємо')
  : items.length > RT_MAX ? toast(`🗓️ На день вистачить ${RT_MAX} пунктів`) : fb.setDoc(kref(db, 'plan', day), planDoc(day, items), { merge: true }).catch(e => toast('⚠️ ' + e.message));
// plannedAt: the server's time of the first save (firestore.rules allow only request.time or the old value), so it can't be backdated.
// addedAt[itemId]: server time when an own item first appeared (coins need it before the item's start); saved with merge, so old keys and ticks stay.
const planDoc = (day, items) => {
  const old = S.plans[day] || {}, had = new Set((old.items || []).map(itemId)); // items already in the plan keep their time
  const addedAt = Object.fromEntries(planOwnItems(rtCfg, S.rtPrefs, S.myRt, day, items).map(itemId).filter(id => !old.addedAt?.[id] && !had.has(id)).map(id => [id, fb.serverTimestamp()]));
  return { day, items, own: true, plannedAt: old.plannedAt || fb.serverTimestamp(), addedAt,
    ownMax: Math.min(30, Math.max(old.ownMax || 0, planOwnCount(rtCfg, S.rtPrefs, S.myRt, day, items))) };
};
const rtOwnList = day => routineOwn(rtItems(day));
// Morning advisor line: free items and the ones with a screen behind them
function routineHint() {
  const its = rtItems(today()).filter(i => !i.fixed || i.act.link);
  return its.length ? `Сьогодні в тебе: ${its.map(i => i.act.name.toLowerCase()).join(', ')}! 🗓️` : null;
}
// Parent: templates (items, time, weekdays), time changes for one day, Mark's plan for today and tomorrow
function routineParent() {
  S.rtEdit ??= structuredClone(S.rtPrefs?.templates?.length ? S.rtPrefs.templates : rtCfg.templates);
  const opts = sel => rtCfg.activities.map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${a.icon} ${esc(a.name)}${a.kind === 'free' ? ' (вільний)' : ''}</option>`).join('');
  const rowsOf = (items, key) => items.map((i, n) => `<div class="prow rtedit" data-k="${key}"><select data-f="a">${opts(i.a)}</select><input type="time" data-f="start" value="${i.start}" step="300">
    <button data-a="rtRow" data-v="${key}" data-f="${n}">✖</button></div>`).join('') + `<button data-a="rtRow" data-v="${key}">＋ пункт</button>`;
  const ov = S.rtOv, plan = d => rtItems(d).map(i => `${i.start} ${i.act.icon} ${esc(i.act.name)}${i.fixed ? '' : ' ✋'}`).join(' · ') || '—';
  return `<h3>📋 Шаблони</h3>${S.rtEdit.map((t, k) => `<div class="panel rttpl"><b>${esc(t.name || t.id)}</b>
      <div class="chips">${DAYS.map((d, i) => `<label class="chip"><input type="checkbox" data-day="${k}" value="${i + 1}" ${t.days.includes(i + 1) ? 'checked' : ''}> ${d}</label>`).join('')}</div>
      ${rowsOf(t.items, k)}</div>`).join('')}
    <button class="go" data-a="rtSaveTpl">💾 Зберегти шаблони</button>
    <h3>📅 Змінити час на один день</h3><div class="prow"><input type="date" id="rtOvDay" value="${ov?.day || addDays(today(), 1)}"><button data-a="rtOvOpen">✏️ Відкрити день</button></div>
    ${ov ? `${rowsOf(ov.items, 'ov')}<div class="prow"><button class="go" data-a="rtOvSave">💾 Зберегти ${ov.day}</button><button data-a="rtOvReset">↩ Як у шаблоні</button></div>` : ''}
    <h3>👀 План Марка</h3><p><b>Сьогодні:</b> ${plan(today())}</p><p><b>Завтра:</b> ${plan(addDays(today(), 1))}</p><p class="hint">✋ — пункти, які Марк додав сам</p>`;
}
// Read the editor rows back from the page (selects and time inputs) before any change or save
function rtSync() {
  const read = key => [...document.querySelectorAll(`.rtedit[data-k="${key}"]`)].map(r => ({ a: r.querySelector('[data-f=a]').value, start: r.querySelector('[data-f=start]').value }));
  S.rtEdit?.forEach((t, k) => { if (!document.querySelector(`[data-day="${k}"]`)) return; t.items = read(k); t.days = [...document.querySelectorAll(`[data-day="${k}"]:checked`)].map(c => +c.value); });
  if (S.rtOv && document.querySelector('.rtedit[data-k="ov"]')) S.rtOv.items = read('ov');
}
// Whole doc, no merge: a merge would keep a removed day in overrides
const rtPrefsWrite = data => fb.setDoc(fb.doc(pdb(), 'kids', S.kidId, 'prefs', 'routine'), data).then(() => toast('💾 Збережено')).catch(e => toast('⚠️ ' + e.message));

// ---------- Mark's finances (finance.json): real hryvnias in jars, never mixed with game coins ----------
const UAH = finCfg.settings.currency, JAR = Object.fromEntries(finCfg.jars.map(j => [j.id, j]));
const walletArr = () => Object.entries(S.wallet).map(([id, w]) => ({ id, ...w }));
function jarState() {
  const w = walletArr(), bal = jarBalances(finCfg, w, S.jarPrefs), g = S.jarGoal;
  return { bal, pcts: jarPcts(finCfg, S.jarPrefs), weeks: g?.price ? jarWeeks(finCfg, w, S.jarPrefs, bal.save, g.price, today()) : null };
}
const walletLine = w => w.type === 'in' ? `➕ ${w.amount} ${UAH} → ${finCfg.jars.map(j => `${j.icon} ${w.split?.[j.id] ?? '?'}`).join(' · ')}`
  : w.type === 'out' ? `➖ ${w.amount} ${UAH} з ${JAR[w.jar]?.icon || ''}` : w.type === 'fix' ? `✏️ ${w.amount > 0 ? '+' : ''}${w.amount} ${UAH} у ${JAR[w.jar]?.icon || ''}`
  : `🔁 ${w.amount} ${UAH} ${JAR[w.jar]?.icon || ''} → ${JAR[w.to]?.icon || ''}`;
const byKid = w => w.by === 'kid' || w.by === KID_UID;
function financeScreen() {
  const jars = S.finTab === 'jars';
  return `<h2>💰 Фінанси <span class="tabs"><button class="${jars ? '' : 'on'}" data-a="finTab" data-v="principles">📜 Принципи</button><button class="${jars ? 'on' : ''}" data-a="finTab" data-v="jars">🐷 Баночки</button></span></h2>
    ${jars ? jarsView() : `<button class="big go" data-a="honorAdd" data-k="fin">➕ Свій принцип</button><div class="honor-list">${honorList('fin').map(p => honorCard(p, 'fin')).join('')}</div>`}`;
}
function jarsView() {
  const J = jarState(), g = S.jarGoal, recent = walletArr().sort((a, b) => String(b.day + b.at).localeCompare(a.day + a.at)).slice(0, 8);
  return `<div class="jars">${finCfg.jars.map(j => `<div class="jar j-${j.id}"><span class="jicon">${j.icon}</span><b>${esc(j.name)}</b>
      <big>${J.bal[j.id]} ${UAH}</big><small>${esc(j.about)}</small>
      </div>`).join('')}</div>
    <div class="finbtns"><button class="big go" data-a="finOpen" data-v="in">➕ Отримав</button><button class="big go" data-a="finOpen" data-v="out">➖ Витратив</button>
      <button class="big" data-a="finOpen" data-v="move">🔁 Переклав</button><button class="big" data-a="finOpen" data-v="fix">✏️ Виправити</button></div>
    ${g?.price ? `<div class="goal" data-a="jarGoal">🎯 <b>${esc(g.title)}</b> ${bar(J.bal.save, g.price)} ${J.bal.save}/${g.price} ${UAH}
      <small>${J.weeks === 0 ? 'Уже вистачає! 🎉' : J.weeks ? `приблизно через ${J.weeks} ${plural(J.weeks, 'тиждень', 'тижні', 'тижнів')}` : ''}</small></div>`
      : `<button class="big go" data-a="jarGoal">🎯 На що я збираю?</button>`}
    ${recent.length ? `<div class="jarlog"><h3>📒 Куди йшли гроші</h3>${recent.map(w => `<div class="prow">${w.day.slice(8)}.${w.day.slice(5, 7)} · ${walletLine(w)} ${w.note ? `· ${esc(w.note)}` : ''}${byKid(w) ? '' : ' · 👨'}
      ${walletKidCan(w, today()) ? `<button class="ghost" data-a="finEdit" data-v="${w.id}">✏️</button>` : ''}</div>`).join('')}</div>` : ''}`;
}
// Mark's own record: big buttons, quick sums and a number pad, a date up to 7 days back, auto split on income.
const FIN_TITLE = { in: '➕ Отримав', out: '➖ Витратив', move: '🔁 Переклав', fix: '✏️ Виправити' };
function finSheet() {
  const f = S.fin, n = +f.amount || 0, bal = jarBalances(finCfg, walletArr().filter(w => w.id !== f.id), S.jarPrefs);
  const jarChips = (key, skip) => `<div class="chips finjar">${finCfg.jars.filter(j => j.id !== skip).map(j => `<button class="${f[key] === j.id ? 'on' : ''}" data-a="finSet" data-f="${key}" data-v="${j.id}">${j.icon} ${esc(j.name)}<small>${bal[j.id]} ${UAH}</small></button>`).join('')}</div>`;
  const sp = finSplit(), days = [...Array(8)].map((_, i) => addDays(today(), -i));
  modal(`<h2>${FIN_TITLE[f.type]}</h2>
    <div class="finamt">${f.type === 'fix' ? `<button class="ghost" data-a="finSign">${f.sign < 0 ? '➖' : '➕'}</button>` : ''}<b>${n}</b> ${UAH}</div>
    <div class="chips finquick">${[5, 10, 20, 50, 100].map(q => `<button data-a="finQuick" data-v="${q}">${q}</button>`).join('')}</div>
    <div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⌫'].map(k => `<button data-a="finKey" data-v="${k}">${k}</button>`).join('')}</div>
    ${f.type === 'in' ? `<h3>Розкласти по баночках</h3><div class="finsplit">${finCfg.jars.map(j => `<div class="prow">${j.icon} <b>${sp[j.id]}</b> ${UAH}
      ${j.id === 'save' ? '<small>решта</small>' : `<button data-a="finSplit" data-v="${j.id}" data-f="-1">➖</button><button data-a="finSplit" data-v="${j.id}" data-f="1">➕</button>`}</div>`).join('')}</div>` : ''}
    ${f.type === 'out' ? `<h3>З якої баночки?</h3>${jarChips('jar')}` : ''}
    ${f.type === 'move' ? `<h3>Звідки?</h3>${jarChips('jar')}<h3>Куди?</h3>${jarChips('to', f.jar)}` : ''}
    ${f.type === 'fix' ? `<h3>Яка баночка?</h3>${jarChips('jar')}` : ''}
    <h3>Коли?</h3><div class="chips findays">${days.map((d, i) => `<button class="${f.day === d ? 'on' : ''}" data-a="finSet" data-f="day" data-v="${d}">${i === 0 ? 'Сьогодні' : i === 1 ? 'Вчора' : `${DAYS[weekday(d) - 1]} ${+d.slice(8)}`}</button>`).join('')}</div>
    <input id="finNote" maxlength="60" placeholder="${f.type === 'fix' ? 'Чому? (необов\'язково)' : 'На що / від кого (необов\'язково)'}" value="${esc(f.note || '')}">
    <button class="big go" data-a="finSave">💾 Записати</button>${f.id ? '<button class="big ghost" data-a="finKidDel">🗑️ Видалити запис</button>' : ''}`);
}
// Income split: the suggestion from the jar percents until Mark moves a hryvnia himself; «save» takes the rest.
function finSplit() {
  const n = +S.fin.amount || 0;
  if (!S.fin.split) return splitIn(n, jarPcts(finCfg, S.jarPrefs));
  const out = {}; let left = n;
  for (const j of finCfg.jars) if (j.id !== 'save') { out[j.id] = Math.max(0, Math.min(S.fin.split[j.id] || 0, left)); left -= out[j.id]; }
  out.save = left;
  return out;
}
const finNoteSync = () => { if ($('#finNote')) S.fin.note = $('#finNote').value; };

function finParent() {
  const J = jarState(), opts = sel => finCfg.jars.map(j => `<option value="${j.id}" ${j.id === sel ? 'selected' : ''}>${j.icon} ${esc(j.name)} (${J.bal[j.id]})</option>`).join('');
  const recs = walletArr().sort((a, b) => String(b.at).localeCompare(a.at)).slice(0, 30);
  return `<p>${finCfg.jars.map(j => `${j.icon} ${esc(j.name)}: <b>${J.bal[j.id]} ${UAH}</b>`).join(' · ')}${S.jarGoal?.price ? ` · 🎯 ${esc(S.jarGoal.title)} ${S.jarGoal.price} ${UAH}` : ''}</p>
    <h3>➕ Надходження</h3><div class="prow"><input type="number" id="finIn" min="1" value="${finCfg.settings.weeklyAllowance}" style="width:6em"> ${UAH}
      <input id="finInNote" value="Кишенькові" maxlength="60">
      ${finCfg.jars.map(j => `<label>${j.icon} <input type="number" class="finPct" data-j="${j.id}" min="0" max="100" value="${J.pcts[j.id]}" style="width:4em">%</label>`).join('')}
      <label><input type="checkbox" id="finPctKeep">зберегти відсотки як типові</label><button class="go" data-a="finIn">💾 Записати</button></div>
    <h3>➖ Витрата</h3><div class="prow"><select id="finOutJar">${opts('spend')}</select><input type="number" id="finOut" min="1" style="width:6em"> ${UAH}
      <input id="finOutNote" placeholder="На що" maxlength="60"><button class="go" data-a="finOut">💾 Записати</button></div>
    <h3>🔁 Перенести</h3><div class="prow"><select id="finMvFrom">${opts('save')}</select> → <select id="finMvTo">${opts('spend')}</select>
      <input type="number" id="finMv" min="1" style="width:6em"> ${UAH}<button class="go" data-a="finMove">🔁 Перенести</button></div>
    <h3>🧮 Звірити з готівкою</h3><div class="prow">${finCfg.jars.map(j => `<label>${j.icon} <input type="number" class="finReal" data-j="${j.id}" min="0" placeholder="${J.bal[j.id]}" style="width:5em"></label>`).join('')}
      <button class="go" data-a="finReconcile">🧮 Звірити</button><small class="hint">впишіть, скільки насправді в баночці; різниця запишеться як виправлення</small></div>
    <h3>📒 Останні записи</h3>${recs.map(w => `<div class="prow">${w.day} · ${walletLine(w)} ${w.note ? `· ${esc(w.note)}` : ''} · ${byKid(w) ? '✍️ записав Марк' : '👨'}
      <button class="ghost" data-a="finDel" data-v="${w.id}">🗑️</button></div>`).join('') || '<p>Записів ще немає</p>'}`;
}
// Whole hryvnias, positive, not more than the jar has (no minuses anywhere).
const finAmount = (v, max) => { const n = Math.floor(+v); if (!(n > 0)) { toast('Вкажи суму 🙂'); return 0; } if (n > max) { toast(`У баночці лише ${max} ${UAH}`); return 0; } return n; };
const walletAdd = (dbx, rec) => fb.setDoc(fb.doc(dbx, 'kids', S.kidId, 'wallet', crypto.randomUUID()), { ...rec, day: today(), at: iso() });

// ---------- Bookshelf (reading.json): a reading day = Academy XP, a finished book = talk with dad or mom ----------
const bookArr = () => Object.entries(S.books).map(([id, b]) => ({ id, ...b })).sort((a, b) => String(a.at).localeCompare(String(b.at)));
// The cover: Mark's photo (loaded only when drawn), an image url, or the emoji on the book's colour
function bookCover(b, cls = 'lg') {
  const f = bookFace(b, readCfg.coverArt);
  return f.photo ? photoImg(f.photo, `bphoto ${cls}`) : f.art ? pic(`books/${f.art}.png`, f.emoji, `${cls} bart`) : f.url ? `<img class="pic ${cls}" src="${esc(f.url)}" alt="">` : `<span class="pic ${cls}"><i>${esc(f.emoji)}</i></span>`;
}
const bookCol = b => bookColor(b, b.id, readCfg.spineColors);
const shelfView = () => { try { return localStorage.shelfView === 'spines' ? 'spines' : 'covers'; } catch { return 'covers'; } };
function bookCard(b) {
  const wait = C.reading.pending[b.id], told = retellsOf(b.id).length;
  return `<div class="book ${b.status === 'done' ? 'done' : ''}" style="--c:${bookCol(b)}">${bookCover(b)}<b>${esc(b.title)}</b>${b.author ? `<small>${esc(b.author)}</small>` : ''}
    ${wait ? `<small class="wait">🎤 Розкажи, і отримаєш +${wait} 📜</small>` : ''}
    <button class="go tell" data-a="bookTell" data-v="${b.id}">🎤 Розкажи про книжку</button>
    ${told ? `<button class="ghost" data-a="bookTales" data-v="${b.id}">📝 Мої розповіді (${told})</button>` : ''}
    ${photoBtn(bookRef(b.id), b.photoId ? '📷 Інше фото' : '📷 Сфотографувати книжку', 'ghost bookphoto')}
    ${b.status === 'done' ? `<small>✅ ${b.doneDay ? b.doneDay.slice(8) + '.' + b.doneDay.slice(5, 7) : ''}${b.note ? ` · 💬 «${esc(b.note)}»` : ''}</small>`
      : b.finished ? '<small>⏳ чекає розмови з татом чи мамою</small>' : `<button class="go" data-a="bookDone" data-v="${b.id}">🎉 Дочитав!</button>`}</div>`;
}
// A tiny cover for lists: the emoji (a PNG cover shows its emoji)
const coverMini = b => esc(bookFace({ cover: b.cover }, readCfg.coverArt).emoji || '📖');
const spineTop = b => { const f = spineFace(b, readCfg.coverArt); return f.art ? pic(`books/${f.art}.png`, f.emoji, 'spart') : `<i>${esc(f.emoji)}</i>`; };
// A spine on the shelf: colour and height from the book, emoji on top, the title upright; a tap opens the book
const bookSpine = b => `<button class="spine ${b.status === 'done' ? 'done' : ''}" style="--c:${bookCol(b)};height:${spineHeight(b.id)}px" data-a="bookOpen" data-v="${b.id}">
  ${spineTop(b)}<span class="st">${esc(b.title)}</span>${C.reading.pending[b.id] ? '<em>🎤</em>' : ''}</button>`;
// Mark's own words about a book: dictated notes and old book-mode chat questions, oldest first; a chat that starts from a note isn't shown twice
const retellsOf = id => retellList(Object.values(S.retells), Object.values(S.chats)).filter(c => c.bookId === id)
  .filter((c, i, all) => !c.chat || !all.some(x => !x.chat && x.day === c.day && x.text.startsWith(c.text.slice(0, 60))))
  .sort((a, b) => String(a.at).localeCompare(String(b.at)));
function booksScreen() {
  const R = C.reading, all = bookArr(), now = all.filter(b => b.status !== 'done'), done = all.filter(b => b.status === 'done');
  const spines = shelfView() === 'spines', show = spines ? bookSpine : bookCard;
  return `<h2>📚 Книжкова полиця <small>📅 днів: ${R.days.size} · ⏱️ ${R.minutes} хв · ✅ книжок: ${R.done}</small></h2>
    ${R.readToday ? '<div class="advisor">📖 Сьогодні ти вже читав. Молодець! Розкажи про книжку 🎤</div>'
      : now.length ? `<button class="big go readbtn" data-a="readToday">📖 Я читав сьогодні</button>` : ''}
    <button class="big" data-a="bookAdd">＋ Книжка</button>
    <div class="tabs shelfview"><button class="${spines ? '' : 'on'}" data-a="shelfView" data-v="covers">🖼️ Обкладинки</button><button class="${spines ? 'on' : ''}" data-a="shelfView" data-v="spines">📚 Корінці</button></div>
    <h3>📖 Читаю</h3><div class="shelf ${spines ? 'spines' : ''}">${now.map(show).join('') || '<p class="hint">Додай книжку, яку читаєш 🙂</p>'}</div>
    <h3>✅ Прочитано</h3><div class="shelf ${spines ? 'spines' : ''}">${done.map(show).join('') || '<p class="hint">Тут з\'являться прочитані книжки</p>'}</div>`;
}
function booksParent() {
  const all = bookArr(), wait = all.filter(b => b.status !== 'done' && b.finished), rest = all.filter(b => !(b.status !== 'done' && b.finished));
  const days = [...Array(28)].map((_, i) => addDays(weekStart(today()), i - 21)), R = C.reading; // 4 calendar weeks, Mon..Sun columns
  const opt = id => `<option value="${id}" ${id === readCfg.covers[0] ? 'selected' : ''}>${id}</option>`;
  return `<h3>⏳ Чекають підтвердження</h3>${wait.map(b => `<div class="prow">${coverMini(b)} <b>${esc(b.title)}</b> · дочитав ${esc(b.finished)}
      <input id="bn-${b.id}" placeholder="Що розповів Марк (необов'язково)" maxlength="200"><button class="go" data-a="bookConfirm" data-v="${b.id}">✅ Прочитано</button></div>`).join('') || '<p>Немає</p>'}
    <h3>➕ Додати книжку</h3><div class="prow"><input id="pbTitle" placeholder="Назва" maxlength="80"><input id="pbAuthor" placeholder="Автор" maxlength="80">
      <select id="pbCover">${readCfg.covers.map(opt).join('')}</select><input id="pbUrl" placeholder="або url обкладинки"><button class="go" data-a="bookPAdd">➕ Додати</button></div>
    <h3>📅 Дні читання за 4 тижні: ${days.filter(d => R.days.has(d)).length}</h3>
    <div class="rdays">${days.map(d => `<span class="${R.days.has(d) ? 'on' : ''}" title="${d}">${DAYS[weekday(d) - 1]}<b>${+d.slice(8)}</b></span>`).join('')}</div>
    <h3>📚 Усі книжки</h3>${rest.map(b => `<div class="prow">${coverMini(b)} <b>${esc(b.title)}</b>${b.author ? ' · ' + esc(b.author) : ''} · ${b.status === 'done' ? '✅ ' + (b.doneDay || '') : '📖 читає'} · ${whoAdded(b.addedBy)}
      <button class="ghost" data-a="bookDel" data-v="${b.id}">🗑️</button></div>`).join('') || '<p>Книжок ще немає</p>'}`;
}

// ---------- Ask the advisor (worker/, Socratic method): no rewards, every pair is saved for parents ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const chatAdv = () => S.chat.adv || (ADVISORS.includes(S.kid.advisors?.academy) ? S.kid.advisors.academy : ADVISORS[1]);
// Mic: tap to talk, tap again to stop. Android ends a session after a pause, so we restart it while still listening.
// box: where the words go — { screen, id (textarea), max, put(text), done() after stop }.
const CHAT_BOX = { screen: 'ask', id: 'chatQ', max: 300, put: t => { S.chat.draft = t; },
  done: () => { if (S.chat.draft?.trim()) A.chatSend(); else { sound(SND.no); toast('🎤 Не почув. Спробуй ще раз'); } } };
let MIC = null;
function micStart(box = CHAT_BOX) {
  if (window.speechSynthesis?.speaking) sayStop();
  const rec = new SR(), m = MIC = { rec, box, listening: true, base: $('#' + box.id)?.value || '', part: '', tmp: '', ended: null };
  rec.lang = 'uk-UA'; rec.continuous = true; rec.interimResults = true;
  rec.onresult = e => {
    if (MIC !== m) return;
    const rs = [...e.results], fin = rs.filter(r => r.isFinal), tmp = rs.filter(r => !r.isFinal), txt = l => l.map(r => r[0].transcript).join(' ');
    m.part = txt(fin); m.tmp = txt(tmp);
    const t = joinSpeechMax(box.max, m.base, m.part, m.tmp); box.put(t);
    const q = $('#' + box.id); if (q) q.value = t;
  };
  rec.onerror = e => {
    if (MIC !== m || e.error === 'no-speech' || e.error === 'aborted') return;
    toast(/not-allowed/.test(e.error) ? '🎤 Дозволь мікрофон у налаштуваннях браузера' : '🎤 Не почув. Спробуй ще раз');
    micAbort();
  };
  rec.onend = () => {
    if (MIC !== m) return;
    m.base = joinSpeechMax(box.max, m.base, m.part, m.tmp); m.part = m.tmp = ''; // keep what was heard before the pause
    if (m.listening) setTimeout(() => { if (MIC === m && m.listening) try { rec.start(); } catch { } }, 150);
    else m.ended?.();
  };
  m.timer = setTimeout(micSend, 60000);
  try { rec.start(); } catch { MIC = null; return toast('🎤 Не почув. Спробуй ще раз'); }
  sound([880]); render();
}
async function micSend() {
  const m = MIC; if (!m?.listening) return;
  m.listening = false; clearTimeout(m.timer);
  await new Promise(res => { m.ended = res; try { m.rec.stop(); } catch { res(); } setTimeout(res, 800); });
  if (MIC !== m) return; // aborted while waiting
  MIC = null; render();
  m.box.done();
}
function micAbort() {
  const m = MIC; if (!m) return;
  MIC = null; clearTimeout(m.timer); m.listening = false;
  try { m.rec.abort(); } catch { }
  render();
}
// Voice: Android keeps silent without a Ukrainian voice, and cuts one long utterance after ~15 s, so we speak sentence by sentence.
let UK_VOICE = null, SAYING = null, sayToken = 0;
const pickUkVoice = () => { UK_VOICE = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase() === 'uk-ua') || null; };
if ('speechSynthesis' in window) { pickUkVoice(); speechSynthesis.addEventListener('voiceschanged', pickUkVoice); }
const chatAuto = () => localStorage.getItem('chatVoice') === '1';
function sayStop() { sayToken++; SAYING = null; window.speechSynthesis?.cancel(); render(); }
function sayUk(text, i) {
  if (!('speechSynthesis' in window)) return;
  if (!UK_VOICE) pickUkVoice();
  if (!UK_VOICE) return toast('🔇 Немає українського голосу. Налаштування Android → Мова → Синтез мови → Google → Українська');
  const parts = sentences(text), tok = ++sayToken;
  if (!parts.length) return;
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  SAYING = i; render();
  setTimeout(() => {
    if (tok !== sayToken) return;
    parts.forEach((p, k) => {
      const u = new SpeechSynthesisUtterance(p);
      u.voice = UK_VOICE; u.lang = 'uk-UA'; u.rate = 0.95; // some Android voices report uk_UA
      if (k === parts.length - 1) u.onend = u.onerror = () => { if (tok === sayToken) { SAYING = null; render(); } };
      speechSynthesis.speak(u);
    });
  }, 60);
}
// ---------- Retell: a dictated note about a book (kids/{kidId}/retells); XP for reading waits for it, the chat is optional ----------
const TELL_MAX = 1500, TELL_BOX = { screen: 'tell', id: 'tellQ', max: TELL_MAX, put: t => { if (S.tell) S.tell.text = t; }, done: () => {} };
function tellScreen() {
  const t = S.tell, b = t && S.books[t.bookId];
  if (!b) { S.screen = 'books'; return booksScreen(); }
  const head = `<div class="tellbook">${bookCover(b)}<b>${esc(b.title)}</b></div>`;
  if (t.saved) return `${head}<div class="telldone"><h1>📖 Розповідь збережена!</h1>${t.saved.wait ? `<p class="msg">+${t.saved.wait} 📜 за читання 🎉</p>` : ''}
      <p class="bubble me">${esc(t.text)}</p>
      <div class="tellbtns">${AI_URL ? '<button class="big go" data-a="tellChat">💬 Хочеш, радник спитає про це?</button>' : ''}<button class="big" data-a="tellCancel">📚 До полиці</button></div></div>`;
  return `<h2>🎤 Розкажи про книжку</h2>${head}
    ${SR ? `<button class="micbig ${MIC ? 'rec' : ''}" data-a="tellMic" aria-label="${MIC ? 'Стоп' : 'Говорити'}">${MIC ? '⏹️' : '🎤'}<small>${MIC ? 'Стоп' : 'Говори'}</small></button>
      ${MIC ? '<p class="michint">🔴 Говори… натисни ще раз, коли скінчиш</p>' : ''}` : ''}
    <textarea id="tellQ" maxlength="${TELL_MAX}" rows="6" placeholder="Хто там був і що сталося? Можна голосом 🎤 або написати">${esc(t.text)}</textarea>
    <div class="tellbtns"><button class="big go" data-a="tellSave">✅ Готово</button><button class="big" data-a="tellCancel">✖ Скасувати</button></div>`;
}
const SEEN = new WeakSet(); // chat messages already drawn once
function askScreen() {
  if (!AI_URL) return `<div class="center"><div class="logo">😴</div><p class="msg">Радник ще спить. Спитай пізніше!</p></div>`;
  const c = S.chat, adv = chatAdv();
  const fresh = m => { if (SEEN.has(m)) return ''; SEEN.add(m); return 'new'; }; // only a bubble that just appeared animates
  return `<h2>💬 ${c.book ? 'Розкажи про книжку' : 'Спитай радника'}</h2>
    ${c.book ? `<div class="advisor bookmode">📖 «${esc(c.book.title)}» <button class="ghost" data-a="chatBookOff">✖ Звичайні запитання</button></div>` : ''}
    <div class="chips advpick">${ADVISORS.map(n => `<button class="${n === adv ? 'on' : ''}" data-a="chatAdv" data-v="${n}">🧑 ${n}</button>`).join('')}</div>
    <div class="chatlog">${c.msgs.map((m, i) => `<div class="bubble ${m.role === 'user' ? 'me' : 'adv'} ${fresh(m)}">${m.role === 'user' ? '' : `<b>${esc(m.adv || adv)}:</b> `}${esc(m.content)}
      ${m.role === 'assistant' ? `<button class="sayb" data-a="chatSay" data-v="${i}" aria-label="${SAYING === i ? 'Зупинити' : 'Озвучити'}">${SAYING === i ? '⏹️' : '🔊'}</button>` : ''}</div>`).join('')
      || (c.book ? `<p class="hint">Розкажи своїми словами, що ти прочитав: хто там був і що сталося. Можна голосом 🎤</p>`
        : `<p class="hint">Спитай про техніку, природу, історію, числа чи гроші. ${esc(adv)} допоможе додуматись самому 🧠</p>`)}
      ${c.busy ? `<div class="bubble adv thinking">${esc(adv)} думає… 🤔</div>` : ''}${c.err ? `<div class="bubble err">${esc(c.err)}</div>` : ''}</div>
    <div class="askrow"><textarea id="chatQ" maxlength="300" rows="2" placeholder="Твоє запитання…">${esc(c.draft || '')}</textarea>
      ${SR ? `<button class="big ${MIC ? 'rec' : ''}" data-a="chatMic" aria-label="${MIC ? 'Відправити' : 'Сказати голосом'}">${MIC ? '⏺️' : '🎤'}</button>` : ''}
      <button class="big go" data-a="chatSend" ${c.busy ? 'disabled' : ''}>➤ Спитати</button></div>
    ${MIC ? '<p class="michint">🔴 Говори… натисни ще раз, коли скінчиш</p>' : ''}
    <div class="chatopts">${c.msgs.length ? '<button class="ghost" data-a="chatNew">🔄 Нова розмова</button>' : ''}
      <button class="ghost ${chatAuto() ? 'on' : ''}" data-a="chatAuto">🔊 Читати відповіді вголос ${chatAuto() ? '✅' : '⬜'}</button></div>${c.left != null ? ` <small class="hint">Ще запитань сьогодні: ${c.left}</small>` : ''}`;
}
async function askAdvisor(q) {
  const c = S.chat, adv = chatAdv(), prev = c.msgs;
  c.msgs = chatTrim([...c.msgs, { role: 'user', content: q }]); c.busy = true; c.err = ''; render();
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
  // Once a day (first question on this device) the kid's request carries what he has grown in; never for dad
  let growth = ''; try { if (S.role === 'child' && localStorage.growthDay !== today()) growth = growthFacts(calcInput(), today()); } catch { }
  try {
    const r = await fetch(AI_URL, { method: 'POST', signal: ctl.signal,
      headers: { 'Authorization': 'Bearer ' + await S.user.getIdToken(), 'Content-Type': 'application/json' }, body: JSON.stringify({ ...chatBody(adv, c.msgs, c.book?.title), ...(growth ? { growth } : {}) }) });
    if (!r.ok) throw { status: r.status };
    if (growth) try { localStorage.growthDay = today(); } catch { }
    const { text, left } = await r.json();
    if (!text) throw { status: 0 };
    c.msgs = chatTrim([...c.msgs, { role: 'assistant', content: text, adv }]); c.left = left ?? null; sound([660, 880]);
    if (chatAuto() && S.screen === 'ask') sayUk(text, c.msgs.length - 1);
    const book = c.book, wait = book && q.length >= readCfg.settings.retellMinChars ? C.reading.pending[book.id] : 0;
    fb.setDoc(kref(db, 'chat', crypto.randomUUID()), chatRecord(today(), adv, q, text, iso(), book?.id)).catch(e => console.warn('chat log', e));
    if (wait) { confetti(40); toast(`📖 Дякую за розповідь! +${wait} 📜 за читання`); }
  } catch (e) {
    c.msgs = prev; c.err = chatError(e?.status); c.draft = q; sound(SND.no); // history as before the question; the question goes back into the box
  } finally { clearTimeout(timer); c.busy = false; render(); }
}
function chatParent() {
  const tells = Object.entries(S.retells).map(([id, x]) => ({ id, ...x })).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 30);
  return `<h3>📖 Розповіді</h3>${tells.map(x => `<div class="prow chatrow"><small>${esc(x.day)} · 📖 «${esc(S.books[x.bookId]?.title || '?')}»${x.minutes ? ` · ⏱️ ${x.minutes} хв` : ''}</small>
    <div>${esc(x.text)}</div><button class="ghost" data-a="retellDel" data-v="${x.id}">🗑️</button></div>`).join('') || '<p>Розповідей ще немає</p>'}
    <h3>💬 Розмови з радником</h3>${chatList()}`;
}
function chatList() {
  const list = Object.entries(S.chats).map(([id, x]) => ({ id, ...x })).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 30);
  return list.map(x => `<div class="prow chatrow"><small>${esc(x.day)} · 🧑 ${esc(x.advisor)}${x.bookId ? ` · 📖 розповідь про «${esc(S.books[x.bookId]?.title || '?')}»` : ''}</small><div>❓ <b>${esc(x.q)}</b></div><div>💬 ${esc(x.a)}</div>
    <button class="ghost" data-a="chatDel" data-v="${x.id}">🗑️</button></div>`).join('') || '<p>Розмов ще не було</p>';
}

// ---------- Photos: compressed on the tablet, kept as a dataURL in kids/{kidId}/photos (Storage needs a paid plan) ----------
// Loaded one by one, only for what the open screen shows; never the whole collection.
function photoImg(id, cls = 'thumb') {
  if (!id) return '';
  const p = S.photos[id];
  if (p === undefined) { S.photos[id] = null; fb.getDoc(kref(db, 'photos', id)).then(d => { S.photos[id] = d.data()?.img || ''; render(); }).catch(() => { S.photos[id] = ''; }); }
  return p ? `<img class="${cls}" src="${p}" alt="📷">` : `<span class="${cls} ph">📷</span>`;
}
// The camera button: what happens after the photo is saved is picked by `ref` ('lego:<id>' | 'lab:<id>' | 'dream:<id>' | 'free').
const photoBtn = (ref, label = '📷 Додати фото', cls = 'big go') => `<label class="${cls} photobtn">${label}<input type="file" accept="image/*" capture="environment" data-photo="${ref}" hidden></label>`;
async function shrinkPhoto(file) {
  const img = await createImageBitmap(file), k = Math.min(1, 800 / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  let q = 0.7, url = cv.toDataURL('image/jpeg', q);
  while (url.length > 200000 && q > 0.3) url = cv.toDataURL('image/jpeg', q -= 0.1); // the rules allow 200 000 characters
  return url.length <= 200000 ? url : null;
}
async function savePhoto(ref, file) {
  const img = await shrinkPhoto(file).catch(() => null);
  if (!img) return toast('📷 Не вийшло зберегти фото. Спробуй ще раз');
  const d = db, id = crypto.randomUUID();
  await fb.setDoc(fb.doc(d, 'kids', S.kidId, 'photos', id), { ref, img, day: today(), by: S.role === 'parent' ? 'parent' : 'kid', at: iso() });
  S.photos[id] = img;
  const { kind, key } = refOf(ref);
  if (kind === 'lego' || kind === 'free') {
    await fb.setDoc(kref(db, 'builds', crypto.randomUUID()), { taskId: kind === 'free' ? 'free' : key, photoId: id, day: today(), at: iso() });
    S.legoT = null; confetti(50); sound(SND.fanfare); toast('🧱 Супер! Тато подивиться фото й підтвердить');
  } else if (kind === 'lab') { await labWrite(key, { photoId: id }); sound(SND.tick); toast('📷 Фото схеми збережено. Тато побачить його'); }
  else if (kind === 'book') { // one cover per book: the new photo replaces the old one, which goes away if the rules allow
    const old = S.books[key]?.photoId;
    await fb.updateDoc(fb.doc(d, 'kids', S.kidId, 'books', key), { photoId: id });
    if (old && old !== id) fb.deleteDoc(fb.doc(d, 'kids', S.kidId, 'photos', old)).catch(() => { });
    closeModal(); confetti(30); sound(SND.tick); toast('📷 Обкладинка є!');
  } else if (kind === 'dream') { await fb.updateDoc(fb.doc(d, 'kids', S.kidId, 'dreams', key), { photoId: id }); sound(SND.tick); toast('📷 Фото мрії збережено'); }
  render();
}
document.addEventListener('change', e => {
  const ref = e.target.dataset?.photo, file = e.target.files?.[0];
  if (ref && file) { toast('📷 Зберігаю…'); savePhoto(ref, file).catch(err => toast('⚠️ ' + err.message)); e.target.value = ''; }
});

// ---------- LEGO builder (lego.json): pick a task, build, photo, dad confirms; ⚙️ once per task ----------
const LEGO = Object.fromEntries(legoCfg.tasks.map(t => [t.id, t]));
const buildArr = () => Object.entries(S.builds).map(([id, b]) => ({ id, ...b })).sort((a, b) => String(b.at).localeCompare(String(a.at)));
function legoScreen() {
  const L = C.lego, st = legoCfg.settings, builds = buildArr(), t = LEGO[S.legoT];
  const wait = id => builds.some(b => b.taskId === id && !b.confirmedBy);
  if (t) return `<h2><button class="ghost" data-a="legoPick">⬅ Завдання</button> ${t.icon} ${esc(t.name)}</h2>
    <div class="legohero"><span class="pic xxl"><i>${t.icon}</i></span><div><p class="msg">${esc(t.task)}</p>
      <p>⚙️ +${t.xp}${L.done.has(t.id) ? ' · ✅ вже зроблено (повтор без ⚙️)' : ''}</p></div></div>
    ${wait(t.id) ? '<p class="advisor">⏳ Фото вже в тата, чекає підтвердження</p>' : ''}${photoBtn('lego:' + t.id, '📷 Я зробив!')}`;
  const freeWeek = builds.some(b => b.taskId === 'free' && b.confirmedBy && weekStart(b.day) === weekStart(today()));
  return `<h2>🧱 Збудуй <small>⚙️ ${L.xp} · ✅ ${L.done.size}/${legoCfg.tasks.length}</small></h2>
    ${Object.entries(legoCfg.levels).map(([l, name]) => { l = +l; const open = L.open.has(l);
      return `<h3>${open ? '' : '🔒 '}Рівень ${l}: ${esc(name)} <small>${L.doneIn(l)}/${legoCfg.tasks.filter(x => x.level === l).length}</small></h3>
        ${open ? '' : `<p class="hint">Відкриється, коли зробиш ${st.unlockNextLevelAfter} завдання рівня ${l - 1}</p>`}
        <div class="grid">${legoCfg.tasks.filter(x => x.level === l).map(x => `<button class="card ${open ? '' : 'locked'} ${L.done.has(x.id) ? 'done' : ''}" data-a="legoPick" data-v="${x.id}" ${open ? '' : 'disabled'}>
          <span class="pic lg"><i>${x.icon}</i></span><b>${esc(x.name)}</b><small>${L.done.has(x.id) ? '✅' : wait(x.id) ? '⏳ чекає тата' : `⚙️ ${x.xp}`}</small></button>`).join('')}</div>`; }).join('')}
    <h3>🆓 Вільна збірка</h3><p class="hint">Збудуй що завгодно! ⚙️ ${st.freeBuild.xp} раз на тиждень${freeWeek ? ' · цього тижня вже є ✅' : ''}</p>${photoBtn('free', '📷 Моя вигадка')}
    ${builds.length ? `<h3>🖼️ Мої збірки</h3><div class="grid gallery">${builds.slice(0, 12).map(b => `<div class="card">${photoImg(b.photoId)}
      <b>${b.taskId === 'free' ? '🆓 Вільна' : `${LEGO[b.taskId]?.icon || ''} ${esc(LEGO[b.taskId]?.name || '')}`}</b><small>${dayName(b.day)} · ${b.confirmedBy ? '✅' : '⏳'}</small>
      ${!b.confirmedBy && b.day >= addDays(today(), -7) ? `<button class="ghost" data-a="legoDel" data-v="${b.id}">🗑️</button>` : ''}</div>`).join('')}</div>` : ''}`;
}
function legoParent() {
  const list = buildArr(), wait = list.filter(b => !b.confirmedBy), done = list.filter(b => b.confirmedBy).slice(0, 12);
  const name = b => b.taskId === 'free' ? '🆓 Вільна збірка' : `${LEGO[b.taskId]?.icon || ''} ${esc(LEGO[b.taskId]?.name || b.taskId)} · ⚙️ ${LEGO[b.taskId]?.xp || 0}`;
  return `<h3>🧱 Підтвердити збірку</h3>${wait.map(b => `<div class="prow">${photoImg(b.photoId, 'thumb big')} <b>${name(b)}</b> · ${b.day}
      <button class="go" data-a="legoOk" data-v="${b.id}">✅ Підтвердити збірку</button><button class="ghost" data-a="legoPDel" data-v="${b.id}">🗑️</button></div>`).join('') || '<p>Немає нових збірок</p>'}
    <h3>✅ Підтверджені</h3>${done.map(b => `<div class="prow">${photoImg(b.photoId)} ${name(b)} · ${b.day}</div>`).join('') || '<p>Ще немає</p>'}`;
}

// ---------- Bank (catalog.bank): deposits grow every week; everything is computed from kids/{kidId}/bank ----------
const MONTHS = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const dayName = s => `${+s.slice(8)} ${MONTHS[+s.slice(5, 7) - 1]}`;
const bankPic = cls => { const bk = catalog.bank, st = Math.max(1, C.bank.stage); return pic(`buildings/${bk.stages[st]}`, bk.icon, cls); };
function bankCard() {
  const bk = catalog.bank;
  return `<button class="building b-bank" data-a="go" data-v="bank">${bankPic('xl')}<b>${esc(bk.name)}</b><small>${esc(bk.stageNames[Math.max(1, C.bank.stage) - 1])}</small><span>🪙 ${C.bank.inBank}</span></button>`;
}
function bankScreen() {
  const bk = catalog.bank, B = C.bank, f = [1, 4, 52].map(B.forecast);
  const weeks = [...Array(12)].map((_, i) => B.forecast(i + 1)), max = Math.max(1, ...weeks);
  const presets = bk.presets.map(p => [p, p === 'half' ? Math.floor(C.coins / 2) : p === 'all' ? C.coins : p, p === 'half' ? 'половину' : p === 'all' ? 'усе' : p]);
  const deps = Object.values(S.bank).sort((a, b) => String(b.at).localeCompare(a.at));
  return `<section class="bankscr"><div class="center bankhead">${bankPic('xxl')}<h1>У банку: ${B.inBank} 🪙</h1>
      <p class="msg">💼 Вільних: ${C.coins} 🪙 · 💰 відсотків разом: ${B.interest} 🪙</p>
      ${B.inBank ? `<p class="hint">📈 через тиждень ${f[0]} · через місяць ${f[1]} · через рік ≈${f[2]}</p>` : `<p class="hint">Поклади монети — і кожного тижня їх стане більше на ${Math.round(bk.rate * 100)}%!</p>`}</div>
    ${B.inBank ? `<div class="grow">${weeks.map((w, i) => `<span style="height:${Math.round(100 * w / max)}%" title="${w}"><small>${i + 1}</small></span>`).join('')}</div>` : ''}
    <h3>➕ Покласти</h3><div class="presets">${presets.map(([p, n, label]) => `<button class="go" data-a="deposit" data-v="${p}" ${n < bk.minDeposit || n > C.coins ? 'disabled' : ''}>${label}${typeof p === 'string' ? `<small>${n} 🪙</small>` : ' 🪙'}</button>`).join('')}</div>
    ${B.inBank ? '<button class="big ghost" data-a="withdraw">🪙 Забрати все</button>' : ''}
    ${deps.length ? `<h3>📜 Вклади</h3>${deps.map(x => `<div class="prow ${x.closedDay ? 'closed' : ''}">з ${dayName(x.day)}: ${x.amount} → <b>${depositValue(x, today(), bk)}</b> 🪙${x.closedDay ? ` · забрано ${dayName(x.closedDay)}` : ''}</div>`).join('')}` : ''}</section>`;
}

// ---------- English flashcards (english.json): flip, swipe ✅/🔁, browser voice ----------
const newPerDay = () => S.engPrefs?.newPerDay ?? engCfg.settings.newPerDay;
const WORD = Object.fromEntries(engCfg.words.map(w => [w.id, w]));
let VOICE = null;
function pickVoice() {
  const v = speechSynthesis.getVoices(), { lang, fallbackLang } = engCfg.settings.voice, is = l => x => x.lang.replace('_', '-').toLowerCase() === l.toLowerCase();
  VOICE = v.find(is(lang)) || v.find(is(fallbackLang)) || null;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.addEventListener('voiceschanged', () => { const had = !!VOICE; pickVoice(); if (had !== !!VOICE) render(); }); }
function say(text) {
  if (!VOICE) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = VOICE; u.lang = VOICE.lang; u.rate = engCfg.settings.voice.rate;
  speechSynthesis.speak(u);
}
const enSide = w => `<b class="w">${esc(w.en)}</b><small class="pron">[${esc(w.pron)}]</small>${VOICE ? `<button class="sayb" data-a="say" data-v="${w.id}">🔊</button>` : ''}`;
const ukSide = w => `<span class="pic xl"><i>${w.icon}</i></span><b class="w">${esc(w.uk)}</b>`;
const englishShown = es => { const it = es.queue[es.i]; return it.isNew || (it.dir === 'en') !== es.flipped; };
function englishScreen() {
  const es = S.es, E = C.english;
  if (es?.summary) return es.summary;
  if (es) {
    const it = es.queue[es.i], w = WORD[it.word];
    const key = es.i + ':' + es.flipped;
    if (es.said !== key && englishShown(es)) { es.said = key; setTimeout(() => say(w.en), 250); }
    const head = `<div class="eprog"><span class="bar"><span style="width:${Math.round(100 * es.i / es.queue.length)}%"></span></span><b>${es.i + 1} / ${es.queue.length}</b></div>`;
    if (it.isNew) return `<div class="drill">${head}<p class="hint">✨ Нове слово</p>
      <div class="fcard intro"><div class="inner"><div class="face">${ukSide(w)}<hr>${enSide(w)}</div></div></div>
      <button class="big go" data-a="egot">👍 Запам'ятав</button><button class="ghost" data-a="equit">✖️ Завершити</button></div>`;
    const [front, back] = it.dir === 'en' ? [enSide(w), ukSide(w)] : [ukSide(w), enSide(w)];
    return `<div class="drill">${head}<p class="hint">${it.dir === 'en' ? '🇬🇧 → 🇺🇦' : '🇺🇦 → 🇬🇧'} · тапни, щоб перевернути</p>
      <div class="fcard ${es.flipped ? 'flip' : ''}"><div class="inner"><div class="face front">${front}</div><div class="face back">${back}</div></div>
        <span class="stamp ok">✅</span><span class="stamp no">🔁</span></div>
      <div class="eans"><button class="again" data-a="eagain">🔁<small>Ще повторю</small></button><button class="go" data-a="eknow">✅<small>Знаю</small></button></div>
      <button class="ghost" data-a="equit">✖️ Завершити</button></div>`;
  }
  const q = englishQueue(S.words, engCfg, today(), 0, newPerDay());
  return `<h2>🇬🇧 Англійська</h2>
    <p class="msg">📚 Вивчено <b>${E.learned.length}</b> ${plural(E.learned.length, 'слово', 'слова', 'слів')} · 🔄 у роботі ${E.inWork} · 📅 сьогодні ${q.length} ${plural(q.length, 'картка', 'картки', 'карток')}</p>
    ${q.length ? `<button class="big go" data-a="estart">▶️ Почати</button>`
      : `<div class="alldone"><div class="logo">🎉</div><h2>Усе повторено! Нові слова завтра</h2><button class="big go" data-a="emore">➕ Ще 5 нових слів</button></div>`}
    <p class="hint">${E.rewardedToday ? 'Монети за сьогодні вже зібрано 👍' : `🪙 Заняття з ${engCfg.settings.minCardsForReward}+ карток дасть ${engCfg.settings.coins} 🪙`}</p>
    <div class="topics">${E.topics.map(t => `<div class="topic"><span>${t.icon} ${esc(t.name)}</span><span class="bar"><span style="width:${Math.round(100 * t.learned / t.total)}%"></span></span><small>${t.learned}/${t.total}</small></div>`).join('')}</div>`;
}
function startEnglish(extra) {
  const queue = englishQueue(S.words, engCfg, today(), extra, newPerDay());
  if (!queue.length) return toast('Нових слів більше немає 🙂');
  S.es = { queue, i: 0, flipped: false, cards: 0, known: 0, local: { ...S.words } };
  S.screen = 'english'; sound([660, 880]); render();
}
function nextCard() {
  const es = S.es;
  es.i++; es.flipped = false;
  if (es.i >= es.queue.length) return finishEnglish();
  render();
}
function answerCard(known) {
  const es = S.es, it = es.queue[es.i], id = `${it.word}_${it.dir}`, t = today(), set = (k, v) => {
    es.local[k] = v;
    fb.setDoc(fb.doc(db, 'kids', S.kidId, 'words', k), { ...v, at: iso() }).catch(e => toast('⚠️ ' + e.message));
  };
  if (!it.repeat) { // repeats in the same session are practice only
    set(id, reviewCard(S.words[id], known, t, engCfg.settings));
    if (it.check) set(it.word + '_uk', { step: 0, best: 0, due: addDays(t, 1), ok: 0, miss: 0 }); // the 🇺🇦→🇬🇧 card starts tomorrow
    es.cards++; if (known) es.known++;
  }
  if (!known) es.queue.push({ word: it.word, dir: it.dir, repeat: true });
  sound(known ? SND.tick : [520, 440]);
  nextCard();
}
function swipeOut(known) {
  const c = $('.fcard:not(.intro)');
  if (!c || c.dataset.out) return;
  c.dataset.out = 1; c.dataset.swipe = known ? 'ok' : 'no';
  c.style.transform = `translateX(${known ? 120 : -120}vw) rotate(${known ? 30 : -30}deg)`;
  setTimeout(() => answerCard(known), 260);
}
async function finishEnglish() {
  const es = S.es, s = engCfg.settings, t = today(), before = C.english;
  if (es.cards) await fb.setDoc(fb.doc(db, 'kids', S.kidId, 'english', crypto.randomUUID()), { day: t, cards: Math.min(es.cards, 50), at: iso() }).catch(e => toast('⚠️ ' + e.message));
  const after = englishState(es.local, [...Object.values(S.english), { day: t, cards: es.cards }], engCfg, t);
  const paid = !before.rewardedToday && es.cards >= s.minCardsForReward;
  const newWords = after.learned.filter(id => !before.learned.includes(id)), newMs = after.milestones.filter(m => !before.milestones.includes(m));
  es.summary = `<div class="center summary"><div class="logo">${newMs.length ? '📚' : '🇬🇧'}</div><h1>${es.cards} ${plural(es.cards, 'картка', 'картки', 'карток')} · ✅ ${es.known}</h1>
    <p class="msg">${paid ? `+${s.coins} 🪙 · +${s.xp} 📜` : before.rewardedToday ? 'Монети за сьогодні вже зібрано 👍' : `Монети — за заняття з ${s.minCardsForReward}+ карток`}</p>
    ${newWords.length ? `<h3>🎓 Вивчено нові слова</h3><div class="chips">${newWords.map(id => `<span class="chip">${WORD[id].icon} ${esc(WORD[id].en)}</span>`).join('')}</div>` : ''}
    ${newMs.map(n => `<h1>Новий кубок: Знаю ${n} ${plural(n, 'слово', 'слова', 'слів')}! 🏆</h1><p class="msg">+${s.milestoneCoins} 🪙</p>`).join('')}
    <button class="big go" data-a="edone">👍 Готово</button></div>`;
  if (newMs.length || newWords.length) { sound(SND.fanfare); confetti(60); } else { sound(SND.buy); if (paid) confetti(20); }
  render();
}
// Swipe: the card follows the finger and tilts; past a third of its width it counts, otherwise it springs back. A tap flips it.
let drag = null;
document.addEventListener('pointerdown', e => {
  const c = e.target.closest('.fcard');
  if (!c || c.classList.contains('intro') || c.dataset.out || e.target.closest('[data-a]')) return;
  drag = { c, x: e.clientX, dx: 0 };
  c.setPointerCapture(e.pointerId); c.style.transition = 'none';
});
document.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = drag.dx = e.clientX - drag.x, c = drag.c;
  c.style.transform = `translateX(${dx}px) rotate(${dx / 15}deg)`;
  c.dataset.swipe = dx > 20 ? 'ok' : dx < -20 ? 'no' : '';
});
const dragEnd = () => {
  if (!drag) return;
  const { c, dx } = drag; drag = null;
  c.style.transition = '';
  if (Math.abs(dx) > c.offsetWidth / 3) return swipeOut(dx > 0);
  c.style.transform = ''; c.dataset.swipe = '';
  if (Math.abs(dx) < 8) { // tap = flip in place so the 3D transition plays
    S.es.flipped = !S.es.flipped; c.classList.toggle('flip', S.es.flipped); sound([620]);
    const key = S.es.i + ':' + S.es.flipped;
    if (englishShown(S.es) && S.es.said !== key) { S.es.said = key; say(WORD[S.es.queue[S.es.i].word].en); }
  }
};
document.addEventListener('pointerup', dragEnd);
document.addEventListener('pointercancel', () => { if (drag) { drag.c.style.transform = ''; drag.c.dataset.swipe = ''; drag.c.style.transition = ''; drag = null; } });

// ---------- honor code: principles from honor.json + the kid's own; no XP or coins here ----------
const HONOR_ICONS = ['🛡️', '🔥', '⭐', '💪', '🦁', '🐺', '🦅', '⚓', '🎖️', '❤️', '🤝', '🧠', '⚡', '🌟', '🏔️', '🌱', '🔨', '👑', '🎯', '🕊️'];
const whoAdded = uid => uid === KID_UID ? 'Марк' : uid === PARENT_UID ? 'тато' : 'мама'; // shortcut: any other parent is mom, extend when more parents join
// Finance principles (finance.json) reuse the honor-code cards; k picks the library and collection.
const HK = { honor: { lib: honorLib, st: 'honor', col: 'honor', scr: 'honor' }, fin: { lib: finCfg, st: 'fhonor', col: 'financeHonor', scr: 'finance' } };
function honorList(k = 'honor') {
  const mine = Object.entries(S[HK[k].st]).filter(([, h]) => h.custom).map(([id, h]) => ({ id, ...h.custom, fav: !!h.fav, addedBy: h.addedBy, at: h.at, custom: true }))
    .sort((a, b) => String(a.at).localeCompare(b.at));
  const lib = HK[k].lib.principles.map(p => ({ ...p, fav: !!S[HK[k].st][p.id]?.fav }));
  return [...mine, ...lib.filter(p => p.fav), ...lib.filter(p => !p.fav)];
}
function honorCard(p, k = 'honor') {
  return `<div class="honor ${S.honorOpen.has(k + ':' + p.id) ? 'open' : ''} ${p.fav ? 'fav' : ''}" id="h-${k}-${esc(p.id)}" data-a="honorToggle" data-k="${k}" data-v="${esc(p.id)}">
    <div class="hhead"><span class="hicon">${esc(p.icon)}</span><b>${esc(p.title)}</b>
      <button class="star" data-a="honorFav" data-k="${k}" data-v="${esc(p.id)}" aria-label="Мій принцип">${p.fav ? '⭐' : '☆'}</button></div>
    <div class="hbody"><div>
      ${p.custom ? `<p class="hint">✍️ Додав: ${whoAdded(p.addedBy)}</p>` : ''}
      ${p.explain ? `<p>${esc(p.explain)}</p>` : ''}
      ${p.life ? `<p><b>Як це в житті:</b> ${esc(p.life)}</p>` : ''}
      ${p.who ? `<p class="hint">Слова: ${esc(p.who)}</p>` : ''}
    </div></div></div>`;
}
function weekHonor() {
  const list = honorList(), rot = [...list.filter(p => p.fav), ...list.filter(p => !p.fav)];
  if (!rot.length) return '';
  const week = Math.round(Date.parse(weekStart(today()) + 'T12:00Z') / (7 * 864e5)); // same principle all week
  const p = rot[week % rot.length], adv = Object.values(S.kid.advisors || {});
  return `<div class="advisor" data-a="honorShow" data-v="${esc(p.id)}"><b>🛡️ ${esc(adv[week % adv.length] || ADVISORS[0])}:</b> Принцип тижня — ${esc(p.icon)} «${esc(p.title)}»</div>`;
}

const bar = (v, max) => `<span class="bar"><span style="width:${Math.max(0, Math.min(100, v / max * 100))}%"></span></span>`;
function emblem(e = {}) {
  return `<span class="emblem ${e.shape || 'shield'}" style="background:${esc(e.color || '#e53935')}">${esc(e.symbol || '⚡')}</span>`;
}
function buildingCard(b) {
  const branch = b.branch;
  const lvl = C.lv[b.id], xp = C.xp[branch], next = nextLevelXp(xp), prev = LEVELS[lvl - 1];
  const flag = b.id === 'barracks' ? flagPic(C.flagDown) : '';
  return `<button class="building b-${branch}" data-a="building" data-v="${b.id}">${flag}${buildingPic(b, lvl, 'xl')}
    <b>${b.name}</b><small>${esc(stageName(b, lvl))}</small><span>Рівень ${lvl}</span>${next ? bar(xp - prev, next - prev) : '<span>👑 MAX</span>'}</button>`;
}
function shopCard(it) {
  const have = owned(it), open = U.items.has(it.id), inv = S.inventory[it.id];
  const need = it.price - C.coins;
  if (!open && farAhead(it)) return `<button class="card locked far" data-a="item" data-v="${it.id}">${itemPic(it, 0, 'lg')}<b>???</b></button>`;
  return `<button class="card ${open ? '' : 'locked'} ${it.id === S.kid.goalItem ? 'goal-card' : ''}" data-a="item" data-v="${it.id}">
    ${it.id === S.kid.goalItem ? '<span class="tag">🎯 мрія</span>' : ''}${itemPic(it, inv?.upgrade || 0, 'lg')}<b>${esc(itemName(it))}</b>
    ${have ? `<small>✅ Є ${'★'.repeat(inv?.upgrade || 0)}</small>` : !open ? `<small>🔒 ${it.requires.filter(r => !U.reqOk(r)).map(reqText).join(' + ')}</small>`
      : `<small>🪙 ${it.price}</small>${need > 0 ? `${bar(C.coins, it.price)}<small>ще ~${Math.ceil(need / COINS_PER_DAY)} дн.</small>` : ''}`}</button>`;
}
function advice() {
  const a = S.kid.advisors || {}, out = [];
  for (const b of catalog.buildings) {
    const branch = b.branch, lvl = C.lv[b.id], next = nextLevelXp(C.xp[branch]);
    if (!next) continue;
    const per = Math.max(...Object.values(S.habits).filter(h => h.branch === branch).map(h => h.xp || 10), 10);
    const n = Math.ceil((next - C.xp[branch]) / per);
    const techs = b.id === 'academy' ? catalog.tech.filter(t => t.academy === lvl + 1).map(t => alloy(t.name)) : [];
    const items = catalog.items.filter(i => i.requires.some(r => r.building === b.id && r.level === lvl + 1)).map(i => alloy(i.name));
    const prize = techs.length ? `відкриєш ${techs.join(', ')}` : items.length ? `там чекає ${items[0]}` : `${b.name} стане більшою`;
    out.push([a[b.id] || ADVISORS[0], `Ще ${n} ${plural(n, 'місія', 'місії', 'місій')} — і ${b.name} ${lvl + 1}-го рівня: ${prize}!`]);
  }
  const left = C.todayHabits.filter(h => !S.log[today()]?.[h.id] && !h.needsParent).length;
  out.unshift([a.barracks || ADVISORS[0], left ? `Капітане, сьогодні ще ${left} ${plural(left, 'місія', 'місії', 'місій')}. Вперед! 💪` : 'Усі місії на сьогодні виконано! Справжній командир 🎖️']);
  const fl = honorList('fin'), fp = fl[Math.round(Date.parse(weekStart(today()) + 'T12:00Z') / (7 * 864e5)) % fl.length]; // one per week, in turn
  if (fp) out[weekday(today()) === 1 ? 'unshift' : 'push']([a.academy || ADVISORS[1], `💰 Принцип тижня про гроші: ${fp.icon} «${fp.title}»`]);
  const rt = new Date().getHours() < 12 && routineHint(); // morning only, one line, no pressure
  if (rt) out.unshift([a.workshop || ADVISORS[2], rt]);
  if (weekday(today()) === 6 && !C.defense.played) out.unshift([a.barracks || ADVISORS[0], 'Ворог підходить до бази, капітане! 🛡️ Захисти її в Обороні.']);
  const B = C.bank, wk = weekStart(today());
  if (B.weekGain > 0 && localStorage.getItem('bankSaid') !== wk) { // once a week, first in the advisor queue
    localStorage.setItem('bankSaid', wk);
    out.unshift([a.academy || ADVISORS[1], `Твої ${B.inBank} 🪙 у банку принесли +${B.weekGain}! Не чіпай — наступного тижня буде ще більше 🏦`]);
  }
  const goal = catalog.items.find(i => i.id === S.kid.goalItem);
  if (goal && !owned(goal)) out.push([a.workshop || ADVISORS[2], C.coins >= goal.price ? `Вистачає на ${alloy(goal.name)}! Біжи в магазин 🛒` : `До мрії «${alloy(goal.name)}» ще ${goal.price - C.coins} 🪙 — це десь ${Math.ceil((goal.price - C.coins) / COINS_PER_DAY)} дн.`]);
  return out;
}
// Library dreams have a picture card (assets/dreams/dream_<id>.png); own dreams keep their emoji.
const dreamPic = (d, cls) => d.lib ? pic(`dreams/dream_${d.lib}.png`, esc(d.icon), `${cls} card-pic`) : `<span class="pic ${cls}"><i>${esc(d.icon)}</i></span>`;
function dreamInfo(d) {
  const lib = dreamLib.dreams.find(x => x.id === d.dreamId);
  return { title: d.custom?.title || lib?.title || 'Мрія', icon: d.custom?.icon || lib?.icon || '🌈', lib: d.custom ? null : lib?.id };
}
function starFill(active) {
  let pool = C.stars - Object.values(S.dreams).filter(d => d.status === 'done').reduce((a, d) => a + (d.starsNeeded || 0), 0);
  const fill = {};
  for (const d of active.filter(d => d.status !== 'wish')) { fill[d.id] = Math.max(0, Math.min(d.starsNeeded, pool)); pool -= fill[d.id]; }
  return fill;
}

// ---------- celebrations: level-ups and new trophies ----------
function checkCelebrations() {
  const seen = JSON.parse(localStorage.getItem('seen') || 'null');
  const now = { lv: C.lv, trophies: C.trophies };
  localStorage.setItem('seen', JSON.stringify(now));
  if (!seen) return;
  const up = catalog.buildings.filter(b => C.lv[b.id] > (seen.lv[b.id] || 1));
  const newT = C.trophies.filter(t => !seen.trophies.includes(t));
  if (!up.length && !newT.length) return;
  const before = unlocks(catalog, seen.lv);
  const newItems = catalog.items.filter(i => U.items.has(i.id) && !before.items.has(i.id));
  const newTech = catalog.tech.filter(t => U.tech.has(t.id) && !before.tech.has(t.id));
  sound(SND.fanfare); confetti(60);
  modal(`<div class="celebrate">
    ${up.map(b => `${buildingPic(b, C.lv[b.id], 'xxl')}<h1>${b.name} — рівень ${C.lv[b.id]}! 🎉</h1><p>${esc(stageName(b, C.lv[b.id]))}</p>`).join('')}
    ${newT.map(id => { const t = TROPHY_LIST.find(x => x.id === id); return `<div class="pic xxl"><i>${t.icon}</i></div><h1>Новий кубок: ${t.name}! 🏆</h1><p>+${t.coins ?? 20} 🪙</p>`; }).join('')}
    ${newTech.length ? `<h3>🔬 Нові технології</h3><div class="chips">${newTech.map(t => `<span class="chip">${esc(alloy(t.name))}</span>`).join('')}</div>` : ''}
    ${newItems.length ? `<h3>🛒 Відкрилося в магазині</h3><div class="grid">${newItems.map(i => `<div class="card">${itemPic(i, 0, 'lg')}<b>${esc(alloy(i.name))}</b></div>`).join('')}</div>` : ''}
  </div>`);
}

// ---------- parent panel ----------
function parentScreen() {
  const tabs = { today: '✅ Підтвердити', history: '📅 Історія', habits: '🎯 Звички', dreams: '🌈 Мрії', honor: '🛡️ Кодекс', english: '🇬🇧 Англійська', lab: '🔬 Лабораторія', routine: '🗓️ Розпорядок', finance: '💰 Фінанси', books: '📚 Книжки', lego: '🧱 LEGO', chat: '💬 Розмови', spend: '🪙 Гроші' };
  const body = {
    today() {
      const t = today();
      const need = Object.entries(S.habits).filter(([id, h]) => h.needsParent && h.active !== false && !RETIRED_HABITS.includes(id));
      return `<h3>Місії, які підтверджує тато</h3>${need.map(([id, h]) => {
        const doneWeek = [...Array(7)].map((_, i) => addDays(weekStart(t), i)).find(d => S.log[d]?.[id]?.confirmedBy);
        return `<div class="prow">${esc(h.icon)} <b>${esc(h.title)}</b> ${doneWeek ? `✅ ${doneWeek}` : `${h.branch === 'inzh' ? `<select id="labPick"><option value="">🔬 Місія з Лабораторії (необов'язково)</option>${labCfg.missions.filter(m => C.lab.open.has(m.id) && !C.lab.done.has(m.id)).map(m => `<option value="${m.id}">${TRACK[m.track].icon} ${esc(m.title)}</option>`).join('')}</select>` : ''}<button class="go" data-a="ptick" data-d="${t}" data-v="${id}">✅ Виконано сьогодні</button>`}</div>`;
      }).join('') || '<p>Немає</p>'}
      <h3>⭐ Зірка мрій за особливий вчинок</h3><div class="prow">Подаровано: ${S.kid.starGifts || 0} <button class="go" data-a="starGift">⭐ +1 зірка</button></div>
      <h3>🧮 Математика</h3><div class="prow">Освоєно навичок: ${C.math.mastered.size} з ${mathCfg.skills.length}
        <button data-a="mathReset">🔁 Перезапустити перевірку рівня</button></div>
      ${breaksParent()}
      <button class="ghost" data-a="logout">🚪 Вийти з акаунта на цьому пристрої</button>${S.role !== 'parent' ? ' <button class="ghost" data-a="plogout">🔒 Закрити панель</button>' : ''}`;
    },
    history() {
      const hs = Object.entries(S.habits).sort((a, b) => (a[1].order ?? 0) - (b[1].order ?? 0));
      const set = S.kid.settings, paused = d => hs.some(([id]) => onBreak(set, id, d)), vac = { has: paused };
      const rows = [...Array(28)].map((_, i) => addDays(today(), -i)).filter(d => d >= addDays(S.kid.startDate || today(), -7));
      return `<p class="hint">Тап по клітинці — поставити або зняти галочку за будь-який день.</p><table class="hist"><tr><th></th>${hs.map(([, h]) => `<th>${esc(h.icon)}</th>`).join('')}</tr>
        ${rows.map(d => `<tr class="${vac.has(d) ? 'vac' : ''}"><td>${DAYS[weekday(d) - 1]} ${d.slice(5)}${vac.has(d) ? ' 🏖️' : ''}</td>${hs.map(([id, h]) => {
          const e = S.log[d]?.[id], on = !!e && (!h.needsParent || e.confirmedBy), act = (h.days || []).includes(weekday(d)), br = onBreak(set, id, d);
          return `<td><button class="cell ${act && !br ? '' : 'off'}" data-a="ptick" data-d="${d}" data-v="${id}">${on ? '✅' : e ? '⏳' : br && act ? '⏸️' : act ? '▫️' : '·'}</button></td>`;
        }).join('')}</tr>`).join('')}</table>`;
    },
    habits() {
      const hs = Object.entries(S.habits).sort((a, b) => (a[1].order ?? 0) - (b[1].order ?? 0));
      return hs.map(([id, h]) => `<form class="hform" data-id="${id}">
        <input name="icon" value="${esc(h.icon)}" size="2"><input name="title" value="${esc(h.title)}">
        <select name="branch">${Object.entries(BR).map(([b, x]) => `<option value="${b}" ${h.branch === b ? 'selected' : ''}>${x.icon} ${x.name}</option>`).join('')}</select>
        <label>XP <input name="xp" type="number" min="0" value="${h.xp}" style="width:4em"></label>
        <span>${DAYS.map((d, i) => `<label><input type="checkbox" name="d${i + 1}" ${(h.days || []).includes(i + 1) ? 'checked' : ''}>${d}</label>`).join('')}</span>
        <label title="порожньо — як у розпорядку">🕐 <input name="slotStart" type="time" step="300" value="${h.slot?.start || ''}"></label>
        <label>⏱ <input name="slotDur" type="number" min="5" max="600" value="${h.slot?.dur || ''}" style="width:4em"> хв</label>
        <label><input type="checkbox" name="needsParent" ${h.needsParent ? 'checked' : ''}>👨 підтверджує тато</label>
        <label><input type="checkbox" name="weekly" ${h.weekly ? 'checked' : ''}>1 раз/тиждень</label>
        <label><input type="checkbox" name="active" ${h.active !== false ? 'checked' : ''}>активна</label>
        <label>№ <input name="order" type="number" value="${h.order ?? 0}" style="width:3em"></label>
        <button class="go" data-a="saveHabit">💾 Зберегти</button></form>`).join('') + `<button class="go" data-a="newHabit">➕ Нова звичка</button>`;
    },
    dreams() {
      const ds = Object.entries(S.dreams).map(([id, d]) => ({ id, ...d, ...dreamInfo(d) }));
      return ds.map(d => `<div class="prow">${esc(d.icon)} <b>${esc(d.title)}</b> ⭐${d.starsNeeded} · ${d.status}
        <select data-a="dstars" data-v="${d.id}">${Object.values(DREAM_STARS).map(n => `<option ${n === d.starsNeeded ? 'selected' : ''}>${n}</option>`).join('')}</select>
        ${d.status === 'wish' ? `<button class="go" data-a="dstatus" data-f="active" data-v="${d.id}">👍 Погодити</button>` : ''}
        ${d.status !== 'done' ? `<input type="date" id="pd-${d.id}" value="${esc(d.plannedDate || '')}"><button data-a="dstatus" data-f="planned" data-v="${d.id}">🗓️ Запланувати</button>
          <button class="go" data-a="dstatus" data-f="done" data-v="${d.id}">🎉 Здійснено</button>` : `<button data-a="dphoto" data-v="${d.id}">🖼️ Фото</button>`}
        <button class="ghost" data-a="ddel" data-v="${d.id}">🗑️</button></div>`).join('') || '<p>Мрій ще немає</p>';
    },
    honor() {
      return ['honor', 'fin'].map(k => `<h3>${k === 'fin' ? '💰 Фінансові принципи' : '🛡️ Кодекс честі'}</h3>` + (honorList(k).filter(p => p.custom).map(p => `<div class="prow">${esc(p.icon)} <b>${esc(p.title)}</b> · ${whoAdded(p.addedBy)}
        <button class="ghost" data-a="honorDel" data-k="${k}" data-v="${esc(p.id)}">🗑️ Видалити</button></div>`).join('') || '<p>Своїх принципів ще немає</p>')).join('');
    },
    english() {
      const E = C.english, started = engCfg.words.filter(w => S.words[w.id + '_en'] || S.words[w.id + '_uk']);
      const miss = w => (S.words[w.id + '_en']?.miss || 0) + (S.words[w.id + '_uk']?.miss || 0);
      return `<p>Вивчено <b>${E.learned.length}</b> з ${engCfg.words.length} · у роботі ${E.inWork} · на сьогодні ${E.dueToday} карток</p>
        <h3>✨ Нових слів на день</h3><div class="prow"><input type="range" id="engNew" min="5" max="20" value="${newPerDay()}" oninput="this.nextElementSibling.textContent=this.value"><b>${newPerDay()}</b></div>
        <h3>😓 Важкі слова (🔁 ≥ 3 рази)</h3>${E.hard.map(id => { const w = WORD[id]; return `<div class="prow">${w.icon} <b>${esc(w.en)}</b> — ${esc(w.uk)} · 🔁 ${miss(w)}
          <button data-a="wreset" data-v="${id}">⏮️ Скинути на початок</button></div>`; }).join('') || '<p>Немає 🎉</p>'}
        <h3>⏮️ Скинути будь-яке слово</h3><div class="prow"><select id="wsel">${started.map(w => `<option value="${w.id}">${esc(w.en)} — ${esc(w.uk)}</option>`).join('')}</select>
          <button data-a="wreset">⏮️ Скинути</button></div>`;
    },
    lab: labParent,
    routine: routineParent,
    finance: finParent,
    books: booksParent,
    lego: legoParent,
    chat: chatParent,
    spend() {
      const SRC = { habits: '✅ Звички', math: '🧮 Математика', english: '🇬🇧 Англійська', bank: '🏦 Відсотки', trips: '🗺️ Походи', defense: '🛡️ Оборона', plan: '🗓️ Розпорядок', trophies: '🏆 Кубки' };
      const wk = weeklyEarnings(calcInput());
      return `<h3>🪙 Заробіток за тиждень</h3><table class="earn"><tr><th>Тиждень</th>${Object.values(SRC).map(t => `<th>${t}</th>`).join('')}<th>Разом</th></tr>
        ${wk.map((w, i) => `<tr><td>${i ? `з ${w.start.slice(8)}.${w.start.slice(5, 7)}` : 'Цей'}</td>${Object.keys(SRC).map(k => `<td>${w.by[k] || '·'}</td>`).join('')}<td><b>${w.total}</b></td></tr>`).join('')}</table>
        ${tripsWeek()}${battlesWeek()}<p>Зароблено ${C.earned} 🪙 · витрачено ${C.spent} 🪙 · баланс ${C.coins} 🪙</p>` + S.spend.slice().sort((a, b) => String(b.at).localeCompare(a.at)).map(s => {
        const it = catalog.items.find(i => i.id === s.itemId);
        return `<div class="prow">${String(s.at).slice(0, 10)} ${it?.icon || ''} <b>${esc(it?.name || s.itemId)}</b> ${s.kind === 'upgrade' ? '★ покращення' : 'покупка'} · ${s.price} 🪙
          <button class="ghost" data-a="refund" data-v="${s.id}">↩️ Скасувати</button></div>`;
      }).join('');
    },
  };
  return `<h2>👨 Батьківська панель</h2><div class="tabs">${Object.entries(tabs).map(([id, t]) => `<button class="${S.ptab === id ? 'on' : ''}" data-a="ptab" data-v="${id}">${t}</button>`).join('')}</div>
    <div class="panel">${body[S.ptab]()}</div>`;
}

// Pauses: a period and the habits it pauses (or all); quick picks only tick the boxes, «Додати» saves.
function breaksParent() {
  const list = (S.kid.settings?.breaks || []).map((b, i) => ({ ...b, i })).filter(b => b.to >= today()).sort((a, b) => a.from.localeCompare(b.from));
  const hs = Object.entries(S.habits).filter(([id, h]) => h.active !== false && !RETIRED_HABITS.includes(id)).sort((a, b) => (a[1].order ?? 0) - (b[1].order ?? 0));
  const names = b => b.habits === 'all' ? 'усі місії' : b.habits.map(id => S.habits[id] ? `${S.habits[id].icon} ${esc(S.habits[id].title)}` : id).join(', ');
  return `<h3>⏸️ Паузи (канікули, хвороба, вихідний)</h3>
    <div class="prow"><label>з <input type="date" id="brFrom" value="${today()}"></label><label>по <input type="date" id="brTo" value="${today()}"></label>
      <button data-a="brQuick" data-v="holiday">🏖️ Канікули</button><button data-a="brQuick" data-v="all">🤒 Хворіє / вихідний</button></div>
    <div class="prow brh"><label><input type="checkbox" id="brAll"> усі</label>${hs.map(([id, h]) => `<label><input type="checkbox" class="brH" value="${id}"> ${esc(h.icon)} ${esc(h.title)}</label>`).join('')}</div>
    <div class="prow"><input id="brNote" placeholder="Примітка (необов'язково)" maxlength="60"><button class="go" data-a="breakAdd">⏸️ Додати паузу</button></div>
    ${list.map(b => `<div class="prow">⏸️ ${b.from.slice(5)} — ${b.to.slice(5)} · ${names(b)}${b.note ? ` · ${esc(b.note)}` : ''}<button class="ghost" data-a="breakDel" data-v="${b.i}">🗑️</button></div>`).join('') || '<p class="hint">Пауз немає</p>'}
    ${S.kid.settings?.vacation?.length ? `<p class="hint">Старі дні канікул (усе на паузі): ${S.kid.settings.vacation.slice().sort().reverse().slice(0, 14).join(' · ')}</p>` : ''}`;
}

const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('liag:' + s)))].map(b => b.toString(16).padStart(2, '0')).join('');
function openParent() {
  if (S.role === 'parent' || S.parentOpen) { S.parentOpen = true; S.screen = 'parent'; return render(); }
  if (S.parentUser && localStorage.getItem('pin')) return modal(`<h2>🔒 PIN тата</h2><input id="pin" type="password" inputmode="numeric" maxlength="8"><button class="big go" data-a="pin">▶️</button>`);
  modal(`<h2>👨 Вхід для тата</h2><input id="pem" type="email" placeholder="📧 Пошта тата"><input id="ppw" type="password" placeholder="🔑 Пароль тата">
    <input id="pnew" type="password" inputmode="numeric" maxlength="8" placeholder="🔢 Новий PIN для цього планшета (4+ цифри)">
    <button class="big go" data-a="plogin">▶️ Увійти</button><p id="perr"></p>`);
}
async function writeLog(d, day, h, id, on, by) {
  const ref = fb.doc(d, 'kids', S.kidId, 'log', day);
  if (on) await fb.setDoc(ref, { [id]: h.needsParent && by ? { doneAt: iso(), confirmedBy: by } : { doneAt: iso() } }, { merge: true });
  else await fb.updateDoc(ref, { [id]: fb.deleteField() });
}
function buy(it, kind) {
  const inv = S.inventory[it.id], to = kind === 'buy' ? 0 : (inv.upgrade || 0) + 1;
  const price = kind === 'buy' ? it.price : upgradePrice(catalog, it, to);
  if (C.coins < price) { sound(SND.no); return toast(`Ще ${price - C.coins} 🪙 — це ~${Math.ceil((price - C.coins) / COINS_PER_DAY)} дн. місій 💪`); }
  const b = fb.writeBatch(db);
  b.set(fb.doc(db, 'kids', S.kidId, 'inventory', it.id), kind === 'buy'
    ? { boughtAt: iso(), upgrade: 0, customName: '', slot: Object.keys(S.inventory).length } : { upgrade: to }, { merge: true });
  b.set(fb.doc(db, 'kids', S.kidId, 'spend', crypto.randomUUID()), { itemId: it.id, kind, price, at: iso() });
  b.commit().then(() => { if (kind === 'upgrade') S.spark = it.id; sound(SND.buy); confetti(25); closeModal(); toast(kind === 'buy' ? `🎉 ${alloy(it.name)} — твій!` : `⭐ ${alloy(it.upgrades[to - 1])}!`); })
    .catch(e => toast('⚠️ ' + e.message));
}
const kidUpdate = data => fb.updateDoc(kref(db), data).catch(e => toast('⚠️ ' + e.message));
const pupdate = (ref, data) => fb.updateDoc(ref, data).catch(e => toast('⚠️ ' + e.message));

// Wrong email/password reads as such; any other failure shows its code so it can be diagnosed.
const authError = e => {
  const c = e?.code || '';
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email', 'auth/missing-password'].includes(c)) return '😕 Не та пошта або пароль';
  if (c === 'auth/too-many-requests') return '⏳ Забагато спроб — зачекай кілька хвилин';
  if (c === 'auth/network-request-failed') return '📶 Немає інтернету';
  return '⚠️ ' + (c || e?.message || 'Помилка входу');
};

// ---------- actions ----------
const A = {
  close: closeModal,
  async login() {
    try { await fb.signInWithEmailAndPassword(auth, $('#em').value.trim(), $('#pw').value); }
    catch (e) { $('#err').textContent = authError(e); sound(SND.no); }
  },
  logout: () => { closeModal(); S.parentOpen = false; fb.signOut(auth); },
  go(d) { if (d.v === 'parent') return openParent(); closeModal(); S.screen = d.v; sound([660]); render(); window.scrollTo(0, 0); },
  hint() { S.hint++; sound([700, 900]); render(); },
  show() { document.body.classList.add('showoff'); },
  building(d) {
    const b = building(d.v), lvl = C.lv[b.id], br = b.branch, xp = C.xp[br], next = nextLevelXp(xp);
    const items = catalog.items.filter(i => i.requires.some(r => r.building === b.id && r.level === lvl + 1));
    const techs = b.id === 'academy' ? catalog.tech.filter(t => t.academy === lvl + 1) : [];
    modal(`${buildingPic(b, lvl, 'xxl')}<h1>${b.name} — рівень ${lvl}</h1><p>${esc(stageName(b, lvl))}</p><p>${BR[br].icon} ${xp} ${next ? `/ ${next}` : '👑'}</p>${next ? bar(xp - LEVELS[lvl - 1], next - LEVELS[lvl - 1]) : ''}
      ${next ? `<h3>На ${lvl + 1}-му рівні:</h3><div class="grid"><div class="card">${buildingPic(b, lvl + 1, 'lg')}<b>${esc(stageName(b, lvl + 1))}</b></div>
        ${techs.map(t => `<div class="card">🔬<b>${esc(alloy(t.name))}</b></div>`).join('')}
        ${items.map(i => `<div class="card">${itemPic(i, 0, 'lg')}<b>${esc(alloy(i.name))}</b></div>`).join('')}</div>` : ''}
      ${b.id === 'workshop' ? '<button class="big go" data-a="go" data-v="lab">🔬 Лабораторія</button>' : ''}
      ${b.id === 'academy' ? '<button class="big go" data-a="go" data-v="books">📚 Книжкова полиця</button>' : ''}`);
  },
  async tick(d, el) {
    const h = { id: d.v, ...S.habits[d.v] }, e = S.log[today()]?.[d.v];
    const isParent = S.role === 'parent';
    if (h.needsParent && !isParent) { sound([440, 554]); return toast('👨 Покажи татові — він підтвердить!'); }
    try {
      await writeLog(db, today(), h, h.id, !e, isParent ? S.user.uid : null);
      if (!e) { sound(SND.tick); fly(el, BR[h.branch]?.icon || '⭐', `#r-${h.branch}`); setTimeout(() => fly(el, '🪙', '#r-coins'), 200); confetti(15); }
      else sound(SND.untick);
    } catch (err) { toast('⚠️ ' + err.message); }
  },
  tech(d) {
    const t = catalog.tech.find(x => x.id === d.v), open = U.tech.has(t.id);
    if (!open && t.academy > C.lv.academy + 1) return toast(`❓ Секрет! Потрібна Академія ${t.academy}`);
    const items = catalog.items.filter(i => i.requires.some(r => r.tech === t.id));
    modal(`<div class="pic xxl"><i>${catalog.techBranches.find(b => b.id === t.branch).icon}</i></div>
      <h1>${esc(t.kidNamed && S.kid.alloyName ? S.kid.alloyName : t.name)}</h1><p class="fact">💡 ${esc(t.fact)}</p>
      ${t.kidNamed && open ? `<label>Як називається твій сплав? <input data-c="alloyName" value="${esc(S.kid.alloyName)}" maxlength="20"></label>` : ''}
      ${open ? '' : `<p>🔒 Відкриється, коли Академія буде ${t.academy}-го рівня</p>`}
      ${items.length ? `<h3>${open ? 'Тепер ти можеш побудувати:' : 'Відкриє:'}</h3><div class="grid">${items.map(i => `<div class="card">${itemPic(i, 0, 'lg')}<b>${esc(alloy(i.name))}</b><small>${i.requires.filter(r => !r.tech).map(reqText).join(' ')}</small></div>`).join('')}</div>` : ''}`);
  },
  shopTab(d) { S.shopTab = d.v; render(); },
  item(d) {
    const it = catalog.items.find(i => i.id === d.v), inv = S.inventory[it.id], open = U.items.has(it.id), up = inv?.upgrade || 0;
    if (!open && farAhead(it)) { sound([440, 554]); return toast('❓ Секрет! Розвивай базу — і дізнаєшся'); }
    const nextUp = inv && it.upgrades?.[up];
    modal(`${itemPic(it, up, 'xxl')}<h1>${esc(itemName(it))} ${'★'.repeat(up)}</h1>
      ${inv && it.category !== 'outfit' ? `<label>✏️ Назва <input data-c="customName" data-v="${it.id}" value="${esc(inv.customName || '')}" placeholder="${esc(alloy(it.name))}" maxlength="24"></label>` : ''}
      ${it.upgrades ? `<div class="ups">${it.upgrades.map((u, i) => `<span class="${i < up ? 'on' : ''}">${'★'.repeat(i + 1)} ${esc(alloy(u))}</span>`).join('')}</div>` : ''}
      ${!owned(it) && open ? `<button class="big go" data-a="buy" data-v="${it.id}">🛒 Купити за ${it.price} 🪙</button>` : ''}
      ${!open ? `<p>🔒 Потрібно: ${it.requires.filter(r => !U.reqOk(r)).map(reqText).join(' + ')}</p>` : ''}
      ${nextUp ? `<button class="big go" data-a="upgrade" data-v="${it.id}">⬆️ ${esc(alloy(nextUp))} — ${upgradePrice(catalog, it, up + 1)} 🪙</button>` : ''}
      ${!owned(it) ? `<button class="big ghost" data-a="goal" data-v="${it.id}">🎯 ${S.kid.goalItem === it.id ? 'Це моя мрія!' : 'Зробити мрією'}</button>` : ''}
      ${it.category === 'outfit' && owned(it) ? `<button class="big go" data-a="wear" data-v="${it.id}">👕 Одягнути</button>` : ''}`);
  },
  buy(d) { buy(catalog.items.find(i => i.id === d.v), 'buy'); },
  upgrade(d) { buy(catalog.items.find(i => i.id === d.v), 'upgrade'); },
  goal(d) { kidUpdate({ goalItem: d.v }); closeModal(); toast('🎯 Нова мрія в магазині!'); },
  wear(d) { kidUpdate({ outfitId: d.v }); closeModal(); sound(SND.buy); },
  set(d) { kidUpdate({ [d.f]: d.v }); sound([660]); },
  emblem(d) { kidUpdate({ emblem: { ...S.kid.emblem, [d.f]: d.v } }); sound([660]); },
  advisor(d) { kidUpdate({ advisors: { ...S.kid.advisors, [d.f]: d.v } }); sound([660]); },
  dreamLib() {
    const lib = dreamLib.dreams.filter(x => x.cat === S.dreamCat);
    modal(`<h2>🌈 Вибери мрію</h2><div class="chips">${dreamLib.categories.map(c => `<button class="${S.dreamCat === c.id ? 'on' : ''}" data-a="dreamCat" data-v="${c.id}">${c.icon}</button>`).join('')}</div>
      <div class="grid">${lib.map(x => `<button class="card ${x.available === false ? 'locked' : ''}" data-a="addDream" data-v="${x.id}">${dreamPic({ lib: x.id, icon: x.icon }, 'lg')}<b>${esc(x.title)}</b><small>${'⭐'.repeat(Math.min(DREAM_STARS[x.size], 6))}${x.available === false ? ' · колись' : ''}</small></button>`).join('')}</div>
      <h3>✏️ Своя мрія</h3><div class="row"><input id="dicon" value="🌟" maxlength="4" size="2"><input id="dtitle" placeholder="Моя мрія…" maxlength="60"><button class="go" data-a="addDream">➕</button></div>`);
  },
  dreamCat(d) { S.dreamCat = d.v; A.dreamLib(); },
  async addDream(d) {
    const lib = dreamLib.dreams.find(x => x.id === d.v);
    if (lib?.available === false) return toast('Це мрія на «колись» 🙂');
    const active = Object.values(S.dreams).filter(x => x.status !== 'done');
    if (active.length >= 6) return toast('На дошці вже 6 мрій 🙂');
    const custom = !lib && { title: $('#dtitle').value.trim(), icon: $('#dicon').value.trim() || '🌟' };
    if (custom && !custom.title) return toast('Напиши, про що мрієш ✏️');
    await fb.setDoc(fb.doc(db, 'kids', S.kidId, 'dreams', crypto.randomUUID()), {
      ...(lib ? { dreamId: lib.id } : { custom }), starsNeeded: DREAM_STARS[lib?.size || 'medium'], main: !active.length,
      status: 'wish', createdAt: iso() }).catch(e => toast('⚠️ ' + e.message));
    closeModal(); sound(SND.buy); confetti(20); toast('🌈 Мрія на дошці! Тато погодить.');
  },
  dream(d) {
    const x = S.dreams[d.v], info = dreamInfo(x);
    modal(`<div class="pic xxl"><i>${esc(info.icon)}</i></div><h1>${esc(info.title)}</h1><p>Потрібно ⭐ ${x.starsNeeded}. Одна зірка — один ідеальний тиждень.</p>
      ${x.main ? '<p>👑 Головна мрія</p>' : `<button class="big go" data-a="mainDream" data-v="${d.v}">👑 Зробити головною</button>`}
      <button class="big ghost" data-a="ddel" data-v="${d.v}">🗑️ Прибрати з дошки</button>`);
  },
  async mainDream(d) {
    const b = fb.writeBatch(db);
    for (const [id, x] of Object.entries(S.dreams)) if (x.status !== 'done' && !!x.main !== (id === d.v)) b.set(fb.doc(db, 'kids', S.kidId, 'dreams', id), { main: id === d.v }, { merge: true });
    await b.commit().catch(e => toast('⚠️ ' + e.message)); closeModal(); sound(SND.buy);
  },
  async ddel(d) {
    if (!confirm('Прибрати мрію з дошки?')) return;
    const useP = S.screen === 'parent';
    await fb.deleteDoc(fb.doc(useP ? pdb() : db, 'kids', S.kidId, 'dreams', d.v)).catch(e => toast('⚠️ ' + e.message)); closeModal();
  },
  mplace() { startMath('place'); },
  mtrain(d) {
    if (!C.math.open.has(d.v)) { sound([440, 554]); return toast(`🔒 Спершу освой «${skillOf(skillOf(d.v).requires)?.name}»`); }
    startMath('train', d.v);
  },
  key(d) {
    const ms = S.ms;
    if (!ms || ms.fb) return;
    if (ms.problem.cmp) return checkAnswer(d.v);
    if (d.v === '⌫') ms.input = ms.input.slice(0, -1);
    else if (d.v === '−') ms.input = ms.input.startsWith('−') ? ms.input.slice(1) : '−' + ms.input;
    else if (d.v === '✓') { if (/\d/.test(ms.input)) checkAnswer(Number(ms.input.replace('−', '-'))); return; }
    else if (ms.input.replace('−', '').length < 7) ms.input += d.v;
    sound([700]); render();
  },
  mnext() {
    const ms = S.ms;
    if (!ms || ms.summary) return;
    const stop = ms.mode === 'place' && ms.results.filter(x => !x).length >= 2; // placement ends at the second mistake
    if (stop || ms.results.length >= ms.queue.length) return finishMath();
    nextProblem(); render();
  },
  mquit() { if (confirm('Вийти з тренування? Результат не збережеться.')) { S.ms = null; render(); } },
  mdone() { S.ms = null; render(); },
  mathReset() {
    if (!confirm('Перезапустити перевірку рівня? Освоєне тренуваннями лишиться.')) return;
    const b = fb.writeBatch(pdb());
    Object.entries(S.math).filter(([, m]) => m.placement).forEach(([id]) => b.delete(fb.doc(pdb(), 'kids', S.kidId, 'math', id)));
    b.commit().then(() => toast('🔁 Перевірка почнеться при наступному вході в Тренування')).catch(e => toast('⚠️ ' + e.message));
  },
  estart() { startEnglish(0); },
  emore() { startEnglish(5); },
  eknow() { swipeOut(true); },
  eagain() { swipeOut(false); },
  egot() { const es = S.es; es.queue.push({ ...es.queue[es.i], isNew: false, check: true }); sound([660, 880]); nextCard(); },
  say(d) { say(WORD[d.v].en); },
  equit() { if (S.es.cards) finishEnglish(); else { S.es = null; render(); } },
  edone() { S.es = null; render(); },
  wreset(d) {
    const id = d.v || $('#wsel')?.value;
    if (!id || !confirm(`Скинути слово «${WORD[id].en}» на початок? Воно знову стане новим.`)) return;
    const b = fb.writeBatch(pdb());
    ['_en', '_uk'].forEach(x => b.delete(fb.doc(pdb(), 'kids', S.kidId, 'words', id + x)));
    b.commit().then(() => toast('⏮️ Слово скинуто')).catch(e => toast('⚠️ ' + e.message));
  },
  yard(d) {
    S.yard = d.v; S.screen = 'yard'; sound([660]); render();
    requestAnimationFrame(() => { const w = $('.yardwrap'); if (w) w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2; }); // start centered
  },
  yardItem(d) {
    const it = catalog.items.find(i => i.id === d.v);
    if (!owned(it)) { S.shopTab = Object.keys(SHOP_TABS).find(t => SHOP_TABS[t][2].includes(it.category)); S.screen = 'shop'; render(); }
    A.item(d);
  },
  deposit(d) {
    const bk = catalog.bank, n = d.v === 'half' ? Math.floor(C.coins / 2) : d.v === 'all' ? C.coins : +d.v;
    if (n < bk.minDeposit || n > C.coins) { sound(SND.no); return toast(n > C.coins ? `Монет не вистачає: є ${C.coins} 🪙` : `Мінімум ${bk.minDeposit} 🪙`); }
    fb.setDoc(fb.doc(db, 'kids', S.kidId, 'bank', crypto.randomUUID()), { amount: n, day: today(), at: iso() })
      .then(() => { sound(SND.buy); confetti(20); toast(`🏦 +${n} 🪙 у банку. Росте щотижня!`); }).catch(e => toast('⚠️ ' + e.message));
  },
  withdraw() {
    const open = Object.entries(S.bank).filter(([, x]) => !x.closedDay);
    if (!open.length || !confirm(`Забрати все (${C.bank.inBank} 🪙)? Відсотки за неповний тиждень не нарахуються, але твої монети не зменшаться.`)) return;
    const b = fb.writeBatch(db);
    open.forEach(([id]) => b.set(fb.doc(db, 'kids', S.kidId, 'bank', id), { closedDay: today() }, { merge: true }));
    b.commit().then(() => { sound(SND.buy); toast(`🪙 ${C.bank.inBank} повернулися в гаманець`); }).catch(e => toast('⚠️ ' + e.message));
  },
  mtype(d) {
    const ty = TYPE[d.v];
    if (!yardItems(ty.yard).some(i => S.inventory[i.id])) { sound([440, 554]); return toast(`🔒 Купи техніку для площадки «${catalog.yards.find(y => y.id === ty.yard).name}»`); }
    if (!canStartTrip(tripsArr(), exCfg, today())) { sound(SND.no); return toast(`🧭 Уже ${exCfg.settings.maxActive} в дорозі — дочекайся повернення`); }
    const can = tripCandidates(ty, catalog.items, S.inventory, tripsArr(), today(), C.defense.down);
    if (!can.length) { sound(SND.no); return toast('🧭 Уся техніка цієї площадки в поході або в ремонті 🔧'); }
    S.tp = { type: ty.id }; sound([660]);
    modal(`<h2>${ty.icon} ${esc(ty.name)}: ${esc(ty.verb)}</h2><p>Кого відправимо?</p>
      <div class="grid">${can.map(i => `<button class="card" data-a="tpick" data-v="${i.id}">${itemPic(i, S.inventory[i.id].upgrade || 0, 'lg')}<b>${esc(itemName(i))}</b></button>`).join('')}</div>`);
  },
  battle() { if (C.defense.played) return toast('✅ Цього тижня база вже захищена'); newGame(false); },
  practice() {
    S.pick = S.pick || {};
    const row = (k, list) => `<h3>${{ enemy: '👾 Ворог', layout: '🗺️ Розстановка', style: '🎭 Характер' }[k]}</h3><div class="chips">
      <button class="${S.pick[k] ? '' : 'on'}" data-a="pickFoe" data-f="${k}" data-v="">🎲 Випадково</button>${list.map(x => `<button class="${S.pick[k] === x.id ? 'on' : ''}" data-a="pickFoe" data-f="${k}" data-v="${x.id}">${x.icon} ${esc(x.name)}</button>`).join('')}</div>`;
    modal(`<h2>🎯 Тренування</h2>${row('enemy', defCfg.enemies)}${row('layout', defCfg.layouts)}${row('style', defCfg.styles)}
      <button class="big go" data-a="practiceGo">⚔️ Далі</button>`);
  },
  pickFoe(d) { S.pick[d.f] = d.v || undefined; sound([620]); A.practice(); },
  practiceGo() {
    // "Випадково" = a fresh random pick each practice, not the week's enemy
    const r = list => list[Math.floor(Math.random() * list.length)].id, p = S.pick;
    closeModal(); newGame(true, { enemy: p.enemy || r(defCfg.enemies), layout: p.layout || r(defCfg.layouts), style: p.style || r(defCfg.styles) });
  },
  placeStd() { const g = S.game; g.place = stdPlace(); g.sel = null; sound([520]); saveGame(); render(); },
  placeGo() {
    const g = S.game, pos = setup(g.place, levelCfg(g.level).army, foeOf(g.foe).layout);
    if (inCheck({ ...pos, turn: 'w' })) { sound(SND.no); return toast('🦸 Героя одразу видно ворогу — сховай його за армією'); }
    localStorage.setItem('placement', JSON.stringify(Object.fromEntries(g.place.map(p => [p.key, p.sq]))));
    Object.assign(g, { arrange: false, pos, sel: null }); sound(SND.fanfare); saveGame(); render();
  },
  cell(d) {
    const g = S.game;
    if (g?.arrange) {
      const s = +d.v, here = g.place.find(p => p.sq === s), sel = g.place.find(p => p.sq === g.sel);
      if (sel && s !== g.sel && placeOk(sel.t, s) && (!here || placeOk(here.t, g.sel))) { if (here) here.sq = g.sel; sel.sq = s; g.sel = null; sound([700]); saveGame(); return render(); }
      g.sel = here && g.sel !== s ? s : null; sound([620]); return render();
    }
    if (!g || g.over || g.thinking || g.pos.turn !== 'w') return;
    const s = +d.v, p = g.pos.b[s];
    if (p?.c === 'w') { g.sel = g.sel === s ? null : s; sound([620]); return render(); }
    const m = g.sel != null && legalMoves(g.pos).find(m => m.from === g.sel && m.to === s);
    if (!m) { g.sel = null; return render(); }
    g.hist.push(g.pos); playMove(g, m);
  },
  undo() {
    const g = S.game;
    if (!g?.practice || g.thinking || !g.hist.length) return;
    g.pos = g.hist.pop(); g.sel = g.last = g.over = null; sound([440]); render();
  },
  quitGame() { if (S.game && !S.game.practice && !S.game.over) return; S.game = null; closeModal(); S.screen = 'defense'; render(); },
  repair(d) {
    const it = ITEM[d.v], cost = repairCost(it, defCfg), battleId = C.defense.lostBy.get(d.v);
    if (!battleId) return;
    if (cost > C.coins) { sound(SND.no); return toast(`🪙 Потрібно ${cost} 🪙 — ще трохи місій!`); }
    if (S.repairs[battleId + '_' + d.v] || S.repairing?.has(d.v)) return; // already paid, or the write is on its way
    (S.repairing ||= new Set()).add(d.v);
    // one document per battle and item: a second tap is an update the rules refuse, so it cannot be charged twice
    fb.setDoc(kref(db, 'repairs', battleId + '_' + d.v), { battleId, itemId: d.v, cost, day: today(), at: iso() })
      .finally(() => S.repairing.delete(d.v))
      .then(() => { sound(SND.buy); toast(`🔧 ${itemName(it)} у ремонті — готовий ${whenBack(defCfg.settings.repair.days)}`); }).catch(e => toast('⚠️ ' + e.message));
  },
  tpick(d) { S.tp.item = d.v; S.tp.days ??= exCfg.settings.days[0]; tripSheet(); sound([700]); },
  tdays(d) { S.tp.days = +d.v; tripSheet(); sound([700]); },
  tgo(_d, el) {
    const { type, item, days } = S.tp, it = catalog.items.find(i => i.id === item);
    fly(el, it.icon || TYPE[type].icon, `.mpoint[data-v="${type}"]`);
    fb.setDoc(fb.doc(db, 'kids', S.kidId, 'trips', crypto.randomUUID()), { itemId: item, type, days, day: today(), at: iso() })
      .then(() => { sound(SND.fanfare); confetti(30); toast(`🧭 ${itemName(it)} вирушає! Повернеться ${whenBack(days)}`); }).catch(e => toast('⚠️ ' + e.message));
    S.tp = null; closeModal();
  },
  chatAdv(d) { micAbort(); S.chat.adv = d.v; sound([620]); render(); },
  chatSend() {
    const q = $('#chatQ').value.trim().slice(0, 300);
    if (!q) return toast('Напиши запитання ✏️');
    if (!S.chat.busy) { S.chat.draft = ''; askAdvisor(q); }
  },
  chatMic() { if (MIC) micSend(); else micStart(); },
  chatSay(d) { if (SAYING === +d.v) sayStop(); else sayUk(S.chat.msgs[+d.v]?.content || '', +d.v); },
  chatAuto() { localStorage.setItem('chatVoice', chatAuto() ? '0' : '1'); if (!chatAuto()) sayStop(); else render(); sound([620]); },
  chatNew() { micAbort(); sayToken++; SAYING = null; S.chat = { ...S.chat, msgs: [], err: '' }; window.speechSynthesis?.cancel(); render(); },
  chatDel(d) {
    if (confirm('Видалити цю розмову?')) fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, 'chat', d.v)).catch(e => toast('⚠️ ' + e.message));
  },
  bookAdd() {
    modal(`<h2>＋ Книжка</h2><input id="bkTitle" placeholder="Як називається?" maxlength="80"><input id="bkAuthor" placeholder="Автор (можна не писати)" maxlength="80">
      <h3>Обкладинка</h3><div class="chips bkcovers">${readCfg.coverArt.map((a, n) => `<button class="bkart ${n ? '' : 'on'}" data-a="honorIcon" data-v="art:${a.id}">${pic(`books/${a.id}.png`, a.emoji, 'md')}<small>${esc(a.name)}</small></button>`).join('')}
        ${readCfg.covers.map(c => `<button data-a="honorIcon" data-v="${c}">${c}</button>`).join('')}</div>
      <h3>Колір <small>(для картинки-емодзі)</small></h3><div class="chips bkcolors">${readCfg.spineColors.map((c, n) => `<button class="${n ? '' : 'on'}" style="--c:${c}" data-a="honorIcon" data-v="${c}" aria-label="колір ${c}"></button>`).join('')}</div>
      <button class="big go" data-a="bookSave">📚 На полицю</button>`);
  },
  bookSave() {
    const title = clipTitle($('#bkTitle').value), author = clipTitle($('#bkAuthor').value), cover = $('#modal .bkcovers .on')?.dataset.v || readCfg.covers[0], color = cover.startsWith('art:') ? null : $('#modal .bkcolors .on')?.dataset.v; // a PNG cover has its own colours
    if (!title) return toast('Напиши назву ✏️');
    fb.setDoc(kref(db, 'books', crypto.randomUUID()), { title, ...(author ? { author } : {}), cover, ...(color ? { color } : {}), status: 'reading', addedBy: S.user.uid, at: iso() })
      .then(() => { sound(SND.buy); confetti(20); toast('📚 Книжка на полиці!'); }).catch(e => toast('⚠️ ' + e.message));
    closeModal();
  },
  readToday() {
    if (C.reading.readToday) return;
    const now = bookArr().filter(x => x.status !== 'done'), sel = now.at(-1)?.id; // the newest book Mark is reading is picked first
    modal(`<h2>📖 Що читав?</h2>${now.length > 1 ? `<div class="chips readbook">${now.map(b => `<button class="${b.id === sel ? 'on' : ''}" data-a="honorIcon" data-v="${b.id}">${coverMini(b)} ${esc(b.title)}</button>`).join('')}</div>` : ''}
      <h3>⏱️ Скільки хвилин?</h3><div class="presets mins">${readCfg.settings.minuteChoices.map(m => `<button class="go" data-a="readGo" data-v="${m}">${m}<small>хв</small></button>`).join('')}</div>`);
  },
  readGo(d) {
    const st = readCfg.settings, minutes = +d.v, bookId = $('#modal .readbook .on')?.dataset.v || bookArr().filter(x => x.status !== 'done').at(-1)?.id || '';
    fb.setDoc(kref(db, 'reading', crypto.randomUUID()), { bookId, day: today(), minutes, at: iso() }).catch(e => toast('⚠️ ' + e.message));
    closeModal(); confetti(60); sound(SND.fanfare);
    toast(`📖 ${minutes} хв читання! 🎤 Розкажи про книжку — і буде +${Math.min(st.maxXpPerDay, Math.floor(minutes / 10) * st.xpPer10Min)} 📜`);
  },
  bookOpen(d) { const b = bookArr().find(x => x.id === d.v); if (b) { modal(`<div class="bookmodal">${bookCard(b)}</div>`); sound([660]); } },
  shelfView(d) { try { localStorage.shelfView = d.v; } catch { } sound([620]); render(); },
  bookTell(d) { closeModal(); micAbort(); sayStop(); S.tell = { bookId: d.v, text: '', saved: null }; S.screen = 'tell'; sound([660]); render(); window.scrollTo(0, 0); },
  tellMic() { if (MIC) micSend(); else micStart(TELL_BOX); },
  tellCancel() { micAbort(); S.tell = null; S.screen = 'books'; render(); },
  async tellSave() {
    if (MIC) await micSend();
    const t = S.tell, text = ($('#tellQ')?.value ?? t.text).trim().slice(0, TELL_MAX), min = readCfg.settings.retellMinChars;
    if (!text) { sound(SND.no); return toast('🎤 Розкажи голосом або напиши 🙂'); }
    if (text.length < min) { sound(SND.no); return toast('📖 Розкажи трохи більше: хто там був і що сталося?'); }
    const minutes = Object.values(S.reading).filter(r => r.bookId === t.bookId && r.day === today()).reduce((a, r) => a + (r.minutes || 0), 0);
    const wait = C.reading.pending[t.bookId] || 0;
    try { await fb.setDoc(kref(db, 'retells', crypto.randomUUID()), { bookId: t.bookId, day: today(), text, ...(minutes ? { minutes } : {}), at: iso() }); }
    catch (e) { return toast('⚠️ ' + e.message); }
    S.tell = { ...t, text, saved: { wait } }; sound(SND.fanfare); confetti(wait ? 60 : 30); render();
    if (wait) setTimeout(() => fly($('.telldone h1'), '📜', `#r-${C.reading.branch}`), 300);
  },
  tellChat() {
    const t = S.tell, b = S.books[t.bookId];
    S.chat = { ...S.chat, msgs: [], err: '', draft: '', book: { id: t.bookId, title: b.title } };
    S.tell = null; S.screen = 'ask'; render(); window.scrollTo(0, 0);
    askAdvisor(t.text.slice(0, 300)); // the advisor reads 300 characters; one question about Mark's own words
  },
  retellDel(d) { if (confirm('Видалити цю розповідь?')) fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, 'retells', d.v)).catch(e => toast('⚠️ ' + e.message)); },
  bookTales(d) {
    const b = S.books[d.v];
    modal(`<h2>📝 Мої розповіді: «${esc(b.title)}»</h2><div class="tales">${retellsOf(d.v).map(c => `<div class="bubble me"><small>${dayName(c.day)}</small><br>${esc(c.text)}</div>`).join('')}</div>`);
  },
  legoPick(d) { S.legoT = d.v || null; sound([700]); render(); window.scrollTo(0, 0); },
  legoDel(d) {
    const b = S.builds[d.v];
    if (!confirm('Прибрати цю збірку?')) return;
    fb.deleteDoc(kref(db, 'builds', d.v)).then(() => b.photoId && fb.deleteDoc(kref(db, 'photos', b.photoId))).catch(e => toast('⚠️ ' + e.message));
  },
  legoOk(d) {
    const b = S.builds[d.v], bt = fb.writeBatch(pdb());
    bt.set(fb.doc(pdb(), 'kids', S.kidId, 'builds', d.v), { confirmedBy: puid(), confirmedAt: iso() }, { merge: true });
    if (b.photoId) bt.set(fb.doc(pdb(), 'kids', S.kidId, 'photos', b.photoId), { locked: true }, { merge: true }); // Mark can't delete a confirmed photo
    bt.commit().then(() => toast('✅ Збірку підтверджено')).catch(e => toast('⚠️ ' + e.message));
  },
  legoPDel(d) {
    const b = S.builds[d.v];
    if (confirm('Видалити збірку і фото?')) fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, 'builds', d.v)).then(() => b.photoId && fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, 'photos', b.photoId))).catch(e => toast('⚠️ ' + e.message));
  },
  chatBookOff() { S.chat = { ...S.chat, book: null, msgs: [], err: '' }; render(); },
  bookDone(d) {
    const b = S.books[d.v], qs = [...readCfg.questions].sort(() => Math.random() - .5).slice(0, 2 + (Math.random() < .5));
    modal(`${bookCover({ ...b, id: d.v }, 'xxl')}<h2>🎉 Ти дочитав «${esc(b.title)}»!</h2>
      <div class="advisor"><b>🧑 ${esc(Object.values(S.kid.advisors || {})[1] || ADVISORS[1])}:</b> Подумай над цим:</div>
      ${qs.map(q => `<p class="msg">❓ ${esc(q)}</p>`).join('')}
      <p>Розкажи про книжку татові чи мамі — вони підтвердять, що прочитано ✅</p>
      <button class="big go" data-a="bookAsk" data-v="${d.v}">🗣️ Іду розповідати!</button>`);
    sound(SND.fanfare); confetti(40);
  },
  bookAsk(d) {
    fb.updateDoc(kref(db, 'books', d.v), { finished: today() }).catch(e => toast('⚠️ ' + e.message));
    closeModal(); toast('🗣️ Тато й мама вже чекають на твою розповідь!');
  },
  bookConfirm(d) {
    const note = $('#bn-' + d.v).value.trim().slice(0, 200);
    fb.updateDoc(fb.doc(pdb(), 'kids', S.kidId, 'books', d.v), { status: 'done', doneDay: today(), ...(note ? { note } : {}) })
      .then(() => toast('✅ Прочитано!')).catch(e => toast('⚠️ ' + e.message));
  },
  bookPAdd() {
    const title = clipTitle($('#pbTitle').value), author = clipTitle($('#pbAuthor').value), url = $('#pbUrl').value.trim();
    if (!title) return toast('Вкажи назву');
    fb.setDoc(fb.doc(pdb(), 'kids', S.kidId, 'books', crypto.randomUUID()), { title, ...(author ? { author } : {}), cover: /^https?:\/\//.test(url) ? url : $('#pbCover').value, status: 'reading', addedBy: puid(), at: iso() })
      .then(() => toast('📚 Додано')).catch(e => toast('⚠️ ' + e.message));
  },
  bookDel(d) {
    if (confirm('Видалити книжку?')) fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, 'books', d.v)).catch(e => toast('⚠️ ' + e.message));
  },
  finTab(d) { S.finTab = d.v; sound([660]); render(); },
  finOpen(d) {
    S.fin = { type: d.v, amount: '', day: today(), sign: d.v === 'fix' ? -1 : 1, note: '', jar: d.v === 'fix' ? 'save' : 'spend', to: 'save', split: null };
    finSheet(); sound([700]);
  },
  finEdit(d) {
    const w = S.wallet[d.v];
    S.fin = { id: d.v, type: w.type, amount: String(Math.abs(w.amount)), sign: w.amount < 0 ? -1 : 1, day: w.day, note: w.note || '', jar: w.jar || 'spend', to: w.to || 'save', split: w.split ? { ...w.split } : null };
    finSheet();
  },
  finKey(d) {
    finNoteSync(); const f = S.fin;
    f.amount = d.v === 'C' ? '' : d.v === '⌫' ? f.amount.slice(0, -1) : String(Math.min(5000, +(f.amount + d.v))); sound([600]); finSheet();
  },
  finQuick(d) { finNoteSync(); S.fin.amount = d.v; sound([620]); finSheet(); },
  finSign() { finNoteSync(); S.fin.sign *= -1; finSheet(); },
  finSet(d) { finNoteSync(); S.fin[d.f] = d.v; if (d.f === 'jar' && S.fin.to === d.v) S.fin.to = finCfg.jars.find(j => j.id !== d.v).id; sound([620]); finSheet(); },
  finSplit(d) {
    finNoteSync(); const f = S.fin, sp = finSplit();
    sp[d.v] = Math.max(0, Math.min(+f.amount || 0, sp[d.v] + +d.f)); f.split = sp; sound([620]); finSheet();
  },
  finSave() {
    finNoteSync(); const f = S.fin, n = Math.floor(+f.amount || 0), bal = jarBalances(finCfg, walletArr().filter(w => w.id !== f.id), S.jarPrefs);
    if (!(n > 0)) return toast('Вкажи суму 🙂');
    if ((f.type === 'out' || f.type === 'move') && n > bal[f.jar]) { sound(SND.no); return toast(`У баночці лише ${bal[f.jar]} ${UAH}`); }
    if (f.type === 'move' && f.jar === f.to) return toast('Обери різні баночки');
    const rec = { type: f.type, amount: f.type === 'fix' ? f.sign * n : n, note: f.note.trim().slice(0, 60), day: f.day, by: 'kid', at: f.id ? S.wallet[f.id].at : iso(),
      ...(f.type === 'in' ? { split: finSplit() } : { jar: f.jar }), ...(f.type === 'move' ? { to: f.to } : {}) };
    fb.setDoc(kref(db, 'wallet', f.id || crypto.randomUUID()), rec).then(() => { sound(SND.buy); confetti(20); toast('💾 Записано!'); }).catch(e => toast('⚠️ ' + e.message));
    S.fin = null; closeModal();
  },
  finKidDel() {
    if (!confirm('Видалити цей запис?')) return;
    fb.deleteDoc(kref(db, 'wallet', S.fin.id)).catch(e => toast('⚠️ ' + e.message));
    S.fin = null; closeModal();
  },
  finReconcile() {
    const bal = jarState().bal, recs = [...document.querySelectorAll('.finReal')].filter(i => i.value !== '').map(i => [i.dataset.j, Math.floor(+i.value) - bal[i.dataset.j]]).filter(([, d]) => d);
    if (!recs.length) return toast('Усе збігається 👍');
    Promise.all(recs.map(([jar, amount]) => walletAdd(pdb(), { type: 'fix', jar, amount, note: 'Звірка з готівкою', by: 'parent' })))
      .then(() => toast('🧮 Звірено')).catch(e => toast('⚠️ ' + e.message));
  },
  jarGoal() {
    const g = S.jarGoal || {}, titles = [...new Set(Object.values(S.dreams).map(x => dreamInfo(x).title).filter(Boolean))].slice(0, 12);
    modal(`<h2>🎯 На що я збираю?</h2>${titles.length ? `<div class="chips">${titles.map(t => `<button data-a="jarGoalPick" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
      <input id="jgTitle" placeholder="Моя мрія" maxlength="60" value="${esc(g.title || '')}">
      <input type="number" id="jgPrice" min="1" max="1000000" placeholder="Скільки коштує, ${UAH}" value="${g.price || ''}">
      <button class="big go" data-a="jarGoalSave">💾 Зберегти</button>`);
  },
  jarGoalPick(d) { $('#jgTitle').value = d.v; sound([620]); },
  jarGoalSave() {
    const title = $('#jgTitle').value.trim().slice(0, 60), price = Math.floor(+$('#jgPrice').value);
    if (!title || !(price > 0 && price <= 1000000)) return toast('Напиши мрію і ціну ✏️');
    fb.setDoc(kref(db, 'prefs', 'jarGoal'), { title, price }).then(() => { sound(SND.buy); toast('🎯 Мрія записана!'); }).catch(e => toast('⚠️ ' + e.message));
    closeModal();
  },
  finIn() {
    const n = finAmount($('#finIn').value, 1e7), pcts = Object.fromEntries([...document.querySelectorAll('.finPct')].map(i => [i.dataset.j, Math.max(0, Math.floor(+i.value))]));
    if (!n) return;
    if (Object.values(pcts).reduce((a, b) => a + b, 0) !== 100) return toast('Відсотки мають разом давати 100');
    if ($('#finPctKeep').checked) fb.setDoc(fb.doc(pdb(), 'kids', S.kidId, 'prefs', 'jars'), pcts).catch(e => toast('⚠️ ' + e.message));
    walletAdd(pdb(), { type: 'in', amount: n, split: splitIn(n, pcts), note: $('#finInNote').value.trim().slice(0, 60), by: 'parent' })
      .then(() => toast(`💾 +${n} ${UAH}`)).catch(e => toast('⚠️ ' + e.message));
  },
  finOut() {
    const jar = $('#finOutJar').value, n = finAmount($('#finOut').value, jarState().bal[jar]);
    if (n) walletAdd(pdb(), { type: 'out', jar, amount: n, note: $('#finOutNote').value.trim().slice(0, 60), by: 'parent' }).then(() => toast(`💾 −${n} ${UAH}`)).catch(e => toast('⚠️ ' + e.message));
  },
  finMove() {
    const jar = $('#finMvFrom').value, to = $('#finMvTo').value;
    if (jar === to) return toast('Обери різні баночки');
    const n = finAmount($('#finMv').value, jarState().bal[jar]);
    if (n) walletAdd(pdb(), { type: 'move', jar, to, amount: n, note: '', by: 'parent' }).then(() => toast('🔁 Перенесено')).catch(e => toast('⚠️ ' + e.message));
  },
  finDel(d) {
    if (confirm('Видалити цей запис?')) fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, 'wallet', d.v)).catch(e => toast('⚠️ ' + e.message));
  },
  honorToggle(d, el) {
    const key = (d.k || 'honor') + ':' + d.v;
    S.honorOpen.has(key) ? S.honorOpen.delete(key) : S.honorOpen.add(key);
    el.classList.toggle('open', S.honorOpen.has(key)); // toggle in place so the CSS transition plays
    sound([620]);
  },
  honorFav(d) {
    const h = HK[d.k || 'honor'], fav = !S[h.st][d.v]?.fav;
    fb.setDoc(fb.doc(db, 'kids', S.kidId, h.col, d.v), { fav, at: iso() }, { merge: true }).catch(e => toast('⚠️ ' + e.message));
    sound(fav ? SND.tick : SND.untick);
    if (fav) toast('⭐ Це мій принцип!');
  },
  honorShow(d) {
    const k = d.k || 'honor';
    S.honorOpen.add(k + ':' + d.v); S.screen = HK[k].scr; S.finTab = 'principles'; sound([660]); render();
    setTimeout(() => document.getElementById(`h-${k}-${d.v}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
  },
  honorAdd(d) {
    modal(`<h2>➕ Свій принцип</h2><input id="htitle" placeholder="Девіз: Я…" maxlength="80">
      <div class="chips">${HONOR_ICONS.map((i, n) => `<button class="${n ? '' : 'on'}" data-a="honorIcon" data-v="${i}">${i}</button>`).join('')}</div>
      <textarea id="hexplain" placeholder="Що це означає?" maxlength="200" rows="3"></textarea>
      <button class="big go" data-a="honorSave" data-k="${d.k || 'honor'}">💾 Зберегти</button>`);
  },
  honorIcon(d, el) { el.parentNode.querySelectorAll('.on').forEach(b => b.classList.remove('on')); el.classList.add('on'); },
  async honorSave(d) {
    const title = $('#htitle').value.trim(), explain = $('#hexplain').value.trim(), icon = $('#modal .chips .on')?.dataset.v || '🛡️';
    if (!title) return toast('Напиши девіз ✏️');
    await fb.setDoc(fb.doc(db, 'kids', S.kidId, HK[d.k || 'honor'].col, crypto.randomUUID()),
      { custom: { title, icon, explain }, fav: true, addedBy: S.user.uid, at: iso() }).catch(e => toast('⚠️ ' + e.message));
    closeModal(); sound(SND.buy); confetti(20); toast('🛡️ Новий принцип у Кодексі!');
  },
  honorDel(d) {
    if (confirm('Видалити цей принцип?')) fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, HK[d.k || 'honor'].col, d.v)).catch(e => toast('⚠️ ' + e.message));
  },
  // parent
  async pin() {
    if (await sha($('#pin').value) !== localStorage.getItem('pin')) { sound(SND.no); return toast('Не той PIN'); }
    S.parentOpen = true; closeModal(); A.go({ v: 'parent' });
  },
  async plogin() {
    const pin = $('#pnew').value;
    if (!/^\d{4,8}$/.test(pin)) return ($('#perr').textContent = 'PIN: 4–8 цифр');
    try { await fb.signInWithEmailAndPassword(pauth, $('#pem').value.trim(), $('#ppw').value); }
    catch (e) { return ($('#perr').textContent = authError(e)); }
    localStorage.setItem('pin', await sha(pin)); S.parentOpen = true; closeModal(); A.go({ v: 'parent' });
  },
  plogout() { if (S.role !== 'parent') fb.signOut(pauth); localStorage.removeItem('pin'); S.parentOpen = false; S.screen = 'base'; render(); },
  ptab(d) { S.ptab = d.v; render(); },
  ptick(d) {
    const e = S.log[d.d]?.[d.v], h = S.habits[d.v], on = !(e && (!h.needsParent || e.confirmedBy)), pick = $('#labPick')?.value;
    writeLog(pdb(), d.d, h, d.v, on, puid()).catch(err => toast('⚠️ ' + err.message));
    if (on && pick) A.labConfirm({ v: pick });
  },
  labConfirm(d) {
    fb.setDoc(fb.doc(pdb(), 'kids', S.kidId, 'lab', d.v), { status: 'done', day: today(), at: iso() }, { merge: true })
      .then(() => toast(`✅ ${MISSION[d.v].title}: +${MISSION[d.v].gears} ⚙️`)).catch(err => toast('⚠️ ' + err.message));
  },
  rtDay(d) { S.rtDay = d.v; S.rtSel = null; sound([660]); render(); window.scrollTo(0, 0); },
  rtAdd() {
    modal(`<h2>＋ Що додамо?</h2><div class="grid">${rtCfg.activities.map(a => `<button class="card" data-a="rtPick" data-v="${a.id}"><span class="pic lg"><i>${a.icon}</i></span><b>${esc(a.name)}</b><small>${a.dur} хв</small></button>`).join('')}
      <button class="card" data-a="rtCustom"><span class="pic lg"><i>➕</i></span><b>Свій пункт</b><small>назва й емодзі</small></button></div>`);
  },
  rtCustom() {
    modal(`<h2>➕ Свій пункт</h2><input id="rtcName" placeholder="Як назвемо?" maxlength="30">
      <div class="chips rtcicon">${RT_ICONS.map((c, n) => `<button class="${n ? '' : 'on'}" data-a="honorIcon" data-v="${c}">${c}</button>`).join('')}</div>
      <h3>⏱️ Скільки часу?</h3><div class="presets mins">${[15, 30, 45, 60, 90].map(m => `<button class="go" data-a="rtCustomGo" data-v="${m}">${m}<small>хв</small></button>`).join('')}</div>`);
  },
  rtCustomGo(d) {
    const name = $('#rtcName').value.trim().slice(0, 30), icon = $('#modal .rtcicon .on')?.dataset.v || RT_ICONS[0];
    if (!name) return toast('Напиши назву ✏️');
    S.rtSel = { custom: { name, icon }, dur: +d.v }; closeModal(); sound([700]); render(); toast('👇 Тепер вибери час на стрічці');
  },
  rtPick(d) { S.rtSel = { a: d.v }; closeModal(); sound([700]); render(); toast('👇 Тепер вибери час на стрічці'); },
  rtMove(d) { S.rtSel = { n: +d.v }; sound([620]); render(); },
  rtCancel() { S.rtSel = null; render(); },
  // ✅ on Mark's own item: server time in plan.done (firestore.rules: today only, doneAt == request.time); tap again to take it back
  rtDone(d, el) {
    const day = today(), items = rtItems(day), i = items[+d.v], id = itemId(i), p = S.plans[day] || {};
    if (p.done?.[id] !== undefined) {
      sound(SND.untick);
      return fb.setDoc(kref(db, 'plan', day), { done: { [id]: fb.deleteField() } }, { merge: true }).catch(e => toast('⚠️ ' + e.message));
    }
    if (!rtTickOpen(rtCfg, day, i, new Date())) { sound([440, 554]); return toast(`⏳ Відмітиш після ${fromMin(i.to)}`); }
    const st = rtCfg.settings, paid = doneItems(rtCfg, S.rtPrefs, S.myRt, day, p).length, addedAt = itemAddedAt(p, id);
    const pays = st.doneCoins && paid < (st.doneMaxPerDay ?? 5) && addedAt && addedAt < new Date(`${day}T${i.start}`);
    sound(SND.tick); confetti(pays ? 50 : 25); if (pays) fly(el, '🪙', '#r-coins'); // before the write: the re-render replaces el
    RT_POP = id; setTimeout(() => { if (RT_POP === id) { RT_POP = null; render(); } }, 700);
    fb.setDoc(kref(db, 'plan', day), { done: { [id]: fb.serverTimestamp() } }, { merge: true }).catch(e => toast('⚠️ ' + e.message));
    toast(pays ? `✅ Зроблено! +${st.doneCoins} 🪙` : '✅ Зроблено!');
  },
  rtDel(d) { const day = rtDayOf(), items = rtOwnList(day); items.splice(+d.v, 1); rtSave(day, items); sound([440]); },
  rtPlace(d) {
    const day = rtDayOf(), items = rtOwnList(day), sel = S.rtSel;
    if (sel.a) items.push({ a: sel.a, start: d.v });
    else if (sel.custom) items.push({ custom: sel.custom, dur: sel.dur, start: d.v });
    else items[sel.n].start = d.v;
    S.rtSel = null; rtSave(day, items); sound(SND.tick);
  },
  rtCopy() {
    const from = rtDayOf(), days = [...Array(rtCfg.settings.planAheadDays + 1)].map((_, i) => addDays(today(), i)).filter(d => d !== from);
    modal(`<h2>📋 Такий самий день на…</h2><div class="chips rtcopy">${days.map(d => `<label class="chip"><input type="checkbox" value="${d}"> ${DAYS[weekday(d) - 1]} ${+d.slice(8)}</label>`).join('')}</div>
      <button class="big go" data-a="rtCopyGo">📋 Скопіювати</button>`);
  },
  rtCopyGo() {
    const items = rtOwnList(rtDayOf()), to = [...document.querySelectorAll('.rtcopy input:checked')].map(c => c.value);
    if (!to.length) return toast('Познач дні 🙂');
    const b = fb.writeBatch(db);
    to.forEach(day => b.set(kref(db, 'plan', day), planDoc(day, items.filter(i => !i.habit || rtItems(day).some(x => x.habit === i.habit))), { merge: true }));
    b.commit().then(() => { sound(SND.buy); confetti(25); toast(`📋 Скопійовано на ${to.length} ${plural(to.length, 'день', 'дні', 'днів')}`); }).catch(e => toast('⚠️ ' + e.message));
    closeModal();
  },
  rtMine() {
    const day = rtDayOf(), tplDays = routineTemplate(S.rtPrefs?.templates?.length ? S.rtPrefs.templates : rtCfg.templates, day)?.days || [weekday(day)];
    const tpl = { id: 'my' + tplDays.join(''), name: 'Мій звичайний день', days: tplDays, items: rtOwnList(day) };
    const templates = [...(S.myRt?.templates || []).filter(t => !t.days.some(x => tplDays.includes(x))), tpl];
    fb.setDoc(kref(db, 'prefs', 'myRoutine'), { templates }).then(() => { sound(SND.buy); toast(`💾 Тепер так буде кожен ${tplDays.map(x => DAYS[x - 1]).join(', ')}, поки ти не зміниш`); })
      .catch(e => toast('⚠️ ' + e.message));
  },
  rtRow(d) {
    rtSync();
    const list = d.v === 'ov' ? S.rtOv.items : S.rtEdit[+d.v].items;
    d.f != null ? list.splice(+d.f, 1) : list.push({ a: rtCfg.activities[0].id, start: '12:00' });
    render();
  },
  rtSaveTpl() { rtSync(); rtPrefsWrite({ templates: S.rtEdit, overrides: S.rtPrefs?.overrides || {} }); },
  rtOvOpen() { rtSync(); const day = $('#rtOvDay').value; if (day) { S.rtOv = { day, items: structuredClone(routineFixed(rtCfg, S.rtPrefs, day)) }; render(); } },
  rtOvSave() { rtSync(); rtPrefsWrite({ templates: S.rtPrefs?.templates || [], overrides: { ...S.rtPrefs?.overrides, [S.rtOv.day]: S.rtOv.items } }); },
  rtOvReset() { const o = { ...S.rtPrefs?.overrides }; delete o[S.rtOv.day]; S.rtOv = null; rtPrefsWrite({ templates: S.rtPrefs?.templates || [], overrides: o }); },
  labTrack(d) { S.labTrack = d.v || null; S.labM = null; sound([660]); render(); window.scrollTo(0, 0); },
  labMission(d) {
    if (!C.lab.open.has(d.v)) { sound(SND.no); return toast('🔒 Спершу зроби попередню місію'); }
    S.labM = d.v; sound([700]); render(); window.scrollTo(0, 0);
  },
  labSafety() { labSafety(); sound([620]); },
  labHave(d) {
    const have = new Set(S.lab[d.v]?.have || []);
    have.has(d.f) ? have.delete(d.f) : have.add(d.f);
    labWrite(d.v, { have: [...have] }); sound([620]);
  },
  labWant() { labWrite(S.labM, { status: 'wanted' }).then(() => toast('🙋 Тато побачить у своєму списку')); sound(SND.tick); },
  labDone(_d, el) {
    const m = MISSION[S.labM];
    if (S.lab[m.id]?.status !== 'wanted') labWrite(m.id, { status: 'wanted' });
    fly(el, '⚙️', '#r-inzh'); confetti(30); sound(SND.fanfare);
    toast(`🧑‍🔧 Покажи татові — він підтвердить, і буде +${m.gears} ⚙️`);
  },
  starGift() { pupdate(fb.doc(pdb(), 'kids', S.kidId), { starGifts: (S.kid.starGifts || 0) + 1 }); toast('⭐ +1 зірка мрій'); },
  brQuick(d) {
    $('#brAll').checked = d.v === 'all';
    document.querySelectorAll('.brH').forEach(c => { c.checked = d.v === 'holiday' && ['school', 'homework'].includes(c.value); });
  },
  breakAdd() {
    const from = $('#brFrom').value, to = $('#brTo').value, ids = [...document.querySelectorAll('.brH:checked')].map(c => c.value), note = $('#brNote').value.trim().slice(0, 60);
    if (!from || !to || from > to) return toast('Вибери дати «з» і «по»');
    if (!$('#brAll').checked && !ids.length) return toast('Познач, які місії на паузі');
    const b = { from, to, habits: $('#brAll').checked ? 'all' : ids, ...(note ? { note } : {}) };
    pupdate(fb.doc(pdb(), 'kids', S.kidId), { settings: { ...S.kid.settings, breaks: [...(S.kid.settings?.breaks || []), b] } });
    toast('⏸️ Паузу додано');
  },
  breakDel(d) {
    const list = (S.kid.settings?.breaks || []).filter((_, i) => i !== +d.v);
    pupdate(fb.doc(pdb(), 'kids', S.kidId), { settings: { ...S.kid.settings, breaks: list } });
  },
  saveHabit(_d, el) {
    const f = el.form, id = f.dataset.id;
    const h = { icon: f.icon.value, title: f.title.value, branch: f.branch.value, xp: +f.xp.value || 0, order: +f.order.value || 0,
      days: [1, 2, 3, 4, 5, 6, 7].filter(i => f['d' + i].checked), needsParent: f.needsParent.checked, weekly: f.weekly.checked, active: f.active.checked,
      slot: f.slotStart.value ? { start: f.slotStart.value, dur: Math.min(600, Math.max(5, +f.slotDur.value || 30)) } : null };
    const parentHabits = Object.entries({ ...S.habits, [id]: h }).filter(([, x]) => x.needsParent).map(([k]) => k);
    const b = fb.writeBatch(pdb());
    b.set(fb.doc(pdb(), 'kids', S.kidId, 'habits', id), h);
    b.set(fb.doc(pdb(), 'kids', S.kidId), { parentHabits }, { merge: true }); // firestore.rules reads this list
    b.commit().then(() => toast('💾 Збережено')).catch(e => toast('⚠️ ' + e.message));
  },
  newHabit() {
    fb.setDoc(fb.doc(pdb(), 'kids', S.kidId, 'habits', 'h' + Date.now().toString(36)), { title: 'Нова місія', icon: '⭐', branch: 'sila', xp: 10,
      days: [1, 2, 3, 4, 5, 6, 7], needsParent: false, active: false, order: Object.keys(S.habits).length + 1 }).catch(e => toast('⚠️ ' + e.message));
  },
  dstatus(d) {
    const ref = fb.doc(pdb(), 'kids', S.kidId, 'dreams', d.v);
    const data = d.f === 'planned' ? { status: 'planned', plannedDate: $(`#pd-${d.v}`).value } : d.f === 'done' ? { status: 'done', doneAt: iso() } : { status: d.f };
    if (d.f === 'planned' && !data.plannedDate) return toast('Вибери дату');
    pupdate(ref, data);
  },
  dphoto(d) {
    const url = prompt('Посилання на фото (https://…)', S.dreams[d.v].photoUrl || '');
    if (url !== null && (!url || /^https:\/\//.test(url))) pupdate(fb.doc(pdb(), 'kids', S.kidId, 'dreams', d.v), { photoUrl: url });
  },
  async refund(d) {
    const s = S.spend.find(x => x.id === d.v);
    if (!confirm('Скасувати цю покупку й повернути монети?')) return;
    const inv = fb.doc(pdb(), 'kids', S.kidId, 'inventory', s.itemId);
    try {
      if (s.kind === 'buy') await fb.deleteDoc(inv);
      else await fb.updateDoc(inv, { upgrade: Math.max(0, (S.inventory[s.itemId]?.upgrade || 1) - 1) });
      await fb.deleteDoc(fb.doc(pdb(), 'kids', S.kidId, 'spend', s.id));
    } catch (e) { toast('⚠️ ' + e.message); }
  },
};

document.addEventListener('click', e => {
  if (document.body.classList.contains('showoff')) { document.body.classList.remove('showoff'); return; }
  if (e.target.id === 'modal') return closeModal();
  const el = e.target.closest('[data-a]');
  if (!el || el.tagName === 'SELECT') return;
  e.preventDefault();
  A[el.dataset.a]?.(el.dataset, el);
});
document.addEventListener('input', e => { if (e.target.id === 'chatQ') S.chat.draft = e.target.value; if (e.target.id === 'tellQ' && S.tell) S.tell.text = e.target.value; }); // survive re-renders from snapshots
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'engNew') return fb.setDoc(fb.doc(pdb(), 'kids', S.kidId, 'prefs', 'english'), { newPerDay: +el.value }).then(() => toast(`✨ ${el.value} нових слів на день`)).catch(err => toast('⚠️ ' + err.message));
  if (el.dataset.a === 'dstars') return pupdate(fb.doc(pdb(), 'kids', S.kidId, 'dreams', el.dataset.v), { starsNeeded: +el.value });
  const f = el.dataset.c;
  if (!f) return;
  const v = el.value.trim().slice(0, 24);
  if (f === 'customName') fb.updateDoc(fb.doc(db, 'kids', S.kidId, 'inventory', el.dataset.v), { customName: v }).catch(err => toast('⚠️ ' + err.message));
  else kidUpdate({ [f]: v });
  sound([660, 880]); toast('✏️ Збережено');
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && $('#pw') && document.activeElement?.closest('.login')) A.login(); });
setInterval(() => { if (S.kid && S.lastDay !== today()) { S.lastDay = today(); render(); } }, 60000);
if ('serviceWorker' in navigator && !DEMO) navigator.serviceWorker.register('sw.js');
