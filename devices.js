// সার্ভার: শুধু অনুমতি দেওয়া ফোনে অ্যাডমিন ও ম্যানেজার প্যানেল খুলবে
// আটকে গেলে: Render → Environment এ FFX-DEVICE-OFF = 1 দিন, লক বন্ধ হয়ে যাবে
const crypto = require('crypto');
const db = () => require('./wallet');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const disabled = () => !!process.env['FFX-DEVICE-OFF'] || !process.env.FIREBASE_SERVICE_ACCOUNT;
const locked = async () => !disabled() && !!(await db().val('devicelock'));

async function current(req) {
  const m = /(?:^|;\s*)jt_dev=([0-9a-f]{16})\.([0-9a-f]{48})/.exec(req.headers.cookie || '');
  if (!m) return null;
  const d = await db().val('devices/' + m[1]);
  return d && d.hash === sha(m[2]) ? { id: m[1], role: d.role, raw: m[1] + '.' + m[2] } : null;
}
function setCookie(req, res, value) {
  const https = String(req.headers['x-forwarded-proto'] || '').startsWith('https');
  res.setHeader('Set-Cookie', 'jt_dev=' + value + '; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax' + (https ? '; Secure' : ''));
}
// need: 'admin' (শুধু মালিকের ফোন) অথবা 'manager' (মালিক বা ম্যানেজারের ফোন)
async function ok(req, need, res) {
  if (!(await locked())) return true;
  const d = await current(req);
  if (!d || (need === 'admin' && d.role !== 'admin')) return false;
  if (res) setCookie(req, res, d.raw);
  return true;
}
async function create(req, res, name, role) {
  const id = crypto.randomBytes(8).toString('hex'), secret = crypto.randomBytes(24).toString('hex');
  await db().ref('devices/' + id).set({ name: String(name || 'ফোন').slice(0, 40), role, hash: sha(secret), at: Date.now() });
  setCookie(req, res, id + '.' + secret);
  return id;
}
// নতুন ফোনে একবার ব্যবহারের কোড (১৫ মিনিট)
async function register(req, res, code) {
  const key = 'devicecodes/' + sha(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')), c = await db().val(key);
  if (!c || c.exp < Date.now()) return null;
  await db().ref(key).set(null);
  await create(req, res, c.name, c.role);
  return { role: c.role };
}
// শুধু মালিক
async function manage(req, res, body) {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) throw new Error('রেন্ডারে FIREBASE_SERVICE_ACCOUNT সেট করা নেই');
  let me = await current(req), code = '';
  if (body.action === 'lock') {
    if (body.on && (!me || me.role !== 'admin')) me = { id: await create(req, res, body.name || 'আমার ফোন', 'admin'), role: 'admin' };
    await db().ref('devicelock').set(!!body.on);
  }
  if (body.action === 'code') {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    code = Array.from({ length: 10 }, () => A[crypto.randomInt(A.length)]).join('');
    await db().ref('devicecodes/' + sha(code)).set({ name: String(body.name || 'ফোন').slice(0, 40), role: body.role === 'admin' ? 'admin' : 'manager', exp: Date.now() + 15 * 60000 });
  }
  if (body.action === 'delete') {
    const id = String(body.id || '').replace(/[^0-9a-f]/g, '');
    if (me && me.id === id) throw new Error('যে ফোনে আছেন সেটা মুছতে পারবেন না');
    if (id) await db().ref('devices/' + id).set(null);
  }
  const all = (await db().val('devices')) || {};
  return { on: !!(await db().val('devicelock')), override: !!process.env['FFX-DEVICE-OFF'], code,
    devices: Object.keys(all).filter((k) => all[k]).map((id) => ({ id, name: all[id].name, role: all[id].role, mine: !!me && me.id === id })) };
}
const PAGE = '<!doctype html><html lang="bn"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ডিভাইস যোগ</title>' +
  '<style>body{font-family:system-ui;background:#f3f7fd;padding:24px;max-width:380px;margin:auto}input,button{width:100%;box-sizing:border-box;padding:14px;font-size:18px;border-radius:12px;border:1px solid #cbd5e1;margin-top:12px}button{background:#1d4ed8;color:#fff;border:0}</style>' +
  '<h2>এই ফোন যোগ করুন</h2><input id="c" placeholder="কোড দিন" autocomplete="off"><button id="b">যোগ করুন</button><p id="m"></p>' +
  '<script>c.value=location.hash.slice(1);b.onclick=function(){fetch("/api/device",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:c.value})}).then(function(r){return r.json()}).then(function(j){if(j.role)location.replace(j.role==="admin"?"/admin":"/manager");else m.textContent=j.error}).catch(function(){m.textContent="আবার চেষ্টা করুন"})}</script></html>';
module.exports = { ok, register, manage, PAGE };
