(function () {
  // উপরে ডান পাশে বার্তা: ভুল হলে লাল, সফল হলে সবুজ
  window.jtToast = function (m, ok) {
    var old = document.getElementById('jtt'); if (old) old.remove();
    var t = document.createElement('div'); t.id = 'jtt'; t.setAttribute('role', 'alert');
    t.style.cssText = 'position:fixed;z-index:99999;top:calc(env(safe-area-inset-top,0px) + 14px);right:12px;width:min(78%,330px);box-sizing:border-box;display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:4px;color:#fff;font-size:16px;line-height:1.55;box-shadow:0 8px 24px rgba(0,0,0,.22);background:' + (ok ? 'rgba(22,143,67,.94)' : 'rgba(189,54,47,.9)');
    t.innerHTML = '<svg viewBox="0 0 24 24" style="width:34px;height:34px;flex:none">' + (ok ? '<circle cx="12" cy="12" r="10" fill="#fff"/>' : '<path fill="#fff" d="M12 2l8 3v6c0 5-3.400 9-8 11-4.600-2-8-6-8-11V5z"/>') + '<path fill="none" stroke="' + (ok ? '#168f43' : '#bd362f') + '" stroke-width="2.400" stroke-linecap="round" d="' + (ok ? 'M8 12l3 3 5-6' : 'M12 7v6M12 16.500v.100') + '"/></svg><span></span>';
    t.querySelector('span').textContent = m;
    if (ok) {
      t.style.width = 'max-content'; t.style.maxWidth = 'min(74%,290px)'; t.style.padding = '8px 12px'; t.style.gap = '9px'; t.style.fontSize = '13.5px'; t.style.lineHeight = '1.4'; t.style.borderRadius = '8px';
      t.firstChild.style.width = t.firstChild.style.height = '22px';
    }
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 4500);
  };
  function alert(m, ok) { window.jtToast(m, ok); }
  var instant = null;
  // ভুল ট্রানজেকশন আইডির লাল সতর্কবার্তা
  function warn(m) {
    var old = document.getElementById('payWarn'); if (old) old.remove();
    var w = document.createElement('div'); w.id = 'payWarn'; w.setAttribute('role', 'alert');
    w.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 14px);right:12px;width:calc(100% - 104px);max-width:330px;z-index:4000;display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:4px;background:rgba(189,54,47,.82);color:#fff;font-size:16px;line-height:1.5;box-shadow:0 4px 14px rgba(0,0,0,.25)';
    w.innerHTML = '<svg viewBox="0 0 24 24" style="width:28px;height:28px;flex:none"><path fill="#fff" d="M12 1.5l9 3v7c0 5.500-3.800 9.500-9 11-5.200-1.500-9-5.500-9-11v-7z"/><path stroke="#bd362f" stroke-width="2.6" stroke-linecap="round" d="M12 7v6M12 16.800v.1"/></svg><span></span>';
    w.querySelector('span').textContent = m; w.onclick = function () { w.remove(); };
    document.body.appendChild(w); setTimeout(function () { w.remove(); }, 4500);
  }
  var view = document.getElementById('amView'), data = null, amount = 0, method = '';
  var names = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', upay: 'উপায়' }, colors = { bkash: '#e2136e', nagad: '#e21b22', rocket: '#8c2a86', upay: '#0d56a3' };
  var box = document.createElement('div');
  var orig = [].slice.call(view.children);
  function original(on) { orig.forEach(function (c) { c.style.display = on ? '' : 'none'; }); box.style.display = on ? 'none' : ''; }
  view.appendChild(box); box.style.display = 'none';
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
    var st = { pending: ['অপেক্ষমাণ', '#d97706'], waiting: ['যাচাই হচ্ছে', '#d97706'], approved: ['সফল', '#16a34a'], rejected: ['বাতিল', '#dc2626'] };
    original(false); method = '';
    box.innerHTML = '<div style="position:fixed;inset:0;z-index:2000;overflow:auto;background:#f3f7fd;color:#0f172a;padding:20px 24px 30px">' +
      '<div style="' + card + ';display:flex;justify-content:space-between"><button type="button" id="pHome" aria-label="Home" style="border:0;background:none;font-size:26px;color:#64748b">⌂</button><button type="button" id="pMain" aria-label="Close" style="border:0;background:none;font-size:30px;color:#64748b">×</button></div>' +
      '<div style="width:140px;height:140px;margin:28px auto 12px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center"><img src="/jisan-app-512.png" alt="JISAN TOPUP" style="width:120px;height:120px;object-fit:contain"></div>' +
      '<h2 style="text-align:center;color:#64748b;margin:0 0 28px">JISAN TOPUP</h2>' +
      '<div style="background:#004db3;color:#fff;border-radius:10px;padding:14px;text-align:center;font-weight:700">মোবাইল ব্যাংকিং</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px">' + ['nagad', 'rocket', 'bkash', 'upay'].filter(function (m) { return !data.numbers['off_' + m] && (m !== 'upay' || data.numbers.upay); }).map(function (m) {
        return '<button type="button" data-m="' + m + '" style="height:92px;background:#fff;border:2px solid #e2e8f0;border-radius:10px"><img src="pay-' + m + '.png" alt="' + names[m] + '" style="width:105px;height:70px;max-width:100%;object-fit:contain"></button>';
      }).join('') + '</div>' +
      '</div>';
  }
  function pay() {
    var num = esc(data.numbers[method]), n = names[method], c = colors[method];
    var dial = { bkash: '*247#', nagad: '*167#', rocket: '*322#', upay: '*268#' }[method];
    var white = card + ';display:flex;align-items:center;gap:14px';
    var y = function (t) { return '<b style="color:#fde047;font-size:18px">' + t + '</b>'; };
    var steps = [dial + ' ডায়াল করে আপনার ' + n + ' মোবাইল মেনুতে যান অথবা ' + n + ' অ্যাপ খুলুন।', 'Send Money -এ ক্লিক করুন।',
      'এই নম্বরে টাকা পাঠান। ' + y(num) + '<br><button type="button" id="pCopy" style="border:0;border-radius:8px;padding:8px 16px;margin-top:6px;background:rgba(0,0,0,.25);color:#fff;font-weight:700">📋 কপি</button>',
      'টাকার পরিমাণঃ ' + y(amount), 'নিশ্চিত করে এখন আপনার ' + n + ' PIN লিখুন।', 'টাকা পাঠান এবং ট্রানজ্যাকশন আইডি কপি করুন।', 'ট্রানজ্যাকশন আইডি লিখে ভেরিফাই চাপুন।'];
    box.innerHTML = '<div style="' + white + ';justify-content:center"><img src="pay-' + method + '.png" alt="' + n + '" style="width:90px;height:60px;object-fit:contain"></div>' +
      '<div style="' + white + '"><img src="/jisan-app-192.png" alt="" style="width:52px;height:52px"><b>Payment</b></div>' +
      '<div style="' + white + ';font-size:22px"><b>৳ ' + amount + '</b></div>' +
      '<div style="background:' + c + ';color:#fff;border-radius:16px;padding:18px;margin-bottom:14px"><h3 style="text-align:center;margin:0">ট্রানজেকশন আইডি দিন</h3><input id="pTrx" placeholder="ট্রানজেকশন আইডি দিন" style="' + inp + ';background:#fff;color:#0f172a">' +
      steps.map(function (t) { return '<div style="padding:12px 0;border-bottom:1px solid rgba(255,255,255,.15);line-height:1.7">• ' + t + '</div>'; }).join('') + '</div>' +
      '<button type="button" id="pOk" style="' + btn + '#b00020">ভেরিফাই</button>' + (data.numbers.video ? '<a id="pVideo" href="' + esc(data.numbers.video) + '" target="_blank" rel="noopener" style="' + btn + '#2563eb;display:block;box-sizing:border-box;text-align:center;text-decoration:none;margin-top:10px">▶ কীভাবে টাকা যোগ করবেন, ভিডিও দেখুন</a>' : '');
  }
  function copy(text) {
    var done = function () { alert('Copy Successfully!', true); };
    var old = function () { var i = document.createElement('textarea'); i.value = text; document.body.appendChild(i); i.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} i.remove(); if (ok) done(); else alert('কপি হয়নি, নম্বরটা হাতে লিখুন'); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, old); else old();
  }
  function load() {
    original(!(window.jtInstant || instant)); document.getElementById('amLg').style.display = 'none'; document.getElementById('amGoTx').textContent = 'Add Money Securely';
    return api().then(function (d) { data = d; balance(); document.getElementById('amBal').textContent = d.balance; });
  }
  document.getElementById('amGo').addEventListener('click', function (e) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!window.firebase || !firebase.apps.length || !firebase.auth().currentUser) { location.hash = 'login'; return; }
    amount = Math.floor(Number(document.getElementById('amInp').value.replace(/\D/g, '')));
    if (!(amount >= 10)) return alert('কমপক্ষে ১০ টাকা লিখুন');
    load().then(home).catch(function (x) { alert(x.message); });
  }, true);
  // টাকা না পাঠিয়ে পেমেন্ট পেজ থেকে ফিরে এলে "পেমেন্ট বাতিল" দেখাবে
  var paying = false;
  function cancelled() {
    paying = false; instant = null; method = ''; original(true);
    var o = document.createElement('div'); o.id = 'payCancel'; o.setAttribute('role', 'alertdialog');
    o.style.cssText = 'position:fixed;inset:0;z-index:5000;background:#f3f7fd;display:flex;align-items:center;justify-content:center;padding:24px';
    o.innerHTML = '<div style="background:#fff;color:#1e293b;border-radius:14px;width:100%;max-width:360px;padding:36px 28px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.12)">' +
      '<div style="width:72px;height:72px;margin:0 auto 22px;border-radius:50%;background:#fdecec;color:#b91c1c;font-size:44px;line-height:72px">×</div>' +
      '<h2 style="margin:0 0 12px">পেমেন্ট বাতিল</h2><p style="margin:0 0 28px;color:#64748b">আপনি এই পেমেন্টটি বাতিল করেছেন।</p>' +
      '<button type="button" style="' + btn + '#0057d0">ওয়েবসাইটে ফিরে যান</button></div>';
    o.querySelector('button').onclick = function () { o.remove(); location.hash = ''; };
    document.body.appendChild(o);
  }
  addEventListener('popstate', function () { if (paying) cancelled(); });
  box.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (paying && (b.id === 'pBack' || b.id === 'pMain' || b.id === 'pHome')) { history.back(); return; }
    if (b.id === 'pMain') { original(true); if (instant) { instant = null; history.back(); } }
    else if (b.id === 'pHome') { original(true); location.hash = ''; }
    else if (b.dataset.m) {
      if (!data.numbers[b.dataset.m]) return alert(names[b.dataset.m] + ' এখন বন্ধ আছে');
      method = b.dataset.m;
      pay();
      paying = true; history.pushState({ jtPaying: 1 }, '');
    }
    else if (b.id === 'pCopy') copy(data.numbers[method]);
    else if (b.id === 'pBack') home();
    else if (b.id === 'pOk') { b.disabled = true; api({ action: 'add', amount: amount, method: method, trx: el('pTrx').value, order: instant }).then(function (d) { paying = false; var wasInstant = !!instant, wasUpay = method === 'upay'; data = d; balance(); instant = null; original(true); if (wasUpay) alert('অনুরোধ জমা হয়েছে। অ্যাডমিন যাচাই করলে সম্পন্ন হবে।', true); else alert(wasInstant ? 'পেমেন্ট সফল হয়েছে! আপনার অর্ডার গ্রহণ করা হয়েছে।' : 'পেমেন্ট সফল হয়েছে! টাকা আপনার ওয়ালেটে যোগ হয়েছে।', true); }).catch(function (x) { b.disabled = false; warn(x.message); }); }
  };
  // Instant Pay: Add Money পেজ না দেখিয়ে সরাসরি bKash/Nagad বাছাই
  window.jtPay = function (o) { window.jtInstant = o; original(false); box.textContent = 'লোড হচ্ছে...'; location.hash = 'add-money'; };
  addEventListener('click', function (e) { if (e.target.closest('a[href="#add-money"]')) { instant = null; original(true); } });
  var t = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(t);
    firebase.auth().onAuthStateChanged(function (u) { if (u) load().catch(function () {}); });
    addEventListener('hashchange', function () { if (location.hash === '#add-money' && firebase.auth().currentUser) load().then(function () {
      var o = window.jtInstant; window.jtInstant = null; instant = o || null;
      if (o) { amount = o.price; home(); }
    }).catch(function () {}); });
  }, 300);
})();
