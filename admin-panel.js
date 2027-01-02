(function () {
  var X = null;
  var CT = { 'telegram-channel': 'Telegram Channel', 'telegram-group': 'Telegram Group', 'youtube-channel': 'YouTube', call: 'Phone Call', messenger: 'Messenger', whatsapp: 'WhatsApp', email: 'Email' };
  function ctOrder() { var o = (X.contact.order || []).filter(function (k) { return CT[k]; }); Object.keys(CT).forEach(function (k) { if (o.indexOf(k) < 0) o.push(k); }); return o; }
  var AP_go;
  var css = document.createElement('style');
  css.textContent = '.s-hd{padding-left:52px!important}#apBtn{position:fixed;left:6px;top:calc(env(safe-area-inset-top,0px) + 12px);z-index:900;width:40px;height:44px;border:0;border-radius:12px;background:#2563eb;color:#fff;font-size:28px;box-shadow:0 8px 20px rgba(37,99,235,.4)}' +
    '#ap{position:fixed;inset:0;z-index:950;background:#eef2f8;color:#0f172a;display:none;flex-direction:column;font-size:14px}#ap.on{display:flex}.apH{display:flex;align-items:center;gap:12px;padding:12px;background:#fff;border-bottom:1px solid #e2e8f0;font-weight:800;font-size:18px}.apH button{border:1px solid #e2e8f0;background:#fff;border-radius:12px;width:42px;height:42px;font-size:22px;color:#0f172a}' +
    '#apMain{flex:1;overflow:auto;padding:14px}#apSide{position:absolute;top:0;bottom:0;left:0;width:250px;background:#fff;overflow:auto;padding:14px;box-shadow:12px 0 40px rgba(15,23,42,.25);display:none}#apSide.on{display:block}#apSide h6{margin:18px 8px 6px;color:#94a3b8;letter-spacing:1px}#apSide a{display:flex;gap:12px;padding:12px;border-radius:12px;font-weight:700;color:#64748b;cursor:pointer}#apSide a.on{background:#dbeafe;color:#1d4ed8}' +
    '.apC{background:#fff;border-radius:18px;padding:15px;margin-bottom:12px;box-shadow:0 6px 18px rgba(15,23,42,.06)}.apG{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}.apG .apC{margin:0}.apC small{color:#64748b;font-weight:700}.apC b.n{display:block;font-size:22px;margin-top:4px}.apT{width:100%;border-collapse:collapse;white-space:nowrap}.apT th{text-align:left;font-size:11px;color:#475569;background:#f8fafc}.apT td,.apT th{padding:11px 9px;border-bottom:1px solid #eef2f7}' +
    '.apP{padding:4px 9px;border-radius:99px;font-size:12px;font-weight:700;background:#eff6ff;color:#1d4ed8}.apb{border:0;border-radius:10px;padding:8px 12px;color:#fff;font-weight:700;background:#2563eb;margin:2px}.apb.g{background:#059669}.apb.r{background:#dc2626}.apb.o{background:#e2e8f0;color:#334155}.apI{width:100%;box-sizing:border-box;padding:11px;border:1px solid #cbd5e1;border-radius:12px;margin:5px 0;font-size:14px;background:#fff;color:#0f172a}';
  document.head.appendChild(css);
  var btn = document.createElement('button'); btn.id = 'apBtn'; btn.textContent = '⋮'; btn.hidden = true; document.body.appendChild(btn);
  var ap = document.createElement('div'); ap.id = 'ap';
  ap.innerHTML = '<div class="apH"><button type="button" data-menu aria-label="Menu">⋮</button><button type="button" data-back aria-label="Back">‹</button><span id="apTitle" style="flex:1"></span><button type="button" data-close aria-label="Close">✕</button></div><div id="apMain"></div><div id="apSide"></div>';
  document.body.appendChild(ap);
  var main = ap.querySelector('#apMain'), side = ap.querySelector('#apSide'), D = null, page = 'Dashboard', filter = 'all', find = '';
  var MENU = [['প্রধান', [['Dashboard', 'ড্যাশবোর্ড', 'M3 12l9-9 9 9M5 10v11h14V10'], ['Orders', 'অর্ডার', 'M4 8h16v12H4zM8 8V5h8v3'], ['Deposits', 'টাকা জমার অনুরোধ', 'M12 4v12M6 12l6 6 6-6']]],
    ['ইউজার ও টাকা', [['Users', 'ইউজার', 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-6 15-6 16 0'], ['Wallet Manager', 'ওয়ালেট', 'M3 6h18v13H3zM16 12h3'], ['Leaderboard', 'সেরা ক্রেতা', 'M5 21V11h4v10M10 21V4h4v17M15 21v-7h4v7']]],
    ['দোকান সাজানো', [['Home Page', 'প্রোডাক্ট ও হোম পেজ', 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'], ['Categories', 'ক্যাটাগরি', 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'], ['Banners', 'স্লাইড ব্যানার', 'M3 5h18v14H3zM3 15l5-5 5 5 3-3 5 5'], ['Notice', 'নোটিস', 'M4 9v6h4l8 5V4L8 9zM19 9v6'], ['Popup', 'পপআপ', 'M5 4h14v16H5zM8 16h8'], ['Logo', 'লোগো', 'M12 3l3 6 6 1-4.500 4 1 7-5.500-3-5.500 3 1-7L3 10l6-1z']]],
    ['অন-অফ', [['Visibility', 'ক্যাটাগরি ও কার্ড অন-অফ', 'M8 7h8a5 5 0 0 1 0 10H8A5 5 0 0 1 8 7zM16 10v4']]], ['সেটিংস', [['Devices', 'ডিভাইস (ফোন লক)', 'M7 2h10v20H7zM11 18h2'], ['Managers', 'ম্যানেজার', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-6 13-6 14 0M19 8v6M16 11h6'], ['Payment Settings', 'পেমেন্ট সেটিংস', 'M3 6h18v12H3zM3 10h18'], ['Links', 'সব লিংক (আলাদা আলাদা)', 'M10 14l4-4M9 7l2-2a4 4 0 0 1 6 6l-2 2M15 17l-2 2a4 4 0 0 1-6-6l2-2'], ['Like API', 'অটো লাইক API', 'M7 11v9H4v-9zM7 11l4-8c2 0 3 1 2 4l-1 3h7l-2 10H7'], ['Help Cards', 'সাপোর্ট কার্ড (২টা)', 'M3 5h8v14H3zM13 5h8v14h-8z'], ['Stock', 'স্টক (চালু/বন্ধ)', 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4'], ['Offers', 'বিশেষ অফার (র‍্যাঙ্ক)', 'M6 11h12v9H6zM9 11V7a3 3 0 0 1 6 0v4'], ['Contact', 'কল, মেসেঞ্জার, WhatsApp', 'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'], ['Support', 'সাপোর্ট ও WhatsApp', 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3z'], ['Activity Logs', 'কাজের তালিকা', 'M12 7v5l3 2M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9z'], ['Logout', 'লগ আউট', 'M9 4H5v16h4M14 8l4 4-4 4M18 12H9']]]];
  var TITLE = {}; MENU.forEach(function (g) { g[1].forEach(function (x) { TITLE[x[0]] = x[1]; }); });
  var fromMenu = false, armed = false, opened = false;
  var EDIT = { 'Categories': 'cats', 'Payment Settings': 'pay', 'Banners': 'banners', 'Popup': 'pop', 'Logo': 'logo' };
  function e(s) { return AP.esc(s); }
  var MG = null, edit = null, adding = false;
  // ম্যানেজার হলে শুধু অন করা অপশনগুলো
  function can(p) { var x = AP.state.perms; if (p === 'Visibility') p = 'Categories'; return p === 'Logout' || !x || (p !== 'Managers' && p !== 'Devices' && x.indexOf(p) > -1); }
  function firstPage() { var out = ''; MENU.forEach(function (g) { g[1].forEach(function (x) { if (!out && x[0] !== 'Home Page' && x[0] !== 'Logout' && !EDIT[x[0]] && can(x[0])) out = x[0]; }); }); return out; }
  var BUILT = [['#topup', 'FREE FIRE TOPUP', [['#ff-likes', 'FF Likes'], ['#uid-topup', 'UID Topup (BD)'], ['#weekly-monthly', 'Weekly/Monthly'], ['#weekly-lite', 'Weekly Lite'], ['#level-up-pass', 'Level Up Pass'], ['#indonesia-server', 'Indonesia Server']]], ['#checker', 'UID CHECKER', [['#uid-checker', 'UID Checker']]]];
  function visibilityPage() {
    var off = AP.state.cfg.off || [];
    var sw = function (key, label, bold) { return '<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #e2e8f0">' + (bold ? '<b>' + e(label) + '</b>' : e(label)) + '<input type="checkbox" data-vis="' + e(key) + '"' + (off.indexOf(key) === -1 ? ' checked' : '') + ' style="width:22px;height:22px;accent-color:#16a34a"></label>'; };
    var all = (AP.state.cfg.cats || []).map(function (c) { return [c.title, c.title, c.items.map(function (i) { return [i.name, i.name]; })]; }).concat(BUILT);
    return '<div class="apC">✅ টিক থাকলে ওয়েবসাইটে দেখাবে, টিক তুললে লুকাবে।</div>' + all.map(function (c) {
      return '<div class="apC">' + sw('cat:' + c[0], '📁 ' + c[1], true) + c[2].map(function (i) { return sw('card:' + i[0], i[1]); }).join('') + '</div>';
    }).join('');
  }
  function saveVisibility(box) {
    var key = box.dataset.vis, off = (AP.state.cfg.off || []).filter(function (k) { return k !== key; });
    if (!box.checked) off.push(key);
    AP.api('/api/admin/off', { off: off }).then(function (cfg) { AP.state.cfg = cfg; AP.toast('সেভ হয়েছে', 'ok'); draw(); }).catch(function (x) { AP.toast(x.message, 'bad'); draw(); });
  }
  var DV = null;
  function deviceSend(body) { AP.api('/api/admin/devices', body).then(function (r) { DV = r; draw(); }).catch(function (x) { AP.toast(x.message, 'bad'); }); }
  function devicesPage() {
    if (!DV) { DV = { devices: [], loading: 1 }; deviceSend({ action: 'list' }); }
    if (DV.loading) return '<div class="apC">লোড হচ্ছে...</div>';
    return '<div class="apC"><b>' + (DV.on ? '🔒 ফোন লক চালু' : '🔓 ফোন লক বন্ধ') + '</b><br><small>চালু থাকলে শুধু নিচের ফোনগুলোতে প্যানেল খুলবে। চালু করলে এই ফোনটা নিজে থেকে যোগ হবে।</small><br>' +
      (DV.on ? act('dvOff', '', 'লক বন্ধ করুন', 'o') : act('dvOn', '', 'এই ফোন যোগ করে লক চালু করুন', 'g')) + '</div>' +
      DV.devices.map(function (d) { return '<div class="apC"><b>📱 ' + e(d.name) + '</b><br><small>' + (d.role === 'admin' ? 'মালিক (অ্যাডমিন)' : 'ম্যানেজার') + (d.mine ? ' · এই ফোন' : '') + '</small><br>' + (d.mine ? '' : act('dvDel', d.id, 'মুছুন', 'o')) + '</div>'; }).join('') +
      '<div class="apC"><b>➕ অন্য ফোন যোগ করুন</b><input class="apI" id="dvN" placeholder="ফোনের নাম (যেমন: রাকিবের ফোন)"><select class="apI" id="dvR"><option value="manager">ম্যানেজারের ফোন</option><option value="admin">আমার আরেকটা ফোন (অ্যাডমিন)</option></select>' + act('dvCode', '', 'কোড বানান', 'g') +
      (DV.code ? '<p>ওই ফোনে ১৫ মিনিটের মধ্যে এই লিংক খুলুন (একবারই চলবে):<br><b style="word-break:break-all;user-select:all">' + e(location.origin) + '/device#' + DV.code + '</b></p>' : '') + '</div>';
  }
  function deviceAction(a, id) {
    if (a === 'dvOn') return deviceSend({ action: 'lock', on: true });
    if (a === 'dvOff') { if (confirm('লক বন্ধ করলে যেকোনো ফোনে লগইন পেজ খুলবে। বন্ধ করবেন?')) deviceSend({ action: 'lock', on: false }); return; }
    if (a === 'dvDel') { if (confirm('এই ফোনটা মুছবেন?')) deviceSend({ action: 'delete', id: id }); return; }
    deviceSend({ action: 'code', name: main.querySelector('#dvN').value, role: main.querySelector('#dvR').value });
  }
  function managersPage() {
    if (!MG) { AP.api('/api/admin/managers', { action: 'list' }).then(function (r) { MG = r.managers; draw(); }).catch(function (x) { MG = []; AP.toast(x.message, 'bad'); draw(); }); return '<div class="apC">লোড হচ্ছে...</div>'; }
    var cur = edit || { email: '', perms: [], active: true };
    var sw = function (attr, on, label) { return '<label style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid #e2e8f0">' + label + '<input type="checkbox" class="mgSw" ' + attr + (on ? ' checked' : '') + '></label>'; };
    var h = '<style>.mgSw{appearance:none;-webkit-appearance:none;flex:none;width:46px;height:26px;border-radius:99px;background:#cbd5e1;position:relative;transition:.2s;margin:0}.mgSw:after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s}.mgSw:checked{background:#16a34a}.mgSw:checked:after{left:23px}</style>' +
      '<div class="apC">ম্যানেজারের লগইন লিংক:<br><b style="word-break:break-all">' + e(location.origin) + '/manager</b></div>' +
      MG.map(function (m) { return '<div class="apC"><b style="word-break:break-all">' + e(m.email) + '</b><br><small>' + (m.active ? '🟢 চালু' : '🔴 বন্ধ') + ' · ' + m.perms.length + 'টা অপশন</small><br>' + act('mgEdit', m.id, 'বদলান') + act('mgDel', m.id, 'মুছুন', 'o') + '</div>'; }).join('') +
      '<button type="button" class="apb" data-act="mgAdd" style="width:100%;padding:14px;font-size:16px;margin:0 0 12px">➕ নতুন ম্যানেজার যোগ করুন</button>' +
      '<div class="apC" id="mgForm"' + (adding || edit ? '' : ' style="display:none"') + '><b>' + (edit ? 'ম্যানেজার বদলান' : 'নতুন ম্যানেজার') + '</b><input class="apI" id="mgE" type="email" placeholder="ম্যানেজারের জিমেল" value="' + e(cur.email) + '"' + (edit ? ' readonly' : '') + '>' +
      '<input class="apI" id="mgP" type="text" autocomplete="off" placeholder="' + (edit ? 'নতুন পাসওয়ার্ড (না বদলালে খালি)' : 'পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)') + '">' + sw('id="mgA"', cur.active, '<b>অ্যাকাউন্ট চালু</b>');
    MENU.forEach(function (g) {
      var list = g[1].filter(function (x) { return x[0] !== 'Logout' && x[0] !== 'Managers' && x[0] !== 'Devices' && x[0] !== 'Visibility'; });
      if (list.length) h += '<h4 style="margin:16px 0 2px">' + g[0] + '</h4>' + list.map(function (x) { return sw('data-perm="' + x[0] + '"', cur.perms.indexOf(x[0]) > -1, x[1]); }).join('');
    });
    return h + '<br>' + act('mgSave', '', 'Save', 'g') + act('mgNew', '', 'বাতিল', 'o') + '</div>';
  }
  function managerAction(a, id) {
    var send = function (body) { AP.api('/api/admin/managers', body).then(function (r) { MG = r.managers; edit = null; adding = false; AP.toast('সেভ হয়েছে', 'ok'); draw(); }).catch(function (x) { AP.toast(x.message, 'bad'); }); };
    if (a === 'mgNew') { edit = null; adding = false; return draw(); }
    if (a === 'mgAdd') { edit = null; adding = true; draw(); return void main.querySelector('#mgForm').scrollIntoView(); }
    if (a === 'mgEdit') { adding = false; edit = MG.filter(function (m) { return m.id === id; })[0]; draw(); return void main.querySelector('#mgE').scrollIntoView(); }
    if (a === 'mgDel') { if (confirm('এই ম্যানেজারকে মুছবেন?')) send({ action: 'delete', id: id }); return; }
    send({ action: 'save', email: main.querySelector('#mgE').value, password: main.querySelector('#mgP').value, active: main.querySelector('#mgA').checked,
      perms: [].filter.call(main.querySelectorAll('[data-perm]'), function (i) { return i.checked; }).map(function (i) { return i.dataset.perm; }) });
  }
  function when(t) { return new Date(t).toLocaleString('en-GB'); }
  function menu() {
    var pend = D ? D.topups.filter(function (t) { return t.status === 'pending' && !t.instant; }).length : 0, ord = D ? D.orders.filter(function (o) { return o.status === 'pending'; }).length + D.topups.filter(function (t) { return t.status === 'pending' && t.instant; }).length : 0;
    side.innerHTML = '<b style="font-size:18px;color:#1d4ed8">JISAN TOPUP</b><br><small>' + (AP.state.perms ? 'MANAGER PANEL' : 'ADMIN PANEL') + '</small>' + MENU.map(function (g) {
      var items = g[1].filter(function (x) { return can(x[0]); });
      return !items.length ? '' : '<h6>' + g[0] + '</h6>' + items.map(function (x) { var n = x[0], c = n === 'Deposits' ? pend : n === 'Orders' ? ord : 0;
        return '<a data-page="' + n + '" class="' + (n === page ? 'on' : '') + '"><svg viewBox="0 0 24 24" style="width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:2"><path d="' + x[2] + '"/></svg>' + x[1] + (c ? ' <span class="apP" style="background:#ef4444;color:#fff;margin-left:auto">' + c + '</span>' : '') + '</a>'; }).join('');
    }).join('');
  }
  function card(l, v) { return '<div class="apC"><small>' + l + '</small><b class="n">' + v + '</b></div>'; }
  function table(head, rows) { return '<div class="apC" style="overflow:auto;padding:6px"><table class="apT"><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>' + (rows.join('') || '<tr><td colspan="' + head.length + '">কিছু নেই</td></tr>') + '</table></div>'; }
  function tr(c) { return '<tr><td>' + c.join('</td><td>') + '</td></tr>'; }
  function act(a, id, text, cls) { return '<button type="button" class="apb ' + (cls || '') + '" data-act="' + a + '" data-id="' + e(id) + '">' + text + '</button>'; }
  function chips(list) { return '<div style="margin-bottom:10px">' + list.map(function (x) { return '<button type="button" class="apb ' + (filter === x ? '' : 'o') + '" data-f="' + x + '">' + x + '</button>'; }).join('') + '</div>'; }
  function sum(a, k) { return a.reduce(function (n, x) { return n + x[k]; }, 0); }
  function bars(items, key, color) {
    var days = [], max = 1;
    for (var i = 6; i >= 0; i--) { var d = new Date(Date.now() - i * 864e5).toDateString(), v = items.filter(function (x) { return new Date(x.at).toDateString() === d; }).reduce(function (n, x) { return n + (key ? x[key] : 1); }, 0); days.push([d.slice(0, 3), v]); max = Math.max(max, v); }
    return '<div style="display:flex;align-items:flex-end;gap:6px;height:120px">' + days.map(function (x) { return '<div style="flex:1;text-align:center"><small>' + x[1] + '</small><div style="height:' + (x[1] / max * 80 + 3) + 'px;background:' + color + ';border-radius:6px"></div><small>' + x[0] + '</small></div>'; }).join('') + '</div>';
  }
  document.addEventListener('change', function (ev) { if (ev.target.dataset && ev.target.dataset.vis !== undefined) saveVisibility(ev.target); });
  function draw() {
    if (page && !can(page)) page = firstPage();
    menu(); ap.querySelector('#apTitle').textContent = TITLE[page] || 'ম্যানেজার প্যানেল'; ap.querySelector('[data-back]').hidden = page === 'Dashboard' || page === firstPage();
    var close = ap.querySelector('[data-close]'); if (close) close.hidden = !can('Home Page');
    if (!page) { main.textContent = AP.state.perms && AP.state.perms.length ? '☰ মেনু থেকে অপশন বাছাই করুন' : 'এখনো কোনো অপশন চালু করা হয়নি'; return; }
    if (page === 'Managers') { main.innerHTML = managersPage(); return; }
    if (page === 'Visibility') { main.innerHTML = visibilityPage(); return; }
    if (page === 'Devices') { main.innerHTML = devicesPage(); return; }
    if (!D && page !== 'Support' && page !== 'Notice' && page !== 'Links' && page !== 'Stock' && page !== 'Offers' && page !== 'Contact' && page !== 'Help Cards' && page !== 'Like API') { main.textContent = 'লোড হচ্ছে...'; return; }
    D = D || { users: [], topups: [], orders: [], logs: [] };
    var U = D.users, T = D.topups, O = D.orders, ok = T.filter(function (t) { return t.status === 'approved'; }), sold = O.filter(function (o) { return o.status !== 'cancelled'; });
    var st = function (s) { return '<span class="apP">' + s + '</span>'; }, h = '';
    if (page === 'Dashboard') h = '<div class="apG">' + card('TOTAL USERS', U.length) + card('TOTAL ORDERS', O.length) + card('PENDING ORDERS', O.filter(function (o) { return o.status === 'pending'; }).length) + card('PENDING DEPOSITS', T.filter(function (t) { return t.status === 'pending'; }).length) + card('TOTAL DEPOSITS', '৳' + sum(ok, 'amount')) + card('TOTAL SALES', '৳' + sum(sold, 'price')) + '</div>' +
      '<div class="apC"><b>Sales (৭ দিন)</b>' + bars(sold, 'price', '#2563eb') + '</div><div class="apC"><b>User Registrations</b>' + bars(U, null, '#10b981') + '</div>' +
      '<div class="apC"><b>Quick Actions</b><br><button type="button" class="apb" data-page="Orders">Orders</button><button type="button" class="apb g" data-page="Deposits">Deposits</button><button type="button" class="apb o" data-page="Users">Users</button></div><b>Recent Orders</b>' + table(['PACKAGE', 'PRICE', 'STATUS'], O.slice(0, 6).map(function (o) { return tr([e(o.pack), '৳' + o.price, st(o.status)]); }));
    else if (page === 'Users') h = '<div class="apC"><input class="apI" data-find placeholder="নাম / ইমেইল / PIN" value="' + e(find) + '"><span class="apP">' + U.length + ' Users</span></div>' + table(['USER', 'PIN', 'BALANCE', 'ORDERS', 'ACTION'], U.filter(function (u) { return (u.name + u.email + u.pin).toLowerCase().indexOf(find.toLowerCase()) !== -1; }).map(function (u) { return tr(['<b>' + e(u.name || '—') + '</b><br><small>' + e(u.email) + '</small>', u.pin, '৳' + u.balance, sold.filter(function (o) { return o.uid === u.uid; }).length, act(u.blocked ? 'unblock' : 'block', u.uid, u.blocked ? 'Unblock' : 'Block', u.blocked ? 'g' : 'r')]); }));
    else if (page === 'Orders') {
      var inst = function (s) { return T.filter(function (t) { return t.instant && t.status === s; }); };
      var icard = function (t) { var i = t.instant; return '<div class="apC" style="border:2px solid #f59e0b"><span class="apP" style="background:#fef3c7;color:#b45309">Instant Pay</span><br><b>' + e(i.item.product) + ' · ' + e(i.item.pack) + ' · ৳' + t.amount + '</b><div>Player ID: <b>' + e(i.player) + '</b></div><div>' + e(t.method) + ' TrxID: <b>' + e(t.trx) + '</b></div><small>' + e(t.email) + ' · ' + when(t.at) + '</small><div style="color:#b91c1c">পেমেন্ট অ্যাপে টাকা ও TrxID মিলিয়ে নিন</div>' + act('confirm', t.id, 'ডায়মন্ড দিয়েছি · Order Complete', 'g') + act('reject', t.id, 'বাতিল', 'r') + '</div>'; };
      var extra = filter === 'all' || filter === 'pending' ? inst('pending') : filter === 'SMS আসেনি' ? inst('waiting') : [];
      h = chips(['all', 'pending', 'completed', 'cancelled', 'SMS আসেনি']) + (inst('waiting').length ? '<div style="margin-bottom:8px">SMS আসেনি: ' + inst('waiting').length + 'টা Instant অর্ডার</div>' : '') + extra.map(icard).join('') + (O.filter(function (o) { return filter === 'all' || o.status === filter; }).map(function (o) { return '<div class="apC"><b>#' + (o.no || '') + ' · ' + e(o.product) + ' · ' + e(o.pack) + ' · ৳' + o.price + '</b><div>Player ID: <b>' + e(o.player) + '</b></div><small>' + e(o.email) + ' · ' + when(o.at) + '</small> ' + st(o.status) + (o.apiNote ? '<div style="font-size:12px;color:#475569;word-break:break-all">' + e(o.apiNote) + '</div>' : '') + (o.status === 'pending' ? '<input class="apI" data-why="' + e(o.id) + '" placeholder="বাতিল করলে কারণ লিখুন">' + act('done', o.id, 'Complete', 'g') + act('cancel', o.id, 'Cancel + টাকা ফেরত', 'r') : o.reason ? '<div>' + e(o.reason) + '</div>' : '') + '</div>'; }).join('') || (extra.length ? '' : '<div class="apC">কোনো অর্ডার নেই</div>'));
    }
    else if (page === 'Deposits') h = chips(['all', 'pending', 'waiting', 'approved', 'rejected']) + table(['USER', 'AMOUNT', 'METHOD', 'TRXID', 'STATUS', 'ACTION'], T.filter(function (t) { return !(t.instant && (t.status === 'pending' || t.status === 'waiting')) && (filter === 'all' ? t.status !== 'waiting' : t.status === filter); }).map(function (t) { return tr([e(t.email), '৳' + t.amount, e(t.method), e(t.trx), st(t.status), t.status === 'pending' || t.status === 'waiting' ? act('approve', t.id, '✓', 'g') + act('reject', t.id, '✕', 'r') : '—']); }));
    else if (page === 'Wallet Manager') h = '<div class="apG">' + card('TOTAL WALLET BALANCE', '৳' + sum(U, 'balance')) + card('TOTAL DEPOSITS', '৳' + sum(ok, 'amount')) + '</div><div class="apC"><b>Manual Wallet Adjustment</b><select class="apI" id="apU">' + U.map(function (u) { return '<option value="' + e(u.uid) + '">' + e(u.email) + ' — ৳' + u.balance + '</option>'; }).join('') + '</select><select class="apI" id="apType"><option value="credit">Credit (+)</option><option value="debit">Debit (−)</option></select><input class="apI" id="apAmt" type="number" placeholder="Amount"><input class="apI" id="apWhy" placeholder="কারণ (বাধ্যতামূলক)">' + act('adjust', '', 'Apply Adjustment') + '</div><b>Transaction History</b>' + table(['USER', 'AMOUNT', 'METHOD', 'STATUS'], T.map(function (t) { return tr([e(t.email), '৳' + t.amount, e(t.method), st(t.status)]); }));
    else if (page === 'Leaderboard') h = table(['RANK', 'USER', 'TOTAL SPENT'], U.map(function (u) { return [u, sum(sold.filter(function (o) { return o.uid === u.uid; }), 'price')]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 100).map(function (x, i) { return tr(['#' + (i + 1), e(x[0].name || x[0].email), '৳' + x[1]]); }));
    else if (page === 'Links') {
      var g = '';
      h = '<div class="apC">টিক তুলে Save করলে ওই বাটন সাইটে দেখা যাবে না। লিংক খালি রাখলে আগের সাধারণ লিংক থাকবে।</div><div class="apC">' + (AP.state.cfg.slots || []).map(function (s) { var head = s.group !== g ? '<h4 style="margin:14px 0 4px">' + e(g = s.group) + '</h4>' : ''; return head + '<label style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><small>' + e(s.label) + '</small><span><input type="checkbox" data-on="' + s.key + '" style="width:20px;height:20px;vertical-align:-4px"' + (s.on ? ' checked' : '') + '> চালু</span></label><input class="apI" type="url" data-slot="' + s.key + '" value="' + e(s.url) + '" placeholder="https://...">'; }).join('') + '<button type="button" class="apb g" data-ls style="width:100%">সব লিংক Save</button></div>';
    }
    else if (page === 'Like API') {
      h = '<div class="apC"><b>অটো লাইক API লিংক</b><input class="apI" id="apLike" placeholder="https://...uid={uid}&userkey=..." autocomplete="off"><button type="button" class="apb g" data-like>Save</button><br><small>UID-র জায়গায় {uid} থাকতে হবে। খালি রেখে Save করলে অটো বন্ধ। শুধু 200 লাইকের প্যাকেজে চলবে।</small></div>';
      setTimeout(function () { AP.api('/api/admin/pay', { action: 'likeapi' }).then(function (r) { var i = main.querySelector('#apLike'); if (i && !i.value) i.value = r.url; }).catch(function (x) { AP.toast(x.message, 'bad'); }); });
    }
    else if (page === 'Help Cards') h = AP.state.cfg.help.map(function (c, i) { return '<div class="apC" data-hc="' + i + '" data-img="' + e(c.img) + '"><b>কার্ড ' + (i + 1) + '</b><input class="apI" data-n value="' + e(c.name) + '" placeholder="নাম"><input class="apI" data-u value="' + e(c.url) + '" placeholder="লিংক"><input class="apI" type="file" accept="image/png,image/jpeg,image/webp"><small>' + (c.img ? '✓ ছবি আছে' : 'ছবি নেই') + '</small></div>'; }).join('') + '<button type="button" class="apb g" data-hs style="width:100%">Save</button>';
    else if (page === 'Stock' || page === 'Offers' || page === 'Contact') {
      if (!X) { h = '<div class="apC">লোড হচ্ছে...</div>'; AP.api('/api/admin/extra', {}).then(function (r) { X = r; draw(); }).catch(function (x) { AP.toast(x.message, 'bad'); }); }
      else if (page === 'Stock') h = '<div class="apC">টিক থাকলে চালু। টিক তুলে দিলে "Out of stock" দেখাবে।</div>' + X.products.map(function (p) { return '<div class="apC"><b>' + e(p.name) + '</b>' + p.packs.map(function (k) { return '<label style="display:flex;justify-content:space-between;padding:9px 0;border-top:1px solid #eef2f7"><span>' + e(k.label) + ' · ৳' + k.price + '</span><input type="checkbox" data-sk="' + e(k.key) + '" style="width:22px;height:22px"' + (X.out.indexOf(k.key) === -1 ? ' checked' : '') + '></label>'; }).join('') + '</div>'; }).join('');
      else if (page === 'Offers') h = '<div class="apC">টার্গেট দিলে কার্ডটা লক থাকবে। মোট ডিপোজিট ওই টাকা হলে খুলবে। খালি রাখলে সবার জন্য খোলা।</div>' + X.products.filter(function (p) { return p.custom; }).map(function (p) { var o = X.offers[p.name] || {}; return '<div class="apC" data-of="' + e(p.name) + '"><b>' + e(p.name) + '</b><input class="apI" type="number" data-tg value="' + (o.target || '') + '" placeholder="আনলক টার্গেট (৳), যেমন 10000"><label><input type="checkbox" data-mo' + (o.monthly || !o.target ? ' checked' : '') + '> মাসে একবার</label></div>'; }).join('') + '<button type="button" class="apb g" data-ofs style="width:100%">Save</button>';
      else h = '<div class="apC">' + [['phone', 'কল করার নম্বর'], ['messenger', 'Messenger লিংক'], ['whatsapp', 'WhatsApp নম্বর'], ['email', 'সাপোর্ট ইমেইল']].map(function (f) { return '<small>' + f[1] + '</small><input class="apI" data-ct="' + f[0] + '" value="' + e(X.contact[f[0]] || '') + '">'; }).join('') + '<button type="button" class="apb g" data-cts style="width:100%">Save</button><br><small>খালি রাখলে Contact Us পেজে দেখাবে না</small></div><div class="apC"><b>সাজানোর ক্রম</b>' + ctOrder().map(function (k, i) { return '<div style="display:flex;align-items:center;gap:8px;border-top:1px solid #eef2f7;padding:6px 0"><span style="flex:1">' + (i + 1) + '. ' + CT[k] + '</span><button type="button" class="apb o" data-mv="' + k + '" data-dir="-1">▲</button><button type="button" class="apb o" data-mv="' + k + '" data-dir="1">▼</button></div>'; }).join('') + '</div>';
    }
    else if (page === 'Notice') h = '<div class="apC"><b>হোম পেজের নোটিস</b><textarea class="apI" id="apNt" rows="4" maxlength="300">' + e(AP.state.cfg.notice) + '</textarea><button type="button" class="apb g" data-nt>Save</button><br><small>খালি রেখে Save করলে নোটিস বার বন্ধ হবে</small></div>';
    else if (page === 'Support') h = '<div class="apC"><b>WhatsApp নম্বর</b><input class="apI" id="apWa" inputmode="tel" placeholder="01XXXXXXXXX" value="' + e(AP.state.cfg.wa || '') + '"><button type="button" class="apb g" data-wa>Save</button><br><small>খালি রেখে Save করলে সাইট থেকে সরে যাবে</small></div><div class="apC"><b>Telegram ও YouTube লিংক</b><br><button type="button" class="apb" data-links="0">Telegram</button><button type="button" class="apb" data-links="1">Join Group</button><button type="button" class="apb" data-links="2">YouTube</button></div>';
    else h = table(['TYPE', 'MESSAGE', 'TIME'], D.logs.map(function (l) { return tr([st(e(l.type)), e(l.msg), when(l.at)]); }));
    main.innerHTML = h;
  }
  function load() { return AP.api('/api/admin/pay', { action: 'dash' }).then(function (d) { D = d; draw(); }).catch(function (x) { main.textContent = x.message; }); }
  function openEditor(sel) { ap.classList.remove('on'); var el = document.querySelector(sel); if (el) { fromMenu = true; el.click(); } }
  function go(p) {
    side.classList.remove('on');
    if (p === 'Logout') { localStorage.removeItem(AP.state.perms ? 'ffx_mgr_token' : 'ffx_admin_token'); return location.reload(); }
    if (!can(p)) return;
    if (p === 'Devices') DV = null;
    if (p === 'Managers') { MG = null; edit = null; adding = false; }
    if (p === 'Home Page') return ap.classList.remove('on');
    // পেমেন্ট সেটিংসের কোনো বাটন পেজে নেই, তাই সরাসরি খোলা হয়
    if (p === 'Payment Settings') { ap.classList.remove('on'); fromMenu = true; return AP.editPay(); }
    if (EDIT[p]) return openEditor('[data-edit="' + EDIT[p] + '"]');
    X = null; page = p; filter = 'all'; main.scrollTop = 0; draw();
  }
  // এক ধাপ পেছনে (উপরের বাটন ও ফোনের Back দুটোতেই)
  function back() {
    var sh = document.getElementById('sheet');
    if (sh) sh.querySelector('.sh-h .ib').click();
    else if (side.classList.contains('on')) side.classList.remove('on');
    else if (ap.classList.contains('on')) { var h = can('Dashboard') ? 'Dashboard' : firstPage(); if (h && page !== h) go(h); else if (can('Home Page')) ap.classList.remove('on'); }
  }
  addEventListener('popstate', function () { armed = false; back(); });
  btn.onclick = function () { ap.classList.add('on'); side.classList.add('on'); draw(); load(); };
  ap.onclick = function (ev) {
    var t = ev.target.closest('[data-menu],[data-back],[data-close],[data-page],[data-f],[data-act],[data-wa],[data-nt],[data-ls],[data-like],[data-ofs],[data-cts],[data-mv],[data-hs],[data-links]');
    if (!t) { if (!ev.target.closest('#apSide')) side.classList.remove('on'); return; }
    if (t.hasAttribute('data-menu')) return side.classList.toggle('on');
    if (t.hasAttribute('data-back')) { side.classList.remove('on'); return back(); }
    if (t.hasAttribute('data-close')) { side.classList.remove('on'); if (can('Home Page')) ap.classList.remove('on'); return; }
    if (t.hasAttribute('data-ls')) { var all = {}; [].forEach.call(main.querySelectorAll('[data-slot]'), function (i) { all[i.dataset.slot] = i.value; });
      var off = [].filter.call(main.querySelectorAll('[data-on]'), function (i) { return !i.checked; }).map(function (i) { return i.dataset.on; });
      return void AP.api('/api/admin/links', { links: all, off: off }).then(function (c) { AP.state.cfg = c; draw(); AP.toast('সেভ হয়েছে', 'ok'); }).catch(function (x) { AP.toast(x.message, 'bad'); }); }
    if (t.hasAttribute('data-like')) return void AP.api('/api/admin/pay', { action: 'likeapi', url: main.querySelector('#apLike').value }).then(function () { AP.toast('সেভ হয়েছে', 'ok'); }).catch(function (x) { AP.toast(x.message, 'bad'); });
    if (t.hasAttribute('data-hs')) {
      t.disabled = true;
      var jobs = [].map.call(main.querySelectorAll('[data-hc]'), function (b) {
        var c = { name: b.querySelector('[data-n]').value, url: b.querySelector('[data-u]').value, img: b.dataset.img }, f = b.querySelector('[type=file]').files[0];
        if (!f) return Promise.resolve(c);
        return new Promise(function (ok, bad) { var im = new Image(); im.onload = function () { var s = Math.min(1, 600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * s; cv.height = im.height * s; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); c.dataUrl = cv.toDataURL('image/jpeg', 0.85); ok(c); }; im.onerror = function () { bad(new Error('ছবিটা খোলা যায়নি')); }; im.src = URL.createObjectURL(f); });
      });
      return void Promise.all(jobs).then(function (cards) { return AP.api('/api/admin/helpcards', { cards: cards }); }).then(function (c) { AP.state.cfg = c; draw(); AP.toast('সেভ হয়েছে', 'ok'); }).catch(function (x) { AP.toast(x.message, 'bad'); t.disabled = false; });
    }
    var saveX = function (body) { AP.api('/api/admin/extra', body).then(function (r) { X = r; AP.toast('সেভ হয়েছে', 'ok'); draw(); }).catch(function (x) { AP.toast(x.message, 'bad'); }); };
    if (t.hasAttribute('data-mv')) { var o = ctOrder(), i = o.indexOf(t.dataset.mv), j = i + Number(t.dataset.dir); if (j < 0 || j >= o.length) return; o[i] = o[j]; o[j] = t.dataset.mv; return void saveX({ contact: Object.assign({}, X.contact, { order: o }) }); }
    if (t.hasAttribute('data-ofs')) { var of = {}; [].forEach.call(main.querySelectorAll('[data-of]'), function (c) { of[c.dataset.of] = { target: c.querySelector('[data-tg]').value, monthly: c.querySelector('[data-mo]').checked }; }); return void saveX({ offers: of }); }
    if (t.hasAttribute('data-cts')) { var ct = {}; [].forEach.call(main.querySelectorAll('[data-ct]'), function (i) { ct[i.dataset.ct] = i.value; }); ct.order = ctOrder(); return void saveX({ contact: ct }); }
    if (t.hasAttribute('data-nt')) return void AP.api('/api/admin/notice', { text: main.querySelector('#apNt').value }).then(function (c) { AP.state.cfg = c; draw(); AP.toast('সেভ হয়েছে', 'ok'); }).catch(function (x) { AP.toast(x.message, 'bad'); });
    if (t.hasAttribute('data-links')) return openEditor('[data-edit="q' + t.dataset.links + '"]');
    if (t.hasAttribute('data-wa')) return void AP.api('/api/admin/support', { whatsapp: main.querySelector('#apWa').value }).then(function (c) { AP.state.cfg = c; draw(); AP.toast('সেভ হয়েছে', 'ok'); }).catch(function (x) { AP.toast(x.message, 'bad'); });
    if (t.dataset.page) return go(t.dataset.page);
    if (t.dataset.f) { filter = t.dataset.f; return draw(); }
    var a = t.dataset.act, id = t.dataset.id, body = { action: a, id: id }, v = function (s) { var n = main.querySelector(s); return n ? n.value : ''; };
    if (a && a.indexOf('dv') === 0) return deviceAction(a, id);
    if (a && a.indexOf('mg') === 0) return managerAction(a, id);
    if (a === 'block' || a === 'unblock') body = { action: 'block', uid: id, blocked: a === 'block' };
    if (a === 'adjust') body = { action: a, uid: v('#apU'), type: v('#apType'), amount: v('#apAmt'), reason: v('#apWhy') };
    if (a === 'confirm') body = { action: 'approve', id: id, complete: true };
    if (a === 'cancel') body.reason = v('[data-why="' + id + '"]');
    if (!confirm('নিশ্চিত?')) return;
    t.disabled = true;
    AP.api('/api/admin/pay', body).then(function () { AP.toast('হয়ে গেছে', 'ok'); return load(); }).catch(function (x) { AP.toast(x.message, 'bad'); t.disabled = false; });
  };
  main.onchange = function (ev) {
    if (!ev.target.hasAttribute('data-sk')) return;
    var out = [].filter.call(main.querySelectorAll('[data-sk]'), function (i) { return !i.checked; }).map(function (i) { return i.dataset.sk; });
    AP.api('/api/admin/extra', { stock: out }).then(function (r) { X = r; AP.toast('সেভ হয়েছে', 'ok'); }).catch(function (x) { AP.toast(x.message, 'bad'); ev.target.checked = !ev.target.checked; });
  };
  main.oninput = function (ev) { if (ev.target.hasAttribute('data-find')) { find = ev.target.value; draw(); var i = main.querySelector('[data-find]'); i.focus(); i.setSelectionRange(find.length, find.length); } };
  AP_go = function (p) { if (!can(p)) return; ap.classList.add('on'); side.classList.remove('on'); page = p; draw(); load(); };
  setInterval(function () {
    if (window.AP) AP.go = AP_go;
    // সাইটের মতো শিরোনামের শেষ শব্দ নীল
    [].forEach.call(document.querySelectorAll('.s-sec h3'), function (h) { var w = h.textContent.trim().split(/\s+/); if (h.querySelector('b') || w.length < 2) return; var b = document.createElement('b'); b.textContent = w.pop(); h.textContent = w.join(' ') + ' '; h.appendChild(b); });
    var ready = window.AP && AP.state.cfg, sh = document.getElementById('sheet');
    // লগইনের পর প্রথমেই ড্যাশবোর্ড
    if (ready && !opened) { opened = true; ap.classList.add('on'); draw(); load(); }
    if (sh && !sh.querySelector('[data-bk]')) {
      var h = sh.querySelector('.sh-h'), x = document.createElement('button'); x.type = 'button'; x.setAttribute('data-bk', ''); x.textContent = '← ফিরে যান'; x.className = 'btn sm';
      x.onclick = back; h.insertBefore(x, h.firstChild);
    }
    if (!sh && fromMenu) { fromMenu = false; ap.classList.add('on'); draw(); load(); }
    if (ready && !armed && (sh || ap.classList.contains('on'))) { armed = true; history.pushState({ ap: 1 }, ''); }
    btn.hidden = !ready || ap.classList.contains('on') || !!sh;
  }, 300);
})();
