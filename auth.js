(function () {
  var $ = function (id) { return document.getElementById(id); };
  var cfg = window.firebase_config, auth = null, ready = false;
  function toast(m) { var t = $('toast'); t.textContent = m; t.classList.add('show'); setTimeout(function () { t.classList.remove('show'); }, 3000); }
  var box = document.createElement('div');
  var S = 'width:100%;box-sizing:border-box;padding:14px;margin-top:10px;border:1px solid #cbd5e1;border-radius:12px;font-size:16px';
  box.innerHTML = '<p style="text-align:center;margin:16px 0 4px;opacity:.6">OR</p><input id="emMail" type="email" placeholder="Gmail" style="' + S + '"><input id="emPass" type="password" placeholder="Password" style="' + S + '">' +
    '<button type="button" id="emIn" style="' + S + ';border:0;background:#2563eb;color:#fff;font-weight:700">Login</button>' +
    '<div style="display:flex;justify-content:space-between;margin-top:10px"><button type="button" id="emUp" style="border:0;background:none;padding:4px 0;color:#2563eb;font-weight:700;font-size:13px">Registration</button>' +
    '<button type="button" id="emForgot" style="border:0;background:none;padding:4px 0;color:#64748b;font-size:13px">Forgot password?</button></div>';
  $('lgGoogle').after(box);
  function need() { if (!auth) toast('লগইন এখনো চালু হয়নি'); return !!auth; }
  var errs = { 'auth/invalid-credential': 'জিমেইল বা পাসওয়ার্ড ঠিক নেই', 'auth/email-already-in-use': 'এই জিমেইলে অ্যাকাউন্ট আছে, লগ ইন করুন', 'auth/weak-password': 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর দিন', 'auth/invalid-email': 'সঠিক জিমেইল দিন' };
  function run(p) { p.catch(function (e) { toast(errs[e.code] || 'সমস্যা হয়েছে: ' + e.code); }); }
  function creds(method) { if (need()) run(auth[method]($('emMail').value.trim(), $('emPass').value)); }
  $('emIn').onclick = function () { creds('signInWithEmailAndPassword'); };
  $('emUp').onclick = function () { if (!$('emMail').value || !$('emPass').value) return toast('Enter Gmail and a new password, then tap Registration'); creds('createUserWithEmailAndPassword'); };
  $('emForgot').onclick = function () { if (need()) run(auth.sendPasswordResetEmail($('emMail').value.trim()).then(function () { toast('রিসেট লিংক ইমেইলে পাঠানো হয়েছে'); })); };
  // Google বাটনে চাপার সাথে সাথে পুরো স্ক্রিনে "Please wait...", যাতে জিমেল বাছাইয়ের পর লগইন পেজ আর না দেখায়
  function waitScreen() {
    var w = document.createElement('div'); w.id = 'jt-wait';
    w.style.cssText = 'position:fixed;inset:0;z-index:5000;background:#f4f7fd;color:#0f172a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;font-size:20px';
    w.innerHTML = '<span>Please wait...</span><button type="button" style="visibility:hidden;border:0;background:none;color:#64748b;font-size:15px">বাতিল করুন</button>';
    var b = w.querySelector('button'); b.onclick = function () { w.remove(); };
    setTimeout(function () { b.style.visibility = 'visible'; }, 10000);
    document.body.appendChild(w); return w;
  }
  $('lgGoogle').onclick = function () {
    if (!need()) return;
    var w = waitScreen();
    run(auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(
      function () { setTimeout(function () { w.remove(); }, 800); },
      function (e) { w.remove(); if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') throw e; }
    ));
  };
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
