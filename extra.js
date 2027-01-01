(function () {
  var X = window.JTX || { out: [], offers: {}, contact: {} };
  var css = document.createElement('style');
  css.textContent = '.pk.jt-out{position:relative;pointer-events:none;opacity:.65}.pk.jt-out:after{content:"Out of stock";position:absolute;top:-6px;right:6px;background:#6b8fd0;color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:99px}' +
    '.quick{gap:10px!important}.quick .q{padding:6px 12px!important;gap:9px!important;border-radius:9px!important}.quick .q .ic{width:28px!important;height:28px!important;font-size:14px!important}.quick .q b{font-size:13px!important;white-space:nowrap}.quick .q small{font-size:9.5px!important}' +
    '#ro{position:relative;border:2px solid transparent!important;background:linear-gradient(#fff,#fff) padding-box,linear-gradient(110deg,#1250bd,#38bdf8,#8b5cf6,#1250bd) border-box!important;background-size:100% 100%,300% 100%!important;animation:jt-line 5s linear infinite}' +
    '#ro>div:first-child{position:relative;overflow:hidden}#ro>div:first-child:after{content:"";position:absolute;left:-40%;bottom:0;width:40%;height:3px;border-radius:3px;background:linear-gradient(90deg,transparent,#1250bd,#38bdf8,transparent);animation:jt-run 2.2s linear infinite}#ro>div:first-child span{animation:jt-blink 1.2s ease-in-out infinite;display:inline-block}' +
    '#ro>div:last-child>div{position:relative;overflow:hidden;animation:jt-in .6s ease both}#ro>div:last-child>div:nth-child(2){animation-delay:.12s}#ro>div:last-child>div:nth-child(3){animation-delay:.24s}#ro>div:last-child>div:nth-child(4){animation-delay:.36s}#ro>div:last-child>div:nth-child(5){animation-delay:.48s}#ro>div:last-child>div:after{content:"";position:absolute;top:0;bottom:0;left:-30%;width:22%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(56,189,248,.16),transparent);animation:jt-run 3.5s ease-in-out infinite}' +
    '@keyframes jt-line{to{background-position:0 0,300% 0}}@keyframes jt-run{to{left:130%}}@keyframes jt-blink{50%{opacity:.35}}@keyframes jt-in{from{opacity:0;transform:translateX(30px)}}@media (prefers-reduced-motion:reduce){#ro,#ro *,#ro *:after{animation:none!important}}';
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
      if (out && b.classList.contains('on')) b.classList.remove('on');
    });
  }

  // বিশেষ অফারের লক প্যানেল
  function offer() {
    var m = document.querySelector('main[data-card]'); if (!m || m.querySelector('.jt-lock')) return;
    var name = m.dataset.card, o = X.offers[name]; if (!o) return;
    var p = document.createElement('div'); p.className = 'jt-lock';
    p.style.cssText = 'background:#fff;color:#1f2937;border:1px solid #1250bd;border-radius:18px;overflow:hidden;margin:0 0 14px';
    var hero = m.querySelector('.pv-hero'); hero.parentNode.insertBefore(p, hero.nextSibling);
    function draw(spent, used) {
      var pct = Math.min(100, Math.floor(spent / o.target * 100)), open = spent >= o.target && !used;
      var box = function (t, v, c) { return '<div style="flex:1;border:1px solid #fde2d0;border-radius:12px;padding:12px"><small style="color:#d97706">' + t + '</small><br><b style="font-size:21px;color:' + c + '">৳' + v + '</b></div>'; };
      p.innerHTML = '<div style="background:#1250bd;color:#fff;padding:13px;font-weight:700;text-align:center">' + (open ? '🔓 অফারটি আপনার জন্য আনলক হয়েছে' : used ? '✓ এই মাসের অফার নেওয়া হয়েছে' : '🔒 এই প্রোডাক্টটি শুধু বিশেষ ইউজারদের জন্য') + '</div><div style="padding:14px"><div style="margin-bottom:10px">মোট <b style="color:#ea580c">৳' + o.target + '</b> বা তার বেশি টপ আপ করলে আনলক হবে' + (o.monthly ? '। মাসে একবার নেওয়া যাবে।' : '।') + '</div><div style="display:flex;gap:10px">' + box('আপনার মোট খরচ', spent, '#16a34a') + box('আনলক টার্গেট', o.target, '#ea580c') + '</div><div style="display:flex;justify-content:space-between;margin:12px 0 6px;font-weight:700;color:#b45309"><span>অগ্রগতি</span><span>' + pct + '%</span></div><div style="height:12px;border-radius:99px;background:#fef3c7"><div style="height:100%;width:' + pct + '%;border-radius:99px;background:#1250bd;transition:width .8s"></div></div>' + (spent < o.target ? '<div style="margin-top:12px;padding:10px;border-radius:10px;background:#fff7ed">আরও <b style="color:#ea580c">' + (o.target - spent) + ' টাকার</b> টপ আপ করলেই আনলক হবে!</div>' : '') + '</div>';
    }
    draw(0, false);
    var u = window.firebase && firebase.apps.length && firebase.auth().currentUser;
    if (u) u.getIdToken().then(function (t) { return fetch('/api/wallet', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: '{}' }); })
      .then(function (r) { return r.json(); }).then(function (d) {
        var ym = function (t) { return new Date(t + 6 * 36e5).toISOString().slice(0, 7); };
        draw(d.spent || 0, !!o.monthly && (d.orderList || []).some(function (x) { return x.product === name && x.status !== 'cancelled' && ym(x.at) === ym(Date.now()); }));
      }).catch(function () {});
  }
  setInterval(function () { stock(); offer(); }, 400);

  // Contact Us পেজ: কল, মেসেঞ্জার, WhatsApp, ইমেইল
  var ct = document.getElementById('ctView'), c = X.contact || {};
  if (ct) {
    var rows = [[c.phone, 'tel:' + c.phone, '#0ea5e9', '📞', 'আমাদের সাথে সরাসরি কথা বলতে এখানে ক্লিক করুন।'], [c.messenger, c.messenger, '#a855f7', '💬', 'মেসেঞ্জারে লাইভ চ্যাটের জন্য এখানে ক্লিক করুন।'], [c.whatsapp, 'https://wa.me/' + c.whatsapp, '#25d366', '<img src="/whatsapp.png" alt="" style="width:100%;border-radius:50%">', 'হোয়াটসঅ্যাপে লাইভ চ্যাটের জন্য এখানে ক্লিক করুন।'], [c.email, 'mailto:' + c.email, '#f59e0b', '✉️', 'আমাদের সাপোর্টে ইমেইল করতে এখানে ক্লিক করুন।']].filter(function (r) { return r[0]; });
    var box = document.createElement('div');
    box.innerHTML = rows.map(function (r) { return '<a href="' + esc(r[1]) + '" target="_blank" rel="noopener" style="display:flex;align-items:center;gap:14px;background:#fff;color:#334155;border:1px solid #dbeafe;border-radius:14px;padding:14px;margin:10px 0;box-shadow:0 4px 12px rgba(30,64,175,.07)"><span style="width:38px;height:38px;flex:none;border-radius:50%;background:' + r[2] + '22;display:flex;align-items:center;justify-content:center;font-size:20px">' + r[3] + '</span><span>' + r[4] + '</span></a>'; }).join('');
    var first = ct.querySelector('.ct-card'); if (first) first.parentNode.insertBefore(box, first); else ct.appendChild(box);
  }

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
