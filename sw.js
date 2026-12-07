/* =====================================================================
   sw.js  ─  앱 설치(PWA)용 서비스 워커
   - 인터넷이 연결돼 있으면 항상 최신 파일을 가져오고, 끊겼을 때만 저장해 둔 파일을 보여줘요.
   - 파일을 고쳐도 따로 손댈 필요가 없어요. (사이트 업데이트 안내도 그대로 작동해요)
   ===================================================================== */
var CACHE = "ngdm-v1";
var CORE = ["./", "index.html", "style.css", "data.js", "site.config.js", "bgm.js", "click.js", "manifest.webmanifest", "images/icon-192.png", "images/icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // 하나라도 없어도 설치가 멈추지 않게 파일마다 따로 저장해요
      return Promise.all(CORE.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.origin !== location.origin) return;                          // 파이어베이스 · 폰트 등 다른 사이트는 건드리지 않아요
  if (req.headers.has("range")) return;                                // 음악 재생(구간 요청)은 그대로
  if (/^(audio|video)$/.test(req.destination)) return;
  if (url.searchParams.has("_u") || url.searchParams.has("preview")) return;   // 업데이트 확인 · 편집기 미리보기는 항상 직접

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || (req.mode === "navigate" ? caches.match("index.html") : undefined);
      });
    })
  );
});
