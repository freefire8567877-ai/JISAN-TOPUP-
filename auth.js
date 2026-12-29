(function () {
  var $ = function (id) { return document.getElementById(id); };
  var cfg = window.firebase_config, auth = null, ready = false;
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 3000); }
  var box = document.createElement('div');
  var S = 'width:100%;box-sizing:border-box;padding:14px;margin-top:10px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px';
  box.innerHTML = '<p style="text-align:center;margin:16px 0 4px;opacity:.6">অথবা</p><input id="emMail" type="email" placeholder="জিমেইল" style="' + S + '"><input id="emPass" type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" style="' + S + '">' +
    '<button type="button" id="emIn" style="' + S + ';border:0;background:#2563eb;color:#fff;font-weight:700">লগ ইন</button>' +
    '<button type="button" id="emUp" style="' + S + ';background:none;color:#2563eb;font-weight:700">নতুন অ্যাকাউন্ট খুলুন</button>' +
    '<button type="button" id="emForgot" style="' + S + ';border:0;background:none;color:#64748b">পাসওয়ার্ড ভুলে গেছেন?</button>';
  $('lgGoogle').after(box);
  function need() { if (!auth) toast('লগইন এখনো চালু হয়নি'); return !!auth; }
  var errs = { 'auth/invalid-credential': 'জিমেইল বা পাসওয়ার্ড ঠিক নেই', 'auth/email-already-in-use': 'এই জিমেইলে অ্যাকাউন্ট আছে, লগ ইন করুন', 'auth/weak-password': 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর দিন', 'auth/invalid-email': 'সঠিক জিমেইল দিন' };
  function run(p) { p.catch(function (e) { toast(errs[e.code] || 'সমস্যা হয়েছে: ' + e.code); }); }
  function creds(method) { if (need()) run(auth[method]($('emMail').value.trim(), $('emPass').value)); }
  $('emIn').onclick = function () { creds('signInWithEmailAndPassword'); };
  $('emUp').onclick = function () { creds('createUserWithEmailAndPassword'); };
  $('emForgot').onclick = function () { if (need()) run(auth.sendPasswordResetEmail($('emMail').value.trim()).then(function () { toast('রিসেট লিংক ইমেইলে পাঠানো হয়েছে'); })); };
  $('lgGoogle').onclick = function () { if (need()) run(auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())); };
  // লগইন ছাড়া কোনো প্যাকেজে চাপ দিলে সরাসরি লগইন পেজ
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.pk')) return;
    var guest = ready ? !auth.currentUser : localStorage.getItem('jt_in') !== '1';
    if (!guest) return;
    e.preventDefault(); e.stopImmediatePropagation(); location.hash = 'login';
  }, true);
  if (!cfg) return;

  var locked = ['#account', '#add-money', '#my-orders', '#my-codes', '#my-transaction'];
  function gate() { if (auth && !auth.currentUser && locked.indexOf(location.hash) !== -1) location.replace('#login'); }
  function load(n, done) {
    var s = document.createElement('script'); s.src = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-' + n + '-compat.js';
    s.onload = done; s.onerror = function () { toast('লগইন লোড হয়নি, ইন্টারনেট দেখুন'); }; document.head.appendChild(s);
  }
  load('app', function () { load('auth', function () {
    firebase.initializeApp(cfg); auth = firebase.auth();
    auth.onAuthStateChanged(function (u) {
      if (u && location.hash === '#login') location.hash = '';
      if (!u) gate();
      if (!ready) { ready = true; window.addEventListener('hashchange', gate); }
    });
  }); });
})();
