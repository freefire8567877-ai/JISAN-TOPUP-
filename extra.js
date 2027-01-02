(function () {
  var X = window.JTX || { out: [], offers: {}, contact: {} };
  var css = document.createElement('style');
  css.textContent = '.pk.jt-locked{position:relative;pointer-events:none}.pk.jt-locked:before{content:"🔒";position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;font-size:26px;border-radius:inherit;background:rgba(226,232,240,.78)}' +
    '.pk.jt-out{position:relative;pointer-events:none;opacity:.65}.pk.jt-out:after{content:"Out of stock";position:absolute;top:-6px;right:6px;background:#6b8fd0;color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:99px}' +
    '.quick{gap:10px!important}.quick .q{padding:6px 12px!important;gap:9px!important;border-radius:9px!important}.quick .q .ic{width:28px!important;height:28px!important;font-size:14px!important}.quick .q b{font-size:13px!important;white-space:nowrap}.quick .q small{font-size:9.5px!important}' +
    '#ro{position:relative;border:2px solid transparent!important;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(110deg,#1250bd,#38bdf8,#8b5cf6,#1250bd) border-box!important;background-size:100% 100%,300% 100%!important;animation:jt-line 5s linear infinite}' +
    '#ro>div:first-child span{animation:jt-blink 1.2s ease-in-out infinite;display:inline-block}' +
    '#ro>div:last-child>div{animation:jt-in .6s ease both}#ro>div:last-child>div:nth-child(2){animation-delay:.12s}#ro>div:last-child>div:nth-child(3){animation-delay:.24s}#ro>div:last-child>div:nth-child(4){animation-delay:.36s}#ro>div:last-child>div:nth-child(5){animation-delay:.48s}' +
    '#ro>div:last-child>div>:first-child{animation:jt-ring 1.8s ease-out infinite}#ro>div:last-child>div>:last-child{animation:jt-pop 2.4s ease-in-out infinite}' +
    '.jt-sup{display:flex!important;justify-content:center;align-items:center;gap:10px;margin-top:10px;padding:16px!important;border-radius:14px!important;background:linear-gradient(110deg,#1250bd,#2f86ff,#38bdf8,#1250bd)!important;background-size:300% 100%!important;color:#fff!important;font-size:18px!important;font-weight:800!important;animation:jt-flow 3s linear infinite,jt-pop 1.8s ease-in-out infinite}' +
    '@keyframes jt-line{to{background-position:0 0,300% 0}}@keyframes jt-blink{50%{opacity:.35}}@keyframes jt-in{from{opacity:0;transform:translateY(18px)}}@keyframes jt-ring{0%{box-shadow:0 0 0 0 rgba(47,134,255,.55)}100%{box-shadow:0 0 0 11px rgba(47,134,255,0)}}@keyframes jt-pop{50%{transform:scale(1.04)}}@keyframes jt-flow{to{background-position:300% 0}}@media (prefers-reduced-motion:reduce){#ro,#ro *,.jt-sup{animation:none!important}}';
  document.head.appendChild(css);
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  // Join Group → Telegram Channel
  var grp = document.querySelector('.quick a[data-link="telegram-group"]');
  if (grp) { grp.querySelector('small').textContent = 'Channel'; grp.querySelector('b').textContent = 'Telegram Channel'; }

  // স্টকে না থাকা প্যাকেজ
  function stock() {
    [].forEach.call(document.querySelectorAll('.pk'), function (b) {
      var m = b.closest('main'); if (!m || !m.id) return;
      var card = m.dataset.card, label = card ? (b.querySelector('span') || {}).textContent : b.dataset.name;
      var out = X.out.indexOf((card ? 'custom|' + card : m.id.replace('View', '')) + '|' + label) !== -1;
      if (b.classList.contains('jt-out') !== out) b.classList.toggle('jt-out', out);
      var lock = !!card && m.dataset.locked === '1';
      if (b.classList.contains('jt-locked') !== lock) b.classList.toggle('jt-locked', lock);
      if ((out || lock) && b.classList.contains('on')) b.classList.remove('on');
    });
  }

  // বিশেষ অফারের লক প্যানেল
  function offer() {
    var m = document.querySelector('main[data-card]'); if (!m) return;
    var name = m.dataset.card, o = X.offers[name]; if (!o) return;
    var u = window.firebase && firebase.apps && firebase.apps.length && firebase.auth().currentUser;
    var inn = document.documentElement.classList.contains('jt-in');
    // ফোনে সেভ করা হিসাব থেকে সাথে সাথে লক বা আনলক
    var d = (u || inn) && window.jtCache ? window.jtCache(u ? u.uid : '') : (u || inn ? null : { deposited: 0 });
    var p = m.querySelector('.jt-lock');
    if (!p) {
      p = document.createElement('div'); p.className = 'jt-lock';
      p.style.cssText = 'background:#fff;color:#1f2937;border:1px solid #1250bd;border-radius:18px;overflow:hidden;margin:0 0 14px';
      var hero = m.querySelector('.pv-hero'); hero.parentNode.insertBefore(p, hero.nextSibling);
    }
    // পেজ খোলার সময় একবার নতুন হিসাব আনা (লগইন লোড হওয়া পর্যন্ত অপেক্ষা)
    if (u && !p.dataset.asked) {
      p.dataset.asked = '1';
      u.getIdToken().then(function (t) { return fetch('/api/wallet', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: '{}' }); })
        .then(function (r) { return r.json(); }).then(function (j) { if (j.deposited !== undefined) { p.fresh = j; offer(); stock(); } }).catch(function () {});
    }
    d = p.fresh || d;
    // হিসাব জানার আগে লক বা আনলক কোনোটাই দেখাবে না
    if (!d || d.deposited === undefined) {
      m.dataset.locked = '';
      if (p.dataset.state !== 'wait') { p.dataset.state = 'wait'; p.innerHTML = '<div style="padding:18px;text-align:center;font-weight:700;color:#1250bd">অফার যাচাই হচ্ছে...</div>'; }
      return;
    }
    var ym = function (t) { return new Date(t + 6 * 36e5).toISOString().slice(0, 7); };
    var used = !!o.monthly && (d.orderList || []).some(function (x) { return x.product === name && x.status !== 'cancelled' && ym(x.at) === ym(Date.now()); });
    var spent = d.deposited || 0, state = spent + '|' + used;
    m.dataset.locked = spent >= o.target && !used ? '' : '1';
    if (p.dataset.state === state) return;
    p.dataset.state = state; draw(spent, used);
    function draw(spent, used) {
      var pct = Math.min(100, Math.floor(spent / o.target * 100)), open = spent >= o.target && !used;
      var box = function (t, v, c) { return '<div style="flex:1;border:1px solid #fde2d0;border-radius:12px;padding:12px"><small style="color:#d97706">' + t + '</small><br><b style="font-size:21px;color:' + c + '">৳' + v + '</b></div>'; };
      p.innerHTML = '<div style="background:#1250bd;color:#fff;padding:13px;font-weight:700;text-align:center">' + (open ? '🔓 অফারটি আপনার জন্য আনলক হয়েছে' : used ? '✓ এই মাসের অফার নেওয়া হয়েছে' : '🔒 এই প্রোডাক্টটি শুধু বিশেষ ইউজারদের জন্য') + '</div><div style="padding:14px"><div style="margin-bottom:10px">মোট <b style="color:#ea580c">৳' + o.target + '</b> বা তার বেশি ডিপোজিট করলে আনলক হবে' + (o.monthly ? '। মাসে একবার নেওয়া যাবে।' : '।') + '</div><div style="display:flex;gap:10px">' + box('আপনার মোট ডিপোজিট', spent, '#16a34a') + box('আনলক টার্গেট', o.target, '#ea580c') + '</div><div style="display:flex;justify-content:space-between;margin:12px 0 6px;font-weight:700;color:#b45309"><span>অগ্রগতি</span><span>' + pct + '%</span></div><div style="height:12px;border-radius:99px;background:#fef3c7"><div style="height:100%;width:' + pct + '%;border-radius:99px;background:#1250bd;transition:width .8s"></div></div>' + (spent < o.target ? '<div style="margin-top:12px;padding:10px;border-radius:10px;background:#fff7ed">আরও <b style="color:#ea580c">' + (o.target - spent) + ' টাকা</b> ডিপোজিট করলেই আনলক হবে!</div>' : '') + '</div>';
    }
  }
  // কার্ডে চাপ দিলে সাথে সাথে ঠিক অবস্থা
  document.addEventListener('click', function () { setTimeout(function () { offer(); stock(); }, 0); });
  setInterval(function () { stock(); offer(); }, 400);

  // Contact Us পেজ: নতুন অপশনগুলো আগের কার্ডের ডিজাইনেই, আর অ্যাডমিনের সাজানো ক্রমে
  var ct = document.getElementById('ctView'), c = X.contact || {}, first = ct && ct.querySelector('.ct-card');
  if (first) {
    var svg = function (d) { return '<svg viewBox="0 0 24 24" style="width:26px;height:26px;fill:#fff"><path d="' + d + '"/></svg>'; };
    var rows = [['call', c.phone, 'tel:' + c.phone, '#0ea5e9', '#0369a1', svg('M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2 5.6 1.4V21C10.6 21 3 13.4 3 3h4.4l1.4 5.6z'), 'Phone Call', 'সরাসরি কথা বলতে চাপুন'],
      ['messenger', c.messenger, c.messenger, '#a855f7', '#d946ef', svg('M12 2C6.4 2 2 6.1 2 11.300c0 3 1.500 5.600 3.800 7.300V22l3.400-1.900c.9.25 1.850.4 2.800.4 5.600 0 10-4.100 10-9.200S17.600 2 12 2zm1 12.400-2.500-2.700-4.900 2.700 5.400-5.700 2.600 2.700 4.800-2.700z'), 'Messenger', 'মেসেঞ্জারে লাইভ চ্যাট'],
      ['whatsapp', c.whatsapp, 'https://wa.me/' + c.whatsapp, '#25d366', '#128c4a', '<img src="/whatsapp.png" alt="" style="width:100%;height:100%;border-radius:inherit">', 'WhatsApp', 'হোয়াটসঅ্যাপে লাইভ চ্যাট'],
      ['email', c.email, 'mailto:' + c.email, '#f59e0b', '#d97706', svg('M3 5h18v14H3zm1.500 2L12 13l7.500-6z'), 'Email Support', 'সাপোর্টে ইমেইল করুন']];
    rows.forEach(function (r) {
      if (!r[1]) return;
      var a = first.cloneNode(true); a.removeAttribute('data-link'); a.setAttribute('data-ck', r[0]); a.href = r[2]; a.target = '_blank'; a.rel = 'noopener'; a.onclick = null; a.style.cssText = '--c1:' + r[3] + ';--c2:' + r[4];
      a.querySelector('.ct-ic').innerHTML = r[5]; a.querySelector('.ct-tx b').textContent = r[6]; a.querySelector('.ct-tx small').textContent = r[7];
      first.parentNode.appendChild(a);
    });
    var key = function (a) { return a.getAttribute('data-ck') || a.getAttribute('data-link'); }, order = c.order || [];
    [].slice.call(ct.querySelectorAll('.ct-card')).sort(function (a, b) { var x = order.indexOf(key(a)), y = order.indexOf(key(b)); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }).forEach(function (a) { a.parentNode.appendChild(a); });
  }

  // প্রোফাইল মেনুতে Log Out-এর নিচে বড় Support বাটন: হেডফোন মেনুটাই খোলে
  var fab = document.getElementById('fab');
  // হেডফোন বাটনে শুধু WhatsApp, Telegram, Join Group
  var fcss = document.createElement('style');
  fcss.textContent = '#fab .menu>a:not([data-wa]):not([data-link="telegram-channel"]):not([data-link="telegram-group"]){display:none!important}' +
    '#jtSupport{position:fixed;inset:0;z-index:6000;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center}#jtSupport>div{background:#fff;color:#0f172a;width:100%;max-width:440px;max-height:85vh;overflow:auto;border-radius:22px 22px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px))}' +
    '#jtSupport a{display:flex;align-items:center;gap:14px;padding:14px;margin-top:10px;border:1px solid #e2e8f0;border-radius:16px;font-weight:700;color:#0f172a;text-decoration:none}#jtSupport i{width:42px;height:42px;border-radius:12px;display:grid;place-items:center;font-style:normal;font-size:20px;color:#fff}';
  document.head.appendChild(fcss);
  // Contact অপশনে দেওয়া নম্বর থাকলেও হেডফোন বাটনে WhatsApp দেখাবে
  var menu = fab && fab.querySelector('.menu'), num = (X.contact || {}).whatsapp;
  if (menu && num && !menu.querySelector('[data-wa]')) {
    var w = document.createElement('a'); w.href = 'https://wa.me/' + num; w.target = '_blank'; w.rel = 'noopener'; w.setAttribute('data-wa', ''); w.textContent = 'WhatsApp';
    var ws = document.createElement('span'); ws.style.cssText = 'background:#25d366 url(/whatsapp.png) center/cover no-repeat;border-radius:50%'; w.appendChild(ws); menu.insertBefore(w, menu.firstChild);
  }
  function support() {
    if (document.getElementById('jtSupport')) return;
    var c = X.contact || {}, href = function (s) { var a = document.querySelector(s), h = a && a.getAttribute('href'); return h && h !== '#' ? h : ''; };
    var list = [['WhatsApp', href('#fab [data-wa]') || (c.whatsapp ? 'https://wa.me/' + c.whatsapp : ''), '#25d366', '💬'],
      ['Telegram Channel', href('#fab [data-link="telegram-channel"]'), '#1e88e5', '✈️'], ['Telegram Group', href('#fab [data-link="telegram-group"]'), '#0ea5e9', '👥'],
      ['YouTube', href('#fab [data-link="youtube-channel"]'), '#e53935', '▶'], ['Phone Call', c.phone ? 'tel:' + c.phone : '', '#0369a1', '📞'],
      ['Messenger', c.messenger || '', '#a855f7', '💭'], ['Email', c.email ? 'mailto:' + c.email : '', '#f59e0b', '✉️']];
    var o = document.createElement('div'); o.id = 'jtSupport';
    o.innerHTML = '<div><b style="font-size:19px">🎧 Support</b>' + list.filter(function (r) { return r[1]; }).map(function (r) {
      return '<a href="' + esc(r[1]) + '" target="_blank" rel="noopener"><i style="background:' + r[2] + '">' + r[3] + '</i>' + r[0] + '</a>'; }).join('') + '</div>';
    o.onclick = function (e) { if (e.target === o || e.target.closest('a')) o.remove(); };
    document.body.appendChild(o);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.jt-sup,.acc-sup')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var dr = document.querySelector('.pf-dr'); if (dr) dr.remove();
    var x = document.getElementById('accClose'); if (e.target.closest('.acc-sup') && x) x.click();
    support();
  }, true);
  setInterval(function () {
    var dr = document.querySelector('.pf-dr>div'); if (!dr || dr.querySelector('.jt-sup')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'jt-sup'; b.textContent = '🎧 Support';
    dr.appendChild(b);
  }, 200);

  // Gmail দিয়ে লগইনের পর "Please wait..."
  var was, wt = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(wt);
    firebase.auth().onAuthStateChanged(function (u) {
      if (u && was === null && !document.getElementById('jt-wait')) {
        var w = document.createElement('div'); w.id = 'jt-wait'; w.textContent = 'Please wait...';
        w.style.cssText = 'position:fixed;left:0;right:0;top:76px;bottom:0;z-index:2500;background:#f4f7fd;color:#0f172a;text-align:center;padding-top:28px;font-size:20px';
        document.body.appendChild(w); setTimeout(function () { w.remove(); }, 1200);
      }
      was = u;
    });
  }, 100);

  // Home চাপলে যেকোনো জায়গা থেকে সরাসরি হোমের উপরে
  addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.nav a');
    if (!a || !(a.dataset.g === 'home' || /^\s*(home|হোম)\s*$/i.test(a.textContent))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    [].forEach.call(document.querySelectorAll('body>div'), function (d) { if (d.querySelector('main[data-card]') || d.classList.contains('pf-dr')) d.remove(); });
    if (location.hash) location.hash = '';
    [0, 120].forEach(function (ms) { setTimeout(function () { window.scrollTo(0, 0); }, ms); });
  }, true);
})();
