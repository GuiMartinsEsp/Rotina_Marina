// Guarda o app inteiro no aparelho. Cada versão é baixada por completo antes de valer, para nunca misturar
// arquivos de versões diferentes. CACHE e SHELL são escritos por tools/update-sw.mjs: rode antes de publicar.
const CACHE = "rotina-marina-be94453c8b28";
const SHELL = [
  "./",
  "css/base.css",
  "css/day.css",
  "css/food.css",
  "css/navigation.css",
  "css/sheets.css",
  "css/shopping.css",
  "fonts/nunito.woff2",
  "icons/apple-touch-icon.png",
  "icons/favicon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "index.html",
  "js/alerts.js",
  "js/domain/calendar.js",
  "js/domain/cities.js",
  "js/domain/dates.js",
  "js/domain/day-plan.js",
  "js/domain/duration.js",
  "js/domain/groceries.js",
  "js/domain/meals.js",
  "js/domain/quick-entry.js",
  "js/domain/text.js",
  "js/domain/trips.js",
  "js/github-file.js",
  "js/main.js",
  "js/store.js",
  "js/sync.js",
  "js/ui/alerts-sheet.js",
  "js/ui/day-view.js",
  "js/ui/dock.js",
  "js/ui/dom.js",
  "js/ui/food-sheets.js",
  "js/ui/food-state.js",
  "js/ui/food-view.js",
  "js/ui/gestures.js",
  "js/ui/header.js",
  "js/ui/icons.js",
  "js/ui/inbox-sheet.js",
  "js/ui/item-sheet.js",
  "js/ui/pickers.js",
  "js/ui/search-sheet.js",
  "js/ui/sheet.js",
  "js/ui/shopping-view.js",
  "js/ui/sync-sheet.js",
  "js/ui/task-sheet.js",
  "js/ui/toast.js",
  "js/ui/view-state.js",
  "js/updates.js",
  "manifest.webmanifest"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))
    .then(() => self.skipWaiting()));
});

// Apaga só as cópias antigas deste app: os outros apps em guimartinsesp.github.io dividem o mesmo espaço de cache.
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("rotina-marina-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then(c => c.match(e.request, { ignoreSearch: true }))
    .then(hit => hit || fetch(e.request)));
});

// avisos das atividades (enviados pelo GitHub Actions, .github/avisos/enviar.mjs)
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: e.data ? e.data.text() : "Rotina" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Rotina", {
    body: d.body || "", tag: d.tag, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: d.url || "./" }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => x.url.startsWith(self.registration.scope));
    if (c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
