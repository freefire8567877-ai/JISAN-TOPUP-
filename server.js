const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const GH_TOKEN = process.env['FFX-G'] || process.env.FFX_G || '';
const GH_REPO = (process.env['FFX-REPO'] || process.env.FFX_REPO || process.env.RENDER_GIT_REPO_SLUG || '').trim();
const GH_BRANCH = (process.env['FFX-BRANCH'] || process.env.FFX_BRANCH || 'ffx-data').trim();
const GH_API = (process.env.GITHUB_API_URL || 'https://api.github.com').replace(/\/$/, '');
const GH_DIR = 'ffx-data';
const USE_GH = !!GH_TOKEN;

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;

const ADMIN_PASSWORD = process.env['FFX-PASS'] || process.env.FFX_PASS || '';
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const SESSION_MS = 12 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

const MIME_TYPES = {
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

const BLOCKED_NAMES = new Set(['server.js', 'wallet.js', 'manager.js', 'devices.js', 'package.json', 'package-lock.json', 'admin.html']);

const DEFAULT_PACKAGES = [
  { label: '200 FF LIKE- প্রতিদিন ১ আইডিতে ১বার', name: '200 FF LIKE', price: 30 },
  { label: '3000 FF LIKE- 15 দিন এ পাবেন', name: '3000 FF LIKE', price: 450 },
  { label: '6000 FF LIKE- 30 দিন এ পাবেন', name: '6000 FF LIKE', price: 900 },
  { label: '12000 FF LIKE- 60 দিন এ পাবেন', name: '12000 FF LIKE', price: 1800 }
];

const DEFAULT_BANNERS = ['default:Banner 1.jpg', 'default:Banner 2.jpg', 'default:Banner 3.jpg'];
const DEFAULT_QUICK = [
  { label: 'Telegram', url: '' },
  { label: 'Join Group', url: '' },
  { label: 'YouTube', url: '' }
];
const MAX_BANNERS = 10;

const PRODUCTS = [
  { key: 'ff',  view: 'ffView',  hash: 'ff-likes',         grid: 'pkGrid',    img: 'ffBanner' },
  { key: 'uid', view: 'uidView', hash: 'uid-topup',        grid: 'uidPkGrid', img: 'uid' },
  { key: 'wm',  view: 'wmView',  hash: 'weekly-monthly',   grid: 'wmPkGrid',  img: 'wm' },
  { key: 'wl',  view: 'wlView',  hash: 'weekly-lite',      grid: 'wlPkGrid',  img: 'wl' },
  { key: 'lu',  view: 'luView',  hash: 'level-up-pass',    grid: 'luPkGrid',  img: 'lu' },
  { key: 'in',  view: 'inView',  hash: 'indonesia-server', grid: 'inPkGrid',  img: 'in' },
  { key: 'uc',  view: 'ucView',  hash: 'uid-checker',      grid: null,        img: 'uc' }
];

const IMAGES = {
  logo:     { file: 'Main logo.jpg',          prefix: 'logo' },
  ffBanner: { file: 'FF LIKES.jpg',           prefix: 'ff-banner' },
  uid:      { file: 'UID TOPUP (BD).jpg',     prefix: 'img-uid' },
  wm:       { file: 'WEEKLYMONTHLY.jpg',      prefix: 'img-wm' },
  wl:       { file: 'WEEKLY LITE.jpg',        prefix: 'img-wl' },
  lu:       { file: 'LEVEL UP PASS.jpg',      prefix: 'img-lu' },
  in:       { file: 'INDONESIA SERVER.jpg',   prefix: 'img-in' },
  uc:       { file: 'uid checker.jpg',        prefix: 'img-uc' },
  pop:      { file: 'Notification.jpg',       prefix: 'img-pop' }
};
const IMG_KEYS = Object.keys(IMAGES);

const TEXTS = [
  { id: 'siteName', label: 'Website name', def: 'JISAN TOPUP', max: 40 },
  { id: 'sec1', label: 'Home section title (top)', def: 'FREE FIRE TOPUP', max: 60, wrap: ['<em>', '</em>'] },
  { id: 'sec2', label: 'Home section title (UID Checker)', def: 'UID CHECKER', max: 60, wrap: ['<em>', '</em>'] },
  { id: 'pop', label: 'Popup message', def: 'সবথেকে কম দামে টপ করার জন্য সেরা ওয়েবসাইট\n১০০% বিশ্বস্ত ও দ্রুত ডেলিভারিতে\nঅর্ডার করুন নিশ্চিন্তে 🥰', max: 400, multi: true },
  { id: 'hours', label: 'Support hours', def: 'সকাল ৮টা থেকে রাত ১২টা', max: 60 },
  { id: 'warn', label: 'Footer warning', def: '১৮ বছরের নিচে অভিভাবকের অনুমতি ছাড়া অর্ডার করা সম্পূর্ণ নিষিদ্ধ।', max: 300, multi: true },
  { id: 'dlTitle', label: 'App download title', def: 'DOWNLOAD OUR MOBILE APP', max: 60 },
  { id: 'playUrl', label: 'Google Play link', def: '', max: 300, url: true }
];

function emptyCfg() { return { logo: null, ffBanner: null, banners: null, quick: null, images: null, prod: null, texts: null }; }
let config = emptyCfg();
function imgGet(c, k) { return (k === 'logo' || k === 'ffBanner') ? c[k] : ((c.images && c.images[k]) || null); }
function imgSet(next, k, v) {
  if (k === 'logo' || k === 'ffBanner') { next[k] = v; return; }
  const m = Object.assign({}, next.images || {});
  if (v) m[k] = v; else delete m[k];
  next.images = Object.keys(m).length ? m : null;
}
function uploadedFiles(c) { return baseUploadedFiles(c).concat(catImages(c)); }
function baseUploadedFiles(c) {
  const out = [c.logo, c.ffBanner].concat(Array.isArray(c.banners) ? c.banners : []);
  if (c.images && typeof c.images === 'object') Object.keys(c.images).forEach(function (k) { out.push(c.images[k]); });
  return out.filter(isUploaded);
}
let renderCache = null;
let cfgVersion = 0;

const SAFE_FILE = /^[a-z0-9._-]+$/i;

function sanitizePackages(list) {
  if (!Array.isArray(list)) throw new Error('প্যাকেজ লিস্ট ঠিক নেই');
  if (list.length < 1) throw new Error('কমপক্ষে ১টি প্যাকেজ রাখতে হবে');
  if (list.length > 40) throw new Error('সর্বোচ্চ ৪০টি প্যাকেজ রাখা যাবে');
  return list.map(function (p, i) {
    const label = String((p && p.label) || '').trim().slice(0, 140);
    let name = String((p && p.name) || '').trim().slice(0, 100);
    const price = Number(p && p.price);
    if (!label) throw new Error('প্যাকেজ ' + (i + 1) + ': নাম/বিবরণ ফাঁকা');
    if (!Number.isFinite(price) || price < 0 || price > 10000000) throw new Error('প্যাকেজ ' + (i + 1) + ': প্রাইস ঠিক নেই');
    if (!name) name = label;
    return { label: label, name: name, price: Math.round(price * 100) / 100 };
  });
}

function sanitizeProd(c) {
  const o = {};
  if (!c || typeof c !== 'object') return o;
  ['name', 'title', 'pill'].forEach(function (k) { if (typeof c[k] === 'string' && c[k].trim()) o[k] = c[k].trim().slice(0, 80); });
  if (c.packages) o.packages = sanitizePackages(c.packages);
  if (Array.isArray(c.rules)) o.rules = c.rules.map(function (x) { return String(x == null ? '' : x).trim().slice(0, 300); }).filter(Boolean).slice(0, 20);
  return o;
}

function sanitizeBanners(list) {
  if (!Array.isArray(list)) throw new Error('ব্যানার লিস্ট ঠিক নেই');
  if (list.length < 1) throw new Error('কমপক্ষে ১টি ব্যানার রাখতে হবে');
  if (list.length > MAX_BANNERS) throw new Error('সর্বোচ্চ ' + MAX_BANNERS + 'টি ব্যানার রাখা যাবে');
  return list.map(function (e) {
    e = String(e);
    if (DEFAULT_BANNERS.indexOf(e) !== -1 || SAFE_FILE.test(e)) return e;
    throw new Error('ব্যানারের নাম ঠিক নেই');
  });
}

function cxClient() {
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cx]');
    if (!a) return;
    e.preventDefault();
    var d = JSON.parse(a.dataset.cx), list = d.p, name = a.querySelector('p').textContent;
    var o = document.createElement('div'), v = document.getElementById('uidView').cloneNode(true);
    o.style.cssText = 'position:fixed;inset:0;z-index:40;overflow:auto;background:var(--bg,#eef3fd)';
    v.hidden = false; v.dataset.card = name; o.appendChild(v);
    var q = function (s) { return v.querySelector(s); }, all = function (s) { return v.querySelectorAll(s); };
    var pick = function (set, el) { set.forEach(function (x) { x.classList.remove('on'); }); el.classList.add('on'); };
    q('h1').textContent = d.t || name;
    if (d.b) { var pill = q('.pv-pill'); pill.lastChild.textContent = d.b; }
    var img = q('.pv-img img'); img.src = a.querySelector('img').getAttribute('src'); img.alt = name; img.style.objectFit = 'contain';
    var grid = q('.pk-grid'), inp = q('#uidInp'), pn = q('#uidPname');
    grid.textContent = list.length ? '' : 'এখনো কোনো প্যাকেজ যোগ করা হয়নি';
    q('#uidNeed').textContent = '0'; inp.value = ''; pn.className = 'pname'; pn.textContent = '';
    list.forEach(function (p) {
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pk';
      var s = document.createElement('span'), t = document.createElement('b');
      s.textContent = p.label; t.textContent = 'BDT ' + p.price; btn.appendChild(s); btn.appendChild(t);
      btn.onclick = function () { pick(all('.pk'), btn); q('#uidNeed').textContent = p.price; };
      grid.appendChild(btn);
    });
    all('.po').forEach(function (b) { b.onclick = function () { pick(all('.po'), b); }; });
    inp.oninput = function () { inp.value = inp.value.replace(/\D/g, ''); pn.className = 'pname'; };
    var chk = q('#uidChk'), chkText = chk.textContent; chk.disabled = false;
    chk.onclick = function () {
      var id = inp.value.trim();
      var say = function (c, t) { pn.className = 'pname ' + c; pn.textContent = t; };
      if (id.length < 6) return say('err', 'সঠিক প্লেয়ার আইডি দিন');
      chk.disabled = true; chk.textContent = 'চেক করা হচ্ছে...';
      window.jtName(id).then(function (n) { if (inp.value.trim() !== id) return; if (n) say('ok', n); else say('err', 'এই আইডির কোনো প্লেয়ার পাওয়া যায়নি'); })
        .catch(function () { say('err', 'নাম চেক করা যায়নি, আবার চেষ্টা করুন'); })
        .then(function () { chk.disabled = false; chk.textContent = chkText; });
    };
    var close = function () { o.remove(); window.removeEventListener('hashchange', close); };
    q('.pv-back').onclick = close;
    window.addEventListener('hashchange', close);
    q('#uidBuy').href = '#login';
    document.body.appendChild(o);
  });
}
const DEFAULT_CATS = [{ title: 'BONUS OFFER', items: [{ name: 'PREMIUM USER', url: '', img: '' }, { name: 'FRIDAY OFFER', url: '', img: '' }] }];
function sanitizeCats(list) {
  if (!Array.isArray(list)) throw new Error('ক্যাটাগরির তথ্য ঠিক নেই');
  const txt = function (v, n) { return String(v || '').trim().slice(0, n); };
  return list.slice(0, 10).map(function (c) {
    return {
      title: txt(c && c.title, 40) || 'NEW CATEGORY',
      items: (Array.isArray(c && c.items) ? c.items : []).slice(0, 12).map(function (it) {
        const img = it && typeof it.img === 'string' && SAFE_FILE.test(it.img) ? it.img : '';
        const packages = ((it && it.packages) || []).map(function (p) { return { label: txt(p.label, 140), name: txt(p.name, 100), price: Number(p.price) }; }).filter(function (p) { return p.label && p.price >= 0; }).slice(0, 40);
        return { name: txt(it && it.name, 40) || 'OFFER', title: txt(it && it.title, 60), pill: txt(it && it.pill, 60), img: img, packages: packages };
      })
    };
  });
}
function catImages(cfg) {
  const out = [];
  ((cfg && cfg.help) || []).forEach(function (h) { if (h.img) out.push(h.img); });
  ((cfg && cfg.cats) || []).forEach(function (c) { (c.items || []).forEach(function (i) { if (i.img) out.push(i.img); }); });
  return out;
}
function catsHtml() {
  const off = config.off || [];
  return (config.cats || DEFAULT_CATS).filter(function (c) { return off.indexOf('cat:' + c.title) === -1; })
    .map(function (c) { return { title: c.title, items: c.items.filter(function (i) { return off.indexOf('card:' + i.name) === -1; }) }; })
    .filter(function (c) { return c.items.length; }).map(function (c) {
    return '<div class="sec"><h2><em>' + esc(c.title) + '</em></h2></div>\n  <div class="grid">' + c.items.map(function (i) {
      const src = i.img ? '/uploads/' + i.img : '/Main%20logo.jpg';
      const pk = i.packages || [];
      const open = 'href="#" data-cx="' + esc(JSON.stringify({ p: pk, t: i.title || '', b: i.pill || '' })) + '"';
      return '<a class="card" ' + open + '><div class="thumb ph"><img src="' + src + '" alt="' + esc(i.name) + '" loading="lazy"' + (i.img ? '' : ' style="object-fit:contain"') + '></div><p>' + esc(i.name) + '</p></a>';
    }).join('') + '</div>\n  ';
  }).join('') + CX_JS;
}
const CX_JS = '<script>(' + cxClient.toString() + ')();</script>';

