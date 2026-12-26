(function () {
  function alert(m) { var t = document.getElementById('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t.jt); t.jt = setTimeout(function () { t.classList.remove('show'); }, 3500); }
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
      window.jtInstant = order; location.hash = 'add-money'; return;
    }
    busy = true; buy.textContent = 'অপেক্ষা করুন...';
    api(Object.assign({ action: 'order' }, order))
      .then(function (d) { busy = false; var w = document.querySelector('a.wallet'); if (w) w.lastChild.textContent = d.balance + '৳'; alert('অর্ডার সফল হয়েছে'); location.hash = 'my-orders'; show(d); })
      .catch(function (x) { busy = false; label(); alert(x.message); });
  }, true);
  function show(d) {
    var v = document.getElementById('orView'), box = v.querySelector(':scope>.or-root');
    if (!box) { box = document.createElement('div'); box.className = 'or-root'; v.appendChild(box); }
    [].forEach.call(v.children, function (c) { if (c !== box) c.style.display = 'none'; });
    box.innerHTML = '<h2>My Orders</h2>' + (d.orderList.map(function (o) {
      return '<div style="background:#fff;color:#0f172a;border-radius:18px;padding:16px;margin-bottom:12px;box-shadow:0 6px 18px rgba(15,23,42,.07)"><div style="display:flex;justify-content:space-between"><b>' + esc(o.product) + '</b><b style="color:' + S[o.status][1] + '">' + S[o.status][0] + '</b></div><div>Package: ' + esc(o.pack) + '</div><div>Total Price: ৳' + o.price + '</div><div>Player ID: ' + esc(o.player) + '</div><small>' + new Date(o.at).toLocaleString() + '</small></div>';
    }).join('') || '<p>এখনো কোনো অর্ডার নেই</p>');
  }
  function refresh() { if (user && location.hash === '#my-orders') api({}).then(show).catch(function (x) { alert(x.message); }); }
  var t = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(t);
    firebase.auth().onAuthStateChanged(function (u) { user = u; if (u) { setInterval(label, 500); label(); refresh(); addEventListener('hashchange', refresh); } });
  }, 300);
})();
