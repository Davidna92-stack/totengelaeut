/* Hades: Vorrat auf dem Gerät.
   Klang, Musik und Bilder liegen dauerhaft im Vorrat und überstehen jede neue Fassung. Seite und Spieldatei kommen aus dem Netz, der Vorrat springt nur ohne Netz ein.
   WICHTIG: kein skipWaiting. Ein neuer Dienst wartet, bis das Spiel geschlossen ist. Übernimmt er mitten im Laden, brechen auf dem iPhone die laufenden Downloads ab,
   und dem Spiel fehlen Teile (so geschehen in Fassung 19.1). Geänderte Klang- oder Bilddateien bekommen einen neuen Namen, der Vorrat wird nie umbenannt. */
const TON = 'totengelaeut-11', SPIEL = 'hades-spiel';
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== TON && n !== SPIEL).map(n => caches.delete(n)))).catch(() => { }).then(() => self.clients.claim())));
const lege = async (name, key, r) => { try { const c = await caches.open(name); await c.put(key, r); if (name === SPIEL && /spiel-/.test(key)) { const k = (await c.keys()).filter(q => /spiel-/.test(q.url)); for (const q of k.slice(0, -2)) await c.delete(q); } } catch (e) { } };
const aus = async (name, key) => { try { return await (await caches.open(name)).match(key); } catch (e) { } };
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== self.location.origin || q.headers.has('range')) return;
  const key = u.origin + u.pathname, dauer = /\.(mp3|webp|flac|woff|bin|az|astc)$/.test(u.pathname), fest = dauer || /\/spiel-[^/]*$/.test(u.pathname), name = dauer ? TON : SPIEL;
  e.respondWith((async () => {
    if (fest && !/[?&]neu=/.test(u.search)) { const h = await aus(name, key) || (dauer ? await aus(SPIEL, key) : 0); if (h) return h; }
    try { const r = await fetch(q, q.mode === 'navigate' || /\.json$/.test(u.pathname) ? { cache: 'no-cache' } : {}); if (r.status === 200) { const k = r.clone(); e.waitUntil(lege(name, key, k)); } return r; }
    catch (f) { return await aus(name, key) || (q.mode === 'navigate' ? await aus(SPIEL, new URL('./', self.location).href) || await aus(SPIEL, new URL('index.html', self.location).href) : 0) || Response.error(); }
  })());
});
