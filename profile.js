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
  st.textContent += '.rk-bd{display:block;flex:none;width:var(--z);height:var(--z);background:url(/ranks.webp) 0 0/800% 100%;background-position:calc(var(--i)*100%/7) 0;animation:rk-fl 2.6s ease-in-out infinite;animation-delay:calc(var(--i)*-.3s);filter:drop-shadow(0 5px 7px rgba(15,23,42,.25))}' +
    '.rk-chip{display:inline-flex;align-items:center;gap:10px;padding:6px 20px 6px 10px;border-radius:40px;background:#fff8e1;border:1px solid #fbd35c;text-align:left}.rk-chip b,.rk-chip small,.rk-row b,.rk-row small,.rk-s b,.rk-s small,.rk-glass small{display:block}' +
    '.pf.rk-hero{position:relative;overflow:hidden;text-align:center;border:1.5px solid var(--c);background:linear-gradient(135deg,#fff,color-mix(in srgb,var(--c) 34%,#fff),#fff,color-mix(in srgb,var(--c) 26%,#fff));background-size:300% 300%;animation:rk-bg 6s ease infinite}' +
    '.rk-hero:after{content:"";position:absolute;top:-20%;bottom:-20%;width:50px;left:-100px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);transform:skewX(-20deg);animation:rk-sh 3.2s infinite;pointer-events:none}.rk-hero u{position:absolute;text-decoration:none;color:var(--c);opacity:0;animation:rk-tw 1.8s infinite}' +
    '.rk-stage{position:relative;height:170px;display:grid;place-items:center}.rk-stage>*{grid-area:1/1}.rk-rays{width:210px;height:210px;border-radius:50%;opacity:.25;background:repeating-conic-gradient(var(--c) 0 8deg,transparent 8deg 24deg);-webkit-mask:radial-gradient(#000 20%,transparent 70%);animation:rk-sp 14s linear infinite}.rk-ring{width:145px;height:145px;box-sizing:border-box;border:3px solid var(--c);border-radius:50%;animation:rk-pl 2s ease-out infinite}' +
    '.rk-hero h2{margin:4px 0;font-size:30px;letter-spacing:2px}.rk-line{display:flex;justify-content:space-between;font-weight:700}.rk-bar{height:14px;box-sizing:border-box;border-radius:20px;background:#fff;border:1px solid var(--c);padding:2px;margin:8px 0}.rk-bar i{display:block;height:100%;border-radius:20px;background:repeating-linear-gradient(45deg,var(--c) 0 8px,color-mix(in srgb,var(--c) 70%,#fff) 8px 16px);animation:rk-gr 2s ease-out,rk-mv 1s linear infinite}' +
    '.rk-glass{background:rgba(255,255,255,.75);border:1px solid #fff;border-radius:16px;padding:12px;text-align:left}.rk-s{display:flex;align-items:center;gap:10px}.rk-s b{font-size:18px}.rk-ic{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center}.rk-ic svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}' +
    '.rk-row{position:relative;display:flex;align-items:center;gap:12px;padding:10px;margin-top:11px;border:1px solid #e2e8f0;border-radius:18px;animation:rk-in .6s both}.rk-row:not(:last-child):after{content:"";position:absolute;left:40px;top:100%;height:12px;width:3px;background:#1d6ff2}.rk-row.cur{border:2px solid #f5b000;background:#fffaeb}.rk-row em{font-style:normal;font-size:12px;padding:6px 10px;border-radius:20px;white-space:nowrap}.rk-row em.ok{background:#e7f8ee;color:#15803d}.rk-row em.now{background:#ffc928;color:#3d2800;font-weight:800}.rk-row em.lk{background:#f1f5f9;color:#64748b}' +
    '@keyframes rk-fl{50%{transform:translateY(-5px) scale(1.04)}}@keyframes rk-bg{50%{background-position:100% 100%}}@keyframes rk-sh{60%,100%{left:120%}}@keyframes rk-tw{50%{opacity:1;transform:scale(1.6)}}@keyframes rk-sp{to{transform:rotate(360deg)}}@keyframes rk-pl{from{transform:scale(.7);opacity:1}to{transform:scale(1.4);opacity:0}}@keyframes rk-gr{from{width:0}}@keyframes rk-mv{to{background-position:23px 0}}@keyframes rk-in{from{opacity:0;transform:translateX(40px)}}';
  st.textContent += '.pf.rk-me{position:relative;overflow:hidden;isolation:isolate;border:2px solid transparent;background:linear-gradient(120deg,#ffffff,#eaf2ff,#ffffff,#f1ecff) padding-box,linear-gradient(120deg,#1250bd,#38bdf8,#8b5cf6,#1250bd) border-box;background-size:300% 300%;animation:rk-me 7s ease infinite}' +
    '.rk-me>u{position:absolute;z-index:-1;border-radius:50%;filter:blur(22px);opacity:.35;animation:rk-blob 8s ease-in-out infinite}.rk-me>u:nth-of-type(1){width:130px;height:130px;left:-40px;top:-30px;background:#38bdf8}.rk-me>u:nth-of-type(2){width:120px;height:120px;right:-35px;top:60px;background:#8b5cf6;animation-delay:-3s}.rk-me>u:nth-of-type(3){width:110px;height:110px;left:30%;bottom:-60px;background:#2563eb;animation-delay:-5s}' +
    '.rk-av{position:relative;display:inline-flex;padding:5px;border-radius:50%}.rk-av:before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(#1250bd,#38bdf8,#8b5cf6,#fbbf24,#1250bd);animation:rk-spin 4s linear infinite}.rk-av>*{position:relative;border:3px solid #fff;box-sizing:border-box}' +
    '@keyframes rk-me{50%{background-position:100% 100%}}@keyframes rk-blob{50%{transform:translate(26px,18px) scale(1.2)}}@keyframes rk-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.rk-me,.rk-me>u,.rk-av:before{animation:none}}';
  // ✦ ফোটা তারা বন্ধ, ওয়ালেট কার্ড চিকন
  st.textContent += '.rk-hero>u{display:none!important}';
  st.textContent += '.pf.rk-wallet{position:relative;overflow:hidden;color:#fff;border:0;background:linear-gradient(120deg,#0b2a66,#1250bd,#2f86ff,#1250bd);background-size:300% 300%;animation:rk-bg 6s ease infinite;box-shadow:0 12px 28px rgba(18,80,189,.35)}' +
    '.rk-wallet:before{content:"";position:absolute;right:-45px;top:-55px;width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,.12)}.rk-wallet:after{content:"";position:absolute;top:-20%;bottom:-20%;left:-100px;width:45px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.4),transparent);transform:skewX(-20deg);animation:rk-sh 3s infinite;pointer-events:none}' +
    '.rk-bal{font-size:40px;font-weight:800;margin:4px 0 14px}.rk-coin{position:absolute;right:20px;top:18px;width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font-size:25px;font-weight:800;color:#6b4300;background:linear-gradient(145deg,#fff3b0,#f5b000);border:3px solid #ffe27a;animation:rk-fl 2.4s ease-in-out infinite}.rk-wallet .pf-btn{position:relative;z-index:1;background:#fff;color:#1250bd;font-weight:800;box-shadow:0 6px 16px rgba(0,0,0,.2)}';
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
    var badge = function (k, z) { return '<i class="rk-bd" style="--z:' + z + 'px;--i:' + k + '"></i>'; };
    var ic = function (p, c) { return '<span class="rk-ic" style="background:' + c + '18;color:' + c + '"><svg viewBox="0 0 24 24">' + p + '</svg></span>'; };
    var stat = function (p, c, l, v) { return '<div class="pf rk-s">' + ic(p, c) + '<div><small>' + l + '</small><b>' + v + '</b></div></div>'; };
    var num = function (n) { return Number(n).toLocaleString('en-IN'); };
    var spark = ''; for (var s = 0; s < 14; s++) spark += '<u style="left:' + (s * 37) % 94 + '%;top:' + (s * 53) % 90 + '%;animation-delay:' + s * 0.23 + 's">✦</u>';
    swap(ac, '<div class="pf pf-c rk-me"><u></u><u></u><u></u><span class="rk-av">' + pic(100) + '</span>' + '<h2 style="margin:12px 0 8px">' + esc(name()) + tick() + '</h2>' +
      '<div class="rk-chip">' + badge(i, 46) + '<span><b>' + r[0] + ' Member</b><small>Level ' + (i + 1) + ' · বর্তমান র‍্যাঙ্ক</small></span></div>' +
      '<div style="color:#64748b;margin-top:10px">Support PIN: ' + esc(d.pin) + '</div></div>' +
      '<div class="pf rk-wallet"><span class="rk-coin">৳</span><small>ওয়ালেট ব্যালেন্স</small><div class="rk-bal">৳' + num(d.balance) + '</div><a class="pf-btn" href="#add-money">＋ Add Money</a></div>' +
      '<div class="pf rk-hero" style="--c:' + r[2] + '">' + spark + '<div class="rk-stage"><div class="rk-rays"></div><div class="rk-ring"></div>' + badge(i, 140) + '</div>' +
      '<h2>' + r[0].toUpperCase() + '</h2><p>আপনি ' + r[0] + ' র‍্যাঙ্কে আছেন, টপ আপ চালিয়ে যান!</p>' +
      '<div class="rk-line"><span>৳' + num(r[1]) + (next ? ' – ' + num(next[1] - 1) : '+') + '</span><span>' + pct + '%</span></div><div class="rk-bar"><i style="width:' + pct + '%"></i></div>' +
      '<p>' + (next ? next[0] + ' আনলক করতে আর মাত্র <b>৳' + num(next[1] - spent) + '</b>' : 'আপনি সর্বোচ্চ র‍্যাঙ্কে আছেন 🎉') + '</p>' +
      '<div class="rk-glass"><b>✨ পরের র‍্যাঙ্ক আনলক করুন</b><small>বেশি টপ আপ করলে মোট খরচ বাড়বে, আর আপনি পরের র‍্যাঙ্কে উঠবেন।</small></div></div>' +
      '<div class="pf-g">' + stat('<path d="M7 4h10v3H7zM6 6H4v15h16V6h-2M8 11h8M8 15h8"/>', '#1d6ff2', 'মোট অর্ডার', d.orders || 0) +
      stat('<path d="M16 7c-1-2-7-3-7 1s7 3 7 8-7 4-8 2M12 2v20"/>', '#f59e0b', 'মোট খরচ', '৳' + num(spent)) +
      stat('<path d="M4 5h16v16H4zM4 10h16M8 2v5M16 2v5"/>', '#ef4444', 'সাপ্তাহিক খরচ', '৳' + num(d.weekly || 0)) +
      stat('<path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>', '#10b981', 'র‍্যাঙ্ক', r[0]) + '</div>' +
      '<div class="pf"><small style="color:#1250bd;font-weight:700;letter-spacing:2px">RANK JOURNEY · ' + (i + 1) + '/8</small><h3 style="margin:6px 0">আপনার পথ</h3>' + RANKS.map(function (x, k) {
        var to = RANKS[k + 1] ? (RANKS[k + 1][1] - 1) : null;
        return '<div class="rk-row' + (k === i ? ' cur' : '') + '" style="animation-delay:' + k * 0.1 + 's">' + badge(k, 62) + '<span style="flex:1"><b>' + x[0] + '</b><small>৳' + num(x[1]) + (to ? ' – ' + num(to) : '+') + '</small></span><em class="' + (k < i ? 'ok">✓ আনলক' : k === i ? 'now">★ বর্তমান' : 'lk">🔒 লক') + '</em></div>';
      }).join('') + '</div>' +
      '<div class="pf"><h3>User Information</h3>' + [['NAME', name(), 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9c0-7 16-7 16 0z'], ['PHONE', u.phoneNumber || '', 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2 5.6 1.4V21C10.6 21 3 13.4 3 3h4.4l1.4 5.6z'], ['EMAIL', u.email, 'M3 5h18v14H3zm1.5 2L12 13l7.500-6z'], ['USER ID', d.pin, 'M5 3h14v18H5zm3 5v2h8V8zm0 4v2h8v-2z']].map(function (x) {
        return '<div style="display:flex;gap:14px;align-items:center;padding:14px;margin-top:12px;border-radius:16px;border:1px solid #eef2fb;box-shadow:0 6px 18px rgba(30,64,175,.07)"><span style="width:46px;height:46px;flex:none;border-radius:13px;background:#eaf1ff;display:flex;align-items:center;justify-content:center"><svg viewBox="0 0 24 24" style="width:24px;height:24px;fill:#1d6ff2"><path fill-rule="evenodd" d="' + x[2] + '"/></svg></span><span style="min-width:0"><small style="color:#64748b">' + x[0] + '</small><br><b style="font-size:16px;word-break:break-all">' + esc(x[1]) + '</b></span></div>';
      }).join('') + '</div>' +
      '<div style="padding:20px 14px;border-top:1px solid #e2e8f0;color:#334155"><img src="' + esc((document.querySelector('header .logo img') || {}).src || '') + '" alt="JISAN TOPUP" style="height:52px;max-width:80%;object-fit:contain"><h3 style="margin:14px 0 2px">Games TopUp</h3><b>Fast, Safe &amp; Reliable Game Top-Up</b><h4 style="margin:14px 0 4px">নোটিশ:</h4><div style="line-height:1.7">যেকোনো অর্ডার-সংক্রান্ত সমস্যার জন্য Telegram-এ অর্ডারের স্ক্রিনশট এবং পেমেন্টের ট্রানজেকশন আইডি লিখে মেসেজ দিন।</div></div>');
    // নোটিশের পরে হোম পেজের Contact Us থেকে একদম নিচ পর্যন্ত অংশের কপি
    var h = document.querySelector('#siteFooter .wrap>h2');
    if (h) {
      var ft = document.createElement('footer'); ft.style.cssText = 'margin:0;padding:0;border:0';
      for (var n = h; n; n = n.nextElementSibling) ft.appendChild(n.cloneNode(true));
      ac.querySelector(':scope>.pf-root').appendChild(ft);
    }
    var S = { pending: 'PENDING', waiting: 'VERIFYING', approved: 'COMPLETED', rejected: 'REJECTED' };
    var td = 'border:1px solid #e5e7eb;padding:18px 4px;', th = td + 'background:#e5e7eb;color:#475569;font-weight:600';
    var total = d.history.reduce(function (n, t) { return n + (t.status === 'approved' ? t.amount : 0); }, 0);
    swap(tr, '<div style="background:#fff;color:#1f2937;border:1px solid #e5e7eb"><h3 style="margin:0;padding:18px">▤ &nbsp;All Transaction</h3><table style="width:100%;table-layout:fixed;border-collapse:collapse;text-align:center;font-size:15px"><tr><th style="' + th + ';width:38%">NUMBER</th><th style="' + th + ';width:27%">AMOUNT</th><th style="' + th + '">STATUS</th></tr>' +
      d.history.map(function (t) { return '<tr><td style="' + td + 'color:#f87171;word-break:break-all">' + esc(t.number || t.trx) + '</td><td style="' + td + '">' + t.amount + '</td><td style="' + td + 'font-size:13px">' + S[t.status] + '</td></tr>'; }).join('') +
      '<tr><td style="' + td + 'text-align:right;font-weight:700">Total:</td><td style="' + td + 'font-weight:700">' + total + '</td><td></td></tr></table></div>');
  }
  function load() {
      var saved = !d && window.jtCache && window.jtCache(u.uid);
      if (saved && saved.history && saved.pin) { d = saved; render(); window.jtReady = true; }
    return u.getIdToken().then(function (t) { return fetch('/api/wallet', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: '{}' }); })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); d = j; render(); window.jtReady = true; var w = document.querySelector('a.wallet'); if (w) w.lastChild.textContent = d.balance + '৳'; }); })
      .catch(function (e) { window.jtReady = true; swap(ac, '<div class="pf">' + esc(e.message) + '</div>'); });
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
