(function () {
  var view = document.getElementById('amView'), data = null, amount = 0, method = '';
  var names = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', upay: 'উপায়' }, colors = { bkash: '#e2136e', nagad: '#e21b22', rocket: '#8c2a86', upay: '#0d56a3' };
  var box = document.createElement('div');
  [].forEach.call(view.children, function (c) { c.style.display = 'none'; });
  view.appendChild(box);
  var card = 'background:#fff;color:#0f172a;border-radius:16px;padding:16px;margin-bottom:14px;box-shadow:0 4px 16px rgba(0,0,0,.06)';
  var inp = 'width:100%;box-sizing:border-box;padding:14px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px;margin:10px 0';
  var btn = 'width:100%;padding:14px;border:0;border-radius:12px;color:#fff;font-weight:700;font-size:16px;background:';
  function el(id) { return box.querySelector('#' + id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function api(body) {
    return firebase.auth().currentUser.getIdToken().then(function (t) {
      return fetch('/api/wallet', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify(body || {}) });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); return j; }); });
  }
  function balance() {
    [].forEach.call(document.querySelectorAll('a[href="#add-money"]'), function (a) {
      if (a.classList.contains('wallet')) a.lastChild.textContent = data.balance + '৳';
    });
  }
  function home() {
    var st = { pending: ['অপেক্ষমাণ', '#d97706'], approved: ['সফল', '#16a34a'], rejected: ['বাতিল', '#dc2626'] };
    box.innerHTML = '<div style="' + card + '"><b>Add Money</b> · ব্যালেন্স ' + data.balance + '৳<input id="pAmt" type="number" inputmode="numeric" placeholder="টাকার পরিমাণ" style="' + inp + '">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + Object.keys(names).map(function (m) {
        return '<button type="button" data-m="' + m + '"' + ' style="height:86px;background:#fff;border:2px solid #e2e8f0;border-radius:14px"><img src="pay-' + m + '.png" alt="' + names[m] + '" style="max-width:100%;max-height:64px"></button>';
      }).join('') + '</div></div>' +
      (data.history.length ? '<div style="' + card + '"><b>আপনার অনুরোধ</b>' + data.history.map(function (t) {
        return '<div style="display:flex;justify-content:space-between;padding:10px 0;border-top:1px solid #eee"><span>' + names[t.method] + ' · ' + t.amount + '৳<br><small>' + esc(t.trx) + '</small></span><b style="color:' + st[t.status][1] + '">' + st[t.status][0] + '</b></div>';
      }).join('') + '</div>' : '');
  }
  function pay() {
    var num = esc(data.numbers[method]), n = names[method], c = colors[method];
    var dial = { bkash: '*247#', nagad: '*167#', rocket: '*322#', upay: '*268#' }[method];
    var white = card + ';display:flex;align-items:center;gap:14px';
    var y = function (t) { return '<b style="color:#fde047;font-size:18px">' + t + '</b>'; };
    var steps = [dial + ' ডায়াল করে আপনার ' + n + ' মোবাইল মেনুতে যান অথবা ' + n + ' অ্যাপ খুলুন।', 'Send Money -এ ক্লিক করুন।',
      'এই নম্বরে টাকা পাঠান। ' + y(num) + '<br><button type="button" id="pCopy" style="border:0;border-radius:8px;padding:8px 16px;margin-top:6px;background:rgba(0,0,0,.25);color:#fff;font-weight:700">📋 কপি</button>',
      'টাকার পরিমাণঃ ' + y(amount), 'নিশ্চিত করে এখন আপনার ' + n + ' PIN লিখুন।', 'টাকা পাঠান এবং ট্রানজ্যাকশন আইডি কপি করুন।', 'ট্রানজ্যাকশন আইডি লিখে ভেরিফাই চাপুন।'];
    box.innerHTML = '<div style="' + white + ';justify-content:center"><img src="pay-' + method + '.png" alt="' + n + '" style="height:48px"></div>' +
      '<div style="' + white + '"><img src="Main%20logo.jpg" alt="" style="height:44px"><b>Payment</b></div>' +
      '<div style="' + white + ';font-size:22px"><b>৳ ' + amount + '</b></div>' +
      '<div style="background:' + c + ';color:#fff;border-radius:16px;padding:18px;margin-bottom:14px"><h3 style="text-align:center;margin:0">ট্রানজেকশন আইডি দিন</h3><input id="pTrx" placeholder="ট্রানজেকশন আইডি দিন" style="' + inp + ';background:#fff;color:#0f172a">' +
      steps.map(function (t) { return '<div style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,.15);line-height:1.7">• ' + t + '</div>'; }).join('') + '</div>' +
      '<button type="button" id="pOk" style="' + btn + '#b00020">ভেরিফাই</button><button type="button" id="pBack" style="' + btn + '#64748b;margin-top:10px">ফিরে যান</button>';
  }
  function load() { box.textContent = 'লোড হচ্ছে...'; api().then(function (d) { data = d; balance(); home(); }).catch(function (e) { box.textContent = e.message; }); }
  box.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { amount = Math.floor(el('pAmt').value); if (!(amount >= 10)) return alert('কমপক্ষে ১০ টাকা লিখুন'); method = b.dataset.m; if (!data.numbers[method]) return alert(names[method] + ' এখন বন্ধ আছে'); pay(); }
    else if (b.id === 'pCopy') navigator.clipboard.writeText(data.numbers[method]);
    else if (b.id === 'pBack') home();
    else if (b.id === 'pOk') { b.disabled = true; api({ action: 'add', amount: amount, method: method, trx: el('pTrx').value }).then(function (d) { data = d; home(); alert('অনুরোধ জমা হয়েছে। যাচাই হলে ব্যালেন্সে যোগ হবে।'); }).catch(function (x) { b.disabled = false; alert(x.message); }); }
  };
  var t = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(t);
    firebase.auth().onAuthStateChanged(function (u) { if (u) load(); });
    addEventListener('hashchange', function () { if (location.hash === '#add-money' && firebase.auth().currentUser) load(); });
  }, 300);
})();