const stockKey = (b) => (b.view === 'custom' ? 'custom|' + b.card : b.view) + '|' + b.pack;
// অ্যাডমিন বন্ধ করে রাখা কার্ড কেনা যাবে না
const CARD_OF = { ff: 'ff-likes', uid: 'uid-topup', wm: 'weekly-monthly', wl: 'weekly-lite', lu: 'level-up-pass', in: 'indonesia-server' };
function isOff(b) {
  const off = config.off || [];
  if (b.view !== 'custom') return off.indexOf('card:#' + CARD_OF[b.view]) !== -1 || off.indexOf('cat:#topup') !== -1;
  return off.indexOf('card:' + b.card) !== -1 || (config.cats || DEFAULT_CATS).some(function (c) { return off.indexOf('cat:' + c.title) !== -1 && c.items.some(function (i) { return i.name === b.card; }); });
}
function priceOf(b) {
  const item = basePriceOf(b);
  if (item) { item.out = isOff(b) || (config.stock || []).indexOf(stockKey(b)) !== -1; item.offer = (b.view === 'custom' && (config.offers || {})[b.card]) || null; }
  return item;
}
const VIEWS = { ff: 'FF Likes', uid: 'UID Topup', wm: 'Weekly/Monthly', wl: 'Weekly Lite', lu: 'Level Up Pass', in: 'Indonesia Server' };
function allProducts() {
  const html = applySiteConfig(fs.readFileSync(path.join(__dirname, 'FFX.html'), 'utf8'));
  const plain = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const built = Object.keys(VIEWS).map((v) => {
    const at = html.indexOf('id="' + v + 'View"'), main = html.slice(at, html.indexOf('</main>', at));
    return { name: VIEWS[v], packs: [...main.matchAll(/data-name="([^"]*)" data-price="([\d.]+)"/g)].map((m) => ({ key: v + '|' + plain(m[1]), label: plain(m[1]), price: m[2] })) };
  });
  const custom = [];
  (config.cats || DEFAULT_CATS).forEach((c) => c.items.forEach((i) => custom.push({ name: i.name, custom: true, packs: (i.packages || []).map((p) => ({ key: 'custom|' + i.name + '|' + p.label, label: p.label, price: p.price })) })));
  return custom.concat(built);
}
function publicExtra() { return { out: config.stock || [], offers: config.offers || {}, contact: config.contact || {} }; }
function basePriceOf(b) {
  if (b.view === 'custom') {
    for (const c of config.cats || DEFAULT_CATS) for (const i of c.items) {
      if (i.name !== b.card) continue;
      const p = (i.packages || []).find(function (x) { return x.label === b.pack; });
      if (p && p.price > 0) return { product: i.name, pack: p.name || p.label, price: p.price };
    }
    return null;
  }
  if (!/^(ff|uid|wm|wl|lu|in)$/.test(b.view)) return null;
  const html = applySiteConfig(fs.readFileSync(path.join(__dirname, 'FFX.html'), 'utf8'));
  const at = html.indexOf('id="' + b.view + 'View"');
  const main = html.slice(at, html.indexOf('</main>', at));
  const plain = function (s) { return s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); };
  for (const m of main.matchAll(/data-name="([^"]*)" data-price="([\d.]+)"/g)) {
    if (plain(m[1]) === b.pack && Number(m[2]) > 0) return { product: { ff: 'FF Likes', uid: 'UID Topup', wm: 'Weekly/Monthly', wl: 'Weekly Lite', lu: 'Level Up Pass', in: 'Indonesia Server' }[b.view], pack: b.pack, price: Number(m[2]) };
  }
  return null;
}

function cleanUrl(u) {
  u = String(u == null ? '' : u).trim().slice(0, 300);
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  if (!/^https?:\/\/[^\s<>"']+$/i.test(u)) throw new Error('লিংক ঠিক নেই');
  return u;
}

function sanitizeQuick(list) {
  if (!Array.isArray(list) || list.length !== 3) throw new Error('বাটনের তথ্য ঠিক নেই');
  return list.map(function (q, i) {
    return {
      label: String((q && q.label) || '').trim().slice(0, 30) || DEFAULT_QUICK[i].label,
      url: cleanUrl(q && q.url)
    };
  });
}

function bannerSrc(e) {
  return e.indexOf('default:') === 0 ? '/' + encodeURI(e.slice(8)) : '/uploads/' + e;
}
function bannerList() { return config.banners || DEFAULT_BANNERS; }
function isUploaded(e) { return typeof e === 'string' && e.indexOf('default:') !== 0 && SAFE_FILE.test(e); }

function loadLocal() {
  config = emptyCfg();
  try {
    const j = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    if (typeof j.logo === 'string' && SAFE_FILE.test(j.logo) && fs.existsSync(path.join(UPLOAD_DIR, j.logo))) config.logo = j.logo;
    if (typeof j.ffBanner === 'string' && SAFE_FILE.test(j.ffBanner) && fs.existsSync(path.join(UPLOAD_DIR, j.ffBanner))) config.ffBanner = j.ffBanner;
    if (j.images && typeof j.images === 'object') {
      const im = {};
      IMG_KEYS.forEach(function (k) {
        const n = j.images[k];
        if (k !== 'logo' && k !== 'ffBanner' && typeof n === 'string' && SAFE_FILE.test(n) && fs.existsSync(path.join(UPLOAD_DIR, n))) im[k] = n;
      });
      if (Object.keys(im).length) config.images = im;
    }
    const pr = {};
    if (j.prod && typeof j.prod === 'object') {
      PRODUCTS.forEach(function (p) {
        if (!j.prod[p.key]) return;
        try { const c = sanitizeProd(j.prod[p.key]); if (Object.keys(c).length) pr[p.key] = c; } catch (e) {}
      });
    }
    if (j.ffPackages) { try { pr.ff = Object.assign({}, pr.ff, { packages: sanitizePackages(j.ffPackages) }); } catch (e) {} }
    if (Object.keys(pr).length) config.prod = pr;
    if (j.texts && typeof j.texts === 'object') {
      const tx = {};
      TEXTS.forEach(function (t) { if (typeof j.texts[t.id] === 'string' && j.texts[t.id].trim()) tx[t.id] = j.texts[t.id].trim().slice(0, t.max); });
      if (Object.keys(tx).length) config.texts = tx;
    }
    if (j.banners) {
      const b = sanitizeBanners(j.banners).filter(function (e) { return !isUploaded(e) || fs.existsSync(path.join(UPLOAD_DIR, e)); });
      config.banners = b.length ? b : null;
    }
    if (/^\d{10,15}$/.test(j.wa || '')) config.wa = j.wa;
    if (typeof j.notice === 'string') config.notice = j.notice;
    if (Array.isArray(j.hidden)) config.hidden = j.hidden;
    if (Array.isArray(j.off)) config.off = j.off;
    if (Array.isArray(j.help)) config.help = j.help;
    ['stock', 'offers', 'contact'].forEach(function (k) { if (j[k]) config[k] = j[k]; });
    if (j.slinks && typeof j.slinks === 'object') config.slinks = j.slinks;
    if (j.blinks && typeof j.blinks === 'object') config.blinks = j.blinks;
    if (Array.isArray(j.cats)) { try { config.cats = sanitizeCats(j.cats); } catch (e) {} }
    if (j.quick) config.quick = sanitizeQuick(j.quick);
  } catch (e) {}
  cfgVersion++;
  renderCache = null;
}

function writeLocalConfig(obj) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const tmp = CONFIG_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, CONFIG_FILE);
}

