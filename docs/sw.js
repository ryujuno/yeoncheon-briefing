// 화면은 저장해 두고(오프라인 열기), 자료(news.json)는 항상 새로 받되 끊기면 저장본 사용
const C = "newsmoeum-v107";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // 화면(HTML)은 브라우저 저장본을 쓰지 않고 매번 새 버전인지 확인
  const nav = e.request.mode === "navigate";
  const rq = nav ? fetch(e.request.url, {cache:"no-cache"}) : fetch(e.request);
  // 저장은 주소 뒤의 ?t= 등을 뺀 이름으로 하나만(자료가 쌓이지 않고, 끊겼을 때 가장 최근 것을 보여 줌)
  const key = nav ? new URL("index.html", self.registration.scope).href : u.origin + u.pathname;
  e.respondWith(rq.then(r => { if (r.ok) { const cp = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(key, cp)).catch(() => {})); } return r; })
    .catch(async () => {
      const m = await caches.match(key); if (!m) return Response.error();
      const h = new Headers(m.headers); h.set("x-saved", "1");   // 저장본임을 앱에 알림
      return new Response(await m.blob(), {status: 200, headers: h});
    }));
});
// 알림을 누르면 열려 있는 앱을 앞으로 가져오고, 없으면 새로 엶
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.hash) || "", base = self.registration.scope;
  e.waitUntil(self.clients.matchAll({type:"window", includeUncontrolled:true}).then(async ws => {
    const w = ws.find(c => c.url.startsWith(base) && !c.url.startsWith(base + "lab/"));
    if (w){ if (go) w.postMessage({go}); return w.focus(); }
    return self.clients.openWindow(base + (go ? "#" + encodeURIComponent(go) : ""));
  }));
});
