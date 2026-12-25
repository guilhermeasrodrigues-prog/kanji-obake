// Site do 漢字お化け: guarda o jogo no aparelho para abrir sem internet.
// Com internet, sempre busca a versão nova primeiro. Só cuida dos arquivos do próprio site; login e ranking passam direto.
const CACHE = 'kanji-obake';
const scope = self.registration.scope;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(scope, { cache: 'reload' })))); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return;
  const path = req.url.slice(scope.length).split(/[?#]/)[0];
  const page = req.mode === 'navigate' && (path === '' || path === 'index.html'); // só a página do jogo; a de privacidade tem a própria cópia
  const key = page ? scope : req;
  const fresh = () => fetch(req).then((r) => {
    if (!r.ok) return r;
    const copy = r.clone();
    e.waitUntil(caches.open(CACHE).then((c) => c.put(key, copy)));
    return r;
  });
  const saved = () => caches.open(CACHE).then((c) => c.match(key, { ignoreSearch: true }));
  // internet ruim: espera no máximo 4 segundos antes de abrir a cópia guardada
  e.respondWith((async () => {
    const slow = new Promise((ok) => setTimeout(ok, 4000));
    const net = fresh().catch(() => null);
    const first = await Promise.race([net, slow]);
    if (first && first.ok) return first;
    return (await saved()) || (await net) || Response.error();
  })());
});
