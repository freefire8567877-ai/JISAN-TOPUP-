// সার্ভার: ওয়ালেট ও পেমেন্ট (Firebase Realtime Database)
const METHODS = ['bkash', 'nagad', 'rocket', 'upay'];
let app = null;
function fb() {
  if (app) return app;
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) throw new Error('রেন্ডারে FIREBASE_SERVICE_ACCOUNT সেট করা নেই');
  const admin = require('firebase-admin');
  admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)), databaseURL: 'https://jr-esports-5c698-default-rtdb.firebaseio.com' });
  return (app = admin);
}
const ref = (p) => fb().database().ref('jt/' + p);
const val = async (p) => (await ref(p).once('value')).val();
const list = (o) => Object.keys(o || {}).map((id) => Object.assign({ id }, o[id])).sort((a, b) => b.at - a.at);

// FF Likes: অ্যাডমিনে বসানো API দিয়ে অটো লাইক। সফল নিশ্চিত না হলে অর্ডার pending থাকে
async function autoLike(id, item, player) {
  if (item.product !== 'FF Likes' || !/^200\b/.test(item.pack)) return;
  const url = await val('settings/likeapi');
  if (!url) return;
  let note, done = false;
  try {
    const res = await fetch(url.replace('{uid}', encodeURIComponent(player)), { signal: AbortSignal.timeout(60000) });
    const text = (await res.text()).slice(0, 4000);
    note = 'API ' + res.status + ': ' + text.slice(0, 300);
    const given = (o) => o && typeof o === 'object' && Object.keys(o).some((k) => (/like/i.test(k) && /given|added|sent/i.test(k) && Number(o[k]) > 0) || given(o[k]));
    done = res.ok && given(JSON.parse(text));
  } catch (e) { note = note || 'API কাজ করেনি: ' + e.message; }
  note = note.split(url).join('').replace(/userkey=[^&\s"']+/gi, 'userkey=***');
  await ref('orders/' + id + '/apiNote').set(note);
  if (done) {
    const r = await ref('orders/' + id + '/status').transaction((s) => (s === null ? null : s === 'pending' ? 'completed' : undefined));
    if (r.committed) await ref('orders/' + id + '/updated').set(Date.now());
  }
}

// স্টক আর বিশেষ অফারের নিয়ম
const month = (t) => new Date(t + 6 * 36e5).toISOString().slice(0, 7);
// অনুমোদিত মোট ডিপোজিট (অফার আনলকের হিসাব)
const deposited = async (uid) => list((await ref('topups').orderByChild('uid').equalTo(uid).once('value')).val()).filter((t) => t.status === 'approved').reduce((n, t) => n + Number(t.amount || 0), 0);
async function canBuy(uid, item) {
  if (item.out) throw new Error('এই প্যাকেজটা এখন স্টকে নেই');
  if (!item.offer) return;
  const mine = list((await ref('orders').orderByChild('uid').equalTo(uid).once('value')).val()).filter((o) => o.status !== 'cancelled');
  const paid = await deposited(uid);
  if (paid < item.offer.target) throw new Error('এই অফার আনলক করতে আরও ৳' + (item.offer.target - paid) + ' ডিপোজিট করতে হবে');
  if (item.offer.monthly && mine.some((o) => o.product === item.product && month(o.at) === month(Date.now()))) throw new Error('এই অফার এই মাসে একবার নেওয়া হয়ে গেছে');
}

async function place(uid, email, item, player, manual) {
  await canBuy(uid, item);
  // মাসে একবারের অফার: একসাথে দুই অর্ডার আটকাতে তালা
  const lock = item.offer && item.offer.monthly ? 'monthly/' + uid + '/' + Buffer.from(item.product).toString('hex') + '/' + month(Date.now()) : '';
  if (lock && !(await ref(lock).transaction((c) => (c === null ? 1 : undefined))).committed) throw new Error('এই অফার এই মাসে একবার নেওয়া হয়ে গেছে');
  try {
  const r = await ref('wallet/' + uid).transaction((b) => (b === null ? null : b >= item.price ? b - item.price : undefined));
  if (!r.committed || r.snapshot.val() === null) throw new Error('ব্যালেন্স যথেষ্ট নেই, Add Money করুন');
  const id = ref('orders').push().key;
  try { const no = (await ref('order_counter').transaction((n) => (n || 100000) + 1)).snapshot.val();
    const who = (await val('users/' + uid)) || {};
    await ref('orders/' + id).set({ name: who.name || '', photo: who.photo || '', no, uid, email, product: item.product, pack: item.pack, price: item.price, player, status: 'pending', at: Date.now() }); }
  catch (e) { await ref('wallet/' + uid).transaction((b) => (b || 0) + item.price); throw e; }
  if (!manual) autoLike(id, item, player).catch((e) => console.log('auto like:', e.message));
  if (lock) await ref('orders/' + id + '/lock').set(lock);
  return id;
  } catch (e) { if (lock) await ref(lock).set(null); throw e; }
}

async function user(action, token, body, priceOf) {
  let u;
  try { u = await fb().auth().verifyIdToken(token); } catch (e) { if (!app) throw e; throw new Error('আবার লগ ইন করুন'); }
  const mine = async () => list((await ref('topups').orderByChild('uid').equalTo(u.uid).once('value')).val()).slice(0, 20);
  if (action === 'add') {
    const amount = Math.floor(Number(body.amount)), trx = String(body.trx || '').trim().toUpperCase(), method = String(body.method);
    // Instant Pay: টাকা যাচাই হলে এই অর্ডারটা নিজে থেকে হবে
    let instant = null;
    if (body.order) {
      const item = priceOf(body.order), player = String(body.order.player || '').trim();
      if (!item || item.price !== amount || !/^\d{6,15}$/.test(player)) throw new Error('অর্ডারের তথ্য মিলছে না, আবার চেষ্টা করুন');
      await canBuy(u.uid, item); // টাকা নেওয়ার আগেই যাচাই
      instant = { item, player };
    }
    if (!(amount >= (instant ? 1 : 10) && amount <= 100000)) throw new Error('টাকার পরিমাণ ১০ থেকে ১,০০,০০০ দিন');
    if (METHODS.indexOf(method) === -1) throw new Error('পেমেন্ট মাধ্যম বাছাই করুন');
    if ((await val('numbers/off_' + method)) === true) throw new Error('এই পেমেন্ট মাধ্যম এখন বন্ধ আছে');
    if (!/^[A-Z0-9]{6,20}$/.test(trx)) throw new Error('সঠিক ট্রানজেকশন আইডি দিন');
    // ফোনের বটে আসল টাকার SMS না থাকলে কিছুই জমা হয় না, অ্যাডমিনেও যায় না
    // উপায়ের SMS বট পড়ে না: সেটা অ্যাডমিন নিজে যাচাই করে Accept করবে
    const manual = method === 'upay';
    const got = manual ? { method, amount, number: '' } : await val('sms/' + trx);
    if (!got || got.method !== method) throw new Error('ট্রানজেকশন আইডি পাওয়া যায়নি। কয়েক মিনিট পর আবার চেষ্টা করুন।');
    if (got.amount !== amount) throw new Error('টাকার পরিমাণ মেলেনি। যত টাকা পাঠিয়েছেন ঠিক ততই দিন।');
    const id = ref('topups').push().key;
    const claim = await ref('trx/' + trx).transaction((c) => (c === null ? id : undefined));
    if (!claim.committed) throw new Error('এই ট্রানজেকশন আইডি আগে ব্যবহার হয়েছে');
    await ref('topups/' + id).set({ uid: u.uid, email: u.email || '', method, amount, trx, number: got.number || '', status: 'pending', at: Date.now(), instant });
    if (!manual) await admin({ action: 'approve', id });
  }
  if (action && (await val('users/' + u.uid + '/blocked'))) throw new Error('আপনার অ্যাকাউন্ট বন্ধ আছে, সাপোর্টে যোগাযোগ করুন');
  const myOrders = async () => list((await ref('orders').orderByChild('uid').equalTo(u.uid).once('value')).val());
  if (action === 'order') {
    const player = String(body.player || '').trim();
    if (!/^\d{6,15}$/.test(player)) throw new Error('সঠিক প্লেয়ার আইডি দিন');
    // দাম সবসময় সার্ভার থেকে নেওয়া হয়, ব্রাউজার থেকে নয়
    const item = priceOf(body);
    if (!item) throw new Error('প্যাকেজটা পাওয়া যায়নি, পেজ রিফ্রেশ করুন');
    await place(u.uid, u.email || '', item, player);
  }
  // প্রতিটা ইউজারের আলাদা আইডি (Support PIN)
  let me = await val('users/' + u.uid);
  if (!me || me.pin >= 10000) {
    const c = await ref('pin_counter').transaction((n) => (n || 1000) + 1);
    me = { pin: c.snapshot.val(), email: u.email || '', name: u.name || '', at: Date.now() };
    await ref('users/' + u.uid).set(me);
  }
  const orders = await myOrders(), good = orders.filter((o) => o.status !== 'cancelled');
  const sum = (a) => a.reduce((n, o) => n + o.price, 0);
  if (u.picture && me.photo !== u.picture) await ref('users/' + u.uid + '/photo').set(u.picture);
  return { orders: good.length, deposited: await deposited(u.uid), spent: sum(good), weekly: sum(good.filter((o) => Date.now() - o.at < 7 * 864e5)), orderList: orders.slice(0, 30), pin: me.pin, balance: (await val('wallet/' + u.uid)) || 0, numbers: (await val('numbers')) || {}, history: await mine() };
}

const log = (type, msg) => ref('logs').push ? ref('logs/' + ref('logs').push().key).set({ type, msg, at: Date.now() }) : null;
async function panel(body) {
  if (body.action === 'dash') {
    const users = (await val('users')) || {}, bal = (await val('wallet')) || {};
    return { users: Object.keys(users).map((uid) => Object.assign({ uid, balance: bal[uid] || 0 }, users[uid])).sort((a, b) => b.at - a.at),
      topups: list(await val('topups')).slice(0, 300), orders: list(await val('orders')).slice(0, 300), logs: list(await val('logs')).slice(0, 100) };
  }
  if (body.action === 'likeapi') {
    if (typeof body.url === 'string') {
      const url = body.url.trim();
      if (url && !(/^https:\/\/[^\s"'<>]{8,400}$/.test(url) && url.includes('{uid}'))) throw new Error('https দিয়ে শুরু আর {uid} থাকা লিংক দিন');
      await ref('settings/likeapi').set(url);
      await log('Config', 'Like API updated');
    }
    return { url: (await val('settings/likeapi')) || '' };
  }
  if (body.action === 'adjust' || body.action === 'block') {
    const uid = String(body.uid || '').replace(/[^\w-]/g, ''), me = uid && (await val('users/' + uid));
    if (!me) throw new Error('ইউজার পাওয়া যায়নি');
    if (body.action === 'block') { await ref('users/' + uid + '/blocked').set(!!body.blocked); await log('User', (body.blocked ? 'Blocked ' : 'Unblocked ') + me.email); }
    else {
      const amount = Math.floor(Number(body.amount)), reason = String(body.reason || '').trim().slice(0, 120), debit = body.type === 'debit';
      if (!(amount > 0 && amount <= 100000) || !reason) throw new Error('সঠিক পরিমাণ আর কারণ দিন');
      const r = await ref('wallet/' + uid).transaction((b) => (debit ? (b === null ? null : b >= amount ? b - amount : undefined) : (b || 0) + amount));
      if (!r.committed || r.snapshot.val() === null) throw new Error('ব্যালেন্স যথেষ্ট নেই');
      await log('Wallet', (debit ? 'Debit ৳' : 'Credit ৳') + amount + ' · ' + me.email + ' · ' + reason);
    }
    return { ok: true };
  }
  const result = await admin(body);
  const names = { approve: ['Deposit', 'Deposit approved'], reject: ['Deposit', 'Deposit rejected'], done: ['Order', 'Order completed'], cancel: ['Order', 'Order cancelled'], numbers: ['Config', 'Payment settings updated'] };
  const n = names[body.action];
  if (n) {
    const x = body.id ? (await val((n[0] === 'Order' ? 'orders/' : 'topups/') + String(body.id).replace(/[^\w-]/g, ''))) : null;
    await log(n[0], n[1] + (x ? ' ৳' + (x.amount || x.price) + ' · ' + x.email : ''));
  }
  return result;
}

async function admin(body) {
  if (body.action === 'numbers') {
    const n = {};
    METHODS.forEach((m) => { n[m] = String((body.numbers || {})[m] || '').replace(/[^0-9+]/g, '').slice(0, 15); });
    const v = String((body.numbers || {}).video || '').trim();
    n.video = /^https:\/\/[^\s"'<>]+$/.test(v) ? v.slice(0, 300) : '';
    METHODS.forEach((m) => { n['off_' + m] = !!(body.numbers || {})['off_' + m]; });
    await ref('numbers').set(n);
  }
  // SMS না এলে অ্যাডমিন নিজে TrxID লিখে অনুরোধটা খুঁজতে পারে
  let found = null;
  if (body.action === 'find') {
    const trx = String(body.trx || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const id = trx && (await val('trx/' + trx)), t = id && (await val('topups/' + id));
    if (!t || (t.status !== 'waiting' && t.status !== 'pending')) throw new Error('এই Transaction ID-র কোনো অপেক্ষমাণ অনুরোধ নেই');
    found = Object.assign({ id }, t);
  }
  if (body.action === 'approve' || body.action === 'reject') {
    const id = String(body.id || '').replace(/[^\w-]/g, ''), next = body.action === 'approve' ? 'approved' : 'rejected';
    const t = id && (await val('topups/' + id));
    if (!t) throw new Error('অনুরোধটা পাওয়া যায়নি');
    // একই অনুরোধ দুইবার Approve হওয়া আটকায়
    const r = await ref('topups/' + id + '/status').transaction((s) => (s === null ? null : s === 'pending' || s === 'waiting' ? next : undefined));
    if (!r.committed || r.snapshot.val() !== next) throw new Error('এটা আগেই যাচাই করা হয়েছে');
    if (next === 'approved') {
      await ref('wallet/' + t.uid).transaction((b) => (b || 0) + t.amount);
      if (t.instant) {
        const oid = await place(t.uid, t.email, t.instant.item, t.instant.player, body.complete);
        // অ্যাডমিন অর্ডার পেজ থেকে Confirm করলে অর্ডার সরাসরি Completed
        if (body.complete) { await ref('orders/' + oid + '/status').set('completed'); await ref('orders/' + oid + '/updated').set(Date.now()); }
      }
    }
  }
  if (body.action === 'done' || body.action === 'cancel') {
    const id = String(body.id || '').replace(/[^\w-]/g, ''), next = body.action === 'done' ? 'completed' : 'cancelled';
    const o = id && (await val('orders/' + id));
    if (!o) throw new Error('অর্ডারটা পাওয়া যায়নি');
    const r = await ref('orders/' + id + '/status').transaction((s) => (s === null ? null : s === 'pending' ? next : undefined));
    if (!r.committed || r.snapshot.val() !== next) throw new Error('এই অর্ডার আগেই শেষ করা হয়েছে');
    const reason = next === 'cancelled' ? String(body.reason || '').trim().slice(0, 200) : '';
    await ref('orders/' + id).set(Object.assign({}, o, { status: next, updated: Date.now(), reason }));
    if (next === 'cancelled' && o.lock) await ref(o.lock).set(null);
    if (next === 'cancelled') await ref('wallet/' + o.uid).transaction((b) => (b || 0) + o.price);
  }
  const waiting = list((await ref('orders').orderByChild('status').equalTo('pending').once('value')).val());
  const pending = (await ref('topups').orderByChild('status').equalTo('pending').once('value')).val();
  return { numbers: (await val('numbers')) || {}, pending: list(pending), orders: waiting, found };
}
// শুধু অফিসিয়াল প্রেরকের "টাকা পেয়েছেন" SMS নেওয়া হয়
const SENDERS = { bkash: 'bkash', nagad: 'nagad', '16216': 'rocket' };
function parseSms(from, text) {
  const method = SENDERS[String(from || '').trim().toLowerCase()], t = String(text || '');
  if (!method || !/received/i.test(t)) return null;
  const a = /(?:received\s+Tk\s*|Amount:\s*Tk\s*|^\s*Tk\s*)([\d,]+(?:\.\d+)?)/i.exec(t), x = /(?:TrxID|TxnID)\s*:?\s*([A-Z0-9]{6,20})/i.exec(t);
  const n = /(?:from|Sender:)\s*(01\d{9})/i.exec(t);
  return a && x ? { number: n ? n[1].slice(0, 3) + '****' + n[1].slice(-4) : '', method, amount: Number(a[1].replace(/,/g, '')), trx: x[1].toUpperCase() } : null;
}
async function match(trx) {
  const s = await val('sms/' + trx), id = s && (await val('trx/' + trx));
  const t = id && (await val('topups/' + id));
  if (!t || (t.status !== 'waiting' && t.status !== 'pending')) return;
  const exact = t.method === s.method && t.amount === s.amount;
  t.number = s.number || '';
  await ref('topups/' + id + '/number').set(t.number);
  // আসল SMS আছে কিন্তু পরিমাণ/মাধ্যম মেলেনি: অ্যাডমিন দেখবে, SMS এর পরিমাণটাই ধরা হবে
  if (t.status === 'waiting') await ref('topups/' + id).set(Object.assign({}, t, { status: 'pending' }, exact ? {} : { claimed: t.amount, amount: s.amount, method: s.method, instant: null }));
  if (exact) {
    try { await admin({ action: 'approve', id }); } catch (e) { console.log('auto approve:', e.message); }
  }
}
async function sms(body) {
  // কিছু ফরওয়ার্ডার অ্যাপ SMS টা JSON {"text": "..."} আকারে পাঠায়
  let text = body.text;
  try { const j = JSON.parse(text); if (j && typeof j.text === 'string') text = j.text; } catch (e) {}
  const p = parseSms(body.from, text);
  if (!p) return { ok: false, ignored: true };
  await ref('sms/' + p.trx).transaction((c) => (c === null ? { method: p.method, amount: p.amount, number: p.number, at: Date.now() } : undefined));
  await match(p.trx);
  return { ok: true };
}
// হোম পেজের "সর্বশেষ অর্ডার": শুধু নাম, ছবি, প্যাকেজ, দাম আর অবস্থা (ইমেইল বা Player ID নয়)
let cache = null, cachedAt = 0;
async function recent() {
  if (cache && Date.now() - cachedAt < 15000) return cache;
  cache = list(await val('orders')).filter((o) => o.status !== 'cancelled').slice(0, 5)
    .map((o) => ({ name: o.name || 'Customer', photo: o.photo || '', pack: o.pack, price: o.price, done: o.status === 'completed' }));
  cachedAt = Date.now();
  return cache;
}
module.exports = { user, admin: panel, sms, recent, ref, val };
