// ?demo — in-memory stand-in for the Firebase functions app.js uses. Lets you click through the game without an account.
import { PARENT_UID, KID_ID } from './firebase-config.js';
import { ymd, addDays, weekId } from './logic.js';

const store = new Map(); // path -> data
const listeners = new Set();
const user = { uid: PARENT_UID, email: 'demo', getIdToken: async () => 'demo-token' };
const notify = () => queueMicrotask(() => listeners.forEach(l => l()));
const DELETE = Symbol('delete');

// Demo data: a month of morning missions, a few bought things on every yard, a deposit from a month ago, trips and last week's battle.
{
  const k = `kids/${KID_ID}`, day = n => addDays(ymd(), -n);
  for (let n = 1; n <= 40; n++) store.set(`${k}/log/${day(n)}`, { morning: { doneAt: day(n) + 'T08:00' } });
  ['farm_hay', 'farm_corn', 'farm_chickens', 'farm_garden', 'motorcycle', 'jeep', 'armored_car', 'tank_light', 'tank_t34', 'biplane', 'fighter_spitfire', 'seaplane', 'boat', 'steam_boat', 'robot_helper', 'robot_dog']
    .forEach((id, slot) => store.set(`${k}/inventory/${id}`, { boughtAt: day(20 - slot), upgrade: slot % 3, customName: '', slot }));
  store.set(`${k}/trips/demo1`, { itemId: 'farm_hay', type: 'fair', days: 3, day: day(4), at: day(4) + 'T09:00' }); // back yesterday, not celebrated yet
  store.set(`${k}/trips/demo2`, { itemId: 'jeep', type: 'rescue', days: 2, day: day(1), at: day(1) + 'T09:00' });     // back tomorrow
  // last week's defense: a win over level 1, the armored car was hit and waits for the workshop
  store.set(`${k}/battles/${weekId(day(7))}`, { day: day(7), enemyLevel: 1, result: 'win', lost: ['armored_car'], plies: 41, at: day(7) + 'T17:00' });
  // lab: first mission done, two requests waiting for dad (one part already at home)
  store.set(`${k}/lab/c1`, { status: 'done', day: day(5), at: day(5) + 'T18:00' });
  store.set(`${k}/lab/c2`, { status: 'wanted', day: day(1), at: day(1) + 'T18:00', have: ['Кнопка/тумблер'] });
  store.set(`${k}/lab/m1`, { status: 'wanted', day: day(1), at: day(1) + 'T18:10' });
  // routine: Mark planned English and a walk today, and Lab with dad tomorrow
  store.set(`${k}/plan/${day(0)}`, { day: day(0), items: [{ a: 'english', start: '16:30' }, { a: 'outdoor', start: '11:00' }] });
  store.set(`${k}/plan/${day(-1)}`, { day: day(-1), items: [{ a: 'lab', start: '17:00' }] });
  // finances: allowance for 3 weeks, a gift, one purchase and Mark's own move into «save»
  [21, 14, 7].forEach((n, i) => store.set(`${k}/wallet/in${i}`, { type: 'in', amount: 40, split: { save: 20, spend: 16, share: 4 }, note: 'Кишенькові', day: day(n), by: 'dad', at: day(n) + 'T19:00' }));
  store.set(`${k}/wallet/gift`, { type: 'in', amount: 100, split: { save: 50, spend: 40, share: 10 }, note: 'Від бабусі', day: day(3), by: 'dad', at: day(3) + 'T12:00' });
  store.set(`${k}/wallet/out1`, { type: 'out', jar: 'spend', amount: 25, note: 'Морозиво', day: day(2), by: 'dad', at: day(2) + 'T16:00' });
  store.set(`${k}/wallet/mv1`, { type: 'move', jar: 'spend', to: 'save', amount: 10, note: '', day: day(1), by: 'kid', at: day(1) + 'T18:00' });
  store.set(`${k}/prefs/jarGoal`, { title: 'Великий конструктор', price: 600 });
  store.set(`${k}/financeHonor/save_first`, { fav: true, at: day(1) + 'T18:00' });
  // bookshelf: one book read and talked about, one in progress, one Mark finished and is about to retell
  store.set(`${k}/books/b1`, { title: 'Пес Мані', author: 'Бодо Шефер', cover: '📗', status: 'done', addedBy: 'dad', at: day(20) + 'T18:00', doneDay: day(6), note: 'Гроші треба відкладати на мрію' });
  store.set(`${k}/books/b2`, { title: 'Динозаври: велика енциклопедія', cover: '🦖', status: 'reading', addedBy: 'kid', at: day(5) + 'T18:00' });
  store.set(`${k}/books/b3`, { title: 'Маленький принц', author: 'Антуан де Сент-Екзюпері', cover: '🚀', status: 'reading', addedBy: 'dad', at: day(9) + 'T18:00', finished: day(1) });
  [4, 5, 8].forEach(n => store.set(`${k}/reading/r${n}`, { bookId: 'b2', day: day(n), at: day(n) + 'T20:00' })); // old records, before minutes
  store.set(`${k}/reading/r2`, { bookId: 'b2', day: day(2), minutes: 30, at: day(2) + 'T20:00' }); // retold below: XP counted
  store.set(`${k}/reading/r1`, { bookId: 'b3', day: day(1), minutes: 20, at: day(1) + 'T20:00' }); // not retold yet: XP waits
  store.set(`${k}/chat/t1`, { day: day(1), advisor: 'Матвій', bookId: 'b2', q: 'Я прочитав про тиранозавра, він був дуже великий і мав маленькі лапки.', a: 'Цікаво! Як думаєш, навіщо йому такі маленькі лапки?', at: day(1) + 'T20:10' });
  // LEGO: one confirmed task, one waiting for dad (no photo in the demo store, so a 📷 placeholder shows)
  store.set(`${k}/builds/lb1`, { taskId: 'l1_house', photoId: 'nophoto1', day: day(3), at: day(3) + 'T17:00', confirmedBy: 'dad', confirmedAt: day(3) + 'T19:00' });
  store.set(`${k}/builds/lb2`, { taskId: 'l1_car', photoId: 'nophoto2', day: day(0), at: day(0) + 'T17:00' });
  store.set(`${k}/chat/c1`, { day: day(1), advisor: 'Давид', q: 'Чому магніт притягує залізо?', a: 'Гарне питання! А що буде, якщо піднести магніт до алюмінієвої ложки? Спробуй і скажи мені 🧲', at: day(1) + 'T19:00' });
  store.set(`${k}/bank/demo1`, { amount: 100, day: day(30), at: day(30) + 'T10:00' });
}

