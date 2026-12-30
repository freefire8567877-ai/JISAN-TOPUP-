(function () {
  var nav = document.querySelector('.nav'), prompt = window.jtBip || null, onReady = null, installed = matchMedia('(display-mode: standalone)').matches;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(function () {});
  // লগইনের আগের মেনু বার
  var g = document.createElement('nav'); g.id = 'gnav'; g.className = 'nav'; g.hidden = true;
  var item = function (key, href, label, d) { return '<a data-g="' + key + '" href="' + href + '"><svg viewBox="0 0 24 24" style="width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="' + d + '"/></svg>' + label + '</a>'; };
  g.innerHTML = item('home', '#', 'Home', 'M3 11l9-8 9 8v10h-6v-6H9v6H3z') + item('tut', '#', 'Tutorial', 'M3 5h18v14H3zM10 9l5 3-5 3z') +
    item('top', '#login', 'TopUp', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z') + item('help', '#contact-us', 'Contact Us', 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3z');
  g.style.gridTemplateColumns = 'repeat(4,1fr)';
  if (nav) nav.parentNode.insertBefore(g, nav.nextSibling);
  var wallet = document.querySelector('header a.wallet'), av = document.getElementById('avBtn'), login = document.createElement('a');
  login.id = 'glogin'; login.href = '#login'; login.textContent = 'Login'; login.hidden = true;
  login.style.cssText = 'padding:12px 30px;border-radius:10px;background:#1250bd;color:#fff;font-weight:800;font-size:18px';
  if (wallet) wallet.parentNode.appendChild(login);
  function guest(yes) {
    login.hidden = !yes; login.style.display = yes ? 'inline-block' : 'none';
    if (wallet) wallet.style.display = yes ? 'none' : ''; if (av) av.style.display = yes ? 'none' : '';
    if (!nav) return; g.hidden = !yes; g.style.display = yes ? 'grid' : 'none'; nav.style.display = yes ? 'none' : ''; }
  function mark() { [].forEach.call(g.children, function (a) { a.classList.toggle('on', (a.dataset.g === 'home' && !location.hash.slice(1)) || (a.dataset.g === 'help' && location.hash === '#contact-us')); }); }
  addEventListener('hashchange', mark); mark();
  guest(localStorage.getItem('jt_in') !== '1');
  var t = setInterval(function () {
    if (!window.firebase || !firebase.apps || !firebase.apps.length || !firebase.auth) return;
    clearInterval(t);
    firebase.auth().onAuthStateChanged(function (u) { localStorage.setItem('jt_in', u ? '1' : '0'); guest(!u); });
  }, 300);
  // অ্যাপ ইনস্টল কার্ড
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); prompt = e; if (onReady) onReady(); });
  if (installed || localStorage.getItem('jt_noapp') || sessionStorage.getItem('jt_appseen')) return;
  var card = document.createElement('div');
  card.style.cssText = 'position:fixed;left:10px;width:max-content;bottom:calc(92px + env(safe-area-inset-bottom,0px));max-width:calc(100% - 96px);z-index:60;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:14px;padding:8px 10px;display:flex;align-items:center;gap:9px;box-shadow:0 8px 24px rgba(15,23,42,.2)';
  card.innerHTML = '<img src="/jisan-app-192.png" alt="" style="width:36px;height:36px;border-radius:9px;flex:none"><b style="font-size:13px;white-space:nowrap">JISAN TOPUP</b>' +
    '<a id="appGet" href="#install" style="flex:none;padding:9px 14px;border-radius:9px;background:#0a0a8f;color:#fff;font-weight:700;font-size:13px">Install</a><button type="button" data-x aria-label="Close" style="flex:none;width:30px;height:30px;border:0;background:none;color:#64748b;font-size:20px">×</button>';
  addEventListener('appinstalled', function () { card.remove(); });
  card.addEventListener('click', function (e) {
    if (e.target.closest('[data-x]')) { localStorage.setItem('jt_noapp', '1'); return card.remove(); }
    var a = e.target.closest('#appGet'); if (!a || a.getAttribute('href') !== '#install') return; // APK লিংক থাকলে সেটাই খুলবে
    e.preventDefault();
    var manual = function () { onReady = null; a.textContent = 'Install'; alert('Chrome-এর মেনু (⋮) থেকে "Add to Home screen" বা "Install app" চাপুন।'); };
    var run = function () { onReady = null; prompt.prompt(); prompt = null; card.remove(); };
    if (prompt) return run();
    // Chrome তৈরি না হওয়া পর্যন্ত একটু অপেক্ষা; তৈরি হলে বাটনে আরেক চাপ লাগবে
    a.textContent = 'Wait...';
    var wait = setTimeout(manual, 5000);
    onReady = function () { clearTimeout(wait); onReady = null; a.textContent = 'Tap again'; };
  });
  setTimeout(function () { document.body.appendChild(card); sessionStorage.setItem('jt_appseen', '1'); }, 2500);
  // চাপলে কোথাও যায় না এমন বক্স হালকা উপরে উঠবে
  document.addEventListener('click', function (e) {
    if (e.target.closest('a,button,input,select,textarea,label,[role="button"],[data-open]')) return;
    var box = e.target.closest('#orView .or-root>div,.or-card,.or-empty,.rk-row,.pf-row,.pf,.pv-hero,.pv-box,.tile,.rc');
    if (box && box.animate) box.animate([{ translate: '0 0' }, { translate: '0 -9px', offset: 0.4 }, { translate: '0 0' }], { duration: 450, easing: 'ease-out' });
  });
})();
