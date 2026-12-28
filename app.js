(function () {
  var nav = document.querySelector('.nav'), prompt = null, installed = matchMedia('(display-mode: standalone)').matches;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(function () {});
  // লগইনের আগের মেনু বার
  var g = document.createElement('nav'); g.id = 'gnav'; g.className = 'nav'; g.hidden = true;
  var item = function (key, href, label, d) { return '<a data-g="' + key + '" href="' + href + '"><svg viewBox="0 0 24 24" style="width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="' + d + '"/></svg>' + label + '</a>'; };
  g.innerHTML = item('home', '#', 'Home', 'M3 11l9-8 9 8v10h-6v-6H9v6H3z') + item('tut', '#', 'Tutorial', 'M3 5h18v14H3zM10 9l5 3-5 3z') +
    item('top', '#login', 'TopUp', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z') + item('help', '#contact-us', 'Contact Us', 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3z');
  g.style.gridTemplateColumns = 'repeat(4,1fr)';
  if (nav) nav.parentNode.insertBefore(g, nav.nextSibling);
  function guest(yes) { if (!nav) return; g.hidden = !yes; g.style.display = yes ? 'grid' : 'none'; nav.style.display = yes ? 'none' : ''; }
  function mark() { [].forEach.call(g.children, function (a) { a.classList.toggle('on', (a.dataset.g === 'home' && !location.hash.slice(1)) || (a.dataset.g === 'help' && location.hash === '#contact-us')); }); }
  addEventListener('hashchange', mark); mark();
  guest(localStorage.getItem('jt_in') !== '1');
  var t = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(t);
    firebase.auth().onAuthStateChanged(function (u) { localStorage.setItem('jt_in', u ? '1' : '0'); guest(!u); });
  }, 300);
  // অ্যাপ ইনস্টল কার্ড
  if (installed || sessionStorage.getItem('jt_noapp')) return;
  var card = document.createElement('div');
  card.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));max-width:480px;margin:auto;z-index:60;background:#fff;color:#0f172a;border-radius:20px;padding:16px;box-shadow:0 12px 40px rgba(15,23,42,.28)';
  card.innerHTML = '<button type="button" data-x aria-label="Close" style="position:absolute;right:-4px;top:-10px;width:36px;height:36px;border-radius:50%;border:1px solid #e2e8f0;background:#fff;color:#475569;font-size:20px">×</button>' +
    '<div style="display:flex;gap:14px;align-items:center"><img src="/app-icon-192.png" alt="" style="width:58px;height:58px;border-radius:14px;border:1px solid #e2e8f0"><div><b style="font-size:16px">JISAN TOPUP ইনস্টল করুন</b><br><small style="color:#64748b">দ্রুত অভিজ্ঞতার জন্য হোম স্ক্রিনে যোগ করুন।</small></div></div>' +
    '<div style="display:flex;gap:10px;margin-top:14px"><button type="button" data-x style="flex:1;border:0;background:none;color:#64748b;font-weight:700">এখন নয়</button><a id="appGet" href="#install" style="flex:2;text-align:center;padding:13px;border-radius:14px;background:#0a0a8f;color:#fff;font-weight:700">⤓ অ্যাপ ইনস্টল করুন</a></div>';
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; });
  addEventListener('appinstalled', function () { card.remove(); });
  card.addEventListener('click', function (e) {
    if (e.target.closest('[data-x]')) { sessionStorage.setItem('jt_noapp', '1'); return card.remove(); }
    var a = e.target.closest('#appGet'); if (!a || a.getAttribute('href') !== '#install') return; // APK লিংক থাকলে সেটাই খুলবে
    e.preventDefault();
    if (prompt) { prompt.prompt(); prompt = null; card.remove(); }
    else alert('Chrome-এর মেনু (⋮) থেকে "Add to Home screen" বা "Install app" চাপুন।');
  });
  setTimeout(function () { document.body.appendChild(card); }, 2500);
})();