export const initializeApp = () => ({});
export const getAuth = () => ({ currentUser: user });
export const onAuthStateChanged = (_a, cb) => { setTimeout(() => cb(user)); return () => {}; };
export const signInWithEmailAndPassword = async () => ({ user });
export const signOut = async () => location.reload();
export const getFirestore = () => ({});

export const doc = (_db, ...p) => ({ path: p.join('/'), id: p.at(-1) });
export const collection = (_db, ...p) => ({ path: p.join('/'), coll: true });
export const deleteField = () => DELETE;
export const serverTimestamp = () => new Date().toISOString(); // the real one is server time; demo has no server
const snap = path => ({ id: path.split('/').at(-1), exists: () => store.has(path), data: () => structuredClone(store.get(path)) });
const children = path => [...store.keys()].filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/'));

export const getDoc = async r => snap(r.path);
export const setDoc = async (r, data, opt) => {
  // like Firestore: merge goes into nested maps, deleteField() removes a key at any depth
  const plain = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (o, d) => { const n = { ...o }; for (const k in d) { if (d[k] === DELETE) delete n[k]; else n[k] = plain(d[k]) && plain(o?.[k]) ? merge(o[k], d[k]) : d[k]; } return n; };
  const next = opt?.merge ? merge(store.get(r.path) || {}, data) : { ...data };
  for (const k in next) if (next[k] === DELETE) delete next[k];
  store.set(r.path, structuredClone(next)); notify();
};
export const updateDoc = (r, data) => setDoc(r, data, { merge: true });
export const deleteDoc = async r => { store.delete(r.path); notify(); };
export const addDoc = async (c, data) => { const r = doc(0, c.path, Math.random().toString(36).slice(2)); await setDoc(r, data); return r; };
export const writeBatch = () => { const ops = []; return { set: (r, d, o) => ops.push(() => setDoc(r, d, o)), delete: r => ops.push(() => deleteDoc(r)), commit: async () => { for (const op of ops) await op(); } }; };
export const onSnapshot = (r, cb) => {
  const l = () => cb(r.coll ? { docs: children(r.path).map(snap) } : snap(r.path));
  listeners.add(l); l();
  return () => listeners.delete(l);
};
