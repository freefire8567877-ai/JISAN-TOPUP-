(function () {
  function alert(m, ok) { window.jtToast(m, ok); }
  var BUY = '#buyBtn, [id$="Buy"]', user = null, busy = false, S = { pending: ['Pending', '#d97706'], completed: ['Completed', '#16a34a'], cancelled: ['Cancelled (টাকা ফেরত)', '#dc2626'] };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function api(body) {
    return user.getIdToken().then(function (t) { return fetch('/api/wallet', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body) }); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); return j; }); });
  }
  // লগইন থাকলে "Login" এর বদলে "Buy Now"
  function label() {
    if (!user) return;
    [].forEach.call(document.querySelectorAll(BUY), function (b) { if (b.textContent.trim() !== 'Buy Now' && !busy) b.textContent = 'Buy Now'; b.setAttribute('href', '#'); });
    [].forEach.call(document.querySelectorAll('[id$="LoginWarn"], #loginWarn'), function (w) { w.style.display = 'none'; });
    [].forEach.call(document.querySelectorAll('main *'), function (n) { if (!n.children.length && n.textContent.trim() === 'Please Login To Purchase') n.parentNode.style.display = 'none'; });
  }
  window.addEventListener('click', function (e) {
    var buy = e.target.closest && e.target.closest(BUY);
    if (!buy || !user) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (busy) return;
    var v = buy.closest('main'), pk = v.querySelector('.pk.on'), inp = v.querySelector('#uid, [id$="Inp"]'), po = v.querySelector('.po.on');
    if (!pk) return alert('একটা প্যাকেজ বাছাই করুন');
    if (!/^\d{6,15}$/.test(inp.value.trim())) return alert('সঠিক প্লেয়ার আইডি দিন');
    var card = v.dataset.card, pack = card ? pk.querySelector('span').textContent : pk.dataset.name, price = pk.querySelector('b').textContent;
    var order = { view: card ? 'custom' : v.id.replace('View', ''), card: card, pack: pack, player: inp.value.trim() };
    if (po && /instant/i.test(po.textContent)) {
      order.price = Number(price.replace(/[^\d.]/g, '')) || Number(pk.dataset.price);
      window.jtPay(order); return;
    }
    busy = true; buy.textContent = 'অপেক্ষা করুন...';
    api(Object.assign({ action: 'order' }, order))
      .then(function (d) { busy = false; var w = document.querySelector('a.wallet'); if (w) w.lastChild.textContent = d.balance + '৳'; alert('অর্ডার সফল হয়েছে!', true); location.hash = 'my-orders'; show(d); })
      .catch(function (x) { busy = false; label(); alert(x.message); });
  }, true);
  function show(d) {
    var v = document.getElementById('orView'), box = v.querySelector(':scope>.or-root');
    if (!box) { box = document.createElement('div'); box.className = 'or-root'; v.appendChild(box); }
    [].forEach.call(v.children, function (c) { if (c !== box) c.style.display = 'none'; });
    var ic = function (p, c) { return '<svg viewBox="0 0 24 24" style="width:20px;height:20px;flex:none;fill:none;stroke:' + (c || '#64748b') + ';stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="' + p + '"/></svg>'; };
    var CUBE = 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', CAL = 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', REF = 'M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5';
    var chip = function (p, c, bg) { return '<span style="width:44px;height:44px;border-radius:13px;border:1px solid #e2e8f0;background:' + (bg || '#fff') + ';display:flex;align-items:center;justify-content:center;flex:none">' + ic(p, c) + '</span>'; };
    var when = function (icon, title, t) { var x = new Date(t), z = function (n) { return ('0' + n).slice(-2); };
      return '<div style="display:flex;gap:10px;align-items:center">' + chip(icon, '#1d4ed8') + '<div><small>' + title + '</small><div style="font-size:14px;font-weight:600">' + z(x.getDate()) + '-' + z(x.getMonth() + 1) + '-' + x.getFullYear() + '</div><small style="color:#64748b">' + x.toLocaleTimeString('en-US') + '</small></div></div>'; };
    var row = function (p, k, val) { return '<div style="display:flex;gap:12px;align-items:center;padding:8px 0">' + ic(p) + '<span style="color:#64748b;flex:1">' + k + '</span><b style="text-align:right">' + val + '</b></div>'; };
    var P = { pending: ['Pending', '#b45309', '#fef3c7'], completed: ['✓ Completed', '#15803d', '#dcfce7'], cancelled: ['✕ Cancelled', '#b91c1c', '#fee2e2'] };
    box.innerHTML = '<h2 style="margin:8px 0 16px">☰ &nbsp;My Orders</h2>' + (d.orderList.map(function (o) {
      var st = P[o.status];
      return '<div style="background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:22px;padding:18px;margin-bottom:16px;box-shadow:0 8px 22px rgba(15,23,42,.07)">' +
        '<div style="display:flex;gap:10px;align-items:center">' + chip(CUBE, '#db2777', '#fdf2f8') + '<b style="flex:1;font-size:17px">Order #' + (o.no || '—') + '</b><span style="padding:7px 12px;border-radius:99px;font-size:13px;font-weight:700;color:' + st[1] + ';background:' + st[2] + '">' + st[0] + '</span></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:14px 0;border-bottom:1px solid #e2e8f0;margin-bottom:6px">' + when(CAL, 'Order Date', o.at) + when(REF, 'Updated', o.updated || o.at) + '</div>' +
        row(CUBE, 'Package', esc(o.pack)) + row('M3 6h18v12H3zM3 10h18', 'Total Price', '৳' + Number(o.price).toFixed(2)) + row('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 15-5 16 0', 'Player ID', esc(o.player)) +
        (o.status === 'cancelled' ? '<div style="margin-top:10px;padding:12px;border-radius:12px;background:#fef2f2;color:#991b1b"><b>বাতিলের কারণ:</b> ' + esc(o.reason || 'উল্লেখ করা হয়নি') + '<br><small>টাকা ওয়ালেটে ফেরত দেওয়া হয়েছে</small></div>' : '') + '</div>';
    }).join('') || '<p>এখনো কোনো অর্ডার নেই</p>');
  }
  function refresh() {
    if (!user || location.hash !== '#my-orders') return;
    // আগে সেভ করা অর্ডার দেখাও, তারপর নতুনটা আনো
    var c = window.jtCache && window.jtCache(user.uid);
    if (c && c.orderList) show(c);
    else { var v = document.getElementById('orView'); if (!v.querySelector(':scope>.or-root')) { show({ orderList: [] }); v.querySelector(':scope>.or-root>p').textContent = 'লোড হচ্ছে...'; } }
    api({}).then(show).catch(function (x) { alert(x.message); });
  }
  var t = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(t);
    firebase.auth().onAuthStateChanged(function (u) { user = u; if (u) { setInterval(label, 500); label(); refresh(); addEventListener('hashchange', refresh); } });
  }, 300);
})();