const storage = { mode: USE_GH ? 'github' : 'local', ok: !USE_GH, error: null, repo: GH_REPO, branch: GH_BRANCH };
const shas = {};
let chain = Promise.resolve();
function enqueue(fn) { const run = chain.then(fn); chain = run.catch(function () {}); return run; }

function encPath(p) { return p.split('/').map(encodeURIComponent).join('/'); }
function contentsUrl(p) { return '/repos/' + GH_REPO + '/contents/' + encPath(p); }

async function gh(method, urlPath, body, accept) {
  const headers = {
    'Authorization': 'Bearer ' + GH_TOKEN,
    'Accept': accept || 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'ffx-admin'
  };
  if (body) headers['Content-Type'] = 'application/json';
  try {
    return await fetch(GH_API + urlPath, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
  } catch (e) {
    throw new Error('GitHub এর সাথে যোগাযোগ করা যাচ্ছে না, একটু পরে আবার চেষ্টা করুন');
  }
}

function ghErr(status) {
  if (status === 401) return new Error('GitHub টোকেন (FFX-G) ঠিক নেই বা মেয়াদ শেষ');
  if (status === 403) return new Error('GitHub: অনুমতি নেই বা রেট লিমিট। টোকেনে Contents → Read and write দিন');
  if (status === 404) return new Error('GitHub: repo (' + GH_REPO + ') পাওয়া যায়নি বা টোকেনের এই repo তে অ্যাক্সেস নেই');
  return new Error('GitHub সমস্যা (' + status + ')');
}

async function ensureBranch() {
  const b = await gh('GET', '/repos/' + GH_REPO + '/branches/' + encodeURIComponent(GH_BRANCH));
  if (b.ok) return;
  if (b.status !== 404) throw ghErr(b.status);

  const rp = await gh('GET', '/repos/' + GH_REPO);
  if (!rp.ok) throw ghErr(rp.status);
  const def = (await rp.json()).default_branch;
  const ref = await gh('GET', '/repos/' + GH_REPO + '/git/ref/heads/' + encodeURIComponent(def));
  if (!ref.ok) throw ghErr(ref.status);
  const sha = (await ref.json()).object.sha;
  const mk = await gh('POST', '/repos/' + GH_REPO + '/git/refs', { ref: 'refs/heads/' + GH_BRANCH, sha: sha });
  if (!mk.ok && mk.status !== 422) throw ghErr(mk.status);
}

async function ghPut(p, buf, msg) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const body = { message: msg, content: buf.toString('base64'), branch: GH_BRANCH };
    if (shas[p]) body.sha = shas[p];
    const r = await gh('PUT', contentsUrl(p), body);
    if (r.ok) { shas[p] = (await r.json()).content.sha; return; }
    if (attempt === 0 && (r.status === 409 || r.status === 422)) {
      const g = await gh('GET', contentsUrl(p) + '?ref=' + encodeURIComponent(GH_BRANCH));
      if (g.ok) shas[p] = (await g.json()).sha; else delete shas[p];
      continue;
    }
    throw ghErr(r.status);
  }
  throw new Error('GitHub এ সেভ করা যায়নি, আবার চেষ্টা করুন');
}

async function ghDelete(p, msg) {
  const g = await gh('GET', contentsUrl(p) + '?ref=' + encodeURIComponent(GH_BRANCH));
  if (g.status === 404) return;
  if (!g.ok) throw ghErr(g.status);
  const sha = (await g.json()).sha;
  const r = await gh('DELETE', contentsUrl(p), { message: msg, sha: sha, branch: GH_BRANCH });
  delete shas[p];
  if (!r.ok && r.status !== 404) throw ghErr(r.status);
}

async function ghDownload(p) {
  const r = await gh('GET', contentsUrl(p) + '?ref=' + encodeURIComponent(GH_BRANCH), null, 'application/vnd.github.raw+json');
  if (!r.ok) throw ghErr(r.status);
  return Buffer.from(await r.arrayBuffer());
}

let retryTimer = null;
async function initStorage() {
  loadLocal();
  if (!USE_GH) return;
  if (!GH_REPO) {
    storage.ok = false;
    storage.error = 'repo নাম পাওয়া যায়নি। Render Environment এ FFX-REPO = username/repo দিন';
    return;
  }
  try {
    await ensureBranch();
    const r = await gh('GET', contentsUrl(GH_DIR + '/config.json') + '?ref=' + encodeURIComponent(GH_BRANCH));
    if (r.ok) {
      const j = await r.json();
      shas[GH_DIR + '/config.json'] = j.sha;
      const remote = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8'));
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      const remoteFiles = uploadedFiles(remote);
      for (const n of remoteFiles) {
        if (typeof n === 'string' && SAFE_FILE.test(n) && !fs.existsSync(path.join(UPLOAD_DIR, n))) {
          fs.writeFileSync(path.join(UPLOAD_DIR, n), await ghDownload(GH_DIR + '/uploads/' + n));
        }
      }
      writeLocalConfig(remote);
      loadLocal();
    } else if (r.status === 404) {

      if (Object.keys(config).some(function (k) { return config[k]; })) {
        await enqueue(async function () {
          const localFiles = uploadedFiles(config);
          for (const n of localFiles) {
            await ghPut(GH_DIR + '/uploads/' + n, fs.readFileSync(path.join(UPLOAD_DIR, n)), 'Initial sync');
          }
          await ghPut(GH_DIR + '/config.json', Buffer.from(JSON.stringify(config, null, 2)), 'Initial sync');
        });
      }
    } else {
      throw ghErr(r.status);
    }
    storage.ok = true;
    storage.error = null;
  } catch (e) {
    storage.ok = false;
    storage.error = e.message || 'GitHub সংযোগ হয়নি';
    console.log('GitHub init error:', storage.error);
    if (!retryTimer) {
      retryTimer = setTimeout(function () { retryTimer = null; ready = initStorage(); }, 30000);
      retryTimer.unref();
    }
  }
}

async function commit(next, msg, add, del) {
  if (USE_GH && !storage.ok) throw new Error('GitHub এর সাথে এখনো সংযোগ হয়নি। উপরের "আবার চেষ্টা করুন" চাপুন।');
  if (USE_GH) {
    await enqueue(async function () {
      const done = [];
      try {
        for (const f of add) { await ghPut(GH_DIR + '/uploads/' + f.name, f.buf, msg); done.push(f.name); }
        await ghPut(GH_DIR + '/config.json', Buffer.from(JSON.stringify(next, null, 2)), msg);
      } catch (e) {
        for (const n of done) { try { await ghDelete(GH_DIR + '/uploads/' + n, 'Rollback'); } catch (_) {} }
        throw e;
      }
    });
  }
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  add.forEach(function (f) { fs.writeFileSync(path.join(UPLOAD_DIR, f.name), f.buf); });
  writeLocalConfig(next);
  config = next;
  cfgVersion++;
  renderCache = null;
  del.forEach(function (n) {
    removeUpload(n);
    if (USE_GH) enqueue(function () { return ghDelete(GH_DIR + '/uploads/' + n, 'Remove old image'); }).catch(function () {});
  });
}

let ready = initStorage();

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function packagesHtml(list) {
  return list.map(function (p) {
    return '        <button type="button" class="pk" data-name="' + esc(p.name) + '" data-price="' + esc(p.price) +
      '"><span>' + esc(p.label) + '</span><b>BDT ' + esc(p.price) + '</b></button>';
  }).join('\n');
}

