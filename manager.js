// সার্ভার: ম্যানেজার অ্যাকাউন্ট ও অনুমতি। মালিক যে অপশন অন করবেন, ম্যানেজার শুধু সেটাই পারবে
const crypto = require('crypto');
const db = () => require('./wallet');
const PAGES = ['Dashboard', 'Orders', 'Deposits', 'Users', 'Wallet Manager', 'Leaderboard', 'Home Page', 'Categories', 'Banners', 'Popup', 'Logo', 'Notice',
  'Payment Settings', 'Links', 'Like API', 'Help Cards', 'Stock', 'Offers', 'Contact', 'Support', 'Activity Logs'];
const idOf = (email) => crypto.createHash('sha256').update(email).digest('hex').slice(0, 20);
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const mac = (secret, id, exp, v) => crypto.createHmac('sha256', secret).update('m|' + id + '|' + exp + '|' + v).digest('hex');

async function login(email, password, secret, ms) {
  const id = idOf(String(email).trim().toLowerCase()), m = await db().val('managers/' + id);
  if (!m || !m.active || !same(hash(String(password), m.salt), m.hash)) return null;
  const expires = Date.now() + ms;
  return { token: ['m', id, expires, mac(secret, id, expires, m.v)].join('.'), expires };
}
// প্রতিবার ডাটাবেস থেকে পড়া হয়, তাই অফ করলে সাথে সাথে কাজ করে
async function session(token, secret) {
  const p = String(token).split('.');
  if (p.length !== 4 || p[0] !== 'm' || !/^[0-9a-f]{20}$/.test(p[1]) || !(Number(p[2]) > Date.now())) return null;
  const m = await db().val('managers/' + p[1]);
  return m && m.active && same(p[3], mac(secret, p[1], p[2], m.v)) ? { email: m.email, perms: m.perms || [] } : null;
}
// শুধু মালিকের জন্য: যোগ, বদল, মুছা
async function manage(body) {
  if (body.action === 'save') {
    const email = String(body.email || '').trim().toLowerCase(), pw = String(body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('সঠিক জিমেল দিন');
    const id = idOf(email), old = await db().val('managers/' + id);
    if ((!old || pw) && pw.length < 8) throw new Error('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন');
    const salt = pw ? crypto.randomBytes(16).toString('hex') : old.salt;
    await db().ref('managers/' + id).set({ email, salt, hash: pw ? hash(pw, salt) : old.hash, v: pw ? crypto.randomBytes(8).toString('hex') : old.v,
      active: body.active !== false, perms: PAGES.filter((x) => (body.perms || []).includes(x)) });
  }
  if (body.action === 'delete') await db().ref('managers/' + String(body.id || '').replace(/[^0-9a-f]/g, '')).set(null);
  const all = (await db().val('managers')) || {};
  return { managers: Object.keys(all).map((id) => ({ id, email: all[id].email, active: !!all[id].active, perms: all[id].perms || [] })) };
}
// এই অনুরোধটা ম্যানেজারের অনুমতিতে পড়ে কি না। তালিকায় না থাকলে সবসময় "না"
async function allowed(perms, path, b) {
  const has = (...x) => x.some((p) => perms.includes(p));
  const byKind = (k) => (k === 'logo' ? has('Logo') : k === 'pop' ? has('Popup') : /banner/.test(k || '') ? has('Banners') : has('Home Page'));
  const name = path.replace('/api/admin/', '');
  if (name === 'config') return true;
  if (name === 'pay') {
    const a = b.action;
    if (a === 'dash') return true;
    if (a === 'likeapi') return has('Like API');
    if (a === 'adjust') return has('Wallet Manager');
    if (a === 'block') return has('Users');
    if (a === 'numbers') return has('Payment Settings');
    if (a === 'list') return has('Payment Settings', 'Deposits');
    if (a === 'find') return has('Deposits');
    if (a === 'done' || a === 'cancel') return has('Orders');
    if (a === 'approve' || a === 'reject') {
      if (has('Deposits')) return true;
      const t = await db().val('topups/' + String(b.id || '').replace(/[^\w-]/g, ''));
      return has('Orders') && !!(t && t.instant);
    }
    return false;
  }
  if (name === 'extra') {
    const keys = [['stock', 'Stock'], ['offers', 'Offers'], ['contact', 'Contact']].filter((x) => b[x[0]] !== undefined);
    return keys.length ? keys.every((x) => has(x[1])) : has('Stock', 'Offers', 'Contact');
  }
  if (name === 'upload' || name === 'reset') return byKind(b.kind);
  if (name === 'texts') return Object.keys(b.texts || {}).every((k) => (k === 'pop' ? has('Popup', 'Home Page') : has('Home Page')));
  if (name === 'links') return has('Links') || (b.off === undefined && Object.keys(b.links || {}).join() === '__pop' && has('Popup'));
  const one = { banner: ['Banners'], blink: ['Banners'], cats: ['Categories'], off: ['Categories'], quick: ['Home Page', 'Links'], packages: ['Home Page'], product: ['Home Page'], resync: ['Home Page'],
    helpcards: ['Help Cards'], notice: ['Notice'], support: ['Support'] }[name];
  return !!one && has(...one);
}
// ম্যানেজার শুধু নিজের অপশনের ডাটা পাবে
function filterPay(perms, b, out) {
  const has = (...x) => x.some((p) => perms.includes(p));
  if (b.action === 'dash') return {
    users: has('Dashboard', 'Users', 'Wallet Manager', 'Leaderboard') ? out.users : [],
    topups: has('Dashboard', 'Deposits', 'Wallet Manager') ? out.topups : has('Orders') ? out.topups.filter((t) => t.instant) : [],
    orders: has('Dashboard', 'Orders', 'Users', 'Leaderboard') ? out.orders : [],
    logs: has('Activity Logs') ? out.logs : [] };
  if (out && out.numbers) return { numbers: out.numbers, pending: [], orders: [], found: has('Deposits') ? out.found : null };
  return out;
}
module.exports = { login, session, manage, allowed, filterPay };
