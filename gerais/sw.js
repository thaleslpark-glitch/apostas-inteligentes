// Service worker: permite instalar o app na tela inicial, abrir sem internet e mostrar notificações.
// Nunca guarda as chamadas da API de odds, só os arquivos do próprio app.
const CACHE = "gerais-v1-6";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
});

// Só apaga as cópias antigas DESTE app: no github.io todos os apps e jogos dividem o mesmo domínio e a mesma lista de caches
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("gerais-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Sempre tenta a versão mais nova na rede; usa a cópia salva só se estiver sem internet
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // cache:"no-cache" faz o navegador sempre perguntar ao GitHub se há versão nova (ignora a cópia de 10 min)
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" })
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then(ws => ws.length ? ws[0].focus() : self.clients.openWindow("./"))
  );
});
