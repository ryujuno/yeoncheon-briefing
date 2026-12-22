// 화면은 저장해 두고(오프라인 열기), 자료(news.json)는 항상 새로 받되 끊기면 저장본 사용
const C = "newsmoeum-v68";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // 화면(HTML)은 브라우저 저장본을 쓰지 않고 매번 새 버전인지 확인
  const rq = e.request.mode === "navigate" ? fetch(e.request.url, {cache:"no-cache"}) : fetch(e.request);
  e.respondWith(rq.then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request)));
});