function unesc(s) { return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
function stripTags(s) { return String(s).replace(/<[^>]+>/g, ''); }
function jsStr(s) { return JSON.stringify(String(s)).replace(/</g, '\\u003c'); }
function parseDefaults(html) {
  const out = {};
  PRODUCTS.forEach(function (p) {
    const d = { name: '', title: '', pill: '', packages: [], rules: [] };
    const cm = html.match(new RegExp('data-open="' + p.hash + '"[^>]*>[\\s\\S]*?<p>([\\s\\S]*?)</p>'));
    if (cm) d.name = unesc(stripTags(cm[1])).trim();
    const s = html.indexOf('<main class="wrap" id="' + p.view + '"');
    const e = s < 0 ? -1 : html.indexOf('</main>', s);
    if (s >= 0 && e > s) {
      const seg = html.slice(s, e);
      let m = seg.match(/<h1>([\s\S]*?)<\/h1>/); if (m) d.title = unesc(stripTags(m[1])).trim();
      m = seg.match(/<span class="pv-pill">(?:<svg[\s\S]*?<\/svg>)?([\s\S]*?)<\/span>/); if (m) d.pill = unesc(m[1]).trim();
      const gm = p.grid && seg.match(new RegExp('<div class="pk-grid" id="' + p.grid + '">([\\s\\S]*?)</div>'));
      if (gm) {
        const re = /<button[^>]*class="pk"[^>]*data-name="([^"]*)"[^>]*data-price="([^"]*)"[^>]*>\s*<span>([\s\S]*?)<\/span>/g; let b;
        while ((b = re.exec(gm[1]))) d.packages.push({ label: unesc(b[3]).trim(), name: unesc(b[1]), price: Number(b[2]) });
      }
      const rm = seg.match(/<ul class="rl">([\s\S]*?)<\/ul>/);
      if (rm) { const re = /<li>([\s\S]*?)<\/li>/g; let b; while ((b = re.exec(rm[1]))) d.rules.push(unesc(stripTags(b[1])).trim()); }
    }
    out[p.key] = d;
  });
  return out;
}
let defCache = { mtime: 0, v: null };
function getDefaults() {
  try {
    const f = path.join(ROOT_DIR, 'FFX.html');
    const st = fs.statSync(f);
    if (!defCache.v || defCache.mtime !== st.mtimeMs) defCache = { mtime: st.mtimeMs, v: parseDefaults(fs.readFileSync(f, 'utf8')) };
    return defCache.v;
  } catch (e) { return {}; }
}

function applyProducts(html) {
  const P = config.prod || {};
  PRODUCTS.forEach(function (p) {
    const c = P[p.key];
    if (!c) return;
    if (c.name) html = html.replace(new RegExp('(data-open="' + p.hash + '"[^>]*>[\\s\\S]*?<p>)[\\s\\S]*?(</p>)'), function (m, a, b) { return a + esc(c.name) + b; });
    const s = html.indexOf('<main class="wrap" id="' + p.view + '"');
    const e = s < 0 ? -1 : html.indexOf('</main>', s);
    if (s < 0 || e < 0) return;
    let seg = html.slice(s, e);
    if (c.title) seg = seg.replace(/(<h1>)[\s\S]*?(<\/h1>)/, function (m, a, b) { return a + esc(c.title) + b; });
    if (c.pill) seg = seg.replace(/(<span class="pv-pill">(?:<svg[\s\S]*?<\/svg>)?)[\s\S]*?(<\/span>)/, function (m, a, b) { return a + esc(c.pill) + b; });
    if (c.packages && p.grid) seg = seg.replace(new RegExp('(<div class="pk-grid" id="' + p.grid + '">)[\\s\\S]*?(</div>)'), function (m, a, b) { return a + '\n' + packagesHtml(c.packages) + '\n      ' + b; });
    if (c.rules) seg = seg.replace(/(<ul class="rl">)[\s\S]*?(<\/ul>)/, function (m, a, b) { return a + '\n' + c.rules.map(function (r) { return '        <li>' + esc(r) + '</li>'; }).join('\n') + '\n      ' + b; });
    html = html.slice(0, s) + seg + html.slice(e);
  });
  return html;
}

function applyTexts(html, inj) {
  const T = config.texts || {};
  if (T.siteName) {
    const v = esc(T.siteName);
    html = html.replace(/<title>[\s\S]*?<\/title>/, function () { return '<title>' + v + ' - Free Fire Diamond Top Up BD</title>'; })
      .split('data-site-name>JISAN TOPUP<').join('data-site-name>' + v + '<')
      .split('alt="JISAN TOPUP"').join('alt="' + v + '"')
      .split("(typeof website_name !== 'undefined'").join("(window.__SITE ? window.__SITE : typeof website_name !== 'undefined'");
    inj.push('window.__SITE = ' + jsStr(T.siteName) + ';');
  }
  if (T.pop) {
    html = html.split("(typeof notification_text !== 'undefined'").join("(window.__POP ? window.__POP : typeof notification_text !== 'undefined'");
    inj.push('window.__POP = ' + jsStr(T.pop) + ';');
    html = html.replace(/(<p id="popText">)[\s\S]*?(<\/p>)/, function (m, a, b) { return a + esc(T.pop).split(/\r?\n/).join('<br>') + b; });
  }
  TEXTS.forEach(function (t) {
    if (!T[t.id] || t.id === 'siteName' || t.id === 'pop' || t.id === 'playUrl') return;
    const w = t.wrap || ['>', '<'];
    html = html.split(w[0] + t.def + w[1]).join(w[0] + esc(T[t.id]) + w[1]);
  });
  if (T.hours) html = html.split(TEXTS.filter(function (t) { return t.id === 'hours'; })[0].def).join(esc(T.hours));
  if (T.playUrl) html = html.replace('<a class="play" href="#">', '<a class="play" href="' + esc(T.playUrl) + '" target="_blank" rel="noopener noreferrer">');
  return html;
}

// ব্যানার ও পপআপে চাপলে লিংক খুলবে
function linkClient(map) {
  var x = 0, y = 0;
  addEventListener('pointerdown', function (e) { x = e.clientX; y = e.clientY; }, true);
  addEventListener('pointerup', function (e) {
    if (Math.abs(e.clientX - x) > 8 || Math.abs(e.clientY - y) > 8) return;
    var el = document.elementFromPoint(e.clientX, e.clientY);
    var img = el && el.closest('.slide, .pimg'); img = img && img.querySelector('img');
    if (!img) return;
    var url = map[img.closest('.pimg') ? '__pop' : decodeURIComponent(img.getAttribute('src')).replace(/^\//, '')];
    if (url) window.open(url, '_blank', 'noopener');
  }, true);
}
function linkScript() {
  const links = config.blinks || {}, map = {};
  bannerList().forEach(function (e) { if (links[e]) map[decodeURIComponent(bannerSrc(e)).replace(/^\//, '')] = links[e]; });
  if (links.__pop) map.__pop = links.__pop;
  return '<script>(' + linkClient.toString() + ')(' + JSON.stringify(map).replace(/</g, '\\u003c') + ');</script>';
}

function waClient(url) {
  function link(cls, inner) { var a = document.createElement('a'); a.className = cls; a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.innerHTML = inner; return a; }
  var menu = document.querySelector('#fab .menu');
  if (menu) { [].forEach.call(menu.querySelectorAll('[data-wa]'), function (x) { x.remove(); }); var w = link('', 'WhatsApp<span style="background:#25d366 url(/whatsapp.png) center/cover no-repeat;border-radius:50%;overflow:hidden"></span>'); w.setAttribute('data-wa', ''); menu.insertBefore(w, menu.firstChild); }
  var help = document.querySelectorAll('a.help');
  [].forEach.call(help, function (h) { var a = link('help', '<span class="ti" style="background:none;padding:0;overflow:hidden;border-radius:50%"><img src="/whatsapp.png" alt="" style="width:100%;height:100%;display:block;border-radius:50%;object-fit:cover"></span><span><b>WhatsApp HelpLine</b><p>চ্যাট করতে চাপুন</p></span>'); a.setAttribute('data-wa', ''); var v = h.querySelector('b svg'), go = h.querySelector('.go'); if (v) a.querySelector('b').append(' ', v.cloneNode(true)); if (go) a.appendChild(go.cloneNode(true)); h.parentNode.insertBefore(a, h.nextSibling); });
}

// নতুন কার্ড ডিজাইন ও নোটিস বার
const LOOK_CSS = '<style>.grid .card{background:#fff!important;border:1px solid #c3d4ef!important;border-radius:14px!important;overflow:hidden;box-shadow:0 5px 0 #92add9,0 12px 20px rgba(30,64,175,.10)!important}' +
  '.grid .card .thumb{aspect-ratio:1/1;border-radius:0!important;margin:0!important}.grid .card p{color:#1e293b!important;text-transform:none!important;font-weight:600!important;font-size:13px!important;min-height:58px;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px!important;margin:0!important;line-height:1.35}' +
  '.sec h2,.sec h2 em{background:none!important;-webkit-text-fill-color:currentColor!important;color:#0f172a!important;font-style:normal;font-weight:800}.sec h2 em b{color:#1d4ed8;-webkit-text-fill-color:#1d4ed8}' +
  '#homeView .wrap,main.wrap{padding-left:8px!important;padding-right:8px!important}header .wrap.hd{padding:0 14px!important;height:76px}header .logo{height:58px!important}header .wallet{height:38px!important;padding:0 14px 0 12px!important;font-size:15px!important;gap:6px}header .wallet svg{font-size:17px}header .avatar{width:48px;height:48px}' +
  '.grid{gap:11px!important;padding:0 7px}.sec{margin:28px 7px 16px!important}.sec h2{font-size:23px!important}.grid .card p{font-size:13.5px!important;min-height:64px}' +
  '.hero{margin:8px -2px 0!important;border:0!important;box-shadow:none!important;border-radius:10px!important;background:#fff!important;clip-path:inset(0 round 10px)}.hero .slide{aspect-ratio:2/1;min-height:0;border-radius:10px}#dots{position:static!important;display:flex;justify-content:center;gap:9px;margin:13px 0 6px}#dots i{width:12px!important;height:4px;border-radius:1px;background:#8b93a5!important;box-shadow:none!important}#dots i.on{background:#0f172a!important}' +
  '.grid .card{border-radius:12px!important}.grid .card p{min-height:46px!important;font-weight:500!important;font-size:13px!important;padding:5px 4px!important}.sec h2{font-family:Roboto,Inter,system-ui,sans-serif;letter-spacing:-.6px;text-transform:uppercase}#ntc{box-shadow:0 2px 8px rgba(15,23,42,.06)}#ntc .t{letter-spacing:.6px}' +
  '.quick{grid-template-columns:1fr 1fr!important;gap:10px!important}.quick .q{justify-content:flex-start;gap:12px;padding:12px 14px;border:0;border-radius:10px;background:linear-gradient(100deg,#1250bd,#2563c9)!important;color:#fff!important;box-shadow:0 6px 12px rgba(18,80,189,.25)}.quick .q .ic{width:36px;height:36px;background:#fff!important;color:#1250bd!important;font-size:18px}.quick .q small{display:block!important;font-size:11px;opacity:.75;text-transform:uppercase}.quick .q b{font-size:15px}.quick .q:nth-child(3):last-child{grid-column:1/-1}' +
  '.nav{width:100%!important;max-width:none!important;left:0!important;transform:none!important;-webkit-transform:none!important;bottom:0!important;border-radius:22px 22px 0 0!important;height:calc(72px + env(safe-area-inset-bottom,0px))!important;padding-bottom:env(safe-area-inset-bottom,0px)}.nav a{font-size:12px!important}.nav a svg{font-size:26px!important}' +
  '#ntc{font-size:14px}#ntc .t{font-size:13px;padding:0 11px!important}#ntc .t i{width:8px!important;height:8px!important}main.wrap>#ntc:first-child{margin-top:8px}#homeView{padding-top:0!important}' +
  '#ntc{display:flex;align-items:center;margin:8px 0 0;background:#fff;color:#1e293b;border:1px solid #dbe3f0;border-radius:12px;overflow:hidden;height:36px}#ntc .t{align-self:stretch;display:flex;align-items:center;gap:8px;padding:0 14px;background:#1250bd;color:#fff;font-weight:700}#ntc .t i{width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.3)}' +
  '#ntc .m{flex:1;overflow:hidden;white-space:nowrap}#ntc .m span{display:inline-block;padding-left:100%;animation:ntc linear infinite}@keyframes ntc{to{transform:translateX(-100%)}}#ntc button{margin:0 5px;width:26px;height:26px;flex:none;border:0;border-radius:50%;background:#1250bd;color:#fff;font-size:18px}</style>';
function lookClient(text) {
  [].forEach.call(document.querySelectorAll('.sec h2 em'), function (em) {
    var w = em.textContent.trim().split(/\s+/); if (w.length < 2) return;
    var last = document.createElement('b'); last.textContent = w.pop(); em.textContent = w.join(' ') + ' '; em.appendChild(last);
  });
  var sl = document.getElementById('heroSlider'), dots = document.getElementById('dots');
  if (sl && dots) sl.parentNode.insertBefore(dots, sl.nextSibling);
  if (!text || !sl) return;
  var n = document.createElement('div'); n.id = 'ntc';
  n.innerHTML = '<div class="t"><i></i>NOTICE</div><div class="m"><span></span></div><button type="button" aria-label="Close">×</button>';
  var s = n.querySelector('span'); s.textContent = text; s.style.animationDuration = Math.max(10, text.length / 5) + 's';
  n.querySelector('button').onclick = function () { n.remove(); };
  sl.parentNode.insertBefore(n, sl);
}
const DEFAULT_NOTICE = 'JISAN TOPUP-এ আপনাকে স্বাগতম।';
function noticeText() { return config.notice === undefined ? DEFAULT_NOTICE : config.notice; }

// প্রতিটা জায়গার আলাদা লিংক
const LINK_SLOTS = [["হোম পেজ (ব্যানারের নিচে)", "home_tg", "Telegram বাটন", ".quick a[data-link=\"telegram-channel\"]"], ["হোম পেজ (ব্যানারের নিচে)", "home_grp", "Join Group বাটন", ".quick a[data-link=\"telegram-group\"]"], ["সাপোর্ট বাটন (হেডফোন)", "fab_wa", "WhatsApp", "#fab .menu a[data-wa]"], ["সাপোর্ট বাটন (হেডফোন)", "fab_tg", "Telegram", "#fab .menu a[data-link=\"telegram-channel\"]"], ["সাপোর্ট বাটন (হেডফোন)", "fab_grp", "Join Group", "#fab .menu a[data-link=\"telegram-group\"]"], ["সাপোর্ট বাটন (হেডফোন)", "fab_yt", "YouTube", "#fab .menu a[data-link=\"youtube-channel\"]"], ["Contact Us পেজ", "ct_tg", "Telegram চ্যানেল", "#ctView a.ct-card[data-link=\"telegram-channel\"]"], ["Contact Us পেজ", "ct_grp", "Telegram গ্রুপ", "#ctView a.ct-card[data-link=\"telegram-group\"]"], ["Contact Us পেজ", "ct_yt", "YouTube", "#ctView a.ct-card[data-link=\"youtube-channel\"]"], ["HelpLine কার্ড", "help_tg", "Telegram HelpLine", "a.help[data-link]"], ["HelpLine কার্ড", "help_wa", "WhatsApp HelpLine", "a.help[data-wa]"], ["প্রোডাক্ট পেজের সাহায্য লিংক", "how_ff", "FF Likes", "#ffView a.pv-help"], ["প্রোডাক্ট পেজের সাহায্য লিংক", "how_uid", "UID Topup ও নতুন কার্ড", "#uidView a.pv-help"], ["প্রোডাক্ট পেজের সাহায্য লিংক", "how_wm", "Weekly/Monthly", "#wmView a.pv-help"], ["প্রোডাক্ট পেজের সাহায্য লিংক", "how_wl", "Weekly Lite", "#wlView a.pv-help"], ["প্রোডাক্ট পেজের সাহায্য লিংক", "how_lu", "Level Up Pass", "#luView a.pv-help"], ["প্রোডাক্ট পেজের সাহায্য লিংক", "how_in", "Indonesia Server", "#inView a.pv-help"], ["প্রোডাক্ট পেজের সাহায্য লিংক", "how_uc", "UID Checker", "#ucView a.pv-help"], ["Add Money পেজ", "am_tut", "ভিডিও টিউটোরিয়াল", "a.am-tut"], ["লগইন পেজ", "lg_tg", "Telegram", "a.lg-tg"], ["লগইন পেজ", "lg_help", "সাহায্য লিংক", "a.lg-help"], ["My Account পেজ", "ac_menu", "সাপোর্ট মেনু", "a.ac-mi[data-link]"], ["অন্যান্য", "ac_note", "পেজের নিচের নোটের লিংক", ".notes a[data-link]"]];
LINK_SLOTS.push(['লগইনের আগের মেনু ও অ্যাপ', 'guest_tut', 'Tutorial ভিডিও লিংক', '#gnav a[data-g="tut"]'], ['লগইনের আগের মেনু ও অ্যাপ', 'app_apk', 'APK ডাউনলোড লিংক (খালি রাখলে সরাসরি ইনস্টল)', '#appGet']);
function slotClient(list) {
  function apply() {
    list.forEach(function (x) {
      [].forEach.call(document.querySelectorAll(x[0]), function (a) {
        if (a.getAttribute('href') !== x[1]) { a.setAttribute('href', x[1]); a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        a.onclick = null;
      });
    });
  }
  apply(); setInterval(apply, 1000);
}
function slotScript() {
  const set = config.slinks || {};
  const list = LINK_SLOTS.filter(function (x) { return set[x[1]]; }).map(function (x) { return [x[3], set[x[1]]]; });
  return list.length ? '<script>(' + slotClient.toString() + ')(' + JSON.stringify(list).replace(/</g, '\\u003c') + ');</script>' : '';
}
function slotView() { return LINK_SLOTS.map(function (x) { return { group: x[0], key: x[1], label: x[2], url: (config.slinks || {})[x[1]] || '', on: (config.hidden || []).indexOf(x[1]) === -1 }; }); }

const DEFAULT_HELP = [{ name: 'HelpLine', url: '', img: '' }, { name: 'Customer Helpline', url: '', img: '' }];
function helpCards() { return config.help || DEFAULT_HELP; }
function homeExtraClient(cards) {
  var hero = document.getElementById('heroSlider'); if (!hero) return;
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var box = document.createElement('div');
  box.innerHTML = '<div class="sec"><h2><em>CUSTOMERS <b>SUPPORT</b></em></h2></div><div class="grid">' + cards.map(function (c) {
    return '<a class="card" target="_blank" rel="noopener" href="' + esc(c.url || 'https://t.me/jisantopup') + '"><div class="thumb">' + (c.img ? '<img src="/uploads/' + esc(c.img) + '" alt="" style="width:100%;height:100%;object-fit:cover">' : '<div style="height:100%;display:flex;align-items:center;justify-content:center;font-size:52px">🎧</div>') + '</div><p>' + esc(c.name) + '</p></a>';
  }).join('') + '</div><div id="ro" hidden style="background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:18px;margin:22px 2px 12px;overflow:hidden"><div style="padding:16px;border-bottom:1px solid #e2e8f0"><b style="font-size:20px">Recent Orders</b><br><span style="color:#16a34a;font-weight:700">● Live</span></div><div></div></div>';
  hero.parentNode.appendChild(box);
  function load() {
    fetch('/api/recent', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (list) {
      var ro = box.querySelector('#ro'); ro.hidden = !list.length;
      ro.lastChild.innerHTML = list.map(function (o) {
        var av = 'width:44px;height:44px;border-radius:50%;flex:none;object-fit:cover';
        return '<div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid #eef2f7">' + (/^https:\/\//.test(o.photo) ? '<img referrerpolicy="no-referrer" src="' + esc(o.photo) + '" alt="" style="' + av + '">' : '<span style="' + av + ';display:flex;align-items:center;justify-content:center;background:#4338ca;color:#fff;font-weight:700">' + esc(o.name.charAt(0).toUpperCase()) + '</span>') +
          '<span style="flex:1;min-width:0"><b>' + esc(o.name) + '</b><br><small style="color:#64748b">' + esc(o.pack) + ' - ৳' + Number(o.price) + '</small></span><span style="padding:7px 12px;border-radius:99px;font-size:13px;font-weight:700;' + (o.done ? 'background:#dcfce7;color:#15803d">✓ Done' : 'background:#fef3c7;color:#b45309">Pending') + '</span></div>';
      }).join('');
    }).catch(function () {});
  }
  load(); setInterval(load, 30000);
}

function applySiteConfig(html) {
  html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, function (m) { return '<script>window.JTX=' + JSON.stringify(publicExtra()).replace(/</g, '\\u003c') + ';</script><script src="/extra.js"></script>' + m; });
  html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, function (m) { return '<script>(' + homeExtraClient.toString() + ')(' + JSON.stringify(helpCards()).replace(/</g, '\\u003c') + ');</script>' + m; });
  // অ্যাডমিন যেগুলো বন্ধ রেখেছে সেগুলো দেখাবে না
  const off = LINK_SLOTS.filter(function (x) { return (config.hidden || []).indexOf(x[1]) !== -1; }).map(function (x) { return x[3]; });
  if (off.length) html = html.replace(/<\/head>/, function (m) { return '<style>' + off.join(',') + '{display:none!important}</style>' + m; });
  const slotJs = slotScript();
  if (slotJs) html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, function (m) { return slotJs + m; });
  // হোমের বাটন সারি থেকে YouTube বাদ
  html = html.replace(/<a class="q"[^>]*data-link="youtube-channel"[\s\S]*?<\/a>/, '');
  html = html.replace(/<\/head>/, function (m) { return LOOK_CSS + m; }).replace(/<\/body>(?![\s\S]*<\/body>)/, function (m) { return '<script>(' + lookClient.toString() + ')(' + JSON.stringify(noticeText()).replace(/</g, '\\u003c') + ');</script>' + m; });
  if (config.wa) html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, function (m) { return '<script>(' + waClient.toString() + ')("https://wa.me/' + config.wa + '");</script>' + m; });
  html = html.replace(/<\/body>(?![\s\S]*<\/body>)/, function (m) { return linkScript() + m; });
  const inj = [];

  if (config.banners) {
    const slides = config.banners.map(function (e, i) {
      return '      <div class="slide"><img src="' + esc(bannerSrc(e)) + '" alt="Banner ' + (i + 1) + '" draggable="false" decoding="async"></div>';
    }).join('\n');
    const dots = config.banners.map(function (e, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join('');
    html = html.replace(/(<div class="track" id="track">)[\s\S]*?(<\/div>\s*<div class="dots" id="dots">)[\s\S]*?(<\/div>)/, function (m, a, b, c) {
      return a + '\n' + slides + '\n    ' + b + dots + c;
    });
  }

  if (config.quick) {
    const icons = ['tg', 'grp', 'yt'], keys = ['telegram-channel', 'telegram-group', 'youtube-channel'], small = ['Support', 'Group', 'Channel'];
    const items = config.quick.slice(0, 2).map(function (x, i) {
      return '    <a class="q" href="#" data-link="' + keys[i] + '"><span class="ic"><svg class="f"><use href="#' + icons[i] + '"/></svg></span><span><small>' + small[i] + '</small><b>' + esc(x.label) + '</b></span></a>';
    }).join('\n');
    html = html.replace(/(<div class="quick">)[\s\S]*?(<\/div>)/, function (m, a, b) { return a + '\n' + items + '\n  ' + b; });
    const L = { tgCh: config.quick[0].url, tgGrp: config.quick[1].url, yt: config.quick[2].url };
    if (L.tgCh || L.tgGrp || L.yt) {
      inj.push('window.__LINKS = ' + JSON.stringify(L).replace(/</g, '\\u003c') + ';');
      html = html.split("bindLinks('[data-link=\"telegram-channel\"]', validTgCh);").join("bindLinks('[data-link=\"telegram-channel\"]', (window.__LINKS && window.__LINKS.tgCh) || validTgCh);");
      html = html.split("bindLinks('[data-link=\"telegram-group\"]', validTgGrp);").join("bindLinks('[data-link=\"telegram-group\"]', (window.__LINKS && window.__LINKS.tgGrp) || validTgGrp);");
      html = html.split("bindLinks('[data-link=\"youtube-channel\"]', validYtCh);").join("bindLinks('[data-link=\"youtube-channel\"]', (window.__LINKS && window.__LINKS.yt) || validYtCh);");
    }
  }
  html = applyProducts(html);
  html = html.replace(/<div class="sec"><h2><em>FREE FIRE TOPUP/, function (m) { return catsHtml() + m; });
  // বন্ধ করা আগের ক্যাটাগরি ও কার্ড লুকানো
  html = html.replace('<div class="sec"><h2><em>FREE FIRE TOPUP', '<div class="sec jt-topup"><h2><em>FREE FIRE TOPUP').replace('<div class="sec"><h2><em>UID CHECKER', '<div class="sec jt-checker"><h2><em>UID CHECKER');
  const hide = (config.off || []).map(function (k) {
    if (k === 'cat:#topup' || k === 'cat:#checker') return '.jt-' + k.slice(5) + ',.jt-' + k.slice(5) + '+.grid';
    return /^card:#[a-z-]+$/.test(k) ? '.grid a.card[data-open="' + k.slice(6) + '"]' : '';
  }).filter(Boolean);
  if (hide.length) html = html.replace('</head>', function () { return '<style>' + hide.join(',') + '{display:none!important}</style></head>'; });
  html = applyTexts(html, inj);
  if (inj.length) html = html.replace('window.ACCOUNT_CONFIG = window.ACCOUNT_CONFIG || {};', function (m) { return m + '\n' + inj.join('\n'); });
  return html;
}

function getHomePage(cb) {
  const file = path.join(ROOT_DIR, 'FFX.html');
  fs.stat(file, function (err, st) {
    if (err || !st.isFile()) return cb(null);
    if (renderCache && renderCache.mtime === st.mtimeMs && renderCache.cfgVersion === cfgVersion) return cb(renderCache);
    fs.readFile(file, 'utf8', function (e2, html) {
      if (e2) return cb(null);
      IMG_KEYS.forEach(function (k) {
        const f = imgGet(config, k);
        if (f) html = html.split(IMAGES[k].file).join('/uploads/' + f);
      });
      html = applySiteConfig(html);
      const raw = Buffer.from(html, 'utf8');
      zlib.gzip(raw, function (e3, gz) {
        renderCache = { mtime: st.mtimeMs, cfgVersion: cfgVersion, raw: raw, gz: e3 ? null : gz };
        cb(renderCache);
      });
    });
  });
}

function sendHome(req, res) {
  getHomePage(function (page) {
    if (!page) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    const headers = {
      'Content-Type': MIME_TYPES['.html'],
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*',
      'Vary': 'Accept-Encoding'
    };
    const wantsGzip = page.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (wantsGzip) headers['Content-Encoding'] = 'gzip';
    res.writeHead(200, headers);
    res.end(wantsGzip ? page.gz : page.raw);
  });
}

const SECRET = crypto.createHash('sha256').update('ffx-admin-secret:' + ADMIN_PASSWORD).digest();

function safeEq(a, b) {
  const A = crypto.createHash('sha256').update(String(a)).digest();
  const B = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(A, B);
}
function sign(exp) { return crypto.createHmac('sha256', SECRET).update(String(exp)).digest('hex'); }
function makeToken() { const exp = Date.now() + SESSION_MS; return { token: exp + '.' + sign(exp), expires: exp }; }
function checkToken(t) {
  if (!ADMIN_PASSWORD || typeof t !== 'string') return false;
  const parts = t.split('.');
  if (parts.length !== 2 || !/^\d+$/.test(parts[0])) return false;
  if (Number(parts[0]) < Date.now()) return false;
  return safeEq(parts[1], sign(parts[0]));
}
function isAuthed(req) {
  const h = req.headers['authorization'] || '';
  return checkToken(h.startsWith('Bearer ') ? h.slice(7).trim() : '');
}

const LOCK_MS = 15 * 60 * 1000;
const fails = new Map();
let globalFails = { n: 0, first: Date.now() };
function clientIp(req) {
  return ((req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || 'unknown';
}
function lockedFor(ip) {
  const now = Date.now();
  if (now - globalFails.first > LOCK_MS) globalFails = { n: 0, first: now };
  if (globalFails.n >= 40) return LOCK_MS - (now - globalFails.first);
  const f = fails.get(ip);
  if (!f) return 0;
  if (now - f.first > LOCK_MS) { fails.delete(ip); return 0; }
  return f.n >= 5 ? LOCK_MS - (now - f.first) : 0;
}
function recordFail(ip) {
  const f = fails.get(ip);
  if (!f || Date.now() - f.first > LOCK_MS) fails.set(ip, { n: 1, first: Date.now() });
  else f.n++;
  globalFails.n++;
}
setInterval(function () {
  const now = Date.now();
  fails.forEach(function (v, k) { if (now - v.first > LOCK_MS) fails.delete(k); });
}, 5 * 60 * 1000).unref();

function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit) {
  return new Promise(function (resolve, reject) {
    let size = 0; const chunks = [];
    req.on('data', function (c) {
      size += c.length;
      if (size > limit) { reject(new Error('too_large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', function () { resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}

async function readJson(req, limit) {
  if (req.jtBody !== undefined) return Promise.resolve(req.jtBody);
  const txt = await readBody(req, limit || 64 * 1024);
  try { return JSON.parse(txt || '{}'); } catch (e) { throw new Error('bad_json'); }
}

function currentView() {
  const defs = getDefaults();
  const images = {};
  IMG_KEYS.forEach(function (k) {
    const f = imgGet(config, k);
    images[k] = { src: f ? '/uploads/' + f : null, def: '/' + IMAGES[k].file, custom: !!f };
  });
  const P = config.prod || {}, T = config.texts || {};
  return {
    cats: config.cats || DEFAULT_CATS,
    blinks: config.blinks || {},
    help: helpCards(),
    slots: slotView(),
    notice: noticeText(),
    wa: config.wa || '',
    images: images,
    products: PRODUCTS.map(function (p) {
      const c = P[p.key] || {}, d = defs[p.key] || { name: '', title: '', pill: '', packages: [], rules: [] };
      return {
        key: p.key, img: p.img, hasGrid: !!p.grid, hasRules: d.rules.length > 0 || !!c.rules,
        name: c.name || d.name, title: c.title || d.title, pill: c.pill || d.pill,
        packages: c.packages || d.packages, rules: c.rules || d.rules,
        defaults: d, anyCustom: Object.keys(c).length > 0,
        custom: { packages: !!c.packages, rules: !!c.rules }
      };
    }),
    texts: TEXTS.map(function (t) {
      return { id: t.id, label: t.label, def: t.def, value: T[t.id] || t.def, custom: !!T[t.id], multi: !!t.multi, url: !!t.url, max: t.max };
    }),
    banners: bannerList().map(function (e) { return { id: e, src: bannerSrc(e), isDefault: !isUploaded(e) }; }),
    bannersCustom: !!config.banners,
    off: config.off || [],
    quick: config.quick || DEFAULT_QUICK,
    quickCustom: !!config.quick,
    maxBanners: MAX_BANNERS,
    storage: { mode: storage.mode, ok: storage.ok, error: storage.error, repo: storage.repo, branch: storage.branch },
    persistent: USE_GH || !!process.env.DATA_DIR
  };
}

function detectImage(buf) {
  if (buf.length > 12 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return 'png';
  if (buf.length > 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'jpg';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

function removeUpload(name) {
  if (name && SAFE_FILE.test(name)) fs.unlink(path.join(UPLOAD_DIR, name), function () {});
}

async function handleApi(req, res, pathname) {
  try {
    if (req.method === 'POST' && pathname === '/api/sms') {
      const want = Buffer.from(process.env.SMS_SECRET || ''), got = Buffer.from(String(req.headers['x-sms-secret'] || ''));
      if (want.length < 16 || want.length !== got.length || !require('crypto').timingSafeEqual(want, got)) return sendJson(res, 401, { error: 'unauthorized' });
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > 4096) return sendJson(res, 413, { error: 'too large' }); chunks.push(c); }
      const from = new URL(req.url, 'http://x').searchParams.get('from');
      const raw = Buffer.concat(chunks).toString('utf8');
      // পরীক্ষার নকল TrxID শুধু TEST_SMS=on থাকলে
      if (/(?:TrxID|TxnID)\W*TEST/i.test(raw) && process.env.TEST_SMS !== 'on') return sendJson(res, 403, { error: 'test mode off' });
      try { return sendJson(res, 200, await require('./wallet').sms({ from: from, text: raw })); }
      catch (e) { return sendJson(res, 400, { error: e.message }); }
    }

    if (req.method === 'GET' && pathname === '/api/recent') {
      try { return sendJson(res, 200, await require('./wallet').recent()); } catch (e) { return sendJson(res, 200, []); }
    }

    if (req.method === 'POST' && pathname === '/api/wallet') {
      const body = await readJson(req, 4096);
      const token = String(req.headers.authorization || '').replace(/^Bearer /, '');
      try { return sendJson(res, 200, await require('./wallet').user(body.action, token, body, priceOf)); }
      catch (e) { return sendJson(res, 400, { error: e.message }); }
    }

    if (req.method === 'POST' && pathname === '/api/device') {
      const ip = clientIp(req);
      if (lockedFor(ip) > 0) return sendJson(res, 429, { error: 'অনেকবার ভুল হয়েছে, পরে চেষ্টা করুন' });
      const r = await require('./devices').register(req, res, (await readJson(req, 512)).code);
      if (r) return sendJson(res, 200, r);
      recordFail(ip);
      return sendJson(res, 401, { error: 'কোড ঠিক নেই বা মেয়াদ শেষ' });
    }

    // অনুমতি ছাড়া ফোন থেকে পাসওয়ার্ড দেওয়াই যাবে না
    if (pathname.startsWith('/api/admin/') && !(await require('./devices').ok(req, 'manager'))) return sendJson(res, 404, { error: 'Not found' });

    if (req.method === 'POST' && pathname === '/api/admin/login') {
      if (!ADMIN_PASSWORD) return sendJson(res, 503, { error: 'Render এ FFX-PASS সেট করা নেই। Environment এ FFX-PASS যোগ করে আবার Deploy করুন।' });
      const ip = clientIp(req);
      const wait = lockedFor(ip);
      if (wait > 0) return sendJson(res, 429, { error: 'অনেকবার ভুল হয়েছে। ' + Math.ceil(wait / 60000) + ' মিনিট পরে আবার চেষ্টা করুন।' });
      const body = await readJson(req, 4096);
      if (!body.email && !(await require('./devices').ok(req, 'admin'))) return sendJson(res, 404, { error: 'Not found' });
      if (body.email) {
        const m = await require('./manager').login(body.email, body.password || '', SECRET, SESSION_MS);
        if (m) { fails.delete(ip); return sendJson(res, 200, m); }
        recordFail(ip);
        await new Promise(function (r) { setTimeout(r, 500); });
        return sendJson(res, 401, { error: 'জিমেল বা পাসওয়ার্ড ঠিক নেই' });
      }
      if (typeof body.password === 'string' && safeEq(body.password, ADMIN_PASSWORD)) {
        fails.delete(ip);
        const t = makeToken();
        return sendJson(res, 200, { token: t.token, expires: t.expires });
      }
      recordFail(ip);
      await new Promise(function (r) { setTimeout(r, 500); });
      return sendJson(res, 401, { error: 'পাসওয়ার্ড ঠিক নেই' });
    }

    if (!pathname.startsWith('/api/admin/')) return sendJson(res, 404, { error: 'Not found' });
    let mgr = null;
    if (!isAuthed(req)) {
      const M = require('./manager');
      const raw = String(req.headers.authorization || '').replace(/^Bearer /, '');
      mgr = raw.startsWith('m.') && ADMIN_PASSWORD ? await M.session(raw, SECRET) : null;
      if (!mgr) return sendJson(res, 401, { error: 'লগইন করুন' });
      if (pathname === '/api/admin/me') return sendJson(res, 200, { perms: mgr.perms });
      if (req.method === 'POST') req.jtBody = await readJson(req, pathname === '/api/admin/upload' || pathname === '/api/admin/banner' || pathname === '/api/admin/helpcards' || pathname === '/api/admin/cats' ? 12 * 1024 * 1024 : 128 * 1024);
      if (!(await M.allowed(mgr.perms, pathname, req.jtBody || {}))) return sendJson(res, 403, { error: 'এই অপশনের অনুমতি আপনার নেই' });
    }
    // মালিকের কাজ শুধু মালিকের ফোন থেকে
    if (!mgr && !(await require('./devices').ok(req, 'admin'))) return sendJson(res, 404, { error: 'Not found' });
    if (pathname === '/api/admin/me') return sendJson(res, 200, { perms: null });
    if (req.method === 'POST' && pathname === '/api/admin/devices') {
      return sendJson(res, 200, await require('./devices').manage(req, res, await readJson(req, 2048)));
    }
    if (req.method === 'POST' && pathname === '/api/admin/managers') {
      return sendJson(res, 200, await require('./manager').manage(await readJson(req, 8192)));
    }

    if (req.method === 'GET' && pathname === '/api/admin/config') {
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/packages') {
      const body = await readJson(req, 128 * 1024);
      const cur = Object.assign({}, (config.prod || {}).ff, { packages: body.packages });
      const prod = Object.assign({}, config.prod, { ff: sanitizeProd(cur) });
      await commit(Object.assign({}, config, { prod: prod }), 'Update FF Like packages', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/product') {
      const body = await readJson(req, 128 * 1024);
      const p = PRODUCTS.filter(function (x) { return x.key === body.key; })[0];
      if (!p) return sendJson(res, 400, { error: 'প্রোডাক্ট পাওয়া যায়নি' });
      const patch = (body.patch && typeof body.patch === 'object') ? body.patch : {};
      const cur = Object.assign({}, (config.prod || {})[p.key]);
      ['name', 'title', 'pill', 'packages', 'rules'].forEach(function (f) {
        if (!(f in patch)) return;
        if (patch[f] === null || patch[f] === '') delete cur[f]; else cur[f] = patch[f];
      });
      const clean = sanitizeProd(cur);
      const prod = Object.assign({}, config.prod);
      if (Object.keys(clean).length) prod[p.key] = clean; else delete prod[p.key];
      await commit(Object.assign({}, config, { prod: Object.keys(prod).length ? prod : null }), 'Update product ' + p.key, [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/texts') {
      const body = await readJson(req, 32 * 1024);
      const T = Object.assign({}, config.texts);
      Object.keys(body.texts || {}).forEach(function (id) {
        const t = TEXTS.filter(function (x) { return x.id === id; })[0];
        if (!t) throw new Error('ভুল ফিল্ড');
        let v = String(body.texts[id] == null ? '' : body.texts[id]).trim().slice(0, t.max);
        if (t.url) v = cleanUrl(v);
        if (v) T[id] = v; else delete T[id];
      });
      await commit(Object.assign({}, config, { texts: Object.keys(T).length ? T : null }), 'Update texts', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/upload') {
      const body = await readJson(req, Math.ceil(MAX_UPLOAD_BYTES * 1.4) + 1024);
      if (IMG_KEYS.indexOf(body.kind) === -1) return sendJson(res, 400, { error: 'ভুল ধরন' });
      const kind = IMAGES[body.kind];
      const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
      if (!m) return sendJson(res, 400, { error: 'শুধু PNG, JPG বা WEBP ছবি দিন' });
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > MAX_UPLOAD_BYTES) return sendJson(res, 413, { error: 'ছবি ৩MB এর বেশি বড়' });
      const ext = detectImage(buf);
      if (!ext) return sendJson(res, 400, { error: 'ছবিটা ঠিক নেই' });
      const fname = kind.prefix + '-' + Date.now() + '.' + ext;
      const old = imgGet(config, body.kind);
      const next = Object.assign({}, config);
      imgSet(next, body.kind, fname);
      await commit(next, 'Update ' + kind.prefix, [{ name: fname, buf: buf }], old ? [old] : []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/pay') {
      const body = await readJson(req, 4096);
      const out = await require('./wallet').admin(body);
      return sendJson(res, 200, mgr ? require('./manager').filterPay(mgr.perms, body, out) : out);
    }

    if (req.method === 'POST' && pathname === '/api/admin/notice') {
      const text = String((await readJson(req, 4096)).text || '').trim().slice(0, 300);
      await commit(Object.assign({}, config, { notice: text }), 'Update notice', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/helpcards') {
      const sent = (await readJson(req, 12 * 1024 * 1024)).cards || [], known = catImages(config), add = [];
      const cards = [0, 1].map(function (i) {
        const c = sent[i] || {};
        let url = String(c.url || '').trim(), img = known.indexOf(c.img) !== -1 ? c.img : '';
        if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
        if (url && !/^https?:\/\/[^\s"'<>]{3,300}$/i.test(url)) throw new Error('লিংকটা ঠিক নেই');
        if (c.dataUrl) {
          const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(c.dataUrl));
          const buf = m && Buffer.from(m[2], 'base64');
          const ext = buf && buf.length <= MAX_UPLOAD_BYTES && detectImage(buf);
          if (!ext) throw new Error('ছবিটা ঠিক নেই বা ৩MB এর বেশি');
          img = 'help-' + Date.now() + '-' + i + '.' + ext; add.push({ name: img, buf: buf });
        }
        return { name: String(c.name || '').trim().slice(0, 40) || DEFAULT_HELP[i].name, url: url, img: img };
      });
      const next = Object.assign({}, config, { help: cards }), keep = catImages(next);
      await commit(next, 'Update support cards', add, known.filter(function (n) { return keep.indexOf(n) === -1; }));
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/extra') {
      const b = await readJson(req, 65536), next = {};
      if (Array.isArray(b.stock)) next.stock = b.stock.slice(0, 500).map(String);
      if (b.offers) {
        next.offers = {};
        Object.keys(b.offers).slice(0, 120).forEach((n) => { const t = Math.floor(Number(b.offers[n].target)); if (t > 0) next.offers[n] = { target: t, monthly: !!b.offers[n].monthly }; });
      }
      if (b.contact) {
        const c = b.contact, url = (v) => { let u = String(v || '').trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u; if (u && !/^https?:\/\/[^\s"'<>]{3,300}$/i.test(u)) throw new Error('লিংকটা ঠিক নেই'); return u; };
        const digits = (v) => { let d = String(v || '').replace(/[^\d+]/g, '').slice(0, 16); return d; };
        let wa = digits(c.whatsapp).replace('+', ''); if (/^01\d{9}$/.test(wa)) wa = '88' + wa;
        next.contact = { order: (Array.isArray(c.order) ? c.order : []).map(String).slice(0, 10), phone: digits(c.phone), messenger: url(c.messenger), whatsapp: wa, email: /^[^\s@"'<>]+@[^\s@"'<>]+$/.test(c.email || '') ? c.email : '' };
      }
      if (Object.keys(next).length) await commit(Object.assign({}, config, next), 'Update stock, offers, contact', [], []);
      return sendJson(res, 200, Object.assign({ products: allProducts() }, publicExtra()));
    }

    if (req.method === 'POST' && pathname === '/api/admin/links') {
      const body = await readJson(req, 16384), sent = body.links || {}, slinks = {};
      const hidden = LINK_SLOTS.map(function (x) { return x[1]; }).filter(function (k) { return (body.off || []).indexOf(k) !== -1; });
      LINK_SLOTS.forEach(function (x) {
        let url = String(sent[x[1]] || '').trim();
        if (!url) return;
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        if (!/^https?:\/\/[^\s"'<>]{3,300}$/i.test(url)) throw new Error(x[2] + ': লিংকটা ঠিক নেই');
        slinks[x[1]] = url;
      });
      await commit(Object.assign({}, config, { slinks: slinks, hidden: hidden }), 'Update page links', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/support') {
      let wa = String((await readJson(req, 4096)).whatsapp || '').replace(/\D/g, '');
      if (/^01\d{9}$/.test(wa)) wa = '88' + wa;
      if (wa && !/^\d{10,15}$/.test(wa)) throw new Error('সঠিক WhatsApp নম্বর দিন');
      await commit(Object.assign({}, config, { wa: wa }), 'Update WhatsApp number', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/blink') {
      const body = await readJson(req, 4096);
      const id = String(body.id || '');
      if (id !== '__pop' && bannerList().indexOf(id) === -1) throw new Error('ব্যানারটা পাওয়া যায়নি');
      let url = String(body.url || '').trim();
      if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
      if (url && !/^https?:\/\/[^\s"'<>]{3,300}$/i.test(url)) throw new Error('লিংকটা ঠিক নেই');
      const blinks = Object.assign({}, config.blinks);
      if (url) blinks[id] = url; else delete blinks[id];
      await commit(Object.assign({}, config, { blinks: blinks }), 'Update banner link', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/cats') {
      const body = await readJson(req, 12 * 1024 * 1024);
      const cats = sanitizeCats(body.cats), add = [], known = catImages(config);
      cats.forEach(function (c, ci) {
        c.items.forEach(function (it, ii) {
          if (known.indexOf(it.img) === -1) it.img = '';
          const data = ((body.cats[ci].items || [])[ii] || {}).dataUrl;
          if (!data) return;
          const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(data));
          const buf = m && Buffer.from(m[2], 'base64');
          const ext = buf && buf.length <= MAX_UPLOAD_BYTES && detectImage(buf);
          if (!ext) throw new Error('ছবিটা ঠিক নেই বা ৩MB এর বেশি');
          it.img = 'cat-' + Date.now() + '-' + ci + '-' + ii + '.' + ext;
          add.push({ name: it.img, buf: buf });
        });
      });
      const next = Object.assign({}, config, { cats: cats }), keep = catImages(next);
      await commit(next, 'Update categories', add, known.filter(function (n) { return keep.indexOf(n) === -1; }));
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/off') {
      const body = await readJson(req, 16 * 1024);
      const off = (Array.isArray(body.off) ? body.off : []).filter(function (k) { return typeof k === 'string' && /^(cat|card):.{1,120}$/.test(k); }).slice(0, 200);
      await commit(Object.assign({}, config, { off: off }), 'Update visibility', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/quick') {
      const body = await readJson(req, 8 * 1024);
      const next = Object.assign({}, config, { quick: sanitizeQuick(body.items) });
      await commit(next, 'Update quick buttons', [], []);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/banner') {
      const body = await readJson(req, Math.ceil(MAX_UPLOAD_BYTES * 1.4) + 1024);
      const act = body.action;
      const list = bannerList().slice();
      const add = [], del = [];
      const idx = Number(body.index);
      const readImg = function () {
        const m = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl || ''));
        if (!m) throw new Error('শুধু PNG, JPG বা WEBP ছবি দিন');
        const buf = Buffer.from(m[2], 'base64');
        if (buf.length > MAX_UPLOAD_BYTES) throw new Error('ছবি ৩MB এর বেশি বড়');
        const ext = detectImage(buf);
        if (!ext) throw new Error('ছবিটা ঠিক নেই');
        return { name: 'banner-' + Date.now() + '-' + Math.floor(Math.random() * 10000) + '.' + ext, buf: buf };
      };
      const okIdx = function (i) { return Number.isInteger(i) && i >= 0 && i < list.length; };
      if (act === 'add') {
        if (list.length >= MAX_BANNERS) throw new Error('সর্বোচ্চ ' + MAX_BANNERS + 'টি ব্যানার রাখা যাবে');
        const f = readImg(); add.push(f); list.push(f.name);
      } else if (act === 'replace') {
        if (!okIdx(idx)) throw new Error('ব্যানার পাওয়া যায়নি');
        const f = readImg(); add.push(f);
        const old = list[idx]; list[idx] = f.name;
        if (isUploaded(old)) del.push(old);
      } else if (act === 'delete') {
        if (list.length <= 1) throw new Error('কমপক্ষে ১টি ব্যানার রাখতে হবে');
        if (!okIdx(idx)) throw new Error('ব্যানার পাওয়া যায়নি');
        const old = list.splice(idx, 1)[0];
        if (isUploaded(old)) del.push(old);
      } else if (act === 'move') {
        const to = idx + (body.dir === 'up' ? -1 : 1);
        if (!okIdx(idx) || to < 0 || to >= list.length) throw new Error('সরানো যাচ্ছে না');
        const t = list[idx]; list[idx] = list[to]; list[to] = t;
      } else {
        throw new Error('ভুল কাজ');
      }
      const next = Object.assign({}, config, { banners: list });
      await commit(next, 'Update banners', add, del);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/reset') {
      const body = await readJson(req, 4096);
      const next = Object.assign({}, config);
      let del = [];
      if (body.kind === 'packages' || body.kind === 'product') {
        const key = body.kind === 'packages' ? 'ff' : body.key;
        const prod = Object.assign({}, config.prod);
        if (body.kind === 'packages') { const c = Object.assign({}, prod.ff); delete c.packages; if (Object.keys(c).length) prod.ff = c; else delete prod.ff; }
        else delete prod[key];
        next.prod = Object.keys(prod).length ? prod : null;
      } else if (body.kind === 'text') {
        const T = Object.assign({}, config.texts); delete T[body.id];
        next.texts = Object.keys(T).length ? T : null;
      } else if (body.kind === 'quick') {
        next.quick = null;
      } else if (body.kind === 'banners') {
        del = (config.banners || []).filter(isUploaded);
        next.banners = null;
      } else {
        if (IMG_KEYS.indexOf(body.kind) === -1) return sendJson(res, 400, { error: 'ভুল ধরন' });
        const old = imgGet(config, body.kind);
        if (old) del = [old];
        imgSet(next, body.kind, null);
      }
      await commit(next, 'Reset ' + String(body.kind), [], del);
      return sendJson(res, 200, currentView());
    }

    if (req.method === 'POST' && pathname === '/api/admin/resync') {
      ready = initStorage();
      await ready;
      return sendJson(res, 200, currentView());
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (e) {
    if (e && e.message === 'too_large') return sendJson(res, 413, { error: 'ডাটা অনেক বড়' });
    if (e && e.message === 'bad_json') return sendJson(res, 400, { error: 'ভুল ডাটা' });
    return sendJson(res, 400, { error: (e && e.message) || 'কিছু একটা সমস্যা হয়েছে' });
  }
}

const server = http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200); return res.end('OK'); }
  ready.then(function () { handle(req, res); }).catch(function () {
    try { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('500 Internal Server Error'); } catch (e) {}
  });
});

function handle(req, res) {
  let pathname;
  try {
    pathname = decodeURI(req.url.split('?')[0]);
  } catch (e) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('400 Bad Request');
  }

  if (pathname.startsWith('/api/')) {
    return handleApi(req, res, pathname);
  }

  if (pathname === '/admin' || pathname === '/admin/' || pathname === '/manager' || pathname === '/manager/') {
    const f = path.join(ROOT_DIR, 'admin.html');
    const need = pathname.startsWith('/admin') ? 'admin' : 'manager';
    // অনুমতি ছাড়া ফোন সোজা হোম পেজে যাবে
    const home = function () { res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' }); res.end(); };
    return void require('./devices').ok(req, need, res).then(function (yes) { if (!yes) return home(); fs.readFile(f, function (err, data) {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('admin.html পাওয়া যায়নি');
      }
      res.writeHead(200, {
        'Content-Type': MIME_TYPES['.html'],
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer'
      });
      res.end(data);
    }); }).catch(home);
  }

  if (pathname === '/device') {
    res.writeHead(200, { 'Content-Type': MIME_TYPES['.html'], 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY' });
    return res.end(require('./devices').PAGE);
  }

  if (pathname.startsWith('/uploads/')) {
    const name = pathname.slice('/uploads/'.length);
    if (!SAFE_FILE.test(name)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }
    return serveFile(path.join(UPLOAD_DIR, name), res, 'public, max-age=31536000, immutable');
  }

  if (pathname === '/' || pathname === '' || pathname === '/index.html' || pathname === '/FFX.html') {
    return sendHome(req, res);
  }

  const filePath = path.normalize(path.join(ROOT_DIR, pathname));
  const rel = path.relative(ROOT_DIR, filePath);
  const base = path.basename(filePath).toLowerCase();
  const insideData = filePath === DATA_DIR || filePath.startsWith(DATA_DIR + path.sep);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('403 Forbidden');
  }
  if (insideData || BLOCKED_NAMES.has(base) || base.startsWith('.') || rel.split(path.sep).some(function (p) { return p === 'node_modules' || p.startsWith('.'); })) {
    return sendHome(req, res);
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {

      return sendHome(req, res);
    }
    serveFile(filePath, res, /\.(js|html)$/i.test(filePath) ? 'no-cache' : 'public, max-age=3600');
  });
}

function serveFile(filePath, res, cache) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  const stream = fs.createReadStream(filePath);
  stream.on('open', () => {
    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', cache || 'public, max-age=3600');
    stream.pipe(res);
  });
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
    } else {
      res.end();
    }
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
  if (!ADMIN_PASSWORD) console.log('⚠️  FFX-PASS সেট করা নেই — /admin লগইন বন্ধ থাকবে');
  console.log(USE_GH ? 'Storage: GitHub (' + (GH_REPO || '?') + ' @ ' + GH_BRANCH + ')' : 'Storage: লোকাল (FFX-G সেট করা নেই)');
});
