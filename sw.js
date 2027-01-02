// ফোনে সেভ করা কপি দিয়ে পেজ দ্রুত খোলে। নেট দেরি করলে আধা সেকেন্ড পরেই সেভ করা কপি দেখায়
var CACHE = 'jt-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (/^\/(api|admin|manager|device)/.test(u.pathname) || /admin/.test(u.pathname)) return;
  var page = r.mode === 'navigate' && (u.pathname === '/' || u.pathname === '/FFX.html');
  var img = /\.(png|jpe?g|webp|gif|ico)$/i.test(u.pathname), js = /\.js$/i.test(u.pathname);
  if (!page && !img && !js) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(r).then(function (old) {
      var net = fetch(r).then(function (res) { if (res.ok && !res.redirected) c.put(r, res.clone()); return res; });
      e.waitUntil(net.catch(function () {}));
      if (!old) return net;
      if (img) return old;
      return Promise.race([net.catch(function () { return old; }), new Promise(function (ok) { setTimeout(function () { ok(old); }, 500); })]);
    });
  }));
});
