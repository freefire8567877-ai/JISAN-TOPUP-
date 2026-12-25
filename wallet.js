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

async function user(action, token, body) {
  let u;
  try { u = await fb().auth().verifyIdToken(token); } catch (e) { if (!app) throw e; throw new Error('আবার লগ ইন করুন'); }
  const mine = async () => list((await ref('topups').orderByChild('uid').equalTo(u.uid).once('value')).val()).slice(0, 20);
  if (action === 'add') {
    const amount = Math.floor(Number(body.amount)), trx = String(body.trx || '').trim().toUpperCase(), method = String(body.method);
    if (!(amount >= 10 && amount <= 100000)) throw new Error('টাকার পরিমাণ ১০ থেকে ১,০০,০০০ দিন');
    if (METHODS.indexOf(method) === -1) throw new Error('পেমেন্ট মাধ্যম বাছাই করুন');
    if (!/^[A-Z0-9]{6,20}$/.test(trx)) throw new Error('সঠিক ট্রানজেকশন আইডি দিন');
    if ((await mine()).filter((t) => t.status === 'pending').length >= 3) throw new Error('আগের অনুরোধগুলো যাচাই হওয়া পর্যন্ত অপেক্ষা করুন');
    const id = ref('topups').push().key;
    const claim = await ref('trx/' + trx).transaction((c) => (c === null ? id : undefined));
    if (!claim.committed) throw new Error('এই ট্রানজেকশন আইডি আগে ব্যবহার হয়েছে');
    await ref('topups/' + id).set({ uid: u.uid, email: u.email || '', method, amount, trx, status: 'pending', at: Date.now() });
  }
  // প্রতিটা ইউজারের আলাদা আইডি (Support PIN)
  let me = await val('users/' + u.uid);
  if (!me) {
    const c = await ref('counter').transaction((n) => (n || 10099) + 1);
    me = { pin: c.snapshot.val(), email: u.email || '', name: u.name || '', at: Date.now() };
    await ref('users/' + u.uid).set(me);
  }
  return { pin: me.pin, balance: (await val('wallet/' + u.uid)) || 0, numbers: (await val('numbers')) || {}, history: await mine() };
}

async function admin(body) {
  if (body.action === 'numbers') {
    const n = {};
    METHODS.forEach((m) => { n[m] = String((body.numbers || {})[m] || '').replace(/[^0-9+]/g, '').slice(0, 15); });
    await ref('numbers').set(n);
  }
  if (body.action === 'approve' || body.action === 'reject') {
    const id = String(body.id || '').replace(/[^\w-]/g, ''), next = body.action === 'approve' ? 'approved' : 'rejected';
    const t = id && (await val('topups/' + id));
    if (!t) throw new Error('অনুরোধটা পাওয়া যায়নি');
    // একই অনুরোধ দুইবার Approve হওয়া আটকায়
    const r = await ref('topups/' + id + '/status').transaction((s) => (s === null ? null : s === 'pending' ? next : undefined));
    if (!r.committed || r.snapshot.val() !== next) throw new Error('এটা আগেই যাচাই করা হয়েছে');
    if (next === 'approved') await ref('wallet/' + t.uid).transaction((b) => (b || 0) + t.amount);
  }
  const pending = (await ref('topups').orderByChild('status').equalTo('pending').once('value')).val();
  return { numbers: (await val('numbers')) || {}, pending: list(pending) };
}
module.exports = { user, admin };
