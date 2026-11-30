// Leitor de Faturas: deixa o app abrir mesmo sem internet.
// Somente recursos públicos são guardados aqui; dados privados usam o cache cifrado por identidade.
const CACHE = "leitor-faturas-v30-capilux-mundo-vivo";
const BASE = ["./app/icons/family-maskable-512.png","./app/icons/capi-180.png","./app/icons/couple-192.png","./app/icons/couple-512.png","./app/icons/capibella-192.png","./app/icons/capi-maskable-512.png","./app/icons/family-192.png","./app/icons/couple-32.png","./app/icons/capi-32.png","./app/icons/capibella-32.png","./app/icons/family-32.png","./app/icons/couple-180.png","./app/icons/family-512.png","./app/icons/capi-512.png","./app/icons/family-180.png","./app/icons/capibella-512.png","./app/icons/capi-192.png","./app/icons/couple-maskable-512.png","./app/icons/capibella-180.png","./app/icons/capibella-maskable-512.png","./assets/characters/capi/corpo_inteiro-revisado.png","./assets/characters/capibella/corpo_inteiro-revisado.png","./assets/characters/capi/corpo_inteiro.png","./assets/characters/capibella/corpo_inteiro.png","./assets/scenarios/grove.svg","./assets/effects/spark.svg","./", "./index.html", "./app/manifest.webmanifest", "./app/icon.svg", "./app/icon-192.png", "./app/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("leitor-faturas-v") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if(url.pathname.startsWith("/api/")) return;
  // a página: busca a versão nova na internet e, sem conexão, usa a guardada
  if (req.mode === "navigate" || (url.origin === location.origin && /\/(index\.html)?$/.test(url.pathname))) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", cp)); return r; }).catch(() => caches.open(CACHE).then(c => c.match("./index.html"))));
    return;
  }
  // bibliotecas (planilha, PDF) e fontes: usa a guardada; se não tiver, baixa e guarda
  if (/cdnjs\.cloudflare\.com|cdn\.sheetjs\.com|fonts\.(googleapis|gstatic)\.com/.test(url.host) || url.origin === location.origin) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req)).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; })));
  }
});
