(function () {
  var RANKS = [['Bronze', 0, '#a0522d'], ['Silver', 101, '#64748b'], ['Gold', 1001, '#b7820f'], ['Platinum', 5001, '#1d6fb8'], ['Diamond', 10001, '#7c3aed'], ['Heroic', 25001, '#b91c1c'], ['Master', 50001, '#c2410c'], ['Grand Master', 100001, '#a16207']];
  var d = null, u = null;
  var ac = document.getElementById('acView'), tr = document.getElementById('trView'), av = document.getElementById('avBtn');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  var st = document.createElement('style');
  st.textContent = '.pf{background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:24px;padding:20px;margin:0 0 16px;box-shadow:0 8px 24px rgba(15,23,42,.07)}.pf h3{margin:0 0 12px}.pf-c{text-align:center}.pf-av{border-radius:50%;object-fit:cover;background:#dbeafe;display:inline-flex;align-items:center;justify-content:center;font-weight:800;color:#1d4ed8;overflow:hidden}' +
    '.pf-btn{display:block;text-align:center;padding:15px;border-radius:14px;background:linear-gradient(90deg,#0b1736,#2563eb);color:#fff;font-weight:700;border:0;width:100%}.pf-g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}.pf-g .pf{margin:0;padding:14px}.pf-row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 0;border-top:1px solid #eef2f7}' +
    '.pf-sh{width:34px;height:42px;clip-path:polygon(0 0,100% 0,100% 70%,50% 100%,0 70%);display:inline-block}.pf-bar{height:10px;border-radius:9px;background:rgba(255,255,255,.3);overflow:hidden;margin:10px 0}.pf-bar i{display:block;height:100%;background:#fff}' +
    '.pf-dr{position:fixed;inset:0;z-index:3000;background:rgba(15,23,42,.45)}.pf-dr>div{position:absolute;top:0;right:0;bottom:0;width:72%;max-width:320px;background:#fff;color:#0f172a;padding:20px;overflow:auto}.pf-dr a,.pf-dr button{display:block;width:100%;text-align:left;padding:15px 4px;font-size:17px;font-weight:600;color:#0f172a;background:none;border:0}';
  document.head.appendChild(st);
  function name() { return u.displayName || u.email.split('@')[0]; }
  function pic(s) { var b = 'width:' + s + 'px;height:' + s + 'px;font-size:' + s / 2.5 + 'px'; return u.photoURL ? '<img class="pf-av" referrerpolicy="no-referrer" src="' + esc(u.photoURL) + '" alt="" style="' + b + '">' : '<span class="pf-av" style="' + b + '">' + esc(name().charAt(0).toUpperCase()) + '</span>'; }
  function tick() { return u.emailVerified ? ' <svg viewBox="0 0 24 24" aria-label="Verified" style="width:20px;height:20px;vertical-align:-3px"><path fill="#1d9bf0" d="M12 1l2.6 2 3.3-.2 1 3.1 2.8 1.8-1 3.1 1 3.1-2.8 1.8-1 3.1-3.3-.2-2.6 2-2.6-2-3.3.2-1-3.1-2.8-1.8 1-3.1-1-3.1 2.8-1.8 1-3.1 3.3.2z"/><path fill="none" stroke="#fff" stroke-width="2.4" d="M7.500 12.200l3 3 6-6"/></svg>' : ''; }
  function swap(view, html) {
    var box = view.querySelector(':scope>.pf-root');
    if (!box) { box = document.createElement('div'); box.className = 'pf-root'; view.appendChild(box); }
    [].forEach.call(view.children, function (c) { if (c !== box) c.style.display = 'none'; });
    box.innerHTML = html;
  }
  function render() {
    var spent = d.spent || 0, i = 0;
    while (i < 7 && spent >= RANKS[i + 1][1]) i++;
    var r = RANKS[i], next = RANKS[i + 1], pct = next ? Math.floor((spent - r[1]) / (next[1] - r[1]) * 100) : 100;
    var shield = function (c) { return '<span class="pf-sh" style="background:linear-gradient(160deg,' + c + ',#111827)"></span>'; };
    var stat = function (l, v) { return '<div class="pf"><small>' + l + '</small><br><b style="font-size:20px">' + v + '</b></div>'; };
    swap(ac, '<div class="pf pf-c">' + pic(110) + '<h2 style="margin:12px 0 4px">' + esc(name()) + tick() + '</h2>' +
      '<div style="color:#64748b;margin:8px 0 14px">Support PIN: ' + esc(d.pin) + '</div><div class="pf-row" style="justify-content:center">' + shield(r[2]) + '<span><b>' + r[0] + ' Member</b><br><small>Level ' + (i + 1) + ' / Current Rank</small></span></div></div>' +
      '<div class="pf"><small>Wallet Balance</small><div style="font-size:40px;font-weight:800;margin:6px 0 14px">Tk ' + d.balance + '</div><a class="pf-btn" href="#add-money">Add Money</a></div>' +
      '<div class="pf pf-c" style="background:linear-gradient(135deg,#111827,' + r[2] + ');color:#fff"><small style="letter-spacing:3px">CURRENT RANK</small><h2 style="margin:8px 0">' + r[0] + '</h2><div class="pf-bar"><i style="width:' + pct + '%"></i></div><small>' + (next ? 'Need only ' + (next[1] - spent) + ' Tk to unlock ' + next[0] : 'সর্বোচ্চ র‍্যাঙ্ক') + '</small></div>' +
      '<div class="pf-g">' + stat('ORDERS', d.orders || 0) + stat('TOTAL SPEND', spent + ' Tk') + stat('WEEKLY SPEND', (d.weekly || 0) + ' Tk') + stat('RANK', r[0]) + '</div>' +
      '<div class="pf"><h3>Rank Journey · ' + (i + 1) + '/8</h3>' + RANKS.map(function (x, k) {
        var to = RANKS[k + 1] ? (RANKS[k + 1][1] - 1) : null;
        return '<div class="pf-row">' + shield(x[2]) + '<span style="flex:1"><b>' + x[0] + '</b><br><small>' + x[1] + (to ? ' - ' + to : '+') + ' Tk</small></span><small style="font-weight:700;color:' + (k < i ? '#16a34a' : k === i ? '#2563eb' : '#94a3b8') + '">' + (k < i ? '✓ Unlocked' : k === i ? '✓ Current' : '🔒 Locked') + '</small></div>';
      }).join('') + '</div>' +
      '<div class="pf"><h3>User Information</h3>' + [['NAME', name()], ['PHONE', u.phoneNumber || '—'], ['EMAIL', u.email], ['USER ID', d.pin]].map(function (x) { return '<div class="pf-row"><small>' + x[0] + '</small><b style="word-break:break-all">' + esc(x[1]) + '</b></div>'; }).join('') + '</div>');
    var S = { pending: 'PENDING', waiting: 'VERIFYING', approved: 'COMPLETED', rejected: 'REJECTED' };
    var td = 'border:1px solid #e5e7eb;padding:18px 4px;', th = td + 'background:#e5e7eb;color:#475569;font-weight:600';
    var total = d.history.reduce(function (n, t) { return n + (t.status === 'approved' ? t.amount : 0); }, 0);
    swap(tr, '<div style="background:#fff;color:#1f2937;border:1px solid #e5e7eb"><h3 style="margin:0;padding:18px">▤ &nbsp;All Transaction</h3><table style="width:100%;table-layout:fixed;border-collapse:collapse;text-align:center;font-size:15px"><tr><th style="' + th + ';width:38%">NUMBER</th><th style="' + th + ';width:27%">AMOUNT</th><th style="' + th + '">STATUS</th></tr>' +
      d.history.map(function (t) { return '<tr><td style="' + td + 'color:#f87171;word-break:break-all">' + esc(t.number || t.trx) + '</td><td style="' + td + '">' + t.amount + '</td><td style="' + td + 'font-size:13px">' + S[t.status] + '</td></tr>'; }).join('') +
      '<tr><td style="' + td + 'text-align:right;font-weight:700">Total:</td><td style="' + td + 'font-weight:700">' + total + '</td><td></td></tr></table></div>');
  }
  function load() {
    return u.getIdToken().then(function (t) { return fetch('/api/wallet', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: '{}' }); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); d = j; render(); var w = document.querySelector('a.wallet'); if (w) w.lastChild.textContent = d.balance + '৳'; }); })
      .catch(function (e) { swap(ac, '<div class="pf">' + esc(e.message) + '</div>'); });
  }
  function drawer() {
    var o = document.createElement('div'); o.className = 'pf-dr';
    o.innerHTML = '<div><div style="display:flex;gap:12px;align-items:center;border-bottom:1px solid #e2e8f0;padding-bottom:14px">' + pic(52) + '<span style="min-width:0"><b>Hi, ' + esc(name()) + tick() + '</b><br><small style="word-break:break-all">' + esc(u.email) + '</small></span></div>' +
      [['account', 'home', 'My Account'], ['my-orders', 'bag', 'My Orders'], ['my-codes', 'card', 'My Codes'], ['my-transaction', 'doc', 'My Transaction'], ['add-money', 'wal', 'Add Money'], ['contact-us', 'info', 'Contact Us']].map(function (x) { return '<a href="#' + x[0] + '"><svg style="width:21px;height:21px;margin-right:12px;vertical-align:-4px;fill:none;stroke:currentColor;stroke-width:2"><use href="#' + x[1] + '"/></svg>' + x[2] + '</a>'; }).join('') +
      '<button type="button" data-out style="color:#dc2626;border-top:1px solid #e2e8f0">Log Out</button></div>';
    o.onclick = function (e) {
      if (e.target.closest('[data-out]')) firebase.auth().signOut().then(function () { location.hash = ''; location.reload(); });
      if (e.target === o || e.target.closest('a,button')) o.remove();
    };
    document.body.appendChild(o);
  }
  av.addEventListener('click', function (e) { if (!u) return; e.preventDefault(); e.stopImmediatePropagation(); drawer(); }, true);
  var timer = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(timer);
    firebase.auth().onAuthStateChanged(function (x) {
      u = x; if (!u) return;
      av.querySelector('.av-inner').innerHTML = pic(36);
      load();
      addEventListener('hashchange', function () { if (location.hash === '#account' || location.hash === '#my-transaction') load(); });
    });
  }, 300);
})();
